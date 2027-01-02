// SPDX-License-Identifier: Apache-2.0 OR MIT
/**
 * =============================================================================
 * adapters/dazn.js — DAZN 専用の「アダプター」
 * =============================================================================
 *
 * ■ このサイトは許可制で読み込まれる（Kick・ABEMA など、DAZN より後に足したサイトも同じ）
 *   YouTube・Twitch・ツイキャス・TikTok と違い、DAZN のスクリプトは manifest に書いていません。
 *   ユーザーが設定画面の「このサイトで有効にする」で www.dazn.com へのアクセスを許可したときに、
 *   background.js が scripting.registerContentScripts() で
 *   「shared/util.js → このファイル → inject.js」を MAIN world に登録します（並びは manifest と同じ）。
 *   許可が無いあいだは、このファイルはどのページにも読み込まれません。
 *
 * ■ DAZN のプレーヤー
 *   Web 版の DAZN は、自社のプレーヤー（peng）の中で dash.js を使って MPEG-DASH を再生します。
 *   peng はプレーヤーの外枠を次の形で組み立て、<video> は PLAYER_SOLUTION の中に置きます。
 *
 *     div.player-root[data-test-id="PLAYER_ROOT"]
 *       ├ div.player-solution[data-test-id="PLAYER_SOLUTION"] … ここに <video>
 *       ├ div.player-ui[data-test-id="PLAYER_UI"]
 *       └ div.ad-wta
 *
 *   data-test-id とクラス名のどちらかが残っていれば見つけられるよう、両方で探します。
 *   複数の試合を並べて見る「マルチビュー」では外枠が並ぶので、いちばん大きく映っていて
 *   音が出ている <video> を選びます（音を出している試合が、いま見ている試合のため）。
 *
 * ■ ライブ判定と遅延について
 *   - DAZN のライブは、動画の長さ（duration）が 2^32 秒という極端に大きな値になります
 *     （ふつうの dash.js では Infinity）。見逃し配信やハイライトは長さが決まっているので、
 *     長さが ENDLESS 以上のものだけをライブとします。
 *   - DAZN のライブの多くは、再生位置（currentTime）が「1970 年からの経過秒数」にそろっています。
 *     そこで遅延は「今の時刻 − 再生位置」、つまり現実の時刻から何秒遅れて見ているかを表示します
 *     （YouTube・Twitch の配信元からの遅延に相当）。再生位置がそろっていないチャンネルでは、
 *     「受信済みの末尾 − 再生位置」を表示します（TikTok と同じ。求め方の詳細は shared/util.js の dashLag() を参照）。
 *   - DAZN のライブは巻き戻し（「最初から見る」など）ができるので、最前線にいるかどうかは
 *     tracker で推定します（ツイキャス・Twitch と同じ）。ただし「受信済みの末尾 − 再生位置」で
 *     求めているときは巻き戻しを見分けられないため、常に最前線にいるものとして扱います。
 *   - 必要なバッファの目安（needs）は、バッファの末尾が 1 回に伸びる幅（＝セグメント 1 個の長さ）
 *     を測って求めます。DAZN は配信によって低遅延の設定を使い分けているため、決め打ちにしていません。
 *
 * ■ DAZN で加速すると何が起きるか（実測）
 *   DAZN の dash.js は、配信の最新地点がずっと先にあっても、バッファを約 12 秒までしか先読みしません。
 *   そのため加速しても、最前線に追いつくまではバッファが減らず（dash.js が読み足すため）、
 *   遅延だけが縮みます。2026 年 10 月にライブ TV（NFL Network）で試すと、開いた直後に約 40 秒だった
 *   遅延が、約 1 分半で約 19 秒まで縮み、そこから先はバッファが 1〜4 秒になって通常速度に落ち着きました。
 *
 * ■ バッジの位置
 *   コントロールバー下段の左側（再生・10 秒戻し・音量・現在時刻）の末尾に並べます（host() を参照）。
 *   コントロールバーはマウスを乗せたときだけ表示されるので、バッジも一緒に現れたり隠れたりします。
 *
 * ■ アダプターの役割については adapters/youtube.js の冒頭コメントを参照。
 */
