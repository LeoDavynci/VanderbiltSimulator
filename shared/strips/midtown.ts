import type { CarRow, Ground, Strip } from "./index";
import { noRoofKit, shell, type Wallside } from "./commonsEdge";
import { arc as curve, tree } from "./kitParts";
import { awning, box, cornice, hoods, row, shopfront, sills, type Lot, type Op, type Win } from "../broadway/kit";

// Midtown, just north-east of campus: Broadway from 20th to 19th, Division Street with its bars, the hotel between them and the towers on 19th.
// Outlines are from the map, heights from the lidar scan, looks from Google Earth of October 2025. Tenants were looked up in December 2026.
// Four frames: Broadway (42), the blocks set square to Lyle Avenue (59), Division Street (55.5) and 19th Avenue South (7.7).
type Tone = Extract<Op, { k: "unit" }>["tone"];
type Face = "N" | "S" | "E" | "W";
type FaceWin = Win & { u: number; at: number; face: Face };
const join = (...parts: { windows?: readonly Win[]; ops?: readonly Op[] }[]): { windows: Win[]; ops: Op[] } => ({ windows: parts.flatMap((p) => [...(p.windows ?? [])]), ops: parts.flatMap((p) => [...(p.ops ?? [])]) });
const unit = (x: number, y: number, back: number, w: number, h: number, d: number, tone: Tone = "roofTin"): Op => ({ k: "unit", x, y, back, w, h, d, tone });
/** A four-sided pointed roof. */
const hip = (x: number, y: number, w: number, h: number, back: number, depth: number, tone: Tone = "steel"): Op => ({ k: "gable", x, y, w, h, depth, back, tone });
/** A flat piece on a wall that stands behind the front one. wall: meters behind the front, out: how far it stands off that wall. */
const far = (x: number, y: number, w: number, h: number, wall: number, out: number, tone: Tone): Op => box(x, y, w, h, out - wall, tone, wall);
/** Bands that run right round a block, one at each height. */
const rings = (ys: readonly number[], x: readonly [number, number], back: readonly [number, number], h: number, over: number, tone: Tone): Op[] => ys.map((y) => unit((x[0] + x[1]) / 2, y, (back[0] + back[1]) / 2, x[1] - x[0] + over * 2, h, back[1] - back[0] + over * 2, tone));
const steps = (from: number, n: number, by: number): number[] => Array.from({ length: n }, (_, i) => +(from + i * by).toFixed(2));
/** Rows of windows on a side or back wall, along u for faces N and S, along w for E and W. a and b are street positions, signed. */
const wall = (face: Face, line: number, a: number, b: number, n: number, ys: readonly number[], w: number, h: number, more: Partial<Win> = {}): FaceWin[] =>
  ys.flatMap((y) => Array.from({ length: n }, (_, i): FaceWin => { const p = +(a + ((i + 0.5) * (b - a)) / n).toFixed(2); return { x: 0, y, w, h, face, ...(face === "N" || face === "S" ? { u: p, at: line } : { u: line, at: p }), ...more }; }));
const rect = (id: string, kind: Ground["kind"], u0: number, u1: number, w0: number, w1: number): Ground => ({ id, kind, ring: [[u0, w0], [u1, w0], [u1, w1], [u0, w1]] });

// ---------------------------------------------------------------- Broadway
// The Broadview at Vanderbilt: graduate housing in coral brick, seven storeys. Six rows of homes in pairs, dark lines between, black corner lanterns, shops below.
const BV = { cols: 3, panes: "pane", frame: "white", trim: 0.08, glass: "stripGlassTeal" } as const, bvY = [6.0, 9.1, 12.7, 15.8, 19.4, 22.5], bvBand = [8.6, 15.3, 22.0];
/** The west building stands two floors higher. */
const bvTall = [...bvY, 26.1, 29.2, 32.3, 35.4], bvK = shell("N", [-89.5, -6.7], -9);
/** One brick wall of the Broadview: wide windows in stacks, dark lines between every two floors, a red coping. */
const bvWall = (w: Wallside, a: number, b: number, ys: readonly number[], top: number, slots = false): void => {
  const n = Math.max(1, Math.round((b - a) / 5)), l = (b - a) / n; for (let i = 0; i < n; i++) for (const y of ys) { const wide = (i + n) % 3 === 1 && l > 4.2; w.win(a + (i + 0.5) * l + (wide ? 0 : i % 2 ? 0.35 : -0.35), y, wide ? 3.5 : 2.4, 2.45, { ...BV, cols: wide ? 4 : 3, deep: 0.2 }); }
  if (slots) for (let i = 2; i < n; i += 3) w.op(a + i * l, ys[0]! - 0.4, 1.2, top - ys[0]! - 0.4, 0.14, "slate");
  for (const y of [...bvBand, 28.7]) if (y < top - 1) w.op((a + b) / 2, y, b - a, 0.34, 0.12, "ink"); w.op((a + b) / 2, top - 0.6, b - a, 0.6, 0.2, "copperRed");
};
/** Rows of solar panels on a white roof. */
const solar = (x0: number, x1: number, b0: number, b1: number, y: number): Op[] => steps(b0 + 0.9, Math.floor((b1 - b0) / 2), 2).flatMap((b) => [unit((x0 + x1) / 2, y + 0.25, b, x1 - x0, 0.16, 1.6, "navy"), unit((x0 + x1) / 2, y + 0.42, b, x1 - x0, 0.03, 0.08, "steel")]);
bvWall(bvK.back(13.4), 14, 82, bvY.slice(1), 27.4);
const bvDoors = [{ x: 30.6, w: 2.0, h: 2.7, name: "The Broadview at Vanderbilt" }, { x: 58.4, w: 2.0, h: 2.7, name: "The Broadview shops" }];
const broadviewFront: Lot = {
  id: "strip/broadview-broadway", name: "The Broadview at Vanderbilt", side: "N", u: [-89.5, -6.7], front: -9, depth: 13.4, height: 27.4, tall: 33.5, wall: "clay", follow: true,
  ...join(shopfront(82.8, 4.9, "ink", 14, bvDoors, { x0: 9.5, x1: 82.4, base: 0.45, beam: 0.7, transom: 0.24 }), {
    windows: [...bvY.slice(0, 4).flatMap((y) => row(0.8, 82, 17, y, 2.3, 2.3, BV)), ...bvY.slice(4).flatMap((y) => row(9.6, 74, 13, y, 2.3, 2.3, BV)), ...[2.3, 5.9, 77.0, 80.6].map((x): Win => ({ x, y: 19.3, w: 3.2, h: 6.8, cols: 3, panes: "pane", frame: "white", bar: 0.5, glass: "stripGlassTeal", deep: 0.55 })), { x: 4.4, y: 0.6, w: 3.4, h: 2.9, cols: 3, panes: "pane", frame: "iron" }],
    ops: [noRoofKit, ...bvK.ops, unit(8.4, 5.4, -0.8, 0.25, 5.4, 1.3, "fireRed"), ...([[0, 0, 7, 0, 0, 6], [82.8, 0, 75.8, 0, 82.8, 6]] as const).map(([a, b, c, d, e, f]): Op => ({ k: "ramp", pts: [[a, -b], [c, -d], [e, -f]], tops: [27.5, 28.6, 28.6], deep: 1, tone: "slate" })), ...steps(6, 10, 7.8).flatMap((x) => tree(x, -1.4, 0.2, 4.4)), unit(41.4, 27.4, 6.7, 82, 0.12, 12.8, "trimWhite"), ...bvBand.map((y) => box(41.4, y, 82.8, 0.34, 0.1, "ink")), ...[9.4, 24.2, 43.6, 62.8, 74.2].map((x) => box(x, 5.0, 0.28, 22.2, 0.12, "ink")), box(4.1, 18.7, 8.6, 8.9, 0.4, "black"), box(78.8, 18.7, 8.4, 8.9, 0.4, "black"), box(41.4, 27, 82.8, 0.6, 0.16, "copperRed"), box(4.7, 4.3, 9.4, 0.5, 0.2, "ink"), awning(30.6, 3.5, 5, "steel", 2, 0.3), awning(58.4, 3.5, 5, "steel", 1.6, 0.3),
      ...[[14, 27], [30, 41], [44, 56], [59, 74]].flatMap(([x0, x1]) => solar(x0!, x1!, 1.4, 9.6, 27.5)), ...steps(12, 15, 4.4).map((x) => unit(x, 27.5, 11.4, 2.4, 1.2, 1.2, "steel")), unit(28.6, 27.5, 7, 2.2, 2.6, 5, "trimWhite"), unit(8, 27.5, 9, 4, 2.4, 4, "trimWhite"), ...steps(4, 9, 9).map((x) => unit(x, -0.3, -3, 5, 0.8, 1.1, "moss"))] }),
  doors: bvDoors,
  signs: [{ x: 30.6, y: 4.28, w: 5.6, h: 0.56, lines: ["THE BROADVIEW"], bg: "#17181b", ink: "#ffffff", tube: "#ffffff", out: 0.24, neon: 0.7 }, { x: 58.4, y: 4.28, w: 6.4, h: 0.56, lines: ["SHOP SPACE FOR LEASE"], bg: "#17181b", ink: "#f0d9a0", out: 0.24, neon: 0.3 }],
  flank: { at: "right", windows: [...bvY.flatMap((y) => row(0.8, 12.8, 2, y, 2.5, 2.3, BV)), ...row(0.6, 13, 3, 0.5, 3.6, 3.5, { cols: 4, panes: "pane", frame: "iron", bar: 0.24 })], ops: [...bvK.side.map((o) => o), ...bvBand.map((y) => box(6.7, y, 13.4, 0.34, 0.1, "ink")), box(6.7, 27, 13.4, 0.55, 0.16, "copperRed"), box(6.7, 4.2, 13.4, 0.7, 0.2, "ink")] },
  extra: { windows: [...wall("W", -89.5, -22, -10, 2, bvY, 2.5, 2.3, BV), ...bvK.windows], doors: bvK.doors },
  note: "The shops under it could not be read in the photos, so they are for lease",
};

// Its turned corner at the back of the court, square to Broadway though it stands on Lyle's side: two floors higher, with a dark glass bay to the court.
const bwK = shell("N", [-59.5, -45.2], -66);
bvWall(bwK.back(30.6), 0, 14.3, bvTall, 39.7, true); bvWall(bwK.right(14.3), 2.5, 30.6, bvTall, 39.7); bvWall(bwK.left(), 6.4, 30.6, bvTall, 39.7); bvWall(bwK.front(), 8.6, 14.3, bvTall.slice(1), 39.7);
for (const y of bvTall) { const crown = y > 31; for (const [w, len] of [[bwK.front(-1.2), 8.2], [bwK.left(-0.6), 6]] as const) if (crown) w.win(len / 2 - (len === 6 ? 0.6 : 0.2), y, len + 0.2, 2.8, { ...BV, cols: 5, deep: 0.2, glass: "stripGlassTeal" }); else for (const f of len === 6 ? [0.12, 0.62] : [0.22, 0.74]) w.win(len * f, y, 2.2, 2.45, { ...BV, cols: 3, deep: 0.2 }); }
const broadviewCorner: Lot = {
  id: "strip/broadview-corner", name: "The Broadview at Vanderbilt, court side", side: "N", u: [-59.5, -45.2], front: -66, depth: 30.6, height: 39.7, wall: "clay", cover: 0,
  blocks: [{ x: [-0.6, 8.2], back: [-1.2, 6], y0: 4.4, top: 39.3, wall: "slate" }],
  windows: [], doors: [{ x: 10.8, w: 1.9, h: 2.6, name: "The Broadview, west building" }],
  ops: [noRoofKit, ...bwK.ops, unit(7.15, 39.7, 15.3, 13.9, 0.12, 30.2, "trimWhite"), ...solar(1.4, 12.6, 6, 29, 39.8), unit(4, 39.8, 3, 5, 1.6, 3, "roofTin"), awning(10.8, 3, 3, "steel", 1.4, 0.3),
    // the foot of the bay stands open on black columns over dark glass; at the other end of this face a framed window two floors tall
    unit(4, 0, -0.1, 8, 4.4, 0.2, "glass"), unit(-0.1, 0, 3, 0.2, 4.4, 6, "glass"), ...[-0.4, 2.4, 5.2, 8].map((x) => unit(x, -0.6, -1, 0.5, 5, 0.5, "ink")), ...[2.6, 5.8].map((b) => unit(-0.4, -0.6, b, 0.5, 5, 0.5, "ink")), unit(3.8, 4.4, -1.4, 9, 0.6, 0.5, "ink"), unit(-0.2, 32, 26.6, 0.5, 6.8, 5.2, "black"), unit(-0.45, 32.5, 26.6, 0.2, 5.8, 4.4, "sky"), unit(-0.6, 35.2, 26.6, 0.2, 0.3, 4.6, "ink"), ...[25.1, 26.6, 28.1].map((b) => unit(-0.6, 32.5, b, 0.2, 5.8, 0.16, "trimWhite")),
    { k: "ramp", pts: [[14.3, -0], [14.3, -6], [8.6, -0]], tops: [39.8, 41.2, 41.2], deep: 1.4, tone: "slate" }, unit(5, 39.8, 13, 6, 3, 6, "copperRed"),
    // the black portal at the foot of the dark bay
    ...[-0.4, 5.2].map((x) => unit(x, -0.4, -3.4, 0.5, 4.9, 0.5, "ink")), unit(2.4, 4.4, -2.2, 6.4, 0.5, 3, "ink")],
  signs: [], flank: { at: "left", windows: [], ops: bwK.side }, extra: { windows: bwK.windows, doors: bwK.doors },
};

