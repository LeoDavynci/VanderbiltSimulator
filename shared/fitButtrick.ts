import type { ArchHood, FeatureWindow, Fence, FittedDoor, FittedSign, Massing, ParapetGable, PathRamp, Pavement, PavementTone, Slab, SlabTone, Stair, Volume } from "./buildingSpecs";

// Buttrick Hall (way/180245096). Grid 5.7 deg: u runs north, w runs east. Plan registered to the OSM ring.
// References: data/reference/buttrick-hall (Google Earth 3D 2025, Street View 2013 and 2026, two web photos).
// Heights follow the lidar fit (west eave 17.8, east eave 17, flat deck 18.5, glazed box 21.6). Estimates are marked "est".
// Ground: the base is the low west side. The terrain bins put the east lawn, the courtyard front and the north walk 1.1 to 1.7 m
// higher, so the east and north entrances, the courtyard and the stone base course are set from those grades, not from 0.
// Layout: a long west wing with a dark standing seam roof and round dormers, a flat deck with a glazed rooftop box over the
// middle, a sloped east range with two crow-stepped gables on its east face, a gabled north block, and on the south east a
// flat roofed block with big windows facing a raised stone courtyard. The courtyard holds the gable with the pointed arch
// hood and the glass roofed bay window, and the two pointed arched doors.

const BRICK = "brick_buttrick_plain"; // plain orange red brick everywhere; every opening is fitted below
const GABLE_BRICK: SlabTone = "buttrickBrick";
// Cream limestone for every base, sill, hood and surround, west face included (web/east-entrance.jpg, web/south-courtyard.jpg).
const STONE: SlabTone = "buttrickStone";
const ROOF = { roofColor: "bensonSpire", smoothRoof: true, fineSeams: true } as const; // blue grey standing seam (ge-se, ge-top)
// blankFacade: bays behind fitted sashes and hoods keep the brick instead of falling back to the flat foundation colour.
const brickWall = { facade: BRICK, blankFacade: BRICK, bands: [] as number[] };

// A wall face: axis and flip give the outward normal like FeatureWindow, at is the wall line on that axis.
interface Face { axis: "u" | "w"; flip: boolean; at: number }
const face = (axis: "u" | "w", flip: boolean, at: number): Face => ({ axis, flip, at });
const onFace = (f: Face, along: number, out = 0): { u: number; w: number; axis: "u" | "w"; flip: boolean } => {
  const n = f.at + (f.flip ? -out : out);
  return f.axis === "w" ? { u: along, w: n, axis: "w", flip: f.flip } : { u: n, w: along, axis: "u", flip: f.flip };
};
/** Box standing proud of a wall by depth, between a and b along it. */
const proud = (f: Face, a: number, b: number, y0: number, h: number, depth: number, tone: SlabTone, out = 0): Slab => {
  const n0 = f.flip ? f.at - out - depth : f.at + out - 0.05, n1 = f.flip ? f.at - out + 0.05 : f.at + out + depth;
  const al: [number, number] = [Math.min(a, b), Math.max(a, b)];
  return f.axis === "w" ? { u: al, w: [n0, n1], y0, h, tone } : { u: [n0, n1], w: al, y0, h, tone };
};

// East entrance (plans.md): double doors at u -251.3 opposite the tower, at the back of a recess 2.75 m wide and 3.1 m deep. The
// plan's main face (w 61.4) sits 1 m west of the OSM face used here (62.4), so the recess back is at 59.3. The door opens at
// the east lawn grade (terrain 2.0 to 2.1 over the base).
const ENTRY = -251.3, ENTRY_Y = 2.05;
const RECESS = { u: [ENTRY - 1.375, ENTRY + 1.375] as [number, number], back: 59.3, top: ENTRY_Y + 3.25 };
const volumes: Volume[] = [];
const slabs: Slab[] = [];
const featureWindows: FeatureWindow[] = [];
const hoods: ArchHood[] = [];
const parapetGables: ParapetGable[] = [];
const doors: FittedDoor[] = [];
const stairs: Stair[] = [];
const pathRamps: PathRamp[] = [];
const fences: Fence[] = [];
const pavements: Pavement[] = [];
const signs: FittedSign[] = [];
const walks: NonNullable<Massing["walks"]> = [];
const shrubs: { u: number; w: number; size: [number, number, number] }[] = [];

/** Fitted sash with a stone sill, the treatment for every face but the west one: thin bronze frame, blue grey glass (south-courtyard.jpg, sv-east). */
const sash = (f: Face, along: number, y: number, width: number, height: number, columns = 1, out = 0): void => {
  featureWindows.push({ ...onFace(f, along, out), y, width, height, columns, transomFraction: 0.15, trimTone: "buttrickBronze", trim: 0.06, depth: 0.05, glassTone: "buttrickGlass" });
  slabs.push(proud(f, along - width / 2 - 0.06, along + width / 2 + 0.06, y - 0.14, 0.14, 0.14, STONE, out));
};
/** Separate lights 0.8 m wide at a 1.15 m pitch, each with its own sill (web/east-entrance.jpg, south-courtyard.jpg). */
const lights = (f: Face, c: number, y: number, height: number, n: number, out = 0): void => {
  for (let i = 0; i < n; i++) sash(f, c + (i - (n - 1) / 2) * 1.15, y, 0.8, height, 1, out);
};
/** How far the parapet gable face stands proud of the wall (CONFIG.massing.parapetGable.out), and its foot under the shoulder. */
const PARAPET_OUT = 0.14, PARAPET_FOOT = 0.6;
/** Out offset for a window inside a gable hood: just in front of the hood's recessed panel. */
const IN_HOOD = 0.3;
/** Crow-stepped brick parapet gable with a pointed stone arch hood high on it (the motif of every Buttrick gable). The hood sits
 * on the parapet face so its pointed head shows above the shoulder; a brick pad under its legs carries it down to the wall. */
