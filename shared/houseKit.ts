import type { FeatureWindow, Fence, FittedDoor, Massing, Slab, SlabTone, Tube, Volume } from "./buildingSpecs";
import { join } from "./commonsHouseKit";
import { onFace, onWall, slab, unit, type Face, type Span } from "./scarrittKit";

// Parts of old Nashville houses: foursquares, bungalows and brick cottages. Every helper takes the wall it stands against (which way
// it looks, and where that wall line is) and returns massing lists. Put a house together with fitted().
// Grid: u runs north, w east. Heights are above the building base. Used by offcampus/scarritt-houses.ts and offcampus/rotc-block.ts.

export { onFace, onWall, slab, unit, type Face, type Span };
/** Plain walls made for these houses (CONFIG.facade.palette). Give a slab one as `facade` and it takes the same brick or stone. */
export type HouseWall = "brick_house_cream" | "brick_house_red" | "brick_house_crimson" | "brick_house_orange" | "brick_house_salmon" | "brick_house_buff" | "brick_house_tan" | "siding_house_grey" | "brick_house_brown" | "stone_house_brown" | "stone_house_pale" | "siding_house_white" | "siding_house_blue" | "siding_house_shingle";
type Part = Partial<Massing>;
/** Massing of one building from its parts: no plinth, real windows, closed eaves. */
export const fitted = (grid: number, ...parts: Part[]): Massing => {
  const { volumes = [], ...rest } = join(...parts);
  return { baseH: 0, closedEaves: true, modeledWindows: true, ...rest, grid, volumes };
};

const sign = (face: Face): 1 | -1 => (face === "N" || face === "E" ? 1 : -1);
const alongW = (face: Face): boolean => face === "N" || face === "S";
/** The point `out` metres in front of a wall, at c along it. */
export const inFront = (face: Face, at: number, out: number, c: number): [number, number] => (alongW(face) ? [at + sign(face) * out, c] : [c, at + sign(face) * out]);
/** A box in front of a wall, from `from` to `to` metres out. */
export const outBox = (face: Face, at: number, c: Span, [from, to]: Span, y0: number, h: number, tone: SlabTone, more: Partial<Slab> = {}): Slab => ({ ...onFace(face, at, c, y0, h, to, tone, -from), ...more });
/** The same box in one of the house walls. */
export const wallBox = (face: Face, at: number, c: Span, out: Span, y0: number, h: number, wall: HouseWall): Slab => outBox(face, at, c, out, y0, h, "stone", { facade: wall });

