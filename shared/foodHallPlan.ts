// Assembly Food Hall at Fifth + Broadway, as simple parts. What is known and what is guessed is in docs/food-hall.md.
// Local meters: x runs from the brick lane toward 5th Avenue, b runs back from Broadway's front wall, y is up from the hall floor. The same x and
// b describe the outside (shared/broadway/west.ts), so doors and windows line up with it.
import { street, toStreet } from "./broadway/frame";
import { LOTS } from "./broadway/lots";

export type Span = readonly [number, number];
export interface Rect { x: Span; b: Span }
/** The hall floor, the upper floor, and the passage out to 5th Avenue, which is lit on its own. */
export type FloorId = 1 | 2 | 3;
/** Which way a piece looks: Broadway, the back wall, the lane, 5th Avenue. */
export type Face = "front" | "back" | "left" | "right";

export const HALL_LOT = "way/828131424", HALL_DOOR = "Assembly Food Hall";
const LOT = LOTS.find((l) => l.id === HALL_LOT)!;
const CORNER = { u: -215, w: -16.8 } as const; // where the lane meets Broadway, in street coordinates
export const toWorld = (x: number, b: number): [number, number] => street(CORNER.u + x, CORNER.w - b);
export const fromWorld = (x: number, z: number): [number, number] => { const [u, w] = toStreet(x, z); return [u - CORNER.u, CORNER.w - w]; };

export const LEVEL: Readonly<Record<FloorId, number>> = { 1: 0, 2: 5.2, 3: 0 };
export const CEILING: Readonly<Record<FloorId, number>> = { 1: 4.85, 2: 12.7, 3: 4.4 }; // heights above the hall floor; the roof outside is at 13.6
export const HALL: Rect = { x: [0.3, 50], b: [22, 64] };
export const PASSAGE: Rect = { x: [50.3, 77.3], b: [27.8, 33.8] };
/** The tall room in the middle, open to the roof: seats rising at one end, the stage at the other. */
export const WELL: Rect = { x: [8, 47.2], b: [34, 50] };

export const EXITS = [
  { id: "lane", name: "Out to the brick lane", x: 0.35, b: 30, face: "right", width: 3.0, height: 3.0 },
  { id: "laneBack", name: "Out to the brick lane", x: 0.35, b: 52, face: "right", width: 2.0, height: 2.7 },
  { id: "fifth", name: "Out to 5th Avenue", x: 77.25, b: 30.8, face: "left", width: 2.6, height: 2.9 },
] as const;
export type ExitId = (typeof EXITS)[number]["id"];

// ---- Stalls. Each is 5 m wide and 3.6 m deep, with the counter at its front edge.
export const STALL = { width: 5, depth: 3.6, counter: 1.02, serving: 0.72 } as const;
export type Food = "chicken" | "pizza" | "tacos" | "burgers" | "noodles" | "macaroni" | "barbecue" | "donuts" | "biscuits" | "salad" | "hotdogs" | "pretzels" | "icecream" | "coffee" | "seafood"
  | "popcorn" | "cookies" | "lemonade" | "cheese" | "curry" | "waffles" | "pies" | "soup" | "nachos" | "meatballs";
export interface Stall { floor: FloorId; name: string; line: string; food: Food; x: number; b: number; face: Face }
/** A row of stalls along a wall: x of the first edge, b of the wall behind them. */
const stalls = (floor: FloorId, face: "front" | "back", x0: number, wall: number, list: readonly (readonly [string, string, Food])[]): Stall[] =>
  list.map(([name, line, food], i): Stall => ({ floor, name, line, food, x: x0 + STALL.width * (i + 0.5), b: wall, face }));
