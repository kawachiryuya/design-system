# AGENTS.md — AI 向け運用規約

Claude Code / Cursor などの AI コーディングエージェントが本リポを操作する際の **実装ルール** を集約。設計戦略 (なぜ・何を) は [`design-system-strategy.md`](./design-system-strategy.md) を参照。

---

## 1. 新規セッションで最初に読むもの

> ルートの [`CLAUDE.md`](./CLAUDE.md) は本ファイルへのブリッジ (Claude Code の自動読込点) であり、規約の実体は持たない。実装規約の SSoT は本 AGENTS.md と、本ファイルが指す [`docs/agents/`](./docs/agents/) の文書 (場面で読む分の本文)。

1. [`README.md`](./README.md) — リポ全体像とビルドコマンド
2. [`design-system-strategy.md`](./design-system-strategy.md) — Primitives/Composites 構成、common/product 分離、トークン階層
3. 本ファイル — 実装規約と禁則
4. [`tokens/source/semantic-colors.json`](./tokens/source/semantic-colors.json) — semantic 色の構造
5. [`components/primitives/Button/Button.tsx`](./components/primitives/Button/Button.tsx) — Primitive 実装パターンの参照点
6. [`components/composites/Card/Card.tsx`](./components/composites/Card/Card.tsx) — Composite 実装パターンの参照点

**場面で読む文書** — 本ファイルは毎回読む分だけを持つ。下の場面では、作業の前に行き先の文書を開く。見出しと § の番号は本ファイルと行き先で同じで、本文を移した節は、本ファイルの見出しの下に「いつ読むか」と行き先を書いてある。

| 場面 | 読む文書 |
|---|---|
| token を足す・変える / token のカタログ (story・guideline) を書く / テーマ・dark・density を触る | [`docs/agents/tokens.md`](./docs/agents/tokens.md) (§3-1〜§3-9) |
| 部品を新しく作る / 既存の部品の実装・story・guideline を直す / 外から持ち込んだ部品を規約に合わせる | [`docs/agents/components.md`](./docs/agents/components.md) (§5〜§7) |
| 検査を足す・例外を付ける / 狭い幅の story を書く / Chromatic の設定を触る / 見た目を変える PR を出す | [`docs/agents/verification.md`](./docs/agents/verification.md) (§8-4・§9-4・§9-5) |
| CHANGELOG を確定してリリースする / 非推奨にする・消す | [`docs/agents/release.md`](./docs/agents/release.md) (§10-3〜§10-6) |

---

## 2. コンポーネント選択フロー

### 用途別マッピング