/** Body of a house: plain walls, no bands, the roof set on separately with eaves(). */
export const body = (u: Span, w: Span, eave: number, wall: HouseWall, more: Partial<Volume> = {}): Volume => ({ u, w, eave, roof: "flat", facade: wall, bands: [], floors: 1, ...more });
type RoofColor = NonNullable<Volume["roofColor"]>;
/** Hip roof with deep eaves: a boxed cornice of `drop` metres that stands `over` metres out from the walls, and the roof on top. rise is ridge over eave. */
export const hipRoof = (u: Span, w: Span, eave: number, rise: number, roofColor: RoofColor, { over = 0.7, drop = 0.22, trim = "white" }: { over?: number; drop?: number; trim?: Volume["solidWall"] } = {}): Volume => {
  const o = over - 0.3; // the roof itself hangs over 0.3
  return { u: [u[0] - o, u[1] + o], w: [w[0] - o, w[1] + o], y0: eave - drop, eave, ridge: rise, ridgeAlong: u[1] - u[0] > w[1] - w[0] ? "u" : "w", roof: "hip", roofColor, solidWall: trim, bands: [] };
};
/** Hip roof cut off by a flat deck, as on a foursquare. run is how far the slopes reach in from the walls. */
export const deckRoof = (u: Span, w: Span, eave: number, rise: number, run: number, roofColor: RoofColor, deck: RoofColor = "slate", over = 0.7): Volume => {
  const o = over - 0.35; // the slopes hang over 0.35
  return { u: [u[0] - o, u[1] + o], w: [w[0] - o, w[1] + o], y0: eave - 0.12, eave, ridge: rise, ridgeAlong: "u", roof: "hip", mansard: { run: run + o, deck, trim: "white", tiles: true }, roofColor, solidWall: "white", bands: [] };
};
/** Shed dormer: a low box with one roof plane that falls to its front. back is where it meets the main roof. */
export function shedDormer(face: "E" | "W", at: number, [u0, u1]: Span, y: number, height: number, back: number, rise: number, roofColor: RoofColor, lights: readonly number[], wall: HouseWall = "siding_house_white"): Part {
  const w: Span = face === "W" ? [at, back] : [back, at];
  return { volumes: [{ u: [u0, u1], w, y0: y, eave: y + height + (face === "W" ? 0 : rise), slopeW: face === "W" ? rise : -rise, roof: "flat", roofColor, facade: wall, bands: [] }], slabs: lights.flatMap((c) => panes(face, at, [c - 0.42, c + 0.42], y + 0.35, height - 0.55, 1, "white", { cols: 2 })) };
}
/** Gable roof over a box, with painted rake boards. The gable ends are one tone (solidWall in more), or masonry with `facade` and solidWall undefined. */
export const gableRoof = (u: Span, w: Span, eave: number, rise: number, ridgeAlong: "u" | "w", roofColor: RoofColor, more: Partial<Volume> = {}): Volume =>
  ({ u, w, y0: eave - 0.2, eave, ridge: rise, ridgeAlong, roof: "gable", roofColor, solidWall: "white", bands: [], gableTrim: 0.2, eaveOver: 0.45, rakeTone: "white", ...more });
/** Gable whose peak is clipped back by a small hip (jerkinhead). clip is the width of the flat cut across the gable. */
export const clippedGable = (u: Span, w: Span, eave: number, rise: number, ridgeAlong: "u" | "w", clip: number, roofColor: RoofColor, more: Partial<Volume> = {}): Volume[] => {
  const across: Span = ridgeAlong === "w" ? u : w, mid = (across[0] + across[1]) / 2, half = (across[1] - across[0]) / 2, low = rise * (1 - clip / 2 / half), top: Span = [mid - clip / 2 + 0.3, mid + clip / 2 - 0.3];
  const hip: Volume = { u: ridgeAlong === "w" ? top : u, w: ridgeAlong === "w" ? w : top, y0: eave + low - 0.1, eave: eave + low, ridge: rise - low, ridgeAlong, roof: "hip", roofColor, solidWall: "white", bands: [] };
  return [gableRoof(u, w, eave, low, ridgeAlong, roofColor, { ridgeFlat: clip, ridgeColor: roofColor, ...more }), hip];
};

/** Double hung window: many panes over one, painted frame, a sill slab under it. lights sets the sashes side by side. */
export function sash(face: Face, at: number, centers: readonly number[], y: number, height: number, width: number, lights = 1, { trim = "white", sill = "limestone", ...more }: Partial<FeatureWindow> & { trim?: never; sill?: SlabTone } | { trim?: SlabTone; sill?: SlabTone } = {}): Part {
  return {
    featureWindows: centers.map((c): FeatureWindow => ({ ...onWall(face, at, c), y, height, width, columns: lights, profile: "sash", glazing: "colonial", transomFraction: 0.5, trimTone: trim as SlabTone, trim: 0.11, ...more })),
    slabs: centers.map((c) => onFace(face, at, [c - width / 2 - 0.08, c + width / 2 + 0.08], y - 0.14, 0.14, 0.12, sill)),
  };
}

