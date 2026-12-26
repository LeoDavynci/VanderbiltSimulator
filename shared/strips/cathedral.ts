// West End Avenue from 21st to 19th on the campus side: the Cathedral of the Incarnation with its hall, center and rectory, the hotel across 20th,
// the taco stop on the corner, and the student house behind. Outlines are the map's, looks Google Earth's October 2025 scan, heights the lidar's.
import { box, cornice, type Lot, type Op, type Tone } from "../broadway/kit";
import { dark, g, grid, letters, light, parts, ring, unit, walls } from "./belcourtEast";
import { arched, hipped, lane, lean, plate, post, type P2 } from "./campusRoofs";
import { house, noRoofKit, shell } from "./commonsEdge";
import { pitched, steps, tree } from "./kitParts";
import type { Strip } from "./index";

const TILE: Tone = "rooftile", EAVE: Tone = "brown", TRIM: Tone = "trimCream";
const disc = (x: number, y: number, w: number, out: number, tone: Tone): Op => ({ k: "arch", x, y, w, band: 0.3, out, tone });

// ------------------------------------------------------------------------------------------------------------------------- the cathedral itself
// A long nave between two aisles, a stone front with curved shoulders, the bell tower at the far corner and low rooms on the 20th Avenue side.
/** The darker tiles along the ridge and down the four hips of a hipped roof: same numbers as the roof itself. */
const caps = (x0: number, x1: number, b0: number, b1: number, y: number, h: number, over: number): Op[] => {
  const w = x1 - x0 + over * 2, d = b1 - b0 + over * 2, r = Math.min(w, d) / 2, m = (x0 + x1) / 2, n = (b0 + b1) / 2, rx = Math.max(0, w / 2 - r), rb = Math.max(0, d / 2 - r), top = y + 0.12 + h, q = 0.2;
  return [unit(m, top - 0.12, n, rx * 2 + 0.4, 0.24, rb * 2 + 0.4, "brown"), ...([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, c]): Op => { const X = m + a * (w / 2), Z = n + c * (d / 2), P = m + a * rx, Q = n + c * rb; return { k: "ramp", pts: [[X - q * c * a, -(Z + q)], [X + q * c * a, -(Z - q)], [P + q * c * a, -(Q - q)], [P - q * c * a, -(Q + q)]], tops: [y + 0.2, y + 0.2, top + 0.08, top + 0.08], deep: 0.3, tone: "brown" }; })];
};
function cathedral(): Lot {
  const u: P2 = [-15.8, 12.2], front = 24.6, W = 28, D = 47.9, A = 9.9, H = 17.3, N0 = 4.6, N1 = 23.2, T = 35.6, m = (N0 + N1) / 2, k = shell("S", u, front);
  for (const w of [k.left(N0), k.right(N1)]) for (const p of parts(3.4, 40, 11)) w.win(p, 13.1, 1.45, 3, arched);
  for (const p of [20, 23.6, 27.2]) k.left(0).win(p, 3.6, 1.2, 3.2, arched);
  for (const p of parts(19, 46, 6)) k.right(W).win(p, 3.6, 1.2, 3.2, arched);
  for (const p of [9.2, m, 18.6]) k.back(D).win(p, 5.0, 1.4, 4.2, arched);
  // the tower: five storeys of open arches, three to a side, a stone course between them
  const tower: P2 = [-1.4, 6], tb: P2 = [40.8, 48.2], tiers = steps(15.4, 4.0, 5), sides = [[k.front(tb[0]), tower], [k.back(tb[1]), tower], [k.left(tower[0]), tb], [k.right(tower[1]), tb]] as const;
  for (const [w, [a, b]] of sides) { for (const y of tiers) { for (const p of parts(a + 0.5, b - 0.5, 3)) w.win(p, y, 1.35, 2.7, arched); w.op((a + b) / 2, y - 0.55, b - a + 0.2, 0.28, 0.16, TRIM); } w.op((a + b) / 2, T - 0.5, b - a + 0.6, 0.5, 0.4, TRIM); }
  for (const w of [k.back(tb[1]), k.left(tower[0])]) for (const y of [2, 6, 10]) w.win(w === sides[1][0] ? 2.3 : 44.5, y, 0.7, 1.6, arched);
  // the sacristy beside it and the low wing at the front
  grid(k.left(-8), [34.2, 38, 41.6, 45.4], [1.2, 5.0], 1.1, 1.8, light); grid(k.back(D), [-6.2, -3.4], [1.2, 5.0], 1.1, 1.8, light); grid(k.front(31.5), [-6, -3], [5.0], 1.1, 1.8, light); k.left(-8).door(43.5, 1.3, 2.3, "Cathedral sacristy");
  grid(k.front(2.9), [-8, -1.9], [1.0], 1.7, 2.6, { ...dark, cols: 2 }); grid(k.left(-9.6), [5.4, 9, 12.6], [1.0], 1.5, 2.4, { ...dark, cols: 2 }); k.front(2.9).door(-4.9, 1.4, 2.4, "Cathedral office", -0.45);
  const f = [5.0, 10.2, 17.6, 22.8];
  const shoulder = (e: 1 | -1): Op[] => { const x = (v: number): number => (e > 0 ? v : W - v), at: P2[] = [[N0, A - 0.2], [N0, 16.6], [4.1, 14.6], [3.3, 12.9], [2.1, 11.7], [0.5, 11.0], [0, 10.7], [0, A - 0.2]]; return [{ k: "poly", pts: at.map(([a, b]): P2 => [x(a), b]), out: 0.36, thick: 0.75, tone: "trimWhite" }, { k: "poly", pts: at.map(([a, b]): P2 => [x(a), b - (b > A ? 0.35 : 0)]), out: 0.42, thick: 0.2, tone: TRIM }]; };
  const gate = (x: number, w: number, h: number): Op[] => [...[-1, 1].map((e) => box(x + e * (w / 2 + 0.45), 0, 0.5, h + 0.5, 0.4, "stone")), box(x, h + 0.35, w + 1.9, 0.4, 0.55, "stone"), { k: "poly", pts: [[x - w / 2 - 1, h + 0.75], [x + w / 2 + 1, h + 0.75], [x, h + 1.7]], out: 0.5, thick: 0.45, tone: "stone" }];
  return {
    id: "way/543962489", name: "Cathedral of the Incarnation", side: "S", u, front, depth: D, height: A, wall: "ivory",
    outline: ring("S", u, front, [[W, 0], [W, D], [-8, D], [-8, 31.5], [0, 31.5], [0, 17.8], [-9.6, 17.8], [-9.6, 2.9], [0, 2.9], [0, 0]]),
    blocks: [{ x: [N0, N1], back: [0, 41.3], y0: A, top: H, wall: "ivory" }, { x: [6, 21.6], back: [41.3, D], y0: A, top: 14.2, wall: "ivory" }, { x: tower, back: tb, top: T, wall: "ivory" }, { x: [-8, -1.4], back: [31.5, D], top: 8.6, wall: "ivory" }, { x: [-9.6, 0], back: [2.9, 17.8], top: 5.1, wall: "ivory" }, { x: [-4.2, 4.7], back: [35.4, 41], top: 11.6, wall: "ivory" }],
    windows: [{ x: m, y: 11.1, w: 2.7, h: 4.4, ...arched, cols: 2 }, ...[7.6, 20.2].flatMap((x) => [{ x, y: 11, w: 1.5, h: 3.1, ...arched }, { x, y: 4.4, w: 1.2, h: 2.6, ...arched }]), { x: 2.4, y: 4.4, w: 1.1, h: 2.4, ...arched }, { x: 25.6, y: 4.4, w: 1.1, h: 2.4, ...arched }],
    doors: [{ x: m, w: 3, h: 4.2, name: "Cathedral of the Incarnation" }, { x: 7.6, w: 1.5, h: 2.6, name: "Cathedral, side aisle" }, { x: 20.2, w: 1.5, h: 2.6, name: "Cathedral, parish aisle" }],
    ops: [noRoofKit, ...k.ops, ...[3.2, 24.6].map((x) => unit(x, -0.3, -0.9, 5, 0.9, 1.1, "moss")), unit(W + 1.1, -0.4, 30, 1.3, 1.2, 28, "moss"), unit(0.2, 11.6, 38.2, 9.2, 0.25, 5.8, "trimWhite"),
      // the garden court between the office and the sacristy: paving, an umbrella, tables, one good tree
      unit(-5, -0.4, 24.6, 9.6, 0.5, 13.2, "stone"), { k: "umbrella", x: -8.2, y: 0.1, back: 21.5, r: 1.7, tone: "trimWhite" }, ...[[-8.2, 21.5], [-3.6, 21], [-7.6, 27.4]].flatMap(([x, b]): Op[] => [{ k: "tank", x: x!, y: 0.1, back: b!, r: 0.7, h: 0.75, tone: "slate" }, ...[-1.1, 1.1].map((d) => unit(x! + d, 0.1, b!, 0.5, 0.5, 0.5, "slate"))]), ...tree(-4.4, 28, 0.1, 8.4), unit(-1, 0.1, 24.6, 1.2, 0.8, 11, "moss"), unit(-9, 0.1, 30.6, 3, 0.8, 1.2, "moss"), unit(-9.4, -0.3, 40, 1.1, 1.2, 13, "moss"), box(m, 0, N1 - N0, H, 0.1, TRIM), ...[2.3, 25.6].map((x) => box(x, 0, 4.6, A, 0.1, TRIM)), ...f.map((x) => box(x, 1.2, 0.8, 15.4, 0.34, "stone")), ...f.map((x) => box(x, 0, 1.1, 1.2, 0.44, TRIM)), ...[0.5, W - 0.5].map((x) => box(x, 0, 0.8, A - 0.3, 0.34, "stone")), box(W / 2, 9.2, W + 0.3, 0.7, 0.46, "stone"), cornice(16.7, "stone", 0.7, 0.55, 26, N0 - 0.2, N1 + 0.2), ...shoulder(1), ...shoulder(-1), ...gate(m, 3, 4.2), ...gate(7.6, 1.5, 2.6).slice(0, 3), ...gate(20.2, 1.5, 2.6).slice(0, 3),
      ...pitched(N0, N1, H, 3.7, 0, 41.3, TILE, EAVE, 0.45), unit(m, 20.85, 20.6, 0.5, 0.25, 41, "brown"), disc(m, 18.3, 1.5, 0.62, "stone"), unit(m, 20.6, 0.3, 0.7, 0.6, 0.7, TRIM), unit(m, 21.2, 0.3, 0.16, 1.8, 0.16, "steel"), unit(m, 22.2, 0.3, 0.9, 0.16, 0.16, "steel"), ...pitched(6, 21.6, 14.2, 2.6, 41.2, D, TILE, "tan", 0.4),
      lean(-0.4, N0, A - 0.15, 3.1, 0.6, D, TILE), lean(W + 0.4, N1, A - 0.15, 3.1, 0.6, D, TILE), ...hipped(tower[0], tower[1], tb[0], tb[1], T, 3.4, TILE, EAVE, 0.7), ...caps(tower[0], tower[1], tb[0], tb[1], T, 3.4, 0.7), unit(2.3, T + 3.4, 44.5, 0.14, 1.7, 0.14, "steel"), unit(2.3, T + 4.4, 44.5, 0.8, 0.14, 0.14, "steel"),
      ...hipped(-8, -1.4, 31.5, D, 8.6, 2.2, TILE, EAVE, 0.4), unit(-4.8, 5.1, 10.4, 9.6, 0.3, 14.9, "slate"), unit(-4.8, 4.6, 10.4, 10.1, 0.5, 15.3, TRIM), unit(-5, 5.4, 9, 2.4, 1.0, 1.8)],
    signs: [], ...walls(k), note: "The three front doors are read off the scan; which of them is open on a given day is not known",
  };
}

