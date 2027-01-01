import type { FeatureWindow, FittedDoor, FittedSign, GroundPaint, Massing, Pavement, RoofTone, Slab, SlabTone, Stair, Volume } from "./buildingSpecs";

// Ben Schulman Center for Jewish Life, OSM way/544597208. References: data/reference/ben-schulman-center (Google Earth 3D 10/2025,
// Street View W, N and S from Jan 2025, Street View NE from Jan 2023 before the 2024 renovation, a 2021 web photo of the NW corner).
// Where they differ the 2025 captures win. No floor plans: layout from the photos, plan from the OSM footprint.
// Grid 59.4 degrees (the lidar draft used 55.4; 59.4 squares the footprint): u runs east-north-east, w south-south-east, so the
// -u face is the west front on 25th Ave, -w the north front on Vanderbilt Pl, +u the parking lot side, +w the patio side.
// Heights from the lidar canopy grid (data/lidar/out/building-chm.json) over the building base, the north-west corner:
// brick north block 8.5 with its parapet to 8.9, round stone tower 9.6, glass vestibule 5.4, metal east hall 6.7 and its low
// east strip 5.0, metal south block 7.0 inside a 7.4 rim with the skylight drum to 9.0, one storey brick west wing 5.0,
// rooftop units 7.0 to 7.3. Ground rises about 0.9 m from the north-west corner to the patio. Values marked "estimate" are
// read from the photos.
const GRID = 59.4;
const WEST = -483.1; // west face on 25th Ave (OSM)
const NORTH = 147.3; // north face on Vanderbilt Pl (OSM)
const EAST_N = -471.9; // north block east face beside the tower (OSM)
const EAST_C = -468.5; // north block east face behind the east hall (lidar step 8.5 to 6.7)
const HALL_E = -462.5; // east hall wall over the low strip (lidar step 6.7 to 5.0)
const EAST = -461; // low east strip face on the parking lot (OSM)
const VEST_N = 152.2, VEST_S = 159.4, VEST_E = -463.4; // glass vestibule (OSM, lidar 5.4)
const LINK_N = 165.5, LINK_S = 168.5; // grey metal link with the side door on the west front (Street View W), estimate
const WING_E = -481.5; // one storey brick wing east edge, where the south block metal wall rises (lidar step 5.0 to 7.4)
const WING_S = 182.6; // brick wing south end (OSM)
const SOUTH_N = 172.5; // north edge of the metal south block (lidar step 8.5 to 7.0)
const SOUTH = 185.5; // south block face on the patio (lidar, OSM)
const SOUTH_E = -465.3; // south block east face (lidar rim)
const BLOCK = 8.5, PARAPET = 8.9, TOWER = 9.6, VEST = 5.4, HALL = 6.7, STRIP = 5.0, SOUTH_ROOF = 7.05, WING = 5.0, LINK = 5.3;
const PATIO = 0.75; // patio and south door thresholds (terrain 0.5 to 0.9)
const PLAZA = 0.4; // north-east entrance plaza in front of the vestibule (terrain 0.3 to 0.4)
const WALL_E = -473; // east end of the Vanderbilt Pl wall, short of the steps (Street View N)
const WALL_H = 0.2; // wall top over the building base; the sidewalk is about 0.45 lower (Street View N)

const BRICK = "brick_schulman_plain"; // medium tan-brown brick, every opening fitted below
const METAL = "metal_schulman"; // warm taupe standing-seam cladding, every opening fitted below
const STONE = "stone_owen_plain"; // tan coursed rubble of the round tower (Street View NE)
const COPING: SlabTone = "garlandMetal"; // pale metal coping and the projecting window shelves
const ROOF: RoofTone = "calhounSlate"; // weathered grey membrane, darker than the stock white (Earth SE, NW, top)
const FRAME: SlabTone = "garlandBronze"; // dark grey window frames

// The brick and metal walls carry no tile windows, so the same kind is their blank facade: the wall under a raised window band
// (high ground, over a door) stays brick or metal instead of the foundation color.
const box = (u: [number, number], w: [number, number], eave: number, o: Partial<Volume> = {}): Volume =>
  ({ u, w, eave, roof: "flat", roofColor: ROOF, floors: 1, ...o, ...(o.facade === BRICK || o.facade === METAL ? { blankFacade: o.facade } : {}) });
