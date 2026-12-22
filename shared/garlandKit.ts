import type { Massing, Slab, SlabTone } from "./buildingSpecs";

// Building blocks for Garland Hall's walls: parts placed relative to a wall plane, and real openings with reveals, frames and
// reflective panes. Everything repeated is a single quad (Slab.only), so a window costs about 30 triangles.
type Span = readonly [number, number];
type Side = NonNullable<Slab["only"]>;
/** A wall plane in the grid frame: a "w" wall stands at w = at and runs along u, a "u" wall the other way. out is its outward sign. */
export interface Wall { axis: "u" | "w"; at: number; out: 1 | -1 }
export type WindowCuts = NonNullable<Massing["windowCuts"]>;

const round = (v: number): number => Math.round(v * 1000) / 1000;
const pair = (a: number, b: number): [number, number] => a <= b ? [round(a), round(b)] : [round(b), round(a)];

/** The slab covering along and depth (meters outward from the wall, negative is into the building). */
export function onWall(wall: Wall, along: Span, depth: Span, y0: number, h: number, look: Partial<Slab>): Slab {
  const across = pair(wall.at + wall.out * depth[0], wall.at + wall.out * depth[1]), run = pair(along[0], along[1]);
  return { u: wall.axis === "w" ? run : across, w: wall.axis === "w" ? across : run, y0: round(y0), h: round(h), ...look };
}
const outward = (wall: Wall): Side => `${wall.out > 0 ? "+" : "-"}${wall.axis}`;
const sideways = (wall: Wall, sign: 1 | -1): Side => `${sign > 0 ? "+" : "-"}${wall.axis === "w" ? "u" : "w"}`;

/** One flat quad facing out of the wall, d meters proud of it. */
export const quad = (wall: Wall, along: Span, d: number, y0: number, h: number, tone: SlabTone): Slab =>
  onWall(wall, along, [d - 0.02, d], y0, h, { tone, only: outward(wall) });
/** One reflective pane. clear: opacity at right angles; calm: 0..0.9, how much weaker the reflection is. */
export const pane = (wall: Wall, along: Span, d: number, y0: number, h: number, tone: SlabTone, clear: number, calm = 0): Slab =>
  ({ ...quad(wall, along, d, y0, h, tone), mirror: { clear, ...(calm ? { calm } : {}) } });

export interface Opening {
  c: number; y: number; width: number; height: number;
  depth: number; // how far the glass sits behind the wall face
  reveal: SlabTone; // sides, head and foot of the hole
  frame?: number; // dark frame width round the glass
  bars?: number[]; // cross bars at these fractions of the height
  posts?: number[]; // uprights at these fractions of the width
  bar?: number; // bar and post width
  glass: SlabTone; // what shows through the glass
  shade?: Span; // a pale blind over this share of the height
  clear?: number; calm?: number;
  sill?: { tone: SlabTone; over: number; out: number; h: number };
  proud?: number; // no hole: the window stands this far in front of the wall (over the ashlar ground storey)
}

/** A window set into a real hole in the wall. Pushes its parts and the hole. */
export function addOpening(slabs: Slab[], cuts: WindowCuts, wall: Wall, o: Opening): void {
  const a = o.c - o.width / 2, b = o.c + o.width / 2, top = o.y + o.height, back = o.proud === undefined ? -o.depth : o.proud;
  const frame = o.frame ?? 0.06, bar = o.bar ?? 0.05;
  if (o.proud === undefined) {
    cuts.push({ u: round(wall.axis === "w" ? o.c : wall.at), w: round(wall.axis === "w" ? wall.at : o.c), y: round(o.y), width: round(o.width), height: round(o.height) });
    const reach: Span = [back - 0.01, 0.005];
    slabs.push(onWall(wall, [a - 0.02, a], reach, o.y, o.height, { tone: o.reveal, only: sideways(wall, 1) }));
    slabs.push(onWall(wall, [b, b + 0.02], reach, o.y, o.height, { tone: o.reveal, only: sideways(wall, -1) }));
    slabs.push(onWall(wall, [a, b], reach, top, 0.03, { tone: o.reveal })); // the head is seen from below
  }
  slabs.push(quad(wall, [a, b], back, o.y, o.height, "garlandBlack")); // frame, with the lights laid over it
  const ys = [0, ...(o.bars ?? []), 1].map((f) => o.y + frame + f * (o.height - 2 * frame));
  const xs = [0, ...(o.posts ?? []), 1].map((f) => a + frame + f * (o.width - 2 * frame));
  for (let i = 1; i < xs.length; i++) for (let j = 1; j < ys.length; j++) {
    const lights: Span = [xs[i - 1]! + (i > 1 ? bar / 2 : 0), xs[i]! - (i < xs.length - 1 ? bar / 2 : 0)];
    const y0 = ys[j - 1]! + (j > 1 ? bar / 2 : 0), y1 = ys[j]! - (j < ys.length - 1 ? bar / 2 : 0);
    const mid = ((y0 + y1) / 2 - o.y) / o.height, shaded = o.shade && mid >= o.shade[0] && mid <= o.shade[1];
    slabs.push(quad(wall, lights, back + 0.012, y0, y1 - y0, shaded ? "garlandShade" : o.glass));
    slabs.push(pane(wall, lights, back + 0.03, y0, y1 - y0, shaded ? "garlandShade" : o.glass, o.clear ?? 0.7, o.calm));
  }
  if (o.sill) slabs.push(onWall(wall, [a - o.sill.over, b + o.sill.over], [Math.min(0, back), (o.proud ?? 0) + o.sill.out], o.y - o.sill.h, o.sill.h, { tone: o.sill.tone }));
}

/** Upright round post drawn as two boxes a quarter turn of an octagon apart. */
export const roundPost = (u: number, w: number, r: number, y0: number, h: number, tone: SlabTone): Slab[] =>
  [0, 45].map((turn) => ({ u: pair(u - r * 0.924, u + r * 0.924), w: pair(w - r * 0.383, w + r * 0.383), y0, h, tone, turn }))
    .flatMap((s) => [s, { ...s, turn: s.turn + 90 }]);

/** Carved limestone block of the brick piers, from the user's video: a foot course, a tall middle with two pointed shoulders and a
 *  dip between them, and a scroll at each end that flares out toward the foot. */
export function carvedBlock(wall: Wall, along: Span, d: number, y0: number, h: number): Slab[] {
  const c = (along[0] + along[1]) / 2, half = (along[1] - along[0]) / 2, tone: SlabTone = "garlandCarved";
  const at = (from: number, to: number, out: number, y: number, tall: number): Slab =>
    onWall(wall, [c + from * half, c + to * half], [-0.04, d + out], y0 + y * h, tall * h, { tone });
  const both = (from: number, to: number, out: number, y: number, tall: number): Slab[] => [at(from, to, out, y, tall), at(-to, -from, out, y, tall)];
  return [
    at(-0.74, 0.74, 0.12, 0, 0.76),
    ...both(0.1, 0.7, 0.12, 0.76, 0.1), ...both(0.2, 0.6, 0.12, 0.86, 0.08), ...both(0.3, 0.5, 0.12, 0.94, 0.06), // shoulders
    ...both(0.74, 1.14, 0.17, 0, 0.09), ...both(0.74, 1.05, 0.15, 0.09, 0.13), ...both(0.74, 0.98, 0.13, 0.22, 0.18), ...both(0.74, 0.94, 0.11, 0.4, 0.22), // scrolls
  ];
}
