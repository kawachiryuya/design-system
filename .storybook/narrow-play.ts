import { expect, waitFor } from 'storybook/test';

/**
 * 狭い幅で走らせる play の共通の部品 (#165、AGENTS §8-4「幅で構造が変わる story」)。
 *
 * 狭い幅の動きを確かめる story は、自分が走る幅を Storybook の viewport の global で宣言する
 * (`globals: NARROW_RUN`)。test-runner は描く前 (preVisit) にその幅にし、終わったら元の幅に戻す
 * (`.storybook/test-runner.ts`)。人が Storybook で開いたときも、同じ宣言でその幅に固定して見える。
 * play は 1 つの幅の期待だけを書く (幅を見て分けない)。最初に `expectRunWidth()` で、本当にその幅で
 * 走っているかを確かめる (宣言が効かずに既定の幅で走ったまま通る、を防ぐ)。
 */

/** 狭い幅の代表 (iPhone の 375 × 667)。撮影の幅 (`chromatic.viewports` の 375) と同じ幅 */
export const NARROW_WIDTH = 375;
export const NARROW_RUN = { viewport: { value: `${NARROW_WIDTH}-667`, isRotated: false } };

/** play がその幅で走っていることを確かめる */
export async function expectRunWidth(width = NARROW_WIDTH) {
  await expect(window.innerWidth).toBe(width);
}

/**
 * 動きを減らす設定の強制を外した story (`parameters.reducedMotion = { disable: true }`) が、本当に動きのある状態で
 * 走っていることを確かめる (外したつもりで、動きの無い別の道を通って通る、を防ぐ)
 */
export async function expectMotion() {
  await expect(window.matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(false);
}

/**
 * 下から出る面 (`BottomSheet`)・`ConfirmDialog`・`FormDialog` は、開いてから 300ms ポインタを受け付けない (二度押しの守り)。
 * `ConfirmDialog`・`FormDialog` は閉じてからの 300ms も、画面のどこでもポインタを受け付けない。
 * 指・マウスで押す前に、それを越えるまで待つ (動きの終わりを待つのではない。時間の決まりそのもの。値は `components/_internal/pressGuard.ts`)
 */
export const afterOpenGuard = () => new Promise((r) => setTimeout(r, 350));

/** 画面の 1 点で、指・マウスの押下の始まり (pointerdown) を送る。押す要素は、その点で一番上にあるもの (modal の dialog の中を含む) */
export function pointerDownAt(x: number, y: number): Element {
  const el = document.elementFromPoint(x, y);
  if (!el) throw new Error(`(${x}, ${y}) に要素が無い`);
  el.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: y, bubbles: true, isPrimary: true, pointerType: 'mouse' }));
  return el;
}

/** pointerDownAt で始めた押下を、同じ要素の上で離す (pointerup と、その押下から出る click。click の detail は 1 = 指・マウス) */
export function releaseAt(el: Element, x: number, y: number) {
  el.dispatchEvent(new PointerEvent('pointerup', { clientX: x, clientY: y, bubbles: true, isPrimary: true, pointerType: 'mouse' }));
  el.dispatchEvent(new MouseEvent('click', { clientX: x, clientY: y, bubbles: true, cancelable: true, detail: 1 }));
}

/**
 * 画面の 1 点を、指・マウスで 1 回押す (押して、すぐ離す)。ダブルクリックの 1 回目・2 回目を作る。
 * 要素ではなく画面の位置で押すので、「同じ位置を続けて押したら、2 回目は閉じた後・次に開いた後のそこにあるものに当たる」を作れる
 * (`userEvent.click` は押す要素を先に決める)。押した要素 (その点で一番上にあったもの) を返す
 */
export function pressAt(x: number, y: number): Element {
  const el = pointerDownAt(x, y);
  releaseAt(el, x, y);
  return el;
}

/** 要素の中の 1 点 (既定は中央。`fromRight` を渡すと、右端からその px だけ内側の点) */
export function pointIn(el: Element, fromRight?: number) {
  const r = el.getBoundingClientRect();
  return { x: fromRight === undefined ? r.left + r.width / 2 : r.right - fromRight, y: r.top + r.height / 2 };
}

/** 下から出る面として開いていること: 開いた `<dialog>`・画面の下端に幅いっぱい */
export async function expectBottomSheet(sheet: HTMLElement) {
  await waitFor(() => expect((sheet as HTMLDialogElement).open).toBe(true));
  await expect(sheet.tagName).toBe('DIALOG');
  await expect(sheet).toHaveAttribute('data-state', 'open');
  // 下から上がる動きの終わり (動きを減らす設定でも、遷移は 1 フレームかかる) を位置で待つ
  await waitFor(() => {
    const r = sheet.getBoundingClientRect();
    expect(Math.round(r.width)).toBe(window.innerWidth);
    expect(Math.abs(r.bottom - window.innerHeight)).toBeLessThanOrEqual(1);
  });
}

/**
 * 背景 (::backdrop) を押す。押し始めと離した場所の両方が背景のときだけ閉じる決まりなので、
 * 面の上端より上の 1 点で pointerdown を送り、背景の上の click (dialog に届く) を送る
 */
export function pressBackdrop(sheet: HTMLElement) {
  const r = sheet.getBoundingClientRect();
  const at = { clientX: r.left + 10, clientY: Math.max(1, r.top - 20) };
  sheet.dispatchEvent(new PointerEvent('pointerdown', { ...at, bubbles: true, isPrimary: true, pointerType: 'touch' }));
  sheet.dispatchEvent(new PointerEvent('pointerup', { ...at, bubbles: true, isPrimary: true, pointerType: 'touch' }));
  sheet.dispatchEvent(new MouseEvent('click', { ...at, bubbles: true, detail: 1 }));
}

/**
 * Esc。合成のキー入力ではブラウザが dialog に cancel を出さないので、Esc を押したときに
 * ブラウザが送る cancel を直接送る (本物の Esc は #164 の Playwright の表で確かめた)
 */
export function pressEscape(sheet: HTMLElement) {
  sheet.dispatchEvent(new Event('cancel', { cancelable: true }));
}
