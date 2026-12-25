import type { FeatureWindow, Fence, Massing, Override, Slab, SlabTone, Tube, Volume } from "../buildingSpecs";
import { bankSteps, body, column, entry, fitted, foot, hipRoof, houseChimney, houseDoor, levelRail, onWall, outBox, sash, slab, steps, unit, wallBox, type Face, type HouseWall, type Span } from "../houseKit";
import { downpipe, paved } from "../scarrittKit";

// Keyed by OSM id. Type imports only from buildingSpecs, a value import would be a cycle.
// Disciples Divinity House (three storeys of red brick, 1950s, with a one storey front wing) and the old brick house beside it on Adelicia
// Street. Plans from the 2026 aerial, heights from the lidar, fronts measured on Street View (January 2025). Each stands on its own base, the
// lowest ground at its walls (data/reference/nineteenth-ave/parts.md).
const GRID = 7.8, BLACK: SlabTone = "aertsonDark";
const cooler = (u: number, w: number, y: number): Slab[] => [unit(u, w, y, 0.8, 0.8, 0.8, "recPole"), unit(u, w, y + 0.8, 0.6, 0.6, 0.05, "slate")];
const vent = (u: number, w: number, y: number): Tube[] => [{ from: [u, w, y], to: [u, w, y + 0.45], radius: 0.24, tone: "medSilver" }, { from: [u, w, y + 0.45], to: [u, w, y + 0.7], radius: 0.4, endRadius: 0.14, tone: "medSilver" }];