// 1915: a low charcoal box with its short end to the street, a flat dark roof full of machines, parking on both sides.
const barDoors = [{ x: 8.0, w: 2.0, h: 2.5, name: "1915 Broadway" }];
const pizzaBar: Lot = {
  id: "way/683962451", name: "All'Antico Vinaio", side: "S", u: [-59.2, -43.4], front: 12.5, depth: 33.5, height: 6.7, wall: "black", outline: [[-59.2, 12.5], [-59.2, 46], [-43.4, 46], [-43.4, 12.5]],
  ...join(shopfront(15.8, 3.5, "ink", 5, barDoors, { x0: 0.3, x1: 15.5, base: 0.5, transom: 0.24 }), { ops: [noRoofKit, unit(7.9, 6.7, 16.7, 15.6, 0.08, 33.2, "tar"), ...([[7.9, 33.4, 15.8, 0.3], [0.1, 16.7, 0.3, 33.4], [15.7, 16.7, 0.3, 33.4]] as const).map(([x, b, w, d]) => unit(x, 6.4, b, w, 0.8, d, "black")), unit(7.9, 0, 33.6, 15.8, 6.7, 0.2, "trimWhite"), box(7.9, 3.5, 15.8, 3.3, 0.24, "awningRed"), box(0.3, 0, 0.7, 6.8, 0.3, "awningRed"), box(15.5, 0, 0.7, 6.8, 0.3, "awningRed"), box(7.9, 6.6, 16.0, 0.35, 0.32, "ink"), awning(8, 2.9, 3.4, "awningRed", 1.4, 0.6), { k: "umbrella", x: 3.6, y: 0.05, back: -2.6, r: 1.3, tone: "awningRed" }, { k: "umbrella", x: 12.6, y: 0.05, back: -2.6, r: 1.3, tone: "awningRed" },
    // beds that zigzag round the corner of the car park with a low fence, tufts of tan grass on the other side, round trees
    ...([[-10, -2, -14, 1], [-14, 1, -18, -2], [-18, -2, -22, 1], [-22, 1, -25, -1]] as const).flatMap(([a, b, c, d]): Op[] => [{ k: "ramp", pts: [[a, -b], [c, -d], [c, -(d + 1.7)], [a, -(b + 1.7)]], tops: [0.35, 0.35, 0.35, 0.35], deep: 0.9, tone: "stone" }, { k: "ramp", pts: [[a, -(b + 0.25)], [c, -(d + 0.25)], [c, -(d + 1.45)], [a, -(b + 1.45)]], tops: [0.7, 0.7, 0.7, 0.7], deep: 0.7, tone: "moss" }, { k: "ramp", pts: [[a, -(b + 1.8)], [c, -(d + 1.8)], [c, -(d + 1.9)], [a, -(b + 1.9)]], tops: [1.2, 1.2, 1.2, 1.2], deep: 0.25, tone: "ink" }]), ...tree(-8, 27, -0.4, 5), ...tree(-4, 31, -0.4, 4.4), ...tree(19.4, 7, -0.2, 10), ...tree(20, 20, -0.4, 7), ...steps(18, 7, 2).flatMap((x) => [unit(x, -0.4, -1.4 - (x % 3) * 0.6, 1.3, 1.1, 1.1, "sand"), unit(x + 0.9, -0.4, -2.6, 0.9, 0.9, 0.9, "sand")]), unit(5, 6.75, 7, 2.2, 1.3, 2), unit(11, 6.75, 12, 2.4, 1.4, 2.4), ...steps(3.6, 6, 1.7).map((x) => unit(x, 6.75, 20, 1.2, 1.1, 1.4)), unit(10, 6.75, 23, 5, 0.9, 1.0), unit(7.9, 6.7, 28.6, 15.6, 1.1, 9.6, "black"), unit(10, 7.8, 29, 3, 0.9, 2.4), unit(5, 7.8, 26.6, 2, 0.8, 2), ...[[3, 9], [13, 8], [8, 14.6], [4, 17], [12.6, 17]].map(([x, b]) => unit(x!, 6.75, b!, 1.5, 0.9, 1.4, "steel"))] }),
  doors: barDoors, signs: [{ x: 7.9, y: 4.5, w: 9.6, h: 1.3, lines: ["ALL'ANTICO VINAIO", "bread bigger than your head"], bg: "#f4f1ea", ink: "#b3202a", tube: "#ff4a3c", out: 0.26, neon: 0.9 }],
  // the long side toward the car park: a white wall with the name in tall red letters, black toward Division Street
  flank: { at: "left", windows: [], ops: [box(11, 1.2, 21, 5.4, 0.16, "trimWhite"), box(11, 6.5, 21.4, 0.25, 0.26, "ink"), box(1, 0, 2, 6.7, 0.2, "awningRed"), box(28, 0, 11, 6.7, 0.08, "black"), box(16.7, 0, 33.4, 0.4, 0.2, "slate")], signs: [{ x: 11, y: 2.4, w: 19.4, h: 3, lines: ["All'Antico Vinaio"], shape: "letters", bg: "transparent", ink: "#a51c26", tube: "#ff4a3c", out: 0.26, neon: 0.5 }] },
  extra: { windows: wall("E", -43.4, 15, 33, 4, [1.0], 2.6, 1.9, { cols: 3, panes: "pane", frame: "iron" }), doors: [{ x: 0, u: -51.5, at: 46, face: "S", w: 1.8, h: 2.4, y: 0.7, name: "1915 Broadway (Division Street side)" }] },
  note: "The name is on its side wall in the October 2025 pictures",
};
// 1907: a pale one-storey restaurant behind a low planter wall, wide dark openings to the street. Its tenant left at the end of October.
const ucDoors = [{ x: 6.7, w: 1.9, h: 2.4, name: "1907 Broadway (closed)" }];
const cookhouse: Lot = {
  closed: true, id: "way/683936790", name: "Urban Cookhouse (closed)", side: "S", u: [27.9, 41.4], front: 10.9, depth: 20.4, height: 4.5, wall: "white",
  windows: [{ x: 2.7, y: 0.9, w: 3.8, h: 2.0, cols: 3, panes: "pane", frame: "iron" }, { x: 10.8, y: 0.9, w: 3.8, h: 2.0, cols: 3, panes: "pane", frame: "iron" }], doors: ucDoors,
  ops: [box(6.75, 0, 13.5, 0.5, 0.12, "concrete"), box(6.75, 4.2, 13.7, 0.35, 0.3, "ink"), box(6.75, 3.05, 13.5, 0.14, 0.14, "steel"), box(6.7, 0, 3.2, 3.0, 0.16, "steel"), box(3.0, 0, 5.0, 0.8, 3.0, "concrete", -2.7), box(3.0, 0.1, 4.8, 0.9, 2.6, "green", -2.0), box(11.0, 0, 4.4, 0.8, 3.0, "concrete", -2.7), unit(4, 4.5, 7, 2, 1.2, 2), unit(9.5, 4.5, 12, 2.4, 1.3, 2.2)],
  signs: [{ x: 6.7, y: 3.3, w: 6.2, h: 0.78, lines: ["URBAN COOKHOUSE", "closed October 30, thank you Nashville"], bg: "#2c3a2c", ink: "#f2ead2", out: 0.2, neon: 0.05 }],
  flank: { at: "left", windows: row(2, 17, 4, 1.0, 2.2, 1.8, { cols: 2, panes: "pane", frame: "iron" }), ops: [box(10.2, 4.2, 20.4, 0.35, 0.2, "ink")] },
};
// 1909: a three-storey red brick Victorian with white window hoods, a corner tower and a slate hipped roof, on a lawn at the corner.
const vicUp = [4.4, 7.9].flatMap((y) => [2.2, 5.4, 8.6].map((x): Win => ({ x, y, w: 1.1, h: 2.1, cols: 1, panes: "sash", frame: "white", trim: 0.16, arch: 0.3 }))), vicLow = [2.2, 8.6].map((x): Win => ({ x, y: 0.9, w: 1.2, h: 2.2, cols: 1, panes: "sash", frame: "white", trim: 0.16 })), vicDoors = [{ x: 5.4, w: 1.2, h: 2.4, name: "1909 Broadway Apartments" }];
const vicBack = shell("S", [4.3, 16.9], 15.8); for (const y of [1, 4.5, 7.9]) for (const p of [2.2, 6.3, 10.4]) vicBack.back(14.8).win(p, y, 1.1, 2.1, { cols: 1, panes: "sash", frame: "white", trim: 0.16 });
const victorian: Lot = {
  id: "way/683962462", name: "1909 Broadway Apartments", side: "S", u: [4.3, 16.9], front: 15.8, depth: 14.8, height: 10.8, wall: "red", windows: [...vicUp, ...vicLow], doors: vicDoors,
  ops: [noRoofKit, ...([[-5.4, 2, 8.4], [-5.6, 10, 9], [-5.2, 18, 8]] as const).flatMap(([x, b, s]) => tree(x, b, -0.3, s)), unit(15.6, -0.5, 7, 3.4, 0.7, 20, "turf"), ...hoods([...vicUp, ...vicLow], "trimWhite"), ...sills([...vicUp, ...vicLow], "trimWhite"), box(6.3, 0, 12.6, 0.7, 0.14, "stone"), cornice(10.35, "trimWhite", 0.5, 0.45, 0.6), hip(6.3, 10.8, 13.4, 4.8, -0.3, 15.6, "slate"),
    // a gable on every side with a pair of small windows
    { k: "poly", pts: [[2.7, 10.8], [8.1, 10.8], [5.4, 13.9]], out: 0.4, thick: 15.6, tone: "slate" }, { k: "poly", pts: [[3.1, 10.8], [7.7, 10.8], [5.4, 13.4]], out: 0.45, thick: 15.7, tone: "red" }, ...[4.9, 5.9].flatMap((x) => [-0.5, 15.35].map((b) => unit(x, 11.2, b, 0.6, 1.1, 0.12, "trimWhite"))), { k: "ridge", x0: -0.35, x1: 12.95, y: 10.8, from: 5, to: 10.4, h: 3.1, tone: "slate" }, ...[-0.36, 12.96].flatMap((x) => [unit(x, 10.8, 7.7, 0.14, 1.2, 3.4, "red"), unit(x, 12, 7.7, 0.14, 0.7, 1.6, "red"), ...[7.2, 8.2].map((b) => unit(x, 11, b, 0.2, 1.1, 0.6, "trimWhite"))]),
    // the black fire stair on the side toward the apartments
    ...[4.4, 7.9].flatMap((y) => [unit(6.6, y - 0.2, 15.6, 8, 0.14, 1.4, "ink"), unit(6.6, y + 0.8, 16.3, 8, 0.07, 0.07, "ink"), ...[2.7, 6.6, 10.5].map((x) => unit(x, y - 0.2, 16.3, 0.08, 1.05, 0.08, "ink"))]), ...[[3.2, 9.6, 0, 4.3], [9.6, 3.2, 4.3, 7.8]].map(([a, b, y, z]): Op => ({ k: "ramp", pts: [[Math.min(a!, b!), -15.2], [Math.max(a!, b!), -15.2], [Math.max(a!, b!), -16], [Math.min(a!, b!), -16]], tops: a! < b! ? [y!, z!, z!, y!] : [z!, y!, y!, z!], deep: 0.2, tone: "ink" })),
    { k: "tank", x: 11.8, y: 0, back: 1.0, r: 1.9, h: 11.2, tone: "red" }, { k: "tank", x: 11.8, y: 11.2, back: 1.0, r: 2.15, h: 1.9, tone: "slate", top: 0.3 }, ...[1.0, 4.6, 8.0].flatMap((y): Op[] => [unit(11.8, y, -0.85, 1.0, 2.2, 0.14, "trimWhite"), unit(11.8, y + 0.12, -0.9, 0.76, 1.96, 0.12, "glass")]),
    box(5.4, 3.0, 4.4, 0.35, 1.7, "trimWhite"), ...[3.5, 7.3].map((x) => box(x, 0, 0.3, 3.0, 1.6, "trimWhite", -1.3)), box(5.4, 0, 4.4, 0.18, 1.7, "stone"), unit(2.4, 12, 4, 0.8, 4, 0.8, "red")],
  signs: [{ x: 7.0, y: 3.08, w: 0.9, h: 0.24, lines: ["1909"], bg: "#1f2a36", ink: "#ffffff", out: 1.72, neon: 0.2 }],
  flank: { at: "right", windows: [1.0, 4.5, 7.9].flatMap((y) => row(3.6, 14, 3, y, 1.1, 2.2, { cols: 1, panes: "sash", frame: "white", trim: 0.16 })), ops: [box(7.4, 0, 14.8, 0.7, 0.12, "stone"), box(7.4, 10.35, 14.8, 0.5, 0.35, "trimWhite")] },
  extra: { windows: [...wall("E", 16.9, 17.5, 30, 3, [1.0, 4.5, 7.9], 1.1, 2.2, { cols: 1, panes: "sash", frame: "white", trim: 0.16 }), ...vicBack.windows] },
};
// 1819: the chain's new restaurant of September 2026, on the lot that was bare concrete in the photos.
const caDoors = [{ x: 5.6, w: 2.0, h: 2.5, name: "Raising Cane's" }];
const canes: Lot = {
  id: "strip/raising-canes", name: "Raising Cane's", side: "S", u: [103, 114], front: 14.5, depth: 24, height: 5.4, wall: "redPaint",
  ...join(shopfront(11, 3.5, "ink", 4, caDoors, { x0: 1.2, x1: 10, base: 0.5 }), { ops: [box(0.6, 0, 1.2, 6.4, 0.5, "stone"), box(6.1, 3.6, 9.8, 1.5, 0.16, "white"), box(5.5, 5.2, 11, 0.35, 0.35, "steel"), awning(5.6, 2.9, 8.8, "awningRed", 1.5, 0.6), unit(4, 5.4, 9, 2.4, 1.3, 2.4), unit(7.5, 5.4, 15, 2.4, 1.3, 2.4)] }),
  doors: caDoors, signs: [{ x: 6.1, y: 3.8, w: 7.8, h: 1.1, lines: ["RAISING CANE'S", "chicken fingers, no further questions"], bg: "#b5121b", ink: "#ffffff", tube: "#ffd84a", out: 0.22, neon: 1 }],
  flank: { at: "right", windows: row(1.5, 18, 5, 0.7, 2.2, 2.4, { cols: 2, panes: "pane", frame: "iron" }), ops: [box(12, 5.2, 24, 0.35, 0.3, "steel"), box(12, 3.6, 24, 1.1, 0.12, "white"), box(12, 0, 24, 0.6, 0.1, "stone")] },
  note: "Opened September 2026, after the photos: place and shape on the lot are a guess",
};
// 1900: the old drive-in at the corner of 19th, an L of low brick under wide white sloping eaves with a green band. The beer hall in it has closed.
const biDoors = [{ x: 3.2, w: 1.9, h: 2.4, name: "1900 Broadway (closed)" }];
const driveIn: Lot = {
  closed: true, id: "way/683936788", name: "1900 Broadway (closed)", side: "N", u: [82.8, 92.2], front: -13.2, depth: 27.6, height: 4.0, wall: "brown", outline: [[82.8, -13.2], [92.2, -13.2], [92.2, -40.8], [86.8, -40.8], [86.8, -42.2], [70.8, -42.2], [68.8, -33.2], [68.8, -23.6], [82.8, -23.6]],
  blocks: [{ x: [-14, 0], back: [10.4, 20], top: 4.0, wall: "brown" }, { x: [-12, 4], back: [20, 29], top: 5.0, wall: "gray" }],
  windows: [{ x: 7.0, y: 0.9, w: 3.2, h: 2.0, cols: 3, panes: "pane", frame: "iron" }, ...row(-13.4, -0.6, 3, 0.9, 3.0, 2.0, { cols: 3, panes: "pane", frame: "iron", deep: -10.4 })], doors: biDoors,
  ops: [awning(4.7, 3.3, 12.0, "trimWhite", 1.9, 1.0), box(4.7, 4.1, 10.6, 0.6, 0.5, "mint"), unit(-7.2, 3.35, 9.3, 14.4, 0.4, 2.4, "trimWhite"), far(-7, 4.0, 14, 0.7, 10.4, 0.4, "mint"), unit(4.6, 4.05, 14, 8.4, 0.4, 24, "trimWhite"), unit(4, 4.4, 18, 2, 1.2, 2), unit(6, 4.4, 22, 2, 1.2, 2),
    { k: "deck", x0: -14, x1: -1.6, from: 1.6, to: 8.0, y: 0.12, tone: "concrete", rail: "trimWhite", umbrellas: { tone: "awningRed", tone2: "trimWhite", n: 4 }, tables: 4 }],
  signs: [{ x: 7.0, y: 2.98, w: 3.6, h: 0.5, lines: ["LAST CALL HAS BEEN CALLED"], bg: "#2a2320", ink: "#d9c48f", out: 0.1, neon: 0.05 }],
  flank: { at: "right", windows: row(2, 20, 4, 0.9, 2.6, 1.9, { cols: 3, panes: "pane", frame: "iron" }), ops: [awning(13.8, 3.3, 27.6, "trimWhite", 1.3, 0.9), box(13.8, 4.1, 27.6, 0.6, 0.3, "mint")] },
};
// The wedge where Broadway and Division part, white with murals: a garage-door bar, a painted two-storey block and a long low timber front. x runs from the east end.
const WG = { cols: 3, panes: "pane", frame: "iron" } as const, w1Doors = [{ x: 9.4, w: 1.2, h: 2.4, name: "2003 Broadway" }];
/** How far the slanted wall on Division lies behind Broadway, by the distance from the wide end. */
const wgDeep = (x: number): number => 18.2 - 0.205 * x;
/** The part of a lot between its own straight back and the slanted wall, o: where the lot starts from the wide end. */
const wgFill = (o: number, a: number, b: number, from: number, top: number, tone: Tone = "trimWhite"): Op => ({ k: "ramp", pts: [[a, -from], [b, -from], [b, -wgDeep(o + b)], [a, -wgDeep(o + a)]], tops: [top, top, top, top], deep: top + 0.6, tone });
/** A flat panel on the slanted wall: glass, a door, paint. */
const wgPanel = (o: number, a: number, b: number, y: number, h: number, tone: Tone, out = 0.08): Op => ({ k: "ramp", pts: [[a, -(wgDeep(o + a) - 0.3)], [b, -(wgDeep(o + b) - 0.3)], [b, -(wgDeep(o + b) + out)], [a, -(wgDeep(o + a) + out)]], tops: [y + h, y + h, y + h, y + h], deep: h, tone });
/** The low edge round a roof of this wedge. */
const wgEdge = (o: number, a: number, b: number, y: number, h = 0.4): Op[] => [unit((a + b) / 2, y, 0.05, b - a + 0.2, h, 0.35, "trimWhite"), wgPanel(o, a, b, y, h, "trimWhite", 0.1), unit(a, y, wgDeep(o + a) / 2, 0.35, h, wgDeep(o + a), "trimWhite"), unit(b, y, wgDeep(o + b) / 2, 0.35, h, wgDeep(o + b), "trimWhite")];
const wedgeBar: Lot = {
  id: "strip/broadway-wedge-east", name: "Broadway at Division, corner bar", side: "S", u: [-144.6, -134], front: 10.1, depth: 11, height: 5.2, wall: "white", cover: 0,
  windows: [{ x: 4.6, y: 0.25, w: 6.8, h: 3.2, cols: 5, panes: "grid", frame: "iron" }], doors: w1Doors,
  ops: [noRoofKit, wgFill(0, 0, 10.6, 10.9, 5.2), ...wgEdge(0, 0, 10.6, 5.2), box(4.7, 3.6, 7.6, 0.45, 0.14, "slate"), awning(9.4, 2.6, 1.6, "ink", 1, 0.4), box(0.5, 0, 0.8, 4.4, 0.2, "trimWhite"), wgPanel(0, 1.4, 5.6, 1.2, 2.4, "ink"), wgPanel(0, 6.6, 9.8, 1.2, 2.2, "slate"), ...[[3, 6], [7, 8.5], [3.6, 12]].map(([x, b]) => unit(x!, 5.2, b!, 1, 0.5, 0.8, "steel")),
    // at the wide end: a patio under a ribbed tin roof, a lower room with fans, the walled corner for the bins
    { k: "ramp", pts: [[-6.2, -0.8], [-0.1, -0.8], [-0.1, -10.6], [-6.2, -10.6]], tops: [3.3, 3.9, 3.9, 3.3], deep: 0.25, tone: "steel" }, ...steps(1.6, 7, 1.4).map((b): Op => ({ k: "ramp", pts: [[-6.2, -b], [-0.1, -b], [-0.1, -(b + 0.25)], [-6.2, -(b + 0.25)]], tops: [3.4, 4, 4, 3.4], deep: 0.12, tone: "slate" })), ...[1, 5.7, 10.4].map((b) => unit(-6, -0.4, b, 0.25, 3.7, 0.25, "ink")), unit(-6.1, -0.4, 5.7, 0.2, 3.7, 9.6, "maroon"), unit(-3.1, -0.4, 0.95, 6, 1.1, 0.2, "maroon"), unit(-3.1, 0.7, 0.95, 5.6, 2.4, 0.12, "glass"), ...[-6, -4.2, -2.2, -0.2].map((x) => unit(x, 0, 0.9, 0.16, 3.2, 0.2, "maroon")), ...[2.6, 5.7, 8.8].map((b) => unit(-6.22, 1, b, 0.1, 1.6, 2, "glass")), unit(-2.4, -0.3, 13.2, 4.6, 5.2, 4.6, "trimWhite"), ...[-3.4, -1.4].map((x) => unit(x, 4.9, 13.2, 1.3, 0.6, 1.3, "steel")),
    unit(-6.8, -0.2, 14.6, 0.35, 4.2, 6.4, "trimWhite"), unit(-3.4, -0.2, 17.8, 7.2, 4.6, 0.35, "trimWhite"), unit(-5.4, 0.2, 16.4, 1.8, 1.5, 1.8, "green")],
  signs: [{ x: 4.7, y: 4.1, w: 5.2, h: 0.55, lines: ["GARAGE DOOR BAR"], bg: "#24303a", ink: "#ffffff", tube: "#9fd8ff", out: 0.16, neon: 0.7 }],
  flank: { at: "left", windows: row(1.6, 9.8, 2, 0.8, 2.4, 1.9, WG), ops: [] }, note: "Tenant not confirmed: a generic sign",
};
const w2Doors = [{ x: 8.9, w: 1.2, h: 2.4, name: "2005 Broadway" }];
/** The painted wall that swings round over the low roof: red with a pale star toward Broadway, white with big pale blue strokes toward Division. */
const curveWall = (): Op[] => {
  const P = [[4, 0.2], [5.8, 0.9], [7.6, 2.2], [9, 3.8], [9.8, 5.6], [9.9, 7.6], [9.2, 9.4], [7.6, 11], [5.6, 12]] as const, body: Op = { k: "ramp", pts: P.map(([x, b]) => [x, -b] as const), tops: P.map(() => 9.6), deep: 2.7, tone: "trimWhite" };
  /** A board on segment i from s to e of its length, out from the wall. */
  const board = (i: number, s: number, e: number, y: number, h: number, out: number, tone: Tone, inner = 0): Op => { const [a, b] = [P[i]!, P[i + 1]!], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = dz / l, nz = -dx / l, at = (q: number, o: number): readonly [number, number] => [a[0] + dx * q + nx * o, -(a[1] + dz * q + nz * o)]; return { k: "ramp", pts: [at(s, inner), at(e, inner), at(e, out), at(s, out)], tops: [y + h, y + h, y + h, y + h], deep: h, tone }; };
  return [body, ...P.slice(1).flatMap((_, i): Op[] => { const red = i < 4; return [board(i, 0, 1, 6.9, 3.7, 0.08, red ? "awningRed" : "trimWhite"), board(i, 0, 1, 10.5, 0.2, 0.16, "trimWhite", -0.25), board(i, 0, 1, 9.4, 1.2, 0.02, "trimWhite", -0.25), ...(red ? [board(i, 0.1, 0.9, 7.1, 0.9 + (i % 2) * 0.5, 0.12, i % 2 ? "maroon" : "teal")] : [[0.08, 0.28], [0.42, 0.6], [0.74, 0.94]].flatMap(([s, e], k) => [board(i, s!, e!, 7.6, 2.3 - (k % 2) * 0.7, 0.13, "azure")]).concat(board(i, 0.08, 0.94, 8.6, 0.3, 0.14, "azure")))]; }),
    // the star, five points in rows of boards
    ...[[0.45, 0.55, 10, 0.3], [0.38, 0.62, 9.7, 0.3], [0.04, 0.96, 9.38, 0.32], [0.2, 0.8, 9.1, 0.28], [0.28, 0.72, 8.82, 0.28], [0.22, 0.46, 8.52, 0.3], [0.54, 0.78, 8.52, 0.3], [0.14, 0.32, 8.25, 0.27], [0.68, 0.86, 8.25, 0.27]].map(([s, e, y, h]) => board(2, s!, e!, y!, h!, 0.16, "trimCream"))];
};
const wedgeMural: Lot = {
  id: "strip/broadway-wedge-middle", name: "2005 Broadway", side: "S", u: [-155.6, -144.65], front: 10.1, depth: 12, height: 7.1, wall: "white", cover: 0, blocks: [{ x: [0, 4], back: [0, 12], y0: 7.1, top: 9.6, wall: "white" }],
  windows: [{ x: 3.4, y: 0.6, w: 5, h: 2.9, cols: 4, panes: "grid", frame: "iron" }, { x: 2.2, y: 4.6, w: 3.6, h: 2.2, cols: 3, panes: "grid", frame: "iron" }], doors: w2Doors,
  ops: [noRoofKit, wgFill(10.65, 0, 7, 11.9, 9.6), ...curveWall(), wgFill(10.65, 7, 10.95, 11.9, 7.1), unit(2, 9.6, 0.05, 4.2, 1, 0.35, "trimWhite"), wgPanel(10.65, 0, 7, 9.6, 0.6, "trimWhite", 0.1), unit(0, 9.6, 8, 0.35, 0.6, 16, "trimWhite"), 
    box(8, 3, 5.4, 3.8, 0.06, "awningRed"), box(8, 3.6, 2.5, 2.5, 0.09, "trimWhite"), box(8, 3.8, 2.1, 2.1, 0.12, "blue"), ...[[7.5, 5.1], [8.5, 5.1], [8, 4.2]].map(([x, y]) => box(x!, y!, 0.55, 0.55, 0.15, "trimWhite")), box(3.4, 3.7, 5.4, 0.8, 0.1, "blue"), box(1, 4.4, 1.6, 4.6, 0.05, "sky"),
    // murals: a red wall with a pale star over the low roof, red doors and a blue patch on Division
    wgPanel(10.65, 0.6, 6.4, 0.6, 3.4, "awningRed"), ...[1.4, 3.2, 5].map((x) => wgPanel(10.65, x, x + 0.9, 1.2, 1.9, "trimWhite", 0.12)), wgPanel(10.65, 0.8, 2.6, 4.4, 1.8, "sky"), wgPanel(10.65, 3, 4.6, 5.6, 1.4, "ink"), wgPanel(10.65, 6.8, 8.6, 5.2, 0.9, "awningRed"),
    unit(3, 9.6, 4, 2.2, 1.6, 2), unit(6, 9.6, 5.6, 1.8, 1.4, 2.4), unit(4, 9.6, 9, 2.4, 1.3, 2, "trimWhite"), unit(7, 9.6, 9.6, 2, 1.6, 2, "trimWhite"), unit(3, 9.6, 12.4, 1.3, 1, 1.2)],
  signs: [], flank: { at: "left", windows: [], signs: [{ x: 5, y: 6.1, w: 7.6, h: 2.8, lines: ["MIDTOWN", "park once, regret nothing"], shape: "letters", bg: "transparent", ink: "#2f9ec4", out: 0.1, neon: 0.4 }] },
  note: "The painted walls are real, their words cannot be read in the photo",
};
const w3Doors = [{ x: 7.4, w: 1.7, h: 2.7, name: "2007 Broadway" }];
const wedgeTavern: Lot = {
  id: "strip/broadway-wedge-west", name: "2007 Broadway", side: "S", u: [-181.2, -155.65], front: 10.1, depth: 8.4, height: 6, wall: "white", cover: 0,
  blocks: [{ x: [0, 11.5], back: [0, 11.3], top: 7.1, wall: "white" }], windows: [{ x: 3.1, y: 0.5, w: 4.6, h: 2.7, ...WG }, ...row(9.4, 25, 5, 0.9, 2.6, 1.9, WG)], doors: w3Doors,
  ops: [noRoofKit, wgFill(21.6, 0, 11.5, 11.2, 7.1), wgFill(21.6, 11.5, 25.55, 8.3, 6), ...wgEdge(21.6, 0, 11.5, 7.1), ...wgEdge(21.6, 11.5, 25.5, 6), box(17, 0, 17, 3.3, 0.06, "charcoal"), wgPanel(21.6, 0.4, 25.5, 0, 3.4, "charcoal", 0.04), box(7.4, 0, 2.6, 4.6, 0.1, "dark"),
    // the white canopy that runs along Broadway and round the tip
    unit(17.4, 3.4, -0.6, 17.6, 0.55, 1.5, "trimWhite"), unit(26.4, 3.4, 3.6, 1.6, 0.55, 9.6, "trimWhite"), unit(17.4, 3.55, -1.38, 17.6, 0.25, 0.1, "teal"), wgPanel(21.6, 5, 25.5, 3.4, 0.55, "trimWhite", 0.9),
    ...[[0.8, 4.2, "ink"], [5.4, 7, "dark"], [8.4, 11, "awningRed"], [11.8, 14.6, "slate"], [15.4, 18.4, "ink"], [19.2, 22, "ink"], [22.8, 25, "slate"]].map(([a, b, tone]) => wgPanel(21.6, a as number, b as number, 0.9, 2.3, tone as Tone)), ...[[0.8, 4.2], [5.4, 7], [8.4, 11], [11.8, 14.6], [15.4, 18.4], [19.2, 22], [22.8, 25]].flatMap(([a, b]) => [wgPanel(21.6, a! - 0.1, b! + 0.1, 3.15, 0.12, "trimWhite", 0.14), wgPanel(21.6, a! - 0.1, b! + 0.1, 0.8, 0.12, "trimWhite", 0.14), ...[a!, (2 * a! + b!) / 3, (a! + 2 * b!) / 3, b!].map((x) => wgPanel(21.6, x - 0.06, x + 0.06, 0.9, 2.3, "trimWhite", 0.12))]), unit(12.8, 6, 6.4, 1.8, 1.5, 2.6, "steel"), unit(5, 7.1, 8, 0.6, 0.5, 0.6, "steel")],
  signs: [{ x: 14.5, y: 4.35, w: 7.4, h: 0.95, lines: ["THE NARROW END", "bar, getting thinner toward 21st"], bg: "#241d18", ink: "#ffcf7a", tube: "#ffb347", out: 0.18, neon: 0.8 }],
  flank: { at: "right", windows: row(1.2, 7.4, 2, 0.8, 2.2, 1.9, WG), ops: [box(4.2, 0, 8.4, 3.3, 0.06, "charcoal")] }, note: "Tenant not confirmed: a generic sign",
};