/** Circle outline of n sides, walking the same way as the box outlines (angle 0 is +u, a quarter turn is +w). */
const circle = (cu: number, cw: number, r: number, n = 20): [number, number][] =>
  Array.from({ length: n }, (_, i): [number, number] => [cu + r * Math.cos((2 * Math.PI * i) / n), cw + r * Math.sin((2 * Math.PI * i) / n)]);

// Round stone tower at the north end of the parking lot side, half inside the north block (lidar 9.5 to 9.6, Street View NE,
// Earth NE and NW). Radius estimate.
const TOWER_U = -472.2, TOWER_W = 151.3, TOWER_R = 2.3;
// Skylight drum on the south block roof: glazed ring under a low faceted grey cap (Earth SE, SW, top; lidar 9.0). Sizes estimate.
const DRUM_U = -470, DRUM_W = 178.8, DRUM_R = 1.9, DRUM_TOP = 8.4;
// South block outline: the south-west corner is a curved metal wall (Street View S, Earth top), radius estimate.
const SW_R = 3;
const SOUTH_OUTLINE: [number, number][] = [
  [WING_E, SOUTH_N], [SOUTH_E, SOUTH_N], [SOUTH_E, SOUTH],
  ...[90, 112.5, 135, 157.5, 180].map((deg): [number, number] => [WING_E + SW_R + SW_R * Math.cos((deg * Math.PI) / 180), SOUTH - SW_R + SW_R * Math.sin((deg * Math.PI) / 180)]),
];

const volumes: Volume[] = [
  // Brick north block: the piered west and north fronts (Street View W, N, web photo). Three boxes so the lidar steps line up.
  box([WEST, EAST_N], [NORTH, VEST_S], BLOCK, { facade: BRICK }),
  box([WEST, EAST_C], [VEST_S, LINK_N], BLOCK, { facade: BRICK }),
  box([-478, EAST_C], [LINK_N, SOUTH_N], BLOCK, { facade: BRICK }),
  // Round stone tower.
  { ...box([TOWER_U - TOWER_R, TOWER_U + TOWER_R], [TOWER_W - TOWER_R, TOWER_W + TOWER_R], TOWER, { facade: STONE }), outline: circle(TOWER_U, TOWER_W, TOWER_R), coping: true },
  // Glass entrance vestibule on the parking lot, dark mullions, two rows of lights (Street View NE, Earth NE).
  box([EAST_N, VEST_E], [VEST_N, VEST_S], VEST, { facade: "glass_mcgugin", floors: 2, bayWidth: 1.5 }),
  // Grey metal east hall and its low east strip with the rooftop units (Earth NE, NW, SE; Street View NE).
  { ...box([EAST_C, HALL_E], [VEST_S, 183.5], HALL, { facade: METAL }), outline: [[EAST_C, VEST_S], [HALL_E, VEST_S], [HALL_E, 183.5], [SOUTH_E, 183.5], [SOUTH_E, SOUTH_N], [EAST_C, SOUTH_N]] },
  box([HALL_E, EAST], [VEST_S, 184.7], STRIP, { facade: METAL }),
  // Metal south block with the curved south-west corner and the 7.4 rim (coping), doors onto the patio.
  { ...box([WING_E, SOUTH_E], [SOUTH_N, SOUTH], SOUTH_ROOF, { facade: METAL }), outline: SOUTH_OUTLINE, coping: true },
  // Skylight drum: a glazed ring and a low faceted cap.
  { ...box([DRUM_U - DRUM_R, DRUM_U + DRUM_R], [DRUM_W - DRUM_R, DRUM_W + DRUM_R], DRUM_TOP, { y0: SOUTH_ROOF + 0.25, facade: "glass_mcgugin", bayWidth: 1.2 }),
    outline: circle(DRUM_U, DRUM_W, DRUM_R, 12), turretRoof: [[0.12, 1.1, "slate"], [0.5, 0.45, "slate"], [0.62, 0.12, "slate"], [0.64, 0, "slate"]] }, // dark blue-grey cap (Earth SE, NW)
  // One storey brick west wing (Street View W, S) and the grey metal link with the side door between it and the tall block.
  box([WEST, -478], [LINK_S, SOUTH_N], WING, { facade: BRICK }),
  box([WEST, WING_E], [SOUTH_N, WING_S], WING, { facade: BRICK }),
  box([WEST, -478], [LINK_N, LINK_S], LINK, { facade: METAL }),
];

