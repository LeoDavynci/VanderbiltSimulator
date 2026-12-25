import type { Fence, Massing, Override, Slab, SlabTone } from "../buildingSpecs";
import { bankSteps, body, brackets, clippedGable, column, deckRoof, dormer, entry, fitted, foot, gableRoof, hipRoof, houseChimney, houseDoor, latticePost, levelRail, onWall, panes, outBox, pier, porch, sash, shedDormer, slab, steps, taperedPost, unit, wallBox, type Face, type HouseWall, type Span } from "../houseKit";
import { boardFence, downpipe, paved } from "../scarrittKit";

// Keyed by OSM id. Type imports only from buildingSpecs, a value import would be a cycle.
// Five old houses at 18th Avenue South and Grand Avenue. Plans from the 2026 aerial, heights from the lidar, porches and windows measured
// on Street View (January 2025) (data/reference/scarritt-houses/parts.md). Each house stands on its own base, the lowest ground at its walls.
const GRID = 8.3;
const FRAME = "aertsonSlate" as const; // the blue grey paint of the floor edges and sills
type Plant = readonly [u: number, w: number, h: number, r: number, kind?: "orange" | "grass"];
const planted = (list: readonly Plant[]): Pick<Massing, "plants"> => ({ plants: list.map(([u, w, h, r, kind], i) => ({ kind: kind === "orange" ? "russetMound" : kind === "grass" ? "liriope" : "evergreen", u, w, h, r, seed: i + 1 })) });
/** Two iron rails down a flight along w, posts at both ends. */
const flightRails = ([a, low]: Span, [b, high]: Span, us: readonly number[], ornament?: true): Fence[] => us.map((u) => ({ points: [[u, a], [u, b]], y: [low, high], height: 0.92, pitch: 0.14, tone: "iron", ...(ornament ? { ornament: 0.9, scroll: true as const } : {}) }));
const cooler = (u: number, w: number, y: number, tall = 0.95): Slab[] => [unit(u, w, y, 0.85, 0.85, tall, "recPole"), unit(u, w, y + tall, 0.62, 0.62, 0.05, "slate")];
const strips = (us: readonly number[], w: Span) => us.map((u) => paved([u - 0.35, u + 0.35], w, "commonsWalk"));
/** Three window sashes in one white case, with one long sill. */
const triple = (face: Face, at: number, centers: readonly number[], y: number, height: number, width: number, lights = 3) => sash(face, at, centers, y, height, width, lights, { sill: FRAME, trim: "white" });

