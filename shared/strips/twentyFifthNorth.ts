import { awning, box, type Lot, type Op, type Win } from "../broadway/kit";
import { dark, floors, letters, pitched, stand, steps, unit } from "./kitParts";
import type { Strip } from "./index";

// 25th Avenue North beside Centennial Park: the tennis halls of the Sportsplex (the main building is shared/fitCentennialSportsplex.ts), the apartments and the eye
// surgery center across Brandau Place, and TriStar Centennial with its garage on Patterson Street. Outlines are the map's, looks and heights Google
// Earth's October 2025 scan (the lidar grid stops south of here). Names from the scan's own labels and the lettering on the walls.

// ------------------------------------------------------------------- the Sportsplex tennis halls, seen from the park: x runs north to south
const tennis: Lot = {
  id: "way/347331064", name: "Sportsplex indoor tennis", side: "S", u: [121.9, 161.6], front: 31.1, depth: 76.2, height: 6.3, wall: "sky",
  windows: [], doors: [{ x: 30.4, w: 1.9, h: 2.4, name: "Sportsplex indoor tennis" }],
  ops: [...pitched(0, 39.7, 6.3, 3.3, 0, 76.2, "trimWhite", "sky"), ...steps(1.6, 3.04, 13).map((x) => box(x, 0.4, 0.07, 6, 0.07, "slate")), box(19.85, 0, 39.7, 0.5, 0.1, "concrete"), awning(30.4, 2.6, 3, "slate", 1.2, 0.5), ...[8, 31.7].map((x) => box(x, 5.4, 0.6, 0.3, 0.7, "trimCream"))],
  signs: [letters(19.8, 6.7, 11, 1.3, "INDOOR TENNIS", "#f4f1e8", 0.6, 0.8)],
  flank: { at: "right", windows: floors(steps(5.9, 5.85, 12), [4.4], 2.2, 0.7, { cols: 3 }), ops: [box(38, 0, 76.2, 0.5, 0.08, "concrete"), ...steps(3, 5.85, 13).map((x) => box(x, 0.4, 0.07, 5.6, 0.07, "slate")), box(60, 0, 2.4, 2.5, 0.1, "trimWhite")] },
};
const club: Lot = {
  id: "way/347331063", name: "Sportsplex tennis center", side: "S", u: [99.3, 138.7], front: 112.6, depth: 26.8, height: 7.4, wall: "sky", windows: [], doors: [],
  ops: [...steps(2, 2.95, 13).map((x) => box(x, 0.4, 0.07, 6.8, 0.07, "slate")),
    // the stands round the pickleball courts to the north, open steel benches
    ...stand(-35.9, 3.0, 17, 4.3, 5, "back"), ...stand(-16.6, 3.1, 17, 4.4, 5, "back"), ...stand(-52.9, 12.8, 5.2, 14, 5, "right"), ...stand(-53, 28.4, 5.4, 14, 5, "right"), ...stand(-26.4, 37.2, 37, 6.6, 7, "front")],
  signs: [],
  flank: { at: "right", doors: [{ x: 21, w: 2.2, h: 2.4, name: "Sportsplex tennis center" }],
    windows: [{ x: 3.9, y: 0.8, w: 5.6, h: 1.7, cols: 5, ...dark }, { x: 9.9, y: 0.8, w: 5.6, h: 1.7, cols: 5, ...dark }, { x: 15.6, y: 0.8, w: 4.4, h: 1.7, cols: 4, ...dark }, { x: 6.9, y: 4.3, w: 11.6, h: 0.95, cols: 10, ...dark }, { x: 19.6, y: 4.3, w: 11.6, h: 0.95, cols: 10, ...dark }],
    ops: [...pitched(0, 26.8, 7.4, 2.7, 0, 39.4, "trimWhite", "sky"), box(13.4, 2.75, 26.8, 0.3, 0.2, "trimWhite"), box(13.4, 3.9, 26.8, 0.25, 0.14, "trimWhite"), box(13.4, 5.4, 26.8, 0.25, 0.14, "trimWhite"), box(21, 2.75, 5.6, 0.35, 3.4, "trimWhite"), ...[18.5, 23.5].map((x): Op => ({ k: "tank", x, y: 0, back: -3.1, r: 0.12, h: 2.75, tone: "trimWhite" }))],
    signs: [letters(13.4, 6.0, 12, 1.0, "TENNIS CENTER", "#f4f1e8", 0.14, 0.8)] },
  note: "The stands north of it are drawn as open benches; the map has them as five buildings",
};
export const SPORTSPLEX: Strip = { id: "SportsplexTennis", name: "Sportsplex tennis halls", frame: { grid: 347, x: -678.97, z: 171, curb: () => 0, paved: false }, lots: [tennis, club], replaces: ["way/347331058", "way/347331059", "way/347331060", "way/347331061", "way/347331062"] };

