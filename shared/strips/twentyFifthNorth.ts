import { awning, box, type Lot, type Op, type Win } from "../broadway/kit";
import { dark, floors, letters, pitched, steps, tree, unit } from "./kitParts";
import type { Strip } from "./index";
import { noRoofKit, shell, type Wallside } from "./commonsEdge";

// 25th Avenue North beside Centennial Park: the tennis halls of the Sportsplex (the main building is shared/fitCentennialSportsplex.ts), the apartments and the eye
// surgery center across Brandau Place, and TriStar Centennial with its garage on Patterson Street. Outlines are the map's, looks and heights Google
// Earth's October 2025 scan (the lidar grid stops south of here). Names from the scan's own labels and the lettering on the walls.

// ------------------------------------------------------------------- the Sportsplex tennis halls, seen from the park: x runs north to south
const TE = { eave: 7.2, rise: 4.2 } as const, CL = { eave: 8.6, rise: 3.5 } as const;
/** A fence round a group of courts: corner points as x, back and the ground there. A dark windscreen below, rails and posts to three meters. */
const pen = (ring: readonly (readonly [number, number, number])[]): Op[] => ring.flatMap(([x0, b0, y0], i): Op[] => {
  const [x1, b1, y1] = ring[(i + 1) % ring.length]!, along = Math.abs(x1 - x0) > Math.abs(b1 - b0), dx = along ? 0 : 0.07, db = along ? 0.07 : 0, len = Math.hypot(x1 - x0, b1 - b0), n = Math.max(1, Math.round(len / 7));
  const bar = (top: number, deep: number, tone: "moss" | "slate"): Op => ({ k: "ramp", pts: [[x0 - dx, -(b0 - db)], [x1 - dx, -(b1 - db)], [x1 + dx, -(b1 + db)], [x0 + dx, -(b0 + db)]], tops: [y0 + top, y1 + top, y1 + top, y0 + top], deep, tone });
  return [bar(1.7, 1.75, "moss"), bar(3, 0.08, "slate"), bar(2.4, 0.05, "slate"), ...Array.from({ length: n }, (_, q) => unit(x0 + ((x1 - x0) * q) / n, y0 + ((y1 - y0) * q) / n - 0.3, b0 + ((b1 - b0) * q) / n, 0.12, 3.35, 0.12, "slate"))];
});
/** A net across a court whose long side runs along x. */
const net = (x: number, back: number, wide: number, y: number): Op[] => [unit(x, y - 0.1, back, 0.05, 0.95, wide, "ink"), unit(x, y + 0.85, back, 0.09, 0.1, wide, "trimWhite"), ...[-1, 1].map((e) => unit(x, y - 0.1, back + (e * wide) / 2, 0.12, 1.15, 0.12, "steel"))];
const mast = (x: number, back: number, y: number): Op[] => [unit(x, y - 0.4, back, 0.2, 10.4, 0.2, "steel"), unit(x, y + 9.9, back, 1.5, 0.3, 0.5, "trimWhite")];
/** Stands of pale aluminum on an open steel frame. low: the side toward the court. */
const bleacher = (x: number, back: number, w: number, d: number, rows: number, low: "left" | "right" | "front" | "back", y: number): Op[] => {
  const side = low === "left" || low === "right", first = low === "left" || low === "front", run = side ? w : d, len = side ? d : w, at = (q: number, a: number, h: number, up: number, t: number, l: number, tone: "silver" | "steel"): Op => (side ? unit(x + a, y + up, back + q, t, h, l, tone) : unit(x + q, y + up, back + a, l, h, t, tone));
  return [...Array.from({ length: rows }, (_, i): Op[] => { const r = first ? i : rows - 1 - i, a = ((i + 0.5) / rows - 0.5) * run; return [at(0, a, 0.1, 0.5 + r * 0.55, run / rows - 0.1, len, "silver"), at(0, a + (first ? 0.12 : -0.12), 0.08, 0.86 + r * 0.55, 0.3, len, "silver")]; }).flat(),
    ...Array.from({ length: Math.max(2, Math.round(len / 5)) + 1 }, (_, i): Op[] => { const q = -len / 2 + (len * i) / Math.max(2, Math.round(len / 5)); return [0.1, 0.5, 0.95].map((s) => at(q, (first ? s - 0.5 : 0.5 - s) * run, 0.5 + s * rows * 0.5 + 0.5, -0.5, 0.12, 0.12, "steel")); }).flat(), at(0, (first ? 0.49 : -0.49) * run, 0.08, rows * 0.55 + 1, 0.08, len, "steel")];
};
const tennis: Lot = {
  id: "way/347331064", name: "Sportsplex indoor tennis", side: "S", u: [121.9, 161.6], front: 31.1, depth: 76.2, height: TE.eave, wall: "frost",
  windows: [23, 25.4, 34, 36.4].map((x) => ({ x, y: 1, w: 1.5, h: 1.5, cols: 2, ...dark })), doors: [{ x: 30.4, w: 1.9, h: 2.4, name: "Sportsplex indoor tennis" }],
  ops: [noRoofKit, ...pitched(0, 39.7, TE.eave, TE.rise, 0, 76.2, "trimWhite", "frost"), ...steps(1.6, 3.04, 13).map((x) => box(x, 0.4, 0.07, 6.7, 0.05, "sky")), box(19.85, 0, 39.7, 0.5, 0.1, "concrete"), awning(30.4, 2.6, 3, "slate", 1.2, 0.5), ...[8, 31.7].map((x) => box(x, 6.2, 0.6, 0.3, 0.7, "trimCream")),
    // fences, nets and light masts of every outdoor court
    ...pen([[46.1, -36.5, 1.45], [82.3, -36.5, 2.32], [82.5, -1.9, 0.98], [46.8, -1.9, 0.24]]), ...pen([[4.5, -37, 1.57], [40.3, -37, 1.76], [40.9, -2.4, 0.09], [5, -2.4, 0.41]]), ...pen([[46.1, 3, 0.19], [82.8, 3, 1], [82.7, 35.8, 0.6], [46, 35.8, -0.22]]), ...pen([[45.7, 43.6, -0.31], [81.6, 43.1, 0.29], [82.1, 77.8, 0.17], [46.5, 78, -0.22]]),
    ...pen([[4, 127.8, 0.51], [39.7, 127.8, 0.56], [39.7, 189, 1.44], [4, 189, 1.25]]), ...pen([[-36.5, 127.7, -1.54], [0.1, 127.7, 0.49], [0.1, 160.3, 0.69], [-36.5, 160.3, -0.86]]),
    ...([[64.2, -28, 1.7], [64.6, -10.9, 1], [22.4, -28.4, 1.4], [22.8, -11.2, 0.8], [64.4, 11.2, 0.5], [64.4, 27.6, 0.3], [63.7, 51.9, 0], [64, 69, 0], [21.8, 136, 0.7], [21.8, 151.3, 0.9], [21.8, 166.2, 1.1], [21.8, 181.5, 1.3]] as const).flatMap(([x, b, y]) => net(x, b, 11.6, y)), ...([[-8.5, 0.2], [-28, -0.9]] as const).flatMap(([x, y]) => [132, 140.6, 148.6, 156.4].flatMap((b) => net(x, b, 6.6, y))),
    ...([[-31, 122.5, -0.9], [-11, 122.5, 0], [11, 122.5, 0.4], [34, 122.5, 0.5], [-27, 83, -0.4], [-11, 83, -0.3], [52, 80, -0.2], [64, 80, 0], [76, 80, 0.1], [52, 39.6, -0.2], [64, 39.6, 0], [76, 39.6, 0.3], [10, -0.6, 0.3], [23, -0.6, 0.2], [36, -0.6, 0.1], [52, 0.4, 0.2], [65, 0.4, 0.5], [76, 0.4, 0.8]] as const).flatMap(([x, b, y]) => mast(x, b, y)),
    // columnar evergreens along the hall, a dense row by the stadium, clipped shrubs, machines on their pads
    ...[68, 61, 50, 21].map((b): Op => ({ k: "tank", x: 42.6, y: -0.6, back: b, r: 1.35, h: 6.4, tone: "moss" })), ...steps(110, 2.6, 5).flatMap((b, i) => [20.6, 23.6].map((x): Op => ({ k: "tank", x: x + (i % 2) * 0.7, y: -0.2, back: b, r: 1.45, h: 5 + (i % 3) * 0.4, tone: "moss" }))), ...[108, 99].flatMap((b) => [unit(69, -0.4, b, 8, 0.75, 3, "brown"), ...steps(66, 2, 4).map((x): Op => ({ k: "tank", x, y: 0.1, back: b, r: 0.75, h: 1.1, tone: "moss" }))]), ...[53, 45, 23].flatMap((b) => [unit(-2.4, -0.5, b, 2.6, 0.7, 2.6, "concrete"), unit(-2.4, 0.2, b, 1.7, 1.6, 1.7, "steel")])],
  signs: [], note: "The front toward the park is behind trees in every picture: its door and four small windows are a guess",
  flank: { at: "right", windows: [], ops: [box(38, 0, 76.2, 0.5, 0.08, "concrete"), ...steps(3, 5.85, 13).map((x) => box(x, 0.4, 0.07, 6, 0.05, "sky")), box(38, 6.25, 76.2, 0.9, 0.1, "blush"), box(60, 0, 2.4, 2.5, 0.1, "trimWhite")] },
};
const clK = shell("S", [99.3, 138.7], 112.6);
{ // the side to the south: a steel stair up to a door, slanted strips of windows beside it, two framed bays of glass; a ribbon of windows high on the gable
  const b = clK.back(26.8), l = clK.left(), pane = { ...dark, deep: 0.12 } as const; for (const p of [5.4, 10.6]) for (const y of [1.4, 5]) { b.win(p, y, 3.4, 1.8, { ...pane, cols: 3 }); b.op(p, y - 0.25, 4, 0.2, 0.3, "trimWhite"); b.op(p, y + 1.9, 4, 0.2, 0.3, "trimWhite"); }
  for (const p of [15, 18.4, 21.8]) b.win(p, 4.6, 2.6, 0.9, { ...pane, cols: 2 }); b.op(26.6, 4.5, 1.1, 2.2, 0.1, "slate"); for (const p of [8, 11.6, 15.2, 18.8, 22.4]) l.win(p, 5.6, 3.2, 1, { ...pane, cols: 3 });
}
const club: Lot = {
  id: "way/347331063", name: "Sportsplex tennis center", side: "S", u: [99.3, 138.7], front: 112.6, depth: 26.8, height: CL.eave, wall: "frost", windows: [], doors: [],
  ops: [noRoofKit, ...clK.ops, ...steps(2, 2.95, 13).map((x) => box(x, 0.4, 0.07, 8, 0.05, "sky")),
    // the stands round the pickleball courts to the north: a long one behind, two blocks across from it, one at each half of the far end
    ...bleacher(-25.9, 37, 38, 7, 8, "front", 0.4), ...bleacher(-35.4, 4.6, 17, 6.6, 8, "back", -0.1), ...bleacher(-16.4, 4.6, 17, 6.6, 8, "back", 0.1), ...bleacher(-52.2, 29.5, 7, 15.6, 8, "right", -0.5), ...bleacher(-52.2, 13, 7, 14.6, 8, "right", -0.3), ...[[-37.4, 27], [-15.4, 27], [-37.4, 14.5], [-15.4, 14.5]].flatMap(([x, b]) => net(x!, b!, 6.6, 0.1)), ...pen([[-26.4, 9, 0], [-26.3, 33, 0.4]]).slice(0, 8), ...bleacher(8, 42.5, 8, 2.4, 3, "front", 0.7),
    // the stair, the fenced yard with its bent corner, machines along the wall
    ...[0, 1].flatMap((i): Op[] => { const a = i ? 28.4 : 37.4, e = i ? 33 : 32.8, b = 28 + i * 1.3, y = 0.5 + i * 2; return [{ k: "ramp", pts: [[a, -b], [e, -b], [e, -(b + 1.1)], [a, -(b + 1.1)]], tops: i ? [y + 2, y, y, y + 2] : [y, y + 2, y + 2, y], deep: 0.25, tone: "steel" }, { k: "ramp", pts: [[a, -(b + 1.05)], [e, -(b + 1.05)], [e, -(b + 1.12)], [a, -(b + 1.12)]], tops: i ? [y + 3, y + 1, y + 1, y + 3] : [y + 1, y + 3, y + 3, y + 1], deep: 0.1, tone: "steel" }]; }), unit(27, 4.3, 28.4, 3.2, 0.2, 3, "steel"), unit(33.4, 2.3, 28.8, 1.6, 0.2, 2.6, "steel"), ...[[26, 29.8], [28.2, 29.8], [33.8, 30]].map(([x, b]) => unit(x!, -0.3, b!, 0.16, 4.6, 0.16, "steel")),
    ...([[21, 28.6, 21, 40.4], [21, 40.4, 29, 40.4], [29, 40.4, 31, 37], [31, 37, 35.4, 37], [35.4, 37, 35.4, 31]] as const).map(([a, b, c, d]): Op => { const n = Math.hypot(c - a, d - b), ox = (-(d - b) / n) * 0.06, ob = ((c - a) / n) * 0.06; return { k: "ramp", pts: [[a - ox, -(b - ob)], [c - ox, -(d - ob)], [c + ox, -(d + ob)], [a + ox, -(b + ob)]], tops: [2.7, 2.7, 2.7, 2.7], deep: 2.6, tone: "slate" }; }), unit(27, 0.2, 34.4, 11, 0.6, 9, "brown"), ...[3, 5.4, 7.8, 10.2, 12.6].map((x) => unit(x, 0.2, 28.4, 1.4, 1.4, 1.4, "steel"))],
  signs: [],
  flank: { at: "right", doors: [{ x: 21, w: 2.2, h: 2.4, name: "Sportsplex tennis center" }],
    windows: [{ x: 3.9, y: 0.8, w: 5.6, h: 1.7, cols: 5, ...dark }, { x: 9.9, y: 0.8, w: 5.6, h: 1.7, cols: 5, ...dark }, { x: 15.6, y: 0.8, w: 4.4, h: 1.7, cols: 4, ...dark }, { x: 6.9, y: 5, w: 11.6, h: 1.1, cols: 10, ...dark }, { x: 19.6, y: 5, w: 11.6, h: 1.1, cols: 10, ...dark }],
    ops: [...clK.side, ...pitched(0, 26.8, CL.eave, CL.rise, 0, 39.4, "trimWhite", "frost"), box(13.4, 2.75, 26.8, 0.3, 0.2, "trimWhite"), box(13.4, 4.5, 26.8, 0.25, 0.14, "trimWhite"), box(13.4, 6.3, 26.8, 0.25, 0.14, "trimWhite"), box(21, 2.75, 5.6, 0.35, 3.4, "trimWhite"), ...[18.5, 23.5].map((x): Op => ({ k: "tank", x, y: 0, back: -3.1, r: 0.12, h: 2.75, tone: "trimWhite" }))],
    signs: [letters(13.4, 7, 12, 1.0, "TENNIS CENTER", "#f4f1e8", 0.14, 0.8)] },
  extra: { windows: clK.windows },
  note: "The stands north of it are drawn as open benches; the map has them as five buildings. No lettering can be read in the pictures: its name is ours",
};
export const SPORTSPLEX: Strip = { id: "SportsplexTennis", name: "Sportsplex tennis halls", frame: { grid: 347, x: -678.97, z: 171, curb: () => 0, paved: false }, lots: [tennis, club], replaces: ["way/347331058", "way/347331059", "way/347331060", "way/347331061", "way/347331062"] };

