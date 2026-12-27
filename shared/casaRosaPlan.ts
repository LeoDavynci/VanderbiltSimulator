// Casa Rosa, the pink cantina at 308 Broadway, as simple parts. What is known and what is guessed is in docs/casa-rosa.md.
// Two lots carry it (shared/broadway/north.ts): 308 itself, and the upper floors over the candy shop next door, which is why the candy shop's
// front has a second Casa Rosa door. Local meters: x runs along the sidewalk from the candy shop's left edge toward the river, b runs back
// from the front walls, y is up from the sidewalk floor. The same x and b describe the outside, so doors and windows line up with it.
import { street, toStreet } from "./broadway/frame";

export type Span = readonly [number, number];
export interface Rect { x: Span; b: Span }
export type FloorId = 1 | 2 | 3;

export const CANDY_WIDTH = 8.6, CASA_WIDTH = 8.5, DEPTH = 33;
export const WIDTH = CANDY_WIDTH + CASA_WIDTH;
/** Where the candy shop's rear block starts: the roof deck lies in front of it. */
export const DECK_BACK = 9.5;
export const CASA_UMBRELLAS = [[1.85, 2.18], [6.55, 2.18], [6.55, 5.45]] as const;
export const LEVEL: Readonly<Record<FloorId, number>> = { 1: 0, 2: 4.6, 3: 9.6 };
export const CEILING: Readonly<Record<FloorId, number>> = { 1: 4.35, 2: 9.35, 3: 13.6 }; // heights above the sidewalk floor
export const SLAB = 0.25;

/** The inside stands exactly over the real building, high in the air, so the map and the neighborhood name stay right while you are in it. */
const CORNER = { u: 64.1, w: -16.1 } as const; // the candy shop's left front corner, in street coordinates
export const toWorld = (x: number, b: number): [number, number] => street(CORNER.u + x, CORNER.w - b);
export const fromWorld = (x: number, z: number): [number, number] => { const [u, w] = toStreet(x, z); return [u - CORNER.u, CORNER.w - w]; };

export type OpeningKind = "exit" | "door" | "arch" | "window" | "gap";
export interface Opening { kind: OpeningKind; from: number; to: number; /** Heights above the floor of its level. */ sill?: number; head: number; name?: string }
/** What a wall face is covered with, below and above the rail. */
export type Finish = "brick" | "roses" | "damask" | "plaster" | "dark" | "tile";
export interface Wall {
  floor: FloorId;
  /** "x" runs along the front at b = at, "b" runs front to back at x = at. from, to and openings are along the wall. */
  dir: "x" | "b"; at: number; from: number; to: number; t: number; openings?: readonly Opening[];
  /** Finish on the side with the lower coordinate, then on the other side. */
  low: Finish; high: Finish; /** Stops short of the ceiling. */ top?: number;
}

const PARTY = CANDY_WIDTH, IN = 0.25;
const window3 = (centers: readonly number[], w: number, sill: number, head: number): Opening[] => centers.map((c) => ({ kind: "window", from: c - w / 2, to: c + w / 2, sill, head }));

/** Doors to the street and the roof deck. `outside` finds the matching outside door: the lot and its x there. */
export const EXITS = [
  { floor: 1, id: "front", name: "Step out to Broadway", x: CANDY_WIDTH + 4.25, b: 0.3, face: "back", width: 1.7, height: 2.5 },
  { floor: 1, id: "side", name: "Side door to Broadway", x: 7.7, b: 0.3, face: "back", width: 1.05, height: 2.35 },
  { floor: 3, id: "deck", name: "Roof deck", x: 4.3, b: DECK_BACK + 0.3, face: "back", width: 1.5, height: 2.3 },
] as const;
export type ExitId = (typeof EXITS)[number]["id"];
const exitGap = (id: ExitId): Opening => { const e = EXITS.find((q) => q.id === id)!; return { kind: "exit", from: e.x - e.width / 2, to: e.x + e.width / 2, head: e.height, name: e.name }; };