// ---------------------------------------------------------------- Two yellow brick foursquares, north one with round columns
const BUFF: HouseWall = "brick_house_buff", FLOOR = 1.5, EAVE = 7.7;
interface Foursquare { u: Span; bump: Span; porchU: Span; east: number; door: number; roof: "houseShingleGrey" | "houseShingleSlate"; deck: "slate"; dormerAt: number }
/** What the two share: body, hip with a flat deck, centre dormer, porch shell and the rows of windows. */
function foursquare({ u, bump, porchU, east, door, roof, deck, dormerAt }: Foursquare): Partial<Massing>[] {
  const w: Span = [675.5, east], mid = (u[0] + u[1]) / 2, far = u[0] + 1.35, near = u[1] - 1.35;
  const upper = [far, far + 2.4, near - 2.4, near];
  return [
    { volumes: [body(u, w, EAVE, BUFF, { floors: 2 }), body(bump, [673.1, 675.6], 7.4, BUFF, { floors: 2 }), deckRoof(u, w, EAVE, 2.6, 4.65, roof, deck), { ...hipRoof(bump, [673.1, 676.4], 7.45, 0.8, roof, { over: 0.5 }) }, hipRoof(porchU, [east - 0.3, east + 2.7], 4.62, 0.55, roof, { over: 0.45 })] },
    dormer({ face: "E", at: east - 0.9, c: dormerAt, y: 8.05, width: 2.9, height: 1.25, depth: 3.6, rise: 0.85, hip: true, lights: 3, roof }),
    sash("E", east, upper, 5.25, 1.7, 1, 1, { sill: FRAME }), triple("E", east, [mid], 5.45, 1.5, 2.2), triple("E", east, [door - 4, door + 3.95].map((c) => Math.max(u[0] + 1.7, Math.min(u[1] - 1.7, c))), 2.35, 1.75, 2.5),
    ...([["N", u[1]], ["S", u[0]]] as const).flatMap(([face, at]) => [sash(face, at, [677.3, 681.6, 685.8], 5.25, 1.6, 1, 1, { sill: FRAME }), sash(face, at, [677.3, 681.6, 685.8], 2.35, 1.7, 1, 1, { sill: FRAME }), sash(face, at, [679.4, 684.4], 0.35, 0.55, 0.9, 1, { sill: FRAME })]),
    sash("W", 675.5, [bump[0] > mid ? u[0] + 1.4 : u[1] - 1.4], 5.25, 1.6, 1, 2, { sill: FRAME }), sash("W", 673.1, [bump[0] + 1.3, bump[1] - 1.3], 5.1, 1.5, 0.95, 1, { sill: FRAME }), sash("W", 673.1, [bump[0] + 1.3], 2.3, 1.6, 0.95, 1, { sill: FRAME }),
    { slabs: [...brackets("E", east, [u[0] + 0.2, far + 1.2, mid - 1.6, mid + 1.6, near - 1.2, u[1] - 0.2], EAVE - 0.22), ...brackets("N", u[1], [676, 679.5, 683.5, 687], EAVE - 0.22), ...brackets("S", u[0], [676, 679.5, 683.5, 687], EAVE - 0.22),
      ...(["N", "S"] as const).flatMap((face) => downpipe(face, face === "N" ? u[1] : u[0], east - 0.25, EAVE - 0.2, "white")), ...downpipe("W", 675.5, u[0] + 0.4, EAVE - 0.2, "white")] },
    porch({ face: "E", at: east, span: porchU, depth: 2.7, floor: FLOOR, beam: [4.08, 4.42], base: BUFF, deckTone: FRAME }),
  ];
}
const N_EAST = 688, N_DOOR = -46.1, COLUMNS = [-51.25, -47.9, -44.3, -40.15];
const campbell: Massing = fitted(GRID,
  ...foursquare({ u: [-52.8, -39.6], bump: [-45.4, -40.3], porchU: [-51.6, -39.8], east: N_EAST, door: N_DOOR, roof: "houseShingleGrey", deck: "slate", dormerAt: -46.1 }),
  ...COLUMNS.map((u) => column(u, N_EAST + 2.42, FLOOR, 4.08, 0.2)), ...[COLUMNS[0]!, COLUMNS[3]!].map((u) => column(u, N_EAST + 0.24, FLOOR, 4.08, 0.17)),
  entry("E", N_EAST, N_DOOR, FLOOR, { width: 1.15, side: 0.42, height: 2.1, head: 0.6, leaf: "white" }), { hoods: [{ ...onWall("E", N_EAST + 0.05, N_DOOR), y: FLOOR + 2.12, width: 2, height: 0.62, rise: 0.6, frame: 0.12, panel: "garlandPane", frameTone: "white" }] },
  steps({ face: "E", at: N_EAST + 2.7, c: -46.3, width: 2.3, top: FLOOR, foot: 0.62, risers: 5, tone: "commonsWalk", rails: "iron" }), steps({ face: "E", at: N_EAST + 4.6, c: -46.35, width: 1.7, top: 0.75, foot: 0.3, risers: 3, tone: "commonsWalk", rails: "iron" }),
  { fences: [
    levelRail([[COLUMNS[0]! + 0.2, N_EAST + 2.42], [-47.6, N_EAST + 2.42]], FLOOR), levelRail([[-44.9, N_EAST + 2.42], [COLUMNS[3]! - 0.2, N_EAST + 2.42]], FLOOR), ...[COLUMNS[0]!, COLUMNS[3]!].map((u) => levelRail([[u, N_EAST + 0.3], [u, N_EAST + 2.3]], FLOOR)),
    ...flightRails([701.9, -1.1], [698.4, -0.3], [-47.1, -45.6], true), { points: [[-53.7, 680.6], [-53.7, 676.4]], y: [4.65, 1], height: 0.9, pitch: 0.3, tone: "stripDeck" },
  ] },
  { slabs: [
    slab([-47.4, -45.3], [N_EAST + 3.8, N_EAST + 4.62], -0.2, 0.93, "commonsWalk"), ...bankSteps([-46.35, 701.9], [-46.35, 698.4], [-1.12, -0.25], 1.45, 6, "commonsWalk"),
    // Wooden fire stair up the south wall
    slab([-54, -52.8], [680.5, 682.4], 4.55, 0.12, "stripDeck"), ...[[-53.95, 680.6], [-53.95, 682.3], [-52.95, 682.3]].map(([u, w]) => unit(u!, w!, 0.4, 0.12, 0.12, 5.1, "stripDeck")), ...Array.from({ length: 14 }, (_, i) => slab([-53.7, -52.85], [676.4 + i * 0.29, 676.72 + i * 0.29], 1 + i * 0.26, 0.05, "stripDeck")),
    ...cooler(-53.7, 684.4, 0.6), ...cooler(-53.7, 686, 0.6, 1.2), ...cooler(-39, 678.2, -0.3), unit(-50.2, N_EAST + 1.3, FLOOR, 0.5, 1.4, 0.45, "deck"), unit(-41.8, N_EAST + 1.2, FLOOR, 0.55, 0.55, 0.45, "deck"), unit(-43.4, N_EAST + 1.2, FLOOR, 0.55, 0.55, 0.45, "deck"), unit(-42.6, N_EAST + 1.2, FLOOR, 0.6, 0.6, 0.65, "deck"),
  ] },
  { signs: [{ ...onWall("E", N_EAST + 2.72, -45.9), y0: 4.03, width: 4.6, height: 0.42, text: "THE CAMPBELL SOHL HOUSE", bg: "transparent", fg: "#3a3a3c", fontScale: 1.5 }] },
  { doors: [houseDoor("S", -52.85, 681.5, 4.67, 0.9, 2, { painted: undefined })], walks: [{ points: [[-46.3, 693.2], [-46.35, 698.5]], width: 1.5 }],
    pavements: [paved([-53.6, -36.2], [668.4, 672.9], "commonsWalk"), paved([-53.6, -49], [665.2, 668.4], "commonsWalk"), paved([-52, -48], [691, 692.4], "mulch"), paved([-44.6, -39.8], [691, 692.4], "mulch")] },
  planted([[-51.2, 691.7, 0.8, 0.7], [-49.7, 691.8, 0.85, 0.75], [-48.4, 691.7, 0.8, 0.65], [-44, 691.7, 0.75, 0.65], [-42.6, 691.8, 0.85, 0.7], [-41.2, 691.7, 0.8, 0.7], [-39.9, 691.6, 0.9, 0.7]]),
);

