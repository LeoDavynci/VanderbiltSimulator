// Honky Tonk Central, the three floor bar at 4th and Broadway, as simple parts. What is known and what is guessed is in docs/honky-tonk-central.md.
// Two lots carry it (shared/broadway/south.ts): the corner building, and the narrower one beside it toward the river with a door of the same name.
// Local meters: x runs along the sidewalk from the narrow building's river side toward 4th Avenue, b runs back from the front walls, y is up from the
// sidewalk floor. The same x and b describe the outside, so doors, windows and balconies line up with it.
import { street, toStreet } from "./broadway/frame";

export type Span = readonly [number, number];
export interface Rect { x: Span; b: Span }
export type FloorId = 1 | 2 | 3;
export const FLOORS: readonly FloorId[] = [1, 2, 3];

export const CENTRAL_LOT = "way/464661797", ANNEX_LOT = "way/464661805";
export const ANNEX_WIDTH = 7.5, CENTRAL_WIDTH = 13.8, WIDTH = ANNEX_WIDTH + CENTRAL_WIDTH, DEPTH = 35, ANNEX_DEPTH = 28;
export const LEVEL: Readonly<Record<FloorId, number>> = { 1: 0, 2: 4.8, 3: 8.95 };
export const CEILING: Readonly<Record<FloorId, number>> = { 1: 4.55, 2: 8.7, 3: 13.05 }; // heights above the sidewalk floor
export const SLAB = 0.25;

/** The inside stands exactly over the real building, high in the air, so the map and the neighborhood name stay right while you are in it. */
const CORNER = { u: 33.8, w: 15.6 } as const; // the narrow building's front corner toward the river, in street coordinates
export const toWorld = (x: number, b: number): [number, number] => street(CORNER.u - x, CORNER.w + b);
export const fromWorld = (x: number, z: number): [number, number] => { const [u, w] = toStreet(x, z); return [CORNER.u - u, w - CORNER.w]; };

export type OpeningKind = "exit" | "door" | "arch" | "window" | "gap" | "balcony";
/** sill and head are heights above the floor of its level. A balcony is a wide opening with its glass folded back. */
export interface Opening { kind: OpeningKind; from: number; to: number; sill?: number; head: number; name?: string; /** Glass over a door: from and to, above the floor. */ transom?: Span }
export type Finish = "brick" | "barn" | "steel" | "dark" | "tile" | "plaster";
export interface Wall {
  floor: FloorId;
  /** "x" runs along the front at b = at, "b" runs front to back at x = at. from, to and openings are along the wall. */
  dir: "x" | "b"; at: number; from: number; to: number; t: number; openings?: readonly Opening[];
  /** Finish on the side with the lower coordinate, then on the other side. */
  low: Finish; high: Finish; top?: number;
}

const IN = 0.25, PARTY = ANNEX_WIDTH, REAR = DEPTH - 0.15, BACK = 23.4; // BACK: the wall in front of the narrow building's back rooms
const panes = (centers: readonly number[], w: number, sill: number, head: number, kind: OpeningKind = "window"): Opening[] => centers.map((c) => ({ kind, from: +(c - w / 2).toFixed(3), to: +(c + w / 2).toFixed(3), sill, head }));

export const EXITS = [
  { id: "front", name: "Step out to Broadway", x: ANNEX_WIDTH + 5.5, b: 0.3, face: "back", width: 2.2, height: 2.8, transom: [2.96, 3.39] as Span },
  { id: "side", name: "Side door to Broadway", x: 3.75, b: 0.3, face: "back", width: 1.8, height: 2.7, transom: [2.9, 3.39] as Span },
] as const;
export type ExitId = (typeof EXITS)[number]["id"];
const exitGap = (id: ExitId): Opening => { const e = EXITS.find((q) => q.id === id)!; return { kind: "exit", from: e.x - e.width / 2, to: e.x + e.width / 2, head: e.height, name: e.name, transom: e.transom }; };

/** Middles of the windows on each side, from the outside model: 4th Avenue counts from the front corner. */
export const AVENUE = [7.1, 11, 14.4, 17.8, 21.2, 24.6] as const, BAYS = [ANNEX_WIDTH + 2.3, ANNEX_WIDTH + 6.9] as const, ANNEX_BAYS = [2.05, 5.45] as const;
/** The balconies over Broadway: one to a bay on both upper floors. */
export const BALCONY = { out: 0.9, half: 1.96, rail: 0.84, floors: [2, 3] as readonly FloorId[] } as const;

