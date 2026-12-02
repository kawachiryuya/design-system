# 検査の書き方と視覚回帰 (AGENTS.md §8-4・§9-4・§9-5)

[`AGENTS.md`](../../AGENTS.md) の本文のうち、場面で読む分。見出しと § の番号は AGENTS.md と同じで、AGENTS.md には見出しと要点が残っている。規約の正本 (SSoT) は、AGENTS.md とこの文書を合わせたもの。「§N」は、どちらにあっても同じ番号を指す。

**いつ読むか**: story に検査の例外を付ける / 幅で構造が変わる story・狭い幅の play を書く / axe やフォーカスの輪の検査で落ちた (§8-4) / Chromatic の設定・撮る幅・撮影の対象を触る、見た目を変える PR を出す (§9-4) / 適合率レポートを読む・承認例外を付ける (§9-5)。

---

### 8-4. a11y 自動検証 (axe) と例外の付け方

CI の **Run Storybook tests** ステップで、全 Story を [`@storybook/test-runner`](../../.storybook/test-runner.ts) + axe (`axe-playwright`) により自動監査する (smoke render + play + a11y)。既定の幅は 1280px で、狭い幅は下の「幅で構造が変わる story」の宣言で走らせる。`npm run test-storybook` でローカル実行可 (別端末で `npm run build-storybook` → `http-server storybook-static` を起動)。

意図的に許容する違反は **必ず理由を残して** 例外化する:

- **Story 単位で axe をスキップ**: `parameters.a11y.disable = true` (理由コメント必須)
- **特定ルールのみ無効化**: `parameters.a11y.config.rules = [{ id: 'color-contrast', enabled: false }]`
- **グローバル例外** ([`.storybook/test-runner.ts`](../../.storybook/test-runner.ts) に集約):
  - `Tokens/*` カテゴリは axe 対象外 (色・値の可視化であり UI ではない)
  - ページ全体前提の best-practice ルール (`region` / `landmark-unique` / `landmark-no-duplicate-*` 等) は無効 (孤立 story / 複数デモ並置のため)
  - `COLOR_CONTRAST_EXEMPT` に component 単位の color-contrast 免除を理由付きで列挙。`TODO(contrast):` 付きは**既知 finding** (token contrast 見直しで解消後にエントリ削除)

**原則**: disabled 状態の意図的低コントラストは WCAG 1.4.3 が免除するため恒久例外でよい。それ以外の違反は「直す」が既定で、例外は finding として明示し追跡する。

