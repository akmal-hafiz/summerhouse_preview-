"use client";

import { useState } from "react";
import { AnimatePresence } from "motion/react";
import VillaInfoSheet from "@/components/booking/VillaInfoSheet";
import { formatAmenityName, mergeAmenityHighlights } from "@/lib/villa-detail-format";

type AmenityGroup = {
  key: string;
  title: string;
  items: string[];
};

type VillaAmenitiesProps = {
  groups: AmenityGroup[];
  preview?: string[];
};

const iconForGroup = (key: string) => {
  if (key.includes("bathroom") || key.includes("tub")) return "bathtub";
  if (key.includes("kitchen")) return "skillet";
  if (key.includes("internet") || key.includes("wifi")) return "wifi";
  if (key.includes("heating") || key.startsWith("air")) return "ac_unit";
  if (key.includes("sleeping")) return "bed";
  if (key.includes("parking")) return "local_parking";
  if (key.includes("outdoor")) return "deck";
  return "check_circle";
};

export default function VillaAmenities({ groups, preview = [] }: VillaAmenitiesProps) {
  const [isOpen, setIsOpen] = useState(false);
  const visibleItems = mergeAmenityHighlights(groups, preview, 10);

  if (groups.length === 0) return null;

  return (
    <>
      <div className="villa-detail-amenities">
        {visibleItems.map(({ groupKey, item }) => (
          <div key={`${groupKey}-${item}`} className="villa-detail-amenity">
            <span className="material-symbols-outlined" aria-hidden="true">{iconForGroup(groupKey)}</span>
            <span>{formatAmenityName(item)}</span>
          </div>
        ))}
      </div>

      <button type="button" className="villa-amenities__show" onClick={() => setIsOpen(true)}>
        Show all {groups.reduce((total, group) => total + group.items.length, 0)} amenities
      </button>

      <AnimatePresence>
        {isOpen ? (
          <VillaInfoSheet key="amenities" kind="amenities" title="What this place offers" onClose={() => setIsOpen(false)}>
                <div className="villa-amenities-modal__groups">
                  {groups.map((group) => (
                    <section key={group.key}>
                      <h3>
                        <span className="material-symbols-outlined" aria-hidden="true">{iconForGroup(group.key)}</span>
                        {group.title}
                      </h3>
                      <div>
                        {group.items.map((item) => (
                          <p key={`${group.key}-${item}`}>{formatAmenityName(item)}</p>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
          </VillaInfoSheet>
        ) : null}
      </AnimatePresence>
    </>
  );
}
