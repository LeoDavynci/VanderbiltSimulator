import type { StreetFrame } from "../broadway/frame";
import { awning, box, row, shopfront, type Lot, type Op, type Side, type Sign, type Tone, type Win } from "../broadway/kit";
import { flatRoof, house, noRoofKit, shell, walk, type House, type Shell, type Wallside } from "./commonsEdge";
import type { Ground, Strip } from "./index";

// East of Hillsboro Village: Belcourt Avenue from 20th to 17th, Acklen Avenue at 20th and the bank and houses over Wedgewood. Sources: the mapped
// outlines and Google Earth of October 2025, tenants from listings of 2026. Frames: u runs east, w is south of the middle of the street.
type P2 = readonly [number, number];
const curb = (): number => 3.4;
const BELCOURT_E: StreetFrame = { grid: 96.7, x: 239, z: -1261, curb, paved: false }, ACKLEN: StreetFrame = { grid: 96.3, x: 209, z: -1386, curb, paved: false };
const WEDGEWOOD: StreetFrame = { grid: 97.2, x: 228, z: -1183, curb: () => 6.6, paved: false }, NINETEENTH: StreetFrame = { grid: 8.8, x: 433, z: -1118, curb, paved: false };
export const unit = (x: number, y: number, back: number, w: number, h: number, d: number, tone: Tone = "roofTin"): Op => ({ k: "unit", x, y, back, w, h, d, tone });
export const dark: Partial<Win> = { panes: "pane", frame: "iron", trim: 0.08 }, light: Partial<Win> = { panes: "sash", frame: "white", trim: 0.1, cols: 1 };
export const letters = (x: number, y: number, w: number, h: number, line: string, ink: string, more: Partial<Sign> = {}): Sign => ({ x, y, w, h, lines: [line], shape: "letters", bg: "transparent", ink, tube: ink, out: 0.14, neon: 0.8, ...more });
export const ring = (side: Side, u: P2, front: number, pts: readonly P2[]): P2[] => pts.map(([x, b]) => [side === "S" ? u[1] - x : u[0] + x, front + (side === "S" ? b : -b)]);
/** Middles of n equal parts of a wall. */
export const parts = (a: number, b: number, n: number): number[] => Array.from({ length: n }, (_, i) => +(a + ((i + 0.5) * (b - a)) / n).toFixed(2));
/** A grid of windows. */
export const grid = (w: Wallside, ps: readonly number[], ys: readonly number[], wide: number, high: number, more: Partial<Win> = dark): void => { for (const y of ys) for (const p of ps) w.win(p, y, wide, high, more); };
/** Cladding of one color on part of a wall, cut round the windows that stand in it. */
export function skin(w: Wallside, a: number, b: number, y0: number, y1: number, ps: readonly number[], ys: readonly number[], wide: number, high: number, tone: Tone, out = 0.1): void {
  const g = wide / 2 + 0.1, edges = [a, ...ps.flatMap((p) => [p - g, p + g]), b];
  for (let i = 0; i < edges.length; i += 2) if (edges[i + 1]! - edges[i]! > 0.05) w.op((edges[i]! + edges[i + 1]!) / 2, y0, edges[i + 1]! - edges[i]!, y1 - y0, out, tone);
  const gaps = [y0, ...ys.flatMap((y) => [y - 0.1, y + high + 0.1]), y1];
  for (const p of ps) for (let i = 0; i < gaps.length; i += 2) if (gaps[i + 1]! - gaps[i]! > 0.05) w.op(p, gaps[i]!, g * 2, gaps[i + 1]! - gaps[i]!, out, tone);
}
/** A balcony with a rail before a glass door. */
export function balcony(w: Wallside, p: number, y: number, wide = 2.8, out = 1.3, tone: Tone = "concrete", rail: Tone = "ink"): void {
  w.op(p, y - 0.2, wide, 0.18, out, tone); for (const r of [0.35, 0.65, 0.98]) w.op(p, y + r, wide, 0.05, out, rail, out - 0.05); for (const e of [-1, 1]) for (const r of [0.35, 0.98]) w.op(p + e * (wide / 2 - 0.03), y + r, 0.05, 0.05, out, rail);
}
export const walls = (k: Shell): Pick<Lot, "flank" | "extra"> => ({ flank: { at: "left", windows: [], ops: k.side }, extra: { windows: k.windows, doors: k.doors } });
/** A roof with four slopes over a rectangle of a lot. */
export const hipRoof = (x0: number, x1: number, b0: number, b1: number, y: number, h: number, tone: Tone, eave: Tone = "trimWhite", over = 0.5): Op[] => [unit((x0 + x1) / 2, y - 0.1, (b0 + b1) / 2, x1 - x0 + over * 2, 0.22, b1 - b0 + over * 2, eave), { k: "gable", x: (x0 + x1) / 2, y: y + 0.12, back: b0 - over * 0.8, w: x1 - x0 + over * 2, h, depth: b1 - b0 + over * 1.6, tone }];
/** The sloping edge of a roof that is flat in the middle: a low roof on each side of a block. */
export const cap = (x0: number, x1: number, b0: number, b1: number, y: number, tone: Tone, o = 0.7): Op[] => [0, 1, 2].map((i): Op => unit((x0 + x1) / 2, y + i * 0.45, (b0 + b1) / 2, x1 - x0 + 2 * (o - i * 0.75), 0.46, b1 - b0 + 2 * (o - i * 0.75), tone));

// ------------------------------------------------------------------------------------------------------------------------- Belcourt Avenue, south side

