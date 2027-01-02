# Privacy Policy / プライバシーポリシー

**Last updated / 最終更新:** 2027-01-02

> **Note on Language / 言語に関する注記**
> このポリシーは英語で書いたものが正式版で、日本語訳は参考用です。両者の内容にズレがあった場合は英語版を優先します。
> This policy is written in English; the Japanese version is provided for convenience. If the two disagree, the English version wins.

---

## At a glance / 概要

| Question / 質問 | Answer / 回答 |
| :--- | :--- |
| Does it collect personal data? / 個人情報を収集しますか？ | **No / いいえ** |
| Does it make network requests? / 外部と通信しますか？ | **Only one, to Twitch itself / Twitch 自身への 1 件だけ**: when you turn on *Show broadcast time* (off by default) and open a Twitch stream, the stream's start time is requested from Twitch's own server (§3) / 「配信当時の時刻を表示する」（既定はオフ）をオンにして Twitch の配信を開いたときだけ、配信開始時刻を Twitch 自身のサーバーに問い合わせます（§3）。Nothing else while running; uninstalling opens a survey page / それ以外の通信は動作中にはなく、アンインストール時にアンケートページが開くだけです |
| Does it use analytics or telemetry? / 解析・テレメトリはありますか？ | **No / ありません** |
| Does it record browsing history? / 閲覧履歴を記録しますか？ | **No / いいえ** |
| Where are settings stored? / 設定の保存先は？ | Locally, on your device only / お使いの端末内のみ |
| Are settings synced across devices? / 端末間で同期されますか？ | **No / されません** |
| Does it load remote code? / 外部コードを読み込みますか？ | **No / いいえ** |
| Does the settings page link out? / 設定画面から外部ページを開きますか？ | Only when you click a link / クリックしたときだけ |
| Can I delete everything? / 完全に削除できますか？ | Yes — uninstalling removes all data / はい。アンインストールで全て消えます |
| Firefox data collection declaration / Firefox のデータ収集宣言 | `none` — nothing is collected / 収集なし |

---

## English Version (Official / 正本)

### Overview

This policy explains what data the **Slipstream Live** browser extension (the "Extension") touches and how.

The Extension runs on your device. It doesn't collect, store remotely, or sell any personal data, browsing history, or activity of any kind, and it never contacts a server of the developer or of any third party. The one request it can make goes to Twitch's own server, on Twitch's own pages, and only when you turn on the broadcast time (§3). The only code it runs is what's bundled inside the extension itself.

---

### 1. What gets stored, and what doesn't

#### 1.1 Saved to local storage

| Item | Example | Why |
| :--- | :--- | :--- |
| Per-site settings | Playback rate, buffer thresholds, feature toggles for YouTube / Twitch / TwitCasting / TikTok / DAZN / Kick / ABEMA / Douyin / Facebook / Instagram / Niconico | So your preferences apply on each site |
| Global settings | Master switch, badge display, broadcast time on/off and its display format (e.g. `[YYYY/MM/DD hh:mm:ss]`), elapsed time on/off, always-visible control bar on/off | So your preferences apply everywhere |
| Settings tab state | `youtube`, `twitch`, `twitcasting`, `tiktok`, `dazn`, `kick`, `abema`, `douyin`, `facebook`, `instagram`, or `niconico` | So the settings open on the tab you last selected when you're not on a supported site |
| Settings format version | `2` | So settings saved by an older version are converted to the current format once, after an update |

The "settings tab state" is just a short label for which of the eleven site tabs you last had selected in the settings. No URLs, titles, channel names, video IDs, timestamps — nothing like that. And for any site outside the supported eleven, nothing is recorded at all.

#### 1.2 Only ever in memory (never saved)

