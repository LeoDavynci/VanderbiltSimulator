// The public garage under Fifth + Broadway, one full floor of it. Plan meters: x across from the 6th Avenue side toward the brick lane, b back
// from Broadway. The size is the building's own footprint and the clearance is the posted one (fifthandb.com/pages/parking, December 2026).
// Rows, columns and ramp are laid out like a normal American garage, since no floor plan is public.
import { street } from "./broadway/frame";

export const GARAGE_LOT = "way/828131426";
export const GARAGE_DOORS = { broadway: "Fifth + Broadway parking", lane: "Fifth + Broadway parking, lane stairs", mouth: "Fifth + Broadway parking, drive in" } as const;
export type GarageDoor = keyof typeof GARAGE_DOORS;
type Span = readonly [number, number];

export const SIZE = { x: 42, b: 82, ceiling: 3.1, beam: 2.5 } as const; // beam: 8 ft 2 in
const U0 = -274, W0 = -19;
export const toWorld = (x: number, b: number): [number, number] => street(U0 + x, W0 - b);

const BAY = 2.75, DEEP = 5.2, END = 7;
/** Rows of bays: where the row lies across the floor, which way the cars nose in, and the color of its columns. */
export const ROWS: readonly { id: string; x: Span; nose: 1 | -1; from: number; to: number }[] = [
  { id: "A", x: [0.3, 5.5], nose: -1, from: END, to: 75.75 }, { id: "B", x: [11.9, 17.1], nose: 1, from: END, to: 75.75 },
  { id: "C", x: [17.1, 22.3], nose: -1, from: END, to: 75.75 }, { id: "D", x: [28.7, 33.9], nose: 1, from: END, to: 75.75 },
];
export interface Bay { row: string; n: number; x: number; b: number; nose: 1 | -1; accessible: boolean }
export const BAYS: readonly Bay[] = ROWS.flatMap((r) => Array.from({ length: Math.round((r.to - r.from) / BAY) }, (_, i): Bay => ({ row: r.id, n: i + 1, x: (r.x[0] + r.x[1]) / 2, b: r.from + BAY * (i + 0.5), nose: r.nose, accessible: r.id === "D" && i < 4 })));
export const BAY_SIZE = [DEEP, BAY] as const;
/** Bays nobody has taken: a steady third, more of them far from the stairs, and the accessible ones. */
export const taken = (q: Bay): boolean => !q.accessible && (q.n * 7 + q.row.charCodeAt(0) * 5) % 11 < (q.n > 18 ? 5 : 8);
/** Square columns, between every third bay at the head of the rows. */
export const COLUMNS: readonly { x: number; b: number; tag: string }[] = [0.55, 17.1, 34.15].flatMap((x, k) => Array.from({ length: 9 }, (_, i) => ({ x, b: END + BAY * 3 * i + (k === 1 ? BAY * 1.5 : 0), tag: `${"ACD"[k]}${i + 1}` })).filter((c) => c.b < 76));
export const COLUMN = 0.62;
/** The way up to Broadway and down to the next floor, both behind a gate. */
export const RAMP = { x: [35.6, 41.4], b: [30, 70] } as const;
/** The stair lobbies: inside doors on their walls. face: the way the door looks. */
export const EXITS: readonly { id: GarageDoor; x: number; b: number; face: "back" | "left"; width: number; height: number; /** Steps into the room on arrival, when more than usual. */ step?: number; walkIn?: true }[] = [
  { id: "broadway", x: 25.5, b: 2.95, face: "back", width: 1.8, height: 2.3 }, { id: "lane", x: 38.4, b: 20.6, face: "left", width: 1.6, height: 2.3 },
  { id: "mouth", x: 8.7, b: -4.6, face: "back", width: 6.2, height: 2.6, step: 5.4, walkIn: true },
];
/** The drive from Broadway: a short tunnel in front of the first aisle, with daylight at its end. */
export const MOUTH = { x: [5.6, 11.8], b: [-6, 0] } as const;
/** Solid blocks of the plan: outer walls, the two stair cores and the ramp's parapets. */
export const WALLS: readonly { x: Span; b: Span }[] = [
  { x: [-0.3, 0], b: [-0.3, 82.3] }, { x: [42, 42.3], b: [-0.3, 82.3] }, { x: [0, MOUTH.x[0]], b: [-0.3, 0] }, { x: [MOUTH.x[1], 42], b: [-0.3, 0] }, { x: [MOUTH.x[0] - 0.3, MOUTH.x[0]], b: [-6, -0.3] }, { x: [MOUTH.x[1], MOUTH.x[1] + 0.3], b: [-6, -0.3] }, { x: [MOUTH.x[0] - 0.3, MOUTH.x[1] + 0.3], b: [-6.3, -6] }, { x: [0, 42], b: [82, 82.3] },
  { x: [21.5, 29.5], b: [0, 2.9] }, { x: [38.45, 42], b: [16.4, 25] }, { x: [35.4, 35.6], b: [30, 70] }, { x: [41.4, 42], b: [30, 70] },
];