| やりたいこと | 第一候補 | 補足 |
|---|---|---|
| 主要アクション | `<Button variant="primary">` | 1 画面に primary は通常 1 個 |
| 副次アクション | `<Button variant="secondary">` | primary と並べて対比 |
| 補助アクション | `<Button variant="tertiary">` | 取り消し / 戻る等 |
| 遷移 / 外部リンク | `<Link>` | `<Button>` ではない |
| 状態通知 (成功/警告等) | `<Alert>` | success/error/warning/info/neutral |
| 補足ラベル | `<Badge>` | 主張の弱い情報マーカー |
| アイコン | `<Icon>` | 直接 SVG 埋込みではなく必ず `<Icon>` |
| テキストの装飾的階層 | `<Typography>` | `<h1>` 直書きより推奨 |
| ローディング | `<Spinner>` または `<Skeleton>` | 待機状態の見せ方で使い分け |
| スクリーンリーダ専用テキスト | `<VisuallyHidden>` | icon-only Button の補助ラベル / live region |
| 確認 (操作を実行する前に確認する。外を押しても閉じない) | `<ConfirmDialog>` | どの幅でも中央のカード。見出し・短い説明・取り消しと確定のボタン (部品が持つ)。戻せない操作は `destructive`。入力があるなら FormDialog |
| 作業 (ひとまとまりの入力をして確定する。外を押しても閉じない) | `<FormDialog>` | 狭い幅 (640px 未満) は画面いっぱい、広い幅は中央の大きいカード (CSS の `sm:` で決まる)。中身は `<form>`、取り消しと確定のフッターは部品が持つ。入力の無い長い中身は入れない (補足は Popover、長い文は別のページ) |
| 補足 (押した要素についての説明・軽い操作。外を押すと閉じる) | `<Popover>` | 狭い幅 (640px 未満) は下から、広い幅は押した要素の近くに出る (部品が決める)。見出しの `title` は必須。確認・重要操作は ConfirmDialog、まとまった入力は FormDialog、選択肢から 1 つ選ぶのは Menu |
| 選ぶ (押した要素に属する選択肢・操作から 1 つ。選んだら閉じる) | `<Menu>` | 狭い幅 (640px 未満) は下から、広い幅は押した要素の近くに出る (部品が決める)。「1 つ選ぶ」(`selected` でチェック) と「操作の一覧」。フォームの欄で値を送るのは Select |
| hover/focus の短い補足 | `<Tooltip>` | Popover 基盤 + `role="tooltip"`/`aria-describedby`。操作・複数行は Popover |
| 一時通知 (いまの操作の結果を一言で) | `useToast()` (`<ToastProvider>` を root に) | 種類は `success`・`error`。1 文 (`message`) + 操作 1 つまで、見出しは無い。置き場所 (下の中央。AppShell の下のナビがあればナビの上、#195)・秒数 (5 秒・操作つき 7 秒・error は消えない)・枚数は部品が決める (#91)。画面に残す知らせは Alert。別の画面への案内には使わない。dialog を開いている間に出しても、その上に見えて押せる (部品が置き場を移す、#169)。FormDialog の中の入力の誤り・保存の失敗は Toast でなく dialog の中の Alert・欄のエラー |
| 要素の縦並び | `<Stack>` | 等間隔で縦積み。spacing は token 経由 |
| 要素の横並び | `<Cluster>` | 等間隔で横並び + 折返し対応 |
| 中央配置 | `<Center>` | 縦横中央、内側コンテナ用 |
| ページ全体の骨格 (header / nav / content / footer) | `<AppShell>` | sticky header + bottom nav + body slot 構造 |
| 左右 2 カラム (main / aside) | `<TwoColumn>` | レスポンシブで縦スタックに切替 |
| 左右の領域分割 (master-detail) | `<SplitPane>` | 固定幅 list pane + 流動 detail pane。リサイズ機能はなし (`listWidth` で固定幅指定) |

**重なって出る部品の規則 (DDR-3、#157)** — 使う側が選ぶのは**役割** (確認・選ぶ・補足・作業) で、どこに出るかは部品が画面の幅から決める (上の表の 4 行)。下から出る形は、外を押すと閉じる軽いもの (Menu・Popover) にだけ使う。出方を選ぶ prop は足さない。

### Primitive vs Composite

判定基準を **構造と状態の 2 軸** で厳密化する (2026-06-04 Phase 1)。

- **Primitive** (`components/primitives/`): **単一の HTML 要素を装飾**する薄いラッパー、かつ **状態管理を持たない**
- **Composite** (`components/composites/`): いずれかを満たす場合
  - 複数の HTML 要素 / Primitive を組み合わせる (例: Switch の `<Label>` + `<button>` 内包)
  - 状態管理を持つ (例: ConfirmDialog の open/close、CheckboxGroup の group state)
  - 振る舞いを持つ (focus trap / portal / animation / overlay 等)

判定の具体例:

| Component | 判定 | 理由 |
|---|---|---|
| Button / Link / Icon / Typography / Label | Primitive | 単一 HTML 要素、状態なし |
| Badge | Primitive | 単一 `<span>`、状態なし |
| Spinner / Skeleton / Divider / VisuallyHidden | Primitive | 単一要素、状態なし |
| Input / Textarea / Image | Primitive | 単一 HTML 要素 (`<input>` / `<textarea>` / `<img>`)、状態は uncontrolled or controlled prop のみ |
| Center / Stack / Cluster | Primitive (Layout) | 単一 `<div>` ラッパーで子要素を flex/grid 配置するのみ、状態なし |
| Switch | Composite | `<Label>` 内包 + `<button role="switch">`、label position 切替 |
| Checkbox / Radio | Composite | `<Label>` + `<input>` + `<FormMessage>` を内包、`CheckboxGroup` / `RadioGroup` で group state |
| ProgressBar | Composite | label + value 表示 + track + fill の **複数 `<div>` / `<span>`** 構造 |
| ConfirmDialog / FormDialog / Toast / Popover / Menu / Tooltip | Composite | portal / focus trap / overlay |
| Card / Tabs / Accordion / Pagination | Composite | 構造の組合せ + 状態管理 |
| AppShell / TwoColumn / SplitPane | Composite (Layout) | 複数 slot (header / nav / main / aside 等) + レスポンシブ振る舞い |

### 禁則

- `<button>` 直接使用禁止 → 必ず `<Button>`
- `<a>` 直接使用禁止 → 必ず `<Link>` (native `<a>` が必須な場面のみ例外)
- 色の primitive 直接指定禁止: `bg-blue-500` / `bg-primary-600` / `bg-teal-500` (hue 直参照) → §3 の semantic 色を使う
- インラインスタイルでの色指定禁止: `style={{ color: '#xxx' }}`

### スタイリング3規律 (A2 配信 / 将来の scoped CSS・WC 化の前提)

配信を Tailwind 非依存化 (A2) しても、将来の component-scoped CSS 生成 / Web Components 化を**ほぼゼロコストで「将来実行可能」に保つ**ための著者規律。属性駆動 + トークン経由にしておけば、将来 `tv` config → `data-*` キーの scoped CSS への変換が機械作業になり、変換後の値もすべて `var()` 参照 = themeable に保たれる。

1. **色は必ず semantic トークン経由。** 生 hex・arbitrary 色 (`bg-[#...]`)、**primitive hue 直参照 (`bg-teal-500`)** も禁止 (§3 / §3-7 で lint 強制)。直値は生成 CSS に焼き付き、ブランド override に追従しない。
2. **コンポーネント状態は `data-*` 属性で駆動。** `open` / `loading` / `selected` / `checked` / `disabled` 等は class を条件付加 (`checked ? 'bg-x' : 'bg-y'`) せず、要素に `data-state="open"` / `data-loading` 等を付け、`data-[state=open]:` / `data-[loading]:` の variant で当てる。DOM 契約が属性ベースになり、scoped CSS 生成・WC 化がほぼ機械作業になる (著者の手間は tv boolean variant とほぼ同じ)。
3. **動的な値は inline style でなく CSS 変数で。** floating-ui の位置や progress の % は `style={{ '--progress': pct } as React.CSSProperties}` で渡し、CSS 側はトークン参照のままにする。themeable な部分を CSS に残せ、Shadow DOM にもそのまま移植できる。

> 状態の「class 条件付加」検知の自動化は難しいため、規律 2 は当面**規約 + レビュー運用** (規律 1 は §3-7 lint で機械強制)。移行は §7 の手順で 1 コンポーネント = 1 PR で段階的に進める。出荷する `data-*` 属性名は silent-break 面 (§10-2)。

> **配信ベースリセットの scope (#76, C-scoped)**: 各コンポーネントの最外要素と overlay (ConfirmDialog / FormDialog / Popover 等) には識別属性 **`data-ds-root`** を付ける。配信 `styles.css` の最小ベース (box-sizing/border/form 正規化) は `:where([data-ds-root]…)` に scope され、消費者の素の要素には触れない。完全カプセル化 (D) の保留判断・forcing function は [`design-system-strategy.md`](./design-system-strategy.md) ロードマップ節を参照。`check:styles` が global footprint の再混入をガードする。

> **出荷する非 utility の CSS は preset に書く (#178)**: 部品の動きに要る utility でない CSS (Checkbox / Radio の印・`@keyframes` など) は `tokens/preset.cjs` に書き (正本はそこだけ)、Storybook や `styles/dist.css` の入力 CSS に足さない。入力 CSS にだけ書くと、preset で使う利用側 (README のモード 2) に届かない。2 つの配信の形の両方に届くことは、`check:styles` (モード 1、`dist/styles.css`) と `check:preset-styles` (モード 2 の最小ビルド) が、同じ一覧 ([`scripts/component-css-rules.mjs`](./scripts/component-css-rules.mjs)、セレクタと効いている宣言) で守る。規則を足す・変えるときは一覧も変える。

---

## 3. トークン参照ルール

### トークン階層

```
tokens/source/colors.json          ← primitive tokens (hue 名 × 10-step scale: teal-50〜900 等)
tokens/source/semantic-colors.json ← semantic tokens (WHERE × WHAT)
   └ value で primitive を参照、description で意味付け
tokens/build/variables.css         ← Style Dictionary で自動生成された CSS 変数
tokens/preset.cjs                  ← Tailwind preset、各 PJ tailwind.config.js が継承
```

### 参照優先順位 (厳守)

1. **Semantic を最優先**: `bg-surface-primary` / `text-onSurface` / `border-border-default`
2. **Primitive 直参照は禁止**: PJ override 互換性のため
3. **インラインスタイルでの色指定は禁止**

### 例

```tsx
// ✅ OK
<div className="bg-surface-primary text-onSurface-inverse">CTA</div>
<div className="bg-surface-success-muted border border-border-success-muted">成功</div>

// ❌ NG
<div className="bg-primary-600 text-white">CTA</div>
<div style={{ backgroundColor: '#008965' }}>CTA</div>
```

### トークン参照の使い分け

- **TypeScript / 型付き参照**: `import { COLORS, SPACING } from '../tokens'` → `tokens/index.ts` 経由
- **CSS 変数**: `var(--color-surface-primary)` → `tokens/build/variables.css` を `@import`
- **Tailwind**: `tokens/preset.cjs` 経由。各 PJ の `tailwind.config.js` で `presets: [require('.../tokens/preset.cjs')]` で継承

### semantic token を定義するときの規約

token を足す・変えるときに読む: [`docs/agents/tokens.md`](./docs/agents/tokens.md)。ここには番号と要点だけを残す (§3-2 のホバーとフォーカスの規則は、部品を書くたびに使うので全文を残す)。

- **3-1. value は必ず primitive 参照、生 hex は禁止** — `{color.X.Y}` で書く。brand を変えるときに上書きする段もここ
- **3-2. 透過オーバーレイは `color-mix()` で primitive と連動させる** — 定義の書き方と state token の命名 (`state.{state}-{role}`) は行き先。使う側の規則は下の 2 つ
- **3-3. `bg.default` は brand から独立した中性 canvas**
- **3-4-2. Surface 階層** — `bg.default` → `surface.default` (utility は `bg-surface`) → `surface.subtle`
- **3-4-3. Container ペアパターン (Material 3 流の精神を本リポ命名で実現)** — 濃い面は `surface.{role}` + `onSurface.inverse`、薄い面は `surface.{role}-muted` + `onSurface.{role}`。無効でないものに `surface.disabled` を借りない
- **3-5. Primitive Color は hue 名、role 名は Semantic 層に集約**
- **3-4. semantic-only スケール (z-index / opacity / focus-ring)** — `z-modal` / `opacity-disabled` のように役割名で書き、生の数値で書かない

**ホバーの規則 (DDR-1、#109)** — ホバーの表現はシステム全体で 1 文に揃える。**押せるものにだけ**付ける (`aria-current` の Pagination のような押せない要素には付けない):

- **白地 → brand 8%** (`state.hover-primary`、active は 12%)。Secondary / Tertiary Button・Pagination・Accordion・FilterChip・Segmented 未選択・メニュー項目・Link (色を問わず)・Breadcrumb・Tabs・Card。文字色・枠線は**同時に変えない** (1 部品 1 表現)
- **エラー系 → error 8%** (`state.hover-error`)。Destructive Button・削除のメニュー項目
- **濃い塗り・役割色の面 → 黒 8%** (`state.hover`)。Primary Button・選択中の Toggle / Segmented・Alert の閉じるボタン・Toast のボタン (濃い面 `surface.neutral-strong`・赤い面 `surface.error` の上。黒 8% はそれぞれ 1.08:1・1.14:1 でほとんど見えないが、規則は変えない。#91)
- **例外は入力欄だけ**: Input / Select / Textarea / NumberInput の枠は「枠線を一段濃く」(`hover:border-border-strong`)。塗ると選択済みに見えるため
- **小さい部品** (Checkbox / Radio / Switch) は中に重ねられないので**外側 4px の輪** (`hover:shadow-[0_0_0_4px_var(--color-state-hover-primary)]`)
- **影はホバーに使わない** (影は ConfirmDialog / FormDialog / Popover / Toast / Card elevated のような「浮いている層」の高さ表現)
- 重ね方の実装: 下地に `bg-*` があり hover で置換したくない面は `shadow-[inset_0_0_0_9999px_var(--color-state-*)]` (Button)、resting shadow を持ちうる面は `after:` 擬似要素 (Card)、それ以外は `hover:bg-state-*`。見え方は同じで、どれでもよい
- リンクの下線は**常時** (`Link` の `underline` 既定 = `always`、Breadcrumb も)。ホバーは下線を足すのではなく上の規則で面を重ねる

**フォーカスの規則 (DDR-2、#131)** — フォーカスの輪は **`border.focus` の 2px**。**外側に出す余地があれば「外側＋すき間 2px」、無ければ「内側」**。**フォーカスが来る所には必ず出す**。キーボードで操作する人が、どの面の上でも「今どこにいるか」をすぐ見つけられ、ホバー・選択中・エラーと見分けが付くことが目的:

- **形は utility で選ぶ** (preset が生成。出る条件 `:focus-visible` を中に持つので、部品は `focus-visible:` を付けずに 1 つ書くだけ):
  - `focus-ring` — **外側 2px＋すき間 2px** (既定)。Button・Link・入力欄 (Input / Textarea / Select / SearchBar の入力欄)・Checkbox・Radio・Switch・Card (押せるもの)・Pagination・Breadcrumb・ToggleButton・FilterChip・Alert の閉じる
  - `focus-ring-inset` — **内側 2px**。外側に余地が無い (枠の中に詰まっている・端で切れる) 要素: NumberInput の ±・SegmentedControl の未選択・SearchBar のクリア・Accordion の見出し・Tabs のタブ・Menu の項目、と**フォーカスが来るだけの領域** (Tabs のパネル・SplitPane の領域・中に押せるものが無い Popover のパネルと、狭い幅の下から出る面)
  - `focus-ring-on-fill` — **濃い塗りの内側**。白 (`onSurface.inverse`) で、縁から 2px 内側 (塗り → 白い輪 → 塗り)。白い輪は塗りに挟まれないと白地に溶けるため。SegmentedControl の選択中と、Toast のボタン (濃い面・赤い面の上では `border.focus` が 1.62:1・1.21:1 で見えない、#91)
- **色は `border.focus` の一色**。エラー時 (Button destructive / エラーの Checkbox・Radio・入力欄) も、Alert の閉じるも同じ (濃い塗りの面の上だけは `focus-ring-on-fill` の白。Toast のできなかった、の赤い面も)。輪は「今ここ」だけを表し、エラーは枠線と文言で表す。**すき間は塗らない** (下の面の色が見える。outline で描くので自然にそうなる)
- **入力欄も例外にしない**: 外側の輪で、フォーカスで枠線の色は変えない (エラーの赤い枠線と輪が別々に見える)。文字の入力欄はブラウザがクリックでも `:focus-visible` にするので、入力欄はクリックでも出る
- **フォーカスは輪だけ、ホバーは塗りだけ** (メニューの項目など矢印キーで動くものも)。塗り＝ポインタ、輪＝キーボードの現在地
- **ポインタ (指・マウス) で開いた重なり (Menu・Popover・ConfirmDialog・FormDialog) の中では、キーが押されるまで輪を出さない。フォーカスは移す** (DDR-3、#157)。重なりの外側に `data-ds-hide-focus-ring` を付けると、preset の `focus-ring*` がその中で輪を出さない (ブラウザ既定の輪も)。`:focus-visible` の判断はブラウザごとに違う (iOS の Safari は指で開いても出す) ので、部品が「どうやって開いたか」(入口の click の `detail`) を持って決める ([`components/_internal/useHideFocusRingUntilKey.ts`](./components/_internal/useHideFocusRingUntilKey.ts))。キーボード・読み上げの「実行」・外から `open` で開いたときは、はじめから出す。**閉じて入口に戻したフォーカスも同じ**: ポインタで閉じたとき (外を押す・帯を引く・閉じるボタンや項目を指・マウスで押す) は、入口にこの属性を付け、次にキーが押されるか入口からフォーカスが外れるまで輪を出さない (`hideFocusRingUntilKeyOrBlur`、同じファイル)。キーボード (Esc・Tab・Enter / Space で選ぶ)・読み上げの「実行」(click の `detail` 0)・幅が変わって閉じた・外から `open` を閉じたときは、今までどおり出す。**入口を持たない ConfirmDialog・FormDialog** (使う側が `open` で開く) は、入口の click の代わりに**開いた・閉じた瞬間の直前の操作**で決める (文書の `pointerdown`・`keydown`・`click` の `detail` を覚える。[`components/_internal/inputModality.ts`](./components/_internal/inputModality.ts)): 指・マウスなら出さない、キー・読み上げの「実行」・まだ何も操作が無い (ページを開いた直後に `open` で開いた。story の Overview) なら出す。Menu の項目を指で選んで開いた確認は「指で開いた」になる
- **フォーカスが来るだけの領域**は、内側に輪が入るだけの余白を持たせる (中身を輪に重ねない。Tabs のパネル 16px、SplitPane の領域 8px)
- **内側の輪の角は、接している枠の角丸に沿わせる** (`rounded-inner-sm` / `rounded-inner-md` = 枠の角丸 − 枠線 1px)。Accordion の見出し・NumberInput の −
- **ホバーと重なったときは何も足さない** (フォーカスの輪が上。すき間にホバーの色が見える)
- **書かない**: `focus:outline-none` / `focus-visible:ring-*` / `ring-offset-*` / `focus:bg-*` / `focus:border-*` などの直書き (lint が弾く、§3-7)。輪の見た目を product で変えるときは CSS 変数 (`--focus-ring-width` / `--focus-ring-offset` / `--color-border-focus`) を上書きする
- 目標: WCAG 2.4.13 (Focus Appearance、AAA) 相当を目安にする (準拠は名乗らない)。AA の 2.4.7 (見える) と 1.4.11 (非テキスト 3:1) は必ず満たす (`border.focus` × 各下地を `check:contrast` が検査)
- **検査**: 書き方は lint が縛り (§3-7)、描画後に輪が出ているか (形・太さ・色) は部品の story を Tab で進む検査が確認する (§8-4、`test-storybook`。`verify` には入らない)

### サイズスケール内の `md = default` 規約

サイズの段を足す・変えるときに読む: [`docs/agents/tokens.md`](./docs/agents/tokens.md)。書くときの要点: `size` は `sm / md / lg` (`small` / `medium` / `large` と書かない)。16px は `md` (`text-base` は無い)。font-weight は `regular / medium / bold` の 3 段 (semibold は無い)。`rounded` は `rounded-md`、`shadow` は `shadow-md` と同じ。

#### density は size 段と直交する大域モード (#61)

density を触るときに読む: [`docs/agents/tokens.md`](./docs/agents/tokens.md)。**compact を 4 つ目のサイズ段にしない** (同じ `md` の token の値を `[data-density=compact]` の下で再定義する)。

### 例外

PJ 側 (本リポを依存として使う product 側) で、ブランド固有の見栄え調整のために primitive スケールを extend する場合は OK (ただし semantic を上書きする方を推奨)。

### 3-6. Token Catalog Story / Guideline の規約

[`components/tokens/`](./components/tokens/) のカタログ (story・guideline) を書くときに読む: [`docs/agents/tokens.md`](./docs/agents/tokens.md)。component とは別構造で、component 規約 (§5) は適用しない。

### 3-7. lint が強制する規約 (`npm run lint`)

[`eslint.config.mjs`](./eslint.config.mjs) で、これまでドキュメント任せだった規約の一部を機械強制する (CI の Lint ステップで違反 PR をブロック)。

- **生 hex / 色 bracket 禁止** (§3): 出荷される component 実装 (`components/**/*.tsx`。stories / tokens カタログ / `.storybook` 設定は対象外) の `className` 等に `#xxxxxx` / `[#xxx]` / `[rgb(...)]` / `[hsl(...)]` を書くと error。semantic token を使う。**spacing/サイズ bracket (`w-[44px]`) は意図的利用のため対象外**
- **primitive hue 直参照禁止** (§3 / スタイリング3規律): `bg-teal-500` / `text-neutral-200` / `border-red-700` のような `{utility}-{hue}-{shade}` (hue = teal/neutral/green/red/orange/blue) を書くと error。semantic token (`bg-surface-primary` / `text-onSurface-subtle` 等) を使う。string literal / template literal の両方を検知 (JSDoc コメント内の反例は AST 対象外なので可)
- **`@/` エイリアス import 禁止** (§4 依存): `components/**` からの `@/...` import は error (相対 import か `@sb-blocks` を使う)
- **primitive typography 直参照禁止** (#109 Typo-2): 出荷コンポーネントに `text-{xs〜5xl}` / `leading-*` / `tracking-*` を書くと error。semantic の text style `type-{role}` (`type-section-title` / `type-body` / `type-supporting` / `type-control-md` / `type-label` / `type-caption`。見出しは hero / page / section / item の役割名、本文は body (16) / supporting (14) の 2 つ。size + 行間 + weight + 字間を 1 クラスで持つ、preset が components 層に生成) を使う。weight の `font-{weight}` は type-* の上書き (Typography の weight prop 等) として可。例外は container 比で決まる文字 (Avatar の initials) のみで、理由付き `eslint-disable`
- **story・`.storybook`・guideline の文字も `type-*`** (#145): 部品の story (`components/**/*.stories.tsx`)・`.storybook/**` の ts / tsx・mdx (`components/**/*.mdx` / `.storybook/**/*.mdx`、guideline や Principles) も、上と同じく `text-{xs〜5xl}` / `leading-*` / `tracking-*` を直書きせず `type-*` で書く。見本は人にも AI にも写されるので、見本が直書きだと出荷コンポーネントにも直書きが写る。tsx は lint が、mdx は `check:mdx-typography` ([`scripts/check-mdx-typography.mjs`](./scripts/check-mdx-typography.mjs)、eslint は mdx を読まないので `className` の中だけを見る。散文の「text-sm」などの言葉は対象外) が弾く。パターンは両方とも [`scripts/typography-pattern.mjs`](./scripts/typography-pattern.mjs) を読む。どちらも Tokens のカタログ (`components/tokens/**`) は対象外。**わざと残すときは理由を書いて外す**: tsx は `eslint-disable-next-line no-restricted-syntax -- <理由>`、mdx は同じ行か直前の行に `{/* type-ignore: <理由> */}` (理由の無い印・何も外していない印も落ちる)。今の例外は 3 か所 (Cluster の story の「高め」・Typography の guideline の Don't・Card の guideline の KPI の値)。置き換え方と対象外は下の「story と guideline の文字の置き換え」
- **文字の直書きの検査が見る範囲** (#155): 上の 2 つは、名前の段に加えて、任意の値 (`text-[13px]` / `leading-[1.2]`) と variant 付き (`md:text-sm`) も落とす。`text-[…]` の色は対象外 (色なのに落ちたら `text-[color:…]` と型を書く)。拾うもの・拾わないもの・mdx の読み方の細部は [`docs/agents/tokens.md`](./docs/agents/tokens.md)
- **フォーカスの表現は `focus-ring*` だけ** (DDR-2 #131): 出荷コンポーネントに `outline-none`・フォーカスの variant 付きの `ring-*` / `outline-*` / `border-*` / `bg-*` / `shadow-*`・`ring-inset`・`ring-offset-*` を書くと error。フォーカスの variant は `focus:` / `focus-visible:` / `focus-within:` と、その `peer-` / `group-` 版 (`group-focus/name:` も)、arbitrary の `[&:focus-visible]:` 等 (#139)。`focus-ring` / `focus-ring-inset` / `focus-ring-on-fill` のどれか 1 つを使う (§3-2「フォーカスの規則」)。フォーカスと関係ない ring (Avatar の `ring-2 ring-surface`) は対象外
- **書いた utility は CSS を生成していなければならない** (`npm run check:utilities`、[`scripts/check-utilities.mjs`](./scripts/check-utilities.mjs)、lint ではなく verify の check): 出荷コンポーネントの string literal 内の utility 候補を配信 CSS と、stories / `.storybook` / mdx の `className` を Storybook CSS と突き合わせ、生成されていないクラス (= preset に写像が無い / token 名と違う / Tailwind 既定が上書きで消えている) があれば error。対象は色・タイポ・枠・影・角丸に加え、余白・寸法・位置 (`p*` / `m*` / `w` / `h` / `min-*` / `max-*` / `size` / `inset` / `top` 等、#125)。spacing はトークンのスケールで上書きしているので、スケールに無い段 (`w-56` 等) は生成されない。Tailwind 既定の `px` も同じ理由で無い (`mt-px` は書けない。1px が要るときは `mt-[1px]`)。`border-border-default` (#107) / `text-onSurface-subdued` / `font-normal` / `ring-current` / Do/Don't の `bg-success-500` (#109) の再発防止。動的に組み立てるクラスは検査できないので、`${}` を含む template は skip、意図的な例外は同じ行に `utility-ignore: <理由>`
- **react-hooks**: `rules-of-hooks` (error) / `exhaustive-deps` (warn)。意図的な dep 省略は `// eslint-disable-next-line react-hooks/exhaustive-deps` + 理由コメントで明示
- **storybook recommended**: play 関数の `await` 漏れ、story 命名規約 等

新しい規約を機械化したくなったら、まず本ルールに足せるか検討する (「ドキュメントで守らせる」< 「lint で弾く」)。

#### story と guideline の文字の置き換え (#145)

story・guideline の直書きを `type-*` に置き換えるときに読む: [`docs/agents/tokens.md`](./docs/agents/tokens.md) (置き換えの表、残すときの書き方、対象外)。大きさではなく**役割**で選ぶ。表で決まらない箇所は置き換えずに残し、理由を書いて検査から外し、PR に一覧で書く。

### 3-8. テーマ契約 — 三層 themeable モデル (#59)

テーマ (ブランドの上書き) を触る・semantic の color token を足すときに読む: [`docs/agents/tokens.md`](./docs/agents/tokens.md)。**token を足すときは層 (必須・任意・固定) を決めて [`tokens/theme-contract.json`](./tokens/theme-contract.json) にも追記する** (`check:theme-contract` が弾く)。必須層の追加は MAJOR、任意層の追加は MINOR (§10-6 (b))。

### 3-9. 軸の変数命名規約 — brand × mode × density (#60)

dark・density・ブランドの軸を触るときに読む: [`docs/agents/tokens.md`](./docs/agents/tokens.md)。**軸は同名の semantic 変数を別セレクタ (`[data-mode=dark]` 等) で再定義する。軸別の変数名 (`--color-surface-primary-dark` 等) を作らない。**

---

## 4. ビルドコマンド

| コマンド | 用途 |
|---|---|
| `npm install` | 依存インストール |
| `npm run tokens:build` | Style Dictionary でトークンを `tokens/source/` から `tokens/build/` へビルド |
| `npm run tokens:watch` | トークンソース変更を監視して自動ビルド |
| `npm run tokens:typecheck` | `tokens/index.ts` の型整合性をチェック |
| `npm run storybook` | Storybook ローカル起動 (http://localhost:6006) |
| `npm run build-storybook` | Storybook 静的書き出し (`storybook-static/`) |
| `npm run build` | コンポーネント + tokens の TS コンパイル (→ `dist/`) |

### 4-1. 単一コンポーネントの内側ループ

エージェントの内側ループ (1 コンポーネントの修正→検証の反復) は**秒単位**であるべき。全リポジトリ走査 (typecheck / build-storybook は重い) をイテレーションごとに払わない。

| 用途 | コマンド |
|---|---|
| イテレーション中の lint (スコープ版) | `npx eslint components/<layer>/<Name>/` |
| イテレーション中の test (story 絞り込み) | `npm run test-storybook:local -- <Name>` (要 `build-storybook` 済み) |
| **コミット前の最終確認 (全体)** | `npm run verify` |
| 視覚・a11y も含む全確認 | `npm run verify:full` |

- `npm run verify` = `tokens:build → check:preset-deps → check:contrast → check:links → check:refs → lint → check:mdx-typography → check:conventions → typecheck → check:styles → check:preset-styles → check:utilities → check:theme-contract` (**安い順 fail-fast**)。`verify:full` はこれに `build-storybook + test-storybook:local` を足す。
- `typecheck` は incremental (`.tsbuildinfo`) のため 2 回目以降が速い。
- **イテレーション中はスコープ版、全体走査はコミット前のみ** という方針を守る。

---

## 5. コンポーネント実装規約 (新規・既存共通)

部品を新しく作る・既存の部品の実装・story・guideline を直すときは、作業の前に [`docs/agents/components.md`](./docs/agents/components.md) を開く。新規追加・既存移行どちらも **本セクションが規約の SSoT** で、本文は行き先にある。進め方は §6 (新規) / §7 (既存)。下は見出しと、機械で弾けない要点。

### 5-1. 4 ファイル構成

`ComponentName.tsx` / `.stories.tsx` / `.guideline.mdx` / `index.ts`。担当範囲を重複させない。配置は §2 の Primitive vs Composite 判定に従う。本文: [`docs/agents/components.md`](./docs/agents/components.md)

### 5-2. `.tsx` の規約

`.tsx` を書く・直すときに読む: [`docs/agents/components.md`](./docs/agents/components.md)。機械で弾けない要点: Props の説明は `.tsx` の JSDoc だけに書く (`argTypes` に `description` を書かない) / styling は `tailwind-variants` (`tv`) / 状態は `data-*` 属性 + variant で表し、class を条件で付け替えない / module・render スコープで `window`・`document` を触らない / `'use client'` は hook・自前の event handler・Context Provider を持つ部品にだけ付ける。

### 5-3. `.stories.tsx` の規約 — VR 集約モデル (固定 3 節)

story を書く・直すときに読む: [`docs/agents/components.md`](./docs/agents/components.md)。全コンポーネントで Playground (撮影しない) / Overview (props で作れるパターンを 1 枚に凍結) / EdgeCases (Controls で再現できない構造的なケースだけ。任意) の 3 節。Playground と Overview は省略しない。`tags: ['autodocs']` は付けない。

### 5-4. `.guideline.mdx` の規約 — Docs を兼ねるテキスト中心ページ

guideline を書く・直すときに読む: [`docs/agents/components.md`](./docs/agents/components.md)。`<Meta of={Stories} name="Guideline" />` と直下の `<GuidelineToc>`、概要 / Props / Do / Don't / アクセシビリティ / 関連 の 5 節。Do / Don't は本物のコンポーネントを描き、Don't には理由を書く。

### 5-5. 完了条件 (受け入れ基準)

PR を出す前に読む: [`docs/agents/components.md`](./docs/agents/components.md)。CI が機械的に保証する項目と、人間がレビューで判断する項目に分ける。

#### 5-5-1. CI が保証する (機械的に弾く)

CI は `npm run verify` を 1 ステップで呼ぶ。**検査を足すときは `package.json` の `verify` に足す** (CI の設定に個別に並べない)。検査の一覧と、それぞれが守るもの: [`docs/agents/components.md`](./docs/agents/components.md)

#### 5-5-2. 人間が判断する

API 設計 / 配置判断 / 標準ストーリー構造 / Docs 内容 / UX 妥当性。観点の中身: [`docs/agents/components.md`](./docs/agents/components.md)

---

## 6. 新規コンポーネント追加の進め方

新しい部品を足すときに読む: [`docs/agents/components.md`](./docs/agents/components.md)。§5 の規約に従って 4 ファイルを揃える。雛形は Button をコピー。

### 6-1. 始め方

配置判断 (§2) → 雛形コピー → 実装 (§5-2〜§5-4) → 検証 (§5-5・§9)。本文: [`docs/agents/components.md`](./docs/agents/components.md)

### 6-2. 新規追加時の依頼プロンプト例

本文: [`docs/agents/components.md`](./docs/agents/components.md)

---

## 7. 既存コンポーネントの標準ストーリー構造への移行手順

外から持ち込んだ部品を §5 の規約に合わせるときに読む: [`docs/agents/components.md`](./docs/agents/components.md)。全 45 部品は §5-3 の 3 節構成に移行済み。下の §7-1〜§7-10 の本文は、すべて行き先にある。

### 7-1. 進める単位

**1 コンポーネント = 1 PR / 1 commit**。Primitives → Composites の順 (依存方向)。

### 7-2. 監査 (5 分)

### 7-3. `.tsx` のリファクタ (必要時のみ)

### 7-4. `.stories.tsx` の書き直し

### 7-5. `.guideline.mdx` の作成 / 書き直し

### 7-6. 旧 `*.md` の削除

### 7-7. 検証

### 7-8. PR / コミットメッセージ

### 7-9. よくある詰まりどころ

story・guideline が思ったとおりに出ないときに読む (症状と対処の表): [`docs/agents/components.md`](./docs/agents/components.md)

### 7-10. VR 集約モデルへの移行手順 (Playground / Overview / EdgeCases)

移行の記録。overlay / portal 系は開いた状態を Overview に静的に置く、レイアウト系は EdgeCases を `[375, 1280]`・Overview を `[1280]` で撮る、の 2 つは今も使う (§9-4)。本文: [`docs/agents/components.md`](./docs/agents/components.md)

---

## 8. アクセシビリティ前提

WCAG 2.1 の POUR 原則 (Perceivable / Operable / Understandable / Robust) に従い、**Level AA を最低目標** とする。設計判断の背景は [`design-system-strategy.md`](./design-system-strategy.md) の「設計原則」を参照。

### 8-1. 基本前提

- **フォーカスの輪**: フォーカスが来る要素には必ず `focus-ring` / `focus-ring-inset` / `focus-ring-on-fill` のどれかを付ける (どれかは §3-2「フォーカスの規則」)。`outline: none` で消すだけの指定は禁止 (フォーカスインジケータ削除 = WCAG 2.4.7 違反、lint が弾く)
- **最小タッチターゲット**: 44x44px (WCAG 2.5.5 AAA)、隣接要素との間隔 8px+
- **セマンティック HTML**: `<button>` / `<a>` / `<label>` を Primitive 内で適切に使用
- **aria 属性**: 状態を持つコンポーネント (Tabs, Pagination, Switch 等) は aria-* を実装済み
- **ホバー依存禁止**: hover でしか出ない操作要素は作らない (タッチで操作不能)

### 8-2. キーボード操作とフォーカス順序

- すべてのインタラクティブ要素は **Tab / Shift+Tab / Enter / Space / Escape** で操作可能
- `tabindex` は **0 または -1 のみ**。`1` 以上は予測不能のため禁止。視覚順序と DOM 順序を一致させ tabindex で順序制御しない
- **領域そのものに Tab で止めるのは、止める理由があるときだけ** (#136): 理由は (a) 中身が Tab で来られる要素で始まらないタブのパネル (中に押せるものが無い、または文章などの後に押せるものがある。WAI-ARIA APG のタブの作法と同じ。Tab だけで進む読み上げの人が文章を飛ばさないため)、(b) 実際に縦か横にスクロールでき、かつ中に Tab で来られる要素が無い領域 (キーボードでスクロールするため。axe の scrollable-region-focusable と同じ条件) の 2 つ。「Tab で来られる」には `:disabled` (`<fieldset disabled>` の中を含む)・`visibility: hidden`・閉じた `<details>` の中 (その summary を除く)・inert の中・表示されないものを数えない。領域そのものにフォーカスがある間は tabindex を外さない (外すとフォーカスが body に飛ぶ。フォーカスが外れたときに外す)。`tabIndex={0}` を固定で書かず、[`components/_internal/useFocusStop.ts`](./components/_internal/useFocusStop.ts) で描画後に測る (中身の変化・リサイズに追従する。Tabs のパネル / SplitPane の領域)。意味のない所にフォーカスが来ると、キーボードの人は何もできないまま Tab を 1 回余計に押す。止まるかどうかで中身が動かないよう、輪のための余白は止まらないときも同じにする
- ↑↓←→ での内部移動: Tabs / Radio / Menu 等の同列要素を持つ composite で実装 (各 component の guideline のアクセシビリティ節に操作を書く。自前で実装している部品 (Tabs / Menu / SegmentedControl) は Playground の play test で確認する。ネイティブの radio に任せている Radio は対象外)
- ヘッダーの大きいページでは「メインコンテンツへスキップ」を `<a href="#main">` で先頭に置く

### 8-3. フォーカス管理

- **インジケータ**: 2px の outline、下地との差 3:1 以上 (WCAG 1.4.11)。太さは 2.4.13 (AAA) 相当を目安にする。形は 3 つで、どれを使うかは §3-2「フォーカスの規則」。2.4.11 (AA) は「フォーカスが隠れない」(sticky ヘッダー等で覆わない)
- **トラップ (ConfirmDialog / FormDialog)**: ネイティブ `<dialog>.showModal()` を使えばブラウザ標準でトラップ + Esc + 閉じ後 trigger 復帰。2 つの部品は共通の土台 ([`components/_internal/DialogBase.tsx`](./components/_internal/DialogBase.tsx)) に乗り、外を押しても閉じず、Esc は取り消しとして閉じる要求 (`onClose`) を出す。自前 modal は同等の挙動を実装
- **modal の dialog を開いている間に出す部品 (Toast)**: dialog の外の要素は、一番上の層 (`popover`) に出しても押せない・フォーカスが入らない・読み上げられない (inert。Chromium で測った、#169)。押せる必要があるものは、開いている間だけ一番上の dialog の中へ置き場を移す (Toast の `useAboveModalDialogs`)。使う側に「dialog の中では使わない」と覚えさせない。部品が自分で置き場を移して dialog の中に入るものの押せる要素は、dialog の × と同じ読み上げ名にしない (Toast の閉じるは「通知を閉じる」。同じ名前が 2 つあると、読み上げで区別できず、名前で探すテストも落ちる。使う側が dialog の中に置く Alert の閉じるは、この決まりの対象にしていない: 今は「閉じる」のまま)
- **閉じた後のフォーカスの戻り先 (`returnFocusRef`)**: 開く前の要素が閉じた後に残らないとき (狭い幅の Menu の項目から ConfirmDialog を開いた等。Menu の面は閉じているので、ブラウザは body に戻す) は、`returnFocusRef` に入口を渡す。戻すのは、閉じたときにフォーカスが dialog の中か body のときだけ (下から出る面 `BottomSheet` と同じ線)。Menu・Popover の入口に付けた `ref` は入口の要素を指す
- **自分で消える部品の中にフォーカスがあるとき (Toast、#176)**: 消える・閉じる前に、出したときにフォーカスがあった要素へ戻す。その要素が消えた・押せない (dialog の後ろ) ときは、部品に入る直前の要素、それも無ければ部品がいる dialog へ戻す (body に落とさない)。指・マウスで閉じたときは、戻した要素にキーが押されるまで輪を出さない (`hideFocusRingUntilKeyOrBlur`)
- **動的コンテンツ追加時**: 追加要素に focus 移動 (例: 検索結果リスト)
- **動的コンテンツ削除時**: 削除アイテムの **論理的な次** (なければ前) に focus 移動。`<body>` 戻りを避ける
- **ページ遷移時**: 先頭または `<main>` に focus を戻す

### 8-4. a11y 自動検証 (axe) と例外の付け方

story に検査の例外を付ける / 幅で構造が変わる story・狭い幅の play (`Narrow*`) を書く / axe やフォーカスの輪の検査で落ちた、のときに読む: [`docs/agents/verification.md`](./docs/agents/verification.md)。要点: CI の Run Storybook tests が、全 Story を test-runner + axe で見て、部品の story では Tab で来る要素のフォーカスの輪も見る (既定の幅は 1280px)。違反は「直す」が既定で、**例外は必ず理由を残して**付ける。play は幅ごとに story を分ける。**狭い幅でだけ出る押せる要素・面を足したら、撮影する story の `chromatic.viewports` にその幅があること (無ければ検査は見ない) と、その操作を守る `Narrow*` の story があることを確認する**。

### 8-5. コントラスト基準 (WCAG 2 床 + APCA レンズ)

コントラストは **WCAG 2.2 AA を機械強制の床、APCA Lc を設計レンズ** とする二層方針で運用する。

- **適合基準 (床)**: WCAG 2.2 AA。テキスト 4.5:1、大きいテキスト (24px 以上、または太字 18.66px 以上) と非テキスト (UI 部品・アイコン・グラフィック) は 3:1。`check:contrast` (§5-5-1) が機械的に強制し、例外はない。
- **設計基準 (レンズ)**: APCA Lc。適合判定には使わず、(1) AA を通るペア内の読みやすさ比較、(2)「AA は通るが知覚的に不十分」の警告、(3) ダークモード設計指針、に使う。
- **条件付きペア**: 4.5:1 未満かつ 3:1 以上のペアは「条件付き合格」とし、大きいテキスト・非テキスト・装飾/ロゴ/disabled のみに使用を限定する (WCAG 2 自身の例外条項であり、基準の改変ではない)。
- **禁止**: 「APCA を満たすので AA 未満でも可」という運用 (適合は計算式で判定され、APCA に救済条項はない)。

**条件付きペアの可否 (機械可読)**:

| 区分 | 閾値 | 使用可能な場所 |
|---|---|---|
| 合格 | ≥ 4.5:1 | 全テキスト |
| 条件付き | ≥ 3:1 | title 系 text style (全段 bold 20px 以上) / 太字 18.66px 以上 / アイコン・グラフィック・UI 境界線 / 装飾・ロゴ・disabled |
| 不合格 | < 3:1 | 使用不可 (装飾・ロゴ・disabled を除く) |

**APCA Lc 参考目標 (警告基準であり、ゲートではない)**:

| タイポトークン | APCA Lc 参考目標 |
|---|---|
| body / supporting / label / control | Lc 75 以上 |
| title 系 (hero / page / section / item) | Lc 60 以上 |
| caption / 補助テキスト | Lc 60 以上 (太字推奨) |
| 非テキスト | Lc 45 以上 |

**ゲートは WCAG 2 のみ**。APCA Lc は `check:contrast` のレポートに warn (exit 0) として出るだけで CI を fail させない。検証は §5-5-1 の `check:contrast`、階調設計は [Tokens/Color/Primitive guideline](?path=/docs/tokens-color-primitive--guideline) と Principles の Semantic Colors を参照。

---

## 9. 検証フローと変更時に守ること

コンポーネント / トークン変更時の標準フロー:

1. design-system 本体を編集
2. `npm run storybook` で http://localhost:6006 起動、該当コンポーネントを目視確認
3. 必要なら `npm run build` で型エラーをチェック
4. 本リポを依存として使う product 側のビルドが壊れないか確認 (本リポを `npm link` または公開済みパッケージ経由で参照)

検証用のリアルアプリは別リポジトリで管理。本リポは common (npm 化単位) のみを扱う。

**変更時に守ること**:

- semantic 色を追加したら `tokens/build/variables.css` が自動生成されることを `npm run tokens:build` で確認
- 依存している product 側のビルドが壊れないか、本リポを `npm link` または公開バージョン経由で確認
- 戦略レベルの変更 (Primitives/Composites 分類の変更、新カテゴリ追加等) は [`design-system-strategy.md`](./design-system-strategy.md) も同 PR で更新
- 破壊的変更を伴うときは §10 に従って [`CHANGELOG.md`](./CHANGELOG.md) `[Unreleased]` に追記

### 9-3. 壊れリンクチェック

`.guideline.mdx` / `.mdx` から張る Storybook 内リンク (`?path=/docs/<id>--<name>`) の参照先ページが実在するかを機械チェックする。`?path=` は型では catch されない silent break (§10-2) の典型。

- 実行: `npm run check:links` ([`scripts/check-links.mjs`](./scripts/check-links.mjs))
- 仕組み: 全 `*.stories.tsx` の `title:` と `*.mdx` の `<Meta title=... />` / `<Meta of={...} name=... />` から既知ページ ID 集合を構築し、`.mdx` 内の `?path=/docs/...` 参照を照合。未定義 ID があれば exit 1。
- CI ([`.github/workflows/ci.yml`](./.github/workflows/ci.yml)) の `pull_request` / `push:main` で自動実行する。
- 参照先のページ (story id) を rename / 削除したら、リンク側も同 PR で追従する。

### 9-4. 視覚回帰 (Chromatic)

Chromatic の設定・撮る幅・撮影の対象を触るときと、見た目を変える PR を出すときに読む: [`docs/agents/verification.md`](./docs/agents/verification.md)。要点: **意図した見た目の変化は、PR の説明に前後の写真で示す** (良し悪しはそこで判断し、Chromatic は「想定外の場所が変わっていないか」の確認に使う)。**token の値を変える PR では、`Tokens/Color/Regression` の差分が出ることを確認する**。import の連鎖の外から見た目に効く経路を新しく足したら、workflow の `externals` にも足す。Playground と `Tokens/*` は撮らない。overlay / portal 系は開いた状態を Overview で撮る。視覚差分の合否は人間が Chromatic の UI Tests で判断する。

### 9-5. 適合率レポート (conformance-report)

`report:conformance` (spacing・サイズがどれだけ token に乗っているかの計測。ゲートではなく常に exit 0) を読む・承認例外 (`conformance-ignore: <理由>`) を付けるときに読む: [`docs/agents/verification.md`](./docs/agents/verification.md)

---

## 10. Semver 規約

本リポは [Semantic Versioning](https://semver.org/lang/ja/) に従い、変更は必ず [`CHANGELOG.md`](./CHANGELOG.md) に記録する。下流 product に **silent break (型では catch されない壊れ方)** を起こさないため、Tailwind class / Storybook URL / token CSS 変数の rename・削除も BREAKING として扱う。

### 10-1. MAJOR / MINOR / PATCH の判定基準

| 種別 | 例 |
|---|---|
| **MAJOR** (破壊的変更) | コンポーネント Props の型変更・rename・削除 / 既存 variant・size・color 値の削除 / semantic token の rename・削除 / Tailwind ユーティリティ class の rename・削除 (silent break) / コンポーネントの path 移動 (`primitives/` ↔ `composites/`) / Storybook story id の rename (URL リンク壊れ、silent break) / primary token の色相変更 (visual break、silent) |
| **MINOR** (後方互換ある追加) | 新コンポーネント追加 / 既存コンポーネントに optional prop / 新 variant・size・color の追加 / 新 semantic token / 新 Tailwind ユーティリティ |
| **PATCH** (修正・互換維持) | バグ修正 / a11y 修正で見た目同等 / 内部実装の refactor / Storybook story の追加・節内補強 (story id は維持) / docs/guideline 修正 |

### 10-2. silent break 警告

下記は **型で catch されない** ため、利用箇所を grep で機械的に洗い出せない:

- Tailwind utility class (`text-onSurface-xxx` 等) — 文字列扱いのため TS は通る
- 出荷 CSS クラス名 (`dist/styles.css` の `.bg-surface-primary` 等、A2 #57 で公開された配信面) — 消費側が import する静的 CSS のセレクタ。rename・削除は BREAKING (配信契約、§10-6 (c))
- CSS 変数 (`var(--color-xxx)`) — CSS 内・style 属性
- 出荷する `data-*` 属性名 (`data-state="open"` / `data-loading` 等、スタイリング3規律 2) — 消費側が属性セレクタで上書きしうる DOM 契約。rename・値変更は BREAKING
- Storybook URL (`?path=/story/...--xxx`) — 外部ドキュメント・Slack 等に貼られる
- visual change (色相・余白の微調整) — テストではほぼ拾えない

これらに該当する変更は、コミット時点で [`CHANGELOG.md`](./CHANGELOG.md) の **⚠ BREAKING CHANGES** に明記し、可能なら Migration notes に **置換用 sed コマンド or codemod 例** を添える。

### 10-3. CHANGELOG 更新手順

PR 単位で `[Unreleased]` に追記する (`Added` / `Changed` / `Removed` / `Fixed` / `⚠ BREAKING CHANGES`)。リリースを確定するときの手順: [`docs/agents/release.md`](./docs/agents/release.md)

### 10-4. 0.x 期の運用

`0.x` の間だけの扱い。1.0.0 以降は破壊的変更を厳密に MAJOR bump とする。本文: [`docs/agents/release.md`](./docs/agents/release.md)

### 10-5. 非推奨ライフサイクルと窓 (#63)

部品・prop・token を非推奨にする・消すときに読む: [`docs/agents/release.md`](./docs/agents/release.md)。要点: 削除は MAJOR でのみ。外に利用者がいない間は、非推奨の期間を置かずに MAJOR で直接消してよい (移行手順は CHANGELOG の ⚠ BREAKING CHANGES に必ず書く)。

### 10-6. 3 つの versioned 契約 (#63)

(a) コンポーネント / props API、(b) テーマトークン契約、(c) CSS + DOM 配信契約。**どれか一つでも壊れたら package は MAJOR**。それぞれに属するもの: [`docs/agents/release.md`](./docs/agents/release.md)

---

## 11. 規約更新の運用 (指摘の還元)

レビュー指摘を「直して終わり」にせず、本ファイル (AGENTS.md) に還元するループを回す。**目標は「同じ指摘を二度しない」**。PR テンプレ ([`.github/pull_request_template.md`](./.github/pull_request_template.md)) の「規約への還元」と対応する。

1. **指摘を分類する**: 適合性 (規約違反。本来 lint・CI で機械的に弾けるべき) か、判断 (設計 / 命名 / UX。人間レビュー固有) か。前者は `review:conformance`、後者は `review:judgement` ラベルで計測する
2. **規約化を判断する**: 適合性指摘は
   - **機械化できる** → §3-7 の lint ルールや CI (§5-5-1) に追加し、二度と人手で見ない
   - **機械化しづらい** → 該当セクション (§2 配置 / §5 実装 / §8 a11y 等) に 1 行で明文化する
3. **§番号へ追記し、PR で記録する**: 追記した § を PR テンプレの「更新済み (§___)」にチェック。追記先は、毎回読む必要があるもの (禁則、機械で弾けない規則の要点) は本ファイル、場面でしか使わない手順や細部は、その節の行き先 ([`docs/agents/`](./docs/agents/)) の同じ番号の見出しの下。見出しと番号は本ファイルから消さない (`check:refs` が見る)。判断指摘 (UX/命名) は規約化せず、§5-5-2 の人間レビュー観点として蓄積する

> 「ドキュメントで守らせる < lint で弾く」(§3-7)。規約化の第一候補は常に機械強制できないかの検討から始める。

### 11-1. コマンドの鮮度管理

`.claude/commands/` の常設コマンドは **evergreen なもの (恒常的に有効) のみ** とする。特定フェーズ・外部 Issue 紐付きのワンショットコマンドは、フェーズ完了時に `.claude/commands/archive/` へ移動して常設群から外す (鮮度低下の防止)。
