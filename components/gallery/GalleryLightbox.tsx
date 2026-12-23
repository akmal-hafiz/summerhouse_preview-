"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import ModalLayer from "@/components/common/ModalLayer";
import { useScrollLock } from "@/hooks/useScrollLock";
import type { GalleryEntry } from "./useGalleryEntries";
import styles from "./GalleryPage.module.css";

type GalleryLightboxProps = {
  /** The list the open entry belongs to — enables prev/next inside the viewer. */
  entries: GalleryEntry[];
  index: number | null;
  onClose: () => void;
  onNavigate: (index: number) => void;
  /** Element to restore focus to when the viewer closes. */
  returnFocusRef: React.MutableRefObject<HTMLElement | null>;
};

export default function GalleryLightbox({ index, ...viewer }: GalleryLightboxProps) {
  return (
    <AnimatePresence>
      {index !== null && viewer.entries[index] ? <GalleryViewer key="viewer" index={index} {...viewer} /> : null}
    </AnimatePresence>
  );
}

function GalleryViewer({
  entries,
  index,
  onClose,
  onNavigate,
  returnFocusRef,
}: GalleryLightboxProps & { index: number }) {
  const entry = entries[index];
  const closeRef = useRef<HTMLButtonElement>(null);
  const [failedMediaId, setFailedMediaId] = useState<string | null>(null);

  useScrollLock(true);

  const handleClose = useCallback(() => {
    onClose();
    returnFocusRef.current?.focus();
    returnFocusRef.current = null;
  }, [onClose, returnFocusRef]);

  useEffect(() => {
    setFailedMediaId(null);
    closeRef.current?.focus();

    // Esc, Tab containment and the first focus on open belong to ModalLayer; arrows step through the list.
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft" && index > 0) onNavigate(index - 1);
      if (event.key === "ArrowRight" && index < entries.length - 1) onNavigate(index + 1);
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, entries.length, onNavigate]);

  const houseTag = entry.houseName
    ? [entry.houseName, entry.houseLocation].filter(Boolean).join(" · ")
    : "Summerhouse Bali";

  return createPortal(
    <ModalLayer onClose={handleClose} aria-label={entry.title}>
      <motion.div
        className={styles.lightboxRoot}
        onClick={handleClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { duration: 0.18 } }}
        exit={{ opacity: 0, transition: { duration: 0.16 } }}
      >
        <button ref={closeRef} type="button" className={styles.lightboxClose} aria-label="Close" onClick={handleClose}>
          &#10005;
        </button>
  
        {index > 0 && (
          <button
            type="button"
            className={`${styles.lightboxNav} ${styles.lightboxNavPrev}`}
            aria-label="Previous"
            onClick={(e) => {
              e.stopPropagation();
              onNavigate(index - 1);
            }}
          >
            ←
          </button>
        )}
        {index < entries.length - 1 && (
          <button
            type="button"
            className={`${styles.lightboxNav} ${styles.lightboxNavNext}`}
            aria-label="Next"
            onClick={(e) => {
              e.stopPropagation();
              onNavigate(index + 1);
            }}
          >
            →
          </button>
        )}
  
        <div className={styles.lightboxStage} data-sheet="free" onClick={(e) => e.stopPropagation()}>
          <div
            className={styles.lightboxMedia}
            data-video={entry.isVideo ? "true" : "false"}
            data-fallback={failedMediaId === entry.id ? "true" : "false"}
          >
            {failedMediaId === entry.id ? (
              <div className={styles.lightboxFallback} role="status">
                <span>Image unavailable</span>
                <strong>{entry.title}</strong>
                <p>The gallery details are still available below.</p>
              </div>
            ) : entry.isVideo && entry.videoUrl ? (
              <video
                key={entry.id}
                className={styles.lightboxVideo}
                src={entry.videoUrl}
                poster={entry.mediaSrc}
                onError={() => setFailedMediaId(entry.id)}
                controls
                autoPlay
                muted
                playsInline
              />
            ) : (
              <img
                key={entry.id}
                src={entry.mediaSrc}
                alt={entry.alt}
                className={styles.lightboxImage}
                onError={() => setFailedMediaId(entry.id)}
              />
            )}
          </div>
          <div className={styles.lightboxInfo}>
            <p className={styles.lightboxTag}>{houseTag}</p>
            <h2 className={styles.lightboxTitle}>{entry.title}</h2>
            <p className={styles.lightboxStory}>{entry.story}</p>
            <p className={styles.lightboxMeta}>
              {entry.meta} · {index + 1} of {entries.length}
            </p>
            <div className={styles.lightboxActions}>
              {entry.propertyId ? (
                <Link href={`/villas/${entry.propertyId}`} className={styles.lightboxCta}>
                  Stay at {entry.houseName ?? "this house"}
                </Link>
              ) : (
                <Link href="/villas" className={styles.lightboxCta}>
                  Explore our houses
                </Link>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </ModalLayer>,
    document.body,
  );
}
