/* The glass for phones. It rests on the chosen stage, and a finger can carry it to another.
   It lives inside the section, so it scrolls with the page, and it draws only while something moves. */
import { createGlass, paintMarks, paintSection } from "./glassLens";
import type { Spot } from "./nearestStage";

export type TouchGlass = NonNullable<ReturnType<typeof createTouchGlass>>;

/** Radius in the hand and at rest, in px. In the hand it is nearly the size of the desktop glass. */
export const HELD = 58, REST = 30;
const MARGIN = 1.75;

/** `onLost` is called when the graphics card gives the glass up. */
export function createTouchGlass(area: HTMLElement, photo: HTMLElement, onLost: () => void) {
  const canvas = document.createElement("canvas"), glass = createGlass(canvas);
  if (!glass) return null;
  const side = HELD * 2 * MARGIN;
  // The same number of pixels at every size: the small resting glass is drawn twice as fine, so its rim stays clean.
  canvas.width = canvas.height = Math.round(side * Math.min(devicePixelRatio, 3));
  canvas.style.cssText = `position:absolute;z-index:3;top:0;left:0;width:${side}px;height:${side}px;max-width:none;pointer-events:none`;
  area.append(canvas);

  const small = REST / HELD;
  const flat = { x: 0, y: 0, radius: HELD, scale: 1, presence: 0, stretch: 1, dirX: 1, dirY: 0, tiltX: 0, tiltY: 0 };
  const s = { x: 0, y: 0, vx: 0, vy: 0, scale: 0.2, vscale: 0, stretch: 1, vstretch: 0, tiltX: 0, vtiltX: 0, tiltY: 0, vtiltY: 0, presence: 0, dirX: 1, dirY: 0 };
  let goal: Spot = { x: 0, y: 0 }, pace = 11, size = small, on = false, raf = 0, last = 0, warm = false, gone = false;
  let stale = true, paintedAt = 0, later = 0, marks = 0;

  const spring = (key: "scale" | "stretch" | "tiltX" | "tiltY", to: number, omega: number, zeta: number, h: number) => {
    const v = `v${key}` as "vscale";
    s[v] += (omega * omega * (to - s[key]) - 2 * zeta * omega * s[v]) * h;
    s[key] += s[v] * h;
  };
  const overPhoto = () => {
    const a = area.getBoundingClientRect(), f = photo.getBoundingClientRect(), r = HELD * s.scale, x = s.x + a.left, y = s.y + a.top;
    return x + r > f.left && x - r < f.right && y + r > f.top && y - r < f.bottom;
  };
  const lose = () => { if (gone) return; gone = true; canvas.remove(); onLost(); };
  canvas.addEventListener("webglcontextlost", lose);
  const frame = (now: number) => {
    raf = 0;
    if (gone || !area.offsetWidth) return;
    if (glass.failed()) { lose(); return; }
    if (!glass.ready()) { raf = requestAnimationFrame(frame); return; }
    // The picture is repainted only for what can be seen through the glass.
    const changing = size === 1 && area.querySelectorAll("[data-glass-layer]").length > 1 && overPhoto();
    if (!warm || stale || (changing && now - paintedAt > 50)) {
      const { picture, width, height } = paintSection(area, 2);
      glass.setPage(picture, width, height);
      stale = false; paintedAt = now;
      if (!warm) { warm = true; glass.draw(flat, side); }
    }
    const dt = Math.min((now - last) / 1000, 0.05) || 0.016;
    last = now;
    const steps = Math.max(1, Math.ceil(dt * 240)), h = dt / steps;
    for (let i = 0; i < steps; i++) {
      s.vx += (pace * pace * (goal.x - s.x) - 2 * 0.84 * pace * s.vx) * h;
      s.vy += (pace * pace * (goal.y - s.y) - 2 * 0.84 * pace * s.vy) * h;
      s.x += s.vx * h; s.y += s.vy * h;
      const v = Math.hypot(s.vx, s.vy), lean = (a: number) => Math.max(-0.16, Math.min(0.16, a * 0.0003));
      if (v > 8) { s.dirX = s.vx / v; s.dirY = s.vy / v; }
      spring("stretch", 1 + Math.min(v / 4000, 0.12), 13, 0.4, h);
      spring("tiltX", lean(s.vy), 9, 0.5, h);
      spring("tiltY", lean(s.vx), 9, 0.5, h);
      spring("scale", on ? size : small * 1.3, 13, 0.62, h);
    }
    s.presence += ((on ? 1 : 0) - s.presence) * (1 - Math.exp(-dt / 0.07));
    const css = side * Math.max(s.scale, 0.05);
    canvas.style.transform = `translate(${s.x - side / 2}px, ${s.y - side / 2}px) scale(${css / side})`;
    glass.draw({ ...s, radius: HELD, presence: s.presence > 0.995 ? 1 : s.presence }, css, s.scale < 0.75 ? 2 : 1);
    const moving = Math.hypot(s.vx, s.vy) > 0.5 || Math.hypot(goal.x - s.x, goal.y - s.y) > 0.05 || Math.abs(s.scale - size) > 0.001
      || Math.abs(s.vscale) + Math.abs(s.vstretch) + Math.abs(s.vtiltX) + Math.abs(s.vtiltY) > 0.01;
    if (moving || changing || stale || (on && s.presence < 0.995) || (!on && s.presence > 0.005)) raf = requestAnimationFrame(frame);
  };
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  // Scrolling tilts the photograph. It is painted again once the page is still, ready for the next touch.
  const soon = (wait: number) => { clearTimeout(later); later = window.setTimeout(() => { stale = true; wake(); }, wait); };
  // Far from the screen there is nothing to prepare: the scroll that brings the section back does it.
  const scrolled = () => { const box = area.getBoundingClientRect(); if (box.bottom > 0 && box.top < innerHeight) soon(180); };
  addEventListener("scroll", scrolled, { passive: true });
  document.fonts.ready.then(() => { stale = true; wake(); });
  wake();

  return {
    /** Appears here. */
    place(spot: Spot) { s.x = goal.x = spot.x; s.y = goal.y = spot.y; s.vx = s.vy = 0; if (!on) s.scale = small * 0.5; on = true; stale = true; wake(); },
    /** Travels here and rests. */
    rest(spot: Spot) { goal = spot; pace = 10; size = small; wake(); },
    /** Grows and follows the finger. */
    carry(spot: Spot) { goal = spot; pace = 26; size = 1; wake(); },
    /** A "+" changes colour: repaint those now, and once more when the colour has settled. */
    marks() {
      const paint = () => { if (!warm || stale || gone) return; paintMarks(area, 2, glass.patch); glass.settle(); wake(); };
      clearTimeout(marks); paint(); marks = window.setTimeout(paint, 260);
    },
    /** The photograph has changed. */
    refresh() { soon(120); },
    get at(): Spot { return { x: s.x, y: s.y }; },
    destroy() { gone = true; clearTimeout(later); clearTimeout(marks); cancelAnimationFrame(raf); removeEventListener("scroll", scrolled); glass.destroy(); canvas.remove(); },
  };
}
