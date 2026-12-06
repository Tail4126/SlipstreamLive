// SPDX-License-Identifier: Apache-2.0 OR MIT
/**
 * =============================================================================
 * clock/tiktok.js — TikTok LIVE の再生バーに配信経過時間と現在時刻を出す
 * =============================================================================
 *
 * LIVE（/@ユーザー名/live）の再生バーの左側（再生・再読み込みボタンの右。SlipstreamLive のバッジがあれば、その左）に、
 * 配信経過時間と現在時刻を表示します。
 *
 * ■ 配信経過時間
 *   TikTok 自身も再生バーに経過時間を出しますが、マウスを動かした直後しか出さず、すぐ要素ごと消します。
 *   そこで配信開始時刻を次の順に探し、自前の時計に経過時間を出します（出せるときは TikTok の表示を隠し、二重にしません）。
 *     1) ページの初期データ（<script id="SIGI_STATE">）の LiveRoom.liveRoomUserInfo
 *        … user.uniqueId が URL のユーザー名と一致するときの liveRoom.startTime（秒）。
 *          ページ内の移動（次の LIVE へ送るなど）では初期データが前の LIVE のままなので、名前を確かめます。
 *     2) TikTok 自身の経過時間の表示（"1:27:31"）
 *        … 1) が使えない LIVE で、TikTok の表示が出たときに「いま − 経過時間」で開始時刻を求め、ページごとに覚えます。
 *          （1 秒単位の表示から求めるので、1 秒ほどずれることがあります）
 *   どちらもないとき（ページ内の移動の直後で、まだ TikTok の表示が出ていないとき）は、時刻だけを出します。
 */
(() => {
    'use strict';

    const core = globalThis.SLPSTRM_CLOCK;
    if (!core?.claim()) return;

    /** LIVE のページ（/@ユーザー名/live）。 */
    const LIVE_PATH = /^\/@([^/]+)\/live\/?$/;

    /** TikTok 自身の経過時間の表示に付ける目印（clock/tiktok.css が、自前の経過時間を出しているときに隠します）。 */
    const OWN_MARK = 'data-slpstrm-tiktok-elapsed';

    /** 時計の要素のクラス（clock/core.js の CLASS と同じ）。TikTok の経過時間を探すときに除きます。 */
    const CLOCK_CLASS = 'slpstrm-clock';

    /**
     * 表示中の LIVE の配信開始時刻（ミリ秒）。分からなければ null。
     * @type {{ path: string|null, start: number|null, checked: boolean }}
     *   checked … このページで初期データを確かめ終えたか（大きな JSON を何度も読まないため）
     */
    let live = { path: null, start: null, checked: false };

    /**
     * ページの初期データから配信開始時刻を読む。
     * @param {string} user URL のユーザー名
     * @returns {number|null} 配信開始時刻（ミリ秒）。使えなければ null
     */
    function readInitialStart(user) {
        let data = null;
        try {
            data = JSON.parse(document.getElementById('SIGI_STATE')?.textContent ?? 'null');
        } catch {
            return null;
        }
        const info = data?.LiveRoom?.liveRoomUserInfo;
        if (String(info?.user?.uniqueId ?? '').toLowerCase() !== user.toLowerCase()) return null;
        const start = Number(info?.liveRoom?.startTime) * 1000;
        // 0 や未来の時刻（端末の時計のずれを 1 分まで許します）は使いません。
        return start > 0 && start <= Date.now() + 60 * 1000 ? start : null;
    }

    /**
     * TikTok 自身の経過時間の表示を探す（再生バーの左側で、"1:27:31" のような文字だけの要素）。
     * @param {Element|null} left 再生バーの左側
     * @returns {{ node: Element, seconds: number }|null} 見つからなければ null
     */
    function findOwnElapsed(left) {
        for (const node of left?.children ?? []) {
            if (node.classList.contains(CLOCK_CLASS) || node.childElementCount > 0) continue;
            const seconds = core.parseTimecode(node.textContent.trim());
            if (seconds !== null) return { node, seconds };
        }
        return null;
    }

    /**
     * 再生バーの左側（再生・再読み込みボタンの入れ物）。
     * @param {HTMLVideoElement} video
     * @returns {Element|null}
     */
    const leftOf = (video) => video.closest('[data-e2e="live-room-content"]')?.querySelector('[data-e2e="control-bar-id-v2"] > div') ?? null;

    core.start({
        video: '[data-e2e="live-room-content"] video',

        read(video) {
            const path = location.pathname;
            const user = path.match(LIVE_PATH)?.[1];
            if (!user) return null;

            if (live.path !== path) live = { path, start: null, checked: false };
            if (!live.checked) {
                live.checked = true;
                let name = user;
                try {
                    name = decodeURIComponent(user);
                } catch {
                    // 壊れた URL はそのままの名前で比べます（一致しないので使われません）。
                }
                live.start = readInitialStart(name);
            }

            const own = findOwnElapsed(leftOf(video));
            if (live.start === null && own) live.start = Date.now() - own.seconds * 1000;
            // 自前の経過時間を出せるときだけ、TikTok の表示を隠す目印を付けます（出せないときは TikTok の表示を残す）。
            own?.node.toggleAttribute(OWN_MARK, live.start !== null);

            return live.start === null ? { time: new Date() } : { time: new Date(), elapsed: Date.now() - live.start };
        },

        // 再生バーの左側の末尾（SlipstreamLive のバッジがあれば、その左）に置きます。
        place(clock, video) {
            const left = leftOf(video);
            if (!left) return false;
            core.dock(clock, left);
            return true;
        },
    });
})();
