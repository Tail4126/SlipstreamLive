// SPDX-License-Identifier: Apache-2.0 OR MIT
/**
 * =============================================================================
 * adapters/douyin.js — 抖音（Douyin。中国版 TikTok）の直播専用の「アダプター」（live.douyin.com）
 * =============================================================================
 *
 * ■ 抖音のプレーヤー（2026 年 12 月 6 日、Chrome 160 で確認）
 *   直播間（live.douyin.com/<数字>）のプレーヤーは .douyin-player（xgplayer 系）で、
 *   映像は HTTP-FLV（pull-flv-*.douyincdn.com）で 0.02〜0.15 秒刻みに途切れなく届きます。
 *   TikTok LIVE と同じ作りで、再生の方式も同じく 2 つあります。
 *     - WebCodecs 方式 … Chrome で CPU が 6 コア以上のとき。<video> は MediaStream を映すだけで、
 *                        playbackRate が効かず、buffered も空です（8 コアで確認）
 *     - MSE 方式       … それ以外。<video> の src は blob: で、playbackRate も buffered もそのまま使えます
 *   ページのスクリプトより先に navigator.hardwareConcurrency を 4 に見せると MSE 方式になり、
 *   1.5 倍を指定すると 1.498 倍で進み、バッファが 4.1 秒から 2.1 秒へ減りました（等倍に戻すと 2.1 秒前後で安定）。
 *   そこで TikTok と同じく、設定「Chrome での速度変更を有効にする」（forceMse、既定はオン）で
 *   shared/util.js の steerCores() を使います。
 *
 * ■ 対象のページ
 *   live.douyin.com の直播間のページ（/<数字>）だけです。トップページ（/）やカテゴリーのページの
 *   プレビューには触りません。
 *   抖音の本体（www.douyin.com）のおすすめ（推荐）・フォロー（关注）にも直播が流れますが、対象にしません。
 *   ログインが必要で（日本からはログインできない）確かめられないことと、steerCores() がページ全体に効き、
 *   短い動画の再生にも影響するためです。本体の直播の URL（www.douyin.com/root/live/<数字>）は
 *   live.douyin.com/<数字> へ転送されるので、そちらで動きます。
 *
 * ■ 3 画面モード（三屏模式。2026 年 12 月 23 日に確認）
 *   縦長の直播を横に 3 つ並べて見せる機能です。映像は canvas（.douyin-player-triple-video の中）に描かれ、
 *   もとの <video> は display:none（大きさ 0）のまま再生を続けます。速度を変えれば canvas の映像もそのとおりに進みます。
 *   <video> の大きさではどれが映っているか分からないので、find() はプレーヤーの外枠の面積で選びます。
 *   このモードは覚えられていて、次に開いた直播間でも最初から 3 画面になります。
 *
 * ■ ライブ判定と遅延について
 *   - 同じページのまま次の直播へ切り替わることに備え、TikTok と同じく <video> の再生ソースが
 *     入れ替わったことを「別の配信になった」合図にします。
 *   - 抖音も配信元からの総遅延を教えてくれないため、遅延バッジには「受信済みの末尾から、どれだけ
 *     遅れて再生しているか」を出します。直播には巻き戻し（DVR）が無いので、常に最前線にいるものとして扱います。
 *   - 抖音のプレーヤーは、自分でも再生速度を変えて遅れを詰めます。2027 年 1 月 2 日の実測では、開いた直後に 1.1 倍を指定し、
 *     残量が 2 秒を切ると 1 倍に戻しました（2026 年 12 月 6 日に確認したときは、変えることはありませんでした）。
 *     respectUserRate: false なので、inject.js がその書き込みを受け止めて無視し、速度はこの拡張機能だけが決めます。
 *
 * ■ アダプターの役割については adapters/youtube.js の冒頭コメントを参照。
 */