// 2001 to 2007: one long low building of white painted block with a white roof, a tin roof over each end, and a terrace of red umbrellas at the west.
function cheeserie(): Lot {
  const u: P2 = [12.3, 53.9], front = 6.6, W = 41.6, D = 19.6, H = 4.5, k = shell("S", u, front);
  const doors = [{ x: 5.2, w: 1.5, h: 2.3, name: "2001 Belcourt Avenue" }, { x: 17.4, w: 1.6, h: 2.3, name: "The Grilled Cheeserie" }, { x: 30.6, w: 1.5, h: 2.3, name: "2005 Belcourt Avenue" }];
  const a = shopfront(W, 3.1, "ink", 3, doors, { x0: 1.2, x1: 9.6, base: 0.6 }), b = shopfront(W, 3.1, "redPaint", 4, doors, { x0: 11.4, x1: 24.2, base: 0.6 }), c = shopfront(W, 3.1, "teal", 4, doors, { x0: 26, x1: 36.2, base: 0.6 });
  const west = k.right(W), south = k.back(D);
  west.win(4.4, 0.8, 2.2, 1.7, { ...dark, cols: 2 }); west.win(14.6, 0.9, 1.4, 1.5, { ...dark, cols: 1 }); west.door(9.4, 1.2, 2.2, "The terrace"); west.op(4.4, 2.75, 3.4, 0.9, 0.5, "green"); west.op(7.6, 0.5, 5.2, 3.2, 0.05, "rose"); west.op(12.2, 0.5, 3.4, 3.2, 0.05, "steel");
  grid(south, parts(4, 38, 8), [1.2], 1.3, 1.1, { ...dark, cols: 2 }); south.op(9.5, 2.7, 11, 0.12, 1.9, "steel"); south.op(21.5, 2.7, 7, 0.12, 1.9, "copperRed"); south.op(29, 2.7, 6, 0.12, 1.9, "steel"); south.op(34.5, 2.7, 4, 0.12, 1.9, "copperRed");
  return {
    id: "way/544397688", name: "The Grilled Cheeserie", side: "S", u, front, depth: D, height: H, wall: "white", cover: 0, windows: [...a.windows, ...b.windows, ...c.windows], doors,
    ops: [...a.ops, ...b.ops, ...c.ops, box(W / 2, H - 0.25, W + 0.1, 0.35, 0.16, "trimWhite"), awning(17.8, 2.5, 12.4, "awningRed", 1.2, 0.7, "trimWhite"), awning(5.4, 2.5, 8, "ink", 1.0, 0.6), ...k.ops,
      unit(4.4, H, 7, 8.8, 0.7, 14, "trimWhite"), unit(4.4, H + 0.7, 7, 9.2, 0.14, 14.4, "steel"), unit(W - 3, H, 8, 6, 0.55, 15, "trimWhite"), unit(W - 3, H + 0.55, 8, 6.6, 0.14, 15.6, "steel"),
      ...[[12, 6], [15.5, 12], [20, 5], [24, 13], [28, 7], [31.5, 14]].map(([x, z], i) => unit(x!, H, z!, 1.7 + (i % 3) * 0.4, 1.0 + (i % 2) * 0.4, 1.5)),
      // the terrace: a low board fence with red umbrellas behind it
      ...[-0.6, 13.6].map((z) => unit(W + 5, 0, z, 9.6, 1.0, 0.14, "brown")), unit(W + 9.8, 0, 6.5, 0.14, 1.0, 14.2, "brown"), ...[2.2, 6.6, 11].flatMap((z) => [2.6, 6.6].map((x): Op => ({ k: "umbrella", x: W + x, y: 0, back: z, r: 1.55, tone: "awningRed" })))],
    signs: [{ x: 17.8, y: 3.3, w: 7.4, h: 0.95, lines: ["THE GRILLED", "CHEESERIE"], font: "slab", bg: "#c6362c", ink: "#fff4dc", tube: "#ffcf5a", out: 0.2, neon: 0.9 }, { x: 5.4, y: 3.35, w: 3.6, h: 0.7, lines: ["SHOP 2001"], font: "sans", bg: "#1f2326", ink: "#f3ead6", out: 0.2, neon: 0.4 }, { x: 31, y: 3.35, w: 5.4, h: 0.7, lines: ["TACOS OR SIMILAR"], font: "slab", bg: "#1d5a5f", ink: "#fff1cf", out: 0.2, neon: 0.6 }],
    ...walls(k), note: "The Grilled Cheeserie is mapped here and listed at 2003. The shops on either side could not be confirmed and the north front stands in shadow in every picture: its openings are guesses.",
  };
}