export const STALLS: readonly Stall[] = [
  ...stalls(1, "front", 3, 64, [["HOT MESS CHICKEN", "five heats, one regret", "chicken"], ["SLICE OF STRIFE", "pizza with unresolved issues", "pizza"], ["TACO ABOUT IT", "we are here to listen", "tacos"], ["BUN INTENDED", "burgers, no apologies", "burgers"],
    ["SMOKE & MIRRORS", "barbecue, now you see it", "barbecue"], ["UDON KNOW ME", "noodles from strangers", "noodles"], ["MACARONI YODEL", "you can hear the cheese", "macaroni"], ["SHRIMP & A PRAYER", "seafood, 600 miles from it", "seafood"]]),
  ...stalls(1, "back", 3, 22, [["BISCUIT CASE", "the jury is still eating", "biscuits"], ["DOUGH NOT DISTURB", "holes sold separately", "donuts"], ["CHEESE LOUISE", "grilled, then questioned", "cheese"], ["FRANKLY SPEAKING", "it is a hot dog", "hotdogs"], ["CONE OF SHAME", "two scoops, no eye contact", "icecream"]]),
  ...stalls(2, "back", 3, 22, [["CURRY UP & WAIT", "worth both parts", "curry"], ["LETTUCE PRETEND", "salad, for the photo", "salad"], ["NACHO AVERAGE LINE", "it starts back there", "nachos"], ["MEATBALL RUN", "gravity does the work", "meatballs"], ["SOUP OF THE DAZE", "it is Tuesday soup", "soup"]]),
  ...stalls(2, "front", 3, 64, [["WAFFLE LOT OF SYRUP", "napkins are extra", "waffles"], ["KNOT MY PROBLEM", "pretzels, tied by hand", "pretzels"]]),
  ...stalls(2, "front", 35, 64, [["POP SECRETARY", "popcorn, filed by flavor", "popcorn"], ["SIP HAPPENS", "lemonade and what follows", "lemonade"]]),
  ...stalls(3, "front", 54, 37.4, [["GROUNDS FOR APPEAL", "coffee, on the record", "coffee"], ["TOUGH COOKIES", "and one soft one", "cookies"], ["PIE CAREFULLY", "measure twice, eat once", "pies"]]),
];
/** The recess the three passage stalls stand in. */
export const RECESS: Rect = { x: [54, 69], b: [33.8, 37.4] };

/** Long bars along a wall: middle of the wall behind the back bar, how long, how deep to the front of the counter. */
export const BARS = [
  { floor: 1 as FloorId, id: "pass", name: "THE HALL PASS", x: 38, b: 22, face: "back" as const, length: 16 },
  { floor: 2 as FloorId, id: "shelf", name: "TOP SHELF HELP", x: 24, b: 64, face: "front" as const, length: 20 },
] as const;
export const BAR_DEPTH = 2.4;

// ---- Getting up. The seats climb from the well to the upper floor with a proper stair down each side.
export const SEATS = { x: [8, 17] as Span, b: [38, 46] as Span, tiers: 10 } as const; // foot at x = 17
export interface Flight { id: string; floor: FloorId; axis: "x" | "b"; foot: number; head: number; across: Span; risers: number }
export const FLIGHTS: readonly Flight[] = [
  { id: "south", floor: 1, axis: "x", foot: 17, head: 8, across: [36, 38], risers: 30 }, { id: "north", floor: 1, axis: "x", foot: 17, head: 8, across: [46, 48], risers: 30 },
  { id: "side", floor: 1, axis: "b", foot: 52.5, head: 61.9, across: [47.8, 50], risers: 30 },
];
export const STAGE = { x: [39.6, 47.2] as Span, b: [36, 48] as Span, h: 0.9, steps: { x: [41, 42.6] as Span, b: [34.8, 36] as Span } } as const;
/** Openings in the upper floor. */
export const HOLES: readonly Rect[] = [WELL, { x: [47.7, 50], b: [56.6, 61.9] }];
export const RAILS: readonly (readonly (readonly [number, number])[])[] = [
  [[8, 36], [8, 34], [47.2, 34], [47.2, 50], [8, 50], [8, 48]], [[50, 56.6], [47.7, 56.6], [47.7, 61.9]],
];
export const COLUMNS: readonly (readonly [number, number])[] = [17.4, 24.8, 32.2, 39.6].flatMap((x) => [[x, 33.7], [x, 50.3]] as const);
export const COLUMN = 0.5;

// ---- Tables.
export const LONG_TABLES: readonly (readonly [number, number])[] = [36.6, 40.2, 43.8, 47.4].flatMap((b) => [20.4, 25.2, 30, 34.8].map((x) => [x, b] as const));
export const LONG_TABLE = { length: 2.4, width: 0.9, bench: 0.34, gap: 0.1 } as const;
export const HIGH_TABLES: readonly (readonly [FloorId, number, number])[] = [
  ...[10.5, 14.6, 21, 28.4, 35.8].map((x) => [1, x, 53.4] as const), ...[31, 35, 39, 43].map((x) => [2, x, 29] as const), ...[12, 18, 30, 36].map((x) => [2, x, 54.2] as const),
];
/** Sofas and low tables upstairs, over the lane. */
export const LOUNGE: readonly number[] = [31, 36.2, 45.4, 50.6, 55.8];

