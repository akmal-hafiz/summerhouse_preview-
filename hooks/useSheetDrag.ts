"use client";

import { useEffect, useRef, type RefObject } from "react";
import { releaseVelocity, sheetDismisses } from "@/lib/sheet-drag";

const EASE_DRAWER = "cubic-bezier(0.32, 0.72, 0, 1)";
/** Controls that need the vertical movement themselves. */
const OWN_GESTURE = 'textarea, select, video, iframe, input[type="range"], [contenteditable="true"]';
const INTERACTIVE = "button, a, input, label";

type Drag = {
  panel: HTMLElement;
  backdrop: HTMLElement | null;
  height: number;
  startX: number;
  startY: number;
  /** Set once the movement is a downward drag; until then a tap or a scroll can still win. */
  active: boolean;
  offset: number;
  samples: { y: number; t: number }[];
  fade?: Animation;
};

const isReduced = () => document.documentElement.dataset.motion === "reduced";

/**
 * Swipe down to close, for every overlay in a ModalLayer. The panel opts in with `data-sheet` (only while it sits on
 * the bottom edge, so centred dialogs never move) or `data-sheet="free"` (photo viewers). The drag starts anywhere
 * on the panel whose content is scrolled to the top; with a mouse, only on `data-sheet-grip`.
 * It moves the CSS `translate` property, so the enter and exit animations keep `transform` for themselves.
 */
export function useSheetDrag(dialogRef: RefObject<HTMLDialogElement | null>, onClose: () => void) {
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    let drag: Drag | null = null;
    let recover: number | undefined;

    const begin = (target: EventTarget | null, x: number, y: number, mouse: boolean) => {
      if (drag || !(target instanceof Element) || (window.visualViewport?.scale ?? 1) > 1.01) return;
      const panel = target.closest<HTMLElement>("[data-sheet]");
      if (!panel || target.closest(OWN_GESTURE)) return;
      if (mouse && (!target.closest("[data-sheet-grip]") || target.closest(INTERACTIVE))) return;
      const box = panel.getBoundingClientRect();
      const keyboard = parseFloat(dialog.style.getPropertyValue("--keyboard-inset")) || 0;
      if (panel.dataset.sheet !== "free" && box.bottom < dialog.getBoundingClientRect().bottom - keyboard - 2) return;
      for (let node: Element | null = target; node && node !== dialog; node = node.parentElement) {
        if (node.scrollTop > 0) return;
      }
      drag = {
        panel, backdrop: dialog.querySelector<HTMLElement>("[data-sheet-backdrop]"), height: box.height,
        startX: x, startY: y, active: false, offset: 0, samples: [],
      };
    };

    const move = (x: number, y: number, event: Event) => {
      if (!drag) return;
      if (!drag.active) {
        const dx = Math.abs(x - drag.startX);
        const dy = y - drag.startY;
        if (Math.max(dx, Math.abs(dy)) < 4) return;
        if (dy <= dx) { drag = null; return; }
        drag.active = true;
        // Browsers hold back the first few pixels of a touch, so the drag counts from here and never jumps.
        drag.startY = y;
        drag.panel.dataset.dragging = "";
        drag.fade = drag.backdrop?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1000, fill: "both" });
        drag.fade?.pause();
      }
      if (event.cancelable) event.preventDefault();
      drag.offset = Math.max(0, y - drag.startY);
      // The touch's own time, not the time it was handled: a busy page must not turn a flick into a slow drag.
      drag.samples.push({ y, t: event.timeStamp });
      drag.panel.style.translate = `0 ${drag.offset}px`;
      if (drag.fade) drag.fade.currentTime = Math.min(1, drag.offset / drag.height) * 1000;
    };

    const springBack = (panel: HTMLElement, backdrop: HTMLElement | null, offset: number, opacity: number) => {
      const timing = { duration: isReduced() ? 0 : 320, easing: EASE_DRAWER };
      panel.style.translate = "";
      panel.animate([{ translate: `0 ${offset}px` }, { translate: "0 0" }], timing);
      backdrop?.animate([{ opacity }, { opacity: 1 }], timing);
    };

    const end = (cancelled: boolean, now = 0) => {
      const done = drag;
      drag = null;
      if (!done?.active) return;
      const { panel, backdrop, offset, height, samples, fade } = done;
      delete panel.dataset.dragging;
      const opacity = 1 - Math.min(1, offset / height);
      fade?.cancel();
      const velocity = releaseVelocity(samples, now);
      if (cancelled || !sheetDismisses({ offset, velocity, height })) {
        springBack(panel, backdrop, offset, opacity);
        return;
      }
      // The panel stays where the finger left it, and its own exit animation carries it the rest of the way.
      const gone = backdrop?.animate([{ opacity }, { opacity: 0 }], { duration: 200, fill: "forwards" });
      close.current();
      // The owner may refuse to close (a form still sending), or reopen mid-exit: bring the sheet back.
      recover = window.setTimeout(() => {
        if (!panel.isConnected) return;
        gone?.cancel();
        springBack(panel, backdrop, offset, 0);
      }, 600);
    };

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length > 1) return end(true);
      const touch = event.touches[0];
      begin(event.target, touch.clientX, touch.clientY, false);
    };
    const onTouchMove = (event: TouchEvent) => move(event.touches[0].clientX, event.touches[0].clientY, event);
    const onTouchEnd = (event: TouchEvent) => end(false, event.timeStamp);
    const onTouchCancel = () => end(true);

    const onPointerMove = (event: PointerEvent) => move(event.clientX, event.clientY, event);
    const stopMouse = () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
    const onPointerUp = (event: PointerEvent) => { stopMouse(); end(false, event.timeStamp); };
    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      begin(event.target, event.clientX, event.clientY, true);
      if (!drag) return;
      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp);
    };

    dialog.addEventListener("touchstart", onTouchStart, { passive: true });
    // Not passive: a claimed drag has to stop the browser from scrolling or refreshing the page.
    dialog.addEventListener("touchmove", onTouchMove, { passive: false });
    dialog.addEventListener("touchend", onTouchEnd);
    dialog.addEventListener("touchcancel", onTouchCancel);
    dialog.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.clearTimeout(recover);
      stopMouse();
      dialog.removeEventListener("touchstart", onTouchStart);
      dialog.removeEventListener("touchmove", onTouchMove);
      dialog.removeEventListener("touchend", onTouchEnd);
      dialog.removeEventListener("touchcancel", onTouchCancel);
      dialog.removeEventListener("pointerdown", onPointerDown);
    };
  }, [dialogRef]);
}
