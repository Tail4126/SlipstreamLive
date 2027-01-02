// SPDX-License-Identifier: Apache-2.0 OR MIT
/**
 * =============================================================================
 * popup.js — ツールバーのアイコンを押すと開く「設定画面」の処理
 * =============================================================================
 *
 * ■ このファイルは何をするもの？
 *   popup.html に並んだスイッチ・数値入力・スライダー・文字の入力欄を動かし、
 *   変更内容を保存領域へ書き込むところまでを担当します。
 *   1.13.0 から、この画面はポップアップではなく、新しいタブで開く「オプション」ページです
 *   （ツールバーのアイコンを押したときも、background.js の openSettings() がタブで開きます）。
 *
 * ■ 設計の考え方：HTML の data-* 属性が「設定」を持つ
 *   このファイルには「speedupRate は数値入力」といった個別の記述がありません。
 *   代わりに HTML 側の data-* 属性を読み取り、それに従って動きます。
 *   項目を増やしたいときは popup.html と shared/schema.js を直すだけで済みます。
 *
 *   使っている data-* 属性の一覧：
 *     data-key    … この入力欄が担当する設定キー（例: data-key="speedupRate"）
 *     data-msg    … 要素のテキストに入れる、多言語ファイルのキー
 *     data-title  … マウスを乗せたとき出るツールチップの文言キー
 *     data-href   … リンク先 URL の文言キー（言語ごとにリンク先が違うため）
 *     data-hint   … 「0.10 ~ 100.00」のような入力可能範囲の表示先
 *     data-help   … 「?」ボタンを押したとき出る説明文のキー
 *     data-labels … スライダーの目盛りごとのラベル（スペース区切り）
 *     data-needs  … ここに書いた設定がすべて ON のときだけ、その行を操作可能にする
 *     data-not    … ここに書いた設定が 1 つでも ON なら、その行を操作不可にする
 *     data-reset  … 押すとその範囲の設定を初期化するボタン
 *     data-site   … そのサイトのタブが選ばれているときだけ表示する要素
 *     data-dvr    … 巻き戻し（DVR）のできるサイト（SITES で dvr が false でないもの）のタブでだけ表示する要素
 *     data-preview … 指定した設定（表示形式）で整えた日時を表示する要素
 *
 * ■ 全体が async の即時実行関数になっている理由
 *   設定の読み込み（await store.get）を待ってから画面を描くためです。
 *   入力欄の操作を受け付けるのも、読み込みが終わってからにしています（末尾の起動処理を参照）。
 */
