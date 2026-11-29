"use client";

import Link from "next/link";
import { useAuthModal } from "@/components/providers/AuthModalProvider";
import StayRow from "./StayRow";
import { PhoneStayHero } from "./PhoneDashboardUI";
import { useMemberStays } from "./useMemberStays";
import { baliToday, groupStays, type MemberStay } from "./dashboardFormat";

function StayGroup({
  title,
  stays,
  today,
  promoteHero = false,
  muted = false,
}: {
  title: string;
  stays: MemberStay[];
  today?: string;
  promoteHero?: boolean;
  muted?: boolean;
}) {
  if (stays.length === 0) return null;
  const hero = promoteHero && today ? stays[0] : null;
  const rest = hero ? stays.slice(1) : stays;

  return (
    <section className={`dash-stay-group${muted ? " dash-stay-group--canceled" : ""}`} aria-label={title}>
      <h2>{title}</h2>
      {hero && today ? (
        <>
          <div className="dash-desktop-only dash-stay-list">
            {stays.map((stay) => <StayRow key={stay.bookingId} stay={stay} />)}
          </div>
          <div className="dash-phone-only dash-phone-upcoming-stack">
            <PhoneStayHero stay={hero} today={today} heading="h3" />
            {rest.length > 0 ? (
              <div className="dash-stay-list">
                {rest.map((stay) => <StayRow key={stay.bookingId} stay={stay} />)}
              </div>
            ) : null}
          </div>
        </>
      ) : (
        <div className="dash-stay-list">{stays.map((stay) => <StayRow key={stay.bookingId} stay={stay} />)}</div>
      )}
    </section>
  );
}

export default function DashboardStays() {
  const { openAuth } = useAuthModal();
  const { state, data, reload } = useMemberStays();

  const today = baliToday();
  const stays = data?.stays || [];
  const { upcoming, past, canceled } = groupStays(stays, today);

  return (
    <>
      <header className="dash-page-intro dash-page-intro--inner">
        <Link href="/dashboard" className="dash-back-link">Account overview</Link>
        <h1>My stays</h1>
        <p>Your stays with Summerhouses, past and upcoming.</p>
      </header>

      {state === "loading" && <div className="dash-inline-state" role="status">Checking your stays...</div>}
      {state === "error" && (
        <div className="dash-inline-state dash-inline-state--alert" role="alert">
          <p>We could not load your stays. Your bookings are not affected.</p>
          <button type="button" onClick={reload}>Try again</button>
        </div>
      )}
      {(state === "notReady" || state === "off") && (
        <div className="dash-empty-state dash-empty-state--wide">
          <p className="dash-empty-state-title">Your stays will appear here soon.</p>
          <Link href="/dashboard">Back to account overview</Link>
        </div>
      )}
      {state === "expired" && (
        <div className="dash-inline-state dash-inline-state--alert" role="alert">
          <p>Your session has ended. Sign in again to view your stays.</p>
          <button type="button" onClick={() => openAuth("login")}>Sign in</button>
        </div>
      )}
      {state === "ready" && data?.emailVerificationRequired && (
        <div className="dash-empty-state dash-empty-state--wide">
          <p className="dash-empty-state-title">Verify your email to see your stays.</p>
          <p>We show bookings only to the person who made them.</p>
          <Link href="/dashboard/settings">Go to account settings</Link>
        </div>
      )}
      {state === "ready" && !data?.emailVerificationRequired && stays.length === 0 && (
        <div className="dash-empty-state dash-empty-state--wide">
          <p className="dash-empty-state-title">No stays yet.</p>
          <p>Book directly on our website and your stay will show up here.</p>
          <Link href="/villas">Explore villas</Link>
        </div>
      )}
      {state === "ready" && !data?.emailVerificationRequired && stays.length > 0 && (
        <div className="dash-stay-groups">
          <StayGroup title="Upcoming" stays={upcoming} today={today} promoteHero />
          <StayGroup title="Past" stays={past} />
          <StayGroup title="Canceled" stays={canceled} muted />
        </div>
      )}
    </>
  );
}
