# token を定義する側の規約 (AGENTS.md §3-1〜§3-9)

[`AGENTS.md`](../../AGENTS.md) の本文のうち、場面で読む分。見出しと § の番号は AGENTS.md と同じで、AGENTS.md には見出しと要点が残っている。規約の正本 (SSoT) は、AGENTS.md とこの文書を合わせたもの。「§N」は、どちらにあっても同じ番号を指す。

**いつ読むか**: token を足す・変える / token のカタログ (story・guideline) を書く / story・guideline の文字を `type-*` に置き換える / テーマ・dark・density を触る。

token を使う側の規則 (参照の優先順位、§3-2 のホバーとフォーカスの規則、§3-7 の lint の一覧) は AGENTS.md にある。

---

### semantic token を定義するときの規約

[`tokens/source/semantic-colors.json`](../../tokens/source/semantic-colors.json) で新規 semantic token を追加・更新するときの規約 (token メンテナ向け、利用側は §3 上記まででよい)。

**3-1. value は必ず primitive 参照、生 hex は禁止**

```jsonc
// ✅ OK
"surface": { "primary": { "value": "{color.teal.600}" } }
// ❌ NG
"surface": { "primary": { "value": "#008555" } }
```

理由: 生 hex は下流 product が hue palette (`teal` 等) を override しても connect しない (silent link)。`{color.X.Y}` で参照しておけば下流の override に自動追従する。**2026-06-04 以降、`bg.default` も含めて semantic は全て primitive 経由**。

**ランタイム連動**: Style Dictionary は `outputReferences: true` (style-dictionary.config.js) で primitive 参照を build 時に解決せず `var(--color-teal-600)` として CSS 出力する。これにより **下流 product は primitive の CSS 変数を override するだけで、それを参照する semantic chain に伝播** (再 build 不要)。brand の semantic は teal の 3 段を参照しているので、brand を変えるには 3 段をそろえて上書きする:

```css
/* product 側 */
:root {
  --color-teal-50:  …;  /* → surface.primary-muted */
  --color-teal-600: …;  /* → surface.primary, border.primary-strong, state.hover/active-primary */
  --color-teal-700: …;  /* → onSurface.primary, border.focus */
}
```

1 段だけ (例: `--color-teal-700`) を上書きすると、その段を参照する token だけが変わる (700 なら文字とフォーカスだけで、塗りは変わらない)。