// 1911: a hotel and flats of six storeys on the corner of 20th, white and gray boards over a plinth of glass, the wings round a parking deck.
const MF = [5.4, 8.7, 12.0, 15.3, 18.6];
function moxy(): Lot {
  const u: P2 = [72.5, 139.3], front = 7.7, W = 66.8, D = 20.5, L = 44.2, B = 55.8, H = 21.9, k = shell("S", u, front), north = k.front(), west = k.right(W), east = k.left(), court = k.back(D), inner = k.left(L), south = k.back(B);
  const wall = (w: Wallside, a: number, b: number, n: number, tones: readonly Tone[]): void => { const ps = parts(a, b, n), each = 3; for (let i = 0; i < n; i += each) { const g = ps.slice(i, i + each), wide = i % 2 ? 1.5 : 1.9; grid(w, g, MF, wide, 1.75, { ...dark, cols: 2 }); const t = tones[(i / each) % tones.length]!; if (t !== "white") skin(w, a + (i * (b - a)) / n, a + (Math.min(n, i + each) * (b - a)) / n, 4.9, H - 0.4, g, MF, wide, 1.75, t); } };
  wall(north, 1, 58, 15, ["gray", "white", "slate"]); wall(west, 9, 55, 12, ["white", "gray", "slate"]); wall(east, 1, 19.5, 4, ["gray", "white"]); wall(inner, 22, 54, 8, ["white", "gray"]); wall(south, L + 1, W - 1, 5, ["white", "slate"]);
  for (const p of [6, 13, 20, 27]) for (const y of MF) { court.win(p, y, 2.2, 2.2, { ...dark, cols: 2 }); balcony(court, p, y); } grid(court, [34, 39], MF, 1.4, 1.75);
  // the corner of 20th: tall glass under the name
  for (const w of [north, west]) { const p = w === north ? 62.6 : 4.4; w.win(p, 13.4, 4.2, 5.2, { ...dark, cols: 4, bar: 0.5 }); grid(w, [p], [5.4, 8.9], 4.2, 2.4, { ...dark, cols: 4 }); w.op(p, 4.9, 6.6, 0.35, 0.2, "slate"); }
  // the plinth: shop windows, thin steel canopies, stepping down 20th with the ground
  const down = (p: number): number => +(-1.62 + 0.023 * p).toFixed(2);
  for (const [w, ps] of [[north, [5, 12, 19, 33, 40, 47, 62]], [west, [4, 16, 23, 37, 44, 51]]] as const) for (const p of ps) { const y = w === west ? down(p) : 0; w.win(p, y + 0.4, 4.4, 3.3, { ...dark, cols: 3, bar: 0.72 }); w.op(p, y + 3.85, 5.2, 0.12, 1.5, "steel"); }
  for (const [w, len] of [[north, W], [west, B]] as const) { w.op(len / 2, 4.45, len, 0.3, 0.22, "concrete"); w.op(len / 2, H - 0.4, len, 0.4, 0.2, "trimWhite"); }
  west.door(9.9, 2.0, 2.6, "Moxy Nashville Vanderbilt", down(9.9)); west.door(30, 1.6, 2.5, "20th Avenue shops", down(30));
  return {
    id: "way/301635501", name: "Moxy Nashville Vanderbilt", side: "S", u, front, depth: D, height: H, wall: "white", cover: 0, blocks: [{ x: [L, W], back: [D, B], top: H, wall: "white" }],
    outline: ring("S", u, front, [[0, 0], [W, 0], [W, B], [L, B], [L, D], [0, D]]), windows: [], doors: [{ x: 26, w: 2.0, h: 2.6, name: "Moxy Nashville Vanderbilt" }],
    ops: [...k.ops, box(26, 2.9, 6, 0.2, 1.8, "rose"), ...[[10, 10], [22, 9], [36, 11], [50, 30], [56, 44], [52, 12]].map(([x, z], i) => unit(x!, H, z!, 3 + (i % 2), 1.4, 2.4)), unit(30, H, 10, 5, 3, 5, "trimWhite"), unit(57, H, 24, 5, 2.6, 6, "trimWhite")],
    signs: [letters(62.6, 18.9, 5.6, 1.9, "Moxy", "#e0218a", { font: "script", neon: 1.2 }), { x: 26, y: 3.2, w: 3.4, h: 0.8, lines: ["Moxy"], font: "script", bg: "#1c1a1f", ink: "#ff5fb0", tube: "#ff4fa8", out: 1.9, neon: 1.2 }, { x: 40, y: 3.95, w: 3.6, h: 0.5, lines: ["COFFEE, EVENTUALLY"], font: "tall", bg: "#20262a", ink: "#ffd98a", out: 0.3, neon: 0.6 }],
    ...walls(k), note: "The ground floor shops could not be confirmed, their signs are made up.",
  };
}
// The deck between the hotel's wings: parking below, parking on the roof.
function deck(): Lot {
  const u: P2 = [95.4, 135.9], front = 28.6, W = 40.5, D = 35.7, k = shell("S", u, front), south = k.back(D), east = k.left();
  for (const p of parts(1, 39.5, 6)) { south.op(p, 0.9, 5.4, 1.6, 0.03, "ink"); south.op(p, 3.6, 5.4, 1.5, 0.03, "ink"); } for (const p of parts(1, 34.7, 5)) { east.op(p, p > 15 && p < 20 ? 0 : 0.9, 5.4, p > 15 && p < 20 ? 2.5 : 1.6, 0.03, "ink"); east.op(p, 3.6, 5.4, 1.5, 0.03, "ink"); }
  east.door(33.4, 1.1, 2.2, "Parking stairs"); grid(east, [31.2, 33.4], [2.9, 4.4], 1.0, 0.9); grid(south, [1.4, 20.2, 39.1], [2.6, 4.2], 0.6, 0.9);
  return { id: "way/1132353496", name: "Belcourt parking deck", side: "S", u, front, depth: D, height: 6.0, wall: "concrete", cover: 2, windows: [], doors: [],
    ops: [...k.ops, ...flatRoof(0, W, 0, D, 6.0, "concrete", "blr", 1.0, "tan"), unit(4.4, 6, D - 4, 5, 2.2, 2.6, "steel"), unit(11.5, 6, D - 4, 5, 2.2, 2.6, "steel"), ...parts(2, W - 2, 13).map((x) => unit(x, 6.1, 9, 0.12, 0.02, 5, "trimWhite"))], signs: [], ...walls(k) };
}

// ------------------------------------------------------------------------------------------------------------------------- Belcourt Avenue, north side