// ----------------------------------------------------------------------------------------------- St. Albert's Hall: three tall floors under tile
function stAlberts(): Lot {
  const u: P2 = [-44.8, -23.4], front = 35.3, W = 21.4, D = 33.4, H = 15.8, k = shell("S", u, front), xs = parts(1.4, W - 1.4, 5), F = [1.7, 6.5, 11.1], b = k.back(38);
  const f = k.front(); for (const x of xs) for (const y of F) if (x !== xs[2] || y > 2) f.win(x, y, 1.5, y > 10 ? 2.9 : 2.6, y > 10 ? arched : { ...dark, cols: 2, frame: "limestone" });
  for (const w of [k.left(), k.right(W)]) { for (const p of parts(1.2, D - 1, 8)) for (const y of F) w.win(p, y, 1.4, y > 10 ? 2.8 : 2.4, y > 10 ? arched : { ...dark, cols: 2, frame: "limestone" }); for (const y of [5.6, 10.4]) w.op(D / 2, y, D, 0.3, 0.14, TRIM); w.op(D / 2, H - 0.8, D + 0.6, 0.8, 0.4, TRIM); }
  for (const x of [5, 10.7, 16.4]) for (const y of F) b.win(x, y, 1.4, 2.2, { ...dark, cols: 2 }); b.door(8, 1.4, 2.3, "St. Albert's Hall, back door");
  for (const y of [5.6, 10.4]) f.op(W / 2, y, W, 0.3, 0.16, TRIM); f.op(W / 2, H - 0.8, W + 0.8, 0.8, 0.45, TRIM); for (const e of [0.4, W - 0.4]) f.op(e, 0, 0.7, H - 0.8, 0.2, TRIM);
  grid(k.front(-8.4), [-3.8], [1.1], 2.6, 2.4, { ...dark, cols: 3 }); grid(k.left(-7.6), [-5.4, -1, 3.4], [1.1], 1.6, 2.4, { ...dark, cols: 2 });
  return {
    id: "way/544053311", name: "St. Albert's Hall", side: "S", u, front, depth: D, height: H, wall: "buff",
    outline: ring("S", u, front, [[W, 0], [W, D], [19.9, D], [19.9, 38], [1.4, 38], [1.4, D], [0, D], [0, 6.5], [-7.6, 6.5], [-7.6, -8.4], [0, -8.4], [0, 0]]), blocks: [{ x: [1.4, 19.9], back: [D, 38], top: 13.4, wall: "buff" }, { x: [-7.6, 0], back: [-8.4, 6.5], top: 5.2, wall: "buff" }],
    windows: [], doors: [{ x: xs[2]!, w: 1.9, h: 2.8, name: "St. Albert's Hall" }],
    ops: [noRoofKit, ...k.ops, ...[2.6, 5.4, 9, 12.6].map((x) => unit(x, -0.2, 39.2, 1.5, 1.2, 1.2, "steel")), ...[4, 17.4].map((x) => unit(x, -0.3, -1.1, 6.4, 1, 1.2, "moss")), unit(-1, -0.3, 22, 1.1, 1.1, 20, "moss"), unit(W + 1, -0.3, 17, 1.1, 1.1, 30, "moss"), ...hipped(0, W, 0, D, H, 4.4, TILE, EAVE, 0.9), ...caps(0, W, 0, D, H, 4.4, 0.9), unit(10.7, 13.4, 35.6, 18.9, 0.3, 5, "slate"), unit(16, H + 1, 27, 1.2, 4.6, 1.0, "tan"), ...[-1.4, 1.4].map((e) => box(xs[2]! + e, 0, 0.5, 3.3, 0.4, TRIM)), box(xs[2]!, 3.2, 3.8, 0.4, 0.55, TRIM), { k: "poly", pts: [[xs[2]! - 2, 3.6], [xs[2]! + 2, 3.6], [xs[2]!, 4.7]], out: 0.5, thick: 0.45, tone: TRIM }, unit(-3.8, 5.2, -0.95, 7.7, 0.25, 15, "slate"), unit(-3.8, 4.7, -0.95, 8, 0.6, 15.2, "slate")],
    signs: [], ...walls(k), note: "Under scaffolding in the scan, built here without it: the windows are guesses from what shows between the poles",
  };
}

