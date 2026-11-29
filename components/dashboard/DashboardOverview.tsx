"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { FiArrowRight } from "react-icons/fi";
import { sessionFetch } from "@/lib/auth-client";
import type { VillaSearchResult } from "@/lib/lodgify";
import { useAuth } from "@/components/providers/AuthProvider";
import { WISHLIST_COPY } from "@/lib/notifications/guest-messages";
import WishlistCard from "@/components/villas/WishlistCard";
import { collageCoverPhotos, coverPhotos, listVillaIds } from "@/components/villas/wishlistCards";
import { useDashboardWishlist } from "./useDashboardWishlist";
import DashboardRecentSearches from "./DashboardRecentSearches";
import { PhoneAccountHeader } from "./DashboardPhoneBlocks";
import { ExploreBanner, MemberOfferSection, StaysEntry } from "./OverviewBlocks";
import { PhoneCollageCover } from "./PhoneDashboardUI";
import type { MemberCoupon } from "./dashboardFormat";

type Props = {
  villas: VillaSearchResult[];
  catalogStatus: "ready" | "unavailable";
};

/** The member's coupons; `settled` turns true once the fetch resolves, fails or comes back empty. */
function useMemberCoupons(): { coupons: MemberCoupon[]; settled: boolean } {
  const [coupons, setCoupons] = useState<MemberCoupon[]>([]);
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const read = async <T,>(path: string): Promise<T | null> => {
      try {
        const response = await sessionFetch(path, { signal: controller.signal });
        return response.ok ? await response.json() as T : null;
      } catch { return null; }
    };
    void read<{ coupons?: MemberCoupon[] }>("coupons").then((payload) => {
      if (controller.signal.aborted) return;
      if (Array.isArray(payload?.coupons)) setCoupons(payload.coupons);
      setSettled(true);
    });
    return () => controller.abort();
  }, []);

  return { coupons, settled };
}

export default function DashboardOverview({ villas, catalogStatus }: Props) {
  const { user } = useAuth();
  const { lists, status, retry } = useDashboardWishlist();
  const firstName = user?.name.trim().split(/\s+/)[0] || "Guest";
  const { coupons, settled } = useMemberCoupons();
  const villaNames = useMemo(() => new Map(villas.map((villa) => [String(villa.id), villa.name])), [villas]);

  return (
    <>
      <header className="dash-page-intro">
        <PhoneAccountHeader name={user?.name || "Guest"} email={user?.email || ""} avatarUrl={user?.avatarUrl} />
        <div className="dash-desktop-only">
          <h1>Welcome back, {firstName}</h1>
          <p>Your saved villas, ready whenever you are.</p>
        </div>
      </header>

      <ExploreBanner />

      <div className="dash-overview-pair">
        {settled ? <MemberOfferSection coupons={coupons} /> : <div className="dash-offer-placeholder" aria-hidden="true" />}
        <StaysEntry />
      </div>

      <section className="dash-saved-section" aria-labelledby="dash-saved-title">
        <div className="dash-section-head">
          <div>
            <h2 id="dash-saved-title">Saved villas</h2>
            <p>Homes you would like to return to.</p>
          </div>
          {status === "ready" && lists.length > 0 && (
            <Link href="/dashboard/saved">View all <FiArrowRight aria-hidden="true" /></Link>
          )}
        </div>

        {status === "loading" ? (
          <div className="dash-inline-state" role="status">Loading your saved villas...</div>
        ) : status === "error" ? (
          <div className="dash-inline-state dash-inline-state--alert" role="alert">
            <p>We could not load your saved villas. Your shortlist has not been changed.</p>
            <button type="button" onClick={retry}>Try again</button>
          </div>
        ) : lists.length === 0 ? (
          <div className="dash-empty-state">
            <p className="dash-empty-state-title">No wishlists yet.</p>
            <p>Tap the heart on a villa to save it. Your wishlists will appear here.</p>
            <Link href="/villas">Explore villas <FiArrowRight aria-hidden="true" /></Link>
          </div>
        ) : (
          <>
            {catalogStatus === "unavailable" ? (
              <p className="dash-collection-note dash-collection-note--above" role="status">Villa photos are temporarily unavailable. Your wishlists are safe.</p>
            ) : null}
            {/* Desktop keeps the three-column compact WishlistCard grid untouched. */}
            <div className="dash-desktop-only dash-villa-grid dash-wishlist-grid">
              {lists.slice(0, 3).map((list) => (
                <WishlistCard
                  key={list.id}
                  list={list}
                  photos={coverPhotos(listVillaIds(list), villas)}
                  href={`/saved-villas?list=${list.id}`}
                  compact
                  headingLevel="h3"
                />
              ))}
            </div>
            {/* Phones show a horizontal peek scroll-snap carousel with 2x2 villa photo collages. */}
            <div className="dash-phone-only dash-phone-wishlist-carousel">
              {lists.slice(0, 6).map((list) => (
                <article key={list.id} className="dash-phone-wishlist-card">
                  <Link href={`/saved-villas?list=${list.id}`} className="dash-phone-wishlist-link">
                    <PhoneCollageCover photos={collageCoverPhotos(listVillaIds(list), villas, 4)} />
                    <h3 className="dash-phone-wishlist-name">{list.name}</h3>
                    <span className="dash-phone-wishlist-meta">{WISHLIST_COPY.villaCount(list.count)}</span>
                  </Link>
                </article>
              ))}
            </div>
          </>
        )}

      </section>

      <DashboardRecentSearches villaNames={villaNames} />
    </>
  );
}
