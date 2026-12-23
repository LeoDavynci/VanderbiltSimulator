// Monroe Carell Jr. Children's Hospital: three curved wings with a helipad between them, a round glass lobby under a blue canopy, and the
// outpatient tower beside it. Plan and roof levels: 0.5 m USGS roof heights, in the 6.6 degree grid. Skins: Google Earth 3D, October 2025.
import type { Massing, Slab, WallBand } from "./buildingSpecs";
import { arc, box, planVolume, type Plan } from "./wallBands";

const SPLIT = 33, ROOF = 61.3;
/** Outside of the three wings, clockwise from the northwest corner. */
export const CHILDRENS_WINGS: Plan = [
  [-940, 121.5], [-934, 121.5], [-934, 133], [-933.5, 150], [-935, 157], [-938, 163], [-942, 169.5], // north wing
  [-934, 177.5], [-931.5, 183], [-935, 189], [-943, 197.3], [-951, 198.8], [-956, 196.5], [-958.5, 189], // helipad wing
  [-963.5, 193], [-970, 195.5], [-980, 196], [-1008, 197.5], [-1008, 171], [-983.5, 170], // southeast wing
  [-997.5, 155], [-996, 148], [-993, 139], [-989, 132], [-984.5, 134], [-981, 136.5], [-974, 133.5], [-969, 137], [-960, 147], [-960, 121.5], // southwest wing and court
];
const LOBBY = [-984, 146] as const, LOBBY_R = 21.4;
const lobby = arc(LOBBY[0], LOBBY[1], LOBBY_R, 90, 270, 9);
const canopy: Plan = [...arc(LOBBY[0], LOBBY[1], 27, 105, 255, 10), ...arc(LOBBY[0], LOBBY[1], LOBBY_R - 0.4, 255, 105, 10)];
const FACET = LOBBY_R * Math.cos(Math.PI / 18);

const PAD = [-949, 178] as const;
const pad = (du: number, dw: number, lift: number, h: number, tone: Slab["tone"]): Slab =>
  ({ u: [PAD[0] - du, PAD[0] + du], w: [PAD[1] - dw, PAD[1] + dw], turn: 45, y0: 64.3 + lift, h, tone });
const duct = (u: [number, number], w: [number, number], y0 = ROOF): Slab => ({ u, w, y0, h: 1.8, tone: "ingramMetal" });

const run = (from: number, to: number): Plan => CHILDRENS_WINGS.slice(from, to + 1);
const upper = [34.5, 38.8, 43.1, 47.4, 51.7, 56], lower = [22, 26.2, 30.1];
const straight = (path: Plan): WallBand[] => [
  { path, y: upper, h: 2.1, glass: "blue", frame: "cream", pitch: 1.5, bays: { width: 3, every: 4.6 }, plain: true },
  { path, y: lower, h: 1.5, glass: "dark", frame: "cream", pitch: 9, bays: { width: 1.5, every: 3.4 }, plain: true },
];
const curved = (path: Plan): WallBand[] => [
  { path, y: upper, h: 2.5, glass: "dark", frame: "silver", pitch: 1.6, panels: 5, accents: true, plain: true },
  { path, y: lower, h: 1.7, glass: "dark", frame: "silver", pitch: 9, plain: true },
];

/** Enclosed bridge over Pierce Avenue, on the line and at the height the survey and OpenStreetMap give. */
export const PIERCE_BRIDGE = { w: 139.2, half: 2.7, from: -931, to: -889, low: 7, top: 11 } as const;
const P = PIERCE_BRIDGE;
/** Where the bridge lands: a brick lift lobby on legs between Preston and the clinic, open below for the sidewalk. */
export const BRIDGE_LANDING = { u: [P.to - 0.2, P.to + 6.5] as [number, number], w: [131, 149.6] as [number, number], low: 5.2, top: 11.4 } as const;