// ------------------------------------------------------------------------- Fleming Center: a low hall on the street, a tiled one with a flat behind
function fleming(): Lot {
  const u: P2 = [-78, -50.2], front = 28, W = 27.8, D = 19.1, B = 45, H = 4.6, P = 6.2, E = 9.4, k = shell("S", u, front), big = { ...dark, cols: 3, panes: "grid" as const }, hall = [-0.5, 28.4] as const;
  grid(k.front(-1.6), [0.5, 27.5], [0.9], 3.4, 3.6, big); grid(k.right(30.4), [1.2, 6.3, 11.4], [0.9], 3.4, 3.6, big); grid(k.left(-2.4), [1.4, 6], [0.9], 2.8, 3.4, big);
  for (const [w, a, b] of [[k.right(30.4), -1.6, 14.2], [k.left(-2.4), -1.6, 13.1], [k.front(-1.6), 24.6, 30.4], [k.front(-1.6), -2.4, 3.4]] as const) { w.op((a + b) / 2, P - 0.9, b - a + 0.4, 0.9, 0.3, TRIM); for (const p of [a + 0.35, b - 0.35]) w.op(p, 0, 0.7, P - 0.9, 0.2, "tan"); }
  for (const p of [3.75, 8.85]) k.right(30.4).op(p, 0, 0.9, P - 0.9, 0.2, "tan");
  for (const [w, len] of [[k.left(hall[0]), 24], [k.right(hall[1]), 24]] as const) grid(w, parts(D + 2, D + len, 6), [1.0, 5.2], 1.4, 2.0, light); grid(k.back(B), parts(1, W - 1, 6), [5.2], 1.4, 2.0, light); grid(k.back(B), [5, 9, 19, 23], [1.0], 1.4, 2.0, light); k.back(B).door(14, 1.8, 2.3, "Rev. William J. Fleming Center, back door", 0.6);
  return {
    id: "way/544053312", name: "Rev. William J. Fleming Center", side: "S", u, front, depth: D, height: H, wall: "buff",
    outline: ring("S", u, front, [[24.6, 0], [24.6, -1.6], [30.4, -1.6], [30.4, 14.2], [W, 14.2], [W, D], [28.4, D], [28.4, B], [-0.5, B], [-0.5, D], [0, D], [0, 13.1], [-5.4, 13.1], [-5.4, 9.7], [-2.4, 9.7], [-2.4, -1.6], [3.4, -1.6], [3.4, 0]]),
    blocks: [{ x: [-2.4, 3.4], back: [-1.6, 13.1], top: P, wall: "buff" }, { x: [-5.4, -2.4], back: [9.7, 13.1], top: 4.0, wall: "buff" }, { x: [24.6, 30.4], back: [-1.6, 14.2], top: P, wall: "buff" }, { x: [hall[0], hall[1]], back: [D, B], top: E, wall: "buff" }],
    windows: parts(4.2, 23.8, 7).filter((_, i) => i !== 3).map((x) => ({ x, y: 0.8, w: 2.2, h: 2.6, ...dark, cols: 2 })), doors: [{ x: 14, w: 2.2, h: 2.5, name: "Rev. William J. Fleming Center" }],
    ops: [noRoofKit, ...k.ops, ...[2.6, 5, 9.4, 11.8, 16.8].map((x) => unit(x, 0.3, 46, 1.5, 1.3, 1.2, "steel")), ...[7.4, 20.6].map((x) => unit(x, -0.3, -0.9, 8.4, 0.9, 1.1, "moss")), unit(31.4, -0.3, 6, 1.1, 1, 14, "moss"), unit(14, H, 9.5, W, 0.25, D, "slate"), box(14, H - 0.55, 21.2, 0.6, 0.35, TRIM), box(14, 2.75, 3.4, 0.2, 1.5, TRIM), unit(0.5, P, 5.75, 6.2, 0.25, 15.1, "slate"), unit(27.5, P, 6.3, 6.2, 0.25, 16.2, "slate"), unit(-3.9, 4.0, 11.4, 3.2, 0.2, 3.6, "slate"), // tile round three sides, a flat yard of machines in the middle, open to the alley
      ...hipped(hall[0], hall[1], D, 30, E, 2.7, TILE, EAVE, 0.6), ...caps(hall[0], hall[1], D, 30, E, 2.7, 0.6), ...hipped(hall[0], 7, D, 39, E, 2.2, TILE, EAVE, 0.6), ...hipped(19.6, hall[1], D, 39, E, 2.2, TILE, EAVE, 0.6), unit(14, E, 41.8, 28.4, 0.2, 6.2, "slate"), unit(13.3, E, 34.4, 12.4, 0.2, 10, "slate"), ...[[10, 33, 3.2], [15.6, 33.4, 2.6], [11, 38, 2.4], [17, 39, 3]].map(([x, q, w]) => unit(x!, E + 0.2, q!, w!, 1.4, 2, "trimWhite")), unit(9, H + 0.25, 8, 1.6, 0.8, 1.4), unit(19, H + 0.25, 13, 1.6, 0.8, 1.4)],
    signs: [letters(14, 3.0, 8.4, 0.6, "FLEMING CENTER", "#4a3524", { out: 0.42, neon: 0.5 })], ...walls(k),
  };
}

