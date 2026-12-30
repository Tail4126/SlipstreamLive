// SPDX-License-Identifier: Apache-2.0 OR MIT
/**
 * =============================================================================
 * adapters/facebook.js — Facebook Live 専用の「アダプター」
 * =============================================================================
 *
 * ■ このサイトも、DAZN・Kick・ABEMA・抖音と同じく許可制で読み込まれる
 *   ユーザーが設定画面の「このサイトで有効にする」で www.facebook.com へのアクセスを許可したときに、
 *   background.js が scripting.registerContentScripts() で「shared/util.js → このファイル → inject.js」を
 *   MAIN world に登録します。許可が無いあいだは、どのページにも読み込まれません。
 *
 * ■ Facebook のプレーヤー（2026 年 12 月 30 日、Chrome で確認）
 *   Meta 製の MPEG-DASH プレーヤー（comet_nextgendash）で、映像は MSE で <video> に流れます。
 *   playbackRate も buffered もそのまま使えます（1.25 倍を指定すると 1.25 倍で進み、20 秒で残量が
 *   9.8 秒から 4.6 秒へ減りました。その間、プレーヤーがシークしたり止まったりすることはありませんでした）。
 *   Worker の中で MSE を使う設定（srcObject が MediaSourceHandle）と、使わない設定（blob: の URL）があり、
 *   どちらでも duration は Infinity でした。
 *
 * ■ プレーヤー自身の追いつき機能
 *   配信によっては、プレーヤーが自分で playbackRate を 1 倍と 1.1 倍の間で 2〜3 秒ごとに切り替え、遅れを詰めます。
 *   これはユーザーの操作ではないので、respectUserRate: false にして inject.js に書き込みを受け止めさせ、
 *   こちらの判断だけで速度を決めます（両方が効くと、速度の奪い合いになるため）。
 *   ライブのプレーヤーの設定メニューは画質とレイテンシーだけで、ユーザーが速度を選ぶ項目はありません。
 *
 * ■ ライブ判定
 *   Facebook はフィード・動画のページ・配信者のページ・外部サイトへの埋め込みなど、あちこちでライブが再生されるので、
 *   アドレスでは見分けられません。動画の長さが Infinity ならライブとみなします。
 *   有限のときは、プレーヤー自身の状態に尋ねます（shared/util.js の metaLive()）。Instagram と同じ comet_oz の
 *   プレーヤーが使われると、ライブでも長さが有限になるためです。録画とリールは、どちらの方法でもライブになりません。
 *   長さがまだ分からない（NaN）間はライブとみなしません。Facebook の動画のほとんどは録画なので、
 *   読み込み中の録画に触らないことを優先します。
 *
 * ■ 遅延と巻き戻しについて
 *   遅延は「受信済みの末尾から、どれだけ遅れて再生しているか」です（shared/util.js の metaLatency()）。
 *   シークバーが出る配信でも、試した配信（プレーヤーの状態は isLiveRewindAvailable: false）では、
 *   戻しても数秒で最前線へ引き戻されました。そのため巻き戻し（DVR）は無いものとして扱います。
 *
 * ■ アダプターの役割については adapters/youtube.js の冒頭コメントを参照。
 */