// 2004: a flat black roof over a long shed, a painted wall along the parking lot, half the roof still white.
function flatShed(): Lot {
  const u: P2 = [42.7, 57.2], front = -12.6, W = 14.5, D = 37.7, H = 4.2, k = shell("N", u, front), west = k.left(), doors = [{ x: 9.8, w: 1.5, h: 2.3, name: "2004 Belcourt Avenue" }], f = shopfront(W, 3.0, "wood", 4, doors, { x0: 0.8, x1: 13.8, base: 0.7 });
  // the mural: blocks of color with a guitar pick, a biscuit and a very large note
  for (const [p, w, c] of [[4, 6.4, "white"], [10.4, 6.2, "redPaint"], [16.6, 6.0, "teal"], [22.6, 5.8, "yellow"], [28.6, 6.0, "navy"], [34.2, 5.0, "rose"]] as const) west.op(p, 0.5, w, 3.2, 0.05, c);
  for (const [p, y, w, h, c] of [[4, 1.2, 2.4, 1.6, "awningRed"], [10.4, 1.0, 0.4, 2.2, "trimWhite"], [11, 2.8, 1.6, 0.4, "trimWhite"], [16.6, 1.4, 3.4, 1.0, "gold"], [22.6, 1.0, 1.2, 2.0, "ink"], [28.6, 1.6, 3.6, 0.5, "mint"], [28.6, 2.5, 2.4, 0.4, "mint"]] as const) west.op(p, y, w, h, 0.09, c);
  return { id: "way/544811516", name: "2004 Belcourt Avenue", side: "N", u, front, depth: D, height: H, wall: "wood", cover: 1, windows: f.windows, doors,
    ops: [...f.ops, awning(W / 2, 2.6, 13.6, "ink", 1.6, 0.6), box(W / 2, H - 0.3, W + 0.1, 0.4, 0.16, "ink"), ...k.ops, unit(9, H + 0.02, 29.5, 10.6, 0.05, 15, "trimWhite"), ...[[4, 5], [10, 8], [6, 14], [11, 19]].map(([x, z]) => unit(x!, H, z!, 1.6, 0.9, 1.6)), unit(1.2, 0, D + 2, 0.3, 5.4, 0.3, "steel"), unit(1.2, 5.2, D + 2, 0.4, 1.8, 2.6, "orangePaint")],
    signs: [{ x: 7.2, y: 3.15, w: 8, h: 0.7, lines: ["2004 BELCOURT"], font: "west", bg: "#1a1613", ink: "#ffe0a0", tube: "#ffb84d", out: 0.24, neon: 0.8 }], ...walls(k), note: "Tenant not confirmed. The wall along the lot is painted in red, white and teal; what it shows is made up." };
}
// 2000: an old house of brown roofs behind a porch that has become a supper club, with a yard of shade sails toward Wedgewood.
function supperClub(): Lot {
  const u: P2 = [57.6, 72.6], front = -10.6, W = 15, D = 17.4, E = 5.0, k = shell("N", u, front), west = k.left(), east = k.right(W), doors = [{ x: 7.5, w: 1.6, h: 2.3, name: "Supper Club on Belcourt" }];
  grid(west, [4, 8.5, 13], [1.0], 1.2, 1.5, light); grid(east, [4, 8.5, 13], [1.0], 1.2, 1.5, light);
  const sail = (x: number, z: number, w: number, d: number, y: number, tone: Tone): Op => unit(x, y, z, w, 0.06, d, tone);
  return { id: "way/544811506", name: "Supper Club on Belcourt", side: "N", u, front, depth: D, height: E, wall: "slate", blocks: [{ x: [1, 14], back: [D, 27.4], top: 3.8, wall: "slate" }],
    windows: [2.4, 12.6].map((x): Win => ({ x, y: 0.7, w: 2.6, h: 1.9, cols: 3, panes: "grid", frame: "white", trim: 0.12 })), doors,
    ops: [noRoofKit, ...hipRoof(0, W, 0, D, E, 4.4, "brown"), ...[3.6, 11.4].flatMap((x): Op[] => [{ k: "poly", pts: [[x - 2.4, E - 0.1], [x + 2.4, E - 0.1], [x, E + 2.7]], out: -1.2, thick: 6, tone: "brown" }, box(x, E + 0.3, 1.2, 1.0, -1.1, "trimWhite", 1.4)]), unit(7.5, E + 3.4, 9, 1.0, 1.8, 1.0, "redPaint"),
      unit(7.5, 3.8, 22.4, 13.6, 0.16, 10.6, "blue"), unit(4, 3.96, 21, 6, 0.1, 5, "steel"), ...k.ops,
      // the porch
      unit(W / 2, 2.9, -1.5, W, 0.2, 2.8, "ink"), box(W / 2, 3.1, W, 0.7, 2.9, "slate", -2.7), ...[0.3, 4.4, 10.6, 14.7].map((x) => unit(x, 0, -2.7, 0.22, 2.9, 0.22, "trimWhite")), ...[[0.3, 4.4], [10.6, 14.7]].flatMap(([a, b]) => [0.5, 0.95].map((y) => unit((a! + b!) / 2, y, -2.7, b! - a!, 0.06, 0.06, "trimWhite"))),
      // the yard and its sails
      ...[[2.4, 30], [12.6, 30], [2.4, 41], [12.6, 41], [7.5, 35.5]].map(([x, z]) => unit(x!, 0, z!, 0.14, 4.2, 0.14, "steel")), sail(4.4, 31.5, 4.6, 5.0, 3.9, "rose"), sail(10.2, 31.5, 5.0, 4.4, 3.5, "tan"), sail(4.6, 36.8, 4.8, 4.4, 3.4, "teal"), sail(10.4, 36.6, 4.6, 5.0, 4.0, "rose"), sail(5, 40.6, 5.4, 2.6, 3.7, "tan"), sail(10.6, 40.8, 4.4, 2.4, 3.3, "teal"),
      ...[[4, 33], [10.4, 33], [7.4, 39]].flatMap(([x, z]) => [unit(x!, 0, z!, 1.4, 0.75, 1.4, "deckWood"), unit(x!, 0, z! + 1.2, 1.4, 0.45, 0.4, "deckWood")])],
    signs: [{ x: 7.5, y: 3.12, w: 7.6, h: 0.62, lines: ["Supper Club on Belcourt"], font: "script", bg: "#141a20", ink: "#f1d79a", tube: "#ffcf7a", out: 2.96, neon: 1 }], ...walls(k), note: "Opened 2023 at 2000 Belcourt, the map still calls it a hookah lounge." };
}
// 1910: a row of low rooms under red tiles with a tan metal shed behind.
function tiled(): Lot {
  const u: P2 = [73.2, 90], front = -8, W = 16.8, D = 21, H = 4.0, k = shell("N", u, front), east = k.right(W), doors = [{ x: 9.2, w: 1.4, h: 2.3, name: "1910 Belcourt Avenue" }], f = shopfront(W, 2.9, "trimWhite", 4, doors, { x0: 3.6, x1: 16.2, base: 0.7, frame: "white" });
  grid(east, [4, 9, 14], [1.0], 1.2, 1.3, light); grid(east, [27, 33, 39], [2.6], 1.4, 1.0, dark);
  return { id: "way/544811509", name: "1910 Belcourt Avenue", side: "N", u, front, depth: D, height: H, wall: "cream", cover: 0, blocks: [{ x: [0, W], back: [D, 45.6], top: 4.8, wall: "tan" }], windows: f.windows, doors,
    ops: [...f.ops, noRoofKit, { k: "poly", pts: [[4.4, H - 0.1], [W + 0.5, H - 0.1], [10.7, H + 2.6]], out: 0.3, thick: 19, tone: "copperRed" }, { k: "poly", pts: [[4.9, H], [W, H], [10.7, H + 2.2]], out: 0.36, thick: 0.1, tone: "cream" }, unit(2.2, H, 10, 4.2, 0.2, 20, "trimWhite"), unit(2.4, H + 0.2, 6, 1.6, 0.9, 1.6), unit(2.4, H + 0.2, 13, 1.6, 0.9, 1.6),
      unit(W / 2, 0, 33.4, W, 4.8, 24, "tan"), { k: "poly", pts: [[-0.4, 4.7], [W + 0.4, 4.7], [W / 2, 7.2]], out: -21.2, thick: 24.6, tone: "trimCream" }, unit(2, 0, -3.6, 0.16, 2.7, 0.16, "trimWhite"), unit(7, 0, -3.6, 0.16, 2.7, 0.16, "trimWhite"), unit(4.5, 2.7, -1.9, 6.4, 0.14, 3.8, "steel"), ...k.ops],
    signs: [{ x: 10.7, y: 4.3, w: 4.6, h: 0.8, lines: ["1910"], font: "slab", bg: "#5c1f18", ink: "#ffe5b4", tube: "#ff6a4a", out: 0.44, neon: 0.9 }], ...walls(k), note: "Tenant not confirmed." };
}

