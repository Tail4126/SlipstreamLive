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
 *   答えが得られたら、同じページ（チャンネル・動画）ではもう問い合わせません。送るのはチャンネル名か動画の番号だけです。
 *   送り先は Twitch 自身のサーバーで、Twitch のページから、Twitch のページと同じ扱いで送られます
 *   （credentials: 'omit' で、Cookie などの認証情報は付けません。ログインしているかどうかは伝わりません）。
 *   「配信当時の時刻を表示する」がオフのとき（既定）は、一切問い合わせません（read() が呼ばれないため）。
 *   配信していない・通信に失敗したときだけ、答えが得られるまで 30 秒おきに問い合わせ直します
 *   （配信が始まったときや、一時的な通信の失敗に対応するため）。ハイライトなど対象外の動画と分かったときは、
 *   それが答えなので問い合わせ直しません。
 *   見ている間に配信がいったん終わって始まり直したときは、問い合わせ直さず、ページにある Twitch 自身の経過時間
 *   （.live-time）から開始時刻を求め直します（followRestart() を参照）。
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
     * Twitch 自身が出している配信経過時間（動画の下の「5:11:08」）。中身は、見える数字の後ろに読み上げ用の文
     * （「ライブ配信開始から5:11:08」）が続きます。配信ごとの開始時刻から作られていて、問い合わせた開始時刻と
     * 秒までそろっていました（2026 年 12 月 23 日に確認）。
     */
    const OWN_ELAPSED = '.live-time';

    /**
     * 配信が始まり直したとみなす条件（ミリ秒）。
     * Twitch 自身の表示から求めた開始時刻が、覚えている開始時刻と RESTART_GAP_MS より大きく食い違い、
     * その時刻が RESTART_DRIFT_MS 以内に収まったまま RESTART_HOLD_MS 続いたら、そちらを採用します。
     * すぐに採用しないのは、チャンネルを移った直後に前のチャンネルの表示が残っていることがあるため、
     * 時刻のずれを見るのは、更新が止まった表示（数字が進まないので、求めた開始時刻がずれていく）を使わないためです。
     */
    const RESTART_GAP_MS   = 60 * 1000;
    const RESTART_HOLD_MS  = 10 * 1000;
    const RESTART_DRIFT_MS = 3 * 1000;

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
     * @returns {Promise<{ start: number, live: boolean }|false|null>} 配信開始時刻（ミリ秒）とライブかどうか。
     *     時刻を出せない動画と分かったら false（問い合わせ直さない）、まだ分からなければ null（あとで問い合わせ直す）
     */
    async function fetchStream(page) {
        const [kind, id] = page.split('/');
        if (kind === 'video') {
            const { video } = await queryTwitch(
                'query($id: ID!) { video(id: $id) { broadcastType recordedAt } }', { id });
            if (!video) return null;
            const start = Date.parse(video.recordedAt);
            // ハイライトやアップロード動画は、再生位置と配信当時の時刻が対応しないので対象外です。
            return video.broadcastType === 'ARCHIVE' && start ? { start, live: false } : false;
        }
        const { user } = await queryTwitch(
            'query($login: String!) { user(login: $login) { stream { createdAt } } }', { login: id });
        const start = Date.parse(user?.stream?.createdAt); // 配信していなければ NaN
        return start ? { start, live: true } : null;
    }

    /**
     * 取得した配信を、表示中のページの分だけ覚えておく。stream: undefined は取得中、false は対象外の動画。
     * @type {{ page: string|null, stream: { start: number, live: boolean }|false|null|undefined, time: number }}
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
     * @returns {{ start: number, live: boolean }|false|null|undefined} 配信
     */
    function getStream(page) {
        const retry = cached.stream === null && Date.now() - cached.time > RETRY_AFTER_MS;
        if (cached.page !== page || retry) void loadStream(page);
        return cached.stream;
    }

    /**
     * 採用するか見定めている開始時刻。start は Twitch 自身の表示から求めた時刻、since はそれを見つけた時刻。
     * @type {{ page: string|null, start: number, since: number }}
     */
    let candidate = { page: null, start: NaN, since: 0 };

    /**
     * 見ている間に配信が始まり直していたら、覚えている開始時刻を新しい配信のものに直す。
     * @param {string} page currentPage() の結果
     * @param {{ start: number, live: boolean }} stream 覚えている配信（start を書き換えます）
     * @param {number} now 今の時刻（ミリ秒）
     * @returns {void}
     */
    function followRestart(page, stream, now) {
        const text    = document.querySelector(OWN_ELAPSED)?.textContent.match(/^\s*(\d+(?::\d{2}){1,2})/)?.[1];
        const seconds = core.parseTimecode(text);
        const start   = seconds === null ? NaN : now - seconds * 1000;

        // 表示が無い、または覚えている時刻と合っているとき
        if (!(Math.abs(start - stream.start) > RESTART_GAP_MS)) {
            candidate.page = null;
            return;
        }
        if (candidate.page !== page || Math.abs(start - candidate.start) > RESTART_DRIFT_MS) {
            candidate = { page, start, since: now };
            return;
        }
        if (now - candidate.since >= RESTART_HOLD_MS) {
            stream.start   = candidate.start;
            candidate.page = null;
        }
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
                followRestart(page, stream, now);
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