(() => {
    'use strict';

    const util = globalThis.__slipstreamliveUtil;
    if (!util) return;

    const { registerSite, steerCores, bufferedLatency, visibleArea, ENDLESS, BADGE_STYLE_PLAIN } = util;

    /** このアダプターを使うホスト名。 */
    const HOST = /^live\.douyin\.com$/;

    /** live.douyin.com の直播間のページ（/<数字>）を見分ける正規表現。 */
    const ROOM_PATH = /^\/\d+\/?$/;

    /** ライブのプレーヤーの外枠。 */
    const PLAYER = '.douyin-player';

    /**
     * バッジを並べる場所（コントロールバー左側の、再生・再読み込みボタンが並ぶ箱）。
     * 抖音のクラス名には自動生成のもの（8 文字の英数字）と、意味のある douyin-player-* があり、
     * 変わりにくい後者を使います。
     */
    const CONTROLS = '.douyin-player-controls-left';

    /** つかんでいる video が健在でも、念のため探し直す間隔（ミリ秒）。 */
    const RECHECK_MS = 500;

    /**
     * デバッグモードかどうか（inject.js の debugging() と同じ判定）。
     * @returns {boolean}
     */
    const debugging = () => {
        try { return window.__slipstreamliveDebug === true; }
        catch { return false; }
    };

    // ページのスクリプトより先に動く必要があるため、読み込まれた時点ですぐに差し替えます
    // （background.js が document_start で登録します）。
    if (HOST.test(location.hostname)) steerCores();

    /**
     * 抖音用アダプターを生成する。
     * @returns {object} アダプターオブジェクト
     */
    function douyin() {
        /** @type {HTMLVideoElement|null} 現在の video 要素 */
        let video   = null;
        /** @type {number} 最後に video を探した時刻 */
        let checkAt = -Infinity;
        /** @type {object|string|null} 最後に見た再生ソース（srcObject か currentSrc） */
        let source  = null;
        /** @type {number} 再生ソースが入れ替わった回数。media() の id に混ぜて、配信の切り替わりを知らせます */
        let swaps   = 0;
        /** @type {boolean} WebCodecs 方式を見つけたことを、デバッグログに出し終えたか */
        let warned  = false;

        /** media() / status() の結果の入れ物（呼ぶたびに作らず、中身だけ書き換えて返します）。 */
        const current = { id: '', live: false };
        const stat    = { latency: NaN, atHead: true };

        /**
         * いちばん大きく映っている直播の video を探す。毎フレーム呼ばれます。
         *
         * 直播間には、映っているプレーヤー（LivePlayer_LivingPlayer）のほかに、次の直播のために
         * 先に作っておく大きさ 0 のプレーヤー（LivePlayer_PreCreatePlayer）があります。
         * 見えている面積で選ぶので、後者は選ばれません。
         * 面積は <video> ではなくプレーヤーの外枠で測ります。3 画面モードでは <video> の大きさが 0 になるためです
         * （このファイルの冒頭を参照）。同じプレーヤーの中に <video> が 2 つ以上あって並んだときは、
         * <video> 自身の見えている面積が大きいほうを選びます（隠れている古い <video> を選ばないため）。
         * @returns {HTMLVideoElement|null} 見つかった video 要素
         */
        function find() {
            if (!ROOM_PATH.test(location.pathname)) {
                video = null;
                return null;
            }

            const now = performance.now();
            if (video?.isConnected && now - checkAt < RECHECK_MS) return video;
            checkAt = now;

            // 外枠のクラス名が変わってもひとまず動き続けられるよう、見つからなければページ全体から探します。
            let nodes = document.querySelectorAll(`${PLAYER} video`);
            if (!nodes.length) nodes = document.querySelectorAll('video');

            let best = null;
            let size = 0;
            let own  = 0;
            for (const node of nodes) {
                const value = visibleArea(node.closest(PLAYER) ?? node) * (node.paused ? 0.5 : 1);
                const shown = visibleArea(node);
                if (value > size || (value > 0 && value === size && shown > own)) { best = node; size = value; own = shown; }
            }
            video = best ?? (video?.isConnected ? video : null);
            return video;
        }

        /**
         * 見張る範囲（直播間のページ）の中にいるか。
         * @returns {boolean} 範囲の中なら true
         */
        function inScope() {
            return ROOM_PATH.test(location.pathname);
        }

        /**
         * この video が WebCodecs 方式（MediaStream を映しているだけ）かどうか。
         * @param {HTMLVideoElement} node 対象の video 要素
         * @returns {boolean} WebCodecs 方式なら true
         */
        function webcodecs(node) {
            const hit = node.srcObject instanceof MediaStream;
            if (hit && !warned && debugging()) {
                warned = true;
                console.log('[slipstreamlive]', 'douyin: the WebCodecs player is in use, so playbackRate has no effect.'
                    + ' Turn on "Allow speed changes in Chrome" on the Douyin tab, then reload the page.');
            }
            return hit;
        }

        return {
            // 抖音の直播には速度変更のメニューが無いため、ユーザーの手動設定を気にする必要がありません。
            respectUserRate: false,

            // FLV の映像が小刻みに途切れなく届くため、バッファはほぼ連続しています（TikTok と同じ 0.5 秒）。
            gap: 0.5,

            badgeClass: '',
            badgeStyle: BADGE_STYLE_PLAIN,

            /** 配信の切り替わりの検知は media() が自分で行うため、何もしません。 */
            reset() { },

            root: () => video?.closest(PLAYER) ?? video?.parentElement ?? null,

            video: find,

            /**
             * 現在再生中のメディアの情報を返す。
             * ライブとみなすのは、見張る範囲の中で（inScope()）、WebCodecs 方式ではなく、動画の長さが無限（不明を含む）のとき。
             * @returns {{ id: string, live: boolean }}
             */
            media() {
                const node = video;
                const path = `${location.hostname}${location.pathname}`;

                const src = node ? (node.srcObject ?? node.currentSrc) : null;
                if (src !== source) {
                    source = src;
                    swaps += 1;
                }

                const duration = node?.duration ?? NaN;
                current.id   = `${path}#${swaps}`;
                current.live = node !== null && inScope() && !webcodecs(node)
                    && (Number.isNaN(duration) || duration >= ENDLESS);
                return current;
            },

            /**
             * 現在の遅延（受信済みの末尾 − 再生位置）と、ライブ最前線にいるかを返す。
             * @returns {{ latency: number, atHead: boolean }}
             */
            status() {
                stat.latency = bufferedLatency(video);
                stat.atHead  = true;
                return stat;
            },

            /**
             * このサイトが必要とするバッファの目安（秒）。
             * TikTok と同じく FLV が 0.02〜0.15 秒刻みで届くため（実測）、統計の窓の下限と同じ 1 秒にしています。
             * @returns {number}
             */
            needs: () => 1,

            /**
             * バッジを差し込みたい場所（コントロールバー左側の箱）を返す。
             * 操作していない間、抖音はコントロールバーを下へずらして隠すので、バッジもそれに合わせて隠れます。
             * @returns {Element|null} 見つからなければ null（本体側が代替の枠を作る）
             */
            host() {
                return video?.closest(PLAYER)?.querySelector(CONTROLS) ?? null;
            },
        };
    }

    // このアダプターを「douyin」という ID で登録する。
    registerSite('douyin', HOST, douyin);
})();
