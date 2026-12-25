import type { StreetFrame } from "../broadway/frame";
import { box, row, type Lot, type Op, type Tone, type Wall } from "../broadway/kit";
import { balcony, cap, dark, g, grid, hipRoof, light, parts, ring, skin, unit, walls } from "./belcourtEast";
import { house, noRoofKit, shell, walk, type House } from "./commonsEdge";
import type { Strip } from "./index";

// South of the Commons and east of Hillsboro Village: Capers Avenue, 19th and 18th down to Wedgewood, the south side of Acklen and the flats on
// Magnolia. Sources: the mapped outlines and Google Earth of October 2025. Trees hide much of it; what is guessed says so.
type P2 = readonly [number, number];
const curb = (): number => 3.4;
const CAPERS: StreetFrame = { grid: 96.4, x: 290, z: -1049, curb, paved: false }, NINETEENTH: StreetFrame = { grid: 8.8, x: 433, z: -1118, curb, paved: false }, EIGHTEENTH: StreetFrame = { grid: 8.8, x: 641, z: -502, curb, paved: false };
const WEDGEWOOD: StreetFrame = { grid: 97.2, x: 228, z: -1183, curb: () => 6.6, paved: false }, ACKLEN: StreetFrame = { grid: 96.3, x: 209, z: -1386, curb, paved: false }, MAGNOLIA: StreetFrame = { grid: 70, x: 476, z: -1425, curb, paved: false };
const BEND: StreetFrame = { grid: 28, x: 628, z: -1270, curb, paved: false }, SCHOOL: StreetFrame = { grid: 96.3, x: 200, z: -1500, curb, paved: false };
const NUMBER = "Tenant not confirmed: the plate gives the street number, on the map or counted from neighbours.", TREES = "Hidden by trees in every picture: walls and roof are guesses.";