// 1810: flats on the corner of 19th, two storeys of brown brick and two of white stucco under the edge of a shingle roof.
const FL = [1.2, 4.4, 7.6, 10.8];
function flats1810(): Lot {
  const u: P2 = [184.5, 220.8], front = -10.4, W = 36.3, D = 20.6, B = 37.4, H = 14.2, k = shell("N", u, front), south = k.front(), west = k.left(), east = k.right(W), north = k.back(D), end = k.back(B), side = k.right(21.6);
  const face = (w: Wallside, a: number, b: number, ps: readonly number[], bal: readonly number[]): void => { grid(w, ps, FL, 1.3, 1.8, { ...light, cols: 2 }); const lo = FL.slice(2); skin(w, a, b, 7.3, H, ps.concat(bal).sort((p, q) => p - q), lo, 1.3, 1.8, "trimWhite", 0.06); for (const p of bal) { for (const y of FL) { w.win(p, y - 0.3, 2.2, 2.2, { ...dark, cols: 2 }); balcony(w, p, y - 0.3, 3.0, 1.5, "trimWhite", "trimWhite"); } for (const e of [-1.4, 1.4]) w.op(p + e, 0, 0.22, 13.2, 1.5, "trimWhite", 1.28); w.op(p, 13.0, 3.6, 0.25, 1.8, "brown"); } w.op((a + b) / 2, 7.1, b - a, 0.24, 0.16, "trimWhite"); };
  face(south, 0, W, [2.4, 11.4, 18, 24.6, 33.8], [6.8, 29.2]); face(west, 0, B, [2.4, 11, 14.4, 23.6, 27, 35], [6.6, 18.8, 31]); face(east, 0, D, [3, 17.6], [10.3]); face(end, 0, 21.6, [3, 18.6], [10.8]); face(north, 21.6, W, [25, 33], []); face(side, D, B, [24, 29, 34], []);
  west.door(16.4, 1.6, 2.3, "1810 Belcourt", -0.28);
  return { id: "way/544811507", name: "1810 Belcourt", side: "N", u, front, depth: D, height: H, wall: "brown", cover: 0, blocks: [{ x: [0, 21.6], back: [D, B], top: H, wall: "brown" }], outline: ring("N", u, front, [[0, 0], [W, 0], [W, D], [21.6, D], [21.6, B], [0, B]]), windows: [], doors: [],
    ops: [...k.ops, ...cap(0, W, 0, D, H, "brown"), ...cap(0, 21.6, 14, B, H, "brown"), unit(18, H + 1.36, 10, 31, 0.1, 15, "trimWhite"), unit(10.8, H + 1.36, 24, 16, 0.1, 22, "trimWhite"), ...parts(6, 30, 7).map((x) => unit(x, H + 1.4, 8, 1.1, 0.9, 1.1)), unit(12, H + 1.4, 24, 5, 2, 4, "tan")],
    signs: [{ x: 18, y: 6.2, w: 3.8, h: 0.6, lines: ["1810 BELCOURT"], bg: "#2c211b", ink: "#f2e6cc", out: 0.2, neon: 0.3 }], ...walls(k) };
}
// The older brick row between it and Wedgewood.
function brickRow(): Lot {
  const u: P2 = [189, 221], front = -50.2, W = 32, D = 7.4, E = 6.2, k = shell("N", u, front), south = k.front(), north = k.back(D), west = k.left(), east = k.right(W);
  grid(north, parts(1, 31, 9), [1.0, 4.0], 1.1, 1.5, light); grid(south, parts(1, 31, 9).filter((_, i) => i % 3 !== 1), [1.0], 1.1, 1.5, light); grid(south, parts(1, 31, 9), [4.0], 1.1, 1.5, light); grid(west, [3.7], [1.0, 4.0], 1.1, 1.5, light); grid(east, [3.7], [1.0, 4.0], 1.1, 1.5, light);
  const doors = parts(1, 31, 9).filter((_, i) => i % 3 === 1).map((x) => ({ x, w: 1.0, h: 2.1, name: "Wedgewood row houses" }));
  return { id: "way/544811508", name: "Wedgewood row houses", side: "N", u, front, depth: D, height: E, wall: "red", windows: [], doors, ops: [...k.ops, { k: "ridge", x0: -0.4, x1: W + 0.4, y: E + 0.1, from: -0.5, to: D + 0.5, h: 2.6, tone: "dark" }], signs: [],
    flank: { at: "left", windows: [], ops: [...k.side, { k: "poly", pts: [[0, E - 0.05], [D, E - 0.05], [D / 2, E + 2.3]], out: 0.02, thick: 0.2, tone: "red" }, { k: "poly", pts: [[0, E - 0.05], [D, E - 0.05], [D / 2, E + 2.3]], out: 0.18 - W, thick: 0.2, tone: "red" }] }, extra: { windows: k.windows } };
}
// 1711 18th: a brick court of two storeys under gray shingle, open to 18th.
function court1711(): Lot {
  const u: P2 = [229.1, 271.3], front = -7.2, W = 42.2, D = 13.8, k = shell("N", u, front), E = 8.6, south = k.front(), north = k.back(47.4), west = k.left(), eastA = k.right(W), in1 = k.back(D), in2 = k.front(24.8), spine = k.right(9.8), ys = [3.2, 6.3]; // the court and the back stand two meters above Belcourt, over a low stone storey
  grid(south, parts(1, 41, 10), ys, 1.3, 1.5, { ...light, cols: 2 }); grid(north, parts(1, 41, 10), ys, 1.3, 1.5, light); grid(west, parts(1, 46, 11), ys, 1.3, 1.5, light); grid(eastA, [4, 10, 28, 34, 41], ys, 1.3, 1.5, light); grid(in1, parts(12, 41, 6), ys, 1.3, 1.5, light); grid(in2, parts(12, 41, 6), ys, 1.3, 1.5, light); grid(spine, [17, 21.5], [6.3], 1.3, 1.5, light);
  spine.door(19.3, 1.4, 2.2, "The court at 18th", 2.15); in1.door(26.5, 1.1, 2.1, "The court at 18th", 2.17); in2.door(26.5, 1.1, 2.1, "The court at 18th", 2.2); south.op(8.5, 0, 17, 2.0, 0.08, "stone"); south.op(33, 0, 18.4, 2.0, 0.08, "stone");
  return { id: "way/544811505", name: "The court at 18th", side: "N", u, front, depth: D, height: E, wall: "red", blocks: [{ x: [0, 9.8], back: [D, 24.8], top: E, wall: "red" }, { x: [0, W], back: [24.8, 47.4], top: E, wall: "red" }], outline: ring("N", u, front, [[0, 0], [W, 0], [W, D], [9.8, D], [9.8, 24.8], [W, 24.8], [W, 47.4], [0, 47.4]]), windows: [], doors: [{ x: 21, w: 1.3, h: 2.2, name: "The court at 18th" }],
    ops: [noRoofKit, ...k.ops, ...hipRoof(0, W, 0, D, E, 3.0, "slate"), ...hipRoof(0, W, 24.8, 47.4, E, 3.4, "slate"), ...hipRoof(0, 9.8, 8, 34, E, 2.6, "slate"), awning(21, 2.4, 2.6, "slate", 1.2, 0.6), unit(8, E + 1.6, 7, 1.0, 2.4, 1.0, "red"), unit(31, E + 1.6, 34, 1.0, 2.4, 1.0, "red")], signs: [{ x: 21, y: 3.1, w: 2.4, h: 0.5, lines: ["1711"], bg: "#2c2320", ink: "#f0e6d0", out: 0.16, neon: 0.3 }], ...walls(k), note: "Stands behind trees in every picture: the windows are guesses." };
}
// Belcourt Park: four storeys of blue and gray panels in a U round its parking, an open stair in the street front beside a tan slab with the name.
const PF = [1.0, 4.3, 7.6, 10.9];
function belcourtPark(): Lot {
  const u: P2 = [291.6, 339.4], front = -6.4, W = 47.8, A = 25, D = 9.4, B = 25.4, T = 49, H = 14, k = shell("N", u, front), south = k.front(), west = k.left(), north = k.back(T), court = k.right(17.6), inner = k.front(B + 5), eastEnd = k.right(W), back1 = k.back(D);
  grid(south, [2.2, 23.6], PF, 1.5, 1.7, { ...light, cols: 2 }); skin(south, 0, 4.2, 0.4, H - 0.2, [2.2], PF, 1.5, 1.7, "gray"); south.op(6.6, 0.4, 4.6, H - 0.6, 0.1, "blue"); south.op(11, 0, 4.0, H + 1.0, 0.7, "tan"); south.op(16.2, 0, 6.0, H, 0.02, "ink"); for (const y of PF) { south.op(16.2, y + 0.9, 6.0, 0.16, 0.5, "steel"); south.op(16.2, y + 1.9, 6.0, 0.06, 0.5, "steel"); } south.op(20.6, 0.4, 2.8, H - 0.6, 0.1, "blue"); skin(south, 22, A, 0.4, H - 0.2, [23.6], PF, 1.5, 1.7, "gray");
  const long = (w: Wallside, a: number, b: number, n: number, balc: boolean): void => { const ps = parts(a, b, n); ps.forEach((p, i) => { const deckHere = balc && i % 3 === 1, wide = deckHere ? 2.2 : 1.5; grid(w, [p], PF, wide, deckHere ? 2.1 : 1.7, { ...dark, cols: 2 }); if (deckHere) for (const y of PF.slice(1)) balcony(w, p, y, 2.8, 1.1); const half = (b - a) / n / 2; if (i % 3 !== 2) skin(w, p - half, p + half, 0.4, H - 0.2, [p], PF, wide, deckHere ? 2.1 : 1.7, i % 3 === 0 ? "slate" : "blue"); }); };
  long(west, 1, 48, 12, true); long(north, 1, 47, 12, false); long(court, D + 1, B + 4, 5, true); long(inner, 18.6, 47, 7, true); long(eastEnd, B + 6, T - 1, 4, false); grid(back1, [21], PF, 1.5, 1.7);
  inner.door(33, 1.4, 2.2, "Belcourt Park");
  return { id: "way/837344411", name: "Belcourt Park", side: "N", u, front, depth: D, height: H, wall: "gray", cover: 0, blocks: [{ x: [0, 17.6], back: [D, B + 5], top: H, wall: "gray" }, { x: [0, W], back: [B + 5, T], top: H, wall: "gray" }], frontDepth: D,
    outline: ring("N", u, front, [[0, 0], [A, 0], [A, D], [17.6, D], [17.6, B + 5], [W, B + 5], [W, T], [0, T]]), windows: [], doors: [{ x: 16.2, w: 1.6, h: 2.3, name: "Belcourt Park" }],
    ops: [...k.ops, ...[[6, 14], [10, 22], [6, 30], [20, 38], [30, 36], [40, 40]].map(([x, z]) => unit(x!, H, z!, 2.6, 1.0, 1.6))], signs: [{ x: 11, y: 3.4, w: 1.5, h: 10, lines: ["BELCOURT PARK"], font: "sans", stacked: true, bg: "#b79a72", ink: "#2a1f17", out: 0.78, neon: 0.5 }], ...walls(k) };
}
// The slab over the bend of Magnolia Boulevard: fourteen storeys of tan concrete with bands of black glass between solid piers.
function tower(): Lot {
  const u: P2 = [197.6, 239.6], front = 34, W = 42, D = 38, H = 48.6, F = 3.35, k = shell("S", u, front), north = k.front(), south = k.back(D), east = k.left(), west = k.right(W), ys = Array.from({ length: 13 }, (_, i) => 4.6 + i * F);
  for (const w of [north, south]) { for (const [a, b] of [[1.4, 12.6], [15.6, 26.4], [29.4, 40.6]]) { const p = (a! + b!) / 2, len = b! - a!; for (const y of ys) { w.win(p, y, len - 0.4, 1.7, { ...dark, cols: 7 }); w.op(p, y - 1.35, len, 1.15, 0.45, "trimCream"); } w.win(p, 0.4, len - 0.6, 2.9, { ...dark, cols: 5 }); } for (const p of [0.6, 14.1, 27.9, 41.4]) w.op(p, 0, p > 10 && p < 30 ? 2.8 : 1.2, H + 0.8, 0.8, "cream"); }
  for (const w of [east, west]) for (const p of [19]) { for (const y of ys) { w.win(p, y, 9.4, 1.7, { ...dark, cols: 6 }); w.op(p, y - 1.35, 10, 1.15, 0.45, "trimCream"); } w.win(p, 0.4, 8, 2.9, { ...dark, cols: 5 }); }
  south.door(21, 2.0, 2.5, "The tower");
  return { id: "way/761541961", name: "The tower at Magnolia", side: "S", u, front, depth: D, height: H, wall: "cream", cover: 0, windows: [], doors: [{ x: 21, w: 1.8, h: 2.5, name: "The tower at Magnolia" }],
    ops: [...k.ops, box(21, 2.9, 7, 0.3, 4, "concrete"), ...[18, 24].map((x) => unit(x, 0, -3.6, 0.4, 2.9, 0.4, "concrete")), unit(21, H, 19, 16, 4.2, 12, "cream"), unit(9, H, 12, 3, 1.6, 3), unit(34, H, 26, 3, 1.6, 3)], signs: [{ x: 21, y: 3.3, w: 4.4, h: 0.7, lines: ["THE TOWER"], bg: "#3b3226", ink: "#f2e7cf", out: 4.1, neon: 0.4 }], ...walls(k), note: "The name of these flats could not be confirmed." };
}