// ---------------------------------------------------------------- Lyle Avenue, 19th Avenue and the hotel (59 degrees)
// The rest of the Broadview: the wing along Lyle over a one-storey brick base, the building at the back and the wing along 20th, round a garden court.
const bvGlass = { cols: 5, panes: "pane", frame: "iron", bar: 0.24 } as const, lyK = shell("N", [-163.5, -139], -80.5), LT = 39.7;
bvWall(lyK.right(19.5), -17, 23.4, bvY.slice(1), 27.4); bvWall(lyK.left(2.6), 0.4, 23.4, bvY, 27.4); bvWall(lyK.back(23.6), 3, 19.4, bvY, 27.4);
bvWall(lyK.right(19.5), 28.5, 54.4, bvTall.slice(1), LT, true); bvWall(lyK.right(15), 54.7, 58.5, bvTall.slice(1), LT); bvWall(lyK.back(54.6), 15.2, 19.4, bvTall, LT); bvWall(lyK.front(28.3), 3, 19.4, bvTall, LT); bvWall(lyK.back(58.6), 3, 15, bvTall, LT, true); bvWall(lyK.back(52.5), -29, 2.4, bvTall, LT, true); bvWall(lyK.front(36.6), -29, 2.4, bvTall, LT); bvWall(lyK.left(2.7), 29, 36, bvTall, LT); bvWall(lyK.left(-29), 45, 52.3, bvTall, LT);
bvWall(lyK.left(-57), -29, -12, bvY, 27.4); bvWall(lyK.back(-11.8), -57, -41.6, bvY, 27.4); bvWall(lyK.right(-41.5), -28, -12, bvY.slice(1), 27.4);
{ // shop glass under brick on Lyle and at the corners, the way in from the court
  const s = lyK.right(22.5), c = lyK.left(-57.8), d = lyK.back(0); for (const [w, a, b] of [[s, -13, 23], [s, 29, 58], [c, 31, 49.6], [lyK.left(-57), -28.6, -12.2]] as const) { const n = Math.round((b - a) / 5); for (let i = 0; i < n; i++) w.win(a + ((i + 0.5) * (b - a)) / n, 0.6, (b - a) / n - 1, 3.4, { ...bvGlass, deep: 0.2 }); w.op((a + b) / 2, 4.6, b - a, 0.3, 0.14, "ink"); }
  s.op(5, 6.8, 36, 0.6, 0.2, "copperRed"); s.op(43.5, 6.8, 30, 0.6, 0.2, "copperRed"); c.op(40.3, 5, 19.4, 0.6, 0.2, "copperRed"); d.op(-19.4, 6.3, 44, 0.6, 0.2, "copperRed"); for (const p of [-36, -30, -24, -12, -6]) d.win(p, 0.6, 4, 3.4, { ...bvGlass, deep: 0.2 }); d.door(-18, 2, 2.6, "The Broadview courtyard"); d.op(-18, 3, 4, 0.3, 1.4, "steel");
  const n = lyK.left(2.6); for (const p of [2.6, 7.4, 12.2, 17, 21.4]) n.win(p, 0.6, 3.8, 3.6, { ...bvGlass, deep: 0.2 }); n.op(12, 4.6, 23, 0.4, 0.3, "ink");
}
const broadviewLyle: Lot = {
  id: "strip/broadview-lyle", name: "The Broadview at Vanderbilt, Lyle Avenue", side: "N", u: [-163.5, -139], front: -80.5, depth: 23.6, height: 7.4, tall: LT, wall: "clay", cover: 0,
  outline: ([[22.5, -7], [22.5, 58.6], [2.7, 58.6], [-29, 52.5], [-29, 36.6], [2.7, 36.6], [2.7, 0], [-57, 0], [-57, -14], [2.7, -7]] as const).map(([x, b]): [number, number] => [-163.5 + x, -80.5 - b]),
  blocks: [{ x: [2.6, 19.5], back: [-18, 23.6], top: 27.4, wall: "clay" }, { x: [19.5, 22.5], back: [-13.5, 0], top: 7.4, wall: "clay" }, { x: [2.7, 19.5], back: [28.3, 54.6], top: LT, wall: "clay" }, { x: [2.7, 15], back: [54.6, 58.6], top: LT, wall: "clay" }, { x: [19.5, 22.5], back: [28.3, 58.6], top: 7.4, wall: "clay" }, { x: [-29, 2.7], back: [36.6, 52.5], top: LT, wall: "clay" }, { x: [-35, -29], back: [39, 45], top: LT - 0.4, wall: "indigo" },
    { x: [-57.8, -46], back: [30.6, 50], top: 5.6, wall: "clay" }, { x: [-57, -41.5], back: [-29, -11.8], top: 27.4, wall: "clay" }, { x: [-41.5, 2.6], back: [-20, 0], top: 6.9, wall: "clay" }, { x: [-56.4, -41.5], back: [-11.8, -1.6], top: 5.6, wall: "clay" }],
  windows: [], doors: [],
  ops: [noRoofKit, ...lyK.ops,
    // white roofs with rows of panels, machines along the edges, white stair heads
    unit(11, 27.4, 2.8, 16.4, 0.12, 41, "trimWhite"), unit(11.1, LT, 41.4, 16.4, 0.12, 26, "trimWhite"), unit(8.9, LT, 56.4, 12, 0.12, 4.2, "trimWhite"), unit(-13.2, LT, 44.5, 31, 0.12, 15.6, "trimWhite"), unit(-49.2, 27.4, -20.4, 15, 0.12, 16.8, "trimWhite"), unit(-51.9, 5.6, 40.3, 11.6, 0.1, 19.2, "trimWhite"), unit(21, 7.4, 5, 2.8, 0.1, 37, "trimWhite"), unit(21, 7.4, 43.4, 2.8, 0.1, 30, "trimWhite"),
    ...solar(5.6, 12.6, -8, 22, 27.5), ...solar(5.4, 14, 31, 46, LT + 0.1), ...solar(-27, -9.6, 38.4, 51, LT + 0.1), ...solar(-55, -45, -27, -14, 27.5), unit(15.4, 27.5, 12, 1.2, 1.2, 16, "steel"), unit(15.8, LT + 0.1, 38, 1.2, 1.2, 13, "steel"), unit(6.6, LT + 0.1, 49.4, 6.6, 3, 5.4, "trimWhite"), unit(1.4, LT + 0.1, 43, 3.2, 1.6, 4.6, "steel"), unit(-2, 27.4, 44.4, 0.1, 0.1, 0.1, "steel"),
    // a bridge between the two halves over the passage from Lyle to the court
    unit(10.6, 24, 25.95, 1.6, 3, 5.2, "black"),
    // the patio on the low roof: planters, tables, a pergola
    unit(-19.6, 6.9, -10, 43.6, 0.1, 19.4, "stone"), unit(-19.6, 7, -0.2, 43.6, 1.1, 0.1, "steel"), ...steps(-36, 5, 8).flatMap((x) => [unit(x, 7, -3, 5, 0.6, 1.8, "stone"), unit(x, 7.6, -3, 4.6, 0.7, 1.4, "moss"), unit(x + 3.4, 7, -8, 1.4, 0.75, 1.4, "plank")]), ...[-14, -9].flatMap((x) => [-12, -8].map((b) => unit(x, 7, b, 0.2, 2.6, 0.2, "ink"))), ...steps(-14, 7, 0.83).map((x) => unit(x, 9.6, -10, 0.16, 0.2, 4.6, "ink")),
    // the court: a lawn, square beds with benches, walks; beds along the streets
    unit(-31, -0.3, 6.1, 15, 0.95, 11, "turf"), ...([[-17, 10.6, 5, 6], [-7, 10.6, 7, 6], [-17, 2.6, 5, 4.4], [-7, 2.6, 7, 4.4]] as const).flatMap(([x, b, w, d]) => [unit(x, -0.4, b, w, 1, d, "stone"), unit(x, 0.6, b, w - 0.7, 0.8, d - 0.7, "moss")]), ...[-28, -23.4, -18.8].flatMap((x) => [22.4, 27.4].flatMap((b) => [unit(x, 0.1, b, 2, 0.75, 0.9, "plank"), ...[-0.9, 0.9].map((d) => unit(x, 0.1, b + d, 2, 0.45, 0.35, "plank"))])),
    // the terrace at the south end: seats round a fire, a tree; stall lines on the drive; roof boxes and dark sloped corners
    unit(-49, 5.6, -6.6, 14.6, 0.1, 10, "stone"), unit(-49, 5.7, -6.6, 1.8, 0.6, 1.8, "slate"), ...[[-52, -6.6], [-46, -6.6], [-49, -9.4], [-49, -3.8]].map(([x, b]) => unit(x!, 5.7, b!, 1.8, 0.7, 1.2, "plank")), unit(-49, 5.7, -1.7, 14.8, 1, 0.2, "sky"), ...tree(-54.6, -4, 5.7, 4.6),
    ...steps(-52, 23, 2.8).map((x) => { const y = x > -10 ? 0.5 : 0.5 + (-10 - x) * 0.09; return unit(x, y - 0.4, 56.4, 0.14, 0.5, 5, "trimWhite"); }), unit(5.8, LT, 56, 5, 2.6, 5, "brown"), unit(-26, LT, 40, 5, 2.6, 5, "brown"),
    // dark corners that lean in toward the roof: a filled triangle on both walls and the roof between them
    { k: "poly", pts: [[14, LT + 0.1], [19.8, LT + 0.1], [19.8, LT - 6]], out: -54.5, thick: 0.45, tone: "slate" }, { k: "poly", pts: [[-29.3, LT + 0.1], [-23.2, LT + 0.1], [-29.3, LT - 6]], out: -52.4, thick: 0.45, tone: "slate" }, { k: "ramp", pts: [[19.5, -54.6], [14.5, -54.6], [19.5, -49.6]], tops: [LT + 0.2, LT + 0.75, LT + 0.75], deep: 0.8, tone: "slate" }, { k: "ramp", pts: [[-29, -52.5], [-23, -52.5], [-29, -46.5]], tops: [LT + 0.2, LT + 0.75, LT + 0.75], deep: 0.8, tone: "slate" },
    ...steps(0, 12, 0.5).flatMap((q) => [unit(19.65, LT - 0.5 - q, 54.8 - (5.8 - q * 0.96) / 2, 0.5, 0.55, 5.8 - q * 0.96, "slate"), unit(-29.15, LT - 0.5 - q, 52.7 - (5.8 - q * 0.96) / 2, 0.5, 0.55, 5.8 - q * 0.96, "slate")]),
    // the forecourt on the south street: round tables, two planters, the ramp's white wall on the drive
    ...([[-53, 15, 2.5], [-49.6, 19, 1.1], [-53.4, 22, 2.6], [-57, 19, 3.4]] as const).flatMap(([x, b, y]): Op[] => [{ k: "tank", x, y: y - 0.4, back: b, r: 0.75, h: 1.15, tone: "trimWhite" }, ...[-1.2, 1.2].map((d) => unit(x + d, y - 0.3, b, 0.5, 0.75, 0.5, "slate"))]), ...([[-55, 26, 3], [-55, 9.6, 3], [-47.6, 9.6, 0.9], [-46, 26, 0.4]] as const).flatMap(([x, b, y]) => [unit(x, y - 0.8, b, 5, 1.4, 2.6, "stone"), unit(x, y + 0.6, b, 4.6, 0.7, 2.2, "moss"), ...tree(x, b, y + 0.6, 4.6)]), ...[[-17, 10.6], [-7, 10.6], [-7, 2.6], [-31, 6]].flatMap(([x, b]) => tree(x!, b!, 0.6, 5.4)), ...steps(-24, 11, 7.6).flatMap((b) => tree(-61.6, b, 3.2, 4.4)), ...steps(-10, 9, 8).flatMap((b) => tree(26.4, b + 3.6, 0.3, 4.4)),
    ...[53.9, 57.3].map((b) => unit(-15, 0, b, 11, 2.3, 0.35, "trimWhite")), unit(-9.6, 0, 55.6, 0.35, 2.3, 3.6, "trimWhite"), unit(-15, 0, 55.6, 10.6, 1.05, 3.2, "ink"),
    ...([[0, 31], [-20, 31], [-34, 29]] as const).flatMap(([x, b]) => [unit(x, -0.1, b, 6, 0.7, 2.6, "red"), unit(x, 0.6, b, 5.4, 0.7, 2, "moss")]),
    ...steps(-10, 9, 8).map((b) => unit(26.4, -0.5, b, 1.1, 0.9, 5, "moss")), ...steps(-26, 10, 8).map((b) => unit(-61.6, 2.7, b, 1.1, 0.9, 4, "moss"))],
  signs: [], flank: { at: "left", windows: [], ops: lyK.side }, extra: { windows: lyK.windows, doors: lyK.doors },
  note: "The scan was flown while it was being built: its two taller floors are read from the photos",
};
// The corner of Lyle and Broadway: a white double house with a slate mansard front, a tin porch and a stepped tin roof.
const SH = { cols: 1, panes: "sash", frame: "white", trim: 0.14 } as const, dhWin = [2.0, 6.2, 9.0, 13.2].map((x): Win => ({ x, y: 4.9, w: 1.1, h: 1.9, ...SH })), dhDoors = [{ x: 5.6, w: 1.1, h: 2.3, name: "Double house, Broadway at Lyle" }, { x: 9.6, w: 1.1, h: 2.3, name: "Double house, Broadway at Lyle" }];
const doubleHouse: Lot = {
  id: "way/683936806", name: "Double house, Broadway at Lyle", side: "N", u: [-125.4, -110.2], front: -73.3, depth: 15.1, height: 9.6, wall: "white", outline: [[-125.4, -73.3], [-110.2, -73.3], [-110.2, -97], [-116.9, -97], [-116.9, -88.4], [-118.8, -88.4], [-118.8, -96.8], [-125.4, -96.8]],
  blocks: [{ x: [0, 6.6], back: [15.1, 23.5], top: 9.3, wall: "white" }, { x: [8.5, 15.2], back: [15.1, 23.7], top: 9.3, wall: "white" }],
  windows: [...dhWin, ...[2.4, 12.8].map((x): Win => ({ x, y: 0.9, w: 1.8, h: 1.8, ...SH, cols: 2 }))], doors: dhDoors,
  ops: [...sills(dhWin, "trimWhite"), awning(7.6, 7.5, 15.6, "slate", 0.7, 2.2), awning(7.6, 3.2, 15.4, "roofTin", 2.4, 0.8), ...[0.4, 4.2, 7.6, 11, 14.8].map((x) => box(x, 0, 0.3, 3.2, 2.2, "wood", -1.9)), box(7.6, 0, 15.2, 0.12, 2.4, "concrete"), ...[0.2, 7.6, 15.0].map((x) => unit(x, 9.5, 8, 0.4, 0.9, 15, "white")), unit(7.6, 9.6, 8, 14.6, 0.15, 14.6, "steel"), unit(3.3, 9.3, 19.6, 6.2, 0.15, 7.6, "steel"), unit(11.8, 9.3, 19.6, 6.2, 0.15, 7.6, "steel")],
  signs: [], flank: { at: "left", windows: [0.9, 4.9].flatMap((y) => row(1, 22.5, 6, y, 1.1, 1.9, SH)), ops: [box(11.7, 0, 23.4, 0.5, 0.1, "concrete")] },
  extra: { windows: wall("E", -110.2, -96.4, -74.4, 5, [0.9, 4.9], 1.1, 1.9, SH) },
};
const lyleDoors = [{ x: 7.4, w: 1.1, h: 2.3, name: "122 Lyle Avenue" }];
const lyleHouse: Lot = {
  id: "way/683936807", name: "122 Lyle Avenue", side: "N", u: [-126.7, -111.9], front: -102.8, depth: 8.7, height: 6.8, wall: "white", windows: [...row(0.6, 14.2, 4, 4.2, 1.0, 1.7, SH), { x: 3, y: 1, w: 1.1, h: 1.7, ...SH }, { x: 11.8, y: 1, w: 1.1, h: 1.7, ...SH }], doors: lyleDoors,
  ops: [box(7.4, 0, 14.8, 0.5, 0.1, "stone"), box(7.4, 6.55, 15.6, 0.3, 0.45, "trimWhite"), hip(7.4, 6.8, 15.8, 3.0, -0.3, 9.7, "slate"), awning(7.4, 2.6, 3, "slate", 1.2, 0.6), unit(4, 7.4, 4.4, 0.8, 2.8, 0.8, "red")], signs: [],
  flank: { at: "left", windows: [1, 4.2].flatMap((y) => row(0.6, 8, 2, y, 1.0, 1.7, SH)), doors: [{ x: 4.35, w: 1.1, h: 2.3, name: "122 Lyle Avenue" }], ops: [awning(4.35, 2.7, 6.4, "slate", 1.6, 0.7), box(4.35, 6.55, 8.7, 0.3, 0.3, "trimWhite")] },
};
// 1904: a gray one-storey front with a big gridded window, a patio behind a low brick wall, and to the right a broad brick chimney.
const roDoors = [{ x: 4.5, w: 1.9, h: 2.4, name: "Bar Roka" }];
const roka: Lot = {
  id: "strip/bar-roka", name: "Bar Roka", side: "N", u: [-90.9, -81.5], front: -83.3, depth: 31.6, height: 5.6, wall: "slate",
  windows: [{ x: 1.9, y: 0.7, w: 2.8, h: 2.3, cols: 4, panes: "grid", frame: "iron" }, { x: 7.5, y: 0.7, w: 3.0, h: 2.3, cols: 2, panes: "pane", frame: "iron" }], doors: roDoors,
  ops: [box(4.7, 5.3, 9.6, 0.4, 0.25, "steel"), box(4.7, 0, 9.4, 0.5, 0.1, "ink"), awning(4.5, 2.7, 2.8, "ink", 1.0, 0.4), { k: "deck", x0: 0.2, x1: 12, from: -5.0, to: -0.2, y: 0.1, tone: "concrete", tables: 4 }, unit(1.6, 0, -5.2, 3.2, 0.95, 0.35, "red"), unit(9.1, 0, -5.2, 7.0, 0.95, 0.35, "red"), unit(0.1, 0, -2.6, 0.35, 0.95, 5.2, "red"), unit(12.4, 0, -2.6, 0.35, 0.95, 5.2, "red"), unit(4, 5.6, 9, 2.2, 1.3, 2), unit(6, 5.6, 17, 2.4, 1.4, 2.4), unit(3, 5.6, 24, 2, 1.2, 2)],
  signs: [{ x: 4.7, y: 3.7, w: 5.6, h: 1.0, lines: ["BAR ROKA", "izakaya"], bg: "#15171a", ink: "#f4ead6", tube: "#ff5a4d", out: 0.14, neon: 0.9 }],
  flank: { at: "left", windows: [{ x: 5, y: 1, w: 1.8, h: 1.6, cols: 2, panes: "pane", frame: "iron" }], ops: [box(15.8, 5.3, 31.6, 0.4, 0.2, "steel")] }, note: "Announced for the old Tavern at 1904; whether it has opened could not be confirmed",
};
const roSide = [{ x: 2.0, w: 1.2, h: 2.3, name: "Bar Roka side room" }];
const rokaSide: Lot = {
  id: "strip/bar-roka-side", name: "Bar Roka side room", side: "N", u: [-81.45, -72.9], front: -90.8, depth: 24, height: 7.1, wall: "slate", windows: [{ x: 7.4, y: 0.9, w: 1.5, h: 2.2, cols: 1, panes: "pane", frame: "iron" }], doors: roSide,
  ops: [box(4.8, 0, 2.6, 8.2, 0.9, "brown"), box(4.8, 8.2, 3.0, 0.25, 1.1, "stone"), box(2.0, 3.0, 3.0, 1.7, 0.14, "mint"), box(4.3, 6.85, 8.5, 0.35, 0.25, "steel"), unit(4.27, 7.1, 12, 8.4, 0.12, 23.8, "trimWhite"), ...tree(15.1, 21.7, -0.2, 13), ...tree(12.7, -4.4, -0.2, 8), unit(7.2, 0, -2.8, 2.6, 1.0, 0.4, "stone"), unit(4, 7.2, 9, 2, 1.2, 2), unit(5, 7.2, 16, 2, 1.2, 2)], signs: [],
};
// The hotel: eleven white storeys on a two-storey base the color of sand, punched windows, blank white ends and a green metal roof.
const EM = { cols: 2, panes: "pane", frame: "iron", trim: 0.08 } as const, emY = steps(5.2, 10, 2.74);
// Embassy Suites: a plain white block of ten floors with a green rim, a glass pyramid over its atrium and two green gables. Guests drive in from the
// north-west, under a canopy with a little pyramid of its own; the south-east end carries the name.
const emK = shell("N", [2.4, 42.5], -20.1), EH = 34.6;
const emCols = (w: Wallside, ps: readonly number[], wide = 1.5, ys: readonly number[] = emY): void => { for (const p of ps) for (const y of ys) { w.win(p, y, wide, 1.75, { ...EM, deep: y < 7 ? 0.36 : 0.2 }); w.op(p, y - 0.25, wide + 0.4, 0.16, y < 7 ? 0.28 : 0.14, "trimWhite"); } };
emCols(emK.front(), [8.6, 12.4, 16.2, 20, 23.8, 27.6, 31.4, 35.2]);
emCols(emK.left(3.2), [16.8, 20.3, 25.3]); emCols(emK.left(3.2), [29], 2.6); emCols(emK.left(0.2), [33.9, 37.8, 42.3]); emCols(emK.back(56.2), [3.6, 7.6, 11.6, 14.6, 17.6, 22.8, 25.8, 28.8, 32.8, 36.8]); // a grayer foot under a ledge, all the way round
for (const [w, a, b] of [[emK.front(), 0, 40.1], [emK.left(0), 0, 13.8], [emK.left(3.2), 13.8, 32.7], [emK.left(0.2), 32.7, 56.2], [emK.back(56.2), 0.2, 40.2], [emK.right(40.2), 32.7, 56.2], [emK.right(36.7), 13.8, 32.7], [emK.right(40.1), 0, 13.8]] as const) { w.op((a + b) / 2, 0, b - a, 7.2, 0.16, "trimWhite"); w.op((a + b) / 2, 7.15, b - a, 0.34, 0.3, "chalk"); }
{ // the north-east side is blank but for a tall niche under a small green pediment; paler squares high on the walls
  const w = emK.right(36.7), a = emK.right(40.2); w.op(27, 9.4, 5.6, 14.4, 0.3, "trimWhite"); w.op(27, 10, 4.8, 13.2, 0.36, "stone"); w.win(27, 11, 3, 5.2, { ...EM, deep: 0.5, cols: 3, bar: 0.5 }); w.win(27, 17.4, 3, 4.6, { ...EM, deep: 0.5, cols: 3, bar: 0.5 }); w.op(25.6, 26.6, 13.8, 0.6, 0.8, "trimWhite"); for (let i = 0; i < 12; i++) { w.op(25.6, 27.2 + i * 0.29, 13 * (1 - i / 12), 0.3, 0.4, "trimWhite"); for (const s of [-1, 1]) w.op(25.6 + s * 6.7 * (1 - i / 12), 27.2 + i * 0.29, 0.9, 0.34, 0.8, "verdigris"); } w.op(25.6, 27.9, 1.5, 1.5, 0.5, "verdigris"); w.op(25.6, 28.1, 1, 1.1, 0.56, "trimWhite");
  emK.left(3.2).op(28.8, EH + 0.9, 1.5, 1.5, 0.75, "verdigris"); emK.back(56.2).op(20.2, EH + 1.2, 1.6, 1.6, 0.7, "verdigris"); for (const p of [10.9, 29.6]) emK.back(56.2).op(p, 8, 0.7, EH - 7.6, 0.4, "trimWhite"); emK.front().op(7, EH - 2.6, 1.6, 1.6, 0.24, "sky");
  for (const [f, p] of [[a, 6.9], [a, 44.4], [w, 17.4], [w, 29.4]] as const) f.op(p, EH - 7, 5, 6.2, 0.14, "silver");  emK.left(0.2).op(6.9, EH - 7, 5, 6.2, 0.14, "silver"); a.op(44.4, 0.05, 4.4, 3.2, 0.1, "roofTin");
  // the lobby's glass under the canopy, a side door below the gable
  const b = emK.back(56.2); for (const p of [17.4, 32]) b.win(p, 0.4, 4, 3, { ...EM, cols: 4, deep: 0.4 }); b.door(24.7, 2.4, 2.8, "Embassy Suites"); b.op(24.7, 0, 2.6, 2.8, 0.3, "black"); b.win(24.7, 0.15, 2.3, 2.5, { ...EM, cols: 2, deep: 0.45 }); b.op(24.7, 3.4, 11, 0.5, 0.5, "verdigris"); emK.left(3.2).op(23.3, 0, 2.2, 2.7, 0.12, "slate"); emK.left(3.2).op(23.3, 2.9, 3.4, 0.4, 1.4, "verdigris");
}
/** A glass pyramid over a box of the plan: four faces of their own tone, dark ribs every meter and a half. Tones: front, back, left, right. */
const pyramid = (x0: number, x1: number, b0: number, b1: number, y: number, h: number, tones: readonly [Tone, Tone, Tone, Tone]): Op[] => {
  const cx = (x0 + x1) / 2, cb = (b0 + b1) / 2, face = (a: [number, number], b: [number, number], tone: Tone): Op => ({ k: "ramp", pts: [[a[0], -a[1]], [b[0], -b[1]], [cx, -cb]], tops: [y, y, y + h], deep: 0.3, tone });
  const rib = (a: [number, number], b: [number, number], q: number, across: boolean): Op => { const [e, f] = across ? [0.07, 0] : [0, 0.07]; return { k: "ramp", pts: [[a[0] - e, -(a[1] - f)], [a[0] + e, -(a[1] + f)], [b[0] + e, -(b[1] + f)], [b[0] - e, -(b[1] - f)]], tops: [y + 0.06, y + 0.06, y + 0.06 + h * q, y + 0.06 + h * q], deep: 0.12, tone: "slate" }; };
  const nx = Math.round((x1 - x0) / 1.5), nb = Math.round((b1 - b0) / 1.5), out: Op[] = [face([x0, b0], [x1, b0], tones[0]), face([x1, b1], [x0, b1], tones[1]), face([x0, b1], [x0, b0], tones[2]), face([x1, b0], [x1, b1], tones[3])];
  for (let i = 1; i < nx; i++) { const x = x0 + (i * (x1 - x0)) / nx, q = 1 - Math.abs(x - cx) / (x1 - cx); if (q > 0.05) out.push(rib([x, b0], [x, b0 + (cb - b0) * q], q, true), rib([x, b1], [x, b1 - (b1 - cb) * q], q, true)); }
  for (let i = 1; i < nb; i++) { const b = b0 + (i * (b1 - b0)) / nb, q = 1 - Math.abs(b - cb) / (b1 - cb); if (q > 0.05) out.push(rib([x0, b], [x0 + (cx - x0) * q, b], q, false), rib([x1, b], [x1 - (x1 - cx) * q, b], q, false)); }
  return out;
};
const embassy: Lot = {
  id: "way/592153795", name: "Embassy Suites by Hilton Nashville at Vanderbilt", side: "N", u: [2.4, 42.5], front: -20.1, depth: 56.2, frontDepth: 13.8, height: EH, tall: 39.6, wall: "chalk",
  outline: [[2.4, -20.1], [42.5, -20.1], [42.5, -33.9], [39.1, -33.9], [39.1, -52.8], [42.6, -52.8], [42.6, -76.3], [2.6, -76.3], [2.6, -52.8], [5.6, -52.8], [5.6, -33.9], [2.4, -33.9]],
  blocks: [{ x: [3.2, 36.7], back: [13.8, 32.7], top: EH, wall: "chalk" }, { x: [0.2, 40.2], back: [32.7, 56.2], top: EH, wall: "chalk" }, { x: [13.7, 36.5], back: [9.5, 44], y0: EH, top: EH + 1.7, wall: "chalk" }, { x: [1.2, 5.2], back: [3, 10.4], y0: EH, top: 39.4, wall: "chalk" }, { x: [36.7, 43], back: [31, 42.5], top: 21, wall: "chalk" }],
  windows: [], doors: [{ x: 4.4, w: 1.2, h: 2.3, name: "Embassy Suites, staff door" }],
  ops: [noRoofKit, ...emK.ops,
    // the green rim round the roof
    ...([[20.1, 0.1, 40.8, 0.6], [0.1, 6.9, 0.6, 14.2], [40, 6.9, 0.6, 14.2], [38.4, 13.9, 3.8, 0.6], [1.7, 13.9, 3.6, 0.6], [3.1, 23.2, 0.6, 19], [36.8, 23.2, 0.6, 19], [1.7, 32.6, 3.6, 0.6], [38.4, 32.6, 3.8, 0.6], [0.1, 44.4, 0.6, 24], [40.2, 44.4, 0.6, 24], [20.1, 56.2, 40.8, 0.6]] as const).flatMap(([x, b, w, d]) => [unit(x, EH - 0.9, b, w + 0.3, 0.6, d + 0.3, "trimWhite"), unit(x, EH - 0.3, b, w, 0.4, d, "trimWhite"), unit(x, EH + 0.1, b, w + 0.2, 0.4, d + 0.2, "verdigris")]),
    unit(40, 20.9, 36.8, 6, 0.3, 11.5, "brown"),
    // the atrium's glass pyramid, the turned box and the machines beside it
    unit(24.1, EH + 1.7, 26.8, 15.4, 0.4, 11, "trimWhite"), ...pyramid(17.4, 31, 21.8, 31.8, EH + 2.1, 2.2, ["concrete", "trimWhite", "stone", "chalk"]), { k: "ramp", pts: [[18, -32.8], [23.4, -38.4], [18, -44], [12.6, -38.4]], tops: [EH + 4.6, EH + 4.6, EH + 4.6, EH + 4.6], deep: 4, tone: "trimWhite" }, unit(10.6, EH, 24, 1.1, 1, 16, "steel"), unit(12, EH, 31.6, 3, 1, 1, "steel"), ...[14, 20, 27, 32].flatMap((x) => [6.8, 47.4].map((b) => unit(x, EH, b, 2.8, 1.5, 2.2, "roofTin"))), ...[17, 24, 30].map((x) => unit(x, EH, 3.4, 1.6, 1.2, 1.6, "steel")), ...steps(8, 9, 3.6).map((b) => unit(9.6, EH, b, 0.7, 0.8, 0.7, "steel")),
    // the two green gables: one over the south-west windows, one over the drive
    { k: "ridge", x0: 2.6, x1: 7.4, y: EH + 0.6, from: 21.6, to: 36, h: 4.4, tone: "verdigris" }, unit(2.75, EH, 28.8, 0.2, 1.4, 13, "trimWhite"), { k: "poly", pts: [[10.5, EH + 0.6], [30, EH + 0.6], [20.2, EH + 5]], out: -51.6, thick: 4.8, tone: "verdigris" }, { k: "poly", pts: [[12.4, EH + 0.8], [28, EH + 0.8], [20.2, EH + 4.3]], out: -51.4, thick: 5.2, tone: "trimWhite" },
    // the canopy at the drive on its posts, with a glass cap
    ...[20.6, 28.8].flatMap((x) => [59.6, 68.8].map((b) => unit(x, 0, b, 1.1, 5, 1.1, "trimWhite"))), unit(24.7, 5, 63.2, 10.4, 1.7, 13.8, "trimWhite"), unit(24.7, 6.7, 63.2, 10, 0.1, 13.4, "chalk"), ...pyramid(22.2, 27.2, 61, 66, 6.8, 2.4, ["concrete", "trimWhite", "stone", "chalk"]),
    // beds round the turning circle, dumpsters and a delivery truck's bay on the parking side
    unit(22.5, -0.3, 73, 15, 0.9, 3.4, "moss"), unit(22.5, -0.3, 73, 15.8, 0.55, 4.2, "stone"), unit(1.8, -0.3, 61.8, 6, 1, 9, "moss"), ...curve(30, 66.7, 8, 0.4, -Math.PI / 2, 0, 0.35, 1.4, "trimWhite", 12), unit(38.2, -1, 71.7, 0.4, 1.35, 10, "trimWhite"), ...curve(11, 63.9, 6, 0.4, -Math.PI, -Math.PI / 2, 0.35, 1.4, "trimWhite", 12),
    // on the south-west side a shed, a high white wall and a big shrub; behind the south-east end a walled pen with the hotel's machines
    unit(-1.4, 0, 41, 3, 5, 6, "trimWhite"), unit(-1.4, 5, 41, 3.4, 0.25, 6.4, "brown"), unit(-1.2, 0, 9, 0.4, 7, 18, "trimWhite"), { k: "tank", x: -1.8, y: -0.2, back: 21.4, r: 2, h: 2, tone: "moss" }, { k: "tank", x: -1.8, y: 1.8, back: 21.4, r: 1.95, h: 1.8, tone: "moss", top: 0.6 }, unit(23.2, 0, -5.8, 0.4, 2.6, 10, "concrete"), unit(36, 0, -5.8, 0.4, 2.6, 10, "concrete"), unit(29.6, 0, -10.8, 13, 2.6, 0.4, "concrete"), unit(27, 0, -6, 3, 2, 4, "steel"), unit(32, 0, -7, 4, 1.7, 2.6, "roofTin"), ...[36.4, 48].map((b) => unit(-1, -0.2, b, 1.2, 1.1, 7, "moss")), unit(43.2, 0, 7, 2.2, 1.6, 4.4, "green")],
  signs: [{ x: 16, y: EH - 2.55, w: 15, h: 1.5, lines: ["EMBASSY SUITES"], shape: "letters", bg: "transparent", ink: "#6d889c", tube: "#8fc4ff", out: 0.3, neon: 0.8 }],
  flank: { at: "left", windows: [], ops: emK.side }, extra: { windows: emK.windows, doors: emK.doors },
};

