import type { FittedSign, Massing, Override, Slab } from "../buildingSpecs";
import { lotBeds, lotPaint } from "../midtownCorner";

// Keyed by OSM id. Type imports only from buildingSpecs, a value import would be a cycle.
// 21st Ave S strip across from campus (data/reference/midtown-strip). In every grid +u runs NNE along 21st Ave and +w runs ESE,
// so the street fronts face -w. Heights from public/world/lidar-massing.json; facade detail from the Feb 2025 Street View shots.
// Store names were added Dec 2026 from the storefront photos in docs/twenty-grand.md (plain lettering, no logos).
const west = { axis: "w", flip: true } as const, north = { axis: "u" } as const, south = { axis: "u", flip: true } as const;
const letters = (sign: Omit<FittedSign, "y0"> & { y0: number }): FittedSign => sign;

const box = (u: [number, number], w: [number, number], y0: number, h: number, tone: Slab["tone"]): Slab => ({ u, w, y0, h, tone });
// Glass pane or plain band on a -w (street) face at w, or on a +-u face at u.
const westPane = (w: number, u: [number, number], y0: number, h: number, tone: Slab["tone"] = "glass"): Slab => box(u, [w - 0.1, w + 0.05], y0, h, tone);
const uPane = (u: number, w: [number, number], y0: number, h: number, tone: Slab["tone"] = "glass"): Slab => box([u - 0.05, u + 0.05], w, y0, h, tone);
// Square post from the ground.
const post = (u: number, w: number, h: number): Slab => box([u - 0.12, u + 0.12], [w - 0.12, w + 0.12], 0, h, "iron");

// San Antonio Taco Co. (way/558056297): white sided house, gable end to the street, raised wood deck in front and north of the
// neighbouring ice cream shop with tall timber posts and a top beam, stair down to the sidewalk (sv-03, sv-04). Lidar: eave 5.6,
// ridge +2.4 along w. Base is the lowest footprint corner (east, terrain -9.74); the sidewalk at the stair foot is about 1.8 m higher.
const TACO_DECK = 2.8; // sidewalk +1.8, plus about 1 m of deck from sv-04b
const TACO_RAIL = TACO_DECK + 0.95, TACO_BEAM = TACO_DECK + 2.7;
const tacoPost = (u: number, w: number): Slab => box([u - 0.08, u + 0.08], [w - 0.08, w + 0.08], TACO_DECK, 2.85, "stripDeck");
const TACO: Massing = {
  grid: 6.6, baseH: 0,
  volumes: [{ u: [-190.5, -176.4], w: [345, 359.6], eave: 5.6, roof: "gable", ridge: 2.4, ridgeAlong: "w", roofColor: "slate", solidWall: "white", gableTone: "white", gableRake: true, floors: 1 }],
  slabs: [
    { u: [-184.7, -174.5], w: [336, 345], y0: 0, h: TACO_DECK, tone: "stripDeck", foundation: true },
    { u: [-190.5, -184.7], w: [339.9, 345], y0: 0, h: TACO_DECK, tone: "stripDeck", foundation: true },
    // open rail (top rail on posts) on the deck edges, gap for the sidewalk stair, tall posts and a beam over the deck
    box([-184.7, -184.2], [336, 336.1], TACO_RAIL, 0.1, "stripDeck"),
    box([-181.8, -174.5], [336, 336.1], TACO_RAIL, 0.1, "stripDeck"),
    box([-174.6, -174.5], [336, 345], TACO_RAIL, 0.1, "stripDeck"),
    ...([[-184.5, 336.1], [-181.7, 336.1], [-179, 336.1], [-176.5, 336.1], [-174.6, 336.1], [-174.6, 338.6], [-174.6, 341.1], [-174.6, 343.6]] as [number, number][]).map(([u, w]) => tacoPost(u, w)),
    box([-184.6, -174.5], [336, 336.2], TACO_BEAM, 0.15, "stripDeck"),
    box([-174.7, -174.5], [336, 345], TACO_BEAM, 0.15, "stripDeck"),
    westPane(345, [-189.3, -187.9], TACO_DECK + 1.2, 1.4),
    westPane(345, [-178.9, -177.5], TACO_DECK + 1.2, 1.4),
    westPane(345, [-185.4, -181.4], 5.9, 0.8, "iron"), // plain sign board in the gable
    { u: [-184.2, -181.8], w: [331.4, 334.6], h: 0.15, tone: "patio" }, // concrete pad from the stair foot to the sidewalk
  ],
  stairs: [{ u: -183, w: 336, width: 2.4, axis: "w", flip: true, y0: 1.95, rise: TACO_DECK - 1.95, tone: "stripDeck" }], // foot on the sidewalk, terrain about base +2.0 there
  signs: [
    letters({ u: -183.4, w: 344.82, y0: 5.35, width: 4.6, height: 1.35, ...west, text: "SAN ANTONIO\nTACO CO.", bg: "#23110f", fg: "#ff4a36", border: "#38c98d" }),
    letters({ u: -190.56, w: 352, y0: 3.4, width: 4.4, height: 0.9, ...south, text: "SAN ANTONIO TACO CO.", bg: "#23110f", fg: "#ff4a36" }),
  ],
  patioTables: ([[-178.2, 338.4], [-178.2, 341.6]] as const).map(([u, w]) => ({ u, w, y: TACO_DECK, tone: "cupRed" as const, square: true as const })), // red deck chairs and tables (July 2026 photo)
  doors: [{ name: "San Antonio Taco Co.", u: -183.4, w: 345, y: TACO_DECK, width: 1.2, height: 2.2, axis: "w", flip: true, glazed: true }],
};

