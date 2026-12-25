import type { StreetFrame } from "../broadway/frame";
import { box, type Lot, type Op } from "../broadway/kit";
import { dark, g, grid, hipRoof, light, parts, ring, unit, walls } from "./belcourtEast";
import { house, noRoofKit, shell, walk, type House } from "./commonsEdge";
import type { Strip } from "./index";

// Adelicia Street between 20th and 19th: the divinity house, a small brick house and the publishers under red tiles. Sources: the mapped outlines,
// the lidar scan and Google Earth of October 2025. On Adelicia u runs east and w is south of the middle of the street, on 20th u runs north.
type P2 = readonly [number, number];
const curb = (): number => 3.4;
const TWENTIETH: StreetFrame = { grid: 8.2, x: 425, z: -30, curb, paved: false }, ADELICIA: StreetFrame = { grid: 97.4, x: 560, z: -3.5, curb, paved: false };

// Disciples Divinity House: three storeys of red brick with long glass bands between white slabs on the street side, a low entrance hall before it.
function divinityHouse(): Lot {
  const u: P2 = [-3.8, 15], front = 14.1, W = 18.8, D = 5.9, H = 4.2, X = -10.8, E = 16, B = 20.1, T = 10.6, FY = [1.0, 4.6, 7.7], k = shell("S", u, front), f = k.front(), up = k.front(D), b = k.back(B), l = k.left(X), r = k.right(E);
  for (const y of FY.slice(1)) for (const [a, e, n] of [[-10, 15.4, 3]] as const) for (const p of parts(a, e, n)) { up.win(p, y, 7.6, 1.9, { ...dark, cols: 6 }); up.op(p + 4.24, y - 0.5, 0.5, 2.9, 0.2, "red"); }
  for (const y of [4.25, 7.0, 10.0]) up.op((X + E) / 2, y, E - X, 0.36, 0.5, "trimWhite"); grid(up, [-7.4, -3.4], [1.0], 1.6, 1.6, { ...light, cols: 2 });
  for (const w of [l, r]) grid(w, parts(D + 1, B - 1, 4), FY, 1.2, 1.6, light); grid(b, parts(X + 1, E - 1, 8), FY, 1.2, 1.6, light); for (const [w, a, e] of [[l, D, B], [r, D, B], [b, X, E]] as const) w.op((a + e) / 2, T - 0.4, e - a + 0.1, 0.5, 0.16, "trimWhite");
  f.win(3.6, 0.8, 4.2, 2.1, { ...dark, cols: 4 }); f.win(15.2, 0.8, 4.2, 2.1, { ...dark, cols: 4 }); for (const w of [k.left(), k.right(W)]) w.win(3, 0.9, 2.4, 1.8, { ...dark, cols: 2 });
  return { id: "way/837306581", name: "Disciples Divinity House", side: "S", u, front, depth: D, height: H, wall: "red", cover: 3, blocks: [{ x: [X, E], back: [D, B], top: T, wall: "red" }], outline: ring("S", u, front, [[X, D], [0, D], [0, 0], [W, 0], [W, D], [E, D], [E, B], [X, B]]), windows: [], doors: [{ x: 9.4, w: 1.8, h: 2.3, name: "Disciples Divinity House" }],
    ops: [...k.ops, box(9.4, 2.9, 5.4, 1.1, 1.3, "trimWhite"), ...[7, 11.8].map((x) => unit(x, 0, -1.1, 0.3, 2.9, 0.3, "trimWhite")), box(W / 2, H - 0.3, W + 0.1, 0.4, 0.14, "trimWhite"), unit(9.4, -0.3, -1.6, 7, 0.36, 3.2, "concrete"), ...[-7, 2, 11].flatMap((x) => [10, 15].map((z) => unit(x, T, z, 0.9, 0.7, 0.9, "steel")))],
    signs: [{ x: 9.4, y: 3.05, w: 4.8, h: 0.8, lines: ["DISCIPLES", "DIVINITY HOUSE"], bg: "#f2efe6", ink: "#5a2320", out: 1.36, neon: 0.3 }], ...walls(k), note: "Read at an angle in the pictures; the ground floor behind the shrubs is a guess." };
}

const south: readonly House[] = [
  { id: "way/837306580", name: "Adelicia Street house", plate: ["ADELICIA ST"], side: "S", u: [-83.5, -72.9], w: [17.3, 28], eave: 6.6, rise: 4.0, roof: "hip", wall: "red", tone: "tan", rear: { x: [1, 9.6], depth: 8.8, top: 6.4, roof: "dark" },
    more: [...[-0.1, 10.7].map((x) => unit(x, 0, 5.6, 0.7, 10.6, 1.5, "redPaint")), { k: "poly", pts: [[2.4, 6.6], [8.2, 6.6], [5.3, 9.6]], out: 0.7, thick: 4, tone: "tan" }, { k: "poly", pts: [[2.8, 6.66], [7.8, 6.66], [5.3, 9.2]], out: 0.76, thick: 0.1, tone: "trimWhite" }], note: "Its street side is only seen from above. No number could be confirmed." },
];