// ------------------------------------------------------------------------------------------------------------------------- Acklen Avenue

// The post office: a low block of orange brick, black glass set back under a heavy top, white seams on the roof.
function postOffice(): Lot {
  const u: P2 = [36.7, 66.3], front = -36.2, W = 29.6, D = 38, H = 6.1, k = shell("N", u, front), east = k.right(W), north = k.back(D);
  grid(east, [6, 13], [1.0], 2.2, 1.6); for (const p of [22, 27, 32]) north.op(p - 14, 0, 3.4, 3.0, 0.05, "steel");
  return { id: "way/544397693", name: "United States Post Office", side: "N", u, front, depth: D, height: H, wall: "orange", cover: 0, windows: [{ x: 13.6, y: 0.4, w: 3.6, h: 2.3, cols: 3, ...dark, deep: -0.5 }, { x: 22.6, y: 0.4, w: 9.6, h: 2.3, cols: 7, ...dark, deep: -0.5 }], doors: [{ x: 6, w: 1.8, h: 2.4, name: "United States Post Office" }],
    ops: [box(W / 2, 2.95, W, 3.6, 0.9, "orange"), ...[1.6, 9.6, 16.6, 28.6].map((x) => box(x, 0, x === 9.6 ? 3.4 : 2.0, 3.0, 0.85, "orange")), box(18, 0, 24, 0.35, 0.6, "brown"), ...parts(1.5, 28, 13).map((x) => unit(x, H + 0.35, D / 2, 0.16, 0.14, D - 2, "steel")), unit(W / 2, H, D / 2, W - 1.2, 0.36, D - 1.2, "trimWhite"), ...flatRoof(0, W, 0, D, H, "orange", "fblr", 0.9, "trimWhite"), unit(9.6, 0, -4.4, 0.9, 1.3, 0.9, "blue"), unit(11, 0, -4.4, 0.9, 1.3, 0.9, "blue"), unit(15, 0, -5, 0.14, 8, 0.14, "steel"), ...k.ops],
    signs: [letters(20, 4.2, 13, 0.75, "UNITED STATES POST OFFICE", "#f4efe2", { out: 0.98, neon: 0.4 }), { x: 9.6, y: 1.7, w: 1.8, h: 0.9, lines: ["LINE STARTS", "IN 1998"], bg: "#1f3a63", ink: "#ffffff", out: 0.92, neon: 0.2 }], ...walls(k) };
}
// 20th and Acklen: three dark storeys with a planted roof, new in 2025, and the pink house behind it.
function darkBlock(): Lot {
  const u: P2 = [88.4, 107.1], front = -10.8, W = 18.7, D = 39, H = 12.4, k = shell("N", u, front), south = k.front(), west = k.left(), east = k.right(W), north = k.back(D), ys = [0.5, 4.6, 8.6];
  for (const y of ys) { south.win(3.2, y, 3.4, 2.8, { ...dark, cols: 2 }); south.win(9.4, y, 5.4, 3.0, { ...dark, cols: 4 }); south.win(15.6, y, 3.6, 3.0, { ...dark, cols: 3 }); }
  for (const p of [0.5, 6, 12.8, 18.2]) south.op(p, 0, 0.9, H, 0.35, "slate"); for (const y of [3.7, 7.8, 11.8]) south.op(W / 2, y, W, 0.6, 0.3, "slate");
  for (const p of parts(16, 38, 9)) { west.win(p, 0.6, 1.5, 10.8, { ...dark, cols: 1, bar: 0.5 }); west.op(p + 1.22, 0, 0.35, H, 0.5, "steel"); } grid(west, [3, 7, 11.6], ys, 2.4, 2.4, { ...dark, cols: 2 }); grid(east, [5, 12, 20, 28], ys.slice(1), 2.2, 2.2); grid(north, [5, 13], ys, 2.2, 2.2);
  west.door(13.9, 1.6, 2.5, "20th and Acklen");
  const green = (x: number, z: number, w: number, d: number): Op => unit(x, H + 0.1, z, w, 0.28, d, "green");
  return { id: "way/1360937749", name: "20th and Acklen", side: "N", u, front, depth: D, height: H, wall: "slate", cover: 1, windows: [], doors: [],
    ops: [...k.ops, ...flatRoof(0, W, 0, D, H, "ink", "fblr", 0.5, "concrete"), green(9.3, 5, 17, 8.6), green(9.3, 33.5, 17, 9.4), green(3, 19, 4.6, 18.6), green(16.4, 24, 2.8, 9), ...parts(2, 17, 6).flatMap((x, i) => [unit(x, H + 0.3, 3 + (i % 3) * 2.4, 1.0, 0.35, 0.9, i % 2 ? "turf" : "gold"), unit(x, H + 0.3, 31 + (i % 3) * 2.6, 1.1, 0.3, 1.0, i % 2 ? "gold" : "turf")]), unit(14, H, 17, 5, 3.0, 6, "slate"), unit(9, H, 33, 4, 1.6, 3, "steel"), ...[12, 16, 20, 24].map((z) => unit(8.4, H + 0.1, z, 1.6, 0.45, 1.8, "deckWood")), ...[2, 6, 13, 17].flatMap((x): Op[] => [{ k: "tank", x, y: 0, back: -2.2, r: 0.32, h: 3.2, tone: "green", top: 0.08 }])],
    signs: [{ x: 15.6, y: 3.8, w: 3.0, h: 0.45, lines: ["20TH + ACKLEN"], bg: "#14171a", ink: "#e9dcc0", out: 0.36, neon: 0.6 }], ...walls(k), note: "New in the pictures of October 2025; what it is could not be confirmed." };
}
function pinkHouse(): Lot {
  const u: P2 = [108.4, 121], front = -38.8, W = 12.6, D = 18, H = 10, k = shell("N", u, front), north = k.back(D), west = k.left(), east = k.right(W), ys = [3.9, 7.0];
  grid(north, [2, 4.6, 7.2, 9.8], ys, 1.1, 1.5); grid(west, [4, 9, 14], ys, 1.1, 1.5); grid(east, parts(1, 17, 6), ys, 1.1, 1.5); for (const p of parts(1.5, 16.5, 4)) { east.win(p, 0.2, 2.6, 2.6, { ...dark, cols: 2, arch: 0.9, round: true }); }
  return { id: "way/1073612111", name: "The Chloe, garden house", side: "N", u, front, depth: D, height: H, wall: "pink", cover: 1, windows: row(1, 11.6, 4, 7.0, 1.1, 1.5, { ...dark, cols: 1 }).concat(row(1, 11.6, 4, 3.9, 1.1, 1.5, { ...dark, cols: 1 })), doors: [{ x: 6.3, w: 1.3, h: 2.2, name: "The Chloe, garden house" }], ops: [...k.ops, box(W / 2, H - 0.2, W + 0.1, 0.4, 0.16, "pink"), unit(5, H, 9, 4, 1.4, 6, "steel"), unit(9, H, 5, 1.6, 1.0, 1.6)], signs: [], ...walls(k) };
}
const chloe: readonly House[] = [
  { id: "way/1073612112", name: "The Chloe Nashville", plate: ["THE CHLOE"], side: "N", u: [111.5, 124.4], w: [19.3, 33.6], eave: 6.6, rise: 4.0, roof: "hip", wall: "white", tone: "brown", porch: "brown", dormers: 1, note: "A hotel of 19 rooms in two old houses, open since January 2026." },
  { id: "way/1073612110", name: "The Chloe, east house", plate: ["THE CHLOE"], side: "N", u: [130.4, 142.1], w: [16.5, 36], eave: 6.6, rise: 3.8, roof: "hip", wall: "white", tone: "brown", porch: "brown", dormers: 1, rear: { x: [1.4, 11], depth: 7.4, top: 6.2, roof: "slate" } },
];

