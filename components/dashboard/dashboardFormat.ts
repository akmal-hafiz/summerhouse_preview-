import type { HistoryItem, MemberCoupon } from "@/lib/member-types";

// Display rules shared by the Coupons and Recent searches pages and the Overview lines.
// Values come from the member's own API responses; React escapes every string we return here.

export type { HistoryItem, MemberCoupon };

const BALI_TIME_ZONE = "Asia/Makassar";

function dayMonth(date: Date, timeZone?: string, withYear = false): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}), ...(timeZone ? { timeZone } : {}) }).format(date);
}

/** "30 Nov", or "30 Nov 2027" outside the current year. The end instant is exclusive, so the last day is the moment before it. */
export function couponEndLabel(expiresAt: string, now = new Date()): string | null {
  const end = Date.parse(expiresAt);
  if (Number.isNaN(end)) return null;
  const lastMoment = new Date(end - 1);
  const year = (date: Date) => new Intl.DateTimeFormat("en-GB", { year: "numeric", timeZone: BALI_TIME_ZONE }).format(date);
  return dayMonth(lastMoment, BALI_TIME_ZONE, year(lastMoment) !== year(now));
}

/** Soonest-ending first; offers without an end date last; then by name. */
export function sortCoupons(coupons: MemberCoupon[]): MemberCoupon[] {
  const endOf = (coupon: MemberCoupon) => {
    const time = coupon.expiresAt ? Date.parse(coupon.expiresAt) : Number.NaN;
    return Number.isNaN(time) ? Number.POSITIVE_INFINITY : time;
  };
  return [...coupons].sort((a, b) => endOf(a) - endOf(b) || a.title.localeCompare(b.title));
}

const utcDate = (value: string) => new Date(`${value}T00:00:00Z`);

/** "12 to 15 Dec", "28 Dec to 2 Jan", or null when the entry has no dates. */
export function stayDatesLabel(item: Pick<HistoryItem, "checkIn" | "checkOut">): string | null {
  if (!item.checkIn || !item.checkOut) return null;
  const start = utcDate(item.checkIn);
  const end = utcDate(item.checkOut);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  const sameMonth = start.getUTCFullYear() === end.getUTCFullYear() && start.getUTCMonth() === end.getUTCMonth();
  return sameMonth ? `${start.getUTCDate()} to ${dayMonth(end, "UTC")}` : `${dayMonth(start, "UTC")} to ${dayMonth(end, "UTC")}`;
}

export const guestsLabel = (guests: number) => `${guests} ${guests === 1 ? "guest" : "guests"}`;

/** The row title: "Canggu, 2 guests" for a search; the villa name for a view, or "Villa (no longer listed)" when the villa is not in the catalog. */
export function historyTitle(item: HistoryItem, villaNames: ReadonlyMap<string, string>): string {
  if (item.kind === "view") return (item.propertyId && villaNames.get(item.propertyId)) || "Villa (no longer listed)";
  const parts = [item.destination || "Any area"];
  if (item.guests !== undefined) parts.push(guestsLabel(item.guests));
  return parts.join(", ");
}

const isoToday = (now: Date) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

/** True when the recorded check-in is before today (local), so a repeat search cannot use those dates. */
export function stayDatesPassed(item: Pick<HistoryItem, "checkIn">, now = new Date()): boolean {
  return Boolean(item.checkIn && item.checkIn < isoToday(now));
}

/** The same /villas query VillaSearchForm builds. Dates that have already passed are left out so the search still runs. */
export function searchAgainHref(item: HistoryItem, now = new Date()): string {
  if (item.kind === "view") return item.propertyId ? `/villas/${encodeURIComponent(item.propertyId)}` : "/villas";
  const params = new URLSearchParams();
  if (item.destination) params.set("location", item.destination);
  if (item.checkIn && item.checkOut && !stayDatesPassed(item, now)) {
    params.set("checkIn", item.checkIn);
    params.set("checkOut", item.checkOut);
  }
  // History keeps one total guest count (adults plus children at search time). Searching again puts the whole party under
  // adults on purpose: the split is not stored, and the total is what decides which villas fit.
  params.set("adults", String(Math.min(40, Math.max(1, Math.floor(item.guests ?? 1)))));
  return `/villas?${params.toString()}`;
}

/** The second line of a recent-search row: the stay dates, or a plain fallback. */
export function historyDatesLine(item: HistoryItem, now = new Date()): string {
  if (stayDatesPassed(item, now)) return "Dates have passed";
  return stayDatesLabel(item) ?? (item.kind === "view" ? "Villa you viewed" : "Any dates");
}

// Overview summaries for stays, offers and saved villas.

export type MemberStay = {
  bookingId: string;
  propertyId: string;
  villaName: string | null;
  villaImage: string | null;
  arrival: string;
  departure: string;
  status: "Booked" | "Canceled";
  lastVerifiedAt: string;
};

export type StayGroups = { upcoming: MemberStay[]; past: MemberStay[]; canceled: MemberStay[] };