const onCapers: readonly House[] = [
  { id: "way/544658935", name: "1916 Capers Avenue", plate: "1916", side: "S", u: [4.8, 16.6], w: [19.9, 43.6], eave: 5.6, rise: 3.6, roof: "front", wall: "gray", tone: "slate", note: NUMBER },
  { id: "way/544658937", name: "The little chateau on Capers", plate: "1912", side: "S", u: [29.6, 44.4], w: [20.2, 31.2], eave: 7.0, rise: 4.2, roof: "side", wall: "cream", tone: "tan", dormers: 3, dormerTone: "green", chimney: 0.06, note: `Cream stone with chimneys at both ends and green awnings. ${NUMBER}` },
  { id: "way/544658939", name: "1908 Capers Avenue", plate: "1908", side: "S", u: [71, 90], w: [23.6, 36.8], eave: 5.2, rise: 4.6, roof: "side", wall: "slate", tone: "slate", chimney: 0.3, note: NUMBER },
  { id: "way/544658940", name: "1904 Capers Avenue", plate: "1904", side: "S", u: [113, 131], w: [26, 38], eave: 5.8, rise: 3.8, roof: "hip", wall: "dark", tone: "slate", chimney: 0.8, note: NUMBER },
];
const on19: readonly House[] = [
  { id: "way/544658943", name: "1610 19th Avenue South", plate: "1610", side: "S", u: [15.8, 31], w: [15.4, 32.6], eave: 5.6, rise: 4.0, roof: "hip", wall: "red", tone: "slate", porch: "slate", note: TREES },
  { id: "way/544658945", name: "1614 19th Avenue South", plate: "1614", side: "S", u: [-12.2, 4.6], w: [20, 33], eave: 4.8, rise: 5.0, roof: "side", wall: "stone", tone: "tan", dormers: 2, chimney: 0.94 },
];
const on18: readonly House[] = [
  { id: "way/674081605", name: "1608 18th Avenue South", plate: "1608", side: "S", u: [-601.6, -590.4], w: [15.6, 36], eave: 5.4, rise: 3.6, roof: "side", wall: "red", tone: "slate", porch: "slate", dormers: 1, note: TREES },
  { id: "way/674081604", name: "1612 18th Avenue South", plate: "1612", side: "S", u: [-624.2, -610.4], w: [17.4, 40.6], eave: 6.4, rise: 4.4, roof: "hip", wall: "red", tone: "brown", porch: "brown", dormers: 1, note: TREES },
  { id: "way/674081603", name: "1614 18th Avenue South", plate: "1614", side: "S", u: [-640.3, -628.2], w: [18, 32.4], eave: 4.6, rise: 3.8, roof: "side", wall: "cream", tone: "slate", porch: "slate", dormers: 1, note: TREES },
  { id: "way/674081602", name: "1616 18th Avenue South", plate: "1616", side: "S", u: [-660.8, -646.4], w: [20.4, 39.5], eave: 6.4, rise: 4.2, roof: "hip", wall: "brown", tone: "dark", porch: "dark", dormers: 1, note: TREES },
  { id: "way/674081595", name: "1611 18th Avenue South", plate: "1611", side: "N", u: [-619.4, -602.2], w: [18.5, 30.2], eave: 4.6, rise: 4.0, roof: "side", wall: "gray", tone: "steel", porch: "steel", dormers: 1 },
  { id: "way/674081596", name: "1613 18th Avenue South", plate: "1613", side: "N", u: [-642.3, -626.8], w: [15, 31.4], eave: 4.6, rise: 4.6, roof: "side", wall: "white", tone: "slate", porch: "slate", dormers: 2, chimney: 0.7 },
  { id: "way/674081597", name: "1615 18th Avenue South", plate: "1615", side: "N", u: [-657.3, -645.7], w: [15.6, 32.7], eave: 4.8, rise: 4.4, roof: "side", wall: "red", tone: "dark", porch: "dark", dormers: 1 },
  { id: "way/674081598", name: "1617 18th Avenue South", plate: "1617", side: "N", u: [-675.3, -661.4], w: [15.4, 34.5], eave: 3.8, rise: 3.8, roof: "hip", wall: "cream", tone: "tan", porch: "tan" },
  { id: "way/674081599", name: "1619 18th Avenue South", plate: "1619", side: "N", u: [-691.9, -680.5], w: [15.3, 35], eave: 6.4, rise: 3.4, roof: "hip", wall: "slate", tone: "slate", porch: "slate", dormers: 1 },
  { id: "way/674081600", name: "1701 Wedgewood Avenue", plate: "1701", side: "N", u: [-707, -697.9], w: [14.8, 33.2], eave: 6.2, rise: 3.2, roof: "hip", wall: "brown", tone: "orangePaint", porch: "orangePaint", dormers: 1 },
];
const overWedgewood: readonly House[] = [
  { id: "way/674123570", name: "1906 Wedgewood Avenue", plate: "1906", side: "N", u: [104, 124], w: [64.7, 76], eave: 5.6, rise: 4.2, roof: "side", wall: "stone", tone: "steel", porch: "steel", rear: { x: [0, 13.6], depth: 10, top: 5 }, note: NUMBER },
  { id: "way/674123569", name: "1904 Wedgewood Avenue", plate: "1904", side: "N", u: [132.6, 145.8], w: [59.2, 79], eave: 5.6, rise: 3.8, roof: "hip", wall: "red", tone: "slate", porch: "slate", note: TREES },
  { id: "way/674123568", name: "1902 Wedgewood Avenue", plate: "1902", side: "N", u: [150.7, 165.4], w: [58, 69], eave: 5.6, rise: 3.8, roof: "side", wall: "gray", tone: "slate", porch: "slate", dormers: 1, note: TREES },
];
const onAcklen: readonly House[] = [
  { id: "way/837344407", name: "1910 Acklen Avenue", plate: "1910", side: "S", u: [113.5, 126.4], w: [25.5, 50], eave: 3.2, rise: 4.0, roof: "front", wall: "brown", tone: "tan", note: NUMBER },
];