// --------------------------------------------------------------------------- 25th Avenue at Brandau Place, seen from the park: x runs north to south
// Hospitality House: brick and white panels, three floors, its name on the end wall by the parking lot.
const HF = [0.9, 4.0, 7.1], hospitality: Lot = {
  id: "way/662268998", name: "Hospitality House", side: "S", u: [55.9, 125.8], front: 109.4, depth: 20.4, height: 9.9, wall: "red", outline: [[55.9, 109.4], [125.8, 109.4], [125.8, 129.8], [115.4, 129.8], [115.4, 122.6], [99.9, 122.6], [99.9, 127.6], [85.3, 127.6], [77.7, 135.3], [72.1, 135.3], [66.9, 129.8], [55.9, 129.8]],
  blocks: [{ x: [0, 26], back: [0, 13], y0: 9.9, top: 10.5, wall: "white" }],
  windows: floors(steps(3.4, 4.2, 16), HF, 1.5, 1.7, { cols: 2 }), doors: [{ x: 35, w: 2.0, h: 2.4, name: "Hospitality House" }],
  ops: [...[[9, 14], [30, 11], [52, 14]].map(([x, w]) => box(x!, 3.4, w!, 6.5, 0.12, "white")), box(35, 0, 69.9, 0.5, 0.12, "concrete"), box(35, 9.6, 69.9, 0.4, 0.2, "trimWhite"), box(35, 2.7, 5, 0.3, 2.2, "trimWhite"), ...[33, 37].map((x): Op => ({ k: "tank", x, y: 0, back: -2, r: 0.12, h: 2.7, tone: "trimWhite" })), unit(20, 10.5, 7, 3, 1.4, 2.4), unit(46, 9.9, 8, 3, 1.2, 2.4), unit(60, 9.9, 7, 2.4, 1.1, 2)],
  signs: [letters(35, 3.2, 7, 0.7, "HOSPITALITY HOUSE", "#f4efe2", 2.24, 0.7)],
  flank: { at: "right", windows: [...floors([7.0], HF.slice(1), 1.5, 1.7, { cols: 2 }), ...floors([12.6, 17.4], HF.slice(1), 1.6, 1.8, { cols: 2 }), { x: 5.6, y: 0.9, w: 1.4, h: 1.4, cols: 2, ...dark }], ops: [box(15.2, 3.4, 10.4, 6.5, 0.12, "white"), box(10.2, 9.6, 20.4, 0.4, 0.2, "trimWhite")], signs: [{ x: 3.4, y: 7.4, w: 4.6, h: 1.5, lines: ["HOSPITALITY", "HOUSE"], bg: "#f6f4ee", ink: "#7a2430", out: 0.14, neon: 0.5 }] },
};
const shingled: Lot = {
  id: "way/662268991", name: "Brandau Place office", side: "S", u: [111.2, 132], front: 145.2, depth: 17.8, height: 4.2, wall: "white",
  windows: floors([3, 6.6, 14.2, 17.8], [0.9], 1.4, 1.8, { panes: "sash", frame: "white", trim: 0.1, cols: 2 }), doors: [{ x: 10.4, w: 1.6, h: 2.3, name: "Brandau Place office" }], signs: [],
  ops: [...[0, 1, 2, 3].map((i) => unit(10.4, 4.1 + i * 0.75, 8.9, 22 - i * 1.7, 0.78, 19 - i * 1.7, "slate")), unit(10.4, 7.0, 8.9, 15.4, 0.35, 12.4, "trimWhite"), ...[5, 15.8].map((x) => unit(x, 4.9, 1.1, 1.9, 1.7, 2.6, "trimWhite")), box(10.4, 2.6, 4, 0.25, 1.4, "trimWhite"), unit(9, 7.3, 8, 1.6, 0.9, 1.6)],
  flank: { at: "left", windows: floors([3, 8.9, 14.8], [0.9], 1.4, 1.8, { panes: "sash", frame: "white", trim: 0.1, cols: 2 }) },
};
export const TWENTY_FIFTH: Strip = { id: "TwentyFifthNorth", name: "25th Avenue North", frame: { grid: 329, x: -550, z: -25, curb: () => 6, paved: false }, lots: [hospitality, shingled], replaces: [],
  cars: [{ from: [46, 112], to: [46, 128], every: 2.8, turn: 90, skip: [2] }, { from: [34, 112], to: [34, 128], every: 2.8, turn: 90, skip: [0, 4] }] };

