"use client";

import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useIsPresent } from "framer-motion";
import type { HomepageStayGroup } from "@/lib/lodgify/types";
import { setUrlParam } from "@/lib/url-param";
import StayCollectionGrid from "./StayCollectionGrid";
import styles from "./StayStylesShowcase.module.css";

type StayStylesShowcaseProps = {
  groups: HomepageStayGroup[];
  content?: {
    heading?: string;
    is_visible?: boolean;
  };
};

const EDITORIAL_EASE = [0.23, 1, 0.32, 1] as const;

const panelVariants = {
  enter: (direction: number) => ({
    opacity: 0,
    transform: `translateX(${direction >= 0 ? 12 : -12}px)`,
  }),
  center: {
    opacity: 1,
    transform: "translateX(0px)",
  },
  exit: (direction: number) => ({
    opacity: 0,
    transform: `translateX(${direction >= 0 ? -10 : 10}px)`,
  }),
};

function StayTabIcon({ groupId }: { groupId: string }) {
  const strokeProps = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.55,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  switch (groupId) {
    case "short-stays":
      // Bali Sunrise Arch
      return (
        <svg viewBox="0 0 16 15" width="16" height="15" aria-hidden="true" focusable="false">
          <path
            {...strokeProps}
            d="M1 10.5 H15 M4 10.5 A4 4 0 0 1 12 10.5 M8 1.8 V3.6 M3.1 4.1 L4.3 5.3 M12.9 4.1 L11.7 5.3 M3.5 13.4 H12.5"
          />
        </svg>
      );
    case "extended-stays":
      // Enso Villa Key
      return (
        <svg viewBox="0 0 16 10" width="16" height="10" aria-hidden="true" focusable="false">
          <path
            {...strokeProps}
            d="M6.8 1.6 A3.8 3.8 0 1 0 8.2 5.2 H15.5 M12.2 5.2 V8.2 M14.8 5.2 V7.4"
          />
        </svg>
      );
    case "featured-homes":
    default:
      // Bali Pavilion
      return (
        <svg viewBox="0 0 16 15" width="16" height="15" aria-hidden="true" focusable="false">
          <path
            {...strokeProps}
            d="M0.8 6.8 C3.4 5.2 5.8 3.2 8 1 C10.2 3.2 12.6 5.2 15.2 6.8 M3.2 5.6 V13.6 H12.8 V5.6 M6.4 13.6 V9.8 A1.6 1.6 0 0 1 9.6 9.8 V13.6"
          />
        </svg>
      );
  }
}

function StayGroupPanel({
  group,
  direction,
  reduceMotion,
}: {
  group: HomepageStayGroup;
  direction: number;
  reduceMotion: boolean;
}) {
  const present = useIsPresent();
  return (
    <motion.div
      inert={!present}
      aria-hidden={!present || undefined}
      custom={direction}
      variants={panelVariants}
      initial={reduceMotion ? false : "enter"}
      animate="center"
      exit={reduceMotion ? { opacity: 0 } : "exit"}
      transition={{ duration: reduceMotion ? 0 : 0.24, ease: EDITORIAL_EASE }}
    >
      <StayCollectionGrid villas={group.villas} />
    </motion.div>
  );
}

