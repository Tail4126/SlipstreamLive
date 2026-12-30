// SPDX-License-Identifier: Apache-2.0 OR MIT
/**
 * =============================================================================
 * clock/core.js — 再生バーに「配信当時の時刻」を出す共通の仕組み
 * =============================================================================
 *
 * ■ このファイルは何をするもの？
 *   配信サイトの再生バーに、いま映っている場面が実際に配信された日時を表示します。
 *     - アーカイブ（録画・見逃し）… 配信開始時刻 ＋ 再生位置
 *     - ライブ                     … その時点の時刻か、場面ごとに記録された時刻（設定により、配信開始からの経過時間も）
 *   あわせて、各サイト標準の再生バーを動画に重ねずに常に表示する機能（pinControls）も受け持ちます。
 *   どちらも OnAir Clock（1.2.0）から移植したもので、速度の制御（inject.js）とは独立して動きます。
 *
 * ■ 読み込まれる場所
 *   隔離ワールド（ISOLATED）。shared/schema.js・common.js・content.js より後に、
 *   clock/<サイト ID>.js と clock/<サイト ID>.css と組で読み込まれます。
 *     - YouTube・Twitch・ツイキャス・TikTok … manifest の content_scripts（run_at: document_end）
 *     - DAZN・Kick・ABEMA・抖音・ニコニコ生放送 … 許可が付いたあと、background.js が登録する `<id>-clock`
 *   読み込むアドレスは shared/schema.js の SITES の clock にまとめてあります。
 *   document_end にしているのは、document_start で動く common.js（道具箱 SLPSTRM）が
 *   必ず先に読み込まれているようにするためです（別々の登録のスクリプトどうしの順番は保証されません）。
 *
 * ■ 各サイトのスクリプトの書き方
 *   clock/<サイト ID>.js は、先頭で SLPSTRM_CLOCK.claim() を確かめてから（2 回目の読み込みを飛ばすため）、
 *   SLPSTRM_CLOCK.start() に次のものを渡すだけで動きます。
 *     video                  本編の video 要素に合う CSS セレクタ（プレビューやミニプレイヤー、広告を除く）
 *     read(video)            表示する内容 { time: Date, elapsed: 配信経過時間（ミリ秒、省略可） }。
 *                            表示しないときは null
 *     place(clock, video)    時計の要素を再生バーに置く。置き場所がなければ false を返す。
 *                            SlipstreamLive のバッジと同じ入れ物に置くときは dock() を使い、バッジの左に並べます
 *     tick(video, settings)  （省略可）更新のたびに呼ぶサイト独自の処理（再生バーの常時表示など）
 *     settle(settings)       （省略可）設定を読み込んだとき・変わったときに呼ぶ処理（常時表示をやめたときの後始末など）
 *   start() が返す update() を呼ぶと、再生位置が進むのを待たずに表示を更新します。
 *
 * ■ CSS への伝え方
 *   設定は <html> の属性にも書き、clock/<サイト ID>.css はこの属性があるときだけ効くように書きます
 *   （CSS は拡張機能が読み込んだ時点で常にページに入っているため、属性が無いときは何も変えないこと）。
 *     data-slpstrm-clock          … 時刻を表示する
 *     data-slpstrm-clock-elapsed  … 時刻を表示し、かつ配信経過時間も表示する
 *     data-slpstrm-clock-pin      … 標準の再生バーを常に表示する
 *   時計の要素は <span class="slpstrm-clock"> です。
 *
 * ■ 拡張機能が更新・無効化・削除されたら
 *   本体との接続が切れたことに気付いた時点で、時計と属性を取り除いて手を引きます（content.js と同じ考え方）。
 */
