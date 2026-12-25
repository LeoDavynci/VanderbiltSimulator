// The Board of Harmless Demolition's lot: three empty buildings north of Lower Broadway, put together from loose pieces, that a fireball can
// knock apart (src/systems/testLot.ts). Invented names. Local axes: x toward Broadway, z toward the river, y up from each building's slab.
import { BROADWAY, street, toStreet } from "./frame";
import type { Post, Stop } from "./street";
import type { Sign } from "./kit";

export type Matter = "brick" | "concrete" | "glass" | "wood" | "steel" | "roof" | "sign" | "crate" | "tank";
/** A box: its middle, its size along its own length, height and thickness, and whether it is turned to run along x. turn is a quarter turn or 0. */
export interface Piece { building: number; matter: Matter; x: number; y: number; z: number; l: number; h: number; t: number; turn: 0 | 1; sign?: Sign }
export interface TestBuilding { name: string; /** Middle of the slab. */ x: number; z: number; /** Half sizes of the slab. */ hx: number; hz: number; height: number }

const MID = { u: -434, w: -128 } as const;
/** What counts as the lot, half sizes about its middle. */
export const LOT = { hx: 25, hz: 35 } as const;
const RAD = Math.PI / 180;
export const LOT_YAW = BROADWAY.grid * RAD;
export const LOT_AT: readonly [number, number] = street(MID.u, MID.w);
/** Local to world and back. */
export const fromLot = (x: number, z: number): [number, number] => street(MID.u + z, MID.w + x);
export const toLot = (wx: number, wz: number): [number, number] => { const [u, w] = toStreet(wx, wz); return [w - MID.w, u - MID.u]; };
export const inLot = (wx: number, wz: number): boolean => { const [x, z] = toLot(wx, wz); return Math.abs(x) < LOT.hx && Math.abs(z) < LOT.hz; };

export const BUILDINGS: readonly TestBuilding[] = [
  { name: "Huff & Puff Insurance", x: 0, z: -22, hx: 5.4, hz: 6.4, height: 7 }, { name: "Wobble Tower", x: 0, z: 0, hx: 5.4, hz: 7.4, height: 13.4 }, { name: "The Last Straw Saloon", x: 0, z: 22, hx: 5.9, hz: 8.4, height: 11 },
];

type Side = { turn: 0 | 1; at: (along: number) => readonly [number, number] };
const T = 0.3;
/** The four walls of a box W wide on z and D deep on x. Panels run along z on the front and back, along x on the ends. */
const sides = (D: number, W: number): Record<"front" | "back" | "left" | "right", Side & { len: number }> => ({
  front: { turn: 0, at: (a) => [D / 2 - T / 2, a], len: W }, back: { turn: 0, at: (a) => [-D / 2 + T / 2, a], len: W },
  left: { turn: 1, at: (a) => [a, -W / 2 + T / 2], len: D - 2 * T }, right: { turn: 1, at: (a) => [a, W / 2 - T / 2], len: D - 2 * T },
});
type Hole = { from: number; to: number; y0: number; y1: number; glass?: true };