// West front windows: four stacked rows, sill heights and size estimate (Street View W, web photo).
const ROWS = [0.45, 2.55, 4.65, 6.7];
const ROW_H = 1.55;
const west = { axis: "u", flip: true } as const;
const north = { axis: "w", flip: true } as const;
const south = { axis: "w" } as const;
// West piers proud of the wall between the two piered window columns (Street View W, web photo), w spans, estimate.
const WEST_PIERS: [number, number][] = [[NORTH, 148.7], [150.9, 152.3], [155.7, 157.2]];
const WEST_COLS: [number, number][] = [[149.8, 1.8], [154.0, 3.0]]; // [centre, width] between the piers
// Past the second column: blank brick, a stack of three small lights, then the three column grid in one pale frame with
// spandrel panels between the rows (Street View W 2025), estimate.
const NARROW_W = 160.1; // the small stacked lights
const GRID_FRAME: [number, number] = [160.85, 164.15];
const GRID_COLS: [number, number][] = [[161.35, 0.8], [162.45, 1.2], [163.6, 0.9]]; // the three column grid, narrow column first
const TALL_PIER: [number, number] = [164.25, LINK_N]; // the tall pier with its narrow stack of lights beside the link
const GRID_U = WEST - 0.06; // grid windows sit on the frame panel
// North front: four brick piers framing three full height glazed bays (Street View N, web photo).
const NORTH_PIERS: [number, number][] = [[WEST, -481.8], [-479.8, -478.5], [-476.5, -475.2], [-473.2, EAST_N]];
const NORTH_BAYS = [-480.8, -477.5, -474.2];
// [sill, height] of the stacked lights: one continuous glazed strip from 0.45 to 7.6 with thin pale transoms (Street View N 2025).
const BAY_W = 1.9, BAY_LIGHTS = [[0.45, 2.35], [2.82, 2.35], [5.19, 2.36]] as const;
const BAY_W_FACE = NORTH - 0.04; // lights sit on a glass backing panel so no brick shows between them

const VEST_DOOR = -465.2; // middle of the vestibule door, at the head of the plaza steps
const VEST_ROWS = [[PLAZA + 0.05, 2.45], [PLAZA + 2.6, 2.0]] as const; // [sill, height] of its lights

const featureWindows: FeatureWindow[] = [
  ...WEST_COLS.flatMap(([w, width]) => ROWS.map((y): FeatureWindow => ({ ...west, u: WEST, w, y, width, height: ROW_H, columns: width > 2 ? 2 : 1, trimTone: FRAME }))),
  ...GRID_COLS.flatMap(([w, width]) => ROWS.map((y): FeatureWindow => ({ ...west, u: GRID_U, w, y, width, height: ROW_H, trimTone: FRAME }))),
  ...ROWS.slice(1).map((y): FeatureWindow => ({ ...west, u: WEST, w: NARROW_W, y: y + 0.45, width: 0.7, height: 0.9, trimTone: FRAME })),
  ...ROWS.map((y): FeatureWindow => ({ ...west, u: WEST - 0.35, w: (TALL_PIER[0] + TALL_PIER[1]) / 2, y: y + 0.3, width: 0.6, height: 1.1, trimTone: COPING })),
  { ...west, u: WEST, w: 169.6, y: 0.8, width: 0.5, height: 1.8, trimTone: COPING }, // narrow light in the brick wing by the link
  { ...west, u: WEST, w: 167.4, y: 2.9, width: 0.5, height: 0.7, trimTone: COPING }, // small light over the link door
  ...NORTH_BAYS.flatMap((u) => BAY_LIGHTS.map(([y, height]): FeatureWindow => ({ ...north, u, w: BAY_W_FACE, y, width: BAY_W, height, columns: 2, trimTone: COPING, glassTone: "garlandGlass" }))),
  // Small clerestory lights in the north block's south wall over the south block roof (Earth SE), estimate.
  ...[-476.5, -474.5, -472.5, -470.5].map((u): FeatureWindow => ({ ...south, u, w: SOUTH_N, y: SOUTH_ROOF + 0.45, width: 0.7, height: 0.6, trimTone: FRAME })),
  // Small square lights high on the north block's east wall over the hall (Street View NE 2023), estimate.
  ...[162, 164, 166].map((w): FeatureWindow => ({ u: EAST_C, w, y: HALL + 0.45, width: 0.6, height: 0.6, trimTone: FRAME })),
  // Vestibule: full height glazing in two rows. The east face is all glass, a narrow bay and a wide one, and the north face has the
  // door beside the tower with a transom over it (Earth NW, a 2012 interior photo).
  ...([[153.6, 1.9, 1], [157.0, 4.2, 3]] as const).flatMap(([w, width, columns]) => VEST_ROWS.map(([y, height]): FeatureWindow => ({ u: VEST_E, w, y, width, height, columns, trimTone: FRAME }))),
  ...VEST_ROWS.map(([y, height]): FeatureWindow => ({ ...north, u: -468.25, w: VEST_N, y, width: 2.7, height, columns: 2, trimTone: FRAME })),
  { ...north, u: VEST_DOOR, w: VEST_N, y: PLAZA + 3.05, width: 2.0, height: 1.5, columns: 2, trimTone: FRAME },
  // Transom over the big patio door (Earth SE).
  { ...south, u: -476.2, w: SOUTH, y: PATIO + 2.95, width: 2.6, height: 1.0, columns: 3, trimTone: FRAME },
];

