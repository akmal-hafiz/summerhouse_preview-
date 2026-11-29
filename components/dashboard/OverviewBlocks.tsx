"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FiArrowRight, FiChevronRight } from "react-icons/fi";
import type { CopyState } from "./OfferRow";
import { PhoneOfferTicket, PhoneStayHero } from "./PhoneDashboardUI";
import { StaysIllustration } from "./SpotIllustrations";
import { COPY_FAILED, copyCode } from "./copyCode";
import { BOOKING_HISTORY_ENABLED, useMemberStays } from "./useMemberStays";
import { baliToday, groupStays, sortCoupons, staysEntryLine, type MemberCoupon } from "./dashboardFormat";

/** Featured Member Offer ticket (soonest-ending active coupon). Renders nothing without coupons. */
export function MemberOfferSection({ coupons }: { coupons: MemberCoupon[] }) {
  const [copyState, setCopyState] = useState<CopyState>(null);
  const [announcement, setAnnouncement] = useState("");
  const resetTimer = useRef<number | undefined>(undefined);
  const announceTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => {
      window.clearTimeout(resetTimer.current);
      window.clearTimeout(announceTimer.current);
    };
  }, []);

  const announce = (message: string) => {
    window.clearTimeout(announceTimer.current);
    setAnnouncement("");
    announceTimer.current = window.setTimeout(() => setAnnouncement(message), 50);
  };

  const copy = async (code: string, codeNode: HTMLElement | null) => {
    window.clearTimeout(resetTimer.current);
    if (await copyCode(code, codeNode)) {
      setCopyState({ code, result: "copied" });
      announce("Code copied.");
      resetTimer.current = window.setTimeout(() => {
        setCopyState(null);
        setAnnouncement("");
      }, 2400);
    } else {
      setCopyState({ code, result: "failed" });
      announce(COPY_FAILED);
    }
  };

  const featuredCoupon = sortCoupons(coupons)[0] ?? null;

  if (!featuredCoupon) return null;

  return (
    <section className="dash-offer-section" aria-labelledby="dash-offer-title">
      <p className="dash-visually-hidden" aria-live="polite">{announcement}</p>
      <div className="dash-section-head">
        <h2 id="dash-offer-title">Member offer</h2>
        <Link href="/dashboard/coupons">
          {coupons.length > 1 ? `All ${coupons.length} offers` : "View all"} <FiArrowRight aria-hidden="true" />
        </Link>
      </div>
      <PhoneOfferTicket
        coupon={featuredCoupon}
        copy={(code, node) => void copy(code, node)}
        copyState={copyState}
        heading="h3"
      />
    </section>
  );
}

function StaysEntryBody({ line }: { line: string }) {
  return (
    <>
      <StaysIllustration />
      <div className="dash-stays-entry-copy">
        <h2>Your stays</h2>
        <p>{line}</p>
      </div>
    </>
  );
}

/** One stays entry: the next-stay hero when a stay is coming, otherwise one card (a link only when it has no button). */
export function StaysEntry() {
  const { state, data, reload } = useMemberStays();
  if (!BOOKING_HISTORY_ENABLED || state === "off" || state === "notReady" || state === "expired") return null;

  if (state === "loading") {
    return (
      <article className="dash-stays-entry" aria-busy="true">
        <StaysEntryBody line="Checking stays..." />
      </article>
    );
  }
  if (state === "error" || !data) {
    return (
      <article className="dash-stays-entry is-error" role="alert">
        <StaysEntryBody line="We could not load your stays." />
        <button type="button" onClick={reload}>Try again</button>
      </article>
    );
  }

  const today = baliToday();
  const groups = data.emailVerificationRequired ? null : groupStays(data.stays, today);
  const next = groups?.upcoming[0] ?? null;
  if (next) {
    return (
      <section className="dash-stays-next" aria-labelledby="dash-stays-title">
        <div className="dash-section-head">
          <h2 id="dash-stays-title">Your next stay</h2>
          <Link href="/dashboard/stays">View all <FiArrowRight aria-hidden="true" /></Link>
        </div>
        <PhoneStayHero stay={next} today={today} heading="h3" />
      </section>
    );
  }

  return (
    <Link href="/dashboard/stays" className="dash-stays-entry-link">
      <article className="dash-stays-entry">
        <StaysEntryBody line={groups ? staysEntryLine(groups) : "Verify email"} />
        <FiChevronRight className="dash-stays-entry-chevron" aria-hidden="true" />
      </article>
    </Link>
  );
}

/** Editorial villa photo discovery banner, shared by phone and desktop. */
export function ExploreBanner() {
  return (
    <section className="dash-explore" aria-label="Discover Summerhouses villas">
      <img src="/homepage_villa/curated-1-main.webp" alt="A quiet villa lounge beside a pool" fetchPriority="high" />
      <div className="dash-explore-scrim" aria-hidden="true" />
      <div className="dash-explore-content">
        <p>EXPLORE BALI</p>
        <h2>Find a place<br />to call your own.</h2>
        <Link href="/villas" className="dash-pill-photo">
          Explore villas <FiArrowRight aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
