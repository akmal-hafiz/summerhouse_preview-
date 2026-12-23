"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence } from "motion/react";
import { FiChevronDown, FiSliders, FiX } from "react-icons/fi";
import VillaSearchForm from "@/components/booking/VillaSearchForm";
import MobileHeroSearch from "@/components/booking/mobile-hero-search";
import { announceNavigation } from "@/components/common/NavigationProgress";
import {
  buildPricePresets,
  buildVillasQuery,
  countActiveFilters,
  formatPriceChipLabel,
  SORT_OPTIONS,
  type VillaFilterableItem,
  type VillaListingFilters,
  type VillaSort,
} from "@/lib/villas-filters";
import VillaFiltersModal from "./VillaFiltersModal";
import styles from "./VillaCollectionControls.module.css";

type VillaCollectionControlsProps = {
  filters: VillaListingFilters;
  locations: string[];
  catalogPrices: number[];
  searchMatchedItems: VillaFilterableItem[];
  totalCount: number;
  promo: string;
};

export default function VillaCollectionControls({
  filters,
  locations,
  catalogPrices,
  searchMatchedItems,
  totalCount,
  promo,
}: VillaCollectionControlsProps) {
  const router = useRouter();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const sortWrapRef = useRef<HTMLDivElement>(null);
  const sortTriggerRef = useRef<HTMLButtonElement>(null);
  const sortMenuRef = useRef<HTMLDivElement>(null);
  const sortListId = useId();

  // Close overlays cleanly if URL state changes via Browser Back/Forward.
  useEffect(() => {
    setFiltersOpen(false);
    setSortOpen(false);
  }, [filters.location, filters.match, filters.checkIn, filters.checkOut, filters.minPrice, filters.maxPrice, filters.bedrooms, filters.sort]);

  // Move keyboard focus to the active option when Sort menu opens.
  useEffect(() => {
    if (!sortOpen) return;
    const selectedBtn =
      sortMenuRef.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]') ??
      sortMenuRef.current?.querySelector<HTMLButtonElement>('button[role="option"]');
    selectedBtn?.focus();
  }, [sortOpen]);

  const activeFilterCount = countActiveFilters(filters);
  const presets = useMemo(() => buildPricePresets(catalogPrices), [catalogPrices]);
  const priceChipLabel = formatPriceChipLabel(filters.minPrice, filters.maxPrice);
  const activeSortOption = SORT_OPTIONS.find((opt) => opt.value === filters.sort) ?? SORT_OPTIONS[0];

  const navigateWith = (nextFilters: Partial<VillaListingFilters>) => {
    const query = buildVillasQuery(nextFilters, promo);
    const href = query ? `/villas?${query}` : "/villas";
    announceNavigation(href);
    router.push(href, { scroll: false });
  };

  useEffect(() => {
    if (!sortOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (sortWrapRef.current?.contains(event.target as Node)) return;
      setSortOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setSortOpen(false);
      sortTriggerRef.current?.focus();
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [sortOpen]);

  const handleSortSelect = (nextSort: VillaSort) => {
    setSortOpen(false);
    sortTriggerRef.current?.focus();
    if (nextSort === filters.sort) return;
    navigateWith({ ...filters, sort: nextSort });
  };

  const handleApplyFilters = (next: { minPrice?: number; maxPrice?: number; bedrooms?: number }) => {
    setFiltersOpen(false);
    navigateWith({
      ...filters,
      minPrice: next.minPrice,
      maxPrice: next.maxPrice,
      bedrooms: next.bedrooms,
    });
  };

  const handleClearPrice = () => {
    navigateWith({ ...filters, minPrice: undefined, maxPrice: undefined });
  };

  const handleClearBedrooms = () => {
    navigateWith({ ...filters, bedrooms: undefined });
  };

  const handleClearAllFilters = () => {
    navigateWith({ ...filters, minPrice: undefined, maxPrice: undefined, bedrooms: undefined });
  };

  const handleClearMobileSearch = () => {
    navigateWith({
      location: "",
      match: "fuzzy",
      checkIn: "",
      checkOut: "",
      adults: 1,
      children: 0,
      infants: 0,
      pets: 0,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
      bedrooms: filters.bedrooms,
      sort: filters.sort,
    });
  };

  return (
    <>
      <section className={styles.stickyBand} aria-label="Search and filter villas">
        <div className="villa-collection-shell">
          <div className={styles.searchBarRow}>
            <div className={styles.desktopSearch}>
              <VillaSearchForm
                variant="listing"
                initialValues={filters}
                locations={locations}
                promo={promo}
              />
            </div>

            <div className={styles.mobileSearch}>
              <MobileHeroSearch
                initialValues={filters}
                preserveFilters={{
                  minPrice: filters.minPrice,
                  maxPrice: filters.maxPrice,
                  bedrooms: filters.bedrooms,
                  sort: filters.sort,
                }}
                promo={promo}
                onClearSearch={handleClearMobileSearch}
              />
            </div>

            <button
              type="button"
              className={`${styles.filtersButton} ${activeFilterCount > 0 ? styles.filtersButtonActive : ""}`}
              aria-haspopup="dialog"
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen(true)}
            >
              <FiSliders aria-hidden="true" className={styles.filtersIcon} />
              <span className={styles.filtersLabel}>Filters</span>
              {activeFilterCount > 0 ? (
                <span
                  className={styles.filtersBadge}
                  aria-label={activeFilterCount === 1 ? "1 active filter" : `${activeFilterCount} active filters`}
                >
                  {activeFilterCount}
                </span>
              ) : null}
            </button>
          </div>
        </div>
      </section>

      <section className={styles.resultsBand} aria-label="Results summary and sorting">
        <div className="villa-collection-shell">
          <div className={styles.resultsTopRow}>
            {/* The search bar above states the area, dates and guests; this line only answers it. */}
            <p className={styles.resultsCount} role="status">
              {totalCount} {totalCount === 1 ? "villa" : "villas"}
            </p>

            <div
              className={styles.sortWrap}
              hidden={totalCount < 2}
              ref={sortWrapRef}
              onBlur={(event) => {
                if (!sortWrapRef.current?.contains(event.relatedTarget as Node | null)) {
                  setSortOpen(false);
                }
              }}
            >
              <button
                ref={sortTriggerRef}
                type="button"
                className={styles.sortTrigger}
                aria-haspopup="listbox"
                aria-expanded={sortOpen}
                aria-controls={sortOpen ? sortListId : undefined}
                onClick={() => setSortOpen((open) => !open)}
              >
                <span className={styles.sortPrefix}>Sort</span>
                <span className={styles.sortValue}>{activeSortOption.shortLabel}</span>
                <FiChevronDown aria-hidden="true" className={`${styles.sortChevron} ${sortOpen ? styles.sortChevronOpen : ""}`} />
              </button>

              {sortOpen ? (
                <div
                  ref={sortMenuRef}
                  id={sortListId}
                  role="listbox"
                  aria-label="Sort villas"
                  className={styles.sortMenu}
                  onKeyDown={(event) => {
                    const options = Array.from(
                      sortMenuRef.current?.querySelectorAll<HTMLButtonElement>('button[role="option"]') ?? [],
                    );
                    if (options.length === 0) return;
                    const current = options.indexOf(document.activeElement as HTMLButtonElement);
                    if (event.key === "ArrowDown") {
                      event.preventDefault();
                      options[(current + 1 + options.length) % options.length]?.focus();
                    } else if (event.key === "ArrowUp") {
                      event.preventDefault();
                      options[(current - 1 + options.length) % options.length]?.focus();
                    } else if (event.key === "Home") {
                      event.preventDefault();
                      options[0]?.focus();
                    } else if (event.key === "End") {
                      event.preventDefault();
                      options[options.length - 1]?.focus();
                    }
                  }}
                >
                  {SORT_OPTIONS.map((option) => {
                    const selected = option.value === filters.sort;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        className={`${styles.sortOption} ${selected ? styles.sortOptionSelected : ""}`}
                        onClick={() => handleSortSelect(option.value)}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          </div>

          {activeFilterCount > 0 ? (
            <div className={styles.chipsRow} aria-label="Active filters">
              {priceChipLabel ? (
                <button
                  type="button"
                  className={styles.filterChip}
                  aria-label={`Remove price filter ${priceChipLabel}`}
                  onClick={handleClearPrice}
                >
                  <span>{priceChipLabel}</span>
                  <FiX aria-hidden="true" />
                </button>
              ) : null}

              {filters.bedrooms ? (
                <button
                  type="button"
                  className={styles.filterChip}
                  aria-label={`Remove ${filters.bedrooms}+ bedrooms filter`}
                  onClick={handleClearBedrooms}
                >
                  <span>{filters.bedrooms}+ {filters.bedrooms === 1 ? "bedroom" : "bedrooms"}</span>
                  <FiX aria-hidden="true" />
                </button>
              ) : null}

              <button type="button" className={styles.clearFiltersLink} onClick={handleClearAllFilters}>
                Clear filters
              </button>
            </div>
          ) : null}
        </div>
      </section>

      <AnimatePresence>
        {filtersOpen ? (
          <VillaFiltersModal
            key="villa-filters-modal"
            initialMinPrice={filters.minPrice}
            initialMaxPrice={filters.maxPrice}
            initialBedrooms={filters.bedrooms}
            presets={presets}
            catalogItems={searchMatchedItems}
            onApply={handleApplyFilters}
            onClose={() => setFiltersOpen(false)}
          />
        ) : null}
      </AnimatePresence>
    </>
  );
}