const S_EAST = 687.8, S_DOOR = -64.1, PIERS = [-69.4, -66.1, -62.1, -58.75];
const secondHouse: Massing = fitted(GRID,
  ...foursquare({ u: [-70.7, -57.5], bump: [-63.3, -58.1], porchU: [-69.9, -58.3], east: S_EAST, door: S_DOOR, roof: "houseShingleSlate", deck: "slate", dormerAt: -64.2 }),
  { slabs: [
    ...foot([-70.7, -57.5], [675.5, S_EAST], 1.35), wallBox("E", S_EAST, [-69.95, -58.25], [0, 2.66], -0.6, 1.94, "stone_house_pale"), ...PIERS.flatMap((u) => pier(u, S_EAST + 2.36, FLOOR, 4.08, 0.6, BUFF, FRAME)), ...[PIERS[0]!, PIERS[3]!].flatMap((u) => pier(u, S_EAST + 0.22, FLOOR, 4.08, 0.42, BUFF, FRAME)),
    ...houseChimney(-69.8, 683.7, 6.5, 11.4, 0.7, 1.1, BUFF), ...houseChimney(-58.6, 679.6, 7, 10.8, 0.7, 0.9, "brick_house_orange"),
    slab([-65.6, -62.6], [S_EAST + 3.6, S_EAST + 4.5], -0.2, 0.92, FRAME), ...bankSteps([-64, 701.9], [-64, 698.7], [-1.12, -0.42], 1.5, 4, "commonsWalk"),
    // Low wall between the gravel yard and the concrete behind the house
    slab([-63, -58.2], [666.9, 667.3], 0.2, 1.4, "commonsWalk"),
    ...cooler(-56.8, 680.2, 0.4), ...cooler(-56.8, 681.8, 0.4), unit(-71.4, 686, 0.3, 0.5, 0.5, 0.75, "recPole"), unit(-60.4, S_EAST + 0.9, FLOOR + 0.35, 1.5, 0.5, 0.1, "white"), unit(-60.4, S_EAST + 0.65, FLOOR + 0.45, 1.5, 0.08, 0.5, "white"),
  ] },
  { doors: [houseDoor("E", S_EAST + 0.02, S_DOOR, FLOOR, 1.75, 2.45, { arch: 0.65, paint: "green" }), houseDoor("N", -57.45, 676.3, 0.8, 0.95, 2.05)] },
  steps({ face: "E", at: S_EAST + 2.7, c: -64.1, width: 3, top: FLOOR, foot: 0.72, risers: 4, tone: FRAME, rails: "iron" }), steps({ face: "E", at: S_EAST + 4.48, c: -64.1, width: 2, top: 0.72, foot: 0.4, risers: 3, tone: FRAME, rails: "iron" }),
  { fences: [levelRail([[-69.1, S_EAST + 2.36], [-66.4, S_EAST + 2.36]], FLOOR), levelRail([[-61.8, S_EAST + 2.36], [-59, S_EAST + 2.36]], FLOOR), ...[PIERS[0]!, PIERS[3]!].map((u) => levelRail([[u, S_EAST + 0.4], [u, S_EAST + 2.1]], FLOOR))] },
  { walks: [{ points: [[-64.1, 692.9], [-64, 698.8]], width: 1.5 }, { points: [[-64.6, 693.3], [-70.9, 693.3]], width: 1.1 }],
    pavements: [paved([-72.9, -70.8], [672.4, 701.8], "commonsWalk"), paved([-72.9, -57.5], [668.6, 672.4], "commonsWalk"), paved([-70, -66], [690.6, 692.2], "mulch"), paved([-62.3, -58.3], [690.6, 692.2], "mulch")] },
  { groundPaint: [{ tone: "stvAggregate", layer: 0, paved: true, points: [[-53.9, 664.9], [-64.7, 667.2], [-64.9, 669.6], [-68.1, 672.3], [-71.7, 669.6], [-68.3, 660.2], [-64.5, 655.2], [-58.9, 658.5], [-53.9, 663]] }] },
  planted([[-69.4, 691.4, 1, 0.8, "orange"], [-68, 691.5, 0.9, 0.75, "orange"], [-66.7, 691.4, 0.7, 0.6], [-61.8, 691.4, 0.75, 0.65], [-60.5, 691.5, 0.8, 0.7], [-59.2, 691.4, 0.85, 0.7], [-71.8, 687.8, 1.9, 1.1]]),
);

