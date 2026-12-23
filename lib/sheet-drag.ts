/** Distance that always closes a sheet: 30% of its height, never more than a comfortable thumb travel. */
const CLOSE_RATIO = 0.3;
const CLOSE_MAX_PX = 180;
/** Flick speed in px per ms. */
const FLICK = 0.5;
const FLICK_MIN_PX = 16;

/** Whether letting go here closes the sheet. A finger already moving back up keeps it open. */
export function sheetDismisses({ offset, velocity, height }: { offset: number; velocity: number; height: number }) {
  if (velocity < -0.2) return false;
  return offset > Math.min(height * CLOSE_RATIO, CLOSE_MAX_PX) || (velocity > FLICK && offset > FLICK_MIN_PX);
}

/** Speed over the last moments of a drag; a finger that rested before letting go has none. */
export function releaseVelocity(samples: ReadonlyArray<{ y: number; t: number }>, now: number) {
  const last = samples[samples.length - 1];
  if (samples.length < 2 || now - last.t > 80) return 0;
  // A busy phone may report a touch only every 40ms, so the sample before the last one always counts.
  const first = samples.slice(0, -1).find((sample) => last.t - sample.t <= 80) ?? samples[samples.length - 2];
  return (last.y - first.y) / Math.max(1, last.t - first.t);
}
