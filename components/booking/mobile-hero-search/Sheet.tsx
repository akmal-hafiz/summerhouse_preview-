"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { FiSliders, FiX } from "react-icons/fi";
import ModalLayer from "@/components/common/ModalLayer";
import { useSheetMotion } from "@/hooks/useSheetMotion";
import CollapsedRow from "./CollapsedRow";
import WhereCard from "./WhereCard";
import WhenCard from "./WhenCard";
import WhoCard from "./WhoCard";
import ActionBar from "./ActionBar";
import { STEPS } from "./constants";
import { formatDateRange, guestsLabel } from "./format";
import type { Guests, SearchState, Step } from "./types";
import type { DateRange } from "./pickDay";
import styles from "./Sheet.module.css";

type LocationsStatus = "loading" | "ready" | "error";

type SheetProps = {
  state: SearchState;
  step: Step;
  onStepChange: (step: Step) => void;
  onLocationInput: (value: string) => void;
  onLocationSelect: (value: string) => void;
  onDatesChange: (range: DateRange) => void;
  /** The member's usual stay length, used to set the check-out after a check-in. */
  nights?: number;
  onGuestsChange: (guests: Guests) => void;
  /** /villas only: the way to the filters sheet, and how many filters are on. */
  filters?: { activeCount: number; onSelect: () => void };
  canClear: boolean;
  onClearAll: () => void;
  onClose: () => void;
  onSubmit: () => void;
};

export default function Sheet({
  state,
  step,
  onStepChange,
  onLocationInput,
  onLocationSelect,
  onDatesChange,
  nights,
  onGuestsChange,
  filters,
  canClear,
  onClearAll,
  onClose,
  onSubmit,
}: SheetProps) {
  const motionProps = useSheetMotion();
  const [locations, setLocations] = useState<string[]>([]);
  const [locationsStatus, setLocationsStatus] = useState<LocationsStatus>("loading");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/lodgify/search-options", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("bad response"))))
      .then((data) => {
        if (Array.isArray(data.locations)) {
          setLocations(data.locations);
          setLocationsStatus("ready");
        } else {
          setLocationsStatus("error");
        }
      })
      .catch((error) => {
        if (error?.name === "AbortError") return;
        setLocationsStatus("error");
      });
    return () => controller.abort();
  }, []);

  const values: Record<Step, string> = {
    where: state.location || "Anywhere in Bali",
    when: formatDateRange(state.checkIn, state.checkOut) || "Add dates",
    who: guestsLabel(state.guests),
  };

  const activeTitle = STEPS.find((s) => s.id === step)?.title ?? "Search";

  const sheet = (
    <ModalLayer lockScroll onClose={onClose} aria-label={activeTitle}>
      <div className="mobile-booking-search__overlay-layer">
        <motion.div
          aria-hidden
          className="mobile-booking-search__overlay"
          data-sheet-backdrop
          {...motionProps.backdrop}
          onClick={onClose}
        />
        <motion.div
          tabIndex={-1}
          {...motionProps.panel}
          data-sheet
          className="mobile-booking-search__sheet"
        >
          <div className="mobile-booking-search__grip" data-sheet-grip aria-hidden="true"><span className="sheet-handle" /></div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="mobile-booking-search__close"
          >
            <FiX size={20} aria-hidden />
          </button>
          {/* In the header, where it takes no height from the area list or the calendar on a short phone. */}
          {filters ? (
            <button type="button" onClick={filters.onSelect} className={styles.filters} aria-haspopup="dialog"
              aria-label={filters.activeCount ? `Filters, ${filters.activeCount} active` : undefined}>
              <FiSliders size={16} aria-hidden />
              Filters
              {filters.activeCount ? <span className={styles.count} aria-hidden="true">{filters.activeCount}</span> : null}
            </button>
          ) : null}
  
          <div className="mobile-booking-search__stack">
            {STEPS.map((s) =>
              s.id === step ? (
                <div key={s.id} className="mobile-booking-search__card">
                  <p className="mobile-booking-search__card-title">{s.title}</p>
                  {s.id === "where" ? (
                    <WhereCard
                      value={state.location}
                      locations={locations}
                      status={locationsStatus}
                      onInput={onLocationInput}
                      onSelect={onLocationSelect}
                    />
                  ) : s.id === "when" ? (
                    <WhenCard range={state} nights={nights} onChange={onDatesChange} />
                  ) : (
                    <WhoCard guests={state.guests} onChange={onGuestsChange} />
                  )}
                </div>
              ) : (
                <CollapsedRow
                  key={s.id}
                  id={s.id}
                  label={s.label}
                  value={values[s.id]}
                  onSelect={onStepChange}
                />
              ),
            )}
          </div>
  
          <ActionBar canClear={canClear} onClearAll={onClearAll} onSearch={onSubmit} />
        </motion.div>
      </div>
    </ModalLayer>
  );

  if (typeof document === "undefined") return null;
  return createPortal(sheet, document.body);
}