// ---- Rooms at the back.
export const REST = { corridor: { x: [43.4, 47.2] as Span, b: [60.4, 64] as Span }, rooms: [{ id: "BUCKAROOS", x: [39.2, 45.1] as Span, b: [64.3, 70.3] as Span, door: 44.35 }, { id: "BUCKARETTES", x: [45.4, 51.3] as Span, b: [64.3, 70.3] as Span, door: 46.25 }] } as const;

const glass = (LOT.flank?.windows ?? []).map((w) => ({ x: w.x, w: w.w, y: w.y, h: w.h }));
export interface Opening { from: number; to: number; sill: number; head: number; kind: "exit" | "window" | "way" | "door" }
/** A wall along x at b = at, or along b at x = at. Heights are above its own floor. */
export interface Wall { floor: FloorId; dir: "x" | "b"; at: number; from: number; to: number; t: number; top?: number; openings?: readonly Opening[]; low: Finish; high: Finish }
export type Finish = "brick" | "tile" | "dark" | "wood" | "plaster" | "green";
const exit = (id: ExitId): Opening => { const e = EXITS.find((q) => q.id === id)!; return { from: e.b - e.width / 2, to: e.b + e.width / 2, sill: 0, head: e.height, kind: "exit" }; };
/** The lane's own windows, as far as they fall on this floor and clear of its doors. */
const laneGlass = (floor: 1 | 2): Opening[] => glass.filter((w) => (floor === 1 ? w.y < LEVEL[2] : w.y > LEVEL[2]) && w.x - w.w / 2 > HALL.b[0] + 0.2 && w.x + w.w / 2 < HALL.b[1] - 0.2)
  .map((w): Opening => ({ from: w.x - w.w / 2, to: w.x + w.w / 2, sill: floor === 1 ? 0.7 : w.y - LEVEL[2], head: floor === 1 ? 4.1 : w.y + w.h - LEVEL[2], kind: "window" })) // the lane climbs, the hall floor does not
  .filter((o) => floor === 2 || EXITS.every((e) => e.face !== "right" || o.to < e.b - e.width / 2 - 0.1 || o.from > e.b + e.width / 2 + 0.1));
const T = 0.3;
export const WALLS: readonly Wall[] = [
  { floor: 1, dir: "b", at: 0.15, from: 21.7, to: 64.3, t: T, low: "dark", high: "brick", openings: [exit("lane"), exit("laneBack"), ...laneGlass(1)] },
  { floor: 1, dir: "x", at: 21.85, from: 0, to: 50.3, t: T, low: "dark", high: "brick" },
  { floor: 1, dir: "x", at: 64.15, from: 0, to: 51.6, t: T, low: "brick", high: "tile", openings: REST.rooms.map((r): Opening => ({ from: r.door - 0.5, to: r.door + 0.5, sill: 0, head: 2.2, kind: "door" })) },
  { floor: 1, dir: "b", at: 50.15, from: 21.7, to: 64.3, t: T, low: "brick", high: "wood", openings: [{ from: 28, to: 33.6, sill: 0, head: 4.1, kind: "way" }] },
  // Behind the stage: closed, with the cases and the arguments
  { floor: 1, dir: "x", at: 34.15, from: 47.2, to: 50, t: T, low: "wood", high: "dark" }, { floor: 1, dir: "x", at: 49.85, from: 47.2, to: 50, t: T, low: "dark", high: "wood" }, { floor: 1, dir: "b", at: 47.35, from: 34, to: 50, t: T, low: "dark", high: "dark" },
  // Restrooms
  { floor: 1, dir: "x", at: 70.45, from: 39, to: 51.6, t: T, low: "tile", high: "dark" }, { floor: 1, dir: "b", at: 39.05, from: 64.3, to: 70.6, t: T, low: "dark", high: "tile" }, { floor: 1, dir: "b", at: 45.25, from: 64.3, to: 70.3, t: T, low: "tile", high: "tile" }, { floor: 1, dir: "b", at: 51.45, from: 64.3, to: 70.6, t: T, low: "tile", high: "dark" },
  { floor: 1, dir: "b", at: 47.35, from: 61.9, to: 64, t: T, low: "tile", high: "brick" }, { floor: 1, dir: "b", at: 43.25, from: 60.6, to: 64, t: T, low: "dark", high: "tile" },
  // Upstairs
  { floor: 2, dir: "b", at: 0.15, from: 21.7, to: 64.3, t: T, low: "dark", high: "brick", openings: laneGlass(2) }, { floor: 2, dir: "x", at: 21.85, from: 0, to: 50.3, t: T, low: "dark", high: "brick" },
  { floor: 2, dir: "x", at: 64.15, from: 0, to: 50.3, t: T, low: "brick", high: "dark" }, { floor: 2, dir: "b", at: 50.15, from: 21.7, to: 64.3, t: T, low: "green", high: "dark" },
  // The passage to 5th Avenue, with a recess for three stalls
  { floor: 3, dir: "x", at: 27.65, from: 50.3, to: 77.6, t: T, low: "dark", high: "plaster" }, { floor: 3, dir: "x", at: 33.95, from: 50.3, to: 54, t: T, low: "wood", high: "dark" }, { floor: 3, dir: "x", at: 33.95, from: 69, to: 77.6, t: T, low: "wood", high: "dark" },
  { floor: 3, dir: "x", at: 37.55, from: 53.7, to: 69.3, t: T, low: "tile", high: "dark" }, { floor: 3, dir: "b", at: 53.85, from: 34.1, to: 37.4, t: T, low: "dark", high: "tile" }, { floor: 3, dir: "b", at: 69.15, from: 34.1, to: 37.4, t: T, low: "tile", high: "dark" },
  { floor: 3, dir: "b", at: 77.45, from: 27.5, to: 34.1, t: T, low: "brick", high: "dark", openings: [exit("fifth")] },
];

