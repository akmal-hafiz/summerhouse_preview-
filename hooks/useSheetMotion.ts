"use client";

import { useState } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

/** From this size an overlay is a centred dialog; below it, a bottom sheet. The sheets' CSS uses the same query. */
const SHEET_MODAL_QUERY = "(min-width: 768px) and (min-height: 600px)";
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const EASE_DRAWER = [0.32, 0.72, 0, 1] as const;

const fade = (enter: number, exit: number) => ({
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: enter } },
  exit: { opacity: 0, transition: { duration: exit } },
});

/** One entrance and exit for every sheet. Read once on mount: overlays mount in the browser, after a tap. */
export function useSheetMotion() {
  const reduce = usePrefersReducedMotion();
  const [modal] = useState(() => typeof window === "undefined" || window.matchMedia(SHEET_MODAL_QUERY).matches);
  const panel = reduce
    ? fade(0.16, 0.12)
    : modal
      ? {
        initial: { opacity: 0, transform: "translateY(12px) scale(0.98)" },
        animate: { opacity: 1, transform: "translateY(0px) scale(1)", transition: { duration: 0.26, ease: EASE_OUT } },
        exit: { opacity: 0, transform: "translateY(6px) scale(0.985)", transition: { duration: 0.16, ease: EASE_OUT } },
      }
      : {
        initial: { transform: "translateY(100%)" },
        animate: { transform: "translateY(0%)", transition: { duration: 0.36, ease: EASE_DRAWER } },
        exit: { transform: "translateY(100%)", transition: { duration: 0.22, ease: EASE_OUT } },
      };
  return { modal, reduce, panel, backdrop: fade(0.2, 0.18) };
}