(() => {
    'use strict';

    const util = globalThis.__slipstreamliveUtil;
    if (!util) return;

    const { registerSite, visibleArea, largest, dashLag, segmentMeter, ENDLESS, BADGE_STYLE_PLAIN } = util;

    /** このアダプターを使うホスト名。 */
    const HOST = /(^|\.)dazn\.com$/;

    /** プレーヤーの外枠（peng の PLAYER_ROOT）。 */
    const ROOT = '[data-test-id="PLAYER_ROOT"], .player-root';

    /** 本編の <video>（peng の PLAYER_SOLUTION の中）。 */
    const VIDEOS = '[data-test-id="PLAYER_SOLUTION"] video, .player-solution video';

    /**
     * コントロールバーの中の、現在時刻の表示と音量ボタン。
     * DAZN の data-test-id は「VOLUME_BUTTON VOLUME_BUTTON_UNMUTED」のように状態を表す語が
     * 空白区切りで続くため、`~=`（空白で区切られた語のどれかが一致）で探します。
     * クラス名は自動生成で変わるため使いません。
     */
    const TIME   = '[data-test-id~="CURRENT_TIME"]';
    const VOLUME = '[data-test-id~="VOLUME_BUTTON"]';

    /**
     * 10 秒戻しのボタン。現在時刻の表示は再生が始まるまで作られないので、それまでの目印に使います
     * （2026 年 12 月に確認。読み込み中のコントロールバーには、再生・10 秒戻し・10 秒送り・音量だけがありました）。
     */
    const SKIP   = '[data-test-id~="BUTTON_SKIP_BACK"]';

    /** 現在時刻の表示（または音量ボタン）から、ボタンが並ぶ箱まで何階層まで上へたどるか。 */
    const CLIMB = 4;

    /** つかんでいる video が健在でも、念のため探し直す間隔（ミリ秒）。 */
    const RECHECK_MS = 500;

    /**
     * セグメント 1 個の長さがまだ測れていないときに使う値（秒）。
     * DAZN の DASH は 2 秒前後の短いセグメントで届くため、2 秒にしています
     * （2026 年 10 月にライブ TV で測ると、チャンネルによって 2.0 秒と 2.6 秒でした）。
     */
    const SEGMENT_GUESS = 2;

    /**
     * バッファの末尾の伸びを「セグメント 1 個ぶん」として数える上限（秒）。shared/util.js の segmentMeter() に渡します。
     * これより大きい伸びは、シークの直後などで、セグメントの長さとは関係ありません。
     */
    const STEP_MAX = 15;

    /**
     * 数値の配列の中央値を求める（元の配列は並べ替えません）。
     * @param {number[]} values 値の配列（空でないこと）
     * @returns {number} 中央値
     */
    function median(values) {
        const sorted = [...values].sort((a, b) => a - b);
        const mid = sorted.length >> 1;
        return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    }

    /**
     * DAZN 用アダプターを生成する。
     * @returns {object} アダプターオブジェクト
     */
    function dazn() {
        /** @type {HTMLVideoElement|null} 現在の video 要素 */
        let video   = null;
        /** @type {number} 最後に video を探した時刻 */
        let checkAt = -Infinity;

        /**
         * @type {object|string|null} 最後に見た再生ソース（srcObject、無ければ currentSrc の blob: URL）。
         * 同じ <video> のまま別の配信へ切り替わったことに気付くために使います。
         */
        let source  = null;
        /** @type {number} 再生ソースが入れ替わった回数。media() の id に混ぜて、配信の切り替わりを知らせます */
        let swaps   = 0;

        /** セグメントの長さを測る道具（shared/util.js）。 */
        const segments = segmentMeter(STEP_MAX);

        /**
         * 遅延を求め、巻き戻し視聴中かどうかを判定する道具（求め方は shared/util.js の dashLag() を参照）。
         * DAZN のライブの多くは再生位置が 1970 年からの経過秒数なので、「今の時刻 − 再生位置」になります。
         * 2026 年 10 月にライブ TV（NFL Network）で測ると、開いた直後は約 40 秒で、加速して最前線に追いつくと
         * 約 19 秒になりました。そろっていないチャンネル（同じ月の実測で、再生位置が約 5,400 万秒のもの）では、
         * バッファから求めます。シーク可能範囲は、ライブでも [0, 2^32] で末尾が配信の最新地点を表さないため、
         * 末尾が ENDLESS より小さいときだけ使います。
         */
        const lag = dashLag(ENDLESS);

        /**
         * media() の結果の入れ物。制御ループから頻繁に呼ばれるので、
         * 呼ぶたびに作らず中身だけ書き換えて返します。
         */
        const current = { id: '', live: false };

        /**
         * 再生が詰まったとき（waiting イベント）に、遅延の記録をやり直す。
         * 詰まっている間は遅延が伸びるので、そのまま比べると「巻き戻して見ている」と取り違えるためです
         * （videoWatcher を使うツイキャス・Twitch と同じ扱い。ユーザー操作のシーク中は除きます）。
         * @returns {void}
         */
        const stalled = () => {
            if (video && !video.seeking) lag.restart();
        };

        /**
         * 本編の video を探す。毎フレーム呼ばれます。
         *
         * 探し直しは、つかんでいる video がページから外れたときと、RECHECK_MS ごとだけです。
         * 画面に映っている面積が大きいものを選び、止まっているもの・音を消しているものは
         * 面積を半分に見積もります（マルチビューで、いま音を出して見ている試合を選ぶため）。
         * peng の外枠が見つからないときは、ページ全体の <video> から選びます
         * （DAZN が外枠の印を変えても、ひとまず動き続けられるようにするため）。
         * @returns {HTMLVideoElement|null} 見つかった video 要素
         */
        function find() {
            const now = performance.now();
            if (video?.isConnected && now - checkAt < RECHECK_MS) return video;
            checkAt = now;

            let nodes = document.querySelectorAll(VIDEOS);
            if (!nodes.length) nodes = document.querySelectorAll('video');

            const best = largest(nodes,
                (node) => visibleArea(node) * (node.paused ? 0.5 : 1) * (node.muted ? 0.5 : 1));

            // 画面内に見えるものが無ければ、つかんでいる video を（まだページにあれば）使い続けます。
            const next = best ?? (video?.isConnected ? video : null);

            // 入れ替わったら、詰まりの見張りを新しい video に付け替えます（古い要素に残すとメモリを手放せないため）。
            if (next !== video) {
                video?.removeEventListener('waiting', stalled);
                video = next;
                video?.addEventListener('waiting', stalled);
            }
            return video;
        }

        /**
         * 配信が切り替わったときの後始末。測っていたセグメントの長さと遅延の記録を捨てます。
         * @returns {void}
         */
        function forget() {
            lag.reset();
            segments.reset();
        }

        return {
            // DAZN のプレーヤーには速度変更のメニューがないため、ユーザーの手動設定を気にする必要がありません。
            // dash.js の追いつき機能（低遅延の配信で速度を上げ下げする）が書き換えても、横取りした側で受け止めます。
            respectUserRate: false,

            // dash.js は 1.5 秒より小さい隙間を自動で飛び越えて再生を続けるため、その幅まではつながっているとみなします。
            gap: 1.5,

            badgeClass: '',

            // ボタンが並ぶ箱には 16px の間隔（gap）があるので、バッジ自身の左右の余白は付けません。
            // 2026 年 12 月の時点で、右側に「最初から観る」、左側に「10 秒送り」が増えており、
            // ライブ TV のページの小さなプレーヤー（幅 554px）では、余白を付けると残量のバッジが右側のボタンに重なりました。
            badgeStyle: `${BADGE_STYLE_PLAIN};padding:0`,

            reset: forget,

            /**
             * プレーヤーの外枠要素を返す（コントロールバーが見つからないときの、バッジの表示位置の基準）。
             * @returns {Element|null}
             */
            root: () => video?.closest(ROOT) ?? video?.parentElement ?? null,

            video: find,

            /**
             * 現在再生中のメディアの情報を返す。
             *
             * ライブ判定の条件は 2 つ：
             *   1) 再生ソースが設定されている（何も読み込んでいない <video> は対象外）
             *   2) 動画の長さが ENDLESS 以上（読み込み中で不明な場合も含む）
             *      DAZN のライブは長さが 2^32 秒（4294967296）で、ふつうの dash.js なら Infinity です。
             * @returns {{ id: string, live: boolean }}
             */
            media() {
                const node = video;
                const path = location.pathname.toLowerCase();

                // 再生ソースが入れ替わったら「別の配信」とみなし、id を変えます。
                const src = node ? (node.srcObject ?? node.currentSrc) : null;
                if (src !== source) {
                    source = src;
                    swaps += 1;
                }

                const duration = node?.duration ?? NaN;
                current.id   = `${path}#${swaps}`;
                current.live = node !== null && Boolean(src) && (Number.isNaN(duration) || duration >= ENDLESS);
                return current;
            },

            /**
             * 現在の遅延と、ライブ最前線にいるかを返す（ついでにセグメントの長さを測ります）。
             * 遅延の求め方は shared/util.js の dashLag() を参照（結果の入れ物は使い回します）。
             * @returns {{ latency: number, atHead: boolean }}
             */
            status() {
                segments.measure(video);
                return lag.read(video);
            },

            /**
             * このサイトが必要とするバッファの目安（秒）を返す。
             * 測ったセグメントの長さ（伸び幅の中央値）です。まだ測れていなければ SEGMENT_GUESS を返します。
             * @returns {number}
             */
            needs: () => segments.summary(median, SEGMENT_GUESS),

            /**
             * バッジを差し込みたい場所（コントロールバー下段の、左側のボタンが並ぶ箱）を返す。
             *
             * 下段の左側には、再生／一時停止・10 秒戻し・音量・現在時刻の表示が並んでいます。
             * 現在時刻の表示（CURRENT_TIME）から上へたどり、音量ボタンも含む最初の祖先を
             * 「ボタンが並ぶ箱」とみなして、その末尾（現在時刻の右隣）にバッジを並べます
             * （YouTube で時刻表示の隣に並べるのと同じ位置です）。
             * 現在時刻の表示は再生が始まるまで作られません。それまでは音量ボタンから上へたどり、
             * 10 秒戻しのボタンも含む最初の祖先（同じ箱です）を使います。
             * 外枠の中から探すのは、マルチビューで別のプレーヤーの箱と取り違えないためです。
             * コントロールバーはマウスを乗せたときだけ表示されるので、バッジも一緒に現れたり隠れたりします。
             * 見つからなければ null を返し、本体側がプレーヤーの左上に浮かべる枠を用意します。
             * @returns {Element|null}
             */
            host() {
                const root = video?.closest(ROOT);
                const time = root?.querySelector(TIME);
                const from = time ?? root?.querySelector(VOLUME);
                const mate = time ? VOLUME : SKIP;
                for (let node = from?.parentElement, depth = 0; node && depth < CLIMB; node = node.parentElement, depth++) {
                    if (node === root) break;
                    if (node.querySelector(mate)) return node;
                }
                return null;
            },
        };
    }

    // このアダプターを「dazn」という ID で登録する。
    registerSite('dazn', HOST, dazn);
})();