**幅で構造が変わる story** (#152 / #165): test-runner の既定の幅は 1280px。幅で構造が変わる部品 (Menu・Popover の下から出る面、FormDialog の画面いっぱい、AppShell の下のナビ等) は、2 つの宣言で狭い幅も守る。宣言は意味が違うので分ける:

| 宣言 | 意味 | 読むもの |
|---|---|---|
| `parameters.chromatic.viewports` (§9-4) | 「この幅では別の見え方になる」= **見る幅**。撮影する story (Overview / EdgeCases) に書く | Chromatic の撮影・**axe**・フォーカスの輪の検査。既定の幅で見た後、宣言の残りの幅でも見る (落ちたときの報告に `[幅 375px]` が付く)。宣言は撮影と検査で 1 つにし、検査のための宣言を別に持たない |
| `globals: { viewport: { value: '375-667' } }` (Storybook の viewport、[`.storybook/narrow-play.ts`](../../.storybook/narrow-play.ts) の `NARROW_RUN`) | **走る幅**。その幅の操作を確認する story (撮影しない) に書く | test-runner が描く前 (preVisit) にその幅にし、**play**・axe・輪の検査をその幅で走らせ、終わったら元の幅に戻す (次の story に持ち越さない)。人が Storybook で開いても、その幅に固定して見える。値は `'幅-高さ'` (px) の形だけを読み、読めない値は落とす |

- **play は幅ごとに story を分ける**。1 つの play には 1 つの幅の期待だけを書き、play の中で幅を見て分けない (どちらの幅で何を守っているかが読めず、片方の枝が走らないまま通ることがあるため)。広い幅の play は今までどおり宣言なし (1280px)、狭い幅は `Narrow*` の名前で別の story にする (Menu の NarrowSheet / NarrowConfirm / NarrowReturnFocus、Popover の NarrowSheet、FormDialog の NarrowFullScreen / NarrowPressGuard、ConfirmDialog の NarrowButtons、Toast の NarrowAboveBottomNav / NarrowNullBottomNav / NarrowOverDialogBottomNav。どれも `chromatic.disableSnapshot`)。`render` は既存の `ScenarioDemo` 等を使い回す。play の最初に `expectRunWidth()` で、本当にその幅で走っているかを確認する (宣言が効かずに既定の幅のまま通る、を防ぐ)
- **狭い幅の play の書き方**: 下から出る面は開いてから 300ms ポインタを受け付けないので、指・マウスで面の中を押す前に `afterOpenGuard()` で待つ (動きの終わりを待つのではなく、時間の決まりそのもの)。ConfirmDialog・FormDialog も同じで、開いてから 300ms は中を、閉じてから 300ms は画面のどこを押しても受け付けない (幅によらない。前の story の開いていた dialog が外されたのも「閉じた」に入るので、play の最初の押下の前にも待つ)。同じ位置を続けて押す操作は、`pressAt()` (画面の位置で押す) で作る。開閉の終わりは `waitFor` で条件 (`dialog.open`・位置) を待ち、固定の時間で待たない。合成の Esc ではブラウザが dialog に cancel を出さないので `pressEscape()` (cancel を送る)、背景を押すのは `pressBackdrop()`。どれも `.storybook/narrow-play.ts`
- **動きを減らす設定の強制を外す例外**: test-runner は全 story で `prefers-reduced-motion: reduce` を強制する (flake を避けるため)。動きがあるときにだけ通る道 (下から出る面が閉じる動きの間に次の dialog・面が開き、ブラウザが覚える「開く前のフォーカス」が面の中の項目になる) を守る play は、story の `parameters.reducedMotion = { disable: true }` (理由コメント必須) で外し、最初に `expectMotion()` で確認する。今は Menu の NarrowConfirm (`returnFocusRef`) と NarrowReturnFocus (下から出る面の戻し) だけ。動きが無いと面はすぐ閉じてフォーカスが入口に戻ってから次が開くので、戻す仕組みを外しても通ってしまう
- **狭い幅でだけ出る押せる要素・面を足したら**、撮影する story の `chromatic.viewports` にその幅があること (axe と輪の検査が見る) と、その操作を守る `Narrow*` の story があることを確認する

**フォーカスの輪の検査** (#139、[`.storybook/focus-ring-check.ts`](../../.storybook/focus-ring-check.ts)): 同じステップで、出荷する部品の story (`Primitives/*` / `Composites/*`) について、(1) **検査を始めた時点でフォーカスがある要素** (部品がプログラムから移したフォーカス。Shift を押してキーボードで操作した状態にしてから見る) と、(2) 文書の先頭から **Tab キーで順に来る要素** の、描画後の outline を見る。合格は「実線・2px 以上・色が `border.focus`、または濃い塗りの内側 (outline-offset が負) の `onSurface.inverse`」(§3-2「フォーカスの規則」)。lint (§3-7) は書き方を縛るだけなので、こちらで「フォーカスが来るのに何も出ない」「ブラウザ任せの輪 (`outline-style: auto`)」「決めた色以外の輪」を捕まえる。

- **矢印キーで中を動く部品** (Tabs のタブ / Menu の項目 / SegmentedControl / Radio): 検査は Tab で来る 1 つ (選択中など) だけを見る。矢印キーでだけ来る項目は、Tab で来る項目と同じクラスなら代表させてよい。**形が違う項目は、それが Tab で来る状態を story に用意する** (SegmentedControl: 選択中は `focus-ring-on-fill`、未選択は `focus-ring-inset`。何も選ばれていないと先頭の未選択が Tab の止まり先になるので、Overview にその行を置いている)
- **overlay**: 検査はトリガーを押して開く操作をしない。見るのは story が開いた状態で描いている分だけ: Overview が `open` / `defaultOpen` で描いているもの (ConfirmDialog / FormDialog / Popover / Menu / Tooltip の中の要素) と、play の最後に開いたまま残したもの。story が `open` で直接開いた状態は、ポインタで開いたものとは扱わないので輪が出る (§3-2「フォーカスの規則」の「ポインタで開いた重なり」)。**Tab の順に入らないプログラムからのフォーカスは、開いたまま残して (1) で見せる** (Popover: 中に押せるものが無いと、広い幅はパネル自体、狭い幅は下から出る面そのものにフォーカスが移る。広い幅は Playground の play が最後にキーボードで開いて残す。クリックの後のプログラムからのフォーカスは `:focus-visible` にならないことがあるので、キーボードで開く。両方の幅は、文だけの中身を `open` で開いた OverviewTextOnly が `[375, 1280]` の宣言で見せる)
- **幅で構造が変わる story**: 既定の幅 (1280px) で見た後、story が `parameters.chromatic.viewports` (§9-4) で宣言している残りの幅 (今は AppShell / TwoColumn / SplitPane の EdgeCases と、Menu の Overview / OverviewSingleChoice・Popover の Overview / OverviewTextOnly・ConfirmDialog の Overview / OverviewDestructive・FormDialog の Overview / EdgeCases・Toast の Overview / EdgeCases の 375px) でも同じ検査をする (#152。axe も同じ宣言を読む、上の「幅で構造が変わる story」)。狭い幅でだけ出る要素 (AppShell の下のナビ等) は既定の幅では Tab が来ないため。走る幅を宣言した story (`globals.viewport`) は、その幅で見る。**狭い幅でだけ出る押せる要素を足したら、その story の `chromatic.viewports` にその幅があることを確認する** (無ければ検査は見ない)。落ちたときの報告には `[幅 375px]` が付く
- **範囲に入れていないもの**: Tokens / Principles (UI ではない)。Tab で 1 つも要素に来ない story (表示だけの部品) は何も見ずに通る
- **例外**: `FOCUS_RING_EXEMPT` ([`.storybook/test-runner.ts`](../../.storybook/test-runner.ts)) に component 単位で理由付きで列挙する (`TODO(focus):` 付きは既知 finding)。story 単位は `parameters.focusRing = { disable: true }` (理由コメント必須)

### 9-4. 視覚回帰 (Chromatic)

全 story のスクリーンショットを baseline と比較する **additive な視覚回帰層**。型・lint・axe・play では拾えない**見た目の silent break** (色相・余白の微調整、`hidden shell:block` のような breakpoint 駆動の表示崩れ等、§10-2) を検出する。test-runner (play + axe、§8-4) とは**別レイヤーで共存**し、置き換えない。

- 実行: GitHub Actions [`.github/workflows/chromatic.yml`](../../.github/workflows/chromatic.yml) は **`push` ベース** (全ブランチ、tag 除く)。公式 `chromaui/action` が `npm run build-storybook` (→ `prebuild-storybook` で `tokens:build`) でビルドし撮影する。ローカルは `npm run chromatic` (要 `CHROMATIC_PROJECT_TOKEN` env)。
  - **`pull_request` イベントは使わない** (公式推奨): GitHub が作る ephemeral な merge commit 上で走り baseline の系譜を見失う (PR で before が空になる現象の原因)。push でビルドした head SHA に GitHub App が `UI Tests` status を出すので required check は機能する。
  - **`autoAcceptChanges: 'main'`**: main は baseline ブランチとして自動 accept。squash マージで git 系譜が切れても main の baseline が確定し、以降の PR が正しく比較できる。差分の人間レビューは PR 段階 (`UI Tests`) で行う前提。
- **TurboSnap** (`onlyChanged: true`): 変更 story と依存先だけ再撮影。依存の追跡は **Vite の module graph (import 連鎖)** で行うため、Tailwind / PostCSS 経由で CSS になるだけのファイル (`tokens/**` の source JSON と `preset.cjs`、`styles/**` の global CSS、`tailwind.config.cjs` / `postcss.config.js`) は graph の外にいて、変えても「影響 story 0 → 撮影 skip」になる。これらは workflow の **`externals`** に列挙し、1 つでも変わったら TurboSnap を無効化して全 story を撮り直す (全コンポーネントに波及するため妥当)。`.storybook/**` と `package.json` / lockfile は CLI が既定で全撮影扱い。**graph 外から見た目に効く経路を新しく足したら `externals` にも足す** (足し忘れは「変えたのに UI Tests が unchanged」として現れる。#107 がこの例)。
- **複数 viewport は、幅で出方が変わる story だけ**: **Menu** と **Popover** (640px 未満は下から出る) の Overview / OverviewSingleChoice (Menu)・Overview / OverviewTextOnly (Popover) は `[375, 1280]` で撮り、撮影は動きを減らす設定 (`chromatic.prefersReducedMotion: 'reduce'`) で行う (開く動きの途中を撮らない)。**Toast** (狭い幅ではボタンが下の段に落ち、下のナビの上に出る) の Overview / EdgeCases も `[375, 1280]`・動きを減らす設定で撮る。**FormDialog** (640px 未満は画面いっぱい) の Overview / EdgeCases と、**ConfirmDialog** (どの幅でも中央のカードだが、狭い幅でのボタンの並びを守る) の Overview / OverviewDestructive も `[375, 1280]` で撮る (2 つとも開閉の動きが無いので、動きを減らす設定は要らない)。レイアウト系は **AppShell / TwoColumn / SplitPane** の **EdgeCases** に `parameters.chromatic.viewports = [375, 1280]` を設定し mobile / desktop の構造切替を撮る (1280px は `shell`/`cols` breakpoint = `lg` = 1024px を超える幅)。これら 3 つの **Overview は `[1280]` のみ** — prop カタログ (contentMax / split / listWidth) は desktop 機能で mobile では縦積みに潰れて重複ショットになるため (§7-10 のレイアウト系注意)。meta に `[375,1280]` を置き Overview で `[1280]` に override すると最小記述。他 story は単一 viewport (snapshot 数を抑える)。dark / compact の `modes` は #60/#61 の実値導入後に追加 (今は設定しない)。
- **`Tokens/*` は撮影対象外**: 各 token カタログ story の meta に `parameters.chromatic.disableSnapshot = true` を付ける。§8-4 の axe 除外と同じ線引き (値の可視化であり UI ではない)。**例外は `Tokens/Color/Regression`** ([`components/tokens/ColorRegression.stories.tsx`](../../components/tokens/ColorRegression.stories.tsx)): 文字も角丸も無い平坦な swatch (primitive 全段 + semantic 全 token) を **`diffThreshold: 0`** で撮る。Chromatic の既定閾値 (0.063、アンチエイリアス吸収用) では token 値の微調整 (RGB で +22 程度、#115 の brand 変更) が部品の snapshot で「unchanged」に吸収され検出できなかったため (#109 Color-4)。平坦面にはアンチエイリアスが無いので閾値 0 でも誤検知しない。**token の値を変える PR では、この story の差分が出ることを確認する** (出なければ変更が CSS に届いていない)。
- **Playground は撮影対象外**: 全 component story の `Playground` に `parameters.chromatic.disableSnapshot = true` を付ける (Controls 探索の起点で、静的な一覧の Overview と冗長なため。§5-3)。
- **overlay / portal 系は開いた状態を Overview で撮る** (#78 / #90、§7-10 の 7): ConfirmDialog / FormDialog / Popover / Menu は `open`、Tooltip は `defaultOpen` で、開いた状態を静的に Overview に置く。Toast は秒数を部品が決め、使う側に止める手段が無いので、story だけが内側の `ToastStoryContext` ([`components/_internal/toastStory.tsx`](../../components/_internal/toastStory.tsx)、公開しない) でタイマーを止める (`frozen`)。Overview はさらに置き場をその場に置いて (`inline`) いくつもの形を 1 枚に並べ、置き場所 (下の中央・狭い幅は下のナビの上) は EdgeCases で撮る。Playground は他の部品と同じく撮影対象外。
- **人間ゲート (機械的に弾く §5-5-1 とは別レイヤー)**: 視覚差分の合否は人間が Chromatic UI でレビュー & accept する。`exitZeroOnChanges: true` のため Actions の `chromatic` job は視覚差分では赤にならず、PR の required check には Chromatic の **"UI Tests"** status を使う (branch protection)。初回 baseline の accept・token 登録 (`CHROMATIC_PROJECT_TOKEN` secret) も人間が行う。
- **意図した見た目の変化は、PR の説明に前後の写真で示す** (#125): Overview は 1 部品 ≒ 1 枚の大きな画像なので、その中の 1px の変化は Chromatic の差分では探しにくい。見た目を変える PR では、変わる部分だけを切り出した「前 / 後」の写真を PR テンプレートの「見た目の変化」に並べ、良し悪しはそこで判断する。Chromatic は「想定外の場所が変わっていないか」の確認に使う (分担)。写真はブランチにコミットし、コミットを指す URL で表示する
- semver: 視覚回帰の CI 追加は消費者向け契約 (§10-6) に影響せず **bump 不要**。ただし Chromatic が検出する**意図しない見た目変化**自体は visual break (§10-2) として CHANGELOG / semver の対象。

### 9-5. 適合率レポート (conformance-report)

既存検査 (`check:contrast` / `check:conventions` / `lint` / Chromatic) はすべて **pass/fail のゲート**で「規約違反が無いか」を測る。`report:conformance` ([`scripts/conformance-report.mjs`](../../scripts/conformance-report.mjs)) は別レイヤーで、**token/utility がどれだけ使われているか (on-system %)** を測る **計測層**。思想は §8-5 の APCA / #58 の ΔEOK warn レンズと同じで、**ゲートではなく常に exit 0**。

- **何を測るか**: 出荷コードの **spacing/サイズ次元** の適合状況。走査範囲は ESLint と一致 (`components/**/*.tsx`、除外 `**/*.stories.tsx` と `components/tokens/**`)。対象 utility は `gap`/`p*`/`m*`/`space-*` と `w`/`h`/`min-*`/`max-*`/`size`。色は ESLint で約 100% 強制済みなので測らない。
- **主指標は「未承認 finding の絶対件数」** (比率は ~96〜99% で張り付き伸びしろが見えないため補助)。各「寸法指定」(utility 1 出現) を 4 分類:
  - **immediate** — スケール値を bracket で書いただけ (`gap-[2px]`→`gap-0.5`)。**ピクセル不変の安全置換**。**ゲート昇格の第一候補**。
  - **near-miss** — 最寄りスケール値との差が **0 < Δ ≤ ε** (既定 ε=2px、`--epsilon` で上書き)。snap すると**描画が変わる** (`mt-[1px]` 1px→`mt-0.5` 2px)。「**修正方向」は候補であって自動修正の指示ではない** — 光学 nudge を機械的に潰さないよう「修正 or 承認」を都度判断する。
  - **off-system** — Δ > ε。該当 token 無し = **穴候補** (スケール拡張 or 設計見直しの入力)。
  - 動的値 (`calc`/`min`/`max`/`clamp`/`var`/`%`/`rem` 等) と非数値 utility (`w-full` 等) は **skip** (分母外、§8-5 の `color-mix` skip と同思想)。
- **承認例外**: 行内 or 直前行に `/* conformance-ignore: <理由> */` を置くと、その finding を**承認済み例外**として母数から外す ([`.storybook/test-runner.ts`](../../.storybook/test-runner.ts) の `COLOR_CONTRAST_EXEMPT` と同じ運用)。光学的微調整 (icon の 1px の整列等) を「承認された設計判断」として恒久的に黙らせる手段。**粒度は行単位** (同一行に複数 finding があると個別注釈で分離できない。要れば行を分割する) — v1 既知の制限。
- **読み方の限界**: `rem`/コンテナ幅 (`min()`/`calc()` 等) を skip するのは spacing 次元での **未測定**であり「合格」ではない。これらは layout token ([`tokens/source/layout.json`](../../tokens/source/layout.json)) を見る **第 2 次元 (phase 2)** で扱う。
- **昇格運用** (#58 の warn→gate と同じ): ある次元の未承認件数が十分小さくなったら `check:*` ゲートへ昇格させ、以降は人手で見ない (§3-7 / §11「ドキュメントで守らせる < lint で弾く」)。
- **出力 / 運用**: コンソール (件数主役 + コンポーネント別) + `conformance/report.json` (機械可読)。`report.json` は **v1 では非追跡** (`.gitignore`、`generatedAt` の diff ノイズ回避) で CI artifact のみ。トレンド (履歴推移) は phase 2。**`verify` には入れない** (verify はゲートの連鎖)。