// Ben & Jerry's (way/558056298): one storey painted box on the corner, sky blue above a green base band with a stepped wavy top,
// dark roof cornice, three street windows and a corner door with a darker blue awning (sv-03). Lidar eave 5.1.
const BJ_U: [number, number] = [-193.3, -184.7], BJ_W: [number, number] = [332.3, 339.8];
const bjWaveWest = (u: [number, number], h: number): Slab => box(u, [BJ_W[0] - 0.08, BJ_W[0] + 0.1], 1.5, h, "stripGreen");
const bjWaveSouth = (w: [number, number], h: number): Slab => box([BJ_U[0] - 0.08, BJ_U[0] + 0.1], w, 1.5, h, "stripGreen");
const BJ: Massing = {
  grid: 6.6, baseH: 0,
  volumes: [{ u: BJ_U, w: BJ_W, eave: 5.0, roof: "flat", roofColor: "slate", solidWall: "white", floors: 1 }],
  slabs: [
    { u: [BJ_U[0] - 0.05, BJ_U[1] + 0.05], w: [BJ_W[0] - 0.05, BJ_W[1] + 0.05], y0: 0, h: 1.5, tone: "stripGreen", foundation: true },
    box([BJ_U[0] - 0.05, BJ_U[1] + 0.05], [BJ_W[0] - 0.05, BJ_W[1] + 0.05], 1.5, 3.5, "stripBlue"),
    box([BJ_U[0] - 0.15, BJ_U[1] + 0.15], [BJ_W[0] - 0.15, BJ_W[1] + 0.15], 5.0, 0.4, "slate"),
    // wavy top of the green band, stepped between 1.1 and 1.8 m
    bjWaveWest([-185.6, -184.7], 0.3), bjWaveWest([-189.6, -188.4], 0.2), bjWaveWest([-193.3, -191.6], 0.3),
    bjWaveSouth([332.3, 333.6], 0.25), bjWaveSouth([336, 337.4], 0.3), bjWaveSouth([338.6, 339.8], 0.15),
    ...([[-186.2, -185.1, 1.0, 1.6], [-187.5, -186.4, 1.0, 1.6], [-190.8, -189.6, 0.9, 1.8]] as [number, number, number, number][]).flatMap(([u0, u1, y0, h]) => [
      westPane(332.2, [u0, u1], y0, h), box([u0 - 0.1, u1 + 0.1], [332.12, 332.25], y0 - 0.1, h + 0.2, "white")]), // white frames
    westPane(332.15, [-191.2, -185.9], 3.5, 0.8, "door"), // plain sign board
    box([-193.2, -191.7], [331.3, 332.25], 2.5, 0.4, "stripAwning"), // door awning, darker blue
    uPane(-193.4, [334, 335.6], 1.0, 1.6),
    uPane(-193.4, [336.6, 338.2], 1.0, 1.6),
  ],
  signs: [
    letters({ u: -188.5, w: 332.08, y0: 3.45, width: 5, height: 0.85, ...west, text: "BEN & JERRY'S", bg: "#1c3f77", fg: "#ffffff" }),
    letters({ u: -193.42, w: 336, y0: 3.3, width: 4.8, height: 0.85, ...south, text: "BEN & JERRY'S", bg: "#1c3f77", fg: "#ffffff" }),
  ],
  doors: [{ u: -192.4, w: 332.2, y: 0, width: 1.0, height: 2.2, axis: "w", flip: true, glazed: true }],
};