/** Painted window built from slabs: for dormers and door cases, where the roof or the door would crowd out a real one. cols and rows cut each upper sash. */
export function panes(face: Face, at: number, [a, b]: Span, y: number, height: number, lights: number, trim: SlabTone = "white", { cols = 0, rail = 0.5, glass = "garlandPane" }: { cols?: number; rail?: number; glass?: SlabTone } = {}): Slab[] {
  const bar = 0.09, wide = (b - a - bar) / lights, box = (c0: number, c1: number, y0: number, h: number, front: number, tone: SlabTone): Slab => outBox(face, at, [c0, c1], [0, front], y0, h, tone);
  return [
    box(a, b, y, height, 0.05, glass), box(a - 0.04, b + 0.04, y - 0.06, bar, 0.13, trim), box(a, b, y + height - bar, bar, 0.1, trim), box(a, b, y + height * rail - 0.03, 0.06, 0.08, trim),
    ...Array.from({ length: lights + 1 }, (_, i) => box(a + i * wide, a + i * wide + bar, y, height, 0.1, trim)),
    ...Array.from({ length: lights * cols }, (_, i) => { const c = a + bar / 2 + Math.floor(i / cols) * wide + ((i % cols + 1) * wide) / (cols + 1); return box(c - 0.015, c + 0.015, y + height * rail, height * (1 - rail), 0.07, trim); }),
  ];
}

export interface HouseDormer { face: Face; at: number; c: number; y: number; width: number; height: number; depth: number; rise: number; hip?: true; lights?: number; roof: RoofColor; wall?: Volume["solidWall"]; trim?: SlabTone; glass?: { y: number; height: number; width: number } }
/** Roof dormer: a small box whose front stands at `at` with a hip or gable roof, y its foot, windows across the front. */
export function dormer({ face, at, c, y, width, height, depth, rise, hip, lights = 2, roof, wall = "white", trim = "white", glass }: HouseDormer): Part {
  const box = onFace(face, at, [c - width / 2, c + width / 2], y, height, 0, "white", depth), g = glass ?? { y: 0.25, height: height - 0.45, width: width - 0.4 };
  const along = alongW(face) ? "u" : "w";
  return {
    volumes: [{ u: box.u, w: box.w, y0: y, eave: y + height, ridge: rise, ridgeAlong: along, roof: hip ? "hip" : "gable", roofColor: roof, solidWall: wall, bands: [], ...(hip ? {} : { gableTrim: 0.14, eaveOver: 0.35, rakeTone: "white" as const, gableTone: "white" as const }) }],
    slabs: panes(face, at, [c - g.width / 2, c + g.width / 2], y + g.y, g.height, lights, trim, { cols: 2 }),
  };
}

