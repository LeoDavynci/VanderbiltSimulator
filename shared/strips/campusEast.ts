import type { StreetFrame } from "../broadway/frame";
import { awning, box, type Lot, type Op, type Tone, type Wall } from "../broadway/kit";
import { balcony, dark, g, grid, light, parts, ring, unit, walls } from "./belcourtEast";
import { house, noRoofKit, shell, walk, type House, type Wallside } from "./commonsEdge";
import type { Strip } from "./index";
import { beside, pitched, tree } from "./kitParts";
import { universitySquare } from "./universitySquare";

// 18th Avenue South between Division Street and Chet Atkins Place: the corner market, the old houses turned into offices, the brick townhouses,
// the flats behind them. Sources: the mapped outlines, heights from the lidar scan and Google Earth of October 2025. u runs north, w is east.
type P2 = readonly [number, number];
const curb = (): number => 3.4;
const EIGHTEENTH: StreetFrame = { grid: 8.2, x: 753, z: 259, curb, paved: false }, ALLEY: StreetFrame = { grid: 8.2, x: 684, z: 160, curb: () => 1.8, paved: false };
const SQUARE: StreetFrame = { grid: 53.2, x: 626, z: 2, curb, paved: false }, SHEDS = beside({ grid: 54.4, x: 560, z: 150, curb, paved: false }, -10);
const TREES = "Partly under trees in every picture: the front is a guess.";

const houses: readonly House[] = [
  { id: "way/573984100", name: "The Wax Pot Studio", plate: ["THE WAX POT"], side: "N", u: [25.7, 36.9], w: [10.8, 24.1], eave: 6.6, rise: 3.3, roof: "hip", wall: "black", tone: "steel", trim: "slate",
    more: [unit(5.6, 0.1, -0.7, 2.6, 0.3, 1.2, "slate"), ...[1.6, 3.4, 7.9, 9.6].map((x) => unit(x, -0.2, -0.9, 1.3, 0.9, 0.8, "moss")), unit(5.4, 0, 15.2, 3.4, 3.2, 0.2, "tan"), unit(5.4, 3.2, 14.6, 3.6, 0.16, 2.4, "tan"), unit(3.4, 0, 14.6, 0.2, 4.1, 2.4, "tan"), unit(7.9, 6.7, 11.6, 6, 0.9, 4.4, "steel"), ...[0, 1, 2, 3, 4, 5].map((i) => unit(7.5 + i * 0.4, 0, 14.6, 0.4, 3.0 - i * 0.5, 1.6, "tan"))] },
  { id: "way/683936777", name: "803 18th Avenue South", plate: "803", side: "N", u: [12.3, 23.6], w: [14.4, 25.3], eave: 7.4, rise: 4, roof: "hip", wall: "white", tone: "charcoal",
    more: [awning(5.65, 2.75, 2.6, "ink", 1.3, 0.8, "trimWhite"), unit(5.65, -0.2, -0.9, 2.8, 0.3, 1.8, "concrete"), ...[4.3, 7.0].map((x) => unit(x, 0, -1.0, 0.07, 1.0, 1.7, "trimWhite")), ...[0, 1, 2].map((q) => unit(5.65, -0.4, -2 - q * 0.4, 2.8, 0.42 - q * 0.12, 0.4, "concrete")), ...[2.4, 8.9].flatMap((x) => [1, 4.7].flatMap((y) => [unit(x, y, -0.05, 1.35, 2.2, 0.1, "ink"), unit(x, y + 0.1, -0.12, 1.1, 2, 0.06, "glass"), unit(x, y + 1.05, -0.16, 1.1, 0.08, 0.05, "ink")]))], note: "Tenant not confirmed and the number counted from its neighbours." },
  { id: "way/573984091", name: "CHORD Real Estate", plate: ["CHORD", "REAL ESTATE"], side: "N", u: [-34, -21.9], w: [15.7, 31.6], eave: 6.0, rise: 3.4, roof: "hip", wall: "cream", tone: "brown", porch: "brown", dormers: 1, chimney: 0.16, rear: { x: [0.9, 11.3], depth: 15.4, top: 3.5, roof: "trimWhite" }, note: TREES },
  { id: "way/573984090", name: "G7 Entertainment Marketing", plate: ["G7"], side: "N", u: [-49, -37], w: [16, 32.2], eave: 6.8, rise: 4.4, roof: "hip", wall: "gray", tone: "slate", dormers: 1, chimney: 0.12, door: 0.3, rear: { x: [0.2, 9.4], depth: 5.6, top: 6.9, roof: "trimWhite" },
    more: [awning(3.6, 2.75, 6.2, "slate", 2.9, 0.9), box(3.6, 2.5, 5.8, 0.24, 2.7, "trimWhite", -2.45), ...[0.8, 6.4].map((x): Op => ({ k: "tank", x, y: 0, back: -2.55, r: 0.13, h: 2.52, tone: "trimWhite" })), unit(3.6, -0.2, -1.4, 6.0, 0.28, 2.8, "concrete"), unit(9.3, 0, -0.45, 3.4, 0.7, 0.9, "gray"), unit(9.3, 2.75, -0.45, 3.6, 0.2, 1.0, "slate")] },
  { id: "way/573984089", name: "Gordon Law Group", plate: ["LAW OFFICE"], side: "N", u: [-65.8, -52.7], w: [13.6, 25], eave: 4.4, rise: 3.8, roof: "side", wall: "slate", tone: "brown", chimney: 0.94, door: 0.68, rear: { x: [0.8, 12.2], depth: 6, top: 4.4, roof: "tan" },
    more: [{ k: "poly", pts: [[-0.3, 4.2], [6.9, 4.2], [3.3, 8.3]], out: 0.5, thick: 6.2, tone: "brown" }, { k: "poly", pts: [[0.2, 4.3], [6.4, 4.3], [3.3, 7.8]], out: 0.56, thick: 0.1, tone: "slate" }, { k: "tank", x: 3.3, y: 5.1, back: -0.62, r: 0.5, h: 0.9, tone: "trimWhite", top: 0.02 },
      { k: "awning", x: 9.9, y: 2.7, w: 6.2, h: 1.1, out: 2.2, tone: "brown" }, ...[7.1, 12.8].map((x) => unit(x, 0, -1.95, 0.22, 2.75, 0.22, "trimWhite")), unit(9.9, -0.2, -1.1, 6.2, 0.26, 2.2, "concrete")], note: "The name is on the map, the plate is plain." },
];