export const WALLS: readonly Wall[] = [
  // ---- street floor: 308 and the side stair cut out of the candy shop
  { floor: 1, dir: "x", at: 0.15, from: 6.75, to: WIDTH, t: 0.3, low: "dark", high: "brick", openings: [exitGap("side"), { kind: "window", from: 9.1, to: 11.7, sill: 0.65, head: 3 }, exitGap("front"), { kind: "window", from: 14, to: 16.6, sill: 0.65, head: 3 }] },
  { floor: 1, dir: "b", at: WIDTH - IN / 2, from: 0, to: DEPTH, t: IN, low: "brick", high: "dark" },
  { floor: 1, dir: "b", at: PARTY, from: 0.3, to: DEPTH, t: 0.4, low: "roses", high: "brick", openings: [{ kind: "arch", from: 0.6, to: 2.0, head: 2.5 }] },
  { floor: 1, dir: "b", at: 6.85, from: 0, to: 10.6, t: 0.2, low: "dark", high: "roses" },
  { floor: 1, dir: "x", at: 10.5, from: 6.75, to: PARTY, t: 0.2, low: "roses", high: "dark" },
  { floor: 1, dir: "x", at: DEPTH - 0.15, from: PARTY, to: WIDTH, t: 0.3, low: "roses", high: "dark" },
  { floor: 1, dir: "x", at: 21.2, from: PARTY + 0.2, to: WIDTH - IN, t: 0.4, low: "brick", high: "roses", openings: [{ kind: "arch", from: 13.9, to: 16.3, head: 2.9 }] },
  { floor: 1, dir: "b", at: 13.6, from: 21.4, to: DEPTH - 0.3, t: 0.14, low: "tile", high: "roses", openings: [{ kind: "door", from: 23.2, to: 24.3, head: 2.2, name: "Vaqueros" }, { kind: "door", from: 28.4, to: 29.5, head: 2.2, name: "Vaqueras" }] },
  { floor: 1, dir: "x", at: 26.9, from: PARTY + 0.2, to: 13.53, t: 0.14, low: "tile", high: "tile" },
  // ---- dining floor: both lots
  { floor: 2, dir: "x", at: 0.15, from: 0, to: WIDTH, t: 0.3, low: "dark", high: "plaster", openings: [...window3([1.767, 4.3, 6.833], 1.9, 0.4, 3.25), ...window3([10.317, 12.85, 15.383], 1.15, 0.4, 3.1)] },
  { floor: 2, dir: "b", at: IN / 2, from: 0, to: DEPTH, t: IN, low: "dark", high: "roses" },
  { floor: 2, dir: "b", at: WIDTH - IN / 2, from: 0, to: DEPTH, t: IN, low: "brick", high: "dark" },
  { floor: 2, dir: "x", at: DEPTH - 0.15, from: 0, to: WIDTH, t: 0.3, low: "roses", high: "dark" },
  { floor: 2, dir: "b", at: PARTY, from: 0.3, to: DEPTH - 0.3, t: 0.4, low: "plaster", high: "brick", openings: [
    { kind: "arch", from: 1.4, to: 4.8, head: 3.4 }, { kind: "gap", from: 11.7, to: 14.1, sill: 1.0, head: 3.3 }, { kind: "gap", from: 14.9, to: 17.3, sill: 1.0, head: 3.3 },
    { kind: "gap", from: 18.1, to: 20.5, sill: 1.0, head: 3.3 }, { kind: "arch", from: 21.8, to: 24.4, head: 3.4 }, { kind: "arch", from: 25.3, to: 27.9, head: 3.4 }] },
  { floor: 2, dir: "x", at: 28.7, from: IN, to: PARTY - 0.2, t: 0.16, low: "plaster", high: "tile", openings: [{ kind: "gap", from: 0.7, to: 2.7, sill: 1.08, head: 2.2 }, { kind: "door", from: 3.0, to: 4.0, head: 2.2, name: "La Cocina" }, { kind: "door", from: 5.8, to: 6.9, head: 2.2, name: "Baño" }] },
  { floor: 2, dir: "b", at: 4.3, from: 28.78, to: DEPTH - 0.3, t: 0.14, low: "tile", high: "tile" },
  // ---- top floor: 308 and the block behind the roof deck
  { floor: 3, dir: "x", at: 0.15, from: PARTY - 0.2, to: WIDTH, t: 0.3, low: "dark", high: "dark", openings: window3([10.317, 12.85, 15.383], 1.1, 0.3, 2.3) },
  { floor: 3, dir: "b", at: WIDTH - IN / 2, from: 0, to: DEPTH, t: IN, low: "roses", high: "dark" },
  { floor: 3, dir: "x", at: DEPTH - 0.15, from: 0, to: WIDTH, t: 0.3, low: "damask", high: "dark" },
  { floor: 3, dir: "b", at: IN / 2, from: DECK_BACK, to: DEPTH, t: IN, low: "dark", high: "damask" },
  { floor: 3, dir: "x", at: DECK_BACK + 0.15, from: 0, to: PARTY - 0.2, t: 0.3, low: "dark", high: "brick", openings: [{ kind: "window", from: 0.37, to: 3.23, sill: 0.31, head: 2.48 }, exitGap("deck"), { kind: "window", from: 5.37, to: 8.23, sill: 0.31, head: 2.48 }] },
  { floor: 3, dir: "b", at: PARTY, from: 0.3, to: DEPTH - 0.3, t: 0.4, low: "damask", high: "roses", openings: [{ kind: "arch", from: 11.6, to: 14.4, head: 2.9 }, { kind: "arch", from: 25.6, to: 28.4, head: 2.9 }] },
  { floor: 3, dir: "x", at: 20.4, from: IN, to: PARTY - 0.2, t: 0.2, low: "brick", high: "damask", openings: [{ kind: "arch", from: 3.1, to: 5.5, head: 2.9 }] },
];

