import type { StreetFrame } from "../broadway/frame";
import { box, type Lot, type Op } from "../broadway/kit";
import { dark, g, grid, light, parts, ring, unit, walls } from "./belcourtEast";
import { house, noRoofKit, shell, walk, type House } from "./commonsEdge";
import type { Strip } from "./index";
import { beside } from "./kitParts";

// The houses that were still missing on the east side of 17th Avenue South, from 1206 down past Horton Avenue, and the coach houses behind 18th.
// Sources: the mapped outlines, heights from the lidar scan and Google Earth of October 2025. u runs north, w is east of the middle of the street.
type P2 = readonly [number, number];
const curb = (): number => 4.4;
const SEVENTEENTH: StreetFrame = { grid: 8.5, x: 755, z: -517, curb, paved: false }, ALLEY = beside({ grid: 8.8, x: 641, z: -502, curb: () => 1.8, paved: false }, 57);
const NUMBER = "Tenant not confirmed: the plate gives the likely street number, counted from numbered neighbours.", TREES = `Under trees in every picture: roof and color are partly guesses. ${NUMBER}`;

const houses: readonly House[] = [
  { id: "way/1132393240", name: "1206 17th Avenue South", plate: "1206", side: "S", u: [-68, -55.1], w: [14.9, 27.2], eave: 6.6, rise: 3.8, roof: "hip", wall: "cream", tone: "awningRed", dormers: 1, dormerTone: "awningRed", door: 0.26, rear: { x: [0.6, 11.4], depth: 3.9, top: 8.2, roof: "trimWhite" }, note: NUMBER,
    more: [{ k: "gable", x: 3.4, y: 2.75, back: -2.6, w: 5.2, h: 1.2, depth: 2.8, tone: "awningRed" }, unit(3.4, 2.5, -1.25, 4.8, 0.26, 2.5, "trimWhite"), ...[1.2, 5.6].map((x) => unit(x, 0, -2.2, 0.45, 2.5, 0.45, "trimCream")), unit(3.4, -0.3, -1.3, 4.9, 0.36, 2.6, "concrete"), ...[0.6, 11.4].map((x) => unit(x, 6.6, 14.2, 0.9, 3.2, 4.0, "cream")), unit(6, 8.3, 14.2, 10, 0.8, 3.2, "awningRed"), unit(12.3, 0, 9, 1.0, 7.4, 9, "cream")] },
  { id: "way/1073611434", name: "1208 17th Avenue South", plate: "1208", side: "S", u: [-82.9, -71.8], w: [12.5, 30.5], eave: 3.7, rise: 4.4, roof: "side", wall: "tan", tone: "slate", porch: "slate", dormers: 1, chimney: 0.22, note: NUMBER },
  { id: "way/1073870767", name: "1214 17th Avenue South", plate: "1214", side: "S", u: [-129.6, -119.7], w: [12, 29.7], eave: 4.4, rise: 4.4, roof: "front", wall: "slate", tone: "dark", porch: "dark", chimney: 0.18, note: TREES },
  { id: "way/1073611445", name: "1226 17th Avenue South", plate: "1226", side: "S", u: [-231.8, -222.1], w: [17, 42], eave: 4.6, rise: 2.3, roof: "front", wall: "red", tone: "dark", porch: "dark", note: TREES },
  { id: "way/674123042", name: "1400 17th Avenue South", plate: "1400", side: "S", u: [-320.9, -307.2], w: [14.4, 34.9], eave: 6.2, rise: 3.2, roof: "hip", wall: "white", tone: "dark", porch: "dark", chimney: 0.14, note: TREES },
  { id: "way/674123043", name: "1402 17th Avenue South", plate: "1402", side: "S", u: [-335.8, -323], w: [19.2, 37.8], eave: 6.4, rise: 3.0, roof: "hip", wall: "gray", tone: "tan", porch: "tan", note: "The number is on the map. The street side is under trees: its porch is a guess.", more: [unit(9.5, 0, 16.8, 4.4, 5.6, 0.12, "mint")] },
  { id: "way/674123044", name: "1404 17th Avenue South", plate: "1404", side: "S", u: [-351, -339.6], w: [15.8, 33.8], eave: 4.4, rise: 4.4, roof: "side", wall: "red", tone: "plum", porch: "plum", rear: { x: [4, 11.4], depth: 6.3, top: 3.6, roof: "plum" }, note: NUMBER },
  { id: "way/674123045", name: "1406 17th Avenue South", plate: "1406", side: "S", u: [-370.5, -358], w: [15.9, 31.3], eave: 4.8, rise: 3.8, roof: "side", wall: "slate", tone: "slate", porch: "slate", dormers: 1, note: NUMBER },
  { id: "way/674123046", name: "1408 17th Avenue South", plate: "1408", side: "S", u: [-385.5, -374.1], w: [16.8, 32], eave: 5.8, rise: 3.0, roof: "hip", wall: "cream", tone: "brown", porch: "brown", note: TREES },
  { id: "way/674123047", name: "1410 17th Avenue South", plate: "1410", side: "S", u: [-402.4, -389.6], w: [16.6, 32.8], eave: 5.6, rise: 3.6, roof: "side", wall: "white", tone: "gray", porch: "gray", dormers: 2, note: TREES },
];

