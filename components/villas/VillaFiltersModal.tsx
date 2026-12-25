"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { FiX } from "react-icons/fi";
import ModalLayer from "@/components/common/ModalLayer";
import { useSheetMotion } from "@/hooks/useSheetMotion";
import {
  BEDROOM_OPTIONS,
  formatNumberDots,
  matchesVillaFilters,
  normalizePriceRange,
  parseIdrInput,
  type PricePreset,
  type VillaFilterableItem,
} from "@/lib/villas-filters";
import styles from "./VillaCollectionControls.module.css";

type VillaFiltersModalProps = {
  initialMinPrice?: number;
  initialMaxPrice?: number;
  initialBedrooms?: number;
  presets: PricePreset[];
  catalogItems: VillaFilterableItem[];
  /** False while a new area, dates or guests wait to be searched: the matching villas are not known yet. */
  countKnown?: boolean;
  onApply: (next: { minPrice?: number; maxPrice?: number; bedrooms?: number }) => void;
  onClose: () => void;
};

export default function VillaFiltersModal({
  initialMinPrice,
  initialMaxPrice,
  initialBedrooms,
  presets,
  catalogItems,
  countKnown = true,
  onApply,
  onClose,
}: VillaFiltersModalProps) {
  const sheet = useSheetMotion();
  const [minText, setMinText] = useState(() => (initialMinPrice ? formatNumberDots(initialMinPrice) : ""));
  const [maxText, setMaxText] = useState(() => (initialMaxPrice ? formatNumberDots(initialMaxPrice) : ""));
  const [bedrooms, setBedrooms] = useState<number | undefined>(initialBedrooms);

  const rawMin = useMemo(() => parseIdrInput(minText), [minText]);
  const rawMax = useMemo(() => parseIdrInput(maxText), [maxText]);
  const normalized = useMemo(() => normalizePriceRange(rawMin, rawMax), [rawMin, rawMax]);

  const matchingCount = useMemo(
    () =>
      catalogItems.filter((item) =>
        matchesVillaFilters(item, {
          minPrice: normalized.minPrice,
          maxPrice: normalized.maxPrice,
          bedrooms,
        }),
      ).length,
    [catalogItems, normalized.minPrice, normalized.maxPrice, bedrooms],
  );

  const hasDraftFilters = Boolean(normalized.minPrice || normalized.maxPrice || bedrooms);

  const handlePriceInput = (setter: (value: string) => void) => (raw: string) => {
    setter(raw.replace(/[^\d]/g, ""));
  };

  const handlePriceFocus = (value: string, setter: (next: string) => void) => () => {
    const digits = value.replace(/[^\d]/g, "");
    if (digits !== value) setter(digits);
  };

  /** Format with thousand dots on blur, and auto-swap if Min > Max (never an error). */
  const handlePriceBlur = () => {
    const min = parseIdrInput(minText);
    const max = parseIdrInput(maxText);
    if (min !== undefined && max !== undefined && min > max) {
      setMinText(formatNumberDots(max));
      setMaxText(formatNumberDots(min));
      return;
    }
    setMinText(min !== undefined ? formatNumberDots(min) : "");
    setMaxText(max !== undefined ? formatNumberDots(max) : "");
  };

  const isPresetActive = (preset: PricePreset) =>
    normalized.minPrice === preset.minPrice && normalized.maxPrice === preset.maxPrice;

  const handlePresetClick = (preset: PricePreset) => {
    if (isPresetActive(preset)) {
      setMinText("");
      setMaxText("");
      return;
    }
    setMinText(preset.minPrice ? formatNumberDots(preset.minPrice) : "");
    setMaxText(preset.maxPrice ? formatNumberDots(preset.maxPrice) : "");
  };

  const handleClearDraft = () => {
    setMinText("");
    setMaxText("");
    setBedrooms(undefined);
  };

  const handleSubmit = () => {
    onApply({
      minPrice: normalized.minPrice,
      maxPrice: normalized.maxPrice,
      bedrooms,
    });
  };

  const content = (
    <ModalLayer lockScroll onClose={onClose} aria-labelledby="villa-filters-title">
      <div className={styles.modalShell}>
        <motion.div
          aria-hidden="true"
          data-sheet-backdrop
          className={styles.modalBackdrop}
          {...sheet.backdrop}
          onClick={onClose}
        />

        <motion.div className={styles.modalPanel} data-sheet {...sheet.panel}>
          <header className={styles.modalHeader} data-sheet-grip>
            <span className={`sheet-handle ${styles.handle}`} aria-hidden="true" />
            <h2 id="villa-filters-title" className={styles.modalTitle}>Filters</h2>
            <button type="button" className={styles.modalClose} aria-label="Close filters" onClick={onClose}>
              <FiX aria-hidden="true" />
            </button>
          </header>

          <form
            className={styles.modalForm}
            onSubmit={(event) => {
              event.preventDefault();
              handleSubmit();
            }}
          >
          <div className={styles.modalBody}>
            <fieldset className={styles.section}>
              <legend className={styles.sectionLegend}>Price per night (IDR)</legend>

              <div className={styles.presetRow} role="group" aria-label="Quick price ranges">
                {presets.map((preset) => {
                  const active = isPresetActive(preset);
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      className={`${styles.choicePill} ${active ? styles.choicePillActive : ""}`}
                      aria-pressed={active}
                      onClick={() => handlePresetClick(preset)}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <div className={styles.priceGrid}>
                <label className={styles.priceField}>
                  <span className={styles.fieldLabel}>Minimum</span>
                  <span className={styles.currencyBox}>
                    <span className={styles.currencyPrefix} aria-hidden="true">Rp</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="Any"
                      value={minText}
                      onFocus={handlePriceFocus(minText, setMinText)}
                      onChange={(e) => handlePriceInput(setMinText)(e.target.value)}
                      onBlur={handlePriceBlur}
                      aria-label="Minimum price per night in IDR"
                    />
                  </span>
                </label>

                <label className={styles.priceField}>
                  <span className={styles.fieldLabel}>Maximum</span>
                  <span className={styles.currencyBox}>
                    <span className={styles.currencyPrefix} aria-hidden="true">Rp</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="Any"
                      value={maxText}
                      onFocus={handlePriceFocus(maxText, setMaxText)}
                      onChange={(e) => handlePriceInput(setMaxText)(e.target.value)}
                      onBlur={handlePriceBlur}
                      aria-label="Maximum price per night in IDR"
                    />
                  </span>
                </label>
              </div>
            </fieldset>

            <fieldset className={styles.section}>
              <legend className={styles.sectionLegend}>Bedrooms</legend>
              <div className={styles.bedroomRow} role="group" aria-label="Minimum bedrooms">
                {BEDROOM_OPTIONS.map((option) => {
                  const active = bedrooms === option.value;
                  return (
                    <button
                      key={option.label}
                      type="button"
                      className={`${styles.choicePill} ${styles.bedroomPill} ${active ? styles.choicePillActive : ""}`}
                      aria-pressed={active}
                      onClick={() => setBedrooms(option.value)}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </div>

          <footer className={styles.modalFooter}>
            <button
              type="button"
              className={styles.clearLink}
              disabled={!hasDraftFilters}
              onClick={handleClearDraft}
            >
              Clear all
            </button>
            <button type="submit" className={styles.applyButton}>
              {countKnown ? <>Show {matchingCount} {matchingCount === 1 ? "villa" : "villas"}</> : "Show villas"}
            </button>
          </footer>
          </form>
        </motion.div>
      </div>
    </ModalLayer>
  );

  if (typeof document === "undefined") return null;
  return createPortal(content, document.body);
}