export const CHILDRENS_HOSPITAL: Massing = {
  grid: 6.6, baseH: 0, medicalDrive: "pierce",
  volumes: [
    planVolume(CHILDRENS_WINGS, SPLIT, { solidWall: "medCream" }),
    planVolume(CHILDRENS_WINGS, ROOF, { solidWall: "medTan", y0: SPLIT }),
    // Pale corner shafts, a storey above the roof.
    planVolume([[-940, 119], [-934, 119], [-928.5, 124], [-928.5, 133], [-940, 133]], 65.1, { solidWall: "medCream" }),
    box([-1009, -996.5], [193.5, 200.2], 65.1, { solidWall: "medCream" }),
    // Lift and plant rooms, and the frame that carries the helipad.
    planVolume([[-951, 155], [-951, 163], [-962, 173], [-974, 170], [-974, 153], [-958, 152]], 65.6, { y0: ROOF, solidWall: "white" }),
    box([-969.5, -961], [152.5, 160.5], 70.3, { y0: 65.6, solidWall: "white" }),
    { ...box([-993, -978], [137.5, 152.5], 64.9, { y0: ROOF, solidWall: "medSilver" }), turn: 45 },
    { ...box([PAD[0] - 8, PAD[0] + 8], [PAD[1] - 8, PAD[1] + 8], 64.3, { y0: ROOF, solidWall: "medPlant" }), turn: 45 },
    // Base along Pierce Avenue and Medical Center Drive, the terrace court on the south, and the round lobby.
    box([-1000, -930.5], [139, 199.3], 20.1, { solidWall: "medCream" }),
    planVolume([[-983, 156], [-983, 171], [-1008, 171], [-1008, 164], [-999, 155]], 20.1, { solidWall: "medCream" }),
    planVolume([...lobby, [LOBBY[0], LOBBY[1] - LOBBY_R]], 24.3, { solidWall: "medCream" }),
    planVolume(canopy, 7.2, { y0: 6.7, solidWall: "medSilver", roofColor: "slateBlue" }),
    // Lower northwest block.
    box([-957, -930.5], [97, 121.5], 37.1, { solidWall: "medPlant" }),
    box([-957, -941], [108, 121.5], 40.9, { y0: 37.1, solidWall: "medSilver" }),
    { ...box(BRIDGE_LANDING.u, BRIDGE_LANDING.w, BRIDGE_LANDING.top, { y0: BRIDGE_LANDING.low, facade: "brick_mcn_plain", roofColor: "mcguginRust" }) },
  ],
  slabs: [
    pad(10.2, 10.2, 0, 0.5, "medSilver"), pad(9.6, 9.6, 0.5, 0.05, "white"), pad(8.9, 8.9, 0.56, 0.05, "helipad"),
    pad(5.6, 1.9, 0.62, 0.05, "white"), pad(1.9, 5.6, 0.63, 0.05, "white"), pad(0.45, 1.3, 0.7, 0.05, "helipad"),
    ...[126, 134, 142].flatMap((w) => [duct([-957, -937], [w, w + 1.6]), duct([-942, -939], [w - 1, w + 4])]),
    ...[176, 183, 190].flatMap((w) => [duct([-1004, -984], [w, w + 1.6]), duct([-990, -987], [w - 1, w + 4])]),
    duct([-979, -969], [176, 178]), duct([-976, -966], [139, 141]),
    ...BRIDGE_LANDING.u.flatMap((u, i) => BRIDGE_LANDING.w.map((w, j): Slab => ({ u: [u - 0.3 + (i ? -0.4 : 0.4), u + 0.3 + (i ? -0.4 : 0.4)], w: [w - 0.3 + (j ? -0.4 : 0.4), w + 0.3 + (j ? -0.4 : 0.4)], y0: 0, h: 5.2, tone: "alumniBrick" }))),
    // None stands in line with the door at 180 degrees.
    ...[112, 138, 164, 196, 222, 248].map((a): Slab => {
      const u = LOBBY[0] + 26 * Math.cos(a * Math.PI / 180), w = LOBBY[1] + 26 * Math.sin(a * Math.PI / 180);
      return { u: [u - 0.18, u + 0.18], w: [w - 0.18, w + 0.18], y0: -1, h: 7.8, tone: "white" };
    }),
  ],
  doors: [
    { name: "Children's Hospital", u: LOBBY[0] - FACET, w: LOBBY[1], y: 0.95, axis: "u", flip: true, width: 3.6, height: 2.9, glazed: true, storefront: true },
    { name: "Children's Hospital", u: -930.5, w: 165, y: 1.5, axis: "u", width: 2.4, height: 2.7, glazed: true, storefront: true },
  ],
  signs: [{ axis: "w", u: -1002.7, w: 200.28, y0: 55, width: 11, height: 3.2, text: "Children's Hospital", bg: "transparent", fg: "#b3262e" }],
  walks: [{ points: [[LOBBY[0] - FACET - 0.4, LOBBY[1]], [-1017, 146]], width: 5, tone: "sidewalk" }],
  pavements: [
    { points: [[-998, 200], [-928, 200], [-928, 206], [-998, 206]], tone: "paving" },
    { points: [[-930.4, 135], [-927, 135], [-927, 200], [-930.4, 200]], tone: "paving" },
  ],
  wallBands: [
    ...straight(run(1, 3)), ...curved(run(3, 6)), ...straight(run(6, 9)), ...curved(run(9, 13)), ...curved(run(13, 16)), ...straight(run(16, 17)),
    ...straight(run(17, 18)), ...straight(run(18, 20)), ...curved(run(20, 25)), ...curved(run(25, 28)),
    // Blue glass stair at the southeast corner.
    { path: [[-988.5, 196.45], [-996, 196.8]], y: Array.from({ length: 9 }, (_, i) => 22 + i * 4.2), h: 4.1, glass: "blue", frame: "silver", pitch: 2.4 },
    // Four window rows in the base, and the blue glass of the lobby.
    { path: [[-930.5, 140], [-930.5, 199.3]], y: [8.1, 12.3, 16.2], h: 1.9, glass: "blue", frame: "silver", pitch: 9, bays: { width: 5.6, every: 7.4 }, plain: true },
    { path: [[-930.5, 199.3], [-1000, 199.3]], y: [3.6, 7.9, 12.2, 16.2], h: 1.9, glass: "blue", frame: "silver", pitch: 9, bays: { width: 5.6, every: 7.4 }, plain: true },
    { path: lobby.slice(0, 7), y: [8, 12, 16], h: 3.6, glass: "teal", frame: "silver", pitch: 1.9, rails: [1.8] },
    { path: lobby.slice(0, 5), y: [1.6], h: 4.7, glass: "blue", frame: "silver", pitch: 1.9 },
    { path: lobby.slice(5, 7), y: [1.6], h: 4.7, glass: "blue", frame: "silver", pitch: 1.9 },
    { path: [[-957, 97], [-930.5, 97], [-930.5, 121.5]], y: Array.from({ length: 8 }, (_, i) => 3.4 + i * 4.2), h: 2, glass: "dark", frame: "silver", pitch: 9, plain: true },
  ],
};

