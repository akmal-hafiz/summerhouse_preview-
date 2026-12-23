"use client";

import Image from "next/image";
import { useState, useCallback, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import ModalLayer from "@/components/common/ModalLayer";
import VillaInfoSheet from "@/components/booking/VillaInfoSheet";

type VillaPhoto = {
  url: string;
  caption?: string;
};

type VillaPhotoGalleryProps = {
  villaName: string;
  photos: VillaPhoto[];
};

const getPhotoKey = (photo: VillaPhoto, index: number, scope: string) => {
  const source = `${photo.url || "missing-url"}-${photo.caption || "uncaptioned"}`;
  return `${scope}-${index}-${source}`;
};

/** Lodgify fills empty captions with the villa's own name, which the title already shows. */
const ownCaption = (photo: { caption?: string }, villaName: string) =>
  Boolean(photo.caption) && photo.caption!.trim().toLowerCase() !== villaName.trim().toLowerCase();

export default function VillaPhotoGallery({ villaName, photos }: VillaPhotoGalleryProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const heroPhotos = photos.slice(0, 5);
  const mainPhoto = heroPhotos[0];
  const sidePhotos = heroPhotos.slice(1);

  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  const openLightbox = useCallback((index: number) => {
    setLightboxIndex(index);
  }, []);

  const closeLightbox = useCallback(() => {
    setLightboxIndex(null);
  }, []);

  // A slanted swipe down closes the viewer first; the sideways part must not open it again.
  const goPrev = useCallback(() => {
    setLightboxIndex((prev) => (prev === null ? null : prev > 0 ? prev - 1 : photos.length - 1));
  }, [photos.length]);

  const goNext = useCallback(() => {
    setLightboxIndex((prev) => (prev === null ? null : prev < photos.length - 1 ? prev + 1 : 0));
  }, [photos.length]);

  const resetTouch = useCallback(() => {
    touchStartX.current = null;
    touchEndX.current = null;
  }, []);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) {
      resetTouch();
      return;
    }
    touchStartX.current = e.touches[0].clientX;
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length !== 1 || touchStartX.current === null) {
      resetTouch();
      return;
    }
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null || touchEndX.current === null) return;
    const diffX = touchStartX.current - touchEndX.current;
    const threshold = 50; // swipe threshold in px
    if (diffX > threshold) {
      // swiped left -> next
      goNext();
    } else if (diffX < -threshold) {
      // swiped right -> prev
      goPrev();
    }
    resetTouch();
  };

  /* Arrow keys step through the lightbox. Esc belongs to each ModalLayer: the top one (the lightbox
     over the photo grid) closes first. */
  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "ArrowRight") goNext();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [lightboxIndex, goPrev, goNext]);

  return (
    <>
      <div className="villa-detail-photo-grid" data-count={heroPhotos.length}>
        {mainPhoto && (
          <figure className="is-main">
            <Image
              src={mainPhoto.url}
              alt={mainPhoto.caption || `${villaName} main image`}
              fill
              priority
              fetchPriority="high"
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="villa-detail-image"
            />
            <button
              type="button"
              className="villa-photo-grid__trigger"
              aria-label={`Open photo 1 of ${photos.length}`}
              onClick={() => openLightbox(0)}
            />
            {photos.length > 3 && (
              <button type="button" className="villa-photo-grid__show" onClick={() => setIsOpen(true)}>
                Show all {photos.length} photos
              </button>
            )}
          </figure>
        )}

        {sidePhotos.length > 0 && (
          <div className="villa-detail-photo-grid__side">
            {sidePhotos.map((photo, index) => (
              <figure
                key={getPhotoKey(photo, index + 1, "side-photo")}
                className={index >= 2 ? "is-desktop-extra" : undefined}
              >
                <Image
                  src={photo.url}
                  alt={photo.caption || `${villaName} image ${index + 2}`}
                  fill
                  sizes="(min-width: 1024px) 25vw, 50vw"
                  loading="eager"
                  className="villa-detail-image"
                />
                <button
                  type="button"
                  className="villa-photo-grid__trigger"
                  aria-label={`Open photo ${index + 2} of ${photos.length}`}
                  onClick={() => openLightbox(index + 1)}
                />
              </figure>
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {isOpen ? (
          <VillaInfoSheet key="photos" kind="photos" title={villaName} onClose={() => setIsOpen(false)}>
                <div className="villa-photo-modal__grid">
                  {photos.map((photo, index) => (
                    <figure key={getPhotoKey(photo, index, "modal-photo")}>
                      <button
                        type="button"
                        className="villa-photo-modal__thumb"
                        aria-label={`Open photo ${index + 1} of ${photos.length}`}
                        onClick={() => openLightbox(index)}
                      >
                        <Image
                          src={photo.url}
                          alt={photo.caption || `${villaName} image ${index + 1}`}
                          fill
                          sizes="(min-width: 900px) 45vw, 100vw"
                          className="villa-detail-image"
                        />
                      </button>
                      {ownCaption(photo, villaName) && <figcaption>{photo.caption}</figcaption>}
                    </figure>
                  ))}
                </div>
          </VillaInfoSheet>
        ) : null}
      </AnimatePresence>

      {/* Lightbox (portaled to body) */}
      {typeof document === "undefined" ? null : createPortal(
        <AnimatePresence>
        {lightboxIndex !== null ? <ModalLayer key="lightbox" lockScroll onClose={closeLightbox} aria-label="Photo detail">
          <motion.div
            className="villa-lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.18 } }}
            exit={{ opacity: 0, transition: { duration: 0.16 } }}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={resetTouch}
          >
            <div className="villa-lightbox__backdrop" data-sheet-backdrop onClick={closeLightbox} />
  
            <button type="button" className="villa-lightbox__close" onClick={closeLightbox} aria-label="Close">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
            </button>
  
            {photos.length > 1 && (
              <>
                <button type="button" className="villa-lightbox__nav villa-lightbox__nav--prev" onClick={goPrev} aria-label="Previous photo">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
                </button>
                <button type="button" className="villa-lightbox__nav villa-lightbox__nav--next" onClick={goNext} aria-label="Next photo">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6" /></svg>
                </button>
              </>
            )}
  
            <div className="villa-lightbox__stage" data-sheet="free">
              <Image
                src={photos[lightboxIndex].url}
                alt={photos[lightboxIndex].caption || `${villaName} image ${lightboxIndex + 1}`}
                fill
                sizes="95vw"
                className="villa-lightbox__image"
              />
            </div>
  
            <div className="villa-lightbox__info">
              {ownCaption(photos[lightboxIndex], villaName) && <p>{photos[lightboxIndex].caption}</p>}
              <span>{lightboxIndex + 1} / {photos.length}</span>
            </div>
          </motion.div>
        </ModalLayer> : null}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}