/** Aisles that must stay open from end to end, each as a line and the clear width it was drawn for. */
export const AISLES: readonly { name: string; floor: FloorId; from: readonly [number, number]; to: readonly [number, number]; width: number }[] = [
  { name: "main aisle, lane to 5th Avenue", floor: 1, from: [2, 30.2], to: [49, 30.2], width: 5.5 }, { name: "passage to 5th Avenue", floor: 3, from: [51, 30.8], to: [76, 30.8], width: 3.6 },
  { name: "food aisle at the back", floor: 1, from: [2, 57.6], to: [46, 57.6], width: 4.4 }, { name: "between the long tables", floor: 1, from: [18.4, 42], to: [37, 42], width: 1.5 },
  { name: "down from the tables to the stage", floor: 1, from: [27.6, 35.4], to: [27.6, 48.6], width: 1.6 }, { name: "in front of the stage", floor: 1, from: [37.8, 35.4], to: [37.8, 48.6], width: 2.6 },
  { name: "food aisle upstairs, front", floor: 2, from: [2, 27.4], to: [29, 27.4], width: 2.8 }, { name: "food aisle upstairs, back", floor: 2, from: [9, 58], to: [46, 58], width: 3 }, { name: "gallery behind the screen", floor: 2, from: [48.6, 35], to: [48.6, 55], width: 2.2 },
];

/** A point to stand on in every part of the hall. */
export const ROOMS: readonly { floor: FloorId; name: string; x: number; b: number }[] = [
  { floor: 1, name: "Lane doors", x: 3, b: 30 }, { floor: 1, name: "Back lane doors", x: 3, b: 52 }, { floor: 1, name: "Long tables", x: 27.6, b: 42 }, { floor: 1, name: "Stage", x: 42, b: 42 }, { floor: 1, name: "The Hall Pass", x: 36, b: 26 },
  ...STALLS.map((s) => ({ floor: s.floor, name: s.name, x: s.x, b: s.b + (s.face === "back" ? 1 : -1) * (STALL.depth + 0.8) })),
  ...REST.rooms.map((r) => ({ floor: 1 as FloorId, name: r.id, x: r.door, b: 65.6 })), { floor: 3, name: "5th Avenue doors", x: 75.5, b: 30.8 },
  { floor: 2, name: "Lounge over the lane", x: 5, b: 42 }, { floor: 2, name: "Top Shelf Help", x: 24, b: 60 }, { floor: 2, name: "Head of the side stair", x: 48.8, b: 63 }, { floor: 2, name: "Gallery behind the screen", x: 48.6, b: 42 }, { floor: 2, name: "High tables upstairs", x: 37, b: 31.6 },
];
