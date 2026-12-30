// SPDX-License-Identifier: Apache-2.0 OR MIT
/**
 * =============================================================================
 * adapters/niconico.js — ニコニコ生放送専用の「アダプター」
 * =============================================================================
 *
 * ■ このサイトも、DAZN・Kick・ABEMA・抖音などと同じく許可制で読み込まれる
 *   ユーザーが設定画面の「このサイトで有効にする」で live.nicovideo.jp へのアクセスを許可したときに、
 *   background.js が scripting.registerContentScripts() で「shared/util.js → このファイル → inject.js」を
 *   MAIN world に登録します。許可が無いあいだは、どのページにも読み込まれません。
 *   対象はニコニコ生放送（live.nicovideo.jp）だけです。ニコニコ動画（www.nicovideo.jp）は録画なので対象外です。
 *   外部サイト向けの埋め込み（/embed/lv…）は番組の紹介カードだけで、プレーヤーはありません。
 *
 * ■ ニコニコ生放送のプレーヤー（2026 年 12 月 30 日、Chrome で確認。公式番組とユーザー番組を 1 つずつ）
 *   hls.js の低遅延 HLS で、映像は 0.5 秒ずつ途切れなく届き、MSE（blob: の URL）で <video> に流れます。
 *   playbackRate も buffered もそのまま使えます。プレーヤーの設定は次のとおりでした。
 *     - liveSyncDuration 1 … 最新地点の 1 秒手前を目標に再生する
 *     - liveMaxLatencyDuration 3 … 遅れが 3 秒を超えると、最新地点の近くへシークする（映像が飛ぶ）
 *     - maxLiveSyncPlaybackRate 1 … プレーヤー自身は加速しない
 *   そのため遅れは 1〜3 秒の間に収まります。この拡張機能の役目は、3 秒に届いて映像が飛ぶ前に
 *   加速で詰めることと、残量が尽きる前に減速して止まりにくくすることです。
 *   等倍のときの残量の底は、ユーザー番組で 0.6〜0.9 秒、公式番組で 1.2〜1.5 秒でした。ふだんからこれだけ
 *   少ないので、最低速度にする閾値（shared/schema.js の floorThreshold）はツイキャスと同じ 0.3 秒にしています。
 *
 * ■ ライブ判定
 *   動画の長さ（duration）は「配信の最新地点」を表す有限の値で、伸び続けます。長さだけでは録画と見分けにくいので、
 *   コントロールバーの LIVE ボタンが持つ data-live-status を見ます。値は次の 2 つで、ボタンが無いこともあります。
 *     - live … 最前線を見ている。このときだけ制御します
 *     - chase … 追っかけ再生（巻き戻し。プレミアム会員だけの機能）。プレーヤーの設定に「再生速度」が用意されていて、
 *       ユーザーが自分で速度を選べるので、手を出しません
 *     - 無し … タイムシフト（終わった番組）や、終わった直後の番組（ユーザー番組で、映像が止まった約 1 秒後に消えました）
 *   巻き戻し中は動かないため、「DVR 中は加速しない」の設定もこのサイトには出しません（shared/schema.js の dvr: false）。
 *
 * ■ 広告との見分け方
 *   ユーザー番組では、本編のプレーヤーの上や画面の隅に、広告の <video> が別に出ます。本編は
 *   data-layer-name="videoLayer" の箱の中にあるので、その中の <video> だけを制御します。
 *
 * ■ アダプターの役割については adapters/youtube.js の冒頭コメントを参照。
 */