// ------------------------------------------------------------------------------------------------------------------------- north of Wedgewood and 19th

// The bank: a stone house with a hipped roof and an arched door over a lawn, lower wings under cream metal.
function bank(): Lot {
  const u: P2 = [67.4, 90.8], front = -55.6, W = 23.4, D = 13, E = 6.2, k = shell("N", u, front), west = k.left(), east = k.right(17), rear = k.back(26), er = k.right(W), ys = [1.1, 4.1];
  grid(west, [3.5, 9], ys, 1.2, 1.6, { ...light, panes: "colonial" }); grid(east, [3.5, 9], [4.1], 1.2, 1.6, { ...light, panes: "colonial" }); grid(rear, [5, 10, 14.5], [1.0], 1.3, 1.6, light); grid(er, [3, 7, 10.5], [1.0], 1.3, 1.6, light); grid(west, [17, 21.5], [1.0], 1.3, 1.6, light);
  return { id: "way/544658933", name: "Fifth Third Bank", side: "N", u, front, depth: D, height: E, wall: "stone", blocks: [{ x: [17, W], back: [2, 13], top: 3.4, wall: "stone" }, { x: [0.8, 17], back: [D, 26], top: 3.4, wall: "stone" }], windows: [2.6, 5.6, 11.4, 14.4].flatMap((x) => ys.map((y): Win => ({ x, y, w: 1.3, h: 1.6, cols: 2, panes: "colonial", frame: "white", trim: 0.1 }))).concat([{ x: 8.5, y: 4.1, w: 1.3, h: 1.6, cols: 2, panes: "colonial", frame: "white", trim: 0.1 }]), doors: [{ x: 8.5, w: 1.6, h: 2.3, name: "Fifth Third Bank" }],
    ops: [noRoofKit, ...k.ops, { k: "arch", x: 8.5, y: 2.0, w: 2.4, band: 0.3, out: 0.24, tone: "trimWhite" }, ...hipRoof(0, 17, 0, D, E, 3.4, "brown"), ...hipRoof(17, W, 2, 13, 3.4, 1.6, "trimCream", "trimCream", 0.4), ...hipRoof(0.8, 17, D, 26, 3.4, 2.4, "trimCream", "trimCream", 0.4), unit(17, 0, 24, 5, 0.1, 4, "concrete"), ...[14, 20.5].map((x) => unit(x, 0, 28.5, 0.4, 3.0, 0.4, "stone")), unit(17.2, 3.0, 28.4, 8, 0.4, 5, "trimCream")],
    signs: [{ x: 12.9, y: 5.9, w: 3.2, h: 0.5, lines: ["FIFTH THIRD BANK"], bg: "#1c4a80", ink: "#ffffff", out: 0.14, neon: 0.6 }], ...walls(k) };
}
const wedgewoodHouses: readonly House[] = [
  { id: "way/544658934", name: "Wedgewood blue house", plate: "1914", side: "N", u: [51.3, 61], w: [57, 73.5], eave: 5.6, rise: 3.2, roof: "side", wall: "slate", tone: "slate", porch: "slate", dormers: 1, note: "Tenant and number not confirmed." },
];
const on19: readonly House[] = [
  { id: "way/544811514", name: "1705 19th Avenue South", plate: "1705", side: "N", u: [-119, -102.2], w: [17.4, 35], eave: 6.0, rise: 4.2, roof: "hip", wall: "gray", tone: "copperRed", porch: "copperRed", chimney: 0.2 },
  { id: "way/544811512", name: "1709 19th Avenue South", plate: "1709", side: "N", u: [-135.4, -120.6], w: [17.4, 38], eave: 5.4, rise: 3.8, roof: "side", wall: "brown", tone: "copperRed", porch: "copperRed", dormers: 2 },
  { id: "way/544811511", name: "1711 19th Avenue South", plate: "1711", side: "N", u: [-153.5, -139.6], w: [17, 39.2], eave: 5.8, rise: 4.0, roof: "side", wall: "slate", tone: "slate", porch: "slate", dormers: 1, chimney: 0.3 },
];