export const WALLS: readonly Wall[] = [
  // ---- the street front
  { floor: 1, dir: "x", at: 0.15, from: 0, to: WIDTH, t: 0.3, low: "dark", high: "brick", openings: [...panes([1.25, 6.25], 2.1, 0.44, 3.39), exitGap("side"), ...panes([ANNEX_WIDTH + 2.3], 3.6, 0.34, 3.39), ...panes([ANNEX_WIDTH + 7.8], 1.65, 0.34, 3.39), exitGap("front")] },
  { floor: 2, dir: "x", at: 0.15, from: 0, to: WIDTH, t: 0.3, low: "dark", high: "brick", openings: [...panes(ANNEX_BAYS, 2.3, 0.6, 2.9), ...panes(BAYS, 3.6, 0, 3.35, "balcony")] },
  { floor: 3, dir: "x", at: 0.15, from: 0, to: WIDTH, t: 0.3, low: "dark", high: "barn", openings: [...panes(ANNEX_BAYS, 2.3, 0.1, 2.55), ...panes(BAYS, 3.6, 0, 2.7, "balcony")] },
  // ---- 4th Avenue
  { floor: 1, dir: "b", at: WIDTH - IN / 2, from: 0, to: DEPTH, t: IN, low: "brick", high: "dark", openings: panes(AVENUE, 2.6, 0.7, 3.3) },
  { floor: 2, dir: "b", at: WIDTH - IN / 2, from: 0, to: DEPTH, t: IN, low: "steel", high: "dark", openings: panes(AVENUE, 2.8, 0.1, 3.2) },
  { floor: 3, dir: "b", at: WIDTH - IN / 2, from: 0, to: DEPTH, t: IN, low: "barn", high: "dark", openings: panes(AVENUE, 2.8, 0.1, 2.7) },
  // ---- toward the river, the back, and the party wall between the two buildings
  ...FLOORS.flatMap((floor): Wall[] => [
    { floor, dir: "b", at: IN / 2, from: 0, to: ANNEX_DEPTH, t: IN, low: "dark", high: floor === 2 ? "steel" : floor === 3 ? "barn" : "brick" },
    { floor, dir: "x", at: ANNEX_DEPTH - 0.15, from: 0, to: PARTY, t: 0.3, low: "tile", high: "dark" },
    { floor, dir: "x", at: REAR, from: PARTY - 0.2, to: WIDTH, t: 0.3, low: floor === 3 ? "barn" : "brick", high: "dark" },
  ]),
  { floor: 1, dir: "b", at: PARTY, from: 0.3, to: DEPTH, t: 0.4, low: "brick", high: "brick", openings: [{ kind: "arch", from: 1.6, to: 5.2, head: 3.4 }, { kind: "arch", from: 20.2, to: 23.0, head: 3.2 }] },
  { floor: 2, dir: "b", at: PARTY, from: 0.3, to: DEPTH, t: 0.4, low: "steel", high: "brick", openings: [{ kind: "arch", from: 1.4, to: 5.0, head: 3.1 }, { kind: "gap", from: 7.2, to: 10.4, sill: 1.05, head: 3.0 }, { kind: "gap", from: 11.6, to: 14.8, sill: 1.05, head: 3.0 }, { kind: "arch", from: 20.2, to: 23.0, head: 3.0 }] },
  { floor: 3, dir: "b", at: PARTY, from: 0.3, to: DEPTH, t: 0.4, low: "barn", high: "barn", openings: [{ kind: "arch", from: 1.4, to: 5.0, head: 3.1 }, { kind: "arch", from: 19.8, to: 23.0, head: 3.1 }] },
  // ---- back rooms
  { floor: 1, dir: "x", at: BACK, from: IN, to: PARTY - 0.2, t: 0.16, low: "tile", high: "tile", openings: [{ kind: "gap", from: 0.8, to: 4.4, sill: 1.06, head: 2.4 }, { kind: "door", from: 5.4, to: 6.5, head: 2.2, name: "Kitchen" }] },
  { floor: 1, dir: "x", at: 28.0, from: PARTY + 0.2, to: 16.6, t: 0.16, low: "barn", high: "tile", openings: [{ kind: "door", from: 10.2, to: 11.3, head: 2.2, name: "Boots" }, { kind: "door", from: 13.0, to: 14.1, head: 2.2, name: "Hats" }] },
  { floor: 1, dir: "b", at: 16.6, from: 27.92, to: DEPTH - 0.3, t: 0.16, low: "tile", high: "brick" },
  { floor: 1, dir: "b", at: 12.15, from: 28.08, to: DEPTH - 0.3, t: 0.14, low: "tile", high: "tile" },
  { floor: 2, dir: "x", at: BACK, from: IN, to: PARTY - 0.2, t: 0.16, low: "steel", high: "tile", openings: [{ kind: "door", from: 2.2, to: 3.3, head: 2.2, name: "Window seat" }, { kind: "door", from: 4.3, to: 5.4, head: 2.2, name: "Aisle seat" }] },
  { floor: 2, dir: "b", at: 3.8, from: BACK + 0.08, to: ANNEX_DEPTH - 0.3, t: 0.14, low: "tile", high: "tile" },
  { floor: 3, dir: "x", at: BACK, from: IN, to: PARTY - 0.2, t: 0.16, low: "barn", high: "plaster", openings: [{ kind: "door", from: 3.2, to: 4.4, head: 2.2, name: "Green room" }] },
];

