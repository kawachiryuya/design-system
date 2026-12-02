
# Changelog

本プロジェクトの主要な変更点を記載する。フォーマットは [Keep a Changelog](https://keepachangelog.com/ja/1.1.0/) に準拠し、バージョニングは [Semantic Versioning](https://semver.org/lang/ja/) に従う。

判定基準は [AGENTS.md §10 Semver 規約](./AGENTS.md#10-semver-規約) を参照。

## [Unreleased]

### Fixed

- **FormDialog・ConfirmDialog: 開いた直後・閉じた直後の押し間違いを受け付けていた** ([タスク](https://app.notion.com/p/42845cfa365881238903d6de2553d9a7)、元は #177): 狭い幅の FormDialog が続けて開く・閉じるとき (人数を変更 → 座席の再配置)、確定のダブルクリック・指の 2 回押しの 2 回目が、次の dialog の確定や、閉じた後の下の画面 (下のナビなど) に当たっていた。共通の土台 (`DialogBase`) に、下から出る面と同じ 300ms の守りを入れた。開いてから 300ms (`showModal()` から。出し直しも含む) は dialog の中の、閉じてから 300ms (閉じ方によらない。開いたまま外されたときも) は画面のどこでも、指・マウスの押下 (click の `detail` > 0) を受け付けない。この間に押し始めた押下は、300ms を越えて離しても受け付けない。キーボード (Esc・Tab・Enter・Space)・`el.click()`・読み上げの「実行」(`detail` 0 の click)・スクロールはいつでも受ける。閉じてすぐ別の dialog が開いたときは、2 つの守りが重なるだけで長くならない。幅では分けない
  - **しくみ**: 閉じた直後の守りは文書に capture の listener を付けて止め、守りの間と、その間に始まった押下が終わるまでで外す (`components/_internal/pressGuard.ts`)。300ms の値はこのファイルの 1 か所で、下から出る面 (`BottomSheet`) も同じ値を読む
  - **止めないもの**: 止めるのは押した結果の実行 (click) だけ。押した所へのフォーカスの移動とスクロールは止めない (守りの間に入力欄を押すと、値は変わらないがフォーカスは移る。下から出る面の守りと同じ)
  - **部品が持てない分**: 同じ FormDialog を開いたまま中身だけ次の段に替えるときは、部品からは「開いた」が分からないので守らない。使う側の守りが要る (FormDialog の guideline のアクセシビリティに書いた)
  - **使う側への影響**: 開いた・閉じた直後 300ms の指・マウスの押下が効かなくなる。テストで dialog を開いてすぐ (閉じてすぐ) 指・マウスで押しているところは、300ms 待つ (story は `afterOpenGuard()`)。prop・見た目・`data-*`・CSS は変わらない
  - **story**: FormDialog に `PressGuard` (幅 1280)・`NarrowPressGuard` (幅 375)、ConfirmDialog に `PressGuard` を足した (どれも撮影しない)。FormDialog・ConfirmDialog・Menu・Toast の play は、開いた・閉じた直後に指・マウスで押す前に `afterOpenGuard()` で待つ形に直した
  - **Semver (§10-1)**: PATCH (バグ修正)
- **Radio: 選んだものにマウスを乗せると、中の点が消えていた** (#180): 点は `box-shadow` (preset の `.ds-radio:checked`、内側 3px の白) で描いていて、ホバーの `box-shadow` (塗りに重ねる黒 8%) がそれを置き換えていた。選んだもののホバーを utility から preset の規則 (`.ds-radio:checked:enabled:hover`) に移し、点と黒 8% を 1 つの `box-shadow` に並べて持つ (点の値は preset の 1 か所)。iPhone では、押した後もホバーが残るので、選んだ直後に点が消えて見えていた
  - **見た目の変化**: 選んだ Radio にホバーしたときだけ。べた塗りの丸 → 点のある丸 (白い輪は白のまま、中の点に黒 8% が重なる)。ホバーしていないときは 1px も変わらない。選んだもののホバーの出入りは、すぐ切り替わっていたのが 0.2 秒で変わるようになる (白い輪は途中も出たまま)。`<fieldset disabled>` の中の Radio は、ホバーしても何も出なくなる (前は、選んでいないものに外側の輪が出て、選んだものは点が消えていた)。前後の写真は `docs/pr-photos/180-radio-hover/`
- **Checkbox: エラーで indeterminate のとき、塗りが緑のままだった** (#180): エラーのときは、checked と同じ赤 (`surface.error`・枠は `border.error-strong`) にする。エラーでない indeterminate は変わらない
  - **story**: Radio の Overview に、ホバーの見本 (選んだもの・選んでいないもの、error も) を、Checkbox の Overview に「Error + indeterminate」を足した (Chromatic の写真が変わる)
  - **配信契約 (§10-6 (c))**: BREAKING ではない。`dist/styles.css` では、規則 `.ds-radio:checked:enabled:hover` と、`.indeterminate\:bg-surface-error`・`.indeterminate\:border-border-error-strong`・`.enabled\:hover\:shadow-…` (Radio の外側の輪。2 つ) が増える。消える・名前が変わるクラスは無い (`.hover\:shadow-…`・`.checked\:hover\:shadow-…` は Checkbox が使うので残る)。足した規則は `scripts/component-css-rules.mjs` の一覧にも足した (2 つの配信の形の両方に出ていることを `check:styles`・`check:preset-styles` が見る)
  - **Semver (§10-1)**: PATCH (バグ修正)。使う側で直す所は無い

### Changed

- **`AGENTS.md` の長い節の本文を `docs/agents/` に移した**: 毎回読まれる `AGENTS.md` を短くするため (1033 行・123KB → 500 行・56KB)。見出しと § の番号はすべて `AGENTS.md` に残し、本文を移した節は、見出しの下に「いつ読むか」と行き先を書いた。移した先は 4 つ: `docs/agents/tokens.md` (§3-1〜§3-9 の token を定義する側の規約。§3-2 のホバーとフォーカスの規則と §3-7 の lint の一覧は `AGENTS.md` に残る) / `components.md` (§5〜§7) / `verification.md` (§8-4・§9-4・§9-5) / `release.md` (§10-3〜§10-6)。移した本文は、相対リンクの向き (`./` → `../../`) と、§5-5-1 の `check:refs` の行のほかは変えていない。§ の番号は変えていないので、番号を指しているコメント・story・スクリプトは直していない
  - **配る物**: `docs/agents/` を `package.json` の `files` に足した (`AGENTS.md` から指す先が、使う側の `node_modules` でも開ける)。`exports` は変えていない
  - **検査**: `check:refs` が `docs/agents/` の見出しも有効な § として読み、`AGENTS.md`・`docs/agents/` 自身の § 参照、`docs/agents/` の見出しの番号が `AGENTS.md` に残っていること、`AGENTS.md` が指す行き先の文書があることも見る
  - **Semver (§10-1)**: PATCH (docs の変更。部品・token・配信 CSS は変えていない)。consumer 影響なし。`AGENTS.md` の中の節へ `#…` で張っているリンクは、見出しが残っているので切れない

## [8.0.1] - 2026-11-29

**Toast が、狭い幅で AppShell の下のナビに重ならなくなった (#195)** 修正のリリース。知らせが出ている間もナビが押せる。使う側は何も書かなくてよく、8.0.0 からの移行で直す所は無い。

### Fixed

- **Toast: 狭い幅で AppShell の下のナビに重なり、知らせが出ている間ナビのボタンが押せなかった** (#195): 下のナビがあるときは、ナビに重ねず、その上に出す (ナビの上端と 16px あける)。使う側は何も書かない (prop は足していない)。CSS だけで決める: 文書に AppShell の下のナビの入れ物 (`data-ds-bottom-nav`) があって空でなく、幅が `shell` 未満で、置き場が dialog の中に移っていない (`popover` が無い) ときだけ、置き場の下端を `calc(64px + env(safe-area-inset-bottom))` (`theme(spacing.16)`。ナビの高さ `h-16` と同じ値で、文字の大きさの設定に左右されない。iPhone のホームバーの分はナビ自身が `padding-bottom: env(safe-area-inset-bottom)` で持つ前提。AppShell の main の `pb-20` と同じ前提) に上げ、下の余白を 16px にする。上げないのは、ナビの部品が `null`・`false`・空の fragment を返して入れ物が空のときだけ。空白の文字・`display: none` や高さ 0 の要素を返したとき、使う側がナビ自身を別の幅で隠したとき (ナビに `md:hidden` など) は、ナビが見えなくても上がる。ナビを出さない画面では、`showBottomNav={false}` にするか、ナビの部品が `null` を返す
  - **変わらないもの**: 広い幅 (`shell` 以上)・`showBottomNav={false}`・AppShell を使わない画面・dialog を開いている間 (#169。置き場は dialog の中で、下端は今までどおり 0。FormDialog のフッター・下から出る Menu の一番下の項目には今までどおり重なる) は、位置が 1px も変わらない。出入りの動き・払う・秒数・枚数・フォーカスの戻しも変わらない。AppShell を使わずに下に固定のものを置いた画面では、部品はそれを知らないので今までどおり重なる
  - **変わるもの**: Toast がナビの上に出るので、AppShell の footer (狭い幅ではナビのすぐ上に来る) や本文の最後の行には、知らせが出ている間重なる (前はナビに重なっていた)
  - **見た目の変化**: Toast の EdgeCases の幅 375 で、Toast がナビの上に出る (Chromatic の写真が変わる)。前後の写真は `docs/pr-photos/195-toast-nav/`。ナビに上の枠線 (1px) があると、間は 15px になる
  - **配信契約 (§10-6 (c))**: BREAKING ではない。AppShell の下のナビの入れ物に `data-ds-bottom-nav` が付く (足すだけ)。`dist/styles.css` には、Toast の置き場の 2 つの規則 (`@media not all and (min-width: 1024px)` の中の `:root:has([data-ds-bottom-nav]:not(:empty)) ….:not([popover])`) が増えるだけで、消える・名前が変わるクラス・`data-*`・CSS 変数は無い
  - **story**: Toast に、撮影しない play の `--narrow-above-bottom-nav`・`--narrow-null-bottom-nav`・`--narrow-over-dialog-bottom-nav` (幅 375) を足した

## [8.0.0] - 2026-11-27

**Toast を作り直した (#91)** 破壊的リリース。役目を「いまの操作の結果を一言で」に絞り、出し方は `useToast()` だけ、種類は `success`・`error` の 2 つ、秒数・置き場所・枚数は部品が決める。あわせて、Cluster・ActionBar の `gap` から使われていなかった `2xl` を消した (#51)。7.0.0 からの移行は、下の ⚠ BREAKING CHANGES の各項目の Migration を当てる。Toast・`gap="2xl"` を使っていなければ、直す所は無い。

各項目は、移行に要る手順を落とさないよう、圧縮せずにそのまま残している (5.0.0〜7.0.0 と同じ)。

### Added

- **Popover・Menu の Playground に、足りなかった Controls を足した** (#91、#185): story だけの変更。部品・撮影する story は変えていない。consumer 影響なし

### ⚠ BREAKING CHANGES

- **Toast を作り直した: 役目を「いまの操作の結果を一言で」に絞り、出し方は `useToast()` だけ、秒数・置き場所・枚数は部品が決める (props・名前・見た目・挙動・story の URL の変更、#91)**: 種類は `success` (できた、既定) と `error` (できなかった) の 2 つ。1 文 (`message`) + 操作 1 つまで、見出しは無い。非推奨の期間は置かずに消した (AGENTS §10-5 の例外。利用側は rail-demo だけ)
  - **消えるもの (型で落ちる)**: 単発の `<Toast open onClose>` と型 `ToastProps`・`ToastContent`・`ToastPosition` / `variant` の `warning`・`info`・`neutral` / `title` / `description` (→ `message`) / `showToast` の `duration` / `ToastProvider` の `position`・`defaultDuration`・`maxToasts`。`message` は `string` (以前の `description` は ReactNode)。新しい型: `ToastOptions` (`showToast` に渡すもの)・`ToastAction`
  - **既定の種類が `info` から `success` に変わった**: `variant` を書かずに出していた所は、青い面の i の印から、濃い面のチェックの印 (できた) で出る。失敗を出していた所は `variant: 'error'` を書く
  - **秒数は部品が決める**: できた 5 秒、操作つきのできた 7 秒 (以前は操作つきは消えなかった)、できなかったは消えない。触れている間・マウスが乗っている間・中にフォーカスがある間は残り時間を止め、離れたら残りから再開する
  - **置き場所**: どの幅も画面の下の中央 (狭い幅は左右 16px の余白、広い幅は最大 28rem = `content.max-width.sm`)。下のもの (AppShell の下のナビ・FormDialog のフッター) は避けずに重ねる (以前の既定は右下)
  - **見た目**: 濃い面 (`surface.neutral-strong`) に白い文字、できなかったは赤い面 (`surface.error`)。先頭のアイコン (できた `check_circle`・できなかった `error`) も白で、文が 2 行以上でも 1 行目に固定。角丸 `rounded-md`・影 `shadow-lg` (以前は `shadow-md`)、文字は `type-supporting`。ボタンは文の右に置いても文が 1 行に収まるときだけ横並び、収まらなければ下の段に右寄せ (flex-wrap)。ボタンの高さ 44px、フォーカスの輪は白い内側の輪 (`focus-ring-on-fill`。`border.focus` は濃い面で 1.62:1・赤い面で 1.21:1 で見えないため)、ホバーは黒 8% (`state.hover`)
  - **閉じる**: × を無くし、できなかったにだけ「閉じる」の文字のボタン (操作の左、通常の太さ。読み上げ名は今までどおり「通知を閉じる」)。できたは閉じるボタンを持たない
  - **操作を押すと、その Toast は閉じる** (以前は `onClick` を呼ぶだけで閉じなかった)
  - **下へ払うと消える**: 下へ 24px より多く動かして離す (指に付いて動く)。Toast の面に `touch-action: none` と `user-select: none` が付く。動きを減らす設定では出入りの動きを無くす
  - **枚数**: ふだん 1 枚で入れ替え。できなかったが出ている間はそれを残し、新しい 1 枚をその上に (最大 2 枚)。できなかったが続けて出たら新しいほうだけ残す (以前は最大 5 枚を積んだ)
  - **DOM・配信 (型では分からない)**: 置き場は `fixed z-toast inset-x-0 bottom-0 …` の div に `data-ds-toast-layer` (中に最大幅の入れ物 → `role="status"` / `role="alert"` の 2 つの入れ物)。1 枚の面に `data-variant="success" | "error"`・`data-state="entering" | "open" | "exiting"`・`data-dragging` (払っている間)・CSS 変数 `--ds-toast-drag` / `--ds-toast-fade` (払っている間の位置と薄さ)。dialog を開いている間に置き場を一番上の dialog の中へ移す仕組み (#169) はそのまま
  - **読み上げの入れ物**: `role="status"` / `role="alert"` の 2 つは、今までどおり空でも常に置く (空の間も読み上げの木に残る)
  - **置き場の下の余白**: iPhone のホームバーを避けるよう `env(safe-area-inset-bottom)` を見て決める (`max(16px, safe-area)`、広い幅は `max(24px, safe-area)`)
  - **直した不具合 (#176)**: Toast の中にフォーカスがあるまま閉じる・消えると、フォーカスが body に落ちていた。今は出したときにフォーカスがあった要素に戻す (その要素が消えた・dialog の後ろで押せないときは、Toast に入る直前の要素、それも無ければ Toast がいる dialog)。指・マウスで閉じたときは、戻した要素に次にキーが押されるまで輪を出さない
  - **story の URL**: `composites-toast--overview` は中身が変わり `[375, 1280]` の 2 枚に。新しく `composites-toast--edge-cases` (撮影、置き場所)・`--auto-dismiss`・`--auto-dismiss-with-action`・`--pause-while-hovered`・`--stacking`・`--swipe-to-dismiss`・`--focus-return` (撮影しない)。`--press-released-outside`・`--hover-replaced`・`--blur-to-other-window`・`--narrow-long-content` (撮影しない) も足した。`--scenarios` の `position` の Control は無くなった
  - Migration (前 → 後):
    ```tsx
    // 前
    <ToastProvider position="top-right" defaultDuration={4000} maxToasts={3}>…</ToastProvider>
    showToast({ variant: 'success', title: '保存しました', description: '変更を反映済み' });
    showToast({ variant: 'info', description: 'アーカイブしました', action: { label: '元に戻す', onClick: undo }, duration: 0 });
    showToast({ variant: 'warning', description: '残り 1 件です' });
    <Toast open={open} onClose={() => setOpen(false)} variant="error" description="送信できませんでした" />

    // 後
    <ToastProvider>…</ToastProvider>
    showToast({ message: '保存しました' });
    showToast({ message: 'アーカイブしました', action: { label: '元に戻す', onClick: undo } }); // 7 秒で消える
    // warning・info・neutral は Toast に無い: 画面に残すなら <Alert>、操作の結果なら success / error に
    showToast({ variant: 'error', message: '送信できませんでした' }); // 単発の <Toast> は useToast() に
    ```
    探し方: `grep -rnE "<Toast[ >]|ToastProps|ToastContent|ToastPosition|position=|defaultDuration|maxToasts|description:|title:|duration:|variant: '(warning|info|neutral)'" src` (Toast の呼び出しの中だけ直す)。`title` と `description` は 1 文にまとめる。操作の文言が別の画面への案内 (「一覧を見る」など) なら、本文の Link に移す。Toast の閉じるを `×` のアイコンで探すテストは、文字のボタン (`getByRole('button', { name: '通知を閉じる' })`) に。右上・上に出ることを前提にした余白 (Toast を避けるための padding など) は外す
- **Cluster・ActionBar の `gap` から `2xl` (48px) を消した。間の段は Stack と同じ `xs`〜`xl` の 5 つ (型・配信 CSS の変更、#51)**: Stack は 3.0.0 で `2xl` を消した (#47) が、「Stack と同じ段」と書いている Cluster と ActionBar には残っていた。design-system の中でも rail-demo でも使われていない。非推奨の期間は置かずに消した (AGENTS §10-5 の例外。利用側は rail-demo だけ)
  - **消えるもの (型で落ちる)**: `ClusterGap`・`ActionBarGap` の `'2xl'` (`<Cluster gap="2xl">`・`<ActionBar gap="2xl">`)
  - **配信 CSS (型では分からない)**: `dist/styles.css` から `.gap-12` が消える (この 2 つの部品だけが使っていた)。利用側が Tailwind を通さずに `dist/styles.css` の `gap-12` を当てにしている所があれば、効かなくなる
  - **story**: Cluster の Overview から `gap=2xl` の行が消える (URL は変わらない)。Cluster・ActionBar の Playground の `gap` の Control から `2xl` が消える
  - Migration: 型検査 (`tsc`) が全部落とす。型を通らない所 (mdx など) は ``grep -rnE "gap[=:][[:space:]{\"'`]*2xl" src`` で探す (Cluster・ActionBar のものだけ直す)。グループの中の間なら `gap="xl"` (24px) に。離して置きたいなら `justify="between"` か、グループを分ける。48px のページの区切りは `<Section>`

## [7.0.0] - 2026-11-27

**重なって出る部品を役割で選ぶ形にした (DDR-3、#157)** のと、**色・文字・ホバー・フォーカスの規則を 1 つずつにそろえた (#109 / DDR-1、DDR-2 #131)** 破壊的リリース。`DropdownMenu` → `Menu`、`Modal` → `ConfirmDialog`・`FormDialog` (別名は残していない)。Menu・Popover は幅 640px 未満で下から出る。文字は text style `type-*`、Typography の `variant` は役割名、フォーカスの輪は outline の `focus-ring*`、brand と warning の色相が変わる。6.0.1 からの移行は、下の ⚠ BREAKING CHANGES の各項目の Migration を上から順に当てる (型で落ちない変更が多いので、grep の手順も当てる)。

各項目は、移行に要る手順を落とさないよう、圧縮せずにそのまま残している (5.0.0・6.0.0 と同じ)。

### Added

- **ポインタ (指・マウス) で開いた重なりの中では、キーが押されるまでフォーカスの輪を出さない: 属性 `data-ds-hide-focus-ring`** (#157、AGENTS §3-2): preset の `focus-ring` / `focus-ring-inset` / `focus-ring-on-fill` は、この属性を持つ要素とその中では輪を出さず、ブラウザ既定の輪 (`outline-style: auto`) も消す (`:where()` で包むので詳細度は変わらない)。Menu が入口を指・マウスで押して開いたとき (click の `detail` > 0) に、メニュー (広い幅のパネル・狭い幅の面) に付け、中でキーが押されたら外す。フォーカスは今までどおり項目へ移す。閉じたときも同じで、ポインタで閉じたとき (外を押す・帯を引く・閉じるボタンや項目を押す) は入口に属性を付け、次にキーが押されるか入口からフォーカスが外れたら外す (入口は使う側の要素だが、付けるのはこの属性だけ)。iPhone の Safari で、指で開いた直後の項目と、閉じて戻った入口に輪が出ていた (`:focus-visible` の判断がブラウザごとに違う)。新しい配信契約 (属性名・`dist/styles.css` の `focus-ring*` のセレクタ)。属性を付けない限り見た目は変わらない
- **Icon の登録簿に `check` (チェック) を足した** (#157): Menu の選択中の印に使う。Icon の Overview の写真が 1 つ増える
- **下から出る面 (内部の土台 `BottomSheet`) と、画面の幅の判定 `useIsNarrowViewport` を `components/_internal/` に足した** (#157 の本実装の 1 本目): 背景を押すと閉じる軽い重なり (選ぶ = Menu、補足 = Popover) が、画面の幅 640px 未満のときに使う面。`<dialog>` の `showModal()`、高さは中身なり (上限 85dvh)、上端の帯を下に引いて閉じる、開閉 200ms。`components/index.ts` からは export しない (公開 API の変更なし)。出荷している部品 (Menu になる DropdownMenu・Popover・Modal) は変えていない。`dist/styles.css` には、この面が使う utility が増える (既存のクラスは変わらない)。新しく付く名前 (配信契約、§10-2): `<dialog>` の `data-state="open" | "closed"`・`data-dragging` (引いている間)・CSS 変数 `--ds-bottom-sheet-drag` (引いた距離)。背景のスクロール止めは `_internal/scrollLock` (開いている面の数を数え、最後の 1 つが閉じたときに元の inline の指定へ戻す) に分けた。確かめるための story は `Internal/BottomSheet` (視覚回帰は撮らない)
- **フォーカスの輪の utility `focus-ring` / `focus-ring-inset` / `focus-ring-on-fill` と、角丸 `rounded-inner-sm` / `rounded-inner-md`** (DDR-2 #131、AGENTS §3-2「フォーカスの規則」): preset が components 層に生成する。外側 2px＋すき間 2px / 内側 2px / 濃い塗りの内側 (白、縁から 2px 内側)。出る条件 (`:focus-visible`) を中に持つので、`focus-visible:` を付けずに 1 つ書くだけ。値は CSS 変数 (`--focus-ring-width` / `--focus-ring-offset` / `--color-border-focus` / `--color-on-surface-inverse`) を読むので、利用側は変数の上書きで変えられる。`rounded-inner-*` は枠線 1px の内側の角丸 (丸い枠の中に詰まった要素の角を枠に沿わせる)
- **lint: フォーカスの表現は `focus-ring*` だけ** (AGENTS §3-7): 出荷コンポーネントで `outline-none`・`focus:` / `focus-visible:` 付きの `ring-*` / `outline-*` / `border-*` / `bg-*` / `shadow-*`・`ring-inset`・`ring-offset-*` を書くと error。`check:contrast` に `border.focus` × 各下地 (bg.default / surface.subtle / neutral・success・error・warning・info の薄い面) と白い輪 × `surface.primary` を登録 (いずれも 3:1 以上)。consumer 影響なし
- **フォーカスの輪の検査と、lint の穴埋め** (#139、AGENTS §8-4 / §3-7): `test-storybook` が部品の story (`Primitives/*` / `Composites/*`) で、始めた時点でフォーカスがある要素 (プログラムから移したフォーカス) と Tab で順に来る要素の outline が「実線・2px 以上・`border.focus` (濃い塗りの内側は白)」かを確かめる。Tab で来ない所を見せるため、Popover の Playground の play は最後にキーボードで開いたまま残し (中に押せるものが無いパネル自体のフォーカス)、SegmentedControl の Overview に「未選択」(何も選ばれていない) の行を足した (Overview の写真が変わる)。何も出ない・ブラウザ任せ (`outline-style: auto`)・決めた色以外の輪で落ちる。既知 finding は `FOCUS_RING_EXEMPT` (AppShell の story のデモ用の素の `<a>`、#141 で直す)。lint は `peer-focus*:` / `group-focus*:` / `focus-within:` / arbitrary の `[&:focus-visible]:` での ring / 枠線 / 塗り等も弾くようにした (今の部品に該当なし)。部品の見た目は変わらない。consumer 影響なし
- **フォーカスの輪の検査を、狭い幅でだけ出る要素にも広げた** (#152、AGENTS §8-4): 既定の幅 (1280px) の後、story が `parameters.chromatic.viewports` で宣言している残りの幅 (AppShell / TwoColumn / SplitPane の 375px) でも検査する。AppShell の下のナビのように 1280px では出ない要素が、これまで検査の外だった。検査だけの変更で、consumer 影響なし
- **狭い幅の動きを play と axe で守る** (#165、AGENTS §8-4「幅で構造が変わる story」): `test-storybook` の axe が、輪の検査と同じく story の `parameters.chromatic.viewports` の残りの幅 (375px) でも見る。play は幅ごとに story を分け、狭い幅の story は Storybook の viewport の global (`globals.viewport = '375-667'`) で走る幅を宣言し、test-runner が描く前にその幅にして終わったら戻す。狭い幅の story を足した (どれも撮影しない): Menu の NarrowSheet (下から出る面・行 48px 以上・選ぶ・Esc / 背景 / 閉じるボタンで閉じる・入口へのフォーカス) / NarrowConfirm (項目から開いた ConfirmDialog を閉じると入口へ) / NarrowReturnFocus (面から開いた別の Menu)、Popover の NarrowSheet、FormDialog の NarrowFullScreen (画面いっぱい・本体だけスクロール)、ConfirmDialog の NarrowButtons (ボタンが収まる)。動きがあるときだけ通る道を守る 2 つは `parameters.reducedMotion = { disable: true }` で test-runner の動きを減らす設定の強制を外す。部品・撮影する story は変えていない。consumer 影響なし
- **`surface.neutral-muted` (neutral.100)** を追加 (#109 Color-5): 中性の薄い面。Badge soft neutral が `surface.disabled` を借りていたのを解消 (無効でないものに disabled の token を使わない)。theme contract 固定層、contrast-pairs に `onSurface / surface-neutral-muted` を登録
- **ホバーの規則を 1 文に統一し、無反応だった Checkbox / Radio / Switch にホバーを追加** (#109 順番 5 / DDR-1、AGENTS §3-2): 白地 → brand 8% (`state.hover-primary`) / エラー系 → error 8% / 濃い塗り・役割色の面 → 黒 8%。例外は入力欄 (枠線を一段濃く) のみ。小さい部品は外側 4px の輪 (`hover:shadow-[0_0_0_4px_…]`)。影はホバーに使わない
- **`border.primary-strong` (teal.600)** を追加: brand の枠線 (Button secondary / Badge outline primary / FilterChip active)。塗り (`surface.primary`) と同じ段で、`border.focus` (700) は focus ring 専用に。theme contract の任意層、contrast-pairs に non-text ペアを登録
- **`Tokens/Color/Regression` swatch story (Chromatic 専用、`diffThreshold: 0`)** (#109 Color-4、§9-4): primitive 全段 + semantic 全 token を文字なしの平坦な色面で並べ、閾値 0 で撮る。Chromatic の既定閾値では token 値の微調整 (#115 の brand 変更、RGB +22) が部品の snapshot で「unchanged」に吸収され検出できなかった盲点への対策。consumer 影響なし。
- **テーマ契約の manifest `tokens/theme-contract.json` と `check:theme-contract`** (#109 Color-3、§3-8 / §10-6 (b)): semantic color token (現在 47 個) を required (`surface.primary` の 1 色) / optional (status 一式・brand 連動の文字 / 縁 / overlay・`primary-muted`) / fixed (中性の canvas / 文字 / 境界 / state / disabled / skeleton) の 3 層に振り分けた。`verify` に組み込んだ check が「全 token がどれか 1 層にちょうど 1 回」を保証するので、token を足すときは層を決めて manifest にも追記する。テーマ値の検証 (多テーマの contrast / 距離) は未作成。consumer 影響なし。

### ⚠ BREAKING CHANGES

- **Toast: dialog を開いている間も見えて押せるようにした。置き場の DOM・閉じるボタンの読み上げ名が変わる (配信契約 §10-6 (c)、#169)**: `ConfirmDialog`・`FormDialog`・狭い幅の `Menu`・`Popover` (下から出る面) は `<dialog>.showModal()` で一番上の層に出て、ブラウザはその外をすべて inert にする (z-index は効かない。外の要素を `popover` で一番上の層に出しても、見えるだけで押せない・フォーカスが入らない)。そのため dialog を開いている間に出した Toast は、背景の後ろに隠れて見えない・押せない・読み上げられなかった。`ToastProvider`・単発の `<Toast>` は、modal の dialog が開いている間だけ、置き場を**一番上の dialog の中**へ移して `popover="manual"` で一番上の層に出し、閉じた・DOM から外れたら元の場所へ戻す (DOM の要素を動かすだけで、出ている Toast・残り時間は作り直さない)。dialog を 2 段に重ねたときは上の dialog へ、上を閉じたら下へ移る。指・マウスで開いた dialog の中でも、Toast の中でキーを押せば輪が出る (AGENTS §3-2)。dialog の中で Toast をキーボードで閉じたら、フォーカスは dialog そのものへ移る (body に落ちない)。props は変わらない。dialog が無いときの位置・重なり順・見た目は変わらない (4 つの `position` × 幅 375・1280 で、写真が画素まで同じことを確かめた)
  - **変わるもの (どれも型では分からない)**: (1) **閉じるボタンの読み上げ名**: `aria-label="閉じる"` → `"通知を閉じる"` (dialog の中で dialog の × と同じ名前にならないため。Alert の閉じるは変えていない)。(2) **DOM**: 置き場 (`fixed z-toast` の div) の外側に `display: contents` の div (クラス `contents`) が 1 つ増えた (元の場所の目印。箱を作らないので配置は変わらない)。(3) **modal の dialog が開いている間**、置き場はその dialog の**最後の子**になり、`popover="manual"` が付く (dialog の子の数・最後の子が変わる)。(4) **クラス**: 置き場に `m-0 p-0 border-0 bg-transparent overflow-visible text-inherit` と、`position` の反対側の辺の `top-auto` / `bottom-auto` / `left-auto` / `right-auto` が付いた (`popover` になったときのブラウザの既定を打ち消すため。ふだんは既定と同じ値)。配信 CSS に `bottom-auto`・`left-auto`・`right-auto`・`contents` が増えた (`top-auto` は前からある)。消える・名前が変わるクラス・`data-*`・CSS 変数は無い
  - **Migration (利用側が確かめること)**: Toast の閉じるを名前で探すテスト・E2E を直す (`grep -rnE "name: ?['\"]閉じる['\"]|aria-label=\"閉じる\"|getByLabel(Text)?\(['\"]閉じる" src tests e2e` で探し、Toast のものは「通知を閉じる」に。dialog の中の × を `within(dialog).getByRole('button', { name: '閉じる' })` で探すテストは、Toast が出ていても 1 つに決まるようになる)。置き場を子の結合子で指す CSS (`親 > .z-toast` など。`grep -rn '> *\.z-toast\|> *\.fixed' src`) は子孫セレクタに。dialog の子の数・最後の子 (`dialog > :last-child` / `dialog.lastElementChild` / `children.length`) を見る CSS・テストは、Toast の置き場が入っている間は 1 つ多くなる
  - ページで 1 つの見張り (`MutationObserver`、文書の `open` 属性と要素の出し入れ) を、最初の Toast が描かれたときに始め、最後の Toast が外れたときに止める。それより前から開いていた dialog の順は分からないので、フォーカスを含む dialog を一番上とみなす
  - guideline: 「別コンポーネントの方が適切な場面」に「FormDialog の中の入力の誤り・保存の失敗は dialog の中の Alert・欄のエラー」、アクセシビリティに「画面いっぱいの FormDialog を開いている間に、操作つきの Toast を出さない (確定のボタンに重なる)」を足した。`Scenarios`・`OverDialog`・`OverDialogProviders`・`OverDialogRemoved`・`OverDialogStacked`・`OverDialogUnmount` の story を足した (撮影しない)
- **`DropdownMenu` を `Menu` に改名し、画面の幅 640px 未満では下から出す (props・名前・story の URL・見た目と挙動の変更、#157)**: 役割「選ぶ」(押した要素に属する選択肢・操作から 1 つ。選んだら閉じる) の部品。どちらで出すかは部品が幅で決める (使う側は選ばない)。640px 以上は今までどおり押した要素の近く、640px 未満は下から出る面 (`<dialog>` の `showModal()`。背景が暗くなり、背景はスクロールしない。上端の帯を引いて閉じられる)。開いている間に幅が境目をまたいだら閉じる
  - **名前**: `DropdownMenu` → `Menu`、`DropdownMenuProps` → `MenuProps`、`DropdownMenuItem` → `MenuItem`、`DropdownMenuPlacement` → `MenuPlacement`。`DropdownMenu` の別名は残さない (TS で catch)
  - **`aria-label` を無くし、必須の `title: string` に一本化**: 狭い幅では面の見出し、広い幅では `role="menu"` の読み上げ名。`title` が無いと型で落ちるが、**`aria-label` を残したまま `title` を足すと型は通り、`aria-label` は黙って捨てられる** (JSX の `aria-*` は余分な prop として型で検査されないため)。置き換えのときに `aria-label` を探して消す (下の Migration)
  - **足したもの**: 項目の `selected?: boolean`。1 つでも `selected` を持つ項目があると「1 つ選ぶ」メニューになり、項目は `menuitemradio` + `aria-checked`、選択中の行の右にチェック (広い幅でも)。開いた直後のフォーカスは選択中の項目 (無ければ最初の有効な項目)
  - **挙動の変更**: 無効な項目は `disabled` 属性でなく `aria-disabled="true"` になった (押してもフォーカスが項目から外れない。属性セレクタで見ていた場合は変わる)。狭い幅の行は 48px 以上・文字は `type-body`。入口に `onPointerDown` が付く
  - **story の URL**: `composites-dropdownmenu--playground` → `composites-menu--playground`、`composites-dropdownmenu--overview` → `composites-menu--overview`、`composites-dropdownmenu--guideline` → `composites-menu--guideline`。新しく `composites-menu--overview-single-choice` (撮影)・`--single-choice`・`--scenarios`・`--return-focus` (撮影しない)
  - **Modal の背景のスクロール止めを、下から出る面と共有の止め方 (`_internal/scrollLock`) に乗せた**: Modal を開いている間、body に加えて html も `overflow: hidden` になる。開いているものの数を数え、最後の 1 つが閉じたときに元の inline の指定へ戻す (面を閉じながら Modal を開くと、Modal を閉じた後も body が止まったままだった)
  - Migration: `sed -i -E -e 's/\bDropdownMenu(Props|Item|Placement)?\b/Menu\1/g' -e "s#composites/DropdownMenu#composites/Menu#g" -e 's/composites-dropdownmenu--/composites-menu--/g' <files>`。そのあと、各 `<Menu>` の `aria-label="…"` を `title="…"` に書き換える (`title` は必須で、無いと型で落ちる。ただし `aria-label` が残っていても型は通るので、探して消す: `grep -rn -A12 '<Menu' src | grep 'aria-label'` で `<Menu` の後ろ 12 行の中の `aria-label` を拾い、`<Menu>` の props なら `title` に移して消す。入口の `<Button aria-label>` は対象外)。選択肢から 1 つ選ぶメニュー (並び順など) で、文言に「(選択中)」などを書いていた場合は `selected` に置き換える
- **Popover を、画面の幅 640px 未満では下から出す (props・見た目と挙動の変更、#157)**: 役割「補足」(押した要素についての説明や軽い操作。外を押すと閉じる) の部品。どちらで出すかは部品が幅で決める (使う側は選ばない)。640px 以上は今までどおり押した要素の近く (見た目は変わらない)、640px 未満は下から出る面 (`<dialog>` の `showModal()`。背景が暗くなり、背景はスクロールしない。Tab で面の外 (背景のページ) には出ない。閉じるボタンにも Tab で行ける。上端の帯を引いて閉じられる。中身の文字は `type-body`)。開いている間に幅が境目をまたいだら閉じる。名前・story の URL は変わらない
  - **`aria-label` を無くし、必須の `title: string` に一本化**: 狭い幅では面の見出し、広い幅ではパネル (`role="dialog"`) の読み上げ名 (広い幅の見た目には見出しを出さない)。`title` が無いと型で落ちるが、**`aria-label` を残したまま `title` を足すと型は通り、`aria-label` は黙って捨てられる** (JSX の `aria-*` は余分な prop として型で検査されないため)。置き換えのときに `aria-label` を探して消す (下の Migration)
  - **`placement`・`offset`・`className` は広い幅でだけ効く** (狭い幅の面には付かない)
  - **挙動の変更 (広い幅も)**: 開いた直後のフォーカス先の判定を、狭い幅の面と同じ「Tab で来られる最初の要素」にした (非表示・inert の中・`tabIndex=-1` を飛ばす。無ければパネルそのもの)。入口に `onPointerDown` が付く。指・マウスで開いたときは、キーが押されるまでフォーカスの輪を出さない (`data-ds-hide-focus-ring`、指・マウスで閉じて入口に戻したときも。Menu と同じ規則、AGENTS §3-2)。`onOpenChange` は入口・外・Esc・閉じるボタン・帯・幅の変化で、開閉ごとに 1 回ずつ
  - **直した不具合 (広い幅)**: 開いている間に入口を押すと、ブラウザが外を押したとして閉じた直後に click で開き直し、閉じられなかった / Modal の中で開いたまま Modal の背景を押すと、Modal まで閉じた (今は Popover だけ閉じる) / Modal の中の何も無い所を押して閉じると、フォーカスが Modal そのものに残った (今は入口へ) / 別の Menu などから開いたとき、閉じるとフォーカスが開く前の要素 (Menu の入口) へ戻った (今は Popover の入口へ)
  - **直していないもの (広い幅、Menu と同じ)**: controlled で親が閉じる要求を無視すると、外を押す・Esc でパネルは消え、`aria-expanded` は true のまま残る (出し直さない)。その状態で入口を押すと、パネルを出し直す (Menu も同じにした、下の Fixed)
  - **`onOpenChange` を 1 回の操作で二度呼ばない**: 広い幅で開いている間に入口を押して閉じると、ブラウザの閉じる知らせ (light dismiss) と click の両方が閉じる要求になり、親が遅れて閉じる (setTimeout 等) と `onOpenChange(false)` が 2 回届いていた。今は、この押下でパネルが閉じたときは click の側では要求を出さない (押しかけて外で離したときも知らせの側が出す)。狭い幅で親が閉じる要求を断り続けたまま Esc を続けると、ブラウザは止められない cancel の後に面を閉じ、1 回の Esc で 2 回届いていた (下から出る面の土台を直した。Menu の狭い幅も同じく直る)。開く要求には何も効かせない。親が要求を断ったときも、次の操作ごとにもう一度要求を出す (キーボード・読み上げの「実行」(detail 0 の click)・`el.click()` も毎回)
  - **狭い幅**: 親が閉じる要求を断ったまま Esc を続けると、ブラウザが面を閉じる (止められない)。そのまま消えていた件は直した (下の Fixed)
  - **story**: `composites-popover--overview` は `[375, 1280]` の 2 枚になる (1280 の見た目は変わらない)。新しく `composites-popover--overview-text-only` (撮影、文だけの中身)・`--first-focus`・`--scenarios`・`--return-focus`・`--late-close-0`・`--late-close-100`・`--gate-open`・`--gate-close` (撮影しない)
  - Migration: 各 `<Popover>` の `aria-label="…"` を `title="…"` に書き換える (`title` は必須で、無いと型で落ちる。ただし `aria-label` が残っていても型は通るので、探して消す: `grep -rn -A12 '<Popover' src | grep 'aria-label'` で `<Popover` の後ろ 12 行の中の `aria-label` を拾い、`<Popover>` の props なら `title` に移して消す。入口の `<Button aria-label>` は対象外)。中身の先頭に見出しを書いていた場合、狭い幅では面の見出し (`title`) と二重になるので、`title` に移すか消す。狭い幅で背景が止まり外を押しても下の要素は押せなくなる (面の背景が受ける) ので、Popover を開いたまま背景を操作させる使い方をしていたら見直す
- **`Modal` を役割で 2 つに分けた: 確認 = `ConfirmDialog`、作業 = `FormDialog` (名前・props・story の URL・見た目と挙動の変更、#157)**: `Modal` は別名・非推奨の期間を置かずに消した (AGENTS §10-5 の例外)。どちらも土台はネイティブの `<dialog>` の `showModal()` で、**外 (背景) を押しても閉じない** (今の Modal は既定で閉じた)。Esc・×・取り消しボタンは取り消しとして `onClose` を呼ぶ。確定しても部品は閉じない (親が `open` を false にする)。閉じるボタンは 48px (今の Modal は 40px)。開閉の動きは無い (今と同じ即時)
  - **`ConfirmDialog`** (確認): どの幅でも中央のカード (幅 28rem = 今の `md`、狭い幅は左右 16px)。ボタンは部品が持つ 2 つ (取り消し tertiary → 確定。右寄せ、収まらないと折り返す)。props は `open`・`onClose`・`title: string` (必須)・`children` (短い説明、任意)・`confirmLabel` (必須)・`onConfirm`・`cancelLabel` (既定「キャンセル」)・`destructive` (確定を destructive の Button に)・`confirmLoading`・`returnFocusRef`。`role="alertdialog"`、説明があれば `aria-describedby`。開いた直後のフォーカスは確定ボタン (`destructive` のときは取り消しボタン)
  - **`FormDialog`** (作業): **狭い幅 (640px 未満) は画面いっぱい** (角丸・影なし。見出しの行とフッターは固定で本体だけスクロール。下端に safe-area)、広い幅は中央の大きいカード (幅 42rem = 今の `lg`、高さは 85% まで)。中身を部品が `<form>` で包み、フッター (取り消し tertiary → 確定 primary `type="submit"`) も部品が持つ。入力欄で Enter を押すと確定 (`onSubmit(e)`。ページの移動は部品が止める。ブラウザの入力チェックは効く)。props は `open`・`onClose`・`title: string` (必須)・`children`・`onSubmit`・`submitLabel` (必須)・`cancelLabel`・`submitDisabled`・`submitLoading`・`returnFocusRef`。開いた直後のフォーカスは本体の最初の押せるもの (無ければ dialog)。`size` は持たない (幅は 1 つ)。中に置いた Menu・Popover の中から起きた送信 (そこの入力欄で Enter) では確定しない
  - **無くした props**: `size`・`closeOnEsc`・`closeOnOverlayClick`・`hideCloseButton`・`initialFocusRef`・`Modal.Body`・`Modal.Footer` (要るものが出たら足す)。`onCancel` は渡せなくなった (今の Modal では渡すと Esc の扱いを上書きしていた)。`className` と残りの dialog の属性は今までどおり `<dialog>` に付き、`ref` も `<dialog>`。型 `ModalProps`・`ModalBodyProps`・`ModalFooterProps`・`ModalSize` も無くなった (TS で catch)
  - **足したもの**: `returnFocusRef` (閉じたときにフォーカスを戻す要素。狭い幅の Menu の項目から確認を開くと、Menu の面は閉じているので、指定しないと閉じた後のフォーカスが body に行く)。**Menu・Popover の入口に付けた `ref` が入口の要素を指すようになった** (今までは部品が上書きしていた。`returnFocusRef` に渡すため。React 18 は `element.ref`、19 は `props.ref` から読み、どちらでも警告を出さない。合成した ref は入口の ref が変わらない限り同じなので、描き直しで呼び直さない)
  - **開いたまま部品ごと外したとき**: 閉じてから外し、フォーカスを開く前の要素 (`returnFocusRef` があればそこ) へ戻す
  - **フォーカスの扱い (どちらも)**: FormDialog から破棄の確認 (ConfirmDialog) を重ねて開き、「破棄する」で同じ描画で 2 つとも閉じると、確認が先に閉じるのを待ってから FormDialog が閉じ、フォーカスは FormDialog の入口へ戻る (使う側は戻り先を渡さなくてよい。「破棄をやめる」なら打っていた欄へ)。読み込み中 (`confirmLoading`・`submitLoading`) で押したボタンが押せなくなり、フォーカスが行き先無しに外れたら、dialog そのものに置く (body に落ちて Tab でブラウザの外へ出ない。失敗して開いたままなら Tab で確定へ戻れる)。親が閉じる要求に応えずに出し直したときは、閉じられる直前にフォーカスがあった中の要素へ戻す。指・マウスで開いたかの判定は、`{open && <ConfirmDialog open … />}` の形でページで最初の dialog を開いても効く
  - **フォーカスの輪**: 指・マウスで開いた (直前の操作が指・マウス) ときは、中でキーが押されるまで輪を出さない (`data-ds-hide-focus-ring` を `<dialog>` に付ける)。指・マウスで閉じて戻したフォーカスも同じ (AGENTS §3-2)。キーボード・読み上げの「実行」で開いた・閉じたとき、まだ何も操作していないときは出す
  - **直した不具合**: 閉じるボタンが 40px だった / フッターに `ActionBar` を入れると幅 0 に潰れた (フッターは部品が持つようになり、本体の中に置いた ActionBar は潰れない) / `<dialog>` の中の `<form method="dialog">`・外からの `dialog.close()` で閉じると `onClose` が呼ばれず、背景のスクロール止めが残った (今は `onClose` を呼び、親が閉じれば止めも外れる) / 親が閉じる要求に応えないまま Esc を続けると、ブラウザが dialog を閉じて消えたままになった (今は `open` が true のままなら出し直す。1 回の Esc で `onClose` は 1 回)
  - **story の URL**: `composites-modal--playground`・`composites-modal--overview`・`composites-modal--guideline` は無くなった。新しく `composites-confirmdialog--playground`・`--overview` (撮影、[375, 1280])・`--overview-destructive` (撮影、[375, 1280])・`--scenarios`・`--guideline`、`composites-formdialog--playground`・`--overview` (撮影、[375, 1280])・`--edge-cases` (撮影、[375, 1280])・`--scenarios`・`--guideline`。Menu・Popover の `Scenarios` の場面 `inModal` → `inFormDialog`、Menu の `modal` → `confirm`
  - **中の Menu・Popover の面を開いたまま外から閉じたとき**: 中の面も一緒に閉じる (外側だけ閉じると、見えない面が modal として残り、背景が押せなくなった)
  - **どちらにするかの見分け方**: 中身に入力欄 (Input・Select・Checkbox など) があるもの、`size="lg"`・`size="full"` だったもの → `FormDialog`。入力が無く「実行してよいか」を確かめるもの (`size="sm"`・`md` の多く) → `ConfirmDialog`。入力が無く読ませるだけのもの (利用規約など) はどちらにもしない (押した要素の補足は `Popover`、長い文は別のページ)。メニューの代わりに使っていたもの → `Menu`
  - Migration: (1) `grep -rnE '<Modal\b|Modal\.(Body|Footer)|import .*\bModal\b' src` で使っている所を出し (`showModal`・`aria-modal` は拾わない)、上の見分け方でどちらにするか決める。(2) `ConfirmDialog`: `<Modal title="…" …><Modal.Body>説明</Modal.Body><Modal.Footer><Button variant="tertiary" onClick={close}>キャンセル</Button><Button onClick={ok}>保存</Button></Modal.Footer></Modal>` → `<ConfirmDialog title="…" onClose={close} confirmLabel="保存" onConfirm={ok}>説明</ConfirmDialog>` (確定が destructive なら `destructive`、取り消しの文言が違えば `cancelLabel`)。(3) `FormDialog`: `<Modal size="lg" title="…"><Modal.Body>入力</Modal.Body><Modal.Footer>…</Modal.Footer></Modal>` → `<FormDialog title="…" onClose={close} submitLabel="適用" onSubmit={(e) => { save(new FormData(e.currentTarget)); close(); }}>入力</FormDialog>` (中の `<form>` は外す。確定ボタンの onClick の処理は `onSubmit` へ)。(4) `title` が ReactNode だった所は文字列にする (必須)。`closeOnOverlayClick` / `closeOnEsc` / `hideCloseButton` / `initialFocusRef` / `size` は消す。(5) Menu の項目から開いていた所は、入口に `ref` を付けて `returnFocusRef` に渡す。(6) 置き換え漏れは `grep -rnE '<Modal\b|import .*\bModal\b|composites-modal--' src docs` で確かめる (TS は `Modal` の import で落ちるが、Storybook の URL は落ちない)
- **フォーカスの表現を規則 1 つに統一し、輪を ring (box-shadow) から outline に (視覚変化・配信 CSS の変更、silent break、DDR-2 #131)**: 規則は「輪は `border.focus` の 2px。外側に出す余地があれば外側＋すき間 2px、無ければ内側。フォーカスが来る所には必ず出す」(AGENTS §3-2「フォーカスの規則」)。props と `data-*` は変わらない
  - **見た目が変わる部品**: 入力欄 (Input / Textarea / Select / SearchBar) は「内側 1px＋枠線の色」→ **外側 2px＋すき間** (枠線の色は変えない。クリックでも出る) / エラー時 (Button destructive・Checkbox・Radio・入力欄) の輪が赤 → `border.focus` / Alert・Toast の閉じるの輪が文字色 → `border.focus` / FilterChip が内側 1px → 外側 2px / Accordion の見出しが「内側に白 2px＋2px」→ 内側 2px (枠の角丸に沿う) / Tabs のタブが外側 (上下が切れていた) → 内側 / DropdownMenu の項目のフォーカスが塗り → 内側 2px の輪 (塗りはホバーだけ) / NumberInput の − の輪が枠の角丸に沿う / **外側の輪のすき間が白 → 塗らない (下の面の色が見える)**
  - **フォーカスが来るのに何も出なかった所に輪が出る**: Tabs のパネル・SplitPane の左右の領域 (ブラウザ任せだった)・中に押せるものが無い Popover のパネル (内側 2px、キーボードのときだけ)
  - **中身の位置が動く**: Tabs のパネルの余白 `pt-4` → `p-4` (左右と下に 16px)、SplitPane の領域に `p-2` (8px、`cols:` の左右の余白は従来どおり)。輪と中身が重ならないため
  - **配信 CSS の class が変わる**: 部品の要素から `focus:outline-none` / `focus-visible:ring-*` / `ring-offset-focus` / `ring-inset` / `focus:ring-1` / `focus:border-border-focus` / `focus:bg-state-hover-*` が消え、`focus-ring` / `focus-ring-inset` / `focus-ring-on-fill` が付く
  - **preset の `ring-focus` / `ring-offset-focus` (Tailwind の `ringWidth.focus` / `ringOffsetWidth.focus`) を削除** (utility の削除、silent break)。リポジトリ内では使わなくなった
  - **利用側への影響**: (1) 部品に `className` で `focus-visible:ring-*` を足していた場合は、ring と outline が二重に出る。輪を変えるときは CSS 変数 `--color-border-focus` / `--focus-ring-width` / `--focus-ring-offset` を上書きする。(2) `--tw-ring-*` を参照・上書きしていた場合は効かなくなる。(3) グローバルな reset で outline を消している場合 (`*:focus { outline: none }` 等)、輪は詳細度 (0,2,0) なので通常は勝つが、`!important` や後に書かれた同じ詳細度の指定には負けて消える
  - Migration: 自分の要素の `focus-visible:ring-focus focus-visible:ring-offset-focus focus-visible:ring-border-focus` (と `focus:outline-none`) は `focus-ring` に置き換える。`sed -i -E -e 's/(focus:outline-none )?focus-visible:ring-focus( focus-visible:ring-offset-focus)?( focus-visible:ring-border-focus)?/focus-ring/g' <files>`。そのあと、残った `ring-offset-focus` / `ring-focus` を手で確かめる。reset で outline を消していないかも確かめる
- **easing の token key を `ease-out` / `ease-in` / `ease-in-out` → `out` / `in` / `in-out` に (utility・CSS 変数・TS の rename、silent break、#125 D-7)**: key が `ease-` で始まっていたため utility が `ease-ease-out` と二重になっていた。Tailwind 標準と同じ `ease-out` で書けるようにした。`linear` はそのまま。値は変わらない。出荷する部品は easing の utility を使っていないので `dist/styles.css` は変わらない
  - utility: `ease-ease-out` → `ease-out`、`ease-ease-in` → `ease-in`、`ease-ease-in-out` → `ease-in-out` (preset を継承している利用側)
  - CSS 変数: `--easing-ease-out` → `--easing-out` (`-in` / `-in-out` も同様)
  - TS: `EASING['ease-out']` → `EASING.out`、`EASING['ease-in']` → `EASING.in`、`EASING['ease-in-out']` → `EASING['in-out']`
  - Migration: `sed -i -E -e 's/ease-ease-(in-out|out|in)/ease-\1/g' -e 's/--easing-ease-(in-out|out|in)/--easing-\1/g' -e "s/EASING\['ease-(out|in)'\]/EASING.\1/g" -e "s/EASING\['ease-in-out'\]/EASING['in-out']/g" <files>`
- **Principles の Iconography / Imagery を `Principles/Typography/` から `Principles/Visual/` に移した (Storybook URL の変更、silent break、#125 D-6)**: アイコンと画像は文字組みではなく、Color や Typography と並ぶ見た目の要素のため。サイドバーでは Typography の後に `Visual` 群を置いた。リポジトリ内のリンクは追従済み
  - `?path=/docs/principles-typography-iconography--docs` → `principles-visual-iconography--docs`
  - `?path=/docs/principles-typography-imagery--docs` → `principles-visual-imagery--docs`
  - Migration: `sed -i -e 's/principles-typography-iconography--/principles-visual-iconography--/g' -e 's/principles-typography-imagery--/principles-visual-imagery--/g' <files>`
- **Tokens の 5 つの story 名を `Catalog` にそろえた (Storybook URL の変更、silent break、#125 D-3)**: AGENTS.md §3-6 の「軸が 1 つなら `Catalog`」に合わせた。旧 URL は無効になる。リポジトリ内のリンクは追従済み。Shadows (`Elevations` / `TokenValues`) は軸が 2 つなので今のまま
  - `?path=/story/tokens-breakpoints--scale` → `tokens-breakpoints--catalog`
  - `?path=/story/tokens-spacing--scale` → `tokens-spacing--catalog`
  - `?path=/story/tokens-radius--border-radius` → `tokens-radius--catalog`
  - `?path=/story/tokens-z-index--layers` → `tokens-z-index--catalog`
  - `?path=/story/tokens-opacity--values` → `tokens-opacity--catalog`
  - Migration: `sed -i -e 's/tokens-breakpoints--scale/tokens-breakpoints--catalog/g' -e 's/tokens-spacing--scale/tokens-spacing--catalog/g' -e 's/tokens-radius--border-radius/tokens-radius--catalog/g' -e 's/tokens-z-index--layers/tokens-z-index--catalog/g' -e 's/tokens-opacity--values/tokens-opacity--catalog/g' <files>`
- **primitive `neutral.400` を #A3A3A3 → #8C8C8C に (視覚変化、#109 Color-5)**: `surface.neutral` (Switch off / Avatar offline / Badge dot) と `border.strong` (Checkbox / Radio の未選択の枠、Input 等の hover 枠、Badge outline neutral) が参照する段で、「状態を示す塗り」「常時表示の部品境界」として WCAG 1.4.11 の 3:1 が要るが 2.5:1 で不合格だった。400 を「UI の境界が成立する最も明るい灰色」(3.36:1) に合わせ、500 (#666、文字用 5.7:1) は据え置き。`onSurface.disabled` (neutral.400) も同じ分だけ濃くなる (免除対象、可読性は上がる)。`check:contrast` に non-text ペアとして登録し再発を防ぐ。コード変更は不要
- **ホバー表現の統一 (視覚変化、#109 DDR-1)**:
  - **`state.hover-primary` / `active-primary` の色が teal.700 → teal.600 由来に** (primary と同じ色。少し明るい薄緑)
  - **Link の `underline` 既定が `hover` → `always`** (API の既定値変更)。本文中のリンクを色だけで区別しないため。ナビゲーション等で下線を出したくない場所は `underline="hover"` / `"none"` を明示する。Breadcrumb のリンクも常時下線になり、ホバーはブランド色化 + 下線 → 面を重ねる (brand 8%) に
  - **Link `color="neutral" | "subtle"` のホバーが黒 8% → brand 8%**、**DropdownMenu の項目のホバーが黒 8% → brand 8%**、**Tabs のホバーが文字色の変化 → brand 8% の面**
  - **ToggleButton 未選択 / FilterChip / SegmentedControl 未選択のホバーで枠線を濃くしなくなった** (1 部品 1 表現)。SegmentedControl 選択中にホバー (黒 8%) が付いた。**NumberInput / SearchBar のボタンのホバーで文字色を変えなくなった**
  - **Card (clickable / href) のホバーが影 → brand 8% の面に** (`hover:shadow-md` 削除。影は浮いている層にだけ使う)
  - **Button secondary / Badge outline primary / FilterChip active の枠線が teal.700 → teal.600** (`border-border-focus` → `border-border-primary-strong`)。`border.focus` は focus ring 専用に
  - Migration: Link の下線を以前どおりにするなら `underline="hover"` を明示。枠線 token を直接使っていた場合は `border-border-focus` のうち「枠線」の用途だけ `border-border-primary-strong` に
- **Semantic typography を text style `type-{role}` に (size + 行間 + weight + 字間を 1 クラスで)、`control.sm/md/lg` を追加、primitive typography の直参照を lint で禁止 (#109 順番 4 / Typo-2)**:
  - **`text-heading-*` / `text-body-*` / `text-label` / `text-caption` → `type-*` text style** (utility rename、silent break)。旧 utility は size + 行間だけだったが、新 `type-*` は weight も含む (preset が components 層に生成。`font-*` で上書き可)
  - **見出しは size 名 (`heading.{display,xl,lg,md,sm}` 5 段) から「どこの見出しか」の役割名 4 つに**: `hero-title` (48px) / `page-title` (30px) / `section-title` (24px) / `item-title` (20px)。全段 bold。**36px (旧 `heading.xl`) は削除** (page と hero の間に役割がない)。CSS 変数も `--typography-semantic-heading-*` → `--typography-semantic-{hero,page,section,item}-title-*`
  - **Typography `variant` を役割名に**: `display` / `h1` / `h2` / `h3` / `h4` → `heroTitle` / `pageTitle` / `sectionTitle` / `itemTitle`、`body-sm` → `supporting`、`body-lg` は削除 (`body` か `itemTitle` へ) (型で検出できる)。HTML の見出しレベルは従来どおり `as` で独立に決める (`variant="sectionTitle" as="h3"`)。既定タグは hero / page → `h1`、section → `h2`、item → `h3`
  - **本文は size 名 (`body.{lg,md,sm}` 3 段) から `body` (16px) / `supporting` (14px) の 2 役割に**。`supporting` は「読み物の本文ではない UI 文言」(補助説明・エラー文・メニュー項目・Alert / Toast の文言・Breadcrumb・密な表)。**18px (旧 `body.lg`) は削除**: リード文は `body` で足り、18 bold は item-title (20 bold) と区別できないため。Input / Select / SearchBar の lg は 18 → **16px** (視覚変化、56px の入力欄に 16px は標準的)。**Link `size="lg"` を削除** (sm / md のみ、型で検出できる)。CSS 変数は `--typography-semantic-body-*` / `--typography-semantic-supporting-*`
  - **`type-control-{sm,md,lg}` を追加** (14 / 16 / 18px、medium、**行間 1 (none)**)。Button / SegmentedControl / Pagination / ToggleButton / NumberInput のラベル用。control は 1 行のラベルで高さは容器が決める契約 (折り返すと行が詰まる)。Input / Select / SearchBar / Textarea / Link / Divider / Label の文字は `type-body` / `type-supporting`
  - **lint**: 出荷コンポーネントで `text-{xs〜5xl}` / `leading-*` / `tracking-*` を書くと error (hue 直参照と同じ仕組み)。例外は Avatar の initials (理由付き `eslint-disable`)
  - **Typography `color="subdued"` / `"muted"` → `"subtle"`、Link `color="muted"` → `"subtle"`** (prop 値の削除、型で検出できる)
  - 視覚変化 (行間の正規化): Alert / Toast のタイトル (snug 1.35 → 1.5) と本文 (relaxed 1.75 → 1.5)、Label (tight 1.25 → 1.5 / caption 1.5)、Button の description (caption 1.5)、Tabs の件数 badge (none → 1.5)、Textarea の文字カウンタ (medium → regular)、EmptyState のタイトル (sm は body + bold 16px、md は item-title 20px、lg は section-title 24px)、Modal のタイトルは section-title (24px、値は不変)、Button のラベル行間 1.25 → 1 (高さは `h-*` で不変)
  - Migration: `sed -i -E 's/\btext-body-md\b/type-body/g; s/\btext-body-sm\b/type-supporting/g; s/\btext-(label|caption)\b/type-\1/g; s/\btext-heading-display\b/type-hero-title/g; s/\btext-heading-lg\b/type-page-title/g; s/\btext-heading-md\b/type-section-title/g; s/\btext-heading-sm\b/type-item-title/g'`。`text-heading-xl` (36px) は `type-page-title` (30px) か `type-hero-title` (48px) に、`text-body-lg` (18px) は `type-body` (16px) か `type-item-title` (20px bold) に手で振り分け。primitive の `text-{size}` は役割に応じて `type-body` / `type-supporting` (本文・UI 文言) か `type-control-*` (操作部品) に手で置き換え。Typography: `variant="display"` → `"heroTitle"`、`"h1"` → `"pageTitle"` (36 → 30px)、`"h2"` → `"pageTitle"` (30px) か `"sectionTitle"` (24px)、`"h3"` → `"sectionTitle"`、`"h4"` → `"itemTitle"`、`"body-sm"` → `"supporting"`、`"body-lg"` → `"body"`。Link `size="lg"` → `"md"`。`color="subdued|muted"` → `"subtle"`
- **Typography primitive の整理: font-size `base` → `md`、font-weight から `semibold` を削除、見出しを全段 bold に (#109 順番 4 / Typo-1)**:
  - **`text-base` → `text-md`** (utility rename、silent break)。16px を Tailwind 慣習の `base` ではなく size 名 (sm / md / lg) と揃えた `md` で呼ぶ。`text-base` は `check:utilities` が「存在しないクラス」として弾く
  - **`font-semibold` を削除** (utility / token `font-weight.semibold` / Typography `weight="semibold"`)。和文の system font (Yu Gothic は Medium / Bold、Meiryo は Regular / Bold) では 600 が 700 に丸められ、bold との差が存在しないため。3 段 (regular / medium / bold) に
  - **見出し (heading md / sm) の weight が semibold → bold** (視覚変化)。見出し 5 段すべて bold、階層はサイズで作る
  - 部品の semibold は役割で振り分け: 見出し的 (Card.Header / Alert・Toast のタイトル / EmptyState のタイトル / Typography h3・h4) → **bold**、ラベル的 (Tabs の件数 badge / Accordion の項目名 / Avatar の initials / Do・Don't のラベル) → **medium** (視覚変化)
  - `heading.sm` に他の heading と同じ `letter-spacing: normal` を明示 (値は不変)
  - Migration: `sed -i -E 's/\btext-base\b/text-md/g; s/\bfont-semibold\b/font-bold/g'` (ラベル的な箇所は `font-medium` に手で振り分ける)。`weight="semibold"` → `"bold"` (型エラーで検出できる)
- **brand (teal) / warning (orange) の色相と段を変更、neutral.500 を微調整 (視覚変化、primary token の色相変更は visual break §10-1。#109 順番 4 / Color-2)**:
  - **brand**: teal の ramp を hue 166 → 159 (緑寄り) で作り直し、600 = `#008555` を brand の種色にする。`surface.primary` を teal.700 (`#006F50`) → **teal.600 (`#008555`)** に移し、他の role と同じ「塗り 600 / 文字 700」に揃える (白文字 4.68、AA)。`onSurface.primary` / `border.focus` / `state.*-primary` は新しい 700 (`#006D45`、白地 6.42)。Primary Button・Switch の on・FilterChip active・Badge primary・focus ring・リンク色が変わる
  - **warning**: orange の ramp を hue 63 → **82** (黄色寄り) で作り直し。段とアンカーは不変 (600 白文字 4.86)。Alert / Toast / Badge の warning、`orange-500` のアイコン色 (非テキスト 3.67) が変わる
  - **neutral.500**: `#737373` → **`#666666`**。`onSurface.subtle` (補助テキスト) が白地 5.74 / ページ背景 5.50 になり、APCA Lc 75 を白地・ページ背景の両方で満たす (`check:contrast` の注意 2 件が解消)。neutral は L 正規化の対象外なので他 hue に影響なし
  - 各段の明度は既存パレットの段アンカー (有彩色 5 hue の OKLCH L 平均) に揃えて機械生成した。`check:contrast` の不変条件 (アンカー / step 差 / L 正規化) はすべて pass
  - Migration: 値の変更のみで名前は変わらない。brand を override している product は新しい ramp を基準に見直す
- **Color token の整理 (削除と rename、値は変更なし。#109 順番 4 / Color-1)**: 半年ぶりの点検で、使われていない token と規則に乗っていない名前を整理した。CSS 変数名・Tailwind utility 名・TS の token path が変わる (型では catch されない silent break §10-2)。見た目の変化は 1 点のみ: 文字階層の中段 (`on.soft` = neutral.700) を削除したため、Typography `subdued` と Checkbox / Radio / Switch の description (FormDescription) が neutral.500 の subtle になる。
  - **削除**: primitive の予備 7 hue (`yellow` / `lime` / `cyan` / `sky` / `violet` / `purple` / `pink`。`--color-violet-600` 等の変数と utility が無くなる。bright-hue 例外の規約も不要になった)、`surface.layer-3`、`surface.inset`、`border.emphasis`、文字色の中段 `on.soft`、`divide-border-muted` alias
  - **rename**: 下表。`bg-surface` / `text-onSurface` / `border-border` (DEFAULT) はそのまま使える。`bg-surface-default` / `text-onSurface-default` も生成する
  - **Typography**: `color="subdued"` / `color="muted"` はどちらも `onSurface.subtle` に写す (prop 値は当面維持)

  | 旧 | 新 |
  |---|---|
  | `surface.layer-1` / `bg-surface-layer-1` / `--color-surface-layer-1` | `surface.default` / `bg-surface` / `--color-surface-default` |
  | `surface.layer-2` / `bg-surface-layer-2` / `--color-surface-layer-2` | `surface.subtle` / `bg-surface-subtle` / `--color-surface-subtle` |
  | `surface.inset` / `bg-surface-inset` | (削除。`surface.subtle` を使う) |
  | `surface.secondary` / `bg-surface-secondary` / `--color-surface-secondary` | `surface.primary-muted` / `bg-surface-primary-muted` / `--color-surface-primary-muted` |
  | `on.*` / `--color-on-*` | `onSurface.*` / `--color-on-surface-*` (utility `text-onSurface-*` は不変) |
  | `on.muted` / `text-onSurface-muted` / `on.soft` / `text-onSurface-soft` | `onSurface.subtle` / `text-onSurface-subtle` |
  | `border.{role}-subtle` / `border-border-{role}-subtle` | `border.{role}-muted` / `border-border-{role}-muted` |
  | `border.{role}-emphasis` / `border-border-{role}-emphasis` | `border.{role}-strong` / `border-border-{role}-strong` |
  | `divide-border-muted` | `divide-border-subtle` |

  Migration (consumer の tsx / css に対して):
  ```sh
  sed -i -E \
    -e 's/bg-surface-layer-1/bg-surface/g; s/surface-layer-1/surface-default/g; s/surface\.layer-1/surface.default/g' \
    -e 's/surface-layer-2/surface-subtle/g; s/surface\.layer-2/surface.subtle/g; s/surface-inset/surface-subtle/g' \
    -e 's/surface-secondary/surface-primary-muted/g; s/surface\.secondary/surface.primary-muted/g' \
    -e 's/text-onSurface-(muted|soft)/text-onSurface-subtle/g; s/--color-on-(soft|muted)/--color-on-surface-subtle/g; s/--color-on-([a-z]+)/--color-on-surface-\1/g' \
    -e 's/border-(success|error|warning|info)-subtle/border-\1-muted/g; s/border-(success|error|warning|info)-emphasis/border-\1-strong/g' \
    -e 's/divide-border-muted/divide-border-subtle/g' \
    $(git ls-files '*.tsx' '*.ts' '*.css' '*.mdx')
  ```
  TS の `COLORS.on.*` は `COLORS.onSurface.*` に (型エラーで検出できる)。

### Fixed

- **Input: iPhone の Safari で、日付の欄 (`type="date"`) が親の幅を越えて右にはみ出していた** (#181): 日付の欄のときだけ、端末の見た目を外し (`appearance: none`、`-webkit-appearance` も)、`min-width: 0`・`max-width: 100%` を付けた。外すと中の文字が上に寄るので、中の値の擬似要素 (`::-webkit-date-and-time-value`、iOS の Safari にだけある) を `display: flex`・`align-items: center`・`height: 100%`・`min-height: 1.5em` で縦の中央に、`text-align: left` で左揃えにした。欄そのものは `block` のまま。date 以外の type は変わらない
  - **見た目の変化**: Chromium では無い (date の欄も、幅・高さ・文字とカレンダーの絵の位置が同じで、写真が画素まで同じ。`appearance: none` は Chromium の日付の欄の見た目を変えず、擬似要素の指定は Chromium に無い擬似要素なので当たらない)。iPhone の Safari では、端末の見た目が外れ、文字が左揃え・縦の中央になる。Overview に日付の段を、EdgeCases (狭い親の中の日付の欄) を足した (Chromatic の写真が変わる・増える)
  - **配信契約 (§10-6 (c))**: BREAKING ではない。日付の欄に `appearance-none`・`[-webkit-appearance:none]`・`min-w-0`・`max-w-full` と `[&::-webkit-date-and-time-value]:` の付いた `flex`・`items-center`・`h-full`・`min-h-[1.5em]`・`text-left` が付く。`dist/styles.css` には規則が増えるだけで、消える・名前が変わるクラス・`data-*`・CSS 変数は無い。date 以外の欄のクラスは変わらない

- **preset で使う利用側 (モード 2) で、選んだ Radio の白い点・チェックした Checkbox のチェックの絵 (indeterminate の横棒も)・ProgressBar の indeterminate の動きが出なかった** (#178): これらの規則 (`.ds-radio:checked` / `.ds-checkbox:checked` / `.ds-checkbox:indeterminate` / `@keyframes indeterminate`) は `styles/components.css` にあり、Storybook と配信バンドル (`dist/styles.css`) だけが @import していた。preset がこれらを components 層に生成するようにし、`styles/components.css` は消した (正本は `tokens/preset.cjs` だけ)。モード 2 の利用側は、DS を上げて再ビルドするだけで直る (設定の変更は要らない)
  - **配信契約 (§10-6 (c))**: BREAKING ではない。出荷するクラス名・属性・CSS 変数名は変わらない。`dist/styles.css` (モード 1) の中身は、同じ 4 つの規則が同じ値で 1 回ずつ、場所が `@tailwind base` の前から components 層 (focus-ring の後、utilities の前) に移っただけで、utilities との順序も同じ。`styles/components.css` は exports にも files にも無かったので、消しても利用側は壊れない
  - **検査 `check:preset-styles` を `verify` に足した** (AGENTS §5-5-1): モード 2 の最小のビルド (preset だけを継承し、content に出荷する部品を含める) で、要る規則がセレクタ (擬似クラスまで) と効いている宣言 (Radio は `box-shadow`、Checkbox は `background-image`、indeterminate は `background-color` と `background-image`) で 1 回ずつ、`checked:*` の utility より前に出ていること、focus-ring*・reduced-motion・type-*・`::backdrop` が出ていることを確かめる。期待する一覧は `scripts/component-css-rules.mjs` に置き、`check:styles` (モード 1) も同じ見方で読む (前はクラス名があるかだけを見ていた)。部品が使う `ds-*` のクラスや `animate-[…]` がその一覧に無いときも落ちる
  - **モード 2 の前提**: 利用側の CSS に `@tailwind components` が要る (focus-ring・`type-*` と同じ)

- **Menu と下から出る面: #157 の本実装で持ち越した 3 つ** (#157): どれも props・見た目は変わらない
  - **Menu: 入口を押しかけて外で離した後、1 回目の Enter・Space が効かなかった** (main の DropdownMenu から)。押し始めた時点の開閉を、click にならなかった後のキーボードの click (detail 0) に持ち越していた。押して出た click (detail > 0) でだけ使う (Popover と同じ)
  - **Menu (広い幅): controlled で親が閉じる要求を無視した後、入口を押しても何も起きなかった** (メニューは消えて `aria-expanded` は true のまま)。入口を押すとメニューを出し直す (フォーカスは開いたときと同じ、選択中か最初の有効な項目へ。Popover と同じ)。あわせて、メニューが出ている間に入口を押して閉じたとき、ブラウザの閉じる知らせと click の両方で `onOpenChange(false)` を 2 回呼んでいたのを 1 回にした (Popover と同じ。親が閉じる要求を無視するときだけ起きていた)
  - **下から出る面 (狭い幅の Menu・Popover): 親が閉じる要求を断ったまま Esc を続けると、ブラウザが面を閉じ (止められない)、開いているはずなのに消えたままになった** (入口を押しても出し直さなかった)。閉じる要求を出した 1 フレーム後に `open` がまだ true なら、面を出し直す (下から出る動き、フォーカスは開いたときと同じ所)。Esc を押し続けると、そのたびに閉じて出し直す。遅れて閉じる親 (setTimeout 等) は、出し直した後に閉じる
  - Menu の `Scenarios` story に場面 `pinned`・`late0`・`late100`・`gateOpen`・`gateClose` を足した (Popover と同じ。撮影しない)

- **Tabs のパネルと SplitPane の領域に、必要なときだけ Tab で止まるようにした** (#136、AGENTS §8-2): これまでは中身に関係なく常に止まっていた (`tabIndex={0}` 固定)。Tabs のパネルは**中身が押せるもので始まるとき以外は**止まる (押せるもので始まるときは Tab が中へ直接進む。文章の後に押せるものがあるときに止まるのは、Tab だけで進む読み上げの人が文章を飛ばさないため。WAI-ARIA Authoring Practices のタブの作法と同じ)。SplitPane の領域は**実際に縦か横にスクロールでき、かつ中に押せるものが無いときだけ**止まる (縦積みの幅・中身が短いときに、何もできない場所にフォーカスが来ていた)。中身と大きさを描画後に測って決める (prop は足していない。無効 (`<fieldset disabled>` の中を含む)・`visibility: hidden`・閉じた `<details>` の中の要素は押せるものに数えない。領域そのものにフォーカスがある間は、条件が変わっても止まるのをやめない)。**Tab の順番が変わる**: 利用側で「パネル / 領域に Tab で止まる」ことを前提にしたテストがあれば直す (`tabindex="0"` が付かない場合がある)。見た目は変わらない (輪のための余白は同じ)。SplitPane は hook を使うので `'use client'` が付いた
- **AppShell の story の残りの仮の部品を規則に合わせた** (#144): 下のナビ・フッターの項目を `<Link>` に (フッターは `color="subtle"`)、下のナビの絵文字を `<Icon>` に、見出しの絵文字を削除、Edge Cases のサイドバーの写しを `MockSidebar height="fill"` に統合、`MockSubBar` の `lg:` を `shell:` に。story だけの変更で consumer 影響なし
- **AppShell の story のデモ用ナビを素の `<a>` から `<Link>` に** (#141): フォーカスの輪がブラウザ任せになっていた (フォーカスの輪の検査の唯一の既知 finding)。`FOCUS_RING_EXEMPT` は空になった (仕組みは残す)。story だけの変更で、Overview / Edge Cases の 1280px の写真のサイドバーが変わる。部品の見た目は変わらない。consumer 影響なし
- **Windows のハイコントラスト (forced-colors) でフォーカスの輪が消えていた** (DDR-2 #131): ring (box-shadow) は forced-colors で描かれない。outline に変えたので残る
- **Input / Textarea の Overview でフォーカスの姿が出ていなかった**: story は `:focus-visible` を強制していたが、部品は `:focus` で輪を出していた。輪が `:focus-visible` になり一致した (Select の story は `:focus` の強制を `:focus-visible` に直した)
- **Image / Avatar の story と guideline が外部の画像 (unsplash / pravatar) を読んでいたのを、同梱の SVG に差し替えた** (#125 F-1): 視覚回帰 (Overview は撮影対象) の結果が外部の都合で揺れうるうえ、外部に出られない環境では画像が読めず、Image は代替表示、Avatar はイニシャルに落ちていた。サンプル画像は自作の SVG (風景 1 枚、人型シルエット 3 色) を `.storybook/samples/` に置き、`@sb-blocks/sampleImages` から読む。人物写真は使わない。風景の SVG は `preserveAspectRatio="none"` にし、写真と同じく Image の `objectFit="fill"` で歪むようにした (SVG が自分で縦横比を保つと fill が contain と同じに見える)。読み込み失敗を見せる `BROKEN_IMG` はそのまま。Storybook のみの変更で consumer 影響なし
- **一覧・件数・古い手順の記述を今の状態に合わせた** (#125 D / E / F-2、文書のみ): Introduction の件数 (Primitives 17 / Composites 28)、Primitives/Overview に Layout (Stack / Cluster / Center / Section) を追加し、標準ストーリー構造の説明を 3 節 (Playground / Overview / EdgeCases) に。**`Composites/Overview` ページを追加** (28 部品を用途別に一覧)。Center / Stack / Cluster guideline の「Phase 予定」と存在しない `max-w-container-default` / `py-section`、サイドバー並び順のページの無い `Platform`、`.storybook/main.ts` の「States story」を直した。AGENTS.md は §5-1 (7 節 → 3 節)・§5-3 の移行中の注記・§5-5-2・§7・§8-2・§9-4 (Playground と overlay の撮り方) を、全 45 部品が 3 節に移行済みの事実に合わせた。`bg.default` の utility が `bg-background` である理由を Tokens/Color/Semantic に書いた。Introduction と Tokens/Color/Primitive の「brand の色を切り替え」の例が `--color-surface-primary` の 1 行だけで、塗り以外 (薄い面・枠線・文字・フォーカス・ホバー) は teal のまま残ることが読み取れなかったので、brand に関わる semantic 7 つをそろえて上書きする例にした (#125 C-9)。Introduction の依存ルール「Primitive は他のコンポーネントを import しない」を事実に合わせ、「Primitive は他の Primitive を import してよい (Composite は不可)、循環させない」に書き直した (Input・Textarea → Label、Link・Image → Icon)。レビューで見つかった残り (VisuallyHidden は Playground のみという例外、§8-2 の play test は自前実装の部品だけ、FocusRing の「States story」、story 説明・JSDoc の `py-section` / `max-w-container-default`、guideline の「Phase A / B」) も直した。`check:links` が meta より前の `title:` (Accordion の FAQ データ) を拾い、`composites-accordion--guideline` を壊れたリンクと誤判定していたのを直した。story id・token・部品は変えていない。consumer 影響なし
- **Tokens/Color まわりの古い記述を今の token に合わせた** (#125 C、文書のみ): brand の塗り `surface.primary` は `teal.600` なのに、Tokens/Overview・Tokens/Color・Principles/Semantic Colors・Introduction・AGENTS.md §3-1 / §3-2 / §3-4-3 が `teal.700` / `color.primary.700` / `#006F50` のままだった。特に「brand を変えるには `--color-teal-700` を上書き」の案内は、そのとおりにしても塗りが変わらない (変わるのは文字とフォーカスだけ)。semantic 変数 (`--color-surface-primary`) を上書きする案内に直し、primitive で済ませる場合は参照している 3 段 (50 / 600 / 700) をそろえて上書きすると書いた。ほかに Tokens/Color/Semantic の件数 (Surface 18 / Border 13)・Text の story の表示名・階層の説明 (`default` / `subtle`)、Spinner guideline の Do / Don't の primitive 直書き (`bg-teal-700` → `bg-surface-primary`) を直した。Tokens/Color/Semantic の story は、並び順の配列に無い token も末尾に出すようにした (token を足しても story に出ず気づけなかった)。story id・token の値・部品は変えていない。consumer 影響なし
- **CI の検査の一覧を `verify` に一本化** (#125 G-2): CI が検査を 1 つずつ並べていて、`verify` に足した検査 (`check:utilities` / `check:preset-deps` / `check:theme-contract`) が CI に入らないままになっていた。CI は `npm run verify` を呼ぶだけにし、検査の一覧は `package.json` の 1 か所にした。「いつ、何が動くか」を README にまとめた。consumer 影響なし
- **テーマ契約の manifest `tokens/theme-contract.json` がリポジトリに入っていなかった** (#125 G-1): `.gitignore` の `tokens/*.json` (生成物の除外) に当たり、一度もコミットされていなかった。そのため `npm run verify` が最後の `check:theme-contract` で失敗し、`prepublishOnly` (= verify) を通る publish もできない状態だった。`.gitignore` に例外を足し、manifest を §3-8 の層の定義から作り直した (required 1 / optional 29 / fixed 17)。`check:theme-contract` を CI にも足した。consumer 影響なし
- **Alert / Toast / Tabs の効いていなかった `mt-px` / `-mb-px` を削除** (#125): preset が `theme.spacing` を上書きしていて Tailwind 既定の `px` が無く、CSS が生成されていなかった。見た目は今のまま (指定を外しただけ)。効かせる案は、Alert / Toast はアイコンが 1px 下がって下にずれて見え、Tabs はタブ列がスクロール領域から 1px はみ出して縦に動くため採らなかった
- **`check:utilities` が余白・寸法・位置のクラスを見ていなかった** (#125、§3-7): `p*` / `m*` / `w` / `h` / `min-*` / `max-*` / `size` / `inset` / `top` 等を対象に追加。story の `w-56` / `w-28` / `pb-56` (スケールに無い値) もスケールの値に直した
- **出荷コンポーネントで CSS を生成していなかった 7 クラスを修正** (バグ修正。視覚変化あり、#109): 出荷コンポーネントの全 class を生成 CSS と突き合わせた結果 (#107 と同種)。(1) preset が `theme.colors` / `theme.fontWeight` / `theme.transitionDuration` を上書きして Tailwind 既定を落としていたため、`text-inherit` (Card link / Typography `color="inherit"`)、`text-current` (Icon `color="inherit"`)、`focus-visible:ring-current` (Alert / Toast の閉じるボタン)、`font-normal` (Typography body 系 / `weight="normal"` / Label) が無効だった → preset に `colors.inherit` / `colors.current` と `fontWeight.normal` (= regular の alias) を追加。(2) `duration-150` (Radio / Checkbox / Pagination) → `duration-normal`、`duration-300` (ProgressBar) → `duration-slow` に token 化。(3) Typography `color="subdued"` が存在しない `text-onSurface-subdued` を指していた → `text-onSurface-soft` (token `on.soft`) に写す。**視覚変化**: Typography `subdued` が真っ黒 (`#000`) → neutral.700 に、Alert / Toast の閉じるボタンのフォーカスリングが Tailwind 既定の青 → 文字色 (currentColor) に、mode① (dist) の link Card の文字色がブラウザ既定の青 → 継承色に、ProgressBar の fill が 150ms → 300ms に、太字の親の中の Typography body が親の weight 継承 → regular に。
- **Tokens/preset: `border-border-default` が CSS を生成しておらず、枠線が文字色で描かれていた不具合を修正** (バグ修正。視覚変化あり): preset の `borderColor.border` には `DEFAULT` キーしか無く、Tailwind は `border-border` だけを生成していた。コンポーネントが使う `border-border-default` (トークン名 `border.default` と同じ綴り、AGENTS.md §3 の例示) は該当ルールが無く、枠線色が `currentColor` (= `on.default`、ほぼ黒) に落ちていた。`default` キーを足して `border-border-default` → `var(--color-border-default)` (neutral.300) を生成する。**視覚変化**: `Input` / `Textarea` / `FilterChip` (非 active) / `ToggleButton` (未選択) の通常時の枠線が ほぼ黒 → neutral.300 に、`Button` secondary / destructive の disabled 時の枠線が neutral.300 になる。あわせてホバーの `hover:border-border-strong` (neutral.400) が「通常より濃くなる」本来の向きで見えるようになる (修正前は通常の方が濃く、ホバーで薄くなっていた)。既存の `border-border` は変更なし。mode① (`dist/styles.css`) / mode② (preset 継承) の両方に効く。

### Changed

- **部品の story・`.storybook/blocks`・guideline の文字も `type-*` で書く決まりにした** (#145 手順 1、AGENTS §3-7、文書のみ): 見本が直書き (`text-sm` 等) だと出荷コンポーネントにも写るため。置き換え表と対象外 (Tokens のカタログ) を §3-7 に書いた。今ある直書き (story 約 155 か所・guideline 約 170 か所) は #145 の手順で 1 つずつ置き換え、lint は最後に広げる。consumer 影響なし
- **Storybook の共有の部品 (`.storybook/blocks`) の文字を `type-*` に置き換えた** (#145 手順 2): `Caption` (`text-xs` → `type-caption`)・`DoDontExample` のラベル (`text-xs font-medium tracking-wide` → `type-caption font-medium`)・`GuidelineToc` のリンク (`text-sm font-medium` → `type-label`)。story の写真は 110 件すべてピクセル単位で同じ (Caption は前後とも 12px / 行間 18px)。Guideline のページでは DoDontExample のラベルの字間 (0.02em) が無くなる。consumer 影響なし
- **`check:contrast` の ΔEOK (役割識別性の warn) から primary ↔ status を外した** (#109): brand が status と同系色になるのは正当 (teal × green 等) で、役割の識別は置き場所 + icon + 文字が担う。status 同士と primary-muted ↔ status は引き続き測る。
- **`check:utilities` を `verify` に追加 — 書いた Tailwind utility が CSS を生成しているかを機械検査** (CI 強化、#109): 出荷コンポーネントの utility を配信 CSS と、stories / `.storybook` / mdx の `className` を Storybook CSS と突き合わせ、生成されていないクラスがあれば fail ([`scripts/check-utilities.mjs`](./scripts/check-utilities.mjs))。#107 (`border-border-default`) と #109 (`text-onSurface-subdued` / `font-normal` / `ring-current` / Do/Don't の帯) のような「書いても効いていない」silent break を CI で止める。consumer 影響なし。
- **Tokens/preset: mode② 解決スモークテスト `check:preset-deps` を追加 + `tailwindcss` を optional peerDependency として宣言** (packaging 強化、#98 follow-up): preset.cjs は consumer のビルド時に `require('tailwindcss/plugin')` / `require('@tailwindcss/container-queries')` を解決するため、これら外部 require がすべて `dependencies` / `peerDependencies` に宣言済みかを静的検査する `check:preset-deps` を `verify` に追加。6.0.0→6.0.1 で起きた「devDependency 止まりで mode② consumer が `Cannot find module` で落ちる」packaging 回帰を CI で機械ガードする ([`scripts/check-preset-deps.mjs`](./scripts/check-preset-deps.mjs))。あわせて preset が前提とする `tailwindcss` を **optional peerDependency** (`^3.4.0`) として正式宣言 (mode② は consumer 提供 / mode① は preset 非評価のため optional)。consumer は Tailwind 3.4+ を持っていれば追加作業なし。
- **部品の story と guideline の文字の直書きを `type-*` に置き換えた (見た目が変わらない 304 か所)** (#145): `text-xs` → `type-caption`、`text-sm` → `type-supporting`、`text-sm font-medium` → `type-label`、`text-md` → `type-body`。55 ファイル。置き換えの前後で、部品の story と guideline の全 157 ページの文字のある要素 (約 17,000 個) の 大きさ・行間・太さ・字間・位置 が同じことを確かめた。見た目が変わる所と、役割の判断が要る見出しは別の PR。consumer 影響なし
- **部品の story と guideline の文字の直書きのうち、見た目が変わる所と判断が要る所を `type-*` にした** (#145 の B): SearchBar の guideline の候補 2 行 (`text-sm` → `type-supporting`、行間 23.8px → 21px)・AppShell の story のサブバーの見出し (`text-lg font-bold` → `type-page-title`、18px → 30px)・SplitPane の story の詳細の見出し (→ `type-section-title`、18px → 24px)・`leading-relaxed` 7 か所を外した (Link の story と guideline、Accordion の guideline。行間 1.75 → 1.5)・Image の story の代わりの表示の絵文字 (`text-3xl`) を `<Icon name="image" size="lg">` に。例外として残したのは 3 か所 (Typography の guideline の Don't の見本、Cluster の story の align=baseline の見本、Card の guideline の KPI の値 = 強調する数値で、当たる役割がまだ無い)。consumer 影響なし
- **文字の直書きの検査を story・`.storybook`・mdx に広げた** (#145 の C、AGENTS §3-7 / §5-5-1): lint の `text-{xs〜5xl}` / `leading-*` / `tracking-*` の禁止を `components/**/*.stories.tsx` と `.storybook/**` の ts / tsx にも掛け、eslint が読まない mdx は新しい `check:mdx-typography` (`verify` に組込) が `className` の中を見る。Tokens のカタログ (`components/tokens/**`) は対象外のまま。パターンは `scripts/typography-pattern.mjs` に 1 つにまとめ、両方が読む。B で残した 3 か所 (Cluster の story の「高め」・Typography の guideline の Don't・Card の guideline の KPI の値) は理由つきで外した (tsx は `eslint-disable-next-line`、mdx は `type-ignore: <理由>`)。見た目は変わらない。consumer 影響なし
- **文字の直書きの検査が拾わなかった書き方を塞いだ** (#155、AGENTS §3-7): lint と `check:mdx-typography` が共有するパターン (`scripts/typography-pattern.mjs`) が、任意の値 (`text-[13px]` / `leading-[1.2]` / `tracking-[0.02em]`。`text-[color:…]` などの色は対象外) と variant 付き (`md:text-sm` / `hover:leading-tight` / `cols:text-xs`) も落とす。mdx は `className={cond ? 'text-sm' : 'type-body'}` のような式の中の文字列と、複数行にまたがる `className` も読む。新しく落ちたのは Grid の guideline の Don't の見本の `text-[10px]` (4 行) だけで、`type-caption` (12px) に置き換えた (見本のセルが幅 46.6 → 52.3px・高さ 33 → 36px に。4 列で 1 行のまま)。変わるのはこの見本だけで、出荷する部品は変わらない。consumer 影響なし

## [6.0.1] - 2026-06-27

### Fixed

- **Tokens/preset: `@tailwindcss/container-queries` を devDependencies から dependencies へ移動** (packaging 修正 = PATCH、#98): mode② (consumer が preset 継承して自前 Tailwind でビルド) では `tokens/preset.cjs` が `require('@tailwindcss/container-queries')` を評価するため、consumer のツリーに当 plugin が存在しないと build が `Cannot find module` で落ちる。6.0.0 では devDependency だったため mode② consumer に推移的にインストールされず壊れていた。preset が無条件 require する以上、通常依存として宣言し consumer に自動で入るようにする (mode① は preset を評価しないので未使用だが無害)。

## [6.0.0] - 2026-06-26

### ⚠ BREAKING CHANGES

- **VR 集約モデル移行 (overlay の残: Tooltip / Toast の開状態を Overview 化、#90)** (story id 削除 = silent break §10-2): #78 overlay バッチで安定 VR 不可として見送っていた Tooltip / Toast の開状態を VR 対象化。Tooltip は新 prop `defaultOpen` で hover 不要に静的表示、Toast は**入場アニメが無いと判明**したため `ToastProvider` に `duration=0` で 5 variant を静的スタックして撮る (当初想定の「アニメ無効 API」は不要だった)。各 Playground を `disableSnapshot` に切替。Tooltip の `Placements` / `OnIconButton` / `LongText`、Toast の `Variants` / `States` / `EdgeCases` story を削除 (placement / position / usage は Playground Controls + guideline で担保)。`?path=/story/composites-tooltip--placements`・`composites-tooltip--on-icon-button`・`composites-toast--variants`・`composites-toast--states` 等の旧 Storybook URL が無効になる。

### Added

- **Composites/ActionBar: 階層付きアクション群のレスポンシブ配置 composite を追加** (新規 component = 後方互換 = MINOR、#98): 複数 Button からなるアクション群のレイアウトの確定的帰結 (向き・幅・DOM順・整列・閾値) を内部に所有し、文脈で決まる判断 (どれが primary か = 子の `variant` / `align`) だけを露出する。`orientation`(`responsive`/`vertical`/`horizontal`) / `align`(`start`/`center`/`end`/`between`、既定 `end`) / `collapseAt`(`sm`/`md`/`lg`、既定 `md`=400px) / `gap`(`xs`..`2xl`、既定 `sm`)。`responsive` は **container query** で縦↔横を切替 (viewport media query ではなく群自身の幅基準。狭い pane でも正しく縦に畳む)。幅は flex の `align-items:stretch` に委ね、縦=full-width / 横=hug+`min-w` を子幅操作なしで成立させる (幅上限はボタンに付けず container が所有)。**DOM順=優先度昇順** (tertiary→secondary→primary) で order CSS ゼロ、縦=primary 最下 / 横=primary 右端 / tab 順は最後に primary。primary が 2 つ以上で dev warn (hard gate ではない、Phase 2)。[`ActionBar.tsx`](./components/composites/ActionBar/ActionBar.tsx)
- **Tokens/preset: `@tailwindcss/container-queries` plugin を導入** (新規 devDependency、#98): `@container` / `@[Npx]:` 変種を有効化。`tokens/preset.cjs` の `plugins` に追加し、mode② (consumer ビルド) は preset 継承で、mode① は `styles:build` が `components/` をスキャンして `dist/styles.css` に precompile することで両モードに透過する。ActionBar のレスポンシブの前提。
- **Primitives/Cluster: guideline の「button row」用途を ActionBar 案内に更新** (ドキュメントのみ、#98): 階層付きアクション群は `<ActionBar>`、汎用 inline 並び・折り返しは `<Cluster>` と棲み分けを明示し two-ways-to-do-it を解消。`ClusterGap` の `sm` 用途ヒントと「別コンポーネントの方が適切な場面」表を更新。
- **Composites/AppShell: `footer` slot を追加** (optional、後方互換 = MINOR、#97): 全ページ共通フッターを内容カラム最下部 (`children` の後) に `<footer>` (contentinfo) landmark として第一級化。レール下までは貫かず**内容カラム幅の帯**として描画し、本文 (`main`) が `flex-1`・footer が `shrink-0` なので**短いページでもフッターがビューポート底に来る** (中央に浮かない)。mobile で `bottomNav` 表示時は footer に下方向余白 (`mb-20`) を確保し固定 BottomNav に隠れないようにする (クリアランスを main から footer へ移譲)。これにより従来 `TopHeader` (complementary) 内に埋もれモバイルで欠落していたフッター情報の穴を塞ぐ。[`AppShell.tsx`](./components/composites/AppShell/AppShell.tsx)
- **Composites/Tooltip: `defaultOpen` prop を追加** (optional、後方互換 = MINOR、#90): uncontrolled で mount 時に静的表示する逃げ道。主に VR / テストで開状態を hover 不要に撮るための prop (本番 UI では hover/focus 起動が原則なので通常使わない)。native `popover="manual"` を mount 時の effect で `showPopover()` する。[`Tooltip.tsx`](./components/composites/Tooltip/Tooltip.tsx)

## [5.0.0] - 2026-06-24

### ⚠ BREAKING CHANGES

- **ストーリー構造を VR 集約モデルへ移行 (Button から、段階展開)** (story id 削除 = silent break §10-2): `.stories.tsx` を **Playground / Overview / EdgeCases の 3 節**に統一する規約に変更 (AGENTS.md §5-3)。視覚回帰 (Chromatic) は props で作れる内在パターンを 1 枚に凍結した **Overview** と、文脈依存の **EdgeCases** のみを撮影し、`Playground` は撮影外。旧カタログ (`Variants` / `Sizes` / `States` / `WithIcon` / `WithDescription`) は Overview + guideline.mdx に集約し**削除**する。**Button が参照実装**として先行移行 — `Primitives/Button` の `Variants` / `Sizes` / `States` / `WithIcon` / `WithDescription` story が**削除**された (これらの Storybook URL `?path=/story/primitives-button--variants` 等は無効になる)。残コンポーネントは 1 コンポーネント = 1 PR で順次移行 (§7)。`check:conventions` の `SECTION_ORDER` に `Overview` を追加。
- **VR 集約モデル移行 (primitives バッチ 1): Badge / Spinner / Divider** (story id 削除 = silent break §10-2): 上記モデルに移行。各コンポーネントの `Variants` / `Sizes` story を削除し `Overview` に集約 (Badge: appearance×variant + dot + count / Spinner: size + color / Divider: orientation×weight + label)。`?path=/story/primitives-badge--variants`・`primitives-spinner--variants`・`primitives-spinner--sizes`・`primitives-divider--variants` 等の Storybook URL が無効になる。
- **VR 集約モデル移行 (primitives バッチ 2): Center / Cluster / Stack / Section / Typography / Skeleton / Image** (story id 削除 = silent break §10-2): 各コンポーネントの `Variants` story を `Overview` に統合し、内在軸 (Stack `align` / Skeleton `animated` / Image `objectFit`・`rounded`) を Overview に集約。文脈依存の崩れが無い Stack / Section / Skeleton は `EdgeCases` も削除。`?path=/story/primitives-*--variants`・`primitives-stack--edgecases` 等の Storybook URL が無効になる。削除した usage 合成 (Cluster header / Skeleton カード・リスト統合) は各 guideline の「使用例」節に保持。
- **VR 集約モデル移行 (primitives バッチ 3、完): Input / Textarea / Label / Link / Icon / VisuallyHidden** (story id 削除 = silent break §10-2): 残り primitives を移行し **Primitives 17/17 完了**。`Sizes`/`States`/`WithIcon`/`Variants` を `Overview` に統合 (form 系は size×state マトリクス + counter/resize 等)。form/layout 統合などの usage 合成は各 guideline の「使用例」へ移設。Icon は `Library` (icon セット総覧) を VR 対象として維持しつつ Variants/Sizes を Overview へ。VisuallyHidden は不可視のため VR 対象を持たず Playground のみ。`?path=/story/primitives-input--sizes`・`primitives-link--variants` 等の Storybook URL が無効になる。
- **VR 集約モデル移行 (composites バッチ 1): Alert / Grid / Card** (story id 削除 = silent break §10-2): `Variants`/`States` を `Overview` に統合。Alert/Card は EdgeCases を持たず (長文等は Playground で再現可)、usage 合成 (Alert: list/buttons/link / Card: notice/stat-grid) は各 guideline の「使用例」へ移設。Grid は反復 (auto-fit/cols) / placement (page の span 比率) を Overview に集約 (列数がコンテナ幅依存のため幅 680px 固定で VR を決定的に)、Playground は `mode` (auto-fit/cols) 切替 + 幅可変。`?path=/story/composites-alert--variants`・`composites-card--states`・`composites-grid--variants` 等の Storybook URL が無効になる。
- **VR 集約モデル移行 (composites バッチ 2 前半): Avatar / Breadcrumb** (story id 削除 = silent break §10-2): 旧カタログ (`Variants` / `Sizes` / `States` 等) を `Overview` に統合。Avatar Overview = content fallback (image→initials→placeholder) / size / shape / status の内在軸 (user card / avatar group 等 usage 合成は guideline へ)。Breadcrumb は唯一の視覚軸 separator (3 種) のみを Overview に凍結し、階層数・長文 truncate・link hover/focus は Controls で再現でき固有シグナルも足さないため VR 対象外 (EdgeCases は持たない)。`?path=/story/composites-avatar--variants`・`composites-breadcrumb--*` 等の旧 Storybook URL が無効になる。
- **EdgeCases を尖らせた基準で再点検: Button / Input / Link** (story id 削除 = silent break §10-2): 早期移行した primitives の EdgeCases を §5-3 の尖らせた基準 (Controls で再現できる長文・fullWidth は除外、構造ケースのみ) で見直し。Button は fullWidth / 長文折返しを削除し inner-span truncate のみ残す。Input は fullWidth+長文 placeholder が Controls 再現可のため `EdgeCases` story を削除 (Playground + Overview の 2 節へ)。Link は長文折返し / external+長文を削除し段落中インラインのみ残す。`?path=/story/primitives-input--edge-cases` の Storybook URL が無効になる。
- **VR 集約モデル移行 (composites バッチ 7: overlay): Modal / Popover / DropdownMenu / Tooltip / Toast** (story id 削除 = silent break §10-2): overlay 特例 (§7-10) で開状態を静的に凍結。Modal / Popover / DropdownMenu は top-layer が 1 つだけのため代表 1 枚を `open` 固定で `Overview` 化 (Modal=標準ダイアログ / Popover=rich content / DropdownMenu=icon+disabled+destructive を 1 パネルに集約)、各 Playground は `disableSnapshot` に切替。Modal の Sizes/States/EdgeCases、Popover の Placements/RichContent/Controlled、DropdownMenu の WithIcons/States/Controlled story を削除し size/placement/usage は Playground + guideline で担保。Tooltip (`open` prop 無し) と Toast (`position:fixed` + 入場アニメ) は安定 VR ができないため開状態 Overview を見送り Playground を撮影対象に残置 (正攻法の最小 API 追加は #90)。Modal の InitialFocus story は削除 (initialFocusRef は guideline アクセシビリティ節で説明済み)。Modal / Tooltip の Playground を args 連動にし Controls を operable に (§5-3、DropdownMenu/Popover/Toast の Controls + 視覚調整は #91)。`?path=/story/composites-modal--sizes`・`composites-modal--initial-focus`・`composites-popover--placements`・`composites-dropdownmenu--with-icons` 等の旧 Storybook URL が無効になる。
- **VR 集約モデル移行 (composites バッチ 6: layout): AppShell / TwoColumn / SplitPane** (story id 変更 = silent break §10-2): 旧 `Variants` を `Overview` にリネーム (contentMax/split/listWidth の prop カタログ)。`EdgeCases` は slot 省略 / full-bleed / sticky / empty 等、slot・className 駆動で Playground では作れない構造ケースとして維持。viewport は **EdgeCases のみ `[375,1280]`、Overview は `[1280]`** (prop カタログ contentMax/split/listWidth は desktop 機能で mobile では縦積みに潰れ重複するため)。mobile↔desktop の構造切替 (サイドバー出し分け / mobileReverse / mobile で list 非表示) は EdgeCases で検証。AppShell Overview から showBottomNav 行 (mobile 専用) を除去。`?path=/story/composites-appshell--variants`・`composites-twocolumn--variants`・`composites-splitpane--variants` の旧 Storybook URL が `--overview` に変わる。
- **VR 集約モデル移行 (composites バッチ 5: ナビ・開閉): Pagination / Tabs / Accordion** (story id 削除 = silent break §10-2): 旧 `States` / `Variants` / `EdgeCases` を `Overview` に統合。Pagination = 構造バリエーション (first/last/few/many=ellipsis/showEdges) / Tabs = tab 状態 (active/badge/disabled) + panel、多数タブの固定幅 overflow のみ `EdgeCases`、`ManualActivation` は挙動テストで見た目が Overview と同一のため `disableSnapshot` / Accordion = type (single/multiple) + states (collapsed/expanded/disabled/hover/focus、開状態を defaultOpenIds で静的化)。記事一覧 / プロフィール / FAQ ページ等の usage 合成は各 guideline の「使用例」へ移設。`?path=/story/composites-pagination--states`・`composites-tabs--states`・`composites-accordion--variants` 等の旧 Storybook URL が無効になる。
- **VR 集約モデル移行 (composites バッチ 4: 入力・選択): FilterChip / NumberInput / SearchBar / SegmentedControl / Select** (story id 削除 = silent break §10-2): 旧 `States` / `Sizes` / `WithIcon` / `EdgeCases` を `Overview` に統合。FilterChip = 状態×interaction マトリクス + icon 構成 / NumberInput = size + states (at-min/at-max/3桁) / SearchBar = size + states (empty/値あり/disabled/focus、loading=spinner はアニメで VR が揺れるため除外) / SegmentedControl = 状態×interaction + icon、多数セグメントの固定幅オーバーフローのみ `EdgeCases` / Select = size + states (required の * 含む)。Select の optgroup・長 options は native ドロップダウンを開いた時のみ見え静的に撮れないため VR 非対象 (guideline へ)。フィルターバー / 予約フォーム / ヘッダー検索 / ダッシュボード期間切替 / 住所フォーム等の usage 合成は各 guideline の「使用例」へ移設 (Layout token デモは Tokens/Layout 参照)。`?path=/story/composites-filterchip--states`・`composites-numberinput--sizes`・`composites-searchbar--states`・`composites-segmentedcontrol--with-icon`・`composites-select--sizes` 等の旧 Storybook URL が無効になる。
- **VR 集約モデル移行 (composites バッチ 3: 選択コントロール): Checkbox / Radio / Switch / ToggleButton** (story id 削除 = silent break §10-2): 旧 `States` / `EdgeCases` を `Overview` に統合。各 Overview は状態 × interaction (focus-visible / hover を pseudo 強制) のマトリクス + 付帯要素。Checkbox のみ CheckboxGroup (fieldset/legend + error の Context 伝播 = 複数インスタンス構造) を `EdgeCases` に残す。会員登録 / 注文フォーム / 設定パネル / 座席グリッド / 曜日セレクター等の usage 合成は各 guideline の「使用例」へ移設 (Layout token デモは Tokens/Layout 参照)。`?path=/story/composites-checkbox--states`・`composites-radio--states`・`composites-switch--states`・`composites-togglebutton--states`・各 `--edge-cases` 等の旧 Storybook URL が無効になる。
- **VR 集約モデル移行 (composites バッチ 2 後半): EmptyState / ProgressBar** (story id 削除 = silent break §10-2): 旧 `Sizes` / `States` / `Variants` / `EdgeCases` を `Overview` に統合し、両者とも構造的 EdgeCase を持たない 2 節 (Playground / Overview) に。EmptyState Overview = size (比例スケール) / composition (title/description/action/secondaryAction の有無)、custom icon は Playground の `icon` mapping で探索。ProgressBar Overview = color (value 値域も兼ねる) / size / label 有無 (value 端は color 行が兼ね、indeterminate はアニメで VR が揺れるため除外)。検索結果なし・エラー・空フォルダ・アップロードアニメ・ステップバー・wizard 等 usage 合成は各 guideline の「使用例」へ移設 (Layout token デモは Tokens/Layout 参照)。`?path=/story/composites-emptystate--sizes`・`composites-progressbar--variants` 等の旧 Storybook URL が無効になる。

### Changed

- **Primitives/Typography: 型スケールの並び順を統一** (declaration 順のみ、視覚/API 変化なし): `TypographyVariant` と Overview / Controls options を **font-size 大→小** (display→h1〜h4→body-lg→body→body-sm→label→caption) で統一。caption (12px、最小) を末尾に。variant の値・見た目・型は不変。
- **EdgeCases の基準を明確化** (規約のみ、AGENTS.md §5-3 / §7-10): VR の `EdgeCases` は **Playground (Controls) で再現できない構造的ケースだけ** (inner-span `truncate` 等の特殊マークアップ / コンテナ幅依存は固定幅で / 複数インスタンス・item 数依存の配置)。長文折返し・`fullWidth` 等 Controls で出せるものは入れない。

### Added

- **mode①(no-Tailwind) の最小実証サンプル + CI ガード** (#95): `examples/no-tailwind/` に Vite + React (Tailwind ゼロ) の最小アプリを追加。公開エントリ + `styles.css` / `variables.css` の 2 ファイルだけで AppShell (レスポンシブなサイドバー) + Button / Card / フォーム / Modal を描画し、mode① を end-to-end 検証する。CI (`verify` ジョブ) に「DS build → サンプル build」を追加し、exports / 配信 CSS の silent break (§10-2) を今後機械検出する。`Introduction` の「モード 1」節から導線。サンプルはパッケージ (`files`) に同梱しない。
- **`data-ds-root` マーカーを全コンポーネント / overlay root に付与** (新 DOM 契約 = §10-6(c)、MINOR、#76): 配信ベースリセットを DS サブツリー内だけに scope するための識別属性。全 44 コンポーネントの最外要素と overlay (Modal=`<dialog>` / Popover / Tooltip / DropdownMenu のパネル) に付く。以後この属性は silent-break 面 (§10-2) として扱う。

### Fixed

- **配信 CSS (mode①): Tailwind utility / フォームが動く最小 base を補完し、DS サブツリーに scope** (silent break §10-2 / 配信契約 §10-6(c)、#95 / #76): `styles.css` は preflight OFF (#57) のため、`border-style:solid` / `box-sizing:border-box` / フォーム正規化が欠落し、mode① 消費で **border が消える (button=outset / input=inset の UA 値、checkbox の枠が不可視)・`<input>` が content-box でズレる**不具合があった (examples/no-tailwind で発覚)。opinionated な preflight (見出し/リスト/body margin 等) は入れず、**utility と native フォームが動く前提だけの最小 base** ([`styles/base.css`](./styles/base.css)) を追加。さらに `*`/素タグの **global ではなく `:where([data-ds-root]…)` に scope** し (特異性 0 を維持して utility が勝つ)、**消費者の素の要素には触れない** (C-scoped、#76)。`check:styles` に「最小 base の scope 存在」「global footprint 非混入」を assert。Storybook (本物の preflight 所持) は影響なし。

- **Composites/Checkbox: 個別 `required` に視覚マーカー (`*`) を追加** (視覚変化、silent break §10-2、#89): 個別 `<Checkbox required>` は従来 native の `required` 属性が付くだけで視覚マーカーが無く、`*` を出す `CheckboxGroup` / `Input` / `Select` と非対称だった。`<Label required>` を渡すよう修正し、label の右に赤い `*` (`aria-label="必須"`) を表示。既存の `<Checkbox required>` の見た目が変わる (native の required 挙動は維持)。Overview に Required 行を復帰。[`Checkbox.tsx`](./components/composites/Checkbox/Checkbox.tsx)

- **Primitives/Skeleton: multi-line text の幅潰れを修正** (視覚バグ): `variant="text"` + `lines>1` の外側 div が `width` 未指定時にデフォルト幅を持たず、shrink 文脈 (`flex items-start` 等) で幅 0 に潰れ各行が消えていた。単一行 text と揃えて **既定 100%** を補完。[`Skeleton.tsx`](./components/primitives/Skeleton/Skeleton.tsx)

- **Primitives/Button: `description` を全 size で描画 + 行間を調整** (視覚変化、silent break §10-2): 従来 `size="sm"` では `description` を描画していなかったが、全 size で描画するよう変更 (`min-h` は最小値なので 2 行で縦に伸びるだけ、潰れない)。あわせて主ラベルと `description` の間に `gap-0.5` (2px) を追加し、詰まって見える問題を解消。既存の `<Button size="sm" description="…">` は 1 行 → 2 行表示に変わり縦に伸びる。[`Button.tsx`](./components/primitives/Button/Button.tsx)

## [4.0.0] - 2026-06-18

**A2 配信 (Tailwind 非依存化)** の破壊的リリース。消費側は DS のために Tailwind (preset 継承・`content` スキャン) を必須としなくなり、代わりに `@kawachiryuya/design-system/styles.css` + `.../tokens/variables.css` を import する方式へ。`tailwindcss` は peerDependencies から外れた。同梱の安定性ポリシー (#63) / テーマ契約・軸・密度の構造 (#59/#60/#61) は非破壊。移行は下記 ⚠ BREAKING CHANGES / Migration を参照。

### Added

- **スタイリング3規律を明文化** (#56): 色=semantic トークン経由 / 状態=`data-*` 属性駆動 / 動的値=CSS 変数。配信の Tailwind 非依存化 (A2) と将来の scoped CSS・WC 化への前提 (AGENTS.md §2「スタイリング3規律」/ §5-2 / §10-2)。
- **primitive hue 直参照を lint で禁止** (#56): `bg-teal-500` / `text-neutral-200` 等の `{utility}-{hue}-{shade}` を `eslint.config.mjs` の `no-restricted-syntax` で error 化 (string / template literal)。semantic token を使う。
- **プリコンパイル済み `styles.css` を同梱** (#57、A2): ビルド時に使用 utility のみを焼き込んだ静的 CSS を `dist/styles.css` として出荷。`@kawachiryuya/design-system/styles.css` で import。値は `var(--color-…)` 参照のままなのでテーマ override に追従。リセット (preflight) は非同梱。生成物の健全性は `npm run check:styles` (CI) が保証 (utility 焼込 / preflight・hue util 非混入)。
- **安定性ポリシーを明文化** (#63): `SUPPORT.md` 新規 + AGENTS.md §10-5 (非推奨ライフサイクル `experimental→stable→deprecated→removed` と窓 = 公開から ≥3 ヶ月経過後の最初の MAJOR、暦時間基準) / §10-6 (3 つの versioned 契約: コンポーネント API / テーマトークン契約 / CSS+DOM 配信契約、一つでも壊れたら MAJOR)。§10-2 に出荷 CSS クラス名を silent-break 面として追記。dev 限定 warn-once の `deprecate()` ヘルパー (`components/_internal/deprecate.ts`、本番 no-op) を用意。React は最新2メジャー (`^18 || ^19`) を支持。
- **テーマ契約の構造を定義** (#59、部分): マルチブランドのテーマ契約を semantic 層に置くことを公式化 (AGENTS.md §3-8)。themeable semantic トークンを三層 (必須 `surface.primary/secondary` / 任意 status・focus 等 / 固定 中性 substrate) に分け、機械可読な manifest `tokens/theme-contract.json` で定義。primitive hue 直接 override の案内は単一ブランド向けの generator 注記に降格 (§3-1)。契約 semver は §10-6 (b)。前景自動導出 generator・完全性 CI・多テーマ contrast は範囲外。
- **軸の変数命名規約を明文化** (#60、部分): brand × mode × density の 3 軸は**同名 semantic 変数を別セレクタ (`[data-mode]` / `[data-density]`) で再定義**し、`--color-surface-primary-dark` / `--control-height-md-compact` のような軸別変数名を作らない (AGENTS.md §3-9、§3-4-2 dark メモを更新)。コンポーネントは単一の変数名/utility を使い続け軸を意識しない。dark/compact の実値・適用機構・検証行列は範囲外。
- **density と size の直交を明文化** (#61、部分): density (comfortable/compact) は size 段 (sm/md/lg) と直交する大域モードで、**compact は 4 段目のサイズでなく既存スケール値を `[data-density=compact]` 下で再評価したもの** (AGENTS.md「md = default」節)。値は per-density 明示値で持つ (global multiplier 不可)。per-density 実値・適用機構・ヒット域検証は範囲外。

- **Switch / Accordion を `data-*` 属性駆動へ移行** (#56、参照実装): 状態を class 条件付加でなく属性で表す。**見た目・API は不変**。新たに公開する DOM 属性 (silent-break 面、§10-2):
  - `Switch`: track/thumb に `data-state="checked|unchecked"`、track に `data-disabled`。
  - `Accordion`: item wrapper / trigger に `data-state="open|closed"`。
  - 消費側が属性セレクタで上書きしていなければ影響なし。残りコンポーネントは後続で段階移行。
- **インタラクティブなコンポーネントに `'use client'` を付与** (#62): hook / 自前 event handler / Context Provider を持つ 20 コンポーネント (Modal / Popover / DropdownMenu / Tooltip / Toast / Tabs / Accordion / Switch / Checkbox / Radio / Select / SegmentedControl / NumberInput / SearchBar / Input / Textarea / Image / Avatar / Link / Pagination)。純表示は付けず Server Component として描ける (Next App Router / RSC 互換)。

### Removed

- **`tailwind-merge` / `tailwind-variants` を peerDependencies から削除** (#62): 内部実装詳細となったため通常 `dependencies` に降格 (消費側は直接依存不要)。

### ⚠ BREAKING CHANGES

- **消費側の Tailwind 依存を撤廃** (#57): `tailwindcss` を `peerDependencies` から削除。消費は **2 つの一級モード**に分岐する (「自社で Tailwind を使うか」で選択、**併用は不可**):
  - **モード 1 (Tailwind 不使用)**: `tokens/variables.css` + `styles.css` (プリコンパイル CSS) を import。
  - **モード 2 (Tailwind 使用)**: `tokens/preset.cjs` を継承し `content` に DS dist を含めた**単一 Tailwind ビルド** (`styles.css` は import しない)。自社コードで DS の semantic utility を書く場合はこちら。
- **`peerDependencies` は `react` / `react-dom` のみ** に整理 (#62)。`tailwind-merge` / `tailwind-variants` は `dependencies` へ降格。

#### Migration

**自社で Tailwind を使うか**で移行先が決まる。

**A. Tailwind を使わない → モード 1 へ** (preset/content を捨て、CSS import に):

```diff
- // tailwind.config.js（DS のために入れていた Tailwind 設定はもう不要）
- presets: [require('@kawachiryuya/design-system/tokens/preset')],
- content: ['./node_modules/@kawachiryuya/design-system/dist/**/*.js', /* ... */],
```

```diff
  /* アプリのエントリ CSS */
  @import '@kawachiryuya/design-system/tokens/variables.css';
+ @import '@kawachiryuya/design-system/styles.css';
- @tailwind base;
- @tailwind utilities;
```

**B. Tailwind を使い続ける (自社コードで DS の semantic utility も書く) → モード 2 のまま**:

設定変更は不要。**preset 継承も `content` の DS dist スキャンも維持し、`styles.css` は import しない**。`tailwindcss` を自社 devDependency に持ち (peer から外れたため)、依存を `^4.0.0` に上げるだけ。`tokens/preset` の export は 4.0.0 でも維持 (非破壊)。

> ⚠ **モード 1 と 2 を混ぜない**: `styles.css` (DS の precompiled Tailwind) と自社の Tailwind 出力を両方読み込むと、`.hidden` / `.shell:block` / `.lg:block` 等の base/responsive utility が 2 枚の間で source 順衝突し (どちらを後ろに置いても一方の responsive が潰れ、例えば AppShell のサイドバーが消える)、レイアウトが壊れる。Tailwind を使うなら単一ビルド (モード 2) に統一する。検証消費アプリ rail-demo はモード 2 (preset 継続) で移行。

**その他 (#62)**:

- `tailwind-merge` / `tailwind-variants` を直接 import していた場合は自社 `dependencies` に宣言する (本パッケージの peer からは外れた)。
- Switch / Accordion を属性セレクタで上書きしていた場合は `data-state` / `data-disabled` に追従する (通常は影響なし)。

## [3.0.0] - 2026-06-15

レイアウト系の総点検 (A〜G)。生グリッドクラス / 生 breakpoint / 用途名の幅スケールを排除し DS で一元管理する。複数の破壊的変更を含むため **MAJOR**。([#50](https://github.com/kawachiryuya/design-system/pull/50))

### Added

- **`<Section>` primitive 新設** (B, #47): ページの縦リズム専用。`<section>` 既定 + `as` + `padding` 必須 (`none/sm/md/lg` → `py-section-*`) + **横幅制約なし (full-width)**。将来 `background` を optional 追加するだけで full-bleed が成立する構造。
- **`<Grid>` composite 新設** (F, #45): 反復 (`minItemWidth` auto-fit / `cols` 固定 N の排他 2 形) + placement (`layout="page"` + `<Grid.Item span start>`)。生 `grid-cols-*` を排除、gutter は `grid.gutter` トークン。
- **AppShell `layout="full"`** (E, #44): contained 既定を維持しつつ full-bleed モードを追加 (consumer が `<Section>` + `<Center>` で組む)。「AppShell(shell枠) > Center(読み列)」2 層を明文化。
- **semantic breakpoint `shell:` / `cols:`** (C-1, #48): `tokens/preset.cjs` の screens に breakpoint トークンから派生追加。consumer preset で override 可。
- **`.gap-grid` / `.max-w-content-{sm,md,lg,xl}` utility** を追加 (preset)。

### Changed

- **Center `max` を size 名に** (G, #49): `form/reading/wide/marketing` → `sm/md/lg/xl` (値 448/768/896/1024 は不変)。`md` = プロース測度最適を docs に明記。
- **TwoColumn を fr テンプレート + slot API に** (A+D, #46/#43): split `6/6|7/5|8/4|9/3` (既定 `8/4`)、positional children → `children`(main) + `sidebar` prop、gutter を `grid.gutter` 単一に (density `gap` prop 廃止)。
- **SplitPane を slot API に** (D, #43): positional children → `list` prop + `children`(detail)。
- **AppShell / TwoColumn / SplitPane の構造的 `lg:` を `shell:` / `cols:` に** (C-1)。

### Removed

- **Stack `gap="2xl"`** (B, #47): page section 分割は `<Section>` に委譲 (`xl`=24px は残置)。

### ⚠ BREAKING CHANGES

型で catch されない silent break (Tailwind utility / token / 構造) を含む。consumer は下記 Migration を参照。

- **`Center` の `max`**: `form→sm` / `reading→md` / `wide→lg` / `marketing→xl`。token `layout.content.max-width.*` と utility `max-w-content-*` も同名でリネーム (silent break)。
- **`TwoColumn`**: `split="7/3"` 廃止、`gap` prop 廃止、positional children 廃止 (`sidebar` prop へ)。
- **`SplitPane`**: positional children 廃止 (`list` prop へ)。
- **`Stack`**: `gap="2xl"` 削除。
- **Tailwind utility (silent break)**: `max-w-content-{form,reading,wide,marketing}` 削除 → `{sm,md,lg,xl}`。

#### Migration

```sh
# Center max リネーム (consumer の *.tsx)
sed -i '' -E 's/max="form"/max="sm"/g; s/max="reading"/max="md"/g; s/max="wide"/max="lg"/g; s/max="marketing"/max="xl"/g' src/**/*.tsx
```

- **TwoColumn**: `<TwoColumn split="7/3"><Main/><Side/></TwoColumn>` → `<TwoColumn split="8/4" sidebar={<Side/>}><Main/></TwoColumn>`。`gap` prop は削除 (gutter は固定)。
- **SplitPane**: `<SplitPane><List/><Detail/></SplitPane>` → `<SplitPane list={<List/>}><Detail/></SplitPane>`。
- **Stack**: 段落間は `gap="xl"`、page section 分割は `<Section padding="md">` に置換。

## [2.1.0] - 2026-06-15

### Added

- **`layout.content.max-width.*` トークンと `max-w-content-*` ユーティリティを新設** (MINOR): `Center` の max 段 (form/reading/wide/marketing) を Tailwind 既定クラス直書きから token 化し、shell-level の `container.max-width` (px) のみ token 化されていた非対称を解消。値は **rem を維持** (root font-size 追従で本文 measure を保つ a11y、shell=px / content=rem の二軸)、`Center` の公開 API・visual は不変で非破壊。token カタログに `Content` story を追加し container と発見可能性を揃えた。([#41](https://github.com/kawachiryuya/design-system/pull/41))

## [2.0.0] - 2026-06-14

オーバーレイ三部作 (Popover / DropdownMenu / Tooltip) を中心とする新コンポーネント追加、`@floating-ui/dom` の初導入、AI 協業ハーネス・コントラスト / 参照 / 規約の検証ゲート整備、和文タイポ最適化を含む。新規追加が中心だが、**非機能だった `font-serif` Tailwind ユーティリティの削除 (silent break, §10-2)** を含むため §10-1 上 **MAJOR**。移行手順は下記「Removed (breaking, Tailwind utility)」を参照。

### Fixed (a11y / visual)

- **`yellow` 色相を bright-hue (鮮やかな黄) に再設計** (visual): L 正規化の代償でマスタード調 (#A98000) だった yellow を vivid な黄ランプ (500=#EAB308 / 400=#FACC15) に置換。step 50〜600 は dark text (neutral-900)、700〜900 は white text で AA 準拠。**「濃色文字前提の bright-hue」** として L 正規化・白文字アンカーの例外に位置づけ。yellow は semantic 未参照のため影響は consumer の `bg-yellow-*` 直利用のみ (warning semantic は orange-600 のまま)
- **`Toast` の live region を常設コンテナ化** (a11y): `ToastProvider` を `role="status"`/`aria-live="polite"` と `role="alert"`/`aria-live="assertive"` の **2 コンテナ常設**に変え、Toast を variant で振り分けて注入。個別 Toast の live 属性を撤去し、live region のマウント遅延による告知漏れを防ぐ (単発 `<Toast>` API はラッパに同等属性を付与)
- **solid セマンティックロール色を AA 4.5 準拠にダーク化** (visual): `surface-success` (green.500→**600**) / `surface-error` (red.500→**600**) / `surface-warning` (orange.400→**600**) / `surface-info` (blue.500→**600**)。白文字/マークとのコントラストが 2.73〜3.96 → **4.57〜5.31** に改善 (WCAG 1.4.3 AA)。Badge solid / Avatar / Checkbox / Radio / ProgressBar 等が対象。axe ゲートの一時 exempt (Badge/Avatar) を撤去

### Added

- **`check:contrast` コントラスト検証ゲートを追加**: [`scripts/check-contrast.mjs`](./scripts/check-contrast.mjs) + [`tokens/contrast-pairs.json`](./tokens/contrast-pairs.json)。semantic 配色ペアを WCAG 2 AA で判定 (fail → CI fail) し、APCA Lc 参考目標未達は warn (exit 0、設計レンズ)。加えて**パレットの階調不変条件** (アンカー step700=白4.5 / step500=白3:1、step 差ルール、OKLCH L 正規化 ±0.03、bright-hue yellow + 濃色文字) を検証し、token override での破壊を検出。`culori` / `apca-w3` を devDeps 追加 (出荷しない)、CI の tokens:build 後に実行、AGENTS §5-5-1 機械表に追加。現行トークンは fail 0 (Lc 注意 2 件 = on-muted 本文)
- **`Modal` に `initialFocusRef` prop**: 開いた直後にフォーカスを当てる要素を指定できる (未指定は browser 既定 = 最初の focusable)。確認ダイアログで Footer の primary アクションに当て、SR が先に主要操作を読むようにする。play test 付き
- **`Tabs` に `activationMode` prop** (`'automatic'` | `'manual'`、既定 automatic): `manual` は矢印キーで focus のみ移動し `Enter`/`Space` で選択確定 (WAI-ARIA APG)。遅延ロード / 通信を伴う重い panel 向け。play test 付き
- **AI 協業ワークフローを整備**: (1) [`.claude/commands/add-component.md`](./.claude/commands/add-component.md) (§5 準拠の 4 ファイル scaffold→実装→検証) と [`audit-drift.md`](./.claude/commands/audit-drift.md) (規約と実装の乖離検査) を追加。(2) PR テンプレに「規約への還元 (要/不要/更新済み)」「レビュー観点ラベル」節を追加し、stale な §11→§10 (Semver) 参照を修正。(3) AGENTS.md **§11「規約更新の運用」**を新設 (指摘 → 分類 → 規約化 → §追記 のループ)。(4) GitHub ラベル `review:conformance` / `review:judgement` を作成し、strategy.md「現在の運用方針」に月次計測メモを追記
- **Principles (設計原則) セクションを需要順に再構築開始**: 2026-06-10 に撤去した principles を、責務を分離した形で `components/principles/` に再導入。第 1 弾 = 需要上位 3 本 (`Principles/Layout/Alignment` / `.../Accessibility/Screen Readers` / `Patterns/Forms`) + `Principles/Overview` (残り 19 を需要順 TODO 化)。各ページは横断的原則 (3〜5) + Do/Don't + 関連コンポーネントリンクで構成し、component 固有の具体例は guideline に置き重複させない。`preview.ts` storySort に `Principles` カテゴリを再追加。**第 2 弾** (`Interaction/Feedback/Inline Validation` / `Foundation/Accessibility/Keyboard Navigation` / `Color/Semantic Colors`、各参照 5)、**第 3 弾** (`Foundation/Accessibility/Color Contrast` / `Typography/Readability` / `Foundation/Accessibility/Touch Targets`、参照 3〜2) を追加。さらに **第 4 弾で残り全トピックを網羅** (`Layout/Grid` / `Foundation/Accessibility/Focus Management` / `Typography/Hierarchy` (scale+hierarchy) / `Typography/Imagery` (alt/比率/最適化) / `Typography/Iconography` / `Interaction/Feedback/Overview` / `Interaction/Button/Hierarchy` (priority+placement))。需要マップの主要トピックを再構築完了し、**計 16 トピックページ + Overview** に (Overview の TODO は解消)
- **Storybook test-runner + axe を CI に追加 (a11y 自動監査)**: [`.storybook/test-runner.ts`](./.storybook/test-runner.ts) で全 Story を smoke render + play + axe 監査。CI に「Run Storybook tests」ステップ (`npm run test-storybook`) を追加し、これまで手動でしか走らなかった play test と a11y チェックを自動化。AGENTS.md §8-4「axe と例外の付け方」を新設 (例外は理由付きで `test-runner.ts` に集約)
  - 検出した **既知 contrast finding** (solid role 色 + 白文字 / muted on layered bg が AA 4.5 未満) は `TODO(contrast)` 付きで一時 exempt — token ダーク化は別 PR
- **`SplitPane` の独立スクロール pane をキーボード対応** (a11y fix): `overflow-y-auto` の list/detail pane に `tabIndex={0}` を付与 (WCAG 2.1.1 / axe scrollable-region-focusable)
- **ESLint (flat config) を導入し規約を機械強制**: [`eslint.config.mjs`](./eslint.config.mjs) で生 hex / 色 bracket 禁止 (出荷 component 実装のみ、spacing bracket は対象外)、`components/` からの `@/` import 禁止、react-hooks、storybook recommended を強制。`npm run lint` を CI (typecheck の後) に追加。AGENTS.md §3-7「lint が強制する規約」を新設
- **`Tooltip` コンポーネントを新規追加**: `Popover` と同じ overlay 基盤 (native `popover="manual"` + `@floating-ui/dom`) に、hover / focus + 遅延表示と `role="tooltip"` / `aria-describedby` を載せた短い補足表示。**WCAG 1.4.13** (Esc で Dismissible / tooltip 上で Hoverable / 自動で消えない Persistent) 対応。focus 時は即時、hover 時は `delay` 後。オーバーレイ三部作 (Popover → DropdownMenu → Tooltip) 完了、Composites は 26 個に
- **`DropdownMenu` コンポーネントを新規追加**: `Popover` と同じ overlay 基盤 (native `popover` + `@floating-ui/dom`) に、WAI-ARIA APG の Menu Button パターン (`menu` / `menuitem` の roving tabindex + 矢印キー + Home/End + typeahead + Esc/Tab close) を載せた単一階層アクションメニュー。`items` で宣言、`icon` / `disabled` / `destructive` 対応、選択で `onSelect` + 自動 close + trigger へ focus 復帰。Composites は 25 個に
- **`Popover` コンポーネントを新規追加**: native `popover` 属性 (top-layer / 外側クリック・Esc の light-dismiss) を土台に、位置決めを [`@floating-ui/dom`](https://floating-ui.com/) (offset / flip / shift + autoUpdate) で行う非モーダル overlay。トリガーに `aria-haspopup` / `aria-expanded` / `aria-controls` + ref / onClick を自動注入、`role="dialog"` + フォーカス管理 (開→パネル内 / 閉→trigger) 付き。`DropdownMenu` / `Tooltip` の土台 (strategy.md ロードマップ)。Composites は 24 個に
  - **新規 runtime dependency**: `@floating-ui/dom` (本リポ初の `dependencies`、位置決めのみに使用)
- **`Modal` / `SearchBar` を `forwardRef` 対応**: `Modal` は内部 `<dialog>`、`SearchBar` は内部 `<input>` へ ref を透過 (外部 ref と内部 ref をマージ)。外から `dialog` 操作 / input への focus が可能に。AGENTS.md §5-2 の forwardRef 規約を「primitive 必須・composite は ref 対象が明確な場合のみ」に改訂し、規約と実装の乖離を解消
- **CI ワークフロー [`.github/workflows/ci.yml`](./.github/workflows/ci.yml)**: `pull_request` / `push:main` で `typecheck` (tsc --noEmit) / `build-storybook` / `check:links` を強制
- **壊れリンクチェック [`scripts/check-links.mjs`](./scripts/check-links.mjs)** (`npm run check:links`): `.mdx` の `?path=/docs|story/...` 参照が実在する Storybook ページ / story を指すか機械検証 (AGENTS.md §9-3)。`typecheck` script も追加
- **`Tabs` の不正 `activeId` フォールバック**: `tabs` に存在しない `activeId` が来た場合 `tabs[0]` にフォールバック (開発時 console.warn)。全 panel が消える事故を防止
- **`prefers-reduced-motion` 対応 (WCAG 2.3.3)**: [`tokens/preset.cjs`](./tokens/preset.cjs) の base layer に「視差効果を減らす」設定時の animation / transition 無効化 (`0.01ms`) を注入。preset 経由で Storybook と consumer 双方に自動適用され、個別コンポーネントで `motion-reduce:` を書く必要がない
- **`line-height.snug` (1.35) トークンを新設**: 和文見出し (display/xl/lg) 用
- **`tokens/index.ts` の public API を source 全カテゴリと 1:1 化**: 参照漏れだった `Z_INDEX` / `OPACITY` / `FOCUS_RING` / `LAYOUT` を型付きで追加 export (型 re-export 含む)。`import { Z_INDEX } from '@kawachiryuya/design-system/tokens'` が可能に
- **`tailwindcss` を `peerDependencies` に追加** (`^3.4.0`): `./tokens/preset` を使う consumer に Tailwind 3 要件を明示。`peerDependenciesMeta` で optional 指定とし、variables.css のみ使う consumer には未インストール警告を出さない

### Changed

- **ドキュメント・コメントの参照表現を汎用化**: 外部プロダクト / 検証 consumer / 作業メモへの固有参照を中立表現 (consumer 等) に置換し、`docs/layout-patterns-inventory.md` を固有名を含まない要約に差し替え。公開リポとして自己完結する状態に整理 (技術内容・数値根拠・API は不変)
- **`check:refs` でドキュメント間 §参照の整合をゲート** (harness H-7): [`scripts/check-refs.mjs`](./scripts/check-refs.mjs) が `.claude/commands/*` / PR テンプレ / `scripts/*.mjs` / `eslint.config.mjs` の `§N` 参照を AGENTS.md の実在見出しと突合し、改番でのリンク切れを検出 (Principles リンク切れと同型の予防)。`verify` チェーン・AGENTS §5-5-1・ci.yml に追加。導入時に既存のダングリング参照 1 件 (`eslint.config.mjs` の §3-5 → 正しくは §3-7「lint が強制する規約」) を即検出・修正
- **`check:conventions` で §5 規約適合を機械検査** (harness H-4): [`scripts/check-conventions.mjs`](./scripts/check-conventions.mjs) が forwardRef (§5-2) / Props の JSDoc (§5-2) / 4 ファイル構成 (§5-1) / barrel 同期・件数コメント / 標準ストーリー構造 (§5-3、title 命名・autodocs 誤付与・節順序) を CI でゲート (エラーは §番号 + 現状 + 修正方向)。`verify` チェーン・AGENTS §5-5-1 機械表・ci.yml に追加。forwardRef 未対応の 6 primitive (Stack/Cluster/Center/Divider/Image/Skeleton、polymorphic/wrapper) は allowlist で debt 化。`audit-drift` コマンドは機械化 5 項目を CI に委譲し**判断項目のみ**に整理 (composite の forwardRef 要否 / allowlist 見直し / a11y TODO 放置 / 規約改訂要否)
- **検証の単一エントリ `verify` + 内側ループ高速化** (harness H-2): `npm run verify` (tokens:build → check:contrast → check:links → lint → typecheck、安い順 fail-fast) と `verify:full` (+ build-storybook + test-storybook:local) を追加。`test-storybook:local` ([`scripts/test-storybook-local.mjs`](./scripts/test-storybook-local.mjs)) で CI の serve→wait→test→kill を 1 コマンド化 (新 dep なし、story 絞り込み可)。`typecheck` を `--incremental` 化 (`.tsbuildinfo`、2 回目以降 14s→1s)。AGENTS.md §4-1 に「単一コンポーネントの内側ループ」(スコープ版 lint/test、全体走査はコミット前のみ) を明記。add-component コマンドの検証手順を `npm run verify` 参照に集約
- **AI 協業ハーネスを強化** (harness 第2ティア H-1/H-3/H-5/H-8): ルートに [`CLAUDE.md`](./CLAUDE.md) ブリッジを新設 (規約実体は AGENTS.md のみ、自動読込点を確保)。`.claude/commands/*.md` の cwd ハードコードを `git rev-parse --show-toplevel` + リポジトリ判定ガードに置換 (worktree / 別マシンで壊れない)。`.storybook/test-runner.ts` の preVisit で **reduced-motion を常時強制** (CI の play / axe の flake を排除)。AGENTS.md §11-1 にワンショットコマンドの `archive/` 運用を規定
- **階調設計とコントラスト方針を docs に明文化**: [Colors guideline](./components/tokens/Colors.guideline.mdx) に **step→役割アンカー表** (500=白3:1 / 700=白文字4.5 の普遍アンカー等、実測較正) と **L 正規化・step 差ルール**の設計原則を追加 (`check:contrast` の不変条件と 1:1)。[Principles/Semantic Colors](./components/principles/SemanticColors.mdx) に二層方針 (WCAG 2 床 + APCA レンズ)、条件付きペアの考え方、「階調の読み方」、ダークモード将来方針を追記。これでコントラスト方針 (将来のダークモード対応を除く) の明文化が完了
- **orange-500 を条件付きステップとして明文化**: 鮮オレンジ orange-500 (#BE7200) は白文字が 3.75 で AA 未満のため **large-text / 非テキスト (アイコン・グラフ) 限定**。本文面は白文字=orange-600/700 (濃色シフト)、濃色文字=orange-50〜200 (文字色反転) を使う。colors.json に description 追記、`contrast-pairs.json` に orange-500+白の条件付き non-text ペアを登録。L 正規化のため中間オレンジは muddy で、濃色文字でも APCA Lc が body 目標に届かない点も記録
- **AGENTS.md §8-5「コントラスト基準 (WCAG 2 床 + APCA レンズ)」を新設**: 適合は WCAG 2.2 AA を機械強制の床、APCA Lc は設計レンズ (ゲートにしない) とする二層方針を明文化。条件付きペア (3:1 以上を large-text/非テキスト/装飾/disabled に限定) の機械可読表、APCA Lc 参考目標表を追加。「ゲートは WCAG 2 のみ」を明記
- **AGENTS.md §5-5 受け入れ基準を「機械 / 人間」に二分**: CI が保証する項目 (typecheck / lint / check:links / test-storybook の担保ステップを明記) と、人間がレビューで判断する項目 (API 設計・命名・配置・Do/Don't 内容・UX 妥当性) を分離。レビュアーが機械項目を二重確認しない運用に
- **語彙を `Primitives` / `Composites` に一本化**: 公式語彙を実装名に統一し、`Parts` / `Blocks` は [`design-system-strategy.md`](./design-system-strategy.md) 内の由来 (経緯) に格下げ。`README.md` / `package.json` description / strategy.md の分類表を更新。**さらに strategy.md / AGENTS.md / Introduction.mdx 本文の `Parts` / `Blocks` を一掃**し経緯注記 1 箇所に集約 (Introduction の迂回文削除・見出し更新を含む)
- **未使用 7 hue (yellow/lime/cyan/sky/violet/purple/pink) の用途を予約**: 各 hue の `500` に description で「カテゴリカルパレット用 (データ可視化 / Avatar 背景)。UI セマンティクスには使わない」を明記。Colors guideline にも同旨の節を追加
- **Button guideline の「メニュー」案内を更新**: `<Modal>` (暫定) → `<DropdownMenu>` (実装済みのため)
- **[`design-system-strategy.md`](./design-system-strategy.md) の経緯と運用方針を分離**: 勤務先スクラム文脈を「Origin (経緯)」へ集約し、汎用基盤としての「現在の運用方針」セクションを新設。**配布ポリシー** (現状 UNLICENSED + GitHub Packages restricted、外部導入時の MIT 化は Phase 0 規約確認待ちの pending decision) を明文化
- **[`components/Introduction.mdx`](./components/Introduction.mdx)**: 冒頭に「読む人別の入口」(PM / デザイナー / エンジニア) を追加。インラインスタイルの生 hex を semantic/neutral トークンの CSS 変数に置換
- **AGENTS.md**: §2 SplitPane 記述を実態 (固定幅 master-detail、リサイズ機能なし) に修正。§9 に「9-3. 壊れリンクチェック」小節を新設し、空参照だったチェックリスト項目を実体に紐付け
- **`Tabs`**: automatic activation である旨と「重い / 遅延ロード panel には不向き」を JSDoc / guideline に明記。無効タブの `aria-disabled` を削除 (native `disabled` で十分・冗長解消)、`currentContent` の冗長参照を整理
- **sans フォントスタックに和文フォントを追加** (visual): 欧文 stack の後ろに `"Hiragino Kaku Gothic ProN" / "Hiragino Sans" / "Noto Sans JP" / "Yu Gothic UI" / Meiryo` を明示。従来は和文がブラウザ既定にフォールバックし Windows で別物になっていたのを是正
- **見出し (display/xl/lg) を和文最適化** (visual): letter-spacing を `-0.02em` → `0`、line-height を `tight (1.25)` → `snug (1.35)`。漢字連続で字面が窮屈になる欧文慣習を是正
- **shadow スケールの段差を拡大** (visual): sm/md/lg の elevation 差を明確化し階層言語として機能させる。lg を Tailwind 標準級 (`0 10px 15px -3px`) に引き上げ Modal / Popover の浮きをはっきりさせる
- **[`design-system-strategy.md`](./design-system-strategy.md) に「今後の検討 (ロードマップ)」を追加**: デスクトップ compact 密度ティアの方針 / オーバーレイ系 (Popover → DropdownMenu → Tooltip) のロードマップを明文化
- **mono フォントスタックをモダン化** (visual): `"Courier New", Courier, monospace` → `ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace`。code 表示系が各 OS 標準の等幅フォントを使う。`tokens/preset.cjs` 経由で consumer にも伝播
- **ルート直下ファイルの整備**: README のディレクトリ構成を実態に合わせ全列挙し**コンポーネント個数のハードコードを廃止** (Storybook サイドバーを SSoT 化)。`tailwind.config.js` → **`tailwind.config.cjs`** にリネーム (`"type": "module"` との形式不一致解消) + デッドグロブ `./principles/**` を削除。`eslint.config.mjs` にテンプレートリテラル内 hex / `[rgb(`・`[hsl(` の検知を追加。`prepublishOnly` を `npm run verify && npm run build` に強化。`package.json` に `engines` (node>=20) / `sideEffects` (CSS) / `files` (CHANGELOG.md) を補完

### Removed (breaking, Tailwind utility)

- **`font-serif` Tailwind ユーティリティを削除** (silent break, §10-2): `tokens/preset.cjs` の `fontFamily.serif` を削除。元々 source に serif 定義がなく `undefined` を出力する**実質非機能**ユーティリティで、リポ内利用もゼロ。serif が必要な consumer は PJ 側 `tailwind.config` の `theme.extend.fontFamily.serif` で定義する

### Fixed

- **`Modal` の背景スクロールロック**: 開いている間 `document.body` の overflow を hidden にし、背後ページのホイール / スワイプスクロールを防止 (`<dialog>.showModal()` 単体では止まらない)。consumer に出荷されない `.storybook` CSS ではなく Modal 側 JS で制御
- **`Toast` の自動消滅を WCAG 2.2.1 準拠に**: hover / focus 中はタイマーを停止し離脱で残り時間から再開。`action` 付き Toast は到達性のため自動消滅を無期限化 (明示 `duration` も最低 10000ms にクランプ)
- **`SegmentedControl` を radiogroup パターンへ** (a11y、見た目・props 変更なし): `role="group"` + `aria-pressed` → `role="radiogroup"` + 各 option `role="radio"` / `aria-checked`、roving tabindex + 矢印キー移動 (Tab 1 ストップ)。排他選択であることが支援技術に正しく伝わる
- **Principles 壊れリンクを解消**: guideline.mdx 群の `?path=/docs/principles-*` 参照 (38 箇所 / 21 ファイル、参照先ページは 0 個) を、実在する Tokens guideline (Layout / Color / Typography) へ付替え、該当ページの無いものは削除。`preview.ts` storySort の未使用 `Principles` カテゴリも除去

## [1.1.0] - 2026-06-10

### Removed (breaking, npm export)

- **`principles/` ディレクトリを物理削除し、`package.json` の `./principles/*` export と `files` 包含を撤去**: 0.5.0 で凍結された [`principles/`](./principles/) 59 ファイル ＋ `_ARCHIVE_NOTE.md` を全削除。SSoT を [`AGENTS.md`](./AGENTS.md) + `components/**/*.guideline.mdx` + [`design-system-strategy.md`](./design-system-strategy.md) の 3 階層に完全一本化し、二重管理状態を解消。
  - **npm 影響**: `@kawachiryuya/design-system/principles/*` 形式の import path は使用不可に。consumer 側は principles/ を import しておらず実害なし。他に consumer は存在しないため effective break なし
  - **設計原則の核を SSoT に吸収**: 削除前に principles/ の (b)(c) 候補から「設計判断の核となる原則」を抽出して保存:
    - [`design-system-strategy.md`](./design-system-strategy.md) に **設計原則セクション** を新設 — アクセシビリティ基本方針 (POUR / WCAG AA) / 視覚的ヒエラルキー (サイズ・色・余白・位置・太さ の 5 手段、3〜4 段超え禁止) / レスポンシブ (モバイルファースト、コンテンツ削除禁止、44px タッチ) / テキスト可読性 (行長 25〜35 文字、行間 1.5+、左揃え、200% ズーム対応) / UI ライティング (ボイス 4 軸、ダークパターン禁止、能動態)
    - [`AGENTS.md §8`](./AGENTS.md) を拡充 — §8-1 基本前提 / §8-2 キーボード操作 (tabindex は 0/-1 のみ、スキップリンク) / §8-3 フォーカス管理 (インジケータ、Modal トラップ、動的コンテンツ時の focus 移動)
  - **救済しなかったもの**: button/priority (Button.guideline.mdx 完全カバー) / interactive-states (AGENTS.md §5-3 + 各 component States story カバー) / iconography overview (Icon.guideline.mdx カバー) / grid (Breakpoints.guideline.mdx カバー) / その他冗長な例示・チェックリスト

### Removed (breaking, AGENTS.md sections)

- **`AGENTS.md §9 principles リンク規約` を削除し §10/§11 を §9/§10 にリナンバー**: §9 (旧「principles リンク規約」、`@see principles/...` 形式と `?path=` クエリ形式の 2 種類の参照規約) は参照先 principles/ ごと不要になったため削除。後続セクションを 1 段繰り上げ。
  - **CHANGELOG / AGENTS.md 内のクロス参照** (§10 / §11 → §9 / §10、`#10-` / `#11-` アンカー含む) を全件更新

### Changed

- **`.tsx` JSDoc から `@see principles/...` 行を全削除** (36 件、22 ファイル): SSoT が `.guideline.mdx` 側に集約されているため、JSDoc から原則へのリンクを廃止。各 component の Storybook Docs (`.guideline.mdx`) から `design-system-strategy.md` 設計原則 + AGENTS.md §8 a11y 規約 を参照する流れに統一
- **`.storybook/main.ts` の stories 配列から `'../principles/**/*.mdx'` を削除**: Storybook サイドバーから "Principles" 系セクションが消える
- **[`README.md`](./README.md)** のディレクトリツリー説明と「ドキュメントの読む順」リストから principles/ 行を削除し、`design-system-strategy.md` (設計原則を含む) → `AGENTS.md` → `components/**/*.guideline.mdx` の 3 段構成として案内
- **[`design-system-strategy.md`](./design-system-strategy.md)** の §本リポでの実装対応 表で「設計原則ドキュメント」行を「本ファイル設計原則 + AGENTS.md §8 + 各 `.guideline.mdx`」に更新
- **[`docs/layout-patterns-inventory.md`](./docs/layout-patterns-inventory.md)** から `principles/_ARCHIVE_NOTE.md` 参照を削除
- **[`components/primitives/Icon/Icon.tsx`](./components/primitives/Icon/Icon.tsx)** の JSDoc inline コメントから `（principles/Typography/scale.mdx）` 参照を削除

### Changed (docs accuracy / structure cleanup)

- **コンポーネント数を全 docs で実数に正確化**: README.md / design-system-strategy.md / components/Introduction.mdx で primitives を 11〜13 → **16 個** (Layout primitive `Center` / `Stack` / `Cluster` 含む)、composites を 19〜21 → **23 個** (Layout composite `AppShell` / `TwoColumn` / `SplitPane` 含む)。README.md で composites に誤分類されていた Badge を primitives に修正。README.md のファイル構成記述で `.md` → `.guideline.mdx` を更新
- **AGENTS.md §2 に Layout コンポーネント分類を追加**: Primitive vs Composite 判定表に「Center / Stack / Cluster → Primitive (Layout)」「AppShell / TwoColumn / SplitPane → Composite (Layout)」行を追加。用途別マッピングに「要素の縦/横/中央並び」「ページ全体の骨格」「2 カラム」「領域分割」の 6 エントリを追加し、新規読者が Layout 系コンポーネントの存在と分類を把握できる状態に
- **design-system-strategy.md の構築ステップを依存方向図に簡潔化**: 旧 5 段の procedural 記述を `Token → Parts → Blocks → Layout → Organism` の 1 図に圧縮し、各ステップの実装実績は「進捗状況」セクションに集約 (旧構造では計画と実績が並列で重複していた)。Step 4 (Layout) を「未着手」→「完了 (Phase A/B)」に、Step 1 タイポグラフィ semantic 完了も反映
- **design-system-strategy.md ディレクトリ構成 diagram に命名読み替え注釈を追加**: `parts` / `blocks` (戦略上の概念名) と `primitives` / `composites` (本リポ実装名) の対応を diagram 直下で 1 文補足
- **design-system-strategy.md の「命名について」独立節を削除**: 「Parts (実装上は `primitives`)」「Blocks (実装上は `composites`)」を Atomic Design 2 層構成表の初出セルに inline 化し、独立節を削除
- **design-system-strategy.md「demo/」historical 言及を整理**: 「旧 `demo/` を分離」の歴史的注釈を削除し、consumer を「本 DS を npm 消費する dogfood consumer」と簡潔に説明
- **README.md コンポーネント一覧を rot 防止の pointer 形式に置換**: 16 / 23 個の名前列挙を削除し、`components/primitives/` / `components/composites/` ディレクトリリンク + Storybook サイドバー案内に置換 (今後コンポーネント追加で再 rot しない)
- **Introduction.mdx「アクセシビリティへの取り組み」を AGENTS.md §8 拡充内容に整合**: WCAG 2.1 POUR 原則 / Level AA / `tabindex` 規約 / フォーカス管理 (Modal trap、動的コンテンツ時の focus 移動) / 44px タッチターゲット / ホバー依存禁止 を追記

## [1.0.0] - 2026-06-10

**Stable release**: Phase A (Center / Stack / Cluster) + Phase B (AppShell / TwoColumn / SplitPane) の Layout layer 完成と全 dogfood (consumer 側) を経て **MAJOR 昇格**。Storybook 標準ストーリー構造 + guideline 完備 + npm publish 済みの状態で API 安定宣言。

過去の累積 breaking changes (`0.5.0` の Surface layer 階層化 / state token 命名 / Primitive color rename / 各 component の size 廃止 等) はすべて含まれた状態の API 安定版。以降、API の breaking change は厳密に MAJOR bump とする ([AGENTS.md §10-4](./AGENTS.md#10-4-0x-期の運用))。

### Fixed

- **`composites/Checkbox` の error message offset を `ml-7` (silent no-op) → `ml-8` に修正**: 本リポの curated spacing scale (メモ `custom-spacing-scale` 参照) に `7` (28px) が含まれないため Tailwind が CSS を生成せず、error message が input 左端に張り付いて label テキスト直下に揃わない silent UX 不具合があった。意図 (input `w-5` + 親 `gap-2` = 28px) と乖離する 4px 差を許容し、scale 内の `ml-8` (32px) に集約。

### Changed (silent break, Storybook URL)

- **AppShell / TwoColumn / SplitPane の Storybook story id を AGENTS.md §5-3 標準節 (`Playground` / `Variants` / `EdgeCases`) に集約** (silent break、Storybook URL): 旧 individual story (`ContentMaxNarrow` / `ContentMaxWide` / `WithoutBottomNav` / `HeaderOnly` / `NoSlots` / `LongContent` / `MobileReverse` / `GapVariants` / `SingleChild` / `StickyContent` / `NarrowList` / `WideList` / `NoDivider` / `ConsumerHidesListOnMobile` / `CustomHeight` 等) を `Variants` / `EdgeCases` 1 story 内に `Caption` sub-headers で集約。fullscreen layout の sub-render は固定高さ container (`h-[500px] overflow-hidden`) で wrap して 1 画面で比較可能に。旧 `?path=/story/composites-{appshell|twocolumn|splitpane}--{content-max-narrow|...}` 等の URL は壊れる、新 URL は `--playground` / `--variants` / `--edge-cases`。

## [0.14.0] - 2026-06-10

### Added

- **Button に `description` prop** ([`components/primitives/Button/Button.tsx`](./components/primitives/Button/Button.tsx)): モバイル CTA で「購入する / ¥1,200」「予約する / 残り3席」のように主アクション + サブ情報を 1 押下対象に集約するための 2 行目テキストを追加。`ButtonRegularProps` に optional として組み込み (iconOnly モードとは型レベルで両立不可)。主ラベルとの縦並び、`text-xs`(md) / `text-sm`(lg) で font-size のみで階層化 (価格・残数など読ませたい情報のため opacity は当てない)、`size="sm"` 時は描画されない (タッチターゲット内で潰れるため)。icon との共存可。Storybook に `WithDescription` story を追加 (Playground / Variants / Sizes / States / WithIcon / **WithDescription** / EdgeCases の順)。

### Changed

- **docs/layout-patterns-inventory.md を実装後の状態に更新**: Phase A (Center / Stack / Cluster) + Phase B (AppShell / TwoColumn / SplitPane) + 全 dogfood 完了を受けて、冒頭に「実装結果サマリ」表 (5 パターン × release × dogfood PR) を追加、末尾の「次のステップ」を「完了結果と dogfood の振り返り」(発見した API gap 4 件、設計判断の検証、検証ループ / Semver 運用の実態、今後の課題) に置換。実装規約への影響なし。

## [0.13.0] - 2026-06-09

### Added

- **新規 Composite `SplitPane`** ([`components/composites/SplitPane/`](./components/composites/SplitPane/)): Master-detail layout (固定幅 list pane + 流動 detail pane、両 pane が独立スクロール) を提供する composite。mobile では縦積み、PC (lg+) で `grid grid-cols-[listWidth_1fr]` + 固定高さ + 縦境界線。`listWidth` (default `'360px'`、任意 CSS 値) で list 幅を、`divider` (default `true`) で境界線、`height` (default `'calc(100vh - 4rem)'`、AppShell `py-container` 連動) で固定高さを制御。**Positional children** で 1 番目が list、2 番目が detail。CSS variable (`--sp-cols` / `--sp-height`) 経由で動的値を Tailwind safelisted class に渡す実装。`React.HTMLAttributes<HTMLDivElement>` 継承で rest props 対応。[`docs/layout-patterns-inventory.md`](./docs/layout-patterns-inventory.md) **Phase B 第 3 弾 (= Phase B 完了)**、AppShell / TwoColumn に続く最後の layout composite。

## [0.12.0] - 2026-06-09

### Added

- **新規 Composite `TwoColumn`** ([`components/composites/TwoColumn/`](./components/composites/TwoColumn/)): 2 列レイアウト (main + sidebar) を mobile 縦積み → PC 横並び grid で表現する composite。`split` (`6/6` / `7/3` / `8/4`) で grid base (10 or 12) と各 child の col-span を内部マッピング、`gap` (`sm` / `md` / `lg`、default `md` = consumer の実態 `gap-4 md:gap-6 xl:gap-8`) で列間 gap を制御、`mobileReverse` (boolean) で mobile 時の表示順を逆転 (SearchPage form 下 + preview 上 pattern)。**Positional children** で 1 番目が main、2 番目が sidebar として render される。`React.HTMLAttributes<HTMLDivElement>` 継承で rest props 対応。[`docs/layout-patterns-inventory.md`](./docs/layout-patterns-inventory.md) **Phase B 第 2 弾**、AppShell に続く composite layer。

## [0.11.0] - 2026-06-09

### Added

- **新規 Composite `AppShell`** ([`components/composites/AppShell/`](./components/composites/AppShell/)): Application shell の骨格を提供する composite。mobile (< lg) は Header + subBar? + main + BottomNav (bottom fixed)、PC (>= lg) は Sidebar + 右 pane (subBar? + main) の構造を内部で制御。4 slot (`header` / `sidebar` / `bottomNav` / `subBar`) は consumer 提供、AppShell は配置・breakpoint 制御 (`lg:hidden` / `hidden lg:block`) と main の `max-w-container[*]` / `px-container` / `py` を担当。`contentMax` (`narrow` / `default` / `wide` / `full`) で shell-level max-width を切替、`showBottomNav` で mobile main の `pb-20` クリアランスを制御。`PageTitleProvider` 等の router/state context は **DS スコープ外**、consumer 側で実装する slot-based 設計。[`docs/layout-patterns-inventory.md`](./docs/layout-patterns-inventory.md) **Phase B 第 1 弾**、Phase A 完了後の composite layer。

## [0.10.0] - 2026-06-09

### Added

- **`Cluster` / `Stack` の `as` enum に `'span'` を追加**: inline 文脈 (記事 meta / breadcrumb / icon+label 等) で semantic な `<span>` として layout primitive を使いたいケースに対応。`<Cluster as="span">` / `<Stack as="span">` が型 OK となる。`display: flex` で span が flex-container 化するのは browser 標準挙動。consumer の Cluster dogfood で発覚した API gap の解消。既存利用は不変。

## [0.9.0] - 2026-06-09

### Added

- **新規 Primitive `Cluster`** ([`components/primitives/Cluster/`](./components/primitives/Cluster/)): 子要素を水平方向に並べ、画面端で自動折り返しする layout primitive。`gap` で 6 段階 (Stack と同一スケール `xs/sm/md/lg/xl/2xl`) を指定、`as` で semantic タグ (`div / section / ul / ol / nav`)、`align` で cross-axis (`start/center/end/stretch/baseline`、default `center`)、`justify` で main-axis (`start/center/end/between/around`、default `start`) を制御。**常に折り返す** (`flex-wrap` 固定) のが Cluster の定義的特徴 — non-wrap には plain `flex items-center gap-N` を使う運用。`React.HTMLAttributes<HTMLElement>` 継承で rest props pass-through 対応済。[`docs/layout-patterns-inventory.md`](./docs/layout-patterns-inventory.md) Phase A 第 3 弾 (= Phase A 完了)、Center / Stack に続く layout primitive。

## [0.8.0] - 2026-06-09

### Added

- **Layout primitives (`Stack` / `Center`) に rest props pass-through を追加**: `StackProps` / `CenterProps` が `React.HTMLAttributes<HTMLElement>` を継承するように変更し、コンポーネントは `...rest` を内部 Tag に展開する。これにより `<Stack as="form" onSubmit={...}>`、`<Center role="region" aria-label="...">`、`data-*` 属性等が直接渡せるようになる。これまで wrap が必要だった form 系の dogfood が綺麗にハマる (consumer の Login 等で発覚)。既存 API は不変。

## [0.7.0] - 2026-06-09

### Added

- **新規 Primitive `Stack`** ([`components/primitives/Stack/`](./components/primitives/Stack/)): 子要素を垂直方向に等間隔で並べる layout primitive。`gap` で 6 段階 (`xs` 4px / `sm` 8px / `md` 12px / `lg` 16px / `xl` 24px / `2xl` 48px) を指定、`as` で semantic タグ (`div / section / article / ul / ol / nav / form`) を切替、`align` で cross-axis 配置 (`start / center / end / stretch`) を制御。**実装は `flex flex-col + gap-*`** (`space-y-*` ではない) — Fragment や条件付き children で margin が消える silent bug を回避。[`docs/layout-patterns-inventory.md`](./docs/layout-patterns-inventory.md) の Phase A 第 2 弾、Center に続く layout primitive。

## [0.6.0] - 2026-06-09

### Added

- **新規 Primitive `Center`** ([`components/primitives/Center/`](./components/primitives/Center/)): 単列コンテンツの水平センタリング (max-width + mx-auto) を担う layout primitive。`max` prop で 4 段階 (`form` 448 / `reading` 768 / `wide` 896 / `marketing` 1024) を use-case 名で指定、`as` prop で `div / section / article / main` の semantic タグを切り替え。垂直 padding やセクション間 spacing は持たず、`className` 経由 (`py-12` 等) で別途与える単機能設計。AppShell の shell-level max-width (1280px) とは別軸で、入れ子で同時に効く。[`docs/layout-patterns-inventory.md`](./docs/layout-patterns-inventory.md) で抽出した 5 パターン中 #2 CenteredContent の primitive 化、Phase A の第 1 弾。

## [0.5.1] - 2026-06-08

### Fixed

- **`peerDependencies` に `tailwind-variants` / `tailwind-merge` を追加** (packaging bug fix): shipped dist (`dist/components/_internal/tv.js` 等) が両者を bare import しているにもかかわらず `devDependencies` にしか宣言されていなかったため、consumer 側で `Failed to resolve import "tailwind-variants"` で build が失敗していた。consumer は `npm install` 時に両者を自動 install する (npm 7+ の auto-install-peers)、または明示的に install することで build が通るようになる。本リポ dogfood (consumer) で発覚。

## [0.5.0] - 2026-06-08

Token / Tailwind preset の silent bug 多数解消 + 全 Composite および主要 Primitive を「1 サイズ運用」「uniform step」「Input family focus pattern 統一」など visual polish round で整理。`size` prop 廃止が Badge / Switch / Checkbox / Radio / Pagination / SegmentedControl / ProgressBar に渡って入っており、breaking 多数。同時に spacing scale の `0.5` dot-path silent bug、preset の dead CSS variable 4 件、Avatar status dot / SegmentedControl selected focus / Checkbox-Radio checked border 等の silent no-op を網羅的に修復。

### Added (in 0.5.0)

- **新規 semantic token `surface.neutral-strong`** (`{color.neutral.700}`): Badge solid neutral / Chip 等の主張ある neutral fill 用途。`surface.neutral` (status marker 用、薄め) と用途分離。Tailwind utility: `bg-surface-neutral-strong`。
- **新規 token category `Layout` を追加** (multi-product hub での layout frame 統一管理向け): `tokens/source/layout.json` を新設し、page-level layout frame 専用の semantic token を導入:
  - `layout.container.padding-x/-y.{mobile,tablet,desktop}` — 大外コンテナ padding (breakpoint 内蔵 utility `px-container` / `py-container`)
  - `layout.container.max-width.{narrow,default,wide,full}` — `max-w-container[-narrow|-wide|-full]` の 4 variant
  - `layout.section.gap/padding-y.{sm,md,lg}` — section 間 / section 内の垂直余白 (density 軸)、utility `gap-section-{sm,md,lg}` / `py-section-{sm,md,lg}` / `space-y-section-{sm,md,lg}`
  - `layout.grid.columns/gutter.{mobile,tablet,desktop}` — 12-col 表記体系 (`grid-base` 単一 class で responsive cols + gutter 内蔵)
  - Tailwind plugin (preset.cjs) で CSS 変数経由の utility を生成、product 側は `:root` で個別 breakpoint 値を 1 行 override 可能 (例: `--layout-container-max-width-default: 1440px`)
  - `components/tokens/Layout.{stories.tsx,guideline.mdx}` 新設、AGENTS.md §3-6 準拠 (Container / Section / Grid の 3 story)

### ⚠ BREAKING CHANGES (in 0.5.0)

- **Composites/Breadcrumb の Storybook title 変更**: `Composites/_Breadcrumb` → `Composites/Breadcrumb`。`_` prefix を除去し他の Composite と命名を揃えた。`?path=/story/composites-_breadcrumb--*` の旧 URL は壊れる、新 URL は `?path=/story/composites-breadcrumb--*`。
- **Composites の Storybook story id 変更** (silent break、Phase 2 移行): 各 Composite を標準ストーリー構造 (Playground / Variants / Sizes / States / WithIcon / EdgeCases) に集約しているため、旧 story id (`default`、`all-variants` 等) の URL は壊れる。各 commit で対象 Composite を明記。`.md` ファイルは `.guideline.mdx` に統合し削除 (§7-6 準拠)。
- **Composites/Alert の Storybook story id 変更** (silent break、Phase 2 移行第 1 弾): 7 story (`default` / `with-title` / `all-variants` / `dismissible` / `without-icon` / `with-action` / `form-errors`) を標準 4 節 (`playground` / `variants` / `states` / `edge-cases`) に集約。旧 URL は壊れる。`.md` ファイルは `.guideline.mdx` に統合し削除 (§7-6 準拠)。`tags: ['autodocs']` を削除し `<Meta of={...} name="Guideline" />` 経由で Docs を兼ねる構造に。
- **Tokens/Typography/Semantic の Storybook story id 変更** (silent break): 3 story (`headings` / `body` / `label-and-caption`) を 1 つの `catalog` に統合し、`?path=/story/tokens-typography-semantic--{headings,body,label-and-caption}` の旧 URL は壊れる。新 URL は `?path=/story/tokens-typography-semantic--catalog`。理由: heading / body / label / caption は同じ semantic typography 軸内の役割で、別軸ではないため AGENTS.md §3-6 (軸 1 つ = 1 story) に整合。
- **Composites/Avatar の size step uniform 化 + status dot 配置構造修正** (silent break、視覚変化): (1) `size` step を Material 3 / Carbon 流の +8 等差 (24/32/40/48/64) に揃えた。`lg` 56→48 / `xl` 80→64 と縮小。理由: 旧 24/32/40/56/80 は md→lg で +16、lg→xl で +24 と非均一、grid 整合性が悪かった。(2) status dot の silent bug を 3 重に修正: ① `w-1.5` / `w-2.5` / `w-3.5` が spacing scale に存在せず xs/md/xl の dot が無 width で invisible だった (bracket 値 `w-[6px]` / `w-[10px]` 等 + `w-4` で全 size 25% 比率に統一)、② token level の dot-path bug (前 commit `48eb953` で解消) によって `bottom-0 right-0` が中央寄せになっていたのを正常化、③ JSX 構造を「外側 wrapper (overflow-visible) + 内側 image clipping container (overflow-hidden + rounded-full) + status dot」に再構成 — 円形 avatar で dot が `overflow-hidden + rounded-full` に clip されて見切れる問題を解消。(3) initials font size を md `text-sm`→`text-base` / lg `text-base`→`text-lg` / xl `text-xl`→`text-2xl` に拡大し全 size で container の 38-40% 比率に揃えた。
- **Tokens/Spacing の source key 表記変更 + preset の dead CSS var 修復** (silent bug fix、視覚改善あり): (1) `tokens/source/spacing.json` の `"0.5"` キーを `"0_5"` にリネーム — Style Dictionary は source key のドットを path separator として解釈するため、`spacing.0` (= `"0px"`) が `0.5` の値で上書きされて消滅し、結果として **全 `.X-0` Tailwind utility (`bottom-0` / `right-0` / `m-0` / `p-0` 等) が壊れた CSS (`5: 2px`) を生成し silent no-op になっていた**。これにより Avatar status dot 等の `absolute bottom-0 right-0` 配置が中央寄せに崩れる等の見えない不具合が広範に発生。`tokens/preset.cjs` 側で utility 名は `0.5` に逆変換するため consumer 側 (`gap-0.5` 等) は変化なし。(2) `tokens/preset.cjs` の preset で参照していた `--color-border-primary` / `--color-border-error` / `--color-border-muted` / `--color-surface-default` の 4 CSS variable が、過去の semantic refactor (Carbon 流 layer 化 / border 強度軸化) で廃止済みのため dead reference。`ring-surface` / `ring-border-error` / `ring-border-primary` / `divide-border-muted` を介して Button / Input / Select / Checkbox / Radio / Textarea / Avatar / Skeleton で sliently 透明色になっていた。alias 名は consumer 互換のため維持しつつ、現行の existing CSS var (`--color-border-focus` / `--color-border-error-emphasis` / `--color-border-subtle` / `--color-surface-layer-1`) を指すよう更新。
- **Composites/Radio から `size` prop を削除** (型 breaking、sm/lg 利用時は視覚変化): `size="sm" | "md" | "lg"` を廃止し 20×20 (旧 md) 1 サイズに統一。Checkbox と完全整合 (form 内で並ぶ Radio / Checkbox サイズが揃う)。理由・移行手順は Checkbox と同じ — Badge / Switch / Checkbox / Radio で 1 サイズ運用に揃った。checked 時の border 色 silent bug は Checkbox と同じ commit ([Checkbox エントリ](#) 参照) で同時修正済。`<Radio size="...">` → `<Radio>`、TypeScript の `RadioSize` 型 export も削除。
- **Composites/Checkbox から `size` prop を削除** (型 breaking、sm/lg 利用時は視覚変化): `size="sm" | "md" | "lg"` を廃止し 20×20 (旧 md) 1 サイズに統一。理由: Badge / Switch と同様、用途差別化が薄く 1 サイズ運用が業界主流 (Material 3 / Mantine md)。同時に **checked 時の枠線が grey のままだった silent bug を修正** — `checked:border-surface-primary` は `borderColor` preset に `surface.*` namespace が無いため Tailwind が CSS を生成しておらず実際は no-op だった。`border-border-focus` (同色 teal.700、`border.focus` は description で「branded selected 状態でも兼用」を明記) に変更。Radio も同じバグだったので同梱修正。移行: `<Checkbox size="...">` → `<Checkbox>`、TypeScript の `CheckboxSize` 型 export も削除。
- **Composites/Switch から `size` prop を削除** (型 breaking、lg 利用時は視覚変化大): `size="sm" | "md" | "lg"` を廃止し track 44×24 (旧 md) 1 サイズに統一。理由: (1) sm/md は片側 gap=2px だが lg だけ gap=4px と物理メタファーが不整合 (2) bracket 値 `w-[44px]` `translate-x-[18px]` 等が grid に乗っていなかった (3) Badge と同じく 1 サイズ運用が業界主流。移行: `<Switch size="...">` → `<Switch>`、TypeScript の `SwitchSize` 型 export も削除。実装は `w-11 h-6` (track) + `w-5 h-5` (thumb) + `translate-x-[22px]` (on) で統一、片側 gap=2px。
- **Primitives/Badge から `size` prop を削除** (型 breaking、視覚も若干変化): `size="sm" | "md"` の 2 段階を廃止し `h-6` (24px) 1 サイズに統一。理由: (1) sm/md とも `text-xs` 固定で font 差別化なく、padding 差 (`py-[2px]` vs `py-1`) で 4px 程度しか変わらず使い分け意図が薄かった (2) 実測 22/26px の半端値は font 字面 (ascender/descender) 由来の偶発値で grid に乗らない (3) 業界主流 (shadcn / Chakra / Polaris / Ant / Carbon) は Badge 1 サイズ運用が多い。移行: `<Badge size="sm">` / `<Badge size="md">` → `<Badge>`、TypeScript の `BadgeSize` 型 export も削除。
- **Layout grid gutter 値の改訂** (視覚的 silent break): `layout.grid.gutter.{tablet,desktop}` を見直し:
  - tablet: `24px` → `16px` (mobile と同値。4→8 col に倍増する分 gutter 合計幅も増えるため column 圧迫を避けて据え置き)
  - desktop: `32px` → `24px` (広い viewport に合わせて拡張するが控えめに)
  - mobile (`16px`) は変更なし
  - `grid-base` 利用箇所で tablet/desktop の card 間 gap が縮む。product 側で旧値が必要なら `:root` で `--layout-grid-gutter-tablet` / `--layout-grid-gutter-desktop` を override 可能

### Changed (in 0.5.0)

- **docs: `principles/` ディレクトリを凍結し、SSoT を AGENTS.md + `components/**/*.guideline.mdx` に集約** (実装規約への影響なし): 全 59 ファイルを「(a) 既出につき削除候補 / (b) コンポーネント `.guideline.mdx` 統合候補 / (c) `design-system-strategy.md` 吸収候補」の 3 分類で棚卸しした結果、principles/ 固有情報は実質ゼロで、AGENTS.md / strategy / `.guideline.mdx` との二重管理状態だったため凍結 (以降書き換えない) と判断。各ファイルの代替参照先は [`principles/_ARCHIVE_NOTE.md`](./principles/_ARCHIVE_NOTE.md) を参照。物理削除は (b)(c) の統合完了後に別 PR で実施予定。AGENTS.md 冒頭にも凍結通知を追記。
- **Composites/ProgressBar の lg size 廃止 + track bg semantic 修正** (型 narrowing、視覚変化なし): (1) `ProgressBarSize` を `'sm' | 'md' | 'lg'` → `'sm' | 'md'` に narrowing。lg=12px は太すぎ、Material 3 / Carbon は 4-8px 中心。`<ProgressBar size="lg">` は consumer 実装で利用なし (stories / guideline のみ)、必要な場合は className で `h-3` などを override。(2) track bg を `bg-surface-skeleton` (token description は skeleton loading 用、semantic 違反) → `bg-surface-disabled` (同色 neutral.200、用途的に「非アクティブな track」が適切) に修正。
- **Composites/SegmentedControl!: size prop 廃止 + 視覚整形 + silent bug 修正** (型 breaking、視覚変化): (1) `size = 'sm' | 'md'` を廃止し `h-10` (40px = Material 3 segmented button 標準) 1 サイズに統一 (Pagination と同じ pattern)。`SegmentedControlSize` 型 export 削除。(2) **silent bug fix**: selected 時に border が消えていたため 1px layout shift していたのを `border-transparent` で高さ揃え。(3) 非 selected hover に `bg-state-hover-primary` (8% teal) 追加で branded feedback。(4) **a11y critical**: selected 状態 (teal bg) に teal ring が乗ると同色で focus 不可視 → selected 時 ring 色を `ring-surface` (白) に切替、非 selected 時は `ring-border-focus` (teal) のまま contrast 確保。(5) button に `inline-flex items-center justify-center` を追加し icon + text の縦中央配置を保証。(6) focus を Input family ではなく button family pattern (2px inset) に揃える。Stories Sizes 削除、pseudo-states selectors を button 直接指定に修正。
- **Composites/FilterChip の silent bug 修正 + 視覚整形**: (1) **silent bug fix**: `h-9` は spacing scale に `9` が無いため CSS 未生成 → chip 高さが content + border の ~24px に潰れていた。`h-8` (32px = Material 3 filter chip 標準) に修正。(2) **a11y critical**: `focus-visible` ring が完全に欠落していた。Input family と揃える `focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-border-focus` を追加。(3) 非 active hover に `bg-state-hover-primary` (8% teal) を追加し Pagination / Accordion / NumberInput と branded pattern 整合。(4) 角丸 `rounded-full` (pill) → `rounded-md` (8px、Polaris 流の控えめな丸み、Badge / Button と integrate しやすい)。(5) Stories の「両端アイコン」例で iconRegistry 未登録の `filter_list` icon (silent no-op) を登録済の `tune` に修正。
- **Composites/Accordion の `pl-11` silent no-op を `pl-12` に修正 + hover を branded teal tint に変更**: (1) 開いた content の `pl-11` (44px、title text 揃え意図) は spacing scale から `11` 削除済 (Switch w-12 化時) で **silent no-op** だった。`pl-12` (48px) に修正し title 揃え復活。(2) trigger hover を `bg-state-hover` (neutral 8% black) → `bg-state-hover-primary` (8% teal) に変更し family と整合 (Pagination / NumberInput / SearchBar / ToggleButton default と同じ branded pattern)。
- **Composites/EmptyState の視覚調整**: (1) desc font を primitive (`text-sm` / `text-base`) → semantic (`text-body-sm` / `text-body-md`) に移行し他 component と整合。title は primitive のまま (semantic typography の text-heading-X が 20px+ で sm/md の text-base/lg と一致しないため)。(2) Button size を `size === 'sm' ? 'sm' : 'md'` (lg でも Button md 止まり) → `size={size}` の 1:1 連動に。Hero / Onboarding 用途で `<EmptyState size="lg">` 利用時に Button も lg (56px) になり CTA の存在感が見合う。
- **Composites/Modal の close ボタン silent bug + 構造整理**: (1) **silent bug fix**: close ボタンが `<Button variant="tertiary" size="sm">` 単体で `iconOnly` 指定なし → Button sm の min-w-16 (64px) が効いて **40×64 の横長 button** になっていた。`iconOnly` + `icon` + `aria-label` props を明示し正しい 40×40 円形に。VisuallyHidden 利用は aria-label に統一、import 削除。(2) Card と同じく Header / Footer の divider (border-b / border-t border-subtle) を削除、typography + padding で階層を示す pattern に。(3) padding を Header / Body / Footer 全て `p-5` (20px 全方向) で統一 (旧 Header/Body `px-5 py-4`、Footer `px-5 py-3` の不揃いを解消)。
- **Composites/Card の視覚調整 + 構造整理** (視覚変化、divider default 変更): (1) filled variant の bg を `bg-surface-inset` (Input 凹みコンテナ用、semantic 違反) → `bg-surface-layer-2` (= neutral.50、layer-1 = elevated/outlined の白から 1 段下げる意図) に修正。(2) clickable hover を `shadow-lg` → `shadow-md` に弱め outlined/filled で「影なし→影付き」のジャンプを抑制。(3) clickable focus に `focus-visible:ring-offset-focus` 追加で Button family と整合。(4) Card.Header font を `font-medium` のみ (size 継承で曖昧) → `text-body-md font-semibold` 明示。(5) **Card.Header / Card.Footer の `divider` default を `true` → `false` に変更** (Material 3 / shadcn と同じ default なし方針、typography + padding で階層を示す)。明示的な区切りが欲しい場合は `divider={true}` で opt-in。(6) Card.Body padding を `p-4` (16px 全方向) → `px-4 py-3` (16/12) で Header / Footer と統一。
- **Composites/Pagination の hover を branded teal tint に変更**: 中性 `bg-state-hover` (8% black) → `bg-state-hover-primary` (8% teal)。active state (`bg-surface-primary` solid teal) との視覚連続性 ("hover で teal 系 → 押下で full teal") + NumberInput / SearchBar / ToggleButton default 等の family と同じ branded hover pattern に統一。
- **Composites/Pagination から `size` prop を削除 + branded hover + flex-wrap** (型 breaking、デフォルト視覚 + 8px 拡大): `size="sm" | "md" | "lg"` の 3 段階 (28 / 32 / 40px) を廃止し `h-10` (40px) 1 サイズに統一。理由: (1) shadcn / Material 3 と同等の 40px が標準的、(2) 旧 md (32) より touch target に近い、(3) Badge / Switch / Checkbox / Radio と同じ 1 サイズ運用ポリシーに揃う。同時に hover 色を中性 `bg-state-hover` → `bg-state-hover-primary` (8% teal) に変更し active state (solid teal) との視覚連続性向上。nav に `flex-wrap` を追加し狭いコンテナで pagination ボタンが横はみ出さず折り返す。`PaginationSize` 型 export 削除。
- **Composites/Breadcrumb の link hover に下線 + focus ring offset 追加**: Link primitive の `underline="hover"` default と整合させ、(1) 色変化 (teal) のみだった hover に `hover:underline` を追加 (色覚多様性配慮、WCAG 1.4.1)、(2) focus-visible ring に `focus-visible:ring-offset-focus` を追加し Link primitive と同じ visual gap に。
- **Composites/SearchBar の視覚調整** (Input / NumberInput family と整合性向上): (1) **input focus pattern を Input と統一** — 旧 `ring-focus (2px outer)` → 新 `ring-1 ring-inset` で focus 時 layout shift なし + Input/Select と同じ feel。(2) **input hover を追加** — `hover:border-border-strong` (Input と同じ border 濃化)、`disabled:hover:border-border` で disabled 時の hover キャンセル。(3) **clear button を Alert / Toast の close ボタン pattern に揃える** — `inline-flex items-center justify-center h-5 w-5 rounded-sm` で focus ring が line-height 由来で縦長化するのを防止、ring-inset で button 内側表示。(4) **clear button hover に branded teal tint** — `hover:bg-state-hover-primary` (8% teal overlay) で NumberInput / ToggleButton default と同じ feedback パターン。
- **Composites/NumberInput の視覚調整**: (1) **a11y critical fix**: +/− buttons に `focus-visible:ring-focus focus-visible:ring-inset focus-visible:ring-border-focus` を追加。今までキーボードフォーカス時のリング表示がなかった。(2) container 背景を透明 → `bg-surface` で Input / Select と family 整合性向上。container hover で `border-border-strong` に濃化 (disabled でない時)。(3) +/− button hover を text-only → `hover:bg-state-hover-primary` (8% teal) で branded な薄ティール tint overlay 追加、ToggleButton と同じ強い feedback パターン。(4) disabled 時に中央の数字も `text-onSurface-disabled` (グレー) に変化させ、状態が伝わりやすく。
- **Composites/Toast の close ボタン配置を absolute positioning に変更** (Alert と同じ pattern): `<Button variant="tertiary" size="sm">` ラッパー (40×40 click area) → 直接 `<button>` の `absolute top-4 right-4 mt-px h-5 w-5` 配置に。variantConfig に `closeBtn` 設定を追加し variant 別の text 色を反映。Toast は description のみと title 付き両方で使われるため `top-4 + mt-px (= y=17)` で左 icon span と左右対称、leading-snug (title) / leading-relaxed (description) いずれの glyph center にも近い位置に。同時に neutral 背景を `bg-surface-inset` (semantic 違反) → `bg-surface-layer-2` (同色 neutral.50、視覚変化なし) に修正。VisuallyHidden 利用を aria-label に統一。
- **Composites/Alert の close ボタン配置を absolute positioning に変更** (視覚調整): flex item として `self-start -mt-0.5 -mr-0.5 p-1` で微調整していたが padding + icon center と title 視覚中央が揃わずずれていた問題を修正。shadcn / Material 3 と同じ absolute pattern (`top-3 right-3 h-5 w-5 inline-flex items-center justify-center`) に変更し、icon center が title 視覚中央 (cap height center、y≈21) に揃うように。container 側は `onClose` 時に `pr-12` を追加して close ボタン用スペースを確保。
- **Primitives/Button の lg size を 64px → 56px に縮小** (視覚的 silent break): Input / Select と同じ理由で `min-h-16` / `h-16 w-16` (iconOnly) → `min-h-14` / `h-14 w-14` に縮小。40 → 48 → 56 の +8 等差 grid に揃え Material 3 max と整合。`<Button size="lg">` を利用している場合 button 高さが 64px → 56px と縮小する。Form の Input / Select lg と並べた時にも揃って見える効果。
- **Composites/Switch track を 44px → 48px に変更** (視覚変化): `w-[44px]` (shadcn / Mantine md 流 1.83 比率) → `w-12` (1:2 = 2.0 比率)。bracket リテラルが named utility 化される副次効果 + spacing scale から `11 (44px)` を不採用にできる簡素化のため。on translate は `translate-x-[22px]` → `translate-x-[26px]` に追従 (26 は scale 外なので bracket 維持)。
- **Tokens/Spacing scale に `0.5` / `1.5` / `2.5` / `14` を追加** (視覚的 silent break): 実利用 bracket リテラル (`w-[6px]` / `w-[10px]` / `gap-[6px]` / `px-[6px]` / `py-[2px]` / `h-[56px]` 等) を named utility (`w-1.5` / `w-2.5` / `gap-1.5` / `px-1.5` / `py-0.5` / `h-14`) に置換。token catalog (`Tokens/Spacing`) でも表示可能になり scale の見通しが改善。consumer 側の class が変わるため視覚的には変化なしだが utility 名は更新される。`11 (44px)` は当初追加予定だったが Switch track を w-12 に変更したことで利用箇所が消え見送り。`3.5 (14px)` も実利用 0 件で見送り。
- **Primitives/Input + Composites/Select の lg size を 64px → 56px に縮小** (視覚的 silent break): step が `40 (sm) → 48 (md) → 64 (lg)` で md→lg のジャンプが +16 と非均一だったのを `40 → 48 → 56` の +8 等差 grid に揃えた。56px は Material 3 max / shadcn lg / Tailwind UI lg と同等で Form input の業界標準。lg は consumer 実装での利用が無く (grep 上は stories / jsdoc のみ) 影響は軽微。Textarea (size variant 無し)、NumberInput (sm/md のみ、step uniform)、SearchBar (32/40/48、用途別の独立スケール) は対象外。`<Input size="lg">` / `<Select size="lg">` を利用している場合、画面上の input が 64px → 56px と縮小する。
- **Composites/Alert の視覚 semantic 化**: (1) neutral variant 背景を `bg-surface-inset` (semantic 違反、Input 凹みコンテナ用) → `bg-surface-layer-2` (同色 neutral.50、視覚変化なし、用途的に適切な layer 2 階層)。(2) title / body の font を `text-sm` → `text-body-sm` semantic typography に揃える。
- **Composites/ToggleButton の視覚調整**: (1) font を `text-caption` (12px) → `text-body-sm` (14px) に。calendar / seat picker 等の主用途で 40×40 container に対し 30%→35% と読みやすさ改善、日本語文字 (週セレクター等) も無理なく。(2) disabled bg を `surface-inset` (Input 凹みコンテナ用、semantic 違反) → `surface-disabled` に修正。(3) hover/active に Button と同じ state-layer overlay pattern を追加 — default (白 bg) は `state-hover-primary` (8% teal) で branded な薄ティール tint、selected (teal bg) は `state-hover` (8% black) で明確な darken。今まで border 濃化のみで feedback が弱かったのを Button 派に揃えた。
- **Alert / Toast / Badge を semantic 化** (AGENTS.md §3-1 違反の解消): primitive 直参照 (`text-green-500` / `bg-neutral-700` 等) を semantic token (`text-onSurface-success` / `bg-surface-neutral-strong` 等) に置換。下流 product の brand override が効くようになる。視覚的にはアイコン色が若干濃く (e.g. green.500→700)、Alert 閉じるボタンの hover は role tint から neutral overlay (bg-state-hover) に統一。
- **AGENTS.md §3-6 に Token Catalog Story / Guideline の規約を新設**: `components/tokens/` 配下の token カタログ専用構造を明文化。flat catalog (subsection 禁止) / Catalog を Guideline から分離 (Story 埋め込み禁止 → link list) / 標準セクション (概要 / カタログ / 設計方針 / 迷ったらこれ / 関連) を固定。Animation / Shadows / FocusRing / Typography / Typography-Semantic 等の既存 Guideline を順次適用。
- **AGENTS.md §3-4-3 に Container ペアパターン規約を新設** (軸 2、構造変更なし): Material 3 流の Container ペア (role / on-role / role-container / on-role-container) を本リポ命名で実現する規約を明文化。実態は既に揃っており命名 (`-muted` / `secondary`) を本リポ semantic 規約として確定:
  - Brand: `surface.primary` + `on.inverse` + `surface.secondary` + `on.primary` (ペア揃)
  - Success/Error/Warning/Info: `surface.X` + `on.inverse` + `surface.X-muted` + `on.X` (ペア揃)
  - Disabled/Skeleton: container 単独 (intense なし、自然な設計)
  - Status indicator (surface.neutral): text counterpart 不要 (small status marker)
- `surface.inset` の **JSON 重複定義を統合** (line 26-30 と line 101-105 が同 key 違 description だった、後者の `凹み・控えめな背景（neutral Alert等）` を削除し前者の Layer 階層 description に統一)
- `surface.neutral` の description を Status 軸の意図に明確化 (offline / off 等の状態 marker、`surface.inset` との設計目的の違いを明記)

### ⚠ BREAKING CHANGES (Surface layer 階層化)

- **Surface depth 階層を Carbon 流 numeric (layer-1/2/3) に再構成** (silent break、軸 1): Multi-product hub + 将来 dark mode 視点で、Surface の depth を numeric 命名に統一:
  - `surface.default` → `surface.layer-1` (white、ページ上のカード)
  - `surface.raised` → `surface.layer-2` (neutral.50、入れ子)
  - **新規追加**: `surface.layer-3` (neutral.100、さらに深い入れ子)
  - `surface.inset` (sunken control 用) と `surface.overlay` (modal mask) は depth 軸とは別の特殊役割として **維持**
  - `surface.primary` / `secondary` / `success-muted` 等の役割色は不変
  - **`bg-surface` (DEFAULT alias) は layer-1 を指す** — Tailwind preset で alias 設定し、最頻利用 (37 callsite) を簡潔記法で残す
  - 影響: Tailwind utility `bg-surface-raised` → `bg-surface-layer-2` (3 callsite を sed)、CSS 変数 `--color-surface-default` → `--color-surface-layer-1`、`--color-surface-raised` → `--color-surface-layer-2`、新規 `--color-surface-layer-3`
  - 下流 product 移行: `sed -i '' 's/bg-surface-raised/bg-surface-layer-2/g; s/bg-surface-default/bg-surface-layer-1/g' src/**/*.{tsx,ts}` で機械置換 (`bg-surface` (suffix なし) はそのまま動く)
  - AGENTS.md §3-4-2 に Surface layer 階層 + dark mode 想定値を明文化
  - SemanticColors guideline.mdx の surface 説明を更新

### Changed

- **Style Dictionary `outputReferences: true` 有効化** (ランタイム brand override 対応): `style-dictionary.config.js` の web-css 出力に `outputReferences: true` を追加し、primitive 参照 (`{color.teal.700}` 等) を build 時に hex 解決せず `var(--color-teal-700)` として CSS 出力するように変更。これにより **下流 product は CSS 変数 1 行 override で全 semantic chain にランタイム伝播**:
  - 例: `--color-teal-700` を violet 値に override → `--color-surface-primary` / `--color-on-primary` / `--color-border-focus` / `--color-state-hover-primary` 等が全て自動的に violet ベースに切り替わる
  - SD 再 build 不要、`tailwind.config.js` の preset 継承もそのまま、product 側はオーバーライド CSS 1 行で済む
  - color-mix() を使った state.hover-primary 等の透過 overlay も自動連動
  - AGENTS.md §3-1 にランタイム連動の仕組みと利用例を追記

### ⚠ BREAKING CHANGES

- **Semantic state token を整理 + 命名統一** (silent break、軸 5): orphan 削除と命名一貫化:
  - `state.dragged` 削除 (0 callsite、真の orphan)
  - `state.hover-on-primary` → `state.hover-primary` (`-on-` 接頭辞を削除、「primary 背景上で」と「primary 色味の」の二重解釈を解消)
  - `state.active-on-primary` → `state.active-primary`
  - `state.hover-on-error` → `state.hover-error`
  - `state.active-on-error` → `state.active-error`
  - `state.hover` / `state.active` (中性) は不変
  - **見た目変化なし** (Button 全 variant 含めて token 値は同じ、命名のみ整理)
  - 影響: Tailwind utility (`bg-state-hover-on-primary` → `bg-state-hover-primary` 等)、CSS 変数 (`--color-state-hover-on-primary` → `--color-state-hover-primary` 等)
  - 本リポ内: Button (CSS var 経由 6 callsite) + Link (1 callsite) を sed 機械置換済
  - 下流 product 移行: `sed -i '' -E 's/(bg-state-|--color-state-)hover-on-/\1hover-/g; s/(bg-state-|--color-state-)active-on-/\1active-/g' src/**/*.{tsx,ts,css}` で機械置換
  - AGENTS.md §3-2 に state token 命名規約 (中性 vs 色味付き、`state.{state}-{role}` 形式) を明文化
- **Semantic border token を強度軸 (subtle/default/strong/emphasis) に再構成** (API + silent break): 軸 4 の方針 (`{role}-{intensity}` 命名で強度語彙を全 role に一律適用) を実装:
  - `border.muted` → `border.subtle`
  - `border.disabled` → `border.subtle` (同値だったため統合)
  - `border.primary` → `border.focus` (FilterChip active / Badge outline-primary など 2 callsite。Branded selected 状態は `focus` に統一)
  - `border.success` → `border.success-emphasis`
  - `border.error` → `border.error-emphasis`
  - `border.warning` → `border.warning-emphasis`
  - `border.info` → `border.info-emphasis`
  - `border.success-muted` → `border.success-subtle`
  - `border.error-muted` → `border.error-subtle`
  - `border.warning-muted` → `border.warning-subtle`
  - `border.info-muted` → `border.info-subtle`
  - **新規追加**: `border.emphasis` (neutral.700) — 最も強い neutral border、注意喚起 / CTA 周辺の輪郭強化用
  - 影響: Tailwind utility (`border-border-muted` → `border-border-subtle`、`border-border-success` → `border-border-success-emphasis` 等)、CSS 変数 (`--color-border-muted` → `--color-border-subtle` 等)
  - 下流 product 移行: `sed -i '' -E -e 's/border-border-muted/border-border-subtle/g; s/border-border-disabled/border-border-subtle/g; s/border-border-primary/border-border-focus/g; s/border-border-success-muted/border-border-success-subtle/g; ...' src/**/*.{tsx,ts}` で機械置換可能
  - 本リポ内は 100+ callsite を自動 sed 済
- **`bg.default` を brand から独立した中性に変更** (silent break): 軸 6 の方針を実装:
  - `bg.default` の参照を `{color.teal.25}` → `{color.neutral.50}` に変更
  - これに伴い `color.teal.25` primitive shade を削除 (orphan token)
  - 影響: ページ最下層の bg 色が brand 連動から中性 (neutral.50 = #FAFAFA) に変わる。Multi-product hub として brand を切り替えても bg が共通になる設計
  - 下流 product 移行: brand canvas を引き続き望む product は PJ 側で `bg.default` を `{color.{brand-hue}.50}` 等に override する
  - AGENTS.md §3-3 を「`teal.25` 専用」から「bg は brand 独立中性」に書き換え
- **Primitive Color palette key rename** (API + silent break): 2 層アーキテクチャ純度を保つため、Primitive 層から **role 名を排除して hue 名に統一**:
  - `primary` → `teal`
  - `success` → `green`
  - `error` → `red`
  - `warning` → `orange`
  - `info` → `blue`
  - 影響: Tailwind utility (`bg-primary-700` → `bg-teal-700`)、CSS 変数 (`--color-primary-700` → `--color-teal-700`)、Style Dictionary TS export (`PrimaryColor700` → `TealColor700` 等)。**Semantic 層のキー (`surface.primary` / `on.success` 等) は変更なし**、value の参照先のみ自動連動
  - 下流 product 移行: `sed -i '' -E 's/(bg|text|border|hover:bg|hover:text)-primary-([0-9])/\1-teal-\2/g; s/(bg|text|border)-success-([0-9])/\1-green-\2/g; ...' src/**/*.{tsx,ts}` 等で機械置換可能
  - 本リポ内は 31 callsite を自動 sed 済 (Alert / Toast / Card / Button / Spinner / Icon / 各 mdx)
  - AGENTS.md §3-5 に「Primitive Color は hue 名、role 名は Semantic 層に集約」の規約を新設
- **Badge の Storybook story id 変更** (silent break): 旧 5 story (Default / AllVariants / AllAppearances / AllSizes / WithDot / LongLabel / StatusBadges) を新標準節 (Playground / Variants / Sizes / EdgeCases) に集約。`?path=/story/primitives-badge--default` 等の旧 URL は壊れる。新 id は `--playground` / `--variants` / `--sizes` / `--edge-cases`
- **`typography-semantic.heading.xs` / `heading.2xs` 削除** (silent break): Tailwind utility `text-heading-xs` / `text-heading-2xs` が生成されなくなる。Typography コンポーネントは v0.3 で h5/h6 を削除済 (h4 までに統一) で、これらのセマンティック token は orphan として残っていた。下流で直接 utility を使っていた場合は `text-heading-sm` (h4 相当) に置換: `sed -i 's/text-heading-xs/text-heading-sm/g; s/text-heading-2xs/text-heading-sm/g' src/**/*.tsx`
- **Storybook の Tokens 系 story id 変更** (silent break): カテゴリ → レイヤの入れ子構造に再編した。旧 URL は壊れる:
  - `tokens-colors--*` → `tokens-color-primitive--*` (旧 `Semantic` sub-story は削除、新規 `tokens-color-semantic--{surface,text,border,state}` に分離)
  - `tokens-spacing--*` → `tokens-spacing-primitive--*` (旧 `Semantic` sub-story は削除、新規 `tokens-spacing-semantic--{component,section}` に分離)
  - `tokens-typography--*` → `tokens-typography-primitive--*` (新規 `tokens-typography-semantic--{headings,body,label-and-caption}` 追加)
  - Radius / Shadows / Animation は variant なしで変更なし
- **未使用トークンを一括削除** (silent break): grep audit (2026-06-05 セッション) で本リポ内 / semantic 経由いずれも参照されない真の orphan を整理。下流が直接 utility class を使っていた場合は壊れる:
  - `spacing.56` (224px) — `p-56` / `m-56` / `gap-56` 等の utility 消失
  - `spacing-semantic` 全エントリ (`component.{sm,md,lg}` / `section.{sm,md,lg}`) — `gap-component-md` 等の utility 消失、`tokens/preset.cjs` の `extend.spacing` も削除、`Tokens/Spacing/Semantic` story も削除 (`?path=/story/tokens-spacing-semantic--*` URL は壊れる)。これに伴い Spacing が flat 構造に戻り、`Tokens/Spacing/Primitive` → **`Tokens/Spacing`** に story title も再変更 (Radius / Shadows / Animation と同じく semantic 層なしカテゴリの構造)。URL は `?path=/story/tokens-spacing-primitive--scale` → `?path=/story/tokens-spacing--scale`
  - `typography.font-size.6xl` (60px) — `text-6xl` 消失
  - `typography.font-weight.light` (300) — `font-light` 消失
  - `typography.line-height.loose` (2) — `leading-loose` 消失
  - `typography.font-family.serif` — `font-serif` 消失 (mono / sans は維持)
- **`rounded` / `shadow` (bare) の挙動変更** (silent break): `tokens/preset.cjs` で `borderRadius` / `boxShadow` に `DEFAULT: md` エイリアスを追加。これまで Tailwind 設定上 DEFAULT が無く **bare 形は CSS が生成されず 0 / no-shadow で描画されていた** (= 実質 broken) が、本変更で `rounded` ≒ `rounded-md` (8px)、`shadow` ≒ `shadow-md` (中強度) と解決されるようになる。下流で `rounded` / `shadow` を bare で書いていた箇所は意図と異なる見栄え (角丸 8px, 中強度の影) になる可能性があるので、必要に応じて `rounded-sm` / `shadow-sm` 等の明示 class に書き換えるか、`rounded-none` / `shadow-none` で 0 化する
- **`radius` トークン再編** (silent break): スケールを `none / xs / sm / md / lg / full` (6 段) → `none / sm / md / lg / full` (5 段) に整理し、中核を `sm / md / lg` に揃えた (`md = default` 規約と整合)。**ラベルを 1 段上にシフト** (旧 xs の値が新 sm に、旧 sm が新 md に、旧 md が新 lg に)、旧 lg (16px) は削除:
  - `radius.xs` 削除 → `rounded-xs` utility 消失
  - `radius.sm`: 旧 8px → **4px** (旧 xs の値が繰り上がる)
  - `radius.md`: 旧 12px → **8px** (旧 sm の値が繰り上がる、`md = default` の標準値)
  - `radius.lg`: 旧 16px → **12px** (旧 md の値が繰り上がる)
  - `radius.full`: 9999px (不変)
  - 影響: `rounded-xs` の callsite は `rounded-sm` に置換 (本リポ内 17 ファイル sed 済、値は 4px で等価)。**ただし `rounded-sm` / `rounded-md` / `rounded-lg` の callsite はそのままで値だけ小さくなる** (sm: 8px→4px / md: 12px→8px / lg: 16px→12px)。下流の見栄え調整は follow-up
- **コンポーネント `size` prop の命名統一** (API breaking): `small / medium / large` 流派の Component (Input / Label / Button / Badge / SearchBar / Radio / Checkbox / Switch / SegmentedControl / NumberInput / Select) を **`sm / md / lg`** に一括 rename。Radius / Shadow が `sm / md / lg` に揃ったのに合わせ、`<Button size="md">` / `rounded-md` / `shadow-md` / `text-md` が同じ `md` で並ぶ整合性を取った。Badge / SegmentedControl / NumberInput は元から 2 段なので `sm / md`。Link / Icon / Spinner / Avatar / Pagination / ProgressBar / EmptyState / Modal は元から `sm/md/lg` 流派で変更なし。**下流の callsite 修正**: `sed -i '' -e 's/size="small"/size="sm"/g; s/size="medium"/size="md"/g; s/size="large"/size="lg"/g' src/**/*.tsx` で機械置換可能。型レベルで TS が catch するため、置換漏れはコンパイルエラーで検出される
- **`Button` の Radius が size 連動に変更** (silent break): 従来は `sm → rounded-sm` / `md → rounded-sm` / `lg → rounded-md` のように md と lg だけ別の段数を当てていたが、命名統一に合わせて **`sm → rounded-sm` / `md → rounded-md` / `lg → rounded-lg`** の 1:1 マッピングに整理。視覚的には `md` Button の角丸が 4px → 8px、`lg` Button の角丸が 8px → 12px に増える (size に合わせて角丸も大きくなる、自然な関係に)。`sm` Button は不変
- **`shadow` トークン再編** (silent break): スケールを `none / xs / sm / md / lg / xl / 2xl` (7 段) → `none / sm / md / lg` (4 段) に整理し、中核を `sm / md / lg` に揃えた (`md = default` 規約と整合)。値も全体的に **より subtle 寄りに再定義** (Tailwind デフォルトに寄せた):
  - `shadow.xs` / `shadow.xl` / `shadow.2xl` 削除 → 同名 utility 消失
  - `shadow.sm`: `0 1px 3px 0 rgba(0,0,0,0.1), 0 1px 2px -1px rgba(0,0,0,0.1)` (subtle base、Tailwind の `shadow` 既定値)
  - `shadow.md`: `0 2px 4px -1px rgba(0,0,0,0.1), 0 1px 2px -1px rgba(0,0,0,0.06)` (中強度、dropdown / card)
  - `shadow.lg`: `0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -1px rgba(0,0,0,0.06)` (旧 `md` 相当、modal / popover)
  - 影響: `shadow-xs` の callsite は `shadow-sm` に置換 (本リポ内 1 ファイル sed 済、視覚的にはやや強い側に変化)。`shadow-xl` / `shadow-2xl` の callsite (本リポ内なし) は `shadow-lg` で代替するか PJ 側 extend。**既存 `shadow-sm` / `shadow-md` / `shadow-lg` の callsite は値だけ全体的に弱くなる** (旧スケールが強すぎたため意図された調整)

### Added

- **`on.soft` 中間階層 token を追加** (軸 3): `on.default` (neutral.900) と `on.muted` (neutral.500) の中間階層として `on.soft` (= neutral.700) を新設。サブ見出し / 強めの補足テキスト用、default ほど強くはないが muted より読ませたい階層。3 階層 + state (default / soft / muted + disabled) で text hierarchy を整理。Polaris/Primer 流を参考に `primary/secondary/tertiary` の役割名衝突を回避する命名 (primary = brand 色、独立軸)。Tailwind utility `text-onSurface-soft` / CSS 変数 `--color-on-soft` が新規生成。Typography component の `color` enum にも `soft` を追加 (既存 API は不変、callsite の sed 不要)
- **新規 token カテゴリ 3 種** (semantic-only): `z-index` (7 layer: dropdown/sticky/overlay/modal/popover/toast/tooltip)、`opacity` (4 値: disabled/muted/spinner-track/spinner-spin)、`focus-ring` (width/offset 2px)。それぞれ [`tokens/source/z-index.json`](./tokens/source/z-index.json) / [`opacity.json`](./tokens/source/opacity.json) / [`focus-ring.json`](./tokens/source/focus-ring.json) を新設し、`tokens/preset.cjs` で Tailwind の `zIndex` / `opacity` / `ringWidth` / `ringOffsetWidth` に extend。`z-modal` / `opacity-disabled` / `ring-focus ring-offset-focus` の utility が利用可能に。Storybook 新規 story 3 本 (`Tokens/Z-Index` / `Tokens/Opacity` / `Tokens/Focus Ring`) を追加し、Overview の category 表からも辿れるよう更新。AGENTS.md §3-4 に semantic-only スケールの規約を明文化。**callsite 一括移行**: `opacity-50` → `opacity-disabled` (12 ファイル)、`opacity-25/75` → `opacity-spinner-track/spin` (Spinner / Button)、`opacity-70` → `opacity-muted` (Link)、`ring-2` → `ring-focus` (22 ファイル)、`ring-offset-1` / `ring-offset-2` → `ring-offset-focus` (10 ファイル、offset 値を 2px に統一)。`ring-offset-1` だった箇所 (Tabs/Radio/Pagination/Alert/Checkbox/Link/Breadcrumb) は **視覚的に 1px → 2px に拡大** (a11y プラス、規約統一)
- [`Badge.guideline.mdx`](./components/primitives/Badge/Badge.guideline.mdx) — `<Meta of={...} name="Guideline" />` で Docs を兼ねる新規ファイル。GuidelineToc + ArgTypes + DoDontExample 5 ペア + 別コンポーネント表 + a11y セクション
- [`components/tokens/Overview.mdx`](./components/tokens/Overview.mdx) — Tokens の 2 層構造 (Primitive / Semantic) と使い分けを説明する新規 landing page、カテゴリ別の story 一覧へのリンク + AGENTS.md §3 参照
- `color.primary.25` (#F5F7F5) — primary palette を 10 → 11 段に拡張。bg.default 専用の最薄 tint で、下流 product が brand 色を override すると bg もそれに連動して追従する設計 (M1)。Tailwind utility `bg-primary-25` / CSS 変数 `--color-primary-25` が新規に生成される
- [`components/tokens/Breakpoints.stories.tsx`](./components/tokens/Breakpoints.stories.tsx) — 新規 Storybook story (`Tokens/Breakpoints`)。Tailwind 標準と同じ 5 段階 (sm/md/lg/xl/2xl) を視覚バーで表示 + mobile-first 規約 + 本リポ内の利用状況 (`sm:` のみ使用) を明文化。Overview の category 表からも参照できるよう更新
- [`components/tokens/SemanticColors.stories.tsx`](./components/tokens/SemanticColors.stories.tsx) — semantic-colors.json の bg / surface / on / border / state を視覚カタログ化 (4 sub-story、card-based、Tailwind class + source 参照 + description を併記)
- [`components/tokens/SemanticTypography.stories.tsx`](./components/tokens/SemanticTypography.stories.tsx) — typography-semantic の heading / body / label / caption を実テキストサンプルで視覚化
- [`components/tokens/SemanticSpacing.stories.tsx`](./components/tokens/SemanticSpacing.stories.tsx) — spacing-semantic の component / section をバー幅で視覚化

### Changed

- Badge.tsx を [`tailwind-variants`](https://www.tailwind-variants.org/) ベースに refactor。6 variant × 3 appearance の 18 組合せを `compoundVariants` で宣言的に保持。スタイル指定の重複を解消
- Badge.stories.tsx を標準ストーリー構造 (Playground / Variants / Sizes / EdgeCases) に再構成。`tags: ['autodocs']` 削除、`argTypes` の description を JSDoc に集約、play test で `<span>` レンダリングを検証。States / WithIcon は省略 (Badge は非 interactive で状態なし / icon prop なし)
- Badge.tsx の JSDoc 表記を "Atomic Design: Atom" → "Primitive: 単一 `<span>` 装飾、状態なし" に修正
- [`AGENTS.md`](./AGENTS.md) を再構成 — §5 (旧「新規追加時の規約」147 行) と §9 (旧「既存移行手順」148 行) で重複していた **規約本体 (4 ファイル構成 / 標準 7 節 / Guideline 5 節 / DoDontExample / 完了条件)** を §5「コンポーネント実装規約 (新規・既存共通)」に集約し SSoT 化。§6 (新規追加) / §7 (既存移行) は §5 への delta + 手順だけに薄くした。旧 §7 検証フロー + §8 変更時に守ること は §9 に統合。`States` 節の必須要件を「状態を持つ component で必須、非 interactive (Badge / Skeleton / Spinner / Divider / VisuallyHidden) は省略可」と明文化 (既成事実だった運用を規約化)。外部参照は §3 (`Badge.tsx`) と §10 (`CHANGELOG.md`) のみで、両者とも番号変わらず無影響
- [`AGENTS.md`](./AGENTS.md) §3 に **「semantic token を定義するときの規約」** を新設。3-1 必ず primitive 参照 (生 hex 禁止) / 3-2 透過オーバーレイは `color-mix()` で primitive と連動 / 3-3 `primary.25` は `bg.default` 専用 — の 3 ルールを明文化 (今回の M1 / H2 / primary.25 新設で固めた規約の SSoT 化)
- [`AGENTS.md`](./AGENTS.md) §3 に **「サイズスケール内の `md = default` 規約」** を新設。`radius` / `shadow` のように size label 持つカテゴリは preset 側で `DEFAULT: md` をエイリアス宣言する設計方針を明文化。`font-size` の `base` 維持 (Tailwind 慣習) など非対象も列挙
- `bg.default` の値定義を 生 hex `#F5F7F5` から `{color.primary.25}` への参照に変更 (M1)。値は不変、構造のみ統一 (semantic は全 primitive 経由になる)
- `Tokens/Color/Primitive` story を **shade 数を palette ごとに動的取得** するよう改修 — Primary (11 shade) と他 (10 shade) の混在に対応
- `state.hover-on-primary` / `state.active-on-primary` / `state.hover-on-error` / `state.active-on-error` を **ハードコード rgba から CSS `color-mix()` + primitive 参照に変更** (H2)。`color-mix(in srgb, {color.primary.700} 8%, transparent)` のような value にすることで Style Dictionary が build 時に primitive を展開し、`primary.700` / `error.600` を変更すれば次の build で自動連動 (silent link 解消)。視覚出力は等価 (RGB 値 + 同じ alpha)。**ブラウザ要件**: `color-mix()` 対応で Safari 16.4+ / Chrome 111+ / Firefox 113+ (2023 春以降) が必要

### Removed

- 旧 `components/primitives/Badge/Badge.md` — 内容は `.guideline.mdx` に統合済み
- `tokens/source/typography.json` の `typography-semantic.heading.xs` / `heading.2xs` エントリ削除 — Typography から h5/h6 を削除した v0.3 以降 orphan だった (上記 BREAKING CHANGES 参照)

## [0.4.0] - 2026-06-04

Primitive / Composite の判定基準を「単一 HTML 要素 + 状態なし」の **2 軸厳密化** (Option A) に切り替えた。これに合わせて Badge を `composites/` → `primitives/` に再配置。前回計画時 (memory 上) は 5 components 移動予定だったが、Switch / Checkbox / Radio は `<Label>` 内包・Group state あり、ProgressBar は label+track+fill の複数構造を持つため、新定義に厳密に従い **Badge のみ移動** した。

### ⚠ BREAKING CHANGES

- **Badge の path 移動** (TS catch): `components/composites/Badge` → [`components/primitives/Badge`](./components/primitives/Badge)。サブパス import (`@kawachiryuya/design-system/components/composites/Badge`) を直接使っていると import エラー。バレル export ([`components/index.ts`](./components/index.ts)) 経由なら無変更で動作
- **Badge の Storybook story id 変更** (silent break): `composites-badge--*` → `primitives-badge--*`。サイドバー上のカテゴリも `Composites/Badge` → `Primitives/Badge` に移動。`?path=/story/composites-badge--*` 形式の URL リンクは壊れる

### Changed

- [`AGENTS.md`](./AGENTS.md) §2 — Primitive/Composite 判定を **2 軸厳密化**:
  - Primitive: **単一の HTML 要素装飾 + 状態管理なし**
  - Composite: 複数構造 / 状態管理 / 振る舞い (focus trap / portal / animation 等) のいずれか
  - 判定の具体例表を追加 (Badge=Primitive、Switch/Checkbox/Radio/ProgressBar=Composite の根拠を明記)
- [`components/Introduction.mdx`](./components/Introduction.mdx) — Primitives 12 → 13 / Composites 21 → 20 にカウント更新
- [`components/index.ts`](./components/index.ts) — Primitives セクションに Badge を移動

### Migration notes

#### Badge のサブパス import

```sh
# サブパスを直接 import している場合
# macOS (BSD sed)
find . -type f \( -name "*.ts" -o -name "*.tsx" \) \
  -not -path "./node_modules/*" -not -path "./dist/*" \
  -exec sed -i '' "s|components/composites/Badge|components/primitives/Badge|g" {} +

# Linux (GNU sed)
find . -type f \( -name "*.ts" -o -name "*.tsx" \) \
  -not -path "./node_modules/*" -not -path "./dist/*" \
  -exec sed -i "s|components/composites/Badge|components/primitives/Badge|g" {} +
```

バレル export 経由 (`import { Badge } from '@kawachiryuya/design-system/components'`) なら **無変更**。

#### Badge の Storybook URL

旧:
```
?path=/story/composites-badge--default
?path=/docs/composites-badge--guideline
```

新:
```
?path=/story/primitives-badge--default
?path=/docs/primitives-badge--guideline
```

外部ドキュメント・Slack 等に貼った URL を貼り直すこと。

---

## [0.3.0] - 2026-06-04

本リリースは **Primitives 全 12 個の標準ストーリー構造への移行** をまとめた累積版。0.2.0 → 0.3.0 の間にトークン体系・Typography API・Storybook story id にまたがる **silent break を含む破壊的変更** を複数含むため、下流 product では下記 [Migration notes](#migration-notes) を一読すること。

### ⚠ BREAKING CHANGES

#### トークン

- **`--color-on-subtle` を削除** (silent break)。Tailwind class `text-onSurface-subtle` を使っていると無音で壊れる。`text-onSurface-muted` に置換すること。理由: `#a3a3a3` が白背景で 2.52:1 と WCAG AA (4.5:1) を満たさず、概念的にも `muted` と差別化困難。リポ内 11 ファイルは作業時に一括置換済 ([a7178fb](https://github.com/kawachiryuya/design-system/commit/a7178fb))
- **primary 系 6 token の色相変更** (silent break / visual)。`primary.600 (#008965)` → `primary.700 (#006f50)`。白背景でのコントラスト比が 4.41:1 → 6.19:1 に上がり WCAG 1.4.3 AA を達成。影響トークン: `surface.primary` / `on.primary` / `border.focus` / `border.primary` / `state.hover-on-primary` / `state.active-on-primary` ([8e61448](https://github.com/kawachiryuya/design-system/commit/8e61448))

#### Typography API

- **`variant`: `h5` / `h6` を削除** (TS で catch)。`<Typography variant="h5">` 等は型エラーになる。`as="h5" variant="h4"` のようにタグだけ維持して見た目を流用 ([fe86ee3](https://github.com/kawachiryuya/design-system/commit/fe86ee3))
- **`color`: `subtle` を削除** (TS で catch)。`<Typography color="subtle">` は型エラー。`color="muted"` に置換 ([fe86ee3](https://github.com/kawachiryuya/design-system/commit/fe86ee3))

#### Storybook story id

- **Primitive 全 12 個の story id を変更** (silent break)。標準ストーリー構造 (Playground / Variants / Sizes / States / WithIcon / EdgeCases) に乗せ替えたため、`?path=/story/components-primitives-button--default` 形式の旧 URL は 404 / fallback になる。対象: Button / Link / Icon / Typography / Label / Spinner / Divider / Skeleton / VisuallyHidden / Image / Input / Textarea。サイドバーから新 id を確認のうえ再生成すること

### Changed

- Primitive 全 12 個を **`tailwind-variants` ベース** の styling に統一 (旧: 配列・object literal による条件分岐)
- Primitive 全 12 個の Storybook を **標準 7 節構造** (Docs/Playground/Variants/Sizes/States/WithIcon/EdgeCases) に統一 (該当しない節は省略しつつ順序固定)
- 各 Primitive の `.guideline.mdx` を **autodocs の Docs ページを兼ねる形** に再構成 (`<Meta of={...} name="Guideline" />`)
- Input / Textarea の focus を **`focus-visible` 化** して States story 干渉を解消 ([2c964d9](https://github.com/kawachiryuya/design-system/commit/2c964d9))
- Link の hover 領域確保のため `px-1 py-0.5` を base に追加。aria 領域・タッチターゲットへの影響軽微

### Added

- [`AGENTS.md`](./AGENTS.md) §9 — 既存コンポーネントの標準ストーリー移行手順 (Button を雛形にした段階手順)
- [`AGENTS.md`](./AGENTS.md) §10 — Semver 規約 (本リリースで追加)
- 本 `CHANGELOG.md`
- Icon の iconRegistry を Library story として独立
- `.storybook/blocks/` に Caption helper を切り出し (Story 間共有)

### Removed

- 旧 `*.md` 形式の Guideline (各 Primitive で `.guideline.mdx` に統合済)
- Typography の `variant="h5" | "h6"` および `color="subtle"`
- Semantic token `on.subtle` および Tailwind ユーティリティ `text-onSurface-subtle`

---

## Migration notes

### 1. `text-onSurface-subtle` Tailwind class → `text-onSurface-muted`

下流 repo のルートで実行:

```sh
# macOS (BSD sed)
find . -type f \( -name "*.ts" -o -name "*.tsx" -o -name "*.mdx" -o -name "*.html" -o -name "*.css" \) \
  -not -path "./node_modules/*" -not -path "./dist/*" -not -path "./.next/*" \
  -exec sed -i '' 's/text-onSurface-subtle/text-onSurface-muted/g' {} +

# Linux (GNU sed)
find . -type f \( -name "*.ts" -o -name "*.tsx" -o -name "*.mdx" -o -name "*.html" -o -name "*.css" \) \
  -not -path "./node_modules/*" -not -path "./dist/*" -not -path "./.next/*" \
  -exec sed -i 's/text-onSurface-subtle/text-onSurface-muted/g' {} +
```

### 2. Typography `variant="h5" | "h6"`

```tsx
// Before
<Typography variant="h5">セクションタイトル</Typography>

// After — タグだけ h5 を維持し、見た目は h4 を流用
<Typography as="h5" variant="h4">セクションタイトル</Typography>
```

### 3. Typography `color="subtle"`

```tsx
// Before
<Typography color="subtle">補足テキスト</Typography>

// After
<Typography color="muted">補足テキスト</Typography>
```

### 4. primary 色変更 (`#008965` → `#006f50`)

視覚的な変更のみで API 互換。primary 色味が暗くなる。

- 通常はそのまま AA 適合の新色に切り替え推奨
- ブランドカラーを固定したい場合は、下流 PJ 側の `tailwind.config.js` で primary scale を override:

```js
// tailwind.config.js
const dsPreset = require('@kawachiryuya/design-system/tokens/preset');

module.exports = {
  presets: [dsPreset],
  theme: {
    extend: {
      colors: {
        primary: {
          // 旧 primary.600 相当をブランド固定として残す例
          700: '#008965',
        },
      },
    },
  },
};
```

### 5. Storybook URL

旧 story id 形式 (例):

```
?path=/story/components-primitives-button--default
```

新 story id 形式:

```
?path=/docs/components-primitives-button--guideline  // Guideline ページ
?path=/story/components-primitives-button--playground
?path=/story/components-primitives-button--variants
```

Storybook サイドバーから新 id を確認のうえ、外部ドキュメント・Slack 等に貼った URL を貼り直すこと。

---

## [0.2.0] - リリース日不明

CHANGELOG 整備前のバージョン。詳細は git log を参照。

[Unreleased]: https://github.com/kawachiryuya/design-system/compare/v8.0.1...HEAD
[8.0.1]: https://github.com/kawachiryuya/design-system/compare/v8.0.0...v8.0.1
[8.0.0]: https://github.com/kawachiryuya/design-system/compare/v7.0.0...v8.0.0
[7.0.0]: https://github.com/kawachiryuya/design-system/compare/v6.0.1...v7.0.0
[6.0.1]: https://github.com/kawachiryuya/design-system/compare/v6.0.0...v6.0.1
[6.0.0]: https://github.com/kawachiryuya/design-system/compare/v5.0.0...v6.0.0
[5.0.0]: https://github.com/kawachiryuya/design-system/compare/v4.0.0...v5.0.0
[4.0.0]: https://github.com/kawachiryuya/design-system/compare/v3.0.0...v4.0.0
[3.0.0]: https://github.com/kawachiryuya/design-system/compare/v2.1.0...v3.0.0
[2.1.0]: https://github.com/kawachiryuya/design-system/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/kawachiryuya/design-system/compare/v1.1.0...v2.0.0
[1.1.0]: https://github.com/kawachiryuya/design-system/compare/v1.0.0...v1.1.0
[0.4.0]: https://github.com/kawachiryuya/design-system/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/kawachiryuya/design-system/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/kawachiryuya/design-system/releases/tag/v0.2.0
