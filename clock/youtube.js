// SPDX-License-Identifier: Apache-2.0 OR MIT
/**
 * =============================================================================
 * clock/youtube.js — YouTube の再生バーに配信当時の時刻を出す
 * =============================================================================
 *
 * 再生時間（"30:51 / 1:09:53"）の右に時刻を置きます。
 * 「再生バーを常に表示」の設定では、再生バーを動画の下に出し続けます（clock/youtube.css）。
 *
 * ■ 配信開始時刻の取り方
 *   動画のページには検索エンジン向けの構造化データ（JSON-LD）があり、ライブ配信とそのアーカイブには
 *   BroadcastEvent として配信開始時刻が入っています。ページの動画 ID・データの動画 ID（embedUrl）・
 *   URL の動画 ID が一致するときだけ使います（別の動画へ移る途中で、前の動画の値を使わないため）。
 *
 * ■ 再生位置の取り方
 *   再生時間の表示（"1:23"、"1:02:03"、"1:02:03:04"＝日:時:分:秒）から読みます。
 *   残り時間の表示（"-9:39"）なら、動画の長さから逆算します。
 *
 * ■ ライブでは「場面が YouTube に届いた時刻」を使う
 *   「配信開始時刻 ＋ 再生位置」は、配信が途切れたり再生位置の進み方が実際の時間とずれたりすると、長い配信ほど狂います
 *   （2026 年 12 月 30 日の実測。2 日続いている配信で 38 秒早く、56 日続いている配信では 32 秒遅く＝現在より先の時刻になりました）。
 *   プレーヤーの getProgressState().ingestionTime は、いま映っている場面が YouTube に届いた時刻そのものなので、
 *   あればこちらを使います。プレーヤーの API はメインワールドからしか呼べないため、adapters/youtube.js に
 *   イベントで尋ねます（返事は dispatchEvent() の中で届きます）。返事が無ければ（アーカイブなど）、開始時刻と再生位置から求めます。
 */
