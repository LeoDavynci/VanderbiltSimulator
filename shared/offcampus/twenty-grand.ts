import type { FeatureWindow, Fence, Massing, Override, Slab, SlabTone, Volume } from "../buildingSpecs";
import { lotBeds, lotPaint } from "../midtownCorner";

// 21st Avenue and Grand Avenue: Vanderbilt Square (Chipotle and its neighbours), the painted corner storefront, Twenty & Grand
// Apartments, The Upper Room, 19th & Grand and Helen's Hot Chicken. Read by eye from Google Maps photos (2022 to July 2026), a December
// 2025 street panorama and Google Earth (October 2025); the list with dates is docs/twenty-grand.md. Heights are meters above the baked
// building base. In every grid +u runs north along 21st and +w runs east, so street fronts on 21st face -w and Grand fronts face u.
type Span = [number, number];
const box = (u: Span, w: Span, y0: number, h: number, tone: SlabTone): Slab => ({ u, w, y0, h, tone });
const lot = (building: string, grid: number): Pick<Massing, "groundPaint" | "pavements"> => ({
  groundPaint: lotPaint(building, grid), pavements: lotBeds(building, grid).map((points) => ({ points, tone: "mulch" as const })),
});
const override = (recipe: string, wall: string, levels: number, massing: Massing, more: Partial<Override> = {}): Override =>
  ({ family: "F9", recipe, wall, levels, floorHeight: 4, roof: "flat", parts: [], confidence: "medium", needsPhoto: false, massing, ...more });
/** Shop window with dark frames on a wall. */
const pane = (u: number, w: number, y: number, width: number, height: number, face: Pick<FeatureWindow, "axis" | "flip">, columns = 2): FeatureWindow =>
  ({ u, w, y, width, height, ...face, columns, glazing: "pane", trimTone: "iron", trim: 0.09, depth: 0.08 });
const WEST = { axis: "w", flip: true } as const, EAST = { axis: "w" } as const, NORTH = { axis: "u" } as const, SOUTH = { axis: "u", flip: true } as const;

