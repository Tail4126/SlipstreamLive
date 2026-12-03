# Privacy Policy / プライバシーポリシー

**Last updated / 最終更新:** 2026-12-04

> **Note on Language / 言語に関する注記**
> このポリシーは英語で書いたものが正式版で、日本語訳は参考用です。両者の内容にズレがあった場合は英語版を優先します。
> This policy is written in English; the Japanese version is provided for convenience. If the two disagree, the English version wins.

---

## At a glance / 概要

| Question / 質問 | Answer / 回答 |
| :--- | :--- |
| Does it collect personal data? / 個人情報を収集しますか？ | **No / いいえ** |
| Does it make network requests? / 外部と通信しますか？ | **No while running / 動作中は一切ありません**（§3: uninstalling opens a survey page / アンインストール時のみアンケートページが開きます） |
| Does it use analytics or telemetry? / 解析・テレメトリはありますか？ | **No / ありません** |
| Does it record browsing history? / 閲覧履歴を記録しますか？ | **No / いいえ** |
| Where are settings stored? / 設定の保存先は？ | Locally, on your device only / お使いの端末内のみ |
| Are settings synced across devices? / 端末間で同期されますか？ | **No / されません** |
| Does it load remote code? / 外部コードを読み込みますか？ | **No / いいえ** |
| Does the settings popup link out? / 設定画面から外部ページを開きますか？ | Only when you click a link / クリックしたときだけ |
| Can I delete everything? / 完全に削除できますか？ | Yes — uninstalling removes all data / はい。アンインストールで全て消えます |
| Firefox data collection declaration / Firefox のデータ収集宣言 | `none` — nothing is collected / 収集なし |

---

## English Version (Official / 正本)

### Overview

This policy explains what data the **Slipstream Live** browser extension (the "Extension") touches and how.

The Extension runs entirely on your device. It doesn't collect, transmit, store remotely, or sell any personal data, browsing history, or activity of any kind. It never contacts an external server — the only code it runs is what's bundled inside the extension itself.

---

### 1. What gets stored, and what doesn't

#### 1.1 Saved to local storage

| Item | Example | Why |
| :--- | :--- | :--- |
| Per-site settings | Playback rate, buffer thresholds, feature toggles for YouTube / Twitch / TwitCasting / TikTok / DAZN / Kick / ABEMA | So your preferences apply on each site |
| Global settings | Master switch, badge display | So your preferences apply everywhere |
| Popup tab state | `youtube`, `twitch`, `twitcasting`, `tiktok`, `dazn`, `kick`, or `abema` | So the popup opens on the tab you last selected when you're not on a supported site |
| Settings format version | `2` | So settings saved by an older version are converted to the current format once, after an update |

The "popup tab state" is just a short label for which of the seven site tabs you last had selected in the popup. No URLs, titles, channel names, video IDs, timestamps — nothing like that. And for any site outside the supported seven, nothing is recorded at all.

#### 1.2 Only ever in memory (never saved)

| Item | Why |
| :--- | :--- |
| Playback position | To measure how much video is buffered ahead |
| Buffer health | To decide whether to speed up, slow down, or leave it alone |
| Stream latency | To show the optional latency badge |

This exists only while the video is playing, gets used to compute a speed adjustment, and is discarded right after. None of it is ever written to disk or sent anywhere.

---

### 2. Permissions and site access

Three permissions, plus optional site permissions that you grant yourself, per site:

| Permission | Why |
| :--- | :--- |
| **`storage`** | To save and load your settings via `chrome.storage.local` / `browser.storage.local`. Local rather than synced, on purpose — so your settings stay on your device. |
| **`activeTab`** | Used only when you open the popup, to check the active tab's hostname and pick the right settings panel. The hostname itself is discarded immediately; only the site label (see §1.1) might get saved. |
| **`scripting`** | Used only for DAZN, Kick, ABEMA, and YouTube TV, and only after you allow the site: to register the same scripts the other sites get from the manifest, and to start them on that site's pages that are already open. Nothing is registered for a site you haven't allowed. |
| **`https://www.dazn.com/*`** (optional) | Not granted at install. Requested only when you press **Enable on this site** (or **Enable on DAZN**) in the settings popup, and only granted if you accept your browser's prompt. You can withdraw it at any time in your browser's extension settings. |
| **`https://kick.com/*`** and **`https://player.kick.com/*`** (optional) | The same as DAZN, for Kick: requested together only when you press **Enable on this site** (or **Enable on Kick**). `player.kick.com` is Kick's player that other websites embed. |
| **`https://abema.tv/*`** (optional) | The same as DAZN, for ABEMA: requested only when you press **Enable on this site** (or **Enable on ABEMA**). |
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
https://tv.youtube.com/*           (only after you allow it)
```

Live-chat frames are excluded on purpose. On these pages, the Extension only looks at the video player's buffer state and adjusts speed/volume. It doesn't touch page content, form inputs, cookies, credentials, or account info.

One more thing happens on TikTok, in Chromium-based browsers only: the Extension caps the CPU core count that TikTok's pages can read (`navigator.hardwareConcurrency`) at 4. TikTok uses that number to choose how it plays LIVE video, and with fewer than 6 cores it picks the standard method whose speed can be changed. This only changes what TikTok's own pages see; nothing is read from them or sent anywhere because of it. It can be switched off with **Allow speed changes in Chrome** on the **TikTok** tab.

---

### 3. External communication and tracking

* **No network requests** — not to a developer server, an analytics provider, an ad network, a CDN, anything.
* **No remote code** — everything that runs ships inside the package. Nothing gets downloaded or evaluated at runtime.
* **No tracking** — no analytics, no telemetry, no unique IDs, no fingerprinting, no tracking cookies, no ads.

#### Links in the settings popup

The popup holds two links to the project's documentation site on GitHub Pages: the extension icon opens the home page, and the link in the bottom-right corner opens the user manual. Both open in a new tab.

Nothing is loaded until you click one. Clicking one is an ordinary navigation your browser performs, exactly as if you had typed the address in yourself — the Extension attaches no identifier, no settings, and nothing about what you were watching. Once a page from `github.io` is open, GitHub's own privacy policy applies to it, as it would for any other site you visit.

#### The uninstall survey

When you remove the Extension, your browser opens a short feedback survey (a Google Form) in a new tab. This is a standard browser feature: the Extension registers the address in advance via `runtime.setUninstallURL()`, and by the time the page opens the Extension is already gone.

Opening it is an ordinary navigation, exactly as if you had typed the address in yourself. The address is the same fixed one for everybody — no identifier, no settings, and nothing about what you were watching is attached to it. Answering is entirely voluntary; close the tab and nothing beyond the page request itself is sent. Anything you do choose to write in the form is handled under Google's privacy policy.

---

### 4. Third parties

There's nothing to share, sell, or hand over, because nothing is collected or transmitted in the first place — including in a business transfer scenario.

The Extension also isn't acting as a data processor for YouTube, Twitch, TwitCasting, TikTok, DAZN, Kick, or ABEMA. Using those sites is still governed by their own privacy policies.

---

### 5. Keeping and deleting data

Settings stay on your device until you remove them. You can:

* hit **Reset** in the settings popup to restore defaults, or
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

本拡張機能は端末内だけで完結して動きます。個人情報や閲覧履歴、利用状況を収集・送信・外部保存・販売することは一切ありません。外部サーバーとの通信も一切なく、実行されるのは拡張機能に同梱されたコードだけです。

---

### 1. 保存するデータ・しないデータ

#### 1.1 ローカルストレージに保存するもの

| 内容 | 例 | 理由 |
| :--- | :--- | :--- |
| サイト別設定 | YouTube / Twitch / ツイキャス / TikTok / DAZN / Kick / ABEMA ごとの再生速度、しきい値、機能のオン・オフ | 各サイトで設定を反映させるため |
| 全体設定 | マスタースイッチ、バッジ表示 | どのサイトでも設定を反映させるため |
| ポップアップのタブ状態 | `youtube` / `twitch` / `twitcasting` / `tiktok` / `dazn` / `kick` / `abema` | 対応サイト以外を開いているときに、最後に選択していたタブで設定画面を開くため |
| 設定の形式の版 | `2` | 古い版で保存された設定を、更新後に 1 度だけ今の形式へ書き換えるため |

「ポップアップのタブ状態」は、設定画面で対応7サイトのうちどのタブを最後に選択していたかを示す短いラベルにすぎません。URL、タイトル、チャンネル名、動画ID、日時などは一切記録しません。対応サイト以外については何も記録しません。

#### 1.2 メモリ上だけで扱うもの（保存しない）

| 内容 | 理由 |
| :--- | :--- |
| 再生位置 | バッファの先読み量を測るため |
| バッファ残量 | 加速・減速・そのままにするかを判断するため |
| 配信の遅延 | 任意機能である遅延バッジの表示のため |

これらは再生中だけメモリ上に存在し、速度計算に使われた直後に破棄されます。保存も送信もされません。

---

### 2. 権限とサイトアクセス

要求する権限は3つと、ユーザーがサイトごとに自分で許可する任意のサイト権限です。

| 権限 | 理由 |
| :--- | :--- |
| **`storage`** | 設定を `chrome.storage.local` / `browser.storage.local` に保存・読み込みするため。設定を端末外に出さないよう、あえて同期ストレージではなくローカルストレージを使っています。 |
| **`activeTab`** | ポップアップを開いた瞬間だけ使い、アクティブなタブのホスト名を見て該当する設定パネルを選びます。ホスト名自体はすぐ破棄され、保存されうるのはサイトラベル（§1.1参照）だけです。 |
| **`scripting`** | DAZN・Kick・ABEMA・YouTube TV のためだけに、そのサイトが許可された後でだけ使います。ほかのサイトでマニフェストから読み込んでいるのと同じスクリプトを登録し、すでに開いているそのサイトのページでも動かし始めるためです。許可していないサイトには何も登録しません。 |
| **`https://www.dazn.com/*`**（任意） | インストール時には付与されません。設定画面の **「このサイトで有効にする」**（または「DAZN で有効にする」）を押したときだけ要求し、ブラウザの確認で許可したときだけ付与されます。ブラウザの拡張機能の管理画面からいつでも取り消せます。 |
| **`https://kick.com/*`** と **`https://player.kick.com/*`**（任意） | Kick について DAZN と同じ扱いです。**「このサイトで有効にする」**（または「Kick で有効にする」）を押したときだけ、2 つをまとめて要求します。`player.kick.com` は、他のサイトに埋め込まれる Kick のプレーヤーです。 |
| **`https://abema.tv/*`**（任意） | ABEMA について DAZN と同じ扱いです。**「このサイトで有効にする」**（または「ABEMA で有効にする」）を押したときだけ要求します。 |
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
https://tv.youtube.com/*           （許可した場合のみ）
```

ライブチャットのフレームはあえて対象外にしています。これらのページで行うのは、プレイヤーのバッファ状態を見て速度・音量を調整することだけです。ページ内容やフォーム入力、Cookie、認証情報、アカウント情報には触れません。

TikTok では、Chromium 系ブラウザの場合に限り、もう 1 つだけ行うことがあります。TikTok のページから読める CPU のコア数（`navigator.hardwareConcurrency`）を最大 4 にすることです。TikTok はこの数で LIVE の再生方式を選んでおり、6 コア未満なら速度を変えられる標準の方式を選びます。変わるのは TikTok のページから見える値だけで、これによってページから何かを読み取ったり、どこかへ送ったりすることはありません。**TikTok** タブの **「Chrome での速度変更を有効にする」** でオフにできます。

---

### 3. 外部通信・トラッキング

* **通信なし** — 開発者のサーバーにも、解析サービスにも、広告ネットワークにも、CDNにも、どこにも接続しません。
* **外部コードなし** — 動くコードは全部パッケージ内にあります。実行時に何かをダウンロードしたり評価したりはしません。
* **トラッキングなし** — 解析、テレメトリ、識別子、フィンガープリンティング、トラッキングCookie、広告、どれも使いません。

#### 設定画面内のリンクについて

設定画面には、GitHub Pages 上のドキュメントサイトへのリンクが2つあります。拡張機能のアイコンがトップページ、右下のリンクが取扱説明書です。どちらも新しいタブで開きます。

クリックするまで、何も読み込みません。クリックしたあとの動作は、そのアドレスを自分で入力したときとまったく同じ、ブラウザによる通常のページ遷移です。本拡張機能が識別子や設定内容、視聴していた配信の情報をリンクに付け足すことはありません。`github.io` のページを開いた後は、他のサイトを訪れたときと同様に GitHub 側のプライバシーポリシーが適用されます。

#### アンインストール時のアンケートについて

本拡張機能を削除すると、ブラウザが短いアンケートフォーム（Google フォーム）を新しいタブで開きます。これはブラウザの標準機能で、本拡張機能は `runtime.setUninstallURL()` であらかじめアドレスを登録しておくだけです。ページが開く時点で、本拡張機能はすでに存在しません。

開いたあとの動作は、そのアドレスを自分で入力したときとまったく同じ、通常のページ遷移です。アドレスは全ユーザー共通の固定値で、識別子・設定内容・視聴していた配信の情報を付け足すことはありません。回答は任意で、タブを閉じればページの取得以外に何も送信されません。フォームに記入した内容には Google のプライバシーポリシーが適用されます。

---

### 4. 第三者への提供

そもそも何も収集・送信していないので、渡せるものがありません。事業譲渡があった場合も同じです。

また本拡張機能はYouTube・Twitch・ツイキャス・TikTok・DAZN・Kick・ABEMAの処理者として動くものでもありません。これらのサービスの利用には、それぞれのプライバシーポリシーが適用されます。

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