// ---------------------------------------------------------------- Brown stone bungalow with two hip dormers and a side carriage porch
const B_EAST = 687.6, B_FLOOR = 1.5, B_U: Span = [-88.4, -74], B_W: Span = [674.5, B_EAST], RUBBLE: HouseWall = "stone_house_brown", SHINGLE = "houseShingle" as const, DARK = { trim: "stadiumCharcoal", over: 0.8 } as const, B_DOOR = -81.05;
const bungalow: Massing = fitted(GRID,
  { volumes: [body(B_U, B_W, 4.2, RUBBLE), hipRoof(B_U, B_W, 4.3, 4, SHINGLE, DARK), ...clippedGable([-84.25, -77.85], [684.5, 690.4], 4.25, 2.1, "w", 2.6, SHINGLE, { rakeTone: "stadiumCharcoal", facade: "siding_house_white", solidWall: undefined, eaveOver: 0.35 }), hipRoof([-92.3, -88.4], [682.1, 687.3], 4.25, 1.1, SHINGLE, { trim: "stadiumCharcoal", over: 0.5 })] },
  ...[-75.8, -84.1].map((c) => dormer({ face: "E", at: 686.1, c, y: 5.2, width: 2.6, height: 1.5, depth: 3.6, rise: 0.95, hip: true, roof: SHINGLE, glass: { y: 0.4, height: 1, width: 1.7 } })),
  shedDormer("W", 675.8, [-86.4, -78.8], 5, 1.6, 681.3, 1.5, SHINGLE, [-84.9, -82.6, -80.3]),
  triple("E", B_EAST, [-86, -76.2], 1.75, 1.75, 2.9), ...([["N", B_U[1]], ["S", B_U[0]]] as const).map(([f, at]) => sash(f, at, [676.8, 680.4], 1.9, 1.5, 1.4, 2)), sash("N", B_U[1], [684.6], 1.9, 1.5, 1.4, 2), sash("W", B_W[0], [-86.4, -83.4, -77, -75.2], 1.9, 1.45, 1, 1),
  entry("E", B_EAST, B_DOOR, B_FLOOR, { width: 1.05, side: 1.2, height: 2.1, head: 0.2, leaf: "white" }),
  porch({ face: "E", at: B_EAST, span: [-84.3, -77.8], depth: 2.5, floor: B_FLOOR, beam: [3.75, 4.2], base: RUBBLE, deckTone: "commonsWalk" }),
  { slabs: [
    ...foot(B_U, B_W, 1.3), wallBox("E", B_EAST, [-84.35, -77.75], [0, 2.46], -0.6, 1.94, "stone_house_pale"),
    ...[-83.75, -78.35].flatMap((c) => [...latticePost("E", B_EAST + 2.45, c, B_FLOOR, 3.75, 0.85), outBox("E", B_EAST, [c - 0.16, c + 0.16], [2.33, 2.5], 3.3, 0.32, "white")]),
    outBox("E", B_EAST, [-81.7, -80.4], [2.82, 2.88], 4.85, 0.36, "wesleyCream"), outBox("E", B_EAST, [-81.45, -80.65], [2.82, 2.88], 5.21, 0.16, "wesleyCream"), ...[4.93, 5.03, 5.13].map((y) => outBox("E", B_EAST, [-81.6, -80.5], [2.86, 2.91], y, 0.04, "recPole")),
    ...houseChimney(-78.4, 677.4, 5, 9.3, 0.8, 0.8, "brick_house_orange"),
    // Carriage porch: paired square posts on a stone foot, white beam
    ...[-91.95, -91.15].flatMap((u) => [682.4, 686.95].map((w) => unit(u, w, 0.9, 0.28, 0.28, 3.05, "white"))), ...[682.4, 686.95].flatMap((w) => [{ ...unit(-91.55, w, -0.2, 1.3, 0.6, 1.1, "stone"), facade: "stone_house_pale" }, unit(-91.55, w, 0.9, 1.35, 0.66, 0.1, "limestone")]),
    slab([-92.25, -88.4], [682.1, 682.5], 3.75, 0.35, "white"), slab([-92.25, -88.4], [686.8, 687.2], 3.75, 0.35, "white"), slab([-92.25, -91.85], [682.1, 687.2], 3.75, 0.35, "white"),
    slab([-82.4, -79.7], [B_EAST + 3.95, B_EAST + 4.7], -0.2, 0.95, "commonsWalk"), ...bankSteps([-80.85, 702.3], [-80.85, 697.7], [-1.45, -0.15], 1.7, 6, "commonsWalk"), ...([-81.75, -79.95] as const).map((u): Slab => ({ u: [u - 0.12, u + 0.12], w: [692.8, 697.6], onGround: true, h: 0.05, tone: "commonsWalk" })),
    unit(-78.9, B_EAST + 4, 0.4, 0.09, 0.09, 1.1, "white"), unit(-78.9, B_EAST + 4, 1.5, 0.28, 0.5, 0.35, "iron"), ...cooler(-73.2, 679.4, 0.3),
  ] },
  steps({ face: "E", at: B_EAST + 2.5, c: B_DOOR, width: 3.1, top: B_FLOOR, foot: 0.75, risers: 5, tone: "recPole", rails: "white" }), steps({ face: "E", at: B_EAST + 4.7, c: B_DOOR, width: 1.9, top: 0.75, foot: 0.45, risers: 3, tone: "commonsWalk" }),
  { slabs: [-82.65, -79.45].map((u) => slab([u - 0.05, u + 0.05], [B_EAST + 2.45, B_EAST + 2.62], B_FLOOR, 1.05, "white")) },
  { pavements: [paved([-81.65, -80.05], [692.7, 697.8], "redBrick"), ...strips([-88.9, -90.7], [688, 701.8]), paved([-91.4, -88.6], [676, 688], "commonsWalk")] },
  planted([[-86.8, 688.7, 1.1, 0.8], [-85.3, 688.8, 0.95, 0.7], [-76.9, 688.8, 0.8, 0.65], [-75.6, 688.8, 0.9, 0.7], [-74.6, 688.6, 1, 0.7], [-73.6, 689.8, 2, 1.1], [-92.9, 687.4, 0.7, 0.5]]),
);