// ------------------------------------------------------------------------------------------------------------------ Vanderbilt Square
// Two floors of brick with an open gallery on the lot side. Chipotle has the corner downstairs; Sarabha's (201) and PayMore (202) are
// upstairs, reached by the stair under the skylight at the south end. Ground rises 0.5 m from Grand to the south end of the arcade.
const SQ = 7.4, DECK = 0.72, UP = 4.75, ROOF = 8.6, FRONT = 359.6, WALL = 362.1, BACK = 374.1, NORTH_END = -49.9, HALL = -66.6, SOUTH_END = -79.4;
const PIERS = [-66.2, -62.2, -58.2, -54.2, -50.25], PIER = 0.35;
const bays = PIERS.slice(1).map((u, i): Span => [PIERS[i]! + PIER, u - PIER]);
const squareRail = (y: number, spans: readonly Span[]): Fence[] => spans.map(([a, b]) => ({ points: [[a, FRONT + 0.14], [b, FRONT + 0.14]], y, height: 1.05, pitch: 0.16 }));
const SQUARE: Massing = {
  grid: SQ, baseH: 0, midtown: { kind: "stripLot", u: 0, w: 0 }, ...lot("way/558056296", SQ),
  volumes: [
    { u: [HALL, NORTH_END], w: [WALL, BACK], eave: ROOF, roof: "flat", roofColor: "membrane", facade: "brick_sac_plain", coping: true },
    { u: [SOUTH_END, HALL], w: [366, BACK], eave: ROOF, roof: "flat", roofColor: "membrane", facade: "brick_sac_plain", coping: true },
  ],
  slabs: [
    // arcade floor and gallery, piers from ground to roof, brick bands between them
    { ...box([HALL, NORTH_END], [FRONT, WALL], DECK - 0.72, 0.72, "libraryAggregate"), foundation: true },
    { ...box([SOUTH_END, HALL], [FRONT, 366], DECK - 0.72, 0.72, "libraryAggregate"), foundation: true },
    box([HALL - 1.6, NORTH_END], [FRONT, WALL], UP - 0.25, 0.25, "rowConcrete"),
    ...PIERS.map((u): Slab => ({ ...box([u - PIER, u + PIER], [FRONT, FRONT + 0.6], 0, ROOF, "sacBrick"), foundation: true })),
    { ...box([NORTH_END - 0.5, NORTH_END], [WALL - 0.5, WALL + 0.02], 0, ROOF, "sacBrick"), foundation: true },
    box([HALL, NORTH_END], [FRONT + 0.02, FRONT + 0.3], UP - 1.05, 1.05, "sacBrick"), box([HALL, NORTH_END], [FRONT + 0.02, FRONT + 0.3], ROOF - 0.75, 1.2, "sacBrick"),
    box([NORTH_END - 0.3, NORTH_END - 0.02], [FRONT, WALL], UP - 1.05, 1.05, "sacBrick"), box([NORTH_END - 0.3, NORTH_END - 0.02], [FRONT, WALL], ROOF - 0.75, 1.2, "sacBrick"),
    box([HALL, NORTH_END], [FRONT + 0.3, WALL], ROOF - 0.3, 0.3, "white"), box([HALL - 0.02, NORTH_END + 0.06], [FRONT - 0.06, WALL], ROOF + 0.45, 0.12, "limestone"),
    { ...box([-65.8, -62.6], [FRONT - 0.55, FRONT + 0.02], 0, 0.54, "libraryAggregate"), foundation: true }, // low step up from the lot at the open bay
    box([-69.6, -69.35], [362.75, 366], DECK, UP - 0.25 - DECK, "sacBrick"), // nothing but bank under the upper walk
    // stair hall: walls over the Subway roof, a south wall, the upper walk along the shops and the skylight
    box([SOUTH_END, HALL + 0.3], [FRONT, FRONT + 0.3], DECK, ROOF - DECK, "sacBrick"),
    { ...box([SOUTH_END - 0.1, SOUTH_END + 0.2], [FRONT, 366], 0, ROOF, "sacBrick"), foundation: true },
    box([HALL, HALL + 0.3], [FRONT, WALL], UP + 2.9, ROOF - UP - 2.9, "sacBrick"),
    box([-79.2, HALL - 1.6], [363, 366], UP - 0.25, 0.25, "rowConcrete"), box([-79.2, -76.1], [FRONT + 0.3, 363], UP - 0.25, 0.25, "rowConcrete"), box([HALL - 1.6, HALL], [WALL, 366], UP - 0.25, 0.25, "rowConcrete"),
    box([SOUTH_END, HALL], [FRONT, 366], ROOF - 0.05, 0.1, "towerGlassPale"),
    ...Array.from({ length: 7 }, (_, i): Slab => box([-79.3 + i * 2.1, -79.18 + i * 2.1], [FRONT, 366], ROOF, 0.14, "iron")),
    // roof plant
    ...([[-53, 366.4], [-57.6, 370], [-62, 366], [-72, 370.4]] as const).map(([u, w]) => box([u - 0.9, u + 0.9], [w - 0.7, w + 0.7], ROOF, 1, "towerConcrete")),
    // walled corner for the bins behind Starbucks
    { ...box([-112.6, -112.3], [359.5, 364], 0, 1.9, "sacBrick"), onGround: true }, { ...box([-112.3, -109.8], [359.5, 359.8], 0, 1.9, "sacBrick"), onGround: true }, { ...box([-112.3, -109.8], [363.7, 364], 0, 1.9, "sacBrick"), onGround: true },
    { ...box([-112, -110.4], [360.2, 361.6], 0, 1.35, "signGreen"), onGround: true }, { ...box([-112, -110.4], [362, 363.4], 0, 1.35, "signBlue"), onGround: true },
  ],
  // concrete from the lots to the curbs on 21st and Grand
  walks: [{ points: [[-108, 329], [-48.2, 329]], width: 3.6, tone: "sidewalk" }, { points: [[-48.8, 329], [-48.8, 350.5]], width: 2.8, tone: "sidewalk" }, { points: [[-48.8, 356.3], [-48.8, 377.4]], width: 2.8, tone: "sidewalk" }],
  stairs: [{ u: -76.1, w: 361.45, width: 2.3, y0: DECK, rise: UP - DECK, risers: 24, tread: 0.29, landing: 0.3, tone: "rowConcrete" }],
  // rails stop short of the south bay, the level way in from the lot; the gallery and the stair well are railed all round
  fences: [
    ...squareRail(DECK, bays.slice(1)), ...squareRail(UP, bays),
    { points: [[NORTH_END - 0.16, FRONT + 0.6], [NORTH_END - 0.16, WALL - 0.5]], y: DECK, height: 1.05, pitch: 0.16 }, { points: [[NORTH_END - 0.16, FRONT + 0.6], [NORTH_END - 0.16, WALL - 0.5]], y: UP, height: 1.05, pitch: 0.16 },
    { points: [[-76.1, 362.9], [HALL - 1.55, 362.9], [HALL - 1.55, FRONT + 0.35]], y: UP, height: 1.05, pitch: 0.16 },
  ],
  featureWindows: [
    // one bay each: Chipotle's window left of its door as in the photo, then shop glass, and the same rhythm upstairs
    ...[DECK, UP].flatMap((y) => [pane(-51.6, WALL, y + 0.2, 1.9, 2.4, WEST, 2), pane(-56.2, WALL, y + 0.2, 3, 2.4, WEST, 3)]),
    pane(-60.2, WALL, DECK + 0.2, 3, 2.4, WEST, 3), pane(-65.1, WALL, DECK + 0.2, 1.4, 2.4, WEST, 1), pane(-61, WALL, UP + 0.2, 1.6, 2.4, WEST, 2), pane(-64.2, WALL, UP + 0.2, 3, 2.4, WEST, 3),
    ...[364.6, 368.1, 371.6].flatMap((w) => [pane(NORTH_END, w, 0.95, 2.4, 2.2, NORTH, 2), pane(NORTH_END, w, UP + 0.6, 2.4, 1.8, NORTH, 2)]),
    ...[-53, -57, -61, -65, -71, -76].map((u) => pane(u, BACK, UP + 0.7, 1.8, 1.4, EAST, 2)),
  ],
  doors: [
    { name: "Chipotle", u: -53.45, w: WALL, y: DECK, width: 1.3, height: 2.4, ...WEST, glazed: true },
    { name: "Vanderbilt Square", u: -63.4, w: WALL, y: DECK, width: 1.3, height: 2.4, ...WEST, glazed: true },
    { name: "Sarabha's Creamery", u: -53.45, w: WALL, y: UP, width: 1.3, height: 2.4, ...WEST, glazed: true },
    { name: "PayMore Electronics", u: -59.35, w: WALL, y: UP, width: 1.3, height: 2.4, ...WEST, glazed: true },
    { name: "Vanderbilt Square", u: -69, w: BACK, y: 0.62, width: 1.1, height: 2.2, ...EAST, buttrick: "metal" },
  ],
  signs: [
    { u: -52.25, w: FRONT - 0.03, y0: UP - 1.0, width: 3.5, height: 0.95, ...WEST, text: "CHIPOTLE", bg: "#a81f16", fg: "#fff7ea", border: "#5d2a1c" },
    { u: NORTH_END + 0.04, w: 363.2, y0: UP - 1.0, width: 3.5, height: 0.95, ...NORTH, text: "CHIPOTLE", bg: "#a81f16", fg: "#fff7ea", border: "#5d2a1c" },
    { u: -53.45, w: WALL - 0.12, y0: UP + 1.45, width: 0.8, height: 0.35, ...WEST, text: "BACK SOON", bg: "#f7f3e8", fg: "#6d1f1c" },
    { u: -52.3, w: FRONT - 0.03, y0: ROOF - 0.6, width: 3.6, height: 0.85, ...WEST, text: "SARABHA'S CREAMERY", subtitle: "Shakes, chai, coffee", bg: "#6d1f1c", fg: "#ffe9c9" },
    { u: -60.2, w: FRONT - 0.03, y0: ROOF - 0.6, width: 3.2, height: 0.85, ...WEST, text: "PayMore", bg: "#1b1c1b", fg: "#6fd13c" },
    { u: -79.42, w: 338.4, y0: 9.1, width: 13.2, height: 3.9, ...NORTH, text: "YOUR AD HERE", subtitle: "Seriously, please call", bg: "#1d5fa8", fg: "#ffd84d", border: "#ffffff" },
    { u: -79.98, w: 338.4, y0: 9.1, width: 13.2, height: 3.9, ...SOUTH, text: "LATE FOR CLASS?", subtitle: "So is this billboard", bg: "#f2c230", fg: "#20242c", border: "#20242c" },
  ],
};