// ---------------------------------------------------------------- Division Street
// 1903: a narrow black two-storey bar with a red cornice that steps round its bays, a covered patio down at the sidewalk.
const heDoors = [{ x: 5.9, w: 1.8, h: 2.5, name: "Heartbreaker's Hideaway" }];
const heartbreakers: Lot = {
  id: "way/683936786", name: "Heartbreaker's Hideaway", side: "S", u: [-25.5, -16.4], front: 13.4, depth: 28.4, height: 9.4, wall: "black", blocks: [{ x: [1.2, 7.4], back: [28.4, 30.7], top: 7.2, wall: "black" }],
  windows: [...[1.7].map((x): Win => ({ x, y: 5.2, w: 1.5, h: 2.3, cols: 2, panes: "grid", frame: "iron" })), { x: 2.4, y: 0.8, w: 2.8, h: 2.2, cols: 2, panes: "pane", frame: "iron" }], doors: heDoors,
  ops: [box(4.55, 9.0, 9.5, 0.55, 0.35, "copperRed"), { k: "poly", pts: [[3.2, 4.5], [6.0, 4.5], [6.0, 8.0], [4.6, 9.0], [3.2, 8.0]], out: 0.9, thick: 0.9, tone: "slate" }, unit(-0.4, 0, 7.6, 1.0, 9.4, 5, "black"), unit(9.5, 0, 7.6, 1.0, 9.4, 5, "black"), unit(-0.4, 9.0, 7.6, 1.4, 0.55, 5.4, "copperRed"), unit(9.5, 9.0, 7.6, 1.4, 0.55, 5.4, "copperRed"), unit(0, 9.05, 14, 0.4, 0.55, 28, "copperRed"), unit(9.1, 9.05, 14, 0.4, 0.55, 28, "copperRed"),
    unit(4.8, 3.1, -2.8, 10, 0.22, 5.4, "ink"), ...[0, 4.8, 9.6].map((x) => unit(x, 0, -5.2, 0.22, 3.1, 0.22, "ink")), { k: "deck", x0: 0, x1: 4.4, from: -5.2, to: -0.3, y: 0.1, tone: "deckWood", rail: "copperRed", tables: 2 }, unit(4.5, 9.4, 9, 2.2, 1.3, 2), unit(4.8, 9.4, 18, 2.6, 1.5, 2.4),
    // the low wing toward 19th: a white roof that leans on the bar, a red framed gallery with a black band of small windows over it
    unit(-2.5, -0.4, 8.5, 5.2, 5.8, 15, "black"), { k: "ramp", pts: [[-5.5, -0.7], [0, -0.7], [0, -16.3], [-5.5, -16.3]], tops: [5.6, 8.3, 8.3, 5.6], deep: 0.35, tone: "trimWhite" }, { k: "ramp", pts: [[-5.1, -1], [0, -1], [0, -1.2], [-5.1, -1.2]], tops: [5.4, 8, 8, 5.4], deep: 3, tone: "black" }, { k: "ramp", pts: [[-5.1, -15.8], [0, -15.8], [0, -16], [-5.1, -16]], tops: [5.4, 8, 8, 5.4], deep: 3, tone: "black" },
    ...steps(2.5, 5, 3).flatMap((b) => [unit(-5.14, 0.3, b, 0.1, 2.9, 2.5, "glass"), unit(-5.16, 4.2, b, 0.1, 0.8, 1.2, "glass"), unit(-5.2, 1.7, b, 0.12, 0.1, 2.5, "copperRed")]), ...steps(1, 6, 3).map((b) => unit(-5.22, -0.3, b, 0.22, 3.8, 0.35, "copperRed")), unit(-5.22, 3.3, 8.5, 0.24, 0.35, 15.2, "copperRed"), unit(-2.5, 0.3, 0.94, 3.6, 2.8, 0.1, "glass"),
    // a gabled bay with a gridded window, the shed and the bins behind
    unit(7, 5, -0.12, 2.6, 3, 0.1, "glass"), ...[6.1, 7, 7.9].map((x) => unit(x, 5, -0.2, 0.1, 3, 0.06, "trimWhite")), ...[5, 6, 7, 8].map((y) => unit(7, y, -0.2, 2.6, 0.1, 0.06, "trimWhite")), unit(-3, -0.4, 25, 3, 2.9, 5, "trimWhite"), unit(-3, 2.5, 25, 3.3, 0.15, 5.3, "steel"), ...[2.4, 4.6].map((x) => unit(x, -0.3, 33.4, 1.8, 1.7, 1.6, "green"))],
  signs: [{ x: 4.6, y: 3.45, w: 7.4, h: 0.85, lines: ["HEARTBREAKER'S HIDEAWAY"], bg: "#1a0f14", ink: "#ff7aa8", tube: "#ff3d7f", out: 0.2, neon: 1.2 }, { x: 8.9, y: 5.4, w: 1.1, h: 2.8, lines: ["BAR"], blade: 0.4, stacked: true, bg: "#7d1420", ink: "#ffe9c4", tube: "#ffb0c8", neon: 1.1 }],
  flank: { at: "right", windows: [{ x: 3, y: 5.2, w: 2.6, h: 2.0, cols: 4, panes: "grid", frame: "white" }, { x: 14, y: 5.4, w: 1.4, h: 1.8, cols: 1, panes: "pane", frame: "iron" }, { x: 20, y: 5.4, w: 1.4, h: 1.8, cols: 1, panes: "pane", frame: "iron" }], doors: [{ x: 17, w: 1.1, h: 2.3, name: "Heartbreaker's Hideaway side door" }] },
};
// 1907: two charcoal boxes side by side, the west one with a tin-roofed upstairs porch over the door, tables out front.
const GO = { cols: 2, panes: "pane", frame: "iron" } as const, goDoors = [{ x: 4.6, w: 1.9, h: 2.5, name: "1907 Division Street" }, { x: 16.4, w: 1.6, h: 2.4, name: "1907 Division Street, west room" }];
const golfBar: Lot = {
  id: "way/683936771", name: "1907 Division Street", side: "S", u: [-65, -43.2], front: 15.3, depth: 17.4, height: 7.6, wall: "slate", outline: [[-65, 15.3], [-43.2, 15.3], [-43.2, 32.7], [-53.8, 32.7], [-53.8, 44.7], [-64.6, 44.7], [-65, 32.7]],
  blocks: [{ x: [10.6, 21.4], back: [17.4, 29.4], top: 7.4, wall: "slate" }, { x: [0.3, 10.6], back: [17.4, 23.6], top: 4.5, wall: "slate" }],
  windows: [{ x: 1.9, y: 0.7, w: 2.6, h: 2.3, ...GO }, { x: 8.1, y: 0.7, w: 3.2, h: 2.3, ...GO, cols: 3 }, ...row(0.6, 10, 3, 4.5, 2.0, 1.7, GO), { x: 12.9, y: 0.7, w: 2.6, h: 2.3, ...GO }, { x: 19.8, y: 0.7, w: 2.6, h: 2.3, ...GO }, ...row(11.4, 21.2, 3, 4.2, 2.2, 2.0, GO)], doors: goDoors,
  ops: [box(5.2, 7.2, 10.6, 0.8, 0.2, "ink"), box(10.7, 0, 0.35, 7.7, 0.2, "ink"), awning(5.2, 3.3, 9.6, "ink", 1.3, 0.7), { k: "deck", x0: 11.1, x1: 21.6, from: -4.2, to: 0, y: 3.6, tone: "steel", rail: "ink", tables: 3 }, unit(16.4, 6.5, -2.2, 11.4, 0.24, 4.8, "steel"), ...[11.3, 16.4, 21.4].map((x) => unit(x, 0, -4.0, 0.24, 6.5, 0.24, "ink")), { k: "deck", x0: 0.6, x1: 10, from: -6.5, to: -1.5, y: 0.1, tone: "concrete", rail: "ink", umbrellas: { tone: "awningRed", n: 3 }, tables: 3 }, unit(5.4, 7.62, 8.8, 10.2, 0.1, 16.6, "trimWhite"), unit(16.2, 7.62, 8.8, 10, 0.1, 16.6, "trimWhite"), unit(3, 7.7, 6, 2.2, 1.3, 2, "steel"), unit(6, 7.7, 11, 2.2, 1.3, 2, "steel"), unit(5.4, 4.5, 20.5, 10, 0.1, 6, "trimWhite"), ...[2.4, 5, 8.2].map((x) => unit(x, 4.6, 20.4, 1.5, 1, 1.5, "steel")), unit(16, 7.7, 9, 2, 1.1, 2)],
  signs: [{ x: 5.2, y: 6.4, w: 6.4, h: 0.72, lines: ["GOLF BAR", "loud pants encouraged"], bg: "#12301f", ink: "#fff3c9", tube: "#ffe45c", out: 0.24, neon: 0.9 }],
  flank: { at: "left", windows: row(1, 16.6, 8, 4.4, 0.8, 1.7, { ...GO, cols: 1 }), ops: [box(12.4, 1.2, 3, 2.5, 0.14, "trimWhite"), box(8.7, 7.2, 17.4, 0.5, 0.14, "ink")] }, note: "Named after a real golfer and listed both as open and closed, so the sign is generic",
};
// On the lawn across from it: a three-storey red brick block of flats, white window frames, a white bay up the middle under a slate cap, a flat black tin roof.
const flY = [1.4, 4.9, 8.2], flUp = flY.flatMap((y, k) => (k === 0 ? [1.6, 3.4, 8.7, 10.4] : [2.6, 9.6]).map((x): Win => ({ x, y, w: k === 0 ? 0.95 : 1.2, h: 2.0, ...SH, trim: 0.2 }))), flDoors = [{ x: 6.0, w: 1.2, h: 2.4, name: "Brick apartments on Division" }];
const flats: Lot = {
  id: "way/683936791", name: "Brick apartments on Division", side: "N", u: [-76.6, -64.6], front: -13.2, depth: 14.6, height: 11.4, wall: "red", blocks: [{ x: [0.4, 5.9], back: [14.6, 17.4], top: 11, wall: "white" }], windows: flUp, doors: flDoors,
  ops: [noRoofKit, ...([[17, 0, 9], [18, 7, 11], [17.6, 14, 12], [18.4, 21, 11]] as const).flatMap(([x, b, s]) => tree(x, b, -0.3, s)), unit(-2.6, -0.5, 6, 2.6, 0.7, 20, "turf"), unit(2.2, -0.4, -2.6, 4.6, 1.8, 1.6, "moss"), ...sills(flUp, "trimWhite"), box(6, 0, 12, 0.7, 0.1, "stone"), ...[2.6, 9.6].map((x) => box(x, 7.0, 1.6, 1.1, 0.1, "trimWhite")), box(6, 3.6, 2.7, 6.6, 1.1, "white"), ...[4.75, 7.25].map((x) => box(x, 0, 0.35, 3.6, 1.0, "trimWhite")), hip(6, 10.2, 3.0, 1.3, -1.0, 2.6, "slate"), ...[4.7, 7.9].flatMap((y) => [5.4, 6.6].flatMap((x): Op[] => [unit(x, y, -1.12, 0.8, 1.7, 0.06, "trimWhite"), unit(x, y + 0.1, -1.16, 0.6, 1.5, 0.06, "glass")])),
    box(6, 11.15, 12.4, 0.35, 0.25, "ink"), unit(6, 11.45, 7.3, 12.2, 0.2, 14.8, "charcoal"), unit(3.1, 11, 16, 5.5, 0.15, 2.8, "steel"), ...[3.4, 6.7, 9.6].flatMap((y) => [1.8, 4.4].map((x) => unit(x, y - 2.2, 17.46, 0.9, 1.6, 0.1, "glass"))), ...[8, 9.6].map((x) => unit(x, -0.4, 16.2, 1.3, 1.4, 1.1, "green")), ...[[-1, 4.2], [7.8, 13]].map(([a, b]) => unit((a! + b!) / 2, -0.6, -5.2, b! - a!, 1.5, 0.3, "stone")), ...[0, 1, 2].map((q) => unit(6, -0.6, -4.6 + q * 0.4, 3.4, 0.75 + q * 0.17, 0.4, "concrete")), unit(8, 11.6, 8, 1.6, 0.3, 1.6, "trimWhite"), unit(1.6, 11.5, 11.6, 0.9, 1.6, 0.9, "red"), box(6, 0, 2.6, 0.2, 1.8, "concrete"), box(2, 0, 3.6, 0.9, 1.4, "green", -0.5), box(10, 0, 3.6, 0.9, 1.4, "green", -0.5)], signs: [],
  flank: { at: "left", windows: flY.flatMap((y) => [1.8, 4.6, 7.2, 11.6].map((x): Win => ({ x, y, w: 1.0, h: 1.8, ...SH }))), ops: [box(9.4, 0, 0.3, 11, 0.4, "red"), box(7.3, 11.15, 14.6, 0.35, 0.2, "ink")] },
  extra: { windows: wall("E", -64.6, -27.4, -14, 4, flY, 1.0, 1.8, SH) },
};
// 1919: Odie's. A round tin hall at the sidewalk, a long blue tin roof behind, orange sheds round a lawn of picnic tables.
const arc = (x: number, r: number, y: number, h: number): (readonly [number, number])[] => Array.from({ length: 13 }, (_, i) => [+(x - r * Math.cos((i * Math.PI) / 12)).toFixed(2), +(y + h * Math.sin((i * Math.PI) / 12)).toFixed(2)] as const);
const odDoors = [{ x: 6.8, w: 2.2, h: 2.6, name: "Odie's" }];
/** A four sided tent roof on poles. */
const tent = (x0: number, x1: number, b0: number, b1: number, y: number, h: number): Op[] => [{ k: "gable", x: (x0 + x1) / 2, y, back: b0 + 0.2, w: x1 - x0, h, depth: b1 - b0, tone: "blue" }, unit((x0 + x1) / 2, y - 0.25, (b0 + b1) / 2, x1 - x0, 0.28, b1 - b0, "blue"), ...[x0 + 0.3, x1 - 0.3].flatMap((x) => [b0 + 0.3, b1 - 0.3].map((b) => unit(x, -0.3, b, 0.18, y + 0.2, 0.18, "steel")))];
const DOTS: Readonly<Record<string, string>> = { O: "111101101101111", D: "110101101101110", I: "010010010010010", E: "111100110100111", S: "111100111001111" };
/** White letters painted on a roof that rises away from the street, read from the street. at: roof height by depth. */
const roofText = (text: string, x: number, back: number, wide: number, deep: number, at: (b: number) => number): Op[] => [...text].flatMap((c, i) => [...DOTS[c]!].flatMap((on, n): Op[] => { if (on === "0") return []; const a = x + (i * 4 + (n % 3)) * wide, b = back + (4 - Math.floor(n / 3)) * deep; return [{ k: "ramp", pts: [[a, -b], [a + wide, -b], [a + wide, -(b + deep)], [a, -(b + deep)]], tops: [at(b) + 0.1, at(b) + 0.1, at(b + deep) + 0.1, at(b + deep) + 0.1], deep: 0.12, tone: "trimWhite" }]; }));
const odies: Lot = {
  id: "way/683962457", name: "Odie's", side: "S", u: [-149.6, -136], front: 9, depth: 13.4, height: 3.2, wall: "black", outline: [[-149.6, 9], [-136, 9], [-136, 43], [-142.4, 43], [-142.4, 30.4], [-156, 30.4], [-156, 39], [-162, 39], [-162, 22.4], [-149.6, 22.4]],
  blocks: [{ x: [0, 26], back: [13.4, 21.4], top: 5.0, wall: "red" }, { x: [0, 6.4], back: [21.4, 34], top: 3.8, wall: "redPaint" }, { x: [20, 26], back: [21.4, 30], top: 3.8, wall: "redPaint" }],
  ...join(shopfront(13.6, 3.1, "ink", 4, odDoors, { x0: 0.4, x1: 13.2, base: 0.5 }), {
    ops: [{ k: "poly", pts: arc(6.8, 7.0, 3.0, 3.6), out: 0.35, thick: 13.8, tone: "steel" }, { k: "poly", pts: arc(6.8, 6.6, 3.1, 3.2), out: 0.45, thick: 0.3, tone: "ink" }, { k: "ridge", x0: -0.3, x1: 26.3, y: 5.0, from: 13.1, to: 21.8, h: 1.5, tone: "blue" }, ...[5, 12, 20].map((x) => unit(x, 5.9, 18.5, 2.2, 1.1, 1.6)),
      ...roofText("ODIES", 14.2, 13.35, 0.6, 0.72, (b) => 5.05 + ((b - 13.1) * 1.5) / 4.35), { k: "ridge", x0: -0.3, x1: 6.7, y: 3.8, from: 21.4, to: 30.2, h: 0.9, tone: "rust" }, { k: "ridge", x0: 19.7, x1: 26.3, y: 3.8, from: 21.4, to: 30.3, h: 0.9, tone: "rust" },
      // two blue tents and the rust roofs round the yard
      ...tent(13.9, 25.5, 3.2, 11.2, 3, 1.3), ...tent(6.8, 17, 30.8, 42, 3.2, 1.4), ...([[27.6, 5.9, 6, 7], [23.8, 36, 11, 10.6], [0.8, 37, 8, 14]] as const).flatMap(([x, b, w, d], i) => [unit(x, 3.2, b, w, 0.25, d, "rust"), unit(x, 3.44, b, w * 0.6, 0.2, d * 0.7, "rust"), ...[-1, 1].flatMap((s) => [-1, 1].map((q) => unit(x + s * (w / 2 - 0.3), -0.3, b + q * (d / 2 - 0.3), 0.2, 3.6, 0.2, "ink"))), unit(x, 0, b + (i ? 0 : 1), w * 0.5, 1.05, 0.8, "plank")]), ...[9.4, 12.8, 16.2].flatMap((x): Op[] => [24.4, 28].map((back) => ({ k: "umbrella", x, y: 0, back, r: 1.3, tone: "yellow" }))),
      { k: "deck", x0: 14.4, x1: 26, from: 0.6, to: 12.8, y: 0.15, tone: "deckWood", rail: "ink", tables: 5 }] }),
  doors: odDoors, signs: [{ x: 6.8, y: 3.5, w: 8.4, h: 1.7, lines: ["ODIE'S"], bg: "#12325f", ink: "#ffffff", tube: "#ffb347", out: 0.5, neon: 1.1 }],
  flank: { at: "left", windows: row(1, 12.6, 3, 1.0, 2.0, 1.5, { cols: 2, panes: "pane", frame: "iron" }), ops: [box(10.7, 0, 21.4, 0.5, 0.08, "steel")] },
};
// 1921: a blue-gray box set far back, a yellow front under a long pale canopy, tan shade sails and games on the lawn before it.
const HD = { cols: 4, panes: "pane", frame: "iron" } as const, hdDoors = [{ x: 9.0, w: 2.0, h: 2.5, name: "Happy Does" }];
const sail = (x: number, back: number, w: number, d: number): Op[] => [unit(x, 3.3, back, w, 0.1, d, "trimCream"), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]): Op => unit(x + (a! * w) / 2, 0, back + (b! * d) / 2, 0.16, 3.6, 0.16, "steel"))];
const happyDoes: Lot = {
  id: "way/683962461", name: "Happy Does", side: "S", u: [-190, -165], front: 28.9, depth: 21.7, height: 5.0, wall: "slate", blocks: [{ x: [0.6, 24.4], back: [10.6, 21.7], top: 6.5, wall: "slate" }], windows: [{ x: 5.0, y: 0.7, w: 4.6, h: 2.2, ...HD }, { x: 13.4, y: 0.7, w: 4.6, h: 2.2, ...HD }, { x: 20.6, y: 0.7, w: 4.6, h: 2.2, ...HD }], doors: hdDoors,
  ops: [box(9.4, 3.2, 17, 2.0, 0.3, "yellow"), box(1.2, 0, 2.4, 5.2, 0.34, "yellow"), unit(14.6, 3.0, -1.4, 20.6, 0.24, 2.6, "roofTin"), ...[4.6, 11, 17.8, 24.6].map((x) => unit(x, 0, -2.5, 0.2, 3.0, 0.2, "steel")), unit(21, 5, 5, 6, 1.4, 5, "slate"), unit(3, 5, 5, 5, 1.0, 5, "slate"), unit(12.5, 6.5, 19, 20, 0.9, 4, "slate"), ...[[8, 8, 5], [12, 13, 6.5], [16, 7, 5], [8, 14, 6.5]].map(([x, b, y]) => unit(x!, y!, b!, 2, 1.1, 2)), ...[[1, -17.4], [6, -17.6], [11, -17.2], [21.4, -17.6]].flatMap(([x, b], i): Op[] => [{ k: "umbrella", x: x!, y: 0.05, back: b!, r: 1.5, tone: i % 2 ? "teal" : "orangePaint" }]),
    // the fenced lawn over the lane, a hedge at its edge
    ...([[5.2, 32.6, 13, 0.1], [5.2, 48.4, 13, 0.1], [-1.2, 40.5, 0.1, 15.8], [11.6, 40.5, 0.1, 15.8]] as const).map(([x, b, w, d]) => unit(x, -0.6, b, w, 1.8, d, "ink")), unit(5.2, -0.6, 49.6, 13, 1.5, 1.2, "moss"),
    ...sail(5.0, -8, 6, 5), ...sail(4.6, -14.4, 6, 5), ...sail(13.4, -8.6, 4, 5), ...sail(18.4, -8, 3.4, 4), ...[14.5, 16.2].map((x) => unit(x, 0.1, -14.5, 0.7, 0.4, 2.4, "yellow")), unit(21.5, 0, -14, 3.6, 2.6, 3, "copperRed"), unit(4, 0, -19.2, 8, 1.0, 0.16, "plank"), unit(17.6, 0, -19.2, 14, 1.0, 0.16, "plank")],
  signs: [{ x: 9.4, y: 3.5, w: 7.6, h: 1.35, lines: ["HAPPY DOES", "karaoke, games, questionable cornhole"], bg: "#f2bf32", ink: "#1d2f5a", tube: "#fff1a8", out: 0.36, neon: 1 }],
};
// 1816: Red Door Saloon in the old corner house, cream walls under dark pyramid roofs in the point between Division and the alley.
const rdDoors = [{ x: 14.4, w: 1.8, h: 2.5, name: "Red Door Saloon" }];
const redDoor: Lot = {
  id: "way/683936779", name: "Red Door Saloon", side: "S", u: [62.4, 100.6], front: 5.6, depth: 13.4, height: 4.4, wall: "cream", cover: 0, outline: ([[5, 0], [38.2, 0], [38.2, 13.8], [32.3, 13.8], [32.3, 7.8], [29.3, 7.8], [29.3, 18.8], [23.3, 18.8], [23.3, 20.8], [16.3, 20.8], [16.3, 13.4], [5, 13.4]] as const).map(([x, b]): [number, number] => [100.6 - x, 5.6 + b]),
  blocks: [{ x: [5, 22], back: [0, 13.4], top: 5.7, wall: "cream" }, { x: [18.3, 29.3], back: [7.8, 18.8], top: 8, wall: "cream" }, { x: [16.3, 23.3], back: [13.4, 20.8], top: 4.9, wall: "cream" }, { x: [32.3, 38.2], back: [0, 13.8], top: 5.2, wall: "white" }], windows: [8, 11, 20.2, 25.2, 30, 35.4].map((x): Win => ({ x, y: 1.0, w: 2.2, h: 1.7, cols: 3, panes: "grid", frame: "iron" })), doors: rdDoors,
  // a pyramid over the old house, a long gable toward 18th, low flat roofs round them and a white parapet at the point
  ops: [noRoofKit, box(21.6, 0, 33.2, 0.6, 0.1, "stone"), awning(21.6, 3.3, 32.6, "wood", 0.9, 0.9), unit(23.8, 7.9, 13.3, 12.2, 0.2, 12.2, "trimWhite"), { k: "gable", x: 23.8, y: 8.1, w: 12.2, h: 2.8, depth: 12.2, back: 7.4, tone: "wood" }, { k: "gable", x: 23.8, y: 8.3, w: 3, h: 1.6, depth: 4, back: 7.3, tone: "wood" }, unit(23.8, 8.3, 7.6, 1, 0.9, 0.2, "trimWhite"), { k: "ridge", x0: 4.4, x1: 20, y: 5.7, from: -0.7, to: 14, h: 1.8, tone: "wood" }, ...[4.95, 5.05].map((x) => unit(x, 5.7, 6.7, 0.12, 1, 8, "cream")), unit(5, 6.7, 6.7, 0.12, 0.5, 3.4, "cream"),
    unit(19.8, 4.9, 17.6, 7, 0.12, 7, "steel"), unit(35.3, 5.2, 6.9, 5.6, 0.1, 13.4, "trimWhite"), unit(29, 4.4, 3.6, 6.4, 0.12, 7, "wood"), unit(34, 5.3, 4, 1.4, 0.9, 1.3, "steel"), unit(36.6, 5.3, 9, 1.4, 0.8, 1.3, "steel"),
    // the deck at the end with its rail and steps, a tall pale wall round the patio
    unit(1.6, -0.2, 7.6, 6.6, 1.25, 11.4, "deckWood"), ...[1.5, 2].flatMap((y) => [unit(-1.6, y, 7.6, 0.1, 0.08, 11.4, "ink"), unit(1.6, y, 13.3, 6.6, 0.08, 0.1, "ink"), unit(1.6, y, 1.9, 6.6, 0.08, 0.1, "ink")]), ...[2, 7.6, 13.2].map((b) => unit(-1.6, 1, b, 0.12, 1.1, 0.12, "ink")), ...[0, 1, 2, 3].map((q) => unit(-2 - q * 0.35, -0.2, 7.6, 0.35, 1.05 - q * 0.22, 2.4, "deckWood")), unit(41, -0.4, 3, 5, 2.6, 0.3, "stone"), unit(43.4, -0.4, 6, 0.3, 2.6, 6, "stone"),
    box(14.4, 0, 3.2, 3.2, 0.3, "awningRed"), { k: "poly", pts: [[12.2, 3.2], [16.6, 3.2], [14.4, 4.8]], out: 1.1, thick: 1.3, tone: "awningRed" }],
  signs: [{ x: 21.6, y: 3.0, w: 6.6, h: 0.9, lines: ["RED DOOR SALOON", "since 2002, the door is still red"], bg: "#7c1518", ink: "#ffeccb", tube: "#ff6a5a", out: 1.0, neon: 1 }], note: "A tower and a sign hide most of this front in the photos: windows are a guess",
};