/** Outpatient tower on Children's Way: dark glass to the garage, blue window strips to the south, a sunken yard of cooling units on the roof. */
export const CHILDRENS_OUTPATIENT: Massing = {
  grid: 6.6, baseH: 0,
  volumes: [
    box([-1018, -957.2], [95.5, 122], 55.7, { solidWall: "medCream" }),
    box([-1016, -958], [122, 128], 50.7, { solidWall: "libraryDarkGlass" }),
    box([-1002, -974], [98, 105.5], 58.4, { y0: 55.7, solidWall: "medSilver" }),
    box([-972, -962], [99, 104], 58.3, { y0: 55.7, solidWall: "medCream" }),
  ],
  slabs: [-999, -994, -989, -984, -979].map((u): Slab => ({ u: [u - 1.8, u + 1.8], w: [100, 103.6], y0: 58.4, h: 0.14, tone: "medPlant" })),
  doors: [{ u: -1018, w: 112, y: 1, axis: "u", flip: true, width: 2.8, height: 2.8, glazed: true, storefront: true }],
  wallBands: [
    { path: [[-1018, 122], [-1018, 95.5]], y: Array.from({ length: 11 }, (_, i) => 9 + i * 4.2), h: 1.9, glass: "blue", frame: "silver", pitch: 9, plain: true, bays: { width: 11.6, every: 13 } },
    { path: [[-1013, 95.5], [-962, 95.5]], y: Array.from({ length: 11 }, (_, i) => 7 + i * 4.2), h: 4.1, glass: "dark", frame: "silver", pitch: 2.6 },
    // The round lobby stands against the lower floors on the street half of this side.
    { path: [[-1004.5, 128], [-1016, 128]], y: Array.from({ length: 5 }, (_, i) => 7 + i * 4.2), h: 4.1, glass: "blue", frame: "cream", pitch: 3.2 },
    { path: [[-958, 128], [-976, 128]], y: Array.from({ length: 5 }, (_, i) => 7 + i * 4.2), h: 4.1, glass: "blue", frame: "cream", pitch: 3.2 },
    { path: [[-958, 128], [-1016, 128]], y: Array.from({ length: 5 }, (_, i) => 28 + i * 4.2), h: 4.1, glass: "blue", frame: "cream", pitch: 3.2 },
  ],
};
