// North and west of campus, the small places between the streets already built: two brick houses on 24th, a clapboard office on Brandau Place, a
// stucco house on 23rd, the huts behind the hotels and the garage of 2525 West End. Outlines are the map's, looks Google Earth's October 2025 scan.
import { box, type Lot, type Op, type Tone } from "../broadway/kit";
import { dark, grid, light, parts, ring, skin, unit, walls } from "./belcourtEast";
import { hipped, lane, plate, post, slots, type P2 } from "./campusRoofs";
import { house, noRoofKit, shell } from "./commonsEdge";
import { pitched, tree } from "./kitParts";
import type { Strip } from "./index";

// ------------------------------------------------------------------------------------------ 24th Avenue North: u runs north north west, w toward 24th
const tall = house({ plainGables: true, id: "way/662269001", name: "24th Avenue brick house", plate: "NO SOLICITING, NO FINALS", side: "N", u: [-21.5, -7.8], w: [19.2, 30.8], eave: 6.6, rise: 3.6, roof: "side", wall: "red", tone: "tar", porch: "slate", door: 0.4, chimney: 0.88, rear: { x: [0, 4.6], depth: 2.1, top: 5.8 },
  more: [unit(0.9, 6.2, 4.6, 0.9, 4.6, 0.8, "orange"), unit(0.9, 10.8, 4.6, 1.1, 0.16, 1.0, "concrete"),
    // panels on the front slope, a gable across each side of the roof, dormers behind
    { k: "ramp", pts: [[2.8, -0.5], [7.4, -0.5], [7.4, -3.9], [2.8, -3.9]], tops: [7.6, 7.6, 9.93, 9.93], deep: 0.14, tone: "navy" }, ...[3.95, 5.1, 6.25].map((x): Op => ({ k: "ramp", pts: [[x - 0.04, -0.5], [x + 0.04, -0.5], [x + 0.04, -3.9], [x - 0.04, -3.9]], tops: [7.64, 7.64, 9.97, 9.97], deep: 0.1, tone: "trimWhite" })),
    { k: "gable", x: 10.6, y: 6.6, w: 4.8, h: 3.1, depth: 4.6, back: -0.4, tone: "tar" }, ...[1.2, 3.4].flatMap((x) => [0.9, 3.7].flatMap((y) => [unit(x, y, 11.52, 1.1, 1.6, 0.1, "trimWhite"), unit(x, y + 0.12, 11.55, 0.84, 1.36, 0.1, "ink")])), { k: "poly", pts: [[8.5, 6.6], [12.7, 6.6], [10.6, 9.3]], out: 0.45, thick: 0.1, tone: "red" }, box(10.6, 7.1, 0.8, 1.1, 0.5, "trimWhite"), ...[5.6, 10.4].flatMap((x) => [unit(x, 7.3, 7.3, 1.7, 1.75, 2, "slate"), unit(x, 7.75, 8.33, 1, 1, 0.1, "trimWhite"), unit(x, 9.05, 7.3, 2, 0.15, 2.3, "tar")])], note: "Its street front is behind trees in the scan; the plate is ours" });
const low = house({ id: "way/662268971", name: "24th Avenue cottage", plate: "THE QUIET ONE", side: "N", u: [-3.9, 7.9], w: [15.6, 32.4], eave: 3.3, rise: 3.0, roof: "hip", wall: "red", tone: "tar", porch: "slate", door: 0.35, chimney: 0.1,
  more: [unit(-1.4, -0.4, 13.5, 0.12, 2.3, 7.4, "deckWood"), unit(-1.4, 2.5, 6.6, 2.6, 0.08, 4.6, "trimCream"), ...[4.6, 8.6].map((b) => unit(-2.5, 0, b, 0.1, 2.5, 0.1, "steel"))], note: "The shade cloth and the fence between the two houses are in the scan; the plate is ours" });
