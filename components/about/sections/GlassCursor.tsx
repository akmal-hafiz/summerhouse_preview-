"use client";

import { useEffect, useRef, type RefObject } from "react";
import { createGlass, paintSection } from "./glassLens";
import styles from "./StayCare.module.css";

type Point = { x: number; y: number };

const RADIUS = 66;
/** Room around the glass for its shadow and for the stretch while it moves. */
const SIDE = RADIUS * 2 * 1.75;
const FLAT = { x: 0, y: 0, radius: RADIUS, scale: 1, presence: 0, stretch: 1, dirX: 1, dirY: 0, tiltX: 0, tiltY: 0 };

/** Clear glass on the pointer. Without WebGL2 nothing is drawn and the ordinary cursor remains. */
export default function GlassCursor({ shown, target, section, photos, still, pressed }: {
  shown: boolean;
  target: RefObject<Point>;
  section: RefObject<HTMLElement | null>;
  /** Changes when the photographs in the frame change, so the glass bends the current one. */
  photos: string;
  still: boolean;
  pressed: number;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const live = useRef({ shown, photos, still, pressed });
  const wake = useRef<() => void>(() => {});
  useEffect(() => { live.current = { shown, photos, still, pressed }; wake.current(); });

  useEffect(() => {
    // Held here: React empties the refs before it stops the last frame.
    const canvas = document.createElement("canvas"), area = section.current!, mount = holder.current!;
    const glass = createGlass(canvas);
    if (!glass) return;
    mount.append(canvas);
    const ratio = devicePixelRatio > 1.5 ? 3 : 2;
    canvas.style.width = canvas.style.height = `${SIDE}px`;
    canvas.width = canvas.height = Math.round(SIDE * ratio);

    const s = { x: 0, y: 0, vx: 0, vy: 0, scale: 0.4, vscale: 0, stretch: 1, vstretch: 0, tiltX: 0, vtiltX: 0, tiltY: 0, vtiltY: 0, presence: 0, dirX: 1, dirY: 0 };
    type Sprung = "scale" | "stretch" | "tiltX" | "tiltY";
    let raf = 0, last = 0, visible = false, warm = false, stale = true, paintedAt = 0, seen = "", press = live.current.pressed;
    const spring = (key: Sprung, to: number, omega: number, zeta: number, h: number) => {
      const v = `v${key}` as `v${Sprung}`;
      s[v] += (omega * omega * (to - s[key]) - 2 * zeta * omega * s[v]) * h;
      s[key] += s[v] * h;
    };
    const paint = (now: number) => {
      const { picture, width, height } = paintSection(area, Math.min(2, Math.sqrt(8e6 / (area.offsetWidth * area.offsetHeight))));
      glass.setPage(picture, width, height);
      stale = false; paintedAt = now; seen = live.current.photos;
    };
    const frame = (now: number) => {
      raf = 0;
      if (glass.failed()) { canvas.remove(); return; }
      // The page is being left: nothing has a size any more.
      if (!area.offsetWidth) return;
      if (!glass.ready()) { raf = requestAnimationFrame(frame); return; }
      // Drawn once unseen: the graphics card prepares on the first drawing, and that is the slow one.
      if (!warm) { warm = true; paint(now); glass.draw(FLAT); }
      const { shown: on, photos: current, still: calm, pressed: taps } = live.current;
      const dt = Math.min((now - last) / 1000, 0.05) || 0.016;
      last = now;
      const goal = target.current;
      if (on && !visible) {
        stale = true; paintedAt = 0;
        if (s.presence < 0.02) { s.x = goal.x; s.y = goal.y; s.vx = s.vy = 0; s.scale = calm ? 1 : 0.4; }
      }
      visible = on;
      // The glass bends one picture for as long as it can: painting it is the slow part.
      if (on && (stale || seen !== current) && now - paintedAt > 150) paint(now);
      if (taps !== press) { press = taps; if (!calm) { s.vscale -= 5; s.vstretch += 3; } }
      const steps = Math.max(1, Math.ceil(dt * 240)), h = dt / steps;
      for (let i = 0; i < steps; i++) {
        if (calm) { s.x = goal.x; s.y = goal.y; s.vx = s.vy = 0; } else {
          s.vx += (17 * 17 * (goal.x - s.x) - 2 * 0.86 * 17 * s.vx) * h;
          s.vy += (17 * 17 * (goal.y - s.y) - 2 * 0.86 * 17 * s.vy) * h;
          s.x += s.vx * h; s.y += s.vy * h;
        }
        const speed = Math.hypot(s.vx, s.vy), lean = (v: number) => (calm ? 0 : Math.max(-0.45, Math.min(0.45, v * 0.0003)));
        if (speed > 8) { s.dirX = s.vx / speed; s.dirY = s.vy / speed; }
        spring("stretch", calm ? 1 : 1 + Math.min(speed / 2400, 0.34), 13, 0.36, h);
        spring("tiltX", lean(s.vy), 9, 0.5, h);
        spring("tiltY", lean(s.vx), 9, 0.5, h);
        spring("scale", on || calm ? 1 : 0.55, on ? 12 : 16, on ? 0.55 : 1, h);
      }
      s.presence += ((on ? 1 : 0) - s.presence) * (1 - Math.exp(-dt / (on ? 0.07 : 0.055)));
      const box = area.getBoundingClientRect();
      mount.style.translate = `${s.x}px ${s.y}px`;
      if (!on && s.presence < 0.005) { s.presence = 0; glass.draw(FLAT); return; }
      glass.draw({ ...s, x: s.x - box.left, y: s.y - box.top, radius: RADIUS });
      const moving = Math.hypot(s.vx, s.vy) > 0.5 || Math.hypot(goal.x - s.x, goal.y - s.y) > 0.05
        || Math.abs(s.vscale) + Math.abs(s.vstretch) + Math.abs(s.vtiltX) + Math.abs(s.vtiltY) > 0.01;
      if (!on || moving || stale || seen !== current || s.presence < 0.995) raf = requestAnimationFrame(frame);
    };
    wake.current = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const move = () => { if (live.current.shown) wake.current(); };
    // The photograph drifts as the page scrolls, and a new width moves the words.
    const repaint = () => { stale = true; move(); };
    const resized = new ResizeObserver(repaint);
    resized.observe(area);
    document.fonts.ready.then(repaint);
    addEventListener("pointermove", move, { passive: true });
    addEventListener("scroll", repaint, { passive: true });
    wake.current();
    return () => {
      cancelAnimationFrame(raf);
      wake.current = () => {};
      resized.disconnect();
      removeEventListener("pointermove", move);
      removeEventListener("scroll", repaint);
      glass.destroy();
      canvas.remove();
    };
  }, [section, target]);

  return <div ref={holder} className={styles.glass} aria-hidden="true" />;
}