const gableFront = (f: Face, c: number, width: number, eave: number, rise: number, arch: { y: number; width: number; height: number; rise: number }): void => {
  parapetGables.push({ ...onFace(f, c), width, eave, rise, above: 1.0, apex: 0.9, kneeler: [0.75, 1.0], tone: GABLE_BRICK });
  slabs.push(proud(f, c - arch.width / 2, c + arch.width / 2, arch.y, eave - PARAPET_FOOT - arch.y + 0.05, PARAPET_OUT, GABLE_BRICK));
  hoods.push({ ...onFace(f, c, PARAPET_OUT), ...arch, pointed: true, frame: 0.34, panel: GABLE_BRICK, frameTone: STONE });
};
/** Tall pointed glass wall: dark glass panel in a cream stone surround, iron mullions and transoms, stone sill. */
const archGlass = (f: Face, c: number, y: number, width: number, height: number, rise: number, lights: number): void => {
  hoods.push({ ...onFace(f, c), y, width, height, rise, pointed: true, frame: 0.26, panel: "libraryDarkGlass", frameTone: STONE }); // cream stone hood (sv-south, sv-north)
  for (let i = 1; i < lights; i++) {
    const a = c - width / 2 + 0.26 + (width - 0.52) * i / lights;
    slabs.push(proud(f, a - 0.04, a + 0.04, y + 0.1, height - rise * 0.55, 0.16, "iron"));
  }
  for (let t = y + 1.7; t < y + height - rise - 0.4; t += 1.7) slabs.push(proud(f, c - width / 2 + 0.2, c + width / 2 - 0.2, t, 0.07, 0.16, "iron"));
  slabs.push(proud(f, c - width / 2 - 0.15, c + width / 2 + 0.15, y - 0.22, 0.22, 0.22, STONE));
};

// ---------------------------------------------------------------- massing
const WEST_FACE = 32.6;
volumes.push(
  // West wing, ridge along u (lidar eave 17.8, ridge 1.6).
  { u: [-299.7, -235.8], w: [WEST_FACE, 44], eave: 17.8, roof: "gable", ridge: 1.6, ridgeAlong: "u", ...ROOF, ...brickWall },
  // South end pavilion: west face steps back to w 34 (OSM), south gable carries the tall arched window.
  { u: [-302.75, -299.6], w: [34, 44], eave: 17.8, roof: "gable", ridge: 1.6, ridgeAlong: "u", ...ROOF, ...brickWall },
  // North end pavilion, wider (w 34.25 to 46.94).
  { u: [-236.2, -232.55], w: [34.25, 46.94], eave: 17.8, roof: "gable", ridge: 1.9, ridgeAlong: "u", ...ROOF, ...brickWall },
  // Flat deck between the west ridge and the east slope (lidar 18.4 to 18.5).
  // Its south face stops 5 cm short of the east range face so the two brick faces do not fight (speckled courtyard brick).
  { u: [-283.3, -233.7], w: [41.5, 56], eave: 18.5, roof: "flat", roofColor: "membrane", ...brickWall },
  // East range: one long slope down to the east eave (lidar eave 17); its west half lies under the deck. It is cut in three round
  // the east entrance recess (plans.md): the bay over the recess starts at its head, and a low block closes its back.
  { u: [-283.35, RECESS.u[0]], w: [49.3, 62.4], eave: 17, roof: "gable", ridge: 1.5, ridgeAlong: "u", ...ROOF, ...brickWall },
  { u: [RECESS.u[1], -233.7], w: [49.3, 62.4], eave: 17, roof: "gable", ridge: 1.5, ridgeAlong: "u", ...ROOF, ...brickWall },
  { u: RECESS.u, w: [49.3, 62.4], y0: RECESS.top, eave: 17, roof: "gable", ridge: 1.5, ridgeAlong: "u", ...ROOF, ...brickWall },
  { u: RECESS.u, w: [49.3, RECESS.back], eave: RECESS.top + 0.05, roof: "flat", roofColor: "membrane", ...brickWall },
  // East cross gable on the OSM bump (est ridge 2.6, the gable stands clear of the slope in ge-se and ge-ne).
  { u: [-278.1, -268.58], w: [56, 63.49], eave: 17, roof: "gable", ridge: 2.6, ridgeAlong: "w", ...ROOF, ...brickWall },
  // North east pavilion, ridge along w with crow-stepped gables at both ends (lidar eave 16.9, est ridge 2.8).
  { u: [-233.7, -224.24], w: [46.94, 63.48], eave: 16.9, roof: "gable", ridge: 2.8, ridgeAlong: "w", ...ROOF, ...brickWall },
  // North block, gable pointing north (ge-top), est ridge 3.
  { u: [-224.66, -217.9], w: [49.15, 59.59], eave: 16.9, roof: "gable", ridge: 3, ridgeAlong: "u", ...ROOF, ...brickWall },
  // Courtyard gable (web/south-courtyard.jpg): lidar eave 15.9, est ridge 3.6 for the steep crow-stepped gable.
  // Its south face stands 7 cm proud of the east range face it overlaps, so the two do not fight.
  { u: [-283.42, -275], w: [50.7, 58.6], eave: 15.9, roof: "gable", ridge: 3.6, ridgeAlong: "u", ...ROOF, ...brickWall },
  // South east block with the flat roof strip and the big windows (est eave 16.6 over the lidar 16.1).
  { u: [-301.12, -283.35], w: [44, 49.3], outline: [[-301.12, 44], [-301.12, 46.65], [-299.15, 46.65], [-299.15, 49.3], [-283.35, 49.3], [-283.35, 44]],
    eave: 16.6, roof: "flat", roofColor: "membrane", ...brickWall },
  // Glazed rooftop box (lidar penthouse eave 21.6, u -268 to -235; ge-top runs it a little further south, est -270).
  { u: [-270, -236], w: [43, 51], y0: 18.5, eave: 21.6, roof: "flat", roofColor: "membrane", solidWall: "stadiumCharcoal", bands: [] },
  // Rooftop housings from the lidar.
  { u: [-254, -249], w: [51, 54], y0: 18.5, eave: 20.6, roof: "flat", roofColor: "membrane", solidWall: "garlandMetal", bands: [] },
  { u: [-235, -232], w: [50, 53], y0: 18.5, eave: 20, roof: "flat", roofColor: "membrane", solidWall: "garlandMetal", bands: [] },
);
// Clerestory glazing round the rooftop box: pale reflective panes in light frames (ge-sw, ge-nw).
for (const f of [face("w", true, 43), face("w", false, 51)])
  for (let u = -267.9; u < -237; u += 4.25) featureWindows.push({ ...onFace(f, u), y: 18.95, width: 3.9, height: 2.25, columns: 4, trimTone: "garlandMetal", glassTone: "towerGlass", depth: 0.04 });
for (const f of [face("u", true, -270), face("u", false, -236)])
  featureWindows.push({ ...onFace(f, 47), y: 18.95, width: 6.6, height: 2.25, columns: 6, trimTone: "garlandMetal", glassTone: "towerGlass", depth: 0.04 });