// ----------------------------------------------------------------------- TriStar Centennial's garage, seen from 23rd Avenue: x runs south to north
// The map has only a stepped part of it. This outline is the roof on the city aerial of 2026: 140 m along the street, 109 m deep on its north
// side, the south west corner of it open, the far corner cut off. Looks from Google Earth of October 2025.
const GA = { south: 0, inner: 52, north: 139, shallow: 51, cut: 93, turn: 123, deep: 109, top: 22.5 } as const;
const DK = [5.8, 9.5, 13.1, 16.8, 20.0], glassTower = (x: number, w: number, y0 = 0.9): Win[] => steps(y0, 1.82, Math.round((24.6 - y0) / 1.82)).map((y): Win => ({ x, y, w, h: 1.78, cols: Math.round(w / 1.2), panes: "pane", frame: "white", trim: 0.05, glass: "stripGlassTeal" }));
/** Ground outside the garage over its street floor, m: it falls from the south end to the north. */
const gaGround = (x: number): number => { const K = [[-8, 5.7], [0, 5.5], [20, 2.9], [40, 1.4], [53, 0.6], [70, -0.1], [90, -1.2], [110, -3], [125, -3.6], [150, -4]] as const, n = Math.max(1, K.findIndex(([k]) => k >= x)), [a, y] = K[n - 1]!, [b, z] = K[n]!; return y + ((z - y) * (x - a)) / (b - a); };
/** Open decks on a wall the front and flank do not cover: a slot and a concrete rail for every level, piers between that stand a little over the rail, and a pair of thin white posts in every bay. Along x at one depth, or along the depth at one x; out: which way is outside. */
const decksOn = (along: "x" | "back", at: number, from: number, to: number, out: 1 | -1, low = 1.8, every = 8.6): Op[] => {
  const m = (from + to) / 2, l = to - from, n = Math.max(1, Math.round(l / every)), put = (y: number, h: number, mid: number, len: number, d: number, tone: "slate" | "white" | "trimWhite"): Op => along === "x" ? unit(mid, y, at + (out * d) / 2, len, h, d, tone) : unit(at + (out * d) / 2, y, mid, d, h, len, tone);
  return [...[...(low < 1.8 ? [low] : []), 1.8, ...DK].flatMap((y) => [put(y, 1.25, m, l, 0.12, "slate"), put(y - 1.5, 1.5, m, l, 0.34, "white"), put(y + 1.25, 0.35, m, l, 0.2, "white")]), put(DK.at(-1)! + 1.6, 1.7, m, l, 0.34, "white"),
    ...Array.from({ length: n + 1 }, (_, i) => put(-4, GA.top + 5, from + (i * l) / n, 0.6, 0.6, "white")), ...Array.from({ length: n }, (_, i) => from + ((i + 0.5) * l) / n).flatMap((c) => [-0.4, 0.4].map((d) => put(low, DK.at(-1)! + 1.4 - low, c + d, 0.32, 0.68, "trimWhite")))];
};
/** The same decks for the walls the front and flank describe. */
const bays = (from: number, to: number, every: number): Op[] => { const n = Math.max(1, Math.round((to - from) / every)), l = to - from, m = (from + to) / 2; return [...[1.8, ...DK].flatMap((y) => [box(m, y, l, 1.25, 0.05, "slate"), box(m, y - 1.5, l, 1.5, 0.16, "white"), box(m, y + 1.25, l, 0.95, 0.12, "white")]), ...Array.from({ length: n + 1 }, (_, i) => box(from + (i * l) / n, 0, 0.7, GA.top, 0.36, "white")),
  ...Array.from({ length: n }, (_, i) => from + ((i + 0.5) * l) / n).flatMap((c) => [-0.4, 0.4].map((d) => box(c + d, 1.8, 0.32, DK.at(-1)! - 0.4, 0.6, "trimWhite"))), box((from + to) / 2, DK.at(-1)! + 1.4, l, 1.9, 0.3, "white"), ...Array.from({ length: n + 1 }, (_, i) => box(from + (i * l) / n, GA.top, 0.6, 1, 0.5, "white"))]; };