> **注: primitive override は generator 領域のショートカット**。上記の teal 段の直接 override は「既定パレットと同じ幾何 (10 段・L 正規化・step→role アンカー) を流用してよい」単一ブランド向けの簡便法。真のマルチブランド・テーマ契約は **semantic 層 (§3-8 / #59)** に置く: ブランドは `--color-surface-primary` 等の semantic トークンを直接供給し、primitive ramp は契約でなく「種色から準拠 ramp を作る任意の generator」の領域に格下げする。

**3-2. 透過オーバーレイは `color-mix()` で primitive と連動させる**

primitive 色に半透明を載せた overlay (`state.hover-primary` 等) は、CSS `color-mix()` + Style Dictionary 参照で書く:

```jsonc
// ✅ OK
"hover-primary": {
  "value": "color-mix(in srgb, {color.teal.600} 8%, transparent)"
}
// ❌ NG (旧バージョンのハードコード、teal.600 変更時に手動更新必要)
"hover-primary": {
  "value": "rgba(0, 133, 85, 0.08)"
}
```

`color-mix()` 対応ブラウザ: Safari 16.4 / Chrome 111 / Firefox 113 以降 (2023 春以降)。

中性 (黒/白) オーバーレイ (`state.hover` 等) は primitive 依存がないので `rgba(0, 0, 0, 0.08)` 等の生 rgba でよい。

**state token 命名規約**:
- **中性 overlay** (汎用、どの背景にも重ねられる): `state.hover` / `state.active`
- **色味付き overlay** (白系背景に重ねて role 感を出す): `state.{state}-{role}` 形式 — `state.hover-primary` / `state.active-primary` / `state.hover-error` / `state.active-error`
- 新規 role 追加時 (例: success/warning/info 用のホバー) は `state.hover-{role}` のパターンに従う

旧 `state.hover-on-X` 命名は、「on-」が「X 背景の上に」と読まれる紛らわしさを解消するため `state.hover-X` に統一済 (CHANGELOG 軸 5)。

> **ホバーの規則 (DDR-1、#109)** と **フォーカスの規則 (DDR-2、#131)** は、部品を書くたびに使うので [`AGENTS.md`](../../AGENTS.md) の §3-2 に全文を残してある。

**3-3. `bg.default` は brand から独立した中性 canvas**

`bg.default` は `color.neutral.50` を参照し、brand 色 (teal) からは独立。理由: 下流 product が brand を別 hue に変えても bg は中性のまま保たれ、product 共通の「中立的ページ canvas」を提供できるため。

brand 色の薄 tint をページ最下層に敷きたい product は、PJ 側で `bg-{brand}-25` などの brand-coupled token を追加し、`bg.default` の参照先を override する。本リポは default として brand 連動を採用しない (Multi-product hub の独立性を優先)。

**3-4-2. Surface 階層**

Surface は **面の階層** を `default` → `subtle` の 2 段で表現し、特殊役割 (`overlay`) と役割色 (`primary` / `success` 等) は別軸:

```
bg.default       (neutral.50)   ページ最下層 (UI の canvas。surface とは別グループに置き、dark mode で独立に値を持つ)
surface.default  (white)        既定の面: ページ上のカード・モーダル等。utility は bg-surface
surface.subtle   (neutral.50)   控えめな面: default の中の入れ子区画 (Card filled / Alert の neutral 等)

surface.overlay  (rgba)         ConfirmDialog / FormDialog・下から出る面の背景マスク
surface.{role}   (各色)         brand / functional / state
```

**`bg-surface`** は `surface.default` を指す (preset の DEFAULT)。`bg-surface-default` も同じ値で生成するが、既定の面は `bg-surface` と書く。

**dark mode 視点**: 各面の dark 値は**同名 semantic 変数を `[data-mode=dark]` セレクタで再定義**して与える (軸別変数名は作らない、機構と命名規約は §3-9)。light で深い (深い = darker neutral) のと逆に、dark では深い = brighter neutral になる:
- light: bg.default neutral.50 / surface.default white / surface.subtle neutral.50
- dark (将来): bg.default neutral.900 / surface.default neutral.800 / surface.subtle neutral.700 (仮)

---

**3-4-3. Container ペアパターン (Material 3 流の精神を本リポ命名で実現)**

Material 3 の Container ペア (`{role}` + `on-{role}` + `{role}-container` + `on-{role}-container`) は、本リポでは **既に実態として揃っている** が命名は独自。下表で対応を明示:

| Role | Intense (solid) | Text on intense | Container (soft) | Text on container |
|---|---|---|---|---|
| Brand (Primary) | `surface.primary` (teal.600) | `onSurface.inverse` (white) | `surface.primary-muted` (teal.50) | `onSurface.primary` (teal.700) |
| Success | `surface.success` (green.600) | `onSurface.inverse` (white) | `surface.success-muted` (green.50) | `onSurface.success` (green.700) |
| Error | `surface.error` (red.600) | `onSurface.inverse` (white) | `surface.error-muted` (red.50) | `onSurface.error` (red.700) |
| Warning | `surface.warning` (orange.600) | `onSurface.inverse` (white) | `surface.warning-muted` (orange.50) | `onSurface.warning` (orange.700) |
| Info | `surface.info` (blue.600) | `onSurface.inverse` (white) | `surface.info-muted` (blue.50) | `onSurface.info` (blue.700) |

**Container 単独で intense なし** (自然な設計):
- `surface.disabled` + `onSurface.disabled` (disabled は常に弱いはず、intense 不要)
- `surface.skeleton` (loader、text なし)

**Status indicator は text counterpart 不要** (小さな塗り、テキストを載せない):
- `surface.neutral` (offline / off 等、success/error/warning と並列の status。Switch の off の track も)。状態を示す塗りなので白地に 3:1 以上。**neutral.400 = UI の境界が成立する最も明るい灰色 (3:1 の床)、neutral.500 = 文字が成立する最も明るい灰色 (4.5:1 の床)** と段の役割を固定する (neutral は chromatic の L 正規化の対象外で、この 2 つの床で段を決める)
- 中性の薄い面は `surface.neutral-muted` (neutral.100、Badge soft neutral)。`surface.disabled` と同値でも用途が違うので借りない (無効でないものに disabled の token を使わない)

**実装例** (Alert success が Container ペアパターンに合致):
```tsx
'bg-surface-success-muted text-onSurface-success border-border-success-muted'
//   ↑ container          ↑ on-container          ↑ border-on-container
```

**命名選定の経緯**: Material 3 流に `-container` / `primary-container` に rename する案も検討 (軸 2)、構造は不変なので **見送り** とした。実態に合わせて命名を変える利得より、既存 callsite / 学習資産の温存を優先。`-muted` / `secondary` の命名は本リポの semantic 規約として確定。

---

**3-5. Primitive Color は hue 名、role 名は Semantic 層に集約**

Primitive 層 (`tokens/source/colors.json`) は **hue 名のみ** (`teal` / `green` / `red` / `orange` / `blue` / `neutral` の 6 hue) で構成する。予備の hue は持たない (データ可視化等で必要になった時に、既存 step の L に合わせて足す、#109)。`primary` / `success` / `error` / `warning` / `info` のような **role 名は Semantic 層** (`surface.primary` / `onSurface.success` 等) でのみ定義し、Primitive 層には持ち込まない。

理由: 2 層アーキテクチャの純度を保つため。`primary` は概念上「ブランドの中核色」というロール (= 意味付け) であり、teal という色相そのものではない。下流 product が brand を別 hue に変えたい場合、Semantic 層で `surface.primary` の参照先を `{color.violet.700}` 等に差し替えるだけで Primitive 層は触らない設計。

**3-4. semantic-only スケール (z-index / opacity / focus-ring)**

「具体値より役割名で意図が伝わる」種類のスケールは **primitive 層を持たず semantic 名のみ** で運用する。生数値での参照は禁止。

- `z-index`: `dropdown / sticky / overlay / modal / popover / toast / tooltip` の 7 layer。`z-modal` のように使う (`z-50` 等の Tailwind 既定は並存するが新規利用は避ける)
  - z-index が効くのはページの上の重なりだけ。`<dialog>.showModal()` (ConfirmDialog・FormDialog・下から出る面) と `popover` は z-index の外の一番上の層に出る。modal の dialog が開いている間は、`z-toast` でも dialog の後ろに隠れ、dialog の外は押せない (inert)。Toast は開いている間だけ置き場を一番上の dialog の中へ移し、`popover` で一番上の層に出す (#169)
- `opacity`: `disabled / muted / spinner-track / spinner-spin` の意味付き 4 値。`opacity-disabled` のように使う
- `focus-ring`: `width` (2px) / `offset` (2px)。CSS 変数 `--focus-ring-width` / `--focus-ring-offset` として出し、utility `focus-ring` / `focus-ring-inset` / `focus-ring-on-fill` が色 (`border.focus` / `onSurface.inverse`) と組み合わせて読む。どの部品にどの形かは §3-2「フォーカスの規則」

**なぜ semantic-only か** (≠ color/spacing の 2 層構成): これらは **palette 的に再利用される primitive 層が概念上存在しない** ため。
- `z-index = 1000` という値自体は意味を持たず「modal レイヤ」という役割名で初めて意図が立つ。`z-index.layer-1: 1000 → z-modal: layer-1` のような primitive を挟むと中継が無価値
- `opacity` は 0.0〜1.0 の連続値で palette 化できない。Tailwind 既定の `opacity-0/5/10/.../100` が事実上の primitive 役
- `focus-ring` はそもそも 1〜2 値しかなく palette を作る意義がない

下流 product 側で override したいときは PJ の `tailwind.config.js` で `theme.extend.zIndex.modal = '...'` のように **semantic 名を直接書き換える**。

---

### サイズスケール内の `md = default` 規約

サイズスケールを持つカテゴリでは、**`md` をカノニカルなデフォルト値** とし、**中核は `sm / md / lg` の 3 段で揃える**。境界値 (`none` / `full`) は必要に応じて追加するが、`xs` / `xl` / `2xl` のような外側の段はデフォルトでは持たない (実利用が薄く、`md = default` の見え方を歪めるため)。

source token には DEFAULT キーを足さず (size label の純度を保つため)、`tokens/preset.cjs` で `DEFAULT` エイリアスを `md` にマップする:

```js
// tokens/preset.cjs
boxShadow:    { ...t.shadow,  DEFAULT: t.shadow.md  },
borderRadius: { ...t.radius,  DEFAULT: t.radius.md  },
```

これにより `rounded` ≒ `rounded-md`、`shadow` ≒ `shadow-md` で動く。

**対象カテゴリ**:
- `radius`: `none / sm / md / lg / full` (5 段、中核 sm/md/lg + 境界 none/full)
- `shadow`: `none / sm / md / lg` (4 段、中核 sm/md/lg + 境界 none)
- **コンポーネントの `size` prop**: `Input` / `Label` / `Button` / `Badge` 等の Primitive、および `SearchBar` / `Radio` / `Checkbox` / `Switch` / `SegmentedControl` / `NumberInput` / `Select` 等の Composite で **`sm / md / lg` の文字列リテラル** に統一 (`small` / `medium` / `large` 表記は禁止)。これにより `<Button size="md">` / `rounded-md` / `shadow-md` / `text-md` が同じ `md` で並ぶ。Spinner (`xs/sm/md/lg/xl/2xl`) や Icon (`sm/md/lg/xl`)、Avatar (`xs/sm/md/lg/xl`) のように境界スケールを持つ component も、ラベル流派は `sm/md/lg` で揃える
- **`font-size`**: `xs / sm / md / lg / xl / 2xl〜5xl`。16px は Tailwind 慣習の `base` ではなく **`md`** (#109)。`<Button size="md">` の文字が `text-md` で、size 名と揃う。`text-base` は存在しないクラスとして `check:utilities` が弾く
- **font-weight**: `regular / medium / bold` の 3 段 (#109)。semibold (600) は和文の system font (Yu Gothic / Meiryo) で 700 に丸められ差が出ないため持たない。見出しは全段 bold、階層はサイズで作る
- **Button の Radius は size 連動**: `Button size="sm" → rounded-sm` / `size="md" → rounded-md` / `size="lg" → rounded-lg`。size と radius が同じラベルで揃うため設計が直感的

**非対象**:
- **`spacing`**: 0〜96 の数値スケールで size label でないため対象外
- **その他 semantic ラベル系** (font-weight, line-height, letter-spacing, animation duration/easing, font-family, breakpoints, color palette): 用途ラベル / 数値スケールであり、`md = default` 規約は適用しない

#### density は size 段と直交する大域モード (#61)

`density` (comfortable / compact) は size 段 (`sm/md/lg`) と**直交する**。混同しない:

- **size = インスタンス選択** — デザイナーが要素ごとに `<Button size="md">` を選ぶ。
- **density = コンテキストの大域モード** — 画面/領域単位で comfortable ↔ compact を切り替える。compact の中の小ボタン、comfortable の中の大ボタンが両立する。

したがって **compact を 4 つ目のサイズ段にしない**。compact は新スケール段でなく、**既存スケールの*値*を `[data-density=compact]` 下で再評価**したもの: `--control-height-md` が comfortable 48 / compact 36 と、同じ `md` トークンの別値を持つ (#60 §3-9 の「同名変数をセレクタで再定義」と一致)。コンポーネントは `md` を使い続け、density 属性が解決値を変える。

値の持ち方は **per-density 明示値** (global multiplier `×0.8` は不可: タッチ最小ヒット域の床を割る / トークン種で圧縮率が非線形 / 読みのタイポは density で縮めない / グリッド `12×0.8=9.6` を外す)。

> 本バッチは**構造規約のみ**。control-height 等の per-density 実値・pointer 適用機構・compact ヒット域検証は範囲外 (#61、実需要待ち)。

---

---

### 3-6. Token Catalog Story / Guideline の規約

[`components/tokens/`](../../components/tokens/) 配下の token カタログは component とは別構造で運用する。Props を持たず、token scale を視覚化するのが目的。component 規約 (§5) は適用しない。

**ファイル構成** (2 ファイル):

| ファイル | 担当 |
|---|---|
| `TokenCategory.stories.tsx` | flat catalog の Storybook story (1 story = 1 軸) |
| `TokenCategory.guideline.mdx` | 概要 + カタログ link + (任意) 設計方針 / 迷ったらこれ + 関連 |

**Story (`.stories.tsx`) の規約**:

- **flat catalog**: 各 story は 1 grid で並べる (内部 subsection 禁止、認知負荷の元)
- **軸が複数あれば story を分ける**:
  - 例: Typography → `FontSizes` / `FontWeights` / `LineHeights` / `LetterSpacings` / `FontFamilies` の 5 story
  - 例: SemanticColors → `Background` / `Surface` / `Text` / `Border` / `State` / `ContainerPairs` の 6 story
- **軸が 1 つは 1 story** (`Catalog` という名前で 1 つにする。どのページでも同じ名前で一覧にたどり着けるように)
  - 例: Spacing / Radius / ZIndex / Opacity / Breakpoints / Colors (Primitive)
- **特殊な比較 view** は追加 story として持ってよい (例: SemanticColors の `Container Pairs` は機能色の組合せパターン)
- 各 story に `parameters.docs.description.story` で 1 文の説明 (`.guideline.mdx` の Story 概要欄にも表示される)
- **`tags: ['autodocs']` は付けない** (`.guideline.mdx` 側が Docs を兼ねる)
- 色・余白は semantic Tailwind utility (`bg-surface` / `text-onSurface` 等) で描画

**Guideline (`.guideline.mdx`) の規約** — 標準セクション (上から順):

1. **`# Token Category`** — h1 タイトル
2. **`## 概要`** — 1〜2 文。「何の token か / どの utility で使うか / Primitive vs Semantic の位置付け」
3. **`## カタログ`** — story への link list。**`<Story of={...} />` 埋め込みは禁止** (Catalog は story 側で完結させ、Guideline はリンクのみ)。複数 story がある場合は箇条書きで全 story を 1 行説明付きで列挙
4. **`## 設計方針`** (任意) — why の箇条書き。how (具体値) は story が見せるので冗長にしない
5. **`## 迷ったらこれ`** (任意) — quick-pick 表。複数候補から迷う場面が多い token (Color / Typography / Spacing 等) で有効
6. **`## 関連`** (必須) — 他 token / AGENTS.md §3 / `design-system-strategy.md` 設計原則 へのリンク

**書かない**:

- Story を `<Story of={...} />` で guideline 内に埋め込まない
- Material 3 / Carbon / Primer 等の他 DS 用語を user-facing docs に書かない (設計の "why" は AGENTS.md に集約)
- 設計移行履歴 (「旧 X」「旧 Y」等) を `description` フィールドに残さない (CHANGELOG が SSoT)

**参考実装**:

- [`components/tokens/Colors.{stories,guideline}`](../../components/tokens/) — Primitive 軸 1 (palette catalog 1 つ)
- [`components/tokens/SemanticColors.{stories,guideline}`](../../components/tokens/) — Semantic 軸複数 (6 story、Container Pairs を含む) + 迷ったらこれ

### 3-7. lint が強制する規約 (`npm run lint`)

lint が強制する規約の一覧は [`AGENTS.md`](../../AGENTS.md) の §3-7 にある。ここは、その一覧の「primitive typography 直参照禁止」と「story・`.storybook`・guideline の文字も `type-*`」の 2 つの検査の細部。

- **文字の直書きの検査が見る範囲** (#155): 上の 2 つは同じパターンで、名前の段 (`text-{xs〜5xl}`、行間つきの `text-sm/6` も / `leading-{none〜relaxed}` / `tracking-{tight〜wide}`) に加えて、**任意の値** (`text-[13px]` / `text-[length:var(--x)]` / `leading-[1.2]` / `tracking-[0.02em]`) と、**variant 付き** (`md:text-sm` / `hover:leading-tight` / `cols:text-xs` / `[&_p]:text-sm` のように `:` で終わる接頭辞がいくつ付いていても。`!` や負の `-` が付いていても) を落とす。`text-[…]` のうち色 (`text-[color:…]` / `text-[#…]` / `text-[rgb(…)]` / `text-[var(…)]` など。型の無い `var()` は Tailwind が色として生成する) はこの検査の対象外で、色は上の「生 hex / 色 bracket 禁止」が見る。`text-[…]` は「色と分かるもの以外は落とす」向きなので、色なのに落ちたら `text-[color:…]` と型を書く。mdx は `className=` (`…ClassName=` も) の値を、文字列 (`"…"`) も式 (`{cond ? 'text-sm' : 'type-body'}` の両方、`cn(…)` の引数、template の `${…}` の中) も、複数行にまたがっていても読む。複数行の `className` の `type-ignore` は、直書きの語の行かその直前のほか、`className=` の行かその直前でもよい。**拾わないもの**: 別の場所で定義した変数の中身 (mdx の `className={styles}`)、`${}` をまたいで組み立てた名前 (`` `text-${size}` ``)、パターンに無い名前の段 (`leading-6` / `tracking-wider` など。CSS が生成されないので `check:utilities` が落とす)

#### story と guideline の文字の置き換え (#145)

上の「story・`.storybook`・guideline の文字も `type-*`」で直書きを置き換えるときの表。大きさではなく**役割**で選ぶ。

| 今 | 置き換え先 | 備考 |
|---|---|---|
| `text-xs` | `type-caption` | 12px・行間 1.5 |
| `text-sm` | `type-supporting` | 14px・行間 1.5 |
| `text-sm font-medium` | `type-label` | 14px・medium・行間 1.5 |
| `text-md` | `type-body` | 16px・行間 1.5 |
| `text-lg` / `text-xl` 以上・`font-bold` の見出し | `type-item-title` / `type-section-title` など、役割で選ぶ | 大きさではなく役割で (hero / page / section / item) |
| `leading-*` / `tracking-*` | 外す | `type-*` が行間・字間を持つ |
| `font-mono` | 残す (`type-caption font-mono` のように並べる) | 書体は別の軸 |

- **表で決まらない箇所は置き換えずに残し、理由を書いて検査から外し (上の `eslint-disable-next-line` / `type-ignore`)、PR に一覧で書く** (例: 大きさの違いそのものを見せる見本)
- **写真**: preset の `text-xs` / `text-sm` は大きさだけで行間を持たず、親から受け継ぐ (多くは 1.5)。`type-*` も行間 1.5 なので、置き換えても写真はほとんど変わらない想定 (変わるのは親の行間が 1.5 でない所だけ)。変わったら、その箇所を前後の写真で PR に示す (§9-4)
- **対象外**:
  - Tokens のカタログ (`components/tokens/**`): 大きさの段そのもの (`text-xs`〜`text-5xl`) を見せるのが目的で、§3-6 の別構造。ラベルだけ `type-*` にするかは、必要になったら別に決める
  - 出荷コンポーネント: すでに上の lint が守っている

### 3-8. テーマ契約 — 三層 themeable モデル (#59)

マルチブランドの**テーマ契約は semantic 層に置く**。「正しいブランドテーマ = themeable な semantic トークンの完全な集合で、検証 (コントラスト + 距離 #58) を通るもの」と定義する。primitive ramp は契約でなく任意の generator の領域 (§3-1 注記)。適用機構は CSS 変数 override 一本 (A2 #57 で Tailwind 依存が外れ override に収斂、#56 の「色は semantic 経由」規律が前提)。

themeable トークンを 3 層に分け、機械可読な manifest [`tokens/theme-contract.json`](../../tokens/theme-contract.json) で定義する (#109 Color-3)。`check:theme-contract` ([`scripts/check-theme-contract.mjs`](../../scripts/check-theme-contract.mjs)、`verify` に組込) が「semantic の全 token がどれか 1 層にちょうど 1 回出る」ことを保証するので、**token を足すときは層を決めて manifest にも追記する** (決めずに足せない)。テーマ値そのものの検証 (多テーマの contrast / 距離) は未作成:

- **① 必須 themeable** — ブランドが必ず供給 (妥当な既定なし)。`surface.primary` の 1 色のみ (#109)。`surface.primary-muted` (薄い面) は同じ ramp の 50 段から決まるので任意層で既定継承する。ペア前景 (`onSurface.inverse` / `onSurface.primary`) は固定の白でなく primary の明度から自動導出 + コントラスト検証する設計 (上書き可、導出 generator は別途)。
- **② 任意 themeable** — 上書き可、未指定は既定継承、上書き時のみ不変条件で検証。status 一式 (success/error/warning/info の surface / -muted / on / border)・`border.focus`・brand 連動 overlay (`state.hover-primary` 等)・将来 accent。**成長は ② で行う**。
- **③ 固定** — 上書き不可、保証の土台。中性 canvas (`bg.default` / `surface.default/subtle` / overlay)・中性テキスト (`onSurface.default/subtle`)・中性境界 (`border.default/subtle` 系)・中性 state overlay (`state.hover/active`)・disabled / skeleton。ブランド背景が要る場合は canvas を override させず、別ロール (`brand-surface` 等) を ② に足す。

**テーマ契約 semver** (§10-6 (b)): **必須 (①) の追加 = 全テーマ作者への破壊 = MAJOR / 任意 (②) の追加 = 既定継承で後方互換 = MINOR**。① は小さく安定に保つ。

> 本バッチ範囲外 (実需要待ち): 前景の自動導出 generator / テーマ完全性チェック CI / テーマ別 contrast 多テーマ行列 / `brand-surface` 実装。

### 3-9. 軸の変数命名規約 — brand × mode × density (#60)

テーマには 3 つの直交する軸がある。触る変数集合がほぼ disjoint なので合成が安全 (brand/mode = 色トークン `--color-*` / density = 寸法トークン spacing・control-height)。

**規約: 軸は同名の semantic 変数を別セレクタで再定義する。軸別変数名を作らない。**

```css
/* ✅ OK — 同名変数をセレクタで再定義 */
:root            { --color-surface-primary: …; --control-height-md: 48px; }
[data-mode=dark] { --color-surface-primary: …; }   /* mode が色スライスだけ再定義 */
[data-density=compact] { --control-height-md: 36px; } /* density が寸法スライスだけ再定義 */

/* ❌ NG — 軸別変数名 (コンポーネントが軸を意識させられる) */
:root { --color-surface-primary-dark: …; --control-height-md-compact: 36px; }
```

- コンポーネントは**単一の変数名 / utility** (`bg-surface-primary` / `--control-height-md`) を使い続け、brand × mode × density を一切意識しない。解決値はセレクタ (属性) が切り替える。
- 合成は属性の重ね掛け: `[data-theme=acme][data-mode=dark][data-density=compact]`。各軸が自分の変数スライスだけ再定義する (直交)。
- mode の dark 値は §3-4-2、density の値の持ち方は §「md = default / サイズスケール」を参照。
- 本バッチは**命名規約 (構造) のみ**。dark / compact の実値・適用機構・検証行列は範囲外 (#60 / #61、実需要待ち)。