// ---------------------------------------------------------------- west face (Austin's IMG_5572 design)
// Paired sashes with sills and lintels, pale ground recesses, round attic lights, cornice bands and the stair tower with its
// dark lantern. A brick skin hides stock glazing on this face. 11 pairs run south of the tower and 3 north (sv-west.png,
// ge-sw.png) at a 4.14 m pitch (est from the photo count).
// Tower from the ground floor plan (plans.md): a three sided half octagon centred on u -251.4, 5.4 m wide at the w 32.6 wall,
// front at w 31.0, 45 degree sides. half and front are taken at the brick skin (faceW), so the sides stay on the plan lines.
const faceW = 32.43;
const stairU = -251.4;
const TOWER_FRONT = 31.0, projection = faceW - TOWER_FRONT;
const half = 2.7 - (WEST_FACE - faceW), frontHalf = half - projection;
const strip = (u: number, w: number, width: number, depth: number, y0: number, h: number, tone: Slab["tone"], turn = 0): void => {
  slabs.push({ u: [u - width / 2, u + width / 2], w: [w - depth / 2, w + depth / 2], y0, h, tone, turn });
};
slabs.push({ u: [-299.7, -235.8], w: [faceW, WEST_FACE + 0.02], y0: -0.2, h: 17.99, facade: BRICK });
const PITCH = 4.14;
const bays = [...Array.from({ length: 11 }, (_, i) => -256.4 - PITCH * i), ...Array.from({ length: 3 }, (_, i) => -246.5 + PITCH * i)];
const AREAWAY: [number, number] = [-259.6, -237.9]; // fenced well (plans.md: areaway wall from u -237.9 to -259.6)
// Sunken areaway (plans.md, user-areaway-*-night.jpg): floor 2.1 under the base, about 2.1 to 2.5 under the walk round it, so the
// lower door and its transom sit under the tower's first sill. The terrain mesh has a hole cut to the retaining wall's centre line
// (CONFIG.terrain.holes, which must match AREAWAY_HOLE; tests/unit/terrain-holes.test.ts checks it).
const AREA_FLOOR = -2.1, AREA_WALL_TOP = 0.5, AREA_COPING = 0.12;
const STAIR_HEAD = -259.55, STAIR_TOP = 0.08; // level with the walk paving at the stair head (terrain 0 after the path grading)
export const AREAWAY_HOLE = { grid: 5.7, parts: [
  [[-259.45, 31.05], [-237.9, 31.05], [-237.9, 33.2], [-259.45, 33.2]],
  [[-254.8, 31.3], [-254.8, 31.05], [-253.3, 29.3], [-249.7, 29.3], [-248.0, 31.05], [-248.0, 31.3]],
] };
const westBay = (u: number): void => {
  for (const y of [2.95, 8.05, 13.12]) {
    const height = y < 3 ? 3.28 : 3.02;
    for (const side of [-1, 1]) {
      const center = u + side * 0.78;
      featureWindows.push({ u: center, w: faceW, axis: "w", flip: true, y, width: 1.28, height,
        depth: 0.045, columns: 1, transomFraction: 0.15, trimTone: "iron", glassTone: y > 8 ? "towerGlass" : "buttrickGlass" });
      strip(center, faceW - 0.06, 1.39, 0.17, y - 0.12, 0.12, STONE);
      // Lower floor lights down in the areaway under each sash north of the tower, their heads showing over the coping (sv-west,
      // user-areaway-fence-night).
      if (center > stairU + half && center < AREAWAY[1] - 0.8 && y < 3) featureWindows.push({ u: center, w: faceW, axis: "w", flip: true, y: AREA_FLOOR + 0.55,
        width: 1.28, height: 2.75, depth: 0.045, columns: 1, transomFraction: 0.2, trimTone: "iron", glassTone: "buttrickGlass" });
    }
    strip(u, faceW - 0.055, 3, 0.15, y + height, 0.105, "bensonDark");
    if (y < 3) {
      strip(u, faceW - 0.1, 3.03, 0.26, y - 0.32, 0.2, STONE);
      strip(u, faceW - 0.15, 3.13, 0.34, y - 0.4, 0.08, "calhounStone");
    }
  }
  // Round attic lights are set back into the dark roof, with their lower halves behind the cornice.
  featureWindows.push({ u, w: 32.59, axis: "w", flip: true, y: 16.53, width: 2.65,
    height: 2.65, round: true, trimTone: "bensonDark", glassTone: "towerGlass" });
  strip(u, 32.41, 0.065, 0.04, 17.82, 1.17, "iron");
  // est: dark metal dormer body behind each round light, kept inside its disc so it reads round from the street.
  slabs.push({ u: [u - 0.8, u + 0.8], w: [32.9, 34.4], y0: 17.8, h: 1.1, tone: "bensonDark" });
  // Brick pilaster between pairs, and under it at the foot a narrow white stone panel with a pointed lancet slit
  // (user-west-walk-night, user-areaway-stair-night; est y0 2.2 for the pilaster foot).
  const pier = u + PITCH / 2;
  if (pier < -235.8 && Math.abs(pier - stairU) > half + 0.3) {
    slabs.push({ u: [pier - 0.17, pier + 0.17], w: [32.21, 32.51], y0: 2.2, h: 15.11, facade: BRICK });
    strip(pier, 32.43, 0.42, 0.06, 0.35, 1.8, STONE); // near flush, 3 cm proud of the wall
    hoods.push({ u: pier, w: 32.38, axis: "w", flip: true, y: 0.5, width: 0.3, height: 1.5, rise: 0.22, pointed: true, frame: 0.07, panel: "calhounStone", frameTone: STONE });
  }
};
bays.forEach(westBay);
for (const [a, b] of [[-299.7, stairU - half], [stairU + half, -235.8]] as const) {
  slabs.push({ u: [a, b], w: [32.37, 32.53], y0: 16.36, h: 1.04, facade: BRICK });
  strip((a + b) / 2, 32.36, b - a, 0.51, 17.39, 0.34, STONE);
  strip((a + b) / 2, 32.39, b - a, 0.45, 17.73, 0.13, "bensonDark");
}

// Three faces: a flat front and two 45 degree sides, each with the same stacked sashes, sills, iron bands and lantern light.
// The lantern volumes follow the same outline, pushed out by out for the dark metal skin, pale sill and stepped lid.
const tower = (y0: number, eave: number, out: number, wall: Partial<Volume>): Volume => {
  const h = half + out * 1.414, f = frontHalf + out * 0.414, front = TOWER_FRONT - out;
  return { u: [stairU - h, stairU + h], w: [front, 35.6], y0, eave, roof: "flat", roofColor: "bronze",
    outline: [[stairU - h, 35.6], [stairU + h, 35.6], [stairU + h, faceW], [stairU + f, front], [stairU - f, front], [stairU - h, faceW]], bands: [], ...wall };
};
// Brick shaft down to the areaway floor, the dark lantern, then the pale sill and lid.
volumes.push(tower(AREA_FLOOR - 0.3, 17.7, 0, { facade: BRICK }), tower(17.7, 21.34, 0, { solidWall: "stadiumCharcoal" }),
  tower(21.34, 21.54, 0.16, { solidWall: "stadiumCharcoal" }), tower(21.54, 21.65, 0.21, { solidWall: "garlandMetal" }));
