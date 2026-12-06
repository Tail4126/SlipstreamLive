// SPDX-License-Identifier: Apache-2.0 OR MIT
/**
 * =============================================================================
 * clock/douyin.js — 抖音（Douyin）の直播の再生バーに配信経過時間と現在時刻を出す
 * =============================================================================
 *
 * 直播のプレーヤーの再生バー左側（再生・再読み込みボタンの右。SlipstreamLive のバッジがあれば、その左）に、
 * 配信経過時間と現在時刻を表示します。対象は live.douyin.com の直播間のページ（/<数字>）だけです
 * （本体の www.douyin.com は対象外。adapters/douyin.js の冒頭を参照）。
 * 直播には巻き戻し（DVR）が無いので、現在時刻がそのまま「いま映っている場面の時刻」（配信の遅延の分を除く）です。
 *
 * ■ 配信経過時間
 *   抖音の Web のページは直播の開始時刻をそのままは持っていません（2026 年 12 月 6 日に確認）。
 *   ただし直播間の ID（room id。配信のたびに新しく作られる 19 桁ほどの数）は、上位 32 ビットが
 *   作られた時刻（UNIX 時間の秒）になっています（ByteDance の ID の作り。TikTok LIVE でも同じで、
 *   TikTok の開始時刻と比べると、ID の時刻は 1 分ほど早めでした）。
 *   プレーヤーの中の、ギフト演出の背景の要素（id="gift_effect_bg_<room id>"）からこの ID を読み、
 *   その時刻からの経過時間を出します。直播間を作ってから映像を流し始めるまでの分、実際より少し長めになることがあります。
 *   要素が見つからないとき（抖音の作りが変わったときなど）は、時刻だけを出します。
 */
(() => {
    'use strict';

    const core = globalThis.SLPSTRM_CLOCK;
    if (!core?.claim()) return;

    /** live.douyin.com の直播間のページ（/<数字>）。 */
    const ROOM_PATH = /^\/\d+\/?$/;

    /** 直播間の ID を持つ要素（プレーヤーの直下にある、ギフト演出の背景）の id の頭。 */
    const ROOM_PREFIX = 'gift_effect_bg_';

    /** これより前の時刻になる ID は、直播間の ID とみなしません（2016 年 1 月 1 日。抖音の始まり）。 */
    const EARLIEST = Date.UTC(2016, 0, 1);

    /** @type {{ id: string|null, start: number|null }} 直前に読んだ直播間の ID と、その作成時刻（ミリ秒） */
    let room = { id: null, start: null };

    /**
     * 直播間の作成時刻を、プレーヤーの中の要素の id にある直播間の ID から求める。
     * @param {HTMLVideoElement} video
     * @returns {number|null} 作成時刻（ミリ秒）。分からなければ null
     */
    function readRoomStart(video) {
        const id = video.closest('.douyin-player')?.querySelector(`:scope > [id^="${ROOM_PREFIX}"]`)?.id.slice(ROOM_PREFIX.length) ?? '';
        if (!/^\d{15,20}$/.test(id)) return null;
        if (room.id !== id) {
            const start = Number(BigInt(id) >> 32n) * 1000;
            // ありえない時刻（未来。端末の時計のずれを 1 分まで許します）は使いません。
            room = { id, start: start >= EARLIEST && start <= Date.now() + 60 * 1000 ? start : null };
        }
        return room.start;
    }

    /**
     * 表示する内容（現在時刻と、分かれば配信経過時間）。
     * @param {HTMLVideoElement} video
     * @returns {{ time: Date, elapsed?: number }}
     */
    function now(video) {
        const start = readRoomStart(video);
        return start === null ? { time: new Date() } : { time: new Date(), elapsed: Date.now() - start };
    }

    core.start({
        // 映っているプレーヤー（次の直播用に先に作られる大きさ 0 のプレーヤーは、再生しないので timeupdate が来ません）
        video: '.douyin-player video',

        read(video) {
            return ROOM_PATH.test(location.pathname) ? now(video) : null;
        },

        // 再生バー左側（再生・再読み込みボタン）の右端（SlipstreamLive のバッジがあれば、その左）に置きます。
        place(clock, video) {
            const left = video.closest('.douyin-player')?.querySelector('.douyin-player-controls-left');
            if (!left) return false;
            core.dock(clock, left);
            return true;
        },
    });
})();