// The barbecue's pavilion by Elliston: eight sides of glass over a low wooden wall, under a pointed green and white roof.
function pavilion(): Lot {
  const u: P2 = [-81.7, -75.7], front = 49.4, W = 6, c = 1.76, H = 3, k = shell("N", u, -front), ringPts: P2[] = [[c, 0], [W - c, 0], [W, c], [W, W - c], [W - c, W], [c, W], [0, W - c], [0, c]];
  for (const w of [k.left(), k.right(W), k.back(W)]) { w.win(3, 1.05, 2.1, 1.7, { ...dark, cols: 2 }); w.op(3, 0, 2.5, 0.95, 0.08, "wood"); w.op(3, 0.95, 2.5, 0.1, 0.14, "plank"); }
  const cone = (y: number, r: number, h: number, top: number, tone: Tone): Op => ({ k: "tank", x: 3, y, back: 3, r, h, tone, top });
  return {
    id: "way/662268975", name: "Patio pavilion on Elliston", side: "N", u, front, depth: W, height: H, wall: "glass", outline: ring("N", u, -front, ringPts), windows: [{ x: 2.2, y: 1.05, w: 0.7, h: 1.7, ...dark, cols: 1 }], doors: [{ x: 3.4, w: 1.1, h: 2.2, name: "Patio pavilion on Elliston" }],
    ops: [noRoofKit, ...k.ops, ...ringPts.map(([x, b]) => post(x, b, -0.5, H + 0.5, 0.12, "green")), cone(H, 3.75, 0.25, 3.75, "trimWhite"), cone(H + 0.25, 3.7, 0.55, 2.6, "green"), cone(H + 0.8, 2.6, 0.45, 1.6, "trimWhite"), cone(H + 1.25, 1.6, 0.6, 0.08, "green"), ...[[-2, 7], [8, 7]].flatMap(([x, b]) => [unit(x!, 0.75, b!, 0.7, 0.06, 0.7, "plank"), post(x!, b!, 0, 0.76, 0.05, "ink")])],
    signs: [], ...walls(k), note: "Its glass and door are a guess, the scan shows the roof best",
  };
}

