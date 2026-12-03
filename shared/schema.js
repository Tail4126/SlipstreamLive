// SPDX-License-Identifier: Apache-2.0 OR MIT
/**
 * =============================================================================
 * shared/schema.js — 「設定の設計図（スキーマ）」を定義するファイル
 * =============================================================================
 *
 * ■ このファイルは何をするもの？
 *   この拡張機能には「加速する速度」「下限しきい値」などたくさんの設定項目が
 *   あります。それらの
 *     - どんな名前のキーがあるか
 *     - 初期値（既定値）はいくつか
 *     - 入力できる最小値・最大値・刻み幅はいくつか
 *     - サイトごとに違う値を持つのか、全サイト共通なのか
 *   といった「仕様そのもの」を、このファイル 1 か所にまとめています。
 *
 * ■ なぜ 1 か所にまとめるの？
 *   設定画面（popup.js）と、ページへ設定を渡す処理（content.js）は
 *   別のファイルですが、両方が同じルールを知っていないと食い違いが起きます。
 *   「既定値を変えたいときはこのファイルだけ直せばよい」状態を作るのが目的です。
 *
 * ■ 読み込まれる場所
 *   manifest.json の content_scripts で、common.js より先に読み込まれます。
 *   また popup.html からも同じ順番で読み込まれます。
 *   DAZN・Kick・ABEMA のように許可を得てから動かすサイトでは、background.js が登録するスクリプトの先頭に
 *   入ります。background.js 自身も、対応サイトの一覧（SITES）を知るためにこのファイルを読み込みます
 *   （Chrome は importScripts()、Firefox は manifest の background.scripts で読み込みます）。
 *
 * ■ 全体が (() => { ... })(); で囲まれている理由
 *   これは IIFE（即時実行関数式）と呼ばれる書き方で、「定義した瞬間に実行する
 *   使い捨ての関数」です。中で宣言した変数（FIREFOX や SITES など）が
 *   同じ環境で動く他のファイルの変数と衝突しないよう、カプセル化するために使います。
 */