// 1210: a store of white block under one long gray roof, with a ribbon of glass over the back lot.
function longRoof(): Lot {
  const u: P2 = [-100.1, -84.7], front = 13.4, W = 15.4, D = 16.4, H = 5.6, k = shell("S", u, front), f = k.front(), b = k.back(D), l = k.left(), r = k.right(W);
  f.win(3.2, 0.6, 3.6, 2.0, { ...dark, cols: 3 }); f.win(12.2, 0.6, 3.6, 2.0, { ...dark, cols: 3 }); grid(f, parts(1, W - 1, 6), [3.9], 1.7, 0.9, { ...dark, cols: 2 }); grid(b, parts(0.8, W - 0.8, 9), [3.7], 1.25, 1.2, { ...dark, cols: 1 }); b.op(7.7, 0, 3.4, 2.9, 0.08, "steel"); b.op(13, 0, 1.1, 2.2, 0.06, "green"); grid(l, [5, 11], [1.2], 1.4, 1.2, { ...dark, cols: 2 });
  for (const [w, o] of [[l, 1], [r, 1]] as const) w.op(D / 2, H - 0.25, D, 0.3, 0.06 * o, "gray");
  const tri = (out: number): Op => ({ k: "poly", pts: [[0, H - 0.05], [D, H - 0.05], [D / 2, H + 2.1]], out, thick: 0.2, tone: "white" });
  return { id: "way/1073611435", name: "1210 17th Avenue South", side: "S", u, front, depth: D, height: H, wall: "white", windows: [], doors: [{ x: 7.7, w: 1.6, h: 2.2, name: "1210 17th Avenue South" }],
    ops: [...k.ops, { k: "ridge", x0: -0.3, x1: W + 0.3, y: H + 0.1, from: -0.6, to: D + 0.5, h: 2.4, tone: "gray" }, { k: "awning", x: W / 2, y: 2.75, w: W, h: 0.9, out: 2.0, tone: "slate" }, ...[0.3, 5.2, 10.2, 15.1].map((x) => unit(x, 0, -1.8, 0.18, 2.75, 0.18, "ink")), unit(W / 2, -0.3, -1, W, 0.36, 2, "concrete")],
    signs: [{ x: 7.7, y: 2.36, w: 2.6, h: 0.34, lines: ["1210"], bg: "#22282c", ink: "#f3ead6", out: 0.16, neon: 0.2 }], flank: { at: "left", windows: [], ops: [...k.side, tri(0.02), tri(0.18 - W)] }, extra: { windows: k.windows, doors: k.doors }, note: `The street wall is in the shade of its porch: a guess. ${NUMBER}` };
}
// Behind 1220: a white box with two garage doors on the alley, a dark roof leaning one way over half of it.
function garageLoft(): Lot {
  const u: P2 = [-184.9, -170.4], front = 34.2, W = 14.5, D = 8.2, H = 6.6, k = shell("S", u, front), b = k.back(D), f = k.front(), l = k.left(), r = k.right(W);
  for (const x of [3.6, 10.9]) { b.op(x, 0, 5.2, 2.5, 0.05, "ink"); for (const y of [0.6, 1.2, 1.8]) b.op(x, y, 5.2, 0.05, 0.08, "slate"); } grid(b, [2.4, 5.4, 9.2, 12.4], [3.9], 0.9, 1.5, { ...dark, cols: 1 }); grid(f, [3, 6.6], [4], 1.4, 1.4, dark); grid(l, [4], [1, 4], 1.2, 1.4, dark); f.win(11, 7.4, 3.4, 1.7, { ...dark, cols: 3 });
  r.door(3.6, 1.1, 2.1, "1220 17th Avenue South, loft"); r.op(3.6, 2.4, 1.8, 0.14, 0.9, "ink");
  return { id: "way/1073611442", name: "1220 17th Avenue South, loft", side: "S", u, front, depth: D, height: H, wall: "white", cover: 0, blocks: [{ x: [7.4, W], back: [0, 6.4], y0: H, top: 9.8, wall: "white" }], windows: [], doors: [],
    ops: [noRoofKit, ...k.ops, box(3.6, H - 0.1, 7.4, 0.3, 0.1, "trimWhite"), { k: "poly", pts: [[7.0, 10.9], [14.9, 9.7], [14.9, 9.95], [7.0, 11.15]], out: 0.4, thick: 7.2, tone: "slate" }, { k: "poly", pts: [[7.4, 9.7], [14.5, 9.7], [7.4, 10.9]], out: 0.02, thick: 6.3, tone: "white" }, { k: "deck", x0: 0.3, x1: 7.2, from: 0.3, to: 7.9, y: H + 0.05, tone: "deckWood", rail: "ink" }], signs: [], ...walls(k), note: "The map has only its taller half." };
}

