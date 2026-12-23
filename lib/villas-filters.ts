import { isValidDateRange } from "./date";
import { withPromo } from "./promo-param";
import { clampInteger, safeString } from "./security/validation";

export type VillaSort = "recommended" | "price-asc" | "price-desc";

export type VillaListingFilters = {
  location: string;
  match: "exact" | "fuzzy";
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  infants: number;
  pets: number;
  minPrice?: number;
  maxPrice?: number;
  bedrooms?: number;
  sort: VillaSort;
};

export type PricePreset = {
  id: "under" | "mid" | "above";
  label: string;
  minPrice?: number;
  maxPrice?: number;
};

export type VillaFilterableItem = {
  priceValue: number;
  bedrooms: number | null;
  name?: string;
};

export const SORT_OPTIONS: ReadonlyArray<{ value: VillaSort; label: string; shortLabel: string }> = [
  { value: "recommended", label: "Recommended", shortLabel: "Recommended" },
  { value: "price-asc", label: "Price: low to high", shortLabel: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low", shortLabel: "Price: high to low" },
];

export const BEDROOM_OPTIONS: ReadonlyArray<{ value: number | undefined; label: string }> = [
  { value: undefined, label: "Any" },
  { value: 1, label: "1+" },
  { value: 2, label: "2+" },
  { value: 3, label: "3+" },
  { value: 4, label: "4+" },
];

const MAX_PRICE_LIMIT = 1_000_000_000;

const firstParam = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

function optionalIntParam(value: string | string[] | undefined, min: number, max: number): number | undefined {
  const raw = firstParam(value);
  if (raw == null) return undefined;
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return undefined;
  const numeric = Number(trimmed);
  if (!Number.isFinite(numeric) || numeric < min) return undefined;
  return clampInteger(numeric, min, max, min);
}

export function parseIdrInput(raw: string): number | undefined {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return undefined;
  const numeric = Number(digits);
  if (!Number.isFinite(numeric) || numeric <= 0) return undefined;
  return clampInteger(numeric, 1, MAX_PRICE_LIMIT, 1);
}

export function formatNumberDots(amount: number): string {
  return Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function formatIdr(amount: number): string {
  return `Rp ${formatNumberDots(amount)}`;
}

/** Clamps positive integer price bounds and auto-swaps if min > max (never an error). */
export function normalizePriceRange(
  rawMin?: number | string,
  rawMax?: number | string,
): { minPrice?: number; maxPrice?: number } {
  const parse = (value?: number | string): number | undefined => {
    if (value == null || value === "") return undefined;
    const numeric = typeof value === "number" ? value : Number(String(value).replace(/[^\d.-]/g, ""));
    if (!Number.isFinite(numeric) || numeric <= 0) return undefined;
    return clampInteger(Math.floor(numeric), 1, MAX_PRICE_LIMIT, 1);
  };

  let minPrice = parse(rawMin);
  let maxPrice = parse(rawMax);

  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    [minPrice, maxPrice] = [maxPrice, minPrice];
  }

  return { minPrice, maxPrice };
}

export function parseSortParam(value: string | string[] | undefined): VillaSort {
  const raw = firstParam(value);
  if (raw === "price-asc" || raw === "price-desc") return raw;
  return "recommended";
}

export function parseVillaFilters(params: Record<string, string | string[] | undefined>): VillaListingFilters {
  const checkIn = firstParam(params.checkIn) || "";
  const checkOut = firstParam(params.checkOut) || "";
  const hasValidRange = isValidDateRange(checkIn, checkOut);
  const { minPrice, maxPrice } = normalizePriceRange(
    optionalIntParam(params.minPrice, 1, MAX_PRICE_LIMIT),
    optionalIntParam(params.maxPrice, 1, MAX_PRICE_LIMIT),
  );

  return {
    location: safeString(firstParam(params.location), 80),
    match: firstParam(params.match) === "exact" ? "exact" : "fuzzy",
    checkIn: hasValidRange ? checkIn : "",
    checkOut: hasValidRange ? checkOut : "",
    adults: optionalIntParam(params.adults, 1, 40) ?? 1,
    children: optionalIntParam(params.children, 0, 20) ?? 0,
    infants: optionalIntParam(params.infants, 0, 10) ?? 0,
    pets: optionalIntParam(params.pets, 0, 10) ?? 0,
    minPrice,
    maxPrice,
    bedrooms: optionalIntParam(params.bedrooms, 1, 10),
    sort: parseSortParam(params.sort),
  };
}

/** Derives 3 balanced price presets from the live catalog's nightly prices (rounded to 100.000 IDR). */
export function buildPricePresets(prices: number[]): PricePreset[] {
  const sorted = prices.filter((p) => Number.isFinite(p) && p > 0).sort((a, b) => a - b);
  let low = 1_100_000;
  let high = 1_400_000;

  if (sorted.length >= 3) {
    const rawLow = sorted[Math.floor(sorted.length / 3)];
    const rawHigh = sorted[Math.floor((sorted.length * 2) / 3)];
    low = Math.max(100_000, Math.round(rawLow / 100_000) * 100_000);
    high = Math.max(low + 100_000, Math.round(rawHigh / 100_000) * 100_000);
  }

  return [
    { id: "under", label: `Under ${formatIdr(low)}`, maxPrice: low },
    { id: "mid", label: `Rp ${formatNumberDots(low)} \u2013 ${formatNumberDots(high)}`, minPrice: low, maxPrice: high },
    { id: "above", label: `${formatIdr(high)}+`, minPrice: high },
  ];
}

export function matchesVillaFilters(
  villa: VillaFilterableItem,
  filters: Pick<VillaListingFilters, "minPrice" | "maxPrice" | "bedrooms">,
): boolean {
  const { minPrice, maxPrice } = normalizePriceRange(filters.minPrice, filters.maxPrice);

  if (minPrice !== undefined || maxPrice !== undefined) {
    if (!villa.priceValue || villa.priceValue <= 0) return false;
    if (minPrice !== undefined && villa.priceValue < minPrice) return false;
    if (maxPrice !== undefined && villa.priceValue > maxPrice) return false;
  }

  if (filters.bedrooms !== undefined && filters.bedrooms > 0) {
    if ((villa.bedrooms ?? 0) < filters.bedrooms) return false;
  }

  return true;
}

export function filterAndSortVillas<T extends VillaFilterableItem>(
  villas: T[],
  filters: Pick<VillaListingFilters, "minPrice" | "maxPrice" | "bedrooms" | "sort">,
): T[] {
  const filtered = villas.filter((villa) => matchesVillaFilters(villa, filters));

  if (filters.sort === "recommended") return filtered;

  return [...filtered].sort((a, b) => {
    const aHasPrice = a.priceValue > 0;
    const bHasPrice = b.priceValue > 0;
    if (aHasPrice !== bHasPrice) return aHasPrice ? -1 : 1;
    if (aHasPrice && bHasPrice && a.priceValue !== b.priceValue) {
      return filters.sort === "price-asc" ? a.priceValue - b.priceValue : b.priceValue - a.priceValue;
    }
    return (a.name || "").localeCompare(b.name || "");
  });
}

/** Counts only active Filters panel dimensions (price + bedrooms), never location or sort. */
export function countActiveFilters(
  filters: Pick<VillaListingFilters, "minPrice" | "maxPrice" | "bedrooms">,
): number {
  const { minPrice, maxPrice } = normalizePriceRange(filters.minPrice, filters.maxPrice);
  const hasPrice = minPrice !== undefined || maxPrice !== undefined;
  const hasBedrooms = typeof filters.bedrooms === "number" && filters.bedrooms > 0;
  return (hasPrice ? 1 : 0) + (hasBedrooms ? 1 : 0);
}

export function formatPriceChipLabel(minPrice?: number, maxPrice?: number): string {
  const range = normalizePriceRange(minPrice, maxPrice);
  if (range.minPrice !== undefined && range.maxPrice !== undefined) {
    return `Rp ${formatNumberDots(range.minPrice)} \u2013 ${formatNumberDots(range.maxPrice)}`;
  }
  if (range.maxPrice !== undefined) return `Under ${formatIdr(range.maxPrice)}`;
  if (range.minPrice !== undefined) return `${formatIdr(range.minPrice)}+`;
  return "";
}

export function buildVillasQuery(filters: Partial<VillaListingFilters>, promo = ""): string {
  const params = new URLSearchParams();
  const { minPrice, maxPrice } = normalizePriceRange(filters.minPrice, filters.maxPrice);

  if (filters.location) params.set("location", filters.location);
  if (filters.match === "exact" && filters.location) params.set("match", "exact");
  if (filters.checkIn && filters.checkOut && isValidDateRange(filters.checkIn, filters.checkOut)) {
    params.set("checkIn", filters.checkIn);
    params.set("checkOut", filters.checkOut);
  }
  const adults = filters.adults ? clampInteger(filters.adults, 1, 40, 1) : 1;
  const children = filters.children ? clampInteger(filters.children, 0, 20, 0) : 0;
  const infants = filters.infants ? clampInteger(filters.infants, 0, 10, 0) : 0;
  const pets = filters.pets ? clampInteger(filters.pets, 0, 10, 0) : 0;

  if (adults > 1 || children > 0 || infants > 0 || pets > 0) {
    params.set("adults", String(adults));
    if (children > 0) params.set("children", String(children));
    if (infants > 0) params.set("infants", String(infants));
    if (pets > 0) params.set("pets", String(pets));
  }

  if (minPrice !== undefined) params.set("minPrice", String(minPrice));
  if (maxPrice !== undefined) params.set("maxPrice", String(maxPrice));
  if (filters.bedrooms && filters.bedrooms > 0) {
    params.set("bedrooms", String(clampInteger(filters.bedrooms, 1, 10, 1)));
  }
  if (filters.sort && filters.sort !== "recommended") {
    params.set("sort", filters.sort);
  }

  withPromo(params, promo);
  return params.toString();
}

export function buildEmptyStateMessage(filters: VillaListingFilters): string {
  const where = filters.location ? ` in ${filters.location}` : "";
  const { minPrice, maxPrice } = normalizePriceRange(filters.minPrice, filters.maxPrice);
  const pricePhrase =
    minPrice !== undefined && maxPrice !== undefined
      ? ` between ${formatIdr(minPrice)} and ${formatIdr(maxPrice)} per night`
      : maxPrice !== undefined
        ? ` under ${formatIdr(maxPrice)} per night`
        : minPrice !== undefined
          ? ` from ${formatIdr(minPrice)} per night`
          : "";
  const bedroomsPhrase = filters.bedrooms ? `${filters.bedrooms}+ ${filters.bedrooms === 1 ? "bedroom" : "bedrooms"}` : "";
  const hasDates = isValidDateRange(filters.checkIn, filters.checkOut);

  if (bedroomsPhrase && pricePhrase) {
    return `No homes${where} have ${bedroomsPhrase}${pricePhrase}. Try widening your price range or lowering the bedroom count.`;
  }
  if (bedroomsPhrase) {
    return `No homes${where} have ${bedroomsPhrase}${hasDates ? " for those dates" : ""}. Try lowering the bedroom count or exploring nearby areas.`;
  }
  if (pricePhrase) {
    return `No homes${where} match rates${pricePhrase}${hasDates ? " for those dates" : ""}. Try widening your price range or exploring all areas.`;
  }
  if (hasDates) {
    return `No homes${where} are open for those dates yet. Try another stay window or explore all areas in Bali.`;
  }
  return `No homes${where} match your current search. Try clearing your filters to explore the full Bali collection.`;
}