const SIDE = Math.hypot(projection, projection);
for (const [u, w, deg, length] of [[stairU, TOWER_FRONT, 0, 2 * frontHalf], [stairU + (half + frontHalf) / 2, faceW - projection / 2, 45, SIDE],
  [stairU - (half + frontHalf) / 2, faceW - projection / 2, -45, SIDE]] as const) {
  const angle = deg * Math.PI / 180;
  const ledge = (y: number, h: number, width: number, tone: Slab["tone"], out: number) =>
    strip(u + out * Math.sin(angle), w - out * Math.cos(angle), width, 0.13, y, h, tone, deg);
  const win = Math.min(1.6, length - 0.45);
  for (const [y, height] of [[2.95, 8.28], [12.54, 3.74], [17.74, 3.06]] as const) {
    featureWindows.push({ u, w, axis: "w", flip: true, turn: deg, y, height, width: win, columns: 3,
      transomFraction: 0.15, trimTone: "iron", depth: 0.055, glassTone: y < 10 ? "buttrickGlass" : "towerGlass" });
    ledge(y - 0.14, 0.14, y > 17 ? length + 0.1 : win + 0.09, STONE, 0.06);
    if (y < 17) ledge(y + height - 0.62, 0.085, win - 0.11, "iron", 0.105);
  }
  for (const y of [6.38, 6.88]) ledge(y, 0.085, win - 0.11, "iron", 0.105);
  ledge(2.6, 0.21, length - 0.05, STONE, 0.11);
  ledge(2.5, 0.1, length - 0.02, "calhounStone", 0.15);
}
// Areaway (plans.md, user-areaway-*-night.jpg): a brick retaining wall with a rounded stone coping on the centre line w 31.05,
// stepping out to w 29.3 round the tower with 45 degree corners and returned to the wall at the north end; an ornamental iron fence
// with cast scroll panels stands on the coping. The south end is open: the stair head meets the walk. Walls, the brick lining of
// the building face and the tower run down to the floor, which spreads under the walls.
const AREA_LINE: [number, number][] = [[AREAWAY[0], 31.05], [-254.8, 31.05], [-253.3, 29.3], [-249.7, 29.3], [-248.0, 31.05],
  [AREAWAY[1], 31.05], [AREAWAY[1], faceW]];
for (let i = 0; i + 1 < AREA_LINE.length; i++) {
  const [ua, wa] = AREA_LINE[i]!, [ub, wb] = AREA_LINE[i + 1]!, length = Math.hypot(ub - ua, wb - wa);
  const deg = Math.atan2(wb - wa, ub - ua) * 180 / Math.PI, turn = deg > 90 ? deg - 180 : deg < -90 ? deg + 180 : deg;
  strip((ua + ub) / 2, (wa + wb) / 2, length + 0.14, 0.28, AREA_FLOOR - 0.3, AREA_WALL_TOP - AREA_FLOOR + 0.3, "alumniBrick", turn);
  strip((ua + ub) / 2, (wa + wb) / 2, length + 0.2, 0.38, AREA_WALL_TOP, AREA_COPING, STONE, turn);
}
fences.push({ points: AREA_LINE, height: 1.2, pitch: 0.115, y: AREA_WALL_TOP + AREA_COPING, tone: "iron", ornament: 0.62, scroll: true });
slabs.push(
  { u: AREAWAY, w: [faceW, WEST_FACE + 0.02], y0: AREA_FLOOR - 0.3, h: -0.2 - AREA_FLOOR + 0.3, facade: BRICK }, // building face below grade
  { u: [AREAWAY[0] - 0.1, AREAWAY[1] + 0.1], w: [30.85, 32.5], y0: AREA_FLOOR - 0.4, h: 0.4, tone: "olinConcrete" }, // floor
  { u: [-255.0, -247.8], w: [29.1, 31.1], y0: AREA_FLOOR - 0.4, h: 0.4, tone: "olinConcrete" }, // floor round the tower
  { u: [-254.15, -253.35], w: [31.0, 31.6], y0: AREA_FLOOR, h: 0.012, tone: "stadiumCharcoal", turn: -45 }, // door mat
);
// One straight flight down north from the walk (plans.md u -255.9 to -259.4, between the retaining wall and the building, 1.24 m
// clear): 12 exposed aggregate risers of 0.18, a short head landing level with the walk, square black handrails on both sides.
stairs.push({ u: STAIR_HEAD, w: (31.19 + faceW) / 2, width: faceW - 31.19, minW: faceW - 31.19, y0: AREA_FLOOR, rise: STAIR_TOP - AREA_FLOOR,
  risers: 12, tread: 0.29, landing: 0.35, bare: true, rails: true, railSpacing: 1.1, tone: "libraryAggregate" });
// Walk paving at the stair head, where the walk runs against the wall (user-west-walk-night).
walks.push({ points: [[-263.2, (31.19 + faceW) / 2], [STAIR_HEAD + 0.08, (31.19 + faceW) / 2]], width: faceW - 31.19, tone: "sidewalk" });
// Lower door in the tower's south west face under its first sill: glazed leaf, sidelight and a three light transom
// (user-areaway-stair-night). Two tall narrow lights in the wall beside the landing.
doors.push({ u: stairU - (half + frontHalf) / 2 + 0.035, w: faceW - projection / 2 - 0.035, axis: "w", flip: true, turn: -45, y: AREA_FLOOR, width: 1.5, height: 2.75, buttrick: "side" });
for (const u of [-255.45, -254.75]) featureWindows.push({ u, w: faceW, axis: "w", flip: true, y: AREA_FLOOR + 0.3, width: 0.36, height: 3.0, columns: 1,
  trimTone: "iron", trim: 0.05, depth: 0.04, glassTone: "buttrickGlass" });

// Round dormers also line the east slope of the west wing above the south east block (ge-se, ge-ne).
for (const u of bays.filter((b) => b < -284)) {
  featureWindows.push({ u, w: 44.03, axis: "w", y: 16.75, width: 2.4, height: 2.4, round: true, trimTone: "bensonDark", glassTone: "towerGlass" });
  slabs.push({ u: [u - 0.75, u + 0.75], w: [42.4, 43.95], y0: 17.8, h: 1.0, tone: "bensonDark" });
}

