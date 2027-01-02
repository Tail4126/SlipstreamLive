# Slipstream Live

🌐 English | [日本語](README.ja.md)

📘 **[User manual](https://tail4126.github.io/SlipstreamLive/manual.html)** — installation, every setting, and troubleshooting, with screenshots.

🔰 **[Getting started](https://tail4126.github.io/SlipstreamLive/README.html)** · 📝 **[What's new](https://tail4126.github.io/SlipstreamLive/CHANGELOG.html)** — short pages with just the essentials.

> **Live streams always run a few seconds behind. Slipstream Live quietly closes that gap for you.**

**Slipstream Live** is a browser extension for **YouTube Live**, **Twitch**, **TwitCasting**, **TikTok LIVE**, **DAZN**, **Kick**, **ABEMA**, **Douyin** (抖音, China's TikTok), **Facebook Live**, **Instagram Live**, and **Niconico Live** (ニコニコ生放送).

It watches how much video your browser has buffered and nudges the playback speed up or down to
keep you close to the live edge — **without** the video stopping to buffer.

Install it and that's it. There's nothing else to do while you watch.

---

## 🤔 What problem does this solve?

When you watch a live stream, what you see is always a few seconds behind what the streamer is
actually doing right now. That gap grows every time your connection hiccups, and it never
shrinks on its own.

You *could* fix this yourself by setting playback speed to 1.25x for a while — but then you have to
watch the buffer and slow back down before it runs out, or the video freezes on that spinning
circle.

Slipstream Live does that watching for you, about 50 times per second.

| Situation | What Slipstream Live does |
| :--- | :--- |
| You've fallen behind, and plenty of video is loaded ahead | Speeds up a little (1.25x) until you catch up |
| You've caught up, and there's no gap left to close | Stops speeding up — pushing further only stutters |
| Loaded video is almost gone | Drops to 0.15x and lowers the volume, to avoid a full freeze |
| Everything is fine | Does nothing — plain 1.00x |

---

## ✨ Features

* 🌐 **Eleven platforms** — YouTube, Twitch, TwitCasting, TikTok LIVE, DAZN, Kick, ABEMA, Douyin, Facebook, Instagram, and Niconico, each with its own tuned defaults.
* 🔑 **DAZN, Kick, ABEMA, Douyin, Facebook, Instagram, and Niconico only run once you allow them** — nothing is loaded into their pages until you press **Enable on this site** in the settings and grant access to the site.
* 🚀 **Automatic catch-up** — speeds up only when it's actually safe to do so.
* 🧠 **Learns each stream** — figures out the right safety margin by itself, so you don't have to guess a number.
* 🛡️ **Freeze avoidance** — a last-resort 0.15x mode that keeps the picture moving while the buffer refills.
* 🔊 **Volume ducking** — quiets the distorted audio that extreme slow-motion produces.
* 📊 **Optional on-screen badges** — current speed, live latency, and buffer health, right in the player.
* 🕰️ **Broadcast time** — shows in the control bar when the scene on screen actually aired, plus elapsed time during live streams, in a format you choose (off by default; merged from OnAir Clock).
* 📌 **Always-visible control bar** — keeps each site's own control bar below the video instead of hiding it over the picture (off by default).
* 🩹 **Twitch error recovery** — when the player stops with a numbered error such as #3000, it presses Twitch's own reload button, so playback returns in about a second without reloading the page.
* 🔁 **Kick endless-spinner recovery** — when playback stays on the loading spinner and never resumes, it has Kick's player reload the stream, so playback returns within a few seconds without reloading the page.
* 🎛️ **TikTok LIVE and Douyin on Chrome, too** — on most PCs, Chrome plays TikTok LIVE and Douyin through a pipeline that ignores speed changes. Slipstream Live has both use the standard one they already use on Firefox and Edge, so the speed can be adjusted (can be switched off).
* 🌍 **19 UI languages** — English, 日本語, 한국어, Deutsch, Español, Français, Português (BR), Português (PT), Polski, Čeština, Slovenčina, Русский, Українська, Bahasa Indonesia, Bahasa Melayu, हिन्दी, العربية, 简体中文, 繁體中文. Arabic gets a fully mirrored right-to-left layout.
* 🔒 **No tracking, minimal network access** — the only request it ever makes is asking Twitch's own server for a stream's start time when you show the broadcast time on Twitch. See [PRIVACY.md](PRIVACY.md).

---

## 🛠️ Installation

### 🌐 Chrome / Edge / Brave / other Chromium browsers

Install directly from the **[Chrome Web Store](https://chromewebstore.google.com/detail/ecbonmgnfkfkfempebmojjpkgbekkjdf)**.

<details>
<summary>Installing from source (for developers / manual installation)</summary>

1. Download this repository as a ZIP and extract it (or `git clone` it).
2. Type `chrome://extensions` into the address bar and press Enter.
3. Turn on **Developer mode** with the toggle in the top-right corner.
4. Click **Load unpacked** and pick the extracted folder — the one containing `manifest.json`.

> The extension stays installed until you remove it. You can pin its icon to the toolbar from
> the puzzle-piece menu.

</details>

### 🦊 Firefox

Install directly from **[Firefox Add-ons](https://addons.mozilla.org/firefox/addon/slipstream-live/)**.

Also available on **Firefox for Android** (v159.0 or later) — open the same page in
Firefox for Android and tap **Add to Firefox**.

<details>
<summary>Installing from source (for developers / manual installation)</summary>

**A. Temporary install (easiest, but disappears when you close Firefox)**

1. Type `about:debugging#/runtime/this-firefox` into the address bar.
2. Click **Load Temporary Add-on…**.
3. Select the **`manifest.json`** file inside the extracted folder.

**B. Permanent install (Developer Edition / Nightly only)**

1. ZIP up the contents of the folder.
2. Open `about:config` and set `xpinstall.signatures.required` to **`false`**.
3. Open `about:addons` → ⚙️ gear icon → **Install Add-on From File…** → choose your ZIP.

</details>

### ✅ Check that it works

Open a **live** stream on [YouTube](https://www.youtube.com/), [Twitch](https://www.twitch.tv/),
[TwitCasting](https://twitcasting.tv/), [TikTok LIVE](https://www.tiktok.com/live), [DAZN](https://www.dazn.com/), [Kick](https://kick.com/), [ABEMA](https://abema.tv/), [Douyin](https://live.douyin.com/), [Facebook](https://www.facebook.com/watch/live/), [Instagram](https://www.instagram.com/), or [Niconico](https://live.nicovideo.jp/), click the Slipstream Live icon, and in the settings tab that opens, turn on
**Show playback rate**. A small `1.00x` should appear in the player's control bar, changing
colour as Slipstream Live works. On DAZN, Kick, ABEMA, Douyin, Facebook, Instagram, and Niconico, press **Enable on this site** first (see *Using DAZN, Kick, ABEMA, Douyin, Facebook, Instagram, and Niconico* below).

---

## 🕹️ Using it

Click the toolbar icon to open the settings **in a new tab** (since 1.13.0; if the settings are already open, that tab is brought to the front). It has two panels:

* **Site settings** — tabs for YouTube / Twitch / TwitCasting / TikTok / DAZN / Kick / ABEMA / Douyin / Facebook / Instagram / Niconico. Each site remembers its own values,
  and the settings automatically open on the tab for the site you were on when you clicked the icon. From any other site, they
  open on the tab you last had selected.
* **All sites** — the playback-speed master switch, the on-screen badges, the broadcast time, and the always-visible control bar.

Every row has a **?** button with a plain-language explanation, and each section has a
**Reset** button that puts that section back to its defaults. The links in the bottom-right corner
open the [user manual](https://tail4126.github.io/SlipstreamLive/manual.html) (which walks through the same screen with figures),
the [getting-started guide](https://tail4126.github.io/SlipstreamLive/README.html), and the
[changelog](https://tail4126.github.io/SlipstreamLive/CHANGELOG.html). If your browser is set to
Japanese, the Japanese versions open instead. The link in the bottom-left corner opens
[Ko-fi](https://ko-fi.com/capsudio), where you can support development. It's entirely optional and
doesn't change what the extension can do.

### Using DAZN, Kick, ABEMA, Douyin, Facebook, Instagram, and Niconico

DAZN, Kick, ABEMA, Douyin, Facebook, Instagram, and Niconico are the sites that don't work straight after installing. Open a page on one of them,
click the icon, and press **Enable on this site** at the top of that site's tab (**DAZN**, **Kick**, **ABEMA**, **Douyin**, **Facebook**, **Instagram**, or **Niconico**). Your
browser asks for access to `www.dazn.com` — for Kick, to `kick.com` and `player.kick.com` (the player
other sites embed); for ABEMA, to `abema.tv`; for Douyin, to `live.douyin.com`; for Facebook, to `www.facebook.com`; for Instagram, to `www.instagram.com`; for Niconico, to `live.nicovideo.jp` — and once you allow it, Slipstream Live starts working right away, including on
pages that are already open (reload the page if it doesn't). Opened on any other page, the button
reads **Enable on DAZN**, **Enable on Kick**, **Enable on ABEMA**, **Enable on Douyin**, **Enable on Facebook**, **Enable on Instagram**, or **Enable on Niconico** instead.

**To allow several sites in one go, use "Enable all" at the bottom of the *All sites* panel.** It lists the supported sites you haven't enabled yet, and the button allows them all with a single browser prompt (YouTube TV isn't included). Once everything is enabled the box disappears, and it comes back when an update adds a new site.

Facebook and Instagram have no separate address for live video, so the access covers the whole site. On anything
that isn't live, Slipstream Live only checks whether it is and leaves playback alone.

You can withdraw the access at any time from your browser's extension settings; Slipstream Live then
stops running on that site from the next page load. (These sites work this way so that adding a site never
asks every user to approve new permissions: Chrome disables the extension until they do, and Firefox
doesn't grant host permissions that an update adds.)

**YouTube TV (`tv.youtube.com`, a paid U.S.-only service) works the same opt-in way (experimental).** Open the
settings while a YouTube TV page is open, and **Enable on this site** appears at the top of the **YouTube** tab.
It shares the YouTube tab's settings. YouTube TV uses the same player as regular YouTube, so Slipstream Live
handles it the same way — but it can't be watched from outside the U.S., and the developer hasn't been able to
test it on real programs yet. If something doesn't work, please let us know in
[GitHub Discussions](https://github.com/Tail4126/SlipstreamLive/discussions).

### Broadcast time (off by default)

Turn on **Show broadcast time** under *All sites* and the player's control bar shows when the scene on screen was actually broadcast (this came over from the OnAir Clock extension in 1.13.0).
While watching an archive you can tell what time a moment went out, and during a live stream it can also show how long the stream has been running. It's separate from speed control, so it works even with **Change playback speed** turned off.

| Site | Live | Archive | Time shown | Where |
| :--- | :---: | :---: | :--- | :--- |
| YouTube | ✓ | ✓ | Live: when the scene on screen reached YouTube (also after rewinding) / Archive: stream start + playback position | Right of the time display |
| Twitch | ✓ | ✓ | Live: current time / Archive: stream start + playback position | Right of the play and volume buttons |
| TwitCasting | ✓ | ✓ | Live: current time / Archive: stream start + playback position | Live: right of volume / Archive: right of the time display |
| TikTok LIVE | ✓ | — | Current time (LIVE rooms, `/@name/live`, only; not shown in the LIVE feed, `/live`) | Right of the play and reload buttons |
| Kick | ✓ | ✓ | Live: current time / Archive: stream start + playback position | Right end of the bar's left group |
| ABEMA | ✓ | ✓ (catch-up) | Live channels: the broadcast time the player reports / Catch-up: broadcast start + playback position | Live: left end of the bottom controls / Catch-up: right of the time display |
| Douyin | ✓ | — | Current time | Right of the play and reload buttons |
| DAZN | ✓ | — | The broadcast time the player reports (live TV and similar) | Right of *Live* / *Go to live* |
| Niconico Live | ✓ | — (timeshift not tested) | Program start + the elapsed time the site shows | Right of the site's elapsed time |

* **Display format** uses symbols (default `[YYYY/MM/DD hh:mm:ss]`): year `YYYY` `YY`, month `MM` `M` `MMM` (Mar) `MMMM` (March), day `DD` `D`, weekday `DDD` (Thu) `DDDD` (Thursday) `AAA` (木) `AAAA` (木曜日), hour `hh` `h`, minute `mm` `m`, second `ss` `s`. Symbols are case-sensitive; anything else is shown as typed. Clicking a symbol in the settings inserts it. Times use the browser's time zone.
* **Also show elapsed time when live** (on by default) puts the elapsed time, like `1:23:45`, in front. On ABEMA's live channels and DAZN's live TV, it counts from the start of the current program. ABEMA's video clock runs ahead of its schedule (by 15 seconds when measured in January 2027, 25 on news channels), so for that long after a program change it still shows the previous program's elapsed time. TikTok LIVE only shows its own elapsed time right after you move the mouse, so it's shown here instead and TikTok's is hidden. On Douyin it counts from the time built into the room's ID, so it can run about a minute long. Kick and Niconico already show it themselves, so nothing is added there.
* Where the time sits in the same spot as the SlipstreamLive badges (Twitch, TwitCasting live, TikTok, Kick, Douyin), it reads from left to right: elapsed time and time, then playback speed, delay, and buffer. YouTube follows the same order. On ABEMA's live channels (time at the left end, badges on the right), DAZN (time in the row above the seek bar), and Niconico (time in the center, badges next to the volume), the time sits apart from the badges.
* On Kick, the time wraps onto two or three lines when the player is too narrow. If it still doesn't fit, the time is hidden first, then buffer, delay, and speed, so Kick's own buttons always stay in view.
* **Always show the control bar below the video** (off by default) keeps each site's own control bar visible instead of overlaying the video; the video gets slightly smaller to make room. Full screen is left alone. Niconico's control bar already stays below the video, so nothing changes there. It works independently of the time display.
* **On Twitch only, the start time is requested from Twitch's own server** (the same public API Twitch's website uses). It's the only network request the extension makes: sent only when *Show broadcast time* is on and you open a Twitch stream, containing just the channel name or video number. Once it has an answer, it doesn't ask again on the same page (channel or video); if the stream hasn't started or the request failed, it asks again every 30 seconds. All other sites use only what's already in the page.
* The time is computed from the start time and playback position the service records, so it can be off by a few seconds to a dozen or so. YouTube live streams use the time YouTube records for each scene, so they stay accurate even on streams that run for days (archives can drift by however long the broadcast was interrupted). Live streams on Twitch, TwitCasting, TikTok, Kick, and Douyin show the current time, so they don't account for stream delay. ABEMA catch-up programs with the ads cut out drift earlier toward the end.
* On DAZN, Kick, ABEMA, Douyin, and Niconico it runs only once you've allowed the site, just like speed control. It isn't available on Facebook and Instagram, and isn't shown on YouTube TV, embedded players, or mobile YouTube (`m.youtube.com`).
* If you also have OnAir Clock installed, you'll see two clocks — remove one of them.

### The badges (off by default)

| Badge | Example | Meaning |
| :--- | :--- | :--- |
| Playback rate | `1.25x` | Current real speed. The colour tells you which mode is active. |
| Latency | `1.50s` | How far behind the live edge you are. Shows `(DVR)` if you've rewound. |
| Buffer health | `2.50s` | Seconds of video loaded ahead of you. A `+3s` suffix means there's more video loaded past a gap. |

TikTok doesn't report how far behind the broadcaster you are, so on TikTok the latency badge shows how
far playback trails the newest video received — usually the same number as buffer health. Douyin and Facebook work the same way. On Instagram and Niconico it's how far playback trails the newest point the player knows of.
On DAZN it usually shows how far playback trails real time, since most DAZN live streams time-stamp their video with the
wall-clock time; on channels that don't, it falls back to the same measure as TikTok.
On Kick it shows how far playback trails real time, using the time stamp Kick's player attaches to every
frame (the moment it was broadcast). On ABEMA it also shows how far playback trails real time, since ABEMA's
TV channels time-stamp their video with the wall-clock time. The DAZN, Kick, and ABEMA figures assume your computer's clock is right.

---

## 🔄 The three modes

| Mode | Priority | Badge colour | Speed | When it kicks in |
| :--- | :---: | :---: | :---: | :--- |
| **Floor** | Highest | Blue (`#83c1ff`) | **0.15x** (fixed) | Buffer is about to run out. Emergency brake, plus volume ducking. |
| **Speedup** | Low | Red (`#ff8983`) | 1.25x | Buffer is comfortably deep *and* speeding up is actually gaining ground. Catches up to the live edge. |
| **Normal** | — | White (`#eee`) | 1.00x | Nothing to do. |

Higher-priority modes always win. The 0.15x floor speed isn't configurable on purpose — it's a
safety net, not a preference.

Each threshold carries hysteresis in the direction of the current mode, so playback rate and volume
don't chatter when the buffer sits exactly on a boundary. The width is **0.2 s** at every level.
On top of that, **starting** a speed-up is rate-limited to once every 2 seconds. Nothing else is
delayed — not leaving a speed-up, not entering Floor, not leaving it. Only the direction that
*increases* intervention is treated cautiously; backing off and falling back to safety always take
effect at once. Holding 1.25x for two more seconds after the controller has decided it isn't safe
would spend buffer it has already judged it can't spare. Widening a threshold alone can't stop the
chatter, because the value being compared against it moves as well. (With auto-adjust **Off**, the
speed-up decision uses no fixed 0.2 s band; the gap between your own start and stop thresholds is
the band instead.)

**When speeding up stops helping, it stops speeding up.** Live video is only ever produced in real
time, so once you reach the live edge there is no gap left to close. Holding a higher rate there
just makes playback outrun each arriving segment and stall briefly, over and over, which lowers the
effective speed rather than raising it. Slipstream Live compares the seconds the speed-up *should*
have gained against the seconds it *actually* gained, and stands down when the latter falls below
half the former. If you drift behind again, it goes straight back to catching up.

**Watching a rewound stream (DVR).** By default, Slipstream Live speeds up after you rewind too, as long
as there's enough buffer, and takes you back to the live edge. To watch the rewound part at normal
speed instead, turn on **Don't speed up during DVR** on that site's tab (added in 1.14.0, off by default).
While the player reports that you're not at the live edge and you're at least **Delay to treat as DVR (s)**
(60 seconds by default) further behind than usual, playback stays at 1.00x with neither the speed-up nor
the 0.15x brake. Going back to the live edge, for example with the Live button, resumes normal control.
Falling that far behind for other reasons, such as pausing, counts too. The setting is on the YouTube,
Twitch, TwitCasting, DAZN, Kick, and ABEMA tabs.

**A note on premieres:** a YouTube premiere plays a pre-recorded video on a live schedule, and
while it runs it is indistinguishable from a live stream. Slipstream Live leaves premieres alone by
default — the whole point of a premiere is that everyone watches the same moment together, and
catching up there just means running ahead of the chat. Turn **Control premieres** on at the bottom
of the **YouTube** tab if you'd rather have it treat them like any other live stream.

**Recovering from a dead player.** On Twitch the player occasionally stops outright with a numbered
error — #3000 is the common one. The usual cure is a page reload, which costs you the chat and your
place in it. Slipstream Live watches for that error and presses Twitch's own reload button instead,
so playback comes back in about a second with the page untouched. It waits a moment first in case
the player rights itself, tries a few times at widening intervals, and then stops rather than
hammering a stream that has simply ended. This is on by default and can be switched off on the
**Twitch** tab.

**Recovering from Kick's endless spinner.** On Kick, playback sometimes stays on the loading spinner
and never resumes, typically after video data has stopped arriving for a while. No error is raised,
so Kick's own reconnect logic never kicks in either, and the usual cure is again a page reload.
When the position hasn't moved for about 6 seconds while loading, Slipstream Live has Kick's player
reload the stream — the same steps Kick takes itself when recovering from an error. If the player is
stuck on a seek that never completed, it first seeks again to the current position to finish it,
because reloading alone doesn't clear it. The page stays as it is, and the picture comes back within a
few seconds. It tries a few times at widening intervals and then stops, and never acts while you've
paused, during ads, or on VODs. If the playback token has expired, Kick's own reconnect logic fetches a
fresh one and loads it (Slipstream Live never makes a request itself). This is on by default and can be
switched off with **Recover from endless loading** on the **Kick** tab.

**TikTok LIVE on Chrome.** TikTok picks one of two playback pipelines when the page opens. On
Chrome 122 or later with 6 or more CPU cores (Edge excluded), it decodes the video itself with
WebCodecs and only *shows* the result in the `<video>` element as a live MediaStream. A MediaStream
plays at 1.0x by definition, so `playbackRate` is ignored, and TikTok's own internal speed setting
doesn't move the audio clock the picture follows either — in that pipeline there is no way to change
the speed at all. Everywhere else — Firefox, Edge, Chrome with fewer cores — TikTok uses ordinary
Media Source Extensions playback, where speed control works exactly as on YouTube. So, before any of
TikTok's own scripts run, Slipstream Live has TikTok pages see at most 4 CPU cores
(`navigator.hardwareConcurrency`), and TikTok then picks the standard pipeline. The change is limited to
TikTok's own pages, in Chromium browsers, and doesn't reach other sites. Because the choice is made
when the page loads, a change to this setting takes effect after a reload. Switch **Allow speed
changes in Chrome** off on the **TikTok** tab to let TikTok choose on its own; Slipstream Live then
leaves TikTok LIVE alone whenever the WebCodecs pipeline is in use.
**Douyin's live rooms work the same way.** Checked in December 2026 in Chrome on an 8-core PC: left alone, Douyin
also used the WebCodecs pipeline; with 4 cores shown before Douyin's scripts ran, it switched to MSE, and 1.5x
played at 1.498x. Douyin gets the same treatment, and the **Douyin** tab has the same **Allow speed changes in
Chrome** switch (on by default).

**What Slipstream Live leaves alone:** archived videos (VODs), clips, and ad breaks are never
touched — only live playback is controlled. TwitCasting's "Ultra low latency (β)" mode (超低遅延, a
switch in the player's settings menu) is excluded too: it
delivers video over WebRTC, which has no read-ahead buffer to measure and ignores `playbackRate`
entirely. Those streams are already close to real time, so there's nothing to catch up on.
(TwitCasting streams with that switch off are controlled as usual.) On
TikTok, only LIVE pages (`/live` and `/@name/live`) are watched; videos in the feed are never touched.
On Douyin, only live rooms on `live.douyin.com` (`live.douyin.com/<number>`) are watched; the previews on its home page and everything on `www.douyin.com` (short videos, and live streams in its feed) are never touched.
On Facebook, any live video on `www.facebook.com` is controlled, wherever it plays (the Live page, a page's own video page, the feed); recorded videos, reels, and replays of finished broadcasts are left alone. On Instagram, only live pages (`instagram.com/<user name>/live/`) are watched; the feed, reels, and stories are never touched. Once a broadcast ends, replaying what's left of it runs at normal speed on both.
On Niconico, live programs on Niconico Live (`live.nicovideo.jp`) are controlled while you watch the live edge. Timeshift playback, and rewinding a live program (a premium-member feature with its own speed menu), are left alone, as is the video site Niconico Video (`www.nicovideo.jp`).
On Kick, VODs (including the VOD of a stream that's still live) and clips are left alone, and so are the ad
breaks Kick inserts into a live stream — the player announces them, and control resumes when they end.
On ABEMA, on-demand videos are left alone, and so are the commercial breaks inserted into a TV channel;
control resumes once the programme is back.

**On YouTube and ABEMA**, if *you* pick a speed other than 1.00x in the player menu,
Slipstream Live hands control back to you and stops adjusting. (On ABEMA, the speed setting lives in the
on-demand style player used for chase play; the TV-channel player has none.) (Twitch, TwitCasting, TikTok LIVE, DAZN, Kick, Douyin, Facebook, Instagram, and Niconico have no such
menu on live streams, so Slipstream Live stays in charge there — and on Twitch and Kick, whose players come from the
same family, also stops the player's own built-in catch-up from fighting with it. When TwitCasting's player
tries to catch up by itself at 1.02x, Slipstream Live's decisions take precedence too. On DAZN's low-latency
streams, where the player (dash.js) tries to speed up and slow down by itself, Slipstream Live's
decisions take precedence in the same way. So do they on Facebook, whose player switches between 1x and 1.1x by itself
to catch up on some streams, and on Douyin, whose player goes to 1.1x right after a stream opens.)

---

## ⚙️ Settings

### Site settings (per platform)

| Setting | Range | YouTube | Twitch | TwitCasting | TikTok | DAZN | Kick | ABEMA | Douyin | Facebook | Instagram | Niconico | What it does |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Speed up when delayed** | ON / OFF | ON | ON | ON | ON | ON | ON | ON | ON | ON | ON | ON | Master switch for catching up. |
| **Speed-up playback rate** | 1.05x–4.00x | 1.25x | 1.25x | 1.25x | 1.25x | 1.25x | 1.25x | 1.25x | 1.25x | 1.25x | 1.25x | 1.25x | How fast to catch up (0.05 steps). Higher = faster, but eats buffer. |
| **Auto-adjust buffer threshold** | Off / Stable / Standard / Aggressive | Standard | Standard | Standard | Standard | Standard | **Off** | Standard | Standard | Standard | Standard | Standard | Let Slipstream Live decide when it's safe to speed up. **Recommended.** (Kick alone defaults to Off — see *Why are Kick's defaults different?* below.) |
| **Speed-up start buffer threshold** | 0.1–100.0s | 10.0s | 10.0s | 10.0s | 10.0s | 10.0s | 5.5s | 10.0s | 10.0s | 10.0s | 10.0s | 10.0s | Only used when auto-adjust is **Off**: start speeding up once this much video is loaded. With maximum slowdown on, speed-up won't start until buffer health is more than 0.4 s above the maximum slowdown threshold. |
| **Speed-up stop buffer threshold** | 0.1–100.0s | 9.0s | 9.0s | 9.0s | 9.0s | 9.0s | 5.0s | 9.0s | 9.0s | 9.0s | 9.0s | 9.0s | Only used when auto-adjust is **Off**: while speeding up, return to normal speed once buffer health drops below this. Setting it above the start threshold raises the start threshold to match. |
| **Maximum slowdown on buffer depletion** | ON / OFF | ON | ON | ON | ON | ON | ON | ON | ON | ON | ON | ON | Master switch for the 0.15x emergency brake. |
| **Maximum slowdown threshold** | 0.0–10.0s | 0.80s | 2.00s *(FF 0.50s)* | 0.30s | 0.50s | 0.80s | 2.00s | 0.80s | 0.50s | 0.80s | 0.80s | 0.30s | Drop to 0.15x while buffer health is below this. |
| **Lower volume during maximum slowdown** | ON / OFF | ON | ON | ON | ON | ON | ON | ON | ON | ON | ON | ON | Ducks the audio while at 0.15x. |
| **Volume during maximum slowdown** | 0–100% | 30% | 30% | 30% | 30% | 30% | 30% | 30% | 30% | 30% | 30% | 30% | Percentage of *your* current volume (5% steps). 100 = no change, 0 = mute. |
| **Don't speed up during DVR** | ON / OFF | OFF | OFF | OFF | — | OFF | OFF | OFF | — | — | — | — | While you're watching a rewound stream, plays at 1.00x and uses neither the speed-up nor the 0.15x brake (see *Watching a rewound stream (DVR)* above). The row doesn't appear on sites where you can't keep watching a rewound stream, nor on Niconico, where rewound playback is never touched anyway. |
| **Delay to treat as DVR (s)** | 10–600s | 60s | 60s | 60s | — | 60s | 60s | 60s | — | — | — | — | Only used when *Don't speed up during DVR* is **On**: stand down once you're at least this much further behind than usual (5 s steps). |
| **Control premieres** | ON / OFF | OFF | — | — | — | — | — | — | — | — | — | — | Whether premieres count as live streams. Off = they're left alone entirely. YouTube only, so the row appears on that tab alone. |
| **Recover from player errors** | ON / OFF | — | ON | — | — | — | — | — | — | — | — | — | Presses Twitch's own reload button when the player stops with a numbered error such as #3000, so playback returns without a page reload. Twitch only, so the row appears on that tab alone. |
| **Recover from endless loading** | ON / OFF | — | — | — | — | — | ON | — | — | — | — | — | When the position hasn't moved for about 6 seconds on the loading spinner, has Kick's player reload the stream, so playback returns without a page reload (see *Recovering from Kick's endless spinner* above). Kick only, so the row appears on that tab alone. |
| **Allow speed changes in Chrome** | ON / OFF | — | — | — | ON | — | — | — | ON | — | — | — | Has TikTok and Douyin pages see at most 4 CPU cores, so Chrome plays them through the standard pipeline whose speed can be changed (see *TikTok LIVE on Chrome* above). Takes effect after a page reload, and does nothing on Firefox. TikTok and Douyin only, so the row appears on those two tabs alone. |

*FF = the default used on Firefox, which reports buffer levels differently. Twitch is the only
site where it differs.*

> **Why is Twitch's threshold so much higher?** Twitch sometimes stops delivering video for around
> 10 seconds at a time. On Chrome that ends in error #3000 and needs a reload, so the default is set
> higher. Firefox recovers on its own, so it keeps the normal default.

> **And TikTok's?** TikTok LIVE arrives over HTTP-FLV in small pieces every 0.05–0.2 seconds, so its
> buffer hardly saw-tooths at all. 0.50s sits between TwitCasting's 0.30s and YouTube's 0.80s.

> **And DAZN's?** DAZN, like YouTube, streams MPEG-DASH in chunks (segments) a few seconds long,
> and its buffer saw-tooths in much the same way, so it shares YouTube's 0.80s.

> **And Douyin's 0.50s?** Douyin's live rooms use the same HTTP-FLV as TikTok LIVE, with video arriving in
> small, gap-free pieces of 0.02–0.15 s (measured December 2026). The buffer barely ripples, so it shares TikTok's value.

> **And ABEMA's?** ABEMA also plays MPEG-DASH (dash.js); its TV channels arrive in chunks from a few seconds up to
> about 10 seconds long. The buffer saw-tooths by that much, but even at the bottom of each tooth a few seconds are
> usually left, so it shares YouTube's and DAZN's 0.80s.

> **And Facebook's and Instagram's?** Facebook and Instagram stream MPEG-DASH in 1–2 second segments, like YouTube, so they share its 0.80s. How often the segments arrive differs: on the streams measured on December 30, 2026, Facebook delivered 1–2 seconds of video every 1–2 seconds, while Instagram delivered about 10 seconds' worth every 10 seconds. Slipstream Live measures that interval and sizes its read-ahead target to it.

> **And Niconico's 0.30s?** Niconico's own player stays only 1–3 seconds behind the live edge, and jumps ahead when it falls further. On the programs measured on December 30, 2026, buffer health bottomed out at 0.6–1.5 seconds even when all was well, so it uses TwitCasting's 0.30s to avoid slowing down for no reason.

> **Why are Kick's defaults different?** Kick often stops delivering video for around 10 seconds, and
> once the loading spinner appears, playback frequently never resumes. Each gap throws off the statistics
> auto-adjust relies on, so Kick alone has auto-adjust **Off** and uses three values chosen so that a gap
> doesn't stop playback (the same on Chrome and Firefox):
>
> * **Speed-up starts at 5.5s of buffer and stops at 5.0s** — even after catching up, about 5 seconds of
>   video stays loaded.
> * **Maximum slowdown threshold is 2.00s** (the same as Twitch) — the last 2 seconds last about
>   13 seconds at 0.15x.
> * Together, spending 3 of those 5 seconds at 1.00x and the last 2 at 0.15x rides out about
>   **16 seconds** without data.
>
> On low-latency streams the buffer normally sits at only 1.3–2.5 seconds, so 0.15x kicks in more often
> at first, and the buffer builds up as it does. For the times playback stalls anyway, **Recover from
> endless loading** on the **Kick** tab is on by default. If you'd rather keep latency lower, set
> **Auto-adjust buffer threshold** back to **Standard** and the maximum slowdown threshold back to 0.80s
> (the defaults up to 1.8.x).

#### The four auto-adjust levels

| Level | Trough window | Safety factor | Added margin | Hysteresis | Character |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Off** | — | — | — | start − stop | No estimation; uses the **Speed-up start/stop buffer thresholds** as-is. |
| **Stable** | 2 min | 10 | 1.0s | 0.2s | Longest window, largest factor. Speeds up only when the troughs have stayed high for a while, so it rarely drops to 0.15x — at the cost of speeding up far less often. Good for music. |
| **Standard** | 20s | 5 | 0.3s | 0.2s | The balanced middle ground. The default, and enough for most connections. |
| **Aggressive** | 5s | 3 | 0.1s | 0.2s | Short window; reacts quickly to recent headroom and closes the gap harder, but reaches maximum slowdown more often. |

*The window and the safety factor move together on purpose: a longer window makes a consistent
trough history harder to accumulate, and a larger factor makes any remaining scatter count for more.
Changing only one of them would blur the difference between the levels.*

*Why **Stable** suits music: on a concert, DJ set, or any performance stream, a change of playback
rate is something you **hear**. Your browser keeps the pitch steady, but the tempo doesn't — and a
drop to 0.15x wrecks the audio outright. Stable cuts down how often the rate moves at all, and makes
the emergency brake far less likely to fire. You stay a little further behind live in exchange, which
rarely matters when you're listening rather than chatting.*

*The added margin sits on top of your **Maximum slowdown threshold**. With that switch **Off**, the
automatic levels protect one segment's worth of buffer instead — as reported by the site or measured,
roughly 0.5–10 seconds — because there is no 0.15x brake left to catch a trough that reaches zero.*

*The automatic levels also damp the decision twice over: hysteresis raises the entry line by 0.2 s,
and after any mode change at least 2 seconds pass before the next speed-up may begin. With
auto-adjust **Off** neither applies — the speed-up starts the instant buffer health reaches your
**start** threshold and stops the instant it drops below your **stop** threshold. The gap between
the two is the hysteresis (1 second with the 10 s / 9 s defaults): widen it and the rate switches
less often; set both to the same value and you get the single-line behaviour of 1.5.0 and earlier.
(The 0.15x brake is a separate test and keeps its own hysteresis either way.)*

*One exception: while **Maximum slowdown on buffer depletion** is on, even auto-adjust **Off** won't start a
speed-up until buffer health is more than 0.4 s above the **Maximum slowdown threshold**. A start
threshold below that would speed up straight into 0.15x, leave it, and speed up again, bouncing
between the two about once a second.*

### All-sites settings

| Setting | Default | What it does |
| :--- | :---: | :--- |
| **Change playback speed** | ON | Master switch for speed control. Off = no speed changes and no badges at all (the four rows below are a separate feature and keep working). |
| **Show playback rate** | OFF | Shows the speed badge in the player. |
| **Show latency** | OFF | Shows how far behind live you are. |
| **Show buffer health** | OFF | Shows how many seconds are loaded ahead. |
| **Show broadcast time** | OFF | Shows in the control bar when the scene on screen actually aired (see *Broadcast time* above). On Twitch, the start time is requested from Twitch's server. |
| **Display format** | `[YYYY/MM/DD hh:mm:ss]` | How the time is written (up to 100 characters). The symbol list is in the settings; click a symbol to insert it. |
| **Also show elapsed time when live** | ON | During a live stream, puts the time since it started in front of the time. |
| **Always show the control bar below the video** | OFF | Keeps each site's own control bar visible below the video instead of overlaying it (full screen is left alone). |

---

## 💡 How it works

### The short version

Every 20 milliseconds (once a second while paused), Slipstream Live measures **buffer health** — how many seconds of video are
loaded and ready to play — and picks one of the three modes based on that number.

The tricky part is knowing when it's safe to speed up. Buffer health is never a steady number:
video arrives in chunks ("segments"), so the buffer jumps up when a chunk lands, then drains
steadily until the next one. Plotted over time it looks like a sawtooth.

If Slipstream Live sampled at a random moment and happened to catch a **peak**, it would assume
there's plenty of room, speed up, and then hit the very next **trough** with nothing left —
freezing the video. So instead of trusting any single reading, it estimates where the *troughs*
actually are.

### The maths (optional reading)

<details>
<summary>How the trough is estimated without knowing the segment length</summary>

If you sample a sawtooth wave at random times, your readings are spread evenly across
`[trough, trough + S]`, where `S` is the segment length. For a uniform distribution:

$$avg = trough + \frac{S}{2}, \qquad sd = \frac{S}{2\sqrt{3}}$$

Solving the second equation for `S` and substituting into the first makes `S` cancel out entirely:

$$trough = avg - \sqrt{3} \times sd$$

So a short-term average and standard deviation are enough to locate the trough — no knowledge of
the stream's chunk size required. The sampling window adapts to each stream (roughly the segment
duration, clamped to 1–30 seconds), and the estimate is withheld until there are at least 8 samples
covering half the window, so an incomplete cycle can't produce a falsely optimistic answer.

Two further corrections keep the estimate honest:

* **Known-input compensation.** When Slipstream Live itself runs at 1.25x, the buffer drains for a
  reason that has nothing to do with the connection. It accumulates its own excess consumption,
  `D(t) = ∫(rate − 1)dt`, and stores every sample in compensated coordinates (`health + D(t)`), so
  its own speed changes don't bias the trough or inflate the standard deviation. Without this, the
  system oscillates: speed up → headroom collapses → return to 1.00x → headroom recovers → repeat.
* **Unstable stretches are counted, not thrown away.** During start-up, recovery from a stall, or
  any other stretch where the buffer *level* itself moves fast, the standard deviation measures that
  movement rather than the sawtooth amplitude, so the trough estimate comes out low and scattered.
  Up to 1.10.x such stretches were rejected and the trough history was discarded, and it was also
  discarded on every mode change (except the start of a speed-up). That left the decision resting
  on the clean troughs that follow a wobble: the scatter looked small, a speed-up began early, and
  the next wobble pushed the buffer into maximum slowdown. From 1.11.0 the troughs from unstable
  stretches stay in the history, and mode changes no longer clear it. The wobble becomes scatter,
  `K` multiplies it, and `room` stays small for as long as the wobble remains inside the long window
  — so a stream that tends to wobble keeps itself cautious automatically. Stationarity is still
  measured (the slope of the compensated average, which reduces to `fetch rate − 1`, over one second
  of history, against a 0.9 s/s limit), but only to report `calm=` in the debug log.

Samples are collected only on the evenly-spaced timer ticks. The loop also runs on `timeupdate`,
`progress` and `waiting`, but `waiting` fires precisely when the buffer empties, so feeding those
readings into the statistics would skew the distribution toward the trough and break the uniform
assumption. Event-driven ticks update `D(t)` only. Likewise, while playback is paused, seeking, or
waiting on data (`readyState < 3`), the buffer isn't being consumed at the nominal rate, so `D(t)`
is not accrued for that interval either.

Those trough estimates are then collected over a long window (2 minutes at Stable, 20 s at Standard,
5 s at Aggressive) and reduced by a safety factor `K` (10, 5 and 3 respectively) to get the usable
headroom:

$$room = troughAvg - K \times troughSd$$

`room` stays `NaN` until the trough history spans at least 1 seconds — a single sample would have
a standard deviation of zero and pass through with no safety margin at all. Speeding up is allowed
only while `room` stays above the buffer level you've asked Slipstream Live to protect (your maximum
slowdown threshold plus the level's added margin — or, with maximum slowdown switched off, one
segment's worth of buffer as reported by the site, since nothing else is left to catch a trough that
reaches zero). Because
`K` is large, headroom only opens up when the troughs are *consistent* — an unstable connection
naturally suppresses speed-ups. And while there isn't enough data yet, `room` is `NaN`, every
comparison against it is false, and Slipstream Live falls back to doing nothing.

One shortcut sits above all of this. Once buffer health passes 20 seconds — or your maximum
slowdown threshold plus 10 seconds, whichever is higher — the trough estimate is no longer what
limits the decision, and Slipstream Live speeds up without waiting for it, falling back to the
statistical test once health drops below 15 seconds. This matters after a manual seek: while the
buffer refills, its level climbs steadily, the trough estimates lag behind it and scatter widely, and
without the shortcut the extension would sit at 1.00x with a minute of video already loaded. The shortcut applies to the automatic levels only — with auto-adjust **Off**, your manual
thresholds are used exactly as set: the speed-up begins the moment buffer health reaches the start
threshold and ends the moment it drops below the stop threshold, with no added margin and no
waiting period.

</details>

### Knowing when speeding up is pointless

Everything above answers "is there enough buffer to speed up safely?" — but that is not the same
question as "is there any point in speeding up?"

Live video is produced in real time, so the buffer refills at 1.0x no matter how fast you play it.
Running at 1.25x spends that cushion at 0.25 s per second, and once it's gone you are at the live
edge. Hold 1.25x there and playback keeps outrunning the next arriving segment, stalling for a
fraction of a second each time. Averaged out, the effective speed drops back to 1.0x — or below —
while the picture visibly hitches every couple of seconds.

Buffer health can't detect this. Each stall lets the buffer refill, so health settles at a
comfortable-looking 2–4 seconds and `room` stays well above the margin. Health is the *result* of
the stalling, not its cause.

So Slipstream Live checks the outcome directly. The rate is its own decision, so the gain it should
be producing is known exactly, and the gain it actually produced is visible in the playhead:

$$asked = \int (rate - 1)\,dt, \qquad got = \Delta position - \Delta wallclock$$

Both are summed over a 12-second window. Once `asked` exceeds 1 second and `got` has come in under
half of it, the speed-up is judged futile and Speedup is skipped regardless of buffer health. It is
re-armed as soon as latency grows past a threshold beyond where it stood at that moment — you've
fallen behind again, so there's real ground to make up — or after 30 seconds, whichever comes
first. That threshold scales with the site's segment length, so it means the same thing on sites
whose baseline latency differs by more than tenfold.

Unlike `D(t)` above, this measurement deliberately *includes* the time spent waiting on data. Those
stalls are exactly the loss being measured; only genuine pauses and seeks are excluded.

Badges are redrawn at most 10 times per second, and all statistics are smoothed, so the speed
doesn't visibly oscillate.

When there's nothing to control, the loop drops to a 1-second watch mode rather than stopping. It
can't rely on media events to wake it: YouTube and Twitch play ads through the same `<video>` as
the stream, so when an ad ends there's no `loadstart` or `play` to listen for — only a DOM class
changes. The timer stops completely in two cases only: when speed control is switched off, and when the
page loses touch with the extension because it was disabled, removed, or updated. Switching speed control
back on always announces itself through the settings attribute. A page that lost touch starts working again
once reloaded (on Firefox, as soon as the extension is back). The loop also runs once immediately when the
tab becomes visible again.

---

## 🧭 What it can and can't do

### Why playback is sometimes less steady

Your browser plays a live stream while holding a small reserve (the buffer) of the video and audio
sent by the site's server. Slipstream Live speeds playback up slightly while that reserve is large,
so you can catch up to the live edge. The closer you get to the edge, the thinner the reserve
becomes — so in exchange for lower delay, playback can sometimes be less steady (dropping to the
minimum speed, or switching rates more often).

If that bothers you, set **Auto-adjust buffer threshold** to **Stable**. A little more delay
remains, but playback settles down. On streams that keep only a small reserve to begin with, there
is little delay to recover, so the effect may be hard to notice.

### When video stops arriving

The browser can only play the video and audio the server has already sent. If nothing arrives,
there is nothing left to play. Neither browsers nor extensions offer a way to make the server send
data faster or to make the player load further ahead — how much is loaded, and when, is decided by
each site's player and server.

If video stops arriving even though your own connection is solid, the cause is almost always
somewhere else: a busy server, congestion along the way, or trouble with the streamer's connection
or equipment. Waiting a moment, or lowering the quality in the player, often helps.

### Requesting a new site

Requests are always welcome — please post them in
[GitHub Discussions](https://github.com/Tail4126/SlipstreamLive/discussions). Some sites may not be
possible to support, for example when:

* the site's player doesn't accept speed changes (this includes streams that keep no buffer at all,
  such as TwitCasting's ultra-low-latency mode)
* the developer can't actually watch the site to test it (paid or region-locked services)
* the site changes so often that keeping it working reliably isn't realistic

Thank you for understanding.

---

## ❓ Troubleshooting

**It never speeds up.**
Auto-adjust is deliberately cautious: on an unstable connection it will decide that speeding up
isn't safe. Try moving **Auto-adjust buffer threshold** one step toward **Aggressive** first. If that still
isn't enough, set it to **Off** and configure **Speed-up start buffer threshold** manually (try 15–20
seconds and work down). With auto-adjust **Off**, the speed-up starts the moment buffer health
reaches the start threshold, and stops as soon as it drops below **Speed-up stop buffer threshold**
— no extra margin and no waiting period. If the rate switches back and forth more than you'd like,
lower the stop threshold to widen the gap between the two, or switch auto-adjust back on.

**It sits at 1.00x right after seeking, even with plenty of video buffered.**
Make sure you're on 1.1.0 or later. From that version, buffer health above 20 seconds allows a
speed-up on its own, without waiting for the trough statistics — which the burst of fast loading
that follows a seek would otherwise keep unusable for a while.

**The badge says 1.25x but it doesn't feel any faster, and the picture hitches every few seconds.**
You've reached the live edge. Live video only arrives in real time, so beyond that point a higher
rate adds stalls without adding speed. Version 1.1.2 and later detects this and stands down
automatically, so check your version first. If it persists, look at `gain=` in the debug log —
`FUTILE` means the detection is working.

**It drops to 0.15x too often.**
Move **Auto-adjust buffer threshold** one step toward **Stable** — a longer window and a larger
safety factor mean a speed-up is only allowed once the troughs have proved themselves. Otherwise
raise the manual **Speed-up stop buffer threshold**, or lower **Speed-up playback rate** so the buffer drains more slowly.
Lowering **Maximum slowdown threshold** delays the brake, but increases the chance of an actual
freeze.

**Nothing happens at all.**
Check that **Change playback speed** is ON, that you're on a *live* stream rather than a VOD or
clip, and that you haven't set a manual playback speed in the player menu. On a YouTube premiere,
also check **Control premieres** at the bottom of the **YouTube** tab — it's off by default, so
premieres are skipped until you turn it on. Right after the extension is updated or disabled, tabs
that were already open stop being controlled; reload the page to pick up the new version.

**Nothing happens on TwitCasting.**
Check whether "Ultra low latency (β)" (超低遅延) is switched on in the player's settings (gear) menu.
That mode arrives over WebRTC and is outside Slipstream Live's scope — switch it off if you want
Slipstream Live to manage the stream.

**Nothing happens on TikTok.**
Make sure you're on a LIVE page (`tiktok.com/live` or `tiktok.com/@name/live`) — videos in the feed
are left alone. On Chrome, check that **Allow speed changes in Chrome** is ON on the **TikTok** tab,
then reload the page: TikTok picks its playback pipeline when the page loads, so switching the
setting on doesn't affect a page that's already open. With the debug log on, a line starting with
`tiktok: the WebCodecs player is in use` means the page is still on the pipeline that can't be
sped up.

**Nothing happens on DAZN.**
If **Enable on this site** (or **Enable on DAZN**) is showing at the top of the **DAZN** tab, access to the
site hasn't been granted yet — press it and allow access. If it still does nothing afterwards, reload
the page. Replays, highlights and other videos that aren't live are left alone.

**Nothing happens on Kick.**
Same as DAZN: if **Enable on this site** (or **Enable on Kick**) is showing at the top of the **Kick** tab,
press it and allow access, then reload the page if needed. VODs and clips are left alone, and so are ad
breaks. Kick only builds its control bar while you move the mouse over the player, so the badges come
and go with it.

**Nothing happens on ABEMA.**
Same as DAZN: if **Enable on this site** (or **Enable on ABEMA**) is showing at the top of the **ABEMA** tab,
press it and allow access, then reload the page if needed. Live playback such as the TV channels
(`abema.tv/now-on-air/…`) is controlled; on-demand videos are left alone, and so are the commercial breaks
inserted into a TV channel. ABEMA only shows its controls while you move the mouse over the player, so the
badges (to the left of the fullscreen button) come and go with them.

**Nothing happens on Douyin.**
Same as DAZN: if **Enable on this site** (or **Enable on Douyin**) is showing at the top of the **Douyin** tab,
press it and allow access, then reload the page if needed. Only live rooms on `live.douyin.com`
(`live.douyin.com/<number>`) are controlled; the previews on its home page and `www.douyin.com` are left alone. In Chrome, as with TikTok, check that **Allow speed changes in Chrome** is on in the **Douyin** tab and
reload the page. If the debug log shows a line starting with `douyin: the WebCodecs player is in use`, that page is
still playing through the pipeline whose speed can't be changed.

**Nothing happens on Facebook.**
Same as DAZN: if **Enable on this site** (or **Enable on Facebook**) is showing at the top of the **Facebook** tab,
press it and allow access, then reload the page if needed. Only live videos are controlled. The badges sit to the left
of the settings button and, like Facebook's own controls, only show while you move the mouse over the player.

**Nothing happens on Instagram.**
Same as DAZN: if **Enable on this site** (or **Enable on Instagram**) is showing at the top of the **Instagram** tab,
press it and allow access, then reload the page if needed. Only live pages (`instagram.com/<user name>/live/`) are
controlled. Instagram's live screen has no control bar, so the badges appear in a small dark strip at the top left of the video.

**Nothing happens on Niconico.**
Same as DAZN: if **Enable on this site** (or **Enable on Niconico**) is showing at the top of the **Niconico** tab, press it and allow access, then reload the page if needed. Only live programs on `live.nicovideo.jp` are controlled, and only at the live edge. The badges sit to the right of the volume slider.

**Kick stays on the loading spinner.**
Check that **Recover from endless loading** is on in the **Kick** tab. When it is, the stream is reloaded
once the position hasn't moved for about 6 seconds. If a few attempts don't bring it back, the stream
itself or your connection has most likely stopped, so reload the page. To hit the spinner less often in
the first place, raise the maximum slowdown threshold (default 2.00s) and the speed-up stop buffer
threshold (default 5.0s): more video stays loaded for the next gap, at the cost of more latency.

**The badges don't appear.**
They're off by default — turn them on in the **All sites** panel. If a site's control bar can't be
found, Slipstream Live falls back to a small dark strip in the top-left corner of the player.

**Twitch video itself freezes or errors out (unrelated to Slipstream Live)**
Slipstream Live only adjusts playback *speed*, so if the video stops completely or shows an
"Error #XXXX" code, that's almost always a Twitch or Chrome issue rather than Slipstream Live.
Since 1.3.0 it does try to clear those errors for you, so first check that **Recover from player
errors** is ON in the **Twitch** tab. If the error keeps coming back, work through these in order:

1. Check [status.twitch.com](https://status.twitch.com/) for an ongoing Twitch outage
2. Open the same stream in an **Incognito window** (`Ctrl+Shift+N`, `Cmd+Shift+N` on Mac) — if
   that fixes it, the cause is an extension or cached data
3. Turn off all extensions, especially **ad blockers** (Twitch embeds ads directly into the video
   stream, so ad blockers are one of the most common causes of playback errors)
4. Update Chrome via `chrome://settings/help` (official support only covers the two most recent
   versions)
5. Clear your cache and cookies with `Ctrl+Shift+Delete` (`Cmd+Shift+Delete` on Mac)

Still stuck — especially if the screen freezes or goes black? Try toggling **Hardware
acceleration** in `chrome://settings/system` and restarting Chrome. Switch it back if that doesn't
help; it's a diagnostic step, not something to leave changed.

Twitch's own troubleshooting resources are worth a look too:

1. Playback Issue Troubleshooting
[https://help.twitch.tv/s/article/playback-issue-troubleshooting](https://help.twitch.tv/s/article/playback-issue-troubleshooting)
2. Supported Browsers
[https://help.twitch.tv/s/article/supported-browsers](https://help.twitch.tv/s/article/supported-browsers)
3. How to File a Video Playback Issue
[https://help.twitch.tv/s/article/how-to-file-a-video-playback-issue](https://help.twitch.tv/s/article/how-to-file-a-video-playback-issue)
4. Twitch Status
[https://status.twitch.com/](https://status.twitch.com/)

---

## 🌐 Requirements

* **Manifest version:** V3
* **Google Chrome / Chromium-based browsers:** v148 or later
* **Mozilla Firefox:** v159.0 or later
* **Firefox for Android:** v159.0 or later

---

## 🔒 Privacy

The **only network request Slipstream Live ever makes is asking Twitch's own server (`gql.twitch.tv`) for a stream's start time, and only when you've turned on *Show broadcast time* (off by default) and open a Twitch stream.** It sends just the channel name or video number, with no cookies or other credentials. On every other site it makes no network requests at all. It asks for three permissions:

* `storage` — to save your settings locally on your device.
* `activeTab` — to see which supported site you were on when you clicked the toolbar icon, so the settings open on the right tab (only the host name is kept, briefly, in memory that's cleared when the browser closes).
* `scripting` — to register DAZN's, Kick's, ABEMA's, Douyin's, Facebook's, Instagram's, Niconico's, or YouTube TV's scripts once you allow that site (nothing is registered for sites you haven't allowed).

Access to DAZN (`https://www.dazn.com/*`), Kick (`https://kick.com/*` and `https://player.kick.com/*`), ABEMA (`https://abema.tv/*`), Douyin (`https://live.douyin.com/*`), Facebook (`https://www.facebook.com/*`), Instagram (`https://www.instagram.com/*`), Niconico (`https://live.nicovideo.jp/*`), and YouTube TV (`https://tv.youtube.com/*`) is an
**optional permission**, granted only when you press **Enable on this site** in the settings.

The one exception is uninstalling: your browser then opens a short, optional feedback survey in a new
tab. The extension only registers that fixed address in advance — no identifier, no settings, and
nothing about what you were watching is attached to it.

No analytics, no telemetry, no identifiers, no ads. Full details in [PRIVACY.md](PRIVACY.md).

---

## 👩💻 For developers

### Project layout

```
manifest.json          Extension manifest (MV3), shared by Chrome and Firefox — load this one when developing
manifest-chrome.json   Same manifest trimmed for the Chrome Web Store package
manifest-firefox.json  Same manifest trimmed for the addons.mozilla.org package
background.js          Service worker (Chrome) / event page (Firefox): registers the uninstall survey URL and,
                       for sites the user has allowed (DAZN, Kick, ABEMA, Douyin, Facebook, Instagram, Niconico, YouTube TV), their scripts (scripting.registerContentScripts)
popup.html/.css/.js    Settings UI (opens in a tab since 1.13.0; also serves as the options page)
common.js              Wrapper around the storage API, plus log helpers
content.js             ISOLATED world: pushes settings into <html data-slpstrm="...">
inject.js              MAIN world: the control loop (buffer → mode → speed/volume)
adapters/              Per-site glue: youtube.js, twitch.js, twitcasting.js, tiktok.js, dazn.js, kick.js, abema.js, douyin.js, facebook.js, instagram.js, niconico.js (each site loads only its own)
clock/                 ISOLATED world: the broadcast time and the always-visible control bar (ported from OnAir Clock).
                       core.js is the shared engine; <site id>.js / .css read the times and place the clock for each site
shared/schema.js       Single source of truth for settings (types, ranges, defaults)
shared/util.js         Time-series, statistics, DOM and latency helpers shared by the adapters
_locales/              UI translations for 19 languages
docs/                  GitHub Pages: landing page, privacy policy, user manual (en/ja), getting-started guide
                       (README*.html), plain-language changelog (CHANGELOG*.html) + images/
```

MAIN-world scripts can't reach the extension APIs (`browser.storage`), so settings cross the world boundary as a JSON
string on a `data-` attribute. Page scripts can tamper with that attribute, so `inject.js` always
re-validates what it reads against its own independent bounds.

### Adding a site

Write one adapter exposing `video()` / `media()` / `status()` / `needs()` / `root()` / `host()` /
`reset()` plus `respectUserRate` / `gap` / `badgeClass` / `badgeStyle`. Two parts are optional, and `inject.js`
skips them when they're missing: `heal()`, which gets a stuck player going again, and `behind` in the result of
`status()`, how far playback is from the end of the range you can seek in.
`media()` and `status()` may hand back the same result object every time. `inject.js` itself
doesn't need to change, and neither does most of `KEYS` — defaults written with `all()` pick the
new site up automatically, leaving `floorThreshold` to fill in by hand, plus a `false` for the new site in
`recover` and `forceMse`, which list every site by name.

**Don't put new sites into the manifests' `content_scripts`; make them opt-in like DAZN, Kick, ABEMA, Douyin, Facebook, Instagram, and Niconico.**
Adding a host to the static `matches` makes Chrome ask every user to approve the new permission on
update and disable the extension until they do, and Firefox (MV3) never grants host permissions
that an update adds, so the new site simply wouldn't work there. An opt-in site takes four
additions (five with the broadcast time). `background.js`, the settings tabs, and the **Enable all** list pick it up
without changes:

1. Add its hosts to `optional_host_permissions` in all three manifests.
2. Add an entry to `SITES` in `shared/schema.js` whose `origins` holds the same match patterns (this
   makes the settings show **Enable on this site** for it). If you can't keep watching a rewound
   stream on the site, add `dvr: false` too, which hides the *Don't speed up during DVR* rows.
3. Put the adapter at `adapters/<site id>.js`. `scriptsOf()` in `background.js` registers the same
   ISOLATED and MAIN pair as the manifests use, in the MAIN world, in all frames, at `document_start`.
4. Add the site's colors to `popup.css` under `:root[data-site = '<site id>']`; without them its tab falls back to
   the default color.
5. Optionally, for the broadcast time: give the `SITES` entry a `clock` list (match patterns within `origins`,
   top-level pages only) and add `clock/<site id>.js` and `clock/<site id>.css`. `scriptsOf()` then also registers
   `<id>-clock` (`clock/core.js` plus those two files) in the ISOLATED world, top frame only, at `document_end`.
   See the header of `clock/core.js` for what a site file passes to `SLPSTRM_CLOCK.start()`, and keep every rule in the
   CSS behind the `html[data-slpstrm-clock…]` attributes so the page is untouched while the feature is off.

If the new address belongs to a site that's already supported and can share its adapter and settings
(like YouTube TV, `tv.youtube.com`, for YouTube), add it to that site's `extras` in `SITES` instead of a new
site entry (`id` / `label` / `host` / `origins`), and add the host to `optional_host_permissions`. It gets no
tab of its own: the site's tab shows **Enable on this site** only while that address is open in the active tab.

Content scripts get injected into every frame (`all_frames: true`), so a single page ends up
running several independent instances. Frames without a `<video>` settle into the 1-second watch
mode, which is cheap: each tick compares one attribute string and runs a couple of selectors. Note
that `timer stopped` in the debug log means speed control was switched off, or the extension was
disabled, removed, or updated — otherwise it should never appear during playback.

### Debugging

Run this in the *page* console (not the extension's console):

```js
window.__slipstreamliveDebug = true;
```

Once per second you'll get the current mode, the real playback rate, buffer health, the short-term
statistics, the trough statistics, the `room` formula, the shortcut level `ample`, the accumulated
excess consumption `drift`, and the stationarity verdict `calm`. Buffer figures shown as `----`
mean `health` is `NaN`, usually because `video.buffered` is empty. `calm=NO` means the buffer level
is moving fast; from 1.11.0 those troughs are still recorded, so expect the trough `sd` to grow and
`room` to shrink while it lasts — that is the intended caution, not a fault.

Whenever learned data is thrown away, a `flush` line tells you why, e.g.
`flush {what: 'all', reason: 'seeked', samples: 812, troughs: 5640, levels: 50}`. The reasons are
`seeked`, `media changed`, `recover (player healed)`, `dvr hold ended` (*Don't speed up during DVR* let go;
with `(setting disabled)` appended if you switched it off), and `idle: …` when the extension goes idle
(not live, premiere, no video, disabled, no settings, bridge lost). `what: 'levels'` means buffer
health could not be read for a whole short-term window, and `what: 'gain'` means the speed-up was
re-armed after being found futile.

To preview any UI language without changing your browser settings, open the settings page with a
query string, e.g. `popup.html?locale=de`. `popup.html?locale=ar` shows the mirrored right-to-left
layout.

---

## License

Licensed under either of

* Apache License, Version 2.0 ([LICENSE-APACHE](LICENSE-APACHE) or http://www.apache.org/licenses/LICENSE-2.0)
* MIT License ([LICENSE-MIT](LICENSE-MIT) or http://opensource.org/licenses/MIT)

at your option.

### Contribution

Unless you explicitly state otherwise, any contribution intentionally submitted for inclusion in
the work by you, as defined in the Apache-2.0 license, shall be dual licensed as above, without any
additional terms or conditions.