/** A course of panels between two ends, leaving out the holes. Every second course starts with a half panel, so the wall is bonded like brick. */
function wall(b: number, s: Side & { len: number }, y0: number, courses: number, h: number, l: number, matter: Matter, holes: readonly Hole[]): Piece[] {
  const out: Piece[] = [], end = s.len / 2;
  const put = (a0: number, a1: number, y: number, m: Matter, high: number, t: number): void => { const [x, z] = s.at((a0 + a1) / 2); out.push({ building: b, matter: m, x, y: y + high / 2, z, l: +(a1 - a0).toFixed(3), h: high, t, turn: s.turn }); };
  for (let c = 0; c < courses; c++) {
    const y = y0 + c * h, cuts = holes.filter((q) => y > q.y0 - 0.01 && y < q.y1 - 0.01);
    for (let a = -end - (c % 2 ? l / 2 : 0); a < end - 0.01; a += l) {
      let from = Math.max(a, -end); const to = Math.min(a + l, end);
      for (const q of cuts) { if (q.to <= from || q.from >= to) continue; if (q.from - from > 0.24) put(from, q.from, y, matter, h, T); from = Math.max(from, q.to); }
      if (to - from > 0.24) put(from, to, y, matter, h, T);
    }
  }
  for (const q of holes) if (q.glass) put(q.from, q.to, q.y0, "glass", q.y1 - q.y0, 0.08);
  return out;
}
/** A floor or roof of square slabs between the walls. */
function slab(b: number, D: number, W: number, y: number, nx: number, nz: number, matter: Matter, t = 0.24): Piece[] {
  const a = D / nx, c = W / nz;
  return Array.from({ length: nx * nz }, (_, i): Piece => ({ building: b, matter, x: -D / 2 + (Math.floor(i / nz) + 0.5) * a, y: y + t / 2, z: -W / 2 + ((i % nz) + 0.5) * c, l: c, h: t, t: a, turn: 0 }));
}
const post = (b: number, matter: Matter, x: number, z: number, y: number, h: number, t: number): Piece => ({ building: b, matter, x, y: y + h / 2, z, l: t, h, t, turn: 0 });
const board = (b: number, x: number, y: number, z: number, w: number, h: number, sign: Partial<Sign> & Pick<Sign, "lines">): Piece => ({ building: b, matter: "sign", x, y: y + h / 2, z, l: w, h, t: 0.12, turn: 0, sign: { x: 0, y: 0, w, h, bg: "#f3ead2", ink: "#7a1f1a", ...sign } });
const crate = (b: number, x: number, z: number, y: number, s = 0.8): Piece => ({ building: b, matter: "crate", x, y: y + s / 2, z, l: s, h: s, t: s, turn: 0 });