// Panera (way/558056293): long tan stucco box along w with a dark flat roof, a taller sign tower on the street corner, brown
// awnings on the street, south and north faces, and a low glazed patio room under a tan canopy at the south west corner (sv-01, sv-06, ge-02). Plain stone walls
// with glass slabs read closer to the photos than any window tile.
// Lidar: main body eave 5.5, canopy 3.4. Tower height is an estimate from sv-01 (about 1.5 m over the main parapet).
const PANERA_AWNINGS: [number, number][] = [[341, 344.5], [345.5, 349], [350, 353.5], [354.5, 358], [359, 362.5]];
const roofUnit = (u: number, w: number, y0: number): Slab => box([u - 0.75, u + 0.75], [w - 0.75, w + 0.75], y0, 0.8, "towerConcrete");
// Low iron rail: posts every 2 m with top and bottom rails, along u (at w) or along w (at u).
const railU = (w: number, [u0, u1]: [number, number]): Slab[] => [box([u0, u1], [w - 0.04, w + 0.04], 1.0, 0.1, "iron"), box([u0, u1], [w - 0.04, w + 0.04], 0.15, 0.08, "iron"),
  ...Array.from({ length: Math.floor((u1 - u0) / 2) + 1 }, (_, i) => box([u0 + 2 * i - 0.04, u0 + 2 * i + 0.04], [w - 0.04, w + 0.04], 0, 1.1, "iron"))];
const railW = (u: number, [w0, w1]: [number, number]): Slab[] => [box([u - 0.04, u + 0.04], [w0, w1], 1.0, 0.1, "iron"), box([u - 0.04, u + 0.04], [w0, w1], 0.15, 0.08, "iron"),
  ...Array.from({ length: Math.floor((w1 - w0) / 2) + 1 }, (_, i) => box([u - 0.04, u + 0.04], [w0 + 2 * i - 0.04, w0 + 2 * i + 0.04], 0, 1.1, "iron"))];
const PANERA: Massing = {
  grid: 6.6,
  volumes: [
    { u: [-140.2, -126.3], w: [331, 363.9], eave: 5.5, roof: "flat", roofColor: "stripRoof", coping: true, solidWall: "stone", floors: 1 },
    { u: [-140.2, -126.3], w: [331, 338], eave: 7.0, roof: "flat", roofColor: "stripRoof", coping: true, solidWall: "stone", floors: 1 }, // one parapet across the street face (sv-01)
    { u: [-146.9, -140.2], w: [331.3, 339.6], eave: 3.1, roof: "flat", roofColor: "stripRoof", solidWall: "stone", floors: 1 }, // glazed patio room
  ],
  slabs: [
    box([-149.5, -140.2], [330.9, 340], 3.1, 0.35, "paving"), // tan canopy, runs past the patio room toward the lot (sv-01 width ratio)
    post(-149.3, 331.2, 3.1), post(-149.3, 339.7, 3.1), post(-146.6, 331.2, 3.1), post(-146.6, 339.7, 3.1), post(-143.5, 331.2, 3.1), post(-143.5, 339.7, 3.1),
    westPane(331.3, [-146.3, -143.8], 0.3, 2.5), westPane(331.3, [-143.2, -140.6], 0.3, 2.5),
    uPane(-146.9, [331.6, 335.3], 0.3, 2.5), uPane(-146.9, [335.9, 339.4], 0.3, 2.5),
    // thin mullions on the patio room glass
    ...[-145.05, -141.9].map((u) => box([u - 0.04, u + 0.04], [331.17, 331.3], 0.3, 2.5, "iron")),
    ...[333.45, 337.65].map((w) => box([-146.98, -146.9], [w - 0.04, w + 0.04], 0.3, 2.5, "iron")),
    westPane(331, [-139.3, -137.0], 0.4, 2.0), westPane(331, [-134.6, -132.4], 0.4, 2.0), // street windows beside the door
    westPane(331, [-130.6, -127.4], 0.4, 2.0),
    box([-139.8, -128.1], [330.0, 331], 2.5, 1.3, "door"), // street awning, inset at the north end (sv-01)
    westPane(331, [-139.2, -132.5], 5.6, 1.0, "white"), // plain sign band
    // pale coping strips round the front parapet, dark roof inside (ge-02)
    box([-140.35, -126.15], [330.85, 331.15], 7.0, 0.25, "limestone"), box([-140.35, -126.15], [337.85, 338.15], 7.0, 0.25, "limestone"),
    box([-140.35, -140.05], [330.85, 338.15], 7.0, 0.25, "limestone"), box([-126.45, -126.15], [330.85, 338.15], 7.0, 0.25, "limestone"),
    // fenced seating south of the patio room toward the lot, one square green umbrella at its south west end (sv-06, ge-02)
    ...railU(331.2, [-153, -149.5]), ...railW(-153, [331.2, 340]), ...railU(340, [-153, -149.5]),
    post(-151.5, 333, 2.4), box([-153, -150], [331.5, 334.5], 2.4, 0.15, "umbrellaGreen"),
    ...PANERA_AWNINGS.map((w) => box([-141.2, -140.2], w, 2.8, 0.45, "door")),
    ...PANERA_AWNINGS.map((w) => uPane(-140.2, [w[0] + 0.3, w[1] - 0.3], 0.5, 2.2)),
    ...[...PANERA_AWNINGS, [339, 340.5] as [number, number]].flatMap((w) => [
      box([-126.3, -125.3], w, 2.8, 0.45, "door"), uPane(-126.3, [w[0] + 0.3, w[1] - 0.3], 0.5, 2.2)]),
    ...([[-137, 342], [-137, 348], [-137, 355], [-130, 344], [-130, 351], [-130, 358]] as [number, number][]).map(([u, w]) => roofUnit(u, w, 5.5)),
  ],
  signs: [
    letters({ u: -135.8, w: 330.88, y0: 5.55, width: 6.8, height: 1.1, ...west, text: "PANERA BREAD", bg: "#57503f", fg: "#f7f3e6" }),
    letters({ u: -135.8, w: 330.88, y0: 4.55, width: 3, height: 0.6, ...west, text: "DRIVE THRU", bg: "#57503f", fg: "#f7f3e6" }),
    letters({ u: -140.42, w: 334.5, y0: 5.55, width: 6, height: 1.05, ...south, text: "PANERA BREAD", bg: "#57503f", fg: "#f7f3e6" }),
  ],
  groundPaint: lotPaint("way/558056293", 6.6), pavements: lotBeds("way/558056293", 6.6).map((points) => ({ points, tone: "mulch" as const })),
  doors: [{ u: -135.8, w: 331, y: 0.42, width: 1.8, height: 2.6, axis: "w", flip: true, glazed: true, storefront: true }],
};

