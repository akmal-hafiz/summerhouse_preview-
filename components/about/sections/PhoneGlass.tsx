"use client";

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type RefObject } from "react";
import { nearestStage, type Spot } from "./nearestStage";
import { createTouchGlass, HELD, type TouchGlass } from "./TouchGlass";
import styles from "./StayCare.module.css";

type Props = {
  section: RefObject<HTMLElement | null>;
  photo: RefObject<HTMLElement | null>;
  active: number | null;
  near: number | null;
  /** A new photograph is still opening. */
  opening: boolean;
  onTouch: () => void;
  onNear: (index: number | null) => void;
  /** `from` is where the glass was let go, in the section. */
  onChoose: (index: number, from?: Spot) => void;
};
/** Height of the menu bar at the top of the screen, in px. */
const MENU = 76;
type Hold = { id: number; x: number; y: number; moved: boolean; edge: number; at: number };

/**
 * On a phone the glass rests on the chosen stage, and a finger can carry it to another.
 * It is an extra: the buttons beneath do the same, so this is hidden from screen readers.
 */
export default function PhoneGlass({ section, photo, active, near, opening, onTouch, onNear, onChoose }: Props) {
  const glass = useRef<TouchGlass>(null);
  const handle = useRef<HTMLDivElement>(null);
  const hold = useRef<Hold | null>(null);
  const resting = useRef(active ?? 0);
  const [lost, setLost] = useState(false);

  const inSection = (x: number, y: number): Spot => {
    const box = section.current!.getBoundingClientRect();
    return { x: x - box.left, y: y - box.top };
  };
  const marks = () => [...section.current!.querySelectorAll("[data-mark]")].map((mark) => {
    const box = mark.getBoundingClientRect();
    return inSection(box.left + box.width / 2, box.top + box.height / 2);
  });
  const settle = (index: number) => {
    resting.current = index;
    const spot = marks()[index];
    if (handle.current) handle.current.style.translate = `${spot.x}px ${spot.y}px`;
    glass.current?.rest(spot);
  };
  const letGo = () => {
    if (hold.current) cancelAnimationFrame(hold.current.edge);
    hold.current = null;
    onNear(null);
  };

  // A layout effect stops everything in the same step that takes the section away, even in the middle of a drag.
  useLayoutEffect(() => {
    const area = section.current!;
    let hint = 0, shown = false;
    // Without the glass the circle must go too, or it would swallow scrolls for nothing.
    const gone = () => { letGo(); glass.current = null; setLost(true); };
    const made = createTouchGlass(area, photo.current!, gone);
    if (!made) { gone(); return; }
    glass.current = made;
    settle(resting.current);
    const seen = new IntersectionObserver((entries) => {
      if (shown || !entries.some((entry) => entry.isIntersecting)) return;
      shown = true;
      made.place(marks()[resting.current]);
      // One small nudge says that it can be moved.
      hint = window.setTimeout(() => {
        if (hold.current) return;
        const spot = marks()[resting.current];
        made.rest({ x: spot.x, y: spot.y + 22 });
        hint = window.setTimeout(() => { if (!hold.current) settle(resting.current); }, 240);
      }, 900);
    }, { threshold: 1 });
    area.querySelectorAll("[data-mark]").forEach((mark) => seen.observe(mark));
    const resized = new ResizeObserver(() => {
      // Turned in the middle of a drag: the glass stays in the hand, but what it bends has moved.
      if (hold.current) { made.refresh(); return; }
      settle(resting.current);
      if (shown) made.place(marks()[resting.current]);
    });
    resized.observe(area);
    return () => { clearTimeout(hint); letGo(); seen.disconnect(); resized.disconnect(); made.destroy(); glass.current = null; };
    // The glass is made once and reads the rest through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // A stage was tapped: the glass goes there.
  useEffect(() => {
    if (active !== null && !hold.current) settle(active);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);
  useEffect(() => glass.current?.marks(), [active, near]);
  useEffect(() => { if (!opening) glass.current?.refresh(); }, [opening]);

  // The glass floats above the fingertip, where it can be seen, and stays clear of the menu bar.
  const carried = (finger: Spot): Spot => {
    const width = section.current!.offsetWidth, at = inSection(finger.x, Math.max(finger.y - HELD - 4, MENU + HELD));
    return { x: Math.min(Math.max(at.x, HELD), width - HELD), y: at.y };
  };
  // Close to the top or bottom of a short screen the page moves along, so every stage can be reached.
  const follow = () => {
    const held = hold.current;
    if (!held) return;
    const top = section.current!.getBoundingClientRect().top, stages = marks();
    const up = stages[0].y + top < 110 ? Math.min(held.y - 170, 0) : 0;
    const down = stages[stages.length - 1].y + top > innerHeight - 50 ? Math.max(held.y - innerHeight + 90, 0) : 0;
    // At most 400 px a second, whatever the screen's refresh rate.
    const now = performance.now(), passed = held.at ? Math.min(now - held.at, 50) / 1000 : 0;
    held.at = now;
    if (up || down) scrollBy({ top: Math.max(-400, Math.min(400, (up + down) * 7)) * passed, behavior: "instant" });
    const spot = carried(held);
    glass.current?.carry(spot);
    onNear(nearestStage(spot, stages));
    held.edge = requestAnimationFrame(follow);
  };
  const drop = (event: PointerEvent, choose: boolean) => {
    const held = hold.current;
    if (held?.id !== event.pointerId) return;
    letGo();
    const index = choose && held.moved ? nearestStage(carried({ x: event.clientX, y: event.clientY }), marks()) : resting.current;
    const from = held.moved ? glass.current?.at : undefined;
    settle(index);
    if (choose) onChoose(index, from);
  };

  if (lost) return null;
  return (
    <div
      ref={handle} className={styles.handle} data-glass-handle aria-hidden="true"
      onPointerDown={(event) => {
        if (hold.current || !event.isPrimary) return;
        hold.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, edge: 0, at: 0 };
        event.currentTarget.setPointerCapture(event.pointerId);
        onTouch();
      }}
      onPointerMove={(event) => {
        const held = hold.current;
        if (held?.id !== event.pointerId) return;
        // A finger that only trembles is a tap.
        if (!held.moved && Math.hypot(event.clientX - held.x, event.clientY - held.y) < 6) return;
        held.x = event.clientX;
        held.y = event.clientY;
        if (!held.moved) { held.moved = true; follow(); }
      }}
      onPointerUp={(event) => drop(event, true)}
      onPointerCancel={(event) => drop(event, false)}
    />
  );
}
