// SPDX-License-Identifier: Apache-2.0 OR MIT
/**
 * =============================================================================
 * clock/niconico.js — ニコニコ生放送のコントロールバーに配信当時の時刻を出す
 * =============================================================================
 *
 * コントロールバー中央の経過時間（47:40:05 など）の右に、映っている場面の時刻を表示します。
 * 経過時間はサイト自身がいつも表示しているので、時計には付けません（Kick と同じ）。
 *
 * ■ 時刻の求め方
 *   番組の開始時刻 ＋ サイトが表示している経過時間、です。
 *     - 開始時刻 … ページに埋め込まれた番組データ（#embedded-data の data-props にある program.beginTime。秒）
 *     - 経過時間 … コントロールバーの表示。ユーザー番組では「19:55/30:00」のように、後ろに番組の長さが付きます
 *   2026 年 12 月 30 日に公式番組とユーザー番組で、この 2 つを足すと現在の時刻になることを確かめました。
 *   <video> の currentTime は、見始めた時点を 0 とする値なので使えません。
 *   追っかけ再生（巻き戻し）とタイムシフトでも同じ表示から求める作りですが、どちらもプレミアム会員か
 *   事前の予約が必要で、実際の画面では確かめていません。
 *
 * ■ 再生バーの常時表示（pinControls）
 *   ニコニコ生放送のコントロールバーは映像の下にあり、もともと隠れません。することが無いので、
 *   CSS（clock/niconico.css）にも指定はありません。
 */
(() => {
    'use strict';

    const core = globalThis.SLPSTRM_CLOCK;
    if (!core?.claim()) return;

    /** コントロールバーがこの幅（px）より狭いとき、時計を 2 行に畳みます（clock/niconico.css を参照）。 */
    const NARROW = 780;

    /** 畳む印。 */
    const COMPACT = 'data-slpstrm-compact';

    /** 経過時間の表示。クラス名は「___名前___ハッシュ」の形なので、名前の部分だけで探します。 */
    const ELAPSED = '[class*="___elapsed-time___"]';

    /** @type {{ page: string|null, start: number|null }} 直前に調べたページと、その番組の開始時刻（ミリ秒） */
    let program = { page: null, start: null };

    /**
     * 番組の開始時刻を、ページに埋め込まれた番組データから読む。
     * データは大きい（数十万文字）ので、ページごとに 1 回だけ読みます。
     * @returns {number|null} 開始時刻（ミリ秒）。分からなければ null
     */
    function readProgramStart() {
        const page = location.pathname;
        if (program.page === page) return program.start;

        let info = null;
        try {
            info = JSON.parse(document.getElementById('embedded-data')?.dataset.props ?? 'null')?.program;
        } catch {
            info = null;
        }
        // ページを読み込み直さずに別の番組へ移ったとき、前の番組のデータを使わないようにします。
        const id    = page.match(/\/(lv\d+)/)?.[1];
        const start = id && info?.nicoliveProgramId !== id ? NaN : Number(info?.beginTime) * 1000;
        program = { page, start: start > 0 ? start : null };
        return program.start;
    }

    /**
     * コントロールバーに出ている経過時間を読む。
     * @returns {number|null} 秒。始まる前など、表示が時間でなければ null
     */
    function readElapsed() {
        const text = document.querySelector(`.control-area ${ELAPSED}`)?.textContent ?? '';
        return core.parseTimecode(text.split('/')[0].trim());
    }

    core.start({
        video: '[data-layer-name="videoLayer"] video',

        read() {
            const start   = readProgramStart();
            const elapsed = readElapsed();
            return start === null || elapsed === null ? null : { time: new Date(start + elapsed * 1000) };
        },

        // 経過時間の右隣に置きます。バーが狭いときは 2 行に畳んで、右端の設定ボタンが押し出されないようにします。
        place(clock) {
            const bar     = document.querySelector('.control-area');
            const elapsed = bar?.querySelector(ELAPSED);
            if (!elapsed) return false;
            if (clock.previousElementSibling !== elapsed) elapsed.after(clock);

            const compact = bar.clientWidth < NARROW;
            if (clock.hasAttribute(COMPACT) !== compact) clock.toggleAttribute(COMPACT, compact);
            return true;
        },
    });
})();