(() => {
    // 'use strict' は「厳格モード」の宣言。うっかりミス（変数の宣言忘れなど）を
    // エラーとして知らせてくれるので、付けておくのが安全です。
    'use strict';

    /**
     * 実行中のブラウザが Firefox かどうか。
     * Firefox は動画バッファの挙動が Chrome と少し違うため、
     * 一部の既定値だけ Firefox 用に差し替えます（後述の `ff` プロパティ）。
     *
     * 判定には拡張機能自身の URL の形式を使います（Firefox は moz-extension://、
     * Chrome は chrome-extension://）。User-Agent 文字列は、ブラウザの設定や
     * 偽装用の拡張機能で書き換えられることがあり、当てにならないためです。
     * このファイルは拡張機能の API が使える場所（content.js・設定画面・background.js）でしか読み込まれません。
     * @type {boolean}
     */
    const FIREFOX = globalThis.browser?.runtime?.getURL?.('').startsWith('moz-extension:') === true;

    /**
     * 警告ログを出すための小さなヘルパー。
     * 先頭に必ず [slipstreamlive] を付けることで、
     * ブラウザのコンソールで自分の拡張機能のログだけを絞り込めるようにしています。
     * @param {...unknown} args console.warn にそのまま渡す値
     * @returns {void}
     */
    const warn = (...args) => console.warn('[slipstreamlive]', ...args);

    /**
     * 対応サイトの一覧。
     * - label  : 設定画面のタブに表示する名前
     * - host   : そのサイトかどうかを判定する正規表現（ホスト名と照合する）
     * - origins: ユーザーが許可したときだけ動かすサイトにだけ付ける、許可を求めるアドレスの一覧
     *            （マッチパターン）。manifest の optional_host_permissions と同じ値にします。
     *
     * 正規表現 `/(^|\.)twitch\.tv$/` の意味：
     *   `(^|\.)`     … 先頭、または「.」の直後（＝サブドメインを許可）
     *   `twitch\.tv` … 文字としての "twitch.tv"（`\.` は「.」そのもの）
     *   `$`          … ここで文字列が終わる
     *   → "twitch.tv" と "player.twitch.tv" は一致し、"nottwitch.tv" は一致しません。
     *
     * ■ origins を持つサイト（DAZN・Kick・ABEMA）の動かし方
     *   1.6.0 までの 4 サイトは、manifest の content_scripts にスクリプトを静的に書いています。
     *   ここへホストを足すと、Chrome は更新時に新しい権限の承認を求め、承認されるまで
     *   すべての利用者の拡張機能を無効にしてしまいます。Firefox（Manifest V3）は、更新で
     *   増えたホストの権限をそもそも付与しないため、足したサイトでは動きません。
     *   そこで DAZN からあとに足すサイトは、権限を optional_host_permissions に置き、
     *     1) 設定画面の「このサイトで有効にする」から permissions.request() で許可をもらう
     *     2) 許可が付いたら background.js が scripting.registerContentScripts() で
     *        スクリプトを登録する（manifest に書いたのと同じ 2 組。MAIN world・全フレーム・document_start）
     *   という手順で動かします。読み込むファイルは background.js の scriptsOf() が
     *   サイト ID から組み立てます（アダプターは adapters/<サイト ID>.js）。
     *
     *   origins に複数のアドレスを並べたサイト（Kick は本体の kick.com と、他のサイトに埋め込まれる
     *   player.kick.com）は、1 回の許可ですべてを求め、すべてが揃っているときだけ動かします
     *   （background.js の reconcileSite() は permissions.contains() で全部を確かめます）。
     *
     * ■ extras（許可したときだけ動かす「追加のアドレス」）
     *   静的に動かしているサイトにも、許可制で足したいアドレスがあります（YouTube の YouTube TV）。
     *   そのサイトの一部なので、設定画面のタブも設定値もアダプターも本体と共有し、
     *   動かし方だけ DAZN などと同じ許可制にします。
     *     - id     : 許可の単位の ID（スクリプトの登録 ID `<id>-isolated` / `<id>-main` に使う）
     *     - label  : 許可の案内に出す名前
     *     - host   : そのアドレスかどうかを判定する正規表現。設定画面は、今見ているページが
     *                ここに一致するときだけ許可の案内を出します（YouTube タブを開いた全員に
     *                YouTube TV の案内を出さないため）
     *     - origins: 許可を求めるアドレス。manifest の optional_host_permissions にも書きます
     *   追加のアドレスのホスト名も、そのサイトの host に一致させておくこと（content.js と
     *   アダプターは host でサイトを判定するため）。tv.youtube.com は YouTube の host に一致します。
     * @type {Record<string, { label: string, host: RegExp, origins?: string[],
     *     extras?: { id: string, label: string, host: RegExp, origins: string[] }[] }>}
     */
    const SITES = {
        youtube:     {
            label: 'YouTube',
            host: /(^|\.)(youtube\.com|youtube-nocookie\.com)$/,
            // YouTube TV（米国内向けの有料サービス）。プレーヤーは通常の YouTube と同じ
            // （base.js・#movie_player）なので、adapters/youtube.js をそのまま使います。
            extras: [{ id: 'youtubetv', label: 'YouTube TV', host: /^tv\.youtube\.com$/, origins: ['https://tv.youtube.com/*'] }],
        },
        twitch:      { label: 'Twitch',      host: /(^|\.)twitch\.tv$/ },
        twitcasting: { label: 'TwitCasting', host: /(^|\.)twitcasting\.tv$/ },
        tiktok:      { label: 'TikTok',      host: /(^|\.)tiktok\.com$/ },
        dazn:        { label: 'DAZN',        host: /(^|\.)dazn\.com$/, origins: ['https://www.dazn.com/*'] },
        kick:        {
            label: 'Kick',
            host: /(^|\.)kick\.com$/,
            origins: ['https://kick.com/*', 'https://player.kick.com/*'],
        },
        abema:       { label: 'ABEMA',       host: /(^|\.)abema\.tv$/, origins: ['https://abema.tv/*'] },
    };

    /** 対応サイト ID の一覧（['youtube', 'twitch', 'twitcasting', 'tiktok', 'dazn', 'kick', 'abema']）。何度も使うので 1 度だけ作ります。 */
    const SITE_IDS = Object.keys(SITES);

    /**
     * 許可を得てから動かすものの一覧（許可の単位）。SITES から組み立てます。
     *   - サイトそのものが許可制（origins を持つ DAZN・Kick・ABEMA）… id はサイト ID、required: true
     *   - サイトの追加のアドレス（extras。YouTube TV）               … id は extras の id、required: false
     * site は設定値とアダプターを共有するサイトの ID です（読み込むアダプターは adapters/<site>.js）。
     * background.js はこれを見てスクリプトを登録し、設定画面は許可の案内を出し分けます。
     * @type {{ id: string, site: string, label: string, origins: string[], required: boolean, host?: RegExp }[]}
     */
    const GRANTS = SITE_IDS.flatMap((site) => [
        ...(SITES[site].origins?.length
            ? [{ id: site, site, label: SITES[site].label, origins: SITES[site].origins, required: true }]
            : []),
        ...(SITES[site].extras ?? []).map((extra) => ({ ...extra, site, required: false })),
    ]);

    /**
     * 「全サイトに同じ既定値を配る」ためのヘルパー。
     * 例: all(true) → { youtube: true, twitch: true, twitcasting: true, tiktok: true, dazn: true, kick: true, abema: true }
     *
     * Object.fromEntries は [キー, 値] の配列をオブジェクトに変換する関数です。
     * SITES から鍵を起こすので、対応サイトを増やしても書き足しが要りません。
     * @param {unknown} value 全サイトに配りたい値
     * @returns {Record<string, unknown>} サイト ID をキーにしたオブジェクト
     */
    const all = (value) => Object.fromEntries(SITE_IDS.map((site) => [site, value]));

    /**
     * 設定項目の一覧（このファイルの心臓部）。
     *
     * 各項目が持てるプロパティ：
     *   scope : 'common' なら全サイト共通の設定。省略時はサイトごとに個別の値を持つ。
     *   def   : 既定値。共通設定ならそのままの値、サイト別ならサイト ID をキーにしたオブジェクト。
     *   range : [最小値, 最大値, 刻み幅]。これがある項目は数値、無い項目は ON/OFF（真偽値）。
     *   ff    : Firefox のときだけ def を上書きする値。
     *   cap   : 別の設定キーの名前。この項目の値は、そのキーの値を超えないように抑えます
     *           （例: 加速を終了する残量は、加速を開始する残量より大きくできない）。
     *           保存されている値そのものは書き換えず、settingsOf() が読み出すときに抑えます。
     *           なお設定画面でこの項目に相手より大きな値を入力したときは、popup.js の save() が
     *           相手の項目を同じ値へ引き上げて保存します。
     *
     * 各項目の意味：
     *   enabled          … 拡張機能全体の ON/OFF
     *   showPlaybackRate … 再生速度バッジを表示するか
     *   showLatency      … 遅延バッジを表示するか
     *   showHealth       … バッファ残量バッジを表示するか
     *   speedup          … 追いつくための「加速」機能を使うか
     *   speedupRate      … 加速時の再生速度（1.25 = 1.25 倍速）
     *   speedupThreshold … 手動モードのとき、残量が何秒以上になったら加速を始めるか
     *                      （1.5.0 までは「加速するバッファ閾値」1 本だけだった。保存済みの値を
     *                        そのまま引き継げるよう、キー名は変えずに「開始」の意味で使っています）
     *   speedupStopThreshold … 手動モードで加速している間、残量が何秒を下回ったら通常速度へ戻すか。
     *                      開始と終了の間に幅（ヒステリシス）を持たせ、倍率の往復を減らします。
     *                      speedupThreshold より大きい値は、speedupThreshold まで抑えます（cap）
     *   speedupAuto     … 自動しきい値の積極度（0=オフ / 1=安定 / 2=標準 / 3=積極的）
     *   floor            … バッファ切れ寸前に超低速へ落とす「下限」機能を使うか
     *   floorThreshold   … 残量が何秒を切ったら下限モードに入るか
     *   duck             … 下限モード中に音量を下げるか
     *   duckVolume       … 下げたときの音量（％）
     *   premiere         … YouTube のプレミア公開でも動作させるか
     *   recover          … プレイヤーが止まったまま戻らないとき、自動で復帰させるか
     *                      （Twitch は「エラー #3000」などのエラー、Kick は読み込み中のまま止まった状態が対象）
     *   forceMse         … Chrome の TikTok で、速度を変えられる再生方式（MSE）を選ばせるか
     *                      （仕組みは adapters/tiktok.js の冒頭を参照）
     * @type {Record<string, { scope?: string, def: unknown, range?: number[], ff?: Record<string, number>, cap?: string }>}
     */
    const KEYS = {
        // --- 全サイト共通の設定（scope: 'common'）------------------------------
        enabled:          { scope: 'common', def: true },
        showPlaybackRate: { scope: 'common', def: false },
        showLatency:      { scope: 'common', def: false },
        showHealth:       { scope: 'common', def: false },

        // --- サイトごとに個別に保存される設定 ----------------------------------
        //
        // ■ Kick だけ、加速まわりの既定値が違う理由
        //   Kick は映像データの到着が 10 秒ほど止まることが頻繁にあり、いったん読み込み中の
        //   くるくる表示（バッファ切れ）になると、そのまま再生が戻らないことも多くあります
        //   （adapters/kick.js の heal() を参照）。途切れるたびに統計が崩れるため自動調整では追いきれず、
        //   既定では自動調整をオフ（speedupAuto: 0）にして、手動の閾値で次のように動かします。
        //     - 加速は残量 5.5 秒以上で始め、5 秒を下回ったら止める … 遅れを詰めても 5 秒ほどの先読みを残す
        //     - 最低速度にする閾値は 2 秒（floorThreshold）     … 残り 2 秒を 0.15 倍速で約 13 秒に引き延ばす
        //   先読み 5 秒のうち 3 秒を等倍で、残り 2 秒を 0.15 倍速で使えば、データが 16 秒ほど届かなくても止まりません。
        //   Chrome と Firefox で同じ値です（Kick には ff を設けていません）。
        //
        // `{ ...all(10), kick: 5.5 }` は「全サイト 10 にしたうえで、kick だけ 5.5 に上書き」という書き方です
        // （スプレッド構文 `...` で all() の中身を展開し、後ろに書いた kick が同じキーを上書きします）。
        speedup:          { def: all(true) },
        speedupRate:      { range: [1.05, 4, 0.05], def: all(1.25) },
        speedupThreshold: { range: [0.1, 100, 0.1], def: { ...all(10), kick: 5.5 } },
        // 開始（10 秒）より 1 秒低い 9 秒を既定にし、のこぎり波の 1 周期ごとに倍率が
        // 切り替わるのを抑えます。開始と同じ値にすれば、1.5.0 までと同じ 1 本の線の動きになります。
        // Kick は開始 5.5 秒・終了 5 秒です（上の説明を参照）。
        speedupStopThreshold: { range: [0.1, 100, 0.1], def: { ...all(9), kick: 5 }, cap: 'speedupThreshold' },
        speedupAuto:     { range: [0, 3, 1], def: { ...all(2), kick: 0 } },
        floor:            { def: all(true) },

        // floorThreshold だけはサイトごとに最適値が違うため、個別に既定値を持たせています。
        // さらに Firefox の Twitch はバッファの読み取り方が異なるので ff で上書きします。
        // TikTok は映像が HTTP-FLV で 0.05〜0.2 秒刻みに途切れなく届き、バッファがほとんど
        // 波打たないため、ツイキャス（0.3）と YouTube（0.8）の間の 0.5 にしています。
        // Kick は Twitch と同じ系統のプレーヤー（Amazon IVS）で、映像データの到着が 10 秒ほど止まるのも
        // Twitch と同じです。止まって読み込み中のくるくる表示になると戻らないことが多いため、Twitch と同じ 2.0 にして、
        // 途切れている間を最低速度でつなぎます（Firefox も同じ値です）。低遅延の配信はふだんバッファが
        // 1.3〜2.5 秒ほどなので、2.0 だと最初のうちは最低速度に入りやすくなりますが、そのぶん先読みが溜まり、
        // 1 度途切れた後は、手動の閾値（終了 5 秒）が残す余裕の上で再生が続きます。
        // ABEMA は DAZN と同じ dash.js で再生し、テレビでは数秒から 10 秒ほどのセグメントが届くたびに、残量が
        // その長さぶん波打ちます（2026 年 11 月の実測で、ABEMA NEWS は等倍で約 6〜18 秒）。波の底でもたいてい
        // 数秒の余裕があるため、YouTube・DAZN と同じ 0.8 にしています。
        floorThreshold: {
            range: [0, 10, 0.1],
            def: { youtube: 0.8, twitch: 2.0, twitcasting: 0.3, tiktok: 0.5, dazn: 0.8, kick: 2.0, abema: 0.8 },
            ff:  { twitch: 0.5 },
        },

        duck:             { def: all(true) },
        duckVolume:       { range: [0, 100, 5], def: all(30) },
        premiere:         { def: all(false) },

        // recover は Twitch と Kick のアダプターにしか実装が無いため、他サイトは既定 OFF のまま置きます。
        // （heal() を持たないサイトでは、ON にしても何も起きません。）
        // 中身はサイトごとに違います。Twitch は「エラー #3000」などで止まったプレーヤーを、
        // Kick は読み込み中のくるくる表示のまま進まなくなったプレーヤーを、ページを読み込み直さずに戻します。
        recover:          {
            def: { youtube: false, twitch: true, twitcasting: false, tiktok: false, dazn: false, kick: true, abema: false },
        },

        // forceMse は TikTok のアダプターにしか実装が無いため、他サイトは既定 OFF のまま置きます。
        // TikTok では既定 ON です。OFF のままだと、Chrome（6 コア以上）では速度をまったく変えられないためです。
        forceMse:         {
            def: { youtube: false, twitch: false, twitcasting: false, tiktok: true, dazn: false, kick: false, abema: false },
        },
    };

    /** 設定キーの一覧。settingsOf() が呼ばれるたびに作り直さないよう、1 度だけ作ります。 */
    const KEY_NAMES = Object.keys(KEYS);

    /** cap（上限を別の項目に合わせる指定）を持つ設定キーの一覧。 */
    const CAPPED = KEY_NAMES.filter((key) => KEYS[key].cap);

    /**
     * その設定キーを「どの保存先（バケット）」に入れるかを返す。
     * 共通設定なら 'common'、サイト別ならサイト ID そのものが保存先になります。
     *
     * 保存されるデータのイメージ：
     *   { common: { enabled: true }, youtube: { speedupRate: 1.25 }, twitch: { ... } }
     * @param {string} site サイト ID（'youtube' など）
     * @param {string} key 設定キー（'enabled' など）
     * @returns {string} 保存先の名前
     */
    const bucketOf = (site, key) => (KEYS[key].scope === 'common' ? 'common' : site);

    /**
     * 指定サイトにおける、その設定キーの既定値を求める。
     * Firefox 用の上書き（ff）があればそれを優先します。
     * @param {string} site サイト ID
     * @param {string} key 設定キー
     * @returns {number|boolean} 既定値
     */
    function defaultOf(site, key) {
        const spec = KEYS[key];

        // 共通設定は def がそのまま既定値。
        if (spec.scope === 'common') return spec.def;

        // Firefox 用の値があればそれを、無ければ通常の既定値を採用します。
        const value = (FIREFOX ? spec.ff?.[site] : undefined) ?? spec.def[site];
        if (value !== undefined) return value;

        // ここに来るのは KEYS の定義漏れ（＝プログラム側のバグ）なので、
        // 黙って進まず警告を出したうえで、無難な値にフォールバックします。
        warn(`KEYS.${key}.def に ${site} の既定値がありません`);
        return spec.range ? spec.range[0] : false;
    }

    /**
     * 保存されている値を「安全に使える正しい値」に整える。
     *
     * 保存データは手で書き換えられたり、壊れていたりする可能性があります。
     * また設定画面の入力欄の値は文字列で届きます。そのままだと NaN や範囲外の値で
     * 誤動作するので、ここで必ず通してから使います（いわゆるサニタイズ処理）。
     *
     * 数値の場合の処理：刻み幅に丸める → 最小・最大に収める → 小数誤差を整える
     * @param {string} site サイト ID
     * @param {string} key 設定キー
     * @param {unknown} value 保存されていた生の値
     * @returns {number|boolean|undefined} 整えた値。未知のキーなら undefined
     */
    function fix(site, key, value) {
        // 知らないキーは扱わない。
        // `KEYS[key]` だけで判定すると、'toString' や 'constructor' のような
        // 全オブジェクト共通の名前まで「定義あり」と誤認してしまうため、
        // KEYS 自身が持つキーかどうかを Object.hasOwn で確かめます。
        if (!Object.hasOwn(KEYS, key)) return undefined;
        const spec = KEYS[key];

        const fallback = defaultOf(site, key);

        // range が無い＝ON/OFF 項目。真偽値でなければ既定値に戻します。
        if (!spec.range) return typeof value === 'boolean' ? value : fallback;

        // ここからは数値項目の処理。
        const [min, max, step] = spec.range;
        const num = Number.parseFloat(value);

        // 数値に変換できない（空文字や文字列など）なら既定値へ。
        if (!Number.isFinite(num)) return fallback;

        // 1) Math.round(num / step) * step … 刻み幅の倍数に丸める
        // 2) Math.min / Math.max          … 最小値〜最大値の範囲に収める
        // 3) toFixed(3) + Number()        … 0.30000000000000004 のような
        //                                   浮動小数点の誤差を消して数値に戻す
        return Number(Math.min(Math.max(Math.round(num / step) * step, min), max).toFixed(3));
    }

    /**
     * 保存データ全体から、「あるサイト向けの完全な設定オブジェクト」を組み立てる。
     *
     * 未保存の項目は既定値で、壊れた項目は fix() で補正された状態になるので、
     * 受け取った側は「必ず全キーが正しい値で入っている」前提で使えます。
     * @param {Record<string, Record<string, unknown>>|null|undefined} data storage に入っている生データ
     * @param {string} site サイト ID
     * @returns {Record<string, number|boolean>} そのサイト用に整えた設定一式
     */
    function settingsOf(data, site) {
        const out = Object.fromEntries(
            KEY_NAMES.map((key) => [key, fix(site, key, data?.[bucketOf(site, key)]?.[key])]));

        // cap を持つ項目は、相手の項目の値を超えないように抑えます。
        // 保存値を書き換えずに読み出し時だけ抑えるのは、開始の値を一時的に下げただけで
        // 終了の値まで失われないようにするためです（開始を元に戻せば、終了も元の値に戻ります）。
        // （1.5.0 以前から「加速するバッファ閾値」を変えていた場合は、更新後に common.js の
        //   移行が終了を開始と同じ値で保存するので、ここに頼らずとも更新前と同じ動きが保たれます。）
        for (const key of CAPPED) out[key] = Math.min(out[key], out[KEYS[key].cap]);
        return out;
    }

    /**
     * ホスト名から、対応サイトのどれに当たるかを判定する。
     * @param {string} [host=location.hostname] 判定したいホスト名
     * @returns {string|null} サイト ID。対応外なら null
     */
    const siteOf = (host = location.hostname) =>
        SITE_IDS.find((site) => SITES[site].host.test(host)) ?? null;

    // 組み立てた道具一式を、いったんグローバルの一時変数に置きます。
    // この直後に読み込まれる common.js がこれを受け取り、変数ごと削除します。
    // `??=` は「左が null / undefined のときだけ代入する」演算子で、
    // 二重読み込み時に上書きしてしまうのを防いでいます。
    globalThis.__slipstreamliveSchema ??= { KEYS, SITES, GRANTS, fix, settingsOf, siteOf };
})();