// Starbucks (way/558056294): white stucco box with big dark windows, black flat awnings, plain sign band on the south face
// over the drive, and a fenced patio with green umbrellas between the street face and the sidewalk, wood fence with one iron
// rail section (sv-02, sv-05). Lidar eave 4.9. The Google 3D mesh shows teal walls and orange awnings; the Feb 2025 Street View is used.
const SBX_PATIO: [number, number] = [331.2, 335.6];
const STARBUCKS: Massing = {
  grid: 6.9,
  volumes: [{ u: [-111.6, -96.6], w: [335.7, 356.6], eave: 4.9, roof: "flat", roofColor: "membrane", coping: true, solidWall: "white", floors: 1 }],
  slabs: [
    ...([[-110.6, -108.2], [-107.4, -105.0], [-102.0, -99.6], [-98.8, -97.6]] as [number, number][]).map((u) => westPane(335.7, u, 0.4, 2.4)),
    ...([[-110.8, -104.8], [-102.2, -97.4]] as [number, number][]).map((u) => box(u, [334.9, 335.7], 2.8, 0.6, "iron")),
    ...([[337, 339.4], [340.2, 342.6], [343.4, 345.8]] as [number, number][]).map((w) => uPane(-96.6, w, 0.4, 2.4)),
    box([-96.6, -95.8], [336.6, 346.4], 2.8, 0.6, "iron"),
    uPane(-111.6, [337, 339.4], 0.4, 2.4),
    box([-112.4, -111.6], [336.6, 339.8], 2.8, 0.6, "iron"),
    uPane(-111.65, [340.5, 348.5], 3.6, 0.9, "white"), // plain sign band
    { u: [-109, -97], w: SBX_PATIO, h: 0.12, tone: "patio" },
    box([-109, -104.2], [331.2, 331.3], 0, 1.1, "door"),
    box([-102.8, -97], [331.2, 331.3], 0, 1.1, "door"),
    ...railW(-97.05, SBX_PATIO), // iron rail section on the north side
    ...railU(331.0, [-109, -104.2]), ...railU(331.0, [-102.8, -97]), // black rail along the street frontage in front of the wood (sv-05)
    box([-109.1, -109], SBX_PATIO, 0, 1.1, "door"),
    ...([[-104, 340], [-104, 348], [-101, 353]] as [number, number][]).map(([u, w]) => roofUnit(u, w, 4.9)),
  ],
  signs: [
    letters({ u: -104, w: 335.6, y0: 3.6, width: 7.6, height: 0.85, ...west, text: "STARBUCKS COFFEE", bg: "#ece8dd", fg: "#0b5c3c" }),
    letters({ u: -96.5, w: 341.5, y0: 3.6, width: 7.6, height: 0.85, ...north, text: "STARBUCKS COFFEE", bg: "#ece8dd", fg: "#0b5c3c" }),
    letters({ u: -111.75, w: 344.5, y0: 3.62, width: 7.6, height: 0.85, ...south, text: "STARBUCKS COFFEE", bg: "#ece8dd", fg: "#0b5c3c" }),
  ],
  doors: [{ u: -103.5, w: 335.7, y: 0.42, width: 1.8, height: 2.6, axis: "w", flip: true, glazed: true, storefront: true }],
  umbrellas: [{ u: -107.8, w: 333.4 }, { u: -105.6, w: 333.4 }, { u: -100.4, w: 333.4 }, { u: -98.2, w: 333.4 }],
  umbrellaY: 0.12, umbrellaTone: "umbrellaGreen",
};