// ---------------------------------------------------------------- 19th Avenue South
// The Moore Building. A dark blue parking base behind loose white blades, a wing whose windows step sideways on every floor, and a taller glass
// block set back over a tan band, round a corner terrace. Plan and roofs from the city aerial of 2026, the base from the 2022 scan (which caught
// the building at that height), floors, tops and the street side from Google Earth of October 2025. x runs north from the corner, back runs west.
const MO = { w: 56.6, deep: 46.6, base: 23.5, wing: 63.5, glass: 68.5, south: 9.7, north: 53.5, step: 12.5, inner: 27, set: 2, band: 6.8, well: 2 } as const;
const moRows = steps(7.4, 13, 4.2), moAt = (back: number): number => -9.1 - back, moU = (x: number): number => -28.7 + x;
/** Panes in three wide lights. The blinds are down on three of the upper floors toward the street. */
const moLook = (w: number, i: number): Partial<Win> => ({ cols: Math.max(1, Math.round(w / 1.9)), panes: "pane", frame: "iron", trim: 0.07, glass: i >= 8 && i <= 10 ? "stripGlassTeal" : "stripGlassBlue" });
/** One wall of stepped windows from a to b: every other floor starts half a window later. put turns a place along the wall into a window. */
const stepped = <T>(a: number, b: number, put: (at: number, y: number, w: number, more: Partial<Win>) => T, from = 0): T[] => moRows.flatMap((y, i) => {
  if (y < from) return [];
  const out: T[] = [], lo = a + 0.7, hi = b - 0.7; for (let p = lo - (i % 2 ? 0 : 4.6); p < hi; p += 9.6) { const l = Math.max(lo, p), r = Math.min(hi, p + 8.1); if (r - l > 1) out.push(put(+((l + r) / 2).toFixed(2), y, +(r - l).toFixed(2), moLook(r - l, i))); } return out;
});
/** The glass block: one long window on every floor over the tan band. */
const moBands = steps(MO.base + MO.band + 0.75, 9, 4.15), moGlass = (w: number): Partial<Win> & { w: number; h: number } => ({ w, h: 3.5, cols: Math.round(w / 3.2), panes: "pane", frame: "iron", trim: 0.03, glass: "stripGlassBlue" });
/** The ground outside its walls over the street floor, m: the side street climbs west, the lot behind falls north. */
const slope = (at: number, knots: readonly (readonly [number, number])[]): number => { const i = Math.max(1, knots.findIndex(([k]) => k >= at)), [a, p] = knots[i - 1]!, [b, q] = knots[i]!; return p + ((q - p) * Math.min(1, Math.max(0, (at - a) / (b - a)))); };
const moSouth = (back: number): number => slope(back, [[0, 1.45], [13, 2.22], [18, 2.46], [23, 2.7], [28, 2.92], [33, 3.12], [38, 3.27], [50, 3.42]]), moWest = (x: number): number => slope(x, [[0, 2.75], [10, 2.35], [20, 1.85], [30, 0.95], [40, 0.65], [60, 0.4]]), moNorth = (back: number): number => slope(back, [[0, -0.95], [6, -0.65], [18, -0.35], [50, -0.3]]), moEast = (x: number): number => slope(x, [[0, 1.25], [14, 0.45], [28, 0.05], [44, -0.65], [57, -0.95]]);
/** Paving that follows the slope, from one x to another and one depth to another, lift over the ground. */
const sheet = (xs: readonly [number, number], b0: number, b1: number, ground: (back: number) => number, lift: number, tone: Tone): Op => ({ k: "ramp", pts: [[xs[0], -b0], [xs[1], -b0], [xs[1], -b1], [xs[0], -b1]], tops: [b0, b0, b1, b1].map((b) => ground(b) + lift), deep: 0.8, tone });
/** A flat thing on that ground: a painted line, a bed. */
const laid = (x: number, back: number, w: number, d: number, top: number, tone: Tone): Op => unit(x, top - 1.2, back, w, 1.2, d, tone);
/** Level rows of white blades in long runs with short breaks, which wander from row to row. */
const blades = (a: number, b: number, y0: number, y1: number, put: (at: number, y: number, len: number) => Op): Op[] => steps(y0, Math.floor((y1 - y0) / 1.6) + 1, 1.6).flatMap((y, i) => {
  const out: Op[] = []; for (let p = a + (i % 3 ? 0 : 1.6 + (i % 2)), k = 0; p < b - 1; k++) { const r = Math.min(b, p + 6 + ((i * 2.3 + k * 4.1) % 6)); if (r - p > 0.8) out.push(put(+((p + r) / 2).toFixed(2), y, +(r - p).toFixed(2))); p = r + 1.4 + ((i * 1.7 + k * 2.9) % 3.4); } return out;
});
const moDoors = [{ x: 14, w: 2.4, h: 2.8, name: "The Moore Building" }, { x: 44, w: 2.0, h: 2.7, name: "The Moore Building shops" }];
const moore: Lot = {
  id: "way/1115328363", name: "The Moore Building", side: "N", u: [-28.7, 27.9], front: -9.1, depth: MO.deep, frontDepth: MO.step, height: MO.base, tall: MO.glass, wall: "indigo", cover: 0,
  blocks: [{ x: [MO.south, MO.north], back: [MO.step, MO.inner], top: MO.base, wall: "indigo" }, { x: [MO.north, MO.w], back: [MO.step, 41.6], top: 24, wall: "indigo" }, { x: [MO.north - 0.4, MO.w + 0.1], back: [1.2, 14.5], top: 29, wall: "indigo" },
    { x: [0, MO.south], back: [MO.step, MO.deep], top: MO.wing, wall: "indigo" }, { x: [MO.south, MO.north], back: [MO.inner, MO.deep], top: MO.wing, wall: "indigo" },
    // the glass block in four, two of them the sunken yards on its roof
    { x: [MO.south, MO.north], back: [MO.set, 13.6], y0: MO.base, top: MO.glass, wall: "glass" }, { x: [17.2, 41.2], back: [13.6, MO.inner], y0: MO.base, top: MO.glass, wall: "glass" },
    { x: [MO.south, 17.2], back: [13.6, MO.inner], y0: MO.base, top: MO.glass - MO.well, wall: "glass" }, { x: [41.2, MO.north], back: [13.6, MO.inner], y0: MO.base, top: MO.glass - MO.well, wall: "glass" }],
  ...join(shopfront(MO.w, 4.6, "trimWhite", 9, moDoors, { x0: 1.5, x1: 52, base: 0.3, beam: 0.7, transom: 0.4 }), {
    windows: stepped(0, MO.south, (x, y, w, more): Win => ({ x, y, w, h: 3.1, ...more, deep: -MO.step }), MO.base + 1).concat(moBands.map((y): Win => ({ x: 31.6, y, ...moGlass(43), deep: -MO.set }))),
    ops: [...blades(0.6, 52.6, 5.6, 22.8, (x, y, w) => box(x, y, w, 0.18, 0.45, "trimWhite")), ...blades(0.4, MO.step - 0.2, 5.6, 22.8, (b, y, d) => unit(-0.2, y, b, 0.45, 0.18, d, "trimWhite")), ...blades(15, 41.2, 5.6, 23, (b, y, d) => unit(MO.w + 0.2, y, b, 0.45, 0.18, d, "trimWhite")),
      // the terrace: pale paving, a six-sided bed with a tree, round tables, loungers, a glass guard
      unit(4.9, MO.base, 6.2, 9.4, 0.12, 12, "trimWhite"), ...([[3.2, 0.12, 0.55, "steel"], [2.9, 0.67, 0.4, "green"]] as const).map(([r, y, h, tone]): Op => ({ k: "wedge", y: MO.base + y, h, tone, pts: Array.from({ length: 6 }, (_, i): [number, number] => [6.1 + r * Math.cos((i * Math.PI) / 3), -8.1 + r * Math.sin((i * Math.PI) / 3)]) })), { k: "umbrella", x: 6.1, y: MO.base + 0.9, back: 8.1, r: 1.9, tone: "green" },
      ...[10.1, 7.6, 5.1, 1.6].flatMap((b): Op[] => [{ k: "tank", x: 1.4, y: MO.base + 0.12, back: b, r: 0.75, h: 0.72, tone: "steel" }]), ...[4.6, 5.8, 7, 8.2].map((x) => unit(x, MO.base + 0.12, 1.9, 0.6, 0.4, 1.8, "tan")), box(4.9, MO.base, 9.8, 1.1, 0.08, "sky"), unit(0.05, MO.base, 6.2, 0.1, 1.1, 12.5, "sky"),
      // the tan band with its planting, the floor lines of the glass, silver walls where it stands over the wing, ducts and fans
      box(31.6, MO.base, 43.8, MO.band, 0.05 - MO.set, "plank", MO.set), unit(9.66, MO.base, 5.3, 0.1, MO.band, 6.6, "plank"), ...steps(10.2, 60, 0.72).map((x) => box(x, MO.base + 0.1, 0.36, MO.band - 0.3, 0.14 - MO.set, "tan", MO.set)), ...steps(2.5, 8, 0.72).map((b) => unit(9.58, MO.base + 0.1, b, 0.12, MO.band - 0.3, 0.36, "tan")), unit(18.6, MO.base, 1, 17, 1.7, 1.7, "green"), unit(40.5, MO.base, 1, 25, 0.9, 1.7, "green"), box(31.6, MO.base, 43.8, 0.9, 0.1, "trimWhite"),
      ...moBands.flatMap((y) => [far(31.6, y - 0.45, 43.9, 0.28, MO.set, 0.16, "roofTin"), unit(MO.north + 0.06, y - 0.45, 14.5, 0.3, 0.28, 25, "roofTin"), unit(9.6, y - 0.45, 7.3, 0.3, 0.28, 10.4, "roofTin")]),
      unit(31.6, MO.wing, MO.inner + 0.08, 43.8, 4.9, 0.2, "trimWhite"), unit(9.62, MO.wing, 19.8, 0.2, 4.9, 14.5, "trimWhite"), ...[1.6, 3.3].flatMap((y) => [unit(31.6, MO.wing + y, MO.inner + 0.14, 43.8, 0.12, 0.24, "steel"), unit(9.58, MO.wing + y, 19.8, 0.24, 0.12, 14.5, "steel")]),
      unit(17.7, MO.wing, 28.6, 13, 1, 1, "trimWhite"), unit(14.2, MO.glass - MO.well, 20.6, 3.4, 1.7, 8.6, "trimWhite"), unit(11.4, MO.glass - MO.well, 18, 1.8, 1.2, 3, "steel"), unit(47.6, MO.glass - MO.well, 19.6, 10, 0.9, 4.6, "steel"), ...[45.2, 50.1].map((x): Op => ({ k: "tank", x, y: MO.glass - MO.well + 0.9, back: 19.6, r: 2, h: 0.4, tone: "roofTin" })),
      unit(26.75, MO.wing, 36.85, 53.5, 0.22, 19.5, "trimWhite"), unit(4.85, MO.wing, 19.8, 9.7, 0.22, 14.6, "trimWhite"), unit(31.6, MO.glass, 7.8, 43.8, 0.22, 11.6, "trimWhite"), unit(29.2, MO.glass, 20.3, 24, 0.22, 13.4, "trimWhite"), unit(9.7, 0, MO.deep + 0.02, 0.16, MO.wing, 0.06, "indigo"),
      unit(47.4, MO.glass - MO.well, 26.85, 12.2, MO.well, 0.3, "steel"), unit(MO.north - 0.15, MO.glass - MO.well, 20.3, 0.3, MO.well, 13.4, "steel"), unit(13.4, MO.glass - MO.well, 26.85, 7.5, MO.well, 0.3, "roofTin"), unit(9.85, MO.glass - MO.well, 20.3, 0.3, MO.well, 13.4, "roofTin"),
      // the street floor on the side street, which climbs from 1.5 m over the front corner to 3.2: a pale wall, the canopy over the way in, beds and a corner seat; the pale foot of the west wall; the garage canopy
      unit(-0.06, 0, 29.6, 0.3, 7, 34, "trimWhite"), unit(-1.1, 6.72, 28.6, 2, 0.26, 8.4, "steel"), ...([[9.8, 2.35], [14.4, 2.6], [19, 2.85]] as const).map(([b, h]) => unit(-3.1, 0, b, 0.9, h, 4.4, "green")), unit(-2.6, 0, 3.6, 1.6, 2.1, 5, "concrete"), unit(-2.6, 2.1, 3.6, 1.1, 0.3, 4.4, "green"), unit(-1.1, 2, 3.6, 0.6, 0.12, 5, "plank"),
      unit(26.7, 0, MO.deep + 0.06, 53.4, 6.2, 0.3, "trimWhite"), ...[27, 37, 47].map((x) => unit(x, 0.9, MO.deep + 0.16, 6, 3.2, 0.3, "ink")), unit(MO.w + 1.7, 2.8, 36.6, 3.2, 0.26, 10, "steel"), ...[32, 41.2].map((b) => unit(MO.w + 3.1, -0.8, b, 0.16, 3.7, 0.16, "steel")),
      ...steps(13, 7, 4.7).map((b) => sheet([-0.32, -4.9], b, b + 4.7, moSouth, 0.17, "stone")), ...steps(20.9, 12, 1).map((b) => sheet([-0.4, -4.8], b, b + 0.5, moSouth, 0.24, "trimWhite")), ...steps(1, 7, 6).map((b) => sheet([MO.w + 0.05, MO.w + 1.2], b, b + 6, (q) => Math.max(moNorth(q), -0.95 + q * 0.012), 0.1, "concrete")), ...steps(-1, 17, 2.7).map((x) => laid(x, 55.1, 0.16, 5, moWest(x) + 0.16, "trimWhite")), ...steps(13, 12, 2.7).map((b) => laid(MO.w + 6.2, b, 5, 0.16, moNorth(b) + 0.16, "trimWhite")), ...steps(3, 9, 6.4).map((x) => laid(x, -4.5, 4.6, 1.3, moEast(x) + 0.35, "green"))] }),
  doors: moDoors, signs: [{ x: 14, y: 4.75, w: 6.6, h: 0.64, lines: ["THE MOORE BUILDING"], bg: "#15171b", ink: "#ffffff", tube: "#ffffff", out: 0.5, neon: 0.7 }],
  flank: { at: "right", windows: [], doors: [{ x: 19, w: 1.8, h: 2.5, name: "Highland Yoga" }], ops: [], signs: [{ x: 26, y: 3.4, w: 8.0, h: 0.95, lines: ["HIGHLAND YOGA"], shape: "letters", bg: "transparent", ink: "#ffffff", tube: "#ffffff", out: 0.12, neon: 0.7 }] },
  extra: { doors: [{ x: 0, y: 2.84, w: 1.9, h: 2.5, name: "The Moore Building, side street", u: moU(0) - 0.25, at: moAt(21.6), face: "W" }], windows: [
    { x: 0, y: 4, w: 4, h: 2.4, cols: 2, panes: "pane", frame: "iron", glass: "stripGlassBlue", u: moU(0) - 0.25, at: moAt(36.6), face: "W" }, { x: 0, y: 3.2, w: 8, h: 3.45, cols: 5, panes: "slim", frame: "iron", glass: "stripGlassBlue", u: moU(0) - 0.25, at: moAt(28.6), face: "W" },
    ...stepped(MO.step, MO.deep, (b, y, w, more): FaceWin => ({ x: 0, y, w, h: 3.1, ...more, u: moU(0), at: moAt(b), face: "W" })), ...stepped(0, MO.north, (x, y, w, more): FaceWin => ({ x: 0, y, w, h: 3.1, ...more, glass: "stripGlassBlue", u: moU(x), at: moAt(MO.deep), face: "N" })),
    ...stepped(MO.inner, MO.deep, (b, y, w, more): FaceWin => ({ x: 0, y, w, h: 3.1, ...more, glass: "stripGlassBlue", u: moU(MO.north), at: moAt(b), face: "E" }), 24),
    ...moBands.flatMap((y, i): FaceWin[] => [{ x: 0, y, ...moGlass(24.2), u: moU(MO.north), at: moAt(14.5), face: "E" }, { x: 0, y, ...moGlass(10), ...(i === 3 || i === 5 ? { glass: "stripGlassTeal" as const } : {}), u: moU(MO.south), at: moAt(7.3), face: "W" }])] },
  note: "Shape and floors from the 2026 aerial, the 2022 scan and Google Earth. The street floor is half hidden by trees in every view",
};
// Americana Apartments: a white eight-storey slab, small windows in pairs, a roof deck with a blue pool.
const AM = { cols: 2, panes: "pane", frame: "iron", trim: 0.07 } as const, amY = steps(1.2, 8, 2.8), amDoors = [{ x: 20, w: 1.8, h: 2.4, name: "Americana Apartments" }];
const amRow = (n: number): { x: number; w: number }[] => Array.from({ length: n }, (_, i) => ({ x: 2 + i * 4 - (i % 2 ? 0.5 : 0), w: i % 2 ? 1.0 : 1.9 }));
const americana: Lot = {
  id: "way/450607577", name: "Americana Apartments", side: "N", u: [-27.9, 11.8], front: -68.4, depth: 11.8, height: 23.2, wall: "white", outline: [[-27.9, -68.4], [11.8, -68.4], [11.8, -80.2], [4.6, -80.2], [4.6, -85], [-27.9, -85]], blocks: [{ x: [0, 32.5], back: [11.8, 16.6], top: 23.1, wall: "white" }],
  windows: amY.flatMap((y) => amRow(10).map(({ x, w }): Win => ({ x, y, w, h: 1.45, ...AM }))), doors: amDoors,
  ops: [box(19.85, 22.9, 39.9, 0.45, 0.2, "trimWhite"), awning(20, 2.7, 4, "navy", 2, 0.5), unit(17.4, 24.4, 8, 26, 0.3, 14, "roofTin"), ...[5, 17, 30].flatMap((x) => [1.4, 14.6].map((b) => unit(x, 23.2, b, 0.3, 1.2, 0.3, "steel"))), unit(18, 24.72, 8, 12.6, 0.08, 5.8, "deckWood"), unit(18, 24.82, 8, 11.4, 0.06, 4.6, "blue"), ...steps(13, 6, 1.9).flatMap((x) => [3.4, 12.6].map((b) => unit(x, 24.72, b, 0.7, 0.3, 1.6, "trimWhite"))), unit(2.4, 23.22, 8, 4.4, 0.12, 15, "brown"), unit(33.6, 23.2, 7, 4.6, 2.6, 6, "white"), ...[25.1, 25.8, 26.4].flatMap((y) => [unit(17.4, y, 0.9, 27, 0.1, 0.1, "steel"), unit(17.4, y, 15.2, 27, 0.1, 0.1, "steel"), unit(4, y, 8, 0.1, 0.1, 14.4, "steel"), unit(30.9, y, 8, 0.1, 0.1, 14.4, "steel")]), ...steps(4, 7, 4.48).flatMap((x) => [0.9, 15.2].map((b) => unit(x, 24.6, b, 0.14, 1.9, 0.14, "steel"))), unit(41, -1, 6, 1.2, 1.9, 14, "moss"), unit(-1, -1, 8, 0.9, 1.7, 14, "moss")],
  signs: [{ x: 20, y: 3.3, w: 5, h: 0.62, lines: ["AMERICANA APARTMENTS"], bg: "#24415f", ink: "#ffffff", out: 0.1, neon: 0.5 }],
  flank: { at: "left", windows: amY.slice(1).flatMap((y) => [4.2, 11.6].map((x): Win => ({ x, y, w: 1.7, h: 1.45, ...AM }))), doors: [{ x: 11.6, w: 1.6, h: 2.3, name: "Americana Apartments, Chet Atkins Place" }], ops: [box(5.4, 0, 8.4, 2.6, 0.24, "slate")], signs: [{ x: 5.4, y: 1.3, w: 4.6, h: 0.8, lines: ["AMERICANA"], shape: "letters", bg: "transparent", ink: "#ffffff", tube: "#ffffff", out: 0.28, neon: 0.5 }] },
  extra: { windows: amY.flatMap((y) => amRow(8).map(({ x, w }): FaceWin => ({ x: 0, y, w, h: 1.45, ...AM, u: -27.9 + x, at: -85, face: "N" }))) },
};
// 19th between Adelicia and Chet Atkins: a narrow three-storey office, a gray tin roof at the south end, a flat white one to the north.
// Two halves: a flat white roof over slate blue walls with a long band of glass on the street, and a taller half under one steep roof that starts low on the
// street side. Both come out over the line on the map. x runs north from the corner of Chet Atkins.
const ofK = shell("N", [-93.1, -50], -9.7), OFF = { mid: 21.6, flat: 11.6, low: 12, ridge: 15.6, high: 13.8 } as const;
{
  const f = ofK.front(-2.3), g = ofK.front(-4.1), b = ofK.back(10.9), r = ofK.right(43.1), l = ofK.left(0), glass = { cols: 5, panes: "pane", frame: "white", bar: 0.3, deep: 0.16 } as const, slot = { cols: 1, panes: "pane", frame: "white", deep: 0.14 } as const;
  // the north half: pale blue over a tan foot, a band of glass, one row of tall lights in three groups
  f.op(32.4, 0, 21.4, OFF.flat, 0.05, "sky"); f.op(32.4, 0, 21.4, 1, 0.09, "latte"); for (const x of [27.6, 32.4, 37.2]) f.win(x, 1, 4.4, 2.8, glass); f.door(41.4, 1.5, 2.4, "19th Avenue offices", -0.8); f.op(33, 4.1, 19.6, 0.5, 0.3, "trimWhite");
  f.win(26.2, 6.9, 4, 1, { ...slot, cols: 5 }); for (const x of [31.8, 32.8, 33.8, 34.8]) f.win(x, 6.3, 0.75, 2, slot); for (const x of [30, 36.4]) f.win(x, 7.2, 0.7, 0.7, slot); for (const x of [39, 40.4, 41.8]) f.win(x, 6.3, 0.8, 2, slot);
  // the south half: a tan wall with one ribbon under the eave; the back and the ends are gray and nearly blank
  g.op(10.8, 0, 21.6, OFF.low - 0.2, 0.05, "latte"); g.win(15.2, 8, 10, 1.5, { ...slot, cols: 8 }); g.win(4.4, 2.6, 1.6, 1.6, { ...slot, cols: 2 });
  for (const [x, y] of [[5, 6.4], [9.6, 6.4], [28, 6.8], [33, 6.8], [38.6, 4.4]] as const) b.win(x, y, 1, 1.3, slot); b.op(15.7, 1.5, 1.4, 2.3, 0.1, "ink"); for (const p of [3, 8]) r.win(p, 6.4, 1.1, 1.4, slot); for (const p of [2, 7.4]) l.win(p, 6.6, 1.1, 1.5, slot); r.op(4, 11.2, 13.2, 0.9, 0.12, "trimWhite");
}
const offices: Lot = {
  id: "way/683962487", name: "19th Avenue offices", side: "N", u: [-93.1, -50], front: -9.7, depth: 10.9, height: OFF.flat, wall: "ash", cover: 0, outline: [[-93.1, -5.6], [-71.5, -5.6], [-71.5, -7.4], [-50, -7.4], [-50, -20.6], [-93.1, -20.6]],
  blocks: [{ x: [OFF.mid, 43.1], back: [-2.3, 0.1], top: OFF.flat, wall: "ash" }, { x: [0, OFF.mid], back: [-4.1, 0.1], top: OFF.flat, wall: "ash" }], windows: [], doors: [],
  ops: [noRoofKit, ...ofK.ops, unit(32.4, OFF.flat, 4.3, 21, 0.1, 13, "trimWhite"), ...([[32.4, -2.2, 21.6, 0.35], [32.4, 10.8, 21.6, 0.35], [43, 4.3, 0.35, 13.2]] as const).map(([x, b, w, d]) => unit(x, OFF.flat - 0.4, b, w, 1, d, "trimWhite")), ...[[27, 9.6], [35, 9], [30, 3], [38, 0.6]].map(([x, b]) => unit(x!, OFF.flat, b!, 0.8, 0.6, 0.8, "steel")),
    // the steep half: walls that follow the slopes, the gray roof on top, a notch cut in from the corner
    { k: "ramp", pts: [[0, 4.1], [OFF.mid, 4.1], [OFF.mid, -4], [0, -4]], tops: [OFF.low - 0.2, OFF.low - 0.2, OFF.ridge - 0.2, OFF.ridge - 0.2], deep: 4.2, tone: "ash" }, { k: "ramp", pts: [[0, -4], [12, -4], [12, -10.9], [0, -10.9]], tops: [OFF.ridge - 0.2, OFF.ridge - 0.2, OFF.high - 0.2, OFF.high - 0.2], deep: 4.2, tone: "ash" }, { k: "ramp", pts: [[12, -4], [OFF.mid + 3.6, -4], [OFF.mid + 3.6, -10.9], [12, -10.9]], tops: [OFF.ridge - 0.2, OFF.ridge - 0.2, OFF.high - 0.2, OFF.high - 0.2], deep: 4.2, tone: "ash" },
    { k: "ramp", pts: [[-0.5, 4.6], [OFF.mid + 0.4, 4.6], [OFF.mid + 0.4, -4], [-0.5, -4]], tops: [OFF.low, OFF.low, OFF.ridge, OFF.ridge], deep: 0.25, tone: "steel" }, { k: "ramp", pts: [[-0.5, -4], [OFF.mid + 4, -4], [OFF.mid + 4, -11.4], [-0.5, -11.4]], tops: [OFF.ridge, OFF.ridge, OFF.high, OFF.high], deep: 0.25, tone: "steel" }, { k: "ramp", pts: [[-0.55, -5.6], [11.2, -6], [-0.55, -9.4]], tops: [15.28, 15.18, 14.36], deep: 0.1, tone: "ink" }, { k: "ramp", pts: [[-0.55, -5.4], [11.4, -5.9], [11.4, -6.1], [-0.55, -5.6]], tops: [15.5, 15.36, 15.34, 15.5], deep: 0.3, tone: "trimWhite" },
    // the white stair box at the joint on the street, a hood and steps behind, a hedge and planting along the glass, tall trees at the back
    unit(22.4, 0, -3.6, 2, 7.6, 2.8, "trimWhite"), { k: "ramp", pts: [[9.2, 4.1], [21.4, 4.1], [21.4, 6.5], [9.2, 6.5]], tops: [7.6, 7.6, 6.1, 6.1], deep: 0.7, tone: "trimWhite" }, ...[17.6, 19.8].map((x) => unit(x, 6.6, -5, 1.2, 1.1, 1.1, "steel")), awning(41.4, 2.8, 2.6, "steel", 3.6, 0.3),
    // the sloped hood over the back door, planting along the glass, a tan wall with shrubs by the south half, hoops for bikes
    { k: "ramp", pts: [[14.2, -10.9], [17.2, -10.9], [17.2, -12.7], [14.2, -12.7]], tops: [5.1, 5.1, 4.1, 4.1], deep: 0.2, tone: "steel" }, unit(32, -0.5, -3.4, 14, 1, 1.6, "moss"), { k: "ramp", pts: [[2.2, 6.9], [17.2, 6.9], [17.2, 6.6], [2.2, 6.6]], tops: [1.75, 1.1, 1.1, 1.75], deep: 1.6, tone: "latte" }, ...steps(3.4, 7, 2.1).map((x) => unit(x, 0.6 - x * 0.04, -5.6, 1.5, 1.1, 1.3, "moss")), ...[41.4, 42.3, 43.2, 44.1].flatMap((x) => [unit(x, -1.1, -6.7, 0.07, 1, 1, "steel"), unit(x + 0.3, -0.8, -6.7, 0.1, 0.65, 1.5, "navy")]),
    // the car park behind: beds that zigzag along a brown fence; mulch and big trees at the south end, beds and a black planter at the north
    ...steps(3.7, 14, 3).flatMap((x): Op[] => { const y = 2.25 - x * 0.036; return [{ k: "ramp", pts: [[x - 1.5, -28], [x, -24.4], [x + 1.5, -28]], tops: [y + 0.55, y + 0.3, y + 0.5], deep: 1.4, tone: "stone" }, { k: "ramp", pts: [[x - 1.2, -28], [x, -25], [x + 1.2, -28]], tops: [y + 0.75, y + 0.5, y + 0.7], deep: 0.9, tone: "brown" }, unit(x, y + 0.5, 27, 1.1, 0.8, 1, "moss")]; }), { k: "ramp", pts: [[1.2, -28], [23, -28], [23, -28.25], [1.2, -28.25]], tops: [4.5, 3.4, 3.4, 4.5], deep: 2.4, tone: "plank" }, { k: "ramp", pts: [[23, -28], [46, -28], [46, -28.25], [23, -28.25]], tops: [3.4, 1.9, 1.9, 3.4], deep: 2.4, tone: "plank" },
    { k: "ramp", pts: [[-4.6, 0], [-0.6, 0], [-0.6, -26], [-4.6, -26]], tops: [1.55, 1.45, 2.6, 2.7], deep: 1, tone: "brown" }, ...[[1.6, 1.3], [7, 1.6], [12.6, 1.9], [18.4, 2.2], [24.4, 2.7]].flatMap(([b, y], q) => tree(-2.8, b!, y!, 8.6 + (q % 3) * 0.8)), ...[26, 31, 36].flatMap((x) => tree(x, 13.4, 1.2 - (x - 26) * 0.04, 8.4)), ...[[44.6, 11], [44.6, 15.4]].flatMap(([x, b]) => [unit(x!, -1, b!, 3, 0.95, 3.2, "stone"), unit(x!, -0.1, b!, 2.6, 0.5, 2.8, "moss")]), unit(45.7, -1, 7.5, 3, 1.3, 1, "black"), unit(45.7, 0.2, 7.5, 2.6, 0.5, 0.7, "moss")],
  signs: [{ x: 9, y: 3.7, w: 3.4, h: 0.6, lines: ["OFFICES"], bg: "#2a3038", ink: "#ffffff", out: 4.3, neon: 0.3 }], flank: { at: "left", windows: [], ops: ofK.side }, extra: { windows: ofK.windows, doors: ofK.doors }, note: "The street side is seen at a slant and the back through trees: the small windows are a guess, tenant unknown",
};
// The Morris, from the laser scan, the aerial and Google Earth: a white C-shaped tower with blue glass over an orange brick garage. At the corner of
// Chet Atkins a wall of dark glass runs down to the street. A court on the garage roof opens to the alley, and the pool is on the lower south wing.
const MS = { w: 91, base: 24.1, top: 66.2, wing: 62.2, face: 4.2, south: 60.7, corner: 6, end: 85.7, court: 29.2 } as const;
const PK = { cols: 3, panes: "pane", frame: "iron" } as const, MG = { panes: "pane", frame: "iron", trim: 0.05, deep: 0.22, glass: "stripGlassBlue" } as const;
const mrFl = steps(24.9, 13, 3.13), mrTwo = steps(24.8, 6, 6.26), mrTall = steps(0.9, 21, 3.13), mrPark = steps(6.4, 5, 3.4), mrDoors = [{ x: 52, w: 2.2, h: 2.7, name: "The Morris Apartments" }, { x: 22, w: 2.0, h: 2.6, name: "The Morris shops" }];
const mrU = (x: number): number => 65.5 - x, mrAt = (back: number): number => 10.8 + back;
/** Glass along one side, floor by floor, in bays with a pier of the given width between them. */
const bays = (face: Face, line: number, a: number, b: number, step: number, pier: number, ys: readonly number[], h: number, cols: number): FaceWin[] => { const lo = Math.min(a, b), l = Math.abs(b - a), n = Math.max(1, Math.round(l / step)); return wall(face, line, lo, lo + l, n, ys, +(l / n - pier).toFixed(2), h, { ...MG, cols }); };
/** The east walls: white, with pairs of tall glass strips two floors high and a glass corner at each end. */
const strips = (line: number, a: number, b: number, ys: readonly number[]): FaceWin[] => [...bays("S", line, mrU(a), mrU(a + 4), 4, 0.2, ys, 5.7, 3), ...bays("S", line, mrU(b - 4), mrU(b), 4, 0.2, ys, 5.7, 3), ...bays("S", line, mrU(a + 4.6), mrU(b - 4.6), 3.4, 2.05, ys, 5.7, 1)].map((w) => ({ ...w, bar: 0.5 }));
/** White slab edges and dark rails of balconies on the south walls. */
const balconies = (at: number, backs: readonly number[], ys: readonly number[]): Op[] => backs.flatMap((b) => ys.flatMap((y) => [unit(at + 0.7, y - 0.46, b, 1.4, 0.3, 3, "chalk"), unit(at + 1.36, y - 0.16, b, 0.06, 1, 2.9, "sky"), unit(at + 1.38, y + 0.84, b, 0.1, 0.08, 3, "chalk")]));
const condensers = (x0: number, nx: number, b0: number, nb: number, y: number): Op[] => steps(x0, nx, 1.75).flatMap((x) => steps(b0, nb, 1.65).map((b) => unit(x, y, b, 1, 1.1, 1, "steel")));
const morris: Lot = {
  id: "way/575904277", name: "The Morris Apartments", side: "S", u: [-25.5, 65.5], front: 10.8, depth: 42.4, height: MS.base, tall: 70.6, wall: "orange", follow: true,
  blocks: [{ x: [1.9, 31.1], back: [MS.face, 42.2], y0: MS.base, top: MS.top, wall: "chalk" }, { x: [31.1, MS.south], back: [MS.face, 23], y0: MS.base, top: MS.top, wall: "chalk" }, { x: [31.1, 33.6], back: [23, MS.court], y0: MS.base, top: MS.top, wall: "chalk" }, { x: [53, MS.south], back: [23, MS.court], y0: MS.base, top: MS.top, wall: "chalk" }, { x: [33.6, 53], back: [23, MS.court], y0: MS.base, top: 62.9, wall: "chalk" },
    { x: [MS.south, 91.2], back: [-0.9, MS.corner], y0: 0, top: MS.top, wall: "glass" }, { x: [MS.south, 90], back: [MS.corner, 15.6], y0: MS.base, top: MS.top, wall: "chalk" }, { x: [MS.south, MS.end], back: [15.6, MS.court], y0: MS.base, top: MS.top, wall: "chalk" }, { x: [58.6, 85.3], back: [MS.court, 41.4], y0: MS.base, top: MS.wing, wall: "chalk" },
    { x: [58.6, 74.3], back: [18.3, 28.6], y0: MS.top, top: 69.9, wall: "chalk" }],
  ...join(shopfront(60, 5.2, "stone", 9, mrDoors, { x0: 0.5, x1: 59.8, base: 0.4, beam: 0.8, transom: 0.3 }), {
    windows: mrPark.flatMap((y) => row(1.5, 59.5, 11, y, 4.4, 2.2, PK)),
    ops: [noRoofKit, box(30.2, 23.3, 60.6, 0.8, 0.25, "trimWhite"), ...steps(6.8, 10, 5.27).map((x) => box(x, 5.4, 0.5, 18, 0.16, "brown")), awning(52, 3.6, 7, "steel", 2, 0.4),
      // flat white eaves over a dark top floor
      ...([[16.5, 23.2, 31.4, 40.2], [46.2, 13, 28, 19.6], [32.9, 26.4, 1.6, 7.4], [56.6, 26.4, 7.2, 7.4], [73.4, 14.2, 26.4, 32], [89.3, 2.1, 5.4, 7.8], [89, 10.8, 4.8, 9.6]] as const).flatMap(([x, b, w, d]) => [unit(x, MS.top - 0.5, b, w + 0.3, 1.22, d + 0.3, "trimWhite")]), ...([[16.5, 3.4, 31.4, 0.5], [16.5, 43, 31.4, 0.5], [1.1, 23.2, 0.5, 40.2], [46.2, 3.4, 28, 0.5], [76.1, -1.5, 31.8, 0.5], [91.7, 2.1, 0.5, 7.8], [91.1, 10.8, 0.5, 9.6], [86.3, 22.9, 0.5, 14.6]] as const).map(([x, b, w, d]) => unit(x, MS.top + 0.6, b, w, 0.6, d, "roofTin")), unit(72, MS.wing, 35.4, 27.4, 0.3, 12.8, "trimWhite"), unit(43.3, 62.9, 26, 19.2, 0.12, 6, "stone"),
      // the roof's plant: rows of condensers, two chillers with fans, the stair heads
      ...condensers(7, 30, 8.5, 5, 66.9), ...condensers(9, 8, 24.4, 8, 66.9), ...condensers(69.6, 8, 1.4, 8, 66.9), ...condensers(75.8, 5, 15.6, 7, 66.9), unit(66.6, 66.7, 12.2, 3.8, 3.4, 9.6, "steel"), ...[10, 14].map((b): Op => ({ k: "tank", x: 66.6, y: 70.1, back: b, r: 1.5, h: 0.3, tone: "slate" })), unit(12, 66.7, 19, 4.4, 2.6, 2.4, "steel"), unit(23, 66.7, 22, 3, 2.4, 2.6, "trimWhite"), unit(66.4, 69.9, 23.4, 16, 0.2, 10.6, "trimWhite"),
      // the pool in its L on the south wing, loungers, a glass rail
      unit(72, 62.5, 35.4, 25.6, 0.08, 11, "stone"), unit(65.8, 62.58, 34.6, 5.6, 0.08, 8.2, "sky"), unit(73, 62.58, 35.2, 8.8, 0.08, 3.6, "sky"), ...steps(69.6, 6, 1.5).flatMap((x) => [31.4, 39].map((b) => unit(x, 62.6, b, 0.7, 0.4, 1.7, "trimWhite"))), unit(72, 62.5, 41.2, 26.4, 1.1, 0.08, "sky"), unit(85.2, 62.5, 35.4, 0.08, 1.1, 11.8, "sky"), ...[79.5, 83].flatMap((x) => [32, 39].map((b) => unit(x, 62.5, b, 0.25, 2.8, 0.25, "steel"))), unit(81.2, 65.2, 35.5, 4.2, 0.2, 7.6, "steel"),
      // planted terrace over the court, and the court itself: pavers, lawns, beds, a pergola
      unit(40, 63, 25, 9, 0.12, 3, "turf"), ...[46.6, 50].map((x) => unit(x, 63, 26.6, 1.1, 0.75, 1.1, "trimWhite")), ...[35.4, 47].map((x) => unit(x, 63.02, 26, 2.4, 0.04, 5, "roofTin")), ...steps(35, 8, 2.4).map((x) => unit(x, 63, 28.4, 1.6, 0.9, 0.7, "moss")), ...steps(44, 4, 2.4).map((x) => unit(x, 63, 25, 1.4, 0.6, 1.4, "slate")), unit(43.3, 62.9, 29.1, 19.4, 1.1, 0.08, "sky"),
      unit(44.8, MS.base, 35.7, 27.4, 0.12, 12.8, "stone"), ...steps(31.6, 9, 3).flatMap((x, i): Op[] => { const a = i % 2 ? 36.4 : 33.2, b = i % 2 ? 33.2 : 36.4; return [0, 3.4].map((d): Op => ({ k: "ramp", pts: [[x, -(a + d)], [x + 3, -(b + d)], [x + 3, -(b + d + 1.3)], [x, -(a + d + 1.3)]], tops: [24.24, 24.24, 24.24, 24.24], deep: 0.1, tone: "gray" })); }), ...([[37, 34.6, 5.6, 3], [42, 35.6, 5, 3.6], [46.4, 34.4, 4, 3.4]] as const).map(([x, b, w, d]) => unit(x, 24.2, b, w, 0.08, d, "turf")), ...([[33.4, 33, 3, 2.2], [40, 31, 7, 1.1], [50, 31.4, 5, 1.6], [53.4, 38.6, 6, 2.6], [36, 40.6, 7, 1], [47, 40.6, 6, 1]] as const).flatMap(([x, b, w, d]) => [unit(x, 24.2, b, w, 0.6, d, "stone"), unit(x, 24.8, b, w - 0.3, 0.9, d - 0.3, "moss")]), ...steps(31.8, 7, 0.9).map((x) => unit(x, 27, 38.6, 0.16, 0.24, 5, "plank")), ...[31.8, 37.2].flatMap((x) => [36.4, 40.8].map((b) => unit(x, 24.2, b, 0.24, 2.8, 0.24, "plank"))), unit(50.4, 24.2, 36, 4.6, 0.8, 3, "plank"), ...[36, 44].map((b) => unit(b, 24.2, 38.8, 1.6, 0.7, 1.6, "trimWhite")),
      ...balconies(90, [8.4, 12.6], mrFl.slice(0, 12)), ...balconies(MS.end, [18, 22.4], mrFl.slice(0, 12)), unit(90, 63.1, 10.8, 0.6, 2.6, 9.4, "glass"), unit(MS.end, 63.1, 22.4, 0.6, 2.6, 13.4, "glass"), ...steps(7.6, 4, 2.2).map((b) => unit(90, 63.1, b, 0.7, 2.6, 0.12, "ink")), ...steps(17.2, 6, 2.2).map((b) => unit(MS.end, 63.1, b, 0.7, 2.6, 0.12, "ink")), unit(90, 62.7, 10.8, 0.7, 0.4, 9.6, "chalk"), unit(MS.end, 62.7, 22.4, 0.7, 0.4, 13.6, "chalk"), ...balconies(85.3, [31.6, 38.6], mrFl.slice(0, 12)),
      // the walk between the towers with its steps up to the alley, and the narrow terrace over Chet Atkins with tables and an umbrella
      unit(0.95, MS.base, 21, 1.9, 0.1, 41, "stone"), { k: "ramp", pts: [[-5.8, 0.2], [-0.2, 0.2], [-0.2, -24], [-5.8, -24]], tops: [-0.6, -0.6, 0.65, 0.65], deep: 1, tone: "stone" }, ...steps(24, 12, 1.25).flatMap((b, i) => [unit(-3, -0.5, b, 5.6, 1.25 + i * 0.13, 1.27, "slate"), unit(-3, 0.75 + i * 0.13, b - 0.35, 5.6, 0.1, 0.62, "trimWhite")]), unit(-1.2, 0, 41, 2, 2.4, 4.6, "turf"), unit(-4, 0, 41, 3.4, 2.3, 4.6, "stone"), ...[35.3, 39.3, 44.3].flatMap((x): Op[] => [unit(x, 24.2, 38.9, 0.1, 2.3, 0.1, "steel"), { k: "tank", x, y: 26.4, back: 38.9, r: 1.4, h: 0.45, tone: "trimWhite", top: 0.1 }]), unit(53.4, 24.2, 34, 3, 2.7, 2, "plank"),
      unit(88.3, MS.base, 28.4, 5, 0.12, 25, "roofTin"), ...steps(18, 5, 4).flatMap((b) => [unit(88.4, 24.2, b, 1, 0.75, 1, "steel"), unit(87.4, 24.2, b, 0.45, 0.45, 0.5, "slate"), unit(89.4, 24.2, b, 0.45, 0.45, 0.5, "slate")]), unit(87, 24.2, 34.6, 0.1, 2.3, 0.1, "steel"), { k: "tank", x: 87, y: 26.4, back: 34.6, r: 1.5, h: 0.5, tone: "awningRed", top: 0.1 }, unit(90.7, 24.1, 28.4, 0.08, 1.1, 25, "sky"), ...[37.4, 39.6].map((b) => unit(87.4, 24.2, b, 1.5, 1.2, 1.5, "steel")),
      unit(78, 1.6, 44.3, 24, 0.5, 2.6, "stone"), ...[66.4, 68.6, 69.8, 77.6, 79.6, 81.2, 84.6, 86.2, 88.9].map((x, i): Op => ({ k: "tank", x, y: 1.9, back: 44 + (i % 3) * 0.4, r: 0.35 + (i % 3) * 0.12, h: 0.5 + ((i * 7) % 5) * 0.09, tone: i % 3 ? "moss" : "sedum" })), ...[72, 77, 83].map((x) => unit(x, 2.06, 44.4, 2, 0.08, 1.6, "tan")), { k: "ramp", pts: [[0, 5.6], [91, 5.6], [91, 0], [0, 0]], tops: [-0.95, 1.3, 1.3, -0.95], deep: 1.2, tone: "stone" }, unit(92.2, 0.9, 21, 1.9, 0.35, 41, "stone"), unit(92.4, 1.26, 27, 0.6, 0.06, 22, "ink"), unit(92.4, 1.2, 39, 1.4, 1.3, 3, "moss"),
      // white bands between the double floors of the wings, a framed bay on 19th, a dark slot of balconies on the north side
      ...mrTwo.map((y) => y - 0.6).flatMap((y) => [unit(16.5, y, 42.35, 29.2, 0.7, 0.4, "chalk"), unit(72, y, 41.55, 26.7, 0.7, 0.4, "chalk")]), ...[16.4, 41].map((x) => far(x, MS.base, 0.9, 41, 4.2, 0.55, "trimWhite")), far(28.7, 64.6, 25.4, 0.9, 4.2, 0.55, "trimWhite"), unit(1.75, MS.base, 22, 0.35, 41, 4, "indigo"), ...mrFl.map((y) => unit(1.55, y + 2.4, 22, 0.1, 0.3, 4, "roofTin")), ...mrFl.flatMap((y) => [unit(1.3, y - 0.42, 22, 1.4, 0.16, 3.8, "trimWhite"), unit(0.66, y - 0.26, 22, 0.06, 1, 3.8, "sky")]), ...steps(5, 8, 5.6).flatMap((x) => [awning(x, 3.9, 3, "steel", 1.5, 0.25)]),
      // the garage toward the alley: open decks between brick ends
      unit(41.5, 0.2, 42.5, 77, 23.4, 0.16, "ink"), unit(44, 0, 42.75, 82, 6.6, 0.4, "orange"), unit(72.4, 2, 42.98, 5, 4.3, 0.12, "roofTin"), unit(72.4, 6.3, 43, 5.6, 0.3, 0.3, "stone"), unit(9, 2.6, 42.98, 1.4, 2.3, 0.12, "slate"),
      // light screens leaning over most of each deck's opening
      ...steps(8.2, 5, 3.3).flatMap((y, i) => steps(5.6, 15, 5.13).flatMap((x, k) => ((i + k) % 5 < 3 ? [unit(x, y, 43, 4.5, 0.16, 0.6, "silver"), unit(x, y + 0.16, 42.92, 4.5, 0.9, 0.1, "silver"), unit(x, y + 1.06, 42.76, 4.5, 0.16, 0.2, "slate")] : []))), ...steps(3.6, 7, 3.3).map((y) => unit(41.5, y, 42.62, 77.4, 1.35, 0.3, "stone")), ...steps(3, 16, 5.13).map((x) => unit(x, 0, 42.7, 0.6, 24, 0.4, "stone")), ...[31.2, 58.6].map((x) => unit(x, 0, 42.8, 1.8, 24.6, 0.5, "orange")), unit(45, 23.4, 42.6, 27, 0.9, 0.5, "orange")] }),
  doors: mrDoors, signs: [{ x: 52, y: 4.42, w: 5.6, h: 0.7, lines: ["THE MORRIS"], bg: "#1a1d22", ink: "#ffffff", tube: "#ffffff", out: 0.24, neon: 0.8 }],
  flank: { at: "right", windows: [...mrPark.flatMap((y) => row(7.4, 41, 6, y, 4.2, 2.2, PK)), ...row(7.4, 41, 6, 0.5, 4.2, 3.6, { ...PK, bar: 0.3 })], ops: [box(24.4, 4.4, 36, 0.6, 0.2, "stone"), box(24.4, 23.3, 36, 0.8, 0.25, "trimWhite")] },
  extra: { windows: [
    ...bays("N", mrAt(MS.face), mrU(2.2), mrU(MS.south), 5.8, 0.75, mrFl, 2.65, 4), ...bays("E", mrU(1.9), mrAt(4.5), mrAt(42), 5.4, 0.6, mrFl, 2.65, 4), ...strips(mrAt(42.2), 1.9, 31.1, mrTwo), ...bays("S", mrAt(42.2), mrU(2.2), mrU(30.8), 2.6, 1.3, [63.3], 1.4, 1), ...strips(mrAt(41.4), 58.6, 85.3, mrTwo),
    ...bays("S", mrAt(MS.court), mrU(31.3), mrU(33.6), 2.3, 0.3, mrFl, 2.75, 2), ...bays("S", mrAt(MS.court), mrU(33.6), mrU(58.4), 4.1, 0.25, mrFl.slice(0, 12), 2.75, 3), ...bays("W", mrU(31.1), mrAt(MS.court), mrAt(42), 4.2, 0.4, mrFl, 2.7, 3), ...bays("E", mrU(58.6), mrAt(MS.court), mrAt(41.2), 4, 0.4, mrFl.slice(0, 12), 2.7, 3),
    ...bays("N", mrAt(-0.9), mrU(MS.south), mrU(91.2), 5, 0.16, mrTall, 2.94, 4), ...bays("W", mrU(91.2), mrAt(-0.9), mrAt(MS.corner), 3.4, 0.16, mrTall, 2.94, 3), ...bays("E", mrU(MS.south), mrAt(-0.9), mrAt(MS.face), 5, 0.3, mrFl, 2.94, 3),
    ...bays("W", mrU(90), mrAt(6.4), mrAt(14.8), 4.2, 1.5, mrFl, 2.75, 3), ...bays("W", mrU(MS.end), mrAt(15.9), mrAt(MS.court - 0.6), 4.3, 1.5, mrFl, 2.75, 3), ...bays("W", mrU(85.3), mrAt(MS.court + 0.4), mrAt(41), 3.6, 1.1, mrFl.slice(0, 12), 2.75, 3),
    ...wall("S", mrAt(42.4), mrU(90), mrU(81), 2, mrPark, 3.4, 2.2, PK), ...wall("E", mrU(0), mrAt(3), mrAt(40), 6, mrPark, 4.2, 2.2, PK)] },
};
// 19th at Division: a white picture frame round a wall of dark glass on 19th, copper blades round the other three sides, a pool deck and lawns on
// top, and two slabs of green glass that slide past each other, the south one with a copper crown. Plan from the 2026 aerial, heights from the
// 2022 scan, looks from Google Earth of October 2025. x runs south from the corner of the frame, back runs east.
// deep: the alley side of the base, 2 m past the mapped footprint in the laser scan; foot: top of its concrete foot, over an alley 3 m higher than 19th
const DS = { w: 81.5, base: 24.4, north: -17.2, deep: 44, front: 38.6, notch: 77.4, foot: 7.8 } as const;
/** The two slabs: where each starts and ends, how far back, and its roof. */
const DV_SLABS = { south: { x: [28, 75.3], back: [9, 28.6], top: 68.3 }, north: { x: [-17, 41], back: [20.8, 41], top: 67.6 } } as const;
const DV = { cols: 4, panes: "pane", frame: "iron", trim: 0.06, deep: 0.22, glass: "stripGlassBlue" } as const, dvY = [8.6, 12.7, 16.8], dvDoors = [{ x: 34, w: 2.2, h: 2.8, name: "19th and Division" }, { x: 60, w: 2.0, h: 2.7, name: "19th and Division shops" }];
const dvFloors = steps(DS.base + 0.75, 14, 3.06), dvU = (x: number): number => 151.8 - x, dvAt = (back: number): number => 10.8 + back;
/** Green glass floor by floor along one side of a slab, in lights of uneven width. face as in FaceWin. */
const greenWall = (face: Face, line: number, a: number, b: number): FaceWin[] => dvFloors.flatMap((y, i) => { const n = Math.max(1, Math.round((b - a) / 4.8)), l = (b - a) / n; return Array.from({ length: n }, (_, k): FaceWin => { const p = +(a + (k + 0.5) * l).toFixed(2); return { x: 0, y, w: +(l - 0.14).toFixed(2), h: 2.7, cols: 3 + ((i + k) % 2), panes: "pane", frame: "iron", trim: 0.04, deep: 0.2, glass: Math.abs(Math.sin(i * 12.9898 + k * 78.233 + line) * 43758.5453) % 1 < 0.17 ? "stripGlassDark" : "stripGlassGreen", face, ...(face === "N" || face === "S" ? { u: p, at: line } : { u: line, at: p }) }; }); });
/** Copper blades on a wall behind the front, standing free of it. Along x, or along the depth. */
const copper = (along: "x" | "back", at: number, a: number, b: number, y0: number, y1: number, out: 1 | -1): Op[] => [...steps(a + 0.4, Math.floor((b - a) / 1.5), 1.5).map((p, i) => { const low = i % 5 === 2 ? 1.6 : 0; return along === "x" ? unit(p, y0 + low, at + out * 0.3, 0.5, y1 - y0 - low, 0.5, "copperRed") : unit(at + out * 0.3, y0 + low, p, 0.5, y1 - y0 - low, 0.5, "copperRed"); }),
  ...steps(y0 + 0.3, Math.floor((y1 - y0) / 3.1) + 1, 3.1).map((y) => (along === "x" ? unit((a + b) / 2, y, at + out * 0.18, b - a, 0.3, 0.3, "copperRed") : unit(at + out * 0.18, y, (a + b) / 2, 0.3, 0.3, b - a, "copperRed")))];