export type FloorFinish = "wood" | "talavera" | "harlequin" | "velvet";
/** Floor plates; the stair openings are cut out of them. */
export const PLATES: readonly { floor: FloorId; rect: Rect }[] = [
  { floor: 1, rect: { x: [PARTY, WIDTH], b: [0, DEPTH] } }, { floor: 1, rect: { x: [6.75, PARTY], b: [0, 10.6] } },
  { floor: 2, rect: { x: [0, WIDTH], b: [0, DEPTH] } },
  { floor: 3, rect: { x: [PARTY, WIDTH], b: [0, DEPTH] } }, { floor: 3, rect: { x: [0, PARTY], b: [DECK_BACK, DEPTH] } },
];
/** What the boards give way to. */
export const RUGS: readonly { floor: FloorId; rect: Rect; finish: FloorFinish }[] = [
  { floor: 1, rect: { x: [8.8, 16.85], b: [0.3, 3.4] }, finish: "talavera" }, { floor: 1, rect: { x: [6.95, 8.8], b: [0.3, 10.4] }, finish: "talavera" },
  { floor: 1, rect: { x: [11.7, 14.2], b: [10.9, 14.1] }, finish: "harlequin" }, { floor: 1, rect: { x: [13.9, 16.85], b: [4.6, 16.4] }, finish: "harlequin" },
  { floor: 1, rect: { x: [8.8, 16.85], b: [21.4, 32.7] }, finish: "talavera" },
  { floor: 2, rect: { x: [0.25, 6.95], b: [0.3, 28.6] }, finish: "talavera" }, { floor: 2, rect: { x: [0.25, 8.4], b: [28.8, 32.7] }, finish: "harlequin" },
  { floor: 2, rect: { x: [13.9, 16.85], b: [1.1, 10.8] }, finish: "harlequin" },
  { floor: 3, rect: { x: [0.25, 8.4], b: [20.5, 32.7] }, finish: "velvet" }, { floor: 3, rect: { x: [13.9, 16.85], b: [4.2, 15] }, finish: "harlequin" },
];