const doors: FittedDoor[] = [
  { name: "vestibule", ...north, u: VEST_DOOR, w: VEST_N, y: PLAZA, width: 2.0, height: 2.6, glazed: true }, // north face beside the stone tower (2012 interior photo)
  { name: "east-hall", u: EAST, w: 163.4, y: 0.45, width: 1.8, height: 2.5, glazed: true }, // double glazed door in the metal wall (Street View NE)
  { name: "east-service", u: EAST, w: 168.2, y: 0.5, width: 1.0, height: 2.2 }, // plain door further along (Street View NE)
  { name: "west-link", u: WEST, w: 167.0, y: 0.15, width: 1.1, height: 2.3, flip: true }, // white door in the grey link (Street View W)
  { name: "patio", ...south, u: -476.2, w: SOUTH, y: PATIO, width: 2.6, height: 2.85, glazed: true }, // big glazed patio door (Earth SE, Street View S)
  { name: "patio-mid", ...south, u: -471.3, w: SOUTH, y: PATIO, width: 1.8, height: 2.5, glazed: true }, // Street View S
  { name: "patio-east", ...south, u: -463.9, w: 183.5, y: 0.55, width: 1.8, height: 2.5, glazed: true }, // Street View S, the hall end
];

/** Box slab helper. */
const slab = (u: [number, number], w: [number, number], y0: number, h: number, tone: SlabTone, o: Partial<Slab> = {}): Slab => ({ u, w, y0, h, tone, ...o });