// Virginia's Market: a low white box with a black roof, a grin painted on the roof for people in helicopters, and a billboard on a post behind it.
function market(): Lot {
  const u: P2 = [37.9, 46.9], front = -11, W = 9, D = 20.4, H = 4.1, k = shell("N", u, front), l = k.left(), r = k.right(W), b = k.back(D), roof = H + 0.06;
  grid(r, [3, 7.5], [1.2], 1.6, 1.2, { ...dark, cols: 2 }); grid(l, [4], [1.6], 1.4, 0.9, dark); b.op(2.4, 0.1, 1.2, 2.2, 0.06, "steel"); for (const w of [l, r]) w.op(D / 2, H - 0.3, D, 0.4, 0.12, "trimWhite");
  const line = (x: number, back: number, w: number, d: number): Op => unit(x, roof + 0.06, back, w, 0.04, d, "trimWhite");
  return { id: "way/573984102", name: "Virginia's Market", side: "N", u, front, depth: D, height: H, wall: "white", cover: 1, windows: [{ x: 6.6, y: 0.9, w: 2.4, h: 1.5, cols: 3, ...dark }, { x: 1.4, y: 1.0, w: 1.2, h: 1.4, cols: 1, ...dark }], doors: [{ x: 3.6, w: 1.4, h: 2.2, name: "Virginia's Market" }],
    ops: [...k.ops, box(W / 2, H - 0.3, W + 0.1, 0.4, 0.14, "trimWhite"), awning(3.6, 2.5, 2.4, "ink", 1.1, 0.5), unit(W / 2, roof, D / 2, W - 0.3, 0.05, D - 0.3, "ink"),
      ...[2.6, 6.4].flatMap((x) => [line(x, 7.4, 1.5, 0.18), line(x, 8.9, 1.5, 0.18), line(x - 0.7, 8.15, 0.18, 1.6), line(x + 0.7, 8.15, 0.18, 1.6), line(x, 8.15, 0.4, 0.5)]), line(4.5, 13.2, 5.6, 0.2), line(4.5, 11.8, 5.6, 0.2), ...[1.7, 2.8, 3.9, 5.1, 6.2, 7.3].map((x) => line(x, 12.5, 0.16, 1.4)),
      unit(1.2, H, 17.6, 1.2, 0.9, 1.2), // whiskers, ears and the lettering at the street end of the roof
      ...[-0.6, 0, 0.6].flatMap((d) => [line(0.9, 10.6 + d, 1.3, 0.12), line(8.1, 10.6 + d, 1.3, 0.12)]), ...[1.8, 7.2].flatMap((x) => [line(x, 5.9, 1.8, 0.2), line(x - 0.8, 6.4, 0.2, 1.1), line(x + 0.8, 6.4, 0.2, 1.1)]), ...parts(0.8, 8.2, 6).flatMap((x, i) => [line(x - 0.35, 2.9, 0.16, 1.9), line(x, i % 2 ? 2 : 2.9, 0.8, 0.16), ...(i % 3 ? [line(x + 0.35, 2.9, 0.16, 1.9)] : [])]),
      // the billboard behind it: two boards in a V on one steel post
      { k: "ramp", pts: [[-1.4, -21.6], [6, -25.4], [5.9, -25.7], [-1.5, -21.9]], tops: [8.6, 8.6, 8.6, 8.6], deep: 3.5, tone: "maroon" }, { k: "ramp", pts: [[-1.4, -22.4], [4.4, -28.6], [4.2, -28.8], [-1.6, -22.6]], tops: [8.6, 8.6, 8.6, 8.6], deep: 3.5, tone: "slate" }, { k: "tank", x: 1.6, y: -1.6, back: 24.8, r: 0.35, h: 6.9, tone: "steel" }, unit(1.6, 5, 24.8, 4.6, 0.3, 0.4, "steel"),
      // a low broken wall along the gravel, a curbed strip between the car parks, evergreens by the salon next door
      ...[18.6, 23, 27.8, 32.6].map((b, i) => unit(-26.2, -1.9 - i * 0.22, b, 0.4, 1.25 - (i % 2) * 0.35, 3.8, "stone")), { k: "ramp", pts: [[-54.4, -18.6], [-52.2, -18.6], [-47.2, 2.6], [-49.4, 2.6]], tops: [-0.15, -0.15, 0.2, 0.2], deep: 1, tone: "stone" }, { k: "ramp", pts: [[-54, -18.2], [-52.4, -18.2], [-47.5, 2.2], [-49.1, 2.2]], tops: [0.05, 0.05, 0.4, 0.4], deep: 0.6, tone: "moss" }, ...tree(-59, 21, -0.6, 9), ...tree(-60.6, 15, -0.5, 8),
      ...tree(-58, 6, 0, 6), ...tree(-56, 14, 0, 5.4), ...tree(-29.6, 5, 0, 8)],
    signs: [{ x: 6.6, y: 2.75, w: 2.9, h: 0.6, lines: ["MARKET"], bg: "#1c1f22", ink: "#e9f3ee", tube: "#7fe0c8", out: 0.2, neon: 0.8 }], ...walls(k), note: "Its billboard stands behind the salon next door" };
}
// Two rows of four storey townhouses: red brick bays with a patio each, the doors in the dark slots between them, a white corner bay at the outer end.
const TF = [0.45, 4.2, 7.9, 11.6];
function townhouses(id: string, name: string, u: P2, n: number, corner: "left" | "right", first: number): Lot {
  const front = -10.7, W = +(u[1] - u[0]).toFixed(2), D = 11.4, H = 15.5, k = shell("N", u, front), f = k.front(), bay = k.front(-0.9), b = k.back(D), l = k.left(), r = k.right(W), C = 3.0, x0 = corner === "left" ? C : 0, pitch = (W - C) / n;
  const mid = Array.from({ length: n }, (_, i) => +(x0 + (i + (corner === "left" ? 0.68 : 0.32)) * pitch).toFixed(2)), slot = mid.map((x) => +(x + (corner === "left" ? -1 : 1) * pitch * 0.46).toFixed(2)), cx = corner === "left" ? C / 2 : W - C / 2;
  const half = 1.95, blocks = [...mid.map((x) => ({ x: [+(x - half).toFixed(2), +(x + half).toFixed(2)] as const, back: [-0.9, 0] as const, top: H, wall: "red" as Wall })), { x: [cx - C / 2, cx + C / 2] as const, back: [-0.9, 0] as const, top: H, wall: "white" as Wall }];
  for (const x of mid) {
    bay.win(x, 0.35, 2.4, 2.6, { panes: "grid", frame: "white", trim: 0.14, cols: 3 }); bay.win(x, TF[1]!, 2.7, 2.5, { panes: "grid", frame: "white", trim: 0.16, cols: 3 }); bay.win(x, TF[2]!, 2.2, 2.2, { panes: "sash", frame: "white", trim: 0.12, cols: 2 }); bay.win(x, TF[3]! + 0.3, 1.7, 1.8, { panes: "sash", frame: "white", trim: 0.12, cols: 2 });
    for (const y of [3.4, 7.1, 10.8, 14.2]) bay.op(x, y, half * 2 + 0.04, 0.24, 0.06, "trimCream"); bay.op(x, H - 0.1, half * 2 + 0.2, 0.4, 0.14, "trimWhite"); balcony(bay, x, TF[2]!, 2.8, 0.7, "concrete");
  }
  for (const y of TF) { bay.win(cx, y + 0.25, 2.2, 2.4, { panes: "grid", frame: "white", trim: 0.14, cols: 2 }); const e = corner === "left" ? l : r; e.win(0.4, y + 0.25, 1.7, 2.4, { panes: "grid", frame: "white", trim: 0.14, cols: 2 }); e.op(0.9, y - 0.45, 3.4, 0.3, 0.08, "trimWhite"); }
  slot.forEach((x) => { for (const y of TF.slice(1)) f.win(x, y + 0.4, 0.8, 1.6, { panes: "sash", frame: "white", trim: 0.1, cols: 1 }); });
  for (const w of [l, r]) for (const y of TF.slice(1)) w.win(7.6, y + 0.3, 1.1, 1.6, light); grid(b, parts(0.8, W - 0.8, n * 2), TF.slice(1), 1.4, 1.7, light); for (const x of parts(0.8, W - 0.8, n)) b.op(x, 0.1, 2.7, 2.4, 0.06, "steel");
  const bumps: [number, number][] = blocks.map((q): [number, number] => [q.x[0], q.x[1]]).sort((p, q) => p[0] - q[0]), pts: P2[] = [[0, 0], ...bumps.flatMap(([a, e]): P2[] => [[a, 0], [a, -0.9], [e, -0.9], [e, 0]]), [W, 0], [W, D], [0, D]].filter((p, i, all) => i === 0 || p[0] !== all[i - 1]![0] || p[1] !== all[i - 1]![1]) as P2[];
  return { id, name, side: "N", u, front, depth: D, height: H, wall: "red", cover: 1, blocks, outline: ring("N", u, front, pts), windows: [], doors: slot.map((x, i) => ({ x, w: 1.0, h: 2.2, name: `Townhouse ${first + i}` })),
    ops: [...k.ops, unit(W / 2, H + 0.02, D / 2, W - 0.4, 0.06, D - 0.4, "tar"), ...mid.map((x) => unit(x, H + 0.02, -0.35, half * 2 - 0.3, 0.06, 0.9, "tar")), ...([[W / 2, D - 0.1, W, 0.25], [0.12, D / 2, 0.25, D], [W - 0.12, D / 2, 0.25, D]] as const).map(([x, b, w, d]) => unit(x, H, b, w, 0.35, d, "trimWhite")), ...slot.flatMap((x): Op[] => [box(x, 2.6, 1.5, 0.18, 0.9, "trimWhite"), box(x, H - 0.1, pitch - half * 2, 0.4, 0.12, "trimWhite")]), box(cx, H - 0.1, C + 0.1, 0.4, 1.04, "trimWhite", -0.9),
      ...mid.flatMap((x): Op[] => [unit(x, 0, -3.0, half * 2, 0.95, 0.24, "red"), unit(x, 0.95, -3.0, half * 2 + 0.1, 0.1, 0.36, "trimCream"), ...[-1, 1].map((e) => unit(x + e * (half - 0.12), 0, -2, 0.24, 0.95, 2.1, "red")), unit(x, 0, -1.9, half * 2, 0.06, 2, "concrete")]), ...parts(1, W - 1, n * 2).map((x, i) => unit(x, H + 0.05, i % 2 ? 4.6 : 6.4, 1.1, 0.9, 1.0, "steel"))],
    signs: slot.map((x, i) => ({ x, y: 2.8, w: 0.9, h: 0.34, lines: [`NO. ${first + i}`], bg: "#22282c", ink: "#f3ead6", out: 0.12, neon: 0.2 })), ...walls(k), note: "The door numbers are made up." };
}

