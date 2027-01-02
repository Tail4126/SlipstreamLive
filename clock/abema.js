// SPDX-License-Identifier: Apache-2.0 OR MIT
/**
 * =============================================================================
 * clock/abema.js — ABEMA の再生バーに配信当時の時刻を出す
 * =============================================================================
 *
 * 放送中のチャンネル（/now-on-air/チャンネル）と見逃し（タイムシフト。/channels/チャンネル/slots/番組）に対応します。
 *   - 放送中 … プレイヤーの再生位置が、そのまま放送時刻（1970 年からの秒数）になっています。
 *              配信経過時間は、いま放送中の番組が始まってからの時間です。番組の放送時間は、ページの構造化データ
 *              （JSON-LD の BroadcastEvent）から読み、ほかのチャンネルへ移ったあと（構造化データは最初のチャンネルのまま）は
 *              チャンネル一覧の放送時間（"08:00〜09:00"）から読みます。
 *              ABEMA の映像の時間軸は番組表より早く（2027 年 1 月 2 日の実測で、アニメなどは 15 秒、ニュースは 25 秒）、
 *              番組が替わってからその分だけ、経過時間は前の番組のままになります。経過時間だけを番組表に合わせると、
 *              並んで出る時刻と食い違って見えるので、そのままにしています（時刻をずらすと、生中継で未来の時刻になりえます）。
 *   - 見逃し … ページの放送日時の表示（"12月4日(金) 08:00 〜 09:00"。日本時間）＋再生位置
 */