// -------------------------------------------------------------------------------- the rectory on the corner of 20th, and its garages round a court
function rectory(): Lot {
  const u: P2 = [22.5, 40.6], front = 35, W = 18.1, D = 22.6, H = 14.3, k = shell("S", u, front), F = [1.6, 6.1, 10.6], f = k.front(), xs = parts(0.8, W - 0.8, 5), wing: P2 = [-2.1, 5.4], soft = { ...light, cols: 2 };
  for (const y of F) for (const x of xs) if (y > 2 || x !== xs[2]) f.win(x, y, 1.25, 2.3, soft);
  for (const w of [k.left(), k.right(W)]) { grid(w, parts(1, D - 1, 5), F.slice(1, 2), 1.25, 2.3, soft); for (const p of parts(1, D - 1, 5)) w.win(p, 10.4, 1.4, 2.8, arched); w.op(D / 2, 5.2, D, 0.22, 0.12, TRIM); }
  grid(k.right(W), parts(1, D - 1, 5), [1.6], 1.25, 2.3, soft); grid(k.left(), [3, 7.2, 11.3, 15.4], [1.6], 1.25, 2.3, soft); grid(k.back(D), [8, 12, 16], F.slice(1), 1.25, 2.3, soft); f.op(W / 2, 5.2, W, 0.22, 0.12, TRIM);
  // the garages: three doors to the court, and a glazed walk along its north side
  const court = k.right(wing[1]); for (const p of [29.4, 32.4, 35.4]) { court.op(p, -0.9, 2.5, 2.5, 0.08, "trimWhite"); for (const y of [-0.3, 0.3, 0.9]) court.op(p, y, 2.4, 0.04, 0.1, "steel"); }
  grid(k.left(wing[0]), [25.5, 30, 34.5], [1.2], 1.1, 1.4, light); const loggia = k.back(26.8); grid(loggia, [7.4, 9.6, 13.6, 15.8, 18], [0.9], 1.7, 1.8, { ...dark, cols: 2 }); loggia.door(11.6, 1.3, 2.2, "Cathedral rectory, court side", -0.7);
  return {
    id: "way/544053313", name: "Cathedral rectory", side: "S", u, front, depth: D, height: H, wall: "buff",
    outline: ring("S", u, front, [[W, 0], [W, D], [20.4, D], [20.4, 26.8], [5.4, 26.8], [5.4, 37.9], [-2.1, 37.9], [-2.1, 22.1], [0, 22.1], [0, 0]]), blocks: [{ x: wing, back: [22.1, 37.9], top: 4.5, wall: "buff" }, { x: [5.4, 20.4], back: [D, 26.8], top: 4.4, wall: "buff" }],
    windows: [], doors: [{ x: xs[2]!, w: 1.5, h: 2.5, name: "Cathedral rectory" }],
    ops: [noRoofKit, ...k.ops,
      // the paved court in its squares, a row of posts, then the parish car park with planted islands inside a low fence
      { k: "ramp", pts: [[5.6, -26.9], [20.3, -26.9], [20.3, -37.6], [5.6, -37.6]], tops: [0.5, 1.05, 0.95, 0.3], deep: 1.6, tone: "wood" }, ...[5.8, 8.7, 11.6, 14.5, 17.4, 20.1].map((x): Op => { const a = 0.52 + (x - 5.6) * 0.0374, b = 0.32 + (x - 5.6) * 0.0442; return { k: "ramp", pts: [[x - 0.13, -26.9], [x + 0.13, -26.9], [x + 0.13, -37.6], [x - 0.13, -37.6]], tops: [a + 0.03, a + 0.03, b + 0.03, b + 0.03], deep: 0.3, tone: "trimCream" }; }), ...[27.1, 29.7, 32.3, 34.9, 37.4].map((b): Op => { const s = (b - 26.9) / 10.7, a = 0.53 - s * 0.2, e = 1.08 - s * 0.1; return { k: "ramp", pts: [[5.6, -(b - 0.13)], [20.3, -(b - 0.13)], [20.3, -(b + 0.13)], [5.6, -(b + 0.13)]], tops: [a, e, e, a], deep: 0.3, tone: "trimCream" }; }), ...steps(27.4, 1.9, 6).map((b) => unit(20.2, 0.4, b, 0.3, 1.7, 0.3, "trimWhite")),
      ...([[11, 44.6, 8, 2.6], [12, 81.6, 8, 4.6], [-0.4, 86, 4.6, 5.4]] as const).flatMap(([x, b, w, d]) => [unit(x, -1.4, b, w, 2, d, "stone"), unit(x, 0.6, b, w - 0.4, 0.4, d - 0.4, "moss"), ...tree(x, b, 0.6, 5)]), ...[42.4, 44, 45.6, 47.2].map((b): Op => ({ k: "ramp", pts: [[-1.8, -b], [1.8, -(b + 1.4)], [1.8, -(b + 1.6)], [-1.8, -(b + 0.2)]], tops: [-0.72, 0.1, 0.1, -0.72], deep: 0.4, tone: "trimWhite" })), ...[45, 47.6].map((b) => unit(15.2, 0.4, b, 1.8, 0.5, 1.8, "blue")), unit(-4.2, -1.8, 65, 0.25, 2.9, 52, "slate"), unit(2.2, -1.8, 91.2, 12, 1.9, 0.25, "slate"), ...[4, 14.2].map((x) => unit(x, -0.3, -1, 6.4, 1, 1.1, "moss")), unit(-3.2, -0.4, 17, 1.2, 1.6, 40, "moss"), unit(-4.4, -0.4, 14, 0.4, 1.1, 48, "stone"), unit(W + 1, -0.3, 11, 1.1, 1, 20, "moss"), ...steps(21.4, 2.2, 8).map((b): Op => ({ k: "tank", x: -3.4, y: -0.5, back: b, r: 0.8, h: 1.7, tone: "moss" })), ...hipped(0, W, 0, D, H, 4.0, TILE, EAVE, 1.0), ...caps(0, W, 0, D, H, 4, 1), ...hipped(wing[0], wing[1], 22.1, 37.9, 4.5, 2, TILE, EAVE, 0.4), ...caps(wing[0], wing[1], 22.1, 37.9, 4.5, 2, 0.4), { k: "ramp", pts: [[4.6, -(D - 0.6)], [20.8, -(D - 0.6)], [20.8, -24.6], [4.6, -24.6]], tops: [4.6, 4.6, 6, 6], deep: 0.3, tone: TILE }, { k: "ramp", pts: [[4.6, -24.6], [20.8, -24.6], [20.8, -27.3], [4.6, -27.3]], tops: [6, 6, 4.5, 4.5], deep: 0.3, tone: TILE }, unit(12.7, 5.9, 24.6, 16.2, 0.2, 0.35, "brown"), { k: "ramp", pts: [[20.4, -(D - 0.4)], [20.5, -(D - 0.4)], [20.5, -24.6], [20.4, -24.6]], tops: [4.5, 4.5, 5.9, 5.9], deep: 1.6, tone: "buff" }, { k: "ramp", pts: [[20.4, -24.6], [20.5, -24.6], [20.5, -27], [20.4, -27]], tops: [5.9, 5.9, 4.5, 4.5], deep: 1.6, tone: "buff" }, unit(4, H + 1, 16.5, 1.7, 4, 1.2, "tan"), unit(14.4, H + 1, 17.4, 1.7, 4, 1.2, "tan"), ...[[4, 16.5], [14.4, 17.4]].map(([x, b]) => unit(x!, H + 5, b!, 2, 0.3, 1.5, "brown")), ...[-1.2, 1.2].map((e) => box(xs[2]! + e, 0, 0.4, 2.9, 0.4, TRIM)), box(xs[2]!, 2.85, 3.2, 0.35, 0.6, TRIM)],
    signs: [], ...walls(k), note: "The map calls it a church; the scan shows a house of three floors with garages. Its use is a guess from where it stands",
  };
}

