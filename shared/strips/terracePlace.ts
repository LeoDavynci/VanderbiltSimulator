// South of Terrace Place, between 21st and Broadway: the counseling center, the old red house, the Barbizon and the economists' block with its low
// garage, and the roof of solar panels in the parking lot. Outlines are the map's, looks Google Earth's October 2025 scan, heights the lidar's.
// u runs east north east along Terrace Place, w south toward Broadway.
import { box, type Lot, type Op} from "../broadway/kit";
import { dark, grid, light, parts, ring, unit, walls } from "./belcourtEast";
import { hipped, lane, plate, post, type P2 } from "./campusRoofs";
import { flatRoof, noRoofKit, shell } from "./commonsEdge";
import { steps, tree } from "./kitParts";
import type { Strip } from "./index";

// One long floor of rough red brick, thin windows in pairs down both sides, a brown awning at the far end.
function counseling(): Lot {
  const u: P2 = [-65, -49.3], front = 21.8, W = 15.7, D = 40.3, H = 5.4, k = shell("S", u, front), pairs = parts(1, D - 1, 9).flatMap((p) => [p - 0.75, p + 0.75]), b = k.back(D);
  for (const w of [k.left(), k.right(W)]) { grid(w, pairs, [0.9], 0.75, 3.1, dark); for (const p of parts(1, D - 1, 9)) w.op(p, 0.5, 2.6, 0.3, 0.1, "concrete"); w.op(D / 2, H - 0.35, D + 0.3, 0.45, 0.16, "trimWhite"); }
  b.op(W / 2, H - 0.35, W + 0.3, 0.45, 0.16, "trimWhite"); grid(b, [2.2, 13], [0.9], 1.2, 2.6, dark); b.door(9.6, 1.5, 2.3, "Counseling Center, awning door", -1.7); b.op(9.6, 0.95, 3.4, 0.5, 1.7, "brown");
  return {
    id: "way/544658967", name: "Vanderbilt University Psychological & Counseling Center", side: "S", u, front, depth: D, height: H, wall: "red", cover: 0,
    windows: [2.4, 5, 10.8, 13.4].map((x) => ({ x, y: 0.9, w: 0.95, h: 3.0, ...dark, cols: 1 })), doors: [{ x: W / 2, w: 1.9, h: 2.4, name: "Counseling Center" }],
    ops: [...k.ops,
      // the big car park to the south: planted islands, a bed by the garage, a hedge along it
      ...([[53.8, 14.8, 0.15], [37.4, 33.1, -0.6], [53.8, 51.6, -0.5]] as const).flatMap(([x, b, y]) => [unit(x, y - 0.7, b, 3.8, 1.05, 11, "stone"), unit(x, y + 0.3, b, 3.2, 0.3, 10.4, "brown"), ...tree(x, b - 3, y + 0.4, 4.4), ...tree(x, b + 3, y + 0.4, 3.6)]), unit(25.7, -3, 68, 9, 1, 7.4, "stone"), unit(25.7, -2, 68, 8.4, 0.5, 6.8, "moss"), { k: "ramp", pts: [[21.5, -1], [22.5, -1], [22.5, -60], [21.5, -60]], tops: [1.1, 1.1, -1.1, -1.1], deep: 1.8, tone: "moss" }, box(W / 2, H - 0.35, W + 0.3, 0.45, 0.16, "trimWhite"), box(W / 2, 2.75, 5.2, 0.22, 2.0, "brown"), ...[-2.3, 2.3].map((d) => post(W / 2 + d, -1.8, -0.4, 3.2, 0.1, "brown")), ...[-4.6, 4.6].map((d) => unit(W / 2 + d, -0.3, -1.2, 2.6, 0.9, 1.6, "brown")),
      // the deck at the corner with its steps and rail
      unit(-2.7, -0.9, -0.4, 4.8, 1.25, 7.6, "deckWood"), ...[0.6, 1, 1.4].flatMap((y) => [unit(-5, 0.3 + y - 0.6, -0.4, 0.1, 0.08, 7.6, "ink"), unit(-2.7, 0.3 + y - 0.6, 3.3, 4.8, 0.08, 0.1, "ink")]), ...[0, 1, 2].map((q) => unit(-2.7, -0.7, -4.5 - q * 0.4, 2, 0.8 - q * 0.25, 0.4, "deckWood")), ...tree(4, D + 5, -1, 5)],
    signs: [plate(W / 2, 3.2, ["COUNSELING CENTER", "come in, it is fine"], 3.8, 0.8, "#4b3427")], ...walls(k),
  };
}
// Red brick over a pale stone base, white eaves, a gray hip and one very proud white dormer over the door.
function redHouse(): Lot {
  const u: P2 = [2.5, 16.6], front = 26.2, W = 14.1, D = 13.4, E = 8.2, k = shell("S", u, front), F = [1.5, 5.3], f = k.front(), m = 9.6, soft = { ...light, frame: "white" as const, trim: 0.14 };
  for (const x of [2.2, 5.4]) grid(f, [x], F, 1.15, 2.0, soft); grid(f, [m, 12.4], [5.3], 1.15, 2.0, soft); grid(k.left(), [2.4, 5.4, 8.2, 11.2], F, 1.1, 2.0, soft); grid(k.right(W), [2.4, 6, 9.6], F, 1.1, 2.0, soft); grid(k.right(13.9), [14.4], F, 0.9, 1.8, soft); grid(k.back(17), [6.7], F, 1.1, 1.8, soft); grid(k.back(D), [2.4], F, 1.1, 1.8, soft);
  k.back(15.4).door(11.4, 1.0, 2.1, "Terrace Place house, yard door", -1.75);
  for (const w of [k.left(), k.right(W)]) { w.op(D / 2, 0, D, 0.9, 0.12, "stone"); w.op(D / 2, E - 0.4, D + 0.3, 0.4, 0.3, "trimWhite"); }
  return {
    id: "way/544658968", name: "Terrace Place house", side: "S", u, front, depth: D, height: E, wall: "red",
    outline: ring("S", u, front, [[W, 0], [W, D], [13.9, D], [13.9, 15.4], [8.9, 15.4], [8.9, 17], [4.6, 17], [4.6, D], [0, D], [0, 0]]), blocks: [{ x: [8.9, 13.9], back: [D, 15.4], top: E - 0.6, wall: "red" }, { x: [4.6, 8.9], back: [D, 17], top: E - 0.6, wall: "red" }],
    windows: [], doors: [{ x: m, w: 1.3, h: 2.4, name: "Terrace Place house" }],
    ops: [noRoofKit, ...k.ops, box(W / 2, 0, W, 0.9, 0.12, "stone"), box(W / 2, E - 0.4, W + 0.3, 0.4, 0.3, "trimWhite"), ...hipped(0, W, 0, D, E, 4.4, "steel", "trimWhite", 0.7), { k: "gable", x: 4.4, y: E, w: 6.2, h: 5, depth: 6.5, back: -0.35, tone: "steel" }, { k: "poly", pts: [[1.3, E], [7.5, E], [4.4, E + 5]], out: 0.45, thick: 0.12, tone: "trimWhite" }, { k: "poly", pts: [[2.6, E + 0.6], [6.2, E + 0.6], [4.4, E + 3.6]], out: 0.5, thick: 0.1, tone: "red" }, box(4.4, E + 0.9, 0.9, 1.3, 0.56, "ink"), ...[3.4, 10.8].map((x) => unit(x, E + 1, 8.4, 1, 5.6, 0.8, "red")), unit(9.3, E - 0.6, 15.2, 9.5, 0.25, 3.9, "trimWhite"),
      // the dormer: a stepped white gable with a round top
      unit(m, E + 0.1, 1.6, 2.6, 2.6, 2.4, "trimWhite"), { k: "poly", pts: [[m - 1.7, E + 0.2], [m + 1.7, E + 0.2], [m + 1.7, E + 1.5], [m + 0.95, E + 1.9], [m + 0.95, E + 2.8], [m + 0.5, E + 3.5], [m - 0.5, E + 3.5], [m - 0.95, E + 2.8], [m - 0.95, E + 1.9], [m - 1.7, E + 1.5]], out: 0.1, thick: 0.4, tone: "trimWhite" }, box(m, E + 0.8, 0.9, 1.3, 0.14, "ink"),
      { k: "awning", x: 9.9, y: 2.75, w: 7.6, h: 0.7, out: 2.4, tone: "steel" }, box(9.9, 2.52, 7.4, 0.25, 2.2, "trimWhite", -2.0), ...[6.4, 8.3, 11, 13.4].map((x) => post(x, -2.1, -0.5, 3.1)), unit(9.9, -1.0, -1.2, 7.6, 1.05, 2.4, "stone"),
      // the walled yard behind with its brown floor, and the stepped garden at the street
      { k: "ramp", pts: [[0, -19.8], [14, -19.8], [14, -39.2], [0, -39.2]], tops: [-1.95, -1.4, -3.1, -3.6], deep: 2, tone: "rust" }, ...([[0, 19.8, 14, 19.8, -2.2, -1.4], [14, 19.8, 14, 39.2, -1.5, -3.3], [0, 39.2, 14, 39.2, -3.9, -3.3], [0, 19.8, 0, 39.2, -2.4, -3.9]] as const).map(([a, b, c, d, y, z]): Op => { const [e, g] = b === d ? [0, 0.3] : [0.3, 0]; return { k: "ramp", pts: [[a, -b], [c, -d], [c + e, -(d + g)], [a + e, -(b + g)]], tops: [y + 1.9, z + 1.9, z + 1.9, y + 1.9], deep: 2.4, tone: "umber" }; }), ...[[4, 24, 2], [9, 33, 1.4], [10.6, 26, 1.1]].map(([x, b, w]) => unit(x!, -2.9, b!, w!, 1.2, 1.2, "yellow")),
      ...[0, 1, 2].flatMap((q) => [unit(4.6, -1.7 + q * 0.35, -9 + q * 2.4, 8, 0.8, 0.35, "stone"), unit(4.6, -1.75 + q * 0.35, -7.8 + q * 2.4, 7.6, 0.6, 2, q % 2 ? "brown" : "moss")]), ...[0, 1, 2, 3, 4].map((q) => unit(9.9, -1.4 + q * 0.16, -7.4 + q * 1, 2.2, 0.42, 1, "concrete")), ...[0.4, 8.6].map((x) => unit(x, -1.6, -5.6, 0.3, 1.6, 7, "stone"))],
    signs: [plate(m, 3.55, ["MIND THE GAP YEAR"], 2.6, 0.4)], ...walls(k), note: "No tenant found: the plate is ours",
  };
}
// The Barbizon: five floors of white panels end on to Broadway, a band at each floor, an air conditioner under every window.
function barbizon(): Lot {
  const u: P2 = [3.6, 16.6], front = 71, W = 13, D = 46.4, H = 15.2, k = shell("S", u, front), F = steps(1.1, 2.95, 5), b = k.back(D), cols = parts(1.2, D - 1.2, 9);
  for (const [w, len, xs, wide] of [[k.left(), D, cols, 2.5], [k.right(W), D, cols, 2.5], [k.front(), W, [2.6, 10.4], 1.2], [b, W, [2.4, 5.1, 7.9, 10.6], 1.0]] as const) {
    for (const [i, y] of F.entries()) for (const x of xs) { if ((w === b || w === k.front()) && i === 0 && Math.abs(x - 6.5) < 2) continue; w.win(x, y, wide, 1.35, { ...dark, cols: len === D ? 3 : 2, trim: 0.1, frame: "iron" }); if (len === D) { w.op(x + 0.6, y - 0.42, 0.8, 0.4, 0.24, "slate"); w.op(x - 1.9, y - 0.1, 0.5, 1.6, 0.04, "concrete"); } }
    for (const y of F.slice(1)) w.op(len / 2, y - 0.75, len, 0.2, 0.08, "concrete"); w.op(len / 2, H - 0.3, len + 0.3, 0.55, 0.2, "trimWhite"); w.op(len / 2, 0, len, 0.5, 0.06, "concrete");
  }
  k.left().door(D - 3.2, 1.6, 2.3, "Barbizon Apartments", -0.9); k.left().op(D - 3.2, 1.7, 3.4, 0.25, 1.8, "brown");
  return {
    id: "way/544658974", name: "Barbizon Apartments", side: "S", u, front, depth: D, height: H, wall: "white", outline: ring("S", u, front, [[W, 0], [W, D], [0, D], [0, 0]]), windows: [], doors: [{ x: 6.5, w: 1.4, h: 2.3, name: "Barbizon Apartments, garden door" }],
    ops: [noRoofKit, ...k.ops, unit(6, -0.6, 49.4, 12, 4.1, 5.4, "trimWhite"), unit(W / 2, H, D / 2, W, 0.2, D, "brown"), ...flatRoof(0, W, 0, D, H, "trimWhite", "fblr", 0.45, "brown").slice(1), unit(6.5, H, D - 5, 3.4, 1.5, 3.0, "brown"), ...[8, 17, 26, 34].map((q, i) => unit(4 + (i % 3) * 2.4, H + 0.2, q, 0.9, 0.7, 0.9)), box(6.5, 2.6, 2.6, 0.2, 1.1, "brown")],
    signs: [], flank: { at: "left", windows: [], ops: k.side, signs: [{ x: D - 9, y: 11.6, w: 6.4, h: 2.2, lines: ["BARBIZON", "APARTMENTS"], bg: "#2f3338", ink: "#f4f1e8", out: 0.2, neon: 0.7 }] }, extra: { windows: k.windows, doors: k.doors },
    note: "The end by Broadway is cut at an angle on the map and straight here",
  };
}
// 2014 Broadway: a brown roof with skylights, gray slabs with dark slots to the east, brick and tan boards to the garage and the street.
function economists(): Lot {
  const u: P2 = [-43.7, -17], front = 75.7, W = 26.7, D = 53.2, B = 55.7, H = 11.8, k = shell("S", u, front), east = k.left(), west = k.right(W), b = k.back(D), end = k.back(B);
  const piers = steps(4, 6.6, 7); for (const p of piers) { east.op(p + 1.15, 0.8, 0.9, 9.9, 0.1, "ink"); east.op(p + 3.6, 1.4, 1.4, 1.5, 0.1, "ink"); }
  east.op(D / 2, 0, D, H, 0.05, "concrete"); east.op(D / 2, H - 0.7, D + 0.2, 0.7, 0.3, "concrete");
  west.op(27, 5.4, 26, 5.4, 0.18, "wood"); west.op(27, 0, 26, 4.6, 0.1, "ink"); west.op(7.5, 4, 13, 7.4, 0.12, "tan"); west.op(24, 5.4, 5, 5.4, 0.24, "umber"); west.op(10, 4.7, 16.5, 0.35, 2.2, "trimCream"); grid(west, parts(15, 39, 5), [2.7], 3.4, 1.7, { ...dark, cols: 3 }); west.op(9, 6.6, 9, 0.3, 1.9, "trimCream"); west.op(30, 4.8, 5, 0.25, 1.5, "trimWhite"); grid(west, [44, 48, 52], [1.2, 6.2], 1.2, 1.8, dark);
  grid(b, [2.6, 6.2, 9.8], [1.1], 2.4, 1.3, { ...dark, cols: 3 }); b.win(6.6, 5.4, 7.6, 2.6, { ...dark, cols: 5 }); b.op(6.6, 8.3, 9.4, 3.0, 0.18, "wood");
  grid(end, [15.6, 18.4, 21.2, 24], [1.1], 1.8, 1.3, { ...dark, cols: 2 }); end.win(20.2, 5.0, 8.4, 2.6, { ...dark, cols: 6 }); end.op(20.2, 7.9, 10, 3.2, 0.2, "wood"); end.op(20.2, 4.2, 11, 0.5, 0.9, "brown");
  b.door(12.4, 1.8, 2.4, "American Economic Association", 0.35); b.op(12.2, 2.75, 2.8, 0.25, 1.6, "ink");
  return {
    id: "way/544658975", name: "American Economic Association", side: "S", u, front, depth: D, height: H, wall: "red", outline: ring("S", u, front, [[W, 0], [W, B], [13.7, B], [13.7, D], [0, D], [0, 0]]), blocks: [{ x: [13.7, W], back: [D, B], top: H, wall: "red" }],
    windows: [5, 21].map((x) => ({ x, y: 1.0, w: 1.4, h: 1.8, ...dark, cols: 1 })), doors: [{ x: 13.3, w: 1.6, h: 2.3, name: "American Economic Association, back door" }],
    ops: [noRoofKit, ...k.ops, ...piers.flatMap((p) => [unit(-0.35, -1, p, 0.9, 12.4, 1.3, "trimCream"), unit(-0.4, 11.4, p, 1.1, 0.3, 1.6, "white")]), box(W / 2, 0, W, H, 0.04, "tan"), unit(W / 2, H, D / 2, W, 0.2, D, "brown"), unit(20.2, H, 54.4, 13, 0.2, 2.5, "brown"), box(W / 2, H - 0.3, W + 0.2, 0.5, 0.14, "brown"), ...[22, 27, 32, 37].flatMap((q) => [14.6, 18.6].map((x): Op => ({ k: "gable", x, y: H + 0.2, back: q, w: 2.2, h: 0.8, depth: 2.2, tone: "trimWhite" }))), unit(9, H + 0.2, 10, 5, 2.8, 5, "slate"), ...[7.6, 10.4].flatMap((x) => [13.4, 16.6].map((b) => unit(x, H, b, 0.3, 6.2, 0.3, "steel"))), ...[1.5, 3, 4.5, 6].flatMap((y) => [unit(9, H + y, 13.4, 3, 0.2, 0.2, "steel"), unit(9, H + y, 16.6, 3, 0.2, 0.2, "steel"), unit(7.6, H + y, 15, 0.2, 0.2, 3.2, "steel"), unit(10.4, H + y, 15, 0.2, 0.2, 3.2, "steel")]), unit(12, H + 0.2, 33, 1.8, 1.2, 1.8), unit(11, H + 0.2, 27, 1.8, 1.2, 1.8), box(13.3, 2.6, 3, 0.2, 1.1, "ink"),
      // toward Broadway: a brick court in low walls with steps, and the long raised way up to the door with its rails
      unit(8, -0.5, 60.6, 15, 0.85, 7, "umber"), ...([[8, 64.2, 15.4, 0.4], [0.4, 60.6, 0.4, 7]] as const).map(([x, b, w, d]) => unit(x, -0.4, b, w, 1.75, d, "stone")), ...[0, 1, 2].map((q) => unit(15.9 + q * 0.4, -0.3, 60.6, 0.4, 0.65 - q * 0.2, 4, "concrete")), ...[2.6, 5.4].map((x) => unit(x, 0.3, 62.6, 2, 0.8, 1.6, "moss")), ...tree(4, 60, 0.3, 6), ...tree(-5, 48, -0.4, 9), ...tree(-6, 40, -0.3, 7),
      { k: "ramp", pts: [[13, -57.2], [44, -59.4], [44, -61.8], [13, -59.6]], tops: [2.6, 0.5, 0.5, 2.6], deep: 0.5, tone: "concrete" }, ...[[57.2, 59.4], [59.5, 61.7]].flatMap(([a, b]): Op[] => [0.45, 0.8, 1.15].map((h): Op => ({ k: "ramp", pts: [[13, -a!], [44, -b!], [44, -(b! + 0.1)], [13, -(a! + 0.1)]], tops: [2.6 + h, 0.5 + h, 0.5 + h, 2.6 + h], deep: 0.08, tone: "ink" }))), ...[14, 20, 26, 32, 38].map((x) => unit(x, -0.4, 58.4 + (x - 13) * 0.071, 0.5, 2.8 - (x - 13) * 0.068, 1.8, "concrete"))],
    signs: [], ...walls(k), note: "The front door is on the Broadway end; its place there is a guess, the overpass wall hides it",
  };
}
// The low garage beside it: brick piers, dark slots, a sand colored roof you could mistake for a beach.
function centerGarage(): Lot {
  const u: P2 = [-66.1, -47], front = 70.7, W = 19.1, D = 64.8, H = 3.3, k = shell("S", u, front), slots = (w: ReturnType<typeof k.front>, a: number, b: number, n: number, y = 1.15): void => { for (const p of parts(a, b, n)) { w.op(p, y, (b - a) / n - 0.7, 1.2, 0.03, "ink"); w.op(p, y + 1.2, (b - a) / n - 0.7, 0.14, 0.12, "concrete"); } };
  slots(k.right(W), 1, D - 1, 9); slots(k.back(D), 5, W - 1, 2); slots(k.right(W), 36, D - 1, 4, -1.7); slots(k.back(D), 5, W - 1, 2, -1.9); for (const w of [k.left(), k.right(W)]) w.op(D / 2, H - 0.3, D + 0.2, 0.5, 0.18, "trimCream"); k.back(D).op(W / 2, H - 0.3, W + 0.2, 0.5, 0.18, "trimCream"); k.back(D).door(2.4, 1.2, 2.2, "Center Garage, Broadway end", -3.0);
  return {
    id: "way/723536872", name: "Center Garage", side: "S", u, front, depth: D, height: H, wall: "cream", outline: ring("S", u, front, [[W, 0], [W, D], [0, D], [0, 0]]), windows: [{ x: 4.1, y: 1.1, w: 0.9, h: 1.0, ...dark, cols: 1 }], doors: [{ x: 2.4, w: 1.4, h: 2.2, name: "Center Garage" }],
    ops: [noRoofKit, ...k.ops, unit(W / 2, H, D / 2, W, 0.16, D, "trimCream"), box(W / 2, H - 0.3, W + 0.2, 0.5, 0.18, "trimCream"), ...[7.6, 14.2].flatMap((x) => [box(x, 0, 5.2, 2.6, 0.04, "ink"), box(x, 2.6, 5.4, 0.3, 0.16, "yellow")]), ...([[5, 14], [13, 30], [6, 52]] as const).map(([x, b]) => unit(x, H + 0.16, b, 2.6, 0.02, 1.7, "tan"))],
    signs: [plate(7.6, 2.62, ["CLEARANCE: OPTIMISTIC"], 3.2, 0.26, "#e8b93f", "#1c1c1e")], ...walls(k),
  };
}
// The solar roof over four parking places: posts and panels stand free, what counts as the building is the inverter hut under its corner.
function solarRoof(): Lot {
  const u: P2 = [-77.4, -75.2], front = 118.2, W = 2.2, D = 1.6, k = shell("S", u, front), X: P2 = [-0.4, 14.2], Z: P2 = [-0.9, 10.3];
  k.left().win(0.8, 1.2, 0.8, 0.6, dark); k.right(W).win(0.8, 1.2, 0.8, 0.6, dark);
  return {
    id: "way/771275339", name: "Solar parking roof", side: "S", u, front, depth: D, height: 2.4, wall: "slate", windows: [], doors: [{ x: 1.1, w: 0.9, h: 2.0, name: "Solar parking roof" }],
    outline: ring("S", u, front, [[W, 0], [W, D], [0, D], [0, 0]]), ops: [noRoofKit, ...k.ops, { k: "ramp", pts: [[X[0], -Z[0]], [X[1], -Z[0]], [X[1], -Z[1]], [X[0], -Z[1]]], tops: [7, 7, 5.3, 5.3], deep: 0.25, tone: "slate" } satisfies Op, ...parts(X[0], X[1], 9).slice(1).map((x): Op => ({ k: "ramp", pts: [[x - 0.85, -Z[0]], [x - 0.75, -Z[0]], [x - 0.75, -Z[1]], [x - 0.85, -Z[1]]], tops: [7.05, 7.05, 5.35, 5.35], deep: 0.1, tone: "trimWhite" })), ...[3.6, 10.2].map((x) => unit(x, -0.6, 5, 0.45, 6.6, 0.45, "steel"))],
    signs: [{ x: 1.1, y: 2.06, w: 1.5, h: 0.28, lines: ["SUN GOES IN HERE"], bg: "#e8b93f", ink: "#1c1c1e", out: 0.1, neon: 0.2 }], ...walls(k), note: "Four car roof on two posts; the hut under it is ours, a building needs a door",
  };
}
export const TERRACE_SOUTH: Strip = {
  id: "TerraceSouth", name: "Terrace Place, south side", frame: lane(58.5, 310, 220), lots: [counseling(), redHouse(), barbizon(), economists(), centerGarage(), solarRoof()], replaces: [],
  ground: [{ id: "middle-lot", kind: "road", ring: [[-45, 16], [1.6, 16], [1.6, 67], [-45, 67]] }, { id: "east-lot", kind: "road", ring: [[18, 18], [54, 18], [54, 66], [18, 66]] }, { id: "barbizon-lot", kind: "road", ring: [[17.4, 70], [63.6, 70], [63.6, 113], [17.4, 119]] }, { id: "south-lot", kind: "road", ring: [[-117, 18.4], [-72, 18.4], [-72, 145], [-117, 145]] }, { id: "center-walk", kind: "plaza", ring: [[-17, 72], [-13.4, 72], [-13.4, 121], [-17, 121]] }, { id: "center-lot", kind: "road", ring: [[-13.4, 72], [3.4, 72], [3.4, 121], [-13.4, 121]] }],
  cars: [{ from: [-87.6, 126], to: [-79, 126], every: 2.8, turn: 90 },
    // the slanting rows of the middle car park and the ones east of the red house and the Barbizon
    ...([[-10.4, 18, 63, 30, 2], [-15.6, 18, 63, -30, 5], [-25.4, 18, 64, 30, 1], [-30.6, 18, 64, -30, 4], [-39.8, 37, 63, 30, 3], [37.6, 27, 55, 30, 2], [32.6, 27, 55, -30, 6], [49.4, 27, 55, 30, 0], [21.6, 21, 62, 30, 4], [48.2, 74, 101, 0, 3], [41.9, 84, 101, 0, 1], [26.8, 78, 114, 0, 2]] as const).map(([U, a, b, turn, k]) => ({ from: [U, a] as const, to: [U, b] as const, turn, every: 3, skip: Array.from({ length: 17 }, (_, i) => i).filter((i) => (i * 5 + k) % (U > 0 ? 2 : 4) === 0) })), { from: [-10, 75], to: [-10, 118], every: 2.8, turn: 0, skip: [1, 4, 6, 9, 12] },
    ...([[33.7, -99.5, -86, 1], [39.3, -99.5, -86, 0], [52, -104, -91, 2], [57.3, -104, -91, 1], [70.3, -99.5, -86, 0], [75.8, -99.5, -86, 2], [90.7, -114, -81, 1], [96, -114, -81, 0], [108, -114, -84, 2], [120.3, -114, -88, 1], [125.7, -114, -88, 0], [137.7, -114, -84, 2]] as const).map(([w, a, b, k]) => ({ from: [a, w] as const, to: [b, w] as const, turn: 90, every: 2.8, skip: Array.from({ length: 12 }, (_, i) => i).filter((i) => (i * 7 + k) % 4 === 0) })),
    // along the hedge and along 21st
    { from: [-75.4, 24], to: [-75.4, 66], every: 2.8, turn: 0, skip: [2, 6, 7, 11] }, { from: [-114.6, 36], to: [-114.6, 78], every: 2.8, turn: 0, skip: [1, 5, 9, 10, 13] }],
  stalls: [{ from: [-102, 23.8], to: [-82, 23.8], turn: 90, every: 0.9 }, { from: [-114, 120.2], to: [-92, 120.2], turn: 90, every: 2.8 }, { from: [-114, 125.6], to: [-92, 125.6], turn: 90, every: 2.8 }],
};