// ------------------------------------------------------------------------------------------------- 308 21st Avenue, empty in late 2026
const CORNER: Massing = {
  grid: 6.6, baseH: 0, midtown: { kind: "cornerStore", u: -38.8, w: 328.1 },
  volumes: [
    { u: [-38.7, -23.9], w: [328.2, 351.7], eave: 5.6, roof: "flat", roofColor: "membrane", facade: "corner_blue" },
    { u: [-34.8, -23.9], w: [351.7, 364.6], eave: 4.7, roof: "flat", roofColor: "membrane", facade: "corner_blue" },
    { u: [-34.8, -23.9], w: [364.6, 371.2], eave: 4.1, roof: "flat", roofColor: "membrane", facade: "corner_blue" },
  ],
  slabs: ([[-30, 333], [-27, 339], [-33, 344], [-28, 347]] as const).map(([u, w]) => box([u - 0.9, u + 0.9], [w - 0.8, w + 0.8], 5.6, 0.9, "towerConcrete")),
  walks: [{ points: [[-41, 326.8], [-22.4, 326.8]], width: 2.7, tone: "sidewalk" }, { points: [[-40.3, 326], [-40.3, 371.4]], width: 3, tone: "sidewalk" }],
  pavements: [{ points: [[-38.8, 351.9], [-38.8, 371], [-35, 371], [-35, 351.9]], tone: "patio" }], // swept strip where the east half came down
  doors: [
    { name: "308 21st Avenue (for lease)", u: -28.15, w: 327.98, y: 0.18, width: 1.5, height: 2.6, ...WEST, glazed: true },
    { name: "308 21st Avenue (for lease)", u: -38.92, w: 342.5, y: 0.66, width: 1.5, height: 2.6, ...SOUTH, glazed: true },
    { name: "308 21st Avenue (for lease)", u: -34.9, w: 358.5, y: 0.98, width: 1.2, height: 2.2, ...SOUTH, buttrick: "metal" },
  ],
  signs: [
    { u: -31.1, w: 327.98, y0: 5.1, width: 3.4, height: 1, ...WEST, text: "AVAILABLE", subtitle: "Corner restaurant space", bg: "#1f4fa0", fg: "#ffffff" },
    { u: -38.92, w: 340.8, y0: 5.1, width: 3, height: 0.95, ...SOUTH, text: "AVAILABLE", subtitle: "Bring your own tacos", bg: "#1f4fa0", fg: "#ffffff" },
  ],
};