export default function StayStylesShowcase({ groups, content }: StayStylesShowcaseProps) {
  const availableGroups = useMemo(() => groups.filter((group) => group.villas.length > 0), [groups]);
  // `?stay=` keeps the style a guest picked through a refresh or a shared link. The automatic rotation never writes it.
  const requestedStay = useSearchParams().get("stay");
  const linkedGroup = availableGroups.find((group) => group.id === requestedStay);
  const [activeState, setActiveState] = useState<{ id: string; direction: number }>(() => ({
    id: (linkedGroup ?? availableGroups[0])?.id || "short-stays",
    direction: 1,
  }));
  const [isSectionVisible, setIsSectionVisible] = useState(false);
  const [isDocumentVisible, setIsDocumentVisible] = useState(true);
  const [isInteractionPaused, setIsInteractionPaused] = useState(false);
  const [isFocusPaused, setIsFocusPaused] = useState(false);
  // Once the guest picks a style, scrolls a row, uses the keyboard, or opens a save prompt in the section, rotation stops for good.
  const [hasGuestTakenOver, setHasGuestTakenOver] = useState(Boolean(linkedGroup));
  const sectionRef = useRef<HTMLElement>(null);
  const reduceMotion = usePrefersReducedMotion();
  const activeGroup = availableGroups.find((group) => group.id === activeState.id) || availableGroups[0];
  const direction = activeState.direction;

  const selectGroup = useCallback(
    (groupId: string, forcedDirection?: number) => {
      setActiveState((current) => {
        let nextDirection = current.direction;
        if (forcedDirection !== undefined) {
          nextDirection = forcedDirection;
        } else {
          const currentIndex = availableGroups.findIndex((group) => group.id === current.id);
          const nextIndex = availableGroups.findIndex((group) => group.id === groupId);
          if (currentIndex !== -1 && nextIndex !== -1 && currentIndex !== nextIndex) {
            nextDirection = nextIndex > currentIndex ? 1 : -1;
          }
        }
        return { id: groupId, direction: nextDirection };
      });
      setHasGuestTakenOver(true);
      setUrlParam("stay", groupId);
    },
    [availableGroups],
  );

  useEffect(() => {
    const handleAuthPrompt = (event: Event) => {
      const anchor = (event as CustomEvent<HTMLElement | null>).detail;
      if (anchor && sectionRef.current?.contains(anchor)) {
        setHasGuestTakenOver(true);
      }
    };
    window.addEventListener("summerhouses:wishlist-auth-prompt", handleAuthPrompt);
    return () => window.removeEventListener("summerhouses:wishlist-auth-prompt", handleAuthPrompt);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const observer = new IntersectionObserver(
      ([entry]) => setIsSectionVisible(entry.isIntersecting),
      { rootMargin: "-15% 0px -15%", threshold: 0.08 },
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const updateVisibility = () => setIsDocumentVisible(document.visibilityState === "visible");
    updateVisibility();
    document.addEventListener("visibilitychange", updateVisibility);
    return () => document.removeEventListener("visibilitychange", updateVisibility);
  }, []);

  useEffect(() => {
    if (
      reduceMotion ||
      availableGroups.length < 2 ||
      !isSectionVisible ||
      !isDocumentVisible ||
      isInteractionPaused ||
      isFocusPaused ||
      hasGuestTakenOver
    ) {
      return;
    }

    const interval = window.setInterval(() => {
      setActiveState((current) => {
        const currentIndex = availableGroups.findIndex((group) => group.id === current.id);
        const nextId = availableGroups[(currentIndex + 1) % availableGroups.length]?.id || current.id;
        return { id: nextId, direction: 1 };
      });
    }, 6000);

    return () => window.clearInterval(interval);
  }, [
    availableGroups,
    isDocumentVisible,
    isInteractionPaused,
    isFocusPaused,
    hasGuestTakenOver,
    isSectionVisible,
    reduceMotion,
  ]);

  if (!activeGroup || content?.is_visible === false) return null;

  const selectTabFromKeyboard = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex = index;
    let forcedDirection: number | undefined;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % availableGroups.length;
      forcedDirection = 1;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + availableGroups.length) % availableGroups.length;
      forcedDirection = -1;
    } else if (event.key === "Home") {
      nextIndex = 0;
      forcedDirection = -1;
    } else if (event.key === "End") {
      nextIndex = availableGroups.length - 1;
      forcedDirection = 1;
    } else {
      return;
    }

    event.preventDefault();
    const nextGroup = availableGroups[nextIndex];
    selectGroup(nextGroup.id, forcedDirection);
    window.requestAnimationFrame(() => document.getElementById(`stay-tab-${nextGroup.id}`)?.focus());
  };

  return (
    <section
      ref={sectionRef}
      className={styles.section}
      aria-labelledby="stay-styles-title"
      onScrollCapture={() => setHasGuestTakenOver(true)}
      onKeyDownCapture={() => setHasGuestTakenOver(true)}
      onFocusCapture={() => setIsFocusPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsFocusPaused(false);
      }}
    >
      <div className={styles.shell}>
        <div className={styles.masthead}>
          <motion.header
            className={styles.header}
            initial={reduceMotion ? false : { opacity: 0, transform: "translateY(14px)" }}
            animate={reduceMotion ? { opacity: 1, transform: "translateY(0px)" } : undefined}
            whileInView={{ opacity: 1, transform: "translateY(0px)" }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: reduceMotion ? 0 : 0.52, ease: EDITORIAL_EASE }}
          >
            <h2 id="stay-styles-title">{content?.heading || "A home, not a hotel"}</h2>
          </motion.header>

          <motion.div
            className={styles.navigation}
            initial={reduceMotion ? false : { opacity: 0, transform: "translateY(10px)" }}
            animate={reduceMotion ? { opacity: 1, transform: "translateY(0px)" } : undefined}
            whileInView={{ opacity: 1, transform: "translateY(0px)" }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{
              duration: reduceMotion ? 0 : 0.42,
              delay: reduceMotion ? 0 : 0.07,
              ease: EDITORIAL_EASE,
            }}
          >
            <div
              className={styles.tabs}
              role="tablist"
              aria-label="Choose stay style"
              onMouseEnter={() => setIsInteractionPaused(true)}
              onMouseLeave={() => setIsInteractionPaused(false)}
            >
              {availableGroups.map((group, index) => {
                const isActive = group.id === activeGroup.id;
                return (
                  <button
                    type="button"
                    role="tab"
                    key={group.id}
                    id={`stay-tab-${group.id}`}
                    aria-controls={isActive ? `stay-panel-${group.id}` : undefined}
                    aria-selected={isActive}
                    tabIndex={isActive ? 0 : -1}
                    onClick={() => selectGroup(group.id)}
                    onKeyDown={(event) => selectTabFromKeyboard(event, index)}
                  >
                    {isActive ? (
                      <motion.span
                        className={styles.activeTab}
                        layoutId="stay-style-active-pill"
                        transition={
                          reduceMotion
                            ? { duration: 0 }
                            : { type: "spring", stiffness: 430, damping: 38, mass: 0.78 }
                        }
                      />
                    ) : null}
                    <span className={styles.tabContent}>
                      <span className={styles.tabIcon} aria-hidden="true">
                        <StayTabIcon groupId={group.id} />
                      </span>
                      <span className={styles.tabLabel}>{group.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        </div>

        <motion.div
          className={styles.panel}
          initial={reduceMotion ? false : { opacity: 0, transform: "translateY(14px)" }}
          animate={reduceMotion ? { opacity: 1, transform: "translateY(0px)" } : undefined}
          whileInView={{ opacity: 1, transform: "translateY(0px)" }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{
            duration: reduceMotion ? 0 : 0.46,
            delay: reduceMotion ? 0 : 0.13,
            ease: EDITORIAL_EASE,
          }}
          onMouseEnter={() => setIsInteractionPaused(true)}
          onMouseLeave={() => setIsInteractionPaused(false)}
          role="tabpanel"
          id={`stay-panel-${activeGroup.id}`}
          aria-labelledby={`stay-tab-${activeGroup.id}`}
        >
          <AnimatePresence initial={false} mode="sync" custom={direction}>
            <StayGroupPanel
              key={activeGroup.id}
              group={activeGroup}
              direction={direction}
              reduceMotion={reduceMotion}
            />
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}