// The flats behind them on the alley: white stucco in a U, dark windows with iron rails, the top floor set back at the ends under gray roofs.
const CF = [0.8, 4.2, 7.6, 11.0];
function alleyFlats(): Lot {
  const u: P2 = [-4.3, 39.6], front = 6, W = 43.9, D = 11, B = 24.1, H = 14.4, T = 18.6, k = shell("S", u, front), f = k.front(), l = k.left(), r = k.right(W), b = k.back(B), wings = [[0, 14.7], [29.5, W]] as const;
  const face = (w: Wallside, ps: readonly number[], rails: boolean): void => ps.forEach((p, i) => { const tall = rails && i % 2 === 0; for (const y of CF) if (tall) { w.win(p, y - 0.6, 1.6, 2.3, { ...dark, cols: 2 }); if (y > 1) balcony(w, p, y - 0.6, 2.0, 0.35, "ink"); } else w.win(p, y, 1.2, 1.5, { ...dark, cols: 1 }); });
  face(f, [2.4, 6.4, 10.4, 14.6, 18.2, 26.6, 30.4, 34.4, 38.2, 41.6], true); face(l, parts(1, B - 1, 6), true); face(r, parts(1, B - 1, 6), true); face(k.right(14.7), [14, 18.6], false); face(k.left(29.5), [14, 18.6], false); face(k.back(D), [17, 27.6], false); for (const [a, e] of wings) face(b, parts(a + 1, e - 1, 4), true);
  for (const [w, len] of [[f, W], [l, B], [r, B]] as const) for (const y of [6.9, 13.6]) w.op(len / 2, y, len, 0.16, 0.08, "slate");
  // the set back top floor
  const top = k.front(4), n = k.left(4.2), s = k.right(W - 4.2); grid(top, [7, 12, 17, 27, 32, 37], [15.2], 1.8, 1.9, { ...dark, cols: 2 }); grid(n, [7.4, 12, 18], [15.2], 2.2, 1.9, { ...dark, cols: 3 }); grid(s, [7.4, 12, 18], [15.2], 2.2, 1.9, { ...dark, cols: 3 });
  const lid = (x0: number, x1: number, b0: number, b1: number, y: number, tone: Tone): Op => unit((x0 + x1) / 2, y, (b0 + b1) / 2, x1 - x0, 0.3, b1 - b0, tone);
  return { id: "way/818000396", name: "807 18th Avenue South", side: "S", u, front, depth: D, height: H, wall: "white", cover: 1,
    blocks: [...wings.map((x) => ({ x, back: [D, B] as const, top: H, wall: "white" as Wall })), { x: [20.6, 24.2], back: [-2.6, 0], top: 16.6, wall: "slate" }, { x: [4.2, W - 4.2], back: [4, D], y0: H, top: T, wall: "white" }, { x: [4.2, 14.7], back: [D, B - 0.6], y0: H, top: T, wall: "white" }, { x: [29.5, W - 4.2], back: [D, B - 0.6], y0: H, top: T, wall: "white" }],
    outline: ring("S", u, front, [[0, 0], [20.6, 0], [20.6, -2.6], [24.2, -2.6], [24.2, 0], [W, 0], [W, B], [29.5, B], [29.5, D], [14.7, D], [14.7, B], [0, B]]), windows: [], doors: [{ x: 28.5, w: 1.4, h: 2.3, name: "807 18th Avenue South" }],
    ops: [...k.ops, box(28.5, 2.5, 2.6, 0.18, 1.1, "ink"), box(22.4, 1, 0.9, 14.6, 2.66, "ink", 2.5), lid(3.4, W - 3.4, 3.2, D + 0.4, T, "slate"), lid(3.4, 15.2, D, B, T, "slate"), lid(29, W - 3.4, D, B, T, "slate"), unit(W / 2, T + 0.3, 7.2, 30, 0.45, 4.6, "slate"), unit(9.3, T + 0.3, 17, 8, 0.45, 11, "slate"), unit(34.6, T + 0.3, 17, 8, 0.45, 11, "slate"), ...[1, 2.2, 3.4].map((x) => unit(x, H, 14, 0.9, 0.8, 0.9, "steel")), ...[40.6, 41.8].map((x) => unit(x, H, 12, 0.9, 0.8, 0.9, "steel"))],
    signs: [{ x: 28.5, y: 2.75, w: 2.2, h: 0.42, lines: ["807"], bg: "#22282c", ink: "#f3ead6", out: 0.16, neon: 0.3 }], ...walls(k), note: "The number is on the map, a name is not. The alley side stands in shadow in the pictures: its windows are guesses." };
}
// The stair and lift tower that stands in their court.
function stairTower(): Lot {
  const u: P2 = [13.1, 21.3], front = 24.4, W = 8.2, D = 6, H = 16.2, k = shell("S", u, front);
  k.back(D).door(4.1, 1.4, 2.2, "807 18th Avenue South, stair", 0.5); for (const y of [4.6, 8.0, 11.4]) { k.back(D).win(4.1, y, 3.4, 1.7, { ...dark, cols: 3 }); k.left().win(3, y, 1.2, 1.5, dark); k.right(W).win(3, y, 1.2, 1.5, dark); k.front().win(4.1, y, 1.2, 1.5, dark); }
  return { id: "way/818000395", name: "807 18th Avenue South, stair", side: "S", u, front, depth: D, height: H, wall: "white", cover: 1, windows: [], doors: [], ops: [...k.ops, box(W / 2, H - 0.3, W + 0.1, 0.45, 0.14, "slate"), unit(5.6, H, 3, 2, 1.1, 2)], signs: [], ...walls(k), note: "Its glass and door are guesses." };
}