// ---------------------------------------------------------------- south gable (sv-south.png, 2013)
const SOUTH = face("u", true, -302.75);
parapetGables.push({ ...onFace(SOUTH, 39), width: 10, eave: 17.8, rise: 1.6, above: 1.4, apex: 1.0, kneeler: [0.8, 1.1], tone: GABLE_BRICK });
// Light ashlar base about 3 m tall wrapping the pavilion (est 3.2).
slabs.push({ u: [-302.95, -299.6], w: [33.8, 44.2], y0: -0.6, h: 3.8, tone: STONE, ashlar: true });
archGlass(SOUTH, 38.6, 3.55, 3.6, 14.6, 2.0, 4); // est: one third of the gable, sill on the stone base, crown in the gable
for (const y of [4.2, 7.8, 11.4, 14.6]) sash(SOUTH, 42.6, y, 0.8, 2.2);
// Louvre slot in the gable over the arch crown (sv-south), est.
slabs.push(proud(SOUTH, 38.45, 38.75, 18.55, 1.0, 0.03, "bensonDark", PARAPET_OUT)); // on the parapet face, not behind it
// Shrub bed along the foot of the south gable, about 10 by 2 m (sv-south).
for (let i = 0; i < 6; i++) shrubs.push({ u: -304.1 + (i % 2) * 0.5, w: 35.6 + 1.75 * i, size: [1.9, 1.2, 1.7] });

// ---------------------------------------------------------------- south east block and courtyard
const SE_EAST = face("w", false, 49.3);
// Courtyard from the ground floor plan (plans.md): paved at the lawn grade (terrain 1.45 to 1.68), open to the lawn on the east
// between u -288 and -295.3, closed by angled patio walls 0.4 m thick. On the west, stone piers stand 0.8 m proud of the block
// with a pair of double doors in a pointed arch between each middle pair. The plan's door line (w 48) is 1.3 m behind the OSM
// face used here (49.3), so the piers stand out from 49.3.
const COURT = { floor: 1.62, wall: 1.05 }; // floor: the door thresholds, at the paving in front of them
const COURT_RING: [number, number][] = [[-283.4, 49.3], [-283.4, 64.6], [-288, 64.6], [-288, 64.9], [-295.3, 64.9], [-295.3, 61.8],
  [-298.8, 58.3], [-298.8, 53.4], [-295.3, 50.1], [-295.3, 49.3]];
pavements.push({ points: COURT_RING, tone: "patio" }); // follows the grade, level with the lawn at the open east side
/** Wall run between two plan points, 0.4 m thick, from below grade to the coping. */
const patioWall = (pts: [number, number][]): void => {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ua, wa] = pts[i]!, [ub, wb] = pts[i + 1]!, length = Math.hypot(ub - ua, wb - wa);
    const deg = Math.atan2(wb - wa, ub - ua) * 180 / Math.PI, turn = deg > 90 ? deg - 180 : deg <= -90 ? deg + 180 : deg;
    strip((ua + ub) / 2, (wa + wb) / 2, length + 0.4, 0.4, 0, COURT.floor + COURT.wall, STONE, turn);
    strip((ua + ub) / 2, (wa + wb) / 2, length + 0.5, 0.52, COURT.floor + COURT.wall, 0.1, "calhounStone", turn);
  }
};
patioWall([[-282.8, 62.0], [-282.8, 64.6], [-288.0, 64.6]]);
patioWall([[-295.3, 50.1], [-298.8, 53.4], [-298.8, 58.3], [-295.3, 61.8], [-295.3, 64.8]]);
for (const u of [-284.3, -287.8, -291.6, -295.3, -298.7]) slabs.push(proud(SE_EAST, u - 0.45, u + 0.45, 0, 6.3, 0.8, STONE));
slabs.push(proud(SE_EAST, -287.35, -283.45, 0, COURT.floor + 0.45, 0.6, STONE)); // low ledge along the north bay (plans.md)
for (const [u, name] of [[-289.7, "Buttrick Hall courtyard north"], [-293.4, "Buttrick Hall courtyard south"]] as const) {
  hoods.push({ ...onFace(SE_EAST, u), y: COURT.floor, width: 2.75, height: 4.1, rise: 1.5, pointed: true, ring: true, frame: 0.36, frameTone: STONE, panel: "divinityDark" });
  doors.push({ name, ...onFace(SE_EAST, u, 0.08), y: COURT.floor, width: 1.8, height: 3.35, pointed: true, arch: 1.0, buttrick: "court" });
}
slabs.push(proud(SE_EAST, -299.15, -283.45, 6.3, 0.8, 0.16, STONE)); // inscription band over the piers
// Big two-storey windows on the upper floors (ge-se: five across, est sizes), plainer ground windows to the south.
for (let i = 0; i < 5; i++) sash(SE_EAST, -286.1 - 3.05 * i, 7.4, 2.2, 7.2, 2);
sash(SE_EAST, -297.0, 2.6, 1.6, 2.6, 2);
// Short south faces of the block. The south door (plans.md, u -301.3, w 43.9 to 45.8) opens over a stair down south: the grade
// falls from 0.76 at the door to 0.42 at the stair foot, and the door sits near the courtyard floor.
doors.push({ name: "Buttrick Hall south entrance", ...onFace(face("u", true, -301.12), 45.1, 0.05), y: 1.45, width: 1.65, height: 2.6, buttrick: "side" });
stairs.push({ u: -301.12, w: 45.1, flip: true, width: 2.0, y0: 0.45, rise: 1.0, light: true, rails: true });
for (const y of [2.4, 6.4, 10.4, 13.8]) {
  if (y > 3) sash(face("u", true, -301.12), 45.3, y, 1.0, 2.6);
  sash(face("u", true, -299.15), 48, y, 1.0, 2.6);
}

// Courtyard gable: crow steps, pointed hood over three lights, two stone piers, glass roofed bay window on the ground floor.
const CG = face("u", true, -283.42), CGC = 54.65, CGE = face("u", true, -283.35); // CGE: the east range face east of the gable
gableFront(CG, CGC, 7.9, 15.9, 3.6, { y: 10.1, width: 4.5, height: 7.2, rise: 2.4 });
lights(CG, CGC, 10.8, 3.0, 3, IN_HOOD);
lights(CG, CGC, 7.2, 2.8, 3);
for (const w of [CGC - 2.95, CGC + 2.95]) for (const [y, h] of [[3.2, 2.6], [7.2, 2.8], [10.8, 3.0]] as const) sash(CG, w, y, 0.9, h);
// Three sided bay window (plans.md): 3.9 m wide at the wall (w 52.4 to 56.3), out to u -285.7 with a 2.2 m flat front and 45
// degree corners, stone between the lights, a stone cornice and a pale glass hipped cap. Stone piers flank it up the gable.
const BAY = { a: 52.4, b: 56.3, front: -285.7, corner: 0.85, sill: COURT.floor + 0.55, top: COURT.floor + 3.35 };
const BAYC = (BAY.a + BAY.b) / 2, BAY_RET = BAY.front + BAY.corner;
for (const w of [BAY.a - 0.22, BAY.b + 0.22]) slabs.push(proud(CG, w - 0.22, w + 0.22, COURT.floor, 10.05, 0.3, STONE));
volumes.push({ u: [BAY.front, -283.3], w: [BAY.a, BAY.b], y0: COURT.floor - 0.05, eave: BAY.top, roof: "flat", roofColor: "membrane", solidWall: "stone", bands: [],
  outline: [[-283.3, BAY.a], [BAY_RET, BAY.a], [BAY.front, BAY.a + BAY.corner], [BAY.front, BAY.b - BAY.corner], [BAY_RET, BAY.b], [-283.3, BAY.b]] });