| Item | Why |
| :--- | :--- |
| Playback position | To measure how much video is buffered ahead |
| Buffer health | To decide whether to speed up, slow down, or leave it alone |
| Stream latency | To show the optional latency badge |
| Stream start time, and the broadcast time shown | To show the optional broadcast time. Read from the page itself (its structured data or the player), or on Twitch from Twitch's server (§3) |
| Host name of the tab you clicked the toolbar icon on (e.g. `www.twitch.tv`) | So the settings open on that site's tab. Kept in session memory (`storage.session`), overwritten on the next click and cleared when the browser closes; never the full address |

This exists only while the video is playing (or, for the host name, until the browser closes), gets used for the purpose above, and is discarded right after. None of it is ever written to disk or sent anywhere.

---

### 2. Permissions and site access

Three permissions, plus optional site permissions that you grant yourself, per site:

| Permission | Why |
| :--- | :--- |
| **`storage`** | To save and load your settings via `chrome.storage.local` / `browser.storage.local`. Local rather than synced, on purpose — so your settings stay on your device. |
| **`activeTab`** | Used only when you click the toolbar icon, to read the host name of the tab you clicked it on and open the settings on the right site tab. Only the host name is passed on, in session memory (§1.2); only the site label (§1.1) might get saved. |
| **`scripting`** | Used only for DAZN, Kick, ABEMA, Douyin, Facebook, Instagram, Niconico, and YouTube TV, and only after you allow the site: to register the same scripts the other sites get from the manifest, and to start them on that site's pages that are already open. Nothing is registered for a site you haven't allowed. |
| **`https://www.dazn.com/*`** (optional) | Not granted at install. Requested only when you press **Enable on this site** (or **Enable on DAZN**) in the settings, and only granted if you accept your browser's prompt. You can withdraw it at any time in your browser's extension settings. **Enable all** in the **All sites** panel asks for every opt-in site below that you haven't allowed yet (except YouTube TV) in one prompt. |
| **`https://kick.com/*`** and **`https://player.kick.com/*`** (optional) | The same as DAZN, for Kick: requested together only when you press **Enable on this site** (or **Enable on Kick**). `player.kick.com` is Kick's player that other websites embed. |
| **`https://abema.tv/*`** (optional) | The same as DAZN, for ABEMA: requested only when you press **Enable on this site** (or **Enable on ABEMA**). |
| **`https://live.douyin.com/*`** (optional) | The same as DAZN, for Douyin's live site: requested only when you press **Enable on this site** (or **Enable on Douyin**). |
| **`https://www.facebook.com/*`** (optional) | The same as DAZN, for Facebook Live: requested only when you press **Enable on this site** (or **Enable on Facebook**). Facebook has no separate address for live video, so this covers the whole site; what the Extension does there is described below. |
| **`https://www.instagram.com/*`** (optional) | The same as DAZN, for Instagram Live: requested only when you press **Enable on this site** (or **Enable on Instagram**). Instagram has no separate address for live video, so this covers the whole site; what the Extension does there is described below. |
| **`https://live.nicovideo.jp/*`** (optional) | The same as DAZN, for Niconico Live (ニコニコ生放送): requested only when you press **Enable on this site** (or **Enable on Niconico**). When the broadcast time display is on, the Extension also reads the program's start time and the elapsed time that the page itself holds. Niconico Video (`www.nicovideo.jp`) isn't included. |
| **`https://tv.youtube.com/*`** (optional) | The same as DAZN, for YouTube TV (a U.S.-only service): requested only when you press **Enable on this site** in the YouTube tab while a YouTube TV page is open. It shares the YouTube tab's settings. |

Content scripts only run on these sites — nowhere else:

```
https://www.youtube.com/*          https://www.twitch.tv/*
https://m.youtube.com/*            https://player.twitch.tv/*
https://www.youtube-nocookie.com/* https://clips.twitch.tv/*
https://twitcasting.tv/*           https://*.twitcasting.tv/*
https://www.tiktok.com/*
https://www.dazn.com/*             (only after you allow it)
https://kick.com/*                 https://player.kick.com/*   (only after you allow it)
https://abema.tv/*                 (only after you allow it)
https://live.douyin.com/*          (only after you allow it)
https://www.facebook.com/*         (only after you allow it)
https://www.instagram.com/*        (only after you allow it)
https://live.nicovideo.jp/*        (only after you allow it)
https://tv.youtube.com/*           (only after you allow it)
```

