/// <reference types="react/canary" />
import React, { Suspense, ViewTransition } from "react";
import Link from "next/link";
import Navbar from "@/components/common/Navbar";
import Footer from "@/components/common/Footer";
import VillaGridLoading from "@/components/villas/VillaGridLoading";
import VillaCollectionControls from "@/components/villas/VillaCollectionControls";
import PremiumVillaCard from "@/components/villas/PremiumVillaCard";
import { getVillaSearchOptions, searchAvailableVillas } from "@/lib/lodgify";
import { isValidDateRange } from "@/lib/date";
import { logServerError } from "@/lib/security/logger";
import { getCmsPageSections } from "@/lib/cms";
import { collectionHref, promoCodeFromParam } from "@/lib/promo-param";
import {
  buildEmptyStateMessage,
  buildVillasQuery,
  countActiveFilters,
  filterAndSortVillas,
  parseVillaFilters,
  type VillaListingFilters,
} from "@/lib/villas-filters";

export const metadata = {
  title: "Villa Collection",
  description: "Explore private Summerhouses Bali villas by location, dates, guests, photos, amenities, and availability.",
  alternates: { canonical: "/villas" },
};

type VillasPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function VillaCollectionBody({
  filters,
  locations,
  catalogPrices,
  promo,
}: {
  filters: VillaListingFilters;
  locations: string[];
  catalogPrices: number[];
  promo: string;
}) {
  let searchMatched: Awaited<ReturnType<typeof searchAvailableVillas>> = [];

  try {
    // Fetch villas matching location, dates, and guests first so Filters can display live "Show N villas" counts.
    searchMatched = await searchAvailableVillas({
      location: filters.location,
      match: filters.match,
      checkIn: filters.checkIn,
      checkOut: filters.checkOut,
      adults: filters.adults,
      children: filters.children,
    });
  } catch (error) {
    logServerError("[villas:list]", error);

    return (
      <>
        <VillaCollectionControls
          filters={filters}
          locations={locations}
          catalogPrices={catalogPrices}
          searchMatchedItems={[]}
          totalCount={0}
          promo={promo}
        />
        <section className="villa-collection-list">
          <div className="villa-collection-shell">
            <div className="villa-collection-empty villa-collection-empty--error">
              <p>We could not refresh live villa availability right now. Please try again in a moment.</p>
              <div className="villa-collection-empty__actions">
                <Link href={collectionHref(promo)}>Reload villa collection</Link>
              </div>
            </div>
          </div>
        </section>
      </>
    );
  }

  const villas = filterAndSortVillas(searchMatched, filters);
  const searchMatchedItems = searchMatched.map((villa) => ({
    priceValue: villa.priceValue,
    bedrooms: villa.bedrooms,
    name: villa.name,
  }));
  const activeFilterCount = countActiveFilters(filters);
  const hasSearchScope = Boolean(
    filters.location
      || isValidDateRange(filters.checkIn, filters.checkOut)
      || filters.adults > 1
      || filters.children > 0,
  );

  // Every listed villa is free for the searched dates, so they travel to the villa page with the guests.
  const stay = isValidDateRange(filters.checkIn, filters.checkOut)
    ? { checkIn: filters.checkIn, checkOut: filters.checkOut, guests: filters.adults + filters.children }
    : null;

  const clearFiltersOnlyQuery = buildVillasQuery(
    { ...filters, minPrice: undefined, maxPrice: undefined, bedrooms: undefined },
    promo,
  );
  const clearFiltersHref = clearFiltersOnlyQuery ? `/villas?${clearFiltersOnlyQuery}` : "/villas";

  return (
    <>
      <VillaCollectionControls
        filters={filters}
        locations={locations}
        catalogPrices={catalogPrices}
        searchMatchedItems={searchMatchedItems}
        totalCount={villas.length}
        promo={promo}
      />

      <ViewTransition key={buildVillasQuery(filters, promo)} enter="results" exit="results" default="none">
      <section className="villa-collection-list">
        <div className="villa-collection-shell">
          {promo ? (
            <p className="villa-collection-promo">
              Code <strong>{promo}</strong> is applied when you pick dates on a villa, and goes with you to checkout.
            </p>
          ) : null}

          {villas.length === 0 ? (
            <div className="villa-collection-empty" role="status">
              {/* A price never breaks after its "Rp". */}
              <p>{buildEmptyStateMessage(filters).replaceAll("Rp ", "Rp\u00a0")}</p>
              <div className="villa-collection-empty__actions">
                {activeFilterCount > 0 ? (
                  <Link href={clearFiltersHref}>Clear filters</Link>
                ) : (
                  <Link href={collectionHref(promo)}>Show all villas</Link>
                )}
                {activeFilterCount > 0 && hasSearchScope ? (
                  <Link href={collectionHref(promo)} className="villa-collection-empty__secondary">
                    Show all villas
                  </Link>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="villa-collection-grid">
              {villas.map((villa, index) => (
                <PremiumVillaCard key={villa.id} villa={villa} priority={index < 2} promo={promo} stay={stay} />
              ))}
            </div>
          )}
        </div>
      </section>
      </ViewTransition>
    </>
  );
}

export default async function VillasPage({ searchParams }: VillasPageProps) {
  const params = await searchParams;
  const resolvedFilters = parseVillaFilters(params);
  const promo = promoCodeFromParam(params.promo);

  const [optionsResult, pageContentResult] = await Promise.allSettled([
    getVillaSearchOptions(),
    getCmsPageSections("villas"),
  ]);

  const options =
    optionsResult.status === "fulfilled"
      ? optionsResult.value
      : { locations: [], prices: [], priceRange: { min: null, max: null } };
  const pageContent = pageContentResult.status === "fulfilled" ? pageContentResult.value : null;
  const hero = pageContent?.hero ?? {};
  const heroHeading =
    typeof hero.heading === "string" && hero.heading.trim()
      ? hero.heading
      : "Find your place in Bali.";
  const heroDescription =
    typeof hero.description === "string" && hero.description.trim()
      ? hero.description
      : "Private villas and apartments, selected across Bali.";

  return (
    <div className="villa-collection-page">
      <Navbar />

      <main>
        {hero.is_visible !== false ? (
          <header className="villa-collection-hero">
            <div className="villa-collection-shell">
              <div className="villa-collection-hero-copy">
                <h1>{heroHeading}</h1>
                <p>{heroDescription}</p>
              </div>
            </div>
          </header>
        ) : null}

        <Suspense
          fallback={
            <section className="villa-collection-list">
              <div className="villa-collection-shell">
                <VillaGridLoading />
              </div>
            </section>
          }
        >
          <VillaCollectionBody
            filters={resolvedFilters}
            locations={options.locations}
            catalogPrices={options.prices}
            promo={promo}
          />
        </Suspense>
      </main>

      <Footer />
    </div>
  );
}
