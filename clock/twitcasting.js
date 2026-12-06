// SPDX-License-Identifier: Apache-2.0 OR MIT
/**
 * =============================================================================
 * clock/twitcasting.js — ツイキャスの再生バーに配信当時の時刻を出す
 * =============================================================================
 *
 * ライブ配信とアーカイブ（録画）に対応します。
 *   - ライブ     … 音量の右（SlipstreamLive のバッジがあれば、その左。操作していない間は、ほかのボタンと一緒に隠れます）
 *   - アーカイブ … 再生時間の右
 * 配信開始時刻はページの中の要素から読みます（ライブは経過時間の表示の data-started-at、
 * アーカイブは配信日時の time[datetime]）。
 */
(() => {
    'use strict';

    const core = globalThis.SLPSTRM_CLOCK;
    if (!core?.claim()) return;

    core.start({
        // ライブはツイキャス独自のプレイヤー、アーカイブは video.js のプレイヤー
        video: '.tc-player video.tw-stream-player-video, .video-js video.vjs-tech',

        read(video) {
            // ライブ: プレイヤーの下の経過時間の表示に、配信開始時刻（ミリ秒）が入っています。
            const timer = document.querySelector('#updatetimer[data-live-type="live"]');
            if (timer) {
                const start = Number(timer.dataset.startedAt);
                const now   = Date.now();
                return { time: new Date(now), elapsed: start ? now - start : null };
            }
            // アーカイブ: プレイヤーの下に配信日時が入っています。
            const start = Date.parse(document.querySelector('.tw-player-meta__status time[datetime]')?.getAttribute('datetime'));
            return start ? { time: new Date(start + video.currentTime * 1000) } : null;
        },

        place(clock, video) {
            // ライブ: 再生バーの左側（音量の右）
            const left = video.closest('.tc-player')?.querySelector('.tw-movie-control-layout__bottom-item');
            if (left) {
                core.dock(clock, left); // SlipstreamLive のバッジがあれば、その左
                return true;
            }
            // アーカイブ: 再生時間（"0:12 / 1:59:21"）の右
            const duration = video.closest('.video-js')?.querySelector('.vjs-duration');
            if (duration) {
                if (clock.previousElementSibling !== duration) duration.after(clock);
                return true;
            }
            return false;
        },
    });
})();