(() => {
    'use strict';

    const util = globalThis.__slipstreamliveUtil;
    if (!util) return;

    const { pick, seekableLatency, segmentMeter, videoWatcher, registerSite, BADGE_STYLE_PLAIN } = util;

    /** 本編の映像が入っている箱。 */
    const LAYER  = '[data-layer-name="videoLayer"]';

    /** いま最前線を見ているか、追っかけ再生中かを持つ要素（LIVE ボタン）。 */
    const STATUS = '[data-live-status]';

    /**
     * バッジを差し込む場所の候補（優先度順）。
     * クラス名は「___名前___ハッシュ」の形で、ハッシュは更新のたびに変わるので、名前の部分だけで探します。
     * 音量の箱の末尾に置くと、中央の再生ボタンと右端の設定ボタンの位置は変わりません。
     */
    const BARS   = ['.control-area [class*="___volume-setting___"]', '.control-area'];

    /** データが届く刻みがまだ測れていないときに使う値（秒）。実測した 2 つの番組は、どちらも 0.5 秒でした。 */
    const STEP_GUESS = 0.5;

    /** データが届く刻みとして数える上限（秒）。これより大きい伸びは、シークや読み込み直しとみなします。 */
    const STEP_MAX   = 10;

    /**
     * ニコニコ生放送用アダプターを生成する。
     * @returns {object} アダプターオブジェクト
     */
    function niconico() {
        /** @type {string|null} 最後に見た再生ソース */
        let source = null;
        /** @type {number} 再生ソースが入れ替わった回数。media() の id に混ぜて、読み込み直しを知らせます */
        let swaps  = 0;

        /** データが届く刻みを測る道具（shared/util.js）。 */
        const steps = segmentMeter(STEP_MAX);

        /** media() / status() の結果の入れ物（呼ぶたびに作らず、中身だけ書き換えて返します）。 */
        const current = { id: '', live: false };
        const stat    = { latency: NaN, atHead: true };

        const watcher = videoWatcher({ roots: [LAYER], onSwap: () => steps.reset() });

        return {
            // ライブ中の設定メニューに再生速度はなく、プレーヤーも自分では速度を変えません。
            respectUserRate: false,

            // シークのたびにバッファが飛び飛びになります。わずかな隙間だけをつながっているとみなします。
            gap: 0.5,

            badgeClass: '',

            // コントロールバーが狭い（普通の大きさで空きが 160px ほど）ので、左右の余白を詰めます。
            badgeStyle: `${BADGE_STYLE_PLAIN};padding:0 4px`,

            reset: () => steps.reset(),
            root: () => watcher.root,
            video: () => watcher.find(),

            /**
             * 現在再生中のメディアの情報を返す（ライブ判定はこのファイルの冒頭を参照）。
             * videoWatcher は箱が見つからないとページ内のほかの <video> を返すので、広告を制御しないよう、
             * 箱の中にあることも確かめます。
             * @returns {{ id: string, live: boolean }}
             */
            media() {
                const node = watcher.video;
                const src  = node?.currentSrc || null;
                if (src !== source) {
                    source = src;
                    swaps += 1;
                }
                current.id   = `${location.pathname}#${swaps}`;
                current.live = src !== null && !node.ended && node.closest(LAYER) !== null
                    && document.querySelector(STATUS)?.dataset.liveStatus === 'live';
                return current;
            },

            /**
             * 現在の遅延を返す（ついでにデータが届く刻みを測ります）。
             * 遅延は「プレーヤーが把握している配信の最新地点からの遅れ」で、配信者の手元からサーバーに届くまでの
             * 時間は含みません。巻き戻し中は media() がライブではないと答えるので、ここでは常に最前線とします。
             * @returns {{ latency: number, atHead: boolean }}
             */
            status() {
                steps.measure(watcher.video);
                stat.latency = seekableLatency(watcher.video);
                return stat;
            },

            /**
             * このサイトが必要とするバッファの目安（秒）。直近に届いた刻みのうち、いちばん大きいものに合わせます。
             * @returns {number}
             */
            needs: () => steps.summary((sizes) => Math.max(...sizes), STEP_GUESS),

            /** バッジを差し込みたい場所（コントロールバーの音量の右）を返す。 */
            host: () => pick(BARS),
        };
    }

    // このアダプターを「niconico」という ID で登録する。
    registerSite('niconico', /^live\.nicovideo\.jp$/, niconico);
})();
