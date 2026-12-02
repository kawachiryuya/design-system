'use client';

import React from 'react';
import { Button } from '../primitives/Button';
import { Icon } from '../primitives/Icon';
import { lockScroll } from './scrollLock';
import { HIDE_FOCUS_RING_ATTR, hideFocusRingUntilKeyOrBlur } from './useHideFocusRingUntilKey';
import { lastInputWasPointer, trackInputModality } from './inputModality';
import { CLICK_AFTER_UP_MS, POINTER_GUARD_MS, startPointerGuardAfterClose } from './pressGuard';

/**
 * `ConfirmDialog` (確認)・`FormDialog` (作業) に共通の土台 (#157)。**外に出さない** (`components/index.ts` から export しない)。
 *
 * 決まり (Issue #157 の「本実装が従う形」):
 * - `<dialog>` の `showModal()`。トップレイヤーに出て、フォーカスを中に閉じ込め、背景は `surface.overlay`
 * - **外 (背景) を押しても閉じない**。Esc は取り消しとして閉じる要求 (`onClose`) を出す。閉じるのは親 (`open` を false に)
 * - 開いている間は背景 (html と body) をスクロールさせない (`scrollLock`。`open` の prop に合わせて止め・外す)
 * - 開いた直後のフォーカスは `getInitialFocus` が返す要素 (無ければ dialog そのもの)
 * - 閉じたとき、フォーカスが中にあれば `returnFocusRef` へ戻す。省略時はブラウザが開く前の要素へ戻す
 * - 指・マウスで開いた (直前の操作が指・マウス) ときは、中でキーが押されるまで輪を出さない。閉じて戻したフォーカスも同じ
 *
 * 開閉は**状態を持たない**: 描くたびに「`open` と dialog の開閉」を見比べ、違えば合わせる。
 * ブラウザが勝手に閉じた (親が閉じる要求を断ったまま Esc が続いた・`<form method="dialog">`・外からの `dialog.close()`)
 * ときは、閉じる要求を出して描き直す。親が閉じれば閉じたまま、`open` が true のままなら次の描画で出し直す
 * (「開いているはずなのに消えたまま」にしない)。
 *
 * 親が閉じる要求に応えずに出し直したときは、ブラウザに閉じられる直前にフォーカスがあった中の要素へ戻す。
 *
 * この dialog から別の dialog を重ねて開き (破棄の確認など)、同じ描画で 2 つとも閉じるときは、上の dialog が閉じるのを待ってから閉じる
 * (フォーカスが上の dialog → この中 → この入口と順に戻る。使う側が戻り先を渡さなくてよい)。
 *
 * 開いている間に中のフォーカスが行き先無しに外れたら (押した確定ボタンが読み込み中で押せなくなった等)、dialog そのものに置き直す
 * (body に落ちると Tab でブラウザの外へ出てしまう)。
 *
 * 中に置いた別の `<dialog>` (Menu・Popover の狭い幅の面) の `cancel`・`close` は、React では親のこの dialog まで届く。
 * 自分宛て (`e.target` が自分) でないものは扱わない。
 *
 * **押下の守り** (下から出る面 `BottomSheet` と同じ決まり。時間は `pressGuard.ts` の `POINTER_GUARD_MS` = 300ms):
 * - 開いた直後 (`showModal()` から。出し直しも含む) は、dialog の中の指・マウスの押下を受け付けない。
 *   この間に押し始めた押下は、300ms を越えて離しても受け付けない (止めるのは、その押下から出る click まで)
 * - 閉じた直後 (どうやって閉じたかでは分けない。開いたまま外されたときも) は、画面のどこでも指・マウスの押下を受け付けない
 *   (閉じた後の同じ位置にあるのは使う側の画面なので、文書の capture で止める。`startPointerGuardAfterClose`)
 * - 閉じてすぐ別の dialog が開いたときは、2 つの守りが重なるだけで、合わせて長くはしない
 * - キーボード (Esc・Tab・Enter・Space)・`el.click()`・読み上げの「実行」(`detail` が 0 の click)・スクロールは、いつでも受ける
 * - 同じ dialog を開いたまま中身だけ次の段に替えたときは、部品からは分からないので守らない (使う側が守る)
 */
