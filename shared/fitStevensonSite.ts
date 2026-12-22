// Site of the former Stevenson Center 6, the physics and astronomy tower at the south end of the complex. Vanderbilt's construction
// notices of 2026 (news.vanderbilt.edu 27 Aug 2026, vanderbilt.edu/refd/news) say the tower is down to grade and that foundation
// work, grade beams, perimeter walls and waterproofing is under way. The new building is due in 2028 or 2029 and is not drawn.
// The layout of the foundation is an estimate on the old footprint. The excavator is in the user's video IMG_5732.
// Grid 5.5 of the complex, heights in metres above its base. The ground here lies 1.4 to 2.1 m up.
import type { FittedBeam, Pavement, Slab, Volume } from "./buildingSpecs";

type Span = [number, number];
const MAT = { u: [-438, -400] as Span, w: [88.5, 104] as Span, top: 2.35 };
const steps = (from: number, to: number, n: number): number[] => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
const rect = (u: Span, w: Span): [number, number][] => [[u[0], w[0]], [u[1], w[0]], [u[1], w[1]], [u[0], w[1]]];

export const STV_SITE_VOLUMES: Volume[] = [
  { u: MAT.u, w: MAT.w, eave: MAT.top, roof: "flat", solidWall: "towerConcrete", roofColor: "membrane" },
];

/** Bars standing out of fresh concrete, in a row along w at one u. */
const rebar = (u: number, w: Span, y0: number, h: number): Slab[] =>
  steps(w[0], w[1], Math.round((w[1] - w[0]) / 0.45)).map((p): Slab => ({ u: [u - 0.015, u + 0.015], w: [p - 0.015, p + 0.015], y0, h, tone: "stvRebar" }));

// Tracked excavator on the dirt beside the mat, its arm folded toward it.
const DIGGER = { u: -421, w: 84.4, y: 1.8 };
const digger: Slab[] = [
  ...[-1.05, 1.05].map((o): Slab => ({ u: [DIGGER.u - 1.9, DIGGER.u + 1.9], w: [DIGGER.w + o - 0.3, DIGGER.w + o + 0.3], y0: DIGGER.y - 0.2, h: 1, tone: "iron" })),
  { u: [DIGGER.u - 1.6, DIGGER.u + 1.3], w: [DIGGER.w - 1.2, DIGGER.w + 1.2], y0: DIGGER.y + 0.95, h: 1, tone: "recYellow" },
  { u: [DIGGER.u + 0.1, DIGGER.u + 1.4], w: [DIGGER.w - 1.2, DIGGER.w - 0.2], y0: DIGGER.y + 1.95, h: 0.95, tone: "stvGlass" },
  { u: [DIGGER.u, DIGGER.u + 1.5], w: [DIGGER.w - 1.25, DIGGER.w - 0.15], y0: DIGGER.y + 2.9, h: 0.1, tone: "recYellow" },
  { u: [DIGGER.u + 4.5, DIGGER.u + 5.3], w: [DIGGER.w - 0.35, DIGGER.w + 0.75], y0: DIGGER.y - 0.1, h: 0.75, tone: "iron" }, // bucket
];
export const STV_SITE_BEAMS: FittedBeam[] = ([
  [[DIGGER.u + 1.1, DIGGER.w + 0.3, DIGGER.y + 1.7], [DIGGER.u + 3.6, DIGGER.w + 0.3, DIGGER.y + 4.6], 0.42],
  [[DIGGER.u + 3.5, DIGGER.w + 0.3, DIGGER.y + 4.7], [DIGGER.u + 5, DIGGER.w + 0.3, DIGGER.y + 0.5], 0.32],
] as const).map(([from, to, size]) => ({ from: [...from], to: [...to], width: size, depth: size, tone: "recYellow" }));

export const STV_SITE_SLABS: Slab[] = [
  // Grade beams across the mat both ways.
  ...steps(MAT.u[0] + 0.4, MAT.u[1] - 0.4, 6).map((u): Slab => ({ u: [u - 0.3, u + 0.3], w: MAT.w, y0: MAT.top - 0.1, h: 0.5, tone: "towerConcrete" })),
  ...steps(MAT.w[0] + 0.4, MAT.w[1] - 0.4, 3).map((w): Slab => ({ u: MAT.u, w: [w - 0.3, w + 0.3], y0: MAT.top - 0.1, h: 0.48, tone: "towerConcrete" })),
  // Perimeter walls up on the south and part of the west side, with black waterproofing outside and bars above.
  { u: [MAT.u[0] - 0.35, MAT.u[0]], w: [88.2, 104], y0: 1, h: 3.4, tone: "towerConcrete" },
  { u: [MAT.u[0] - 0.41, MAT.u[0] - 0.35], w: [88.2, 104], y0: 1, h: 2.7, tone: "slate" },
  { u: [MAT.u[0], -424], w: [88.2, 88.5], y0: 1, h: 3.4, tone: "towerConcrete" },
  { u: [MAT.u[0], -424], w: [88.13, 88.2], y0: 1, h: 2.7, tone: "slate" },
  ...rebar(MAT.u[0] - 0.18, [88.6, 103.6], 4.4, 0.8),
  // Column starts where the beams cross.
  ...steps(MAT.u[0] + 0.4, MAT.u[1] - 0.4, 6).slice(1).flatMap((u) => steps(MAT.w[0] + 0.4, MAT.w[1] - 0.4, 3).flatMap((w): Slab[] => [-0.2, 0.2].flatMap((a) => [-0.2, 0.2].map((b): Slab => ({ u: [u + a - 0.02, u + a + 0.02], w: [w + b - 0.02, w + b + 0.02], y0: MAT.top + 0.4, h: 1.3, tone: "stvRebar" }))))),
  ...digger,
  // Plain concrete on the side of the glass stair that stood against the tower. The finish is not seen in any source.
  { u: [-395.25, -395.1], w: [93.7, 101.1], y0: 1, h: 29.3, tone: "towerConcrete" },
];

export const STV_SITE_PAVEMENTS: Pavement[] = [
  { points: rect([-444, -396.2], [81.5, MAT.w[0]]), tone: "mulch" },
  { points: rect([-444, MAT.u[0]], [MAT.w[0], MAT.w[1]]), tone: "mulch" },
  { points: rect([MAT.u[1], -396.2], [MAT.w[0], MAT.w[1]]), tone: "mulch" },
  { points: rect([-444, -396.2], [MAT.w[1], 108]), tone: "mulch" },
];
