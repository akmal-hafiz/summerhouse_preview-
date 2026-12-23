/// <reference types="react/canary" />
import "./page-transition.css";
import { ViewTransition, type ReactNode } from "react";

/**
 * Fades one page into the next. Use it in a `template.tsx`, which Next remounts when the page under it changes; the
 * header keeps its own `view-transition-name`, so it stays still. Browsers without View Transitions just switch.
 */
export default function PageTransition({ children }: { children: ReactNode }) {
  return <ViewTransition enter="page" exit="page" default="none">{children}</ViewTransition>;
}