// Artison on 18th: six storeys in gray and white boards with iron balconies, red frames round the balconies at the ends, two courts open to the alley.
const AY = [0.6, 4.1, 7.6, 11.1, 14.6, 18.1];
/** Red frames round one or more stacks of balconies, from the second floor up. */
function redFrame(w: Wallside, a: number, b: number, n: number, top: number, out = 1.5, low = 3.9): void {
  for (const p of Array.from({ length: n + 1 }, (_, i) => a + (i * (b - a)) / n)) w.op(p, low, 0.5, top - low, out, "fireRed");
  const rows = AY.slice(1).filter((y) => y > low - 0.5 && y + 2.4 < top); for (const y of [low, top - 0.5]) w.op((a + b) / 2, y, b - a, 0.6, out, "fireRed"); for (const y of rows.slice(1)) w.op((a + b) / 2, y - 0.35, b - a, 0.32, out - 0.04, "fireRed");
  for (const p of parts(a, b, n)) for (const y of rows) { w.win(p, y, 2.2, 2.4, { ...dark, cols: 2, deep: 0.2 }); w.op(p, y + 0.95, (b - a) / n, 0.07, out - 0.05, "ink", out - 0.11); w.op(p, y + 0.45, (b - a) / n, 0.05, out - 0.05, "ink", out - 0.1); }
}
function artison(): Lot {
  const u: P2 = [-198.2, -114.9], front = -10.4, W = 83.3, M = 18, D = 37.6, H = 21.8, k = shell("N", u, front), f = k.front(), l = k.left(), r = k.right(W), wings = [[0, 19], [36, 54], [72, W]] as const, plain = { ...dark, cols: 2 };
  const stack = (w: Wallside, p: number): void => { for (const y of AY) w.win(p, y, 2.0, 2.4, { ...dark, cols: 2 }); for (const y of AY.slice(1)) balcony(w, p, y, 2.9, 1.3); };
  f.op(69, 3.4, 28.6, H - 3.4, 0.05, "ash"); redFrame(f, 60.7, 69.2, 2, 19.2); redFrame(f, 74, 79.6, 1, 19.2);
  // the corner over Chet Atkins: two bays pushed out, held by red jambs and one red beam
  for (const [w, a, e] of [[k.front(-1.1), -3.3, 4.8], [k.left(-3.3), -1.1, 7.3]] as const) { for (const y of AY.slice(1)) { w.win((a + e) / 2, y, 5, 2.5, { ...dark, cols: 4, deep: 0.2 }); w.op((a + e) / 2, y - 0.3, e - a - 1.4, 0.2, 1, "slate"); w.op((a + e) / 2, y + 0.95, e - a - 1.4, 0.07, 1, "ink", 0.93); w.op((a + e) / 2, y + 0.45, e - a - 1.4, 0.05, 1, "ink", 0.93); } w.op(a + 0.35, 3.4, 0.7, 19.6, 1, "fireRed"); w.op(e - 0.35, 3.4, 0.7, 19.6, 0.8, "fireRed"); w.op((a + e) / 2, 22.2, e - a, 1, 1.1, "fireRed"); }
  grid(f, [8.2, 10.4], AY, 1.3, 1.7, plain); for (const p of [16.4, 23.4, 30.4, 37.4, 44.4, 51.4]) stack(f, p); grid(f, [19.9, 26.9, 33.9, 40.9, 47.9, 55], AY.slice(1), 1.4, 1.7, plain);
  const dk = [69.2, 71.8, 81.6]; grid(f, dk, AY.slice(1), 1.3, 1.7, { ...plain, deep: 0.2 }); 
  // the street floor: shop glass between the frames, a tall entry with a canopy
  for (const p of [3.5, 60.4, 65, 70.6, 76.8]) f.win(p, 0.5, 3.6, 2.5, { ...dark, cols: 3 }); f.op(12.4, 0, 2.0, H + 1.4, 0.5, "gray");
  for (const p of [19.9, 26.9, 40.9, 47.9]) f.win(p, 0.6, 1.8, 2.2, plain);
  { const ps = parts(1.5, D - 1.5, 9); ps.forEach((p, i) => { if (i % 3 === 1) stack(r, p); else grid(r, [p], AY, 1.4, 1.7, plain); }); }
  // Chet Atkins Place: a red corner, paired balconies, a wide red frame over the mouth of the garage
  grid(l, [9.4, 19.6, 23.4, 35.6], AY, 1.3, 1.7, plain); for (const p of [11.8, 15.6]) stack(l, p); redFrame(l, 25.6, 33.6, 2, 20.9, 0.9, 7.1); grid(l, [27.6, 31.6], [4.1], 2.2, 2.2, { ...plain, deep: 0.2 }); l.op(29.6, 0.05, 6, 2.9, 0.06, "ink");
  for (const w of [l, r]) w.op(D / 2, H - 0.3, D, 0.4, 0.12, "trimWhite");
  for (const [a, e] of wings) grid(k.back(D), parts(a + 0.6, e - 0.6, 4), AY, 1.5, 1.7, plain);
  for (const [a, e] of [[19, 36], [54, 72]] as const) { grid(k.back(M), parts(a + 1, e - 1, 4), AY, 1.5, 1.7, plain); for (const w of [k.right(a), k.left(e)]) { grid(w, [21, 31.5], AY, 1.5, 1.7, plain); stack(w, 26); } }
  return { id: "way/592153809", name: "Artison on 18th", side: "N", u, front, depth: M, height: H, wall: "chalk", cover: 0, blocks: [...wings.map((x) => ({ x, back: [M, D] as const, top: H, wall: "chalk" as Wall })), { x: [-3.3, 4.8], back: [-1.1, 7.3], y0: 3.4, top: 23.2, wall: "chalk" as Wall }], outline: ring("N", u, front, [[0, 0], [W, 0], [W, D], [72, D], [72, M], [54, M], [54, D], [36, D], [36, M], [19, M], [19, D], [0, D]]),
    windows: [], doors: [{ x: 33.9, w: 2.0, h: 2.5, name: "Artison on 18th" }], ops: [noRoofKit, ...k.ops, box(33.9, 2.95, 5, 0.3, 1.2, "ink"), box(W / 2, H - 0.2, W + 0.1, 0.4, 0.14, "trimWhite"), unit(12.4, H, 2, 3, 2.4, 3.6, "white"), // condensers: two long rows over the corridor, shorter ones out over each wing; vents along the edges
      ...parts(8, 81, 46).flatMap((x, i) => (i % 9 === 8 ? [] : [unit(x, H + 0.05, 8.6, 1, 0.95, 1.1, "steel"), ...(i % 5 ? [unit(x, H + 0.05, 11, 1, 0.95, 1.1, "steel")] : [])])), ...parts(12.6, 34, 14).flatMap((z, i) => [unit(7.6, H + 0.05, z, 1.1, 0.95, 1, "steel"), ...(i < 10 ? [unit(10, H + 0.05, z + 2, 1.1, 0.95, 1, "steel")] : []), ...(i % 7 < 5 ? [unit(44.6, H + 0.05, z + 0.6, 1.1, 0.95, 1, "steel"), unit(46.8, H + 0.05, z + 0.6, 1.1, 0.95, 1, "steel")] : []), ...(i % 6 < 4 ? [unit(80.6, H + 0.05, z, 1.1, 0.95, 1, "steel")] : [])]),
      ...parts(20, 78, 9).flatMap((x) => [unit(x, H + 0.05, 3.4, 0.4, 0.5, 0.4, "slate"), unit(x + 2, H + 0.05, 15.4, 0.4, 0.5, 0.4, "slate")]), ...wings.map(([a]) => unit(a + 2, H, 36, 2.4, 0.9, 2, "roofTin")), unit(79.6, H, 3.4, 6.6, 0.3, 6.6, "trimWhite"), unit(41.7, H, 9, 83.2, 0.12, 18.2, "trimWhite"), ...wings.map(([a, e]) => unit((a + e) / 2, H, 27.6, e - a, 0.12, 20, "trimWhite")), unit(0.75, 23.2, 3.1, 8.1, 0.1, 8.4, "trimWhite"),
      ...[[19, -1], [36, 1], [54, -1], [72, 1]].map(([x, s]): Op => ({ k: "ramp", pts: s! < 0 ? [[x!, -18], [x! + 2.4, -18], [x!, -20.4]] : [[x! - 2.4, -18], [x!, -18], [x!, -20.4]], tops: [H, H, H], deep: H - 5, tone: "chalk" })),
      unit(-1.7, -0.4, 3.4, 3, 0.7, 7, "plank"), ...parts(-3, 5, 5).map((x) => unit(x, -0.2, -3.4, 0.1, 1, 1.2, "steel")), unit(7.6, 3, -0.8, 0.2, 2.8, 1.2, "fireRed"),
      // the two courts, one floor up over the garage: dark pavers, planters, dining tables under a pergola in one, a fire pit with loungers in the other
      ...([[19, 36], [54, 72]] as const).flatMap(([a, e]) => [unit((a + e) / 2, 0, 27.8, e - a, 5, 19.6, "stone"), unit((a + e) / 2, 5, 27.8, e - a, 0.08, 19.4, "slate"), unit((a + e) / 2, 5, 37.4, e - a, 1.2, 0.3, "steel"), ...[a + 1.4, e - 1.4].flatMap((x) => [22, 33].map((z) => unit(x, 5, z, 1.4, 1.5, 4, "moss")))]),
      unit(27.6, 5, 32, 5.6, 0.6, 7, "stone"), unit(27.6, 5.6, 32, 3, 0.25, 5.4, "ink"), ...parts(22.6, 32.6, 5).map((x) => unit(x, 5, 23, 0.9, 0.45, 1.9, "trimWhite")), ...[24, 31.4].map((x) => unit(x, 5, 27, 1.5, 0.75, 1.5, "plank")), unit(64, 5, 20.6, 3, 0.4, 1.8, "sky"),
      ...[59, 66.6].flatMap((x) => [25, 31.5].flatMap((z) => [unit(x, 5, z, 3.6, 0.76, 1.2, "plank"), unit(x, 5, z - 1.3, 3.4, 0.45, 0.5, "slate"), unit(x, 5, z + 1.3, 3.4, 0.45, 0.5, "slate")])), ...[60.4, 65].flatMap((x) => [20.6, 24].map((z) => unit(x, 5, z, 0.2, 2.7, 0.2, "ink"))), ...parts(60, 65.4, 6).map((x) => unit(x, 7.7, 22.3, 0.18, 0.2, 4.4, "ink")), unit(63, 5, 35, 4, 1, 1.2, "steel"),
      // the open garage toward the alley, beds on Chet Atkins and along the alley, patios on 18th
      ...([[19, 36], [54, 72]] as const).map(([a, e]) => unit((a + e) / 2, 1.4, 37.7, e - a - 1.4, 2.4, 0.12, "ink")), unit(-2.6, -0.4, 14, 2.4, 1.1, 20, "moss"), unit(-4.4, -0.4, 14, 0.8, 0.75, 22, "stone"), unit(-2.8, -0.4, 34.6, 2.8, 1.5, 5, "moss"), ...parts(2, 82, 13).filter((x) => x < 9 || x > 13).map((x) => unit(x, 0, 38.8, 4.2, x < 20 ? 0.7 : 1.5 + (Math.round(x) % 3) * 0.3, 1.1, "moss")), ...[19.9, 27, 41, 48, 55].map((x) => unit(x, -0.4, -1.4, 3, 1.1, 1, "moss"))],
    signs: [{ x: 33.9, y: 3.3, w: 4.4, h: 0.62, lines: ["ARTISON"], font: "tall", bg: "#23282c", ink: "#f4efe4", out: 0.3, neon: 0.7 }, { x: 62.7, y: 3.42, w: 6, h: 0.52, lines: ["GYM YOU WILL JOIN IN JANUARY"], font: "sans", bg: "#8f1f1c", ink: "#ffffff", out: 1.56, neon: 0.5 }], ...walls(k), note: "The street floor is behind trees: its glass and the door's place are guesses." };
}