(() => {
    'use strict';

    const core = globalThis.SLPSTRM_CLOCK;
    if (!core?.claim()) return;

    /** これより大きい再生位置（2001 年以降の秒数）なら、放送時刻とみなします。 */
    const BROADCAST_CLOCK_THRESHOLD = 1e9;

    /** 日本時間の UTC からのずれ（ミリ秒）。 */
    const JST_OFFSET = 9 * 3600 * 1000;

    /** 1 日（ミリ秒）。 */
    const DAY = 24 * 3600 * 1000;

    /**
     * 放送中の番組（ページの構造化データにある番組表から、いまの放送時刻を含むもの）。
     * @type {{ page: string|null, start: number, end: number }}
     */
    let program = { page: null, start: 0, end: 0 };

    /**
     * 放送時刻を含む番組を探す。
     * @param {number} time 放送時刻（ミリ秒）
     * @returns {{ page: string|null, start: number, end: number }|null} 番組。見つからなければ null
     */
    function findProgram(time) {
        const page = location.pathname;
        if (program.page === page && program.start <= time && time < program.end) return program;

        for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
            if (!script.textContent.includes('BroadcastEvent')) continue; // 番組表のないデータ（画像の情報など）は読まない
            let data = null;
            try {
                data = JSON.parse(script.textContent);
            } catch {
                continue;
            }
            for (const item of [data?.['@graph'] ?? data].flat()) {
                // 別のチャンネルへ移ったあとも、構造化データは最初に開いたチャンネルのまま変わりません。
                // ページのチャンネルと違うデータは使いません（そのときはチャンネル一覧から読みます）。
                if (!item?.url || new URL(item.url, location.href).pathname !== page) continue;
                for (const event of [item.publication ?? []].flat()) {
                    const start = Date.parse(event?.startDate);
                    const end   = Date.parse(event?.endDate);
                    if (event?.['@type'] === 'BroadcastEvent' && start <= time && time < end) {
                        program = { page, start, end };
                        return program;
                    }
                }
            }
        }
        return findListedProgram(time, page);
    }

    /**
     * チャンネル一覧（放送中の番組の一覧。画面には出ていなくてもページの中にあります）から、
     * いま見ているチャンネルの番組の放送時間（"08:00〜09:00"、日本時間）を読みます。
     * ほかのチャンネルへ移ると構造化データは前のチャンネルのままなので、そのときに使います。
     * 日付は書かれていないので、放送時刻より前で最も近い開始時刻とみなし、放送時刻が終わりより前のときだけ使います。
     * @param {number} time 放送時刻（ミリ秒）
     * @param {string} page いまのページのパス（/now-on-air/チャンネル）
     * @returns {{ page: string|null, start: number, end: number }|null} 番組。見つからなければ null
     */
    function findListedProgram(time, page) {
        for (const node of document.querySelectorAll('.com-tv-LinearChannelListItem__broadcasting-date')) {
            const href = node.closest('a')?.getAttribute('href');
            if (!href || new URL(href, location.href).pathname !== page) continue;

            const match = node.textContent.match(/(\d{1,2}):(\d{2})\s*[〜~～-]\s*(\d{1,2}):(\d{2})/);
            if (!match) return null;
            const [fromHour, fromMinute, toHour, toMinute] = match.slice(1).map(Number);

            const day  = new Date(time + JST_OFFSET); // 放送時刻の日本時間での日付
            let start  = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), fromHour, fromMinute) - JST_OFFSET;
            if (start > time) start -= DAY;
            const minutes = ((toHour * 60 + toMinute) - (fromHour * 60 + fromMinute) + 24 * 60) % (24 * 60) || 24 * 60;
            const end  = start + minutes * 60 * 1000;
            if (time >= end) return null; // 一覧が古いまま（番組が替わったのに更新されていない）
            program = { page, start, end };
            return program;
        }
        return null;
    }

    /**
     * 見逃しのページにある放送日時（年は書かれていない）から、放送開始時刻を作る。
     * 年は、放送日時が未来にならない近いほうの年とみなします（1 月に 12 月の番組を見るときは前の年）。
     * @returns {number|null} 放送開始時刻（ミリ秒）。読めなければ null
     */
    function readSlotStart() {
        const text  = document.querySelector('.com-tv-SlotHeader__air-time')?.textContent ?? '';
        const match = text.match(/(\d{1,2})月(\d{1,2})日.*?(\d{1,2}):(\d{2})/);
        if (!match) return null;

        const [month, day, hour, minute] = match.slice(1).map(Number);
        const now      = Date.now();
        const thisYear = new Date(now + JST_OFFSET).getUTCFullYear(); // 日本時間での今年
        for (const year of [thisYear, thisYear - 1]) {
            const start = Date.UTC(year, month - 1, day, hour, minute) - JST_OFFSET; // 日本時間（UTC+9）として計算する
            if (start <= now + 24 * 3600 * 1000) return start;
        }
        return null;
    }

    core.start({
        // 放送中のプレイヤーと見逃しのプレイヤー（広告の動画は別の場所にあるので含まれない）
        video: '.com-tv-TVScreen__player video, .com-vod-VODScreen__player video',

        read(video) {
            // 放送中（と追っかけ再生）：再生位置が放送時刻。経過時間は放送中の番組の開始から数えます。
            if (video.currentTime > BROADCAST_CLOCK_THRESHOLD) {
                const time    = video.currentTime * 1000;
                const current = findProgram(time);
                return { time: new Date(time), elapsed: current ? time - current.start : null };
            }
            // 見逃し：番組の放送開始時刻＋再生位置
            const start = readSlotStart();
            return start === null ? null : { time: new Date(start + video.currentTime * 1000) };
        },

        place(clock, video) {
            // 放送中：画面下の操作部（全画面・音量ボタンの段）の左端
            const footer = video.closest('.com-tv-TVScreen')?.querySelector('.com-tv-LinearFooter__controller');
            if (footer) {
                if (footer.firstElementChild !== clock) footer.prepend(clock);
                return true;
            }
            // 見逃し：再生時間（"0:12/52:00"）の右
            const time = document.querySelector('.com-vod-VideoControlBar .com-vod-VODScreen__time');
            if (time) {
                if (clock.previousElementSibling !== time) time.after(clock);
                return true;
            }
            return false;
        },
    });
})();
