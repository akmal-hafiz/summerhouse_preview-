const ease = (value: number) => {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
};

/** How far the closing section has come into view: 0 as its top enters the screen, 1 once it has settled. */
export function arrival(top: number, height: number, viewport: number): number {
  return ease((viewport - top) / (height * 0.92));
}

/** How far the clouds have opened: 0 while the heading enters the screen, 1 once its middle is at 45% of the screen. */
export function reveal(middle: number, viewport: number): number {
  return ease((viewport * 0.95 - middle) / (viewport * 0.5));
}