// --------------------------------------------------------------------------------------------------------- Twenty & Grand Apartments
// Nine floors over a low garage level. The door is on the 20th Avenue side, under the white tower, at the end of the paved walk between
// the two gate towers; the east lot is 2.4 m above the alley.
const TG = 6.9, T0 = 2.42, FL = 3.13, TOP = T0 + 9 * FL, LAST = T0 + 8 * FL;
const flats = (u: Span, w: Span, wall: string, y0 = T0, eave = TOP, more: Partial<Volume> = {}): Volume =>
  ({ u, w, y0, eave, roof: "flat", roofColor: "membrane", floors: Math.round((eave - y0) / FL), facade: wall, bayWidth: 3.7, ...more });
const garage = (u: Span, w: Span): Volume => ({ u, w, y0: 0, eave: T0, roof: "flat", floors: 1, facade: "grand_plain" });
const prow = (u: number, w: number, side: 1 | -1, wall: string, y0 = T0): Volume =>
  ({ u: [u - 2, u + 2], w: side > 0 ? [w, w + 2] : [w - 2, w], outline: [[u - 2, w], [u, w + 2 * side], [u + 2, w]], y0, eave: TOP + 0.4, roof: "flat", roofColor: "membrane", floors: 9, facade: wall, bayWidth: 2.83 });