const { south: dvS, north: dvN } = DV_SLABS;
const division: Lot = {
  id: "way/683936767", name: "19th and Division", side: "S", u: [70.3, 151.8], front: 10.8, depth: DS.front, height: DS.base, tall: 73.6, wall: "glass", outline: [[70.3, 10.8], [151.8, 10.8], [151.8, 21.8], [168.9, 21.8], [168.9, 54.8], [74.4, 54.8], [74.4, 49.4], [70.3, 49.4]],
  blocks: [{ x: [DS.north, 0], back: [11, DS.deep], top: 24.2, wall: "white" }, { x: [0, DS.notch], back: [DS.front, DS.deep], top: 24.2, wall: "white" }, { x: dvS.x, back: dvS.back, y0: DS.base, top: dvS.top, wall: "glass" }, { x: dvN.x, back: dvN.back, y0: DS.base, top: dvN.top, wall: "glass" }, { x: [28.4, 73], back: [19.5, 28.6], y0: dvS.top, top: 73.4, wall: "brown" }],
  ...join(shopfront(DS.w, 6.0, "ink", 11, dvDoors, { x0: 2, x1: 79.6, base: 0.35, beam: 0.9, transom: 0.3 }), {
    windows: dvY.flatMap((y) => row(1.8, 79.8, 11, y, 7.0, 4.02, DV)),
    ops: [noRoofKit, box(40.8, 7.2, 81.5, 1.1, 0.7, "trimWhite"), box(40.8, 20.9, 81.5, 0.8, 0.7, "trimWhite"), box(40.8, 21.7, 79.4, 2.3, 0.2, "maroon"), ...steps(2, 53, 1.5).map((x) => box(x, 21.7, 0.24, 2.3, 0.45, "copperRed")), box(40.8, 24.0, 81.7, 0.7, 0.8, "trimWhite"), box(0.8, 0, 1.6, 24.0, 0.75, "trimWhite"), box(80.7, 0, 1.6, 24.0, 0.75, "trimWhite"),
      // the copper: north end, the alley side, the crown over the south slab
      ...copper("x", 11, DS.north, 0, 6.6, 24.6, -1), ...copper("back", DS.north, 11, DS.deep, 6.6, 24.6, -1), ...copper("x", DS.deep, DS.north, DS.notch, DS.foot, 24.6, 1), ...copper("back", DS.notch, DS.front, DS.deep, DS.foot, 24.6, 1), ...copper("x", DS.front, DS.notch, DS.w, DS.foot, 24.6, 1),
      ...copper("x", 28.6, 28.4, 73, dvS.top, 73.6, 1), ...copper("x", 19.5, 28.4, 73, dvS.top, 73.6, -1), ...copper("back", 28.4, 19.5, 28.6, dvS.top, 73.6, -1), ...copper("back", 73, 19.5, 28.6, dvS.top, 73.6, 1), unit(50.7, 73.4, 24, 44.4, 0.12, 9, "trimWhite"),
      unit(30.1, 0, DS.deep + 0.1, 94.6, DS.foot, 0.24, "roofTin"), ...[-16, -8.5].map((x) => unit(x, 0, 10.6, 0.8, 6.6, 0.8, "slate")),
      // floor lines of the glass, and the white fins where the slabs pass and at their ends
      ...dvFloors.flatMap((y) => [...rings([y - 0.32], dvS.x, dvS.back, 0.24, 0.14, "roofTin"), ...rings([y - 0.32], dvN.x, dvN.back, 0.24, 0.14, "roofTin")]),
      unit(41.4, DS.base, 30.4, 1.6, 47.4, 3.4, "trimWhite"), unit(dvN.x[0] - 0.2, DS.base, 32.5, 0.6, 44.6, 2.5, "trimWhite"), unit(41.4, DS.base, 32.2, 0.8, 47.2, 0.3, "ink"), unit(0, 0, 5.6, 0.2, 24.2, 11.2, "trimWhite"), unit(-0.1, 4, 5.4, 0.14, 18, 1, "ink"), unit(40.8, 24.2, 19.4, 81.4, 0.1, 38.6, "stone"), ...Array.from({ length: 250 }, (_, i) => { const s = (k: number): number => Math.abs(Math.sin(i * k + 1.7) * 43758.5453) % 1, up = i / 250; return unit(-0.09, 1.5 + up * 21.5, 5.6 + Math.sin(up * 9) * 2 + (s(12.9898) - 0.5) * 6, 0.14, 0.3 + s(78.233) * 1.2, 0.2 + s(39.425) * 0.55, "slate"); }), unit(DS.north - 0.2, 5, 29.5, 0.3, 19, 1.5, "slate"), unit(dvS.x[1] + 0.25, DS.base, 14.4, 0.7, 45, 2.6, "trimWhite"), unit(27.6, DS.base, 19.4, 1.2, 45, 2.2, "trimWhite"),
      // roofs: sedum on the north slab with a line of vents, a pergola on the south one, lawns over the alley, the pool deck over 19th
      unit(12, dvN.top, 30.9, 57.4, 0.14, 19.6, "sedum"), unit(12, dvN.top + 0.12, 29.6, 56, 0.05, 0.6, "tan"), ...steps(-12, 9, 6).flatMap((x) => [26, 35.4].map((b) => unit(x, dvN.top + 0.1, b, 0.7, 0.8, 0.7, "steel"))), unit(-6.5, dvN.top + 0.1, 24.5, 4, 1.8, 2.4, "steel"),
      unit(51.6, dvS.top, 13, 46.8, 0.3, 8, "moss"), unit(50.6, dvS.top, 18.2, 44, 0.2, 2.5, "ink"), ...steps(28.8, 39, 1.2).map((x) => unit(x, dvS.top + 2.6, 13, 0.18, 0.3, 7.8, "tan")), ...[30, 44, 58, 73].flatMap((x) => [10, 16].map((b) => unit(x, dvS.top, b, 0.25, 2.7, 0.25, "steel"))),
      unit(59.2, DS.base, 36.4, 36, 0.16, 14.8, "sedum"), unit(55.6, DS.base + 0.12, 33, 26, 0.14, 7, "moss"), ...[29.4, 36.6].map((b) => unit(55.6, DS.base + 0.1, b, 30, 0.4, 0.4, "stone")), unit(78.6, DS.base, 24, 5.6, 0.16, 26, "sedum"), unit(59, DS.base, 43.7, 36, 0.7, 0.12, "sky"),
      unit(40.5, 24.45, 4.8, 80, 0.12, 8, "roofTin"), unit(-8.4, 24.25, 15.8, 16.6, 0.12, 9.2, "roofTin"), unit(53.5, 24.58, 5.9, 26.6, 0.08, 6.2, "deckWood"), unit(53.5, 24.68, 5.9, 25, 0.08, 5, "blue"), ...steps(42, 10, 2.5).map((x) => unit(x, 24.6, 8.3, 0.7, 0.35, 1.4, "trimWhite")), ...steps(74.2, 9, 0.7).map((x) => unit(x, 26.9, 5, 0.4, 0.2, 6.2, "trimWhite")), ...[74, 80].flatMap((x) => [2, 8].map((b) => unit(x, 24.5, b, 0.3, 2.4, 0.3, "trimWhite"))), unit(14, 24.5, 10, 28, 0.1, 17, "slate"), ...[3.4, 9.6, 16.6].map((b) => unit(14, 24.6, b, 27, 0.06, 2, "stone")), ...[4, 14, 24].map((x) => unit(x, 24.6, 10, 2, 0.06, 15, "stone")),
      ...([[10.5, 7.4, 7.6, 7.4], [21, 7.6, 8, 7.4]] as const).flatMap(([x, b, l, d]) => [unit(x, 24.6, b, l, 0.9, d, "slate"), unit(x, 25.5, b, l - 0.8, 0.06, d - 0.8, "gray"), unit(x + 1, 25.5, b + 1.6, 1.6, 0.7, 2.4, "steel"), unit(x - 1.6, 25.5, b - 1.4, 1.2, 0.8, 1.2, "roofTin")]), ...[5.4, 15.6].map((x) => unit(x, 24.6, 13.4, 5, 0.7, 1.8, "moss")), ...([[3, 4.6, 3.4, 4], [3, 9.4, 3.4, 3], [26.4, 4.4, 2, 5], [26.4, 11, 2, 5], [11, 13.6, 4, 2], [22, 13.8, 5, 2]] as const).map(([x, b, w, d]) => unit(x, 24.6, b, w, 0.5, d, "slate")), ...[3.2, 6.8].flatMap((x) => [11, 17].map((b) => unit(x, 24.6, b, 0.2, 2.6, 0.2, "steel"))), ...steps(3, 6, 0.8).map((x) => unit(x, 27.2, 14, 0.14, 0.2, 7, "deckWood")),
      // bays of plant between the pool deck and the north slab, each in a pale frame
      ...steps(-14.6, 10, 4.3).flatMap((x) => [unit(x, 24.4, 18.4, 4.2, 0.5, 4.2, "roofTin"), unit(x, 24.9, 18.4, 3.7, 0.08, 3.7, "slate")]),
      // terraces along the alley edge, the dog run between its fences
      ...steps(-15, 15, 4).map((x) => unit(x, 24.4, 42.1, 0.14, 1.3, 1.9, "sky")), unit(12, 24.4, 43.2, 58, 0.45, 1.5, "sedum"), ...steps(-13, 14, 4).flatMap((x) => [unit(x, 24.85, 43.2, 1.8, 0.4, 0.9, "moss"), unit(x + 0.7, 24.4, 41.8, 1.2, 0.8, 0.8, "stone")]), ...[31, 35].flatMap((b) => [0.5, 1.05].map((y) => unit(55, DS.base + y, b, 22, 0.06, 0.06, "ink")).concat(steps(44, 12, 2).map((x) => unit(x, DS.base, b, 0.07, 1.1, 0.07, "ink")))), ...[41.1, 70.1].map((x) => unit(x, DS.base + 0.16, 33, 3, 0.12, 7, "roofTin")),
      // on the south roof: the cooling tower in the copper crown, the plant beside it
      unit(69.7, 73.5, 25, 5, 0.12, 5.4, "steel"), { k: "tank", x: 69.7, y: 73.6, back: 25, r: 2.1, h: 0.16, tone: "slate" }, ...steps(30, 11, 4.2).map((x) => unit(x, dvS.top + 2.4, 18.2, 0.3, 0.3, 2.5, "roofTin")), unit(51, dvS.top + 2.4, 17.1, 43, 0.3, 0.3, "roofTin"), ...steps(29.6, 7, 1.4).map((x) => unit(x, dvN.top + 2.4, 33.5, 0.16, 0.24, 4.2, "deckWood")), ...[29.4, 38.2].flatMap((x) => [31.8, 35.2].map((b) => unit(x, dvN.top, b, 0.2, 2.5, 0.2, "steel"))),
      // the alley side: two garage doors and a row of posts in the concrete foot; the stepped corner at Division
      ...[4, 10.4].flatMap((x) => [unit(x, 0.5, DS.deep + 0.4, 4.5, 6, 0.3, "ink"), unit(x, 6.5, DS.deep + 0.45, 5.1, 0.35, 0.5, "trimWhite")]), ...steps(-16, 17, 6).map((x) => unit(x, 0, DS.deep + 0.45, 0.6, DS.foot, 0.6, "stone")), ...[0, 1, 2, 3, 4, 5].flatMap((i) => [unit(-8.6, 0, 6 + i * 0.45, 17, 0.3 + i * 0.3, 9 - i * 0.9, "concrete"), unit(-8.6, 0.22 + i * 0.3, 1.52 + i * 0.9, 17, 0.09, 0.2, "trimWhite")]), unit(-12, 1.8, 9.2, 4, 0.7, 1.6, "green"), unit(-6, 1.8, 9.2, 4, 0.7, 1.6, "green")] }),
  doors: dvDoors, signs: [{ x: 34, y: 5.2, w: 6.6, h: 0.72, lines: ["19TH & DIVISION"], bg: "#17191d", ink: "#ffffff", tube: "#bfe8ff", out: 0.24, neon: 0.8 }, { x: 60, y: 5.2, w: 6.6, h: 0.72, lines: ["SHOPS"], bg: "#7c1f1f", ink: "#ffffff", out: 0.24, neon: 0.6 }],
  flank: { at: "right", windows: [0.6, ...dvY].flatMap((y) => row(2, 19, 2, y, 7.6, 3.7, DV)), ops: [box(10, 7.2, 20, 1.1, 0.4, "trimWhite"), box(10, 21.0, 20, 0.8, 0.4, "trimWhite"), box(10, 24.0, 20, 0.7, 0.5, "trimWhite"), box(20, 0, 1.4, 24.4, 0.5, "trimWhite"), box(29.8, 6, 17.6, 18.4, 0.06, "maroon"), ...steps(21.6, 15, 1.15).map((x) => box(x, 6, 0.3, 18.6, 0.5, "copperRed"))] },
  extra: { windows: [
    ...greenWall("W", dvU(dvS.x[1]), dvAt(dvS.back[0]) + 0.3, dvAt(dvS.back[1]) - 0.3), ...greenWall("E", dvU(dvS.x[0]), dvAt(dvS.back[0]) + 0.3, dvAt(20.6)), ...greenWall("N", dvAt(dvS.back[0]), dvU(dvS.x[1]) + 0.3, dvU(dvS.x[0]) - 0.3), ...greenWall("S", dvAt(dvS.back[1]), dvU(dvS.x[1]) + 0.3, dvU(42.4)),
    ...greenWall("E", dvU(dvN.x[0]), dvAt(dvN.back[0]) + 0.3, dvAt(dvN.back[1]) - 0.3), ...greenWall("W", dvU(dvN.x[1]), dvAt(32.4), dvAt(dvN.back[1]) - 0.3), ...greenWall("N", dvAt(dvN.back[0]), dvU(27) + 0.3, dvU(-14.4)), ...greenWall("S", dvAt(dvN.back[1]), dvU(dvN.x[1]) + 0.3, dvU(dvN.x[0]) - 0.3)] },
  note: "Name and shops could not be confirmed, so it is called after its corner",
};