Live-chat frames are excluded on purpose. On these pages, the Extension only looks at the video player's buffer state and adjusts speed/volume. It doesn't touch page content, form inputs, cookies, credentials, or account info.

On Twitch and Kick, it also gets a stuck player going again when the matching setting is on (the default): it presses Twitch's own reload button or has the site's player reload the stream. The player then fetches the video again from the service, as it does whenever you reload the page.

When you turn on the broadcast time or the always-visible control bar (both off by default), the Extension also, on the top-level page of each site only: reads the stream's start time from the page (its structured data for search engines, the player, or the broadcast date printed on the page), inserts a small time display into the player's control bar, and changes the layout so the control bar stays visible. What it reads is used only to compute the time shown, and nothing from the page is saved or sent anywhere (the Twitch request in §3 sends only the channel name or video number from the address).

On Facebook and Instagram, the Extension also asks the page's own video player whether the video being shown is live, so that it can leave recorded videos and reels alone. It doesn't read posts, messages, comments, or who you are.

One more thing happens on TikTok and Douyin, in Chromium-based browsers only: the Extension caps the CPU core count that their pages can read (`navigator.hardwareConcurrency`) at 4. Both sites use that number to choose how they play live video, and with fewer than 6 cores they pick the standard method whose speed can be changed. This only changes what those sites' own pages see; nothing is read from them or sent anywhere because of it. It can be switched off with **Allow speed changes in Chrome** on the **TikTok** and **Douyin** tabs.

---

### 3. External communication and tracking