const SOUTHWING: [Span, Span] = [[-33, -23.4], [379.4, 402.1]], NORTHWING: [Span, Span] = [[8.3, 16.7], [379.6, 402.1]], MIDDLE: [Span, Span] = [[-23.4, 8.3], [382.6, 399.2]], TOWER: [Span, Span] = [[-13, -2], [396, 403.6]];
const TWENTY: Massing = {
  grid: TG, baseH: 0, midtown: { kind: "grandGate", u: 0, w: 0 }, groundPaint: lot("way/592153803", TG).groundPaint!,
  volumes: [
    ...[SOUTHWING, NORTHWING, MIDDLE, TOWER].map(([u, w]) => garage(u, w)),
    flats(...SOUTHWING, "grand_tan", T0, TOP, { coping: true }), flats(...NORTHWING, "grand_tan", T0, TOP, { coping: true }),
    flats(...MIDDLE, "grand_brown", T0, LAST), flats(...MIDDLE, "grand_tan", LAST, TOP, { coping: true }),
    flats(...TOWER, "grand_white", T0 + FL, TOP + 1.5, { floors: 8, bayWidth: 3.3, coping: true }), { u: TOWER[0], w: [396, 401.2], y0: T0, eave: T0 + FL, roof: "flat", facade: "grand_plain" },
    prow(-7.5, 403.6, 1, "grand_white", T0 + FL), prow(-25.4, 402.1, 1, "grand_tan"), prow(10.2, 402.1, 1, "grand_tan"),
    { u: [-9, -2.4], w: [391.6, 397.5], y0: TOP, eave: TOP + 4.4, roof: "flat", roofColor: "membrane", facade: "grand_plain" }, // lift room
  ],
  slabs: [
    // white lines over the first floor and under the top one, and the balcony stack of louvres on the Grand side
    ...[T0 + FL - 0.15, LAST - 0.1].flatMap((y) => [box([-23.4, 8.3], [382.45, 382.7], y, 0.24, "white"), box([-23.4, -13], [399.1, 399.35], y, 0.24, "white"), box([-2, 8.3], [399.1, 399.35], y, 0.24, "white")]),
    box([-33.12, -32.95], [390, 391.6], T0 + 1, TOP - T0 - 1.6, "grandBrown"),
    // entrance: open porch under the white tower, with a sign board across it
    box([-13, -12.4], [401.2, 403.6], T0, FL, "white"), box([-2.6, -2], [401.2, 403.6], T0, FL, "white"), box([-10.6, -10], [403, 405.8], T0, 2.65, "white"), box([-5, -4.4], [403, 405.8], T0, 2.65, "white"),
    box([-10.9, -4.1], [402.9, 406.1], T0 + 2.65, 1.15, "white"), box([-11.1, -3.9], [402.8, 406.3], T0 + 3.8, 0.16, "limestone"),
    { ...box([-12.4, -2.6], [401.2, 403.6], T0 - 0.5, 0.52, "paving"), foundation: true },
    { ...box([-10.6, -4.4], [403.6, 418.5], T0 - 0.4, 0.42, "paving"), foundation: true },
    // chillers on the roof
    ...([[-29, 384], [-29, 397], [-20, 386], [-14, 386], [-6, 386], [2, 386], [12, 384], [12, 397], [-18, 395], [4, 395]] as const).map(([u, w]) => box([u - 1.2, u + 1.2], [w - 0.7, w + 0.7], TOP, 0.9, "towerConcrete")),
  ],
  stairs: [{ u: -7.5, w: 418.4, width: 2.5, axis: "w", y0: 1.72, rise: T0 + 0.02 - 1.72, risers: 4, tread: 0.36, landing: 0.3, tone: "rowConcrete", rails: true }],
  walks: [{ points: [[-7.5, 419.6], [-7.5, 422.6]], width: 2.4, tone: "sidewalk" }],
  // iron fence along the residents' lot either side of the gate, green screen and hedge on Grand
  fences: [
    { points: [[-33.4, 413.4], [-12.6, 413.4]], height: 1.5, pitch: 0.17 }, { points: [[-1.4, 413.4], [9.6, 413.4]], height: 1.5, pitch: 0.17 },
    { points: [[-38.4, 379.6], [-38.4, 403.4]], height: 1.5, pitch: 0.17 },
  ],
  shrubs: [
    ...Array.from({ length: 12 }, (_, i) => ({ u: -37.5, w: 380.6 + i * 2, size: [0.8, 1.35, 0.8] as [number, number, number] })),
    ...[-11.8, -10.2, -4.8, -3.2].map((u) => ({ u, w: 419.6, size: [1.1, 0.8, 1.1] as [number, number, number] })), ...[-12.2, -2.8].map((u) => ({ u, w: 418, size: [1.2, 0.9, 1.2] as [number, number, number] })),
  ],
  doors: [
    { name: "Twenty & Grand Apartments", u: -7.5, w: 401.22, y: T0 + 0.02, width: 2.2, height: 2.4, ...EAST, glazed: true, storefront: "double" },
    { name: "Twenty & Grand Apartments", u: 4, w: 382.58, y: 0.9, width: 1.1, height: 2.1, ...WEST, buttrick: "metal" },
  ],
  signs: [
    { u: -7.5, w: 406.13, y0: T0 + 2.75, width: 5.6, height: 0.95, ...EAST, text: "twenty & GRAND", subtitle: "APARTMENTS", bg: "#efece5", fg: "#6b5a48" },
    { u: -28.4, w: 379.3, y0: TOP - 5.6, width: 6.4, height: 3.1, ...WEST, text: "twenty &\nGRAND", subtitle: "APARTMENTS", bg: "#4a3830", fg: "#fff6e4", fontScale: 0.95 },
    ...[-10.3, -3.3].map((u) => ({ u, w: 416.42, y0: T0 + 2.1, width: 1.7, height: 0.85, ...EAST, text: "twenty\n& GRAND", bg: "#efece5", fg: "#6b5a48" })),
  ],
};

