// The club inside Jason Aldean's Kitchen + Rooftop Bar, as simple parts: a barn that ate a nightclub. The rooms are invented (docs/aldeans-club.md).
// Local meters: x runs along the front from its left edge as you face it, b runs back from the front wall, y is up from the sidewalk floor.
// The same x and b describe the outside, so the door lines up with the street.
import { street, toStreet } from "./broadway/frame";
import type { Bar, Box, Opening, Span, Wall } from "./luckyClubPlan";

export const BARN = "way/464661784", BARN_DOOR = "Jason Aldean's Kitchen + Rooftop Bar";
export const WIDTH = 16.1, DEPTH = 42;
const CORNER = { u: 91.6, w: 15.5 } as const; // the right end of the lot in street coordinates is its left end from the sidewalk
export const toWorld = (x: number, b: number): [number, number] => street(CORNER.u - x, CORNER.w + b);
export const fromWorld = (x: number, z: number): [number, number] => { const [u, w] = toStreet(x, z); return [CORNER.u - u, w - CORNER.w]; };

/** Heights: the loft, the underside of it, the eaves and the ridge of the barn. */
export const LOFT = 4.2, UNDER = 3.9, EAVES = 10.6, RIDGE = 15.2;
export const DOOR = { x: 8.05, b: 0.3, width: 2.4, height: 2.8 } as const;
/** The barn itself starts behind the corn. */
export const HALL = { x: [0.3, 15.8] as Span, b: [13.2, 41.7] as Span } as const;
export const CORN = { x: [4.2, 15.6] as Span, b: [5.4, 12.8] as Span, path: 2.1 } as const;
export const FLOOR = { x: [3.4, 12.7] as Span, b: [17.6, 31.4] as Span } as const;
export const STAGE = { x: [2.6, 13.5] as Span, b: [35.4, 41.7] as Span, h: 1.0 } as const;
export const SILO = { x: 8.05, b: 38.4, r: 1.75, h: 7.2, deck: 2.4 } as const;
export const BEAST = { x: 8.05, b: 24.6 } as const;
/** Walls of bales with a lamp in every one: middle, columns and rows. They stand on the stage either side of the silo. */
export const BALES = [{ x: 3.9, b: 39.6 }, { x: 12.2, b: 39.6 }] as const, BALE = { w: 0.92, h: 0.5, d: 0.5, cols: 3, rows: 12 } as const;
/** The grain chute: from the loft down into a bin of corn. */
export const CHUTE = { from: { x: 2.0, b: 19.4, y: LOFT }, to: { x: 2.0, b: 14.9, y: 0.3 }, bin: { x: [0.35, 3.3] as Span, b: [13.4, 16.4] as Span, h: 0.62 } } as const;

export const WALLS: readonly Wall[] = [
  { dir: "x", at: 0.15, t: 0.3, from: 0, to: WIDTH, y: [0, UNDER], openings: [{ from: DOOR.x - DOOR.width / 2, to: DOOR.x + DOOR.width / 2, head: DOOR.height }] },
  { dir: "b", at: 0.15, t: 0.3, from: 0, to: DEPTH, y: [0, EAVES] }, { dir: "b", at: WIDTH - 0.15, t: 0.3, from: 0, to: DEPTH, y: [0, EAVES] },
  { dir: "x", at: DEPTH - 0.15, t: 0.3, from: 0, to: WIDTH, y: [0, RIDGE] },
  { dir: "x", at: 13.05, t: 0.3, from: 0.3, to: WIDTH - 0.3, y: [0, UNDER], openings: [{ from: 5.3, to: 10.8, head: 3.4 }] },
  { dir: "x", at: 9.75, t: 0.3, from: 0.3, to: WIDTH - 0.3, y: [LOFT, RIDGE] }, // the loft's front wall, over the corn
];
export const PLATES: readonly { x: Span; b: Span; top: number; t: number }[] = [
  { x: [0, WIDTH], b: [0, DEPTH], top: 0, t: 0.3 },
  { x: [0.3, WIDTH - 0.3], b: [9.9, 15.6], top: LOFT, t: 0.3 }, { x: [0.3, 2.9], b: [15.6, 34.6], top: LOFT, t: 0.3 }, { x: [13.2, WIDTH - 0.3], b: [15.6, 25.4], top: LOFT, t: 0.3 },
];
/** Up from the hall floor along the right wall. */
export const STAIRS = [{ id: "loft", x: [13.35, 15.75] as Span, foot: 33.6, head: 25.4, risers: 26 }] as const;
export const RAILS: readonly (readonly (readonly [number, number])[])[] = [[[2.9, 34.6], [2.9, 20.4]], [[2.9, 18.4], [2.9, 15.6], [13.2, 15.6], [13.2, 25.4]], [[0.3, 34.6], [2.9, 34.6]]];
export const BARS: readonly Bar[] = [
  { id: "front", name: "The Dipstick", x: 0.35, b: 8.6, y: 0, face: "right", length: 7 }, { id: "hall", name: "Diesel & Dazzle", x: 15.75, b: 19.6, y: 0, face: "left", length: 8 }, { id: "loft", name: "The Hayloft", x: 8.05, b: 9.95, y: LOFT, face: "back", length: 7.5 },
];
export const ROOMS: readonly { name: string; x: number; b: number; y: number }[] = [
  { name: "mudroom", x: 8.05, b: 2.4, y: 0 }, { name: "bar at the front", x: 3.7, b: 8, y: 0 }, { name: "through the corn", x: 8.05, b: 9.4, y: 0 }, { name: "dance floor", x: 8.05, b: 24, y: 0 }, { name: "bar in the barn", x: 12.4, b: 20, y: 0 }, { name: "by the stage", x: 8, b: 34, y: 0 },
  { name: "loft", x: 8, b: 14.6, y: LOFT }, { name: "head of the chute", x: 1.6, b: 19.6, y: LOFT }, { name: "end of the loft", x: 1.6, b: 33.6, y: LOFT }, { name: "loft by the stairs", x: 14.6, b: 24.6, y: LOFT },
];
export type { Bar, Box, Opening, Span, Wall };