export interface HouseSteps { face: Face; at: number; c: number; width: number; top: number; foot: number; risers: number; tread?: number; tone?: SlabTone; rails?: SlabTone; railAt?: readonly number[]; pitch?: number }
/** Straight steps down from a floor edge, solid to the ground, with an optional hand rail on each side (railAt picks other places across the width). */
export function steps({ face, at, c, width, top, foot, risers, tread = 0.3, tone = "patio", rails, railAt, pitch = 0.14 }: HouseSteps): Part {
  const rise = (top - foot) / risers, span: Span = [c - width / 2, c + width / 2], run = (risers - 1) * tread;
  return {
    slabs: Array.from({ length: risers - 1 }, (_, i) => outBox(face, at, span, [i * tread - 0.02, (i + 1) * tread], foot - 0.4, top - rise * (i + 1) - foot + 0.4, tone)),
    fences: rails ? (railAt ?? [span[0] + 0.05, span[1] - 0.05]).map((s): Fence => ({ points: [inFront(face, at, 0, s), inFront(face, at, run, s)], y: [top, foot + rise], height: 0.92, pitch, tone: rails })) : [],
  };
}
/** Wooden brackets under a deep eave. y is the soffit. */
export const brackets = (face: Face, at: number, centers: readonly number[], y: number, reach = 0.55, tone: SlabTone = "white"): Slab[] => centers.map((c) => outBox(face, at, [c - 0.06, c + 0.06], [0, reach], y - 0.2, 0.2, tone));
/** Front door in a painted case with a glazed sidelight on each hand. at is the wall, y the threshold; leaf is the colour of the door, glass gives it one tall light. */
export function entry(face: Face, at: number, c: number, y: number, { width = 1, side = 0.4, height = 2.1, head = 0.35, trim = "white", leaf = "limestone", glass }: { width?: number; side?: number; height?: number; head?: number; trim?: SlabTone; leaf?: SlabTone; glass?: true } = {}): Part {
  const s = sign(face), half = width / 2 + 0.24 + side, front = at + s * 0.05;
  return {
    slabs: [outBox(face, at, [c - half, c + half], [0, 0.05], y, height + head, trim), outBox(face, at, [c - half - 0.06, c + half + 0.06], [0, 0.14], y + height + head, 0.12, trim),
      ...(glass ? panes(face, front, [c - width / 2, c + width / 2], y + 0.02, height, 1, leaf, { rail: 0.14, cols: 2 }) : [outBox(face, front, [c - width / 2, c + width / 2], [0, 0.05], y, height, leaf), ...[0.15, 1.05].map((d) => outBox(face, front, [c - width / 2 + 0.14, c + width / 2 - 0.14], [0.04, 0.07], y + d, d < 1 ? 0.75 : height - 1.2, trim))]),
      outBox(face, front, [c + width / 2 - 0.12, c + width / 2 - 0.07], [0.05, 0.12], y + 0.95, 0.12, "garlandBronze"),
      ...(side ? [-1, 1].flatMap((e) => panes(face, front, [c + e * (width / 2 + 0.12 + side / 2) - side / 2, c + e * (width / 2 + 0.12 + side / 2) + side / 2], y + 0.45, height - 0.5, 1, trim, { rail: 0.3, cols: side > 0.8 ? 3 : 1 })) : [])],
    doors: [houseDoor(face, front, c, y, width, height, { visual: false })],
  };
}
/** Level iron rail at a floor height. */
export const levelRail = (points: [number, number][], y: number, tone: SlabTone = "iron", height = 0.9): Fence => ({ points, y, height, pitch: 0.13, tone });

export interface HousePorch { face: Face; at: number; span: Span; depth: number; floor: number; beam: Span; ground?: number; base?: HouseWall; deckTone?: SlabTone; trim?: SlabTone; ceiling?: SlabTone }
/** Open porch: stone foot, painted floor edge, and the boxed beam (from, to in height) that its columns carry. The roof goes on separately. */
export function porch({ face, at, span, depth, floor, beam, ground = -0.6, base = "stone_house_pale", deckTone = "aertsonSlate", trim = "white", ceiling = "wesleyCream" }: HousePorch): Part {
  const [a, b] = span, thick = 0.42, h = beam[1] - beam[0];
  return { slabs: [
    wallBox(face, at, span, [0, depth - 0.08], ground, floor - 0.16 - ground, base), outBox(face, at, [a - 0.06, b + 0.06], [0, depth], floor - 0.16, 0.16, deckTone, { facadeGrade: true }),
    outBox(face, at, span, [depth - thick, depth], beam[0], h, trim), outBox(face, at, [a, a + thick], [0, depth - thick], beam[0], h, trim), outBox(face, at, [b - thick, b], [0, depth - thick], beam[0], h, trim),
    outBox(face, at, [a + thick, b - thick], [0, depth - thick], beam[1] - 0.08, 0.08, ceiling),
  ] };
}

/** Round porch column with its base and capital. */
export function column(u: number, w: number, y0: number, top: number, radius = 0.19, tone: SlabTone = "white"): Part {
  const tubes: Tube[] = [{ from: [u, w, y0 + 0.1], to: [u, w, top - 0.12], radius, endRadius: radius * 0.86, tone }];
  return { tubes, slabs: [unit(u, w, y0, radius * 2.7, radius * 2.7, 0.1, tone), unit(u, w, top - 0.12, radius * 2.6, radius * 2.6, 0.12, tone)] };
}
/** Square brick pier with a painted foot and cap. */
export const pier = (u: number, w: number, y0: number, top: number, size: number, wall: HouseWall, capTone: SlabTone): Slab[] =>
  [unit(u, w, y0, size + 0.08, size + 0.08, 0.28, capTone), { ...unit(u, w, y0 + 0.28, size, size, top - y0 - 0.48, "stone"), facade: wall }, unit(u, w, top - 0.2, size + 0.08, size + 0.08, 0.2, capTone)];