// ------------------------------------------------------------------------------- the hotel across 20th: two arms, a pool in the elbow, a deep porch
function hampton(): Lot {
  const u: P2 = [79.2, 98.9], front = 39.8, W = 19.7, D = 39.9, B0 = 31.7, B1 = 52.2, X0 = -32.7, X1 = 7.6, H = 15.4, P = 17.9, k = shell("S", u, front), F = steps(1.0, 2.75, 5), WHITE: Tone = "trimWhite";
  /** Columns of windows between tan piers, a deep white band over them that steps down at each pier. */
  const bays = (w: ReturnType<typeof k.front>, a: number, b: number): void => {
    const n = Math.max(1, Math.round((b - a) / 7.1)), every = (b - a) / n;
    for (const p of parts(a, b, n)) { for (const [i, y] of F.entries()) w.win(p, y, 1.8, i === 4 ? 2.2 : 1.5, { ...dark, cols: 2, deep: 0.36, ...(i === 4 && { arch: 0.8, round: true as const }) }); w.op(p, 0.6, 2.2, 13.6, 0.1, "tan"); }
    for (let i = 0; i <= n; i++) { const p = Math.min(b - 0.5, Math.max(a + 0.5, a + i * every)); w.op(p, 0, 1.0, 13.2, 0.18, "latte"); w.op(p, 12.2, 2.6, 1.4, 0.3, WHITE); }
    w.op((a + b) / 2, 13.5, b - a, 1.7, 0.3, WHITE); w.op((a + b) / 2, 15.2, b - a + 0.6, 0.35, 0.55, WHITE); w.op((a + b) / 2, H, b - a + 0.6, P - H, 0.4, WHITE, -0.5); w.op((a + b) / 2, H, b - a - 0.8, P - H - 0.3, -0.5, "steel", -0.62); w.op((a + b) / 2, P - 0.2, b - a + 0.9, 0.3, 0.6, WHITE, -0.6);
  };
  bays(k.right(W), 0, D); bays(k.left(), 0, B0); bays(k.front(B0), X0, 0); bays(k.left(X0), B0, B1); bays(k.back(B1), X0, X1); bays(k.front(), 0, W); // the two walls over the pool are blank under the white band, with one stack of windows on the cut corner between them
  const blank = (w: ReturnType<typeof k.front>, a: number, b: number): void => { w.op((a + b) / 2, 13.2, b - a, 2, 0.3, WHITE); w.op((a + b) / 2, 15.2, b - a + 0.6, 0.35, 0.55, WHITE); w.op((a + b) / 2, H, b - a + 0.6, P - H, 0.4, WHITE, -0.5); w.op((a + b) / 2, P - 0.2, b - a + 0.9, 0.3, 0.6, WHITE, -0.6); };
  blank(k.back(D), X1 + 3.4, W); blank(k.right(X1), D + 3.4, B1);
  const cut = (s: number, t: number, out: number, top: number, deep: number, tone: Tone): Op => { const at = (q: number, o: number): [number, number] => [+(X1 + 3.5 - 3.5 * q + o).toFixed(3), +-(D + 3.5 * q + o).toFixed(3)]; return { k: "ramp", pts: [at(s, 0), at(t, 0), at(t, out), at(s, out)], tops: [top, top, top, top], deep, tone }; };
  for (const [w, a, b] of [[k.back(B1), X0, -11], [k.left(X0), B0, B1], [k.front(B0), X0, 0]] as const) for (const p of parts(a, b, Math.round((b - a) / 7.1))) w.win(p, -1.9, 1.8, 1.5, { ...dark, cols: 2 });
  k.back(B1).door(-8, 1.6, 2.3, "Hampton, garden stairs", -3.45); const lift = k.back(D); lift.door(X1 + 2, 1.6, 2.3, "Hampton, pool side");
  return {
    id: "way/544658959", name: "Hampton", side: "S", u, front, depth: D, height: H, wall: "latte", outline: ring("S", u, front, [[W, 0], [W, D], [X1, D], [X1, B1], [X0, B1], [X0, B0], [0, B0], [0, 0]]), blocks: [{ x: [X0, X1], back: [B0, B1], top: H, wall: "latte" }],
    windows: [], doors: [{ x: W / 2, w: 2.4, h: 2.5, name: "Hampton" }],
    ops: [noRoofKit, ...k.ops, unit(9, -0.3, -1.2, 14, 1, 1.4, "moss"), unit(-34.2, -4.2, 42, 1.4, 1.4, 18, "moss"), unit(W / 2, H, D / 2, W, 0.2, D, "brown"), unit((X0 + X1) / 2, H, (B0 + B1) / 2, X1 - X0, 0.2, B1 - B0, "brown"), // pairs of round vents along a dark walkway, the machine room at the elbow
      ...steps(5.4, 7.5, 5).flatMap((b) => [7.9, 10.6].map((x): Op => ({ k: "tank", x, y: H + 0.2, back: b, r: 0.4, h: 0.55, tone: "trimWhite", dome: 0.3 }))), ...[-28.6, -21.9, -14.3, -6.7, 1.1].flatMap((x) => [39.7, 42.5].map((b): Op => ({ k: "tank", x, y: H + 0.2, back: b, r: 0.4, h: 0.55, tone: "trimWhite", dome: 0.3 }))), ...[-24, -10].map((x) => unit(x, H + 0.2, 41.1, 0.6, 0.05, 12, "slate")), unit(9.2, H + 0.2, 26, 12, 0.05, 0.6, "slate"), unit(9.2, H + 0.2, 17, 0.8, 0.04, 31, "slate"), unit(-14, H + 0.2, 41.1, 34, 0.04, 0.8, "slate"), { k: "ramp", pts: [[3, -33.4], [5, -31.4], [7, -33.4], [5, -35.4]], tops: [H + 1.6, H + 1.6, H + 1.6, H + 1.6], deep: 1.6, tone: "brown" }, unit(-3.8, H + 0.2, 35.6, 1.4, 1.2, 2, "roofTin"), ...[0, 1, 2].flatMap((a) => [0, 1, 2].map((b): Op => ({ k: "tank", x: -1 + a, y: H + 0.2, back: 38.4 + b, r: 0.42, h: 0.8, tone: "roofTin" }))),
      // the porch out toward West End
      unit(9.6, 3.7, -6.9, 13, 1.0, 13.6, WHITE), unit(9.6, 4.7, -6.9, 12, 0.12, 12.6, "slate"), ...[3.8, 15.4].flatMap((x) => [-1.4, -12.6].map((b) => unit(x, -1, b, 0.8, 4.8, 0.8, "tan"))),
      // the pool in the elbow
      unit(17.1, -1.4, 45.6, 19, 3.6, 13.2, "latte"), { k: "tank", x: 13.6, y: 2.22, back: 46.4, r: 3.5, h: 0.12, tone: "sky" }, { k: "tank", x: 20.6, y: 2.22, back: 46.2, r: 3.6, h: 0.12, tone: "sky" }, unit(17.1, 2.22, 47, 6.4, 0.12, 5, "sky"), ...[[26.5, 39.2], [26.5, 45.6], [26.5, 52], [20.6, 52], [14.4, 52], [8, 52]].map(([x, b]) => unit(x!, -1.4, b!, 0.8, 4.9, 0.8, WHITE)), ...[2.7, 3.1].flatMap((y) => [unit(26.5, y, 45.6, 0.08, 0.08, 13, "slate"), unit(17.2, y, 52, 18.6, 0.08, 0.08, "slate")]), ...[9.4, 24.6].map((x): Op => ({ k: "umbrella", x, y: 2.2, back: x > 10 ? 42 : 50.6, r: 1.3, tone: "maroon" })), ...steps(11, 2.4, 6).map((x) => unit(x, 2.2, 51, 0.8, 0.4, 1.8, WHITE)),
      // cut corners over the pool and at the elbow, the sign on its pole, beds between the parking rows
      { k: "ramp", pts: [[X1 - 0.1, -(D - 0.1)], [X1 + 3.5, -(D - 0.1)], [X1 - 0.1, -(D + 3.5)]], tops: [P, P, P], deep: P + 2, tone: "latte" }, cut(-0.1, 1.1, 0.3, P + 0.1, 4.8, WHITE), cut(0.24, 0.76, 0.12, 15.2, 14, "slate"), ...F.map((y) => cut(0.24, 0.76, 0.2, y + 2.6, 0.6, "latte")), ...[-23.3, -20.7].map((x) => unit(x, -0.8, -12.7, 0.45, 7, 0.45, WHITE)), unit(-22, 6, -12.7, 5.4, 3.6, 0.6, WHITE), unit(-22, 6.4, -12.7, 4.8, 2.8, 0.7, "navy"), unit(-2, -0.6, 15, 2.6, 1.3, 27, "moss"), { k: "ramp", pts: [[-26.8, -1], [-25.2, -1], [-25.2, -32], [-26.8, -32]], tops: [-1.2, -1.2, -2.9, -2.9], deep: 1.4, tone: "moss" }, unit(-19, -1.8, -2.7, 13, 1, 1.4, "stone"), ...[[-6.5, 3.3, 0, 5.6], [-5.5, 13, 0, 6.4], [-44, 3, -3.9, 8], [-44, 13, -3.8, 7.4], [-44, 24, -3.8, 8], [-10, -13, 0, 7.6], [-26, -3, -1.6, 7], [-26, 32, -3.6, 6.6], [24, 6, 0.2, 5.4], [23.6, 17, 0.2, 5], [24, 31, 0, 5.4], [-6, 64, -2.8, 8], [-26, 65, -3.6, 8.4], [32, 60, -0.8, 7]].flatMap(([x, b, y, s]) => tree(x!, b!, y!, s!)), unit(21.2, -0.4, 18, 1.2, 1, 34, "moss"), unit(-20, -1.6, 54, 26, 1.2, 1.4, "moss")],
    signs: [letters(9.6, 3.95, 5.4, 0.62, "HAMPTON", "#23406e", { out: 13.75, neon: 0.8 }), { x: 9.6, y: 2.75, w: 4.6, h: 0.42, lines: ["WAFFLES UNTIL TEN, REGRETS UNTIL NOON"], bg: "#23406e", ink: "#f4f1e8", out: 0.16, neon: 0.3 }], ...walls(k),
  };
}

