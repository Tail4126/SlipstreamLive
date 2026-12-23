# 変更履歴

**Slipstream Live** の変更点をまとめる。

書式は [Keep a Changelog](https://keepachangelog.com/ja/1.1.0/)、バージョン番号は [セマンティック バージョニング](https://semver.org/lang/ja/) に準拠。

---

## [未リリース]

## [1.14.3] - 2026-12-23

設定項目・権限・通信は変えていない。

### 修正

- **Twitch で、見ている間に配信がいったん終わって始まり直すと、配信経過時間が前の配信からの時間のままになっていた。** 開始時刻はページごとに 1 回しか取らないため。ページにある Twitch 自身の経過時間（`.live-time`）から求めた開始時刻が、覚えている時刻と 1 分より大きく食い違った状態が 10 秒続いたら、そちらを採用する。問い合わせは増えない。`.live-time` の値が問い合わせた開始時刻と秒までそろうことは実際の Twitch で確かめたが、始まり直したときの動きは模型のページでの確認。

### 変更

- **Kick で、プレイヤーの幅が足りないときは、時刻より速度・遅延・残量のバッジを優先するようにした。** 隠す順は、時刻、残量、遅延、再生速度。これまでは並びの後ろから隠していたので、時刻だけが残ってバッジが消えていた。

### 内部

- **アダプターで重複していたコードを `shared/util.js` にまとめた。** 見えている面積（`visibleArea()`、5 か所）、いちばん大きい要素の選択（`largest()`、4 か所）、バッファからの遅延（`bufferedLatency()`、3 か所）、DAZN と ABEMA の遅延の求め方（`dashLag()`）とセグメントの長さの測り方（`segmentMeter()`）。1.14.2 のアダプターと同じ状態を与えて返り値を照合し、5 サイト各 48,000 回ですべて一致した。

## [1.14.2] - 2026-12-23

全体のコードレビューで見つかった問題を直した。設定項目と権限は変えていない。

### 修正

- **Twitch で「配信当時の時刻を表示する」をオンにしてハイライトやアップロード動画を開くと、30 秒ごとに問い合わせ続けていた。** 対象外の動画と分かった場合も「取得できなかった」と同じ `null` で覚えていたため。対象外は `false` で区別し、問い合わせ直さない。あわせて、`PRIVACY.md`・README・取扱説明書の「ページごとに 1 回」という説明を、実際の動作（答えが得られたら終わり。配信が始まっていない・失敗したときは 30 秒おき）に合わせた。
- **Kick で、空白の多い表示形式（`DDD, MMM D, YYYY hh:mm:ss` など）にすると、幅 900px 以下のプレイヤーで時計の下が切れていた（1.14.1 から）。** 時計を最小の幅まで縮めていたため、4 行以上に折り返されていた。1 行で書いたときの長さに応じた幅にして、3 行以内に収める。Firefox では `calc-size()` が無いので 70px 固定になり、とくに長い形式では切れることがある。
- **抖音で、同じプレーヤーの中に隠れた `<video>` が残っていると、そちらを選ぶことがあった（1.14.1 から）。** 面積をプレーヤーの外枠で測るようにしたため、並んだときに先にあるほうを選んでいた。並んだら `<video>` 自身の見えている面積で選ぶ（模型のページで再現したもので、実際のサイトでは確認していない）。

### 変更

- **「配信当時の時刻」と「再生バーを動画の下に常に表示する」の設定を、ページの `data-slpstrm` 属性に書かないようにした。** この属性はサイトのスクリプトからも読めるが、`inject.js` はこれらを使っていない。`shared/schema.js` の `KEYS` に `page: false` を加え、`content.js` が除く。

## [1.14.1] - 2026-12-23

対応サイトの最新の作りを、2026 年 12 月 23 日に実際のページ（Chrome 161・Windows・8 コア）で確かめ、ずれていた箇所を直した。設定・権限・通信は変えていない。

### 修正

- **Twitch で、開いた直後や広告が明けた後に、巻き戻していないのに遅延バッジが `(DVR)` になっていた。** Twitch のプレーヤー（1.60.0-rc.2）の `getLiveLatency()` は、遅延をまだ測れていない間（開いた直後の数秒と、配信の前に流れる広告の間）0 を返す。`tracker()` がこれを最小の遅延として覚えるため、本当の遅延（3〜5 秒）が届くと「巻き戻して見ている」と取り違えていた（実測で 7〜10 秒以上）。0 以下は不明（NaN）として扱う（YouTube・Kick と同じ）。
- **Kick で、時計とバッジを足すと「全画面」「設定」のボタンがプレイヤーの外へ押し出されていた。** Kick の再生バーは 2 列の grid（`1fr auto`）に変わり、右側にミニプレイヤーと字幕のボタンが増えた。`1fr` の列は中身より狭くならないため、幅 764px のプレイヤーで 890px 必要になり、右端のボタンとシークバーの右端が切れていた。`clock/kick.css` で左の組の最小幅を 0 にし、コンテナークエリーで、幅 900px 以下（時計なしなら 730px 以下）では時計を 2 行に折り返してバッジの余白を詰める。それでも入らないものは丸ごと隠し、Kick 自身のボタンを必ず残す。
- **Kick の「再生バーを動画の下に常に表示する」で、動画と再生バーが 8px 重なっていた。** 再生バーとシークバーの高さが合わせて 84px になったため、動画を縮める量を 76px から 84px に改めた。
- **抖音の「三屏模式」（縦長の映像を横に 3 つ並べる機能）で、動かないことがあった。** このモードでは映像が canvas に描かれ、もとの `<video>` は `display:none`（大きさ 0）になる。見えている面積で `<video>` を選んでいたため、途中で `<video>` が作り直されたときなどに見つけられなかった。面積をプレーヤーの外枠で測るようにした。
- **抖音の「三屏模式」で、「再生バーを動画の下に常に表示する」にしても再生バーが映像に重なっていた。** canvas の入れ物（`.douyin-player-triple-video`）も同じだけ縮める。
- **DAZN で、再生が始まる前に遅延バッジが `1798000920.47s` のような値になっていた。** 再生位置がまだ 0 なのに、バッファだけが 1970 年基準の位置に入る瞬間があるため。1 日を超える差は不明として扱う。同じ求め方をしている ABEMA にも同じ歯止めを入れた（ABEMA での発生は確認していない）。
- **DAZN で、再生が始まるまでバッジがプレイヤーの左上に浮いていた。** 目印にしている現在時刻の表示（`CURRENT_TIME`）が、再生が始まるまで作られなくなっていた。それまでは音量ボタンと 10 秒戻しのボタンから、同じ置き場所を見つける。
- **DAZN のライブ TV の小さなプレイヤーで、残量のバッジが右側のボタンに重なっていた。** 「10 秒送り」と「最初から観る」のボタンが増えたため。DAZN のバッジの左右の余白をなくした（ボタンの並びに元から 16px の間隔がある）。

### 確認

- 変更の必要が無かったもの：YouTube（PC 版・モバイル版のライブ、アーカイブ、広告）、Twitch（アーカイブ、広告、`player.twitch.tv`）、ツイキャス（ライブ・録画）、TikTok LIVE（フィード・配信ルーム・ページ内の移動）、Kick（アーカイブ・`player.kick.com`）、ABEMA（放送中。dash.js は 4.7.2-abema.5 になっていた）。
- 確認できていないもの：YouTube TV（米国外からは再生できない）、ABEMA の見逃し・追っかけ再生・ライブイベント・CM、DAZN の有料の試合とマルチビュー、Firefox での動作。
- Twitch のプレーヤーは、開いた直後に自分の追いつき機能で 1.03 倍を指定することがある。`setLiveSpeedUpRate(1)` を呼んでもしばらく残るが、速度の書き込みは横取りしているので、実際の速度には影響しない。

## [1.14.0] - 2026-12-18

### 追加

- **「DVR 中は加速しない」を追加した**（Firefox 版のレビューでの要望「DVR を使っているとき、またはライブから 1 分以上離れているときに加速を無効にするオプション」から）。巻き戻して見ている間は、加速も下限モード（0.15 倍速）も使わず等倍で再生する。
  - **設定はサイトごとに 2 つ。** `dvrHold`（既定 OFF。既存の利用者の動きを変えないため）と `dvrHoldBehind`（10〜600 秒、5 秒刻み、既定 60 秒）。巻き戻しの無い TikTok・抖音のタブには出さない（`shared/schema.js` の `SITES` に `dvr: false` を足し、`popup.html` の `data-dvr` を `popup.js` の `render()` が隠す）。
  - **判定は `inject.js` の新しい `Dvr`。** アダプターが `atHead === false` と答えていて、かつ「最前線にいた間の遅延（base）」から `dvrHoldBehind` 秒以上よけいに遅れているときに見送りを始める。`atHead` だけだと、YouTube では数秒の一時停止でも見送りになり追いつけなくなる。遅延の秒数だけだと、遅延の大きい配信を DVR と取り違える。base が無いとき（巻き戻した位置から開いたとき）は遅延そのものと比べる。
  - **見送りは「よけいな遅れが `dvrHoldBehind − DVR_KEEP`（5 秒）を下回ったか」だけで解く。** Twitch・ツイキャス・Kick などは `atHead` を `tracker()` で推定しており、等倍で見続けると 10 分ほどで `true` に戻るため、見送り中は `atHead` も base も見ない。解けたときは DVR 中の統計を捨てる（`purge()`）。
  - `decide()` の先頭で見送り中なら `'normal'` を返す（下限モードより前）。遅延バッジは見送り中も `(DVR)` を表示する。`GUARD_SWITCHES` に `dvrHold`、`GUARD_NUMBERS` に `dvrHoldBehind`（異常時は 60）を足した。
  - **YouTube はアダプターが返す `behind`（`getProgressState()` の `seekableEnd − current`）で判定する。** 統計情報の `live_latency_secs` は最前線から少しでも遅れると `"0.00s"` になり（最前線では 1.57 秒などの実測値。超低遅延・通常遅延の配信のどちらも同じ）、超低遅延の配信では`isAtLiveHead` も開いた直後は最前線付近でも `false` だった。`toNum("0.00s")` は 0 になるため、遅延が 0 → よけいな遅れも 0 と判断され、DVR 中でも 1.25 倍速になっていた（開発中に見つけた不具合）。`behind` は超低遅延の配信で最前線 0〜2.5 秒・300 秒巻き戻して 302 秒・20 秒の一時停止で 19 秒、通常遅延の配信で最前線 0 秒・120 秒巻き戻して 110〜118 秒だった（遅延の 15〜19 秒を含まない）。`behind` を返さないサイトは、これまでどおり「遅延 − base」で判定する。
- **YouTube の遅延が 0 以下のときは、統計情報の値を使わず `ingestionTime` から求めるようにした。** 上の配信で巻き戻したとき、遅延バッジの元になる値が 0 秒になっていた（実際は 305 秒）。
- `_locales/*/messages.json`（19 言語）にキー `dvrHold`・`dvrHoldDesc`・`dvrHoldBehind`・`dvrHoldBehindDesc` を足した。

## [1.13.0] - 2026-12-06

### 追加

- **再生バーに「配信当時の時刻」を表示する機能を、OnAir Clock（1.2.0）から移植した。** いま映っている場面が実際に配信された日時を、各サイトの再生バーに表示する。アーカイブ（録画・見逃し）は配信開始時刻＋再生位置、ライブはその時点の時刻（ABEMA の放送中と DAZN のライブは、プレイヤーの再生位置＝放送時刻）。対応は 7 サイトすべてで、表示位置・時刻の取り方は OnAir Clock と同じ（`README.ja.md` の「配信当時の時刻」の表）。
  - **設定は「全サイト共通」に 4 つ追加した。** `clock`（配信当時の時刻を表示する。既定 OFF）・`clockFormat`（表示形式。既定 `[YYYY/MM/DD hh:mm:ss]`、最大 100 文字）・`clockElapsed`（ライブ配信中は経過時間も表示する。既定 ON）・`pinControls`（再生バーを動画の下に常に表示する。既定 OFF）。既存の利用者の見た目を変えないよう、時刻と常時表示は既定でオフにした（OnAir Clock は時刻が既定でオン）。速度の制御とは別の機能なので、「再生速度を変更する」（`enabled`）がオフでも動く。
  - **`shared/schema.js` に文字列の設定を足した。** `KEYS` の項目に `text`（最大の文字数）を持たせると文字列として扱い、`fix()` は文字列でなければ既定値に戻し、長すぎる分を切り捨てる。`inject.js` の `sanitize()` は知らないキーを捨てるので、ページへ渡す `data-slpstrm` に新しいキーが入っても制御には影響しない（`GUARD_SWITCHES` / `GUARD_NUMBERS` は変えていない）。`settingsVersion` は 2 のままで、移行の処理は無い（未保存の項目は既定値で補われる）。
  - **新しいフォルダ `clock/`（ISOLATED world）。** `clock/core.js` が共通の仕組み（OnAir Clock の `shared.js`＋`sites/clock.js`。書式化・経過時間・再生時間の読み取りと、`timeupdate` をきっかけに `read` → `place` を呼ぶ `start()`）、`clock/<サイト ID>.js` / `.css` が各サイトの読み取りと置き場所。設定は道具箱 `SLPSTRM`（`store`・`settingsOf`）から読み、`storage.onChanged` で追従する。本体との接続が切れたら（拡張機能の更新・無効化・削除）、時計と属性を取り除いて手を引く（`content.js` と同じ 2 秒ごとの確認）。同じページで 2 回読み込まれたときは `claim()` が 2 回目を止める。
  - **CSS は設定がオフのときにページを変えない。** 拡張機能の CSS は常にページへ入るので、時計の要素（`.slpstrm-clock`）以外への指定は、すべて `<html>` の `data-slpstrm-clock`・`data-slpstrm-clock-elapsed`・`data-slpstrm-clock-pin` の下に書いた（OnAir Clock では YouTube のライブの「/ 長さ」を隠す指定や、TikTok の数字の幅をそろえる指定が常に効いていた）。クラス名・属性名・CSS 変数は `onair-` から `slpstrm-` に改めた。
  - **読み込む場所は `SITES` の新しい `clock` にまとめた。** 速度の制御より狭く、各サイトの本体のページのいちばん外側のフレームだけ（`www.youtube.com`・`www.twitch.tv`・`twitcasting.tv`・`www.tiktok.com`・`www.dazn.com`・`kick.com`・`abema.tv`）。YouTube・Twitch・ツイキャス・TikTok は 3 つのマニフェストの `content_scripts` に、サイトごとの項目（`clock/core.js`・`clock/<サイト ID>.js`・`clock/<サイト ID>.css`、`document_end`）を足した。どれも既存の `matches` に含まれるホストなので、権限は増えない。DAZN・Kick・ABEMA は、許可が付いたときに `background.js` の `scriptsOf()` が 3 組目の `<id>-clock`（ISOLATED world・外側のフレームだけ・`document_end`、CSS も含む）を登録し、`adopt()` が開いているタブにも入れる（`insertCSS()` と `executeScript()`）。`document_end` にしたのは、別々に登録したスクリプトどうしの順番は保証されず、`document_start` の `common.js` が必ず先に動いているようにするため。YouTube TV・埋め込みプレイヤー・`m.youtube.com` には読み込まない。
  - **Twitch の配信開始時刻は、Twitch 自身の GraphQL API（`https://gql.twitch.tv/gql`）に問い合わせる**（OnAir Clock と同じ。Twitch の Web サイト自身の公開の Client-ID）。この拡張機能で初めての通信になるため、`clock` がオンで Twitch のページを開いたときだけ、ページごとに 1 回（取れなかったときは 30 秒後に再試行）、チャンネル名か動画の番号だけを `credentials: 'omit'` で送る。`PRIVACY.md`・`docs/privacy-policy.html`・README・取扱説明書・トップページ・ストアの説明文の「通信なし」の記述を、この例外を明記した形に改め、`CONTRIBUTING.md` の「外部通信は一切なし」を「文書にした例外 1 つを除く」にした。
  - **Twitch の時計の置き場所は、大きさのある再生バーを選ぶ。** Twitch のプレーヤーには `.player-controls__left-control-group` が 2 つあることがあり、片方は大きさ 0 で隠れている（`adapters/twitch.js` の `host()` と同じ判断）。OnAir Clock は文書順で最初のものに置いていた。
  - **YouTube で「再生バーを動画の下に常に表示する」をオフにしたら、押したままの状態を解く。** 常時表示は、YouTube が再生バーを隠すたびに「マウスボタンを押したままプレイヤーの外へ出た」ことにして出し続けさせる。OnAir Clock はオフにしてもその状態を解かず、次にクリックするまで再生バーが出たままだった。`clock/core.js` に設定を読んだとき・変わったときに呼ぶ `settle(settings)` を設け、`clock/youtube.js` はオンからオフに変わったときに `mouseup` を送る。
  - **再生バーの並びは、左から「配信経過時間・時刻 → 再生速度 → 遅延 → 残量」。** 時計はバッジ（`inject.js`）と同じ入れ物に入ることがある（Twitch・ツイキャスのライブ・Kick・TikTok・抖音の再生バー左側）。`clock/core.js` の `dock()` が、時計をバッジ（`._slipstreamlive_playbackrate` などの `<button>`）の左隣に置き、バッジが無ければ末尾に置く。バッジは消えたときと入れ物が変わったときしか動かないので、取り合いにはならない。経過時間は時計の要素の中で時刻の前に付く。YouTube は時計が再生時間の右、バッジが「ライブ」の右なので、同じ順になる。ABEMA の放送中（時計は画面下の操作部の左端、バッジは右側のボタンの並び）と DAZN（時計はシークバーの上の段、バッジは下の段）は置き場所が別で、変えていない。
  - **TikTok LIVE でも配信経過時間を出す。** TikTok 自身の経過時間は、マウスを動かした直後しか出ず、すぐ要素ごと消える。開始時刻はページの初期データ（`<script id="SIGI_STATE">` の `LiveRoom.liveRoomUserInfo.liveRoom.startTime`。`user.uniqueId` が URL のユーザー名と一致するときだけ）から読む。ページ内で次の LIVE へ移ったとき（初期データは前の LIVE のまま）は、TikTok の経過時間の表示が出たときに「いま − 経過時間」で求め、ページごとに覚える。自前の経過時間を出せるときは、TikTok の表示に `data-slpstrm-tiktok-elapsed` を付けて `clock/tiktok.css` で隠し、二重にしない（出せないときは TikTok の表示を残す）。TikTok の表示は `startTime` からの経過より 4 秒ほど短い（2 つの配信で同じ差だった）ため、初期データから求めたときは TikTok の表示より 4 秒ほど長くなる。
  - **ABEMA で別のチャンネルへ移ったあとも、配信経過時間を出す。** 番組の放送時間はページの構造化データ（JSON-LD の `BroadcastEvent`）から読むが、ABEMA はチャンネルを替えてもページを読み込み直さず、構造化データは最初に開いたチャンネルのまま変わらない（`url` が違うので使わない）。そのときは、ページの中にあるチャンネル一覧（`.com-tv-LinearChannelListItem__broadcasting-date`。リンク先がいまのチャンネルのもの。画面に出ていなくてもある）の放送時間（`08:00〜09:00`。日本時間で日付は無い）から、放送時刻より前で最も近い開始時刻を求める。放送時刻が終わりを過ぎていれば（一覧が古いまま）使わない。
- **`_locales/*/messages.json`（19 言語）にキーを 18 個足した。** `actionTitle`・`clock`・`clockDesc`・`clockFormat`・`clockFormatDesc`・`clockPreview`・`clockSymbols`・`clockSymbolYear`〜`clockSymbolSecond`（7 個）・`clockElapsed`・`clockElapsedDesc`・`pinControls`・`pinControlsDesc`。`grantDesc` は「再生速度の調整や配信当時の時刻の表示を使うには」に改めた（19 言語）。
- **抖音（Douyin。中国版の TikTok）の直播（`live.douyin.com`）に、許可制で対応した**（アンインストール時のアンケートの要望「可以添加对中国TIKTOK的支持吗? https://live.douyin.com/」から）。DAZN・Kick・ABEMA と同じく、設定画面の **Douyin** タブの「このサイトで有効にする」で `https://live.douyin.com/*` を許可したときだけ動く。対象は `live.douyin.com` の直播間のページ（`live.douyin.com/<数字>`）だけで、トップページなどのプレビューには触らない。
  - **抖音のプレーヤーを調べた結果（2026 年 12 月 6 日、Chrome 160・Windows・8 コア）。** 直播間のプレーヤーは `.douyin-player`（xgplayer 系）で、映像は HTTP-FLV（`pull-flv-*.douyincdn.com`）で 0.02〜0.15 秒刻みに途切れなく届く。TikTok LIVE と同じ作りで、そのままでは `<video>` の `srcObject` が `MediaStream`（WebCodecs 方式。`playbackRate` が効かず `buffered` も空）だった。同じオリジンの iframe で直播間を開き、抖音のスクリプトが読み込まれる前（`readyState` が `loading`、スクリプト 0 個）に iframe の `Navigator.prototype.hardwareConcurrency` を 4 に見せると、`src` が `blob:` の MSE 方式になり、残量 3.5 秒・`duration` が `Infinity` で再生された。`playbackRate = 1.5` で 4 秒間に 1.498 倍で進み、残量は 4.1 秒から 2.1 秒へ減り、等倍に戻すと 2.1 秒前後で安定した。20 秒見ていた間、抖音が自分で `playbackRate` を変えることはなかった。
  - **`adapters/douyin.js` を加えた。** TikTok のアダプターと同じ作り（いちばん大きく映っている video を選ぶ・再生ソースが替わったら別の配信とみなす・遅延は「受信済みの末尾 − 再生位置」・DVR なし・`needs()` は 1 秒・`gap` は 0.5 秒・`respectUserRate: false`）。バッジは `.douyin-player-controls-left`（再生・再読み込みボタンの並び）に置く。抖音のクラス名には自動生成のもの（8 文字の英数字）と、意味のある `douyin-player-*` があり、後者だけを使う。直播間には次の直播用に先に作られる大きさ 0 のプレーヤー（`LivePlayer_PreCreatePlayer`）もあるが、見えている面積で選ぶので選ばれない。
  - **既定値は TikTok と同じ**（同じ HTTP-FLV で、バッファがほとんど波打たないため）。最低速度にする閾値 0.5 秒、自動調整は標準、`recover` は false、`forceMse` は true。
  - **Chrome でも MSE 方式を選ばせる仕組みを `shared/util.js` の `steerCores()` に移し、TikTok と抖音で共有した。** 1.12.0 まで `adapters/tiktok.js` の中にあったもの（`wanted()`・`disguise()`・`steer()` と `SHOWN_CORES`）を、そのまま移して名前だけ `steerCores()` に変えた。見せかけるかどうかは、それぞれのサイトの `forceMse` で決まる（`data-slpstrm` はサイトごとの設定なので、関数は共通でよい）。設定画面の **Douyin** タブに、TikTok と同じ「Chrome での速度変更を有効にする」を置いた（説明は抖音用の `forceMseDesc_douyin`。TikTok の説明にある Firefox・Edge・画質の補正の話は抖音では確かめていないため、別の文言にした）。
  - **配信当時の時刻（`clock/douyin.js` / `.css`）にも対応した。配信経過時間も出す。** 抖音の Web のページは直播の開始時刻をそのままは持っていない（ページの状態 `__STORE__` に、開始時刻らしい値は無い）。ただし直播間の ID（room id。配信のたびに新しく作られる 19 桁ほどの数）は、上位 32 ビットが作られた時刻（UNIX 時間の秒）になっている（ByteDance の ID の作り）。そこで、プレーヤーの直下にあるギフト演出の背景の要素（`id="gift_effect_bg_<room id>"`）から ID を読み、その時刻からの経過時間を出す（時計は隔離ワールドで動き、ページの変数は読めないため、DOM から読む）。TikTok LIVE で同じ作りの ID の時刻を `startTime` と比べると 70 秒早かったので、抖音でも実際の開始より 1 分ほど長めに出ることがある。要素が見つからないとき（抖音の作りが変わった場合など）は、時刻だけを出す。置き場所は再生・再読み込みボタンの右（バッジがあれば、その左）。「再生バーを動画の下に常に表示する」は、抖音が操作していない間にプレーヤーへ `douyin-player-inactive` を付け、コントロールバー（高さ 48px）を `bottom: -220px` へずらして隠すのを、`bottom: 0 !important` で打ち消す。抖音自身の指定より詳細度が高くないと負けた（`.douyin-player.LivePlayer_LivingPlayer .douyin-player-controls` では効かなかった）ため、`:not(#slpstrm-none)` で詳細度を上げた。対象は直播間のプレーヤー（`LivePlayer_LivingPlayer`）だけで、トップページの大きなプレビュー（`LivePlayer_LiveBigCardPlayer`）は縮めない。
  - **抖音の本体（`www.douyin.com`）は対象にしない。** `www.douyin.com` で直播がページの中で流れるのはおすすめ（推荐）とフォロー（关注）の画面で、どちらも抖音へのログインが必要だが、日本からはログインできず確かめられない。また `steerCores()` はページ全体に効くため、短い動画の再生にも CPU のコア数が 4 に見えてしまう。本体の直播の URL（`www.douyin.com/root/live/<数字>`）は `live.douyin.com/<数字>` へ転送されるので、そちらで動く。
  - **設定画面での表示名は、中国語の環境では「抖音」、それ以外では「Douyin」にした。** `_locales/*/messages.json` に `siteLabel_douyin`（`zh_CN`・`zh_TW` は「抖音」、ほかの 17 言語は「Douyin」）を足し、`popup.js` に `siteLabel()`（`siteLabel_<サイト ID>` があればそれを、無ければ `SITES` の `label`）を設けて、タブ・リセットボタン・「このサイトで有効にする」の案内に使う。
  - `shared/schema.js` の `SITES` に `douyin`（`label: 'Douyin'`・`host: /^live\.douyin\.com$/`・`origins` と `clock` は `https://live.douyin.com/*`）を足し、3 つのマニフェストの `optional_host_permissions` に同じものを加えた。`background.js` は `GRANTS` から `douyin-isolated` / `douyin-main` / `douyin-clock` を登録する（変更なし）。
  - 設定画面のタブの色は、ロゴの赤寄りの、紫がかった濃いピンク（`light-dark(#b3126e, #e8559c)`）。ロゴの水色は TikTok の青緑と、ロゴの赤そのものは YouTube の赤と見分けにくいため。つまみとの差はライト 6.5:1・ダーク 3.4:1、選択中のタブの文字はライト 6.2:1・ダーク 5.7:1。タブが 8 つになったので、サイト別パネルの幅の目安（`flex-basis`）を 440px から 480px にした。
- `_locales/*/messages.json`（19 言語）にキー `forceMseDesc_douyin` と `siteLabel_douyin` を足した。

### 変更

- **設定画面を、ポップアップではなくタブで開くようにした。** 配信当時の時刻の設定（表示形式・記号の一覧・表示例）が加わり、ポップアップの大きさに収まらなくなったため。
  - 3 つのマニフェストの `action` から `default_popup` を外し、`default_title`（`__MSG_actionTitle__`。「Slipstream Live の設定を開く」）を付けた。アイコンを押すと `background.js` の `action.onClicked` が `runtime.openOptionsPage()` で設定画面を開く（すでに開いていれば、そのタブが前面に出る）。
  - **見ていたサイトのタブを選ぶ仕組みを替えた。** ポップアップのころは設定画面が `tabs.query()` でアクティブなタブを調べていたが、タブで開くとアクティブなタブは設定画面そのものになる。そこで `background.js` の `openSettings()` が、アイコンを押したときのタブのホスト名（`activeTab` で読める `tab.url` のうちホスト名だけ）を `storage.session` の `opener`（`{ host, at }`）に書いてから開き、設定画面はそれを読んでタブを選ぶ。押してから 10 秒以内に開いたときだけ使い（管理画面の「オプション」から開いたときに古い値を使わないため）、開いたままの設定画面は `storage.onChanged`（`session`）で切り替える。
  - `popup.css` をタブの画面向けにした。最大幅 1000px で中央に置き、「サイト別」と「全サイト共通」のパネルを横に並べ、狭い画面（Android の Firefox など）では縦に積む（`flex-wrap`）。文字を 13px から 14px に、ヘッダーのアイコンを 16px から 24px にした。ファイル名は、取扱説明書などにある `popup.html?locale=xx` の確認方法を変えないよう `popup.html` のままにした。
  - `popup.js` に、文字の入力欄（`wireText()`。打ち終わって 400 ミリ秒後に保存、確定でもすぐ保存）、表示形式の表示例（`data-preview`。保存した値ではなく入力欄の今の中身から作る）、記号の一覧（`buildSymbols()`。押すとカーソルの位置へ入る）を足した。行ではない要素も `class="dependent"` で `data-needs` の有効・無効を受けられるようにした。表示形式の入力欄と表示例は `dir="ltr"` にした（アラビア語の画面で `[2026/03/05 09:05:07]` が `[09:05:07 2026/03/05]` のように並べ替えられたため）。

### 修正

- **取扱説明書（英日）の設定一覧表で、「Chrome での速度変更を有効にする」の ON が DAZN の列に入っていた**のを、TikTok の列に直した（Douyin の列を足したときに気付いた）。

### 移行に関する注意

- **権限の承認は求められない。** 静的に足した `content_scripts` はどれも既存のホストで、新しい必須の権限は無い。抖音の `https://live.douyin.com/*` は任意の権限なので、更新しても拡張機能が無効になったり、承認を求められたりはしない。
- **時刻の表示も再生バーの常時表示も、更新しただけでは出ない**（既定はオフ）。設定画面の「全サイト共通」でオンにすること。
- **OnAir Clock も入れている場合は、時刻が 2 つ並ぶ。** どちらかを外すこと（OnAir Clock の設定は引き継がない。保存場所が `storage.sync` で、拡張機能も別のため）。
- DAZN・Kick・ABEMA をすでに許可している場合、`<id>-clock` は更新後にバックグラウンドが起動したとき（`runtime.onInstalled`）に登録される。開いていたタブは再読み込みすると時刻が出る。
- **抖音は、更新しただけでは動かない。** `live.douyin.com` で設定画面を開き、**Douyin**（中国語の環境では **抖音**）タブの「このサイトで有効にする」を押して許可すること。
- 保存の形式は変わらない（`settingsVersion` は 2 のまま）。「全サイト共通」に 4 つの項目が加わり、`floorThreshold`・`recover`・`forceMse` に `douyin` の既定値が加わっただけ。

### 確認

- **Chrome for Testing 158（Playwright、拡張機能を読み込んだ状態）で確認した。** 設定画面（英・日・アラビア語・ロシア語、ライト・ダーク）の表示、「配信当時の時刻を表示する」がオフの間は表示形式などがグレーになること、記号のボタンでカーソルの位置へ入り表示例が変わること、`settings.common` に `clock`・`clockFormat` が保存されること、`openSettings()` で設定画面が開いて Twitch タブが選ばれ、開いたまま ABEMA のホスト名で呼ぶと新しいタブを開かずに ABEMA タブへ切り替わり「このサイトで有効にする」が出ること、`abema-clock` を `registerContentScripts()` に渡すと受け付けられること、コンソールにエラーが出ないこと。
- **YouTube と Twitch は、通信を横取りして返した模型のページで確かめた（実際のサイトではない）。** YouTube（`ytd-watch-flexy`・`#microformat` の JSON-LD・`#movie_player`。配信開始 09:00、再生位置 1:02:03）では `.ytp-time-duration` の右に `[2026/03/05 10:02:03]` が出て、`<html>` に 3 つの属性が付き、時刻と常時表示をオフにすると時計と属性が消えること。Twitch（`gql.twitch.tv` の応答も模型）では、時刻がオフの間は問い合わせが 0 件で、オンにすると 1 件だけ送られ、送る内容がチャンネル名だけであること、時計が大きさのあるほうの `.player-controls__left-control-group` に入ること。
- **実際の抖音の直播間（Chrome 160・8 コア）で**、上に書いた再生方式・速度・残量・コントロールバーの作り・開始時刻の有無を調べ、`adapters/douyin.js` の中身をそのままページで動かして（`util` は最小限の代役）、映っている 880px のプレーヤーを選ぶこと、`media()` が `live: true`、`status()` の遅延が 2.13 秒、`host()` が `.douyin-player-controls-left` を返すことを確かめた。コントロールバーの常時表示と時計の置き場所も、同じページに同じ CSS を当てて見た目を確かめた。
- **拡張機能を読み込んだ Chromium（Chrome for Testing 158）では**、テスト用の複製で `https://live.douyin.com/*` を `host_permissions` に移して許可した状態を再現し、`douyin-isolated`・`douyin-main`・`douyin-clock` が登録されること、CPU を 8 コアに見せかけた（DevTools プロトコルの `Emulation.setHardwareConcurrencyOverride`）模型の直播間で、ページのスクリプトから `navigator.hardwareConcurrency` が 4 に見え、getter の文字列化した姿が `function get hardwareConcurrency() { [native code] }` のままであること、**Douyin** タブの `forceMse` をオフにして再読み込みすると 8 に戻ること、時計が再生・再読み込みボタンの右に出てコントロールバーが `bottom: 0` になること、トップページ（`/`）では時計を出さないこと、TikTok の模型のページでも従来どおり 4 に見えること（`steerCores()` を移したことの回帰確認）、設定画面を直播間から開くと **Douyin** タブが選ばれ、タブ 8 つが横スクロールせずに収まることを確かめた。`www.douyin.com` の模型のページには、拡張機能のスクリプトが入らないこと。設定画面を `?locale=zh_CN` / `zh_TW` で開くとタブ・リセットボタン・許可の案内が「抖音」になり、`ja` では「Douyin」のままであること。
- **実際の 8 サイトで、時計の部分を軽く確かめた（2026 年 12 月 6 日、Chrome 160）。** 拡張機能は入れず、`clock/core.js` の表示の部分と各サイトの `clock/<サイト>.js` をそのまま配信のページで動かし（設定や本体との接続は最小限の代役）、バッジの代わりに同じクラス名の `<button>` を 3 つ入れて並びを見た。YouTube（ウェザーニュースのライブ。`.ytp-time-duration`・構造化データ・ライブの先頭で再生時間が配信開始からの時間になること）、Twitch（`gql.twitch.tv` の応答から 0:09:30。Twitch 自身の表示と一致）、ツイキャス（`#updatetimer` の `data-started-at` から 1:33:58。ツイキャスの表示は 1:33:57）、TikTok LIVE（`SIGI_STATE` から 0:48:21。ページ内で次の LIVE へ移ったあとは TikTok の表示から開始時刻を求め、読み込み直したときの `startTime` との差は 3.8 秒）、Kick（構造化データの開始時刻が Kick 自身の経過時間と 3 秒差。時計は Kick の経過時間と「LIVE」の右）、ABEMA（ABEMA NEWS を開いて構造化データから 1:29:18。↓キーで ABEMA NEWS 会見チャンネルへ移ったあとは、チャンネル一覧の 08:00〜09:00 から 0:40:01）、DAZN（ライブ TV の NFL Network。番組の 07:00〜10:00 から 1:46:02）、抖音（`live.douyin.com` の直播間。ID の時刻から 0:39:18）。Twitch・ツイキャス・Kick・TikTok・抖音では、時計がバッジの左隣に入ること。
- **拡張機能を実際に入れた状態の各サイトと、Firefox では確かめていない。**Firefox は WebCodecs 方式を選ばない前提で、抖音も TikTok と同じ扱いにしている。

## [1.12.0] - 2026-12-04

### 追加

- **YouTube TV（`tv.youtube.com`。米国内向けの有料サービス）に、許可制で試験的に対応した。** 設定値・タブ・アダプターは YouTube と共有する（専用のタブは増やさない）。
  - **YouTube と同じ処理で動かせる根拠。** 2026 年 12 月 4 日に日本から `tv.youtube.com` を開くと、アプリは「米国外では利用できません」（`/onboard`）で止まり、再生画面には進めない。ただしその状態でも読み込まれるアプリの設定 `ytcfg` の `WEB_PLAYER_CONTEXT_CONFIGS` に、プレーヤーの設定 `WEB_PLAYER_CONTEXT_CONFIG_ID_UNPLUGGED_WATCH` があり、`jsUrl` は通常の YouTube と同じ `/s/player/…/base.js`、`rootElementId` は `movie_player`、CSS も `www-player.css` だった。アプリ本体（`ytvweb.ytu`）も、プレーヤーに `getVideoData`・`getPlayerResponse`・`getProgressState`（`isAtLiveHead`）を呼んでいる。`adapters/youtube.js` は `#movie_player` のこれらの関数で動くので、そのまま使う。`registerSite('youtube', …)` と `SITES.youtube.host` の正規表現は、もともと `tv.youtube.com` に一致する。
  - **`shared/schema.js` に `extras` と `GRANTS` を設けた。** `SITES` の項目は、許可制で足す「追加のアドレス」を `extras`（`id`・`label`・`host`・`origins`）に持てる。YouTube には `{ id: 'youtubetv', label: 'YouTube TV', host: /^tv\.youtube\.com$/, origins: ['https://tv.youtube.com/*'] }` を持たせた。`GRANTS` は、サイトそのものが許可制のもの（DAZN・Kick・ABEMA。`id` はサイト ID、`required: true`）と `extras`（`required: false`）を 1 列に並べた「許可の単位」の一覧で、`site` は設定とアダプターを共有するサイトの ID。
  - **`background.js` は `GRANTS` を順に見て登録する**（`reconcileSite()`・`adopt()`・`scriptsOf()` の引数をサイト ID から許可の単位に替えた）。登録 ID は `<id>-isolated` / `<id>-main` で、DAZN・Kick・ABEMA は従来どおり `dazn-isolated` などのまま（更新しても登録済みのものをそのまま上書きできる）。YouTube TV は `youtubetv-isolated` / `youtubetv-main` で、MAIN world には `adapters/youtube.js` を入れる。
  - **設定画面の案内は、YouTube TV のページで開いたときだけ出す。** YouTube タブを開いた全員に、米国内向けのサービスの案内を出さないため。`popup.js` に `grantOf()` を設け、選択中のサイトに許可制の項目があればそれを、無ければ「今見ているページ（`activeHost`）が `host` に一致する」か「この画面でたった今許可した」`extras` を選ぶ。文言は既存の `grantDesc`（`$SITE$` に「YouTube TV」）・`grantHere`・`grantDone` をそのまま使うので、言語ファイルは変えていない。許可の状態（`granted`）と「たった今許可した」（`enabledNow`）は、サイト ID ではなく許可の単位の ID で持つようにした。
  - 3 つのマニフェストの `optional_host_permissions` に `https://tv.youtube.com/*` を加えた。静的な `content_scripts.matches` には足していない（足すと Chrome は承認されるまで全利用者の拡張機能を無効にするため）。
  - **`adapters/youtube.js`：YouTube TV ではプレミア公開とみなさない。** YouTube TV にプレミア公開は無く、テレビの番組で `videoDetails.isLiveContent` が `false` になっていると、既定の設定（プレミア公開は制御しない）では一切制御しなくなるため。`location.hostname === 'tv.youtube.com'`（`UNPLUGGED`）のときだけ判定を飛ばす。
  - **Chromium（Playwright、Google Chrome）での確認（19 項目）。** そのままの拡張機能では、`youtubetv` は登録されないこと、YouTube TV のページで開いた設定画面は YouTube タブを選び、「Access to the site is needed to adjust playback speed on YouTube TV.」と「Enable on this site」を出し、押すと `https://tv.youtube.com/*` だけを求めること、`www.youtube.com` で開いたときは案内を出さないこと、DAZN の案内と求めるアドレスが変わらないこと、許可前の `tv.youtube.com` には何も入らないこと。テスト用の複製で `https://tv.youtube.com/*` を `host_permissions` へ移して許可した状態を再現すると、`youtubetv-isolated`（`shared/schema.js`・`common.js`・`content.js`）と `youtubetv-main`（`shared/util.js`・`adapters/youtube.js`・`inject.js`、MAIN world・全フレーム・`document_start`）が `https://tv.youtube.com/*` だけに登録されること、許可した後は案内を出さないこと、`#movie_player` の模型（`isLive: true`・`isLiveContent: false`）を置いた `tv.youtube.com` のページで 1.25x に加速し、ページからは 1.0 に見えること、同じ模型の `www.youtube.com` では従来どおりプレミア公開とみなして加速しないこと。
  - **実際の YouTube TV の番組では確かめていない**（米国外からは視聴できず、契約もしていない）。広告の間の扱い（`ad-showing` が付くか）、バッジの置き場所（YouTube TV のコントロールに `.ytp-time-wrapper` などがあるか。無ければプレーヤーの左上に浮かべる）、遅延の取り方（`getStatsForNerds()` の `live_latency_secs`）は、通常の YouTube と同じ前提のままである。
- **ほかの YouTube のライブ配信の入口も確かめた（2026 年 12 月 4 日、Chrome、ログインした YouTube）。追加の対応は要らなかった。**
  - **YouTube Music（`music.youtube.com`）は、ライブ配信を再生しない。** Lofi Girl のライブ（`jfKfPfyJRdk`）を開くと、プレーヤーがエラー 150（この場所では再生できない）を出して次の曲へ進んだ。キューには再生時間 `33,778:11:52` の項目として並ぶが、再生はされない。
  - **`www.youtube.com/tv`（テレビ向けの画面）** は、PC のブラウザでは「youtube.com に転送しています」と出て通常の YouTube へ移る。
  - **埋め込みプレーヤー**（`www.youtube.com/embed/…`・`www.youtube-nocookie.com/embed/…`）は、もともと全フレームに入る対象に含まれている（直接開くと、埋め込み元が無いためエラー 153 になる）。

- **設定画面の右下に「はじめに」「変更履歴」へのリンクを加えた**（取扱説明書のリンクの左右に並ぶ）。リンク先は GitHub Pages の `docs/README.html`・`docs/CHANGELOG.html` で、日本語の環境では `README.ja.html`・`CHANGELOG.ja.html` を開く（取扱説明書と同じく、言語ファイルの URL で出し分ける）。`_locales/*/messages.json`（19 言語）にキー `guide`・`guideUrl`・`changelog`・`changelogUrl` を追加した。ページは日英の 2 言語だけなので、日本語以外の 18 言語はどれも英語版を指す。
  - `popup.html` のフッターを `<nav>` にし、リンクを 3 つ並べた。`popup.css` の `#manual-link` の指定をクラス `.doc-link` に移し、`#page-footer` に `flex-wrap: wrap` と `gap` を加えた（文字幅の広い言語でも 1 行に収まらないときは折り返す）。19 言語の中でいちばん幅の広いロシア語でも、設定画面の幅は 794px のままで変わらないことを Chromium で確かめた。

### 移行に関する注意

- **権限の承認は求められない。** YouTube TV へのアクセス（`https://tv.youtube.com/*`）は任意の権限なので、更新しても拡張機能が無効になったり、承認を求められたりはしない。
- **YouTube TV は、更新しただけでは動かない。** YouTube TV のページで設定画面を開き、YouTube タブの「このサイトで有効にする」を押して、ブラウザの確認で許可すること。許可はブラウザの拡張機能の管理画面からいつでも取り消せる。
- 設定項目・保存の形式は変わらない（`settingsVersion` は 2 のままで、移行の処理は無い）。

### ドキュメント

- **初心者向けの短いページを GitHub Pages に加えた。** `docs/README.html` / `docs/README.ja.html`（はじめに。どんな拡張機能か・インストール・使い方・できること・できないこと・うまくいかないとき・もっと詳しく）と、`docs/CHANGELOG.html` / `docs/CHANGELOG.ja.html`（変更履歴のかんたん版。使う人に関係のある変更だけを 1 版 1〜4 行で。1.0.x と 1.1.x はまとめた）。見た目は取扱説明書と同じ `docs/style.css` を使い、`style.css` に `.page-guide` / `.page-changelog` の小さな指定（変更履歴の節の余白を詰める）を加えた。トップページ（`docs/index.html`）のフッターの「変更履歴」を GitHub の `CHANGELOG.md` からこのページへ向け、「はじめに」を加えた。
- **「できること・できないこと」の説明を加えた**（`README.md` / `README.ja.md` の新しい節、`docs/README*.html`、ストアの説明文 `docs/ChromeWebStoreText/`・`docs/FirefoxAddonText/` の 19 言語）。アンインストール時のアンケートの声（加速の効果を感じない・最低速度に落ちやすい・サーバーにもっと早く送らせたい・ほかのサイトにも対応してほしい）への答えを兼ねる。
  - この拡張機能は、ブラウザがサーバーから届いた映像と音声を貯めながら再生している点に着目し、貯えが多いときに再生を速めて最先端へ追いつく。そのため、遅延が縮む代わりに再生がときどき不安定になることがある（気になるときは「バッファ閾値を自動調整する」を「安定」に）。もともと貯えが少ない配信では、詰められる遅れも少ない。
  - サーバーから映像と音声が届かなければブラウザ側では再生できず、サーバーに早く送らせる方法はブラウザにも拡張機能にも用意されていない（届かないのは、サーバーや回線の混雑、配信者側の事情などによる）。
  - 対応サイトの追加の要望は歓迎するが、場合によってはお応えできない（README では、プレイヤーが速度の変更を受け付けない・開発者が視聴して確かめられない・作りが頻繁に変わる、を例に挙げた）。
  - ストアの説明文では、最後の「動作中の通信はなし」の節の前に置いた。設定名は各言語の `speedupAuto`・`speedupAutoStable` と同じ文言・同じかぎ括弧にしてある。
- `README.md` / `README.ja.md` の冒頭と「使い方」に新しいページへのリンクを、ファイル構成の `docs/` の説明に新しいページを加えた。
- YouTube TV について、`README.md` / `README.ja.md`（「DAZN・Kick・ABEMA で使うには」の後の段落、権限の説明、`scripting` の説明、ファイル構成、「サイトを追加するには」に `extras` の使い方）、取扱説明書（英日。`#youtubetv` の段落と権限の説明）、はじめにのページ（英日）、`PRIVACY.md` と `docs/privacy-policy.html`（任意の権限 `https://tv.youtube.com/*` の行、`scripting` の説明、対象サイトの一覧。最終更新日を 2026-12-04 にした）を更新した。ストアの説明文（`docs/ChromeWebStoreText/`・`docs/FirefoxAddonText/`）には、実機で確かめるまで載せていない。
- 取扱説明書（英日）とはじめにのページ（英日）のページ見出しにあるバージョン表記を 1.11.0 から 1.12.0 へ更新した。

## [1.11.0] - 2026-11-25

### 変更

- **不安定な区間の観測も、谷の統計に入れるようにした。** 自動調整（安定／標準／積極的）は、短期窓の平均と標準偏差から求めた谷を長期窓に貯め、`room = 谷の平均 − 安全係数 × 谷の標準偏差` が確保したいバッファ量を上回るときだけ加速する。1.10.0 までは、補償座標の平均の傾きが 0.9 秒/秒 を超えている（定常でない）間は谷を記録せず、谷の履歴も全部捨てていた。すると揺れが収まった直後の「きれいな」谷だけで判断することになり、ばらつきが小さく見えて早めに加速し、次の揺れで最低速度（0.15x）まで落ちることがあった。1.11.0 からは、定常でない間の谷もそのまま履歴に積み、履歴も捨てない。揺れはそのまま谷の標準偏差に入り、安全係数が掛かって `room` を小さくするので、揺れが長期窓に残っているあいだは自然に加速を控える。谷を推定する条件は「標本が 8 個以上」「短期窓の半分以上が埋まっている」の 2 つになった。定常かどうかの判定は残し、デバッグログの `calm=` の表示にだけ使う。
- **状態（通常／加速／下限）が切り替わっても、谷の履歴を捨てないようにした。** 1.10.0 までは、加速の開始を除くすべての切り替え（加速の終了、下限モードへの出入り）で谷の履歴を捨てていた。こうした切り替えは揺れの最中に起きやすく、その前後のデータこそ配信の揺れやすさを表すため、残すことにした。加速による減り方の違いは、これまでどおり超過消費の累積（`drift`）で差し引いてある。内部の `Auto.shift()` は使われなくなったので削除した。
- **谷を貯める長期窓の長さを変えた。** 安定は 60 秒から 2 分に、標準は 30 秒から 20 秒にした。積極的は 5 秒のまま。安全係数（10 / 5 / 3）と下限への上乗せ（1.0 / 0.3 / 0.1 秒）は変えていない。オフ（添字 0）の値も、これまでどおり安定と同じにした。
  - 安定は、揺れを長く覚えておき、そのあいだ慎重さを保つ。標準は、揺れの影響を受けつつ、収まれば 20 秒ほどで普段の判断へ戻る。
  - 安定の窓が 2 分になり、谷の履歴は最大で約 6,000 個になる。統計は足し引きだけで持ち回り、丸め誤差は 1,024 回ごとの計算し直し（`REBASE_EVERY`）でゼロへ戻るので、処理の重さはほとんど変わらず、長く見ても誤差は溜まらない。
- **確認。** 開発中に、この 2 つの動作を切り替えられる試験用の版で、以前は最低速度へ落ちやすかった配信を視聴し、安定して見られることを確かめた（とくに窓の長い安定・標準で、揺れのぶんの余裕が下限との間に取れていた）。Node.js で `Auto` を切り出し、谷 6 秒・セグメント 2 秒ののこぎり波の途中に 10 秒の揺れを入れて動かすと、揺れの間も谷の履歴は減らず、`room` は揺れの直後から、安定で約 2 分、標準で約 20 秒、積極的で約 5 秒のあいだ下がったままになり、その後は揺れの前と同じ値へ戻った。揺れが無く状態も切り替わらない場合の `room` は、同じ窓の長さで比べると 1.10.0 と完全に一致した。

### 追加

- **デバッグモードで、学習したデータを捨てた理由をログに出すようにした。** `window.__slipstreamliveDebug = true` のとき、中身があるときだけ `flush {what, reason, …}` を出す。`what: 'all'`（短期窓・谷・安定判定のすべて。件数を添える）の `reason` は `seeked`（シーク）・`media changed`（配信の切り替わり）・`recover (player healed)`（Twitch・Kick のプレーヤーの立て直し）・`idle: not live` / `idle: premiere` / `idle: no video` / `idle: disabled` / `idle: no settings` / `idle: bridge lost`（待機に入った）。ほかに `what: 'levels'`（短期窓の長さのあいだ残量が読めず、安定判定用の履歴を捨てた）と `what: 'gain'`（空回りの判定から加速を再開し、`re-armed (latency grew)` / `re-armed (cooldown)`）がある。`purge()` / `restart()` / `sleep()` に理由を受け取る引数を加えた。

### 移行に関する注意

- 設定項目・保存の形式・権限は変わらない（`settingsVersion` は 2 のまま）。
- 加速の判断が変わる。揺れやすい配信では、揺れの後しばらく加速を控えるため、遅延は 1.10.0 より大きめに残ることがある。安定した配信では、標準の窓が短くなったぶん、加速を始めるまでの待ちが少し短くなる。

### ドキュメント

- `README.md` / `README.ja.md` の 4 段階の表（谷を貯める窓）、推定を歪める要因の「定常性の判定」の項（「不安定な区間も捨てずに数える」に改めた）、長期窓の長さ、近道の説明（シーク後に埋め直している間の谷の扱い）、デバッグログの `calm=NO` と `flush` の説明を更新した。
- 取扱説明書（`docs/manual.html` / `docs/manual.ja.html`）の 4 段階の表、デバッグログの `calm=NO` の説明を更新し、`flush` の説明を加えた。ページ見出しのバージョン表記を 1.10.0 から 1.11.0 へ更新した。
- `TIPS.md` のログ行の例（標準の窓 `trough20.0s`）、`calm=` の意味、`auto=` の段階ごとの窓（`120.0s` / `20.0s` / `5.0s`）、「`calm=NO` が続く」の読み方を更新し、イベント行の表に `flush` を加えた。
- `inject.js` の `Auto` の説明に「不安定な区間も捨てずに数える」の節を加え、計算の速さの節の窓の例を 2 分（約 6,000 個）に改めた。

## [1.10.0] - 2026-11-19

### 追加

- **ABEMA に対応した。** 7 つ目の対応サイトとして、`abema.tv` のライブ（テレビの `/now-on-air/<チャンネル>` のリニア放送など）を制御する。アダプター `adapters/abema.js` を追加し、`shared/schema.js` の `SITES` に ABEMA を加えた。設定画面には ABEMA のタブが増える。
  - **ABEMA も DAZN・Kick と同じ「許可制」で動かす。** `https://abema.tv/*` を 3 つのマニフェストの `optional_host_permissions` に加え、`SITES` の ABEMA の項目に同じアドレスを `origins` として持たせた。静的な `content_scripts.matches` には足していない（足すと Chrome は承認されるまで全利用者の拡張機能を無効にし、Firefox（MV3）は更新で増えたホストの権限を付与しないため）。`background.js` と設定画面は 1.7.0 の仕組みのまま、手を入れずに動く。
    1. 設定画面の ABEMA タブの先頭に、まだ許可していないときだけ案内を出す。ボタンは、今見ているページが ABEMA なら **「このサイトで有効にする」**、それ以外では **「ABEMA で有効にする」** になる。
    2. ボタンのクリックの処理の中で、何も待たずに `permissions.request()` を呼ぶ。
    3. 許可されると、`background.js` が ISOLATED world（`shared/schema.js`・`common.js`・`content.js`）と MAIN world（`shared/util.js`・`adapters/abema.js`・`inject.js`）の 2 組を `scripting.registerContentScripts()` で登録する（`allFrames: true`・`runAt: 'document_start'`・`persistAcrossSessions: true`）。すでに開いている ABEMA のタブにも `scripting.executeScript()` で入れる。
  - `www.abema.tv` は接続できないアドレスで（2026 年 11 月に確認）、プレーヤーも別のホストの iframe には入っていないため、マッチパターンは `https://abema.tv/*` の 1 つだけにした。
- **ABEMA のアダプター（`adapters/abema.js`）。** Web 版の ABEMA は、dash.js（ABEMA が手を入れた `4.7.2-abema.4`）で MPEG-DASH を再生する。本編の `<video>` は、テレビ・追っかけ再生・ライブイベント・ビデオのどの画面でも `video.com-a-Video__video-element` で、画面に映る面積がいちばん大きいものを選ぶ（止まっているもの・音を消しているものは半分に見積もる。DAZN と同じ）。ビデオの CM は本編とは別の `<video>`（`c-video_ad-VideoAdContainerView` の中）で流れるので、選ばない。
  - **ライブ判定は「再生ソースがあり、差し込まれた Period（CM）の最中ではなく、動画の長さが `ENDLESS` 以上」。** ライブは長さが `Infinity` になる。ビデオ（見逃し配信）は長さが決まっているので対象外になる。`media()` の id は DAZN と同じ `パス#再生ソースの入れ替わり回数` で、チャンネルを移るとパスが変わる。
  - **テレビの CM の間は制御しない。** テレビの CM は配信の映像そのものに差し込まれている（サーバー側の広告挿入。MPD のアドレスは Yospace の形式）。差し込まれた部分は別の Period になり、番組の Period の ID が数字だけなのに対し、`yo-1.0.1` のように `yo-` で始まる。今どの Period を再生しているかは dash.js のプレーヤーの実体に `getActiveStream().getStreamInfo().id` で尋ねる。実体は、React の内部データ（fiber）を `<video>` から上へ辿って探す（2026 年 11 月の実測では 3 段上のクラスコンポーネントが `player` に持っていた）。クラスコンポーネントの実体は描き直しても同じオブジェクトなので、古い描画の内容を読む心配が無い。`getVideoElement()` が今の `<video>` と一致するものだけを使う。見つからないときは 1 秒から倍々に延ばして最長 8 秒の間隔で探し直し、見つからないあいだは CM を見分けられないまま、ほかの判定だけで動く。CM の間は id の末尾に `#ad` を付ける（始まりと終わりを「別の配信になった」合図にするため。YouTube と同じ考え方）。画面（`TVScreen`）の props にある `adSlotId` は、CM の間もずっと `null` のままだったので使っていない。
  - **遅延は「今の時刻 − 再生位置」で求める。** テレビの再生位置は 1970 年からの経過秒数にそろっている（MPD の `availabilityStartTime` が 1970 年。DAZN と同じ）。dash.js 自身の `getCurrentLiveLatency()` は、同じときに 19〜24 秒の間を 5 秒ずつ跳ねていたので使わない（端末の時計は、ABEMA のサーバーが返す `Date` ヘッダーと 1 秒以内で一致していた）。端末の時計が大きくずれていて −5 秒〜1 日の範囲から外れるときは、「シーク可能範囲の末尾 − 再生位置」、それも無ければ「受信済みの末尾 − 再生位置」を使う。シーク可能範囲の末尾も 1970 年からの経過秒数なので、DAZN と違って `ENDLESS` では区切らず、差が同じ範囲に収まるかで判断する。
  - **巻き戻し（DVR）は `tracker()` で判定する（DAZN と同じ）。** テレビは一時停止でき、止めていたぶん遅れて再生を続けるので、そのときもバッジは `(DVR)` になる。再生が詰まったとき（`waiting`）は記録をやり直し、詰まっていた分を巻き戻しと取り違えないようにした。
  - **必要なバッファの目安（`needs()`）は、直近 9 回の「バッファの末尾の伸び幅」の最大値。** DAZN は中央値を使うが、ABEMA のテレビは伸び方が揃っていない。音声と映像の届く時刻がずれて 10 秒の伸びが「0.3 秒＋10 秒」のように割れたり、CM の明けに 3〜4 秒の伸びが続いた後で 9 秒の伸びが来たりした。最初に中央値で作った版を実際のページで動かすと、CM の明けに目安が 2〜4 秒まで縮み、本体がその短さの窓で残量の波の底を高く見積もって加速しすぎ、次のセグメントが届く前に残量が尽きた（最低速度に落ちたうえで、読み込み待ちになった）。波の 1 周期をまるごと見られるよう、いちばん長いセグメントに合わせた。まだ測れていないあいだは 10 秒とする（ABEMA NEWS で測ったセグメントの長さ）。
  - `gap` は DAZN と同じ 1.5 秒（ABEMA の dash.js の設定も `smallGapLimit` が 1.5 秒だった）。
  - **`respectUserRate` は `true`（YouTube と同じ）。** 追っかけ再生とライブイベントで使う VOD 用の画面には「速度」の設定（1x / 1.3x / 1.5x / 1.7x / 2x）があるため、ユーザーが自分で速度を選んだら手を引く。テレビの画面には速度の設定が無く、ページ側が速度を書き換えることも無かった（dash.js の追いつき機能は、低遅延モードでないため動いていない）。
  - **バッジは、コントロールの右側に並ぶボタンの先頭（左隣）に置く。** テレビはフルスクリーン・音量のボタン（`div.com-tv-TVController`）、VOD 用の画面は設定・ワイド表示・フルスクリーン・音量の並び（`div.com-vod-VideoControlBar__right`）、ペイパービューのライブイベントは `div.com-vod-LiveEventPayperviewControlBar__bottons`（綴りは ABEMA のまま）。どれも横並びの flex なので、`badgeStyle` に `order:-1` を付け、末尾に追加されたバッジを見た目だけ先頭へ移した。`<video>` から 8 階層まで上へ辿って探すので、ミニプレーヤーなど別のプレーヤーと取り違えない。どのコントロールもマウスを乗せたときだけ表示されるので、バッジも一緒に現れたり隠れたりする。
  - **最低速度にする閾値の ABEMA の既定値は 0.8 秒**（YouTube・DAZN と同じ）。テレビは数秒から 10 秒ほどのセグメントで届き、残量はその長さぶん波打つが、波の底でもたいてい数秒の余裕がある（ABEMA NEWS は等倍で約 6〜18 秒の波だった）。`recover` と `forceMse` の既定値には `abema: false` を加えた。
  - **実機での確認（2026 年 11 月 15 日、Chrome、ログインした ABEMA）。** アダプターと `inject.js` をテレビのページ（ABEMA NEWS・アニメのチャンネル）の MAIN world へ読み込み、設定の属性を手で書いて動かした（ABEMA の許可は、拡張機能を入れ直さずに試すため使っていない。登録の仕組みは下の Chromium での確認で見た）。
    - 最初に作った版（`needs()` が中央値）では、開いた直後の遅延 22.9 秒から約 1 分で 20 秒前後まで詰め、波の底が 1 秒ほどまで下がった。CM の明けに目安が縮んだところで加速しすぎ、最低速度と読み込み待ちが起きた（上の `needs()` の項を参照）。
    - 最大値に改めた版では、一時停止の後で 57.8 秒遅れていた状態から、残量 48 秒の余裕を使って 1.25x のまま約 2 分で 28.8 秒まで詰めた（ここで CM に入った）。その後もう一度 57 秒の遅れから約 3 分で 23.2 秒まで詰め、波の底が 5〜6 秒のところで等倍に落ち着いた。この間、最低速度には一度も入らなかった（ページからは `playbackRate` が 1 のまま見える）。
    - CM（`yo-1.0.1`・`yo-1.0.2`・`yo-1.0.3` の 30 秒・30 秒・15 秒）の間は 1.00x に戻して横取りを解き、待機の間隔（1 秒）へ落ちた。CM が明けて番組の Period に戻ると、すぐに制御へ戻った。
    - 6 秒一時停止して再生すると、遅延が 15.3 秒から 21.3 秒になり、遅延バッジが `(DVR)` になった。
    - バッジは `1.00x 22.46s 10.73s` のように、フルスクリーンのボタンの左に並んだ。
    - 追っかけ再生（ABEMA プレミアム）と、有料のライブイベントは、契約が無く確かめられていない。VOD 用の画面の作りはビデオのページで確かめ、ライブイベントのコントロール（ペイパービューのもの）はページのスタイルシートにあるクラス名から決めた。見つからないときは、従来どおりプレーヤーの左上に浮かべる。
    - 音を消したままタブを裏に回すと、ABEMA 自身のプレーヤーが一時停止したり読み込みが遅れたりして、遅延が大きく伸びた（拡張機能が手を出していない CM の間にも起きた）。
  - **Chromium（Playwright）での確認。** ABEMA のテレビを模したページ（1970 年基準の再生位置を持つ MSE のライブ、`yo-` の Period を返す dash.js と React の fiber の模型、`TVController` のある footer）を `abema.tv` に見立てて読み込み、17 項目を確かめた。許可した状態（テスト用の複製で `https://abema.tv/*` を `host_permissions` へ移して再現）で `abema-isolated`・`abema-main` が正しいファイル・マッチ・world・`document_start`・全フレーム・`persistAcrossSessions` で登録されること、ほかの許可制のサイトには何も登録されないこと、`content.js` が ABEMA の設定を書くこと、`inject.js` が MAIN world で動いて受け渡し用の変数を消すこと、加速してページからは 1.0 に見えること、遅延が縮むこと、`yo-` の Period の間は 1.00x で横取りを解くこと（`media` の id が `…#ad`・`live: false`）、明けたら制御に戻ること、バッジが `TVController` の中に `order: -1` で並ぶこと、全体のスイッチを切ると 1.00x に戻ってバッジが消えること、である。
- 設定画面に ABEMA のテーマ色（ライト `#876800` / ダーク `#af8700`）を加えた。ABEMA の強調色の黄色（`--color-abema-yellow`、`#da0`）と同じ色相を、TikTok・DAZN・Kick と同じ基準（ON のスイッチの白いつまみとの差 3:1 以上、選択中のタブの文字 4.5:1 以上）を満たす明るさまで落としたもの。黄色そのままでは、つまみとの差が 2.1:1 しかない。ライトはつまみ 5.2:1・タブの文字 5.0:1、ダークはつまみ 3.3:1・タブの文字 5.7:1。DAZN のオリーブ寄りの黄色より赤みのある色相なので、見分けられる。

### 修正

- **ツイキャス：バッジが音量スライダーの部品の中に入り込んでいた。** バッジの差し込み先の第 1 候補 `.tw-player-control` は、今のツイキャスではコントロールバーではなく、音量の部品（`.tw-player-control.tw-volume-control`）と個々のボタンに付くクラスで、最初に当たるのは音量の部品そのものだった。差し込み先を、コントロールバーの左の組（`.tw-movie-control-layout__bottom-item` の 1 つ目）に改めた。見た目の位置（音量スライダーの右隣）は変わらない。
- **ツイキャス：プレーヤー自身の追いつき（1.02x）を「ユーザーが選んだ速度」と取り違えて、制御を止めていた。** ツイキャスのプレーヤー（`PlayerPage2.js` の `adjustPlaybackRate`）は、遅れが大きいと `playbackRate` を 1.02 にする。アダプターの `respectUserRate` が `true` だったため、ページが 1.00 に戻すまで加速も最低速度も働かなかった。ライブのプレーヤーの設定には再生速度の項目が無い（画質・超低遅延(β)・アイテム・テロップ・リスナーコラボの表示だけ）ので、`respectUserRate` を `false` にし、Twitch・Kick・DAZN と同じくページからの書き込みを横取りして、この拡張機能の判断を優先するようにした。
- **YouTube（モバイル版 m.youtube.com）：遅延バッジが出なかった。** モバイル版のプレーヤーには `getStatsForNerds()` が無く、遅延が不明（NaN）になっていた。`getProgressState().ingestionTime`（今の場面が YouTube に届いた時刻）から「今の時刻 − ingestionTime」で求めるようにした。PC 版で詳細統計情報の値（16.14 秒）と並べると、差は 0.03 秒以内だった。端末の時計が大きくずれているとき（−5 秒〜1 日の範囲外）は、今までどおり不明にする。
- **Firefox：拡張機能を無効化・削除しても、開いているタブでは速度の制御が続いていた。** Firefox は無効化・削除と同時に `content.js` を取り除くため、Chrome のように「無効」の設定を書き込んで止める仕組み（`content.js` の liveness）が働かない。ページ側の `inject.js` はページ自身のスクリプトとして残り、最後に受け取った設定のまま動き続ける。`inject.js` が 2 秒ごとに `document` へ取り消し可能なイベント（`slipstreamlive:ping`）を送り、`content.js` が `preventDefault()` で答える仕組みを加えた。2 回続けて返事が無ければ、無効と同じ扱いで速度と音量をページへ返して止まる。返事が戻れば（更新や再有効化で新しい `content.js` が入ったとき）再開する。返事を 1 度も受け取っていない間は、いなくなったとは判断しない（`inject.js` だけをページへ読み込んで試す従来の確認方法は、そのまま使える）。**Firefox の実機では確かめていない。** Chromium で、返事が「ある → 止まる → 戻る」ときと「最初から無い」ときの動きを確かめた。

### 変更

- **ツイキャスのアダプターを、2026 年 11 月の DOM に合わせて整理した。** プレーヤーの外枠の候補を、今ある `.tc-player`・`#player` の 2 つに絞った（`#player-container`・`#playerarea`・`#jsplayer`・`.video-container` は今のページに無く、`.tw-stream-player-video` は `<video>` そのものだった）。バッジの差し込み先の候補も、今ある 2 つに絞った。
- **Twitch のアダプターを、2026 年 11 月の DOM に合わせて整理した。** 今のページに無い `.video-player__ad-container`（広告）と `[data-a-target="player-info-live-indicator"]`（LIVE 表示）を外した（Twitch が配っているスクリプト約 1,800 個の中にも、この 2 つの名前は無かった）。広告の判定は、実際の広告で `video-ad-label`・`video-ad-countdown` の両方が出ることを確かめた。プレーヤーの実体の置き場所は `memoizedProps.mediaPlayerInstance` だけ、`#root` の入口は `__reactContainer$` だけを見る。
- **Twitch：バッジの差し込み先は、画面に出ているほうを選ぶ。** `.player-controls__left-control-group` は 2 つあることがあり（`.video-player__overlay` の中と、`.video-player__container` の直下）、見えているのは片方だけ。どちらが見えているかは場面で変わる（開いた直後は overlay 側、広告が明けた後は container 側だけだった）ので、幅が 0 でないほうを選ぶようにした。
- **Firefox の最低バージョンを 159.0 に上げた**（PC 版は 140.0 から、Android 版は 142.0 から。`manifest.json`・`manifest-firefox.json`）。下のサイトタブの端のぼかしに使う `animation-timeline: scroll()` が、Chrome 115 以降と Firefox 159 以降で使えるため。それが無いブラウザ向けの代わりの処理（`popup.js` の `watchEdges()` で `IntersectionObserver` を使って端に印を付けるもの、`popup.css` の `@supports` の囲みと `.more-start` / `.more-end`）は持たないことにした。それより古い Firefox には、ストアが 1.9.0 までの版を配り続ける。
- **設定画面のサイトタブの左右の内側の余白を 7px から 4px に、タブどうしの間隔を 5px から 3px に詰めた。** タブが 7 つになって並びが 68px 広がり、ロシア語の画面の幅がブラウザのポップアップの上限（800px）を超えて 848px になったため（ドイツ語 832px・ウクライナ語 823px・ポルトガル語（ポルトガル）822px・スペイン語 814px も超えた）。詰めた後は、いちばん広いロシア語でも 794px に収まる（19 言語すべてを Linux の Chromium で測った。system-ui の書体は Inter で、書体が変わると幅も変わる）。3px まで詰めると 780px になるが、文字が丸い端に触れて窮屈に見えるため 4px にした。
- **設定画面の幅に上限（`body` の `max-width: 800px`）を設けた。** 文字幅の広いフォントの環境などで中身がそれより広くなるときは、画面全体に横スクロールを出す代わりに、サイト別パネルを縮めて、サイトタブの並びだけを 1 段のまま横にスクロールさせる（2 段に折り返すと、タブの順番と、どれを選んでいるかが追いにくくなるため。全サイト共通のパネルは縮めない）。スクロールバーは出さず、続きがある側の端をぼかす。選んだタブは、開いたときに選ばれているタブも含めて、見える位置まで送る。端のぼかしはスクロールに連動するアニメーション（`animation-timeline: scroll()`）で描く。今の 19 言語はどれも上限に収まるので、タブの並びはスクロールせず、見た目も変わらない。Chromium で、19 言語の通常の幅と、上限を 700px（ロシア語）・600px（アラビア語。右から左）に下げた状態を確かめた。
- `shared/schema.js` の `floorThreshold`・`recover`・`forceMse` の既定値に ABEMA の値（`0.8`・`false`・`false`）を加えた。

### 移行に関する注意

- **Firefox 158 以前では、この版に更新されない。** `strict_min_version` を 159.0 に上げたため（Firefox ESR 153 を含む）。古い Firefox を引き続き対象にするなら、`strict_min_version` を戻し、`popup.css` の `#tabs` のアニメーションを `@supports (animation-timeline: scroll())` で囲み直すこと（囲まないと、タブの並びの始まり側が常にぼけて見える）。
- **権限の承認は求められない。** ABEMA へのアクセスは任意の権限なので、更新しても拡張機能が無効になったり、承認を求められたりはしない。
- **ABEMA は、更新しただけでは動かない。** ABEMA のページで設定画面を開き、ABEMA タブの「このサイトで有効にする」を押して、ブラウザの確認で許可すること。許可はブラウザの拡張機能の管理画面からいつでも取り消せる。
- 保存の形式は変わらない（`settingsVersion` は 2 のままで、移行の処理は無い）。

### ドキュメント

- `README.md` / `README.ja.md` の紹介文・主な機能・動作確認・使い方（「DAZN・Kick で使うには」を「DAZN・Kick・ABEMA で使うには」に改めた）・バッジの見かた（ABEMA の遅延の意味）・制御しないもの（ビデオと CM）・速度のメニューを尊重するサイト・設定一覧表（ABEMA の列）・「ABEMA の 0.80s は？」・困ったときは（「ABEMA で何も起こらない」）・プライバシー・ファイル構成を更新した。
- `PRIVACY.md` と `docs/privacy-policy.html` の権限の説明に任意の権限 `https://abema.tv/*` を加え、`scripting` の説明・対象サイト・保存内容（ポップアップのタブ状態の `abema`）・第三者の説明に ABEMA を加え、「6 サイト」を 7 サイトに改めた。最終更新日を 2026-11-15 にした。`docs/privacy-policy.html` の説明文（`meta description`）にも ABEMA を加えた。
- `CONTRIBUTING.md`（英日）・`SECURITY.md`・`TIPS.md`（`media` の id の形、「ABEMA で何も起きない」の切り分け）・不具合報告のテンプレートに ABEMA を加えた。`CONTRIBUTING.md` と README の「サイトを追加するには」は、`all()` で書かれていない `recover`・`forceMse` にも新しいサイトの値を足す必要があることを書き足した（Kick のときも足している）。
- トップページ（`docs/index.html`）の紹介文・説明文（`meta`）・対応サイト・権限の説明に ABEMA を加えた。対応サイトの見出しが Kick を足す前の「5プラットフォーム対応」のままだったので、「7プラットフォーム対応」に改めた。
- 上の「修正」「変更」に合わせて、`README.md` / `README.ja.md`・`CONTRIBUTING.md`（Firefox の最低バージョン、ツイキャスの超低遅延(β)、速度のメニューを尊重するサイト）、取扱説明書（`docs/manual.html` / `docs/manual.ja.html`。動作環境の Firefox の版と、速度のメニューを尊重するサイトからツイキャスを外し、ツイキャスのプレーヤー自身の 1.02x より Slipstream Live の判断を優先すると書き足したこと）、トップページ（`docs/index.html`。Firefox の版）を直した。
- 取扱説明書（`docs/manual.html` / `docs/manual.ja.html`）に ABEMA を加えた。説明文（`meta`）・ページ見出しの対応サイト・動作環境の対応サイト・動作確認・サイトタブ・「このサイトで有効にする」の説明・遅延秒数の意味・6 章の見出し（「DAZN・Kick で使うには」を「DAZN・Kick・ABEMA で使うには」に改めた）と ABEMA のテレビの先読みとバッジの位置の段落・制御しないもの（ビデオと CM）・速度のメニューを尊重するサイト・設定一覧表（ABEMA の列）・「ABEMA の 0.80 は？」・困ったときは（「ABEMA で何も起こらない」）・プライバシーの権限の説明である。
- 取扱説明書（英日）のページ見出しにあるバージョン表記を 1.9.0 から 1.10.0 へ更新した。
- Firefox アドオン用のストアの説明文（`docs/FirefoxAddonText/`、19 言語）の対応サイトと許可制の段落に ABEMA を加えた。Chrome ウェブストア用（`docs/ChromeWebStoreText/`）は、1.8.1 でサイト名を 5 つまでに絞り、それ以外を「など」に含める形にしているため変えていない。
- **まだ更新していないもの。** 掲載用の対応サイト一覧画像（`docs/StoreImages/supported-sites-*.png`。6 サイトのまま）と、設定画面のスクリーンショット（取扱説明書の図版と `docs/StoreImages/setting-*.png`。タブが 7 つになり、余白も変わった）。

## [1.9.0] - 2026-11-13

### 追加

- **Kick に「読み込み中のまま止まったら自動復帰する」を追加した**（サイト別設定 `recover`。**Kick では既定 ON**）。Kick では、映像データの到着が途切れた後などに、エラーが出ないまま IVS の状態が `Buffering`（画面中央のくるくる表示）で止まり続け、ページを再読み込みするまで戻らないことがある。Kick 自身にも再接続の仕組み（間隔を倍々に延ばしながら 5 回まで `load()` し直す）はあるが、それが動くのは IVS がエラーを出したときだけで、エラーの無い `Buffering` には何もしない。そこで `adapters/kick.js` に `heal()` を加え、次の条件がすべてそろったまま再生位置が 6 秒進まないときに立て直す。
  - その `<video>` で 1 度は正常に再生できた（ページを開いた直後の読み込みや、配信の前の広告の裏で待っている間は対象外）。
  - ライブ配信（`media()` の `live`）で、IVS が映像に差し込んだ広告の最中でも、IMA の広告（`<video title="Advertisement">`）の再生中でもない。アーカイブと、Kick の巻き戻し（DVR。長さの決まったプレイリストに切り替わる）も対象外。
  - IVS の状態が `Buffering` で、`isPaused()` が `false`（ユーザーの一時停止ではない）。`Buffering` のあいだは IVS が `<video>` を一時停止させるので、`<video>` の `paused` では見分けられない。
  - 試す手は 2 つ。完了しないシークが残っていれば（`isSeeking()` が `true`）、今の再生位置（読み込み済みの範囲の外なら、最後の範囲の終わりの 1 秒手前）へ `seekTo()` し直して終わらせる。それ以外（または、シークし直しても戻らなかったとき）は、`load(getPath())` と `setAutoplay(true)` で配信を読み込み直す。Kick 自身がエラーから立ち直るときと同じ手順で、最前線から再生し直す。
  - 間隔は、止まってから 6 秒、以後は前回から 8 秒・15 秒・30 秒で、4 回試したら打ち切る。正常な再生が 5 秒続いたら回数を忘れる。回数は `reset()`（読み込み直すと再生セッションが変わって呼ばれる）では消さない（Twitch の `heal()` と同じ考え方）。
  - 止まり始めたことに気付いただけのときは何も返さない。`inject.js` は文字列が返ると速度と音量の横取りを解いて学習内容を捨てるため、ふつうのバッファ切れのたびにそうさせないためである。デバッグログには `recover seek #1`・`recover reload #2` のように出る。再生ソースのアドレス（トークンを含む）はログに出さない。
  - **実機での確認（2026 年 11 月、Chrome、kick.com のライブ配信）。** IVS の本体は、シークを頼んでから完了の知らせが届くまで再生位置を Worker へ伝えない（`onSinkTimeUpdate()` がシークの途中なら何もしない）。そのためシークが完了しないまま残ると Worker が先読みをやめ、エラーの無い `Buffering` が 2 分近く続いた（`<video>` の再生位置をバッファの先へ直接動かして再現した）。このとき `isSeeking()` は `true` のままで、`load()` で読み込み直しても残り、約 30 秒後に同じように止まった。`heal()` を実際の kick.com のページで動かしたところ、(1) シークが残った止まり方からは、止まって 6.4 秒後に `seek #1` で今の位置へシークし直し、0.3 秒で再生に戻った（再生セッションはそのまま）。(2) シークの残らない止まり方からは、6.8 秒後に `reload #1` で読み込み直し、1.2 秒で最前線から再生に戻った。(3) 再生用のトークン（約 10 分で期限が切れる）が切れた状態で読み込み直すと、IVS が `ErrorAuthorization`（code 7）を出したが、Kick 自身の再接続が新しいトークンを取り直して約 4 秒で戻った。この拡張機能が自分で通信することはない。(4) 速度を変えずに（等倍・先読み 1.3〜2 秒ほどで）見ていると、自然に戻るまで 8〜9.5 秒かかる読み込み中が何度も起きた。`heal()` を動かしておくと、5 分ほどのあいだに 4 回、止まって 6.5 秒前後で `reload` し、どれも約 1 秒で最前線から再生に戻った。映像が本当に途絶えていたのではなく、IVS が受信の待ちから抜け出せずにいたとみられる（ときどき `Read response timeout` という回復可能なエラーも出ていた）。
  - jsdom と IVS プレーヤーの模型で、ふつうのバッファ切れ（3 秒）に手を出さないこと、一時停止中・アーカイブ・IVS の広告・IMA の広告・再生前の読み込み・再生位置が進んでいる `Buffering` には手を出さないこと、試行の順番と間隔、4 回での打ち切り、正常な再生 5 秒での回数のリセットも確かめた。
- 設定画面の Kick タブに、既定値が他のサイトと違う理由の注釈（`floorThresholdNote_kick`）と、「読み込み中のまま止まったら自動復帰する」の行（文言は `recover_kick`・`recoverDesc_kick`）を加えた。`_locales/*/messages.json`（19 言語）に 3 つのキーを足した。

### 変更

- **Kick の既定値を、データの途切れに強い値へ変えた（Chrome と Firefox で同じ値）。** Kick は映像データの到着が 10 秒ほど止まることが頻繁にあり、途切れるたびに統計が崩れて自動調整では追いきれないため。
  - 「バッファ閾値を自動調整する」（`speedupAuto`）: 標準 → **オフ**
  - 「加速を開始するバッファ閾値」（`speedupThreshold`）: 10.0 → **5.5** 秒
  - 「加速を終了するバッファ閾値」（`speedupStopThreshold`）: 9.0 → **5.0** 秒
  - 「最低速度にする閾値」（`floorThreshold`）: 0.80 → **2.00** 秒（Twitch と同じ）

  遅れを詰めても 5 秒ほどの先読みを残し、残り 2 秒は 0.15x で約 13 秒に引き延ばすので、データが 16 秒ほど届かなくても止まらない。新しい既定値になるのは保存されていない項目だけで、自分で変えた値はそのまま残る。Kick タブの「リセット」でも新しい既定値に戻る。
- `shared/schema.js` の `recover` の既定値を `kick: true` にした。`speedupThreshold`・`speedupStopThreshold`・`speedupAuto` の既定値は、`all()` を展開したうえで Kick だけを上書きする形（`{ ...all(10), kick: 5.5 }`）にした。
- 設定画面（`popup.js`）で、同じ設定キーの入力欄がサイトごとに別の行にあるとき（`recover` は Twitch と Kick で文言の違う行を持つ）、入力欄の id に `data-site` のサイト ID を付け足すようにした（`key-recover-twitch`・`key-recover-kick`。`data-site` の中にあるほかの入力欄も `key-premiere-youtube`・`key-forceMse-tiktok` になる）。id が重なると、Kick の行の文字を押したときに、隠れている Twitch の行のスイッチが切り替わってしまうため。id を参照している CSS やスクリプトは無い。

### 移行に関する注意

- **権限の承認は求められない。** 権限とマニフェストの対象サイトは 1.8.1 から変わっていない。
- **Kick の新しい既定値が効くのは、その項目を自分で変えていない場合だけ。** 1.8.x で Kick タブの値を変えていた項目は、そのまま残る。新しい既定値にそろえたいときは、Kick タブの **「リセット · Kick」** を押す（Kick タブの全項目が既定値に戻る）。
- Kick の「読み込み中のまま止まったら自動復帰する」は既定でオンになる。要らなければ Kick タブでオフにできる。
- 保存の形式は変わらない（`settingsVersion` は 2 のままで、移行の処理は無い）。

### ドキュメント

- 取扱説明書（英日）のページ見出しにあるバージョン表記を 1.8.1 から 1.9.0 へ更新した。
- README（英日）・取扱説明書（英日）の設定一覧表の Kick の列（自動調整・2 本の手動の閾値・最低速度にする閾値）を新しい既定値にし、「読み込み中のまま止まったら自動復帰する」の行を加え、「Kick の 0.80 は？」を「Kick だけ既定値が違うのは？」に書き改めた。主な機能・止まったプレイヤーからの復帰・設定画面の説明・困ったときは（「Kick でくるくる表示のまま止まる」）に Kick の自動復帰を加えた。
- `TIPS.md` に `recover …` のログ行の読み方と、Kick でくるくる表示のまま止まるときの切り分けを加えた。
- トップページ（`docs/index.html`）の「止まっても自力で戻る」に Kick を加えた。
- 設定画面のスクリーンショットは撮り直していない。Kick タブはどの図にも写っていないため、今回の変更で古くなる図は無い（取扱説明書の Fig_3・Fig_5・Fig_6 は 1.6.0 の画面のままで、1.8.0 からの撮り直しが別に必要。ストア用の `docs/StoreImages/setting-*.png` は YouTube タブで、見出しの版の表記だけが 1.8.1 のまま）。ストアの説明文（`docs/ChromeWebStoreText/`・`docs/FirefoxAddonText/`）は変えていない。

## [1.8.1] - 2026-11-08

### 変更

- **ストアの概要（`_locales/*/messages.json` の `appDesc`、19 言語）を「YouTube・Twitch・ツイキャス・TikTok・Kick など」の形にした。** 1.8.0 の、DAZN と Kick を足して 6 サイトを並べた概要と説明文は、Chrome ウェブストアの審査で「キーワードの詰め込み」（Keyword Stuffing）として不承認になった。再審査請求への回答で、よく知られたプラットフォーム名は 5 つまでにし、それを超える場合はリンクかスクリーンショットで示すよう求められたため、サイト名を 5 つに絞って「など」で受け、全サイトは掲載用のスクリーンショット（下記）で示すことにした。概要は Chrome と Firefox で共通である。132 文字の上限に収めるため、インドネシア語は「dll.」、マレー語は「dsb.」（どちらも「など」の略記）を使った。最長はポルトガル語（ポルトガル）・スロバキア語の 131 文字。

### ドキュメント

- **ストアの説明文を、Chrome ウェブストア用の `docs/ChromeWebStoreText/` と Firefox アドオン用の `docs/FirefoxAddonText/` に分けた**（どちらも 19 言語。旧 `docs/ChromeWebStore&FirefoxAddonText/` は削除）。
  - **分量を約 4 割に減らした**（英語は 7,134 文字から 2,778 文字、日本語は 3,193 文字から 1,312 文字）。審査で長すぎると指摘されたため。統計的な谷の推定の説明は式 1 本にまとめ、サイトごとの調整・Twitch のエラーからの復帰・TikTok の再生方式の段落を 1 段落に縮め、許可制の説明を短くした。
  - **Chrome 用は、サイト名を YouTube・Twitch・TwitCasting（ツイキャス）・TikTok・Kick の 5 つに限った。** DAZN の名前は出さず、「Kick など」「and more」と書いて、全サイトの一覧はスクリーンショットを見るよう案内する。許可制の段落も「Kick など一部のサイト」とした。サイト名と数えられないよう、Firefox・Edge の名前も出していない。
  - **Firefox 用は 6 サイトをすべて挙げる**（審査で指摘されていないため）。「Chrome での速度変更を有効にする」は Chrome だけの機能なので、その文を除いた。
  - 1 行目は共通の `appDesc` と同じ文。ボタン名・設定名は各言語の `grantHere`・`speedupAuto` などと同じ文言にしてある。
- 掲載用の対応サイト一覧画像 `docs/images/supported-sites-ja.png`・`docs/images/supported-sites-en.png`（1280×800）を加えた。6 サイトの名前・ドメイン・対象範囲と、DAZN・Kick が許可制であることを示す。各サイトのロゴは使っていない。
- 取扱説明書（英日）のページ見出しにあるバージョン表記を 1.8.0 から 1.8.1 へ更新した。

## [1.8.0] - 2026-11-08

### 追加

- **Kick に対応した。** 6 つ目の対応サイトとして、`kick.com` のライブ配信と、他のサイトに埋め込まれる Kick のプレーヤー（`player.kick.com`）を制御する。アダプター `adapters/kick.js` を追加し、`shared/schema.js` の `SITES` に Kick を加えた。設定画面には Kick のタブが増える。
  - **Kick も DAZN と同じ「許可制」で動かす。** `https://kick.com/*` と `https://player.kick.com/*` を 3 つのマニフェストの `optional_host_permissions` に加え、`SITES` の Kick の項目に同じ 2 つを `origins` として持たせた。静的な `content_scripts.matches` には足していない（足すと Chrome は承認されるまで全利用者の拡張機能を無効にし、Firefox（MV3）は更新で増えたホストの権限を付与しないため）。`background.js` と設定画面は 1.7.0 の仕組みのまま、手を入れずに動く。
    1. 設定画面の Kick タブの先頭に、まだ許可していないときだけ案内を出す。ボタンは、今見ているページが Kick なら **「このサイトで有効にする」**、それ以外では **「Kick で有効にする」** になる。
    2. ボタンのクリックの処理の中で、何も待たずに `permissions.request()` を呼び、2 つのアドレスを 1 回の確認でまとめて求める。
    3. 許可されると、`background.js` が ISOLATED world（`shared/schema.js`・`common.js`・`content.js`）と MAIN world（`shared/util.js`・`adapters/kick.js`・`inject.js`）の 2 組を `scripting.registerContentScripts()` で登録する（`allFrames: true`・`runAt: 'document_start'`・`persistAcrossSessions: true`）。すでに開いている Kick のタブにも `scripting.executeScript()` で入れる。
    4. 登録の条件は `permissions.contains()` で 2 つとも許可されていることなので、片方だけ取り消された場合も登録を外す。
  - `www.kick.com` は `kick.com` へ転送されるため（2026 年 11 月に確認）、マッチパターンには含めていない。
- **Kick のアダプター（`adapters/kick.js`）。** kick.com も player.kick.com も、Amazon IVS の Web プレーヤー（Twitch のプレーヤーと同じ系統）で低遅延の HLS を再生する。プレーヤーの本体は Worker の中で動き、`<video>` の `srcObject` は `MediaSourceHandle` だが、`playbackRate` と `buffered` はふつうの `<video>` と同じように扱える。
  - 本編の `<video>` は、kick.com では `#video-player`（チャンネルの中のページを移っても、アーカイブを開いても同じ要素）。id の無い player.kick.com では、画面に映る面積がいちばん大きいものを選ぶ（止まっているものは面積を半分に見積もる）。Google IMA の広告の `<video title="Advertisement">` は選ばない。
  - **IVS プレーヤーの実体は、React の内部データ（fiber）を辿って探す。** `getHTMLVideoElement()` が今の `<video>` と一致するものだけを使い、別のプレーヤーと取り違えないようにした。player.kick.com は `<video>` の祖先のコンポーネントが `useRef` で持っているので、上へ辿れば見つかる。kick.com は `<video>` を別の場所で作ってページへ差し込む作り（reverse portal）で、祖先には実体が無いため、ツリー全体を探す（上限 30,000 ノード。実測では約 9,000 ノード中 1,300 番目あたりで見つかった）。見つからないときは、1 秒から倍々に延ばして最長 8 秒の間隔で探し直す。破棄された実体（内部の `core` が `null`）は呼ぶ前に除き、IVS がコンソールへ警告を出し続けないようにした。見つからなくても制御は続き、遅延の表示が「受信済みの末尾からの遅れ」になるだけである。
  - **ライブ判定は「再生ソースがあり、IVS が映像に差し込んだ広告の最中ではなく、動画の長さが `ENDLESS` 以上」。** ライブは長さが `Infinity` になる。アーカイブ（配信中の回のアーカイブを含む）とクリップは長さが決まっているので対象外になる。`media()` の id は、IVS の再生セッションの ID（`getSessionId()`）と再生ソースの入れ替わり回数を `#` でつないだもの。実体が見つからないときは DAZN・TikTok と同じ `パス#番号` にする。
  - **遅延は「今の時刻 − 再生中の映像の時刻」で求める。** 映像の時刻は IVS の `getSyncTime()`（HLS のプログラム日時）。これは 1 秒単位でしか変わらないため、そのまま引くと遅延が 1 秒ごとにのこぎり状に揺れる。そこで「映像の時刻 − 再生位置」のずれを推定し（観測したずれの最大値を採る。1.5 秒を超えて変わったら、シーク・配信の切れ目・別の配信とみなして推定し直す）、「再生位置 ＋ ずれ」を映像の時刻として使う。端末の時計のずれに備え、−5 秒〜1 日の範囲に収まるときだけ使い（わずかなマイナスは 0 に丸める）、外れたときは IVS の `getLiveLatency()`、それも無ければ「受信済みの末尾 − 再生位置」（TikTok と同じ）を使う。`getLiveLatency()` を主に使わないのは、実測で、巻き戻しても 10 秒以上前の値のまま変わらなかったためである。
  - **巻き戻し（DVR）は `tracker()` で判定する。** 再生が詰まっている間（`waiting`、または IVS の状態が `Buffering`。IVS はデータが届かないと `<video>` を一時停止させるため、`waiting` が出ないことがある）は判定を止め、明けたときに記録をやり直す。詰まっていた分だけ遅れた位置を「巻き戻して見ている」と取り違えないためで、そこから先は加速して遅れを取り戻す。シークの後の `waiting` や `Buffering` は詰まりとして数えない。数えると、巻き戻した直後の遅延を新しい基準にしてしまい、巻き戻しに気付けなくなったためである（実機で最初に試したとき、巻き戻しても `(DVR)` にならなかった）。
  - **IVS が映像に差し込む広告（サーバー側の広告挿入）の間は制御しない。** IVS の `PlayerAdBreakStarted`・`PlayerAdCreativeStarted` から `PlayerAdBreakEnded` までを広告とみなす。再生セッションが変わったら広告の印を捨てる。
  - IVS の自動の追いつき機能（`setLiveSpeedUpRate()`）は、Twitch と同じく 2 秒ごとに等倍へ戻す。2026 年 11 月の実測では Kick はこれを使っていなかったが、使い始めても速度を奪い合わないようにするためである。Kick のプレーヤーには速度変更のメニューが無い（歯車のメニューは画質だけ）ため、`respectUserRate` は `false`。`gap`（5 秒）と `needs()`（低遅延なら 2 秒、通常なら 4 秒）は Twitch と同じにした。
  - **バッジは、コントロールバー下段の左側（再生・音量・経過時間・LIVE が並ぶ箱）の末尾に並べる。** クラス名は Tailwind の汎用の名前ばかりで目印にならないため、アイコンの `data-ds-icon`（`Pause`・`Play`・`Sound…`）と音量のスライダー（`aria-label="Volume"`）で探す。Kick はマウスを動かしたときだけコントロールバーを作り、約 4 秒で要素ごと取り除くため、その間はバッジをページに入れない入れ物へ預けて見えなくし、コントロールバーと一緒に現れたり消えたりさせる（YouTube・Twitch と同じ見え方）。ページを開いてから最初にコントロールバーが現れるまでは、従来どおりプレーヤーの左上に浮かべる。
  - **最低速度にする閾値の Kick の既定値は 0.8 秒**（YouTube・DAZN と同じ）。Kick の低遅延の配信はバッファが 1.3〜2.5 秒ほどで落ち着くため、同じ IVS の Twitch の 2.0 秒では、ふだんの再生のまま最低速度に入ってしまう。データは 0.05〜0.4 秒刻みで届き、バッファの波打ちも小さい。
  - **実機での確認（2026 年 11 月、Chrome 157、kick.com のライブ配信）。** ふだんはバッファ 1.3〜2.5 秒ほどで、倍率はほぼ 1.00x のまま動かなかった。ところが映像の到着が 10 秒ほど止まることがあり、明けた後はバッファ・遅延とも約 12 秒のまま再生が続いた（IVS は自分では追いつかない）。この状態から 1.25x で約 40 秒かけて、遅延 1.6 秒前後まで戻った。20 秒巻き戻すと、約 2 秒で遅延バッジが `(DVR)` になった。バッファがふだんから薄いため、データの届き方が揺れたときに一瞬だけ最低速度に入ることがある（README と取扱説明書の「Kick の 0.80 は？」で、気になるときは自動調整を「安定」寄りにするよう案内した）。
  - **Chromium（Playwright）での確認。** Kick を模したページ（1 秒ごとにセグメントを足す MSE のライブ、IVS プレーヤーと React の fiber の模型、マウスの動きで作られて消えるコントロールバー）で 34 項目を確かめた。許可するまでは何も登録・注入されないこと、設定画面のタブが 6 つで幅があふれないこと、許可した状態（テスト用の複製で Kick のホストを `host_permissions` へ移して再現）で `kick-isolated`・`kick-main` が正しいファイル・マッチ・world で登録されること、加速・IVS の自動加速の無効化・広告の間の停止と再開・最前線での 1.00x・`(DVR)`・データが止まったときの最低速度とダッキング・詰まりの後に `(DVR)` と誤表示しないこと・アーカイブに触れないこと・player.kick.com の形（id の無い `<video>`、`useRef` の実体）・全体のスイッチを切ると 1.00x に戻ること、などである。

### 変更

- **設定画面で「バッファ閾値を自動調整する」を、「加速を開始するバッファ閾値（秒）」「加速を終了するバッファ閾値（秒）」の上へ移した。** 2 本の手動の閾値は自動調整が「オフ」のときだけ使われ、それ以外ではグレーアウトする。上から読んだ順に「自動か手動か」を決めてから手動の値を入れられるよう、決める順番に並べ替えた。設定の値・保存形式・既定値は変わらない。
- 設定画面に Kick のテーマ色（ライト `#217c02` / ダーク `#2ba102`）を加えた。Kick のロゴの黄緑（`#53fc18`）と同じ色相を、TikTok・DAZN と同じ基準（ON のスイッチの白いつまみとの差 3:1 以上、選択中のタブの文字 4.5:1 以上）を満たす明るさまで落としたもの。黄緑そのままでは、つまみとの差が 1.4:1 しかない。ライトはつまみ 5.3:1・タブの文字 5.1:1、ダークはつまみ 3.4:1・タブの文字 5.7:1。
- 設定画面のサイトタブの左右の内側の余白を 10px から 7px に詰めた。タブが 6 つになって並びが 55px 広がり、ロシア語の画面の幅がブラウザのポップアップの上限（800px）を超えて 816px になったため。いちばん広いロシア語でも 780px に収まる。
- `shared/schema.js` の `recover` と `forceMse` の既定値に `kick: false` を加えた。
- ストアの概要（`_locales/*/messages.json` の `appDesc`、19 言語）に Kick を加えた。132 文字の上限に収めるため、一部の言語では言い回しを詰めた（ドイツ語は「Wiedergabegeschwindigkeit」を「Wiedergabetempo」に、スペイン語は「velocidad de reproducción」を「velocidad del vídeo」に、ロシア語は「скорость воспроизведения」を「скорость видео」に替え、チェコ語・ヒンディー語は「配信の」にあたる語を、インドネシア語・マレー語・ポーランド語・ポルトガル語（ブラジル）・スロバキア語は速度の前後の「動画の」「再生の」にあたる語を省いた）。最長はフランス語・インドネシア語・マレー語・ウクライナ語の 131 文字。

### 移行に関する注意

- **権限の承認は求められない。** Kick へのアクセスは任意の権限なので、更新しても拡張機能が無効になったり、承認を求められたりはしない。
- **Kick は、更新しただけでは動かない。** Kick のページで設定画面を開き、Kick タブの「このサイトで有効にする」を押して、ブラウザの確認で許可すること（`kick.com` と `player.kick.com` の 2 つがまとめて求められる）。許可はブラウザの拡張機能の管理画面からいつでも取り消せる。

### ドキュメント

- `README.md` / `README.ja.md` の紹介文・主な機能・動作確認・使い方（「DAZN で使うには」を「DAZN・Kick で使うには」に改めた）・バッジの見かた（Kick の遅延の意味と、端末の時計が合っている前提）・制御しないもの（Kick のアーカイブ・クリップ・広告）・設定一覧表（Kick の列）・「Kick の 0.80s は？」・困ったときは（「Kick で何も起こらない」）・プライバシー・ファイル構成を更新した。
- `PRIVACY.md` と `docs/privacy-policy.html` の権限の説明に任意の権限 `https://kick.com/*` と `https://player.kick.com/*` を加え、`scripting` の説明・対象サイト・保存内容（ポップアップのタブ状態の `kick`）・第三者の説明に Kick を加え、「5 サイト」を 6 サイトに改めた。最終更新日を 2026-11-08 にした。`docs/privacy-policy.html` の説明文（`meta description`）にも Kick を加えた。
- 取扱説明書（英日）の「DAZN で使うには」を「DAZN・Kick で使うには」に改めて Kick の段落（データの到着が止まったときの遅れと追いつき、コントロールバーとバッジの見え方）を加え、対応サイト・動作確認・サイトタブ・バッジの見かた・制御しないもの・設定一覧表（Kick の列）・「Kick の 0.80 は？」・困ったときは・プライバシーを Kick に合わせて更新した。トップページの対応サイトと権限の記述も更新した。節の id は `#dazn` のまま変えていない（外からのリンクを切らないため）。
- **ストアの説明文（`docs/ChromeWebStore&FirefoxAddonText/` の 19 言語）を Kick に合わせて更新した。** 1 行目の概要を新しい `appDesc` にそろえ、対応サイトの列挙に Kick を加え、DAZN の段落の後に Kick も許可制であること（Kick のページで設定画面を開き、Kick タブの「このサイトで有効にする」を押して許可する。`kick.com` と `player.kick.com` へのアクセスをまとめて求める。映像の到着が止まって遅れたままになっても最前線へ戻す。ライブ配信だけを制御し、アーカイブ・クリップ・広告には触れない）を説明する段落を設けた。「動作中の通信はなし」の段落は、`scripting` とサイトアクセスの説明に Kick を加えた。ボタン名は各言語の `grantHere` と同じ文言にしてある。
- `SECURITY.md`・`TIPS.md`（`media` の id の形、Kick でバッジが左上に出るとき、「Kick で何も起きない」の切り分け）・`CONTRIBUTING.md`（英日。`origins` に複数のアドレスを並べられること、「5 サイト」を 6 サイトに）・不具合報告のテンプレートに Kick を加えた。
- 取扱説明書（英日）の設定一覧表で「バッファ閾値を自動調整する」の行を 2 本の手動の閾値の上へ移し、設定画面の並びにそろえた（README の表はもともとこの順番）。
- 取扱説明書（英日）のページ見出しにあるバージョン表記を 1.7.0 から 1.8.0 へ更新した。
- 設定画面のスクリーンショット（Fig_3 / Fig_5 / Fig_6 ほか）は Kick のタブが無く、自動調整の行の位置も古いままで、撮り直しが必要である。

## [1.7.0] - 2026-11-02

### 追加

- **DAZN に対応した。** 5 つ目の対応サイトとして `www.dazn.com` のライブ配信を制御する。アダプター `adapters/dazn.js` を追加し、`shared/schema.js` の `SITES` に DAZN を加えた。設定画面には DAZN のタブが増える。
  - **DAZN だけは「許可制」で動かす。** これまでの 4 サイトのようにマニフェストの静的な `content_scripts.matches` へホストを足すと、Chrome は更新時に新しい権限の承認を求め、承認されるまで全利用者の拡張機能を無効にする。Firefox（MV3）は更新で増えたホストの権限を付与しないため、足したサイトでは動かない。そこで `https://www.dazn.com/*` は 3 つのマニフェストの `optional_host_permissions` に置き、次の手順で動かす。
    1. 設定画面の DAZN タブの先頭に、まだ許可していないときだけ案内を出す。ボタンは、今見ているページが DAZN なら **「このサイトで有効にする」**、それ以外のページやオプションページで開いたときは **「DAZN で有効にする」** になる。
    2. ボタンのクリックの処理の中で、何も待たずに `permissions.request()` を呼ぶ（Firefox はユーザー操作の処理中でないと拒否し、Chrome もユーザー操作の直後でないと拒否するため）。許可されると案内は「有効にしました」に変わる。
    3. `background.js` が `permissions.onAdded` を受けて、マニフェストの 2 組と同じスクリプト（ISOLATED world の `shared/schema.js`・`common.js`・`content.js` と、MAIN world の `shared/util.js`・`adapters/dazn.js`・`inject.js`）を `scripting.registerContentScripts()` で登録する。指定は `world: 'MAIN'`（MAIN 側）・`allFrames: true`・`runAt: 'document_start'`・`persistAcrossSessions: true`。登録はページを開いたときにしか効かないため、同時に `scripting.executeScript()` で、すでに開いている DAZN のタブにも入れる（再読み込みでライブを読み込み直さずに済むように）。
    4. 許可が取り消されたら（`permissions.onRemoved`）登録を外す。
  - Firefox では許可のダイアログが出るとポップアップが閉じることがあり、`permissions.request()` の後ろが動かない場合がある。そのため登録はポップアップではなく `background.js` が行う。Firefox の `permissions.onAdded` は、止まっているイベントページも起こせる「永続化されたリスナー」に対応している（`ext-permissions.js` の `PERSISTENT_EVENTS`）。
  - **登録は、バックグラウンドが起動するたびに「今付いている許可」に合わせ直す**（`start()`）。拡張機能を更新すると登録したスクリプトは消えるため（MDN の `persistAcrossSessions` の説明）、`runtime.onInstalled` で起こされたときに登録し直す。登録済みのものは `updateContentScripts()` で最新の定義に上書きするので、更新でファイルの並びが変わっても古い定義が残らない。同時に何度呼ばれても同じ id を 2 回登録しないよう、呼び出しは 1 本の列に並べる。
  - 新しいサイトは、`optional_host_permissions` にホストを足し、`SITES` に同じマッチパターンを `origins` として持つ項目を足し、`adapters/<サイト ID>.js` を置くだけで、`background.js` と設定画面には手を入れずに許可制で動く。
- **DAZN のアダプター（`adapters/dazn.js`）。** Web 版の DAZN は、自社のプレーヤー（peng）の中で dash.js を使って MPEG-DASH を再生し、`<video>` を `div.player-solution[data-test-id="PLAYER_SOLUTION"]` の中に置く。
  - 本編の `<video>` は PLAYER_SOLUTION の中から選ぶ。マルチビューで複数並んだときは、画面に映る面積が大きく、再生中で、音が出ているものを選ぶ（止まっているもの・消音のものは面積を半分に見積もる）。外枠の印が変わっても動き続けられるよう、見つからなければページ全体の `<video>` から選ぶ。
  - **ライブ判定は「再生ソースがあり、動画の長さが `ENDLESS` 以上」。** DAZN のライブは長さが 2^32 秒（4294967296）になる（ふつうの dash.js なら `Infinity`）。見逃し配信やハイライトは長さが決まっているので対象外になる。同じ `<video>` のまま別の配信へ切り替わったことに気付けるよう、再生ソースが入れ替わるたびに `media()` の id（`パス#番号`）を変える。
  - **遅延は、使えるものから順に 3 通りで求める。** (1) DAZN のライブの多くは再生位置が「1970 年からの経過秒数」にそろっている（MPD の `availabilityStartTime` が 1970 年）ので、「今の時刻 − 再生位置」を現実の時刻からの遅れとして使う（dash.js の `getCurrentLiveLatency()` と同じ考え方）。端末の時計のずれに備え、−5 秒〜1 日の範囲に収まるときだけ使う。(2) シーク可能範囲の末尾 − 再生位置。DAZN の dash.js はライブでも範囲を [0, 2^32] にしていて末尾が最新地点を表さないため、末尾が `ENDLESS` より小さいときだけ使う。(3) 受信済みの末尾 − 再生位置（TikTok と同じ）。
  - **巻き戻し（DVR）の判定は (1)・(2) のときだけ `tracker()` で行い、(3) のときは常に最前線にいるものとして扱う。** (3) はバッファが溜まるだけで伸びるため、読み込み始めに溜まっていくバッファを巻き戻しと取り違え、`(DVR)` と表示してしまったためである（実機のライブ TV で、再生位置が約 5,400 万秒のチャンネルに切り替えたときに確認した）。求め方が変わったときと、再生が詰まったとき（`waiting`）も、`tracker()` の記録をやり直す。
  - **必要なバッファの目安（`needs()`）は測って求める。** dash.js はセグメントを 1 個ずつ追加するので、バッファの末尾はセグメント 1 個ぶんずつ階段状に伸びる。その段差（0.2〜15 秒）を直近 9 回ぶん覚え、中央値をセグメントの長さとする。3 回たまるまでは 2 秒とみなす。DAZN は配信によって低遅延の設定（dash.js の `liveDelay: 3` と追いつき機能）を使い分けているため、決め打ちにしていない。
  - DAZN のプレーヤーには速度変更のメニューがないため、`respectUserRate` は `false`（Twitch・TikTok と同じ）。低遅延の配信で dash.js の追いつき機能が速度を書き換えても、横取りした側で受け止め、Slipstream Live の判断を優先する。
  - `gap` は 1.5 秒。dash.js はそれより小さい隙間を自動で飛び越えて再生を続けるため。
  - バッジは、コントロールバー下段の左側（再生・10 秒戻し・音量・現在時刻が並ぶ箱）の末尾に並べる。クラス名は自動生成で変わるため、`data-test-id` の `CURRENT_TIME` から上へたどり、`VOLUME_BUTTON` も含む最初の祖先を箱とみなす。DAZN の `data-test-id` は「`VOLUME_BUTTON VOLUME_BUTTON_UNMUTED`」のように状態を表す語が続くため、`~=` で探す。見つからなければ従来どおりプレーヤーの左上に浮かべる。
  - **実機での確認（2026 年 10 月、Chrome 156、DAZN のライブ TV）。** NFL Network（再生位置が時計にそろっているチャンネル）で、開いた直後の遅延は約 40 秒、バッファは約 12 秒だった。DAZN の dash.js はバッファを約 12 秒までしか先読みしないため、加速してもバッファは減らずに遅延だけが縮み、約 1 分半で遅延は約 19 秒、バッファは 1.3〜4.3 秒になった（最前線に追いつき、以後はほぼ 1.00x）。セグメントの長さは 2.6 秒と測れた。60 秒巻き戻すと遅延バッジは `(DVR)` になった。別のチャンネル（再生位置が時計にそろっていない、セグメント 2 秒）でも、加速してバッファを詰め、`(DVR)` と誤表示しないことを確かめた。
  - **最低速度にする閾値の DAZN の既定値は 0.8 秒**（YouTube と同じ）。DAZN も数秒ごとのセグメントで届く MPEG-DASH で、バッファの波打ち方が近いため。
- `_locales/*/messages.json`（19 言語）にキー `grantDesc`・`grantHere`・`grantSite`・`grantDone` を追加した。`grantDesc` と `grantSite` はサイト名の差し込み口（`$SITE$`）を持つ。`?locale=` で言語ファイルを手動で読み込んだときも同じ規則で埋め込めるよう、`popup.js` の `t()` に差し込みの処理（`fill()`）を加えた。

### 変更

- 3 つのマニフェストの `permissions` に `scripting` を加えた（Chrome・Firefox とも、この権限は利用者への警告を出さない）。Firefox 向けの `background.scripts` は、`background.js` の前に `shared/schema.js` を読み込む。Chrome の Service Worker は `importScripts()` で読み込む。
- `background.js` にリスナー（`runtime.onStartup`・`runtime.onInstalled`・`permissions.onAdded`・`permissions.onRemoved`）を加えた。Firefox のイベントページは永続化されたリスナーを持つとブラウザ起動時に自動では起動されなくなるが、`runtime.onStartup` にリスナーがあれば起動されるため（Firefox の `ext-backgroundPage.js`）、アンインストール時のアンケートの登録は従来どおり起動のたびに行われる。
- 設定画面に DAZN のテーマ色（ライト `#6c7000` / ダーク `#8f9400`）を加えた。DAZN の強調色の黄色（`#f7ff1a`）と同じ色相を、TikTok と同じ基準（ON のスイッチの白いつまみとの差 3:1 以上、選択中のタブの文字 4.5:1 以上）を満たす明るさまで落としたもの。ライトはつまみ 5.3:1・タブの文字 5.0:1、ダークはつまみ 3.3:1・タブの文字 5.9:1。
- `shared/schema.js` の `recover` と `forceMse` の既定値に `dazn: false` を加えた。
- ストアの概要（`_locales/*/messages.json` の `appDesc`、19 言語）に DAZN を加えた。132 文字の上限に収めるため、一部の言語では言い回しを詰めた（英語は「stream」を、ポルトガル語（ポルトガル）はサイト名の前の冠詞を省き、ヒンディー語・インドネシア語・マレー語・ポーランド語・ポルトガル語（ブラジル）・ロシア語・ウクライナ語は速度の調整にあたる語句を短いものに替えた）。最長はドイツ語の 132 文字。

### 移行に関する注意

- **権限の承認は求められない。** 追加した `scripting` は警告の出ない権限で、DAZN へのアクセスは任意の権限のため、更新しても拡張機能が無効になったり、承認を求められたりはしない。
- **DAZN は、更新しただけでは動かない。** DAZN のページで設定画面を開き、DAZN タブの「このサイトで有効にする」を押して、ブラウザの確認で許可すること。許可はブラウザの拡張機能の管理画面からいつでも取り消せる。

### ドキュメント

- `README.md` / `README.ja.md` の紹介文・主な機能・動作確認・使い方（「DAZN で使うには」を新設）・バッジの見かた・設定一覧表（DAZN の列）・困ったときは・プライバシー・ファイル構成・サイトを追加するには（今後のサイトは許可制にすること）を更新した。
- `PRIVACY.md` と `docs/privacy-policy.html` の権限の説明に `scripting` と任意の権限 `https://www.dazn.com/*` を加え、対象サイト・保存内容の説明に DAZN を加えた。最終更新日を 2026-10-31 にした。
- `SECURITY.md`・`TIPS.md`・不具合報告のテンプレートに DAZN を加えた。
- 取扱説明書（英日）に「DAZN で使うには」の節を設け、対応サイト・動作確認・サイトタブ・バッジの見かた・制御しないもの・設定一覧表（DAZN の列）・困ったときはを DAZN に合わせて更新した。トップページの対応サイトの記述も更新した。
- 取扱説明書（英日）の「プライバシー」の節と、トップページの権限の一覧に `scripting` を加え、DAZN へのアクセスが任意の権限であることを書き足した（これまでは「2 つの権限だけ」のままだった）。
- 取扱説明書（英日）のページ見出しにあるバージョン表記を 1.6.0 から 1.7.0 へ更新した。
- **ストアの説明文（`docs/ChromeWebStore&FirefoxAddonText/` の 19 言語）を DAZN に合わせて更新した。** 1 行目の概要を新しい `appDesc` にそろえ、対応サイトの列挙に DAZN を加え、TikTok の段落の後に DAZN が許可制であること（DAZN のページで設定画面を開き、DAZN タブの「このサイトで有効にする」を押して許可する。許可するまでは DAZN に一切アクセスしない。許可はいつでも取り消せる。ライブ配信だけを制御する）を説明する段落を設けた。「動作中の通信はなし」の段落は、権限を 3 つ（`scripting` を追加）にし、サイトアクセスを「対応 4 サイトと、許可した場合の DAZN」に改めた。ボタン名は各言語の `grantHere` と同じ文言にしてある。
- `CONTRIBUTING.md`（英日）の基本ルールの権限に `scripting` を加え、「サイトを追加する」を許可制（`optional_host_permissions`・`SITES` の `origins`・`adapters/<サイト ID>.js`）の手順に改めた。「4 サイト」の記述は 5 サイトへ改めた。
- `docs/privacy-policy.html` の英語版に残っていた「supported four」を five に改めた。
- 設定画面のスクリーンショット（Fig_3 / Fig_5 / Fig_6 ほか）は DAZN のタブが無いままで、撮り直しが必要である。

## [1.6.0] - 2026-10-24

### 追加

- **手動モードの閾値を「加速を開始するバッファ閾値」と「加速を終了するバッファ閾値」の 2 つに分けた。** 自動調整が「オフ」のとき、残量が「開始」の値に達したら加速し、「終了」の値を下回るまで加速を続ける。下回ったら通常速度へ戻し、再び「開始」の値に達するまで加速しない。2 本の差がそのままヒステリシスの幅になり、のこぎり波の 1 周期ごとに倍率が切り替わるのを、ユーザーが決めた幅で抑えられる。ユーザーからの要望による。
  - 既定値は開始 **10 秒**・終了 **9 秒**（4 サイト共通）。
  - 1.1.3 で手動モードからヒステリシスを外したのは、設定値 1 つに 0.2 秒を足し引きすると、ユーザーが決めた 1 本の線が 2 本に分裂し、どちらかが設定値と食い違うためだった。2 本ともユーザーが決める今回の形ならその食い違いは起きないため、固定の 0.2 秒や 2 秒の最小滞在時間（`DWELL_MS`）は引き続き掛けず、2 本の差だけを幅として使う。
  - 新しい設定キー `speedupStopThreshold`（範囲 0.1〜100.0 秒、刻み 0.1）を追加した。「開始」は従来の `speedupThreshold` をそのまま使う。保存済みの値を引き継ぐため、キー名は変えていない。
  - **「終了」は「開始」より大きくできない。** `shared/schema.js` に、ほかの項目の値を上限にする指定 `cap` を設け、`settingsOf()` が読み出すときに `speedupStopThreshold` を `speedupThreshold` 以下へ抑える。保存値そのものは書き換えないため、「開始」を一時的に下げても、元に戻せば「終了」も元の値に戻る。逆に設定画面で「終了」に「開始」より大きな値を入力した場合は、入力した値を優先し、「開始」をその値まで引き上げて一緒に保存する（`popup.js` の `save()`）。ページへ渡った設定も、`inject.js` の `sanitize()` が同じ規則でもう一度抑える。
  - 2 本を同じ値にすると、1.5.0 までと同じ「1 本の線」の動きになる。判定は「通常速度のときは残量 ≧ 開始で加速、加速中は残量 ≧ 終了で継続」としたため、同じ値なら従来の「残量 ≧ 閾値なら加速」と完全に一致する。
- **更新後に、保存済みの設定を新しい形へ 1 度だけ書き換える仕組み（移行）を `common.js` に設けた。** 保存領域に新しいキー `settingsVersion`（設定の形式の版。今回は `2`、キーが無ければ 1.5.0 までの `1` とみなす）を置く。`store.get()` は値と一緒に版も 1 回の問い合わせで読み、版が古いときだけ移行を済ませてから読み直す。そのため設定画面もページ側のスクリプトも古い形の設定を使うことはなく、移行済みなら問い合わせは 1 回で済む（ページを開いてから設定が届くまでの時間は 1.5.0 と同じ。Chromium の模擬ページで中央値 38.6 ms → 38.7 ms）。移行は書き込む直前に読み直し、まだ移行されていないときだけ、読んだばかりの内容から書き換える。ほかのタブや設定画面が先に移行し、ユーザーが値を変えた後で、古い内容のまま書き戻さないためである。何度動いても、複数のタブで同時に動いても結果は同じになる。新しくインストールした場合も、何も書き換えずに版だけを記録する。記録しておかないと、インストール後に「開始」だけを変えたユーザーの設定を、1.5.0 からの設定と取り違えて書き換えてしまうためである。
  - 版 1 → 2 の移行（`splitManualThreshold()`）では、「加速するバッファ閾値」（`speedupThreshold`）を保存していたサイトに限り、「終了」（`speedupStopThreshold`）を「開始」と同じ値にして保存する。閾値を変えていなかったサイトと、「終了」がすでに保存されているサイトには触れない。設定と版は 1 回の書き込みでまとめて保存し、片方だけ書かれた状態が残らないようにした。
  - `background.js` ではなく `common.js` で行うのは、更新後に必ず新しい版のファイルから読み込まれるのが設定画面とページ側のスクリプトだからである。Chromium で 1.5.0 から更新する場面を再現したところ、バックグラウンドのスクリプトは古い版のまま動き続け、新しいコードが走らなかった。また `background.js` に更新を知らせる `runtime.onInstalled` のリスナーを足すと、Firefox のイベントページがブラウザ起動時に自動で起動しなくなり、アンインストール時のアンケートの登録が動かなくなる（`background.js` 冒頭の注意を参照）。
- `_locales/*/messages.json`（19 言語）にキー `speedupStopThreshold` と `speedupStopThresholdDesc` を追加した。

### 変更

- 「加速するバッファ閾値」の表示名を **「加速を開始するバッファ閾値」** に改め、説明文（`speedupThresholdDesc`）も開始の閾値であることがわかる書き方にした（19 言語）。
- 「バッファ閾値を自動調整する」の説明文（`speedupAutoDesc`）で「オフ」のときに使う設定の名前を、2 つの閾値を指す書き方に改めた（19 言語）。
- **対応サイト以外を開いているときに設定画面を開くと、最後に選択されていたタブが選ばれるようにした。** これまでは、対応サイトのページを最後に表示したサイト（`content.js` が記録していた `ui.seen`）のタブが優先され、設定画面で最後に選んだタブ（`ui.site`）は使われないことが多かった。今開いているのが対応サイトなら、従来どおりそのサイトのタブを選ぶ。
  - `popup.js` に `select()` を設け、タブを押したときに加えて、対応サイトを開いていて自動でそのタブが選ばれたときも「最後に選択されていたタブ」として記録する。画面に選ばれた状態で表示されたタブが、次に対応サイト以外で開いたときのタブになる。値が変わらないときは書き込まない。
  - 使わなくなった `ui.seen` の記録処理（`content.js` の `announce()` と、タブが表に戻ったときの呼び出し）を削除した。対応サイトのページを開くたびに保存領域へ書き込むこともなくなる。保存済みの `ui.seen` は、設定画面が次に `ui` を書き込むときに取り除く。
- **一時停止中のライブ配信では、判断の間隔を 20 ミリ秒から 1 秒に落とすようにした。** これまでは一時停止したまま放置しても 1 秒間に 50 回動き続け、電池を減らしていた。再生を再開すると `play` / `playing` イベントですぐに 20 ミリ秒へ戻る。加速や音量の横取り、統計はそのまま保つ。
- **判断の途中で例外が起きたときの扱いを堅くした**（`inject.js` の `run()`）。これまでは例外を握りつぶすだけだったため、サイト側の変更などで毎回失敗するようになると、最後に適用した速度（1.25 倍など）と音量のダッキングがそのまま残り、残量が尽きても最低速度へ切り替わらなかった。
  - 続けて 5 回（約 0.1 秒、`BAIL_AFTER`）失敗したら、速度と音量をページへ返して状態を通常へ戻す（`bail()`）。1 回ごとに返さないのは、ときどきだけ失敗する場合に「返す → 次の成功で適用し直す」を繰り返して速度が上下しないためである（Chromium で、0.1 秒ごとにだけ失敗させたときは 1.25 倍のまま、毎回失敗させたときは 0.1 秒ほどで 1.00 倍へ戻り、失敗が止むと元に戻ることを確かめた）。
  - 続けて 50 回（約 1 秒、`FAIL_LIMIT`）失敗したら、実行間隔を 1 秒に落とし、1 秒間に 50 回も失敗し続けないようにした。成功すれば元の間隔に戻る。
  - バッジの描画は見た目だけの機能なので、そこで例外が出ても速度の制御を巻き込まないよう、独立して受け止めるようにした。

### 修正

- **手動モードで、加速と最低速度（0.15 倍）を 1 秒ほどの周期で往復し続けることがある不具合を修正した**（1.5.0 以前から）。「加速を開始するバッファ閾値」を最低速度から抜ける線（「最低速度にする閾値」＋ 0.2 秒）以下にしていると、加速してすぐ 0.15 倍へ落ち、抜けた瞬間にまた加速するため、倍率が 1.25 倍と 0.15 倍を行き来し、音量のダッキングも付いたり消えたりしていた。Twitch は「最低速度にする閾値」の既定が 2 秒なので、「開始」を 2 秒前後にするだけで起きた。Chromium の模擬ページ（開始 0.5 秒・最低速度 0.8 秒・残量 1 秒）で 8 秒間に 14 回の切り替えを確かめた。
  - 「バッファ枯渇時に最低速度にする」がオンのときは、手動モードでも、残量が「最低速度にする閾値」より 0.4 秒（`FLOOR_CLEAR`、ヒステリシスの 2 倍）を超えて多くなるまで加速を始めないようにした（`inject.js` の `decide()`）。加速中に「終了」の線まで続ける動きは変えていない。修正後は同じ条件で切り替えが 0 回、残量 3 秒から始めた場合も「加速 → 最低速度 1 回 → 通常」で落ち着いた。
  - 「開始」を 0.4 秒より十分上にしている場合（既定の 10 秒など）は、動きは変わらない。
  - 説明文（`speedupThresholdDesc`、19 言語）にこの条件を書き足した。
- **拡張機能を無効化・削除・更新しても、開いているタブでは再生速度の制御が続く不具合を修正した**（1.5.0 以前から、Chrome）。ページ側の `inject.js` はページ自身のスクリプトとして動くため、本体との接続が切れても、最後に受け取った設定のまま 1.25 倍などで再生し続け、設定画面で全体をオフにしても届かなかった。Chromium で拡張機能を再読み込みすると、3 秒たっても 1.25 倍のままだった。
  - `content.js` が 2 秒ごとに本体との接続を確かめ（`LIVENESS_MS`）、切れていたら `data-slpstrm` 属性へ `{"enabled":false}` を書き込むようにした。`inject.js` はこれを「全体が無効」と受け取り、横取りしていた速度と音量をページへ返して止まる。属性の見張りも外し、古い設定を守り続けないようにした。修正後は再読み込みから 2 秒以内に 1.00 倍へ戻り、バッジも消えることを確かめた。
  - 更新の場合も、開いていたタブでは制御が止まり、ページを再読み込みすると新しい版で動き始める。Chrome は更新後の新しい版を開いているタブへ読み込まないため、ページを再読み込みするまで設定画面の変更がそのタブへ届かない状態が続くよりも、手を引くほうを選んだ。
  - Firefox では、無効化・削除の時点でこのスクリプトごと取り除かれるため、この仕組みは働かない（ページ側の制御は再読み込みまで続く）。
- **ツイキャスで、動画の長さが滑らかに伸びていく配信をライブと判定できないことがある不具合を修正した**（1.5.0 以前から）。長さが「前回の値」より 0.25 秒（`GROWTH`）を超えて伸びたかを見ていたため、`timeupdate` や `progress` のイベントで 0.25 秒以下の間隔で判定が走ると、1 回あたりの伸びがいつまでも 0.25 秒を超えなかった。Chromium の模擬ページ（長さが 1 秒に 1 秒ずつ伸び、`timeupdate` を 0.25 秒ごとに送る）では、6 秒たっても制御が始まらなかった。「最初に観測した長さ」から伸びた量を見るようにし、同じ条件で制御が始まることを確かめた。長さが 0 以下のときは読み込み前とみなし、最初の値にしない。
- **TikTok で、コア数を差し替えた getter の文字列化した姿が本来の getter と違っていた不具合を修正した**（1.5.0）。コメントでは「文字列化した姿（[native code]）を本来の getter のまま保つ」としていたが、Proxy で包んだ関数は Chrome では `function () { [native code] }` になり、本来の `function get hardwareConcurrency() { [native code] }` と食い違っていた（Chromium で確かめた）。ページ側の不正検知はこの文字列をよく見比べるため、`Function.prototype.toString` も Proxy で包み、差し替えた getter と toString 自身についてだけ本来の文字列を返すようにした（`adapters/tiktok.js` の `disguise()`）。ほかの関数の文字列化や、関数でないものを渡したときの例外は本来のまま。ページ側に後から `Reflect` や `WeakMap` を書き換えられても巻き込まれないよう、使う関数は読み込み時に控えておく。

### 移行に関する注意

- **「加速するバッファ閾値」を変えていなかった場合**は、開始 10 秒・終了 9 秒になる。加速をやめるのが従来より 1 秒遅くなり、そのぶん倍率の切り替わりが減る。
- **「加速するバッファ閾値」を変えていた場合**は、値にかかわらず、更新時に「終了」が「開始」と同じ値で保存され、更新前と同じ動きが続く（5 秒にしていれば開始・終了とも 5 秒）。倍率の切り替わりを減らしたい場合は「終了」を下げて幅を持たせること。
- 自動調整が「安定」「標準」「積極的」のときの動きは変わらない。
- **手動モードで「加速を開始するバッファ閾値」を「最低速度にする閾値」+ 0.4 秒以下にしていた場合**（「バッファ枯渇時に最低速度にする」がオンのとき）は、残量がその高さを超えるまで加速しなくなる。これまでは加速と 0.15 倍の往復が起きていた設定である。
- **1.5.0 から更新したときは、開いていたタブの制御は再読み込みまで続く。** 本体との接続が切れたことに気付いて止まる仕組みは、この版の `content.js` から入るためである（1.5.0 の `content.js` には無い）。この版からの次の更新では、開いていたタブの制御は止まる。

### ドキュメント

- `PRIVACY.md` と `docs/privacy-policy.html` の「ローカルストレージに保存するもの」に「設定の形式の版」（`settingsVersion`）を加え、「ポップアップのタブ状態」の説明を「設定画面で最後に選択していたタブ」に改めて、最終更新日を 2026-10-24 にした。
- 取扱説明書（英日）のページ見出しにあるバージョン表記を 1.5.0 から 1.6.0 へ更新した。
- `README.md` / `README.ja.md` と取扱説明書（英日）の設定画面の説明に、対応サイト以外では最後に選択されていたタブが選ばれることを加えた。
- `README.md` / `README.ja.md` と取扱説明書（英日）に、手動モードでも最低速度の閾値 + 0.4 秒を超えるまでは加速を始めないこと、一時停止中は 1 秒ごとの判断になること、拡張機能を更新・無効化した直後は開いていたタブでの制御が止まること（困ったときは「何も起こらない」）を書き足した。
- `README.md` / `README.ja.md` と取扱説明書（英日）の設定一覧表を 2 行に分け、自動調整の段階表の「オフ」の行、ヒステリシスの説明、困ったときは を 2 つの閾値に合わせて書き改めた。設定画面のスクリーンショット（Fig_3 / Fig_5 / Fig_6）は行が 1 つ増えたため、撮り直しが必要である。
- **Chrome ウェブストアと Firefox アドオンの掲載用の説明文を `docs/ChromeWebStore&FirefoxAddonText/` に収めた。** 1 行目がストアの概要（`_locales/` の `appDesc` と同じ文）、2 行目以降が詳細説明で、拡張機能の UI と同じ 19 言語（`ar`・`cs`・`de`・`en`・`es`・`fr`・`hi`・`id`・`ja`・`ko`・`ms`・`pl`・`pt-BR`・`pt-PT`・`ru`・`sk`・`uk`・`zh-CN`・`zh-TW`）を 1 言語 1 ファイルで用意した。ファイル名はストアの言語タグに合わせてハイフン区切りにしている（`_locales/` のフォルダ名はアンダースコア区切り）。これまでストアの管理画面にだけあった文面をリポジトリで管理し、変更を追えるようにするためである。内容は 1.5.0 時点の機能（TikTok LIVE への対応と「Chrome での速度変更を有効にする」を含む）に合わせてある。

## [1.5.0] - 2026-10-23

### 追加

- **TikTok LIVE に対応した。** 4 つ目の対応サイトとして、`www.tiktok.com` の LIVE のページ（`/live`・`/live/…`・`/@ユーザー名/live`）を制御する。アダプター `adapters/tiktok.js` を追加し、`shared/schema.js` の `SITES` と 3 つのマニフェスト（ISOLATED world の対象ホストと、TikTok 専用の MAIN world の項目）に TikTok を加えた。設定画面には TikTok のタブが増える。
  - **Chrome では、TikTok に速度を変えられる再生方式を選ばせる。** TikTok は Chrome 122 以降・CPU 6 コア以上・Windows 10 以降（または Windows 以外）・Edge 以外の環境でだけ、Worker 内で WebCodecs により自前でデコードした映像を `MediaStreamTrackGenerator` で、音声を AudioWorklet 経由で `<video>` に流す方式（WebCodecs 方式）を使う。この `<video>` は MediaStream を映しているだけなので、`playbackRate` は仕様上無視され、`buffered` も空になる。TikTok 内部のプレーヤーにも速度の口（プロキシ経由で Worker へ `up_playbackrate` を送る）はあるが、Worker 側は値を控えるだけで、映像が同期している AudioWorklet の時計は 1 倍のまま進む。それ以外の環境（Firefox・Edge・6 コア未満の Chrome）では MSE 方式（`MSEHandle` / `MSENew`）で再生され、速度を変えられる。そこで `adapters/tiktok.js` は document_start の時点で `Navigator.prototype.hardwareConcurrency` の getter を Proxy で包み、TikTok のページから見えるコア数を最大 4 にする。4 にしたのは、WebCodecs 方式の条件（6 以上）を外しつつ、TikTok が H.265 の配信を選ぶ条件（4 以上）は満たしたままにするためである。いずれも 2026 年 10 月に Chrome 156（8 コア）で確かめた。そのままでは WebCodecs 方式になり、TikTok 内部のプレーヤーの `playbackRate` を 1.5 にしても再生位置は 1.002 倍でしか進まなかった。コア数を 4 に見せると MSE 方式（`srcObject` が `MediaSourceHandle`）に切り替わり、`<video>` に 1.5 を指定すると実際に 1.488 倍で進んでバッファが減った。この変更を組み込んだコードを実際の TikTok LIVE で動かすと、1.25 倍で加速してバッファ（受信済みの末尾との差）を約 3 秒から約 1 秒まで詰め、バッジもコントロールバーの再生／再読み込みボタンの隣に並んだ。
  - **見せかけるのは必要なときだけ。** Chromium 系ブラウザ（UA に `chrome/` を含む）の最上位のページで、実際のコア数が 4 より多く、拡張機能全体と新しい設定 `forceMse` がどちらも有効なときに限る。iframe・Firefox・他のサイト・Worker の中の値には触れない。設定は `inject.js` と同じく `<html>` の `data-slpstrm` 属性を直接読み、`sanitize()` と同じ「厳密に `true` のときだけ有効」の基準で判定する。属性がまだ無いページ読み込みの直後は既定値（有効）として扱う。TikTok が方式を決めるのはプレーヤーの部品を読み込み終えたあとなので、実際にはほぼ必ず設定が届いてから判定される。
  - **getter は新しい関数で置き換えず、本来の getter を Proxy で包む。** 関数の名前（`get hardwareConcurrency`）・引数の数・文字列化した姿（`[native code]`）・誤った `this` で呼んだときの `TypeError` が本来のまま保たれ、`navigator` 自身にも独自のプロパティは生えない。ページ側の不正検知などが書き換えられた関数とみなして、普通の視聴者を誤って疑うことがないようにするためである。
  - TikTok タブにだけ表示される設定 **「Chrome での速度変更を有効にする」**（`forceMse`、**既定は ON**）を追加した。
  - **ライブ判定の条件は 3 つ。** LIVE のページにいること、WebCodecs 方式でない（`srcObject` が `MediaStream` でない）こと、動画の長さが無限（読み込み中で不明な場合を含む）であること。LIVE 以外のページでは `video()` が `null` を返すので、フィードの通常の動画には触らない。
  - **LIVE フィードの切り替わりは再生ソースで知る。** `/live` は URL を変えずに、同じ `<video>` のまま次の配信へ切り替わる。そこで再生ソース（`srcObject` のオブジェクト、無ければ `currentSrc` の文字列）が入れ替わるたびに `media()` の `id` を変え、統計を捨てて学び直す。
  - **遅延は「受信済みの末尾 − 再生位置」とした。** TikTok は配信元からの総遅延を教えてくれないためである。TikTok LIVE には巻き戻し（DVR）が無いので、`atHead` は常に `true` を返す。
  - バッジは、コントロールバー左側の再生／再読み込みボタン（`data-e2e="play-icon"` / `"replay-icon"`）が並ぶ箱に足す。クラス名は自動生成で変わるため、テスト用の `data-e2e` 属性を目印にし、`<video>` から近い祖先の順に探して別のプレーヤーと取り違えないようにした。配信ルームのコントロールバーはマウスを乗せたときだけ表示されるので、バッジも一緒に現れたり隠れたりする。
  - TikTok LIVE には速度変更のメニューが無いため、`respectUserRate` は `false`（Twitch と同じ）。
  - **最低速度にする閾値の TikTok の既定値は 0.5 秒。** TikTok LIVE は HTTP-FLV で、映像が 0.05〜0.2 秒刻みの小さな塊で途切れなく届き（実測）、バッファがほとんど波打たないため、ツイキャス（0.3）と YouTube（0.8）の間にした。同じ理由で `needs()` は統計の窓の下限と同じ 1 秒、`gap` は 0.5 秒にした。
- `_locales/*/messages.json`（19 言語）にキー `forceMse` と `forceMseDesc` を追加した。

### 変更

- ストアの概要（`appDesc`）に TikTok を加えた（19 言語）。132 文字の上限に収めるため、一部の言語では「配信の」「リアルタイムに」にあたる語を省いた。
- 設定画面に TikTok のテーマ色（ライト `#00807a` / ダーク `#00a3a3`）を加えた。ロゴの水色（`#25f4ee`）を基にした青緑である。水色そのままでは ON のスイッチの白いつまみとのコントラスト比が 1.4:1 しかなく、つまみが背景に溶けるため、つまみとの差が 3:1 以上（ライト 4.8:1・ダーク 3.1:1）になる濃さまで落とした。選択中のタブの文字も 4.5:1 以上を保つ。ロゴの赤は YouTube の赤と見分けにくいため使っていない。
- `shared/schema.js` の `recover` の既定値に `tiktok: false` を加えた。`forceMse` は TikTok 以外では既定 OFF で、`heal()` と同じく実装のあるアダプター（`adapters/tiktok.js`）でしか働かない。

### 移行に関する注意

- **ブラウザが新しいサイトへのアクセスの許可を求める。** 対象サイトに `https://www.tiktok.com/*` が加わるためである。Chrome では、許可するまで拡張機能が無効になることがある。
- **既定が ON のため、更新すると Chrome の TikTok で自動的に働きはじめる。** TikTok の再生方式を TikTok 自身に任せたい場合は、ポップアップの **TikTok** タブで「Chrome での速度変更を有効にする」をオフにすること。方式はページを開いたときに決まるため、切り替えはページを再読み込みすると反映される。
- **TikTok のページ全体で、見えるコア数が変わる。** TikTok が方式の判定結果をページの読み込み中ずっと使い続けるため、LIVE のページだけでなく TikTok のページ全体（最上位のページ）で値を差し替える。おすすめフィードなどから LIVE へページを読み込み直さずに移ったときにも、MSE 方式で再生させるためである。コア数を基に TikTok が決めている他の処理（画質の補正など）も変わる可能性がある。

### ドキュメント

- `README.md` / `README.ja.md` の紹介文・主な機能・動作確認・設定一覧表（TikTok の列と「Chrome での速度変更を有効にする」の行）・困ったときは を TikTok に合わせて更新し、Chrome の TikTok LIVE で何をしているかを説明する節を設けた。
- `PRIVACY.md` と `docs/privacy-policy.html` の対象サイト・保存内容の説明に TikTok を加えた。
- 取扱説明書（英日）とトップページの対応サイトの記述、設定一覧表、困ったときは を更新した。設定画面のスクリーンショット（Fig_3 / Fig_5 / Fig_6）はタブが 3 つのままなので、撮り直しが必要である。
- `TIPS.md` に、TikTok が速度を変えられない方式で再生しているときのログ行を加えた。
- 取扱説明書（英日）のページ見出しにあるバージョン表記を 1.4.0 から 1.5.0 へ更新した。

## [1.4.0] - 2026-10-12

### 追加

- 設定画面の表示言語に **10 言語** を加え、19 言語にした。ロシア語（`ru`）・ウクライナ語（`uk`）・ポーランド語（`pl`）・チェコ語（`cs`）・スロバキア語（`sk`）・ポルトガル語（ポルトガル、`pt_PT`）・インドネシア語（`id`）・マレー語（`ms`）・ヒンディー語（`hi`）・アラビア語（`ar`）である。既存の言語と同じく、ブラウザの言語設定に従って自動で選ばれる。ストアの掲載名（`appName`）は 75 文字、概要（`appDesc`）は 132 文字の上限に収めている。
  - **ポルトガル語のフォルダ名は `pt` ではなく `pt_PT` にした。** Chrome の表示言語でポルトガル語は `pt-BR` と `pt-PT` の 2 つしかないため、ポルトガルのユーザーにはどちらの名前でも同じように選ばれる。そのうえで `pt_PT` は Chrome の対応ロケール一覧に載っている名前であり、ストアの掲載言語「ポルトガル語（ポルトガル）」とも 1 対 1 で対応し、既存の `pt_BR` とも対になる。文言はブラジル版の流用ではなく、ポルトガルの綴りと語彙（`direto`・`ecrã`・`leitor`・`predefinição` など）で書いている。
  - 取扱説明書は英語版と日本語版しかないため、追加した 10 言語の `manualUrl` は英語版（`manual.html`）を指す（CONTRIBUTING.md の方針どおり）。
  - 追加した 10 言語では、項目名の単位（`(s)`・`(с)`・`(%)` など）の直前を改行しない空白（U+00A0、ファイル上は `\u00a0`）にし、単位だけが次の行へ送られないようにした。
  - アラビア語では、エラー番号 `#3000` の直前に向きを左から右へ固定する制御文字（U+200E、ファイル上は `\u200e`）を入れた。右から左の文中では `3000#` の順に並んでしまい、Twitch の画面に出る表記と食い違うためである。
- **右から左へ書く言語（アラビア語）の表示に対応した。** 言語ファイルに新しいキー `dir`（`ltr` / `rtl`）を設け、`popup.js` の `translate()` がその値を `<html dir>` へ書き込む。`rtl` のときは設定画面全体が鏡写しになる。ヘッダーとパネル・タブの並び、各行の項目名と入力欄の位置、見出し行の字下げ、注意書きの線と角丸、スイッチのつまみの向き（OFF が右、ON で左）、「?」の吹き出しとスライダーのラベルを出す向きが入れ替わる。
  - ブラウザ標準の `@@bidi_dir` を使わないのは、それが表示している文言ではなく「ブラウザの表示言語」の向きを返すためである。この拡張機能が訳していない言語、たとえばヘブライ語のブラウザでは、文言は英語にフォールバックするのに `@@bidi_dir` は `rtl` になり、英語の画面が鏡写しになってしまう（Chromium で表示言語をヘブライ語にして確かめた）。`dir` キーなら向きは表示中の文言と必ず一致し、開発用の `?locale=` 指定でも正しく切り替わる。
  - `_locales/*/messages.json`（19 言語）の先頭にキー `dir` を追加した。`rtl` はアラビア語だけで、ほかは `ltr`。

### 変更

- `popup.css` の左右の指定を論理プロパティへ置き換えた（`margin-left` → `margin-inline-start`、`padding-left` → `padding-inline-start`、`border-left` → `border-inline-start`、注意書きの角丸は `border-start-end-radius` / `border-end-end-radius`）。左から右へ書く言語では意味が変わらない。Chromium で英語・日本語・ドイツ語の設定画面（YouTube タブ、Twitch タブ、「?」の吹き出しを開いた状態）を変更前と撮り比べ、画素単位で一致することを確かめた。取扱説明書の図版は撮り直していない。
- `popup.js` の「?」の吹き出しとスライダーのラベルを、右から左へ書く言語ではボタンやマウスの左側へ出すようにした（`rtl()` で判定）。左から右へ書く言語での位置は変わらない。

### ドキュメント

- README.md / README.ja.md の主な機能とファイル構成、取扱説明書（英日）の動作環境の表、`docs/index.html` の機能紹介を 19 言語へ改めた。
- CONTRIBUTING.md（英日）の翻訳の節に、`dir` キーの説明と、`popup.css` では左右を論理プロパティで書くことを加えた。「9 言語」の記述は 19 言語へ改めた。
- 取扱説明書（英日）のページ見出しにあるバージョン表記を 1.3.2 から 1.4.0 へ更新した。
- `popup.html` / `popup.css` / `adapters/twitch.js` の注釈にあった「9 言語」を改めた。`twitch.js` のエラー番号の判定は、言語の数ではなく「表示言語に左右されない」という書き方にした。

## [1.3.2] - 2026-10-09

### 変更

- 対応ブラウザの下限を **Chrome 148** へ引き上げた（`minimum_chrome_version`）。拡張機能の API を、最新の Chrome と Firefox が共通で提供する `browser` 名前空間だけで呼ぶようにしたためである。Firefox の下限（140.0、Android 版は 142.0）は変えていない。Chrome も Firefox も自動更新で最新版へ上がるため、対応ブラウザ要件の引き上げはメジャー更新として扱わないことにした（末尾の「メンテナ向けメモ」の規則もあわせて改めた）。
- `manifest.json` を Chrome と Firefox のどちらにもそのまま読み込める形にした。`background` に `service_worker` と `scripts` を併記し（Chrome 121 以降は `scripts` を、Firefox 121 以降は `service_worker` を無視する）、`browser_specific_settings` を加えた（Chrome は警告なしで無視する）。従来の `manifest.json` は Chrome 用と同一だったため、CONTRIBUTING.md の手順どおり Firefox に読み込むとバックグラウンドスクリプトが起動せず、addons-linter でもエラーになっていた。ストア提出用の `manifest-chrome.json` / `manifest-firefox.json` は従来どおり残している。
- **制御中の負荷を約 3 分の 1 に減らした。** Chromium で模擬の YouTube ページを使い、自動調整「安定」（谷の窓 60 秒）で加速を続けた状態を測ると、ページのスクリプト実行時間は毎秒 16.9〜18.0 ミリ秒から 5.5〜5.6 ミリ秒へ、タスク時間は 21.9〜22.9 ミリ秒から 9.9〜10.0 ミリ秒へ、JS ヒープの使用量は 2.8〜3.2 MB から 1.4〜1.9 MB へ減り、ゴミ集め（GC）に使う時間は約 92% 減った。**制御の判断は変えていない**（下の「内部」の検証を参照）。主な内訳は次のとおり。
  - 統計（`Auto` / `Gain` / `Noise`）を、毎回すべてのサンプルを足し直す方式から、足し引きだけで持ち回る方式へ変えた。従来は窓が 60 秒ぶん（約 3,000 個）埋まると、統計の計算だけで毎秒 9 ミリ秒前後を使っていた。
  - サイトへの問い合わせ（`adapter.media()` / `adapter.status()`）を 0.1 秒ごとに間引いた。YouTube の `getVideoData()` と `getStatsForNerds()` は、それぞれ毎秒約 54 回から約 9 回になった。実際の YouTube ではどちらも組み立ての重い API なので、模擬ページでの測定以上に効く。動画の読み込み開始や再生開始のイベントが届いたとき、`<video>` が入れ替わったとき、プレーヤーの復帰処理をしたときは、間隔を待たずに問い合わせ直す。
  - 20 ミリ秒ごとのタイマーで動いていて、タブも表示されている間は、`timeupdate` などの動画のイベントによる割り込みの判断を省くようにした。次のタイマーが 20 ミリ秒以内に来るためである。タイマーが間引かれる裏タブや待機中は、従来どおりイベントで判断する。
- MAIN world へ読み込むスクリプトを、サイトごとに分けた。従来はどのサイトにも 3 サイトぶんのアダプターを読み込んでいたが、各サイトには自分のアダプターだけを読み込む（YouTube のページなら `shared/util.js`・`adapters/youtube.js`・`inject.js` の 3 つ）。ページを開くたびの読み込みと、使わない関数の分のメモリが減る。マニフェストは 3 つとも同じ形に変えている。
- デバッグログの `lat=` の標本数（`n=`）が、5 秒窓でおよそ 250 から 50 になった。遅延の問い合わせを 0.1 秒ごとにしたためで、`jump=` は 0.1 秒間隔で続けて取った値どうしの差の最大になる。`TIPS.md` の例と説明をあわせて更新した。
- `window.__slipstreamliveDebug = true` を実行してから最初のログ行が出るまで、最大 1 秒かかるようになった。デバッグの印（ページ側の変数）を読むのを、ログを出す時刻が来たときだけにしたためである。出力の内容と書式は変えていない。

### 修正

- Firefox が拡張機能の更新時などに MAIN world のスクリプトを開いているタブへもう一度読み込むと、受け渡し用のグローバル変数 `__slipstreamliveUtil` / `__slipstreamliveSites` がページに残り続ける問題を修正。`inject.js` が二重読み込みの判定より前にこれらを受け取って削除するようにした。
- `inject.js` の設定の最終検査（`sanitize()`）が、数値の項目を `Number()` で変換してから判定していたため、`null`・空文字・`false`・`[]` がすべて 0 として通っていた問題を修正。たとえば `duckVolume` が `null` だと下限モード中に完全に消音され、「異常時は効果なしの値へ倒す」という `GUARD_NUMBERS` の方針が守られていなかった。本物の数値だけを採用する。
- YouTube で、プレーヤー応答の `videoDetails.isLiveContent` が欠けているとすべてのライブ配信をプレミア公開と判定し、既定の設定（プレミア公開は制御しない）では一切制御しなくなる問題を修正。明示的に `false` のときだけプレミア公開とみなす。
- YouTube で、動画の切り替え直後にプレーヤー応答が前の動画のまま残っている間、`getPlayerResponse()` を制御ループのたびに（毎秒約 50 回）呼び続けていた問題を修正。問い合わせ直しを 250 ミリ秒間隔に間引いた。
- 設定画面を開いた直後、保存済みの設定を読み込み終わる前にスイッチを操作すると、空の設定を土台にして保存し、他のサイトの設定まで消してしまう問題を修正。読み込みが終わるまで画面を `inert` にして操作を受け付けない。
- 設定画面をタブで開いたままにしていると、その間に `content.js` が記録した「最後に見ていたサイト」（`ui.seen`）を、タブの切り替え時に古い値で上書きしていた問題を修正。設定画面が `ui` の変更も追いかける。
- 保存領域の `settings` や各サイトの区画がオブジェクト以外（文字列や配列）に壊れていると、設定画面で 1 項目変えただけで `{ "0": "g", "1": "a", … }` のようなゴミのキーが保存される問題を修正。`store.get()` と `save()` がオブジェクト以外を空として扱う。
- 数値入力欄に値を打ち、保存待ち（400 ミリ秒）の間に設定画面を閉じると、入力した値が失われる問題を修正。画面が閉じられる直前（`pagehide`）と裏に回ったときに、保存待ちの値をその場で保存する。
- 自動調整スライダーをキーボードで操作すると、目盛りのラベルが最後のマウス位置（未記録なら画面左上の隅）に表示される問題を修正。マウスがスライダーの上に無いときは、スライダーのすぐ下に表示する。
- ページが `<html>` 要素を差し替えると、設定の受け渡し（`data-slpstrm` 属性）と見張りが古い要素に取り残され、次に設定を変えるまで制御が止まる問題を修正。`content.js` と `inject.js` が `document` 直下の変化も見張り、新しい `<html>` へ書き込み直して見張りを付け替える。
- 設定キーの存在確認が `KEYS[key]` だけだったため、`toString` などの全オブジェクト共通の名前を「定義あり」と誤認して例外になり得た問題を修正（`Object.hasOwn` で確認する）。
- Firefox かどうかの判定（Twitch の「最低速度にする閾値」の既定値に使う）を、User-Agent 文字列から拡張機能自身の URL の形式（`moz-extension:`）へ変更した。User-Agent はブラウザの設定や偽装用の拡張機能で書き換えられることがあり、その場合に誤った既定値を使っていた。
- 設定画面のアイコンのリンクに名前（`alt`）が無く、スクリーンリーダーで何のリンクか分からなかった問題を修正。
- `docs/index.html` のフッターの対応環境が「Firefox 128.0+」のままだったのを、実際の下限（140.0）にそろえた。

### 削除

- 拡張機能の API を `globalThis.browser ?? globalThis.chrome` で選んでいた切り替えを削除した（Chrome 147 以前向けの処理）。`background.js` と `common.js` は `browser` だけを使う。
- `<html>` 要素がまだ無い時点で動いた場合の待ち合わせ（`content.js` の `readystatechange`、`inject.js` の `DOMContentLoaded`）を削除し、上記の `<html>` の差し替えにも対応する見張りへ置き換えた。

### 内部

- `inject.js` の `tick()` にあった `bail`（加速中に余裕を割り込んだら即座に加速をやめる、という分岐）を削除した。加速をやめる方向の切り替えは `settle()` がもともと即座に行うため、効果の無い分岐だった。挙動は変わらない。
- `inject.js` の `live`（`stalled()` のログに使う）が、プレミア公開を対象外として休止した場合にも `true` のまま残っていたのを、「制御の対象か」を表す値に改めた。
- `Noise` の内部変数 `jump` を `swing` へ改名した。外側の関数 `jump()` と同じ名前で紛らわしかったため。デバッグログの `jump=` の表示は変わらない。
- `background.js` に、イベントリスナーを登録していない理由を注釈として残した。Firefox はアンインストール時の URL をメモリ上にしか持たず、リスナーが 1 つも無いイベントページだけがブラウザ起動時に自動で起動される。`runtime.onStartup` を伴わずにリスナーを足すと、2 回目以降の起動ではアンケートが開かなくなる。
- `shared/util.js` の `series()` を、`Float64Array` を輪のように使い回すリングバッファへ作り替えた。サンプルごとに `{ at, value }` のオブジェクトを作らず、先頭を捨てるときに配列を詰め直す（`splice`）こともない。合計と 2 乗の合計を足し引きで持ち回り、平均・標準偏差・合計はデータ量によらず一定の時間で求まる。丸め誤差を抑えるため、値から基準値を引いてから足し合わせ、1,024 回の追加・削除ごとに基準値を取り直して合計を計算し直す。旧実装と乱数で 342,710 回突き合わせ、差は平均で 5×10⁻¹¹ 以下（値はおよそ 12,000 まで）、標準偏差で 2×10⁻¹³ 以下だった。窓の中に有限でない値があれば結果を NaN にする扱いも旧実装と同じにしている。
  - 使い方が変わった。`first()` / `last()` / `stats()` の代わりに `firstAt()` / `firstValue()` / `lastAt()` / `lastValue()` / `size` / `sum()` / `mean()` / `sd()` を使う。`clear(true)` で確保した配列も手放す。
- 1 回の `tick()` で作るオブジェクトを減らした。`buffer()`・`tuning()`・`adapter.media()`・`adapter.status()`・`tracker().read()` は結果の入れ物を使い回し、`Auto` は統計の結果をオブジェクトに詰めず変数へ直接書き込む。`decide()` は判断のたびにクロージャを作るのをやめた。
- `tuning()` は、設定かサイトの必要量（`Auto.needs`）が変わったときだけ計算し直す。
- 設定の属性（`data-slpstrm`）は、`MutationObserver` が変化を知らせたときだけ読み直す。従来は毎回の `tick()` で属性を読んで比べていた。
- バッジの要素は、初めて表示するときに作るようにした。描画は文字・表示／非表示・色を別々に見て、変わったものだけを書き換える。文字は要素の中のテキストノードの `data` を書き換えて更新する（`textContent` への代入はそのたびにノードを作り直すため）。
- 待機に入るとき（ライブ以外を再生し始めたときなど）は、統計用に確保したメモリを手放す。
- `videoWatcher()` は、つかんでいる `<video>` がページにあって外枠の中にある間は、0.5 秒ごとにだけ探し直す。外枠が見つからない間の探索も 1 秒ごとに間引いた。
- YouTube アダプターは `#movie_player` を `getElementById` で引く。各アダプターのセレクター候補は定数にまとめた。
- `tick()` から `<video>` の乗り換え（`adopt()`）とメディア情報の問い合わせ（`syncMedia()`）を切り出し、流れを読みやすくした。
- `shared/schema.js` は対応サイトと設定キーの一覧を 1 度だけ作る。
- `popup.js` は起動時の 3 つの問い合わせ（画面の状態・設定・アクティブなタブ）を同時に出し、待っている間に画面を組み立てる。Chromium で設定画面を開いてから操作できるようになるまでの時間（各 25 回の中央値）は、約 78〜80 ミリ秒から約 58〜62 ミリ秒になった。
- GitHub Pages（`docs/`）の HTML / CSS と、`.github/` の YAML（Issue テンプレート・Dependabot・ワークフロー）のインデントを、ほかのファイルと同じスペース 4 つにそろえた。表示や動作は変わらない。YAML は PyYAML・js-yaml・yaml の 3 つのパーサーで読み比べ、読み取られる内容が同じであることを確かめている。
- 検証：jsdom 上で `inject.js` を動かす差分シミュレーション（模擬のライブ配信、11 シナリオ × 600 秒、設定変更・配信の切り替え・待機・無効化を含む時系列シナリオ 1 本）で、旧版と新版の再生速度と音量が全 tick（各約 30,000 回）で一致することを確かめた。問い合わせの間引きを外した場合と、実際の間引き（0.1 秒）の場合の両方で一致している。加速の空回り判定（`FUTILE`）と復帰（`re-armed`）が起きるシナリオも含む。同じシミュレーションで、1 回の `tick()` にかかる時間は 32〜69 マイクロ秒から 12〜14 マイクロ秒になった。

### ドキュメント

- 取扱説明書（英日）のページ見出しにあるバージョン表記を 1.3.1 から 1.3.2 へ更新した。
- `README.md` / `README.ja.md` の対応環境、`CONTRIBUTING.md` の前提、`docs/index.html` のフッターを Chrome 148 以降へ改めた。`CONTRIBUTING.md` には、拡張機能の API を `browser.*` で呼ぶことと、マニフェストを変えるときは 3 つすべてを直すことを書き足した。
- `README.md` / `README.ja.md` のファイル構成に `manifest-chrome.json` / `manifest-firefox.json` を加え、`manifest.json` が Chrome と Firefox で共通の、開発時に読み込むマニフェストであることを書いた。`common.js` の説明も、実際の役割（storage API のラッパーとログ出力）に合わせた。
- 対応サイトの追加手順（`README.md` / `README.ja.md` / `CONTRIBUTING.md`）を、サイトごとに MAIN world の項目を設ける形に改め、`media()` / `status()` は毎回同じ結果オブジェクトを書き換えて返してよいことを書き足した。

## [1.3.1] - 2026-09-28

### 修正

- 設定画面で、行の文字をクリックしてもスイッチが切り替わらず、「?」の説明が開いてしまう不具合を修正。各行の `<label>` の中で「?」ボタンが入力欄より前にあるため、HTML の仕様上ボタンがラベルの操作対象になっていた。`popup.js` が `data-key` から `id` / `for` を割り当て、行と入力欄を明示的に結び付けるようにした。
- 設定画面で、「?」をもう一度押しても説明の吹き出しが閉じない不具合を修正。外側クリックによる自動クローズ（ライトディスミス）で閉じた直後に、`togglePopover()` が開き直していた。「?」ボタンを吹き出しの呼び出し元（`popoverTargetElement`）として登録し、開閉と位置合わせは `click` の中でまとめて行う。
- 設定画面で、無効な行の「?」がキーボード操作（Tab → Enter）では開けてしまう不具合を修正。行を無効にするとき、入力欄と同時にボタンも `disabled` にする。
- YouTube で、動画の切り替え直後にプレーヤーの応答（`getPlayerResponse()`）が前の動画のまま残っていると、前の動画のプレミア判定と遅延モードを新しい動画のものとして覚えてしまう問題を修正。プレミア公開の直後に見た本物のライブ配信を「プレミア」と取り違え、その配信のあいだ制御しなくなることがあった。`videoDetails.videoId` が現在の動画と一致する応答だけを採用し、確認できるまでは前の動画の判定を使わない。
- プレーヤー左上の代替表示枠（shelf）を片付けるとき、一時的に書き換えた `position` を空文字で消していたため、元から `style="position: static"` を持つ要素ではページ側の CSS が表に出てレイアウトが崩れる問題を修正。書き換える前のインライン指定を控えて戻す。
- 開発用の `popup.html?locale=zh_TW` などで、`<html lang>` にアンダースコア区切りの不正な言語タグが入り、漢字の字形選択を誤る問題を修正。ハイフン区切り（`zh-TW`）へ直して設定する。

### 内部

- 旧ブラウザ向けの分岐を削除した。`adapters/twitcasting.js` の `typeof MediaStream` 確認と、`inject.js` の `hijack()` にあった「プロトタイプにアクセサが無い環境」向けのダミー実装である。いずれも最新の Chrome / Firefox では常に存在する。
- `common.js` の `msg()` を、唯一の利用者である `popup.js` の `t()` へ統合した。外から使われていなかった `store.alive` の公開もやめた（`alive()` 自体は内部で引き続き使う）。
- `shared/util.js` の `series()` に、そこからしか使われていなかった `stats()` と `sliceWindow()` を取り込んだ。計算結果は変わらない（旧実装と 12 万回突き合わせて一致を確認）。
- YouTube アダプターの `getPlayerResponse()` の問い合わせを、プレミア判定と遅延モードの取得で共有し、動画ごとに 1 回へまとめた。従来は応答に遅延モードが含まれない場合、`needs()` のたびに問い合わせ直していた。
- `pick()` の呼び出し側に残っていた `?? document` を削除した（`pick()` 自身が `null` を `document` として扱う）。
- 注釈の誤りを修正。`tracker()` を「DVR 視聴中の加速を止めるため」と説明していたが、実際には遅延バッジを `(DVR)` と表示するための判定で、制御には使っていない。巻き戻した後の追っかけ再生でも加速するのは 1.1.0 からの仕様である。あわせて `inject.js` の `GUARD_NUMBERS` に、異常時の代替値が「効果なし」の値になっている理由を書き足した。
- デバッグ機能（`window.__slipstreamliveDebug`、`report()`、`log`）は変更していない。

### ドキュメント

- 取扱説明書（英日）のページ見出しにあるバージョン表記を 1.3.0 から 1.3.1 へ更新した。

## [1.3.0] - 2026-09-03

### 追加

- **Twitch** のサイト別設定に **「プレイヤーのエラーから自動復帰する」**（`recover`）を追加した。**既定は ON** である。Twitch のプレイヤーが「エラー #3000」のような番号付きのエラーで停止したとき、Twitch 自身が表示する再読み込みボタンを代わりに押して再生を復帰させる。実測では 1 秒未満で映像が戻る。ページを再読み込みしないため、チャットの流れも視聴していた位置も失われない。
  - **検知にはゲートに出る番号を使う。** このエラーで止まったとき `<video>` は `error` が立つのではなく中身を空にされる（`readyState` も `networkState` も 0 になる）ため、`MediaError` では検知できない。画面に出る `#3000` のような 4 桁の番号を正規表現 `/#\s*\d{4}/` で拾う。番号は言語によらず同じなので、この判定は 9 言語すべてで働く。同じ覆い（`.content-overlay-gate`）は年齢確認やサブスク限定の告知にも使われるが、そちらには番号が入らないため誤検知しない。広告再生中も対象外としている。
  - **復帰は 3 段階。** 1〜3 回目はゲート内のボタンを押す。ボタンの文言は言語ごとに変わるため、「ゲートの中の `button`」という構造で拾っている。4 回目は React 側の `setSrc({ isNewMediaPlayerInstance: false })` を呼んでソースを張り直させる。このコンポーネントはプレーヤー要素のはるか上流（実測で 12,500 ノード先）にあるため、`#root` の `__reactContainer$` からツリー全体を辿って探す。それでも直らなければ打ち切る。
  - **すぐには手を出さない。** 異常を見つけてから 1.2 秒待ち、以降は 4 秒・10 秒・25 秒と間隔を広げながら試す。Twitch 自身が立ち直ることがあり、そこへ割り込むと互いの復帰処理がぶつかるためである。上限は 4 回。配信終了など直りようのない相手へ延々と挑み続けることを防ぐ。
  - **試行回数は正常再生でのみ忘れる。** 復帰に成功すると `<video>` が入れ替わって `forget()` が呼ばれるが、そこで回数を 0 に戻すと「復帰する → また落ちる」を無限に繰り返せてしまう。`readyState >= 3` の再生が 5 秒続いたときにだけ回数を捨てる。
  - **見張りはライブ判定より前に置いた。** プレーヤーが落ちると `duration` も LIVE 表示も崩れてライブと判定できなくなるため、判定の後ろに置くと休止へ抜けて復帰処理まで届かない。あわせて、復帰を試みた時点で再生速度と音量の横取りを解除し、学習内容も捨てる。0.15 倍速と音量ダッキングを掛けたまま新しいストリームを掴まないためである。
  - 異常の確認は 500 ミリ秒周期に間引いている。制御ループは 20 ミリ秒ごとに走るが、DOM をそこまで頻繁に探す必要はない。
  - 効くのは Twitch だけなので、ポップアップでも Twitch タブでしか行を出さない。`heal()` はこのアダプターにだけある任意のメソッドで、`inject.js` は持たないサイトでは呼ばない。
- `_locales/*/messages.json`（9 言語）にキー `recover` と `recoverDesc` を追加。

### 移行に関する注意

- **既定が ON のため、更新すると Twitch で自動的に働きはじめる。** 手を出してほしくない場合は、ポップアップの **Twitch** タブで「プレイヤーのエラーから自動復帰する」をオフにすること。
- **この設定はサイト別に保存される。** 「リセット · Twitch」で戻る対象であり、「リセット · 全サイト共通」では変化しない。
- **エラーそのものが減るわけではない。** 出たものを速やかに片づける機能であり、`#3000` の発生頻度には影響しない。広告ブロッカーが映像ストリームを差し替える構成では発生しやすくなることが知られているため、頻度が気になる場合はそちらを一度切って比べること。

### ドキュメント

- `README.md` / `README.ja.md`、取扱説明書（英日）の設定一覧表に「プレイヤーのエラーから自動復帰する」の行を追加した。
- `README.md` / `README.ja.md` の主な機能に、Twitch のエラーからの復帰を追加した。あわせて本文へ、なぜページの再読み込みを避けるのかを説明する節を設けた。
- トラブルシューティングの「Twitch の映像だけエラーで止まる」を、まずこの設定を確認する案内から始まる形へ書き換えた（README 英日・取扱説明書 英日）。
- 取扱説明書（英日）のページ見出しにあるバージョン表記を 1.2.0 から 1.3.0 へ更新し、Twitch タブの説明を新しい行を含む内容へ差し替えた。
- `floorThresholdNote_twitch`（Twitch の既定閾値が大きい理由の注釈）は変更していない。既定値の根拠を説明する文であり、新設定の説明は同じパネルの隣の行が持つため、書き換えると同じことを二度言うことになる。

### 内部

挙動は変えていない、読みやすさのための整理。

- **ソースコード全体の注釈を、初心者向けに全面的に書き直した。** 従来の注釈は前提知識を備えた読み手を想定した書き方だったため、いったんすべて取り除いたうえで書き起こしている。対象は JavaScript 10 ファイル（`background.js` / `common.js` / `content.js` / `inject.js` / `popup.js` / `shared/schema.js` / `shared/util.js` / `adapters/youtube.js` / `adapters/twitch.js` / `adapters/twitcasting.js`）と `popup.html` / `popup.css` の計 12 ファイル。注釈を除いたコード 1,953 行に対し、注釈込みで 4,730 行になった。**実行される内容は 1 文字も変えていない。**
  - 各ファイルの冒頭に概要ブロックを置き、「何をするファイルか」「どこで読み込まれるか」「他のファイルとどう連携するか」を先に示す構成にした。とりわけ `content.js` と `inject.js` は、隔離ワールドとメインワールドの分離という前提を知らないと 1 行目から意図が取れないため、その説明から入る。
  - 関数には JSDoc 形式（`@param` / `@returns`）で注釈を付け、主要な状態変数には `@type` を添えた。
  - 初学者がつまずきやすい構文には、その場で短い解説を添えた。IIFE、`??` / `??=` / `||=`、分割代入、スプレッド構文、計算されたプロパティ名（`{ [key]: value }`）、クロージャなど。
  - **「何をしているか」より「なぜそう書くのか」を優先した。** 意図が読み取りにくく、知らずに触ると壊れる箇所を重点的に説明している。
    - `hijack()` の getter / setter 差し替え — ページ側へ「見せる値」と実際に効かせる値を分ける必要がある理由、`configurable: true` が解除に必須である点。
    - `Auto` の `drift` 補正 — 自分の加速による消費を差し引かないと、加速するほど加速しづらくなる矛盾が生じること。
    - `Auto` の谷推定 — 残量がのこぎり波である以上、瞬間値では山を見て加速し谷で落ちること。係数 `Math.sqrt(3)` の由来も添えた。
    - `Gain` の空回り判定 — `!(want >= MIN_ASKED)` という否定形が、`NaN` を安全側へ倒すための書き方であること。
    - `HYSTERESIS` と `settle()` — 差を設けないとしきい値付近で状態が高速に往復すること、加速開始だけ様子見を入れ、安全側の遷移は即座に行う非対称性。
    - `twitcasting.js` の `if (!(now <= span))` — `if (now > span)` ではなく否定形にしてある理由（`span` が `NaN` の初回もこの条件で代入されること）。
    - `twitch.js` の React ツリー探索 — 先祖方向 30 階層・子孫方向 3000 ノードという上限が、巨大なツリーでページを固まらせないための予算であること。
  - `popup.html` は、`data-*` 属性が設定項目の配線図そのものになっている設計を冒頭にまとめ、属性ごとの役割を一覧にした。行を 1 つ足すだけで設定項目が増える仕組みが、コードを読まずに把握できる。
  - `popup.css` は、カスタムプロパティによる配色の一元管理、`light-dark()` と `color-mix()` の役割、`--ui-accent` を `#site` で上書きするだけでパネル内の色が一斉に変わる仕掛けを説明した。画像を使わずに描いているスイッチ（`radial-gradient` のつまみ）と段階スライダー（`repeating-linear-gradient` の目盛り）は、計算式の意味まで分解した。`--steps` を変えるだけで目盛りの数が変わることも明記している。
  - デバッグログ `report()` の項目名は、`TIPS.md` の解説表と用語をそろえた。
  - 1.2.0 で整理した内容とも突き合わせている。`tuning()` の `@returns` は実際の返り値どおり `{ auto, troughK, troughMs, margin, ample }` ちょうどを記載し、`series()` の注釈には削除済みの `size` を書き戻していない。
- コメント追加にあたり、コードが変わっていないことを機械的に検証した。
  - JavaScript は acorn でトークン列を取り出し、元ファイルと 1 トークンずつ突き合わせた（`inject.js` なら 5,535 トークンが同一）。あわせて全ファイルの構文検査も通している。
  - `popup.html` / `popup.css` はコメントを除去したうえで行単位の完全一致を確認し、さらに `popup.html` は解析して要素・属性・テキストの並び 198 ノードが一致することを確かめた。

## [1.2.0] - 2026-08-18

### 追加

- 「バッファ閾値を自動調整する」に **「安定」** を追加し、「オフ／安定／標準／積極的」の 4 段階にした。谷を貯める長期窓 60 秒・安全余裕係数 10 で、谷が長時間そろって高いときにしか加速しない最も慎重な段階である。回線が不安定で最低速度（0.15x）へ落ちる頻度が高い環境向けで、加速の機会は減る代わりに落ちにくくなる。
  - 窓の長さと安全余裕係数を同じ向きへ動かしているのは意図的である。窓が長いほど谷の履歴はそろいにくく、係数が大きいほど残ったばらつきが強く効くため、片方だけ動かしても段階ごとの性格の差がはっきり出ない。
  - **音楽ライブ向けの段階でもある。** 演奏の配信では再生速度の変化がそのまま耳に届く。ブラウザは音の高さを保つがテンポは変わり、0.15x まで落ちれば音は完全に崩れる。「安定」は倍率が動く回数そのものを減らし、緊急ブレーキも掛かりにくくするため、遅延を詰めることより音の連続性を優先したい場面に合う。この位置づけは UI の説明文（9 言語）と README・取扱説明書にも記載した。
- `_locales/*/messages.json`（9 言語）にキー `speedupAutoStable` を追加。あわせて `speedupAutoDesc` を 4 段階の説明へ書き換えた。
- **YouTube** のサイト別設定に **「プレミア公開も制御する」**（`premiere`）を追加した。**既定は OFF** で、プレミア公開には手を出さない。OFF のあいだはプレイヤーが再生中でも `tick()` が休止へ移り、再生速度・音量・バッジのいずれにも触れない。ON にすると通常のライブ配信とまったく同じに扱う。
  - プレミア公開は「あらかじめ用意した録画を、決まった時刻からライブとして流す」機能である。再生中は `getVideoData().isLive` が `true` になり、本物のライブ配信と区別が付かないため、1.1.3 までは常に制御対象だった。
  - 既定を OFF にしたのは、プレミア公開が「みんなで同じ瞬間を見る」ことを目的とした配信形態だからである。素材が録画である以上、追いつくことは配信の最先端へ近づくことではなく、他の視聴者やチャットより先を見ることを意味する。ライブ配信で遅延を詰めるのとは意味が違うため、既定では手を出さず、望む人だけが ON にする形にした。
  - 判定には `getPlayerResponse().videoDetails.isLiveContent`（素材そのものがライブとして作られたか）を使う。本物のライブ配信は `isLive` / `isLiveContent` ともに `true`、プレミア公開は `isLive` だけが `true` になる。この呼び出しは重いため、`latencyClass` と同じく動画 ID を鍵にして 1 度だけ問い合わせる。
  - 見張りは 1 秒周期で動き続けるため、プレミア公開が終わって通常の配信へ変わったときや、設定を切り替えたときには自動的に制御が戻る。
  - 効くのは YouTube だけなので、ポップアップでも YouTube タブでしか行を出さない。Twitch とツイキャスのアダプタは `media()` で `premiere` を返さず、`inject.js` 側は未定義を「プレミア公開ではない」と解釈する。
- `_locales/*/messages.json`（9 言語）にキー `premiere` と `premiereDesc` を追加。

### 変更

- `data-site` 属性を、注釈（`.note`）だけでなく `#scopes` 配下の任意の要素へ効かせるようにした（`popup.js` の `render()`）。そのサイトにしか無い設定のグループを丸ごと出し分けるために使う。現状の利用者はプレミア公開の行だけである。
- `AUTO_TUNING` の段階表を 4 行へ拡張し、各段階の値を次のとおりに変更した。段階の番号が 1 つずつ繰り下がるため、`speedupAuto` の範囲も `0〜2` から `0〜3` になり、既定値は `2`（標準）になった。

    | 段階 | 名称 | `troughMs` | `troughK` | `troughMargin` |
    | :--- | :--- | ---: | ---: | ---: |
    | 0 | 自動調整なし | 60000 | 10 | 1.0 |
    | 1 | 安定 | 60000 | 10 | 1.0 |
    | 2 | 標準（既定値） | 30000 | 5 | 0.3 |
    | 3 | 積極的 | 5000 | 3 | 0.1 |

  - 段階 0（手動しきい値）の値は制御に影響しない。表の欠けを避けて参照を単純に保つため、従来どおり隣の段階と同じ値を並べている。
  - 「標準」「積極的」の値そのものは 1.1.3 から変えていない。挙動が変わるのは新設の「安定」だけである。
- 段階スライダーの目盛りを 3 から 4 へ（`popup.css` の `--steps`）。

### 内部

挙動は変えていない、読みやすさのための整理。

- `tuning()` が `AUTO_TUNING` の該当行を分割代入で受け取るようにした。従来はスプレッドで返り値へ丸ごと展開しており、どこからも読まれない `troughMargin` が結果に混ざって JSDoc の `@returns` と食い違っていた。返る形が `{ auto, troughK, troughMs, margin, ample }` ちょうどになり、`troughMargin` は `margin` を組み立てる場所だけで使われる。
- デバッグログの `report()` に書式ヘルパー `cnt`（標本数の右寄せ）と `sec`（ミリ秒→秒）を追加し、同じ式の繰り返しを 6 か所減らした。出力文字列は 1 文字も変わらない。
- `shared/util.js` の `series()` から、どこからも使われていない `size` アクセサを削除した。
- `KEYS` のサイト別既定値に `all()` ヘルパーを導入した。サイト別 9 項目のうち 8 項目は 3 サイトとも同じ値を並べていただけなので、`def: all(1.25)` のように 1 か所へまとめた。値を鍵ごとに書き分ける必要があるのは `floorThreshold` だけであり、そこだけが明示的な表として残ることで違いが目立つようになる。`all()` は `SITES` から鍵を起こすので、対応サイトを増やしたときの既定値の書き足しも不要になった（この都合で `SITES` の定義を `KEYS` より前へ移した）。
- `popup.js` で `data-site` を持つ要素の一覧を、`rows` / `inputs` と同じく起動時に 1 度だけ集めるようにした。従来は `render()` のたびに DOM を走査していた。
- `popup.css` の段階スライダーで、溝の描画を `--track` へ寄せた。`::-webkit-slider-runnable-track` と `::-moz-range-track` は規則を分けて書く必要があるが、値まで二重に持つ必要は無い（`--line` / `--steps` と同じく、カスタムプロパティはこれらの擬似要素へ継承される）。

### 移行に関する注意

- **設定値の意味が繰り下がる。** 保存されている `speedupAuto` の数値はそのまま引き継がれるため、1.1.3 以前に「標準」（保存値 `1`）を使っていた場合、更新後は同じ `1` が **「安定」** として解釈される。「積極的」（保存値 `2`）だった場合は **「標準」** になる。いずれも従来より安全側（加速しにくい方向）へ倒れるだけで、映像が止まりやすくなることはない。元の性格に戻したい場合は、ポップアップでスライダーを 1 つ右へ動かすこと。
- 新規インストールと「リセット」実行時は「標準」が選ばれる。1.1.3 以前の既定値と同じ制御パラメータである。
- **プレミア公開の設定はサイト別に保存される。** 全サイト共通ではなくサイトごとの区画へ入るため、「リセット · YouTube」で戻る対象であり、「リセット · 全サイト共通」では変化しない。
- **プレミア公開が既定で制御対象から外れる。** 1.1.3 までは YouTube のプレミア公開もライブ配信として制御していたが、1.2.0 からは新設の「YouTube のプレミア公開も制御する」が OFF のため、何もしなくなる。従来どおりの挙動を望む場合は、ポップアップの**全サイト共通**パネルでこの設定を ON にすること。

### ドキュメント

- `CONTRIBUTING.md` の「まとめて直すべき箇所」で、設定項目を足すときに触る必要のあるファイルとして `popup.html`（行の記述）と `inject.js`（`GUARD_SWITCHES` / `GUARD_NUMBERS`）が漏れていたので加えた。実際にこの版で 2 つ設定を追加したときに必要だったものである。
- サイト追加の手順（`README.md` / `README.ja.md` / `CONTRIBUTING.md`）に、`all()` により既定値の書き足しが `floorThreshold` だけで済むことを追記した。
- `README.md` / `README.ja.md`、取扱説明書（英日）の設定表・段階表・数式節・トラブルシューティングを 4 段階へ更新した。
- トラブルシューティングの「まったく加速しない」「最低速度に入る頻度が高い」を、段階を 1 つずつ動かして調整する案内へ書き換えた。後者には「安定」寄りへ動かす手順を追加した。
- `README.md` / `README.ja.md`、取扱説明書（英日）の全サイト共通設定表と「制御しないもの」の節に、プレミア公開についての記述を追加した。トラブルシューティングの「何も起こらない」にも確認先として加えた。
- 取扱説明書（英日）のページ見出しにあるバージョン表記を 1.1.0 から 1.2.0 へ更新した。
- `docs/privacy-policy.html` の「対象バージョン」表記を削除した。プライバシーに関わる動作は変わっておらず、リリースのたびに書き換える必要のある情報をポリシー本体に持たせない方針とした。「最終更新」は内容が変わっていないため据え置き。

## [1.1.3] - 2026-08-17

### 追加

- アンインストール時に、任意回答のアンケートフォームを新しいタブで開くようにした。`runtime.setUninstallURL()` へ URL を登録するだけの `background.js`（Chrome ではサービスワーカー、Firefox ではイベントページ）を新設。登録内容はブラウザ側に保持されるため、削除後に自前のコードが動く必要はない。
  - 拡張機能自身は何も送信しない。URL は全ユーザー共通の固定値で、識別子・設定・視聴内容は一切付与しない。
  - これに伴い `PRIVACY.md` と `docs/privacy-policy.html` に「アンインストール時のアンケート」の節を追加し、最終更新日を 2026-08-17 に更新。`README.md` / `README.ja.md` のプライバシー節も「動作中は通信なし」という表現へ改めた。

### 修正

- 自動調整が「オフ」のとき、バッファ残量が「加速するバッファ閾値」を超えているのに加速しないことがある不具合を修正。原因は 2 つあった。ひとつはヒステリシス（0.2 秒）を入口側へ足していたことで、実際の判定線が 入口＝閾値＋0.2 秒 ／ 出口＝閾値 となり、ユーザーの設定値が「加速をやめる線」として働いていた。もうひとつは、モードを切り替えてから 2 秒は加速を開始しない最小滞在時間（`DWELL_MS`）が手動モードにも掛かっていたことである。
- 上記の対策として、手動モード（段階 0）ではヒステリシスと最小滞在時間の両方を掛けないようにした。どちらも谷の統計 `room` が 0.5 秒幅で揺れることへの対策であり、ユーザーが決めた 1 本の線と生の観測値を比べるだけの手動モードには必要がない。ヒステリシスは入口へ足せば設定値が「加速をやめる線」になり、出口から引けば「加速をやめる線」が設定値より 0.2 秒低くなる。どちらへ倒してもユーザーが指定した 1 つの数字が 2 本の線に分裂するため、掛けないことにした。これにより手動モードは「閾値に達したら加速、下回ったら戻る」という設定どおりの動きになる。のこぎり波 1 周期ごとに倍率が切り替わる場面は増えるが、予測しやすさを優先した。0.15 倍のブレーキ（`floor`）は別の判定なので、そのヒステリシスは手動モードでも従来どおり効く。「標準」「積極的」の挙動は変更していない。
- 「バッファ枯渇時に最低速度にする」がオフのとき、確保する下限が段階ごとの上乗せ量（0.1〜0.5 秒）だけになっていた問題を修正。0.15 倍の緊急ブレーキが無い状態では谷が 0 を割った瞬間に映像が止まるため、ブレーキを切ったほうが下限が低いという逆転が起きていた。自動調整が「標準」「積極的」の場合、下限を `adapter.needs()`（サイトが返すセグメント長の目安。YouTube 1〜5 秒 / Twitch 2 または 4 秒 / ツイキャス 0.5 秒）へ置き換え、セグメント 1 個ぶんを確保するようにした。自動調整が「オフ」のときの動作は変わらない。

### 変更

- 日本語 UI の表記を修正。「バッファ枯渇時に最低速度する」→「バッファ枯渇時に最低速度にする」、「最低速度する閾値（秒）」→「最低速度にする閾値（秒）」。`README.ja.md` と取扱説明書（日本語）の同じ表記もあわせて修正した。
- 自動調整の 3 段階の表に、下限の決まり方とヒステリシス・最小滞在時間の掛かり方についての注記を追加（README 英日・取扱説明書 英日）。

## [1.1.2] - 2026-08-15

### 修正

- 配信の最先端に追いついた後も加速を続け、映像が数秒おきに一瞬止まるだけで速度が上がらなくなる不具合を修正。ライブ映像は実時間でしか作られないため、先読みの貯金を使い切った時点で詰められる遅れは存在しなくなる。そこで倍率を保つと再生がセグメントの到着を追い越して細かく停止し、実効速度は 1.0 倍（ときにそれ以下）へ落ちる。バッジには 1.25x と表示されているのに等倍にしか感じられない、という報告の原因はこれ。
- 上記の対策として、加速の**実効性を実測で検証する仕組み**（`Gain`）を追加した。「加速で詰められるはずだった秒数」（$\int (rate-1)dt$）と「実際に詰められた秒数」（$\Delta$再生位置 − $\Delta$実時間）を時間窓で突き合わせ、前者が 1 秒を超え、かつ 1.5 秒以上観測したうえで、後者が前者の半分に満たなければ、バッファ残量に関係なく加速を見送る。この状態はバッファ残量では検出できない（停止のたびに読み込みが追いつくため残量は 2〜4 秒で安定し、`room` は下限を上回りつづける）ので、残量ではなく結果を直接見る必要があった。
  - Auto の `drift` 積算と異なり、この測定はデータ待ちで停止している時間を**あえて含める**。止まっている時間こそが失われている量そのものであり、除外すると損失が観測できなくなるため。除外するのは一時停止とシークのみ。
  - 時間窓は既定倍率で 12 秒。判定に必要な要求量を貯められるよう倍率が低いほど伸ばし、設定の下限である 1.05 倍では 30 秒になる。窓を固定すると低い倍率で判定が永久に下りなくなるため。
  - 見送りは、遅延が `adapter.needs() × 0.25`（下限 0.20 秒・上限 1.00 秒）ぶん増えたとき、または 30 秒経過したときに解除される。定常時の遅延はサイトとブラウザで 12 倍も差があり（Chrome/Twitch 5.05 秒、Firefox/ツイキャス 0.79 秒、Chrome/ツイキャス 0.40 秒）、固定の秒数では意味が揃わない。`adapter.needs()` はサイトが返すセグメント長の目安であり、そのサイトにおける遅延の自然な単位そのものなので、これを基準にすると遅延に対する感度がサイト間で揃う。
  - 下限 0.20 秒は実測の遅延ノイズ上限（全 6 環境で標準偏差 ≤ 0.11）のおよそ 2 倍。実際にリバッファが起きた瞬間の変化量は 0.81 秒と 0.93 秒で、ノイズとは明確に分離している。ノイズとは別に、実イベントを伴わない数十秒周期のゆるやかな揺らぎ（Twitch で振幅 0.35〜0.36 秒）があり、全環境でしきい値がこの上に来ることを確認した。
- 制御モードが 0.5〜1 Hz で往復し、そのたびに `playbackRate` が書き換わって映像が細かく途切れる不具合を修正。判定に使う `room` は実測で 0.5 秒幅の揺れを持つため、ヒステリシス（従来 0.05〜0.1 秒）では境界での往復を止めきれなかった。ヒステリシスを全段階 **0.2 秒**へ広げたうえで、**加速を始める遷移（Normal → Speedup）だけ**に 2 秒の最小滞在時間を課した。介入を強める方向だけを慎重にし、弱める方向・安全側へ戻る方向（加速からの離脱、Floor の出入り）は待たせない。
  - Speedup → Normal を待たせると、危ないと判断した後も加速を続けて枯渇を自分で招く。Floor からの脱出を待たせると、既定値では脱出条件を満たしてから 1.5 秒ぶん余計に 0.15 倍で走り、追いつくための機能が遅れを増やす結果になる。
- 制御モードが切り替わった時点で谷の履歴を破棄するようにした。モードが変わるとバッファの水準そのものが動くため、長期窓の中に遷移前後の 2 つの水準が同居すると `troughSd` がばらつきではなく水準の移動量を測ってしまい、`room = troughAvg - troughSd × K` が大きく沈む。これが長期窓の長さと同じ周期の自励振動を生んでいた。
  - ただし Normal → Speedup では破棄しない。加速中の水準低下は自分の倍率が原因で `drift` 補償が打ち消すため履歴が汚れず（実測でも加速中の `troughSd` は 0.2 前後に収まり、破綻していたのは補償の対象外である脱出後の再充填の側だけだった）、破棄すると直後に `room` が `NaN` へ戻って加速に入った次の tick で降りる空回りになるため。
- YouTube と Twitch で、長い広告のあと制御が復帰しなくなる不具合を修正。休止時にタイマーを完全停止させ、復帰の合図をメディアイベントに頼っていたことが原因。両サイトとも広告を本編と同じ `<video>` で再生するため、広告が終わっても要素の再ロードも一時停止も起きず、`loadstart` / `play` / `playing` のいずれも発火しない。変わるのは `ad-showing` クラスや広告 UI といった DOM の状態だけで、これは待ち受けようが無い。休止中もタイマーを 1 秒周期で回し続けるようにして、DOM の変化を自力で拾うようにした。
  - 見張りの費用は小さい。休止中の tick は設定属性の文字列比較と `adapter.video()` / `adapter.media()` だけで終わり、注入先も `manifest.json` の `matches` により対象サイトのフレームに限られる（広告の iframe は別オリジンなので入らない）。
  - アダプタ側は無変更。「広告明けを DOM で検知する」といった個別の仕掛けを増やさずに済んでいる。

### 変更

- ヒステリシス幅が段階ごとに異なる仕様をやめ、全段階で 0.2 秒に統一。往復の抑制は最小滞在時間が担うため、段階ごとに変える意味が無くなったため。`AUTO_TUNING` の段階表からも取り出し、独立した定数 `HYSTERESIS` にした。
- デバッグログに `gain=` を追加。「実際に詰められた秒数 / 詰められるはずだった秒数」を表示し、加速を見送っている間は `FUTILE` が付く。
- デバッグログに `lat=` を追加。サイトが報告する遅延の平均・標準偏差・報告間隔あたりの最大変化量を出す。見送りの自動解除しきい値は遅延の差分と比較するため、その値のばらつきを確認できるようにした。
- `adapter.status()`（遅延の取得）を毎 tick 呼び、実効性の検証・遅延ノイズの計測・バッジ表示で結果を共有するようにした。従来はバッジ描画のときだけ呼んでいた。
- 制御状態と統計の後始末を `purge()`（統計だけを捨てる）と `restart()`（制御状態も含めて初期化する）へ集約した。従来は同じ数行が配信切り替え時・休止時・シーク時の 3 か所に散らばっており、状態を 1 つ増やすたびに 3 か所へ手を入れる必要があった。
- `settle()` に `force` 引数を追加し、ユーザーがプレイヤー UI で速度を選んだときの離脱を専用の分岐ではなく `settle('normal', now, true)` で表現するようにした。
- タイマーを完全停止するのは機能を OFF にしたときだけにした。この場合の復帰の合図は `<html data-slpstrm>` の書き換えに限られ、`MutationObserver` が確実に拾うため、取りこぼしが起こらない。
- 上記に伴い、`sleep()` の引数を「確信できるか」を表す真偽値から休止中の周期（ミリ秒）へ変更し、探索の猶予（`GRACE_MS` / `seekAt`）を削除した。
- `wake()` の役割を「停止中のループを叩き起こす」から「見張り周期の待ちを潰して tick を前倒しで 1 回走らせる」へ変更。`visibilitychange` の分岐も同じ扱いに統一した。
- 休止しても `<video>` を掴んだままにした（完全停止するときのみ手放す）。メディアイベントの購読が続くため、タイマーが間引かれる裏タブでの追従が良くなる。
- デバッグログの `timer stopped` は機能 OFF 時にのみ出るようになった。従来は正常時も頻出しており異常との区別が付かなかったため、README・取扱説明書・Issue テンプレートの記述をあわせて更新した。
- YouTube の「最低速度する閾値」の既定値を Chrome・Firefox とも 0.80 秒に統一（Firefox は 1.00 秒から引き下げ）。加速の実効性検証（`Gain`）の追加以降、Firefox でも挙動が安定したため。
- ツイキャスの「最低速度する閾値」の既定値を Chrome・Firefox とも 0.30 秒に統一（Chrome は 0.10 秒から引き上げ）。0.10 秒では反応が間に合わずストールすることがあったため。
- 上記により、Firefox 用の既定値の上書き（`ff`）が残るのは Twitch のみになった。
- Twitch の閾値についての注記を、Chrome と Firefox で値が違う理由まで含めた内容へ書き換えた（9 言語）。Chrome は途切れたままエラー #3000 で停止して再読み込みが要るのに対し、Firefox は読み込み待ちになるだけで自動復帰する。

## [1.1.1] - 2026-08-14

### 修正

- YouTube で広告再生中に加速と最低速度のあいだで速度が激しく往復する不具合を修正。`getVideoData()` は広告中も本編の `video_id` と `isLive` を返し続けるため `media()` が広告を検知できず、広告のバッファ（尺のぶん丸ごと読み込み済み → 末尾で枯渇）を本編の指標として読んでしまっていた。プレイヤーの `ad-showing` クラスで広告区間を判定し、広告中は `id: 'ad'` / `live: false` を返すことで `inject.js` 側が動画の切り替わりとして扱うよう修正（`ad-created` は広告終了後も残り続けるため未使用）。

## [1.1.0] - 2026-08-14

### 追加

- **取扱説明書**を追加。`docs/manual.html`（英語）と `docs/manual.ja.html`（日本語）の2ページ構成で、インストール・設定項目の一覧・バッジの見かた・トラブルシューティングを画面写真つきで解説する。図版26枚は `docs/images/` に配置。
- 設定ポップアップの右下に、取扱説明書へのリンクを追加。UI 言語が日本語のときは日本語版、それ以外の8言語では英語版が開く。
- `_locales/*/messages.json`（9言語）にキー `manual`（リンクの文言）と `manualUrl`（リンク先 URL）を追加。
- `docs/index.html` のヘッダーナビと、フッターの「ドキュメント」欄に取扱説明書へのリンクを追加。
- `docs/style.css` を新設。GitHub Pages の4ページが共有する唯一のスタイルシート。
- Firefox アドオン（addons.mozilla.org）での公開に伴い、`README.md` / `README.ja.md` の Firefox インストール手順にストアページへの直接リンクを追加。従来の一時的な読み込み・署名無効化の手順は、開発者向けとして `<details>` 内に移動。
- Android 版 Firefox（142.0 以降）にも同じストアページから導入できる旨を README および GitHub Pages に明記。
- `docs/index.html` のヒーローに「Firefox に追加」ボタン、フッターの「プロダクト」に Firefox アドオンへのリンクを追加。

### 変更

- Chrome ウェブストアへのリンクを、スラッグを含む URL から拡張機能 ID のみの正規 URL へ統一（計5箇所）。ストア掲載名を変更してもリンクが切れないようにするため。
- ストアへのリンクはロケールを含まない形（`addons.mozilla.org/firefox/addon/...`）で統一。AMO が閲覧者の言語設定に応じて自動でリダイレクトするため、英語版・日本語版の双方から同じ URL を参照できる。
- `docs/index.html` のインストール手順で、Firefox タブを一時的な読み込み手順からストア経由の手順へ差し替え。ソースからの手動読み込みは補足として残置。
- `docs/` の4ページ（`index.html` / `manual.html` / `manual.ja.html` / `privacy-policy.html`）に個別に書かれていた CSS を `docs/style.css` へ統合。デザイン変数・ヘッダー・表・コード・図版・注記・フッターを共通化し、ページ固有のルールは `<body>` の `page-home` / `page-doc` / `page-manual` / `page-policy` クラスで切り分ける。ビルド工程は追加していない。
- 上記の統合に伴う見た目の調整。本文幅をプライバシーポリシーだけ 840px だったものを 900px へ、本文行間を 1.75 と 1.8 の混在から 1.8 へ、ヘッダー高さを 68px と 64px の混在から 64px へ統一。プライバシーポリシーのヘッダーも他ページと同じ追従（sticky）表示にした。
- リンク色の既定を全ページで `--floor` に統一。トップページのインストール手順にあったリンクが本文と同色で判別できなかった問題が解消される。
- `popup.js` の翻訳適用処理に `data-href` 属性のサポートを追加。要素の `href` を `_locales` の文字列で差し替えられるようになり、言語ごとのリンク先の出し分けをコード側の分岐なしで表現できる。
- `PRIVACY.md` と `docs/privacy-policy.html` に、設定画面から外部ページ（GitHub Pages）へのリンクがある旨を明記。クリックするまで何も読み込まないこと、リンクに識別子を付けないことを併せて記載し、最終更新日を 2026-08-14 に更新。
- `README.md` / `README.ja.md` の冒頭と「使い方」、`CONTRIBUTING.md`、`SECURITY.md` に取扱説明書への導線と対象範囲の記述を追加。
- シーク完了（`seeked`）を検知したら、バッファ残量の統計を破棄して作り直すようにした。シークは残量を不連続に飛ばすため、短期窓の中で古い標本と新しい標本が1本の系列として混ざると、平均・標準偏差・傾きのいずれも意味を失うため。
- デバッグログに `ample=` を追加。谷の統計を待たずに加速してよいと判断する残量（秒）を表示する。あわせて `auto=` の位置を `ample=` の直後へ移動。

### 修正

- 手動でシークした直後など、バッファの読み込みが急に速くなる場面で定常判定（`calm`）が通らなくなり、残量が数十秒あっても加速せず等倍のままになる問題を修正。先読みが一気に進むと取り込み速度が跳ね上がり、逆に追っかけ再生でブラウザ側のバッファ上限に達すると取得が止まるため、補償座標の傾きが 0.9 秒/秒 の範囲から外れたままになる。すると谷の履歴が貯まらず `room` が `NaN` のままになり、加速の判断ができなくなっていた。
- 上記の対策として、残量が 20 秒（「最低速度する閾値」を大きくしている場合は「確保したいバッファ量＋10 秒」）を超えている間は谷の統計を迂回して加速し、15 秒を下回ると従来の判定へ戻るようにした。谷の推定は「のこぎり波の谷が下限を割らないか」を精密に見極めるための仕組みであり、残量がその下限より桁違いに多い場面では判断材料として不要になるため。この近道は自動調整が「標準」「積極的」のときだけ働き、「オフ」（手動閾値）の動作は変わらない。

## [1.0.3] - 2026-08-10

### 追加

- 設定ポップアップのヘッダーに、拡張機能アイコンからプロジェクトのホームページ（GitHub Pages）を新しいタブで開くリンクを追加。

### 変更

- 谷（trough）の履歴が `room` の算出に使われるまでに必要な最短時間（`TROUGH_MIN_MS`）を3秒から**1秒**に短縮。再生開始直後や配信の頭出し直後でも、より早くバッファ推定が有効になる。

## [1.0.2] - 2026-08-10

### 追加

- Chrome ウェブストア（Chrome Web Store）への公開に伴い、`README.md` および `README.ja.md` のインストール手順にストアページへの直接リンクを追加。

### 変更

- Firefox の対応バージョン下限を 128.0 から **140.0** へ、Firefox for Android を **142.0** へ引き上げ。`manifest.json` で宣言している `browser_specific_settings.gecko.data_collection_permissions` は Firefox 140 / Firefox for Android 142 で追加されたキーで、それ以前のバージョンでは解釈されないため（addons.mozilla.org の検証で警告として指摘される）。Chromium 系の下限（`minimum_chrome_version: 128`）は変更なし。
- 上記に伴い README.md / README.ja.md の「対応環境」、CONTRIBUTING.md の前提条件を更新。

---

## [1.0.1] - 2026-08-08

### 修正

- 各言語のメッセージファイル（`_locales/de/messages.json`、`_locales/en/messages.json`、`_locales/es/messages.json`、`_locales/fr/messages.json`、`_locales/pt_BR/messages.json`）にて、長かったテキスト・メッセージ文言を短縮・最適化。

---

## [1.0.0] - 2026-08-08

初回公開リリース。

### 追加

**再生制御**

- 通常 / 加速 / 最減速の3モードで自動制御。20ミリ秒周期のタイマーに加え、`timeupdate` / `progress` / `waiting` イベントでも判定するため、裏タブでタイマーが間引かれても制御は止まらない。
- **加速（Speedup）**：バッファに余裕があると自動的に加速（既定1.25x）し、ライブ最先端へ追いつく。
- **最減速（Floor）**：バッファ枯渇直前に0.15xまで落とし、完全停止（くるくる）を避けつつバッファを急速回復させる。安全装置なので速度は固定値。
- **音量ダッキング**：最減速中だけ音量を一時的に絞る（既定：現在の音量の30%）。極端なスロー再生時の音声の歪みを抑え、通常速度に戻れば自動で元の音量に戻る。
- 状態境界にヒステリシスを設け、しきい値ちょうどで倍率・音量が細かく往復するのを防止。幅は自動しきい値の段階に連動し、オフ・標準では0.1秒、積極的では0.05秒。
- 制御対象が見つからないときは1秒周期の探索モードへ。5秒経っても確定しなければタイマーを止めてメディアイベント待ちに移行し、`visibilitychange` でも復帰する。

**バッファしきい値の自動推定**

- のこぎり波モデルに基づく谷（trough）の統計的推定。短期の平均と標準偏差から `trough = avg − √3 × sd` を算出するため、配信のセグメント長を知らなくても計算できる。
- 推定した谷を長期窓に蓄積し、実効余裕 `room = troughAvg − 安全余裕係数 × troughSd` を算出。この値が「確保したいバッファ下限」を上回る間だけ加速する。
- 自身の速度変更で統計を汚さないよう補正。1.0倍からの超過消費 `D(t) = ∫(rate − 1)dt` を累積し、各標本を補償座標 `health + D(t)` で保持する。「加速→余裕が枯れる→通常速度に戻る→また加速」という自励振動が起きない。
- 配信が定常かどうかを判定。補償座標の傾き（＝取り込み速度−1）が0.9秒/秒を超えて動いている間は谷を推定せず、谷の履歴も破棄する。起動直後やスタール復帰直後の観測がその後の統計を汚す問題を防ぐ。判定自体も水準の履歴が1秒分貯まるまで保留。
- 統計の標本は等間隔のタイマー駆動tickからのみ採取。`waiting`などバッファ枯渇時に集中して発火するイベント駆動tickでは超過消費の積算のみ行う。のこぎり波を一様分布とみなす前提が崩れるのを防ぐため。
- 3段階のスライダー（オフ / 標準 / 積極的）。段階ごとに谷を貯める長期窓の長さ・安全余裕係数・確保したい下限への上乗せ量・ヒステリシスを切り替え。標準は30秒窓×係数5×上乗せ0.3秒、積極的は5秒窓×係数3×上乗せ0.1秒。
- 短期窓はアダプタごとの目安値 `needs()` を基準に自動調整し、1〜30秒の範囲に制限。
- 標本8個以上・窓の50%以上・谷の履歴3秒分が揃うまでは推定を保留。データ不足時は `room` が `NaN` になり比較が常にfalseになるため、自動的に「何もしない」に倒れる。
- 一時停止中・シーク中・データ待ち（`readyState < 3`）の間は超過消費の積算を見送る。再生位置が進まない区間まで「倍率分消費した」と数えると補償が過剰になり、谷の推定が狂うため。

**サイト対応**

- YouTube（公式プレイヤーAPI `#movie_player` を利用）、Twitch（React fiber探索でプレイヤーコアを取得）、ツイキャスの3サイト向けアダプタ。
- 制御対象はライブ再生のみ。VOD・クリップ・広告再生中には一切介入しない。
- ツイキャスの低遅延配信は制御対象外。低遅延モードはHLSではなくWebRTCで映像が届くため読み先バッファが存在せず、`playbackRate` も仕様上無視されるため制御が成立しない。`media()` でMediaStreamを検出して対象外にし、タイマーごと停止する。低遅延をオフにすればメディアイベント経由で自動復帰。
- サイト別の既定値を用意。Twitchは約10秒に及ぶ映像データの途切れに備え最減速しきい値を2.00秒に設定、ツイキャスはバッファが本質的に浅いため0.10秒に設定。
- Firefoxはバッファ残量の報告のされ方が異なるため、専用の既定しきい値を用意。
- バッファの隙間の許容値をサイト別に設定（YouTube・ツイキャス0.5秒、Twitch2秒）。広告明けなどの不連続を正しく扱う。

**再生権の制御**

- `hijack` 機構を実装。サイトから見える値と実際に効いている値を分離することで、サイト側プレイヤーとの速度の奪い合いを防ぎ、ダッキングでユーザーの音量設定が恒久的に書き換わる事態も回避。
- YouTube・ツイキャスでは、ユーザーがプレイヤーのメニューで1.00x以外の速度を選んだ場合は制御を譲る。Twitchには速度変更UIがないため常に制御を維持し、あわせてプラットフォーム側の追いつき機能（`setLiveSpeedUpRate`）を1.0に固定して競合を防ぐ。

**インターフェース**

- 設定ポップアップ（オプションページ兼用）。サイト別タブを備え、現在開いているサイトのタブを自動選択。
- プレイヤー上の任意バッジ3種（既定はすべてオフ）。再生速度倍率（白＝通常/赤＝加速中/青＝最減速中）、遅延秒数（巻き戻し視聴中は `(DVR)`）、バッファ残量（隙間の先にも読み込み済み映像がある場合は `+3s` を併記）。再描画は100ミリ秒間隔（毎秒最大10回）に制限。
- コントロールバーを検出できないプレイヤー向けに、左上に出すフォールバック用の帯UI。
- セクション単位のリセットボタンと、全設定項目に付く `?` ヘルプ。
- 9言語のUI（日本語・英語・韓国語・ドイツ語・スペイン語・フランス語・ポルトガル語(BR)・簡体中文・繁体中文）。

**設計**

- Manifest V3対応。Chrome 128以降/Firefox 128.0以降。
- 設定の型・範囲・刻み幅・既定値は `shared/schema.js` に一元化。
- MAIN world側に独立したフェイルセーフ検証を実装。`data-` 属性が改ざんされても範囲外の値が制御ループに流入しない。
- `window.__slipstreamliveDebug = true` でデバッグ出力（1秒ごとに現在のモード、実再生速度、バッファ残量、各種統計、`room` の計算式、超過消費の累積 `drift`、定常判定 `calm` を表示）。
- 設定画面を `popup.html?locale=xx` で開けば、ブラウザの言語設定を変えずに任意の言語で表示を確認できる（開発用）。

### セキュリティ

- 外部通信、外部コードの読み込み・実行、アクセス解析、テレメトリはいずれも行わない。
- 要求する権限は `storage` と `activeTab` の2つのみ。設定は同期されないローカルストレージに保存。詳細は [PRIVACY.md](PRIVACY.md) を参照。
- 内部ヘルパーは読み込み直後に `globalThis` から削除し、ページ側のスクリプトから参照できないようにしている。

---

## メンテナ向けメモ

<details>
<summary>追記のしかた</summary>

### 1. 変更の記録

変更は `## [未リリース]` の下に、次の見出しのいずれかで追記する。

| 見出し | 用途 |
| :--- | :--- |
| `追加` | 新機能 |
| `変更` | 既存動作の変更 |
| `非推奨` | 将来削除予定の機能 |
| `削除` | 削除された機能 |
| `修正` | 不具合修正 |
| `セキュリティ` | 脆弱性・プライバシー関連の変更 |

過去のリリース見出しの内容は当時の事実の記録なので、後から書き換えない。実装が変わった場合は `未リリース` 側へ差分として追記する。

### 2. リリース時

`## [未リリース]` を `## [x.y.z] - YYYY-MM-DD` に変更し、新しい空の `未リリース` セクションを作る。あわせて次の2つも更新する。

- `manifest.json`・`manifest-chrome.json`・`manifest-firefox.json` の `version` を、3 つとも最新の見出しと一致させる
- このファイル末尾のリンク定義に新しい版を追加し、`未リリース` の比較範囲を差し替える

### 3. バージョン番号の上げ方

- **メジャー（x.0.0）** — 設定項目の削除・改名、体感できる既定値の変更。
- **マイナー（0.x.0）** — 新機能、対応サイトの追加、設定項目の追加、対応言語の追加。
- **パッチ（0.0.x）** — 不具合修正、文言・翻訳の修正、既存動作を回復させるためのセレクタ更新。

対応ブラウザ要件の引き上げは、メジャー更新の理由にしない。Chrome も Firefox も自動更新で最新版へ上がるため、引き上げても利用者のほとんどには影響しないからである。番号は同じリリースに含まれるほかの変更で決める（1.3.2 は Chrome 148 への引き上げを含むが、ほかは不具合修正と性能・内部の改善で、新機能や設定の追加が無かったためパッチ更新とした）。

### 4. 関連ファイルの同期

保存内容や使用権限に影響する変更をした場合は、同じコミットで [PRIVACY.md](PRIVACY.md) の本文と冒頭の「最終更新」日、および `docs/privacy-policy.html` も更新する。設定項目や既定値を変更した場合は、README.md / README.ja.md の設定一覧表、`docs/manual.html` / `docs/manual.ja.html` の設定一覧表、`_locales/` 配下の説明文の更新も必要。

制御モードの追加・削除やバッジ色の変更は次の5か所すべてに現れる。片方だけ直すと食い違うので、必ずまとめて更新すること。

1. `inject.js` の `COLOR` と制御状態
2. `_locales/*/messages.json` の `showPlaybackRateDesc`
3. README.md / README.ja.md の制御モード表
4. `docs/manual.html` / `docs/manual.ja.html` の制御モード表（バッジ色の見本 `.dot` も含む）
5. この CHANGELOG

設定画面の見た目を変えた場合は、取扱説明書の図版も撮り直す。図版は `docs/images/Fig_<番号>[-<言語>].png` の命名で、英日それぞれ1枚ずつ用意する。番号は本文中の図番号と一致させ、差し替え時もファイル名は変えない。

</details>

[未リリース]: https://github.com/Tail4126/SlipstreamLive/compare/v1.14.3...HEAD
[1.14.3]: https://github.com/Tail4126/SlipstreamLive/compare/v1.14.2...v1.14.3
[1.14.2]: https://github.com/Tail4126/SlipstreamLive/compare/v1.14.1...v1.14.2
[1.14.1]: https://github.com/Tail4126/SlipstreamLive/compare/v1.14.0...v1.14.1
[1.14.0]: https://github.com/Tail4126/SlipstreamLive/compare/v1.13.0...v1.14.0
[1.13.0]: https://github.com/Tail4126/SlipstreamLive/compare/v1.12.0...v1.13.0
[1.12.0]: https://github.com/Tail4126/SlipstreamLive/compare/v1.11.0...v1.12.0
[1.11.0]: https://github.com/Tail4126/SlipstreamLive/compare/v1.10.0...v1.11.0
[1.10.0]: https://github.com/Tail4126/SlipstreamLive/compare/v1.9.0...v1.10.0
[1.9.0]: https://github.com/Tail4126/SlipstreamLive/compare/v1.8.1...v1.9.0
[1.8.1]: https://github.com/Tail4126/SlipstreamLive/compare/v1.8.0...v1.8.1
[1.8.0]: https://github.com/Tail4126/SlipstreamLive/compare/v1.7.0...v1.8.0
[1.7.0]: https://github.com/Tail4126/SlipstreamLive/compare/v1.6.0...v1.7.0
[1.6.0]: https://github.com/Tail4126/SlipstreamLive/compare/v1.5.0...v1.6.0
[1.5.0]: https://github.com/Tail4126/SlipstreamLive/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/Tail4126/SlipstreamLive/compare/v1.3.2...v1.4.0
[1.3.2]: https://github.com/Tail4126/SlipstreamLive/compare/v1.3.1...v1.3.2
[1.3.1]: https://github.com/Tail4126/SlipstreamLive/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/Tail4126/SlipstreamLive/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/Tail4126/SlipstreamLive/compare/v1.1.3...v1.2.0
[1.1.3]: https://github.com/Tail4126/SlipstreamLive/compare/v1.1.2...v1.1.3
[1.1.2]: https://github.com/Tail4126/SlipstreamLive/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/Tail4126/SlipstreamLive/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/Tail4126/SlipstreamLive/compare/v1.0.3...v1.1.0
[1.0.3]: https://github.com/Tail4126/SlipstreamLive/compare/v1.0.2...v1.0.3
[1.0.2]: https://github.com/Tail4126/SlipstreamLive/compare/v1.0.1...v1.0.2
[1.0.1]: https://github.com/Tail4126/SlipstreamLive/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/Tail4126/SlipstreamLive/releases/tag/v1.0.0