/** Tapered wooden post on a square brick pier, as on many bungalows. y0 is the ground under the pier, mid the pier cap. */
export function taperedPost(u: number, w: number, y0: number, mid: number, top: number, size: number, wall: HouseWall, tone: SlabTone = "commonsTrim"): Slab[] {
  const n = 5, h = (top - mid - 0.14) / n;
  return [{ ...unit(u, w, y0, size, size, mid - y0, "stone"), facade: wall }, unit(u, w, mid, size + 0.12, size + 0.12, 0.14, "limestone"),
    ...Array.from({ length: n }, (_, i) => { const s = size * (0.86 - 0.055 * i); return unit(u, w, mid + 0.14 + i * h, s, s, h, tone); })];
}
/** Lattice post: two uprights with cross bars between them, seen from the street. face says which way the lattice looks. */
export function latticePost(face: Face, at: number, c: number, y0: number, top: number, width = 0.7, tone: SlabTone = "white"): Slab[] {
  const n = Math.round((top - y0) / 0.32), bar = 0.16;
  return [
    ...[-1, 1].map((s) => outBox(face, at, [c + s * (width / 2 - bar / 2) - bar / 2, c + s * (width / 2 - bar / 2) + bar / 2], [-0.2, 0], y0, top - y0, tone)),
    ...Array.from({ length: n + 1 }, (_, i) => outBox(face, at, [c - width / 2, c + width / 2], [-0.12, -0.05], y0 + ((top - y0 - 0.07) * i) / n, 0.07, tone)),
    outBox(face, at, [c - 0.035, c + 0.035], [-0.12, -0.05], y0, top - y0, tone),
  ];
}

/** Brick chimney with a corbelled head. */
export const houseChimney = (u: number, w: number, y0: number, top: number, du: number, dw: number, wall: HouseWall, cap: SlabTone = "slate"): Slab[] =>
  [{ ...unit(u, w, y0, du, dw, top - y0 - 0.12, "stone"), facade: wall }, { ...unit(u, w, top - 0.42, du + 0.14, dw + 0.14, 0.2, "stone"), facade: wall }, unit(u, w, top - 0.12, du + 0.1, dw + 0.1, 0.12, cap)];
/** Stone foot course round a house body, a little proud of the brick. */
export const foot = (u: Span, w: Span, top: number, wall: HouseWall = "stone_house_pale", ground = -0.6): Slab[] =>
  [slab([u[0] - 0.07, u[1] + 0.07], [w[0] - 0.07, w[1] + 0.07], ground, top - ground, "stone", { facade: wall })];

/** House door on a wall. */
export const houseDoor = (face: Face, at: number, c: number, y: number, width = 1, height = 2.15, more: Partial<FittedDoor> = {}): FittedDoor => ({ ...onWall(face, at, c), y, width, height, ...more });

/** Flight set into a lawn bank: treads climb from the sidewalk to the front walk. a is the foot, b the head, heights above the base. */
export function bankSteps([au, aw]: [number, number], [bu, bw]: [number, number], [low, high]: Span, width: number, risers: number, tone: SlabTone = "patio"): Slab[] {
  const alongU = Math.abs(bu - au) > Math.abs(bw - aw), rise = (high - low) / risers;
  return Array.from({ length: risers }, (_, i): Slab => {
    const t0 = i / risers, t1 = (i + 1) / risers + 0.03, u: Span = [au + (bu - au) * t0, au + (bu - au) * t1], w: Span = [aw + (bw - aw) * t0, aw + (bw - aw) * t1];
    const order = ([p, q]: Span): Span => (p < q ? [p, q] : [q, p]), half = width / 2;
    return slab(alongU ? order(u) : [au - half, au + half], alongU ? [aw - half, aw + half] : order(w), low - 0.4, rise * (i + 1) + 0.4, tone);
  });
}