// The publishers: a white villa of two wings under orange tiles, a glazed link and a two storey porch between them.
function tiledVilla(): Lot {
  const u: P2 = [-23.1, -11.5], front = -11.6, W = 11.6, D = 17.2, E = 7.0, X = 14.8, Z = 26.2, B0 = 7, B1 = 21, k = shell("N", u, front), f = k.front(), l = k.left(), r = k.right(W), b = k.back(D), e0 = k.front(B0), eb = k.back(B1), er = k.right(Z), ys = [1.0, 4.4], big = { ...light, cols: 2 };
  grid(f, [2.2, 9.4], ys, 1.2, 1.8, light); f.win(5.8, 4.3, 2.4, 1.9, { ...light, cols: 3 }); grid(l, parts(1, D - 1, 5), ys, 1.2, 1.7, light); grid(r, [2.4, 5.4], [4.4], 1.2, 1.7, light); grid(b, parts(1, W - 1, 3), ys, 1.2, 1.7, light);
  grid(e0, [16.8, 20.4, 24], ys, 1.5, 1.9, big); grid(er, parts(B0 + 1, B1 - 1, 4), ys, 1.2, 1.7, light); grid(eb, parts(X + 1, Z - 1, 3), ys, 1.2, 1.7, light); const link = k.front(8.4); link.win(13.2, 4.0, 2.2, 2.4, { ...dark, cols: 2 }); link.door(13.2, 1.4, 2.3, "The publishers, porch door"); k.back(18.4).win(13.2, 1.0, 2.0, 2.0, big); k.back(18.4).win(13.2, 4.4, 2.0, 2.0, big);
  for (const [w, a, e] of [[l, 0, D], [f, 0, W], [e0, X, Z], [er, B0, B1]] as const) w.op((a + e) / 2, E - 0.4, e - a, 0.4, 0.2, "trimWhite");
  const dormer = (x: number, z: number): Op[] => [unit(x, E + 1.2, z + 1.2, 1.5, 1.5, 2.4, "white"), { k: "poly", pts: [[x - 1.1, E + 2.6], [x + 1.1, E + 2.6], [x, E + 3.7]], out: 0.2 - z, thick: 3, tone: "orangePaint" }, box(x, E + 1.5, 1.0, 1.0, 0.06 - z, "ink", z - 0.04)];
  return { id: "way/450607590", name: "Universal Music Publishing Group Nashville", side: "N", u, front, depth: D, height: E, wall: "white", blocks: [{ x: [W, X], back: [8.4, 18.4], top: E, wall: "white" }, { x: [X, Z], back: [B0, B1], top: E, wall: "white" }], outline: ring("N", u, front, [[0, 0], [W, 0], [W, 8.4], [X, 8.4], [X, B0], [Z, B0], [Z, B1], [X, B1], [X, 18.4], [W, 18.4], [W, D], [0, D]]),
    windows: [], doors: [{ x: 5.8, w: 1.6, h: 2.3, name: "Universal Music Publishing Group Nashville" }],
    ops: [noRoofKit, ...k.ops, ...hipRoof(0, W, 0, D, E, 4.4, "orangePaint", "trimWhite", 0.8), ...hipRoof(X, Z, B0, B1, E, 4.2, "orangePaint", "trimWhite", 0.8), { k: "ridge", x0: 6, x1: 20.4, y: E + 0.1, from: 8, to: 18.8, h: 3.2, tone: "orangePaint" }, unit(13.2, E + 0.6, 14.6, 2.4, 2.6, 4, "slate"), ...dormer(5.8, 1.6), ...dormer(20.5, B0 + 1.6),
      // the front portico, and the porch with a deck over it
      box(5.8, 2.6, 3.6, 0.4, 1.5, "trimWhite"), box(5.8, 3.0, 3.4, 0.7, 1.4, "trimWhite", -1.3), ...[4.2, 7.4].map((x): Op => ({ k: "tank", x, y: 0, back: -1.25, r: 0.16, h: 2.6, tone: "trimWhite" })), unit(5.8, -0.3, -0.9, 4.2, 0.36, 1.8, "concrete"),
      unit(19, 3.05, 5.2, 14.4, 0.3, 3.6, "trimWhite"), unit(19, 4.2, 3.5, 14.4, 0.08, 0.08, "trimWhite"), ...parts(12, 26.2, 9).map((x) => unit(x, 3.35, 3.5, 0.06, 0.9, 0.06, "trimWhite")), ...[12.2, 16.8, 21.4, 26].map((x): Op => ({ k: "tank", x, y: 0, back: 3.7, r: 0.16, h: 3.05, tone: "trimWhite" })), unit(19, -0.3, 5.2, 14.4, 0.36, 3.6, "concrete")],
    signs: [{ x: 5.8, y: 3.06, w: 3.0, h: 0.56, lines: ["1904", "SONGS KEPT INSIDE"], sizes: [0.55, 0.45], bg: "#2a2522", ink: "#f3e6cf", out: 1.46, neon: 0.3 }], ...walls(k), note: "The sign's words are made up." };
}

export const ADELICIA_STREET: readonly Strip[] = [
  { id: "Twentieth", name: "20th Avenue South at Adelicia", frame: TWENTIETH, lots: [divinityHouse()], replaces: [], ground: [g("walk", "plaza", 4.4, 6.8, 6, 13.7)] },
  { id: "Adelicia", name: "Adelicia Street", frame: ADELICIA, lots: [...south.map(house), tiledVilla()], replaces: [], ground: [...south.map(walk), g("walk-villa", "plaza", -18.2, -16.4, -11.3, -4.4), g("walk-porch", "plaza", -11, -9.4, -14.4, -4.4), g("lot-villa", "road", -14, 12, -56, -35)], cars: [{ from: [-12, -53], to: [10, -53], turn: 90, every: 2.9, skip: [1, 4, 5] }] },
];