// ---------------------------------------------------------------- Disciples Divinity House
const RED: HouseWall = "brick_house_red", W = 445.9, E = 459, N = 53.2, S = 26.8, FRONT = 439.5, F_U: Span = [24, 42.7], SILLS = [8.2, 5.35, 2.5], SHELVES = [7.42, 4.58];
const WEST_BAYS = [47.9, 44.2, 40.5, 36.8, 33.1, 29.4], EAST_BAYS = [50.9, 47.2, 43.4, 39.7, 36, 32.2];
/** Black aluminium windows: two lights over a row of low hoppers. */
const alu = (face: Face, at: number, c: number, y: number, width = 2.45, height = 1.78, columns = 2): FeatureWindow => ({ ...onWall(face, at, c), y, width, height, columns, glazing: "pane", transomFraction: 0.3, trimTone: BLACK, trim: 0.08 });
/** Limestone sill and jambs round a pair of windows. */
const stoneFrame = (face: Face, at: number, [a, b]: Span, y: number): Slab[] => [outBox(face, at, [a - 0.12, b + 0.12], [0, 0.1], y - 0.14, 0.14, "limestone"), ...[a - 0.12, b + 0.02].map((c) => outBox(face, at, [c, c + 0.1], [0, 0.06], y, 1.78, "limestone"))];
/** Pairs of bays share one sill. */
const rows = (face: "E" | "W", at: number, bays: readonly number[], sills: readonly number[]): Partial<Massing> => ({
  featureWindows: sills.flatMap((y) => bays.map((c) => alu(face, at, c, y))),
  slabs: sills.flatMap((y) => [...bays.flatMap((c, i) => (i % 2 ? [] : stoneFrame(face, at, [(bays[i + 1] ?? c) - 1.23, c + 1.23], y))), ...(y > 5 ? bays.map((c) => outBox(face, at, [c - 0.75, c - 0.35], [0, 0.12], y - 0.52, 0.13, "white")) : [])]),
});
const block: Partial<Massing> = {
  volumes: [
    body([S, 50.2], [W, E], 10.5, RED, { floors: 3 }), body([50.1, N], [445.4, E], 10.5, RED, { floors: 3 }), body([S, 30.2], [E - 0.1, 460], 10.5, RED, { floors: 3 }), body(F_U, [FRONT, W + 0.1], 4.05, RED), body([F_U[0], S + 0.1], [W, 456.5], 4.05, RED),
    // Roof plates with their white edges
    { u: [S - 0.15, N + 0.15], w: [445.15, 459.6], y0: 10.45, eave: 10.9, roof: "flat", roofColor: "houseShingle", solidWall: "white", bands: [] }, { u: [S - 0.15, 30.4], w: [459.5, 460.2], y0: 10.45, eave: 10.9, roof: "flat", roofColor: "houseShingle", solidWall: "white", bands: [] },
    { u: [F_U[0] - 0.4, F_U[1] + 0.4], w: [438.9, W], y0: 4.35, eave: 4.7, roof: "flat", roofColor: "houseShingle", solidWall: "white", bands: [] }, { u: [F_U[0] - 0.4, S], w: [W, 456.9], y0: 4.35, eave: 4.7, roof: "flat", roofColor: "houseShingle", solidWall: "white", bands: [] },
  ],
  slabs: [
    ...[outBox("W", FRONT, [F_U[0] - 0.12, F_U[1] + 0.12], [0, 0.14], 3.98, 0.38, "white"), outBox("N", F_U[1], [FRONT, W], [0, 0.12], 3.98, 0.38, "white"), outBox("S", F_U[0], [FRONT, 456.6], [0, 0.12], 3.98, 0.38, "white"), outBox("E", 456.5, [F_U[0], S], [0, 0.1], 3.98, 0.38, "white")],
    // Shelf bands over the windows, long on the garden side
    ...SHELVES.map((y) => outBox("E", E, [30.2, 52.8], [0, 0.85], y, 0.14, "white")), outBox("W", W, [27.3, 50.2], [0, 0.7], SHELVES[0]!, 0.14, "white"), outBox("W", W, [42.7, 50.2], [0, 0.7], SHELVES[1]!, 0.14, "white"),
    ...[42.35, 34.95].flatMap((c) => downpipe("W", W, c, 10.5, "white")), ...[49.05, 41.55, 34.1].flatMap((c) => downpipe("E", E, c, 10.5, "white")), ...[455.8, 449.3].flatMap((c) => downpipe("N", N, c, 10.5, "white")), ...[449.6, 455.4].flatMap((c) => downpipe("S", S, c, 10.5, "white")), ...downpipe("W", FRONT, 33.45, 4.1, "white"),
    ...houseChimney(30.6, 459.5, 9, 12, 0.85, 0.85, RED), unit(27.6, 455.5, 10.9, 0.7, 0.9, 0.3, "slate"),
  ],
  tubes: [[47.7, 451], [47.7, 454.1], [39.7, 451.1], [40.3, 454.3], [32.3, 451.3], [32.3, 454.4]].flatMap(([u, w]) => vent(u!, w!, 10.9)),
};
const ends: Partial<Massing> = {
  featureWindows: [alu("N", N, 452.55, 5, 1.4, 5.35, 1), ...[8.2, 5.4].flatMap((y) => [alu("N", N, 447.6, y, 1.25, 1.5, 1), alu("S", S, 452.4, y, 1.3, 1.5, 1), alu("E", 460, 28.5, y, 1.3, 1.5, 1)])],
  slabs: [
    ...[8.2, 5.4].flatMap((y) => [outBox("N", N, [446.85, 448.35], [0, 0.1], y - 0.13, 0.13, "limestone"), outBox("S", S, [451.6, 453.2], [0, 0.1], y - 0.13, 0.13, "limestone"), outBox("E", 460, [27.7, 29.3], [0, 0.1], y - 0.13, 0.13, "limestone")]),
    // Stair slot with its floor edges, canopy, landing along the wall
    ...[7.4, 10.35].map((y) => outBox("N", N, [451.85, 453.25], [0, 0.09], y, 0.14, "limestone")), ...[451.75, 453.27].map((c) => outBox("N", N, [c, c + 0.08], [0, 0.12], 4.95, 5.45, BLACK)), outBox("N", N, [450.7, 453.8], [0, 1], 4.72, 0.18, "white"),
    outBox("N", N, [448.2, 455], [0, 1.7], 1.2, 0.75, "commonsWalk"), ...Array.from({ length: 4 }, (_, i) => outBox("N", N, [446 + i * 0.55, 446.57 + i * 0.55], [0, 1.6], 0.6, 0.45 + i * 0.22, "commonsWalk")),
    // Walls round the basement steps on the south east corner
    slab([27, 33.6], [461.5, 461.7], 0.6, 1.9, "commonsWalk"), slab([33.4, 33.6], [E, 461.7], 0.6, 1.9, "commonsWalk"), slab([27.2, 33.4], [460.1, 461.5], 1.2, 0.35, "slate"),
  ],
  fences: [levelRail([[54.85, 448.3], [54.85, 451.6]], 1.95), levelRail([[27, 461.6], [33.5, 461.6]], 2.5)],
  doors: [houseDoor("N", N + 0.02, 452.2, 1.95, 1, 2.1, { glazed: true })],
};
const LAND = 0.45, TERRACE = -0.02;
const door: Partial<Massing>[] = [
  { slabs: [
    outBox("W", FRONT, [35.02, 37.28], [0, 0.04], LAND, 2.7, BLACK), outBox("W", FRONT, [35.1, 37.2], [0.03, 0.06], LAND + 2.2, 0.42, "divinityDark"), ...[35.12, 36.2].map((c) => outBox("W", FRONT, [c, c + 0.96], [0.03, 0.06], LAND + 0.12, 1.98, "bakerDark")), ...[35.95, 36.3].map((c) => outBox("W", FRONT, [c, c + 0.04], [0.06, 0.12], LAND + 0.8, 0.7, "medSilver")),
    outBox("W", FRONT, [34.1, 38.35], [0, 1.55], 3.2, 0.16, "white"), outBox("W", FRONT, [34.2, 38.25], [0, 1.45], 3.36, 0.08, "limestone"), unit(36.2, 438.8, 3, 0.35, 0.35, 0.2, "bensonDark"), ...[34.35, 37.75].map((u) => unit(u, 438.05, LAND, 0.09, 0.09, 2.75, "white")),
    slab([34.15, 37.85], [437.7, FRONT], -0.5, LAND + 0.5, "stvAggregate"), slab([35.2, 37], [438, 439.2], LAND, 0.02, "stripGreen"), outBox("W", FRONT, [37.45, 38.1], [0, 0.16], 1.55, 0.38, BLACK),
    // Terrace, brick planter wall beside the steps
    slab([34.6, 42.6], [435.3, 437.8], -0.9, TERRACE + 0.9, "stvAggregate"), wallBox("W", 438.2, [37.9, 43.3], [0, 0.4], -0.5, 0.95, RED), wallBox("N", 42.9, [437.9, FRONT], [0, 0.4], -0.5, 0.95, RED),
  ], doors: [houseDoor("W", FRONT - 0.05, 36.15, LAND, 2.1, 2.2, { visual: false })] },
  steps({ face: "W", at: 437.72, c: 36.1, width: 3.1, top: LAND, foot: TERRACE, risers: 3, tone: "stvAggregate" }), steps({ face: "W", at: 435.32, c: 38.6, width: 8, top: TERRACE, foot: -0.52, risers: 3, tread: 0.35, tone: "stvAggregate" }),
  { featureWindows: [{ ...onWall("W", FRONT, 29.67), y: 1.58, width: 6.5, height: 2.4, columns: 4, mullions: [0.26, 0.53, 0.8], glazing: "pane", transomFraction: 0.2, trimTone: BLACK, trim: 0.09 }], slabs: [outBox("W", FRONT, [26.3, 33.05], [0, 0.12], 1.44, 0.14, "limestone")] },
  { signs: ["DISCIPLES", "DIVINITY", "HOUSE"].map((text, i) => ({ ...onWall("W", FRONT - 0.03, 42.2 - text.length * 0.155), y0: 3.1 - i * 0.43, width: text.length * 0.31, height: 0.36, text: [...text].join(" "), bg: "transparent", fg: "#1f1b19", fontScale: 1.7 })) },
];
/** Wooden garden bench: seat, back and two end frames. */
const bench = (u: number, w: number, turn: number, back: 1 | -1): Slab[] => {
  const a = (turn * Math.PI) / 180, at = (along: number, across: number): [number, number] => [u + along * Math.cos(a) - across * Math.sin(a), w + along * Math.sin(a) + across * Math.cos(a)];
  const part = (along: number, across: number, y0: number, long: number, deep: number, h: number): Slab => { const [pu, pw] = at(along, across); return unit(pu, pw, y0, long, deep, h, "bensonDark", turn); };
  return [part(0, 0, 0.72, 1.7, 0.48, 0.06), part(0, back * 0.24, 0.9, 1.7, 0.05, 0.32), ...[-0.78, 0.78].map((d) => part(d, 0, 0.1, 0.08, 0.48, 0.62))];
};
const divinitySite: Partial<Massing> = {
  slabs: [
    // Low retaining wall along 20th Avenue and round the corner of Adelicia Street
    ...Array.from({ length: 6 }, (_, i): Slab => ({ u: [42.7 + i * 3.7, 46.4 + i * 3.7], w: [435.7, 436.05], onGround: true, h: 0.55, tone: "commonsWalk" })), { u: [64.6, 64.95], w: [435.8, 440], onGround: true, h: 0.5, tone: "commonsWalk" },
    ...bench(46.8, 441.6, 8, 1), ...bench(48.9, 440.4, 78, -1), ...bench(51.3, 439.6, 78, -1),
  ],
  pavements: [paved([20, 64.9], [433.9, 435.6], "commonsWalk"), paved([43.4, 45.6], [437.6, 444], "commonsWalk"), paved([24, 33.8], [436.2, 439.3], "mulch"), paved([20.5, 38], [459.9, 470], "patio"), paved([38, 60], [460.2, 470.2], "patio"), paved([53.4, 55], [455, 460.2], "commonsWalk")],
  plants: [...[25.5, 27.6, 32.2].map((u, i) => ({ kind: "evergreen" as const, u, w: 438, h: 0.7, r: 0.65, seed: 60 + i })), ...[[44.2, 438.3], [45.7, 437.6], [47.6, 437.4]].map(([u, w], i) => ({ kind: "evergreen" as const, u: u!, w: w!, h: 0.75, r: 0.6, seed: 70 + i })), { kind: "redleafTree", u: 29.8, w: 437.4, h: 4.2, r: 1.9, seed: 80 }],
};
const divinity = fitted(GRID, block, ends, ...door, rows("W", W, WEST_BAYS, SILLS.slice(0, 2)), rows("W", W, WEST_BAYS.slice(0, 2), SILLS.slice(2)), rows("E", E, EAST_BAYS, SILLS), divinitySite);