export interface DialogBaseProps
  extends Omit<React.DialogHTMLAttributes<HTMLDialogElement>, 'open' | 'onClose' | 'onCancel' | 'title'> {
  /** 開閉の状態。 */
  open: boolean;
  /** 取り消して閉じる要求 (Esc・×・取り消しボタン・ブラウザが閉じた)。親が `open` を false にする。 */
  onClose: () => void;
  /** 開いた直後のフォーカス先。null なら dialog そのもの。 */
  getInitialFocus: (dialog: HTMLDialogElement) => HTMLElement | null;
  /** 閉じたときにフォーカスを戻す要素。省略時は開く前にフォーカスがあった要素 (ブラウザが戻す)。 */
  returnFocusRef?: React.RefObject<HTMLElement | null>;
  children: React.ReactNode;
}

/** layout effect はブラウザでだけ (サーバーでは何もしない effect にして、React の警告を出さない) */
const useLayoutEffectOnClient = typeof document !== 'undefined' ? React.useLayoutEffect : React.useEffect;

/** 閉じた後のフォーカス: `returnFocusRef` があればそこへ。直前の操作が指・マウスなら、戻した先に輪を出さない */
function settleFocusAfterClose(returnFocusRef: React.RefObject<HTMLElement | null> | undefined) {
  const target = returnFocusRef?.current;
  if (target?.isConnected) target.focus();
  const active = document.activeElement;
  if (lastInputWasPointer() && active instanceof HTMLElement && active !== document.body) {
    hideFocusRingUntilKeyOrBlur(active);
  }
}

/**
 * 中に開いたまま残っている `<dialog>` (Menu・Popover の狭い幅の面) を先に閉じる。
 * 外側だけ閉じると、中の面は見えないまま modal として残り、背景が押せなくなる (その場の DOM を見るだけで、状態は持たない)。
 * 中の部品には自分の `close` が届くので、閉じた状態に戻る
 */
function closeInnerDialogs(dialog: HTMLDialogElement) {
  dialog.querySelectorAll('dialog').forEach((inner) => {
    if (inner.open) inner.close();
  });
}