// 1918: a white block of flats with a flat roof gone to rust.
function whiteFlats(): Lot {
  const u: P2 = [-19.4, -1.7], front = 18.2, W = 17.7, D = 22, H = 7.2, k = shell("S", u, front), ys = [1.0, 4.4];
  for (const [w, len, n] of [[k.left(), D, 6], [k.right(W), D, 6], [k.back(D), W, 5]] as const) grid(w, parts(1, len - 1, n), ys, 1.4, 1.5, { ...light, cols: 2 });
  return { id: "way/544658936", name: "1918 Capers Avenue", side: "S", u, front, depth: D, height: H, wall: "white", cover: 3, windows: [3, 14.7].flatMap((x) => ys.map((y) => ({ x, y, w: 2.2, h: 1.5, cols: 3, ...light }))).concat([{ x: 8.85, y: 4.4, w: 1.4, h: 1.5, cols: 2, ...light, }]), doors: [{ x: 8.85, w: 1.4, h: 2.2, name: "1918 Capers Avenue" }],
    ops: [...k.ops, box(W / 2, H - 0.3, W + 0.2, 0.4, 0.2, "trimWhite"), unit(8.85, 2.7, -1.5, 5, 0.2, 3, "slate"), ...[6.6, 11.1].map((x) => unit(x, 0, -2.8, 0.18, 2.7, 0.18, "trimWhite"))], signs: [{ x: 8.85, y: 3.1, w: 1.6, h: 0.5, lines: ["1918"], bg: "#22282c", ink: "#f3ead6", out: 0.16, neon: 0.3 }], ...walls(k), note: NUMBER };
}
// 1910: gray roofs in an L, a white two storey hall across the back and a wing to the street.
function grayL(): Lot {
  const u: P2 = [42.3, 65.7], front = 20.3, W = 23.4, D = 24.7, B = 14.4, k = shell("S", u, front), E = 5.8, ys = [1.0, 3.9];
  grid(k.front(B), [13, 16, 19.4], ys, 1.2, 1.5, light); grid(k.left(), parts(1, D - 1, 6), ys, 1.2, 1.5, light); grid(k.right(9.9), parts(1, B - 1, 3), ys, 1.2, 1.5, light); grid(k.back(D), parts(1, W - 1, 6), ys, 1.2, 1.5, light); grid(k.right(W), [B + 3, B + 7], ys, 1.2, 1.5, light); k.front(B).door(21.8, 1.1, 2.1, "1910 Capers Avenue", -0.9);
  return { id: "way/544658938", name: "1910 Capers Avenue", side: "S", u: [u[1] - 9.9, u[1]], front, depth: B, height: E, wall: "white", blocks: [{ x: [0, W], back: [B, D], top: E, wall: "white" }], outline: ([[0, 0], [9.9, 0], [9.9, B], [W, B], [W, D], [0, D]] as const).map(([x, z]): P2 => [u[1] - x, front + z]),
    windows: row(0.6, 9.3, 3, 3.9, 1.2, 1.5, light).concat([{ x: 2.05, y: 1.0, w: 1.2, h: 1.5, ...light }, { x: 7.85, y: 1.0, w: 1.2, h: 1.5, ...light }]), doors: [{ x: 4.95, w: 1.1, h: 2.1, name: "1910 Capers Avenue" }],
    ops: [noRoofKit, ...k.ops, { k: "poly", pts: [[-0.4, E - 0.1], [10.3, E - 0.1], [4.95, E + 3.4]], out: 0.4, thick: 20, tone: "slate" }, { k: "poly", pts: [[0.2, E - 0.02], [9.7, E - 0.02], [4.95, E + 2.9]], out: 0.46, thick: 0.1, tone: "white" }, ...hipRoof(0, W, B, D, E, 3.0, "slate")], signs: [], ...walls(k), note: NUMBER };
}
// Tall narrow houses in white brick with red brick between, roof terraces on top.
function whiteRow(id: string, name: string, u: P2, front: number, D: number, n: number, wall: Wall, strip: Tone): Lot {
  const W = u[1] - u[0], w = W / n, H = 10.2, k = shell("S", u, front), f = k.front(), b = k.back(D), F = [0.7, 3.9, 7.0];
  for (let i = 0; i < n; i++) { const x = (i + 0.42) * w; for (const y of F.slice(1)) { f.win(x, y, 2.2, 2.0, { ...dark, cols: 3, panes: "grid" }); b.win(x, y, 1.6, 1.6, light); } f.win(x + 0.5, 0.7, 1.6, 1.6, { ...dark, cols: 2, panes: "grid" }); f.op((i + 0.86) * w, 0, w * 0.26, H + 0.2, 0.1, strip); }
  grid(k.left(), parts(1, D - 1, 3), F.slice(1), 1.0, 1.5, light); grid(k.right(W), parts(1, D - 1, 3), F.slice(1), 1.0, 1.5, light);
  return { id, name, side: "S", u, front, depth: D, height: H, wall, cover: 0, windows: [], doors: Array.from({ length: n }, (_, i) => ({ x: +((i + 0.42) * w - 1.35).toFixed(2), w: 1.0, h: 2.1, name })), ops: [...k.ops, box(W / 2, H - 0.1, W + 0.1, 0.5, 0.18, "trimWhite"), ...Array.from({ length: n }, (_, i): Op[] => [unit((i + 0.5) * w, H, D * 0.7, w - 0.5, 2.3, D * 0.4, wall), unit((i + 0.5) * w, H, D * 0.24, w - 0.8, 0.12, D * 0.36, i % 2 ? "turf" : "deckWood"), unit((i + 0.98) * w - 0.1, H, D * 0.24, 0.16, 1.1, D * 0.44, "trimWhite")]).flat()], signs: [], ...walls(k) };
}
// Two white boxes of four storeys at 19th and Wedgewood, a drive between them.
const WF = [1.0, 4.1, 7.2, 10.3];
function boxes(id: string, name: string, u: P2, front: number, D: number, bal: boolean, dy = 0): Lot {
  const W = u[1] - u[0], H = 13, k = shell("N", u, front), f = k.front(), b = k.back(D), l = k.left(), r = k.right(W), n = Math.max(3, Math.round(W / 3.4));
  parts(0.8, W - 0.8, n).forEach((p, i) => { if (bal && i % 2) for (const y of WF) { f.win(p, y - 0.4, 2.2, 2.2, { ...dark, cols: 2 }); if (y > 2) balcony(f, p, y - 0.4, 2.7, 1.2); } else grid(f, [p], WF, 1.6, 1.6, { ...dark, cols: 2 }); });
  grid(b, parts(1, W - 1, n), [4.4, 7.5, 10.6], 1.6, 0.8, { ...dark, cols: 2 }); for (const w of [l, r]) { const ps = parts(1, D - 1, Math.max(3, Math.round(D / 4))); grid(w, ps, WF, 1.5, 1.6, { ...dark, cols: 2 }); skin(w, 0, D * 0.4, 0.2, H, ps.filter((p) => p < D * 0.4 - 0.9), WF, 1.5, 1.6, "slate"); }
  l.door(D * 0.5, 1.4, 2.2, name, dy);
  return { id, name, side: "N", u, front, depth: D, height: H, wall: "white", cover: 0, windows: [], doors: [], ops: [...k.ops, box(W / 2, H - 0.3, W + 0.1, 0.5, 0.2, "trimWhite"), box(W / 2, 3.5, W, 0.2, 0.14, "slate"), ...[0.3, 0.6].map((s) => unit(W * 0.5, H, D * s, 1.8, 0.9, 1.4)), unit(W * 0.6, H, D * 0.8, 3, 2.2, 3, "trimWhite")], signs: [], ...walls(k), note: "New; the name could not be confirmed." };
}
// Low flat offices on the south side of Acklen.
function lowOffice(id: string, name: string, plate: string, u: P2, front: number, D: number, H: number, wall: Wall): Lot {
  const W = u[1] - u[0], k = shell("S", u, front), dx = W * 0.62; for (const w of [k.left(), k.right(W)]) grid(w, parts(1, D - 1, Math.round(D / 4.5)), [1.0], 1.6, 1.5); grid(k.back(D), parts(1, W - 1, Math.round(W / 4)), [1.0], 1.6, 1.5);
  return { id, name, side: "S", u, front, depth: D, height: H, wall, cover: 1, windows: parts(0.6, W - 0.6, Math.round(W / 3)).filter((x) => Math.abs(x - dx) > 1.8).map((x) => ({ x, y: 0.7, w: 2.0, h: H - 2.2, cols: 2, ...dark })), doors: [{ x: dx, w: 1.4, h: 2.2, name }], ops: [...k.ops, box(W / 2, H - 0.7, W + 0.2, 0.75, 0.24, "ink"), box(dx, 2.45, 2.8, 0.18, 1.2, "ink"), ...parts(2, W - 2, 4).map((x, i) => unit(x, H, D * (i % 2 ? 0.35 : 0.65), 1.8, 1.0, 1.6))], signs: [{ x: dx, y: 2.7, w: 1.8, h: 0.4, lines: [plate], bg: "#17191b", ink: "#efe6d2", out: 0.3, neon: 0.4 }], ...walls(k), note: NUMBER };
}
// 1908: a small temple of a house, red tiles, four white posts under a gable.
function temple(): Lot {
  const u: P2 = [131, 155], front = 26, W = 24, D = 19, E = 4.0, k = shell("S", u, front); for (const w of [k.left(), k.right(W)]) grid(w, [4, 9.5, 15], [1.0], 1.2, 1.6, light); grid(k.back(D), parts(1, 23, 6), [1.0], 1.2, 1.6, light);
  return { id: "way/837344406", name: "1908 Acklen Avenue", side: "S", u, front, depth: D, height: E, wall: "red", windows: [2.6, 6, 18, 21.4].map((x) => ({ x, y: 0.9, w: 1.3, h: 1.9, ...light })), doors: [{ x: 12, w: 1.6, h: 2.3, name: "1908 Acklen Avenue" }],
    ops: [noRoofKit, ...k.ops, ...hipRoof(0, W, 0, D, E, 3.2, "orangePaint"), { k: "poly", pts: [[8, 3.7], [16, 3.7], [12, 6.1]], out: 2.8, thick: 8, tone: "orangePaint" }, { k: "poly", pts: [[8.5, 3.75], [15.5, 3.75], [12, 5.7]], out: 2.86, thick: 0.1, tone: "trimWhite" }, box(12, 3.35, 7.6, 0.4, 2.7, "trimWhite", -0.1), unit(12, -0.4, -1.4, 8, 0.6, 2.8, "concrete"), ...[8.6, 10.6, 13.4, 15.4].map((x): Op => ({ k: "tank", x, y: 0.2, back: -2.4, r: 0.2, h: 3.2, tone: "trimWhite" }))], signs: [{ x: 12, y: 2.55, w: 1.6, h: 0.4, lines: ["1908"], bg: "#22282c", ink: "#f3ead6", out: 0.16, neon: 0.3 }], ...walls(k), note: NUMBER };
}
// 1901 Magnolia: two storeys of white brick in an L with open galleries to the court.
function galleries(): Lot {
  const u: P2 = [-31.6, 9.8], front = 21.3, W = 41.4, D = 9.4, B = 24, E = 5.8, k = shell("S", u, front), f = k.front(), court = k.back(D), wing = k.right(11), end = k.back(B), l = k.left(), r = k.right(W), ys = [1.0, 3.9];
  grid(f, parts(1, W - 1, 10), ys, 1.3, 1.3, light); grid(court, parts(13, W - 1, 7), ys, 1.3, 1.3, light); grid(wing, [13, 17, 21], ys, 1.3, 1.3, light); grid(end, [3, 8], ys, 1.2, 1.3, light); grid(l, parts(1, B - 1, 5), ys, 1.2, 1.3, light); grid(r, [4.6], ys, 1.2, 1.3, light);
  [15, 23, 31, 38].forEach((p, i) => court.door(p, 0.95, 2.1, "1901 Magnolia Boulevard", [0.3, -0.2, -0.5, -0.8][i]!));
  court.op(26.4, 2.75, 29, 0.2, 1.8, "trimWhite"); court.op(26.4, 3.8, 29, 0.08, 1.8, "trimWhite"); court.op(26.4, 3.3, 29, 0.06, 1.8, "trimWhite"); for (const p of parts(12, 41, 8)) court.op(p, 0, 0.18, E, 1.8, "trimWhite", 1.6); wing.op(16.7, 2.75, 14, 0.2, 1.4, "trimWhite"); wing.op(16.7, 3.8, 14, 0.08, 1.4, "trimWhite");
  return { id: "way/544397673", name: "1901 Magnolia Boulevard", side: "S", u, front, depth: D, height: E, wall: "white", blocks: [{ x: [0, 11], back: [D, B], top: E, wall: "white" }], outline: ring("S", u, front, [[0, 0], [W, 0], [W, D], [11, D], [11, B], [0, B]]), windows: [], doors: [], ops: [noRoofKit, ...k.ops, ...hipRoof(0, W, 0, D + 1.6, E, 2.6, "slate"), ...hipRoof(0, 11, 2, B, E, 2.6, "slate")], signs: [], ...walls(k) };
}
// The corner of Wedgewood and Magnolia: four storeys of tan stucco on a brick foot, bays with balconies under little brown roofs.
function tanFlats(): Lot {
  const u: P2 = [-30.6, 3.4], front = -13.7, W = 34, D = 8.2, B = 28, H = 12.6, k = shell("N", u, front), f = k.front(), b = k.back(B), l = k.left(), r = k.right(W), s1 = k.left(15.4), s2 = k.right(32), ys = [1.0, 4.1, 7.2, 10.2];
  parts(1, W - 1, 9).forEach((p, i) => { if (i % 3 === 1) { for (const y of ys) { f.win(p, y - 0.4, 2.2, 2.2, { ...dark, cols: 2 }); balcony(f, p, y - 0.4, 2.9, 1.3, "trimWhite"); } f.op(p, 12.0, 3.4, 0.24, 1.6, "brown"); } else grid(f, [p], ys, 1.4, 1.6, { ...light, cols: 2 }); });
  grid(b, [18, 22, 26, 30], ys, 1.4, 1.6, light); for (const w of [l, r]) grid(w, [4.1], ys, 1.4, 1.6, light); for (const w of [s1, s2]) grid(w, [11, 15.4, 19.8, 24.2], ys, 1.4, 1.6, light); for (const [w, len] of [[f, W], [l, D], [r, D]] as const) w.op(len / 2, 3.45, len, 0.2, 0.14, "trimWhite");
  b.door(24, 1.4, 2.2, "Flats at Wedgewood and Magnolia");
  return { id: "way/544811504", name: "Flats at Wedgewood and Magnolia", side: "N", u, front, depth: D, height: H, wall: "tan", cover: 2, blocks: [{ x: [15.4, 32], back: [D, B], top: H, wall: "tan" }], outline: ring("N", u, front, [[0, 0], [W, 0], [W, D], [32, D], [32, B], [15.4, B], [15.4, D], [0, D]]), windows: [], doors: [], ops: [...k.ops, ...cap(0, W, 0, D, H, "slate", 0.6), ...cap(15.4, 32, 4, B, H, "slate", 0.6)], signs: [], ...walls(k), note: "Its real plan steps round the corner in small bays; here it is two straight blocks." };
}
// The school on Magnolia: tan roofs at one end, white seamed roofs at the other.
function school(): Lot {
  const u: P2 = [-26.8, 24.2], front = -23.2, W = 51, D = 21.8, H = 6.4, k = shell("N", u, front), f = k.front(), b = k.back(D), l = k.left(), r = k.right(W);
  grid(f, parts(20, 50, 7), [0.9], 2.6, 2.2, { ...dark, cols: 3 }); grid(f, parts(1, 18, 5), [1.0, 3.9], 1.4, 1.5, light); grid(b, parts(1, 50, 13), [1.0], 1.6, 1.5); grid(l, parts(1, D - 1, 5), [1.0, 3.9], 1.4, 1.5, light); grid(r, parts(1, D - 1, 5), [1.0], 1.8, 1.6);
  return { id: "way/1073612122", name: "Alpha School", side: "N", u, front, depth: D, height: H, wall: "cream", windows: [], doors: [{ x: 18.9, w: 1.8, h: 2.4, name: "Alpha School" }], ops: [noRoofKit, ...k.ops, ...hipRoof(0, 19.6, 0, D, H, 3.2, "tan"), unit(35.4, H, D / 2, 31.4, 0.5, D + 0.4, "trimWhite"), ...[25, 30.2, 40.4, 45.6].map((x) => unit(x, H + 0.5, D / 2, 0.2, 0.12, D, "steel")), box(18.9, 2.7, 4, 0.2, 1.8, "slate"), unit(30, H + 0.5, 15, 2, 1, 2)], signs: [{ x: 27, y: 4.2, w: 5.4, h: 0.8, lines: ["ALPHA SCHOOL"], bg: "#20344a", ink: "#ffffff", out: 0.14, neon: 0.5 }], ...walls(k), note: "Named on Google Earth." };
}