/** The cut corner, as solids on a slant: the deck itself, and its slots and rails off its face. */
const slant = (y: number, h: number, off: number, tone: "slate" | "white" | "stone"): Op => ({ k: "wedge", y, h, tone, pts: [[GA.turn, -GA.cut], [GA.turn, -(GA.deep + off * 1.6)], [GA.turn + off * 0.7, -(GA.deep + off * 0.7)], [GA.north + off * 0.7, -(GA.cut + off * 0.7)], [GA.north + off * 1.6, -GA.cut]] });
/** A stair tower over the roof line. */
const stair = (x: number, back: number, w: number, d: number, up = 3): Op => unit(x, -4, back, w, GA.top + up + 4, d, "blush");
/** A mulch bed with low shrubs, in short pieces down the slope. */
const mulch = (x0: number, x1: number, back: number, d: number): Op[] => { const n = Math.ceil((x1 - x0) / 5), l = (x1 - x0) / n; return Array.from({ length: n }, (_, i) => x0 + (i + 0.5) * l).flatMap((x) => [unit(x, gaGround(x) - 1.6, back, l, 1.8, d, "plank"), ...[-1.4, 1.2].map((q) => unit(x + q, gaGround(x) + 0.1, back + q * 0.3, 1.3, 0.7, 1.2, "green"))]); };
const garage: Lot = {
  id: "way/770792262", name: "TriStar Centennial garage", side: "N", u: [253, 392], front: 72.6, depth: GA.shallow, frontDepth: 43, height: GA.top, wall: "white", cover: 2,
  outline: [[253, -72.6], [392, -72.6], [392, -165.6], [376, -181.6], [305, -181.6], [305, -123.6], [253, -123.6]],
  blocks: [{ x: [0, 7], back: [43, GA.shallow], top: GA.top, wall: "white" }, { x: [7, 48], back: [43, GA.shallow], top: 19.3, wall: "white" }, { x: [48, GA.north], back: [43, GA.shallow], top: GA.top, wall: "white" }, { x: [GA.inner, GA.north], back: [GA.shallow, GA.cut], top: GA.top, wall: "white" }, { x: [GA.inner, GA.turn], back: [GA.cut, GA.deep], top: GA.top, wall: "white" }],
  windows: [...glassTower(73.5, 13), ...glassTower(125.5, 8), ...glassTower(136.4, 4.4), ...floors(steps(88, 7.6, 5), [1.2], 5.4, 0.8, { cols: 6 })], doors: [{ x: 95, w: 2.2, h: 2.5, name: "TriStar Centennial garage" }],
  ops: [...bays(5, 64.6, 8.6), ...bays(82.4, 119.6, 7.6), box(73.5, 0, 17, 27, 0.7, "white"), box(125.5, 0, 11, 27, 0.7, "white"), box(136.4, 0, 5.4, 26.4, 0.7, "white"), awning(95, 2.8, 16, "sky", 2.4, 0.5), awning(58, 3.4, 10, "sky", 2.4, 0.5),
    unit(73.5, GA.top, 3, 17, 4.5, 6.4, "white"), unit(125.5, GA.top, 3, 11, 4.5, 6.4, "white"), unit(136.4, GA.top, 1.8, 5.4, 3.9, 3.6, "white"), unit(122.3, GA.top + 1.1, 6.22, 3.2, 1.3, 0.1, "sky"), ...[[40, 25], [62, 34], [84, 58], [118, 57]].map(([x, b]) => unit(x!, GA.top, b!, 6, 0.8, 0.25, "white")), stair(1.6, 3, 5, 7.4), stair(0.9, GA.shallow - 2, 7, 6.6), stair(GA.inner - 0.4, GA.deep - 1.4, 2.6, 3.4, 3.2), unit(136.9, -4, 51, 4, 31, 13.4, "white"), unit(136.9, -4, 88.6, 4, 30, 8, "white"),
    // the open decks round the back, and the cut corner
    ...decksOn("x", GA.shallow, 4.8, GA.inner, 1), ...decksOn("back", GA.inner, GA.shallow, GA.deep - 3.2, -1), ...decksOn("x", GA.deep, GA.inner + 1.2, GA.turn, 1), ...decksOn("back", 0, 6.8, GA.shallow - 5.4, -1), ...decksOn("back", GA.north, 58, 84.4, 1, -1.9),
    slant(-4, GA.top + 4, 0.02, "white"), ...[-1.9, 1.8, ...DK].flatMap((y) => [slant(y, 1.25, 0.12, "slate"), slant(y - 1.5, 1.5, 0.34, "white"), slant(y + 1.25, 0.35, 0.2, "white")]), slant(DK.at(-1)! + 1.6, 0.9, 0.34, "white"), slant(GA.top, 0.24, 0.3, "stone"), { k: "wedge", y: GA.top, h: 1.1, tone: "white", pts: [[GA.turn, -(GA.deep + 0.45)], [GA.turn, -(GA.deep + 0.1)], [GA.north, -(GA.cut + 0.1)], [GA.north + 0.4, -(GA.cut + 0.35)]] },
    // the top deck: tan concrete, painted places, walls along both ramps, two blue courts behind a fence, lights on posts
    unit(69.5, GA.top, 21.8, 138.6, 0.06, 42.2, "stone"), unit(3.5, GA.top, 47, 6.8, 0.06, 7.8, "stone"), unit(93.5, GA.top, 47, 90.8, 0.06, 7.8, "stone"), unit(95.6, GA.top, 72, 86, 0.06, 42, "stone"), unit(87.5, GA.top, 101, 70, 0.06, 15.4, "stone"), ...steps(8, 17.2, 3).flatMap((b) => steps(8, 2.75, 45).filter((x) => (x < 63 || x > 84) && (b < 40 || x > 50)).map((x) => unit(x, GA.top + 0.06, b, 0.14, 0.06, 4.8, "trimWhite"))), ...steps(62, 16, 3).flatMap((b) => steps(58, 2.75, 28).filter((x) => x < 92 || x > 114 || b > 90).map((x) => unit(x, GA.top + 0.06, b, 0.14, 0.06, 4.8, "trimWhite"))),
    unit(27.5, GA.top, 42.9, 41, 1.1, 0.25, "white"), unit(27.5, 19.3, GA.shallow - 0.15, 41, 4.3, 0.3, "white"), unit(7.1, 19.3, 47, 0.25, 4.3, 8, "white"), { k: "ramp", pts: [[7.2, -43.2], [48, -43.2], [48, -50.7], [7.2, -50.7]], tops: [19.5, 22.5, 22.5, 19.5], deep: 0.6, tone: "stone" }, ...[63.8, 68.6].map((x) => unit(x, GA.top, 65.5, 0.25, 1.1, 65, "white")), unit(66.2, GA.top + 0.06, 65.5, 4.6, 0.08, 65, "gray"),
    ...[66.6, 78.6].map((b) => unit(105, GA.top + 0.06, b, 13.4, 0.12, 6, "blue")), ...[59.5, 85.7].flatMap((b) => [1.4, 2.9].map((y) => unit(105, GA.top + y, b, 20, 0.07, 0.07, "steel")).concat(steps(95, 5, 5).map((x) => unit(x, GA.top, b, 0.09, 3, 0.09, "steel")))), ...[95, 115].flatMap((x) => [1.4, 2.9].map((y) => unit(x, GA.top + y, 72.6, 0.07, 0.07, 26.2, "steel")).concat(steps(64.8, 5.2, 4).map((b) => unit(x, GA.top, b, 0.09, 3, 0.09, "steel")))),
    ...[[20, 20], [48, 20], [84, 20], [112, 20], [30, 33], [84, 42], [124, 46], [58, 88], [96, 96], [122, 84]].map(([x, b]) => unit(x!, GA.top, b!, 0.18, 6, 0.18, "steel")),
    // the covered bridge to the hospital, over 25th Avenue North: glass between white bars, a red banner on both sides
    unit(GA.north + 23, 7.8, 75.4, 46, 1, 4.6, "trimWhite"), unit(GA.north + 23, 8.8, 75.4, 45.8, 2.9, 4.2, "slate"), unit(GA.north + 23, 11.7, 75.4, 46, 0.9, 4.7, "trimWhite"), ...steps(GA.north + 1.4, 2.4, 19).map((x) => unit(x, 8.8, 75.4, 0.18, 2.9, 4.4, "trimWhite")), unit(GA.north + 24, 9.1, 75.4, 20, 2.2, 4.6, "awningRed"), unit(GA.north + 24, 9.9, 75.4, 17.6, 0.55, 4.72, "trimWhite"),
 // the north wall's foot, 4 m lower than the street: the ends of the glass strips, light canopies with small windows over them. As units, since
    // what is described on the flank slides down with the ground.
    ...([[51, 9], [88.6, 3]] as const).flatMap(([b, d]) => [unit(GA.north + 0.68, -2.9, b, 0.12, 3.8, d, "sky"), ...[-2.95, -1.1, 0.75].map((y) => unit(GA.north + 0.74, y, b, 0.12, 0.14, d + 0.3, "trimWhite")), ...[-0.5, -0.17, 0.17, 0.5].map((k) => unit(GA.north + 0.74, -2.9, b + k * d, 0.12, 3.8, 0.12, "trimWhite"))]),
    ...[13, 22, 31, 40, 62, 71, 80].flatMap((b) => [unit(GA.north + 1.3, -0.5, b, 2.3, 0.14, 8, "sky"), unit(GA.north + 0.75, -0.36, b, 1.2, 0.5, 8, "sky"), unit(GA.north + 2.4, -0.56, b, 0.14, 0.24, 8.1, "trimWhite"), ...[-2.6, 0, 2.6].map((d) => unit(GA.north + 0.4, 0.45, b + d, 0.1, 0.8, 1.5, "slate"))]),
    // the ground round it: mulch beds along the street and the park, the plant and the fenced yard at the south end, a row of small windows low on the park side
    ...mulch(4, 52, -2.4, 3.4), ...mulch(64, 101, -2.4, 3.4), ...mulch(54, 122, GA.deep + 2.6, 3.2), unit(-5.4, 4, 18.5, 3, 4.4, 9, "roofTin"), unit(-5.4, 4, 35, 3, 4.4, 10, "roofTin"), unit(-1.2, 3, 53.4, 5, 3.4, 4, "steel"), ...steps(57, 3, 21).map((x) => unit(x, 0.7, GA.deep + 0.38, 1.4, 0.8, 0.1, "ink"))],
  signs: [letters(73.5, 24.9, 15, 1.8, "TriStar Centennial", "#24466f", 0.9, 1, "#9fd0ff")],
  flank: { at: "right", windows: [...glassTower(51, 9), ...glassTower(88.6, 3)], ops: [box(51, -3.6, 13.4, 30.6, 0.6, "white"), box(88.6, -3.6, 8, 29.6, 0.6, "white"), ...bays(8, 44, 8.6), box(4, -3.6, 7.4, 30, 0.6, "white")],
    signs: [{ x: 26, y: 0.6, w: 7, h: 1.1, lines: ["VISITOR PARKING", "take your ticket with you"], bg: "#22384e", ink: "#ffffff", out: 0.4, neon: 0.5 }, { x: 4, y: 5, w: 2.4, h: 15, lines: [..."PARKING"], bg: "#6d7a86", ink: "#f2f2f0", tube: "#dfeaf2", out: 0.7, neon: 0.6 }, letters(51, 24.9, 11.5, 1.7, "TriStar Centennial", "#24466f", 0.85, 0.8, "#9fd0ff")] },
  extra: { doors: [{ face: "W", u: 304.7, at: -160, x: 0, y: 0.7, w: 1.8, h: 2.4, name: "TriStar Centennial garage, park side" }] },
  note: "Outline from the 2026 aerial, since the map has only part of it. Decks and floors from Google Earth",
};
export const PATTERSON: Strip = { id: "Patterson", name: "Patterson Street", frame: { grid: 329, x: -172.86, z: 201.6, curb: () => 5, paved: false }, lots: [garage], replaces: [],
  ground: [{ id: "tristar-drive", kind: "road", ring: [[306, -72.4], [316, -72.4], [316, -64], [306, -64]] }] };