const slabs: Slab[] = [
  // West piers, proud of the wall, and the deep pale shelves under each light between them (Street View W, web photo).
  ...WEST_PIERS.map(([w0, w1]): Slab => slab([WEST - 0.45, WEST + 0.05], [w0, w1], -0.3, PARAPET + 0.3, "brick", { facade: BRICK })),
  slab([WEST - 0.35, WEST + 0.05], TALL_PIER, -0.3, PARAPET + 0.3, "brick", { facade: BRICK }),
  ...WEST_COLS.flatMap(([w, width]) => ROWS.map((y): Slab => slab([WEST - 0.55, WEST + 0.02], [w - width / 2 - 0.15, w + width / 2 + 0.15], y - 0.4, 0.38, COPING))),
  // Pale frame and spandrel panels behind the three column grid, all four floors.
  slab([WEST - 0.04, WEST + 0.02], GRID_FRAME, ROWS[0]! - 0.15, ROWS[3]! + ROW_H + 0.3 - ROWS[0]!, "olinConcrete"),
  // North piers proud of the glazed bays, the pale spandrel panels at the top of each bay, a small stone square near the top
  // of each pier and the copper wall lamps (Street View N, web photo).
  ...NORTH_PIERS.map(([u0, u1]): Slab => slab([u0, u1], [NORTH - 0.5, NORTH + 0.05], -0.3, PARAPET + 0.3, "brick", { facade: BRICK })),
  ...NORTH_BAYS.map((u): Slab => slab([u - BAY_W / 2 - 0.05, u + BAY_W / 2 + 0.05], [NORTH - 0.12, NORTH + 0.02], 7.6, 0.95, COPING)),
  ...NORTH_BAYS.map((u): Slab => slab([u - BAY_W / 2 - 0.02, u + BAY_W / 2 + 0.02], [NORTH - 0.02, NORTH + 0.02], 0.4, 7.22, "garlandGlass")),
  ...NORTH_PIERS.map(([u0, u1]): Slab => slab([(u0 + u1) / 2 - 0.2, (u0 + u1) / 2 + 0.2], [NORTH - 0.56, NORTH - 0.5], 6.3, 0.45, "limestone")),
  ...NORTH_PIERS.map(([u0, u1]): Slab => slab([(u0 + u1) / 2 - 0.13, (u0 + u1) / 2 + 0.13], [NORTH - 0.66, NORTH - 0.5], 2.4, 0.42, "woodOrange")),
  // Pale metal coping round the brick north block (lidar parapet 8.9, Street View W).
  slab([WEST - 0.5, EAST_N], [NORTH - 0.55, NORTH - 0.25], BLOCK - 0.05, PARAPET - BLOCK + 0.05, COPING),
  slab([WEST - 0.5, WEST - 0.2], [NORTH - 0.55, LINK_N], BLOCK - 0.05, PARAPET - BLOCK + 0.05, COPING),
  slab([WEST - 0.05, WEST + 0.25], [NORTH, LINK_N], BLOCK - 0.05, PARAPET - BLOCK + 0.05, COPING),
  slab([WEST, -478], [LINK_N - 0.3, LINK_N], BLOCK - 0.05, PARAPET - BLOCK + 0.05, COPING),
  slab([-478, EAST_C], [SOUTH_N - 0.3, SOUTH_N], BLOCK - 0.05, PARAPET - BLOCK + 0.05, COPING),
  slab([EAST_C - 0.3, EAST_C], [VEST_S, SOUTH_N], BLOCK - 0.05, PARAPET - BLOCK + 0.05, COPING),
  slab([EAST_N - 0.3, EAST_N], [NORTH, VEST_S], BLOCK - 0.05, PARAPET - BLOCK + 0.05, COPING),
  // Coping on the low parts: vestibule, hall, east strip, brick wing, link.
  slab([EAST_N, VEST_E], [VEST_N - 0.05, VEST_N + 0.25], VEST, 0.25, COPING),
  slab([VEST_E - 0.3, VEST_E], [VEST_N, VEST_S], VEST, 0.25, COPING),
  slab([VEST_E - 0.02, VEST_E + 0.04], [VEST_N, VEST_S], VEST - 0.4, 0.4, COPING), // pale fascia over the glazing
  slab([HALL_E - 0.25, HALL_E], [VEST_S, 183.5], HALL, 0.25, COPING),
  // Screen wall: the east strip's outer metal wall rises to the hall roof round the rooftop units (Earth top, SE, NE).
  slab([EAST - 0.3, EAST], [VEST_S, 184.7], STRIP, HALL - STRIP, "iron", { facade: METAL }),
  slab([HALL_E, EAST], [184.4, 184.7], STRIP, HALL - STRIP, "iron", { facade: METAL }),
  slab([HALL_E, EAST], [VEST_S, VEST_S + 0.3], STRIP, HALL - STRIP, "iron", { facade: METAL }),
  slab([EAST - 0.3, EAST], [VEST_S, 184.7], HALL, 0.25, COPING),
  slab([HALL_E, EAST], [184.4, 184.7], HALL, 0.25, COPING),
  slab([WEST - 0.05, WEST + 0.25], [LINK_S, WING_S], WING, 0.3, COPING),
  slab([WEST, WING_E], [WING_S - 0.25, WING_S], WING, 0.3, COPING),
  // Rooftop units: a long pale unit on the east strip and a box at the north end of the hall (lidar 7.0 and 7.3, Earth SE, top).
  slab([-464.2, -461.6], [175.5, 181.5], STRIP, 2.0, "recUnit"),
  slab([-464.2, -461.6], [162.5, 168.5], STRIP, 2.0, "recUnit"), // the second long unit (Earth SE, top)
  slab([-466.2, -461.4], [159.7, 161.4], STRIP, 2.3, "recUnit"),
  slab([-467.6, -465.8], [166.0, 169.5], HALL, 0.9, "recUnit"),
  // Brick base course under the metal on the patio side, up to the door thresholds (Street View S).
  slab([WING_E + SW_R, SOUTH_E], [SOUTH - 0.02, SOUTH + 0.08], -0.3, PATIO + 0.3, "iron", { facade: BRICK }),
  // Grey wall packs on the metal walls by the patio and the parking lot doors (Street View S, NE).
  ...[[-474.0], [-469.5], [-465.5]].map(([u]): Slab => slab([u! - 0.12, u! + 0.12], [SOUTH - 0.02, SOUTH + 0.18], 3.2, 0.3, "iron")),
  // Low coursed tan stone wall with a smooth pale cap along Vanderbilt Pl, turning at the corner sign, about 0.65 over the
  // sidewalk; it stops short of the steps (Street View N 2025), height estimate.
  { u: [-485.8, WALL_E], w: [143.4, 143.85], h: WALL_H, tone: "stone", ashlar: true, cap: true, capTone: "limestone" },
  { u: [-485.8, -485.35], w: [143.4, 146.6], h: WALL_H, tone: "stone", ashlar: true, cap: true, capTone: "limestone" },
  // Stone planter wall in front of the vestibule (Street View NE 2023), estimate.
  { u: [-460.2, -459.75], w: [146.4, 152], h: 0.65, tone: "limestone", cap: true },
  // Name sign on two posts at the north-west corner (Street View N, web photo).
  { u: [-486.95, -486.85], w: [144.7, 144.8], h: 1.25, tone: "iron", onGround: true },
  { u: [-485.15, -485.05], w: [144.7, 144.8], h: 1.25, tone: "iron", onGround: true },
  // Patio furniture (Street View S): four loungers with raised backs and red side tables, then the low brick planter on the
  // patio's east side.
  ...[-478.2, -475.6, -473.0, -470.4].flatMap((u): Slab[] => [
    { u: [u - 0.35, u + 0.35], w: [191.2, 193.1], h: 0.38, tone: "stadiumTan", onGround: true, sit: { face: "-w" } },
    { u: [u - 0.35, u + 0.35], w: [192.7, 193.2], h: 0.75, tone: "stadiumTan", onGround: true },
    { u: [u + 0.7, u + 1.1], w: [192.0, 192.4], h: 0.45, tone: "terracotta", onGround: true },
  ]),
  { u: [-459.6, -459.1], w: [186.5, 194.5], h: 0.8, tone: "brick", cap: true },
];