export const DialogBase = React.forwardRef<HTMLDialogElement, DialogBaseProps>(
  (
    {
      open,
      onClose,
      getInitialFocus,
      returnFocusRef,
      children,
      onKeyDownCapture,
      onBlur,
      onPointerDownCapture,
      onPointerUpCapture,
      onPointerCancelCapture,
      onClickCapture,
      ...rest
    },
    ref,
  ) => {
    const dialogRef = React.useRef<HTMLDialogElement | null>(null);
    // 最新の props を effect / handler から読む
    const latest = React.useRef({ open, onClose, getInitialFocus, returnFocusRef });
    latest.current = { open, onClose, getInitialFocus, returnFocusRef };
    const [, rerender] = React.useReducer((n: number) => n + 1, 0);

    const setDialogRef = React.useCallback(
      (node: HTMLDialogElement | null) => {
        dialogRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );

    React.useEffect(() => {
      trackInputModality();
    }, []);

    /**
     * 止められない Esc (親が閉じる要求を断ったまま Esc が続いた) でブラウザが閉じる直前に、フォーカスがあった中の要素。
     * 役目は 1 つ: 出し直したときに、そこへフォーカスを戻す (ブラウザは閉じるときにフォーカスを外へ移すので、DOM からは分からない)。
     * 出し直しで使ったら消す。`open` が false になったら (描画の後の同期で) 消す
     */
    const refocusOnReopenRef = React.useRef<HTMLElement | null>(null);

    /** 開いた (出し直した) 時刻 (performance.now)。この後 POINTER_GUARD_MS は、中の指・マウスの押下を受け付けない */
    const openedAtRef = React.useRef(-Infinity);
    /** いまの押下が、受け付けない間に押し始めたものか (押下が終わる = pointerup / pointercancel で消える) */
    const pressGuardedRef = React.useRef(false);
    /**
     * 受け付けない間に押し始めた押下が pointerup で終わった: その押下から出る click (detail > 0) を 1 回だけ止める。
     * click が来なかったとき (離れた所で離した) に残らないよう、次の押し始めと、少し後 (CLICK_AFTER_UP_MS) に消す
     */
    const swallowClickRef = React.useRef(false);
    const swallowTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
    const inOpenGuard = () => performance.now() - openedAtRef.current < POINTER_GUARD_MS;
    const clearSwallow = () => {
      swallowClickRef.current = false;
      if (swallowTimerRef.current) clearTimeout(swallowTimerRef.current);
      swallowTimerRef.current = null;
    };

    /**
     * 開閉を `open` に合わせる。描くたびに走らせ、違うときだけ動かす (開閉の状態は持たない)。
     * `allowDefer`: 閉じるとき、フォーカスが別の開いている dialog (この dialog から開いた破棄の確認など、上に重なったもの) の中にあれば、
     * 今は閉じずに、同じ描画の effect が済んだ後 (マイクロタスク) に 1 度だけやり直す。上の dialog が先に閉じてフォーカスがこの中へ戻り、
     * この dialog が閉じるときに、ブラウザが開く前の要素 (入口) へ戻せる (先に閉じると、上の dialog の戻り先がこの閉じた dialog の中になり、body に落ちる)
     */
    const sync = (allowDefer: boolean) => {
      const dialog = dialogRef.current;
      if (!dialog) return;
      const { open: isOpen } = latest.current;
      if (isOpen && !dialog.open) {
        // 指・マウスで開いたときは、輪を出さない印を先に付ける (showModal がフォーカスを動かす前に)
        if (lastInputWasPointer()) dialog.setAttribute(HIDE_FOCUS_RING_ATTR, '');
        else dialog.removeAttribute(HIDE_FOCUS_RING_ATTR);
        dialog.showModal();
        // 開いた直後の守りを始める (出し直しも「開いた」に数える)
        openedAtRef.current = performance.now();
        const back = refocusOnReopenRef.current;
        refocusOnReopenRef.current = null;
        const target = back?.isConnected && dialog.contains(back) ? back : latest.current.getInitialFocus(dialog);
        (target ?? dialog).focus();
      } else if (!isOpen && dialog.open) {
        closeInnerDialogs(dialog);
        const active = document.activeElement;
        const focusInside = !active || active === document.body || dialog.contains(active);
        if (!focusInside && allowDefer && active?.closest('dialog[open]')) {
          queueMicrotask(() => sync(false));
          return;
        }
        dialog.close();
        startPointerGuardAfterClose();
        dialog.removeAttribute(HIDE_FOCUS_RING_ATTR);
        if (focusInside) settleFocusAfterClose(latest.current.returnFocusRef);
      }
      if (!isOpen) refocusOnReopenRef.current = null;
    };
    React.useEffect(() => sync(true));

    // 背景のスクロール止め。`open` の prop に合わせる (ブラウザが dialog を閉じても、親が閉じるまでは止めたまま。出し直すので)
    React.useEffect(() => {
      if (!open) return;
      return lockScroll();
    }, [open]);

    // 開いたまま外される (アンマウント): DOM から外れる前に閉じ、ブラウザに開く前の要素へフォーカスを戻させる
    // (外れた後では、フォーカスは body に落ちていて、ブラウザは戻さない)。layout effect の後始末は、要素が外れる前に走る
    useLayoutEffectOnClient(
      () => () => {
        clearSwallow();
        const dialog = dialogRef.current;
        if (!dialog?.open) return;
        closeInnerDialogs(dialog);
        const active = document.activeElement;
        const focusInside = !active || active === document.body || dialog.contains(active);
        dialog.close();
        // 開いたまま外された: これも「閉じた」。閉じた直後の守りは文書の側で持ち、時間が過ぎて押下が終われば自分で外れる
        startPointerGuardAfterClose();
        if (focusInside) settleFocusAfterClose(latest.current.returnFocusRef);
      },
      [],
    );

    // Esc: ブラウザに閉じさせず、閉じる要求を出す。止められない cancel (要求を断られたまま Esc が続いた) は、
    // 続いて届く close の側で要求を出す (ここでも出すと 1 回の Esc で 2 回になる)
    const handleCancel = (e: React.SyntheticEvent<HTMLDialogElement>) => {
      if (e.target !== e.currentTarget) return;
      e.preventDefault();
      if (!e.nativeEvent.cancelable) {
        // この後ブラウザが閉じる。出し直したときに戻すため、今フォーカスのある中の要素を覚える
        const active = document.activeElement;
        refocusOnReopenRef.current = active instanceof HTMLElement && e.currentTarget.contains(active) ? active : null;
        return;
      }
      latest.current.onClose();
    };

    // ブラウザが dialog を閉じた (close は閉じた後に遅れて届く)
    const handleNativeClose = (e: React.SyntheticEvent<HTMLDialogElement>) => {
      if (e.target !== e.currentTarget) return;
      // 届いた時点で開いている: 閉じてすぐ開き直した後に届いた古い知らせ。`open` が false: 自分で閉じた分
      if (e.currentTarget.open || !latest.current.open) return;
      startPointerGuardAfterClose();
      e.currentTarget.removeAttribute(HIDE_FOCUS_RING_ATTR);
      settleFocusAfterClose(latest.current.returnFocusRef);
      latest.current.onClose();
      // 親が閉じなかった (`open` が true のまま) ときは、この描き直しで出し直す
      rerender();
    };

    // 開いた直後の守り: 押し始めを capture で見て、受け付けない間に始まった押下を覚える (離すまで)
    const handlePointerDownCapture = (e: React.PointerEvent<HTMLDialogElement>) => {
      onPointerDownCapture?.(e);
      clearSwallow();
      pressGuardedRef.current = inOpenGuard();
    };
    // 押下が終わったら印は必ず消す。pointerup で終わったときだけ、その押下から出る click を止める印に移す
    const handlePointerUpCapture = (e: React.PointerEvent<HTMLDialogElement>) => {
      onPointerUpCapture?.(e);
      const guarded = pressGuardedRef.current;
      pressGuardedRef.current = false;
      if (!guarded) return;
      clearSwallow();
      swallowClickRef.current = true;
      swallowTimerRef.current = setTimeout(clearSwallow, CLICK_AFTER_UP_MS);
    };
    const handlePointerCancelCapture = (e: React.PointerEvent<HTMLDialogElement>) => {
      onPointerCancelCapture?.(e);
      pressGuardedRef.current = false;
    };
    // 止めるのはポインタの click (detail > 0) だけ: 受け付けない間に押し始めた押下から出た click と、受け付けない間の click。
    // キーボード (Enter・Space、入力欄の Enter での確定)・el.click()・読み上げの「実行」(detail が 0) は止めない
    const handleClickCapture = (e: React.MouseEvent<HTMLDialogElement>) => {
      const fromPointer = e.detail > 0;
      const guarded = fromPointer && (swallowClickRef.current || pressGuardedRef.current || inOpenGuard());
      if (fromPointer) clearSwallow();
      if (guarded) {
        // 既定の動き (確定ボタンの送信) も止める
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      onClickCapture?.(e);
    };

    return (
      <dialog
        {...rest}
        data-ds-root
        ref={setDialogRef}
        aria-modal="true"
        tabIndex={-1}
        onCancel={handleCancel}
        onClose={handleNativeClose}
        onPointerDownCapture={handlePointerDownCapture}
        onPointerUpCapture={handlePointerUpCapture}
        onPointerCancelCapture={handlePointerCancelCapture}
        onClickCapture={handleClickCapture}
        onBlur={(e) => {
          onBlur?.(e);
          // 中のフォーカスが行き先無しに外れた (押した確定ボタンが読み込み中で押せなくなった・欄が無効になった。
          // DOM から外した要素にはブラウザが focusout を出さないので、消えた欄は扱えない。使う側が消す前にフォーカスを移す):
          // ブラウザは body へ落とし、Tab でブラウザの外へ出てしまう。dialog そのものに置き直す (読み上げは dialog の名前を読む。
          // そこから Tab で中の押せるものへ戻れる)。判断はその場の DOM だけで行う (落ちたかは、知らせの後に確かめる)
          if (e.relatedTarget) return;
          // 外れた要素が今も押せる・見えるなら、わざと外した (`blur()`) もの。扱わない
          const lost = e.target as Element;
          if (lost.isConnected && !lost.matches(':disabled') && lost.getClientRects().length > 0) return;
          const dialog = e.currentTarget;
          queueMicrotask(() => {
            const active = document.activeElement;
            if (dialog.open && latest.current.open && (!active || active === document.body)) dialog.focus();
          });
        }}
        onKeyDownCapture={(e) => {
          onKeyDownCapture?.(e);
          // キーが押されたら、そこから輪を出す (キーボードに持ち替えた)
          e.currentTarget.removeAttribute(HIDE_FOCUS_RING_ATTR);
        }}
      >
        {children}
      </dialog>
    );
  },
);

DialogBase.displayName = 'DialogBase';

/** 見出しの行: 見出し (h2) と閉じるボタン (×、48px。取り消しと同じ働き) */
export function DialogHeader({ titleId, title, onClose, className = '' }: {
  titleId: string;
  title: string;
  onClose: () => void;
  className?: string;
}) {
  return (
    <div className={['flex items-start gap-2 pl-5 pr-2 pt-2', className].filter(Boolean).join(' ')}>
      <h2 id={titleId} className="flex-1 min-w-0 pt-3 type-section-title text-onSurface">
        {title}
      </h2>
      <Button
        variant="tertiary"
        size="md"
        iconOnly
        icon={<Icon name="close" />}
        aria-label="閉じる"
        onClick={onClose}
      />
    </div>
  );
}