globalThis.SLPSTRM_CLOCK ??= (() => {
    'use strict';

    /** 本体との接続が切れていないかを確かめる間隔（ミリ秒）。content.js の LIVENESS_MS と同じです。 */
    const LIVENESS_MS = 2000;

    /** <html> に付ける属性の名前（上の説明を参照）。 */
    const ATTR_CLOCK   = 'data-slpstrm-clock';
    const ATTR_ELAPSED = 'data-slpstrm-clock-elapsed';
    const ATTR_PIN     = 'data-slpstrm-clock-pin';

    /** 時計の要素に付けるクラス名。 */
    const CLASS = 'slpstrm-clock';

    /**
     * 2 桁にそろえる。
     * @param {number} number 数
     * @returns {string} "05" のような文字列
     */
    const pad2 = (number) => String(number).padStart(2, '0');

    /**
     * 表示形式の記号 → 日時からその部分の文字列を作る関数。
     * 時刻はブラウザのタイムゾーンで表します。
     * @type {Record<string, (date: Date) => string>}
     */
    const DATE_PARTS = {
        YYYY: (date) => String(date.getFullYear()),
        YY:   (date) => String(date.getFullYear()).slice(-2),
        Y:    (date) => String(date.getFullYear()).slice(-2),
        MMMM: (date) => date.toLocaleDateString('en-US', { month: 'long' }),
        MMM:  (date) => date.toLocaleDateString('en-US', { month: 'short' }),
        MM:   (date) => pad2(date.getMonth() + 1),
        M:    (date) => String(date.getMonth() + 1),
        DDDD: (date) => date.toLocaleDateString('en-US', { weekday: 'long' }),
        DDD:  (date) => date.toLocaleDateString('en-US', { weekday: 'short' }),
        DD:   (date) => pad2(date.getDate()),
        D:    (date) => String(date.getDate()),
        AAAA: (date) => date.toLocaleDateString('ja-JP', { weekday: 'long' }),
        AAA:  (date) => date.toLocaleDateString('ja-JP', { weekday: 'short' }),
        hh:   (date) => pad2(date.getHours()),
        h:    (date) => String(date.getHours()),
        mm:   (date) => pad2(date.getMinutes()),
        m:    (date) => String(date.getMinutes()),
        ss:   (date) => pad2(date.getSeconds()),
        s:    (date) => String(date.getSeconds()),
    };

    /** 同じ文字の記号は長いものを先に書きます（"MMMM" を "MM" 2 つと読まないため）。 */
    const DATE_PART_PATTERN = /YYYY|YY|Y|MMMM|MMM|MM|M|DDDD|DDD|DD|D|AAAA|AAA|hh|h|mm|m|ss|s/g;

    /**
     * 表示形式に従って日時を文字列にする。記号以外の文字はそのまま残します。
     * 例: formatDate('[YYYY/MM/DD hh:mm:ss]', date) → "[2026/03/05 09:05:07]"
     * 設定画面のプレビューも、この関数を使います（popup.html が読み込みます）。
     * @param {string} format 表示形式
     * @param {Date} date 日時
     * @returns {string} 表示する文字列
     */
    const formatDate = (format, date) => format.replace(DATE_PART_PATTERN, (symbol) => DATE_PARTS[symbol](date));

    /**
     * 経過時間（ミリ秒）を "1:02:03" の形にする。時は 24 を超えても桁上げしません。
     * 負の値（端末の時計のずれなど）は 0 にします。
     * @param {number} milliseconds 経過時間
     * @returns {string} 表示する文字列
     */
    function formatElapsed(milliseconds) {
        const seconds = Math.max(0, Math.floor(milliseconds / 1000));
        const hours   = Math.floor(seconds / 3600);
        const minutes = Math.floor(seconds / 60) % 60;
        return `${hours}:${pad2(minutes)}:${pad2(seconds % 60)}`;
    }

    /**
     * 再生時間の表示を秒にする。"1:23"、"01:23:45"、"1:02:03:04"（日:時:分:秒）に対応します。
     * @param {string|null|undefined} text 再生時間の表示
     * @returns {number|null} 秒。時間の表示でなければ null
     */
    function parseTimecode(text) {
        if (!/^\d+(:\d+){1,3}$/.test(text ?? '')) return null;
        const units = [1, 60, 60 * 60, 24 * 60 * 60]; // 右から 秒・分・時・日
        return text.split(':').reverse().reduce((total, part, i) => total + Number(part) * units[i], 0);
    }

    /**
     * SlipstreamLive のバッジ（速度・遅延・残量。inject.js が再生バーに入れる <button>）。
     * 同じ入れ物の中では、時計をこれらの左に置きます（dock() を参照）。
     */
    const BADGES = ':scope > :is(._slipstreamlive_playbackrate, ._slipstreamlive_latency, ._slipstreamlive_health)';

    /**
     * 時計を入れ物の末尾に置く。ただし SlipstreamLive のバッジが入っていれば、その左隣に置きます。
     * こうすると左から「配信経過時間・時刻（時計の要素）→ 再生速度 → 遅延 → 残量」の順に並びます。
     *
     * 置き場所が既に正しければ何もしません。時計とバッジが互いに「末尾へ移す」を繰り返して
     * 動き続けることがないよう、バッジの側（inject.js）は消えたときと入れ物が変わったときにしか動かず、
     * 時計の側はバッジの左隣を目指します。
     * @param {HTMLElement} clock 時計の要素
     * @param {Element} container 入れ物（再生バーの左側など）
     * @returns {void}
     */
    function dock(clock, container) {
        const badge = container.querySelector(BADGES);
        if (badge) {
            if (clock.nextElementSibling !== badge) badge.before(clock);
        } else if (container.lastElementChild !== clock) {
            container.append(clock);
        }
    }

    /** @type {{ update: () => void }|null} 動いている時計（1 つのページに 1 つだけ） */
    let running = null;

    /** @type {boolean} サイトのスクリプトが動き始めたか（claim() を参照） */
    let claimed = false;

    /**
     * サイトのスクリプトの先頭で呼び、このページで最初の 1 回だけ true を返す。
     *
     * 許可した直後に background.js が開いているタブへ入れたスクリプトと、その後に登録が効いたものが
     * 重なるなど、同じページでサイトのスクリプトが 2 回動くことがあります。2 回目はイベントの登録なども
     * まとめて飛ばすため、start() の手前で確かめます。いちばん外側のフレームでなければ常に false です。
     * @returns {boolean} 動かしてよければ true
     */
    function claim() {
        if (claimed || window !== window.top) return false;
        claimed = true;
        return true;
    }

    /**
     * 再生バーに時計を出す仕組みを動かす。
     *
     * 同じページで 2 回呼ばれたとき（許可した直後に background.js が開いているタブへ入れたものと、
     * その後に登録が効いたものが重なったときなど）は、2 回目は何もせず最初の時計を返します。
     * @param {{ video: string, read: (video: HTMLVideoElement) => ({ time: Date, elapsed?: number|null }|null),
     *     place: (clock: HTMLElement, video: HTMLVideoElement) => boolean,
     *     tick?: (video: HTMLVideoElement, settings: Record<string, unknown>) => void,
     *     settle?: (settings: Record<string, unknown>) => void }} site サイトごとの処理
     * @returns {{ update: () => void }|null} 時計。動かせないときは null
     */
    function start(site) {
        if (running) return running;

        // いちばん外側のフレームだけで動かします（manifest も background.js も外側のフレームにしか入れませんが、念のため）。
        if (window !== window.top) return null;

        const { api, store, log, alive, siteOf, settingsOf } = globalThis.SLPSTRM ?? {};
        if (!settingsOf || !siteOf) {
            console.warn('[slipstreamlive] clock: common.js が読み込まれていません');
            return null;
        }
        const siteId = siteOf();
        if (!siteId) return null;

        // 拡張機能の更新前のスクリプトが残した時計があれば消します。
        for (const old of document.querySelectorAll(`.${CLASS}`)) old.remove();

        const clock = document.createElement('span');
        clock.className = CLASS;

        /** @type {Record<string, unknown>|null} いまの設定。読み込むまでは null */
        let settings = null;
        /** @type {HTMLVideoElement|null} 最後に再生位置が進んだ本編の video 要素 */
        let video = null;
        /** @type {boolean} 本体との接続が切れて、手を引いたか */
        let dead = false;

        /**
         * 時刻の表示か再生バーの常時表示のどちらかが有効か。どちらも無効なら何もしません。
         * @returns {boolean} 有効なら true
         */
        const active = () => Boolean(settings && (settings.clock || settings.pinControls));

        /**
         * 設定を <html> の属性に写す（CSS が見る）。
         * @returns {void}
         */
        function mark() {
            const root = document.documentElement;
            if (!root) return;
            const on = Boolean(settings?.clock) && !dead;
            root.toggleAttribute(ATTR_CLOCK, on);
            root.toggleAttribute(ATTR_ELAPSED, on && Boolean(settings.clockElapsed));
            root.toggleAttribute(ATTR_PIN, Boolean(settings?.pinControls) && !dead);
        }

        /**
         * 表示を更新する。本編の再生位置が進むたびと、設定が変わったときに呼びます。
         * @returns {void}
         */
        function update() {
            if (dead || !active() || !video?.isConnected) {
                clock.remove();
                return;
            }
            try {
                site.tick?.(video, settings);

                const shown = settings.clock ? site.read(video) : null;
                if (!shown || !site.place(clock, video)) {
                    clock.remove();
                    return;
                }
                let text = formatDate(settings.clockFormat, shown.time);
                if (settings.clockElapsed && shown.elapsed != null) text = `${formatElapsed(shown.elapsed)} ${text}`;
                if (clock.textContent !== text) clock.textContent = text;
            } catch (error) {
                // サイトの作りが変わって読み取りに失敗しても、ページの動作は止めません。
                clock.remove();
                log.say('clock', error);
            }
        }

        /**
         * 保存データからこのサイト用の設定を組み立てて反映する。
         * @param {Record<string, unknown>} data storage から読んだ生の設定データ
         * @returns {void}
         */
        function apply(data) {
            settings = settingsOf(data, siteId);
            mark();
            try {
                site.settle?.(settings);
            } catch (error) {
                log.say('clock', error);
            }
            update();
        }

        /**
         * 本体との接続が切れたら、時計と属性を取り除いて手を引く。
         * @returns {void}
         */
        function retire() {
            dead = true;
            clock.remove();
            mark();
        }

        // 設定画面で値が変わったら、その場で反映します。
        api.storage.onChanged.addListener((changes, area) => {
            if (area === 'local' && changes.settings && !dead) apply(changes.settings.newValue);
        });
        store.get('settings').then((data) => {
            // 待っている間に onChanged が先に届いていたら、古い値で上書きしません。
            if (settings === null) apply(data);
        });

        // 本編の再生位置が進むたび（シークしたときも）に表示を更新します。
        // 捕捉（第 3 引数 true）で受けるのは、timeupdate が泡立たない（親へ伝わらない）イベントだからです。
        document.addEventListener('timeupdate', (event) => {
            if (dead || !(event.target instanceof HTMLVideoElement) || !event.target.matches(site.video)) return;
            video = event.target;
            update();
        }, true);

        const liveness = setInterval(() => {
            if (alive()) return;
            clearInterval(liveness);
            retire();
        }, LIVENESS_MS);

        running = { update };
        return running;
    }

    return { claim, start, dock, formatDate, formatElapsed, parseTimecode };
})();