// ---------------------------------------------------------------- Tan bungalow with a big shingled porch gable
const T_EAST = 687.5, T_FLOOR = 1.3, T_U: Span = [-106.4, -95.5], T_W: Span = [672.6, T_EAST], TAN: HouseWall = "brick_house_tan", GABLE: Span = [-103.5, -95.6];
const shingled = { facade: "siding_house_shingle", solidWall: undefined } as const;
const tanHouse: Massing = fitted(GRID,
  { volumes: [body(T_U, T_W, 4.7, TAN), gableRoof(T_U, T_W, 4.8, 3.2, "u", SHINGLE, { facade: TAN, solidWall: undefined, eaveOver: 0.6 }), gableRoof(GABLE, [683, 690.6], 4.35, 2.95, "w", SHINGLE, { ...shingled, eaveOver: 0.6, gableTrim: 0.26 })] },
  dormer({ face: "E", at: 686, c: -104.6, y: 5.35, width: 1.9, height: 1.35, depth: 3.4, rise: 0.7, roof: SHINGLE, glass: { y: 0.3, height: 1, width: 1.45 } }), shedDormer("W", 674.5, [-106, -98.9], 5.1, 1.5, 679.9, 1.3, SHINGLE, [-104.6, -102.4, -100.2]),
  sash("E", T_EAST, [-105], 1.95, 1.7, 1.7, 2), sash("E", T_EAST, [-98.1], 1.95, 1.7, 2, 2), sash("S", T_U[0], [675, 679, 684.8], 1.9, 1.5, 1.15), sash("S", T_U[0], [678.8, 681.2], 5.5, 1.2, 0.85), sash("N", T_U[1], [675, 678.6], 1.9, 1.5, 1.3, 2), sash("N", T_U[1], [682.4, 686], 2.5, 0.8, 0.8), sash("N", T_U[1], [678.8, 681.2], 5.5, 1.2, 0.85), sash("W", T_W[0], [-104, -101, -97.6], 1.9, 1.45, 1.1),
  porch({ face: "E", at: T_EAST, span: GABLE, depth: 2.9, floor: T_FLOOR, beam: [3.7, 4.3], base: "stone_house_pale" }),
  { slabs: [
    ...foot(T_U, T_W, 1.1), ...[GABLE[0] + 0.45, GABLE[1] - 0.45].flatMap((c) => [wallBox("E", T_EAST, [c - 0.42, c + 0.42], [2.15, 2.9], -0.6, 3, TAN), outBox("E", T_EAST, [c - 0.46, c + 0.46], [2.11, 2.94], 2.4, 0.12, "white"), ...latticePost("E", T_EAST + 2.88, c, 2.52, 3.7, 0.78)]),
    // Louvred window in the gable, brackets under its rakes
    outBox("E", 690.7, [-100.85, -98.25], [0, 0.07], 5, 0.95, "white"), ...[-100.15, -98.95].flatMap((c) => Array.from({ length: 6 }, (_, i) => outBox("E", 690.7, [c - 0.52, c + 0.52], [0.06, 0.1], 5.09 + i * 0.13, 0.06, "recPole"))), ...brackets("E", 690.65, [GABLE[0] + 0.2, -99.55, GABLE[1] - 0.2], 4.45, 0.35),
    ...houseChimney(-96.2, 684.5, 5, 8.9, 0.75, 0.75, "brick_house_brown"), ...houseChimney(-105.6, 677, 6, 8.6, 0.55, 0.55, "brick_house_brown"),
    ...bankSteps([-100.9, 702.3], [-100.9, 698], [-1.25, -0.15], 1.45, 5, "commonsWalk"), slab([-101.7, -100], [692.2, 693.1], 0, 0.5, "commonsWalk"),
    unit(-98.7, T_EAST + 4.1, 0.2, 0.1, 0.1, 1.1, "stripDeck"), unit(-98.7, T_EAST + 4.1, 1.3, 0.3, 0.55, 0.38, "iron"), ...[-102.6, -99.9].map((u) => unit(u, T_EAST + 0.8, T_FLOOR + 0.4, 0.55, 0.55, 0.06, "iron")), ...[-102.6, -99.9].map((u) => unit(u, T_EAST + 0.55, T_FLOOR + 0.4, 0.55, 0.06, 0.55, "iron")), ...[-102.6, -99.9].map((u) => unit(u, T_EAST + 0.8, T_FLOOR, 0.5, 0.5, 0.4, "deck")),
    ...cooler(-107.2, 676.6, 0.9),
  ] },
  { doors: [houseDoor("S", T_U[0] - 0.02, 682.6, 1.05, 0.95, 2.05)] },
  entry("E", T_EAST, -101.3, T_FLOOR, { width: 1.05, side: 0, height: 2.15, head: 0.08, leaf: "white", glass: true }),
  steps({ face: "E", at: T_EAST + 2.9, c: -101.2, width: 3, top: T_FLOOR, foot: 0.45, risers: 5, tone: FRAME, rails: "stripDeck", pitch: 0.18 }), steps({ face: "S", at: T_U[0], c: 682.6, width: 1.3, top: 1.05, foot: 0.55, risers: 3, tone: "commonsWalk", rails: "stripDeck", pitch: 0.4 }),
  { walks: [{ points: [[-100.95, 693], [-100.9, 698.1]], width: 1.25 }], pavements: strips([-93.4, -94.9], [676, 701.8]) },
  planted([[-105.6, 688.7, 1.5, 0.85], [-104.4, 688.7, 1.2, 0.7], [-94.9, 688.9, 0.6, 0.5]]),
);

