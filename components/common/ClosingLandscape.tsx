"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { useMotionSettings } from "@/components/providers/MotionPreferenceProvider";
import { arrival, reveal } from "@/lib/closing-landscape";
import styles from "./ClosingLandscape.module.css";

const ART = "/about/closing";
/** Easing per frame at 60 frames a second: p arrival, q cloud reveal, r scroll through the footer, x and y pointer. */
const EASING = { p: 0.12, q: 0.14, r: 0.12, x: 0.06, y: 0.06 };
type Channel = keyof typeof EASING;

function Layer({ name, phoneUpTo = 600 }: { name: string; phoneUpTo?: number }) {
  return (
    <picture>
      <source media={`(max-width: ${phoneUpTo}px)`} srcSet={`${ART}/m-${name}.webp`} />
      <img src={`${ART}/d-${name}.webp`} alt="" loading="lazy" />
    </picture>
  );
}

const Arrow = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

/** One Bali landscape behind the closing call to action and the footer, which is passed as children. */
export default function ClosingLandscape({ title, buttonLabel, href, ground, children }: {
  title: string;
  buttonLabel: string;
  href: string;
  ground: "porcelain" | "cream";
  children: ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { reduced, ready } = useMotionSettings();

  useEffect(() => {
    const root = rootRef.current;
    const section = sectionRef.current;
    const heading = headingRef.current;
    // Without these variables the stylesheet shows the finished picture with the clouds open.
    if (!root || !section || !heading || !ready || reduced) return;

    const value: Record<Channel, number> = { p: 0, q: 0, r: 0, x: 0, y: 0 };
    const goal = { ...value };
    const channels = Object.keys(EASING) as Channel[];
    let visible = false;
    let frame = 0;
    let last = 0;

    const aim = () => {
      const viewport = window.innerHeight;
      const box = root.getBoundingClientRect();
      const text = heading.getBoundingClientRect();
      goal.p = arrival(box.top, section.offsetHeight, viewport);
      goal.q = reveal((text.top + text.bottom) / 2, viewport);
      goal.r = Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - viewport)));
    };
    const paint = () => channels.forEach((key) => root.style.setProperty(`--${key}`, value[key].toFixed(4)));
    const tick = (now: number) => {
      frame = 0;
      // Scaled by real time, so the clouds are not late on a phone that drops frames.
      const frames = Math.min(12, Math.max(0.5, (now - (last || now - 17)) / 16.7));
      last = now;
      aim();
      let distance = 0;
      for (const key of channels) {
        value[key] += (goal[key] - value[key]) * (1 - Math.pow(1 - EASING[key], frames));
        distance += Math.abs(goal[key] - value[key]);
      }
      paint();
      if (visible && distance > 0.002) wake();
      else last = 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const onScroll = () => {
      if (visible) wake();
    };
    const onPointerMove = (event: PointerEvent) => {
      goal.x = (event.clientX / window.innerWidth) * 2 - 1;
      goal.y = (event.clientY / window.innerHeight) * 2 - 1;
      wake();
    };
    const onPointerLeave = () => {
      goal.x = goal.y = 0;
      wake();
    };

    // Start where the page already is, so a reload halfway down does not replay the opening.
    aim();
    Object.assign(value, goal);
    paint();

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
    });
    observer.observe(root);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (finePointer) {
      root.addEventListener("pointermove", onPointerMove);
      root.addEventListener("pointerleave", onPointerLeave);
    }
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerleave", onPointerLeave);
      channels.forEach((key) => root.style.removeProperty(`--${key}`));
    };
  }, [ready, reduced]);

  return (
    <div ref={rootRef} className={`${styles.landscape} ${ground === "cream" ? styles.cream : ""}`}>
      <div className={styles.art} aria-hidden="true">
        <div className={styles.view}>
          <div className={`${styles.layer} ${styles.sky}`}><Layer name="sky" /></div>
          <div className={styles.sunFrame}><div className={styles.sun} /></div>
          <div className={`${styles.layer} ${styles.cloud}`}><Layer name="cloud" /></div>
          <div className={`${styles.layer} ${styles.coast}`}><Layer name="mid" /></div>
        </div>
        <div className={styles.floor}><Layer name="floor" phoneUpTo={950} /></div>
        <div className={styles.view}>
          <div className={`${styles.layer} ${styles.forest}`}><Layer name="fore" /></div>
        </div>
        <div className={styles.shade} />
      </div>

      <section ref={sectionRef} id="page-closing" className={styles.scene} aria-labelledby="page-closing-title">
        <h2 ref={headingRef} id="page-closing-title">{title}</h2>
        <Link href={href} className={styles.cta}>
          <span className={styles.ctaFill} aria-hidden="true" />
          <span className={styles.ctaLabel}>{buttonLabel}</span>
          <span className={styles.ctaArrow} aria-hidden="true"><Arrow /><Arrow /></span>
        </Link>
      </section>

      <div className={styles.veil} aria-hidden="true">
        {["puff2", "puff1", "puff3"].map((name) => (
          <div key={name} className={`${styles.puff} ${styles[name]}`}>
            <img src={`${ART}/${name}.webp`} alt="" loading="lazy" />
          </div>
        ))}
      </div>

      {children}
    </div>
  );
}
