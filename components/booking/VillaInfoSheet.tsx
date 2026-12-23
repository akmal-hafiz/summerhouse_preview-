"use client";

import { useId, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { FiX } from "react-icons/fi";
import ModalLayer from "@/components/common/ModalLayer";
import { useSheetMotion } from "@/hooks/useSheetMotion";

type VillaInfoSheetProps = {
  kind: "amenities" | "photos";
  title: string;
  onClose: () => void;
  children: ReactNode;
};

/** The villa page's long lists (all amenities, all photos). Mount it inside AnimatePresence so it plays its exit. */
export default function VillaInfoSheet({ kind, title, onClose, children }: VillaInfoSheetProps) {
  const sheet = useSheetMotion();
  const titleId = useId();
  return createPortal(
    <ModalLayer lockScroll onClose={onClose} aria-labelledby={titleId}>
      <div className="villa-modal">
        <motion.div className="villa-modal__backdrop" data-sheet-backdrop aria-hidden="true" {...sheet.backdrop} onClick={onClose} />
        <motion.div className={`villa-modal__panel villa-modal__panel--${kind}`} data-sheet {...sheet.panel}>
          <div className="villa-modal__header" data-sheet-grip>
            <span className="sheet-handle" aria-hidden="true" />
            <h2 id={titleId}>{title}</h2>
            <button type="button" onClick={onClose} aria-label={`Close ${kind}`}>
              <FiX aria-hidden="true" />
            </button>
          </div>
          <div className="villa-modal__body">{children}</div>
        </motion.div>
      </div>
    </ModalLayer>,
    document.body,
  );
}