// --------------------------------------------------------------------------- behind the garage: the students' house and the shed that came with it
function studentHouse(): Lot {
  const u: P2 = [20.4, 32], front = -6.5, W = 11.6, D = 11.6, E = 8.4, k = shell("N", u, front), F = [1.3, 5.2], f = k.front(), rear: P2 = [-2.5, 7.4], soft = { ...light, cols: 1 }, YARD = 0.1;
  for (const x of [2.2, 5.8, 9.4]) f.win(x, 5.2, 1.1, 1.9, soft); for (const x of [2.2, 9.4]) f.win(x, 1.3, 1.1, 1.9, soft);
  grid(k.right(W), [2.4, 5.8, 9.2], F, 1.0, 1.9, soft); grid(k.left(), [2.6], F, 1.0, 1.9, soft); grid(k.left(rear[0]), [8, 12, 16], F, 1.0, 1.9, soft); grid(k.right(rear[1]), [14, 17], F, 1.0, 1.9, soft); grid(k.back(18.9), [5.6], F, 1.0, 1.9, soft); grid(k.back(21.4), [-0.8, 2.6], F, 1.0, 1.7, soft); k.back(21.4).door(0.9, 1.0, 2.1, "University Catholic, kitchen door");
  return {
    id: "way/543962488", name: "University Catholic", side: "N", u, front, depth: D, height: E, wall: "red", outline: ring("N", u, front, [[0, 0], [W, 0], [W, D], [rear[1], D], [rear[1], 18.9], [4.3, 18.9], [4.3, 21.4], [rear[0], 21.4], [rear[0], 5.5], [0, 5.5]]),
    blocks: [{ x: rear, back: [5.5, 18.9], top: E, wall: "red" }, { x: [rear[0], 4.3], back: [18.9, 21.4], top: E - 0.6, wall: "red" }], windows: [], doors: [{ x: 5.8, w: 1.3, h: 2.3, name: "University Catholic" }],
    ops: [noRoofKit, ...k.ops, ...hipped(0, W, 0, D, E, 3.4, "sage", "trimWhite", 0.6), ...hipped(rear[0], rear[1], 5.5, 18.9, E, 2.9, "sage", "trimWhite", 0.6), unit(0.9, E - 0.6, 20.3, 7.2, 0.3, 2.8, "sage"), box(W / 2, 0, W, 0.6, 0.08, "stone"), ...([[1.6, 6.4], [10.4, 7.6], [-1.4, 12], [6.4, 15.4], [-1.2, 19.6]] as const).flatMap(([x, b]) => [unit(x, E - 0.6, b, 1.3, 3.8, 0.9, "red"), unit(x, E + 3.2, b, 1.5, 0.25, 1.1, "stone")]),
      // the back gable toward the car park, the yard with its wall, a big tree and chairs round a fire
      { k: "ramp", pts: [[rear[1] - 0.1, -9.4], [rear[1] + 0.7, -9.4], [rear[1] + 0.7, -15], [rear[1] - 0.1, -15]], tops: [E + 0.9, E + 0.1, E + 0.1, E + 0.9], deep: 0.3, tone: "sage" }, ...[[3, 3], [8, 10], [2, 14]].map(([x, b]) => unit(x!, E + 1.4, b!, 0.5, 1, 0.5, "steel")),
      unit(13.2, YARD - 0.6, 20.4, 0.4, 1.7, 17.4, "stone"), unit(10.3, YARD - 0.6, 29, 6, 1.7, 0.4, "stone"), unit(3.4, YARD - 0.5, 25, 8.4, 0.62, 6.4, "brown"), { k: "tank", x: 3.4, y: YARD + 0.1, back: 25, r: 0.6, h: 0.5, tone: "stone" }, ...[[1.6, 25], [5.2, 25], [3.4, 23.2], [3.4, 26.8], [6.6, 23]].map(([x, b]) => unit(x!, YARD + 0.1, b!, 0.8, 0.75, 0.8, "maroon")), unit(7, YARD, 27.4, 2.4, 0.8, 1, "trimWhite"), ...tree(10.2, 20, YARD, 10), ...tree(-5.4, 7, 0, 9),
      { k: "awning", x: 5.8, y: 2.7, w: 5.4, h: 0.6, out: 2.0, tone: "sage" }, box(5.8, 2.5, 5.2, 0.24, 1.8, "trimWhite", -1.6), post(3.5, -1.7, 0, 2.6), post(8.1, -1.7, 0, 2.6)],
    signs: [plate(5.8, 3.4, ["UNIVERSITY CATHOLIC"], 3.4, 0.5)], ...walls(k),
  };
}
const shed = house({ id: "way/544658973", name: "Terrace Place shed", plate: "NOT THE CATHEDRAL", side: "N", u: [18.4, 27.6], w: [35.6, 43.7], eave: 2.9, rise: 1.5, roof: "front", wall: "gray", tone: "slate", door: 0.5, note: "Seen from above only: its walls and the plate are ours" });
// ------------------------------------------------------------- the taco stop on the corner of 21st: white walls, a big white awning over the tables
function corner(): Lot {
  const u: P2 = [-4.9, 9.8], front = 17.9, W = 14.7, D = 12.9, H = 4.4, k = shell("S", u, front), r = k.right(W), l = k.left(), menu = ["CHIPS", "SALSA", "MORE CHIPS", "NAPKINS"];
  grid(l, [3, 6.5, 10], [1.0], 1.8, 1.9, { ...dark, cols: 2 }); for (const p of [1.8, 5]) r.win(p, 0.6, 2.4, 2.8, { ...dark, cols: 3, arch: 1, round: true, deep: 0.12 }); r.op(6.4, 0, D, 0.9, 0.08, "maroon"); r.op(6.4, 3.7, D, 0.25, 0.14, "awningRed"); r.door(8.4, 1.2, 2.2, "Little Rey, side door");
  return {
    id: "way/544053310", name: "Little Rey", side: "S", u, front, depth: D, height: H, wall: "white",
    outline: ring("S", u, front, [[W, 0], [W, 11.4], [19.1, 11.4], [19.1, 22.8], [15, 22.8], [15, 20.2], [10.6, 20.2], [10.6, 17.8], [8.7, 17.8], [8.7, D], [2.9, D], [2.9, 9], [0, 9], [0, 0]]), blocks: [{ x: [4, 15], back: [D, 22], top: 3.6, wall: "brown" }, { x: [4, 11.4], back: [22, 24.4], top: 3.6, wall: "brown" }, { x: [10.6, 19.1], back: [11.4, 20.2], top: 3.4, wall: "brown" }, { x: [15, 19.1], back: [20.2, 22.8], top: 2.4, wall: "wood" }],
    windows: [2.4, 12.3].map((x) => ({ x, y: 0.4, w: 3.6, h: 3.1, ...dark, cols: 3, arch: 1.2, round: true as const, deep: 0.12 })), doors: [{ x: 7.35, w: 1.9, h: 2.4, name: "Little Rey" }],
    ops: [noRoofKit, ...k.ops, unit(7.3, -1.2, -5.4, 23, 1.42, 10.6, "stone"), unit(7.3, -0.6, -10.8, 23.4, 1.5, 0.5, "trimWhite"), unit(7.3, -0.6, -10, 22.4, 1.6, 1, "moss"), ...[-4.3, 18.9].map((x) => unit(x, -0.6, -5.6, 0.5, 1.5, 10.4, "trimWhite")), ...tree(-1.8, -8, 0.1, 4.6), ...tree(16.6, -8, 0.1, 4.6),
      // the brick pen for the bins beside the wing, white stall lines in the car park
      unit(25.6, -0.6, 11.2, 0.3, 2.7, 8, "brown"), ...[7.4, 15].map((b) => unit(23.4, -0.6, b, 4.6, 2.7, 0.3, "brown")), ...[9.4, 13].map((b) => unit(23.6, -0.4, b, 3, 1.8, 2, "green")), { k: "ramp", pts: [[8.3, 33], [34.1, 9.4], [33.8, 9.1], [8, 32.7]], tops: [-0.4, 0.35, 0.35, -0.4], deep: 1.4, tone: "stone" }, // the low wall along the cross street
      ...steps(0, 1, 7).map((q): Op => { const x = 18.4 - q * 0.62, b = -20.6 + q * 1.5; return { k: "ramp", pts: [[x - 1.6, -(b - 1)], [x + 1.6, -(b + 0.6)], [x + 1.6, -(b + 0.76)], [x - 1.6, -(b - 0.84)]], tops: [-0.9 + q * 0.07, -0.86 + q * 0.07, -0.86 + q * 0.07, -0.9 + q * 0.07], deep: 0.2, tone: "trimWhite" }; }), ...steps(0, 1, 5).map((q): Op => ({ k: "ramp", pts: [[19.4 + q * 0.6, 5.4 - q * 1.5], [21.6 + q * 0.2, 3.9 - q * 1.2], [21.6 + q * 0.2, 3.74 - q * 1.2], [19.4 + q * 0.6, 5.24 - q * 1.5]], tops: [-0.34, -0.34, -0.34, -0.34], deep: 0.2, tone: "trimWhite" })),
      ...[[1.4, 14.6], [1.6, 17.8], [1.4, 21]].flatMap(([x, b]): Op[] => [{ k: "tank", x: x!, y: -0.1, back: b!, r: 0.75, h: 0.95, tone: "trimWhite" }, ...[-1.1, 1.1].map((d) => unit(x! + d, -0.4, b!, 0.5, 0.9, 0.5, "awningRed"))]), ...[[6.4, 16], [9.4, 20.6], [13, 21.8]].map(([x, b]) => unit(x!, 3.6, b!, 1.8, 1.1, 1.6, "roofTin")), unit(8, 3.6, 18.6, 7, 0.5, 0.6, "steel"), unit(9.4, 3.6, 21.6, 10, 0.55, 0.6, "steel"), unit(5.4, 3.6, 18.6, 0.6, 0.55, 9, "steel"), unit(12, 3.6, 15, 0.6, 0.5, 4, "steel"), { k: "poly", pts: [[0, H - 0.3], [W, H - 0.3], [W, H + 1.6], [W - 0.9, H + 1.5], [W - 1.9, H + 0.8], [W - 2.8, H + 0.8], [W - 3.6, H + 1.6], [W - 4.8, H + 2.5], [W / 2, H + 2.9], [4.8, H + 2.5], [3.6, H + 1.6], [2.8, H + 0.8], [1.9, H + 0.8], [0.9, H + 1.5], [0, H + 1.6]], out: 0.3, thick: 0.4, tone: "trimWhite" }, { k: "poly", pts: [[0.5, H + 0.35], [W, H + 0.35], [W / 2, H + 1.6]], out: -0.15, thick: D - 0.3, tone: "slate" },
      // the awning over the tables: a white sheet on steel posts
      { k: "awning", x: 7.3, y: 2.75, w: 9.8, h: 1.35, out: 5.6, tone: "trimWhite" }, ...[2.7, 7.3, 11.9].map((x) => post(x, -5.3, -0.6, 3.5, 0.07, "steel")),  ...[3.4, 11.2].flatMap((x) => [-1.6, -4.2].flatMap((b): Op[] => [unit(x, 0.95, b, 1.1, 0.07, 1.1, "plank"), post(x, b, 0.2, 0.76, 0.05, "ink"), ...[-0.95, 0.95].map((e) => unit(x + e, 0.2, b, 0.4, 0.47, 0.4, "awningRed"))])),
      unit(14.8, 3.4, 15.8, 1.2, 1.1, 7.4, "steel"), unit(17, 3.4, 13.4, 2.0, 1.0, 1.6), unit(6, H + 1.2, 9.6, 1.6, 1.2, 1.4)],
    signs: [{ x: 7.35, y: H + 0.3, w: 7.6, h: 1.6, lines: ["LITTLE REY"], bg: "#f4f1ea", ink: "#b3231b", tube: "#ff5b45", out: 0.36, neon: 0.9 }, plate(7.35, 2.55, ["TACOS, PROBABLY"], 2.2, 0.36, "#a5261f")],
    flank: { at: "right", windows: [], ops: [], signs: [{ x: 10.6, y: 1.5, w: 1.8, h: 1.1, lines: menu, bg: "#2b2a28", ink: "#fff6df", out: 0.1, neon: 0.2 }] },
    extra: { windows: k.windows, doors: k.doors }, note: "The map still says Qdoba: Little Rey opened here in April 2025",
  };
}
export const CATHEDRAL: Strip = { id: "CathedralBlock", name: "West End Avenue at the cathedral", frame: lane(59, 262, 336, 9.6), lots: [cathedral(), stAlberts(), fleming(), rectory(), hampton()], replaces: [],
  // the parish lot behind the rectory, the gravel court, the lane along the garage, walks from the avenue to the doors
  ground: [g("parish-lot", "road", 14.7, 43.6, 77.6, 125.6), g("cathedral-lane", "road", -78, 14.4, 73.4, 80.6), g("cathedral-walk", "plaza", -80, 45, 17.4, 23.4), g("rectory-path", "plaza", 30.4, 32.8, 23.4, 34.8), g("st-alberts-path", "plaza", -35.4, -32.8, 23.4, 35.2), g("cathedral-steps", "plaza", -6, 2.4, 23.4, 24.6), g("fleming-path", "plaza", -65.6, -62.6, 23.4, 28),
    g("hampton-lot-north", "road", 100.6, 146, 27, 71), g("hampton-lot-south", "road", 66, 77.6, 27, 93.2), g("hampton-lot-back", "road", 66, 146, 93.2, 107), g("hampton-lot-east", "road", 132.4, 146, 71, 93.2), g("hampton-lot-front", "road", 77.6, 100.6, 27, 38.4)],
  stalls: [{ from: [140.9, 41], to: [140.9, 68], turn: 0, every: 2.7 }, { from: [136.5, 41], to: [136.5, 68], turn: 0, every: 2.7 }],
  cars: [{ from: [40.8, 82], to: [40.8, 118], turn: 0, every: 2.8, skip: [0, 3, 6, 9] }, { from: [17.6, 88], to: [17.6, 118], turn: 0, every: 2.8, skip: [1, 5, 8] }, { from: [29, 86], to: [29, 112], turn: 0, every: 3, skip: [0, 2, 3, 6] },
    { from: [130, 42], to: [130, 69], turn: 0, every: 2.8, skip: [1, 4, 7] }, { from: [122, 42], to: [122, 69], turn: 0, every: 2.8, skip: [2, 5] }, { from: [110, 42], to: [110, 69], turn: 0, every: 2.8, skip: [0, 3, 6] }, { from: [74, 42], to: [74, 74], turn: 0, every: 2.8, skip: [3, 6, 9] }] };
export const TERRACE_NORTH: Strip = { id: "TerraceNorth", name: "Terrace Place, north side", frame: lane(58.5, 310, 220), lots: [studentHouse(), shed], replaces: [] };
export const CORNER_21ST: Strip = { id: "CornerTwentyFirst", name: "21st Avenue at West End", frame: lane(11.3, 172.6, 236.9), lots: [corner()], replaces: [] };