export const g = (id: string, kind: Ground["kind"], u0: number, u1: number, w0: number, w1: number): Ground => ({ id, kind, ring: [[u0, w0], [u1, w0], [u1, w1], [u0, w1]] });
export const BELCOURT_EAST: readonly Strip[] = [
  { id: "BelcourtEast", name: "Belcourt Avenue, 20th to 17th", frame: BELCOURT_E, lots: [cheeserie(), moxy(), deck(), flatShed(), supperClub(), tiled(), flats1810(), brickRow(), court1711(), belcourtPark(), tower()], replaces: [],
    ground: [g("terrace", "plaza", 2, 12.2, 6, 20.6), g("yard", "plaza", 57.8, 72.4, -53, -38.2), g("park-lot", "road", 309.6, 339, -36, -6.6)], cars: [{ from: [333, -11], to: [333, -31], turn: 0, every: 3 }, { from: [316, -20], to: [316, -32], turn: 0, every: 3, skip: [2] }] },
  { id: "Acklen", name: "Acklen Avenue at 20th", frame: ACKLEN, lots: [postOffice(), darkBlock(), pinkHouse(), ...chloe.map(house)], replaces: [], ground: [g("post-walk", "plaza", 36, 67, -35.6, -30), ...chloe.map(walk)] },
  { id: "Wedgewood", name: "Wedgewood Avenue at 20th", frame: WEDGEWOOD, lots: [bank(), ...wedgewoodHouses.map(house)], replaces: [], ground: [g("bank-lawn", "lawn", 66, 92, -55, -42), g("bank-walk", "plaza", 74.8, 77, -55, -40)] },
  { id: "Nineteenth", name: "19th Avenue South at Belcourt", frame: NINETEENTH, lots: on19.map(house), replaces: [], ground: on19.map(walk) },
];
