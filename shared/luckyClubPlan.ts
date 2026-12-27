// The club inside the Lucky Bastard Saloon and its annex, as simple parts. Where the ideas come from is in docs/lucky-club.md.
// Local meters: x runs along the sidewalk from the saloon's left edge toward the river, b runs back from the front walls, y is up from the
// sidewalk floor. The same x and b describe the outside, so both doors line up with the street.
import { street, toStreet } from "./broadway/frame";

export type Span = readonly [number, number];
export type Face = "front" | "back" | "left" | "right";
export interface Box { x: Span; b: Span; y: Span }

export const SALOON = "way/464661816", ANNEX = "way/464661770", DOOR_NAME = "Lucky Bastard Saloon";
export const SALOON_WIDTH = 8.7, ANNEX_WIDTH = 11.2, WIDTH = SALOON_WIDTH + ANNEX_WIDTH, HALL_BACK = 20, DEPTH = 39.3;
const CORNER = { u: -44.1, w: -16.1 } as const;
export const toWorld = (x: number, b: number): [number, number] => street(CORNER.u + x, CORNER.w - b);
export const fromWorld = (x: number, z: number): [number, number] => { const [u, w] = toStreet(x, z); return [u - CORNER.u, CORNER.w - w]; };

/** Heights: the upper level, the underside of it, the ceiling over it at the back, and the roof of the hall. */
export const UP = 3.9, UNDER = 3.6, VIP_TOP = 7.2, ROOF = 11.4;
/** The sunken dance floor: a round pit with a ring of steps. */
export const PIT = { x: 12.45, b: 10.6, r: 4.9, rim: 5.65, depth: 0.54, steps: 3 } as const;
export const HALL = { x: [3.9, 19.6] as Span, b: [4.2, 19.7] as Span } as const;
export const TUNNEL = { x: [0.75, 3.55] as Span, b: [4.1, 20] as Span, top: 2.95, hoops: 14 } as const;
export const STAGE = { x: [9.2, 17.4] as Span, b: [16.55, 19.6] as Span, h: 0.85 } as const;
export const SCREEN = { x: [9.0, 19.3] as Span, b: 19.62, y: [1.5, 8.7] as Span } as const;

export const EXITS = [
  { id: "saloon", lot: SALOON, x: 4.35, b: 0.3, width: 1.9, height: 2.6 },
  { id: "annex", lot: ANNEX, x: SALOON_WIDTH + 5.6, b: 0.3, width: 1.7, height: 2.5 },
] as const;

export interface Opening { from: number; to: number; sill?: number; head: number }
/** "x" runs along the front at b = at, "b" runs front to back at x = at. from, to and openings are along the wall. */
export interface Wall { dir: "x" | "b"; at: number; t: number; from: number; to: number; y: Span; openings?: readonly Opening[] }
const door = (e: (typeof EXITS)[number]): Opening => ({ from: e.x - e.width / 2, to: e.x + e.width / 2, head: e.height });
export const WALLS: readonly Wall[] = [
  { dir: "x", at: 0.15, t: 0.3, from: 0, to: WIDTH, y: [0, ROOF], openings: EXITS.map(door) },
  { dir: "b", at: 0.15, t: 0.3, from: 0, to: DEPTH, y: [0, ROOF] },
  { dir: "b", at: WIDTH - 0.15, t: 0.3, from: 0, to: HALL_BACK, y: [0, ROOF] },
  { dir: "b", at: SALOON_WIDTH - 0.15, t: 0.3, from: HALL_BACK, to: DEPTH, y: [0, VIP_TOP] },
  { dir: "x", at: DEPTH - 0.15, t: 0.3, from: 0, to: SALOON_WIDTH, y: [0, VIP_TOP] },
  { dir: "x", at: 19.85, t: 0.3, from: SALOON_WIDTH, to: WIDTH, y: [0, ROOF] },
  // hall to the bar room below and the pony lounge above
  { dir: "x", at: 19.85, t: 0.3, from: 0.3, to: SALOON_WIDTH, y: [0, UNDER], openings: [{ from: 0.75, to: 3.55, head: 2.95 }, { from: 4.5, to: 8.2, head: 3.2 }] },
  { dir: "x", at: 19.85, t: 0.3, from: 0.3, to: SALOON_WIDTH, y: [UP, ROOF], openings: [{ from: 0.8, to: 4.9, head: 3.1 }, { from: 5.6, to: 8.2, sill: 1.05, head: 3.1 }] },
  // the lobby: a wall to the hall with a wide way in from the annex door, and the way into the tunnel
  { dir: "x", at: 4.1, t: 0.2, from: 0.3, to: WIDTH - 0.3, y: [0, UNDER], openings: [{ from: 0.75, to: 3.55, head: 2.95 }, { from: 12.4, to: 16.2, head: 3 }] },
  { dir: "b", at: SALOON_WIDTH, t: 0.2, from: 0.3, to: 4, y: [0, UNDER], openings: [{ from: 1.1, to: 3.1, head: 2.6 }] },
  // the tunnel
  { dir: "b", at: 0.52, t: 0.44, from: 4.2, to: 19.7, y: [0, UNDER] },
  { dir: "b", at: 3.72, t: 0.34, from: 4.2, to: 19.7, y: [0, UNDER] },
  // restrooms at the very back of the bar room
  { dir: "x", at: 35.4, t: 0.16, from: 0.3, to: SALOON_WIDTH - 0.3, y: [0, UNDER], openings: [{ from: 1.4, to: 2.4, head: 2.2 }, { from: 6.2, to: 7.2, head: 2.2 }] },
  { dir: "b", at: 4.35, t: 0.16, from: 35.48, to: DEPTH - 0.3, y: [0, UNDER] },
];