export type FloorFinish = "wood" | "checker" | "hex" | "barnFloor";
export const PLATES: readonly { floor: FloorId; rect: Rect; finish: FloorFinish }[] = [
  ...FLOORS.flatMap((floor) => [
    { floor, rect: { x: [0, PARTY] as Span, b: [0, ANNEX_DEPTH] as Span }, finish: (floor === 2 ? "checker" : floor === 3 ? "barnFloor" : "wood") as FloorFinish },
    { floor, rect: { x: [PARTY, WIDTH] as Span, b: [0, DEPTH] as Span }, finish: (floor === 3 ? "barnFloor" : "wood") as FloorFinish },
  ]),
  ...BALCONY.floors.flatMap((floor) => BAYS.map((x) => ({ floor, rect: { x: [x - BALCONY.half, x + BALCONY.half] as Span, b: [-BALCONY.out, 0] as Span }, finish: "wood" as FloorFinish }))),
];
/** What the boards give way to. */
export const RUGS: readonly { floor: FloorId; rect: Rect; finish: FloorFinish }[] = [
  { floor: 1, rect: { x: [11.2, 14.8], b: [0.3, 3.4] }, finish: "hex" }, { floor: 1, rect: { x: [2.4, 5.1], b: [0.3, 2.6] }, finish: "hex" }, { floor: 1, rect: { x: [0.25, 7.3], b: [BACK, 27.7] }, finish: "checker" },
  { floor: 1, rect: { x: [7.7, 16.5], b: [28.08, 34.7] }, finish: "hex" }, { floor: 2, rect: { x: [18.9, 21.05], b: [0.3, 8.5] }, finish: "checker" }, { floor: 2, rect: { x: [18.9, 21.05], b: [16.3, 23.9] }, finish: "checker" },
];

/** Straight flights: b where they start and end, across x. The two big ones turn back on each other at the 4th Avenue side. */
export const FLIGHTS = [
  { id: "up", x: [19.35, 21.0] as Span, foot: 24.9, head: 32.7, from: LEVEL[1], to: LEVEL[2], risers: 28, floor: 1 as FloorId, open: [0] as readonly (0 | 1)[] },
  { id: "loft", x: [17.4, 19.05] as Span, foot: 32.2, head: 25.4, from: LEVEL[2], to: LEVEL[3], risers: 24, floor: 2 as FloorId, open: [0, 1] as readonly (0 | 1)[] },
  { id: "side", x: [0.25, 1.9] as Span, foot: 13.2, head: 21.0, from: LEVEL[1], to: LEVEL[2], risers: 28, floor: 1 as FloorId, open: [1] as readonly (0 | 1)[] },
] as const;
/** Openings in the floor of a level: over the stairs, and the well over the street floor's stage. */
export const WELL: Rect = { x: [13.3, 21.05], b: [8.8, 15.9] };
export const HOLES: readonly { floor: FloorId; rect: Rect }[] = [
  { floor: 2, rect: WELL }, { floor: 2, rect: { x: [19.3, 21.05], b: [28.0, 32.7] } }, { floor: 2, rect: { x: [0.25, 1.95], b: [16.3, 21.0] } }, { floor: 3, rect: { x: [17.35, 19.1], b: [25.4, 30.0] } },
];
export const RAILS: readonly { floor: FloorId; path: readonly (readonly [number, number])[] }[] = [
  { floor: 2, path: [[21.05, 8.77], [13.27, 8.77], [13.27, 15.93], [21.05, 15.93]] },
  { floor: 2, path: [[21.05, 27.97], [19.27, 27.97], [19.27, 32.7]] }, { floor: 2, path: [[0.25, 16.27], [1.98, 16.27], [1.98, 21.0]] },
  { floor: 3, path: [[17.32, 25.4], [17.32, 30.03], [19.13, 30.03], [19.13, 25.4]] },
  ...BALCONY.floors.flatMap((floor) => BAYS.map((x) => ({ floor, path: [[x - BALCONY.half + 0.05, 0], [x - BALCONY.half + 0.05, -BALCONY.rail], [x + BALCONY.half - 0.05, -BALCONY.rail], [x + BALCONY.half - 0.05, 0]] as [number, number][] }))),
];

