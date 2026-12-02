/**
 * 押下の守り (二度押しの守り) の共通の決まり。**外に出さない** (`components/index.ts` から export しない)。
 *
 * 重なり (下から出る面 `BottomSheet`・`ConfirmDialog`・`FormDialog`) が開いた直後・閉じた直後の
 * `POINTER_GUARD_MS` の間は、指・マウスの押下を受け付けない。入口や確定をダブルクリック・指で 2 回押したとき、
 * 2 回目が開いた面の中や、閉じた後の同じ位置にあるもの (次の dialog の確定・下の画面のボタン) に当たらないため。
 *
 * - この間に押し始めた押下は、`POINTER_GUARD_MS` を越えて離しても受け付けない (止めるのは、その押下から出る click まで)
 * - 止めるのはポインタの click (`detail` > 0) だけ。キーボード (Esc・Tab・Enter・Space)・`el.click()`・
 *   読み上げの「実行」(`detail` が 0 の click) は、いつでも受ける。スクロールも止めない
 * - 時間は動きの有無・画面の幅によらず同じ
 */

/** 開いた直後・閉じた直後に、指・マウスの押下を受け付けない時間 (ms)。BottomSheet と DialogBase が読む (値はここだけ) */
export const POINTER_GUARD_MS = 300;

/** pointerup の後、その押下から出る click を待つ時間 (ms)。click はふつう pointerup と同じ瞬間に来る */
export const CLICK_AFTER_UP_MS = 500;

// ── 閉じた直後の守り (文書の capture) ──
// 閉じた後の同じ位置にあるのは使う側の画面なので、部品の要素ではなく文書で止める。
// 状態は 1 組だけ持つ (dialog が続けて閉じても、最後に閉じた時刻から POINTER_GUARD_MS。足し合わせない)。
// listener は、守りの間と、その間に始まった押下が終わるまでだけ付け、済んだら外す。

/** 受け付けない間の終わり (performance.now) */
let guardUntil = 0;
/** いまの押下が、受け付けない間に押し始めたものか (pointerup / pointercancel で消える) */
let pressGuarded = false;
/** 受け付けない間に押し始めた押下が pointerup で終わった: その押下から出る click を 1 回だけ止める */
let swallowClick = false;
let swallowTimer: ReturnType<typeof setTimeout> | null = null;
let endTimer: ReturnType<typeof setTimeout> | null = null;
let installed = false;

const inGuard = () => performance.now() < guardUntil;

function clearSwallow() {
  swallowClick = false;
  if (swallowTimer) clearTimeout(swallowTimer);
  swallowTimer = null;
}

/** 守りの間が過ぎ、守った押下も終わっていたら、文書の listener を外す。まだ時間が残っていれば、その後にもう一度見る */
function uninstallIfDone() {
  if (endTimer) clearTimeout(endTimer);
  endTimer = null;
  if (!installed) return;
  const rest = guardUntil - performance.now();
  if (rest > 0) {
    endTimer = setTimeout(uninstallIfDone, Math.ceil(rest) + 1);
    return;
  }
  if (pressGuarded || swallowClick) return;
  installed = false;
  document.removeEventListener('pointerdown', onPointerDown, true);
  document.removeEventListener('pointerup', onPointerUp, true);
  document.removeEventListener('pointercancel', onPointerCancel, true);
  document.removeEventListener('click', onClick, true);
}

function onPointerDown() {
  clearSwallow();
  pressGuarded = inGuard();
  if (!pressGuarded) uninstallIfDone();
}

function onPointerUp() {
  const guarded = pressGuarded;
  pressGuarded = false;
  if (!guarded) {
    uninstallIfDone();
    return;
  }
  clearSwallow();
  swallowClick = true;
  swallowTimer = setTimeout(() => {
    clearSwallow();
    uninstallIfDone();
  }, CLICK_AFTER_UP_MS);
}

function onPointerCancel() {
  pressGuarded = false;
  uninstallIfDone();
}

function onClick(e: MouseEvent) {
  // キーボード・el.click()・読み上げの「実行」(detail 0) は止めない
  if (e.detail <= 0) return;
  const guarded = swallowClick || pressGuarded || inGuard();
  clearSwallow();
  if (guarded) {
    e.preventDefault();
    e.stopPropagation();
  }
  uninstallIfDone();
}

/**
 * 閉じた直後の守りを始める (dialog が閉じた瞬間に呼ぶ。どうやって閉じたかでは分けない)。
 * ここから `POINTER_GUARD_MS` の間、画面のどこでも指・マウスの押下を受け付けない。ブラウザでだけ呼ぶ (effect・handler の中)
 */
export function startPointerGuardAfterClose(): void {
  if (typeof document === 'undefined') return;
  guardUntil = performance.now() + POINTER_GUARD_MS;
  if (!installed) {
    installed = true;
    pressGuarded = false;
    clearSwallow();
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('pointerup', onPointerUp, true);
    document.addEventListener('pointercancel', onPointerCancel, true);
    document.addEventListener('click', onClick, true);
  }
  if (endTimer) clearTimeout(endTimer);
  endTimer = setTimeout(uninstallIfDone, POINTER_GUARD_MS + 1);
}
