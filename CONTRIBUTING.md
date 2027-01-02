# Contributing to Slipstream Live

🌐 English | [日本語](#日本語)

Thanks for the interest. This is a one-person project, so reading this first will save us both some time.

Looking for how to *use* the extension rather than change it? That's the [user manual](https://tail4126.github.io/SlipstreamLive/manual.html).

## Licensing of contributions

**Unless you say otherwise, anything you submit for inclusion here — as defined under Apache-2.0 — gets dual licensed as Apache-2.0 OR MIT, no extra terms attached.**

Opening a PR means you're confirming you have the right to submit that code under those terms. No CLA to sign.

Every new source file needs an SPDX header on line one:

| File type | Header |
| :--- | :--- |
| `.js` | `// SPDX-License-Identifier: Apache-2.0 OR MIT` |
| `.css` | `/* SPDX-License-Identifier: Apache-2.0 OR MIT */` |
| `.html` | `<!-- SPDX-License-Identifier: Apache-2.0 OR MIT -->` |

JSON files (`manifest.json`, `_locales/*/messages.json`) don't need one — a comment would break them.

## Ground rules

These aren't preferences, they're hard constraints. A PR that breaks one of these can't be merged as-is.

* **No network requests — with one documented exception.** PRIVACY.md promises the extension never talks to a server of its own or of any third party. No `fetch`, no `XMLHttpRequest`, no remote fonts, no CDN links, no analytics, no telemetry. The single exception is `clock/twitch.js`, which asks Twitch's own GraphQL API for a stream's start time, only while the opt-in broadcast time is on and only from Twitch's pages (see PRIVACY.md §3). Don't add another one, or widen that one, without discussing it in an issue first — and if one is agreed, PRIVACY.md, `docs/privacy-policy.html`, and the READMEs change in the same commit.
* **No dependencies, no build step.** The repo *is* the extension — clone it and load it unpacked, that's it. No npm, no bundler, no transpiler.
* **No new permissions** beyond `storage`, `activeTab` and `scripting` without discussing it in an issue first. Host access for a new site goes into `optional_host_permissions` (see [Adding a site](#adding-a-site)), never into the required permissions.
* **Manifest V3 only.** Chrome 148+ / Firefox 159.0+ (Firefox for Android 159.0+). Use the `browser.*` namespace — both browsers provide it.
* **Live playback only.** Speed control never touches VODs, clips, or ad breaks. (The opt-in broadcast time in `clock/` does show on archives, but it only adds a label to the control bar and never changes playback.)

## Before writing code

Open an issue first for anything beyond a typo or an obvious bug fix — especially new settings, new sites, or default changes. Agreeing on the shape of something before it's written beats rejecting a finished PR.

## Development setup

Nothing to install.

* **Chromium:** `chrome://extensions` → Developer mode → **Load unpacked** → pick the repo folder.
* **Firefox:** `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on…** → pick `manifest.json`.

For debug output, run this in the **page** console — not the extension's:

```js
window.__slipstreamliveDebug = true;
```

Once a second you'll get the current mode, the real playback rate, buffer health, short-term and trough stats, the `room` formula, the accumulated excess consumption `drift`, and the stationarity verdict `calm`.

To preview a UI language without touching your browser settings, open the settings page with a query string — e.g. `popup.html?locale=de`.

## Adding a site

Write one adapter exposing `video()` / `media()` / `status()` / `needs()` / `root()` / `host()` / `reset()`, plus `respectUserRate` / `gap` / `badgeClass` / `badgeStyle`. Two parts are optional: `heal()`, which gets a stuck player going again, and `behind` in the result of `status()`, how far playback is from the end of the range you can seek in (the header of `adapters/youtube.js` lists the whole interface). Then make the site opt-in, the way DAZN, Kick, ABEMA, Douyin, Facebook, Instagram, and Niconico work: add its hosts to `optional_host_permissions` in all three manifests (`manifest.json`, `manifest-chrome.json`, `manifest-firefox.json`), add an entry to `SITES` in `shared/schema.js` whose `origins` holds the same match patterns, and save the adapter as `adapters/<site id>.js`. A site can list more than one pattern in `origins` (Kick lists `kick.com` and its embeddable player `player.kick.com`); the settings page asks for all of them in one prompt, and the scripts are registered only while every one of them is granted. If you can't keep watching a rewound stream on the site, add `dvr: false` to its `SITES` entry, which hides the *Don't speed up during DVR* rows, and add its colors to `popup.css` (`:root[data-site = '<site id>']`). Otherwise `background.js` and the settings page need no changes: the settings page shows **Enable on this site** for the new tab, and once the user allows it, `scriptsOf()` in `background.js` registers the same ISOLATED/MAIN pair the manifests use for the original four sites (`shared/schema.js`, `common.js`, `content.js` / `shared/util.js`, your adapter, `inject.js`). **Don't add new hosts to the manifests' `content_scripts`** — Chrome would disable the extension for every user until they approve the new permission, and Firefox (MV3) never grants host permissions that an update adds. `media()` and `status()` run up to ten times a second, so returning the same result object each time is fine (and preferred). `inject.js` shouldn't need any changes, and neither should most of `KEYS` — defaults written with `all()` pick the new site up on their own, leaving `floorThreshold` to fill in, plus a `false` for the new site in `recover` and `forceMse`, which list every site by name (ABEMA added `abema: false` to both). If the new site's player is one of ByteDance's that picks a WebCodecs pipeline on Chrome by CPU core count (as TikTok and Douyin do), call `steerCores()` from `shared/util.js` in the adapter and give it a `true` in `forceMse` instead.

The broadcast time (`clock/`) is optional for a new site. To support it, give the `SITES` entry a `clock` list of match patterns (inside `origins`, top-level pages only) and add `clock/<site id>.js` and `clock/<site id>.css`; `scriptsOf()` then also registers `<id>-clock` in the ISOLATED world, top frame only, at `document_end`. What a site file passes to `SLPSTRM_CLOCK.start()` is described at the top of `clock/core.js`. Leave `clock` out if the site has nowhere to put it, as Facebook and Instagram do; the settings page then drops the broadcast time from the permission request text (`grantDescSpeed`). If the clock shares a container with the speed badges, place it with `SLPSTRM_CLOCK.dock()` so it lands just left of them (elapsed time and time, then speed, delay, buffer). Keep every CSS rule that touches the site's own elements behind the `html[data-slpstrm-clock]`, `[data-slpstrm-clock-elapsed]`, or `[data-slpstrm-clock-pin]` attributes — the stylesheet is always injected, and the page must look untouched while the feature is off.

Include the reasoning behind any site-specific defaults you pick, especially thresholds — those numbers end up in the README tables.

## Adding or fixing a translation

Start from `_locales/en/messages.json`. Translate only the `message` values, leave keys and any `__MSG_*__` placeholders alone. All nineteen locales need to carry the same key set.

Two keys are not phrases:

* **`dir`** is the writing direction of your language — `ltr`, or `rtl` for a right-to-left script such as Arabic. The settings page copies it into `<html dir>`, and with `rtl` the whole settings screen mirrors itself. It's a key of its own rather than the browser's built-in `@@bidi_dir` because that one follows the browser's UI language, not the strings actually shown: on a Hebrew browser the strings fall back to English, yet `@@bidi_dir` still says `rtl`.
* **`manualUrl`** holds the URL the settings page's bottom-right link opens. Leave it pointing at `https://tail4126.github.io/SlipstreamLive/manual.html` unless a manual actually exists in your language — a translated label on a link to a page that doesn't exist is worse than an English label. If you do translate the manual itself, add `docs/manual.<lang>.html` alongside the existing pages and point `manualUrl` at it.

Because the layout can flip, `popup.css` writes left/right spacing and borders with logical properties (`margin-inline-start`, `border-inline-start`, …) instead of `left` / `right`. Keep it that way in new rules, and check the mirrored screen with `popup.html?locale=ar`.

## Documentation

The GitHub Pages site lives in `docs/` and is published by a workflow on every push to `main` that touches that folder. It holds the landing page, the privacy policy, the user manual (`manual.html` / `manual.ja.html`), the getting-started guide (`README.html` / `README.ja.html`), and the plain-language changelog (`CHANGELOG.html` / `CHANGELOG.ja.html`).

All eight pages share one stylesheet, `docs/style.css`. There's still no build step — it's plain CSS linked from each page. Page-specific rules are scoped by a class on `<body>`: `page-home` for the landing page, `page-doc` for all the others, plus `page-manual` / `page-policy` / `page-changelog` and so on. A rule written *without* one of those prefixes is a promise that it looks the same on all eight pages, so scope anything that isn't. Figures go in `docs/images/` as `Fig_<number>[-<language>].png`, where the number matches the figure number in the text. When a screenshot is retaken, overwrite the file rather than renaming it, so the numbering in both language versions stays valid.

If you change the settings screen, the manual's figures go stale. Retaking them in both languages is part of that change, not a follow-up. To capture a language you don't run, open the settings page with `popup.html?locale=xx`.

## Things that have to change together

Some facts live in more than one file. Change only one and the project starts contradicting itself.

| If you change… | Also update… |
| :--- | :--- |
| A control mode, or a badge colour | `inject.js` (`COLOR` and the control states) · `_locales/*/messages.json` (`showPlaybackRateDesc`) · the mode tables in `README.md` / `README.ja.md` · the mode tables and `.dot` swatches in `docs/manual.html` / `docs/manual.ja.html` · `CHANGELOG.md` |
| The version number | all three manifests · `CHANGELOG.md` (the heading and the comparison links at the bottom) · `docs/CHANGELOG.html` / `docs/CHANGELOG.ja.html` (the new entry and "Latest version") · the version under the title of `docs/manual.html` / `docs/manual.ja.html` and `docs/README.html` / `docs/README.ja.html` |
| A setting, its range, or a default | `shared/schema.js` · the row markup in `popup.html` · `inject.js` (`GUARD_SWITCHES` / `GUARD_NUMBERS` — its bounds must still cover `KEYS.range`) · the settings tables in `README.md` / `README.ja.md` · the settings tables in `docs/manual.html` / `docs/manual.ja.html` · the label and description in `_locales/*/messages.json`, all nineteen of them |
| A UI label | `_locales/*/messages.json` · every place the manual quotes that label — the two manual pages spell the labels out as they appear on screen |
| The look of the settings screen | the screenshots in `docs/images/` (`Fig_3`, `Fig_5`, `Fig_6`, `Fig_11`), in both languages · `docs/StoreImages/setting-*.png`, all nineteen |
| The list of supported sites | the features, setup, broadcast-time, settings and permissions sections of `README.md` / `README.ja.md` and `docs/manual.html` / `docs/manual.ja.html` (including the settings tables, one column per site) · `docs/README.html` / `docs/README.ja.html` · `docs/index.html` (including the "N platforms" heading) · `PRIVACY.md` · `docs/privacy-policy.html` · `SECURITY.md` · `TIPS.md` · `.github/ISSUE_TEMPLATE/bug_report.yml` · `docs/FirefoxAddonText/`, all nineteen (`docs/ChromeWebStoreText/` names only five sites on purpose) · `docs/StoreImages/supported-sites-*.png` |
| Anything in `docs/style.css` that isn't scoped to a `page-*` class | check all eight pages — that rule reaches every one of them |
| What gets stored, which permissions are used, or where the settings page links to | `PRIVACY.md` — the body **and** the "Last updated" date, in the same commit · `docs/privacy-policy.html`, which mirrors it |
| The Twitch start-time request in `clock/twitch.js` (what it sends, when, how often) | PRIVACY.md §3 and its at-a-glance table · `docs/privacy-policy.html` · the privacy sections and the broadcast-time section of `README.md` / `README.ja.md` · the `clockDesc` text in `_locales/*/messages.json` |
| Where the broadcast time runs (`clock` in `SITES`) | the clock `content_scripts` entries in all three manifests (static sites) · the broadcast-time tables in `README.md` / `README.ja.md` and `docs/manual.html` / `docs/manual.ja.html` |
| A debug log line (its text, or when it appears) | `TIPS.md` · the debugging section of `README.md` / `README.ja.md` · the matching section of `docs/manual.html` / `docs/manual.ja.html` |
| Anything in a manifest (version, permissions, matched sites, minimum browser versions…) | all three of `manifest.json`, `manifest-chrome.json` and `manifest-firefox.json`. They may differ only in `background`, `browser_specific_settings` and `minimum_chrome_version` · the requirements in `README.md` / `README.ja.md`, `docs/manual.html` / `docs/manual.ja.html` and the footer of `docs/index.html` when a minimum version changes |

## Pull requests

* One logical change per PR.
* Add an entry under `## [未リリース]` in `CHANGELOG.md`, using the existing headings (`追加` / `変更` / `非推奨` / `削除` / `修正` / `セキュリティ`). English is fine for the entries.
* Say which browsers and which of the eleven sites you actually tested on. "Chrome only" is a fine answer — just say so.
* Match the surrounding style: plain modern JavaScript, no framework, no clever abstractions for their own sake.

## Security

Don't open a public issue for a vulnerability — see [SECURITY.md](SECURITY.md) for the private reporting process.

---

<a name="日本語"></a>

# 日本語

興味を持ってもらえて嬉しいです。個人でひとりで回している小さなプロジェクトなので、お互い時間を無駄にしないためにも、まずこれを読んでおいてください。

拡張機能を「改造する」ではなく「使う」ための情報をお探しなら、[取扱説明書](https://tail4126.github.io/SlipstreamLive/manual.ja.html)のほうです。

## 貢献のライセンス

**あなたが明示的に別段の指定をしない限り、本作品への取り込みを目的として意図的に提出されたいかなる貢献（Contribution）も、Apache-2.0 ライセンスでの定義に従い、追加の条項や条件なしに Apache-2.0 OR MIT のデュアルライセンスが適用されるものとします。**

プルリクエストを送った時点で、そのコードを上記の条件で提出する権利を持っていることを表明したとみなします。CLA への署名は不要です。

新しいソースファイルには、1行目に SPDX 識別子を入れてください。

| 種類 | 記載する行 |
| :--- | :--- |
| `.js` | `// SPDX-License-Identifier: Apache-2.0 OR MIT` |
| `.css` | `/* SPDX-License-Identifier: Apache-2.0 OR MIT */` |
| `.html` | `<!-- SPDX-License-Identifier: Apache-2.0 OR MIT -->` |

JSON ファイル（`manifest.json`、`_locales/*/messages.json`）は対象外です。コメントを入れると JSON として壊れるので。

## 守ってほしい前提

これは好みの話じゃなく制約です。ここに引っかかるプルリクエストは、そのままではマージできません。

* **外部通信はなし（文書にした例外 1 つを除く）。** PRIVACY.md で「開発者や第三者のどのサーバーとも通信しない」とはっきり書いています。`fetch`、`XMLHttpRequest`、外部フォント、CDN リンク、アクセス解析、テレメトリ、どれも禁止です。唯一の例外は `clock/twitch.js` で、任意機能の「配信当時の時刻」がオンのあいだだけ、Twitch のページから Twitch 自身の GraphQL API に配信開始時刻を問い合わせます（PRIVACY.md の §3）。例外を増やしたり広げたりするときは、先に Issue で相談してください。合意したら、PRIVACY.md・`docs/privacy-policy.html`・README を同じコミットで直します。
* **依存もビルド工程もなし。** リポジトリがそのまま拡張機能です。clone したものをそのまま「パッケージ化されていない拡張機能を読み込む」で使えます。npm・バンドラ・トランスパイラは入れません。
* **`storage`・`activeTab`・`scripting` 以外の権限は追加しません。** 必要になったら、まず Issue で相談してください。新しいサイトへのアクセスは必須の権限ではなく `optional_host_permissions` に置きます（「サイトを追加する」を参照）。
* **Manifest V3 のみ。** Chrome 148 以降 / Firefox 159.0 以降（Firefox for Android も 159.0 以降）。拡張機能の API は両ブラウザ共通の `browser.*` で呼んでください。
* **ライブ再生のみを制御。** 速度の制御は VOD・クリップ・広告には触りません（任意機能の「配信当時の時刻」（`clock/`）はアーカイブにも表示しますが、再生バーに文字を足すだけで、再生には一切手を出しません）。

## コードを書く前に

誤字修正や明らかなバグ修正以外は、先に Issue を立ててください。特に設定項目の追加、対応サイトの追加、既定値の変更あたりは要相談です。書く前に方向性をすり合わせたほうが、出来上がったプルリクエストを却下するよりずっと楽なので。

## 開発環境

インストールするものはありません。

* **Chromium 系:** `chrome://extensions` → デベロッパーモード → **パッケージ化されていない拡張機能を読み込む** → リポジトリのフォルダを選択
* **Firefox:** `about:debugging#/runtime/this-firefox` → **一時的なアドオンを読み込む…** → `manifest.json` を選択

デバッグ出力を見たいときは、拡張機能側じゃなくページ側のコンソールで次を実行してください。

```js
window.__slipstreamliveDebug = true;
```

1秒ごとに、現在のモード・実際の再生速度・バッファ残量・短期統計と谷の統計・`room` の計算式・超過消費の累積 `drift`・定常判定 `calm` が出力されます。

ブラウザの言語設定を変えずに各言語の表示を確認したいときは、設定画面を `popup.html?locale=de` のようにクエリ付きで開けます。

## サイトを追加する

`video()` / `media()` / `status()` / `needs()` / `root()` / `host()` / `reset()` と、`respectUserRate` / `gap` / `badgeClass` / `badgeStyle` を公開するアダプタを1つ書いてください。止まったプレーヤーを立て直す `heal()` と、`status()` の結果に足す `behind`（巻き戻せる範囲の末尾からの遅れ）は任意です（一覧は `adapters/youtube.js` の冒頭にあります）。そのうえで、DAZN・Kick・ABEMA・抖音・Facebook・Instagram・ニコニコ生放送と同じ「許可制」のサイトにします。3 つのマニフェスト（`manifest.json`・`manifest-chrome.json`・`manifest-firefox.json`）の `optional_host_permissions` にホストを足し、`shared/schema.js` の `SITES` に同じマッチパターンを `origins` として持つ項目を足し、アダプタを `adapters/<サイト ID>.js` に置いてください。`origins` には複数のマッチパターンを並べられます（Kick は `kick.com` と、埋め込み用のプレーヤー `player.kick.com` の 2 つ）。設定画面は 1 回の確認ですべてを求め、すべて許可されているあいだだけスクリプトが登録されます。巻き戻して見続けられないサイトなら `SITES` の項目に `dvr: false` を書き（「DVR 中は加速しない」の行が隠れます）、`popup.css` にはサイトの色（`:root[data-site = '<サイト ID>']`）を足してください。それ以外は、`background.js` と設定画面には手を入れずに済みます。設定画面の新しいタブに「このサイトで有効にする」が出て、利用者が許可すると、`background.js` の `scriptsOf()` が、もとの 4 サイトでマニフェストが使っているのと同じ ISOLATED / MAIN の 2 組（`shared/schema.js`・`common.js`・`content.js` と、`shared/util.js`・作ったアダプタ・`inject.js`）を登録します。**マニフェストの `content_scripts` には新しいホストを足さないでください。** Chrome は新しい権限が承認されるまで全利用者の拡張機能を無効にし、Firefox（MV3）は更新で増えたホストの権限を付与しないためです。`media()` と `status()` は 1 秒に最大 10 回ほど呼ばれるので、毎回同じ結果オブジェクトを書き換えて返す形で構いません（そのほうが望ましいです）。`inject.js` は触らずに済むはずですし、`KEYS` もほとんど触らずに済みます。`all()` で書かれた既定値は新しいサイトを自動で拾うので、埋める必要があるのは `floorThreshold` と、サイトを 1 つずつ書き並べている `recover`・`forceMse` への `false` だけです（ABEMA は両方に `abema: false` を足しました）。TikTok や抖音のように、Chrome で CPU のコア数を見て WebCodecs 方式を選ぶ ByteDance 系のプレーヤーなら、アダプターから `shared/util.js` の `steerCores()` を呼び、`forceMse` には `true` を足してください。

配信当時の時刻（`clock/`）への対応は任意です。対応するなら、`SITES` の項目に `clock`（`origins` の範囲内で、本体のページだけのマッチパターン）を持たせ、`clock/<サイト ID>.js` と `clock/<サイト ID>.css` を置いてください。`scriptsOf()` が `<id>-clock` も、ISOLATED world・いちばん外側のフレームだけ・`document_end` で登録します。サイトのファイルが `SLPSTRM_CLOCK.start()` に渡すものは `clock/core.js` の冒頭に書いてあります。置き場所が無いサイトでは、Facebook・Instagram のように `clock` を書かずにおきます。設定画面の許可の案内も、時刻に触れない文言（`grantDescSpeed`）になります。時計を速度などのバッジと同じ入れ物に置くときは、`SLPSTRM_CLOCK.dock()` を使ってバッジの左隣に置いてください（左から 経過時間・時刻 → 再生速度 → 遅延 → 残量 の順になります）。CSS は常にページへ入るので、サイト自身の要素に効く指定はすべて `html[data-slpstrm-clock]`・`[data-slpstrm-clock-elapsed]`・`[data-slpstrm-clock-pin]` の属性の下に書き、機能がオフのときにページの見た目を変えないようにしてください。

サイトごとの既定値、特にしきい値を決めたときは、その根拠も書いてください。README の表に載る数字になるので。

## 翻訳の追加・修正

起点は `_locales/en/messages.json` です。`message` の値だけ訳して、キーと `__MSG_*__` プレースホルダはそのままにしてください。19 言語すべて、キーの集合を揃える必要があります。

文言ではないキーが 2 つあります。

* **`dir`** はその言語を書く向きです。`ltr`、アラビア語のように右から左へ書く文字なら `rtl` にしてください。設定画面がこの値を `<html dir>` へ写し、`rtl` なら設定画面全体が鏡写しになります。ブラウザ標準の `@@bidi_dir` を使わずに専用のキーを設けているのは、`@@bidi_dir` が実際に表示している文言ではなく、ブラウザの表示言語に従うためです。ヘブライ語のブラウザでは文言が英語にフォールバックするのに、`@@bidi_dir` は `rtl` のままになります。
* **`manualUrl`** は設定画面の右下のリンクが開く URL です。その言語の取扱説明書が実在しない限り、`https://tail4126.github.io/SlipstreamLive/manual.html` のままにしてください。存在しないページへのリンクだけ訳されている状態は、英語表記のままより悪いので。取扱説明書自体を訳す場合は、既存のページと並べて `docs/manual.<言語コード>.html` を追加し、`manualUrl` をそこへ向けてください。

配置が左右反転することがあるため、`popup.css` は左右の余白や線を `left` / `right` ではなく論理プロパティ（`margin-inline-start`、`border-inline-start` など）で書いています。新しい規則もこの書き方にそろえ、鏡写しの画面は `popup.html?locale=ar` で確認してください。

## ドキュメント

GitHub Pages のサイトは `docs/` にあり、このフォルダを含む変更が `main` に入るたびにワークフローが公開します。中身はトップページ、プライバシーポリシー、取扱説明書（`manual.html` / `manual.ja.html`）、はじめにガイド（`README.html` / `README.ja.html`）、変更履歴のかんたん版（`CHANGELOG.html` / `CHANGELOG.ja.html`）です。

8ページは `docs/style.css` 1枚を共有します。ビルド工程は相変わらず不要で、各ページから素の CSS を読み込むだけです。ページ固有のルールは `<body>` のクラスで切り分けます。トップページが `page-home`、ほかの7ページが `page-doc`、さらに `page-manual` / `page-policy` / `page-changelog` などです。この前置が**無い**ルールは「8ページすべてで同じ見た目になる」という約束なので、ページ固有のものには必ず前置してください。図版は `docs/images/` に `Fig_<番号>[-<言語>].png` の名前で置き、番号は本文中の図番号と一致させます。撮り直したときはリネームせず上書きしてください。そうすれば英語版・日本語版の両方で番号の対応が崩れません。

設定画面を変更すると、取扱説明書の図版は古くなります。英日両方を撮り直すところまでがその変更の一部で、後回しにする作業ではありません。自分が使っていない言語の画面は `popup.html?locale=xx` で開けます。

## まとめて直すべき箇所

同じ事実が複数のファイルにまたがって書かれている箇所があります。片方だけ直すと、プロジェクトの中で話が食い違ってしまいます。

| 変更する対象 | 一緒に更新するもの |
| :--- | :--- |
| 制御モード、バッジの色 | `inject.js` の `COLOR` と制御状態 ・ `_locales/*/messages.json` の `showPlaybackRateDesc` ・ README.md / README.ja.md の制御モード表 ・ `docs/manual.html` / `docs/manual.ja.html` の制御モード表と色見本 `.dot` ・ `CHANGELOG.md` |
| バージョン番号 | 3 つのマニフェスト ・ `CHANGELOG.md`（見出しと、末尾の比較リンク） ・ `docs/CHANGELOG.html` / `docs/CHANGELOG.ja.html`（新しい版の項目と「最新バージョン」） ・ `docs/manual.html` / `docs/manual.ja.html` と `docs/README.html` / `docs/README.ja.html` の見出しの下のバージョン |
| 設定項目、その範囲、既定値 | `shared/schema.js` ・ `popup.html` の行の記述 ・ `inject.js` の `GUARD_SWITCHES` / `GUARD_NUMBERS`（範囲は `KEYS.range` を包含したままにすること） ・ README.md / README.ja.md の設定一覧表 ・ `docs/manual.html` / `docs/manual.ja.html` の設定一覧表 ・ `_locales/*/messages.json` 19 言語ぶんの文言と説明文 |
| UI の文言 | `_locales/*/messages.json` ・ 取扱説明書でその文言を引用している箇所すべて（2ページとも、画面に出る文言をそのまま書いています） |
| 設定画面の見た目 | `docs/images/` のスクリーンショット（`Fig_3`・`Fig_5`・`Fig_6`・`Fig_11`）を英日とも撮り直し・`docs/StoreImages/setting-*.png`（19 言語） |
| 対応サイトの一覧 | `README.md` / `README.ja.md` と `docs/manual.html` / `docs/manual.ja.html` の、機能・使い方・配信当時の時刻・設定一覧表（サイトごとに 1 列）・権限の各節・`docs/README.html` / `docs/README.ja.html`・`docs/index.html`（「◯プラットフォーム対応」の見出しも）・`PRIVACY.md`・`docs/privacy-policy.html`・`SECURITY.md`・`TIPS.md`・`.github/ISSUE_TEMPLATE/bug_report.yml`・`docs/FirefoxAddonText/`（19 言語。`docs/ChromeWebStoreText/` は意図してサイト名を 5 つに絞っているので変えない）・`docs/StoreImages/supported-sites-*.png` |
| `docs/style.css` の `page-*` を前置していないルール | 8ページすべてを確認する。そのルールは全ページに届く |
| 保存内容、使用する権限、設定画面のリンク先 | `PRIVACY.md` の本文**および**「最終更新」日を、同じコミットで ・ 同じ内容を載せている `docs/privacy-policy.html` |
| `clock/twitch.js` の Twitch への問い合わせ（送るもの・タイミング・回数） | PRIVACY.md の §3 と冒頭の概要の表 ・ `docs/privacy-policy.html` ・ README.md / README.ja.md のプライバシーの節と「配信当時の時刻」の節 ・ `_locales/*/messages.json` の `clockDesc` |
| 配信当時の時刻を動かす場所（`SITES` の `clock`） | 3 つのマニフェストの clock の `content_scripts`（静的なサイト） ・ README.md / README.ja.md と `docs/manual.html` / `docs/manual.ja.html` の「配信当時の時刻」の表 |
| デバッグログの行（文言、出るタイミング） | `TIPS.md` ・ README.md / README.ja.md のデバッグの節 ・ `docs/manual.html` / `docs/manual.ja.html` の同じ節 |
| マニフェストの内容（バージョン、権限、対象サイト、対応ブラウザの下限など） | `manifest.json`・`manifest-chrome.json`・`manifest-firefox.json` の 3 つすべて。違ってよいのは `background`・`browser_specific_settings`・`minimum_chrome_version` だけです ・ 下限バージョンを変えたときは README.md / README.ja.md、`docs/manual.html` / `docs/manual.ja.html`、`docs/index.html` のフッターにある対応環境の表記 |

## プルリクエスト

* 1つのプルリクエストにつき、意味のある変更は1つに。
* `CHANGELOG.md` の `## [未リリース]` 配下に、既存の見出し（`追加` / `変更` / `非推奨` / `削除` / `修正` / `セキュリティ`）を使って追記してください。本文は英語でも構いません。
* どのブラウザと、11サイトのうちどれで実際に動かして確認したかを書いてください。「Chrome だけ」でも問題ありません、そう書いてあれば十分です。
* 周りのコードのスタイルに合わせてください。素の現代的な JavaScript、フレームワークなし、抽象化のための抽象化もなしで。

## セキュリティ

脆弱性は公開 Issue で報告しないでください。非公開の報告手順は [SECURITY.md](SECURITY.md) にあります。