(() => {
    'use strict';

    const util = globalThis.__slipstreamliveUtil;
    if (!util) return;

    const { registerSite, visibleArea, largest, burstMeter, metaLive, metaRoot, metaLatency, ENDLESS, BADGE_STYLE_PLAIN } = util;

    /** このアダプターを使うホスト名。 */
    const HOST = /(^|\.)facebook\.com$/;

    /** つかんでいる video が健在でも、念のため探し直す間隔（ミリ秒）。 */
    const RECHECK_MS = 500;

    /** データの届く周期がまだ測れていないときに使う値（秒）。実測した 2 つの配信は 1 秒と 2 秒でした。 */
    const BURST_GUESS = 2;

    /** データの「まとまり 1 回ぶん」として数える上限（秒）。 */
    const BURST_MAX   = 20;

    /**
     * コントロールバーとみなすのに必要な、ボタンを含む子要素の数。
     * バーの直下は「設定など」「全画面」「ミニプレーヤー」「音量」のように分かれています（host() を参照）。
     */
    const BAR_GROUPS  = 3;

    /**
     * Facebook 用アダプターを生成する。
     * @returns {object} アダプターオブジェクト
     */
    function facebook() {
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
         * 配信が終わると<video> は最後の場面のまま残り、再生ボタンで残りのバッファを
         * 見返せます。それはもうライブではないので、以後は手を出しません。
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
         * いちばん大きく映っている video を探す。毎フレーム呼ばれます。
         * フィードには複数の動画が並び、画面の外のものは止まっているので、止まっているものは面積を半分に見積もります。
         * @returns {HTMLVideoElement|null} 見つかった video 要素
         */
        function find() {
            const now = performance.now();
            if (video?.isConnected && now - checkAt < RECHECK_MS) return video;
            checkAt = now;

            const best = largest(document.querySelectorAll('video'),
                (node) => visibleArea(node) * (node.paused ? 0.5 : 1));

            // 画面内に見えるものが無ければ、つかんでいる video を（まだページにあれば）使い続けます。
            return hold(best ?? (video?.isConnected ? video : null));
        }

        return {
            respectUserRate: false,

            // セグメントは切れ目なくつながって届いていたので、わずかな隙間だけをつながっているとみなします。
            gap: 0.5,

            badgeClass: '',

            // order:-1 で、置き場所のボタンの並びの先頭（左隣）に表示します（ABEMA と同じ）。
            badgeStyle: `${BADGE_STYLE_PLAIN};order:-1`,

            /** 配信が切り替わったら、測っていた周期を捨てます。 */
            reset: () => bursts.reset(),

            root: () => metaRoot(video) ?? video?.parentElement ?? null,

            video: find,

            /**
             * 現在再生中のメディアの情報を返す（ライブ判定はこのファイルの冒頭を参照）。
             * @returns {{ id: string, live: boolean }}
             */
            media() {
                const node = video;

                // 同じページのまま次の動画へ移ることがあるので、再生ソースの入れ替わりも「別の配信」の合図にします。
                const src = sourceOf(node);
                if (src !== source) {
                    source = src;
                    swaps += 1;
                }

                const duration = node?.duration ?? NaN;
                current.id   = `${location.pathname}#${swaps}`;
                current.live = node !== null && src !== over
                    && (duration >= ENDLESS || (Number.isFinite(duration) && metaLive(node) === true));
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

            /**
             * バッジを差し込みたい場所（コントロールバーの、設定ボタンなどが並ぶ箱）を返す。
             *
             * 手がかりにできるクラス名が無く、aria-label も表示言語で変わるので、形で探します。
             *   1) 操作ボタンの層（data-instancekey）の中で、縦向きのスライダー（音量）を見つける
             *   2) そこから上へたどり、ボタンを含む子要素が BAR_GROUPS 個以上ある要素をコントロールバーとみなす
             *   3) その子要素のうち、スライダーを含まない最初の横並びの箱（クリップの作成・設定のボタン）を選ぶ
             * バー全体ではなくこの箱に置くのは、操作していない間、Facebook がバーの子要素を 1 つずつ透明にして隠すためです。
             * 箱の中なら、バッジも一緒に現れたり隠れたりします。
             * シークバーの有無やコメント欄の有無が違う 3 種類の画面で、同じ手順で見つかることを確かめました。
             * @returns {Element|null} 見つからなければ null（本体側が代替の枠を作る）
             */
            host() {
                const layer = metaRoot(video)?.querySelector(':scope > [data-instancekey]');
                let bar = layer?.querySelector('[role="slider"][aria-orientation="vertical"]')?.parentElement ?? null;
                while (bar && bar !== layer) {
                    const groups = [...bar.children].filter((child) => child.querySelector('[role="button"]'));
                    if (groups.length >= BAR_GROUPS) {
                        return groups.find((group) => !group.querySelector('[role="slider"]')
                            && getComputedStyle(group).display === 'flex') ?? null;
                    }
                    bar = bar.parentElement;
                }
                return null;
            },
        };
    }

    // このアダプターを「facebook」という ID で登録する。
    registerSite('facebook', HOST, facebook);
})();
