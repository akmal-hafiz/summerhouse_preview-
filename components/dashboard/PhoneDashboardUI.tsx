"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FiHeart, FiX } from "react-icons/fi";
import ModalLayer from "@/components/common/ModalLayer";
import { useMotionSettings } from "@/components/providers/MotionPreferenceProvider";
import { COPY_FAILED } from "./copyCode";
import type { CopyState } from "./OfferRow";
import {
  couponEndLabel,
  stayCountdownLabel,
  stayShortDateRange,
  type MemberCoupon,
  type MemberStay,
} from "./dashboardFormat";

const DRAWER_EASE: [number, number, number, number] = [0.32, 0.72, 0, 1];
const FALLBACK_STAY_PHOTO = "/homepage_villa/curated-6-exterior.webp";

/** Reusable phone bottom sheet built on native ModalLayer (Esc, focus trap, focus return, scroll lock). */
export function PhoneBottomSheet({
  open,
  onClose,
  title,
  titleId,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  titleId: string;
  children: ReactNode;
}) {
  const { reduced } = useMotionSettings();

  return (
    <AnimatePresence>
      {open ? (
        <ModalLayer key={titleId} lockScroll onClose={onClose} aria-labelledby={titleId}>
          <motion.div
            className="dash-sheet-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: reduced ? 0.14 : 0.2 } }}
            exit={{ opacity: 0, transition: { duration: 0.16 } }}
            onClick={(event) => {
              if (event.target === event.currentTarget) onClose();
            }}
          >
            <motion.div
              className="dash-sheet-panel"
              initial={reduced ? { opacity: 0 } : { y: "100%" }}
              animate={
                reduced
                  ? { opacity: 1, transition: { duration: 0.16 } }
                  : { y: 0, transition: { duration: 0.32, ease: DRAWER_EASE } }
              }
              exit={
                reduced
                  ? { opacity: 0, transition: { duration: 0.12 } }
                  : { y: "100%", transition: { duration: 0.2, ease: DRAWER_EASE } }
              }
            >
              <span className="dash-sheet-handle" aria-hidden="true" />
              <div className="dash-sheet-head">
                <h2 id={titleId} className="dash-sheet-title">{title}</h2>
                <button
                  type="button"
                  className="dash-sheet-close"
                  onClick={onClose}
                  aria-label="Close"
                >
                  <FiX aria-hidden="true" />
                </button>
              </div>
              <div className="dash-sheet-body">{children}</div>
            </motion.div>
          </motion.div>
        </ModalLayer>
      ) : null}
    </AnimatePresence>
  );
}

/** Tactile de-slopped coupon ticket for phones: unified white card, restrained moss expiry, monospace code + Copy + charcoal Use code pill. */
export function PhoneOfferTicket({
  coupon,
  copy,
  copyState,
  heading: Heading = "h2",
  onOpenTerms,
}: {
  coupon: MemberCoupon;
  copy: (code: string, codeNode: HTMLElement | null) => void;
  copyState: CopyState;
  heading?: "h2" | "h3";
  onOpenTerms?: (coupon: MemberCoupon) => void;
}) {
  const ends = coupon.expiresAt ? couponEndLabel(coupon.expiresAt) : null;
  const state = copyState?.code === coupon.code ? copyState.result : null;
  const label = state === "copied" ? "Copied" : "Copy";

  return (
    <article className="dash-phone-ticket">
      <div className="dash-phone-ticket-top">
        <div className="dash-phone-ticket-head">
          <Heading className="dash-phone-ticket-title">{coupon.title}</Heading>
          {ends ? <span className="dash-phone-ticket-ends">Ends {ends}</span> : null}
        </div>
        {coupon.description ? <p className="dash-phone-ticket-desc">{coupon.description}</p> : null}
        {coupon.terms && onOpenTerms ? (
          <button
            type="button"
            className="dash-phone-ticket-terms"
            onClick={() => onOpenTerms(coupon)}
          >
            View terms
          </button>
        ) : null}
      </div>

      <div className="dash-phone-ticket-tear" aria-hidden="true" />

      <div className="dash-phone-ticket-actions">
        <span className="dash-phone-ticket-code" data-copied={state === "copied" ? "true" : undefined}>
          <code>{coupon.code}</code>
          <button
            type="button"
            onClick={(event) => copy(coupon.code, event.currentTarget.parentElement?.querySelector("code") ?? null)}
            aria-label={`${label} code ${coupon.code}`}
          >
            {label}
          </button>
        </span>
        <Link
          href={`/villas?promo=${encodeURIComponent(coupon.code)}`}
          className="dash-pill-primary"
          aria-label={`Use code ${coupon.code}`}
        >
          Use code
        </Link>
      </div>
      {state === "failed" ? <p className="dash-phone-ticket-error">{COPY_FAILED}</p> : null}
    </article>
  );
}

/** Photo-first upcoming stay hero card with dot-free porcelain countdown pill and unified on-photo porcelain CTA. */
export function PhoneStayHero({
  stay,
  today,
  heading: Heading = "h3",
}: {
  stay: MemberStay;
  today: string;
  heading?: "h2" | "h3";
}) {
  const name = stay.villaName || "Villa no longer in the current collection";
  const countdown = stayCountdownLabel(stay, today);
  const dates = stayShortDateRange(stay.arrival, stay.departure);

  return (
    <article className="dash-phone-stay-hero">
      <img
        src={stay.villaImage || FALLBACK_STAY_PHOTO}
        alt=""
        loading="lazy"
      />
      <div className="dash-phone-stay-hero-scrim" aria-hidden="true" />
      <div className="dash-phone-stay-hero-inner">
        <div className="dash-phone-stay-hero-top">
          {countdown ? <span className="dash-phone-stay-countdown">{countdown}</span> : null}
        </div>
        <div className="dash-phone-stay-hero-foot">
          <div className="dash-phone-stay-hero-copy">
            <Heading className="dash-phone-stay-name">{name}</Heading>
            <p className="dash-phone-stay-meta">{dates} · {stay.status}</p>
          </div>
          {stay.villaName ? (
            <Link href={`/villas/${stay.propertyId}`} className="dash-pill-photo">
              View villa
            </Link>
          ) : null}
        </div>
      </div>
    </article>
  );
}

/** Responsive photo collage cover supporting 0, 1, 2, 3, or 4 (2x2) photos cleanly. */
export function PhoneCollageCover({
  photos,
  square = false,
  compact = false,
}: {
  photos: string[];
  square?: boolean;
  compact?: boolean;
}) {
  const shown = photos.slice(0, 4);
  const className = [
    "dash-phone-collage",
    square ? "dash-phone-collage--square" : "",
    compact ? "dash-phone-collage--compact" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span className={className} data-photos={shown.length} aria-hidden="true">
      {shown.length === 0 ? (
        <FiHeart className="dash-phone-collage-empty" />
      ) : (
        shown.map((src) => (
          <span key={src} className="dash-phone-collage-tile">
            <img src={src} alt="" loading="lazy" decoding="async" />
          </span>
        ))
      )}
    </span>
  );
}