// -------------------------------------------------------------------------------------------- The Upper Room and Discipleship Ministries
// Georgian brick with white trim round two courts. The gabled chapel faces Grand with a round columned porch. The ground climbs four
// meters from 20th, so the floors start at 4.2 m and the west end shows a basement storey.
const UR = 6.4, G0 = 4.15, URTOP = 15.6;
const wing = (u: Span, w: Span, eave = URTOP): Volume[] => [
  { u, w, y0: 0, eave: G0, roof: "flat", floors: 1, facade: "brick_mcn_plain" },
  { u, w, y0: G0, eave, roof: "flat", roofColor: "membrane", floors: 3, bayWidth: 3.4, facade: "brick_mcn", coping: true },
];
const cornice = (u: Span, w: Span): Slab => box([u[0] - 0.18, u[1] + 0.18], [w[0] - 0.18, w[1] + 0.18], 14.3, 0.4, "white");
const quoins = (u: number, w: number, du: 1 | -1, dw: 1 | -1): Slab[] => Array.from({ length: 9 }, (_, i): Slab => {
  const long = i % 2 ? 0.95 : 0.6, y = G0 + 0.2 + i * 1.12;
  return box(du > 0 ? [u - 0.06, u + long] : [u - long, u + 0.06], dw > 0 ? [w - 0.06, w + long] : [w - long, w + 0.06], y, 0.9, "white");
});
const WINGS: [Span, Span][] = [[[-25.7, 1.2], [443.7, 464.4]], [[-17.1, -2.2], [440.6, 443.8]], [[-23.9, -8.8], [464.3, 472.1]], [[-8.8, 1.2], [464.3, 490.5]], [[-24.2, 1.2], [490.4, 510.1]], [[-16.6, 1.2], [510, 522.2]], [[-16.6, 1.2], [533.8, 545.9]], [[-25.5, 1.2], [545.8, 557.7]]];
const CHAPEL_S = -32.4;
const UPPER: Massing = {
  grid: UR, baseH: 0, midtown: { kind: "chapelPorch", u: CHAPEL_S, w: 528 },
  volumes: [
    ...WINGS.flatMap(([u, w]) => wing(u, w)),
    { u: [CHAPEL_S, -7], w: [522.2, 533.8], y0: 0, eave: 13.6, roof: "gable", ridge: 4, ridgeAlong: "u", roofColor: "slate", facade: "brick_mcn_plain", gableTrim: 0.35 },
    { u: [-11, 1], w: [449, 468], y0: URTOP, eave: 19.6, roof: "flat", roofColor: "slate", facade: "brick_mcn_plain", coping: true }, { u: [-7, 1], w: [478, 490], y0: URTOP, eave: 19.2, roof: "flat", roofColor: "slate", facade: "brick_mcn_plain", coping: true },
  ],
  slabs: [
    ...WINGS.map(([u, w]) => cornice(u, w)), box([CHAPEL_S - 0.16, CHAPEL_S + 0.1], [522, 534], 13.2, 0.5, "white"), box([CHAPEL_S - 0.1, -24], [522.05, 522.3], 13.2, 0.4, "white"), box([CHAPEL_S - 0.1, -24], [533.7, 533.95], 13.2, 0.4, "white"),
    ...quoins(-25.7, 443.7, 1, 1), ...quoins(-25.7, 464.4, 1, -1), ...quoins(-24.2, 490.4, 1, 1), ...quoins(-24.2, 510.1, 1, -1), ...quoins(CHAPEL_S, 522.2, 1, 1), ...quoins(CHAPEL_S, 533.8, 1, -1), ...quoins(-25.5, 545.8, 1, 1), ...quoins(-25.5, 557.7, 1, -1),
    // white porch across the back of the court
    ...[474.6, 477.6, 480.6, 483.6, 486.6].map((w) => box([-10.9, -10.6], [w - 0.15, w + 0.15], G0 - 0.4, 3.1, "white")), box([-11.1, -8.7], [473.9, 487.3], G0 + 2.7, 0.45, "white"),
    { ...box([-11.2, -8.7], [473.6, 487.6], G0 - 0.5, 0.55, "limestone"), foundation: true },
  ],
  featureWindows: [
    { u: CHAPEL_S, w: 528, y: 9.4, width: 2.7, height: 4.6, ...SOUTH, arch: 1.35, roundHead: true, glazing: "colonial", columns: 2, trimTone: "white", trim: 0.28 },
    ...[-28.5].flatMap((u) => [{ u, w: 522.2, ...WEST }, { u, w: 533.8, ...EAST }]).map((q): FeatureWindow => ({ ...q, y: 6.2, width: 1.7, height: 5, arch: 0.85, roundHead: true, glazing: "colonial", trimTone: "white", trim: 0.2 })),
  ],
  doors: [
    { name: "The Upper Room Chapel", u: CHAPEL_S, w: 528, y: 4.56, width: 1.9, height: 2.7, ...SOUTH, paint: "cream", fanlight: true },
    { name: "Discipleship Ministries", u: -8.8, w: 482.1, y: G0 + 0.06, width: 1.9, height: 2.5, ...SOUTH, glazed: true, storefront: "ivory" },
    { name: "Discipleship Ministries", u: -23.9, w: 468.2, y: 3.9, width: 1.5, height: 2.5, ...SOUTH, paint: "cream" },
  ],
  signs: [{ u: -40.6, w: 519.6, y0: 4.9, width: 3, height: 1.05, ...SOUTH, text: "THE UPPER ROOM", subtitle: "Chapel and museum", bg: "#7a2f25", fg: "#f7ecd6", twoSided: true }],
  // brick walks of the garden: the court round the fountain and the apron at the chapel
  pavements: [
    { points: [[-22.4, 474.6], [-22.4, 486], [-11.2, 487.4], [-11.2, 473.8]], tone: "redBrick" }, { points: [[-37.6, 524.6], [-37.6, 531.4], [-32.5, 531.9], [-32.5, 524.1]], tone: "redBrick" },
    { points: [[-28, 483.6], [-28, 494.4], [-24.4, 494.4], [-24.4, 490.2], [-22.4, 489.8], [-22.4, 482]], tone: "redBrick" },
  ],
  walks: [{ points: [[-37, 528], [-42.8, 528.6]], width: 2.6, tone: "sidewalk" }, { points: [[-24, 468.2], [-26.3, 469.8], [-26.3, 484.4]], width: 1.9, tone: "sidewalk" }],
  shrubs: [
    ...Array.from({ length: 10 }, (_, i) => ({ u: -28.8 - Math.sin(i * 0.7) * 0.8, w: 466 + i * 1.7, size: [1.2, 0.7, 1.2] as [number, number, number] })),
    ...Array.from({ length: 7 }, (_, i) => ({ u: -30.4 - Math.sin(i) * 0.9, w: 494 + i * 1.8, size: [1.2, 0.7, 1.2] as [number, number, number] })),
    ...Array.from({ length: 4 }, (_, i) => ({ u: -36.2 + i * 1.2, w: 519.4 + (i % 2) * 0.7, size: [1.2, 0.8, 1.2] as [number, number, number] })), ...[536.4, 538.4, 540.4].map((w) => ({ u: -33.6, w, size: [1.3, 0.9, 1.3] as [number, number, number] })),
  ],
};

