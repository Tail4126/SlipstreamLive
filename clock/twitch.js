// SPDX-License-Identifier: Apache-2.0 OR MIT
/**
 * =============================================================================
 * clock/twitch.js — Twitch の再生バーに配信当時の時刻を出す
 * =============================================================================
 *
 * 再生バー左側のボタン（再生・音量）の右（SlipstreamLive のバッジがあれば、その左）に時刻を置きます。
 * ライブ配信（/チャンネル名）とアーカイブ（/videos/番号）に対応します。
 *
 * ■ 配信開始時刻の取り方（この拡張機能で唯一の通信）
 *   Twitch の GraphQL API（https://gql.twitch.tv/gql）に、Twitch の Web サイト自身が使っている
 *   公開の Client-ID で問い合わせます。
 *     - ライブ     … user.stream.createdAt
 *     - アーカイブ … video.recordedAt（broadcastType が ARCHIVE のときだけ。ハイライトなどは対象外）
 *   問い合わせはページ（チャンネル・動画）ごとに 1 回だけで、送るのはチャンネル名か動画の番号だけです。
 *   送り先は Twitch 自身のサーバーで、Twitch のページから、Twitch のページと同じ扱いで送られます
 *   （credentials: 'omit' で、Cookie などの認証情報は付けません。ログインしているかどうかは伝わりません）。
 *   「配信当時の時刻を表示する」がオフのとき（既定）は、一切問い合わせません（read() が呼ばれないため）。
 *   配信していない・通信に失敗したときは、30 秒たってから次の更新のときに問い合わせ直します
 *   （配信が始まったときや、一時的な通信の失敗に対応するため）。
 *   PRIVACY.md の「通信」の節も、この問い合わせに合わせて書いてあります。変えるときは一緒に直すこと。
 */
(() => {
    'use strict';

    const core = globalThis.SLPSTRM_CLOCK;
    if (!core?.claim()) return;

    /** Twitch の Web サイト自身が使っている公開の Client-ID。 */
    const TWITCH_CLIENT_ID = 'kimne78kx3ncx6brgo4mv6wki5h1ko';

    /** 配信開始時刻を取れなかったとき（配信していない・通信できない）に、もう一度確かめるまでの時間（ミリ秒）。 */
    const RETRY_AFTER_MS = 30 * 1000;

    /** 問い合わせを打ち切るまでの時間（ミリ秒）。 */
    const TIMEOUT_MS = 15 * 1000;

    /**
     * 再生バー左側のボタンの並び。www.twitch.tv のプレーヤーにはこの要素が 2 つあることがあり、
     * 画面に出ているのは片方だけです（adapters/twitch.js の BAR を参照）。place() は大きさのあるほうを選びます。
     */
    const BAR = '.player-controls__left-control-group';

    /**
     * 表示中のページ。"live/チャンネル名"、"video/番号"、対象外なら null。
     * @returns {string|null} ページの種類と ID
     */
    function currentPage() {
        const [, first, second] = location.pathname.split('/');
        if (first === 'videos' && /^\d+$/.test(second ?? '')) return `video/${second}`;
        if (/^\w+$/.test(first) && !second) return `live/${first.toLowerCase()}`;
        return null;
    }

    /**
     * Twitch の GraphQL API に問い合わせる。
     * @param {string} query GraphQL の問い合わせ
     * @param {Record<string, string>} variables 問い合わせの変数
     * @returns {Promise<Record<string, any>>} 応答の data
     */
    async function queryTwitch(query, variables) {
        const response = await fetch('https://gql.twitch.tv/gql', {
            method: 'POST',
            headers: { 'Client-Id': TWITCH_CLIENT_ID },
            body: JSON.stringify({ query, variables }),
            credentials: 'omit',
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        if (!response.ok) throw new Error(`Twitch API: HTTP ${response.status}`);
        return (await response.json()).data ?? {};
    }

    /**
     * ページの配信を調べる。
     * @param {string} page currentPage() の結果
     * @returns {Promise<{ start: number, live: boolean }|null>} 配信開始時刻（ミリ秒）とライブかどうか。配信でなければ null
     */
    async function fetchStream(page) {
        const [kind, id] = page.split('/');
        if (kind === 'video') {
            const { video } = await queryTwitch(
                'query($id: ID!) { video(id: $id) { broadcastType recordedAt } }', { id });
            const start = Date.parse(video?.recordedAt);
            // ハイライトやアップロード動画は、再生位置と配信当時の時刻が対応しないので対象外です。
            return video?.broadcastType === 'ARCHIVE' && start ? { start, live: false } : null;
        }
        const { user } = await queryTwitch(
            'query($login: String!) { user(login: $login) { stream { createdAt } } }', { login: id });
        const start = Date.parse(user?.stream?.createdAt); // 配信していなければ NaN
        return start ? { start, live: true } : null;
    }

    /**
     * 取得した配信を、表示中のページの分だけ覚えておく。stream: undefined は取得中。
     * @type {{ page: string|null, stream: { start: number, live: boolean }|null|undefined, time: number }}
     */
    let cached = { page: null, stream: null, time: 0 };

    /**
     * ページの配信を取得して覚える。
     * @param {string} page currentPage() の結果
     * @returns {Promise<void>}
     */
    async function loadStream(page) {
        const loading = { page, stream: undefined, time: Date.now() };
        cached = loading;
        let stream = null;
        try {
            stream = await fetchStream(page);
        } catch {
            // 通信できなかったときは、配信していないときと同じく、しばらくしてから確かめ直します。
        }
        if (cached === loading) cached = { page, stream, time: Date.now() }; // 取得中に別のページへ移っていなければ覚える
    }

    /**
     * ページの配信。まだ取得していなければ取得を始めて、取得できるまでは undefined を返す。
     * @param {string} page currentPage() の結果
     * @returns {{ start: number, live: boolean }|null|undefined} 配信
     */
    function getStream(page) {
        const retry = cached.stream === null && Date.now() - cached.time > RETRY_AFTER_MS;
        if (cached.page !== page || retry) void loadStream(page);
        return cached.stream;
    }

    core.start({
        // 配信を見ながら別のページへ移ったときのミニプレイヤーは除きます。
        video: '.persistent-player:not(.persistent-player__border--mini) video',

        read(video) {
            const page   = currentPage();
            const stream = page && getStream(page);
            if (!stream) return null;
            if (stream.live) {
                const now = Date.now();
                return { time: new Date(now), elapsed: now - stream.start };
            }
            // アーカイブの再生位置は、シークバーの上の時間の表示から読みます（広告の再生中は表示がないので出さない）。
            const current  = video.closest('.video-player')?.querySelector('[data-a-target="player-seekbar-current-time"]');
            const position = core.parseTimecode(current?.textContent.trim());
            return position === null ? null : { time: new Date(stream.start + position * 1000) };
        },

        // 再生バーの左側のボタン（再生・音量）の右に置きます。
        place(clock, video) {
            const bars    = video.closest('.video-player')?.querySelectorAll(BAR) ?? [];
            const buttons = [...bars].find((bar) => bar.offsetWidth > 0) ?? bars[0];
            if (!buttons) return false;
            core.dock(clock, buttons); // SlipstreamLive のバッジがあれば、その左
            return true;
        },
    });
})();