// Evergreen shrubs in the beds behind the north wall and along the west front (Street View N, W): two staggered rows of
// leaf-clump bushes, drawn with the game's shrub bundles.
const shrubRow = (from: [number, number], to: [number, number], n: number): NonNullable<Massing["shrubs"]> =>
  Array.from({ length: n }, (_, i) => ({ u: from[0] + ((to[0] - from[0]) * i) / (n - 1), w: from[1] + ((to[1] - from[1]) * i) / (n - 1), size: (i % 3 === 1 ? [1.5, 1.35, 1.5] : [1.3, 1.1, 1.3]) as [number, number, number] }));
const shrubs = [
  ...shrubRow([-484.2, 145.9], [-473.6, 145.9], 10),
  ...shrubRow([-483.6, 144.8], [-474.2, 144.8], 9),
  ...shrubRow([-485.3, 148.8], [-485.3, 154.4], 6),
  ...shrubRow([-484.4, 149.4], [-484.4, 153.8], 5),
];

const signs: FittedSign[] = [
  { u: -486.0, w: 144.65, y0: 0.45, width: 2.0, height: 0.8, ...north, text: "Ben Schulman Center", subtitle: "for Jewish Life", bg: "#7a1f1c", fg: "#f2ece0", border: "#f2ece0", twoSided: true },
];

const pavements: Pavement[] = [
  // North-east entrance plaza between the steps and the vestibule (Street View N, NE).
  { y: PLAZA, tone: "paving", foundation: true, points: [[EAST_N, 145.0], [-459.6, 145.0], [-459.6, VEST_S], [VEST_E, VEST_S], [VEST_E, VEST_N], [EAST_N, VEST_N]] },
  // Planting beds behind the north wall and along the west front.
  { tone: "mulch", points: [[-485.35, 143.85], [WALL_E, 143.85], [WALL_E, NORTH], [WEST, NORTH], [WEST, 164], [-486.5, 164], [-486.5, 146.6], [-485.35, 146.6]] },
  // South patio: concrete paving from the curved corner to the brick planter (Street View S, Earth SE, top).
  { tone: "patio", points: [[-480.5, SOUTH], [-459.6, SOUTH], [-459.6, 195.0], [-480.5, 195.0]] },
];