// ---------------------------------------------------------------------------------------- 19th & Grand, now a Vanderbilt office building
// Flat roofed brick offices round a yard. Only the roof plan is well seen (satellite 2026); the plain sash rows are an estimate.
const NG = 7;
const office = (u: Span, w: Span, eave: number, y0 = 0): Volume => ({ u, w, y0, eave, roof: "flat", roofColor: "membrane", floors: Math.max(1, Math.round((eave - y0) / 4)), bayWidth: 3.8, facade: "brick_mcn_pair", coping: true });
const NINETEENTH: Massing = {
  grid: NG, baseH: 0, groundPaint: lotPaint("way/558056300", NG), walks: [{ points: [[-96, 488.8], [-96, 485.8]], width: 2.4, tone: "sidewalk" }], pavements: [
    ...lotBeds("way/558056300", NG).map((points) => ({ points, tone: "mulch" as const })), { points: [[-86, 508.4], [-86, 519.5], [-76, 519.5], [-76, 508.4]], tone: "patio" as const }],
  volumes: [office([-89.4, -60.3], [489.6, 506.4], 12.6), office([-131, -99.7], [488.9, 506.3], 12.6), office([-101.6, -89.4], [489, 508.3], 13.6), office([-130.8, -113.4], [461.6, 489], 14.6)],
  slabs: ([[-70, 498], [-94, 498], [-110, 497], [-122, 476]] as const).map(([u, w]) => box([u - 1.6, u + 1.6], [w - 1.6, w + 1.6], 12.4, 2.6, "towerConcrete")),
  doors: [
    { name: "19th & Grand", u: -81, w: 506.4, y: 2.05, width: 1.9, height: 2.5, ...EAST, glazed: true, storefront: "double" },
    { name: "19th & Grand", u: -96, w: 488.9, y: 0.4, width: 1.9, height: 2.5, ...WEST, glazed: true, storefront: "double" },
  ],
  signs: [{ u: -60.24, w: 498, y0: 6.1, width: 6, height: 1, ...NORTH, text: "19TH & GRAND", subtitle: "Vanderbilt University", bg: "#1c1c1c", fg: "#cfae70" }],
  shrubs: [487.6, 490, 505, 507.4].map((w) => ({ u: -58.4, w, size: [1.4, 0.9, 1.4] as [number, number, number] })),
};

