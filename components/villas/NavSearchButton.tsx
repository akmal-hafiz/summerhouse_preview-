"use client";

import { useEffect, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { FiSearch } from "react-icons/fi";
import styles from "./NavSearchButton.module.css";

type NavSearchButtonProps = {
  /** The search bar on the page; the button exists only while this is above the screen. */
  watch: RefObject<HTMLElement | null>;
  expanded: boolean;
  onOpen: () => void;
  activeCount: number;
};

/** Phones: once the search bar has scrolled away, one button in the navbar keeps search and filters a tap away. */
export default function NavSearchButton({ watch, expanded, onOpen, activeCount }: NavSearchButtonProps) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const bar = watch.current;
    if (!bar) return;
    // Also reports once on mount, so a page restored far down the list starts with the button in place.
    const observer = new IntersectionObserver((entries) => {
      // The newest report wins: a restored scroll can queue two at once.
      const entry = entries[entries.length - 1];
      setSlot(document.getElementById("nav-page-action"));
      setVisible(!entry.isIntersecting && entry.boundingClientRect.bottom <= 0);
    });
    observer.observe(bar);
    return () => observer.disconnect();
  }, [watch]);

  if (!slot) return null;
  const label = activeCount === 0
    ? "Search and filter villas"
    : `Search and filter villas, ${activeCount} active ${activeCount === 1 ? "filter" : "filters"}`;
  return createPortal(
    <AnimatePresence>
      {visible ? (
        <motion.button
          key="nav-search"
          type="button"
          className={`global-icon-button ${styles.button}`}
          aria-label={label}
          aria-haspopup="dialog"
          aria-expanded={expanded}
          onClick={onOpen}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <FiSearch aria-hidden="true" />
          {activeCount > 0 ? <span className="global-icon-button__badge" aria-hidden="true">{activeCount}</span> : null}
        </motion.button>
      ) : null}
    </AnimatePresence>,
    slot,
  );
}