const cars = (from: readonly [number, number], to: readonly [number, number], turn: number, skip: readonly number[] = []): CarRow => ({ from, to, turn, skip, every: 2.9 });
export const MIDTOWN: readonly Strip[] = [
  {
    id: "MidtownBroadway", name: "Broadway", frame: { grid: 42, x: 500.4, z: 239, curb: () => 6.4 }, lots: [broadviewFront, broadviewCorner, driveIn, wedgeTavern, wedgeMural, wedgeBar, pizzaBar, victorian, cookhouse, canes],
    replaces: ["way/1153297093", "way/450607582", "way/683936784"],
    ground: [rect("broadview-broadway-walk", "plaza", -97, -4, -9.4, -2), rect("broadview-corner-walk", "plaza", -97, -89, -24, -9.4), { id: "wedge-walk", kind: "slab", ring: [[-185.6, 6.4], [-133, 6.4], [-133, 27.6], [-185.6, 22]] }, rect("drive-in-lot", "road", 63, 82.6, -23.4, -6.6), rect("drive-in-north", "road", 92.4, 100.4, -46, -10), rect("broadway-1907-walk", "plaza", 27.9, 47, 6.4, 10.8), rect("wedge-lot", "road", -133.6, -106, 8.4, 30), rect("broadway-1917-lot", "road", -100, -59.4, 9.8, 45), rect("broadway-1915-lot", "road", -43.2, -16, 9.8, 42), rect("broadway-1909-lawn", "lawn", 4, 17, 9.8, 15.7), rect("broadway-1909-drive", "road", 18.4, 27.8, 9.8, 34), rect("broadway-1905-lot", "road", 27.8, 60, 9.4, 44), rect("canes-lot", "road", 92, 128, 9.4, 46)],
    cars: [cars([66, -14.6], [81, -14.6], 90, [1, 3]), cars([96.6, -42], [96.6, -16], 0, [1, 3, 4, 6, 7]), cars([-124.6, 13], [-110, 13], 90, [1, 2]), cars([-124.6, 25.6], [-110, 25.6], 90, [0, 3]), cars([-84, 13], [-63, 13], 90, [2, 3, 5]), cars([-84, 26.5], [-63, 26.5], 90, [0, 4]), cars([-39.6, 14], [-39.6, 38], 0, [1, 3, 6]), cars([46, 38], [58, 38], 90, [1]), cars([54, 14], [54, 32], 0, [0, 3, 4]), cars([-84, 40], [-63, 40], 90, [1, 5])],
  },
  {
    id: "MidtownHotels", name: "Lyle Avenue and 19th", frame: { grid: 59, x: 640, z: 258, curb: () => 5, paved: false }, lots: [broadviewLyle, doubleHouse, lyleHouse, roka, rokaSide, embassy],
    replaces: ["way/683936789", "way/683936781", "way/683936780"], // the last two were gone by October 2025: a parking lot is there
    ground: [rect("broadview-court", "plaza", -221, -160.9, -117, -60.6), rect("broadview-drive", "road", -224, -161, -148, -133.2), rect("broadview-drive-north", "road", -161, -138, -148, -139.4), rect("broadview-lyle-walk", "plaza", -140.9, -128, -139, -60), rect("broadview-south-walk", "plaza", -232, -221, -133, -52), rect("double-house-walk", "plaza", -122, -113.6, -73.2, -67), rect("roka-walk", "plaza", -81, -72.6, -90.6, -83), rect("lyle-lot", "road", -109.4, -91.6, -112, -74), rect("embassy-lot", "road", 45, 69, -62, -14), rect("embassy-forecourt", "plaza", 14, 34, -20, -11.4), rect("embassy-drive", "road", 4, 41, -91, -76.6), rect("embassy-side", "plaza", 42.7, 45, -76, -14), rect("embassy-yard", "plaza", 2.4, 13.8, -20, -8), rect("embassy-yard-east", "plaza", 34.2, 45, -20, -8), rect("embassy-west-lot", "road", -7.6, 1.8, -74, -40)],
    cars: [cars([-106.6, -109], [-106.6, -78], 0, [2, 5, 8]), cars([-94.4, -109], [-94.4, -84], 0, [1, 4, 5]), cars([48.4, -58], [48.4, -17], 0, [3, 4, 9, 12]), cars([57, -54], [57, -20], 0, [1, 5, 6, 10]), cars([66, -58], [66, -17], 0, [0, 6, 7, 13]), cars([-1.2, -71], [-1.2, -44], 0, [1, 2, 4, 6, 7])],
  },
  {
    id: "MidtownDivision", name: "Division Street", frame: { grid: 55.5, x: 612.5, z: 238.3, curb: () => 4.2, paved: false }, lots: [happyDoes, odies, golfBar, heartbreakers, redDoor, flats], replaces: ["way/683962458"],
    ground: [rect("happy-does-lawn", "lawn", -190, -165, 10.2, 26.2), rect("happy-does-walk", "plaza", -190, -165, 26.2, 28.8), rect("odies-yard", "slab", -163.6, -133, 9.2, 54), rect("americana-lawn", "lawn", -176.7, -163.7, 61.4, 77.4), rect("odies-walk", "plaza", -149.6, -136, 7.8, 9), rect("division-1907-walk", "plaza", -65, -43, 7.8, 15.2), rect("division-1903-walk", "plaza", -26.4, -15.6, 7.6, 13.3), rect("division-1903-lot", "road", -41.6, -27.4, 9.8, 46), rect("division-corner-lot", "road", -11, 1, 9.6, 46), rect("flats-gap", "road", -84.6, -66.6, -35, -28.2), rect("odies-lot", "road", -135, -66, 9.4, 55), rect("division-alley", "road", -66, -3, 46.2, 56), rect("division-flats-lawn", "lawn", -78, -63, -13.1, -7.4)],
    cars: [cars([-39, 13], [-39, 43], 0, [2, 3, 6]), cars([-30, 13], [-30, 43], 0, [0, 1, 4, 7, 8]), cars([-4, 14], [-4, 40], 0, [1, 4, 6, 8]), cars([-75.6, -31.4], [-75.6, -31], 90, []), cars([-132, 13], [-132, 38], 0, [1, 5, 6]), cars([-123.6, 13], [-123.6, 34], 0, [3, 4])],
  },
  {
    id: "MidtownNineteenth", name: "19th Avenue South", frame: { grid: 7.7, x: 617, z: 95, curb: () => 4.6 }, lots: [offices, moore, americana, morris, division], replaces: [],
    ground: [rect("offices-lot", "slab", -91, -48.8, -34.6, -21.4), rect("offices-forecourt", "slab", -49.8, -44.6, -28, -8), rect("moore-north-lot", "road", 31.2, 60, -56, -10), rect("moore-sidewalk", "plaza", -28.7, 27.9, -9.2, -4.8), rect("moore-west-aisle", "road", -31, 17.5, -66.8, -55.8), rect("moore-pad", "plaza", 27.9, 30.6, -21.8, -9.8), rect("morris-walk", "plaza", -25.5, 65.5, 4.9, 10.8), rect("morris-yard", "plaza", 65.5, 70.3, 10.8, 53)],
    cars: [cars([-88, -23.8], [-66, -23.8], 62, [1, 4, 6]), cars([-86, -31.8], [-54, -31.8], 118, [0, 3, 5, 6, 9]), cars([-26, -64.2], [12, -64.2], 90, [3, 7, 11]), cars([35, -52], [35, -14], 0, [1, 2, 6, 9]), cars([45, -50], [45, -16], 0, [0, 3, 4, 7, 8]), cars([57, -52], [57, -14], 0, [2, 5, 6, 11])],
  },
];