/** The big curved stair: a quarter turn up from the dance floor, then straight along the party wall. Center line, half width, rise. */
export const CURVE = { center: [11.95, 10.4] as const, radius: 2.2, top: 6.3, half: 0.85, from: 0, to: LEVEL[2], risers: 26 } as const;
export const CURVE_LENGTH = (Math.PI / 2) * CURVE.radius + (CURVE.center[1] - CURVE.top);
/** A point on the curved stair, s meters along from its foot and `out` meters toward the middle of the turn. */
export function curvePoint(s: number, out = 0): { x: number; b: number; y: number } {
  const { center: [cx, cb], radius } = CURVE, arc = (Math.PI / 2) * radius, y = CURVE.from + ((CURVE.to - CURVE.from) * Math.min(CURVE_LENGTH, Math.max(0, s))) / CURVE_LENGTH;
  const r = radius - out;
  if (s >= arc) return { x: cx - r, b: cb - (s - arc), y };
  const a = s / radius; // 0 at the foot, a quarter turn at the straight run
  return { x: cx - r * Math.sin(a), b: cb + r * Math.cos(a), y };
}
/** Straight flights: b where they start and end, across x. */
export const FLIGHTS = [
  { id: "side", x: [6.95, 8.4] as Span, foot: 3.0, head: 10.3, from: LEVEL[1], to: LEVEL[2], risers: 26, floor: 1 as FloorId },
  { id: "upper", x: [15.35, 16.85] as Span, foot: 22.5, head: 30.4, from: LEVEL[2], to: LEVEL[3], risers: 28, floor: 2 as FloorId },
] as const;
/** Openings in the floor of a level: over the stairs, and the well over the dance floor. The stage itself is under a closed ceiling, as in the photo. */
export const HOLES: readonly { floor: FloorId; rect: Rect }[] = [
  { floor: 2, rect: { x: [8.8, 10.85], b: [CURVE.top, 17] } }, { floor: 2, rect: { x: [10.85, 13.8], b: [10.8, 17] } },
  { floor: 2, rect: { x: [6.95, 8.4], b: [5.6, 10.3] } }, { floor: 3, rect: { x: [15.35, 16.85], b: [25.2, 30.4] } },
];
/** Guard rails round them, each a line of plan points. */
export const RAILS: readonly { floor: FloorId; path: readonly (readonly [number, number])[] }[] = [
  { floor: 2, path: [[10.88, 6.3], [10.88, 10.8], [13.83, 10.8], [13.83, 17.03], [8.8, 17.03]] },
  { floor: 2, path: [[8.4, 5.57], [6.92, 5.57], [6.92, 10.3]] },
  { floor: 3, path: [[16.85, 25.17], [15.32, 25.17], [15.32, 30.4]] },
];

export const STAGES = [
  { floor: 1 as FloorId, x: [8.8, 13.6] as Span, b: [17.3, 21.0] as Span, h: 0.6, face: "front" as const },
  { floor: 3 as FloorId, x: [8.8, 13.9] as Span, b: [0.3, 3.5] as Span, h: 0.5, face: "back" as const },
];
/** Bars: a point on the wall behind the back bar at the middle of it, the way the bar faces, its length. */
export const BARS = [
  { floor: 1 as FloorId, id: "rosa", name: "Barra Rosa", x: 16.85, b: 10.4, face: "left" as const, length: 10.4, fringe: true },
  { floor: 2 as FloorId, id: "comedor", name: "Comedor bar", x: 16.85, b: 6.0, face: "left" as const, length: 8.4, fringe: true },
  { floor: 3 as FloorId, id: "disco", name: "Salón Disco bar", x: 16.85, b: 9.6, face: "left" as const, length: 9, fringe: true },
  { floor: 3 as FloorId, id: "nest", name: "The Nest bar", x: 4.3, b: 32.7, face: "front" as const, length: 6.6, fringe: false },
];
export const BAR_DEPTH = 2.15; // wall to the front of the counter

/** A point to stand on in every room. */
export const ROOMS: readonly { floor: FloorId; name: string; x: number; b: number }[] = [
  { floor: 1, name: "Front door and host stand", x: 12.85, b: 2.2 }, { floor: 1, name: "Barra Rosa", x: 13.7, b: 9 }, { floor: 1, name: "Dance floor", x: 11.8, b: 15.6 },
  { floor: 1, name: "Side stair hall", x: 7.7, b: 1.8 }, { floor: 1, name: "Rear hall", x: 15, b: 24 }, { floor: 1, name: "La Tienda", x: 15, b: 30.6 },
  { floor: 1, name: "Vaqueros", x: 12.2, b: 24 }, { floor: 1, name: "Vaqueras", x: 12.2, b: 29.4 },
  { floor: 2, name: "Dining room", x: 5.9, b: 13 }, { floor: 2, name: "Front dining", x: 5.6, b: 3 }, { floor: 2, name: "Comedor bar", x: 13.6, b: 5 }, { floor: 2, name: "Balcony over the stage", x: 14.6, b: 16 },
  { floor: 2, name: "Yellow rose wall", x: 11.6, b: 27 }, { floor: 2, name: "La Cocina", x: 3.4, b: 30.4 }, { floor: 2, name: "Baño", x: 6.3, b: 30.4 },
  { floor: 3, name: "Salón Disco", x: 11.6, b: 7 }, { floor: 3, name: "Lounge", x: 11.8, b: 19 }, { floor: 3, name: "Stair landing", x: 13.5, b: 30.5 },
  { floor: 3, name: "El Museo", x: 4.3, b: 14.5 }, { floor: 3, name: "The Nest", x: 4.3, b: 23.2 },
];
