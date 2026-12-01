# 部品を作る・直す・移すときの規約 (AGENTS.md §5〜§7)

[`AGENTS.md`](../../AGENTS.md) の本文のうち、場面で読む分。見出しと § の番号は AGENTS.md と同じで、AGENTS.md には見出しと要点が残っている。規約の正本 (SSoT) は、AGENTS.md とこの文書を合わせたもの。「§N」は、どちらにあっても同じ番号を指す。

**いつ読むか**: 部品を新しく作る (§5・§6) / 既存の部品の実装・story・guideline を直す (§5) / 外から持ち込んだ部品を規約に合わせる (§7)。

---

## 5. コンポーネント実装規約 (新規・既存共通)

新規追加・既存移行どちらも **本セクションが規約の SSoT**。進め方は §6 (新規) / §7 (既存) を参照。

### 5-1. 4 ファイル構成

情報の置き場を重複させないため、ファイルごとに担当範囲を厳密に分ける。

| ファイル | 担当 |
|---|---|
| `ComponentName.tsx` | React 実装 + 全 Props の JSDoc + `@example` (autodocs に流れる) |
| `ComponentName.stories.tsx` | Storybook Story (**固定 3 節** — Playground / Overview / EdgeCases。Docs は `.guideline.mdx` が兼ねる、§5-3) |
| `ComponentName.guideline.mdx` | **コンポーネントの Docs ページを兼ねる** (`<Meta of={Stories} name="Guideline" />` で autodocs を置き換え)。テキスト中心の設計指針 |
| `index.ts` | named export + 型 re-export |

配置先は §2 の Primitive vs Composite 判定に従う:

```
Primitive → components/primitives/ComponentName/
Composite → components/composites/ComponentName/
```

### 5-2. `.tsx` の規約