/** Today's date in Bali, "YYYY-MM-DD". */
export function baliToday(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: BALI_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const read = (type: string) => parts.find((part) => part.type === type)?.value || "00";
  return `${read("year")}-${read("month")}-${read("day")}`;
}

/** A booked stay is upcoming until the day after departure. Upcoming runs oldest first; past and canceled newest first. */
export function groupStays(stays: MemberStay[], today: string): StayGroups {
  const upcoming = stays.filter((stay) => stay.status === "Booked" && stay.departure >= today)
    .sort((a, b) => a.arrival.localeCompare(b.arrival));
  const past = stays.filter((stay) => stay.status === "Booked" && stay.departure < today)
    .sort((a, b) => b.arrival.localeCompare(a.arrival));
  const canceled = stays.filter((stay) => stay.status === "Canceled")
    .sort((a, b) => b.arrival.localeCompare(a.arrival));
  return { upcoming, past, canceled };
}

export function staysCountLine(groups: { [K in keyof StayGroups]: readonly unknown[] }): string {
  const line = `${groups.upcoming.length} upcoming · ${groups.past.length} past`;
  return groups.canceled.length > 0 ? `${line} · ${groups.canceled.length} canceled` : line;
}

/** The stays the Overview shows: the next two, or the latest past one when nothing is upcoming. */
export function overviewStayRows(groups: StayGroups): MemberStay[] {
  if (groups.upcoming.length > 0) return groups.upcoming.slice(0, 2);
  return groups.past.slice(0, 1);
}

export type OverviewStaysView =
  | { kind: "verify" }
  | { kind: "empty" }
  | { kind: "list"; countLine: string; rows: MemberStay[] };

export function overviewStaysView(response: { emailVerificationRequired: boolean; stays: MemberStay[] }, today: string): OverviewStaysView {
  if (response.emailVerificationRequired) return { kind: "verify" };
  if (response.stays.length === 0) return { kind: "empty" };
  const groups = groupStays(response.stays, today);
  return { kind: "list", countLine: staysCountLine(groups), rows: overviewStayRows(groups) };
}

export function offersSummary(coupons: MemberCoupon[], now = new Date()): { count: number; endsLabel: string | null } | null {
  if (coupons.length === 0) return null;
  const soonest = sortCoupons(coupons)[0];
  return { count: coupons.length, endsLabel: soonest.expiresAt ? couponEndLabel(soonest.expiresAt, now) : null };
}

export function savedSummary(lists: { villaIds?: string[] }[]): { lists: number; villas: number } | null {
  if (lists.length === 0) return null;
  return { lists: lists.length, villas: new Set(lists.flatMap((list) => list.villaIds ?? [])).size };
}

export const countLabel = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole UTC calendar days from `today` ("YYYY-MM-DD") to `arrival` ("YYYY-MM-DD"), or null when invalid. */
export function daysUntilStay(arrival: string, today: string): number | null {
  const start = utcDate(today).getTime();
  const target = utcDate(arrival).getTime();
  if (Number.isNaN(start) || Number.isNaN(target)) return null;
  return Math.round((target - start) / DAY_MS);
}

/** Friendly dot-free countdown label for an upcoming booked stay: "Today", "Tomorrow", "In N days", or "In progress". */
export function stayCountdownLabel(
  stay: Pick<MemberStay, "arrival" | "departure" | "status">,
  today: string,
): string | null {
  if (stay.status !== "Booked" || stay.departure < today) return null;
  const days = daysUntilStay(stay.arrival, today);
  if (days === null) return null;
  if (days > 1) return `In ${days} days`;
  if (days === 1) return "Tomorrow";
  if (days === 0) return "Today";
  return "In progress";
}

/** Concise stay date range without em dashes: "7 to 11 Dec 2026", "28 Nov to 2 Dec 2026", or "28 Dec 2026 to 2 Jan 2027". */
export function stayShortDateRange(arrival: string, departure: string): string {
  const start = utcDate(arrival);
  const end = utcDate(departure);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return `${arrival} to ${departure}`;
  const sameYear = start.getUTCFullYear() === end.getUTCFullYear();
  const sameMonth = sameYear && start.getUTCMonth() === end.getUTCMonth();
  if (sameMonth) return `${start.getUTCDate()} to ${dayMonth(end, "UTC", true)}`;
  if (sameYear) return `${dayMonth(start, "UTC")} to ${dayMonth(end, "UTC", true)}`;
  return `${dayMonth(start, "UTC", true)} to ${dayMonth(end, "UTC", true)}`;
}

/** The phone stays card's one line when no stay is coming: past stays first, then canceled ones. */
export function staysEntryLine(groups: { upcoming: MemberStay[]; past: MemberStay[]; canceled: MemberStay[] }): string {
  if (groups.past.length > 0) return `${groups.past.length} past`;
  if (groups.canceled.length > 0) return `${groups.canceled.length} canceled`;
  return "No stays yet";
}