// The office block across the street, from the laser scan and Google Earth: four tall floors of white panels, set back on a gray garage of three decks that
// is open to the lane. Dark glass round the south-west corner and along the top floor, and a tall gray bay in a white frame over 18th.
function whiteOffices(): Lot {
  const u: P2 = [-200.5, -112.4], front = 12, W = 88.1, D = 38.9, H = 33.3, P = 16.4, A = 4, E = 90, R = 84.9, F = 3.8, B = 39.2, C = 15.4, k = shell("S", u, front);
  const f = k.front(), up = k.front(F), bay = k.front(-0.5), l = k.left(), ul = k.left(A), r = k.right(W), glassEnd = k.right(E), ur = k.right(R), b = k.back(D), ub = k.back(B), OF = [17.3, 21.45, 25.6, 29.75], pane = { ...dark, deep: 0.22, cols: 2, glass: "stripGlassDark" as const };
  /** Dark glass from floor to floor in bays, with a pale line at each floor. */
  const curtain = (w: Wallside, a: number, e: number, ys: readonly number[], h = 3.7, line: Tone = "slate"): void => { const n = Math.max(1, Math.round((e - a) / 4.6)); for (const y of ys) { for (const p of parts(a, e, n)) w.win(p, y, (e - a) / n - 0.1, h, { ...dark, deep: 0.22, cols: Math.round((e - a) / n / 1.4), glass: "stripGlassDark", trim: 0.04 }); w.op((a + e) / 2, y + h, e - a, 0.4, 0.14, line); } };
  // the office floors
  grid(up, parts(A + 0.6, 39.6, 9), OF.slice(0, 3), 2.7, 2.5, pane); curtain(up, A + 0.2, 39.8, [OF[3]!], 3); curtain(up, 61.2, E - 0.2, OF);
  grid(ul, parts(F + 0.6, B - 0.6, 7), OF.slice(0, 3), 2.9, 2.5, pane); curtain(ul, F + 0.2, B - 0.2, [OF[3]!], 3);
  grid(ub, parts(A + 3.8, R - 3.6, 15), OF, 3.2, 1.95, { ...pane, cols: 3 }); curtain(ub, A + 0.2, A + 3.4, OF); curtain(ub, R - 3.2, R - 0.2, OF);
  grid(ur, parts(C + 0.6, B - 0.6, 5), OF, 3.3, 2.7, pane); curtain(glassEnd, F + 0.2, C - 0.2, [0.6, ...OF], 3.7, "roofTin"); glassEnd.op((F + C) / 2, 4.5, C - F, 12.4, 0.12, "indigo"); for (const y of [7.4, 10.4, 13.4]) glassEnd.op((F + C) / 2, y, C - F, 0.14, 0.2, "slate"); for (const p of parts(F, C, 5)) glassEnd.op(p, 4.5, 0.12, 12.4, 0.2, "slate"); curtain(k.back(C), R + 0.2, E - 0.2, OF);
  // the bay over 18th
  for (const p of [40.6, 60.4]) bay.op(p, 3.4, 0.9, H - 3, 0.4, "slate"); bay.op(50.5, H - 0.5, 20.7, 0.9, 0.4, "slate"); for (const y of [6, 10, 14, 18, 22, 26]) for (const p of [44.6, 50.5, 56.4]) bay.op(p, y, 5.6, 3.8, 0.08, "gray"); bay.win(50.5, 7, 3, 24, { ...dark, deep: 0.22, cols: 2, glass: "stripGlassDark" });
  // the garage: slate panels with bands of windows on 18th and Chet Atkins, open decks to the lane, blank to the north
  const low = [4.7, 8.6, 12.5]; f.op(75.2, 0, 24, 13.6, 0.12, "indigo"); for (const y of [3.6, 7.2, 10.8]) f.op(75.2, y, 24, 0.14, 0.2, "slate"); for (const p of parts(63.2, 87.2, 8)) f.op(p, 0, 0.12, 13.6, 0.2, "slate"); curtain(f, 63.4, W - 0.3, [13.7], 2.4, "roofTin"); grid(f, parts(1.5, 39, 8), low, 3.5, 1.5, { ...dark, deep: 0.22, cols: 3 }); grid(f, parts(62, 66, 1), low, 3, 1.5, { ...dark, deep: 0.22, cols: 3, glass: "stripGlassBlue" }); for (const p of parts(2, 38, 6)) f.win(p, 0.6, 4.6, 2.6, { ...dark, deep: 0.22, cols: 4 });
  grid(r, parts(C + 0.6, D - 0.4, 5), low, 3.9, 1.6, { ...dark, deep: 0.22, cols: 3, glass: "stripGlassBlue" }); grid(r, parts(C + 0.6, D - 0.4, 5), [0.5], 4, 3.1, { ...dark, deep: 0.22, cols: 4 }); for (const p of [C + 0.4, ...[1, 2, 3, 4].map((i) => C + 0.6 + (i * (D - C - 1)) / 5), D - 0.4]) r.op(p, 0, 0.9, 5, 0.4, "blush"); r.op((C + D) / 2, 4, D - C, 0.9, 0.36, "blush"); for (const y of [3.7, 7.6, 11.5, 15.4]) r.op((C + D) / 2, y, D - C, 0.35, 0.16, "roofTin");
  b.op(41.6, 1, 76, P - 1.4, 0.03, "slate"); for (const y of [3.4, 7.6, 11.6]) b.op(41.6, y, 76.6, 1.5, 0.3, "chalk"); b.op(41.6, 14.2, 76.6, 2.2, 0.32, "chalk"); for (const p of parts(3.6, 79.6, 14)) b.op(p, 0, 0.6, P, 0.4, "chalk"); for (const y of [4.9, 9.1]) for (let i = 0; i < 52; i++) b.op(6 + i * 0.98, y + i * 0.066, 1.04, 0.6, 0.26, "concrete"); b.op(68, 0, 22.4, 6.5, 0.5, "ash"); b.op(75.6, 1.6, 1.6, 2.5, 0.56, "trimWhite"); grid(b, parts(80.4, W - 0.6, 2), low, 3, 1.5, { ...dark, deep: 0.22, cols: 3, glass: "stripGlassBlue" });
  l.op(D / 2, P - 0.5, D, 0.5, 0.12, "roofTin"); f.op(50.5, 0.05, 6.4, 3.1, 0.06, "ink"); f.op(50.5, 3.2, 7.2, 0.4, 0.5, "concrete");
  const edge = (x: number, back: number, w: number, d: number): Op => unit(x, H, back, w, 0.5, d, "trimWhite");
  return { id: "way/771221833", name: "18th & Chet Offices", side: "S", u, front, depth: D, height: P, tall: 38.2, wall: "ash", cover: 0, windows: [], doors: [{ x: 81, w: 2.2, h: 2.5, name: "18th & Chet Offices" }],
    blocks: [{ x: [A, R], back: [F, B], y0: P, top: H, wall: "chalk" }, { x: [R, E], back: [F, C], y0: 0, top: H, wall: "glass" }, { x: [40.2, 60.8], back: [-0.5, F], y0: 3.4, top: H, wall: "slate" }, { x: [52.6, 71], back: [20.6, 27], y0: H, top: 38, wall: "silver" }, { x: [61, 66.4], back: [14, 20.6], y0: H, top: 38, wall: "silver" }, { x: [66.4, 71], back: [17.6, 20.6], y0: H, top: 38, wall: "silver" }],
    ops: [noRoofKit, ...k.ops, box(81, 2.95, 7, 0.35, 1.3, "steel"), edge(44.45, 21.5, R - A + 0.3, B - F + 0.3), edge(87.3, 9.6, 5.5, C - F + 0.3), unit(61.8, 38, 23.8, 18.6, 0.2, 6.6, "trimWhite"), unit(63.7, 38, 17.3, 5.6, 0.2, 6.8, "trimWhite"), unit(68.7, 38, 19.1, 4.8, 0.2, 3.2, "trimWhite"),
      // the walled yard with two fans beside the penthouse, stubs on the roof, stall lines on the open deck
      ...[[51.6, 14.1, 19, 0.25], [47.4, 26.9, 10.6, 0.25], [42.1, 20.5, 0.25, 13]].map(([x, d, w, e]) => unit(x!, H, d!, w!, 3.7, e!, "silver")), unit(57, H + 0.5, 17.4, 7, 2, 4.4, "steel"), unit(45.4, H + 0.5, 18, 3, 2.2, 4, "trimWhite"), unit(50, H + 0.5, 23.6, 3, 2.4, 3, "roofTin"), ...[55.2, 58.8].map((x): Op => ({ k: "tank", x, y: H + 2.5, back: 17.4, r: 1.6, h: 0.3, tone: "slate" })), unit(39, H + 0.5, 21, 1.4, 1, 1.4, "steel"), unit(38.6, H + 0.5, 24, 0.5, 2.4, 0.5, "steel"),
      ...parts(8, 80, 8).flatMap((x) => [11, 32].map((d) => unit(x, H + 0.5, d, 0.35, 0.4, 0.35, "steel"))), unit(2, P, 21, 3.6, 0.08, 34, "stone"), ...parts(5, 38, 12).map((d) => unit(2, P + 0.08, d, 3.4, 0.03, 0.14, "trimWhite")), unit(86.6, P, 27.4, 2.8, 0.08, 22, "stone"), // along the lane: two dumpsters, the transformer in its bed, a pad, a walled yard at the corner; trees' beds on 18th
      ...[64.8, 69.2].map((x) => unit(x, 0.6, 41.4, 3, 2.7, 1.9, "green")), unit(30.4, 0.5, 42, 5.5, 4.2, 2.2, "trimWhite"), unit(30.4, 0.5, 42, 7.4, 2.3, 4, "stone"), unit(23.8, 0.4, 41.6, 3, 2.8, 2.2, "concrete"), unit(82.6, 0, 43.4, 11, 3.6, 0.3, "ash"), unit(77.2, 0, 41.4, 0.3, 3.6, 4, "ash"), unit(82, 0, 41, 2.2, 3, 1.6, "steel"), ...parts(8, 84, 8).map((x) => unit(x, -0.3, -2.6, 3.2, 0.7, 1.3, "moss")),
      unit(0.15, P, 19.4, 0.3, 0.9, D, "ash"), unit(W - 0.15, P, 27.4, 0.3, 0.9, D - C, "ash")],
    signs: [{ x: 84, y: 9.4, w: 3.6, h: 2.4, lines: ["EY"], shape: "letters", bg: "transparent", ink: "#ffffff", out: 0.34, neon: 0.8 }, { x: 8.4, y: 30.4, w: 6.4, h: 1.5, lines: ["WeWork"], shape: "letters", bg: "transparent", ink: "#ffffff", out: -3.3, neon: 0.8 }, { x: 81, y: 3.36, w: 6.4, h: 0.6, lines: ["OFFICES, MOSTLY MEETINGS"], font: "sans", bg: "#1b2a31", ink: "#d9f2f0", out: 0.24, neon: 0.6 }, { x: 50.5, y: 3.24, w: 3.4, h: 0.34, lines: ["PARKING"], bg: "#1f4a7a", ink: "#ffffff", out: 0.56, neon: 0.5 }], ...walls(k), note: "The name is ours: nothing on the map says who is in it. The street floor on 18th stands in shadow in the pictures." };
}