// ---------------------------------------------------------------- 1807 Grand Avenue: brown brick, clipped gables, faces north
const G_N = -48.9, G_FLOOR = 1.05, G_U: Span = [-62.3, G_N], G_W: Span = [638.2, 649.7], BROWN: HouseWall = "brick_house_brown", CREAM: SlabTone = "commonsTrim", G_PORCH: Span = [639, 645.1];
const creamed = { solidWall: "mcnCream", rakeTone: CREAM } as const;
const grand: Massing = fitted(GRID,
  { volumes: [body(G_U, G_W, 3.9, BROWN), hipRoof(G_U, G_W, 4, 3.15, SHINGLE, { over: 0.75, trim: "mcnCream" }), ...clippedGable([-51.5, -45.1], G_PORCH, 4, 1.95, "u", 2.4, SHINGLE, { ...shingled, rakeTone: CREAM, eaveOver: 0.6, gableTrim: 0.28 }), ...clippedGable([-53, -49.6], [646.1, 649.1], 5.5, 0.85, "u", 1.5, SHINGLE, { ...creamed, eaveOver: 0.4 }), { u: [-53, -49.65], w: [646.2, 649], y0: 4.1, eave: 5.5, roof: "flat", solidWall: "mcnCream", bands: [] }] },
  { slabs: panes("N", -49.65, [646.55, 648.65], 4.6, 0.75, 3, "white", { rail: 0, glass: "towerGlass" }) }, sash("N", G_N, [647.4], 1.25, 1.8, 2.1, 2, { trim: CREAM, sill: CREAM }), sash("N", G_N, [640.6], 1.4, 1.65, 1, 1, { trim: CREAM, sill: CREAM }), entry("N", G_N, 643.35, G_FLOOR, { width: 1.05, side: 0.42, height: 2.1, head: 0.12, trim: CREAM, leaf: CREAM, glass: true }),
  sash("E", G_W[1], [-51.4, -55.4, -59.6], 1.4, 1.6, 1.1, 1, { trim: CREAM, sill: CREAM }), sash("W", G_W[0], [-51.6, -55.6, -59.8], 1.4, 1.6, 1.1, 1, { trim: CREAM, sill: CREAM }), sash("S", G_U[0], [640.4, 647.4], 1.5, 1.5, 1.3, 2, { trim: CREAM, sill: CREAM }),
  porch({ face: "N", at: G_N, span: G_PORCH, depth: 3.6, floor: G_FLOOR, beam: [3.25, 3.85], trim: CREAM, deckTone: "commonsWalk", ground: -0.7 }),
  { slabs: [
    ...foot(G_U, G_W, 0.9), wallBox("N", G_N, [645.1, 649.55], [0, 3.2], -0.7, 1.55, "stone_house_pale"), outBox("N", G_N, [645.1, 649.6], [0, 3.25], 0.85, 0.2, "commonsWalk"),
    ...[639.5, 644.6].flatMap((w) => taperedPost(-45.75, w, -0.7, 2.05, 3.25, 0.82, "brick_house_orange", CREAM)), ...brackets("N", -45.15, [639.1, 645], 3.95, 0.3, CREAM),
    ...houseChimney(-50.1, 639.4, 4, 8, 0.75, 0.9, "brick_house_orange"), ...bankSteps([-37.45, 643.05], [-41.3, 643.05], [-1.5, -0.2], 1.4, 7, "stvAggregate"),
    ...cooler(-46.4, 650.6, -0.15, 0.85), ...cooler(-47.6, 650.6, -0.1, 0.85),
// Close boarded fence on the lot side of the yard
    ...boardFence([[-64.5, 635], [-68.6, 635], [-72.7, 635], [-76.9, 635], [-76.9, 639], [-76.9, 643], [-76.9, 647], [-76.9, 651]], 1.7), ...([[-82.8, 620.9], [-79, 621.5], [-78, 624.8], [-80.2, 627.1], [-83.3, 625.8]] as const).map(([u, w], i): Slab => ({ u: [u - 1.7, u + 1.7], w: [w - 0.08, w + 0.08], turn: [70, 28, 90, 0, 64][i]!, onGround: true, h: 0.3, tone: "commonsWalk" })),
  ] },
  steps({ face: "N", at: G_N + 3.6, c: 642.7, width: 2.4, top: G_FLOOR, foot: 0.05, risers: 6, tone: "recPole", rails: "iron" }),
  { fences: [levelRail([[-45.7, 645.2], [-45.7, 649.45], [G_N, 649.45]], G_FLOOR, "iron", 1), levelRail([[-45.6, 640], [-45.6, 641.4]], G_FLOOR), levelRail([[-45.8, 639.1], [G_N, 639.1]], G_FLOOR), { points: [[-47.4, 638.6], [-47.4, 636.6]], y: [1, 0.35], height: 0.9, pitch: 0.14, tone: "iron" }] },
  steps({ face: "W", at: 638.95, c: -47.8, width: 0.9, top: G_FLOOR, foot: 0.3, risers: 4, tone: "commonsWalk" }),
  { signs: [{ ...onWall("N", -45.22, 641.9), y0: 3.34, width: 1.3, height: 0.42, text: "1807", bg: "transparent", fg: "#2c2a28", fontScale: 1.7 }], patioTables: [{ u: -47.3, w: 647.3, y: G_FLOOR, tone: "iron", cafe: true }],
    // Closed green umbrella over the terrace table
    tubes: [{ from: [-47.3, 647.3, G_FLOOR], to: [-47.3, 647.3, 3.7], radius: 0.03, tone: "stripDeck" }, { from: [-47.3, 647.3, 2.35], to: [-47.3, 647.3, 3.65], radius: 0.5, endRadius: 0.05, tone: "umbrellaGreen" }] },
  // Kerb wall along Grand Avenue, sloped with the walk; the grass island in the lot
  { beams: [[635.4, -1.15, 642, -1.45], [642, -1.45, 651.6, -1.8]].map(([a, ya, b, yb]) => ({ from: [-37.05, a!, ya! - 0.05], to: [-37.05, b!, yb! - 0.05], width: 0.28, depth: 0.55, tone: "commonsWalk" as const })),
    groundPaint: [{ tone: "houseLawn", layer: 2, points: [[-77.7, 622.8], [-80.5, 620.1], [-83, 621.4], [-83.9, 625.3], [-82.4, 627.4], [-77.7, 626.8]] }] },
  { walks: [{ points: [[-41.2, 643.05], [-43.8, 642.8]], width: 1.3 }], pavements: [paved([-44.6, -43], [637.6, 641.6], "mulch"), paved([-45.2, -42.4], [644, 651.5], "mulch"), paved([-86.4, -80.5], [650.3, 655.8], "commonsWalk"), paved([-60, -37.6], [636.3, 636.95], "commonsWalk"), paved([-60, -37.6], [634.6, 635.25], "commonsWalk")] },
  planted([[-44, 646.6, 1.4, 1], [-43, 644.4, 0.35, 0.4, "grass"], [-43, 646, 0.35, 0.4, "grass"], [-43.2, 648, 0.35, 0.4, "grass"], [-43.2, 650, 0.35, 0.4, "grass"], [-43.5, 641, 0.35, 0.4, "grass"], [-43.9, 639, 0.35, 0.4, "grass"]]),
);

const home = (recipe: string, levels: number, wall: HouseWall, massing: Massing): Override => ({ family: "F7", recipe, levels, floorHeight: 3.2, wall, roof: "hip", parts: [], confidence: "medium", needsPhoto: false, massing });

export const SCARRITT_HOUSES: Record<string, Override> = {
  "way/837307986": home("campbell-sohl-house", 2, BUFF, campbell),
  "way/837307989": home("eighteenth-foursquare", 2, BUFF, secondHouse),
  "way/837307985": home("eighteenth-stone-bungalow", 1, RUBBLE, bungalow),
  "way/837307987": home("eighteenth-tan-bungalow", 1, TAN, tanHouse),
  "way/837308943": home("grand-bungalow", 1, BROWN, grand),
};