const bayLight = (u: number, w: number, axis: "u" | "w", flip: boolean, width: number, turn = 0): void => {
  featureWindows.push({ u, w, axis, flip, turn, y: BAY.sill + 0.25, width, height: 2.4, columns: 1, transomFraction: 0.15, trimTone: "buttrickBronze", trim: 0.06, depth: 0.05, glassTone: "buttrickGlass" });
};
for (let i = -1; i <= 1; i++) bayLight(BAY.front, BAYC + i * 0.72, "u", true, 0.56);
for (const s of [-1, 1]) bayLight(BAY.front + BAY.corner / 2, BAYC + s * (BAY.b - BAY.a - BAY.corner) / 2, "u", true, 0.7, -s * 45);
bayLight((BAY_RET - 283.42) / 2, BAY.a, "w", true, 0.7);
bayLight((BAY_RET - 283.42) / 2, BAY.b, "w", false, 0.7);
volumes.push({ u: [BAY.front - 0.12, -283.3], w: [BAY.a - 0.1, BAY.b + 0.1], y0: BAY.top, eave: BAY.top + 0.3, roof: "hip", ridge: 0.9,
  ridgeAlong: "w", solidWall: "stone", glazedHip: true, bands: [] });
// East of the gable: lower bay with two windows a floor and a small metal pent roof (est).
for (const w of [59.6, 61.4]) for (const [y, h] of [[3.2, 2.6], [6.6, 2.7], [10.4, 2.7], [13.9, 2.5]] as const) sash(CGE, w, y, 0.9, h);
slabs.push(proud(CGE, 58.9, 62.3, 9.7, 0.3, 0.8, "garlandBronze"));

// ---------------------------------------------------------------- east face (sv-east.png, web/east-entrance.jpg)
// Three separate lights a bay on four floors, plain brick, light stone base. Entrance at u -251.3 (plans.md).
// The ground floor sills sit at 3.0, about 1.4 over the east lawn (web/east-entrance.jpg reads about 1.7) and level with the
// west face's ground floor; the stone base course runs up to them.
const EAST = face("w", false, 62.4);
const FLOORS: readonly (readonly [number, number])[] = [[3.0, 2.4], [6.3, 2.8], [10.2, 2.8], [13.9, 2.3]];
const BASE_TOP = 2.85;
for (const u of [-280.7, -263.9, -259.7, -255.5, -247.1, -242.9, -238.7]) for (const [y, h] of FLOORS) lights(EAST, u, y, h, 3);
for (const [y, h] of FLOORS.slice(1)) lights(EAST, ENTRY, y, h, 3);
// Stone entrance surround (web/east-entrance.jpg): a stone face with a stepped pointed arch open onto the recess, buttress piers
// rising beside the window above, the incised name panel between the arch and that window. The recess has a stone floor.
hoods.push({ ...onFace(EAST, ENTRY), y: ENTRY_Y - 0.1, width: 4.6, height: 6.15 - ENTRY_Y + 0.1, pointed: true, frameTone: STONE,
  opening: { width: RECESS.u[1] - RECESS.u[0], spring: 2.0, height: 3.15, orders: 2, step: 0.16, depthStep: 0.1, soffit: 1.0 } });
slabs.push(proud(EAST, ENTRY - 2.45, ENTRY - 1.85, 0, 7.6, 0.5, STONE), proud(EAST, ENTRY + 1.85, ENTRY + 2.45, 0, 7.6, 0.5, STONE),
  proud(EAST, ENTRY - 1.6, ENTRY + 1.6, 5.45, 0.53, 0.3, "calhounStone"));
signs.push({ ...onFace(EAST, ENTRY, 0.31), y0: 5.49, width: 3.0, height: 0.45, text: "BUTTRICK HALL", bg: "#d9d3c4", fg: "#6e675a", fontScale: 0.9 });
pavements.push({ points: [[RECESS.u[0], RECESS.back], [RECESS.u[1], RECESS.back], [RECESS.u[1], 62.5], [RECESS.u[0], 62.5]], y: ENTRY_Y, tone: "patio", foundation: true });
doors.push({ name: "Buttrick Hall east entrance", ...onFace(face("w", false, RECESS.back), ENTRY, 0.05), y: ENTRY_Y, width: 1.75, height: 2.95, pointed: true, arch: 0.75, buttrick: "entrance" });
// Splayed stone wing walls from the recess mouth (plans.md: about 5 m tip to tip, 2 m out from the face), low with a coping.
for (const s of [-1, 1]) {
  const ua = ENTRY + s * 2.0, wa = 62.75, ub = ENTRY + s * 2.6, wb = 64.4, deg = Math.atan2(wb - wa, ub - ua) * 180 / Math.PI;
  const turn = deg > 90 ? deg - 180 : deg < -90 ? deg + 180 : deg, length = Math.hypot(ub - ua, wb - wa);
  slabs.push({ u: [(ua + ub) / 2 - length / 2, (ua + ub) / 2 + length / 2], w: [(wa + wb) / 2 - 0.18, (wa + wb) / 2 + 0.18], h: 0.75, onGround: true, rise: -0.3, tone: STONE, turn, cap: true, capTone: "calhounStone" });
}
// Cornice shelf over the name panel and stone mullions between the three lights above it (web/east-entrance.jpg).
slabs.push(proud(EAST, ENTRY - 1.85, ENTRY + 1.85, 5.98, 0.17, 0.45, STONE));
for (const m of [-0.575, 0.575]) slabs.push(proud(EAST, ENTRY + m - 0.15, ENTRY + m + 0.15, FLOORS[1]![0], FLOORS[1]![1], 0.08, STONE));
// Clipped hedges either side of the walk (web/east-entrance.jpg), est 1.2 m tall and 4 m long, outside the wing walls.
for (const side of [-1, 1]) for (const k of [0, 1, 2]) shrubs.push({ u: ENTRY + side * (3.4 + 1.3 * k), w: 63.6, size: [1.5, 1.4, 1.5] });