/** Two storeys of brick with one steel post in the middle: walls that carry. */
function huff(): Piece[] {
  const b = 0, D = 8, W = 10, s = sides(D, W), win = (c: number, y: number): Hole => ({ from: c - 0.8, to: c + 0.8, y0: y, y1: y + 1.5, glass: true }), low = 0.75, F = 3.24;
  const out: Piece[] = [];
  for (const [k, y] of [[0, 0], [1, F]] as const) {
    out.push(...wall(b, s.front, y, 4, 0.75, 1.6, "brick", k ? [win(-3, y + low), win(0, y + low), win(3, y + low)] : [win(-3, y + low), { from: -0.8, to: 0.8, y0: y, y1: y + 2.25 }, win(3, y + low)]));
    out.push(...wall(b, s.back, y, 4, 0.75, 1.6, "brick", [win(-2.4, y + low), win(2.4, y + low)]), ...wall(b, s.left, y, 4, 0.75, 1.6, "brick", [win(0, y + low)]), ...wall(b, s.right, y, 4, 0.75, 1.6, "brick", [win(0, y + low)]));
    out.push(post(b, "steel", 0, 0, y, 3, 0.26), ...slab(b, D, W, y + 3, 4, 4, k ? "roof" : "concrete"));
  }
  for (const q of [s.front, s.back, s.left, s.right]) out.push(...wall(b, q, 2 * F, 1, 0.6, 1.6, "brick", []));
  out.push(board(b, D / 2 + 0.07, 2.4, 0, 6.4, 0.7, { lines: ["HUFF & PUFF INSURANCE"], font: "west", bg: "#23324a", ink: "#ffe3a0" }), board(b, D / 2 + 0.07, 3.6, -1.5, 1.2, 1.5, { lines: ["NOBODY", "HOME", "we checked twice"], font: "slab" }));
  out.push(crate(b, -2, -3, 0), crate(b, -2, -2.1, 0), crate(b, -2.1, -2.6, 0.8), crate(b, 1.8, 3, F, 0.7), crate(b, -1.5, 2.6, F, 0.9));
  return out;
}
/** Four floors on a concrete frame, open at the bottom: columns that carry, glass and low walls that only hang on. */
function wobble(): Piece[] {
  const b = 1, D = 8, W = 12, H = 3, out: Piece[] = [], s = sides(D - 0.1, W - 0.1), t = 0.26, F = H + t;
  for (let k = 0; k < 4; k++) {
    const y = k * F;
    for (const x of [-3.75, 0, 3.75]) for (const z of [-5.75, -2, 2, 5.75]) out.push(post(b, "concrete", x, z, y, H, 0.46));
    out.push(...slab(b, D, W, y + H, 4, 6, k === 3 ? "roof" : "concrete", t));
    if (k) for (const q of [s.front, s.back, s.left, s.right]) {
      const bay = q.turn ? [[-3.3, -0.25], [0.25, 3.3]] : [[-5.5, -2.25], [-1.75, 1.75], [2.25, 5.5]];
      for (const [a0, a1] of bay as [number, number][]) for (const [m, y0, h, th] of [["brick", 0, 0.9, 0.2], ["glass", 0.9, H - 0.9, 0.08]] as const) for (const i of [0, 1]) {
        const l = (a1 - a0) / 2, [x, z] = q.at(a0 + l * (i + 0.5)); out.push({ building: b, matter: m, x, y: y + y0 + h / 2, z, l: +l.toFixed(3), h, t: th, turn: q.turn });
      }
    }
  }
  out.push(board(b, D / 2 - 0.1, 4 * F, 0, 7.6, 1.5, { lines: ["WOBBLE TOWER"], font: "slab", bg: "#1d2226", ink: "#8fe0ff" }), board(b, D / 2 + 0.02, F + 0.12, 0, 3.2, 0.66, { lines: ["100% VACANT, 0% REGRETS"], font: "tall", bg: "#f2c230", ink: "#17120e" }));
  for (const [x, z, k] of [[-2, -4, 1], [-2, -3.1, 1], [1.6, 4, 1], [-1.5, 3.4, 2], [2, -4.1, 2], [-2, 0.6, 3], [1.8, -0.4, 3]] as const) out.push(crate(b, x, z, k * F, 0.75));
  return out;
}
/** A timber saloon with a false front, and a water tower on four legs beside it. */
function straw(): Piece[] {
  const b = 2, D = 9, W = 9, off = -3.2, s0 = sides(D, W), out: Piece[] = [], move = (q: Side & { len: number }): Side & { len: number } => ({ ...q, at: (a) => { const [x, z] = q.at(a); return [x, z + off]; } });
  const front = move(s0.front), win = (c: number): Hole => ({ from: c - 0.9, to: c + 0.9, y0: 0.9, y1: 2.4, glass: true });
  out.push(...wall(b, front, 0, 6, 0.6, 2, "wood", [{ from: -0.9, to: 0.9, y0: 0, y1: 2.4 }, win(-2.8), win(2.8)]), ...wall(b, move(s0.back), 0, 6, 0.6, 2, "wood", [win(-2.2), win(2.2)]), ...wall(b, move(s0.left), 0, 6, 0.6, 2, "wood", [win(-1)]), ...wall(b, move(s0.right), 0, 6, 0.6, 2, "wood", []));
  out.push(post(b, "wood", -1.4, off - 1.5, 0, 3.6, 0.3), post(b, "wood", -1.4, off + 1.5, 0, 3.6, 0.3), post(b, "wood", 1.6, off - 1.5, 0, 3.6, 0.3), post(b, "wood", 1.6, off + 1.5, 0, 3.6, 0.3), ...slab(b, D, W, 3.6, 4, 4, "roof", 0.2).map((p) => ({ ...p, z: p.z + off })));
  out.push(...wall(b, front, 3.8, 3, 0.6, 2, "wood", []), board(b, D / 2 + 0.07, 3.85, off, 7, 1.3, { lines: ["THE LAST STRAW", "saloon, closed on account of you"], font: "west", bg: "#3a2212", ink: "#ffd98a" }));
  out.push(crate(b, 2.2, off + 2.6, 0, 0.9), crate(b, -3, off - 2.4, 0, 0.9), crate(b, -3, off - 1.4, 0, 0.9));
  // the tower: four legs of two lengths with rails between, a deck, a round tank, a lid
  const tx = 0, tz = 5.1, r = 1.35;
  for (let k = 0; k < 2; k++) {
    for (const x of [-r, r]) for (const z of [-r, r]) out.push(post(b, "wood", tx + x, tz + z, k * 3.2, 3, 0.34));
    for (const e of [-r, r]) out.push({ building: b, matter: "wood", x: tx + e, y: k * 3.2 + 3.1, z: tz, l: 2 * r + 0.5, h: 0.2, t: 0.34, turn: 0 }, { building: b, matter: "wood", x: tx, y: k * 3.2 + 3.1, z: tz + e, l: 2 * r - 0.36, h: 0.2, t: 0.34, turn: 1 });
  }
  out.push(...slab(b, 3.6, 3.6, 6.4, 2, 2, "wood", 0.2).map((p) => ({ ...p, x: p.x + tx, z: p.z + tz })));
  for (let k = 0; k < 3; k++) out.push({ building: b, matter: "tank", x: tx, y: 6.6 + 0.45 + k * 0.9, z: tz, l: 3, h: 0.9, t: 3, turn: 0 });
  out.push({ building: b, matter: "roof", x: tx, y: 9.4, z: tz, l: 3.2, h: 0.2, t: 3.2, turn: 0 }, board(b, tx + 1.57, 6.95, tz, 2.3, 1.3, { lines: ["WATER", "mostly"], font: "west", bg: "#e8dfc8", ink: "#20405a" }));
  return out;
}
/** Every piece, in lot coordinates with y above its own building's slab. */
export const PIECES: readonly Piece[] = [huff(), wobble(), straw()].flatMap((l, i) => l.map((p) => ({ ...p, x: p.x + BUILDINGS[i]!.x, z: p.z + BUILDINGS[i]!.z })));

