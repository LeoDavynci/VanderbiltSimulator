// St. Augustine's Chapel interior in meters on the building's own grid (u toward the altar, w to the right when facing it), y from the nave floor.
// Read from flat views of one 2021 panorama, scaled by the fitted exterior. The ribs and the platform steps are straight.
export type Span = readonly [number, number];
export type Side = -1 | 1;

export const CHAPEL = {
  axis: 21,
  half: 4.05, // from the middle to where the roof would meet the floor
  nave: { u: [-276, -257] as Span, ridge: 9.54 },
  front: { u: [-281, -276] as Span, ridge: 7.4 },
  ribs: { u: [-276, -271.1, -266.2, -261.2, -257.4], width: 0.28, depth: 0.32, foot: 0.62, shoe: [0.5, 0.68] as Span },
  knee: { half: 3.64, height: 0.6, sill: 0.75, lip: 0.12 },
  platform: { u: [-262.25, -261.05] as Span, risers: 4, top: 0.63 },
  reredos: { u: -258.45, width: 2.73, top: 2.85, thickness: 0.16, base: 0.17 }, // top is above the platform
  cross: { height: 0.68, width: 0.36, y: 2.65 },
  // t is measured down the slope from the ridge.
  skylight: { u: [-260.9, -259.6] as Span, t: [0.6, 6.45] as Span, panes: 8, depth: 0.22 },
  eastWindow: { bottom: 5.58, inset: 0.1, bar: 7.5 },
  opening: { u: [-269.7, -267.65] as Span, head: 2.57, back: 16.4 },
  door: { u: -268.66, width: 1, height: 2.1 },
  // u of the middle of each pew, front row first. The left side leaves the cross aisle to the door free.
  pews: { aisle: 1.6, length: 2.4, pitch: 0.9, seat: 0.45, back: 0.86, u: [-0.3, 0.25] as Span,
    right: [-265.2, 12] as const, left: [[-265.2, 3], [-270.2, 7]] as const },
  pendants: { side: [-263.7, -268.7, -273.5], sideW: 1.375, sideY: 4.65, nave: [-266.2, -271.1], naveY: 6.35, front: -278.5, frontY: 4.4, height: 0.8, radius: 0.12 },
  vents: { u: [-259.4, -262.05, -265.25, -268.5, -274.6], t: 6.45, size: [1, 0.15] as const },
} as const;

const C = CHAPEL;
/** Length of a roof slope from the ridge to the floor line. */
export const slopeLength = (ridge: number): number => Math.hypot(C.half, ridge);
/** How far down the slope from the ridge the height y is. */
export const slopeAt = (ridge: number, y: number): number => slopeLength(ridge) * (1 - y / ridge);
/** Half the width between the roof slopes at height y. */
export const halfAt = (ridge: number, y: number): number => C.half * (1 - y / ridge);
/** [w, y] of a spot t meters down one slope, `inside` meters into the room. */
export function onSlope(ridge: number, side: Side, t: number, inside = 0): [number, number] {
  const l = slopeLength(ridge);
  return [C.axis + side * (C.half * t - ridge * inside) / l, ridge - (ridge * t + C.half * inside) / l];
}
/** Every pew as its middle u, its side, and its w span. */
export const PEWS: readonly { u: number; side: Side; w: Span }[] = ([[1, [C.pews.right]], [-1, C.pews.left]] as const).flatMap(([side, runs]) =>
  runs.flatMap(([first, count]) => Array.from({ length: count }, (_, i) => {
    const near = C.axis + side * C.pews.aisle / 2, far = near + side * C.pews.length;
    return { u: first - i * C.pews.pitch, side, w: [Math.min(near, far), Math.max(near, far)] as Span };
  })));