export type StageFace = "front" | "back" | "left" | "right";
export const STAGES = [
  { floor: 1 as FloorId, x: [17.2, 21.05] as Span, b: [8.8, 15.9] as Span, h: 0.55, face: "left" as StageFace },
  { floor: 2 as FloorId, x: [8.0, 14.4] as Span, b: [30.5, 34.7] as Span, h: 0.5, face: "front" as StageFace },
  { floor: 3 as FloorId, x: [17.4, 21.05] as Span, b: [7.6, 14.6] as Span, h: 0.5, face: "left" as StageFace },
];
/** Bars: a point on the wall behind the back bar at the middle of it, the way the bar faces, its length. */
export const BARS = [
  { floor: 1 as FloorId, id: "main", name: "Main Line Bar", x: 7.7, b: 12.7, face: "right" as StageFace, length: 13.2 },
  { floor: 2 as FloorId, id: "diner", name: "Dining Car Bar", x: 0.25, b: 9.4, face: "right" as StageFace, length: 11.2 },
  { floor: 3 as FloorId, id: "loft", name: "End of the Line Bar", x: 12.1, b: 34.7, face: "front" as StageFace, length: 8.2 },
];

/** A point to stand on in every room. */
export const ROOMS: readonly { floor: FloorId; name: string; x: number; b: number }[] = [
  { floor: 1, name: "Front door", x: 13, b: 1.4 }, { floor: 1, name: "Main Line Bar", x: 11.4, b: 12.7 }, { floor: 1, name: "Dance floor", x: 15.2, b: 12.4 }, { floor: 1, name: "Back tables", x: 14.2, b: 21 }, { floor: 1, name: "Foot of the stairs", x: 18.4, b: 24 },
  { floor: 1, name: "Bull ring side", x: 6.7, b: 9 }, { floor: 1, name: "Side door", x: 3.75, b: 1.5 }, { floor: 1, name: "Kitchen", x: 5.9, b: 25 }, { floor: 1, name: "Boots", x: 10.7, b: 29.6 }, { floor: 1, name: "Hats", x: 13.6, b: 29.6 }, { floor: 1, name: "Lost luggage", x: 10.6, b: 26 },
  { floor: 2, name: "Balcony, river end", x: BAYS[0], b: -0.42 }, { floor: 2, name: "Balcony, 4th Avenue end", x: BAYS[1], b: -0.42 }, { floor: 2, name: "Lounge", x: 12.9, b: 5.5 }, { floor: 2, name: "Dining Car Bar", x: 4.2, b: 9.4 }, { floor: 2, name: "Rail over the stage", x: 12.7, b: 12.4 },
  { floor: 2, name: "Second stage", x: 11.2, b: 29.4 }, { floor: 2, name: "Second landing", x: 16.6, b: 33.6 }, { floor: 2, name: "Window seat", x: 2.75, b: 25 }, { floor: 2, name: "Aisle seat", x: 4.9, b: 25 },
  { floor: 3, name: "Top balcony, river end", x: BAYS[0], b: -0.42 }, { floor: 3, name: "Top balcony, 4th Avenue end", x: BAYS[1], b: -0.42 }, { floor: 3, name: "Loft dance floor", x: 14.8, b: 11 }, { floor: 3, name: "End of the Line Bar", x: 12, b: 31 }, { floor: 3, name: "Stair head", x: 18.2, b: 24.2 },
  { floor: 3, name: "Games room", x: 6.6, b: 8 }, { floor: 3, name: "Green room", x: 3.8, b: 25.4 },
];
/** Under the roof: one ceiling for each building, on the top floor only. */
export const ROOFS: readonly Rect[] = [{ x: [0, PARTY], b: [0, ANNEX_DEPTH] }, { x: [PARTY, WIDTH], b: [0, DEPTH] }];