// -------------------------------------------------------------------------------- Helen's Hot Chicken, closed for now, on Scarritt Place
const HELENS: Massing = {
  grid: 6.6, baseH: 0, midtown: { kind: "helens", u: -191.1, w: 372.4 },
  volumes: [
    { u: [-191, -183.2], w: [365.4, 379.6], eave: 5, roof: "gable", ridge: 1.9, ridgeAlong: "w", roofColor: "slate", solidWall: "stone", gableTone: "white" },
    { u: [-183.2, -174.6], w: [364, 377.8], eave: 4.6, roof: "hip", ridge: 1.7, ridgeAlong: "w", roofColor: "slate", solidWall: "stone" },
  ],
  featureWindows: [pane(-191, 370.4, 1.95, 2.4, 1.5, SOUTH, 2), pane(-191, 377.6, 1.95, 1.6, 1.5, SOUTH, 1)],
  doors: [{ name: "Helen's Hot Chicken (temporarily closed)", u: -191.05, w: 374.3, y: 1.22, width: 1.2, height: 2.2, ...SOUTH, glazed: true, storefront: true }],
  signs: [
    { u: -191.45, w: 371.2, y0: 4.6, width: 1.35, height: 1.15, ...SOUTH, text: "HELEN'S\nHOT\nCHICKEN", bg: "#b3121a", fg: "#fff4d8" },
    { u: -191.2, w: 370.4, y0: 2.5, width: 1.2, height: 0.45, ...SOUTH, text: "BACK SOON", bg: "#f7f3e8", fg: "#b3121a" },
  ],
};

// ------------------------------------------------------------------------------------------- Giovanni Ristorante, 909 20th Avenue South
// Only its place on the block is known (Maps pin and footprint, December 2026): plain walls, with the restaurant's awning, sign and door.
const GIOVANNI_PLAN: [number, number][] = [[21.4, 400.2], [44.3, 400.2], [44.3, 399.1], [49.5, 399.1], [49.5, 393], [60.4, 393], [60.4, 399], [68.7, 399], [74, 405], [76.9, 408.5], [88.6, 422], [50.1, 422], [50.1, 414.8], [41.6, 414.8], [41.6, 412.4], [29.2, 412.4], [29.2, 416.2], [21.4, 416.2]];
const GIOVANNI: Massing = {
  grid: 6.6, baseH: 0,
  volumes: [{ u: [21.4, 88.6], w: [393, 422], outline: GIOVANNI_PLAN, eave: 12.8, roof: "flat", roofColor: "membrane", floors: 3, bayWidth: 4, facade: "var_office_grey", coping: true }],
  slabs: [box([64.6, 75.4], [422, 423.3], 3.75, 0.35, "wesleyAwning")],
  featureWindows: [pane(66.6, 422, 1.5, 2.6, 1.9, EAST, 2), pane(73.4, 422, 1.5, 2.6, 1.9, EAST, 2)],
  doors: [{ name: "Giovanni Ristorante", u: 70, w: 422.04, y: 1.06, width: 1.6, height: 2.5, ...EAST, glazed: true }],
  signs: [{ u: 70, w: 423.34, y0: 3.7, width: 6, height: 0.75, ...EAST, text: "GIOVANNI RISTORANTE", bg: "#1f2a24", fg: "#f2e6c4" }],
};

export const TWENTY_GRAND: Record<string, Override> = {
  "way/558056296": override("vanderbilt-square", "brick_sac_plain", 2, SQUARE),
  "way/558056307": override("grand-corner-store", "corner_blue", 1, CORNER),
  "way/592153803": override("twenty-and-grand", "grand_tan", 9, TWENTY, { floorHeight: FL, parapet: true }),
  "way/766475989": override("upper-room", "brick_mcn", 3, UPPER, { family: "F11", floorHeight: 3.8 }),
  "way/558056300": override("nineteenth-and-grand", "brick_mcn_pair", 3, NINETEENTH, { confidence: "low", needsPhoto: true }),
  "way/837306822": override("giovanni-ristorante", "var_office_grey", 3, GIOVANNI, { confidence: "low", needsPhoto: true }),
  "way/558056299": override("helens-hot-chicken", "brick_mcn_plain", 1, HELENS),
};