const at = (x: number, z: number, yaw: number): Post => { const [wx, wz] = fromLot(x, z); return { x: wx, z: wz, yaw: LOT_YAW + yaw * RAD }; };
const onStreet = (u: number, w: number, turn: number): Post => { const [x, z] = street(u, w); return { x, z, yaw: LOT_YAW + turn * RAD }; };
/** A wagon between the shuttle stop on Broadway and the lot, so nobody has to walk three blocks to throw something. */
export const WAGONS: readonly Stop<"wagon" | "lot">[] = [
  { id: "wagon", name: "Demolition wagon", at: onStreet(-176, -14.4, 90), arrive: onStreet(-172, -12.6, 0), prompt: "Ride to the demolition lot (empty buildings, bring a fireball)", to: "lot" },
  { id: "lot", name: "Harmless Demolition lot", at: at(19.5, 14, 0), arrive: at(18.5, 4, -90), prompt: "Ride back to Broadway", to: "wagon" },
];
/** Boards on posts: where they stand, and what they say. The first two are at the wagon's stops. */
export const BOARDS: readonly { at: Post; sign: Sign }[] = [
  { at: onStreet(-176, -14.4, 90), sign: { x: 0, y: 1.1, w: 2.2, h: 1.3, lines: ["DEMOLITION WAGON", "to three empty buildings", "nobody lives there, we knocked"], fonts: ["west", "tall", "tall"], sizes: [1, 0.6, 0.5], bg: "#f2c230", ink: "#17120e" } },
  { at: at(19.5, 14, 90), sign: { x: 0, y: 1.1, w: 2.2, h: 1.3, lines: ["WAGON", "back to Broadway"], fonts: ["west", "tall"], sizes: [1, 0.6], bg: "#f2c230", ink: "#17120e" } },
  { at: at(15.5, 0, 90), sign: { x: 0, y: 0.9, w: 4.4, h: 2.0, lines: ["BOARD OF HARMLESS DEMOLITION", "Aim a fireball at a building. N puts it back.", "All three are empty. The mice got a hotel."], fonts: ["slab", "tall", "tall"], sizes: [1, 0.72, 0.62], bg: "#17251f", ink: "#ffe9b0" } },
];