// ---------------------------------------------------------------- Old brick house, 1914 Adelicia Street
const CRIMSON: HouseWall = "brick_house_crimson", TOP = 7.68, EAVE = 8.1, FLOOR = 0.9, H_N = 54.4, H_W = 473.1, H_E = 482.4, SHINGLE = "houseShingleGrey" as const;
type Pt = [number, number];
const plan: Pt[] = [[54.4, 473.1], [54.4, 482.4], [50, 482.4], [50, 482.95], [45.3, 482.95], [45.3, 482.3], [43, 482.3], [43, 478.5], [40.5, 478.5], [40.5, 473.3], [44.4, 473.3], [45.9, 472], [48.1, 472], [49.7, 473.1]];
const eaves: Pt[] = [[54.8, 472.7], [54.8, 482.8], [50.35, 482.8], [50.35, 483.35], [44.95, 483.35], [44.95, 482.7], [42.6, 482.7], [42.6, 478.9], [40.1, 478.9], [40.1, 472.9], [44.25, 472.9], [45.75, 471.6], [48.25, 471.6], [49.8, 472.7]];
const span = (pts: readonly Pt[], i: 0 | 1): Span => [Math.min(...pts.map((p) => p[i])), Math.max(...pts.map((p) => p[i]))];
const hip = (u: Span, w: Span, rise: number, over = 0.35): Volume => hipRoof(u, w, EAVE + 0.02, rise, SHINGLE, { over, drop: 0.05 });
const tall = (face: Face, at: number, centers: readonly number[], y: number, height = 2, width = 0.86) => sash(face, at, centers, y, height, width, 1, { sill: "white" });
const shell: Partial<Massing> = {
  volumes: [
    { u: span(plan, 0), w: span(plan, 1), outline: plan, eave: TOP, roof: "flat", facade: CRIMSON, bands: [], floors: 2 }, { u: span(eaves, 0), w: span(eaves, 1), outline: eaves, y0: TOP - 0.04, eave: EAVE, roof: "flat", roofColor: SHINGLE, solidWall: "white", bands: [] },
    hip([43, H_N], [H_W, H_E], 3.3), hip([40.5, 49], [473.3, 478.5], 2.1), hip([45.5, 48.5], [472, 477.2], 1.7), hip([45.3, 50], [477.6, 482.95], 1.75),
    { u: [52.3, 54.6], w: [478.6, 482.2], y0: EAVE - 0.05, eave: EAVE + 0.05, ridge: 1.5, ridgeAlong: "u", roof: "gable", roofColor: SHINGLE, solidWall: "white", bands: [], gableTone: "white", rakeTone: "white", gableTrim: 0.1, eaveOver: 0.1 },
    // Two flat roofed wings at the back
    body([36.4, 43.1], [478.3, 482], 7.5, CRIMSON, { floors: 2, roofColor: "slate" }), body([35.2, 40.6], [473.3, 478.4], 4.9, CRIMSON, { roofColor: "slate" }),
  ],
  slabs: [
    ...houseChimney(51.7, 473.55, 7.5, 11.2, 0.7, 0.85, CRIMSON, "bensonDark"), ...houseChimney(46.9, 472.75, 7.5, 11.2, 1, 0.75, CRIMSON, "bensonDark"), ...houseChimney(52.1, 482.05, 7.5, 11, 0.8, 0.7, CRIMSON, "bensonDark"),
    ...[[[36.25, 43.1], [478.2, 482.15], 7.5], [[35.05, 40.5], [473.15, 478.3], 4.9]].flatMap(([u, w, y]) => { const [a, b] = u as Span, [c, d] = w as Span, h = y as number; return [slab([a, a + 0.2], [c, d], h - 0.1, 0.25, "white"), slab([a, b], [d - 0.2, d], h - 0.1, 0.25, "white"), slab([a, b], [c, c + 0.2], h - 0.1, 0.25, "white")]; }),
    ...foot([40.5, H_N], [H_W, H_E], 0.75), ...foot([36.4, 43], [478.3, 482], 0.75), ...foot([35.2, 40.5], [473.3, 478.3], 0.75),
    ...[4.62, 4.98].flatMap((y) => [outBox("N", H_N, [H_W, H_E], [0, 0.06], y, 0.09, "brick", { facade: CRIMSON }), outBox("E", 482.4, [50, H_N], [0, 0.06], y, 0.09, "brick", { facade: CRIMSON }), outBox("W", H_W, [49.7, H_N], [0, 0.06], y, 0.09, "brick", { facade: CRIMSON })]),
    ...downpipe("W", H_W, 54.1, 7.7, "white"), ...downpipe("W", H_W, 50, 7.7, "white"), ...downpipe("E", H_E, 54.15, 7.7, "white"), ...downpipe("W", 473.3, 40.8, 7.7, "white"), ...cooler(41.1, 471.9, 0), ...cooler(39.6, 471.9, 0),
  ],
};
const ARCH = { w: 475.55, spring: 3.25, r: 1.08 } as const, onArch = (a: number): [number, number, number] => [H_N + 0.05, ARCH.w + ARCH.r * Math.cos(a), ARCH.spring + ARCH.r * Math.sin(a)];
const front: Partial<Massing>[] = [
  tall("N", H_N, [480.35], 5.15, 2.05, 1.02), tall("N", H_N, [476.35, 475.04], 5.1, 2.08, 0.86), sash("N", H_N, [481.55, 479.15], 6.28, 0.92, 0.7, 1, { sill: "white", profile: undefined }),
  { featureWindows: [{ ...onWall("N", H_N, ARCH.w), y: 1.42, width: 1.76, height: 2.72, arch: 0.88, roundHead: true, columns: 3, glazing: "pane", transomFraction: 0.67, trimTone: "white", trim: 0.09 }],
    slabs: [outBox("N", H_N, [474.2, 476.9], [0, 0.16], 1.2, 0.22, "white"), outBox("N", H_N, [ARCH.w - 0.13, ARCH.w + 0.13], [0, 0.17], 4.16, 0.6, "white"), ...[474.2, 476.55].map((c) => outBox("N", H_N, [c, c + 0.35], [0, 0.12], 3.12, 0.15, "white")), ...[474.27, 476.6].map((c) => outBox("N", H_N, [c, c + 0.24], [0, 0.05], 1.42, 1.7, "stone", { facade: CRIMSON }))],
    tubes: Array.from({ length: 10 }, (_, i): Tube => ({ from: onArch((i * Math.PI) / 10), to: onArch(((i + 1) * Math.PI) / 10), radius: 0.11, tone: "divinityBrick" })) },
];
const P_U = 57, porch: Partial<Massing>[] = [
  entry("N", H_N, 480.33, FLOOR, { width: 1.02, side: 0.34, height: 2.12, head: 0.16, leaf: "white" }),
  { volumes: [hipRoof([H_N - 0.3, 57.15], [477.95, 482.55], 4.05, 0.75, SHINGLE, { over: 0.3, drop: 0.08 })] },
  { slabs: [
    slab([H_N, 57.35], [473, 482.75], FLOOR - 0.24, 0.24, "patio"), slab([H_N, 57.25], [473.1, 482.65], -0.5, FLOOR + 0.26, "stone", { facade: "stone_house_pale" }),
    slab([P_U - 0.28, P_U + 0.24], [477.98, 482.5], 3.35, 0.4, "white"), ...[478, 482.06].map((w) => slab([H_N, P_U], [w, w + 0.42], 3.35, 0.4, "white")), slab([H_N, P_U + 0.36], [477.86, 482.64], 3.75, 0.12, "white"), slab([H_N, P_U + 0.46], [477.76, 482.74], 3.87, 0.13, "white"), slab([H_N, P_U - 0.2], [478.4, 482.1], 3.68, 0.06, "wesleyCream"),
    ...[478.3, 482.24].flatMap((w) => [unit(P_U, w, FLOOR, 0.56, 0.56, 0.16, "patio"), unit(P_U, w, 3.14, 0.4, 0.62, 0.16, "white"), unit(P_U, w, 3.29, 0.5, 0.5, 0.07, "white")]), ...[478.18, 482.02].map((w) => outBox("N", H_N, [w, w + 0.5], [0, 0.18], 3, 0.18, "white")), ...[[478.4, 479.2], [481.45, 482.3]].map((c) => outBox("N", H_N, c as Span, [0, 0.07], 1.48, 0.14, "white")),
    // Stone cheeks of the steps, a small white mailbox on the east one
    ...[[478.66, 479.12], [481.2, 481.66]].flatMap((w) => [slab([57.3, 59.2], w as Span, -0.5, 1.3, "patio"), slab([57.3, 59.26], [w[0]! - 0.05, w[1]! + 0.05], 0.8, 0.1, "patio")]), unit(58.6, 481.42, 0.9, 0.42, 0.24, 0.28, "white"),
  ], fences: [levelRail([[57.2, 473.2], [57.2, 477.9]], FLOOR), levelRail([[H_N, 473.15], [57.2, 473.15]], FLOOR), levelRail([[57.1, 478.6], [57.1, 479.1]], FLOOR), levelRail([[57.1, 481.25], [57.1, 481.95]], FLOOR), levelRail([[H_N + 0.2, 482.6], [56.7, 482.6]], FLOOR)] },
  ...[478.3, 482.24].map((w) => column(P_U, w, FLOOR + 0.14, 3.2, 0.21)),
  steps({ face: "N", at: 57.33, c: 480.16, width: 2.08, top: FLOOR, foot: -0.02, risers: 6, tread: 0.36, tone: "patio", rails: "iron", railAt: [479.25, 481.08] }),
];
const sides: Partial<Massing>[] = [
  tall("W", H_W, [50.6, 52.6], 5.1, 2), tall("W", H_W, [50.6, 52.6], 1.45, 2.3), tall("W", 472, [47], 5.1, 2, 0.9), tall("W", 473.3, [42.4], 5.1, 1.9), tall("W", 473.3, [42.4], 1.5, 2.1), tall("W", 473.3, [37.7], 1.5, 1.9),
  tall("E", 482.95, [46.8, 48.4], 5.1, 2, 0.74), tall("E", 482.95, [46.8, 48.4], 1.45, 2.2, 0.74), tall("E", H_E, [53.2], 1.45, 2.2), tall("E", 482, [38.4], 5, 1.7), tall("E", 482, [38], 1.5, 1.8),
  tall("S", 36.4, [479.3, 481], 5, 1.7), tall("S", 36.4, [479.6], 1.5, 1.8), tall("S", 35.2, [474.7, 476.8], 1.5, 1.95), tall("S", 40.5, [475.8], 5.6, 1.5),
  { doors: [houseDoor("E", 482.02, 41.2, 0.75, 0.95, 2.05)], slabs: [slab([40.4, 42], [482, 483.6], 3.1, 0.12, "divinityBrick"), slab([40.5, 41.9], [482, 483.4], -0.2, 0.93, "patio"), ...[40.55, 41.85].map((u) => unit(u, 483.45, 0.7, 0.09, 0.09, 2.4, "white"))] },
  steps({ face: "E", at: 483.4, c: 41.2, width: 1.4, top: 0.73, foot: 0.25, risers: 3, tone: "patio", rails: "iron" }),
];
const SEAT = { u: 31.3, w: 482.1 } as const, FENCE: SlabTone = "terracotta";
const boards = (a: Pt, b: Pt): Slab[] => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.6), at = (t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; return Array.from({ length: n }, (_, i): Slab => { const p = at(i / n), q = at((i + 1) / n); return { u: [Math.min(p[0], q[0]) - 0.05, Math.max(p[0], q[0]) + 0.05], w: [Math.min(p[1], q[1]) - 0.05, Math.max(p[1], q[1]) + 0.05], onGround: true, h: 1.75, tone: FENCE }; }); };
const flight = (w: number): Fence => ({ points: [[65, w], [62.9, w], [61.9, w]], y: [-1.5, -0.3, -0.25], height: 0.95, pitch: 0.13, tone: "iron" });
const yard: Partial<Massing> = {
  slabs: [
    ...bankSteps([65.1, 480], [62.85, 480], [-1.6, -0.28], 1.1, 8, "recPole"), ...boards([45.6, 483.1], [45.6, 487.2]), ...boards([45.6, 487.2], [26, 487.2]), ...boards([25.6, 487.2], [25.6, 480]), ...boards([35, 470.4], [25.6, 470.4]), ...boards([36.2, 470.4], [36.2, 473.2]),
    // Round stone seat in four pieces with a table in the middle
    ...Array.from({ length: 16 }, (_, i) => i).filter((i) => i % 4).map((i): Slab => { const a = (i * 22.5 * Math.PI) / 180; return unit(SEAT.u + 1.45 * Math.cos(a), SEAT.w + 1.45 * Math.sin(a), 0.2, 0.5, 0.6, 0.75, "limestone", i * 22.5); }),
  ],
  tubes: [{ from: [SEAT.u, SEAT.w, 0.2], to: [SEAT.u, SEAT.w, 1.1], radius: 0.36, tone: "limestone" }],
  fences: [flight(479.45), flight(480.55)],
  pavements: [paved([59.1, 62.95], [479.45, 480.55], "commonsWalk"), paved([65, 66.9], [440, 500], "commonsWalk"), { points: Array.from({ length: 16 }, (_, i): Pt => [SEAT.u + 3.1 * Math.cos((i * Math.PI) / 8), SEAT.w + 3.1 * Math.sin((i * Math.PI) / 8)]), tone: "paving" }, paved([34, 36.2], [479.4, 484.5], "paving"), paved([26, 45.4], [484.6, 487], "mulch"), paved([57.5, 59], [473.2, 478], "mulch")],
  plants: [...[473.8, 475, 476.3, 477.5].map((w, i) => ({ kind: "evergreen" as const, u: 58.2, w, h: 1.1, r: 0.75, seed: 90 + i })), { kind: "redleafTree", u: 59.6, w: 475, h: 3.6, r: 1.5, seed: 95 }, { kind: "tanTuft", u: 27.3, w: 482.6, h: 1.1, r: 0.9, seed: 96 }, { kind: "russetMound", u: 32.3, w: 476.9, h: 0.5, r: 1.1, seed: 97 }],
};
const oldHouse = fitted(GRID, shell, ...front, ...porch, ...sides, yard);

const spec = (recipe: string, levels: number, wall: HouseWall, roof: Override["roof"], massing: Massing): Override => ({ family: "F7", recipe, levels, floorHeight: 3.2, wall, roof, parts: [], confidence: "medium", needsPhoto: false, massing });
export const NINETEENTH_AVE: Record<string, Override> = {
  "way/837306581": spec("disciples-divinity-house", 3, RED, "flat", divinity),
  "way/837306580": spec("adelicia-street-house", 2, CRIMSON, "hip", oldHouse),
};