// ---------------------------------------------------------------- statue plaza (user-statue-front.png, plans.md)
// A brick walk runs east from the door to the Harold Stirling Vanderbilt statue (Google Maps place, u -252.0, w 98.3): grey
// stone paving with brick bands along both sides and across its west end, a dark granite square under the pedestal, iron
// fences flanking the plaza and the walk, hedges behind them. The plaza stops at the north south sidewalk at w 106; the walk
// crosses the w 75 sidewalk. src/world/buttrickStatue.ts draws the bronze and its tapered granite pedestal with the gilt name;
// the core below only stops players and stays hidden inside that pedestal.
const STATUE = { u: -252.0, w: 98.3, core: 2.1, half: 0.42, slab: 0.88 }, PC = -251.6, PLAZA_W: [number, number] = [92.5, 105.2];
const band = (u0: number, u1: number, w0: number, w1: number, tone: PavementTone): void => {
  pavements.push({ tone, points: [[u0, w0], [u1, w0], [u1, w1], [u0, w1]] });
};
band(ENTRY - 1.4, ENTRY + 1.4, 62.5, 91.6, "redBrick");
band(PC - 3.5, PC + 3.5, 91.6, PLAZA_W[0], "redBrick");
// The grey slabs leave a hole for the dark granite square under the pedestal, so the two never share a surface.
const SQ_U: [number, number] = [STATUE.u - STATUE.slab, STATUE.u + STATUE.slab], SQ_W: [number, number] = [STATUE.w - STATUE.slab, STATUE.w + STATUE.slab];
band(PC - 2.6, PC + 2.6, PLAZA_W[0], SQ_W[0], "promenade");
band(PC - 2.6, SQ_U[0], ...SQ_W, "promenade");
band(SQ_U[1], PC + 2.6, ...SQ_W, "promenade");
band(PC - 2.6, PC + 2.6, SQ_W[1], PLAZA_W[1], "promenade");
band(...SQ_U, ...SQ_W, "deck");
for (const s of [-1, 1]) {
  band(Math.min(PC + s * 2.6, PC + s * 3.5), Math.max(PC + s * 2.6, PC + s * 3.5), PLAZA_W[0], PLAZA_W[1], "redBrick");
  band(Math.min(PC + s * 3.5, PC + s * 4.7), Math.max(PC + s * 3.5, PC + s * 4.7), 91.6, PLAZA_W[1], "promenade");
}
slabs.push({ u: [STATUE.u - STATUE.half, STATUE.u + STATUE.half], w: [STATUE.w - STATUE.half, STATUE.w + STATUE.half], h: STATUE.core, onGround: true, tone: "buttrickGranite" });
for (const s of [-1, 1]) {
  fences.push({ points: [[PC + s * 4.95, 104.6], [PC + s * 4.95, 91.4], [PC + s * 1.75, 91.4], [PC + s * 1.75, 80]], height: 1.1, pitch: 0.14, tone: "iron" });
  for (let k = 0; k < 6; k++) shrubs.push({ u: PC + s * 6.1, w: 93 + 2.1 * k, size: [1.6, 1.5, 2.0] });
  for (let k = 0; k < 5; k++) shrubs.push({ u: PC + s * 2.9, w: 81.2 + 2.0 * k, size: [1.4, 1.3, 1.8] });
}

// East gables on both OSM bumps: crow steps, pointed hood over three lights on the top floor, three lights and two singles below.
for (const [c, eave, wall] of [[-273.34, 17, 63.49], [-228.97, 16.9, 63.48]] as const) {
  const f = face("w", false, wall);
  gableFront(f, c, 9.5, eave, c > -250 ? 2.8 : 2.6, { y: 13.3, width: 4.6, height: 5.5, rise: 2.4 });
  lights(f, c, 13.9, 2.3, 3, IN_HOOD);
  for (const [y, h] of FLOORS.slice(0, 3)) lights(f, c, y, h, 3);
  for (const s of [-3.4, 3.4]) for (const [y, h] of FLOORS) sash(f, c + s, y, 0.9, h);
}
// est: iron fence round the planting at the north east corner (sv-east).
fences.push({ points: [[-237, 66.3], [-221.2, 66.3], [-221.2, 61.6]], height: 1.15, pitch: 0.13, tone: "iron" });

// ---------------------------------------------------------------- north end (sv-north.png, ge-ne.png)
// North block: crow-stepped gable, pointed hood over a pair, pairs and singles below, stone base.
const NB = face("u", false, -217.9), NBC = 54.37;
// sv-north: two separate lights in the hood, three separate lights on each of the two floors below.
gableFront(NB, NBC, 10.44, 16.9, 3, { y: 11.6, width: 4.0, height: 7.2, rise: 2.2 });
lights(NB, NBC, 12.6, 3.0, 2, IN_HOOD);
for (const [y, h] of FLOORS.slice(0, 2)) lights(NB, NBC, y, h, 3);
for (const s of [-3.6, 3.6]) for (const [y, h] of FLOORS) sash(NB, NBC + s, y, 0.9, h);
for (const [y, h] of FLOORS) sash(face("w", true, 49.15), -221.3, y, 1.8, h, 2);
for (const [y, h] of FLOORS) sash(face("u", false, -224.24), 61.5, y, 1.0, h);
// West wing north gable: tall pointed window over two floors of lights (ge-ne, sv-north), est sizes.
const NP = face("u", false, -232.55), NPC = 40.6;
parapetGables.push({ ...onFace(NP, NPC), width: 12.7, eave: 17.8, rise: 1.9, above: 1.2, apex: 1.0, kneeler: [0.8, 1.1], tone: GABLE_BRICK });
archGlass(NP, NPC, 9.4, 3.6, 8.9, 1.9, 3); // sill clear of the second floor lights below, crown unchanged at 18.3
for (const [y, h] of FLOORS.slice(0, 2)) sash(NP, NPC, y, 2.7, h, 3);
for (const [y, h] of FLOORS) sash(NP, NPC - 4.3, y, 1.0, h); // the north side door and its tall window take the east bay
// West service door of the north pavilion (user-areaway-north-end-night): ONE flush brown metal leaf at grade beside the corner
// pier, which is faced in cream ashlar to about 3 m and stands proud of the door, with the red FDC sign on it.
const NP_WEST = face("w", true, 34.25);
doors.push({ ...onFace(NP_WEST, -233.95, 0.05), y: 0.62, width: 1.0, height: 2.25, buttrick: "metal" }); // sill just over the grade (0.6)
slabs.push({ ...proud(NP_WEST, -233.3, -232.5, -0.6, 3.6, 0.3, STONE), ashlar: true });
signs.push({ ...onFace(NP_WEST, -232.9, 0.31), y0: 1.85, width: 0.4, height: 0.2, text: "FDC", bg: "#c8302a", fg: "#ffffff", fontScale: 0.85 });
for (const [y, h] of FLOORS.slice(1)) sash(NP_WEST, -234.3, y, 1.0, h);
// Short curved walk from the service door round the ivy bed at the north end of the areaway to the west walk (est), and a bollard.
walks.push({ points: [[-233.95, 34.1], [-234.0, 32.3], [-234.7, 30.6], [-236.0, 29.2], [-237.6, 28.3]], width: 1.7, tone: "sidewalk" });
// est: black bollards at the edge of the walk west of the areaway, the last where the walk curves to the service door (sv-west,
// lower left; user-areaway-north-end-night).
for (const [u, w] of [[-244, 28.3], [-240.5, 28.3], [-238.7, 29.7]] as const) slabs.push({ u: [u - 0.1, u + 0.1], w: [w - 0.1, w + 0.1], h: 1.1, tone: "iron" });
// North side door (plans.md, user-side-ramp.png): on the pavilion's north face at the inside corner, facing north, reached by ONE
// curved railed ramp that runs along the north block and the pavilion end from the north walk (terrain 1.02 at its foot).
const NE_WEST = face("w", true, 46.94), N_LAND = 1.85, N_DOOR = 45.0;
// The pavilion's west gable end over the corner is a crow-stepped parapet like its east end (sv-north), so no bare roof edge
// hangs over the re-entrant corner.
parapetGables.push({ ...onFace(NE_WEST, -228.97), width: 9.46, eave: 16.9, rise: 2.8, above: 1.0, apex: 0.9, kneeler: [0.75, 1.0], tone: GABLE_BRICK });
doors.push({ name: "Buttrick Hall north entrance", ...onFace(NP, N_DOOR, 0.05), y: N_LAND, width: 1.8, height: 2.5, buttrick: "pair" });
for (const [y, h] of FLOORS) sash(NE_WEST, -228.5, y, 2.2, h, 2);
for (const u of [-231.8, -225.4]) for (const [y, h] of FLOORS) sash(NE_WEST, u, y, 0.9, h);
// Glazed double doors in dark frames, a dark spandrel over them, and a tall grid of glass rising through the floors above
// (user-north-ramp-night).
slabs.push(proud(NP, N_DOOR - 1.0, N_DOOR + 1.0, N_LAND + 2.55, 0.75, 0.06, "stadiumCharcoal"));
for (let k = 0; k < 4; k++) featureWindows.push({ ...onFace(NP, N_DOOR), y: N_LAND + 3.4 + 2.85 * k, width: 2.0, height: 2.7, columns: 4, transomFraction: 0.35,
  trimTone: "iron", trim: 0.09, depth: 0.05, glassTone: "buttrickGlass" });
