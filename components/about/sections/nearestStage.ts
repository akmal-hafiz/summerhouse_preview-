export type Spot = { x: number; y: number };

/** The stage a dragged glass belongs to. The stages stand in a column, so up and down count more than left and right. */
export function nearestStage(spot: Spot, marks: Spot[]) {
  const far = marks.map((mark) => Math.hypot(mark.x - spot.x, (mark.y - spot.y) * 3));
  return far.indexOf(Math.min(...far));
}