// ------------------------------------------------------------------------------------------------ 23rd Avenue North: u runs north north west, w across
function stucco(): Lot {
  const u: P2 = [73.3, 90], front = 22.8, W = 16.7, D = 12.5, E = 6.8, m = W / 2, k = shell("S", u, front), f = k.front(), many = { ...light, cols: 4, panes: "grid" as const, frame: "white" as const };
  for (const x of [2.4, W - 2.4]) { f.win(x, 0.8, 2.5, 2.1, many); f.op(x, 3.0, 3.1, 0.25, 0.3, "trimWhite"); f.win(x - 0.65, 4.4, 1.0, 1.5, light); f.win(x + 0.65, 4.4, 1.0, 1.5, light); }
  f.win(m, 4.4, 2.4, 1.5, { ...light, cols: 3 }); for (const w of [k.left(), k.right(W)]) { w.win(2, 0.8, 2.2, 2.1, many); grid(w, [6.2, 10], [0.9, 4.4], 1.0, 1.5, light); w.win(2, 4.4, 1.6, 1.5, { ...light, cols: 2 }); w.op(D / 2, E - 0.3, D, 0.3, 0.12, "trimWhite"); }
  grid(k.back(D), [2.4, 14.4], [0.9, 4.4], 1.0, 1.5, light); { const r = k.back(16.5); r.win(8.7, 6.2, 4.4, 1.5, { ...light, cols: 4 }); grid(r, [7.2, 10.6], [3.1], 1.0, 1.5, light); grid(r, [6.8, 10.6], [0.6], 1.0, 1.3, light); r.op(8.9, 2.8, 1, 2.1, 0.08, "plank"); } f.op(m, E - 0.3, W, 0.3, 0.12, "trimWhite");
  const dormer = (x: number, b: number): Op[] => [unit(x, E + 0.8, b + 1.3, 1.5, 1.9, 2.6, "white"), { k: "poly", pts: [[x - 0.95, E + 2.7], [x + 0.95, E + 2.7], [x, E + 3.7]], out: 0.25 - b, thick: 3.4, tone: "wood" }, box(x, E + 1.15, 1.0, 1.3, 0.05 - b, "trimWhite", b), box(x, E + 1.27, 0.8, 1.06, 0.1 - b, "ink", b)];
  return {
    id: "way/770791896", name: "23rd Avenue stucco house", side: "S", u, front, depth: D, height: E, wall: "white", outline: ring("S", u, front, [[W, 0], [W, D], [0, D], [0, 0]]), blocks: [{ x: [5.7, 11.7], back: [D, 16.5], top: 8.1, wall: "white" }], windows: [], doors: [{ x: m, w: 1.5, h: 2.3, name: "23rd Avenue stucco house" }],
    ops: [noRoofKit, ...[[-4, -6, 9], [-8, 2, 10], [-5, 12, 6], [21, -5, 5]].flatMap(([x, b, s]) => tree(x!, b!, -0.1, s!)), ...k.ops, ...hipped(0, W, 0, D, E, 4.0, "wood", "trimWhite", 0.8), ...dormer(5.4, 1.4), ...dormer(11.3, 1.4), ...pitched(5.7, 11.7, 8.1, 3.1, 9, 16.5, "wood", "white", 0.45), ...[3.2, W - 3.2].flatMap((x): Op[] => [unit(x, E + 0.8, 9.4, 2.4, 1.8, 2.2, "white"), unit(x, E + 1.2, 9.4, 2.5, 1, 1.5, "ink"), unit(x, E + 1.2, 9.4, 2.6, 1, 0.14, "trimWhite"), { k: "gable", x, y: E + 2.6, w: 2.9, h: 1.1, depth: 2.8, back: 8, tone: "wood" }]),
      // behind: the stair up to the back door over the way down to the cellar, a pale parking pad; the walk and fence on the low side
      { k: "ramp", pts: [[9.9, -16.6], [15, -16.6], [15, -17.8], [9.9, -17.8]], tops: [2.75, 0.1, 0.1, 2.75], deep: 0.35, tone: "concrete" }, { k: "ramp", pts: [[9.9, -17.75], [15, -17.75], [15, -17.85], [9.9, -17.85]], tops: [3.75, 1.1, 1.1, 3.75], deep: 0.1, tone: "steel" }, unit(8.9, 2.5, 17.2, 2.2, 0.25, 1.3, "concrete"), unit(8.9, 3.65, 17.8, 2.2, 0.1, 0.1, "steel"), ...[7.9, 9.8, 12.4].map((x, i) => unit(x, -0.3, 17.7, 0.14, i > 1 ? 2.6 : 4, 0.14, "steel")), unit(13, -0.2, 18.6, 6.4, 0.3, 1.2, "ink"), unit(13, -0.2, 19.3, 6.6, 1.2, 0.12, "steel"),
      { k: "ramp", pts: [[0.4, -17], [17.4, -17], [17.4, -27.4], [0.4, -27.4]], tops: [0.1, 0.02, -0.42, -0.05], deep: 0.5, tone: "stone" }, ...[2.4, 5, 7.6, 10.2].map((x) => unit(x, -0.3, 20.2, 1.8, 0.5, 0.2, "yellow")), { k: "ramp", pts: [[17.4, -0.6], [19.2, -0.6], [19.2, -17], [17.4, -17]], tops: [0.24, 0.24, 0, 0], deep: 0.5, tone: "stone" }, { k: "ramp", pts: [[19.7, -6], [19.8, -6], [19.8, -26.4], [19.7, -26.4]], tops: [1.2, 1.2, 0.6, 0.6], deep: 1.2, tone: "plank" },
      // the hood over the door: a round arch on two white columns
      ...[-1.35, 1.35].map((d) => post(m + d, -1.0, -0.2, 2.75, 0.16)), { k: "arch", x: m, y: 2.6, w: 2.7, band: 0.45, out: 1.25, tone: "trimWhite" }, ...[-1.35, 1.35].map((d) => box(m + d, 2.5, 0.6, 0.25, 1.25, "trimWhite")),
      // terrace with low walls
      unit(m, -1.0, -2.2, W - 1, 1.14, 4.4, "stone"), ...[4.0, W - 4.0].map((x) => unit(x, 0, -4.3, 6.8, 0.65, 0.35, "concrete")), unit(m, -1.0, -5.0, 2.8, 0.85, 1.2, "stone")],
    signs: [plate(4.9, 3.35, ["DEAN OF NOTHING"], 1.9, 0.36)], ...walls(k), note: "No tenant found: the plate is ours",
  };
}
const annex: Lot = (() => {
  const u: P2 = [-76, -64.8], front = 12.5, W = 11.2, D = 15, k = shell("N", u, -front); for (const w of [k.left(), k.right(W)]) grid(w, parts(1, D - 1, 3), [1.9], 1.4, 0.9, { ...dark, cols: 2 }); grid(k.back(D), [3, 8.2], [1.2], 1.4, 1.5, { ...dark, cols: 2 });
  return { id: "way/770804613", name: "23rd Avenue annex", side: "N", u, front, depth: D, height: 3.9, wall: "brown", cover: 1, windows: [2.6, 9].map((x) => ({ x, y: 1.0, w: 1.9, h: 1.7, ...dark, cols: 2 })), doors: [{ x: 5.8, w: 1.3, h: 2.2, name: "23rd Avenue annex" }], ops: [...k.ops, box(W / 2, 3.5, W + 0.2, 0.4, 0.16, "concrete"), box(5.8, 2.45, 2.4, 0.16, 1.0, "concrete")], signs: [plate(5.8, 2.8, ["STORAGE, MOSTLY CHAIRS"], 2.8, 0.36)], ...walls(k), note: "In deep shade in every view, only its flat roof shows: the walls are a guess" };
})();
const pump: Lot = (() => {
  const u: P2 = [30.3, 40.2], front = 133.5, W = 9.9, D = 3.1, k = shell("N", u, -front); k.back(D).win(5, 1.9, 1.6, 0.6, { ...dark, cols: 2 });
  return { id: "way/770804616", name: "Hotel pool house", side: "N", u, front, depth: D, height: 2.9, wall: "brown", outline: ring("N", u, -front, [[0, 0], [W, 0], [W, D], [0, D]]), windows: [{ x: 5, y: 1.7, w: 1.4, h: 0.7, ...dark, cols: 2 }], doors: [{ x: 2.2, w: 1.0, h: 2.1, name: "Hotel pool house" }, { x: 7.7, w: 1.0, h: 2.1, name: "Hotel pool house, pumps" }],
    ops: [noRoofKit, ...k.ops, unit(W / 2, 2.9, D / 2, W, 0.08, D, "slate"), ...([[W / 2, 0.1, W + 0.3, 0.3], [W / 2, D - 0.1, W + 0.3, 0.3], [0.1, D / 2, 0.3, D], [W - 0.1, D / 2, 0.3, D]] as const).map(([x, b, w, d]) => unit(x, 2.85, b, w, 0.3, d, "trimWhite")), unit(3.4, 2.95, 1.5, 0.5, 0.4, 0.5)], signs: [plate(5, 2.52, ["NO RUNNING, NO DIVING, NO THESIS"], 2.6, 0.26, "#2f6f86", "#ffffff")], ...walls(k) };
})();

