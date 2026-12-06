// SPDX-License-Identifier: Apache-2.0 OR MIT
/**
 * =============================================================================
 * clock/kick.js — Kick の再生バーに配信当時の時刻を出す
 * =============================================================================
 *
 * ライブ配信（/チャンネル名）とアーカイブ（/チャンネル名/videos/ID）の再生バー左側の右端
 * （SlipstreamLive のバッジがあれば、その左）に時刻を置きます。
 * 配信経過時間は Kick が再生バーに標準で表示しているので、ここでは出しません。
 *
 * ■ 配信開始時刻の取り方
 *   ページの構造化データ（JSON-LD）の VideoObject（url が表示中のページと一致するものだけ）から読みます。
 *   ライブは BroadcastEvent の startDate、アーカイブは uploadDate が配信を始めた時刻になっています。
 */
(() => {
    'use strict';

    const core = globalThis.SLPSTRM_CLOCK;
    if (!core?.claim()) return;

    /**
     * 表示中の配信の開始時刻（ミリ秒）。
     * @type {{ page: string|null, start: number|null }}
     */
    let broadcast = { page: null, start: null };

    /**
     * URL のパスを、比べやすい形（末尾の / を除き、小文字）にする。
     * @param {string} url URL
     * @returns {string} パス
     */
    const pagePath = (url) => new URL(url, location.href).pathname.replace(/\/$/, '').toLowerCase();

    /**
     * 表示中の配信の開始時刻を、ページの構造化データから読む。
     * @returns {number|null} 配信開始時刻（ミリ秒）。分からなければ null
     */
    function readBroadcastStart() {
        const page = pagePath(location.href);
        if (broadcast.page === page) return broadcast.start;

        for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
            let data = null;
            try {
                data = JSON.parse(script.textContent);
            } catch {
                continue;
            }
            const video = [data?.['@graph'] ?? data].flat().find((item) => item?.['@type'] === 'VideoObject');
            // 別のページへ移る途中で、まだ前のページのデータが残っているときは使いません。
            if (!video?.url || pagePath(video.url) !== page) continue;

            const event = [video.publication].flat().find((item) => item?.['@type'] === 'BroadcastEvent');
            broadcast = { page, start: Date.parse(event?.startDate ?? video.uploadDate) || null };
            return broadcast.start;
        }
        return null;
    }

    /**
     * Kick はしばらく操作しないと再生バーを要素ごと消すので、CSS だけでは出し続けられません。
     * 「再生バーを常に表示」の設定のときは、プレイヤーの上でマウスが動いたことにして出し続けさせます。
     * @param {HTMLVideoElement} video 本編の video 要素
     * @returns {void}
     */
    function keepControlsShown(video) {
        video.parentElement?.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
    }

    core.start({
        // ページ内のほかの動画（おすすめのプレビューなど）は除きます。
        video: '#injected-embedded-channel-player-video video',

        tick(video, settings) {
            if (settings.pinControls && !document.fullscreenElement) keepControlsShown(video);
        },

        read(video) {
            const start = readBroadcastStart();
            if (start === null) return null;
            // アーカイブは配信開始時刻＋再生位置、ライブは現在時刻
            if (/\/videos?\//.test(location.pathname)) return { time: new Date(start + video.currentTime * 1000) };
            return { time: new Date() };
        },

        // 再生バーの左側（再生・音量・経過時間のまとまり）の右端（バッジがあれば、その左）に置きます。
        place(clock, video) {
            const left = video.closest('#injected-embedded-channel-player-video')?.querySelector('.z-controls.bottom-0 > div');
            if (!left) return false; // 再生バーが隠れているとき（Kick は要素ごと消す）
            core.dock(clock, left); // SlipstreamLive のバッジがあれば、その左
            return true;
        },
    });
})();