// --------------------------------------------------------------------------- 25th Avenue at Brandau Place, seen from the park: x runs north to south
// Hospitality House, from the 2026 aerial, the scan and Google Earth: three floors of brick and white panels at the parking end, and a long low wing with
// tan hip roofs round a small court. Its name is on the end wall.
const hoK = shell("S", [55.9, 125.8], 109.4), HF = [1.2, 4.9, 8.5], HO = { x: 43.9, w: 69.9, d: 20.8, top: 12.3, up: 15.3, eave: 5.4 } as const;
{
  const f = hoK.front(), r = hoK.right(HO.w), b = hoK.back(HO.d), pane = { cols: 2, panes: "pane", frame: "white", trim: 0.1, glass: "stripGlassTeal" } as const;
  const panel = (w: Wallside, a: number, e: number, brick: boolean, ps: readonly number[]): void => {
    w.op((a + e) / 2, 0, e - a, brick ? HO.top : 4.2, brick ? 0.35 : 0.2, "red"); for (const p of ps) for (const [n, y] of HF.entries()) { w.win(p, y, 1.7, 1.8, { ...pane, deep: brick ? 0.42 : n ? 0.12 : 0.28 }); if (brick) w.op(p, y + 1.9, 2.3, 0.22, 0.5, "trimWhite"); }
  };
  panel(f, HO.x, 52.6, false, [46.3, 50.4]); panel(f, 52.6, 60.3, true, [54.6, 58.3]); panel(f, 60.3, 67.4, false, [62.2, 65.6]); panel(f, 67.4, HO.w, true, []);
  panel(r, 0, 11, true, []); for (const y of HF.slice(1)) for (const p of [7.4, 8.9]) r.win(p, y, 1.1, 1.7, { ...pane, cols: 1, deep: 0.42 }); r.win(7, 1.4, 1.3, 1.2, { ...pane, deep: 0.42 }); r.op(3.6, 8.7, 5.2, 2.1, 0.46, "trimWhite"); panel(r, 11, HO.d, false, [13.6, 18.2]);
  panel(b, 64.2, HO.w, false, [66, 68.6]); panel(b, 59, 64.2, true, [60.4, 62.8]); panel(b, 40.8, 59, false, [54.4, 50.6]); b.win(47, 12.2, 1.6, 1.4, { ...pane, deep: 0.12 });
  // the low wing: small windows under the eaves, doors to the court
  for (const p of [3, 7.6, 13, 18, 23, 28.6, 34, 39.6]) f.win(p, 1, 1.6, 1.5, { ...pane, deep: 0.1 }); const c = hoK.back(13.1), l = hoK.left(); for (const p of [13, 17, 21, 24.6]) c.win(p, 0.9, 1.8, 2, { ...pane, deep: 0.1 }); for (const p of [3.4, 8, 13, 17.6]) l.win(p, 1, 1.6, 1.5, { ...pane, deep: 0.1 });
}
/** A hip roof whose long slopes and ends have their own tone, with a ridge line, so it does not read as one flat sheet. */
const hipTwo = (x0: number, x1: number, b0: number, b1: number, y: number, h: number): Op[] => {
  const [a, e, f, g] = [x0 - 0.7, x1 + 0.7, b0 - 0.7, b1 + 0.7], r = Math.min(e - a, g - f) / 2, q = Math.min(r, (e - a) / 2 - 0.01), s = Math.min(r, (g - f) / 2 - 0.01), t = y + h;
  const slope = (pts: [number, number][], tone: "latte" | "wood"): Op => ({ k: "ramp", pts, tops: [y + 0.15, y + 0.15, t, t], deep: 0.25, tone });
  return [unit((a + e) / 2, y - 0.2, (f + g) / 2, e - a, 0.32, g - f, "trimWhite"), slope([[a, -f], [e, -f], [e - q, -(f + s)], [a + q, -(f + s)]], "latte"), slope([[e, -g], [a, -g], [a + q, -(g - s)], [e - q, -(g - s)]], "wood"), slope([[a, -g], [a, -f], [a + q, -(f + s)], [a + q, -(g - s)]], "wood"), slope([[e, -f], [e, -g], [e - q, -(g - s)], [e - q, -(f + s)]], "latte"), unit((a + e) / 2, t - 0.08, (f + g) / 2, e - a - 2 * q + 0.35, 0.2, g - f - 2 * s + 0.35, "brown")];
};
/** Small raised letters on a wall, five rows of dots each, runs joined. */
const FONT: Readonly<Record<string, string>> = { H: "101101111101101", O: "111101101101111", S: "111100111001111", P: "111101111100100", I: "111010010010111", T: "111010010010010", A: "111101111101101", L: "100100100100111", Y: "101101010010010", U: "101101101101111", E: "111100110100111" };
const dotText = (w: Wallside, text: string, x: number, y: number, px: number, out: number): void => {
  [...text].forEach((c, i) => { const g = FONT[c]!; for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) { if (g[r * 3 + k] !== "1" || (k && g[r * 3 + k - 1] === "1")) continue; let n = 1; while (k + n < 3 && g[r * 3 + k + n] === "1") n++; w.op(x + (i * 4 + k + n / 2) * px, y + (4 - r) * px, n * px, px, out, "slate"); } });
};
dotText(hoK.right(HO.w), "HOSPITALITY", 1.75, 9.85, 0.088, 0.5); dotText(hoK.right(HO.w), "HOUSE", 1.75, 9.15, 0.088, 0.5); hoK.right(HO.w).op(1.35, 9.4, 0.5, 0.5, 0.5, "slate"); hoK.right(HO.w).op(12.2, 4.2, 2.6, 1.6, 0.1, "chalk"); hoK.front().op(48.25, 4.2, 8.7, 1.5, 0.1, "chalk"); hoK.front().op(63.85, 4.2, 7.1, 1.5, 0.1, "chalk");
const hospitality: Lot = {
  id: "way/662268998", name: "Hospitality House", side: "S", u: [55.9, 125.8], front: 109.4, depth: 13.1, height: HO.eave, tall: HO.up, wall: "cream", cover: 0, outline: [[55.9, 109.4], [125.8, 109.4], [125.8, 129.8], [115.4, 129.8], [115.4, 122.6], [99.9, 122.6], [99.9, 127.6], [85, 127.6], [85, 130.2], [55.9, 130.2]],
  blocks: [{ x: [0, 10.4], back: [13.1, 20.4], top: HO.eave, wall: "cream" }, { x: [26, HO.x], back: [13.1, 18], top: HO.eave, wall: "cream" }, { x: [HO.x, HO.w], back: [0, HO.d], top: HO.top, wall: "chalk" }, { x: [40.8, 58.8], back: [10.4, HO.d], top: HO.up, wall: "chalk" }],
  windows: [], doors: [{ x: 45.4, w: 1.6, h: 2.3, name: "Hospitality House" }],
  ops: [noRoofKit, ...hoK.ops,
    ...hipTwo(0, HO.x, 0, 13.1, HO.eave, 2.9), ...hipTwo(0, 10.4, 0, 20.4, HO.eave, 2.3), ...hipTwo(26, 41.4, 0, 18, HO.eave, 4.8), unit(18.2, -0.4, 19.4, 15.4, 1.9, 0.2, "slate"), ...[13, 17.6, 22].flatMap((x) => tree(x, 16.4, 1.2, 2.6)),
    // white roofs with a rim, a few vents; a white canopy at the back door and a small one on the street
    unit(56.9, HO.top, 10.4, 25.8, 0.1, 20.6, "trimWhite"), unit(49.8, HO.up, 15.6, 17.8, 0.1, 10.2, "trimWhite"), ...([[56.9, 0.1, 26.2, 0.3], [69.8, 10.4, 0.3, 21], [64.4, 20.7, 11.2, 0.3], [44, 5.2, 0.3, 10.4]] as const).map(([x, b, w, d]) => unit(x, HO.top - 0.4, b, w, 1.3, d, "chalk")), ...([[49.8, 10.5, 18.2, 0.3], [49.8, 20.7, 18.2, 0.3], [40.9, 15.6, 0.3, 10.4], [58.7, 15.6, 0.3, 10.4]] as const).map(([x, b, w, d]) => unit(x, HO.up - 0.4, b, w, 1.1, d, "chalk")),
    ...([[65, 8], [66.6, 6], [61, 15], [55, 6], [48, 5]] as const).map(([x, b]) => unit(x, HO.top + 0.1, b, 1.1, 0.7, 1, "steel")), unit(45, HO.up + 0.1, 17.8, 2.4, 1, 2, "steel"), ...[60, 62.4].map((x) => unit(x, HO.top + 0.1, 11.4, 0.7, 1.6, 0.6, "red")), unit(46, 5.2, 22.4, 9, 0.35, 3.2, "trimWhite"), ...[42, 50].map((x) => unit(x, 1.2, 23.6, 0.2, 4, 0.2, "trimWhite")), unit(45.4, 2.7, -1.6, 4.2, 0.2, 3.2, "trimWhite"), ...[43.6, 47.2].map((x) => unit(x, -0.6, -3, 0.14, 3.3, 0.14, "trimWhite")),
    // the hedge along the street, the white wall by the parking, the pen for the bins, garden trees
    ...steps(2, 4.6, 9).flatMap((x, i) => tree(x, -3.4 - (i % 2) * 0.6, -1.2 + x * 0.02, 4.4 + (i % 3) * 0.7)), unit(21, -1.4, -2, 40, 1.6, 1.3, "moss"), { k: "ramp", pts: [[71.25, 1.4], [71.6, 1.4], [71.6, -20], [71.25, -20]], tops: [1.6, 1.6, 3.1, 3.1], deep: 2.6, tone: "trimWhite" }, ...steps(1, 0.95, 12).map((b) => unit(72.4, 0.45 + b * 0.066, b, 1.3, 0.85, 0.07, "steel")),
    // the ramp up to the corner door with its rail, dark openings along the foot
    { k: "ramp", pts: [[60.5, 3.2], [68.5, 3.2], [68.5, 1.6], [60.5, 1.6]], tops: [1.1, 0.05, 0.05, 1.1], deep: 1.2, tone: "concrete" }, unit(59.6, -0.6, -2.4, 1.8, 1.7, 1.7, "concrete"), ...[0.5, 0.95].map((h): Op => ({ k: "ramp", pts: [[60.5, 3.25], [68.5, 3.25], [68.5, 3.17], [60.5, 3.17]], tops: [1.1 + h, 0.05 + h, 0.05 + h, 1.1 + h], deep: 0.07, tone: "slate" })), ...[49, 56.4, 64].map((x) => box(x, 0, 4.4, 0.95, 0.38, "ink")), ...([[74.4, 21.6, 5, 0.25], [74.4, 28.8, 5, 0.25], [72, 25.2, 0.25, 7.2], [76.8, 25.2, 0.25, 7.2]] as const).map(([x, b, w, d]) => unit(x, 0.8, b, w, 3.8, d, "slate")), unit(74.4, 1.2, 23.4, 3, 2.5, 2.2, "navy"), unit(74.4, 1.2, 26.8, 3, 2.5, 2.2, "green"), ...tree(71.4, 21, 1.6, 6), ...tree(-3.6, 14, 0.2, 6.4), ...tree(-3, 6, -0.4, 5.6)],
  signs: [], flank: { at: "left", windows: [], ops: hoK.side }, extra: { windows: hoK.windows, doors: hoK.doors },
};
// The black house behind it: two dark floors under a steep black roof that is flat and white on top, dormers behind, and one plain white end wall.
const shK = shell("S", [111.2, 132], 145.2), SH = { w: 20.8, d: 17.8, eave: 7.4, top: 12.2, x: 4.2, b0: 5, b1: 14.6 } as const;
for (const [w, ps, ys] of [[shK.front(), [2.4, 5.6, 8.8, 12, 15.2, 18.4], [1, 4.4]], [shK.left(), [3, 8.9, 14.8], [1.6, 4.6]], [shK.back(SH.d), [2.4, 6.4, 10.4, 14.4, 18.4], [4.7]]] as const) for (const p of ps) for (const y of ys) w.win(p, y, 1.1, 1.6, { panes: "sash", frame: "white", trim: 0.12, cols: 2, deep: 0.12 });
const shingled: Lot = {
  id: "way/662268991", name: "Brandau Place office", side: "S", u: [111.2, 132], front: 145.2, depth: SH.d, height: SH.eave, tall: SH.top, wall: "slate", cover: 0, blocks: [{ x: [SH.x, SH.w], back: [SH.b0, SH.b1], y0: SH.eave, top: SH.top - 0.1, wall: "slate" }],
  windows: [], doors: [{ x: 10.4, w: 1.4, h: 2.3, name: "Brandau Place office" }], signs: [],
  ops: [noRoofKit, ...shK.ops,
    ...([[[0, 0], [SH.w, 0], [SH.w, -SH.b0], [SH.x, -SH.b0]], [[SH.w, -SH.d], [0, -SH.d], [SH.x, -SH.b1], [SH.w, -SH.b1]], [[0, -SH.d], [0, 0], [SH.x, -SH.b0], [SH.x, -SH.b1]]] as [number, number][][]).map((pts): Op => ({ k: "ramp", pts, tops: [SH.eave, SH.eave, SH.top, SH.top], deep: 0.4, tone: "tar" })),
    unit(12.5, SH.top, 9.8, 16.8, 0.14, 9.8, "trimWhite"), ...([[8, 8], [11, 11], [15, 8], [17, 12]] as const).map(([x, b]) => unit(x, SH.top + 0.1, b, 0.7, 0.6, 0.7, "steel")), ...[8, 15.4].flatMap((x): Op[] => [unit(x, SH.eave, 16, 3.6, 2, 3.2, "tar"), { k: "gable", x, y: SH.eave + 2, w: 4.2, h: 1.7, depth: 5, back: 12.8, tone: "slate" }, unit(x, SH.eave + 0.6, 17.7, 1.2, 1.3, 0.12, "trimWhite")]), unit(10.4, 2.9, 18.4, 20.6, 0.25, 1.1, "trimWhite"), unit(10.4, SH.eave - 0.3, -0.1, 21, 0.3, 0.4, "trimWhite"), unit(-0.1, SH.eave - 0.3, 8.9, 0.4, 0.3, 18, "trimWhite"),
    // the white end wall follows the roof
    { k: "ramp", pts: [[20.7, 0.1], [21, 0.1], [21, -SH.b0], [20.7, -SH.b0]], tops: [SH.eave + 0.2, SH.eave + 0.2, SH.top + 0.4, SH.top + 0.4], deep: 13, tone: "chalk" }, unit(20.85, -0.6, 9.8, 0.3, SH.top + 1, 9.6, "chalk"), { k: "ramp", pts: [[20.7, -SH.b1], [21, -SH.b1], [21, -SH.d - 0.1], [20.7, -SH.d - 0.1]], tops: [SH.top + 0.4, SH.top + 0.4, SH.eave + 0.2, SH.eave + 0.2], deep: 13, tone: "chalk" },
    unit(3, -0.4, -2, 5, 0.9, 1.4, "moss"), ...tree(-3, -4, -0.2, 6), ...tree(-2.6, 20, 1.6, 5)],
  flank: { at: "left", windows: [], ops: shK.side }, extra: { windows: shK.windows, doors: shK.doors },
};
export const TWENTY_FIFTH: Strip = { id: "TwentyFifthNorth", name: "25th Avenue North", frame: { grid: 329, x: -550, z: -25, curb: () => 6, paved: false }, lots: [hospitality, shingled], replaces: [],
  stalls: [{ from: [74, 158], to: [106, 158], every: 2.8, turn: 90 }, { from: [74, 163.4], to: [106, 163.4], every: 2.8, turn: 90 }, { from: [114, 169.6], to: [129, 169.6], every: 2.8, turn: 90 }],
  ground: [{ id: "hospitality-parking", kind: "road", ring: [[54.6, 109.4], [36, 109.4], [36, 160], [54.6, 160]] }, { id: "hospitality-alley", kind: "road", ring: [[126, 131.6], [54.6, 131.6], [54.6, 140], [126, 140]] }, { id: "hospitality-back-lot", kind: "road", ring: [[110.6, 141.4], [70, 141.4], [70, 174], [110.6, 174]] }, { id: "hospitality-small-lot", kind: "road", ring: [[131, 164], [111, 164], [111, 174], [131, 174]] }, { id: "hospitality-walk", kind: "plaza", ring: [[126, 103.2], [55, 103.2], [55, 105.2], [126, 105.2]] }],
  cars: [{ from: [50, 112], to: [50, 128], every: 2.8, turn: 0, skip: [2] }, { from: [39, 112], to: [39, 136], every: 2.8, turn: 0, skip: [0, 4, 6] }, { from: [84, 133.6], to: [116, 133.6], every: 2.8, turn: 90, skip: [2, 3, 7, 9] }, { from: [74, 146], to: [106, 146], every: 2.8, turn: 90, skip: [0, 1, 4, 5, 6, 8, 10, 11] }] };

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