// ------------------------------------------------------------------------ Brandau Place: a row of white clapboard houses grown together into one office
function clapboard(): Lot {
  const u: P2 = [-17, 28.7], front = 29, W = 45.7, D = 11.6, E = 6.6, F = [1.0, 4.2], k = shell("N", u, -front), soft = { ...light, cols: 2 }, ROOF: Tone = "gray", f = k.front(), bays = [[7.1, 13, -4.0, "slate"], [17.1, 22.6, -2.3, "white"], [32.1, 38.8, -4.4, "white"]] as const;
  grid(f, [2, 5, 14.9], F, 1.15, 1.6, light); grid(f, [24.6, 27.4, 30.2], F, 1.15, 1.6, light); grid(k.front(-1.5), [41, 43.8], F, 1.15, 1.6, light); grid(k.back(D), parts(1, W - 1, 14), F, 1.05, 1.6, light); grid(k.left(), [2.6, 5.8, 9], F, 1.05, 1.6, light); grid(k.right(W), [1, 4.4, 8], F, 1.05, 1.6, light);
  for (const [a, b, out, tone] of bays) { const w = k.front(out), m = (a + b) / 2, xs = [m - 1.4, m + 1.4]; if (a === 17.1) { w.op(m, 3.55, b - a + 0.3, 0.35, 0.3, "tar"); f.win(19, 4.2, 1.15, 1.6, light); f.win(21, 4.2, 1.15, 1.6, light); continue; } w.win(m - 1.4, 4.0, 2.0, 1.9, soft); w.win(m + 1.4, 4.0, 2.0, 1.9, soft); if (tone === "slate") skin(w, a, b, 3.2, E + 0.6, xs, [4.0], 2.0, 1.9, "slate", 0.07); w.op(m, 3.1, b - a + 0.2, 0.3, 0.2, "trimWhite"); w.op(m, E + 0.3, b - a + 0.3, 0.35, 0.25, "trimWhite"); grid(k.left(a), [out / 2], [4.2], 1.0, 1.6, light); grid(k.right(b), [out / 2], [4.2], 1.0, 1.6, light); }
  k.front(-4).win(8.6, 1.0, 1.4, 1.6, light); k.front(-4.4).win(34.0, 0.9, 1.9, 1.8, soft); k.front(-4.4).win(37.0, 0.9, 1.9, 1.8, soft); k.front(-2.3).win(18.4, 0.9, 1.3, 1.7, light);
  k.front(-4).door(11.2, 1.3, 2.2, "Brandau Place offices, west door"); k.front(-2.3).door(20.8, 1.5, 2.3, "Brandau Place offices"); k.front(-2.3).op(20.6, 2.6, 3.4, 0.35, 1.2, "slate");
  k.left().door(7.4, 1, 2.2, "Brandau Place offices, end door"); k.right(W).door(6.2, 1, 2.2, "Brandau Place offices, corner door");
  for (const w of [f, k.back(D)]) w.op(W / 2, E - 0.2, W, 0.25, 0.1, "trimWhite");
  return {
    id: "way/770791890", name: "Brandau Place offices", side: "N", u, front, depth: D, height: E, wall: "white", outline: ring("N", u, -front, [[0, 0], [7.1, 0], [7.1, -4], [13, -4], [13, 0], [17.1, 0], [17.1, -2.3], [22.6, -2.3], [22.6, 0], [32.1, 0], [32.1, -4.4], [38.8, -4.4], [38.8, -1.5], [W, -1.5], [W, D], [0, D]]),
    blocks: [...bays.map(([a, b, out]) => ({ x: [a, b] as const, back: [out, 0] as const, top: a === 17.1 ? 3.7 : E + 0.5, wall: "white" as const })), { x: [38.8, W], back: [-1.5, 0], top: E, wall: "white" }], windows: [], doors: [],
    ops: [noRoofKit, unit(22, E + 2.9, 5.8, 4.8, 0.24, 6.4, "trimWhite"), unit(39.85, E + 3.1, 5.05, 6.1, 0.24, 7.5, "trimWhite"), ...pitched(18.6, 25.4, E, 2.4, -0.2, 4, ROOF, "white", 0.3), ...[2, 15, 24.8, 41].map((x) => unit(x, -0.5, -1, 3.6, 1.1, 1.2, "moss")), ...[[-3, -3, 5], [47.6, -2, 7], [49, 6, 6], [48, 13, 7.4], [20, 15, 6]].flatMap(([x, b, s]) => tree(x!, b!, -0.5, s!)), ...([[14, 7], [39.4, 7]] as const).flatMap(([x, w]) => [unit(x, -0.9, -5.2, w, 0.85, 3.2, "stone"), unit(x, -0.05, -5.2, w - 0.4, 0.2, 2.8, "brown"), ...[-2, 0.4, 2.2].map((d): Op => ({ k: "tank", x: x + d, y: 0, back: -5.2, r: 0.7, h: 0.9, tone: "moss" }))]), unit(7.4, -0.4, -2.2, 5, 1.2, 1.6, "moss"), ...[20.6, 24, 27.4].map((x) => unit(x, -0.3, -2.7, 1.8, 0.45, 0.2, "yellow")), unit(51.2, -1.6, -18.7, 2.5, 1.8, 0.6, "stone"), ...k.ops, ...pitched(0, 7, E, 3.0, 0, D, ROOF, "white", 0.3), unit(12, E, D / 2, 10, 0.5, D + 0.2, "trimWhite"), unit(10, E + 0.45, -1.9, 6.1, 0.15, 4.4, "trimWhite"), ...hipped(17, 27, 0, D, E, 2.8, ROOF, "trimWhite", 0.3, 3), unit(19.85, 3.7, -1.15, 5.7, 0.15, 2.5, "tar"), unit(30.4, E, D / 2, 7, 0.5, D + 0.2, "trimWhite"), ...hipped(34, W, -1.5, D, E, 3, ROOF, "trimWhite", 0.3, 3.2), ...pitched(32.1, 38.8, E + 0.5, 1.9, -4.4, 2, ROOF, "white", 0.3), ...[[10.4, 4], [13, 7.6], [29.6, 3.4], [31.4, 7.4]].map(([x, b]) => unit(x!, E + 0.5, b!, 1.6, 1.1, 1.5))],
    signs: [], flank: { at: "left", windows: [], ops: k.side }, extra: { windows: k.windows, doors: k.doors }, note: "Its tenants could not be confirmed, so it has no sign",
  };
}