// Subway and Dunkin' (way/558056295): one storey of orange brick under a tall plain parapet, in front of the two storey block of
// Vanderbilt Square (shared/offcampus/twenty-grand.ts). Subway has the north half with its door at the corner, Dunkin' the south half
// with its door on the left of the glass (2022 photos, Dec 2025 panorama). Lidar eave 4.6.
const FACE = 346.2;
const shopGlass = (u: [number, number], y0: number, h: number): Slab[] => [
  westPane(FACE, u, y0, h), ...Array.from({ length: Math.max(1, Math.round((u[1] - u[0]) / 1.4)) + 1 }, (_, i, all = Math.max(1, Math.round((u[1] - u[0]) / 1.4))) => u[0] + ((u[1] - u[0]) * i) / all)
    .map((at) => box([at - 0.05, at + 0.05], [FACE - 0.14, FACE], y0, h, "iron")), box([u[0] - 0.05, u[1] + 0.05], [FACE - 0.14, FACE], y0 + h, 0.1, "iron")];
const SUBWAY: Massing = {
  grid: 7.4, baseH: 0,
  volumes: [{ u: [-79.5, -66.6], w: [FACE, 359.5], eave: 4.6, roof: "flat", roofColor: "membrane", facade: "brick_sac_plain", coping: true }],
  slabs: [
    ...shopGlass([-72.4, -69.6], 1, 1.8), ...shopGlass([-79, -76.4], 0.75, 2.05),
    box([-79.6, -66.5], [FACE - 0.08, FACE], 4.35, 0.12, "sacBrick"),
    { u: [-79.6, -66.4], w: [344.8, FACE], h: 0.16, tone: "patio" }, // aggregate walk along the shop fronts
    roofUnit(-70, 352, 4.6), roofUnit(-75, 354, 4.6), roofUnit(-72.5, 357, 4.6),
  ],
  doors: [
    { name: "Subway", u: -68, w: FACE, y: 0.17, width: 1.3, height: 2.4, axis: "w", flip: true, glazed: true, storefront: true },
    { name: "Dunkin'", u: -75.2, w: FACE, y: 0.2, width: 1.2, height: 2.4, axis: "w", flip: true, glazed: true, storefront: true },
  ],
  signs: [
    letters({ u: -69.7, w: FACE - 0.1, y0: 3.15, width: 4.6, height: 1, ...west, text: "SUBWAY", bg: "#1d6b3a", fg: "#ffd21f" }),
    letters({ u: -76.6, w: FACE - 0.1, y0: 3.15, width: 4.2, height: 1, ...west, text: "DUNKIN'", bg: "#f6f1e6", fg: "#ef6a20", border: "#d6417f" }),
  ],
};

const shop = (massing: Massing, levels = 1): Override =>
  ({ family: "F9", recipe: "midtown-strip", levels, floorHeight: 4, roof: "flat", parts: [], confidence: "medium", needsPhoto: false, massing });

export const MIDTOWN_STRIP: Record<string, Override> = {
  "way/558056297": { ...shop(TACO), roof: "gable" },
  "way/558056298": shop(BJ),
  "way/558056293": shop(PANERA),
  "way/558056294": shop(STARBUCKS),
  "way/558056295": shop(SUBWAY),
};
