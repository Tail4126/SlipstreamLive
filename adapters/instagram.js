// SPDX-License-Identifier: Apache-2.0 OR MIT
/**
 * =============================================================================
 * adapters/instagram.js — Instagram Live 専用の「アダプター」
 * =============================================================================
 *
 * ■ このサイトも、DAZN・Kick・ABEMA・抖音と同じく許可制で読み込まれる
 *   ユーザーが設定画面の「このサイトで有効にする」で www.instagram.com へのアクセスを許可したときに、
 *   background.js が scripting.registerContentScripts() で「shared/util.js → このファイル → inject.js」を
 *   MAIN world に登録します。許可が無いあいだは、どのページにも読み込まれません。
 *
 * ■ Instagram のプレーヤー（2026 年 12 月 30 日、Chrome で確認）
 *   Facebook と同じ Meta 製のプレーヤーですが、種類が違います（comet_oz）。映像は MSE（blob: の URL）で
 *   <video> に流れ、playbackRate も buffered もそのまま使えます。1.25 倍を指定すると、残量の波の底が
 *   約 12 秒から 6 秒ほどまで下がり、その間にプレーヤーがシークしたり止まったりすることはありませんでした。
 *   プレーヤーが自分で速度を変えることもありませんでした。
 *
 * ■ 動画の長さ（duration）が有限
 *   ほかのサイトのライブは duration が Infinity ですが、Instagram のライブは「配信の最新地点」を表す有限の値で、
 *   データが届くたびに伸びていきます（実測で 12252 秒 → 12402 秒 …）。そのため長さではライブと録画を見分けられません。
 *   そこで次の 2 つがそろったときにライブとみなします。
 *     1) アドレスがライブのページ（/<ユーザー名>/live/）
 *     2) プレーヤー自身が録画だと答えていない（shared/util.js の metaLive()。答えが分からないときは 1 だけで決めます）
 *   フィード・リール・ストーリーズなど、ほかのページの動画には触りません。
 *
 * ■ データの届き方
 *   2 秒のセグメントが 5 個ほど、約 10 秒ごとにまとまって届き、残量は約 10〜20 秒の大きな波になりました。
 *   4 個が続けて届き、1.6 秒おいて残りの 1 個が届く、という形のこともありました
 *   （確かめたのは同じ配信者の 2 回の配信だけなので、配信によって違う可能性があります）。
 *   波の 1 周期をまるごと見て底を判断できるよう、needs() はまとまりの大きさを測って返します（shared/util.js の burstMeter()）。
 *
 * ■ 遅延と巻き戻しについて
 *   遅延は「配信の最新地点（duration）− 再生位置」です。ライブに巻き戻し（DVR）は無いので、常に最前線にいるものとします。
 *
 * ■ バッジの位置
 *   ライブの画面には再生バーがありません。host() は常に null を返し、本体側がプレーヤーの左上に浮かべる枠を使います。
 *
 * ■ アダプターの役割については adapters/youtube.js の冒頭コメントを参照。
 */