/** Floor plates under and over each other. The hall's own floor has the round hole of the pit and is built apart. */
export const PLATES: readonly { x: Span; b: Span; top: number; t: number }[] = [
  { x: [0, WIDTH], b: [0, HALL.b[0]], top: 0, t: 0.3 }, { x: [0, HALL.x[0]], b: [HALL.b[0], HALL_BACK], top: 0, t: 0.3 }, { x: [0, SALOON_WIDTH], b: [HALL.b[1], DEPTH], top: 0, t: 0.3 }, { x: [SALOON_WIDTH, WIDTH], b: [HALL.b[1], HALL_BACK], top: 0, t: 0.3 },
  { x: [0.3, WIDTH - 0.3], b: [0.3, 4.2], top: UP, t: 0.3 }, { x: [18.1, WIDTH - 0.3], b: [4.2, 5.6], top: UP, t: 0.3 }, { x: [0.3, 5.4], b: [4.2, 19.7], top: UP, t: 0.3 },
  { x: [0.3, 6.85], b: [19.7, DEPTH - 0.3], top: UP, t: 0.3 }, { x: [6.85, SALOON_WIDTH - 0.3], b: [19.7, 22.3], top: UP, t: 0.3 }, { x: [6.85, SALOON_WIDTH - 0.3], b: [30.4, DEPTH - 0.3], top: UP, t: 0.3 },
];

/** Straight stairs up to the upper level: across x, foot and head along b. */
export const STAIRS = [
  { id: "hall", x: [18.15, 19.55] as Span, foot: 13.6, head: 5.6, risers: 25 },
  { id: "bar", x: [6.95, 8.35] as Span, foot: 22.6, head: 30.4, risers: 25 },
] as const;

/** Rails at the edges of the upper level, each a line of plan points. */
export const RAILS: readonly (readonly (readonly [number, number])[])[] = [
  [[5.4, 19.7], [5.4, 4.2], [18.1, 4.2], [18.1, 5.6]], [[18.1, 5.6], [18.1, 13.4]],
  [[8.4, 22.3], [6.85, 22.3], [6.85, 30.4]],
];

export interface Bar { id: string; name: string; x: number; b: number; y: number; face: Face; length: number }
export const BARS: readonly Bar[] = [
  { id: "hall", name: "The Watering Hole", x: 3.95, b: 9.8, y: 0, face: "right", length: 6.4 },
  { id: "room", name: "Last Chance Trough", x: 0.35, b: 26.4, y: 0, face: "right", length: 8 },
  { id: "pony", name: "Pony Up", x: 0.35, b: 26.0, y: UP, face: "right", length: 5 },
];
export const BULL = { x: 4.3, b: 32.9, r: 2.05 } as const;

/** Places a walk through the club should be able to reach: plan point and floor height. */
export const ROOMS: readonly { name: string; x: number; b: number; y: number }[] = [
  { name: "lobby", x: 4.35, b: 2, y: 0 }, { name: "annex lobby", x: 14.3, b: 2, y: 0 }, { name: "tunnel", x: 2.15, b: 12, y: 0 }, { name: "bar room", x: 4.6, b: 22, y: 0 }, { name: "bull ring", x: 7.2, b: 32.4, y: 0 },
  { name: "cowpokes", x: 1.9, b: 36.6, y: 0 }, { name: "cowfolk", x: 6.7, b: 36.6, y: 0 }, { name: "hall by the bar", x: 7, b: 16.6, y: 0 }, { name: "hall by the stairs", x: 18.6, b: 15, y: 0 }, { name: "dance floor", x: PIT.x, b: PIT.b, y: -PIT.depth },
  { name: "front balcony", x: 10, b: 2.6, y: UP }, { name: "side balcony", x: 4.4, b: 12, y: UP }, { name: "pony lounge", x: 4.6, b: 24, y: UP }, { name: "back of the lounge", x: 5, b: 35.2, y: UP },
];