* **One request, to Twitch itself, only when you ask for it** — when **Show broadcast time** is on (it's off by default) and you open a live stream or an archive on Twitch, the Extension asks Twitch's own server (`https://gql.twitch.tv/gql`, the same public API Twitch's website uses, with Twitch's own public client ID) when that stream started. It sends only the channel name or video number taken from the page's address, without cookies or any other credentials, and doesn't ask again on the same page once it has an answer. If the stream hasn't started or the request failed, it asks again every 30 seconds until it gets one. The answer (the start time) is kept in memory only. Twitch's own privacy policy applies to that request, as it does to the rest of the page you're on.
* **No other network requests** — not to a developer server, an analytics provider, an ad network, a CDN, anything. On every other site, the broadcast time uses only what's already in the page.
* **No remote code** — everything that runs ships inside the package. Nothing gets downloaded or evaluated at runtime.
* **No tracking** — no analytics, no telemetry, no unique IDs, no fingerprinting, no tracking cookies, no ads.

#### Links in the settings page

The settings page holds ordinary links to two places. The extension icon and the links in the bottom-right corner (getting started, user manual, and changelog) open the project's documentation site on GitHub Pages. The link in the bottom-left corner opens the developer's page on Ko-fi, where you can support development; it's entirely optional and changes nothing in the Extension. They all open in a new tab.

Nothing is loaded until you click one. Clicking one is an ordinary navigation your browser performs, exactly as if you had typed the address in yourself — the Extension attaches no identifier, no settings, and nothing about what you were watching. Once a page from `github.io` is open, GitHub's own privacy policy applies to it, and on Ko-fi, Ko-fi's does, as it would for any other site you visit.

#### The uninstall survey

When you remove the Extension, your browser opens a short feedback survey (a Google Form) in a new tab. This is a standard browser feature: the Extension registers the address in advance via `runtime.setUninstallURL()`, and by the time the page opens the Extension is already gone.

Opening it is an ordinary navigation, exactly as if you had typed the address in yourself. The address is the same fixed one for everybody — no identifier, no settings, and nothing about what you were watching is attached to it. Answering is entirely voluntary; close the tab and nothing beyond the page request itself is sent. Anything you do choose to write in the form is handled under Google's privacy policy.

---

### 4. Third parties

There's nothing to share, sell, or hand over, because nothing is collected in the first place — including in a business transfer scenario. The only thing ever transmitted is the Twitch request in §3, and it goes to Twitch itself, not to the developer or anyone else.

The Extension also isn't acting as a data processor for YouTube, Twitch, TwitCasting, TikTok, DAZN, Kick, ABEMA, Douyin, Facebook, Instagram, or Niconico. Using those sites is still governed by their own privacy policies.

---

### 5. Keeping and deleting data

Settings stay on your device until you remove them. You can:

* hit **Reset** in the settings to restore defaults, or
* uninstall the Extension, which wipes its local storage along with it (this is also when the survey page above opens).

Since no copy exists anywhere else, there's no separate deletion request to make.

---

### 6. Children's privacy

Not directed at children, and no personal data is collected from anyone regardless of age.

---

### 7. Changes to this policy

This may get updated as the Extension changes or as store requirements change. The "Last updated" date above will move accordingly, and anything significant also gets a note in [CHANGELOG.md](CHANGELOG.md). The current version always lives in `PRIVACY.md` in the source repo.

---

### 8. Contact

Questions, privacy concerns, bug reports — open a GitHub issue, or reach out through the Chrome Web Store / Firefox Add-ons support section.

For how the Extension actually works, see the [user manual](https://tail4126.github.io/SlipstreamLive/manual.html).

---
---

## 日本語版 (Japanese / 参考訳)

### 概要

このポリシーでは、ブラウザ拡張機能「**Slipstream Live**」（以下「本拡張機能」）がどんなデータを扱うのか、扱わないのかを説明します。

本拡張機能は端末内で動きます。個人情報や閲覧履歴、利用状況を収集・外部保存・販売することは一切なく、開発者や第三者のサーバーと通信することもありません。行いうる通信は、配信当時の時刻をオンにしたときに、Twitch のページから Twitch 自身のサーバーへ送る問い合わせ 1 種類だけです（§3）。実行されるのは拡張機能に同梱されたコードだけです。

---

### 1. 保存するデータ・しないデータ

#### 1.1 ローカルストレージに保存するもの

| 内容 | 例 | 理由 |
| :--- | :--- | :--- |
| サイト別設定 | YouTube / Twitch / ツイキャス / TikTok / DAZN / Kick / ABEMA / 抖音 / Facebook / Instagram / ニコニコ生放送 ごとの再生速度、しきい値、機能のオン・オフ | 各サイトで設定を反映させるため |
| 全体設定 | マスタースイッチ、バッジ表示、配信当時の時刻のオン・オフと表示形式（例: `[YYYY/MM/DD hh:mm:ss]`）、経過時間のオン・オフ、再生バーの常時表示のオン・オフ | どのサイトでも設定を反映させるため |
| 設定画面のタブ状態 | `youtube` / `twitch` / `twitcasting` / `tiktok` / `dazn` / `kick` / `abema` / `douyin` / `facebook` / `instagram` / `niconico` | 対応サイト以外を開いているときに、最後に選択していたタブで設定画面を開くため |
| 設定の形式の版 | `2` | 古い版で保存された設定を、更新後に 1 度だけ今の形式へ書き換えるため |

「設定画面のタブ状態」は、設定画面で対応11サイトのうちどのタブを最後に選択していたかを示す短いラベルにすぎません。URL、タイトル、チャンネル名、動画ID、日時などは一切記録しません。対応サイト以外については何も記録しません。

#### 1.2 メモリ上だけで扱うもの（保存しない）

| 内容 | 理由 |
| :--- | :--- |
| 再生位置 | バッファの先読み量を測るため |
| バッファ残量 | 加速・減速・そのままにするかを判断するため |
| 配信の遅延 | 任意機能である遅延バッジの表示のため |
| 配信開始時刻と、表示する配信当時の時刻 | 任意機能である配信当時の時刻の表示のため。ページ自身（検索エンジン向けの構造化データやプレイヤー）から読みます。Twitch だけは Twitch のサーバーに問い合わせます（§3） |
| ツールバーのアイコンを押したときのタブのホスト名（例: `www.twitch.tv`） | 設定画面をそのサイトのタブで開くため。セッション用のメモリ上の領域（`storage.session`）に置き、次に押したときに上書きされ、ブラウザを閉じると消えます。アドレス全体は扱いません |

これらは再生中（ホスト名はブラウザを閉じるまで）だけメモリ上に存在し、上の目的に使われた直後に破棄されます。保存も送信もされません。

---

### 2. 権限とサイトアクセス

要求する権限は3つと、ユーザーがサイトごとに自分で許可する任意のサイト権限です。

| 権限 | 理由 |
| :--- | :--- |
| **`storage`** | 設定を `chrome.storage.local` / `browser.storage.local` に保存・読み込みするため。設定を端末外に出さないよう、あえて同期ストレージではなくローカルストレージを使っています。 |
| **`activeTab`** | ツールバーのアイコンを押した瞬間だけ使い、押したときのタブのホスト名を読んで、設定画面を該当するサイトのタブで開きます。渡すのはホスト名だけで、置き場所はセッション用のメモリ上の領域です（§1.2）。保存されうるのはサイトラベル（§1.1参照）だけです。 |
| **`scripting`** | DAZN・Kick・ABEMA・抖音・Facebook・Instagram・ニコニコ生放送・YouTube TV のためだけに、そのサイトが許可された後でだけ使います。ほかのサイトでマニフェストから読み込んでいるのと同じスクリプトを登録し、すでに開いているそのサイトのページでも動かし始めるためです。許可していないサイトには何も登録しません。 |
| **`https://www.dazn.com/*`**（任意） | インストール時には付与されません。設定画面の **「このサイトで有効にする」**（または「DAZN で有効にする」）を押したときだけ要求し、ブラウザの確認で許可したときだけ付与されます。ブラウザの拡張機能の管理画面からいつでも取り消せます。**「全サイト共通」**パネルの**「まとめて有効にする」**を押したときは、下のサイトのうちまだ許可していないもの（YouTube TV を除く）を、1 回の確認でまとめて要求します。 |
| **`https://kick.com/*`** と **`https://player.kick.com/*`**（任意） | Kick について DAZN と同じ扱いです。**「このサイトで有効にする」**（または「Kick で有効にする」）を押したときだけ、2 つをまとめて要求します。`player.kick.com` は、他のサイトに埋め込まれる Kick のプレーヤーです。 |
| **`https://abema.tv/*`**（任意） | ABEMA について DAZN と同じ扱いです。**「このサイトで有効にする」**（または「ABEMA で有効にする」）を押したときだけ要求します。 |
| **`https://live.douyin.com/*`**（任意） | 抖音の直播のサイトについて DAZN と同じ扱いです。**「このサイトで有効にする」**（または「Douyin で有効にする」）を押したときだけ要求します。 |
| **`https://www.facebook.com/*`**（任意） | Facebook Live について DAZN と同じ扱いです。**「このサイトで有効にする」**（または「Facebook で有効にする」）を押したときだけ要求します。Facebook にはライブ専用のアドレスが無いため、サイト全体が対象になります。そこで何をするかは、この下に書いています。 |
| **`https://www.instagram.com/*`**（任意） | Instagram Live について DAZN と同じ扱いです。**「このサイトで有効にする」**（または「Instagram で有効にする」）を押したときだけ要求します。Instagram にはライブ専用のアドレスが無いため、サイト全体が対象になります。そこで何をするかは、この下に書いています。 |
| **`https://live.nicovideo.jp/*`**（任意） | ニコニコ生放送について DAZN と同じ扱いです。**「このサイトで有効にする」**（または「Niconico で有効にする」）を押したときだけ要求します。配信当時の時刻の表示がオンのときは、番組の開始時刻と経過時間も、ページ自身が持っている情報から読み取ります。ニコニコ動画（`www.nicovideo.jp`）は含みません。 |
| **`https://tv.youtube.com/*`**（任意） | YouTube TV（米国内向けのサービス）について DAZN と同じ扱いです。YouTube TV のページを開いた状態で、YouTube タブの**「このサイトで有効にする」**を押したときだけ要求します。設定は YouTube タブと共通です。 |

コンテンツスクリプトが動くのは以下のサイトだけです。

```
https://www.youtube.com/*          https://www.twitch.tv/*
https://m.youtube.com/*            https://player.twitch.tv/*
https://www.youtube-nocookie.com/* https://clips.twitch.tv/*
https://twitcasting.tv/*           https://*.twitcasting.tv/*
https://www.tiktok.com/*
https://www.dazn.com/*             （許可した場合のみ）
https://kick.com/*                 https://player.kick.com/*   （許可した場合のみ）
https://abema.tv/*                 （許可した場合のみ）
https://live.douyin.com/*          （許可した場合のみ）
https://www.facebook.com/*         （許可した場合のみ）
https://www.instagram.com/*        （許可した場合のみ）
https://live.nicovideo.jp/*        （許可した場合のみ）
https://tv.youtube.com/*           （許可した場合のみ）
```

ライブチャットのフレームはあえて対象外にしています。これらのページで行うのは、プレイヤーのバッファ状態を見て速度・音量を調整することだけです。ページ内容やフォーム入力、Cookie、認証情報、アカウント情報には触れません。

Twitch と Kick では、それぞれの自動復帰の設定がオン（既定）のとき、止まったプレイヤーを立て直すこともします。Twitch 自身の再読み込みボタンを押すか、サイトのプレイヤーに配信を読み込み直させるもので、ページを再読み込みしたときと同じように、プレイヤーが配信サービスから映像を取り直します。

配信当時の時刻か、再生バーの常時表示をオンにしたとき（どちらも既定はオフ）は、各サイトのいちばん外側のページでだけ、次のことも行います。配信開始時刻をページから読む（検索エンジン向けの構造化データ、プレイヤー、ページに書かれた放送日時）、プレイヤーの再生バーに小さな時刻の表示を入れる、再生バーが隠れないようにレイアウトを変える。読んだ内容は表示する時刻の計算にだけ使い、ページから読んだものを保存したり送ったりはしません（§3 の Twitch への問い合わせで送るのは、アドレスにあるチャンネル名か動画の番号だけです）。

Facebook と Instagram では、録画やリールに触らないために、表示中の動画がライブかどうかをページ自身の動画プレイヤーに尋ねます。投稿・メッセージ・コメントや、あなたが誰であるかは読みません。

TikTok と抖音では、Chromium 系ブラウザの場合に限り、もう 1 つだけ行うことがあります。それぞれのページから読める CPU のコア数（`navigator.hardwareConcurrency`）を最大 4 にすることです。どちらのサイトもこの数でライブの再生方式を選んでおり、6 コア未満なら速度を変えられる標準の方式を選びます。変わるのはそのサイトのページから見える値だけで、これによってページから何かを読み取ったり、どこかへ送ったりすることはありません。**TikTok** タブと **Douyin** タブの **「Chrome での速度変更を有効にする」** でオフにできます。

---

### 3. 外部通信・トラッキング

* **Twitch 自身への問い合わせ 1 種類だけ（オンにしたときだけ）** — **「配信当時の時刻を表示する」**（既定はオフ）がオンのときに Twitch のライブかアーカイブを開くと、その配信が始まった時刻を Twitch 自身のサーバー（`https://gql.twitch.tv/gql`。Twitch の Web サイトが使っているのと同じ公開の API で、Twitch 自身の公開の Client-ID を使います）に問い合わせます。送るのはページのアドレスにあるチャンネル名か動画の番号だけで、Cookie などの認証情報は付けません。答えが得られたら、同じページではもう問い合わせません。配信がまだ始まっていないときや失敗したときは、答えが得られるまで 30 秒おきに問い合わせ直します。答え（開始時刻）はメモリ上にだけ置きます。この問い合わせには、開いているページと同じく Twitch のプライバシーポリシーが適用されます。
* **それ以外の通信なし** — 開発者のサーバーにも、解析サービスにも、広告ネットワークにも、CDNにも、どこにも接続しません。ほかのサイトの配信当時の時刻は、ページの中にある情報だけを使います。
* **外部コードなし** — 動くコードは全部パッケージ内にあります。実行時に何かをダウンロードしたり評価したりはしません。
* **トラッキングなし** — 解析、テレメトリ、識別子、フィンガープリンティング、トラッキングCookie、広告、どれも使いません。

#### 設定画面内のリンクについて

設定画面には、2 つの行き先への普通のリンクがあります。拡張機能のアイコンと、右下のリンク（はじめに・取扱説明書・変更履歴）は、GitHub Pages 上のドキュメントサイトを開きます。左下のリンクは、開発を応援できる Ko-fi の開発者のページを開きます（応援は任意で、使える機能は変わりません）。どれも新しいタブで開きます。

クリックするまで、何も読み込みません。クリックしたあとの動作は、そのアドレスを自分で入力したときとまったく同じ、ブラウザによる通常のページ遷移です。本拡張機能が識別子や設定内容、視聴していた配信の情報をリンクに付け足すことはありません。`github.io` のページを開いた後は、他のサイトを訪れたときと同様に GitHub 側のプライバシーポリシーが、Ko-fi のページでは Ko-fi のプライバシーポリシーが適用されます。

#### アンインストール時のアンケートについて

本拡張機能を削除すると、ブラウザが短いアンケートフォーム（Google フォーム）を新しいタブで開きます。これはブラウザの標準機能で、本拡張機能は `runtime.setUninstallURL()` であらかじめアドレスを登録しておくだけです。ページが開く時点で、本拡張機能はすでに存在しません。

開いたあとの動作は、そのアドレスを自分で入力したときとまったく同じ、通常のページ遷移です。アドレスは全ユーザー共通の固定値で、識別子・設定内容・視聴していた配信の情報を付け足すことはありません。回答は任意で、タブを閉じればページの取得以外に何も送信されません。フォームに記入した内容には Google のプライバシーポリシーが適用されます。

---

### 4. 第三者への提供

そもそも何も収集していないので、渡せるものがありません。事業譲渡があった場合も同じです。送信するのは §3 の Twitch への問い合わせだけで、送り先は Twitch 自身です。開発者や他の誰かには送りません。

また本拡張機能はYouTube・Twitch・ツイキャス・TikTok・DAZN・Kick・ABEMA・抖音・Facebook・Instagram・ニコニコ生放送の処理者として動くものでもありません。これらのサービスの利用には、それぞれのプライバシーポリシーが適用されます。

---

### 5. データの保持と削除

設定は消すまで端末内に残ります。消し方は2通り。

* 設定画面の **「リセット」** で初期状態に戻す
* 拡張機能をアンインストールする（ローカルストレージごと消えます。このとき上記のアンケートページが開きます）

どこにも複製がないので、開発者への削除依頼は不要です。

---

### 6. 子どものプライバシー

子ども向けの拡張機能ではなく、年齢に関わらず個人情報は集めていません。

---

### 7. ポリシーの改定

機能変更やストア側の要件変更に応じて更新することがあります。その際は冒頭の「最終更新」日を更新し、重要な変更は [CHANGELOG.md](CHANGELOG.md) にも記載します。最新版は常にソースリポジトリの `PRIVACY.md` にあります。

---

### 8. お問い合わせ

質問、プライバシーに関する懸念、不具合報告はGitHubのIssue、またはChrome Web Store / Firefox Add-onsのサポート欄からどうぞ。

本拡張機能の動作そのものについては[取扱説明書](https://tail4126.github.io/SlipstreamLive/manual.ja.html)をご覧ください。