// Two sheds behind the bars at Division and 19th: a long lean-to and a tall narrow store of white sheet.
function lowShed(): Lot {
  const u: P2 = [-25, -19.8], front = 7.6, W = 5.2, D = 13.1, H = 3.0, k = shell("S", u, front), r = k.right(W);
  r.door(3, 1.1, 2.1, "Bar storage"); grid(r, [7, 10.4], [1.4], 1.2, 0.7, { ...dark, cols: 2 }); for (let i = 0; i < 9; i++) r.op(0.4 + i * 1.53, 0, 0.12, H, 0.05, "steel");
  return { id: "way/820346883", name: "Bar storage", side: "S", u, front, depth: D, height: H, wall: "white", cover: 1, windows: [], doors: [], ops: [...k.ops, unit(W / 2, H + 0.02, D / 2, W + 0.5, 0.14, D + 0.5, "steel"), unit(W / 2, H + 0.16, 4, 2.2, 0.5, 2.4, "steel")], signs: [], ...walls(k), note: "Only its roof and one long side can be seen." };
}
function tallShed(): Lot {
  const u: P2 = [-16.1, -10.4], front = 10.4, W = 5.7, D = 10.3, H = 5.6, k = shell("S", u, front), l = k.left(), f = k.front(), r = k.right(W);
  r.door(2.4, 1.1, 2.1, "The tall shed"); for (const w of [l, r]) { grid(w, [5, 8], [3.6], 0.9, 1.2, { ...light, cols: 1 }); for (let i = 0; i < 7; i++) w.op(0.5 + i * 1.55, 0, 0.14, H, 0.06, "steel"); } f.win(W / 2, 3.4, 1.2, 1.4, light); f.op(W / 2, 0.05, 2.6, 2.5, 0.06, "steel"); r.op(2.4, 2.4, 2.2, 0.14, 1.0, "green");
  return { id: "way/820346887", name: "The tall shed", side: "S", u, front, depth: D, height: H, wall: "white", windows: [], doors: [], ops: [noRoofKit, ...k.ops, ...pitched(0, W, H, 1.3, 0, D, "steel", "white", 0.3)], signs: [], ...walls(k), note: "What it is used for is not known." };
}