export const CAPERS_STREETS: readonly Strip[] = [
  { id: "Capers", name: "Capers Avenue", frame: CAPERS, lots: [whiteFlats(), ...onCapers.map(house), grayL(), whiteRow("way/544658941", "Capers row, west", [160, 178.8], 9.4, 10.4, 3, "white", "red"), whiteRow("way/544658942", "Capers row, east", [182.2, 203.6], 9.6, 13.4, 4, "slate", "ink")], replaces: [], ground: onCapers.map(walk) },
  { id: "NineteenthSouth", name: "19th Avenue South below Capers", frame: NINETEENTH, lots: on19.map(house), replaces: [], ground: on19.map(walk) },
  { id: "EighteenthSouth", name: "18th Avenue South to Wedgewood", frame: EIGHTEENTH, lots: on18.map(house), replaces: [], ground: on18.map(walk) },
  { id: "WedgewoodEast", name: "Wedgewood Avenue at 19th", frame: WEDGEWOOD, lots: [...overWedgewood.map(house), boxes("way/1315198087", "Flats at 19th and Wedgewood", [213.4, 223.4], -29.6, 37.2, true, -0.65), boxes("way/1315198088", "Flats at 19th and Wedgewood, east", [230.2, 243.2], -42, 26.2, true, -1.2), boxes("strip/19th-wedgewood-front", "Flats at 19th and Wedgewood, front", [231, 241.6], -25, 8.2, false, -0.7)], replaces: [], ground: [...overWedgewood.map(walk), g("flats-drive", "road", 223.8, 229.8, -68, -20)] },
  { id: "AcklenSouth", name: "Acklen Avenue, south side", frame: ACKLEN, lots: [lowOffice("way/837344410", "1912 Acklen Avenue", "1912", [87.8, 107.8], 19, 22.4, 4.6, "dark"), ...onAcklen.map(house), temple(), lowOffice("way/837344405", "1906 Acklen Avenue", "1906", [158.8, 175.7], 23, 11.3, 3.8, "dark")], replaces: [], ground: onAcklen.map(walk) },
  { id: "Magnolia", name: "Magnolia Boulevard", frame: MAGNOLIA, lots: [galleries()], replaces: [] },
  { id: "WedgewoodBend", name: "Wedgewood at Magnolia", frame: BEND, lots: [tanFlats()], replaces: [] },
  { id: "MagnoliaSchool", name: "Magnolia at 21st", frame: SCHOOL, lots: [school()], replaces: [] },
];