// ------------------------------------------------------------------------------------------------- the garage of 2525 West End, on Kensington Place
function garage(): Lot {
  const u: P2 = [-21.2, 48.9], front = 35.3, W = 70.1, D = 36.8, H = 12.2, k = shell("N", u, -front), Y = [1.5, 4.55, 7.6, 10.6], f = k.front(), C: Tone = "stone";
  slots(f, 0.4, 56.4, Y.slice(1), 9.3); slots(f, 0.4, 7, [1.5], 6.6); slots(f, 17, 56.4, [1.5], 9.3); slots(f, 61.6, W - 0.4, Y, 8); slots(k.back(D), 28.4, W - 0.4, Y, 8.2); slots(k.back(D), 0.4, 18.4, Y, 9); slots(k.left(), 0.4, D - 0.4, Y, 9); slots(k.right(W), 0.4, D - 0.4, Y, 9);
  // the way in for cars, under a yellow bar
  f.op(12, 0, 8.8, 3.0, 0.05, "ink"); f.op(12, 2.75, 8.8, 0.3, 0.3, "yellow"); f.op(12, 0, 0.35, 1.2, 0.35, "yellow");
  grid(k.front(-0.3), [58.9], [4.6, 8.2, 11.8], 1.6, 2.2, { ...dark, cols: 2 }); grid(k.back(D + 0.2), [23.4], [4.6, 8.2, 11.8], 1.6, 2.0, { ...dark, cols: 2 }); k.back(D + 0.2).door(21.4, 1.3, 2.2, "2525 West End Garage, tower side", -1.2);
  return {
    id: "way/544597247", name: "2525 West End Garage", side: "N", u, front, depth: D, height: H, wall: "concrete", outline: ring("N", u, -front, [[0, 0], [56.6, 0], [56.6, -0.3], [61.2, -0.3], [61.2, 0], [W, 0], [W, D], [28, D], [28, D + 0.2], [18.8, D + 0.2], [18.8, D], [0, D]]),
    blocks: [{ x: [56.6, 61.2], back: [-0.3, 5], top: 16.4, wall: "stone" }, { x: [18.8, 28], back: [30.2, D + 0.2], top: 15.4, wall: "stone" }], windows: [], doors: [{ x: 65.6, w: 1.4, h: 2.3, name: "2525 West End Garage" }],
    ops: [noRoofKit, ...k.ops, unit(W / 2, H, D / 2, W, 0.1, D, "trimCream"), ...([[W / 2, 0.15, W, 0.3], [W / 2, D - 0.15, W, 0.3], [0.15, D / 2, 0.3, D], [W - 0.15, D / 2, 0.3, D]] as const).map(([x, b, w, d]) => unit(x, H, b, w, 1.05, d, C)), unit(34, H, 17.4, 60, 1.0, 0.3, C), ...parts(2, 54, 18).map((x) => unit(x, H + 0.1, 3.4, 0.12, 0.02, 5, "trimWhite")), ...parts(30, 68, 13).map((x) => unit(x, H + 0.1, 33.4, 0.12, 0.02, 5, "trimWhite")), ...[14, 36, 58].map((x) => unit(x, H + 1, 17.4, 0.18, 5, 0.18, "steel")), unit(59, 16.4, 2.4, 4.9, 0.25, 5.5, "trimWhite"), unit(23.4, 15.4, 33.6, 9.6, 0.25, 7.1, "trimWhite")],
    signs: [{ x: 12, y: 3.2, w: 6.4, h: 0.8, lines: ["2525 WEST END GARAGE"], bg: "#2b4a5c", ink: "#ffffff", out: 0.34, neon: 0.5 }, plate(12, 2.0, ["YOU WILL FORGET YOUR LEVEL"], 3.6, 0.36, "#1c1c1e", "#e8b93f")], ...walls(k),
  };
}
export const NORTH_WEST: readonly Strip[] = [
  { id: "TwentyFourthNorth", name: "24th Avenue North", frame: lane(328.5, -425.5, 122), lots: [{ ...tall, blocks: tall.blocks!.map((b) => ({ ...b, wall: "white" as const })) }, low, pavilion()], replaces: [],
    // from the sidewalk to the two front doors, and a pad between the houses
    ground: [{ id: "24th-walk-a", kind: "plaza", ring: [[-17, -6], [-15, -6], [-15, -19], [-17, -19]] }, { id: "24th-walk-b", kind: "plaza", ring: [[-0.8, -6], [1.2, -6], [1.2, -15.6], [-0.8, -15.6]] }, { id: "24th-pad", kind: "slab", ring: [[-7.4, -19.6], [-4.4, -19.6], [-4.4, -30], [-7.4, -30]] }] },
  { id: "TwentyThirdBrandau", name: "23rd Avenue North, behind Elliston", frame: lane(328.5, -262, 228), lots: [stucco(), annex, pump], replaces: [], ground: [{ id: "stucco-pad", kind: "slab", ring: [[72.6, 39.8], [89.6, 39.8], [89.6, 50.2], [72.6, 50.2]] }, { id: "stucco-walk", kind: "slab", ring: [[70.8, 23.4], [72.6, 23.4], [72.6, 39.8], [70.8, 39.8]] }] },
  { id: "Brandau", name: "Brandau Place", frame: lane(58.5, -330, 270), lots: [clapboard()], replaces: [],
    ground: [{ id: "brandau-lot", kind: "road", ring: [[-22, -11.4], [24, -11.4], [24, -26.6], [-22, -26.6]] }, { id: "brandau-walk", kind: "plaza", ring: [[-17, -26.8], [28.7, -26.8], [28.7, -29], [-17, -29]] }, { id: "brandau-back-lot", kind: "road", ring: [[-22, -42], [-3, -42], [-3, -62], [-22, -62]] }, { id: "brandau-side-lot", kind: "road", ring: [[-22, -29], [-17.4, -29], [-17.4, -42], [-22, -42]] }],
    cars: [{ from: [2.4, -21.4], to: [18.2, -21.4], every: 2.6, turn: 90, skip: [1, 4] }, { from: [-15, -14], to: [22, -14], every: 2.6, turn: 90, skip: [1, 2, 5, 7, 9, 11, 13] }, { from: [-14, -46], to: [-14, -60], every: 2.7, turn: 0, skip: [1, 3] }],
    stalls: [{ from: [-15, -21.4], to: [-9, -21.4], every: 2.9, turn: 90 }] },
  { id: "Kensington", name: "Kensington Place", frame: lane(58.6, -500, -330), lots: [garage()], replaces: [] },
];