- `interface ComponentProps extends React.HTMLAttributes<...>` で native 属性を継承
- **各 Props に JSDoc コメント必須** — Storybook の autodocs (`react-docgen-typescript`) が拾い、Props 表の Description 列に自動表示される
- `@default` JSDoc タグで既定値を明記する (Props 表に出る)
- **Props の説明は `.tsx` JSDoc が唯一の情報源**。`.stories.tsx` の `argTypes` 側に `description` を書くと JSDoc を上書きしてしまうので書かない
- ネイティブ HTML 属性 (`disabled` 等、`React.ButtonHTMLAttributes` 等から継承) は **再宣言して JSDoc を上書き** する (React の型には JSDoc が付いておらず Props 表で Description 空欄になる回避)
- コンポーネント本体に `@example` JSDoc を 2〜3 例
- **`forwardRef` で ref 透過**: primitive は必須 (単一 HTML 要素なので ref 先が自明)。composite は **ref を当てる対象要素が明確な場合のみ**実装する (例: `ConfirmDialog` / `FormDialog`→`<dialog>`、`SearchBar`→`<input>`)。対象が曖昧な複合レイアウト系 (AppShell / TwoColumn 等) は無理に付けず `React.FC` のままでよい
- **styling は `tailwind-variants` (`tv`)** で variant マップを宣言的に保持 (`Button.tsx` の `buttonVariants` 参照)。文字列配列の組立て・object lookup は避ける
- **状態は `data-*` 属性 + variant で表す** (スタイリング3規律 2)。`open` / `loading` / `selected` / `checked` / `disabled` 等は要素に `data-state=...` / `data-loading` 等を付け、tv 側を `data-[state=open]:` / `data-[loading]:` の variant で当てる。class を条件付加 (`checked ? 'bg-x' : 'bg-y'`) しない。参照実装: `Switch` (toggle 系) / `Accordion` (open 系)
- **SSR / RSC セーフを契約にする** (#62)。module / render スコープで `window` / `document` を触らない (browser API は `useEffect` / event handler 内に置く)。**`'use client'` をファイル先頭に付ける条件**: hook (`useState` / `useEffect` / `useRef` / `useId` 等) を使う、自前の event handler を host 要素に常時 attach する (例: `Link` / `Pagination`)、または Context Provider を持つ。**付けない**: hook を持たず consumer の `onClick` 等を `{...props}` で spread するだけの純表示 (Badge / Divider / Typography / Icon / レイアウト primitive / Button / Card 等) — Server Component として描けるよう「shared」のままにする。 **例外**: [`components/_internal/inputModality.ts`](../../components/_internal/inputModality.ts) はブラウザで読み込まれた時点で文書に listener を付ける (`typeof document` でサーバーを避ける)。部品が描かれた後では、ページで最初の dialog を開く押下を覚えられないため (#157)

### 5-3. `.stories.tsx` の規約 — VR 集約モデル (固定 3 節)

**全コンポーネントで 3 節に統一する**。関心事を「対話探索 / 視覚リファレンス / 文脈ストレス」に分け、視覚回帰 (Chromatic) の撮影単位をコンポーネントごとに揃える (1 コンポーネント ≒ 1〜2 枚) のが目的。

| 順 | 節名 | 役割 | VR (Chromatic) | 必須 |
|---|---|---|---|---|
| 1 | (Docs) | autodocs の Docs ページ。`.guideline.mdx` が `<Meta of={...} />` で兼ねる | — | 必須 |
| 2 | **Playground** | `args` 全開放、Controls で**任意の 1 状態**を探索する起点。play test もここ | **対象外** (`disableSnapshot`) | 必須 |
| 3 | **Overview** | **props で作れる内在的パターンを 1 枚に凍結した総覧グリッド** (variant × state / size / icon / description 等)。Controls で再現できるものは原則ここに集約 | **対象** | 必須 |
| 4 | **EdgeCases** | **Playground (Controls) では再現できない構造的なケース** (inner-span `truncate` 等の特殊マークアップ / コンテナ幅依存を固定幅で見せる / 複数インスタンス・item 数依存の配置 / 段落内 inline 等) | **対象** | 任意 (該当が無ければ省略) |

**Overview / EdgeCases の境界 = 「内在的 vs 文脈的」**:
- **内在的** (props だけで決まる) → **Overview**。variant / size / state (Hover/Focus/Active は `storybook-addon-pseudo-states` の `parameters.pseudo` で列ごとに強制表示) / icon (左右 / iconOnly) / loading / disabled / description 等。
- **文脈的** (特殊マークアップ・コンテナ幅・複数インスタンスで初めて起きる) → **EdgeCases**。**ただし Playground の Controls で再現できるもの (長文折返し・`fullWidth` 等、text/boolean prop を変えるだけのもの) は入れない** — それは Playground の役目で、VR は静的な Overview + 真の構造ケースに絞る。コンテナ幅に依存する場合は**固定幅**で見せて VR を決定的にする (例: Grid を `w-[680px]` で固定)。
- **非視覚** (SR 専用の aria-label 長文など) は **VR に撮らない** (axe (test-runner §8-4) + guideline で担保)。

**書き方ルール**:
- CSF3 (`Meta` + 名前付き `export`)。`tags: ['autodocs']` は付けない (`.guideline.mdx` が Docs を兼ねる)
- 各 story に `parameters.docs.description.story` で一行説明を必須
- **Playground は `parameters.chromatic.disableSnapshot = true`** (Controls 探索用で Overview と冗長。§9-4)
- **Overview / EdgeCases は args 非依存の静的 render** (視覚回帰の対象)
- **ReactNode prop (`icon` 等) は `argTypes` の `mapping` で Controls 化** (ラベル → 実要素)。`control: false` で逃げず、Playground で全パターンを再現可能にする (参照: Button の `icon` mapping)
- 色・余白・文字はハードコードせず Tokens (semantic Tailwind ユーティリティ) を参照。文字は `type-*` (§3-7「story と guideline の文字の置き換え」)

**節省略の判断**: Playground / Overview は**絶対省略しない**。EdgeCases は文脈依存の崩れが無ければ省略可。唯一の例外は見えない部品の `VisuallyHidden` で、撮るものが無いので Playground のみ。

> **旧構造からの移行は完了済み**: 旧モデルは Variants / Sizes / States / WithIcon / WithDescription のカタログ群を個別 VR していた。全 45 部品 (Primitive 17 / Composite 28) がこの 3 節に移行済みで (Playground のみの `VisuallyHidden` を除く)、旧節名の story は残っていない。新しく作らない。`check:conventions` は移行中に両構造を許容していた名残で、旧節名も順序の検査上は通る。

参考実装: [`components/primitives/Button/Button.stories.tsx`](../../components/primitives/Button/Button.stories.tsx)

### 5-4. `.guideline.mdx` の規約 — Docs を兼ねるテキスト中心ページ

**`.guideline.mdx` は `<Meta of={Stories} name="Guideline" />` で autodocs の Docs ページを置き換える**。サイドバーから「Docs」ノードが消え、「Guideline」が Docs を兼ねる。

**冒頭の必須テンプレ**:

```mdx
import { Meta, ArgTypes } from '@storybook/addon-docs/blocks';
import * as ComponentStories from './ComponentName.stories';
import { ComponentName } from './ComponentName';
import { DoDontExample } from '@sb-blocks/DoDontExample';
import { GuidelineToc } from '@sb-blocks/GuidelineToc';

<Meta of={ComponentStories} name="Guideline" />

# ComponentName

<GuidelineToc items={[
  { label: '概要', href: '#概要' },
  { label: 'Props', href: '#props' },
  { label: 'Do / Don\'t', href: '#do--dont' },
  { label: 'アクセシビリティ', href: '#アクセシビリティ' },
  { label: '関連', href: '#関連' },
]} />
```

`<GuidelineToc>` は [`.storybook/blocks/GuidelineToc.tsx`](../../.storybook/blocks/GuidelineToc.tsx) 実装、H1 直下に必ず置く。anchor 用 id は rehype-slug が自動付与。

**標準セクション** (上から順、5 セクション):

1. **概要** — 1〜2 文で **「何のためのコンポーネントか / いつ使うか / いつ使わないか (代替コンポーネント名)」** を端的に書く。サブセクション禁止
2. **Props** — `<ArgTypes of={ComponentStories.Playground} />` のみ。表の Description は `.tsx` JSDoc から autodocs が自動生成
3. **Do / Don't** — 2 サブセクション:
   - `<DoDontExample>` を **3〜5 ペア配置**。重要な NG パターンも視覚カード化 (「色だけで意味」「横並び 4 個以上」など)
   - `### 別コンポーネントの方が適切な場面` — 「やろうとすること / 使うべき別コンポーネント / 理由」の表で他コンポーネントに誘導
4. **アクセシビリティ** — キーボード操作、ARIA、タッチターゲット、SR への配慮、各種固有 a11y 仕様
5. **関連** — `### 内部で利用するコンポーネント` のみ。Icon / Spinner など子で使う Primitive を列挙

注: `<Primary />` / `<Controls />` / `<Stories />` は本リポでは使わない。各 Story はサイドバーから個別に開く運用。

**Do / Don't カードの規約**:

- **コンポーネント**: `<DoDontExample>` ([`.storybook/blocks/DoDontExample.tsx`](../../.storybook/blocks/DoDontExample.tsx))。MDX からは `import { DoDontExample } from '@sb-blocks/DoDontExample'`
- **ペア数**: 3〜5 個。基本ルール + NG パターンの両方を視覚カード化
- **色分け**: 緑=Do (推奨) / 赤=Don't (非推奨) で固定
- **構造**: `label` / `doExample` / `doCaption` / `dontExample` / `dontCaption`
- **必須**: 各 `dontCaption` に **「なぜそうなのか」の理由** を 1 行
- **プレビュー**: 必ず本物のコンポーネントを描画 (スクリーンショット画像禁止、Tokens 変更追従のため)。見本の中の文字も `type-*` で書く (§3-7)

**書かない** (重複・陳腐化の温床):

- Props 表 → `.tsx` JSDoc から autodocs が自動生成 (5-4 セクション 2 で `<ArgTypes>` で十分)
- 使用例コードブロック (純粋な props 例) → Story と重複。ユースケース内の図解スニペットは可
- 実装詳細 (使用トークン表 / Tailwind クラス一覧)
- バージョン履歴 → `git log` で十分

参考実装: [`components/primitives/Button/Button.guideline.mdx`](../../components/primitives/Button/Button.guideline.mdx)

### 5-5. 完了条件 (受け入れ基準)

規約準拠は **CI が機械的に保証する項目** と **人間がレビューで判断する項目** に分ける。機械項目は PR で自動ブロックされるので、レビュアーは原則「人間が判断する項目」に集中する (機械項目を二重に目視しない)。

#### 5-5-1. CI が保証する (機械的に弾く)

CI は `npm run verify` を 1 ステップで呼ぶ ([`ci.yml`](../../.github/workflows/ci.yml))。**検査を足すときは `package.json` の `verify` に足す** (CI の設定に個別に並べない。並べていた頃、`verify` に足した検査が CI に入らないままになった #125)。Storybook のテストと配布物のビルドだけは `verify` の外で、CI が別のステップとして走らせる。いつ何が動くかの見取り図は [`README.md`](../../README.md) の「いつ、何が動くか」。

| 項目 | 担保する検査 (`verify` の中、または CI の別ステップ) |
|---|---|
| 型が通る (`tsc --noEmit` クリーン) | **Typecheck** (`npm run typecheck`) |
| 色・余白が semantic Tokens 参照 (生 hex / 色 bracket 不使用)、`components/` で `@/` import 不使用、react-hooks / storybook 規約 | **Lint** (`npm run lint`、§3-7) |
| §5 規約適合: forwardRef (§5-2) / Props の JSDoc (§5-2) / 4 ファイル構成 (§5-1) / barrel 同期 / 標準ストーリー構造 (§5-3) | **Check conventions** (`npm run check:conventions`、[`scripts/check-conventions.mjs`](../../scripts/check-conventions.mjs)) |
| 壊れた Storybook 内リンク (`?path=...`) が無い | **Check links** (`npm run check:links`、§9-3) |
| コマンド・PR テンプレ・スクリプトと、AGENTS.md・`docs/agents/` 自身の `§N` 参照が、AGENTS.md か `docs/agents/` の実在見出しを指す (改番でのリンク切れ防止)。`docs/agents/` の見出しの番号が AGENTS.md に残っている・AGENTS.md が指す行き先の文書がある | **Check refs** (`npm run check:refs`、[`scripts/check-refs.mjs`](../../scripts/check-refs.mjs)) |
| `tokens/preset.cjs` が require する外部パッケージが dependencies / peerDependencies に宣言済み (mode② consumer の preset 解決を守る。devDependency 止まりだと `Cannot find module` で落ちる packaging silent break を弾く) | **Check preset deps** (`npm run check:preset-deps`、[`scripts/check-preset-deps.mjs`](../../scripts/check-preset-deps.mjs)) |
| story・`.storybook`・mdx でも文字の大きさ・行間・字間を直書きしない (`type-*` で書く。tsx は Lint、mdx は `className` の中を見る、§3-7) | **Lint** (`npm run lint`) / **Check mdx typography** (`npm run check:mdx-typography`、[`scripts/check-mdx-typography.mjs`](../../scripts/check-mdx-typography.mjs)) |
| 書いた Tailwind utility が実際に CSS を生成している (出荷コンポーネント ↔ 配信 CSS、stories / `.storybook` / mdx ↔ Storybook CSS。存在しないクラスを書いても型・lint では止まらない silent break を弾く、§3-7) | **Check utilities** (`npm run check:utilities`、[`scripts/check-utilities.mjs`](../../scripts/check-utilities.mjs)) |
| 部品の動きに要る非 utility の CSS が、2 つの配信の形 (モード 1 の `dist/styles.css` は Check styles、モード 2 の最小ビルドはこちら) に届く。期待する一覧 ([`scripts/component-css-rules.mjs`](../../scripts/component-css-rules.mjs)) のセレクタ (擬似クラスまで) と効いている宣言で 1 回ずつ、`checked:*` の utility より前に出る。部品が使う `ds-*` のクラス・`animate-[…]` の `@keyframes` が一覧に無くても落ちる。focus-ring* 等もモード 2 に出る (§2「出荷する非 utility の CSS は preset に書く」、#178) | **Check preset styles** (`npm run check:preset-styles`、[`scripts/check-preset-styles.mjs`](../../scripts/check-preset-styles.mjs)) |
| semantic color token がテーマ契約 ([`tokens/theme-contract.json`](../../tokens/theme-contract.json)) のどれか 1 層にちょうど 1 回出る (層を決めずに token を足せない。rename / 削除の取り残しも弾く、§3-8) | **Check theme contract** (`npm run check:theme-contract`、[`scripts/check-theme-contract.mjs`](../../scripts/check-theme-contract.mjs)) |
| semantic 配色ペアが WCAG 2 AA を満たす + パレットの階調不変条件 (アンカー / step 差 / L 正規化) が壊れていない (§8-5) | **Check contrast** (`npm run check:contrast`、[`tokens/contrast-pairs.json`](../../tokens/contrast-pairs.json)) |
| 全 Story がレンダリングエラー無し + play test が pass + axe a11y 違反 0 + 部品の story で Tab で来る要素に決めた形のフォーカスの輪が出る (例外は理由付き、§8-4) | **Run Storybook tests** (`npm run test-storybook`) |

#### 5-5-2. 人間が判断する

- **API 設計**: props の粒度・命名・discriminated union 等が妥当か。native 要素ファーストか (§5-2)
- **配置判断**: Primitive / Composite の分類が §2 基準に合うか
- **標準ストーリー構造** (§5-3): `Playground` が `args` 全開放か / `Overview` が props で作れるパターンを 1 枚に凍結した静的一覧で、Hover / Focus / Active の `parameters.pseudo` が必要十分か / `EdgeCases` に Controls で再現できるもの (長文・`fullWidth` 等) を入れていないか / `tags: ['autodocs']` 不使用 (`.guideline.mdx` が Docs を兼ねる)
- **Docs 内容**: `.guideline.mdx` が `<Meta of={...} name="Guideline" />` + 直下に `<GuidelineToc>` を持ち、`## Do / Don't` に **3〜5 ペア**の `<DoDontExample>` (**本物のコンポーネント**描画) があり、各 `dontCaption` に「なぜ Don't か」の理由があるか / 各 story の `parameters.docs.description.story` 一行説明が的確か
- **UX 妥当性**: 実際の利用文脈で迷わず使えるか、Do/Don't が現実の誤用を捉えているか

---

## 6. 新規コンポーネント追加の進め方

§5 の規約に従って 4 ファイルを揃える。雛形は Button をコピー。

### 6-1. 始め方

1. **配置判断** (§2): Primitive (`components/primitives/`) か Composite (`components/composites/`) か
2. **雛形コピー**: [`components/primitives/Button/`](../../components/primitives/Button/) を新コンポーネント名にリネームコピー
3. **実装**: §5-2 規約に従って `.tsx`、§5-3 で `.stories.tsx`、§5-4 で `.guideline.mdx` を埋める
4. **検証**: §5-5 チェックリスト + §9 検証フロー

### 6-2. 新規追加時の依頼プロンプト例

```
このデザインシステムに新しい Composite コンポーネント「XXX」を追加してください。

【参照ファイル】
- components/primitives/Button/Button.{tsx,stories.tsx,guideline.mdx} — 規約のリファレンス実装
- components/composites/Card/Card.tsx — Composite 実装パターン
- AGENTS.md §3 トークン参照ルール / §5 コンポーネント実装規約 / §8 アクセシビリティ前提
- design-system-strategy.md 設計原則 (a11y / ヒエラルキー / レスポンシブ / 可読性 / UI ライティング)

【作成するファイル】
- components/{primitives|composites}/XXX/XXX.tsx
- components/{primitives|composites}/XXX/XXX.stories.tsx
- components/{primitives|composites}/XXX/XXX.guideline.mdx
- components/{primitives|composites}/XXX/index.ts
```

---

## 7. 既存コンポーネントの標準ストーリー構造への移行手順

§5 の規約を **既存コンポーネントに後追いで適用** するときの手順。全 45 部品は §5-3 の 3 節構成に移行済みなので、今後は外から持ち込んだ部品を規約に合わせるとき等に使う。

リファレンスは [`components/primitives/Button/`](../../components/primitives/Button/) 一式。迷ったら Button をコピーして当てはめる。

### 7-1. 進める単位

**1 コンポーネント = 1 PR / 1 commit**。Primitives → Composites の順 (依存方向)。1 PR で複数を触ると review/revert の単位が壊れる。破壊的変更 (story id の変更等) は [`CHANGELOG.md`](../../CHANGELOG.md) の `[Unreleased]` に都度追記 (§10)。

### 7-2. 監査 (5 分)

下記をざっと読んで **§5 規約とのギャップ** を把握する:

1. `ComponentName.tsx` — props 構造、variant の有無、icon prop の有無、styling パターン (object lookup か tailwind-variants か)
2. `ComponentName.stories.tsx` — 既存 story 数・命名、static render か args 依存か、`tags: ['autodocs']` の有無、`argTypes.description` の有無
3. `ComponentName.md` または `ComponentName.guideline.mdx` (どちらか or 両方存在しうる)

判定:

| 観察 | アクション |
|---|---|
| variant / size / icon prop あり | Overview にそれぞれの並びを置く (variant × state のマトリクス + size + icon) |
| interactive (押せる・選べる) | Overview に Hover / Focus / Active の列を置く (`parameters.pseudo`) |
| 非 interactive (Badge / Skeleton 系) | Overview に state の列を置かない |
| iconOnly のようなテキスト省略モード | discriminated union で `aria-label` を型レベル必須化 ([`Button.tsx`](../../components/primitives/Button/Button.tsx) の `ButtonIconOnlyProps` パターン) |
| Controls で再現できない構造的なケースが無い | EdgeCases を省略 |

### 7-3. `.tsx` のリファクタ (必要時のみ)

- **styling が文字列配列 / object lookup で書かれている** → `tailwind-variants` (`tv`) に移行 ([Button.tsx](../../components/primitives/Button/Button.tsx) の `buttonVariants` 参照)
- **hover/active overlay を variant ごとに当てたい** → `--color-state-*` semantic token を `shadow-[inset_0_0_0_9999px_var(--color-state-...)]` で重ねる (Material state layer 同等)。下地の variant 色を残したまま半透明オーバーレイ可能
- **discriminated union がある場合** → `props as _InternalType` でキャストせず、discriminant で **render を 2 分岐** する (Button.tsx の `if (props.iconOnly) { ... } else { ... }` パターン)

### 7-4. `.stories.tsx` の書き直し

[`Button.stories.tsx`](../../components/primitives/Button/Button.stories.tsx) を雛形にコピー → コンポーネント固有の prop で差し替え。書き方は §5-3 に従う。

**特に確認**:

- `meta.title` から `_` プレフィックス等を除去
- `tags: ['autodocs']` を削除
- `argTypes.description` を削除 (JSDoc が SSoT)
- Playground に `play` で最小限の動作テスト (`click → onClick.toHaveBeenCalled` 等)
- Playground に `parameters.chromatic.disableSnapshot = true`
- Overview の Hover / Focus / Active の列は `parameters.pseudo: { hover: ['#id'], focusVisible: ['#id'], active: ['#id'] }` で擬似状態を強制表示

**EdgeCases に入れる候補** (§5-3 の境界に従う): 内側 span で truncate する特殊マークアップ / コンテナ幅に依存する崩れ (固定幅で見せる) / 複数インスタンス・item 数に依存する配置 / 段落内の inline 配置。長文の折返し・`fullWidth` のように Controls で出せるものと、SR 専用の長い aria-label のような非視覚のものは入れない。`whitespace-nowrap` 単独などの「単なる崩れ」も入れない。

### 7-5. `.guideline.mdx` の作成 / 書き直し

[`Button.guideline.mdx`](../../components/primitives/Button/Button.guideline.mdx) を雛形にコピー → 内容を差し替え。冒頭テンプレと 5 節構成は §5-4 に従う。

旧 `*.md` (legacy guideline) があれば内容を吸収した上で削除 (§7-6)。

### 7-6. 旧 `*.md` の削除

`ComponentName.md` (旧 guideline 形式) が残っていれば `git rm` で削除。`.guideline.mdx` に内容を吸収済みのはず。

### 7-7. 検証

順番に走らせる:

```sh
# 1. 型チェック (新標準で型エラーゼロを保証)
npx tsc --noEmit

# 2. Storybook 起動
npm run storybook
```

http://localhost:6006 で目視確認:

- [ ] サイドバーから旧「Docs」ノードが消え、「Guideline」が代わりに表示
- [ ] story の順序が Playground → Overview → EdgeCases (EdgeCases は該当時のみ)
- [ ] Overview で Hover/Focus/Active が **マウス操作なしで** 強制表示されている
- [ ] Guideline ページの ArgTypes 表に props と JSDoc description が並ぶ
- [ ] DoDontExample (緑/赤バー) が表示
- [ ] a11y addon タブで violation 0

§5-5 の「完了条件チェックリスト」を全項目通ったら PR を切る。

### 7-8. PR / コミットメッセージ

- title: `refactor(<ComponentName>): 標準ストーリー構造へ移行`
- body: 監査結果と判断 (省略した節とその理由 / 新規追加した節) + 破壊的変更があれば §10 に従って CHANGELOG `[Unreleased]` に追記
- 1 PR で複数コンポーネントは触らない

### 7-9. よくある詰まりどころ

| 症状 | 原因と対処 |
|---|---|
| Guideline が Docs として表示されない / 二重に表示される | `.stories.tsx` に `tags: ['autodocs']` が残っている → 削除 |
| ArgTypes 表の Description が空欄 | `.tsx` の Props に JSDoc コメントがない / `argTypes` 側に `description` を書いて JSDoc を上書きしている → JSDoc に一元化 |
| Hover/Focus が pseudo で出ない | `parameters.pseudo` の id と story 内の `<Button id="...">` が不一致 |
| MDX で `<DoDontExample>` が `Cannot resolve module` | `@sb-blocks/*` alias が読まれていない → Storybook を再起動 (`main.ts` 変更後は必須) |
| Props 表の Default 列が消えない | sbdocs の CSS 上書きが効いていない → `.storybook/tailwind.css` の `.docblock-argstable` ルールを確認 |
| `truncate` が効かない (ellipsis 出ない) | flex 子に `min-width: 0` がない → `<ComponentName><span className="min-w-0 truncate">long text</span></ComponentName>` の inner span パターンを使う |

### 7-10. VR 集約モデルへの移行手順 (Playground / Overview / EdgeCases)

旧カタログ構造 (Variants / Sizes / States / WithIcon) を **VR 集約モデル (§5-3)** へ移した手順。全 45 部品で移行済みで、記録として残す。**1 コンポーネント = 1 PR**、primitives → composites の順。参照実装は [`components/primitives/Button/`](../../components/primitives/Button/) 一式 (先行移行済み)。

**手順 (1 コンポーネント分)**:

1. **監査**: prop 空間を把握する (variant / size / state / icon / description / loading / fullWidth など、Controls で表せる軸を洗い出す)。
2. **Playground を完全 Controls 化**: `args` を全開放し、**ReactNode prop (`icon` 等) は `argTypes` の `mapping`** (ラベル → 実要素) で選択可能にする。`control: false` を残さない (例: Button の `icon` mapping)。`chromatic.disableSnapshot: true` を付ける (VR 対象外)。play test はここ。
3. **Overview を作る (VR 対象)**: props で作れる**内在的パターンを 1 枚に凍結**する。基本構成は **variant (行) × state (列) マトリクス** + size + icon + その他 prop 別セクション。Hover/Focus/Active は `parameters.pseudo` で列ごとに id 指定して強制表示。
4. **EdgeCases を純化 (VR 対象)**: **Playground (Controls) で再現できない構造的ケースだけ**残す (inner-span `truncate` 等の特殊マークアップ / コンテナ幅依存は**固定幅**で見せる / 複数インスタンス・item 数依存の配置 / 段落内 inline 等)。**長文折返し・`fullWidth` 等 Controls で出せるものは入れない** (Playground の役目)。**非視覚 (SR 専用 aria-label 長文など) も削除** — axe (§8-4) + guideline で担保。該当ケースが無ければ EdgeCases 自体を省略。
5. **旧カタログを削除**: `Variants` / `Sizes` / `States` / `WithIcon` / `WithDescription` を削除。各 story の設計根拠 (例: size と WCAG タッチターゲット) は **guideline.mdx の Do/Don't・アクセシビリティ節に既出か確認**し、無ければ移設する (散文の方が適切)。
6. **guideline.mdx のリンク追従**: 削除した story を `?path=` で参照していないか確認 (`check:links` が CI で検出)。`<ArgTypes of={Stories.Playground} />` は維持。
7. **overlay / portal 系の特例** (ConfirmDialog / FormDialog / Popover / Tooltip / Menu / Toast): 「開いた状態」が play 駆動 story にしか無い盲点があるため、**Overview に `open` / `defaultOpen` 直指定で開状態を静的に持たせて撮る** (トリガー裏に残さない)。`<dialog>` 系で同時に 1 つしか開けない等は、状態ごとに Overview 内のサブ snapshot か別 story で分ける。
8. **CHANGELOG**: 削除した story id を `[Unreleased]` の **⚠ BREAKING CHANGES** に明記 (Storybook URL 無効化 = silent break §10-2)。
9. **検証 → PR → accept**: `npm run verify` (check:conventions / check:links) + `npm run build-storybook` 緑。PR を出し、Chromatic (UI Tests) で Overview / EdgeCases の差分をレビュー & accept してからマージ。

**レイアウト系の注意**: `AppShell` / `TwoColumn` / `SplitPane` は **EdgeCases を `[375, 1280]`、Overview を `[1280]` のみ**で撮る (§9-4)。Overview の prop カタログ (contentMax / split / listWidth) は **cols/shell breakpoint (≥1024px) でのみ効く desktop 機能**で、mobile では全て縦積みに潰れて差が出ず重複ショットになるため。mobile↔desktop の構造切替 (サイドバー出し分け / mobileReverse / mobile で list 非表示等) は **mobile 固有挙動を持つ EdgeCases** で `[375, 1280]` 撮影して検証する。