export const CAMPUS_EAST: readonly Strip[] = [
  { id: "EighteenthNorth", name: "18th Avenue South below Division", frame: EIGHTEENTH, lots: [market(), ...houses.map(house), townhouses("way/683962465", "Brick townhouses, north row", [-92.2, -68.2], 3, "right", 3), townhouses("way/683962466", "Brick townhouses, south row", [-112.2, -94], 2, "left", 1)], replaces: ["way/683936778"], // torn down before October 2025: a gravel lot
    ground: [...houses.map(walk), g("lot-market", "road", 47, 63, -52, -8), g("lot-wax", "road", 27, 47, -54, -26), g("lot-803", "road", -20.6, 11.4, -47, -9), { id: "lot-gravel", kind: "slab", ring: [[22.8, -57], [33.6, -45.6], [25, -26.6], [11.8, -26.6], [11.8, -48]] }, g("pad-803", "slab", 12.4, 23.8, -14.2, -8.2), g("chord-patio", "plaza", -33.6, -22, -15.4, -5), g("lot-walk", "plaza", -20.6, 47, -9.6, -5)], cars: [{ from: [-15.6, -13], to: [-15.6, -45], turn: 0, every: 2.7, skip: [2, 6, 7] }, { from: [6.6, -13], to: [6.6, -45], turn: 0, every: 2.7, skip: [1, 9] }, { from: [55.5, -14], to: [55.5, -31], turn: 0, every: 2.9, skip: [1, 4] }, { from: [31, -44], to: [44, -44], turn: 90, every: 2.9, skip: [1, 2] }] },
  { id: "AlleyFlats", name: "The alley west of 18th", frame: ALLEY, lots: [alleyFlats(), stairTower()], replaces: [] },
  { id: "Eighteenth18Chet", name: "18th Avenue South at Chet Atkins Place", frame: EIGHTEENTH, lots: [artison(), whiteOffices()], replaces: [], ground: [g("artison-walk", "plaza", -198.2, -114.9, -10.4, -5.6), g("artison-corner", "plaza", -204, -198.2, -10.4, -5.6), g("artison-apron", "plaza", -208, -198.3, -44, -36.2), g("artison-south", "plaza", -205.6, -198.3, -36.2, -10.4), g("artison-alley", "plaza", -198.2, -114.9, -50, -48), g("chet-lane", "plaza", -200.5, -158.4, 51.2, 57.4), g("chet-lane-north", "plaza", -158.4, -126, 51.2, 53), g("chet-apron", "plaza", -126, -113, 51.2, 57.4), g("chet-front", "plaza", -200.5, -112.4, 6.4, 12), g("chet-corner", "plaza", -204.4, -200.5, 6.4, 56.4)] },
  { id: "UniversitySquare", name: "University Square", frame: SQUARE, lots: [universitySquare()], replaces: [],
    ground: [g("square-lot-east", "road", -23.6, 6, 34, 50.6), g("square-lot-north", "road", 37, 55, -27, 3.4), g("square-north-walk", "plaza", 34.4, 36.6, -28, 2.6), { id: "square-ramp", kind: "slab", ring: [[48, -33.4], [43, -34.9], [38.5, -36.4], [34.4, -36.7], [34.4, -31.1], [38, -30.9], [42.5, -29.4], [48, -27.7]] }, { id: "square-pool", kind: "pool", ring: [[-30.4, 36.5], [-30.4, 41.5], [-33.4, 41.9], [-38.4, 37.7], [-43.8, 31.5], [-42, 28.9], [-37, 29.9], [-35.6, 34.5]] }, { id: "square-pool-deck", kind: "slab", ring: [[-34.3, 19.0], [-44.5, 19.0], [-47.6, 29.9], [-35.6, 44.6], [-26.3, 44.6], [-26.3, 34.7], [-34.3, 34.7]] }, { id: "square-apron", kind: "plaza", ring: [[36.5, 2.7], [13.5, 31.6], [17.4, 34.8], [40.4, 5.9]] }, g("square-court", "lawn", -34, 10, -30, 13), g("square-walk", "plaza", 8.6, 10.8, -30, 13), g("square-drive", "plaza", -8, 8.6, -4, 2.6)],
    cars: [{ from: [3.4, 38], to: [-18, 38], turn: 90, every: 2.8, skip: [1, 4, 6] }, { from: [3.4, 47.8], to: [-18, 47.8], turn: 90, every: 2.8, skip: [0, 3, 5] }, { from: [40, -24], to: [40, 0], turn: 0, every: 2.7, skip: [2, 5, 7] }, { from: [52, -24], to: [52, 0], turn: 0, every: 2.7, skip: [1, 3, 4, 6, 8] }] },
  { id: "BarSheds", name: "Behind the bars of 19th", frame: SHEDS, lots: [lowShed(), tallShed()], replaces: [] },
];