// Behind 1100 and 1102 18th: a low coach house with parapet gables, and a cream house of three floors with four dormers over glass garage doors.
function coachHouses(): Lot {
  const u: P2 = [101.2, 117.2], front = -5, W = 16, D = 12.6, E = 6.0, X = -12.7, T = 9.4, B0 = 9.9, B1 = 19.8, k = shell("N", u, front), f = k.front(), h = k.front(B0), b = k.back(D), hb = k.back(B1), hl = k.left(X), r = k.right(W), l = k.left();
  f.win(3, 0.8, 1.2, 1.5, light); f.win(8.4, 0.8, 1.2, 1.5, light); f.win(12, 0.8, 1.2, 1.5, light); grid(f, [3, 6.4, 9.8, 13], [3.8], 1.0, 1.4, light); grid(b, [4, 7.2, 10.4, 13.6], [0.9, 3.8], 1.1, 1.4, light); grid(r, [3, 9], [0.9, 3.8], 1.1, 1.4, light); grid(l, [4], [3.8], 1.1, 1.4, light);
  for (const x of [-11, -7.6, -4.2]) { h.win(x, 0.1, 2.5, 2.4, { panes: "grid", frame: "white", cols: 4, trim: 0.14 }); } grid(h, [-11.2, -8.2, -5.2, -2.2], [6.2], 1.1, 1.7, light); grid(h, [-9.6, -5.6], [3.4], 1.2, 1.5, light); h.door(-1.6, 1.1, 2.1, "1102 18th Avenue South, rear"); grid(hb, [-10.6, -7.2, -3.8], [0.9, 3.6, 6.4], 1.1, 1.5, light); grid(hl, [B0 + 3, B0 + 7], [0.9, 3.6, 6.4], 1.1, 1.5, light);
  const dorm = (x: number): Op[] => [unit(x, T + 0.3, B0 + 1.6, 1.4, 2.0, 2.2, "cream"), { k: "poly", pts: [[x - 0.95, T + 2.2], [x + 0.95, T + 2.2], [x, T + 3.2]], out: -B0 - 0.3, thick: 3.0, tone: "slate" }, box(x, T + 0.7, 0.95, 1.4, -B0 - 0.44, "trimWhite", B0 + 0.5), box(x, T + 0.8, 0.7, 1.2, -B0 - 0.4, "ink", B0 + 0.46)];
  const gable = (x: number, b0: number, b1: number, y: number, rise: number, tone: "cream" | "white"): Op => ({ k: "poly", pts: [[b0, y - 0.05], [b1, y - 0.05], [(b0 + b1) / 2, y + rise]], out: -x, thick: 0.2, tone });
  return { id: "way/1118732870", name: "1100 18th Avenue South, rear", side: "N", u, front, depth: D, height: E, wall: "cream", blocks: [{ x: [X, 0], back: [B0, B1], top: T, wall: "cream" }], outline: ring("N", u, front, [[X, B0], [0, B0], [0, 0], [W, 0], [W, D], [0, D], [0, B1], [X, B1]]), windows: [], doors: [{ x: 5.7, w: 1.1, h: 2.1, name: "1100 18th Avenue South, rear" }],
    ops: [noRoofKit, ...k.ops, { k: "ridge", x0: 0.2, x1: W - 0.2, y: E + 0.1, from: -0.5, to: D + 0.5, h: 2.6, tone: "gray" }, { k: "ridge", x0: X - 0.3, x1: 0.3, y: T + 0.1, from: B0 - 0.4, to: B1 + 0.4, h: 3.4, tone: "slate" }, ...[-11.2, -8.2, -5.2, -2.2].flatMap(dorm), ...[0.5, W - 0.5].map((x) => unit(x, E + 1.4, D / 2, 0.8, 2.6, 1.5, "cream")),
      // the outside stair to the upper floor
      ...Array.from({ length: 9 }, (_, i) => unit(16.6, 0, -2.2 + i * 0.42, 1.0, 0.35 * (i + 1), 0.42, "deckWood")), unit(16.6, 3.1, 2.4, 1.0, 0.14, 1.6, "deckWood"), box(5.7, 2.4, 1.9, 0.14, 0.8, "slate")],
    signs: [{ x: 5.7, y: 2.58, w: 1.5, h: 0.4, lines: ["1100 REAR"], bg: "#22282c", ink: "#f3ead6", out: 0.16, neon: 0.2 }], flank: { at: "left", windows: [], ops: [...k.side, gable(0.1, 0, D, E, 2.3, "cream"), gable(W - 0.2, 0, D, E, 2.3, "cream"), gable(X, B0, B1, T, 3.0, "cream"), gable(-0.2, B0, B1, T, 3.0, "cream")] }, extra: { windows: k.windows, doors: k.doors }, note: "Two coach houses drawn as one on the map." };
}

export const SEVENTEENTH_EAST: readonly Strip[] = [
  { id: "SeventeenthEast", name: "17th Avenue South, east side", frame: SEVENTEENTH, lots: [...houses.map(house), longRoof(), garageLoft()], replaces: [],
    ground: [...houses.map(walk), g("walk-1210", "plaza", -93.05, -91.75, 6.6, 11.3), g("lot-1208", "road", -100, -70, 33.6, 55), g("lot-1214", "road", -132, -104, 31.6, 55), g("lot-1226", "road", -240, -221, 44, 55), g("lot-1400", "road", -320, -308, 38, 55), g("lot-1404", "road", -388, -355, 35, 55)],
    cars: [{ from: [-97, 50], to: [-74, 50], turn: 90, every: 2.9, skip: [2, 5] }, { from: [-129, 50], to: [-107, 50], turn: 90, every: 2.9, skip: [1, 3, 6] }, { from: [-317, 49.5], to: [-311, 49.5], turn: 90, every: 2.9 }, { from: [-383, 50], to: [-360, 50], turn: 90, every: 2.9, skip: [1, 2, 6] }] },
  { id: "EighteenthRear", name: "Behind 18th Avenue South", frame: ALLEY, lots: [coachHouses()], replaces: [] },
];