(() => {
    'use strict';

    const util = globalThis.__slipstreamliveUtil;
    if (!util) return;

    const { registerSite, visibleArea, largest, burstMeter, metaLive, metaRoot, metaLatency, BADGE_STYLE_PLAIN } = util;

    /** このアダプターを使うホスト名。 */
    const HOST = /(^|\.)instagram\.com$/;

    /** ライブのページ（/<ユーザー名>/live/）を見分ける正規表現。 */
    const LIVE_PATH = /^\/[^/]+\/live\/?$/i;

    /** つかんでいる video が健在でも、念のため探し直す間隔（ミリ秒）。 */
    const RECHECK_MS = 500;

    /** データの届く周期がまだ測れていないときに使う値（秒）。実測の約 10 秒に合わせ、慎重に見積もります。 */
    const BURST_GUESS = 10;

    /** データの「まとまり 1 回ぶん」として数える上限（秒）。 */
    const BURST_MAX   = 20;

    /**
     * Instagram 用アダプターを生成する。
     * @returns {object} アダプターオブジェクト
     */
    function instagram() {
        /** @type {HTMLVideoElement|null} 現在の video 要素 */
        let video   = null;
        /** @type {number} 最後に video を探した時刻 */
        let checkAt = -Infinity;
        /** @type {object|string|null} 最後に見た再生ソース（srcObject か currentSrc） */
        let source  = null;
        /** @type {number} 再生ソースが入れ替わった回数。media() の id に混ぜて、配信の切り替わりを知らせます */
        let swaps   = 0;
        /** @type {object|string|null} 最後まで再生し終えた再生ソース。配信が終わったことの印です（finished() を参照） */
        let over    = null;

        /** データの届く周期を測る道具（shared/util.js）。 */
        const bursts = burstMeter(BURST_MAX);

        /** media() / status() の結果の入れ物（呼ぶたびに作らず、中身だけ書き換えて返します）。 */
        const current = { id: '', live: false };
        const stat    = { latency: NaN, atHead: true };

        /**
         * その video の再生ソースを返す。
         * @param {HTMLVideoElement|null} node 対象の video 要素
         * @returns {object|string|null} srcObject、無ければ currentSrc（blob: の URL）
         */
        const sourceOf = (node) => (node ? (node.srcObject ?? node.currentSrc) : null);

        /**
         * 最後まで再生し終えたとき（ended イベント）に、そのソースを「終わった配信」として覚える。
         * 配信が終わると「ライブ動画は終了しました」と出て、<video> は最後の場面のまま残り、再生ボタンで残りのバッファを
         * 見返せます（metaLive() は true のままでした）。それはもうライブではないので、以後は手を出しません。
         * @returns {void}
         */
        const finished = () => { over = sourceOf(video); };

        /**
         * つかむ video を乗り換え、終わりの見張りを付け替える。
         * @param {HTMLVideoElement|null} next 新しい video 要素
         * @returns {HTMLVideoElement|null} next をそのまま返す
         */
        function hold(next) {
            if (next !== video) {
                video?.removeEventListener('ended', finished);
                video = next;
                video?.addEventListener('ended', finished);
            }
            return video;
        }

        /**
         * ライブのページで、いちばん大きく映っている video を探す。毎フレーム呼ばれます。
         * ライブのページでなければ null を返し、inject.js を低頻度の見張りのまま休ませます。
         * @returns {HTMLVideoElement|null} 見つかった video 要素
         */
        function find() {
            if (!LIVE_PATH.test(location.pathname)) return hold(null);

            const now = performance.now();
            if (video?.isConnected && now - checkAt < RECHECK_MS) return video;
            checkAt = now;

            const best = largest(document.querySelectorAll('video'),
                (node) => visibleArea(node) * (node.paused ? 0.5 : 1));
            return hold(best ?? (video?.isConnected ? video : null));
        }

        return {
            // ライブの画面には速度変更のメニューが無いため、ユーザーの手動設定を気にする必要がありません。
            respectUserRate: false,

            // セグメントは切れ目なくつながって届いていたので、わずかな隙間だけをつながっているとみなします。
            gap: 0.5,

            badgeClass: '',
            badgeStyle: BADGE_STYLE_PLAIN,

            /** 配信が切り替わったら、測っていた周期を捨てます。 */
            reset: () => bursts.reset(),

            root: () => metaRoot(video) ?? video?.parentElement ?? null,

            video: find,

            /**
             * 現在再生中のメディアの情報を返す（ライブ判定はこのファイルの冒頭を参照）。
             * id に duration を混ぜないこと。ライブの間ずっと伸び続けるので、別の配信と取り違えます。
             * @returns {{ id: string, live: boolean }}
             */
            media() {
                const node = video;

                const src = sourceOf(node);
                if (src !== source) {
                    source = src;
                    swaps += 1;
                }

                current.id   = `${location.pathname.toLowerCase()}#${swaps}`;
                current.live = node !== null && Boolean(src) && src !== over
                    && LIVE_PATH.test(location.pathname) && metaLive(node) !== false;
                return current;
            },

            /**
             * 現在の遅延と、ライブ最前線にいるかを返す（ついでにデータの届く周期を測ります）。
             * @returns {{ latency: number, atHead: boolean }}
             */
            status() {
                bursts.measure(video);
                stat.latency = metaLatency(video);
                return stat;
            },

            /**
             * このサイトが必要とするバッファの目安（秒）。直近のまとまりのうち、いちばん大きいものに合わせます。
             * @returns {number}
             */
            needs: () => bursts.summary((steps) => Math.max(...steps), BURST_GUESS),

            /** 再生バーが無いので、本体側の代替の枠を使います。 */
            host: () => null,
        };
    }

    // このアダプターを「instagram」という ID で登録する。
    registerSite('instagram', HOST, instagram);
})();
