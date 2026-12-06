// SPDX-License-Identifier: Apache-2.0 OR MIT
/**
 * =============================================================================
 * clock/dazn.js — DAZN の再生バーに配信当時の時刻を出す
 * =============================================================================
 *
 * ライブ TV（/epg-fixture/…）などのライブで、シークバーの上の段（「ライブ」「ライブに戻る」の右）に時刻を置きます。
 * DAZN のプレイヤーは、ライブのとき動画の再生位置がそのまま放送時刻（1970 年からの秒数）になっています。
 * そうでない動画（見逃しなど）には表示しません。
 *
 * 配信経過時間は、ライブ TV のチャンネル一覧で選ばれているチャンネルの、放送中の番組の開始時刻
 * （"14:30 - 17:00" のようにブラウザのタイムゾーンで書かれていて、日付はない）から数えます。
 */
(() => {
    'use strict';

    const core = globalThis.SLPSTRM_CLOCK;
    if (!core?.claim()) return;

    /** これより大きい再生位置（2001 年以降の秒数）なら、放送時刻とみなします。 */
    const BROADCAST_CLOCK_THRESHOLD = 1e9;
    const DAY = 24 * 3600 * 1000;

    /**
     * いま見ているチャンネルの、放送中の番組の開始時刻。
     * 前日・当日・翌日のうち、放送時刻にいちばん近いものとみなします（日付をまたぐ番組と、番組の切り替わり直後のため）。
     * @param {number} time 放送時刻（ミリ秒）
     * @returns {number|null} 番組の開始時刻（ミリ秒）。分からなければ null
     */
    function readProgramStart(time) {
        const text = document.querySelector(
            '[class*="channelEvent__selected-chan"] [class*="channelEvent__event-time"]')?.textContent ?? '';
        const match = text.match(/^\s*(\d{1,2}):(\d{2})/);
        if (!match) return null;

        const sameDay = new Date(time);
        sameDay.setHours(Number(match[1]), Number(match[2]), 0, 0);
        const candidates = [sameDay.getTime() - DAY, sameDay.getTime(), sameDay.getTime() + DAY];
        return candidates.reduce((best, start) => (Math.abs(start - time) < Math.abs(best - time) ? start : best));
    }

    core.start({
        video: '[data-test-id="PLAYER_SOLUTION"] video',

        read(video) {
            if (!(video.currentTime > BROADCAST_CLOCK_THRESHOLD)) return null;
            const time  = video.currentTime * 1000;
            const start = readProgramStart(time);
            return { time: new Date(time), elapsed: start === null ? null : time - start };
        },

        place(clock, video) {
            // シークバーの上の段（「ライブ」「ライブに戻る」の右）。再生バーの段は、ライブ TV のページでは
            // プレイヤーが小さく、ボタンとライブからの遅れの表示で埋まっているので使いません。
            const row = video.closest('[data-test-id="CADMIUM_PLAYER"]')
                ?.querySelector('[data-test-id="SCRUB_BAR"]')?.previousElementSibling?.firstElementChild;
            if (!row) return false;
            if (row.lastElementChild !== clock) row.append(clock);
            return true;
        },
    });
})();