(() => {
    'use strict';

    const core = globalThis.SLPSTRM_CLOCK;
    if (!core?.claim()) return;

    /**
     * 表示中の動画の配信開始時刻（ミリ秒）。配信でない動画や、動画のページでないときは null。
     * @type {{ videoId: string|null, start: number|null }}
     */
    let broadcast = { videoId: null, start: null };

    /**
     * 表示中の動画の配信開始時刻を、ページの構造化データから読む。
     * @returns {number|null} 配信開始時刻（ミリ秒）。分からなければ null
     */
    function readBroadcastStart() {
        const page = document.querySelector('ytd-watch-flexy:not([hidden])');
        const videoId = page?.getAttribute('video-id');
        // 別の動画へ移る途中は、URL だけ先に新しい動画になり、プレイヤーとページの表示が一時的に食い違います
        // （/@チャンネル名/live のように URL に動画 ID がないページでは確かめません）。
        const urlVideoId = new URLSearchParams(location.search).get('v') ?? location.pathname.match(/^\/live\/([\w-]+)/)?.[1];
        if (!videoId || (urlVideoId && urlVideoId !== videoId)) return null;

        if (broadcast.videoId !== videoId) {
            const json = page.querySelector('#microformat script[type="application/ld+json"]')?.textContent;
            let data = null;
            try {
                data = JSON.parse(json);
            } catch {
                return null;
            }
            // 別の動画へ移る途中で、まだ前の動画のデータが残っているとき
            // （embedUrl は "https://www.youtube.com/embed/動画ID"。再生開始位置などが後ろに付くこともある）
            if (data?.embedUrl?.match(/\/embed\/([\w-]+)/)?.[1] !== videoId) return null;

            const event = [data.publication].flat().find((item) => item?.['@type'] === 'BroadcastEvent');
            broadcast = { videoId, start: Date.parse(event?.startDate) || null };
        }
        return broadcast.start;
    }

    /** adapters/youtube.js とのやり取りに使うイベント名。変えるときは両方のファイルをそろえてください。 */
    const SCENE_ASK  = 'slipstreamlive:scene-ask';
    const SCENE_TELL = 'slipstreamlive:scene-tell';

    /** 配信開始時刻より前・現在より後の時刻を、どこまで許すか（ミリ秒）。配信者側やパソコンの時計のずれのための余裕です。 */
    const SCENE_SLACK_MS = 60 * 1000;

    /** @type {number} 直近の返事（ミリ秒）。返事が無ければ NaN */
    let scene = NaN;

    document.addEventListener(SCENE_TELL, (event) => { scene = Number(event.detail) * 1000; });

    /**
     * いま映っている場面が YouTube に届いた時刻を、プレーヤーに尋ねる（ライブのときだけ分かります）。
     * イベントはページ側からも送れるので、配信開始から現在までの範囲にある値だけを使います。
     * @param {number} start 配信開始時刻（ミリ秒）
     * @returns {number|null} 時刻（ミリ秒）。分からなければ null
     */
    function readScene(start) {
        scene = NaN;
        document.dispatchEvent(new Event(SCENE_ASK));
        return scene >= start - SCENE_SLACK_MS && scene <= Date.now() + SCENE_SLACK_MS ? scene : null;
    }

    /**
     * 再生位置（秒）を再生時間の表示から読む。残り時間の表示（"-9:39"）なら動画の長さから逆算する。
     * @param {Element} player #movie_player
     * @returns {number|null} 再生位置（秒）
     */
    function readPosition(player) {
        const current   = player.querySelector('.ytp-time-current')?.textContent.trim() ?? '';
        const remaining = current.match(/^[-−](.+)$/)?.[1];
        if (remaining === undefined) return core.parseTimecode(current);

        const duration = core.parseTimecode(player.querySelector('.ytp-time-duration')?.textContent.trim());
        const left     = core.parseTimecode(remaining);
        return duration === null || left === null ? null : duration - left;
    }

    // 一時停止中にシークしたときなどは、再生時間の表示が timeupdate より後に変わります。
    // 表示が変わったときにも時計を更新します。
    const timeDisplayObserver = new MutationObserver(() => clock?.update());
    /** @type {Element|null} 見張っている再生時間の表示 */
    let observedTimeDisplay = null;

    /**
     * 再生時間の表示を見張る（表示の要素が作り直されたら付け替える）。
     * @param {Element} player #movie_player
     * @returns {void}
     */
    function observeTimeDisplay(player) {
        const timeDisplay = player.querySelector('.ytp-time-current');
        if (timeDisplay && timeDisplay !== observedTimeDisplay) {
            timeDisplayObserver.disconnect();
            timeDisplayObserver.observe(timeDisplay, { characterData: true, childList: true, subtree: true });
            observedTimeDisplay = timeDisplay;
        }
    }

    /**
     * 再生バーを動画の下へずらす量（再生バーの上端からプレイヤーの下端まで）を測り、CSS に渡す。
     * @param {HTMLElement} player #movie_player
     * @returns {void}
     */
    function measureControls(player) {
        const controls = player.querySelector('.ytp-chrome-bottom');
        if (!controls) return;
        const space = `${player.offsetHeight - controls.offsetTop}px`;
        if (document.documentElement.style.getPropertyValue('--slpstrm-clock-controls-space') !== space) {
            document.documentElement.style.setProperty('--slpstrm-clock-controls-space', space);
        }
    }

    /**
     * YouTube はしばらく操作しないと再生バーを隠し、隠れている間は再生時間の表示も止めます。
     * 隠れたら「マウスボタンを押したままプレイヤーの外へ出た」ことにして、再生バーを出し続けさせます。
     * @param {HTMLElement} player #movie_player
     * @returns {void}
     */
    function keepControlsShown(player) {
        if (player.classList.contains('ytp-autohide')) {
            player.dispatchEvent(new MouseEvent('mousedown'));
            player.dispatchEvent(new MouseEvent('mouseleave'));
        }
    }

    // 別のページへ移ったら、再生位置が進むのを待たずに表示を更新します（一時停止中でも古い時刻を残さない）。
    document.addEventListener('yt-navigate-finish', () => clock?.update());

    // 全画面にしたら押したままの状態を解いて、YouTube 標準の動き（操作しないと隠れる）に戻します。
    document.addEventListener('fullscreenchange', () => {
        if (document.fullscreenElement && document.documentElement.hasAttribute('data-slpstrm-clock-pin')) {
            document.dispatchEvent(new MouseEvent('mouseup'));
        }
    });

    /** @type {boolean} 直前の設定で「再生バーを常に表示」がオンだったか */
    let pinned = false;

    const clock = core.start({
        video: '#movie_player video',

        // 「再生バーを常に表示」をオフにしたら、押したままの状態を解いて YouTube 標準の動きに戻します
        // （そのままだと、次にクリックするまで再生バーが出たままになるため）。
        settle(settings) {
            if (pinned && !settings.pinControls) document.dispatchEvent(new MouseEvent('mouseup'));
            pinned = Boolean(settings.pinControls);
        },

        tick(video, settings) {
            const player = video.closest('#movie_player');
            observeTimeDisplay(player);
            // 動画のページのプレイヤーだけ（ミニプレイヤーは除く）。全画面では YouTube 標準のまま。
            if (settings.pinControls && !document.fullscreenElement && player.closest('ytd-watch-flexy')) {
                measureControls(player);
                keepControlsShown(player);
            }
        },

        read(video) {
            const player = video.closest('#movie_player');
            if (player.classList.contains('ad-showing')) return null; // 広告の再生中
            const start = readBroadcastStart();
            if (start === null) return null;
            const scene = readScene(start);
            if (scene !== null) return { time: new Date(scene) };
            const position = readPosition(player);
            return position === null ? null : { time: new Date(start + position * 1000) };
        },

        // 再生時間（"30:51 / 1:09:53"）の後ろに置きます。
        place(clock, video) {
            const duration = video.closest('#movie_player').querySelector('.ytp-time-duration');
            if (!duration) return false;
            if (clock.previousElementSibling !== duration) duration.after(clock);
            return true;
        },
    });
})();