(async () => {
    'use strict';

    // common.js が用意した道具箱から必要なものを取り出します。
    const { api, store, log, isRecord, KEYS, SITES, GRANTS = [], siteOf, settingsOf, fix } = globalThis.SLPSTRM ?? {};
    if (!KEYS || !SITES) {
        console.warn('[slipstreamlive] shared/schema.js が読み込まれていません');
        return;
    }

    /**
     * 配信当時の時刻の書式化（clock/core.js）。表示形式のプレビューと、記号の一覧の例に使います。
     * 読み込めなかったときは、表示形式をそのまま見せます。
     * @type {(format: string, date: Date) => string}
     */
    const formatDate = globalThis.SLPSTRM_CLOCK?.formatDate ?? ((format) => format);

    /** 数値入力欄で、入力が止まってから保存するまでの待ち時間（ミリ秒）。 */
    const COMMIT_MS = 400;
    /** 吹き出しを画面の端から離す余白（ピクセル）。 */
    const PAD       = 8;
    /** ツールチップをマウス位置から右へ（右から左へ書く言語では左へ）ずらす量（ピクセル）。 */
    const TIP_DX    = 12;
    /** ツールチップをマウス位置から下へずらす量（ピクセル）。 */
    const TIP_DY    = 18;

    /**
     * ツールバーのアイコンを押してから、この画面が開くまでに待つ最長の時間（ミリ秒）。
     * background.js が storage.session に書いた「アイコンを押したときのタブ」が、これより古ければ使いません
     * （ブラウザの拡張機能の管理画面から開いたときに、ずっと前に押したときのサイトを選ばないため）。
     */
    const OPENER_MS = 10000;

    /**
     * 表示形式のプレビューと記号の一覧の例に使う日時（2026 年 3 月 5 日（木）9 時 5 分 7 秒）。
     * 月・日・時・分・秒がどれも 1 桁なので、2 桁にそろえる記号（MM・hh など）との違いが分かります。
     */
    const PREVIEW_DATE = new Date(2026, 2, 5, 9, 5, 7);

    /**
     * 表示形式の記号の一覧（左が見出しの文言キー、右がその行に並べる記号）。
     * 「Y」は「YY」と同じ結果になるので一覧には載せていません（clock/core.js では使えます）。
     */
    const CLOCK_SYMBOLS = [
        ['clockSymbolYear',    ['YYYY', 'YY']],
        ['clockSymbolMonth',   ['MM', 'M', 'MMM', 'MMMM']],
        ['clockSymbolDay',     ['DD', 'D']],
        ['clockSymbolWeekday', ['DDD', 'DDDD', 'AAA', 'AAAA']],
        ['clockSymbolHour',    ['hh', 'h']],
        ['clockSymbolMinute',  ['mm', 'm']],
        ['clockSymbolSecond',  ['ss', 's']],
    ];

    /** 対応サイト ID の配列（['youtube', 'twitch', 'twitcasting', 'tiktok', 'dazn', 'kick', 'abema', 'douyin', 'facebook', 'instagram', 'niconico']）。 */
    const sites  = Object.keys(SITES);

    /**
     * 設定 1 行ぶんの要素と、行ではないが data-needs で有効・無効を切り替える要素（.dependent。
     * 表示形式の記号の一覧など）。
     */
    const rows   = [...document.querySelectorAll('.row, .dependent')];

    /** 表示形式で整えた日時を表示する要素（data-preview）。 */
    const previews = [...document.querySelectorAll('[data-preview]')];

    /** @type {Map<string, HTMLButtonElement>} サイト ID → タブボタン */
    const tabs   = new Map();

    /** 最後に見える位置まで送ったタブのサイト ID（render() が、選び直したときだけ送るために使います）。 */
    let shown    = '';

    /** サイトごとに表示を切り替える要素（選択中のサイトのものだけ表示する）。 */
    const scoped = [...document.querySelectorAll('#scopes [data-site]')];

    /** 巻き戻し（DVR）のできるサイトのタブでだけ表示する要素（「DVR 中は加速しない」）。 */
    const dvrOnly = [...document.querySelectorAll('#scopes [data-dvr]')];

    /** サイト別設定の「リセット」ボタン（文言に選択中のサイト名が入るため、描画のたびに書き換える）。 */
    const resetSite = document.getElementById('reset-site');

    /**
     * 許可を得てから動かすもの（shared/schema.js の GRANTS。DAZN から後ろのサイトと YouTube TV）の案内と、その中の文言・ボタン。
     * 表示するかどうかと文言は renderGrant() が決めます。
     */
    const grant       = document.getElementById('grant');
    const grantText   = document.getElementById('grant-text');
    const grantButton = document.getElementById('grant-button');

    /** 許可制のサイトをまとめて許可する案内と、その中の文言・ボタン（renderGrantAll() が決めます）。 */
    const grantAll       = document.getElementById('grant-all');
    const grantAllText   = document.getElementById('grant-all-text');
    const grantAllButton = document.getElementById('grant-all-button');

    /**
     * 許可を得てから動かすもの（shared/schema.js の GRANTS）ごとの、許可の状態
     * （許可の単位の ID → 許可済みなら true。ID は DAZN なら 'dazn'、YouTube TV なら 'youtubetv'）。
     * 起動時と、許可が付いた・外れたとき（permissions.onAdded / onRemoved）に読み直します。
     * @type {Map<string, boolean>}
     */
    const granted = new Map();

    /**
     * この画面を開いている間に、ボタンから許可をもらったもの（許可の単位の ID）。
     * 許可した直後だけ、案内を「有効にしました」に変えて残すために覚えておきます
     * （次にこの画面を開いたときは、許可済みなので案内そのものを出しません）。
     * @type {Set<string>}
     */
    const enabledNow = new Set();

    /**
     * 「まとめて有効にする」を押したかどうか（断られたら false に戻します）。
     * 全部許可されたあと、案内をすぐ消さずに「有効にしました」と出すために覚えておきます。
     * 結果を待たず、押した時点で立てます。permissions.onAdded のほうが先に届いて描き直すことがあり、
     * 結果を待つと、案内が一瞬消えてから出直すためです。
     */
    let askedAll = false;

    /**
     * 画面上のすべての入力欄。
     * `[...document.querySelectorAll(...)]` は、querySelectorAll が返す
     * NodeList を本物の配列に変換する書き方（スプレッド構文）です。
     * filter で、schema.js に定義の無い data-key は警告して除外しています。
     * （Object.hasOwn を使うのは、'toString' のような全オブジェクト共通の名前を
     *   「定義あり」と誤認しないためです）
     */
    const inputs = [...document.querySelectorAll('[data-key]')].filter((input) => {
        if (Object.hasOwn(KEYS, input.dataset.key)) return true;
        log.warn('unknown data-key', input.dataset.key);
        return false;
    });

    /**
     * 数値入力欄の「保存待ち」の処理（入力欄 → すぐに保存する関数）。
     * 打ち終わるのを待っている間に画面が閉じられても値を失わないよう、
     * 閉じる直前に flush() でまとめて保存するために控えておきます。
     * @type {Map<HTMLInputElement, () => void>}
     */
    const pending = new Map();

    /** @type {string} 現在選択中のサイト ID */
    let current = sites[0];
    /** @type {Record<string, Record<string, unknown>>} 保存されている設定データ全体 */
    let data    = {};
    /** @type {Record<string, unknown>} 画面の状態（最後に選んだタブなど） */
    let ui      = {};
    /** @type {Record<string, { message: string }>|null} 手動で読み込んだ言語ファイル */
    let strings = null;
    /** @type {string} 表示に使う言語タグ（例: 'ja'、'pt-BR'） */
    let locale  = api.i18n.getUILanguage();
    /** @type {string|null} アイコンを押したときのタブが対応サイトなら、そのサイト ID（activeSite() の結果） */
    let activeId = null;
    /** @type {string} アイコンを押したときのタブのホスト名（分からなければ空文字）。YouTube TV の案内の出し分けに使う */
    let activeHost = '';

    /**
     * 言語ファイルの 1 項目に、差し込む値を埋め込む（URL で言語を指定したとき用）。
     *
     * 言語ファイルでは "$SITE$ で有効にする" のように $名前$ で差し込み口を書き、
     * placeholders の content（"$1" など）で、何番目の値を入れるかを決めています。
     * ブラウザの i18n.getMessage() は自分でこれを行いますが、loadLocale() で手動で読み込んだ
     * 言語ファイルには同じ処理が無いため、ここで同じ規則（名前は大文字小文字を区別しない、
     * "$$" は "$" そのもの）で埋め込みます。
     * @param {{ message?: string, placeholders?: Record<string, { content?: string }> }} entry 言語ファイルの項目
     * @param {string[]} values 差し込む値（$1, $2 … の順）
     * @returns {string} 埋め込んだ文言
     */
    function fill(entry, values) {
        const holders = entry.placeholders ?? {};
        return String(entry.message ?? '').replace(/\$\$|\$([A-Za-z0-9_@]+)\$/g, (match, name) => {
            if (!name) return '$';
            const content = holders[name.toLowerCase()]?.content ?? '';
            return content.replace(/\$([1-9])/g, (_, n) => values[n - 1] ?? '');
        });
    }

    /**
     * 表示用の文言を取り出す。
     * URL で言語を指定されていればそちらを優先し、無ければブラウザの言語設定に従って
     * 拡張機能の多言語機能（i18n.getMessage）から取り出します（見つからなければ空文字）。
     * @param {string} key 文言のキー
     * @param {...string} values 文言の差し込み口（$SITE$ など）に入れる値
     * @returns {string} 対応する文言
     */
    const t = (key, ...values) => {
        const entry = strings?.[key];
        return entry?.message != null ? fill(entry, values) : api.i18n.getMessage(key, values);
    };

    /**
     * サイトの表示名（タブ・リセットボタン・許可の案内に出す名前）。
     *
     * 言語ファイルに siteLabel_<サイト ID> があればそれを、無ければ shared/schema.js の SITES の label を使います。
     * いまこのキーを持つのは抖音だけで、中国語（簡体字・繁体字）の環境では「抖音」、それ以外では「Douyin」です
     * （中国語圏では「抖音」の名前で知られているため。1.13.0）。ほかのサイトはどの言語でもブランド名のままなので、
     * キーを持たせていません（i18n.getMessage() は知らないキーに空文字を返すので、SITES の label になります）。
     * @param {string} site サイト ID
     * @returns {string} 表示名
     */
    const siteLabel = (site) => t(`siteLabel_${site}`) || SITES[site].label;

    /**
     * URL のクエリ（?locale=ja）で指定された言語ファイルを読み込む（開発用）。
     * ブラウザの言語とは違う言語で表示を確認したいとき用の仕組みです。
     * 指定には _locales 内のフォルダ名（例: pt_BR、zh_TW）をそのまま使います。
     *
     * 正規表現で名前を検査しているのは重要なセキュリティ対策です。
     * これが無いと「../」のような文字列で、意図しないファイルを
     * 読み込ませられる（パストラバーサル）恐れがあります。
     * @returns {Promise<void>}
     */
    async function loadLocale() {
        const name = new URLSearchParams(location.search).get('locale');
        if (!name || !/^[A-Za-z0-9_-]{1,32}$/.test(name)) return;
        try {
            const res = await fetch(api.runtime.getURL(`_locales/${name}/messages.json`));
            if (!res.ok) return;
            strings = await res.json();

            // フォルダ名はアンダースコア区切り（zh_TW）ですが、<html lang> に入れる
            // 言語タグはハイフン区切り（zh-TW）が正しい書式です。書式が崩れていると
            // ブラウザが言語を判別できず、漢字の字形（簡体字・繁体字・日本語）を取り違えます。
            locale = name.replaceAll('_', '-');
        } catch (error) {
            log.warn('loadLocale', error);
        }
    }

    /**
     * 画面上の文字をすべて、選択中の言語に置き換える。
     * HTML には文言を直接書かず、data-* 属性でキーだけを指定しておき、
     * ここでまとめて流し込む方式です。
     * @returns {void}
     */
    function translate() {
        document.documentElement.lang = locale;

        // 文字を書く向き（ltr は左から右、rtl は右から左）。
        // アラビア語のように右から左へ書く言語では <html dir="rtl"> にします。これだけで
        // 行の並びや句読点の位置が鏡写しになり、popup.css の論理プロパティ
        // （margin-inline-start など）も左右が自動で入れ替わります。
        //
        // ブラウザ標準の @@bidi_dir を使わず、言語ファイルの dir キーで決めているのは、
        // @@bidi_dir が「ブラウザの表示言語」の向きを返すためです。この拡張機能が訳していない
        // 言語（ヘブライ語など）のブラウザでは文言が英語にフォールバックするのに、向きだけ
        // rtl になってしまいます。dir キーなら、実際に表示している文言と必ず一致します
        // （?locale= で言語を指定したときも同じです）。
        document.documentElement.dir = t('dir') === 'rtl' ? 'rtl' : 'ltr';

        document.title = t('appName');

        // マニフェストからバージョン番号を取り出して表示（例: v1.5.0）。
        document.getElementById('version').textContent = `v${api.runtime.getManifest().version}`;

        for (const node of document.querySelectorAll('[data-msg]')) node.textContent = t(node.dataset.msg);
        for (const node of document.querySelectorAll('[data-title]')) node.title = t(node.dataset.title);
        for (const node of document.querySelectorAll('[data-href]')) node.href = t(node.dataset.href);

        // 「0.10 ~ 100.00」のような入力範囲のヒントを、schema.js の定義から自動生成します。
        for (const node of document.querySelectorAll('[data-hint]')) {
            const range = KEYS[node.dataset.hint]?.range;
            if (!range) {
                log.warn('data-hint に数値設定でないキーが指定されています', node.dataset.hint);
                continue;
            }
            const [min, max, step] = range;
            // 刻み幅が 1 以上なら整数、小数刻みなら小数第 2 位まで表示します。
            const digits = step >= 1 ? 0 : 2;
            node.textContent = `${min.toFixed(digits)} ~ ${max.toFixed(digits)}`;
        }
    }

    /**
     * スペース区切りの文字列を配列にする。
     * 例: "enabled speedup" → ['enabled', 'speedup']
     * filter(Boolean) は空文字を取り除くための定番の書き方です。
     * @param {string|undefined} value 変換したい文字列
     * @returns {string[]} 分割した配列
     */
    const list = (value) => (value ?? '').split(' ').filter(Boolean);

    /**
     * 浮かせる要素（吹き出し・ツールチップ）が画面からはみ出さないよう、座標を挟み込む。
     *
     * Math.max(PAD, Math.min(理想の位置, 画面の端 - 大きさ - 余白))
     * → 理想の位置に置きつつ、はみ出すときだけ内側へ押し戻します。
     * @param {number} ideal 理想の座標（左端または上端）
     * @param {number} size 要素の幅または高さ
     * @param {number} limit 画面の幅または高さ
     * @returns {number} 実際に置く座標
     */
    const fit = (ideal, size, limit) => Math.max(PAD, Math.min(ideal, limit - size - PAD));

    /**
     * 右から左へ書く言語（アラビア語など）で表示しているかどうか。
     * translate() が <html dir> に書き込んだ値を見ます。
     * 浮かせる要素（吹き出し・ツールチップ）を、読み進める向きに合わせて
     * 左右反対側へ出すために使います。
     * @returns {boolean} 右から左なら true
     */
    const rtl = () => document.documentElement.dir === 'rtl';

    /**
     * 選択中のサイトのタブで、許可の案内に使う「許可の単位」（GRANTS の 1 項目）を選ぶ。
     *
     *   サイトそのものが許可制（DAZN から後ろのサイト） … 常にそれ
     *   追加のアドレス（YouTube の YouTube TV）         … 今見ているページがそのアドレスのときか、
     *                                                     この画面でたった今許可したときだけ
     *
     * 追加のアドレスを「今見ているページ」に限るのは、YouTube タブを開いた全員に
     * YouTube TV（米国内向けのサービス）の案内を出さないためです。
     * ボタンのクリックの処理から何も待たずに呼ぶため、同期の関数にしてあります。
     * @param {string} site サイト ID
     * @returns {{ id: string, site: string, label: string, origins: string[], required: boolean, host?: RegExp }|null}
     */
    function grantOf(site) {
        return GRANTS.find((grant) => grant.site === site && (
            grant.required
            || enabledNow.has(grant.id)
            || (activeId === site && grant.host?.test(activeHost) === true)
        )) ?? null;
    }

    /**
     * 許可を得てから動かすものすべてについて、いま許可されているかを読み直す。
     * @returns {Promise<void>}
     */
    async function loadGrants() {
        await Promise.all(GRANTS.map(async (grant) => {
            try {
                granted.set(grant.id, await api.permissions.contains({ origins: grant.origins }));
            } catch (error) {
                log.warn('permissions.contains', grant.id, error);
                granted.set(grant.id, false);
            }
        }));
    }

    /**
     * 「このサイトで有効にする」の案内を、選択中のサイトに合わせて出し分ける。
     *
     *   許可の要らないサイト             … 出さない
     *   許可が要り、まだ許可されていない … 説明とボタンを出す
     *   この画面でたった今許可した       … ボタンを消し、「有効にしました」を出す
     *   前から許可されている             … 出さない
     *
     * ボタンの文言は、今見ているページ（アクティブなタブ）がそのサイトなら「このサイトで有効にする」、
     * それ以外（別のサイトで開いたとき・オプションページとして開いたとき）は、どのサイトの話か
     * 分かるよう「DAZN で有効にする」のようにサイト名を入れます。
     * @returns {void}
     */
    function renderGrant() {
        const target = grantOf(current);
        const ok     = target !== null && granted.get(target.id) === true;
        const done   = ok && enabledNow.has(target.id);

        grant.hidden = target === null || (ok && !done);
        if (grant.hidden) return;

        // 追加のアドレスは、今見ているページがそのアドレスのときにしか案内を出さないので、
        // ボタンは常に「このサイトで有効にする」になります。
        // サイトそのものが許可制のものはサイトの表示名を、追加のアドレス（YouTube TV）はその名前を使います。
        const label = target.required ? siteLabel(target.site) : target.label;
        const here  = activeId === current && (target.required || target.host?.test(activeHost) === true);
        // 配信当時の時刻に対応していないもの（Facebook・Instagram・YouTube TV）では、時刻に触れない文言を使います。
        const desc  = target.clock?.length ? 'grantDesc' : 'grantDescSpeed';
        grantText.textContent   = done ? t('grantDone') : t(desc, label);
        grantButton.hidden      = done;
        grantButton.textContent = here ? t('grantHere') : t('grantSite', label);
    }

    /**
     * 許可制のサイトのうち、まだ許可されていないもの。
     * 追加のアドレス（YouTube TV）は、米国外の人には関係が無いので含めません。
     * ボタンのクリックの処理から何も待たずに呼ぶため、同期の関数にしてあります。
     * @returns {{ id: string, site: string, origins: string[] }[]} 許可の単位（GRANTS の項目）の配列
     */
    const missingGrants = () => GRANTS.filter((grant) => grant.required && granted.get(grant.id) !== true);

    /**
     * 「まとめて有効にする」の案内を出し分ける。
     *
     *   許可していないサイトがある   … その名前を並べ、ボタンを出す
     *   このボタンで全部許可した直後 … ボタンを消し、「有効にしました」を出す
     *   前から全部許可されている     … 出さない
     *
     * 残りが 1 サイトだけのとき（更新で 1 つ増えたときなど）は、「まとめて」では大げさなので、
     * ボタンの文言を「DAZN で有効にする」のようなサイト名入りにします。
     * @returns {void}
     */
    function renderGrantAll() {
        const labels = missingGrants().map((grant) => siteLabel(grant.site));
        const done   = labels.length === 0;

        grantAll.hidden = done && !askedAll;
        if (grantAll.hidden) return;

        grantAllText.textContent = done
            ? t('grantDone')
            : t('grantAllDesc', new Intl.ListFormat(locale).format(labels));
        grantAllButton.hidden      = done;
        grantAllButton.textContent = labels.length === 1 ? t('grantSite', labels[0]) : t('grantAll');
    }

    /**
     * ボタンが押されたときの続き。ブラウザの許可ダイアログの結果を受け取って画面に反映する。
     *
     * 許可されたあとのスクリプトの登録は、background.js が permissions.onAdded で行います。
     * Firefox では許可ダイアログが出るとこの画面が閉じることがあり、ここより後ろが動かない
     * 場合があるためです（この関数は「画面が残っていれば表示を更新する」だけの役目です）。
     * @param {string[]} ids 許可を求めた許可の単位の ID
     * @param {Promise<boolean>} asking permissions.request() が返した Promise
     * @returns {Promise<boolean>} 許可されたら true
     */
    async function settleGrant(ids, asking) {
        let ok = false;
        try {
            ok = (await asking) === true;
        } catch (error) {
            log.warn('permissions.request', ids, error);
        }
        if (ok) for (const id of ids) enabledNow.add(id);
        await loadGrants();
        render();
        return ok;
    }

    /**
     * ブラウザに許可を求める。permissions.request() の決まりは onGrantClick() の説明を参照。
     * @param {{ id: string, origins: string[] }[]} targets 許可を求める許可の単位
     * @returns {Promise<boolean>} 許可されたら true
     */
    function askGrants(targets) {
        const ids = targets.map((grant) => grant.id);
        let asking;
        try {
            asking = api.permissions.request({ origins: targets.flatMap((grant) => grant.origins) });
        } catch (error) {
            asking = Promise.reject(error);
        }
        return settleGrant(ids, asking);
    }

    /**
     * 「このサイトで有効にする」ボタンが押されたとき。
     *
     * permissions.request() は、クリックの処理の中で、何も待たず（await せず）に呼ぶ必要があります。
     * Chrome はユーザー操作の直後でないと拒否し、Firefox も「ユーザー操作の処理中」でないと
     * "permissions.request may only be called from a user input handler" で失敗するためです。
     * そこで結果を待つ部分は settleGrant() に分け、ここでは呼び出しだけを済ませます。
     * @returns {void}
     */
    function onGrantClick() {
        const target = grantOf(current);
        if (target) void askGrants([target]);
    }

    /**
     * 「まとめて有効にする」ボタンが押されたとき。まだ許可していないサイトだけを、1 回の確認でまとめて求めます。
     * @returns {Promise<void>}
     */
    async function onGrantAllClick() {
        const targets = missingGrants();
        if (!targets.length) return;
        askedAll = true;
        if (await askGrants(targets)) return;
        askedAll = false;
        render();
    }

    /**
     * 現在の設定値を画面に反映する（再描画）。
     * 値が変わったときは必ずこれを呼ぶことで、画面と実データのずれを防ぎます。
     * @returns {void}
     */
    function render() {
        const settings = settingsOf(data, current);

        // CSS 側でサイトごとの色分けをするための目印。
        document.documentElement.dataset.site = current;
        resetSite.textContent = `${t('reset')} · ${siteLabel(current)}`;

        // 許可が必要なサイトなら「このサイトで有効にする」の案内を出します。
        renderGrant();
        renderGrantAll();

        // タブの選択状態を更新（aria-selected はスクリーンリーダー向けの情報でもあり、
        // CSS もこの属性を見て選択中のタブを塗り分けます）。
        for (const [site, tab] of tabs) tab.ariaSelected = String(site === current);

        // 選び直したタブが、横にスクロールしたタブの並び（popup.css の #tabs を参照）の外にあれば、
        // 見える位置まで送ります。幅が足りているときは何も動きません。
        // container: 'nearest' は「いちばん近いスクロールの入れ物（タブの並び）だけを動かす」指定です。
        if (shown !== current) {
            shown = current;
            tabs.get(current)?.scrollIntoView({ block: 'nearest', inline: 'nearest', container: 'nearest' });
        }

        // 選択中のサイト以外の要素を隠す。
        for (const node of scoped) node.hidden = node.dataset.site !== current;
        for (const node of dvrOnly) node.hidden = SITES[current]?.dvr === false;

        // 各入力欄に現在値を流し込む。
        for (const input of inputs) {
            const value = settings[input.dataset.key];
            if (input.type === 'checkbox') input.checked = value;
            // 入力中の欄（＝フォーカスがある欄）は書き換えません。
            // これをしないと、打っている途中で文字が勝手に置き換わってしまいます。
            else if (input !== document.activeElement) input.value = String(value);
        }

        // 行ごとの有効・無効を判定する。
        // 例: 「加速」が OFF のとき、その配下の「加速速度」はグレーアウトさせます。
        for (const row of rows) {
            if (!row.querySelector('[data-key]') && !row.classList.contains('dependent')) continue;

            // every … data-needs のすべてが ON であること
            // some  … data-not のどれか 1 つでも ON なら不可
            const on = list(row.dataset.needs).every((key) => settings[key])
                && !list(row.dataset.not).some((key) => settings[key]);

            // 入力欄だけでなく「?」ボタンも無効にします。
            // CSS の pointer-events: none はマウス操作しか止められないため、
            // これが無いとキーボード（Tab → Enter）で無効な行の説明が開けてしまいます。
            for (const control of row.querySelectorAll('input, button')) control.disabled = !on;
            row.classList.toggle('disabled', !on);
        }

        renderPreviews();
    }

    /**
     * 表示形式のプレビューを書き換える。
     * 保存した値ではなく入力欄の今の中身から作るので、打っている途中（保存を待っている間）もその場で変わります。
     * @returns {void}
     */
    function renderPreviews() {
        for (const node of previews) {
            const input = inputs.find((item) => item.dataset.key === node.dataset.preview);
            node.value = formatDate(input?.value ?? '', PREVIEW_DATE);
        }
    }

    /**
     * 指定した保存先の設定をまとめて書き換え、保存して再描画する。
     * @param {string} scope 保存先（'common' またはサイト ID）
     * @param {Record<string, unknown>} values その保存先の新しい設定一式
     * @returns {void}
     */
    function commit(scope, values) {
        // 既存の data を直接書き換えず、新しいオブジェクトを作って差し替えています
        // （イミュータブルな更新。意図しない場所への影響を防ぐ書き方）。
        data = { ...data, [scope]: values };
        store.set('settings', data);
        render();
    }

    /**
     * 設定を 1 つ保存する。
     * 共通設定か、サイト個別かは schema.js の scope を見て自動で振り分けます。
     * @param {string} key 設定キー
     * @param {number|boolean} value 保存する値
     * @param {string} [site=current] 対象サイト
     * @returns {void}
     */
    function save(key, value, site = current) {
        const scope = KEYS[key].scope === 'common' ? 'common' : site;
        // 保存先が壊れている（オブジェクトでない）場合は空から作り直します。
        // 文字列や配列をそのまま `...` で展開すると、"abc" が { 0: 'a', 1: 'b', ... } の
        // ようなゴミのキーに化けて保存されてしまうためです。
        const bucket = isRecord(data[scope]) ? data[scope] : {};

        // cap を持つ項目（加速を終了する残量）に、相手の項目（加速を開始する残量）より大きな値が
        // 入力されたら、相手の項目も同じ値へ引き上げて一緒に保存します。ユーザーが今入力した値を
        // 優先し、「終了 ≦ 開始」の関係は相手を動かして保つ、という考え方です。
        // （逆に開始を終了より下げたときは保存値を書き換えず、settingsOf() が読み出し時に
        //   終了を開始まで抑えます。開始を元に戻せば、終了も元の値に戻ります。）
        // どちらもサイト別の設定なので、保存先（bucket）は同じです。
        const cap = KEYS[key].cap;
        const raise = cap && value > settingsOf(data, site)[cap] ? { [cap]: value } : {};

        commit(scope, { ...bucket, [key]: value, ...raise });
    }

    /**
     * 設定を初期化する。
     * 空のオブジェクト {} を保存すると、読み出し時に settingsOf() が
     * すべて既定値で埋めてくれるので、「消す＝初期化」になります。
     * @param {string} scope 'common' なら共通設定、それ以外は現在のサイト
     * @returns {void}
     */
    const reset = (scope) => commit(scope === 'common' ? 'common' : current, {});

    /**
     * 保存待ち（デバウンス中）の数値入力を、すべてその場で保存する。
     * 画面が閉じられる直前や、裏に回ったときに呼びます。
     * @returns {void}
     */
    function flush() {
        // 各関数は実行時に自分自身を pending から外すので、先に配列へ写してから回します。
        for (const commitNow of [...pending.values()]) commitNow();
    }

    /**
     * 入力欄の文字列を、範囲内の数値として解釈する。
     * @param {HTMLInputElement} input 対象の入力欄
     * @param {number[]} range [最小値, 最大値]（3 番目の刻み幅は使わない）
     * @returns {number|null} 有効な数値。無効なら null
     */
    function parse(input, [min, max]) {
        const num = Number.parseFloat(input.value);
        return Number.isFinite(num) && num >= min && num <= max ? num : null;
    }

    /**
     * ON/OFF スイッチに動作を割り当てる。
     * @param {HTMLInputElement} input チェックボックス要素
     * @param {string} key 設定キー
     * @returns {void}
     */
    function wireSwitch(input, key) {
        input.addEventListener('change', () => save(key, input.checked));
    }

    /**
     * スライダーに動作を割り当てる。
     * つまみを動かしている最中もその都度保存し、ラベル（例:「標準」）を追従表示します。
     * @param {HTMLInputElement} input range 要素
     * @param {string} key 設定キー
     * @returns {void}
     */
    function wireSlider(input, key) {
        input.addEventListener('input', () => {
            Tip.follow(input);
            save(key, fix(current, key, input.value));
        });
        wireTip(input);
    }

    /**
     * 数値入力欄に動作を割り当てる。
     *
     * ここが少し複雑なのは、入力中の「打っている途中の値」を保存しないためです。
     *   input  … 文字を打つたびに発生。タイマーを毎回リセットし、
     *            手が止まって COMMIT_MS 経ってから保存する（デバウンス処理）。
     *            確定操作をせずに画面を閉じても、打った値が残るようにするためです。
     *            待っている間に画面が閉じられた場合は、flush() がその場で保存します。
     *   change … 入力を確定した（フォーカスを外した／Enter）ときに発生。
     *            即座に保存し、値を正しい形（刻み幅に丸めた値）に整えて表示し直す。
     *
     * `const site = current` と控えているのは、保存を待っている間にユーザーが
     * 別のサイトのタブへ切り替えても、正しいサイトへ保存されるようにするためです。
     * @param {HTMLInputElement} input number 要素
     * @param {string} key 設定キー
     * @param {number[]} range [最小値, 最大値, 刻み幅]
     * @returns {void}
     */
    function wireNumber(input, key, range) {
        let timer = 0;

        /**
         * 保存待ちを取り消す（タイマーと pending の両方から外す）。
         * @returns {void}
         */
        const cancel = () => {
            clearTimeout(timer);
            pending.delete(input);
        };

        input.addEventListener('input', () => {
            cancel();
            // 範囲外や入力途中（"1." など）の値は、まだ保存しません。
            if (parse(input, range) === null) return;
            const site = current;
            const commitNow = () => {
                cancel();
                save(key, fix(site, key, input.value), site);
            };
            pending.set(input, commitNow);
            timer = setTimeout(commitNow, COMMIT_MS);
        });

        input.addEventListener('change', () => {
            cancel();
            const site = current;

            // 空欄などで数値にならない場合は、保存されている値に戻します。
            if (!Number.isFinite(Number.parseFloat(input.value))) {
                input.value = String(settingsOf(data, site)[key]);
                return;
            }

            // 有効な値なら、刻み幅に丸めた「正式な値」を表示して保存します。
            const value = fix(site, key, input.value);
            input.value = String(value);
            save(key, value, site);
        });
    }

    /**
     * 文字の入力欄（表示形式）に動作を割り当てる。
     *
     * 数値入力欄と同じく、打つたびには保存せず、手が止まって COMMIT_MS 経ってから保存します。
     * 入力を確定した（フォーカスを外した／Enter）ときは、すぐに保存します。
     * プレビューは打つたびに書き換えます。空欄も有効な値です（時刻を出さず、経過時間だけになります）。
     * 共通設定なので、保存を待っている間にサイトのタブを切り替えても保存先は変わりません。
     * @param {HTMLInputElement} input text 要素
     * @param {string} key 設定キー
     * @returns {void}
     */
    function wireText(input, key) {
        let timer = 0;
        input.maxLength = KEYS[key].text;

        /**
         * 保存待ちを取り消す（タイマーと pending の両方から外す）。
         * @returns {void}
         */
        const cancel = () => {
            clearTimeout(timer);
            pending.delete(input);
        };

        /**
         * 今の中身を保存する。
         * @returns {void}
         */
        const commitNow = () => {
            cancel();
            save(key, fix(current, key, input.value));
        };

        input.addEventListener('input', () => {
            cancel();
            renderPreviews();
            pending.set(input, commitNow);
            timer = setTimeout(commitNow, COMMIT_MS);
        });
        input.addEventListener('change', commitNow);
    }

    /**
     * 表示形式の記号の一覧を作る（popup.html の #clock-symbols の中身）。
     *
     * 記号ごとにボタンを作り、例（PREVIEW_DATE をその記号だけで整えたもの）を添えます。
     * 押すと、表示形式の入力欄のカーソルの位置（選んでいる文字があれば、それと置き換えて）へ記号を入れ、
     * 打ったときと同じく input イベントを起こして、プレビューの更新と保存を wireText() に任せます。
     * @returns {void}
     */
    function buildSymbols() {
        const box   = document.getElementById('clock-symbols');
        const input = inputs.find((item) => item.dataset.key === 'clockFormat');
        if (!box || !input) return;

        const table = document.createElement('table');
        for (const [msg, symbols] of CLOCK_SYMBOLS) {
            const row  = table.insertRow();
            const head = document.createElement('th');
            head.scope       = 'row';
            head.textContent = t(msg);
            row.append(head);

            const cell = row.insertCell();
            for (const symbol of symbols) {
                const button = document.createElement('button');
                button.type      = 'button';
                button.className = 'symbol';
                const code = document.createElement('code');
                code.textContent = symbol;
                const example = document.createElement('span');
                example.textContent = formatDate(symbol, PREVIEW_DATE);
                button.append(code, example);
                button.addEventListener('click', () => {
                    const start = input.selectionStart ?? input.value.length;
                    const end   = input.selectionEnd ?? input.value.length;
                    input.setRangeText(symbol, start, end, 'end');
                    input.focus();
                    input.dispatchEvent(new Event('input', { bubbles: true }));
                });
                cell.append(button);
            }
        }
        box.append(table);
    }

    /**
     * 入力欄の種類を見分けて、適切な動作を割り当てる振り分け役。
     * 最小値・最大値・刻み幅も schema.js の定義から自動で設定します。
     * @param {HTMLInputElement} input 対象の入力欄
     * @returns {void}
     */
    function wireInput(input) {
        const key = input.dataset.key;

        // 行（<label>）と入力欄を、id と for で明示的に結び付けます。
        //
        // 各行の <label> の中には「?」ボタンと入力欄が並んでいます。for を指定しないと、
        // HTML の仕様では「ラベルの中で最初に現れる操作部品」が操作対象になるため、
        // 入力欄より手前にある「?」ボタンが選ばれてしまいます。すると行の文字を押したとき、
        // スイッチが切り替わらずに説明の吹き出しが開く、という食い違いが起きていました。
        //
        // 同じ設定キーの入力欄が、サイトごとに別々の行として置かれることがあります
        // （recover は、Twitch のタブと Kick のタブで文言の違う行を持ちます）。id が同じだと for が
        // 先に書かれたほう（隠れている Twitch の行）を指してしまうので、data-site の中にある入力欄には
        // サイト ID を付け足して、id がページの中で重ならないようにします。
        const site = input.closest('[data-site]')?.dataset.site;
        input.id = site ? `key-${key}-${site}` : `key-${key}`;
        const label = input.closest('label');
        if (label) label.htmlFor = input.id;

        if (input.type === 'checkbox') return wireSwitch(input, key);
        if (input.type === 'text') return wireText(input, key);

        const { range } = KEYS[key];
        // 配列の分割代入。range の 3 つの値を min / max / step へ一度に代入します。
        [input.min, input.max, input.step] = range;

        return input.type === 'range' ? wireSlider(input, key) : wireNumber(input, key, range);
    }

    /**
     * 選択中のタブ（サイト）を切り替え、「最後に選択されていたタブ」として記録する。
     *
     * 記録した値は、対応外のサイトを見ているときにこの画面を開いた場合に、
     * 同じタブを選んだ状態で開くために使います（detect() を参照）。
     * タブを押したときだけでなく、対応サイトを見ていて自動でそのタブが選ばれたときも記録します。
     * 画面に選ばれた状態で表示されたタブが「最後に選択されていたタブ」になる、という考え方です。
     * 値が変わらないときは書き込みません（無駄な保存を避けるため）。
     * @param {string} site サイト ID
     * @returns {void}
     */
    function select(site) {
        current = site;
        if (ui.site === site && !Object.hasOwn(ui, 'seen')) return;
        // seen は 1.5.0 まで content.js が記録していた「最後に見ていたサイト」です。
        // もう使わないため、書き込むついでに取り除き、使わないデータを残さないようにします。
        const { seen: _unused, ...rest } = ui;
        ui = { ...rest, site };
        store.set('ui', ui);
    }

    /**
     * サイト切り替えタブを動的に作る。
     * HTML に直接書かず、SITES の定義から生成することで、
     * 対応サイトを増やしたときに自動で反映されるようにしています。
     * @returns {void}
     */
    function buildTabs() {
        const bar = document.getElementById('tabs');

        // タブは 2 段に並べます。1 段に並べる数をここで決め、popup.css の #tabs が列の数に使います。
        bar.style.setProperty('--tab-columns', String(Math.ceil(sites.length / 2)));

        for (const site of sites) {
            const tab = document.createElement('button');
            tab.type        = 'button';
            tab.className   = 'tab';
            tab.role        = 'tab';
            tab.textContent = siteLabel(site);
            tab.addEventListener('click', () => {
                select(site);
                render();
            });
            bar.append(tab);
            tabs.set(site, tab);
        }
    }

    /**
     * 各設定行の「?」ボタンに、説明の吹き出しを割り当てる。
     *
     * popover は、ブラウザ標準の「他の要素より前面に浮かぶ小窓」機能です。
     * popover="auto" の小窓は、外側をクリックすると自動で閉じます（ライトディスミス）。
     *
     * 位置合わせに一手間かけているのは、
     *   1) いったん画面外（-9999px）に置いて表示する
     *   2) そこで実際の大きさを測る
     *   3) 測った大きさをもとに、画面からはみ出さない位置へ移す
     * という手順が必要なためです（表示前は大きさが測れないので）。
     * @returns {void}
     */
    function buildHelp() {
        for (const icon of document.querySelectorAll('[data-help]')) {
            const bubble = document.createElement('div');
            bubble.className   = 'help';
            bubble.popover     = 'auto';
            bubble.textContent = t(icon.dataset.help);
            document.body.append(bubble);

            // 「?」ボタンを、この吹き出しの「呼び出し元（invoker）」としてブラウザへ登録します。
            //
            // 登録していないと、開いている吹き出しを同じ「?」で閉じようとしたとき、
            //   1) マウスを離した瞬間に「外側のクリック」とみなされて自動で閉じる
            //   2) 直後の click で、閉じたばかりの吹き出しをまた開いてしまう
            // という順に処理され、何度押しても閉じられませんでした。
            // 呼び出し元のクリックは「外側」とみなされなくなるため、この食い違いが起きません。
            // （あわせて、支援技術にも「このボタンが吹き出しを開閉する」ことが伝わります）
            icon.popoverTargetElement = bubble;

            icon.addEventListener('click', (event) => {
                // ブラウザ標準の開閉は止め、開閉と位置合わせをここで一度に行います。
                // 標準の開閉に任せると、開いた直後の一瞬だけ、位置合わせ前の場所に
                // 吹き出しが描かれてしまうことがあるためです。
                event.preventDefault();

                if (bubble.matches(':popover-open')) {
                    bubble.hidePopover();
                    return;
                }

                bubble.style.left = bubble.style.top = '-9999px';
                bubble.showPopover();

                const box = bubble.getBoundingClientRect(); // 吹き出しの大きさ
                const at  = icon.getBoundingClientRect();   // ボタンの位置

                // ボタンの右下（右から左へ書く言語では左下）に置きつつ、画面からはみ出さないよう挟み込みます。
                const left = rtl() ? at.left - PAD - box.width : at.right + PAD;
                bubble.style.left = `${fit(left, box.width, innerWidth)}px`;
                bubble.style.top  = `${fit(at.bottom + PAD, box.height, innerHeight)}px`;
            });
        }
    }

    /**
     * スライダー用のツールチップ（マウスに追従する小さなラベル）。
     *
     * 例：自動しきい値スライダーで、目盛りに応じて
     * 「オフ / 安定 / 標準 / 積極的」と表示を切り替えます。
     * 要素は 1 つだけ作って使い回します（毎回作ると無駄なため）。
     */
    const Tip = (() => {
        const node = document.createElement('div');
        node.className = 'tip';
        node.hidden    = true;
        document.body.append(node);

        let x = 0; // 直近のマウス X 座標
        let y = 0; // 直近のマウス Y 座標

        /**
         * 現在のマウス位置に合わせてツールチップを配置する。
         * 画面外へはみ出さないよう、上下左右で位置を制限します。
         * @returns {void}
         */
        function place() {
            const box = node.getBoundingClientRect();
            // 右から左へ書く言語では、マウスの左側に出します（吹き出しと同じく鏡写しにする）。
            const left = rtl() ? x - TIP_DX - box.width : x + TIP_DX;
            node.style.left = `${fit(left, box.width, innerWidth)}px`;
            node.style.top  = `${fit(y + TIP_DY, box.height, innerHeight)}px`;
        }

        return {
            /**
             * マウス位置を記録し、表示中なら追従させる。
             * @param {PointerEvent} event ポインターイベント
             * @returns {void}
             */
            move(event) {
                x = event.clientX;
                y = event.clientY;
                if (!node.hidden) place();
            },

            /**
             * スライダーの現在値に対応するラベルを表示する。
             *
             * 値からラベルの番号を求める式：
             *   (現在値 - 最小値) / 刻み幅 → 0, 1, 2, 3 …
             * 例）最小 0・刻み 1 のスライダーで値が 2 なら、
             *     data-labels の 3 番目のラベルが選ばれます。
             * @param {HTMLInputElement} input 対象のスライダー
             * @returns {void}
             */
            follow(input) {
                const keys = list(input.dataset.labels);
                const [min, , step] = KEYS[input.dataset.key].range; // 2 番目（max）は使わないので飛ばす
                const key = keys[Math.round((Number.parseFloat(input.value) - min) / step)];
                if (!key) return this.hide();
                node.textContent = t(key);
                node.hidden      = false;

                // キーボードで操作しているとき（マウスがスライダーの上に無いとき）は、
                // 最後に記録したマウス位置（画面のどこか、未記録なら左上の隅）ではなく、
                // スライダーのすぐ下に出します。
                if (!input.matches(':hover')) {
                    const box = input.getBoundingClientRect();
                    // place() がずらす TIP_DX を先に打ち消して、スライダーの端にそろえます
                    // （左から右へ書く言語では左端、右から左へ書く言語では右端）。
                    x = rtl() ? box.right + TIP_DX : box.left - TIP_DX;
                    y = box.bottom + 4 - TIP_DY;
                }
                place();
            },

            /** ツールチップを隠す。 */
            hide() { node.hidden = true; },
        };
    })();

    /**
     * スライダーにツールチップの表示・非表示イベントを割り当てる。
     *
     * 消す条件を 3 つ登録しているのは、消し忘れを防ぐためです。
     *   pointerleave  … マウスが離れた
     *   pointercancel … タッチ操作が中断された
     *   blur          … キーボード操作でフォーカスが外れた
     * @param {HTMLInputElement} input 対象のスライダー
     * @returns {void}
     */
    function wireTip(input) {
        input.addEventListener('pointerenter', (event) => { Tip.move(event); Tip.follow(input); });
        input.addEventListener('pointermove', (event) => Tip.move(event));
        input.addEventListener('pointerleave', () => Tip.hide());
        input.addEventListener('pointercancel', () => Tip.hide());
        input.addEventListener('blur', () => Tip.hide());
    }

    /**
     * background.js が storage.session に書いた「アイコンを押したときのタブ」から、サイトを求める。
     *
     * ホスト名も控えておきます（YouTube TV のように、サイトの中の一部のアドレスだけが
     * 許可制のとき、そのアドレスを見ているかどうかで許可の案内を出し分けるため）。
     * @param {unknown} opener storage.session の opener（{ host: ホスト名, at: 押した時刻 }）
     * @param {number} [within=Infinity] これより古い（ミリ秒）ものは使わない
     * @returns {string|null} サイト ID。対応サイトでない・使えないときは null
     */
    function openerSite(opener, within = Infinity) {
        if (!isRecord(opener) || typeof opener.host !== 'string') return null;
        if (!(Date.now() - Number(opener.at) < within)) return null;
        activeHost = opener.host;
        return siteOf(activeHost);
    }

    /**
     * アイコンを押したときのタブが対応サイトなら、そのサイト ID を返す。
     *
     * 1.12.0 まではポップアップとして開き、この画面が自分でアクティブなタブを調べていましたが、
     * タブで開くとアクティブなタブはこの画面そのものになります。そこでアイコンを押したとき、
     * background.js の openSettings() がそのタブのホスト名を storage.session に書いてから
     * この画面を開きます。押してから OPENER_MS 以内に開いたときだけ使います。
     * @returns {Promise<string|null>} サイト ID。対応サイトでなければ null
     */
    async function activeSite() {
        try {
            const { opener } = await api.storage.session.get('opener');
            return openerSite(opener, OPENER_MS);
        } catch (error) {
            log.say('storage.session', error);
            return null;
        }
    }

    /**
     * 最初に開くタブ（サイト）を決める。
     *
     * 優先順位：
     *   1) アイコンを押したときのタブが対応サイトなら、そのサイト
     *   2) 最後に選択されていたタブ（select() が記録した ui.site）
     *   3) それも無ければ先頭のサイト
     *
     * 1.5.0 までは 1) と 2) の間に「対応サイトのページを最後に表示したサイト」（content.js が
     * 記録していた ui.seen）を挟んでいましたが、対応外のサイトで開いたときに、画面で最後に
     * 選んだタブではなく、最後に見ていた配信サイトのタブが開いてしまうため、やめました。
     * @param {string|null} site activeSite() の結果
     * @returns {string} サイト ID
     */
    function detect(site) {
        if (site) return site;
        if (sites.includes(ui.site)) return ui.site;
        return sites[0];
    }

    // =========================================================================
    // ここからが実際の起動処理。上で定義した部品を順番に組み立てていきます。
    // =========================================================================

    // 保存済みの設定を読み込み終わるまでは、画面の操作を一切受け付けません。
    // inert は「この要素の中身をクリックもフォーカスもできなくする」指定です。
    // 読み込みの前にスイッチを押されると、まだ空の data を土台にして保存してしまい、
    // 他のサイトの設定まで消えてしまうためです。
    document.body.inert = true;

    // ブラウザへの問い合わせ（画面の状態・設定・アクティブなタブ・許可の状態）は、
    // 待ち時間が重ならないよう最初にまとめて出しておき、その間に画面を組み立てます。
    // 1 つずつ順番に待つと、問い合わせの往復の時間がそのまま足し算になるためです。
    const loading = Promise.all([store.get('ui'), store.get('settings'), activeSite(), loadGrants()]);

    await loadLocale();                              // 言語ファイルの読み込み（?locale= 指定時のみ）
    translate();                                     // 画面の文字を翻訳
    for (const input of inputs) wireInput(input);    // 入力欄に動作を割り当て

    // 「リセット」ボタンに動作を割り当て
    for (const button of document.querySelectorAll('[data-reset]')) {
        button.addEventListener('click', () => reset(button.dataset.reset));
    }

    // 「このサイトで有効にする」ボタンに動作を割り当て
    grantButton.addEventListener('click', onGrantClick);
    grantAllButton.addEventListener('click', onGrantAllClick);

    buildTabs();                                     // サイト切り替えタブを生成
    buildHelp();                                     // 「?」の吹き出しを生成
    buildSymbols();                                  // 表示形式の記号の一覧を生成

    const [savedUi, savedData, savedActive] = await loading;
    ui       = savedUi;                              // 画面の状態
    data     = savedData;                            // 設定
    activeId = savedActive;                          // 今見ているページのサイト（ボタンの文言に使う）
    select(detect(activeId));                        // 開くタブを決定し、最後に選択されたタブとして記録
    render();                                        // 画面に反映

    // 拡張機能の管理画面など、この画面の外で許可が付いた・外れたときも、案内を出し直します。
    const regrant = async () => {
        await loadGrants();
        render();
    };
    api.permissions.onAdded.addListener(regrant);
    api.permissions.onRemoved.addListener(regrant);

    // 他の場所（別ウィンドウの設定画面など）で設定が変わったら、この画面も追従させます。
    // ui も追いかけるのは、別の窓の設定画面で選ばれた「最後に選択されていたタブ」（ui.site）を、
    // この画面が持っている古い値で上書きしないためです。
    api.storage.onChanged.addListener((changes, area) => {
        // この画面を開いたまま、別のタブでツールバーのアイコンが押されたとき
        // （background.js の openSettings() がこの画面を前面に出します）。そのサイトのタブへ切り替えます。
        if (area === 'session' && changes.opener) {
            activeHost = '';
            activeId   = openerSite(changes.opener.newValue);
            if (activeId) select(activeId);
            render();
            return;
        }
        if (area !== 'local') return;
        if (changes.ui) ui = isRecord(changes.ui.newValue) ? changes.ui.newValue : {};
        if (changes.settings) {
            data = isRecord(changes.settings.newValue) ? changes.settings.newValue : {};
            render();
        }
    });

    // 画面が閉じられる直前（pagehide）や裏に回ったときは、
    // 打ち終わりを待っている数値入力をその場で保存します。
    addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) flush();
    });

    document.body.inert = false;                     // 準備完了。操作を受け付ける
})();