// ONE smooth curved ramp, no steps (user-north-ramp-night, user-side-ramp.png): from the north walk (terrain 1.02) it runs south
// past the north block, sweeps right (west) where the pavilion steps out, and comes level into the door. Its centre is a cubic
// curve sampled every 0.8 m or so; it climbs evenly by length, with a level landing at the door. Curbs and railings both sides.
const RAMP_CURVE: [number, number][] = [[-212.4, 47.6], [-219.5, 47.9], [-221.5, 45.45], [-230.4, 45.55]];
const rampFoot = 1.02, RAMP_SAMPLES = 24;
const rampPts: [number, number][] = [...Array.from({ length: RAMP_SAMPLES + 1 }, (_, i): [number, number] => {
  const t = i / RAMP_SAMPLES, k = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
  return [0, 1].map((a) => RAMP_CURVE.reduce((sum, p, j) => sum + p[a]! * k[j]!, 0)) as [number, number];
}), [-231.4, 45.25], [-232.5, 45.0]];
const rampRun = rampPts.slice(1, RAMP_SAMPLES + 1).reduce((acc, p, i) => [...acc, acc[i]! + Math.hypot(p[0] - rampPts[i]![0], p[1] - rampPts[i]![1])], [0]);
pathRamps.push({ width: 1.8, rails: true, tone: "olinConcrete", curbTone: "patio",
  points: rampPts.map(([u, w], i) => [u, w, i <= RAMP_SAMPLES ? rampFoot + (N_LAND - rampFoot) * rampRun[i]! / rampRun[RAMP_SAMPLES]! : N_LAND]) });
// est: black bike racks along the foot of the north block, east of the ramp (sv-north, left), a hoop every 0.9 m.
// Each hoop is two thin legs and a top bar, so the row stays see-through end on.
for (let i = 0; i < 12; i++) {
  const w: [number, number] = [56.5 + 0.9 * i, 56.55 + 0.9 * i];
  slabs.push({ u: [-215.9, -215.85], w, h: 0.85, tone: "iron" }, { u: [-215.15, -215.1], w, h: 0.85, tone: "iron" },
    { u: [-215.9, -215.1], w, onGround: true, rise: 0.8, h: 0.05, tone: "iron" });
}
// The railed flight past the south east corner in sv-south is left out: the terrain there is flat (0.6 to 0.9), so a 1 m flight
// would end in the air. See the fit report.

// ---------------------------------------------------------------- light stone base course (sv-east, sv-north, south-courtyard.jpg)
const BASE_RUNS: readonly (readonly [Face, number, number])[] = [
  [EAST, -283.35, -278.1], [EAST, -268.58, ENTRY - 2.45], [EAST, ENTRY + 2.45, -233.7],
  [face("w", false, 63.49), -278.1, -268.58], [face("w", false, 63.48), -233.7, -224.24],
  [face("u", false, -224.24), 59.58, 63.48], [face("w", false, 59.59), -224.24, -217.9], [NB, 49.15, 59.59],
  [face("w", true, 49.15), -224.66, -217.9], [NP, 34.25, N_DOOR - 1.05], [NP, N_DOOR + 1.05, 46.94], [NE_WEST, -232.55, -224.66],
  // Short returns where the two east gable bumps step out of the east face (brick ran down to grade there).
  [face("u", true, -278.1), 62.4, 63.49], [face("u", false, -268.58), 62.4, 63.49], [face("u", true, -233.7), 62.4, 63.48],
];
// The east and north grades sit 1.1 to 1.7 over the base, so the course runs up to the ground floor sills to show about 1.3 m.
for (const [f, a, b] of BASE_RUNS) slabs.push(proud(f, a, b, -0.6, BASE_TOP + 0.6, 0.1, STONE));
for (const [a, b] of [[50.7, BAY.a - 0.44], [BAY.b + 0.44, 58.6]] as const) slabs.push(proud(CG, a, b, COURT.floor, 1.0, 0.1, STONE));
slabs.push(proud(CGE, 58.6, 62.4, COURT.floor, 1.0, 0.1, STONE));

export const BUTTRICK: Massing = {
  grid: 5.7, baseH: 1.8, baseTone: "stone", volumes, slabs, stairs, pathRamps, doors, featureWindows, hoods, parapetGables, fences, pavements,
  signs, shrubs, walks,
};