// Parking lot on the east side (Earth top, NE, SE 2025): asphalt from the plaza up to the Student Life Center garage, with a
// row of nose-in stalls on each side of the drive (east row from the 2023 Street View N) and the accessible stall at the
// north end of the west row. The ground under it is graded flat (CONFIG.terrain.cuts). It stops short of the trees: the
// raised bank at the north-east and the small ones beside the garage.
const LOT_E = -431.6, LOT_S = 188; // east edge at the Quad Market wall and south end of the west stalls, short of the trees
const BANK_E = -445.5, BANK_S = 165.5; // west and south edges of the tree bank the lot goes round
const GARAGE_S = 195.6, GARAGE_WEST = -453.4, GARAGE_EAST = -443.6; // the drive runs on to the Student Life Center garage mouth
const PORCH_N = 189.2; // north face of the porch east of the garage (OSM), where the east side of the lot ends
const STALL = 2.7, LINE = 0.12;
// [u span of the stalls, w of the first line, stall count] for the west and east rows.
const ROWS_OF_STALLS: [[number, number], number, number][] = [[[-459, -454], 148.3, 14], [[-438, -433], BANK_S + 0.4, 8]];
const [WEST_STALL_U, ACCESSIBLE_W] = ROWS_OF_STALLS[0]!;
const rect = (u: [number, number], w: [number, number]): [number, number][] => [[u[0], w[0]], [u[1], w[0]], [u[1], w[1]], [u[0], w[1]]];
const groundPaint: GroundPaint[] = [
  { tone: "slate", layer: 0, paved: true, points: [[-459.4, 145.6], [BANK_E, 145.6], [BANK_E, BANK_S], [LOT_E, BANK_S], [LOT_E, PORCH_N], [GARAGE_EAST, PORCH_N], [GARAGE_EAST, GARAGE_S], [GARAGE_WEST, GARAGE_S], [GARAGE_WEST, LOT_S], [-459.1, LOT_S], [-459.1, 184.9], [EAST + 0.1, 184.9], [EAST + 0.1, VEST_S], [-459.4, VEST_S]] },
  // Accessible stall (the first, blue) and its hatched access aisle.
  { tone: "signBlue", layer: 1, points: rect([WEST_STALL_U[0] + 0.3, WEST_STALL_U[1] - 0.3], [ACCESSIBLE_W + 0.3, ACCESSIBLE_W + STALL - 0.3]) },
  ...ROWS_OF_STALLS.flatMap(([u, w0, n]) => Array.from({ length: n + 1 }, (_, i): GroundPaint => ({ tone: "recLine", layer: 1, points: rect(u, [w0 + i * STALL - LINE / 2, w0 + i * STALL + LINE / 2]) }))),
];

// Concrete path from the 25th Ave sidewalk along the patio's south edge to the Student Life Center side door, with a spur onto
// the patio (Street View S).
const walks: Massing["walks"] = [
  { points: [[-488, 196.6], [-477, 196.6], [-476.2, 200.8]], width: 1.8, tone: "sidewalk" },
  { points: [[-478.5, 196.6], [-478.5, 194.6]], width: 1.8, tone: "sidewalk" },
];

const stairs: Stair[] = [
  // Wide steps up from the Vanderbilt Pl sidewalk to the entrance plaza, rail at the building end (Street View N), estimate.
  { u: -465.6, w: 145.0, width: 5.6, axis: "w", flip: true, y0: -0.45, rise: PLAZA + 0.45, risers: 5, light: true, rails: true, bare: true },
];

export const BEN_SCHULMAN_CENTER_FOR_JEWISH_LIFE: Massing = {
  grid: GRID, baseH: 0, closedEaves: true, volumes, featureWindows, doors, slabs, signs, pavements, stairs, groundPaint, walks, shrubs,
  patioTables: [[-466.5, 188.6], [-463.5, 188.6], [-466.5, 191.8], [-463.5, 191.8], [-461.0, 190.2]].map(([u, w]) => ({ u: u!, w: w!, y: PATIO - 0.05, tone: "white" as const })),
};
