import type { ArchHood, FeatureWindow, FittedDoor, Massing, Pavement, Ramp, Slab, SlabTone, Stair, Volume } from "./buildingSpecs";
import { bronzeTrees, lawnStone, plazaCourses, plazaKit, plazaPavements, plazaSeats, plazaStone, plazaWalls, walkBeds, walkPlants } from "./libraryPlaza";

/**
 * Jean & Alexander Heard Library ("Central Library", way/544413710).
 * Grid 5.6 deg: +u runs north-ish along the main axis, +w runs east toward 21st Ave S (-w faces Library Lawn).
 * Heights are in meters above baseY (-5.937 m at the NE 21st Ave corner; terrain rises 6.99 m to Library Lawn).
 *
 * Registered from:
 * - OSM footprint (public/world/buildings.json, way/544413710) and paths (public/world/paths.json)
 * - 0.5 m USGS LiDAR CHM (data/lidar/out/building-chm.json)
 * - Vanderbilt Ready floor plans (data/reference/central-library/plans.md, Floors SL0..9)
 * - 16 reference photos (data/reference/central-library/README.md)
 */

const GRID = 5.6;
const BRICK_FACADE = "brick_library_plain";
const CONCRETE_FACADE = "concrete_library_plain";
const LIME_FACADE = "limestone_calhoun";

const LIME_TOP = 7.8; // top of limestone ground storey (exposed on E sloping N/S wings)
const WEST_WING_EAVE = 16.5; // lower projecting NW/SW banner arms stepping cleanly below main cornice & towers
const WING_EAVE = 17.6; // LiDAR height of main N/S brick wings and W 2-storey cornice
const WING_EAST_EAVE = 16.6; // LiDAR lower east bay of N/S wings (16.3-17.1 m)
const SPINE_EAVE = 20.7; // LiDAR N/S central spine ridge/parapet (20.5-21.0 m)
const MAIN_EAVE = 20.1; // LiDAR 1941 main grey membrane roof
const TOWER_EAVE = 24.4; // LiDAR 4 corner brick towers (24.1-24.6 m)
const FLOWERS_EAVE = 22.0; // LiDAR 1969 concrete Flowers Wing roof
const PENTHOUSE_EAVE = 24.2; // LiDAR 1969 concrete penthouse (~2.2 m above Flowers roof)
const DECK_Y = 3.7; // 2nd-floor east 21st Ave terrace deck, North Plaza 200PA, South Plaza 200PB

type Face = { axis: "u" | "w"; at: number; flip: boolean };

const flat = (u: [number, number], w: [number, number], eave: number, extra: Partial<Volume> = {}): Volume => ({
  u, w, eave, roof: "flat", bands: [], ...(extra.facade ? { blankFacade: extra.facade } : {}), ...extra,
});

const box = (u: [number, number], w: [number, number], y0: number, h: number, tone: SlabTone, extra: Partial<Slab> = {}): Slab => ({
  u, w, y0, h, tone, ...extra,
});

const onFace = (f: Face, span: [number, number], y0: number, h: number, depth: number, tone: SlabTone, inset = 0): Slab => {
  const d: [number, number] = f.flip ? [f.at - depth - inset, f.at - inset] : [f.at + inset, f.at + depth + inset];
  return f.axis === "u" ? box(d, span, y0, h, tone) : box(span, d, y0, h, tone);
};

// Stacked limestone base (0..7.8) + brick upper storey (7.8..eave) for E-sloping 1941 wings.
function brickWingVolumes(u: [number, number], w: [number, number], eave: number, roofColor: Volume["roofColor"] = "gravel"): Volume[] {
  return [
    flat(u, w, LIME_TOP, { facade: LIME_FACADE, roofColor: "membrane" }),
    flat(u, w, eave, { y0: LIME_TOP, facade: BRICK_FACADE, roofColor, coping: true }),
  ];
}

// Full-height brick from ground up (for W Library Lawn elevations where brick meets slim water-table sill at grade).
function allBrickVolume(u: [number, number], w: [number, number], eave: number, roofColor: Volume["roofColor"] = "gravel"): Volume {
  return flat(u, w, eave, { facade: BRICK_FACADE, roofColor, coping: true });
}

// Projecting 3-sided polygonal bay window (chamfered octagonal prism embedded in the wing wall).
function bayVolumes(u: [number, number], w: [number, number], y0: number, eave: number, chamfer = 0.85): Volume[] {
  return y0 === 0
    ? [
        flat(u, w, LIME_TOP, { facade: LIME_FACADE, chamfer, roofColor: "membrane" }),
        flat(u, w, eave, { y0: LIME_TOP, facade: BRICK_FACADE, chamfer, roofColor: "gravel", coping: true }),
      ]
    : [flat(u, w, eave, { y0, facade: BRICK_FACADE, chamfer, roofColor: "gravel", coping: true })];
}

const volumes: Volume[] = [
  // ---- 1941 West Brick Block ----
  // North wing (full brick W banner arm 223.2..237.6 + limestone-base E wing 237.6..267.8)
  allBrickVolume([-233.0, -223.3], [223.2, 237.6], WEST_WING_EAVE),
  ...brickWingVolumes([-233.0, -223.3], [237.6, 250.4], SPINE_EAVE),
  ...brickWingVolumes([-233.0, -223.3], [250.4, 261.0], WING_EAVE),
  ...brickWingVolumes([-233.0, -223.3], [261.0, 267.8], WING_EAST_EAVE),
  ...bayVolumes([-223.3, -221.4], [244.0, 249.2], 0, WING_EAVE), // North polygonal bay (Ready Floor 4/6)
  ...bayVolumes([-231.2, -225.8], [267.8, 269.4], LIME_TOP, WING_EAST_EAVE, 0.75), // North wing east oriel

  // South wing (full brick W banner arm 222.8..237.6 + limestone-base E wing 237.6..266.6)
  allBrickVolume([-279.5, -270.1], [222.8, 237.6], WEST_WING_EAVE),
  ...brickWingVolumes([-279.5, -270.1], [237.6, 250.4], SPINE_EAVE),
  ...brickWingVolumes([-279.5, -270.1], [250.4, 261.0], WING_EAVE),
  ...brickWingVolumes([-279.5, -270.1], [261.0, 266.6], WING_EAST_EAVE),
  ...bayVolumes([-281.4, -279.5], [244.0, 249.2], 0, WING_EAVE), // South polygonal bay (sv-south-walk, Ready Floor 4/6)
  ...bayVolumes([-277.4, -272.0], [266.6, 268.2], LIME_TOP, WING_EAST_EAVE, 0.75), // South wing east oriel

  // Central West 2-storey reading room bar (full brick down to slim water-table sill)
  allBrickVolume([-263.4, -239.8], [229.2, 231.4], WING_EAVE, "membrane"),

  // Central main 1941 roof block set behind west attic stepped parapet (w 231.5..263.5) + attic frieze & Step 1 (17.6..21.5)
  allBrickVolume([-270.1, -233.0], [231.5, 263.5], MAIN_EAVE, "membrane"),
  flat([-263.4, -239.8], [230.5, 231.6], 21.5, { y0: 17.6, facade: BRICK_FACADE, roofColor: "gravel", coping: true }),

  // Four corner brick towers (W pair full brick down to water-table sill; E pair limestone base)
  allBrickVolume([-240.0, -233.0], [229.2, 237.6], TOWER_EAVE), // NW tower
  allBrickVolume([-270.1, -263.2], [229.2, 237.6], TOWER_EAVE), // SW tower
  ...brickWingVolumes([-240.0, -233.0], [252.5, 260.5], TOWER_EAVE), // NE tower
  ...brickWingVolumes([-270.1, -263.2], [252.5, 260.5], TOWER_EAVE), // SE tower

  // Central brick penthouse & small west roof monitors (maps-overhead.png, Ready Floor 9; set back behind west parapet)
  flat([-251.6, -246.4], [244.8, 251.2], 24.3, { y0: MAIN_EAVE, facade: BRICK_FACADE, roofColor: "membrane", coping: true }),
  flat([-261.4, -258.4], [239.2, 242.0], 22.1, { y0: MAIN_EAVE, facade: BRICK_FACADE, roofColor: "membrane", coping: true }),
  flat([-244.6, -241.6], [239.2, 242.0], 22.1, { y0: MAIN_EAVE, facade: BRICK_FACADE, roofColor: "membrane", coping: true }),

  // ---- 1969 East Concrete Flowers Wing (u -269.3..-233.8, w 262.6..290.8) ----
  // Recessed 2nd-floor glazed terrace storey under cantilever + flush North Lobby vestibule (u -237.0..-233.8)
  flat([-266.2, -237.0], [262.6, 287.6], 7.5, { y0: DECK_Y, solidWall: "libraryDarkGlass", roofColor: "membrane" }),
  flat([-237.0, -233.8], [266.5, 279.2], 7.5, { y0: DECK_Y, solidWall: "libraryDarkGlass", roofColor: "membrane" }),
  // Cantilevered 3-floor precast concrete grid box
  flat([-269.3, -233.8], [262.6, 290.8], WING_EAVE, { y0: 7.5, facade: CONCRETE_FACADE, roofColor: "membrane" }),
  // Recessed clerestory glazing behind vertical concrete fins
  flat([-268.4, -234.7], [262.6, 289.9], 20.5, { y0: WING_EAVE, solidWall: "libraryDarkGlass", roofColor: "membrane" }),
  // Top overhanging concrete fascia / parapet (0.5 m proud of grid) with coping and brown gravel roof
  flat([-269.8, -233.3], [262.1, 291.3], FLOWERS_EAVE, { y0: 20.5, facade: CONCRETE_FACADE, roofColor: "gravel", coping: true }),
  // Centered rooftop penthouse (LiDAR 25.2 m)
  flat([-260.0, -244.5], [265.9, 275.4], PENTHOUSE_EAVE, { y0: FLOWERS_EAVE, facade: CONCRETE_FACADE, roofColor: "gravel", coping: true }),
];

const slabs: Slab[] = [];
const featureWindows: FeatureWindow[] = [];

// ---- 1941 Brick Facade Trim, Stepped Parapet & Gothic Windows ----
const WEST_CENTER: Face = { axis: "w", at: 229.2, flip: true };

// Continuous limestone cornice above the 2-storey west reading room & stone bands on the towers
slabs.push(onFace(WEST_CENTER, [-263.4, -239.8], 17.2, 0.45, 0.25, "limestone"));
for (const uBand of [[-240.1, -232.9], [-270.2, -263.1]] as [number, number][]) {
  for (const yBand of [17.2, 21.1, 23.9]) {
    slabs.push(box(uBand, [229.0, 237.8], yBand, 0.35, "limestone"));
  }
  for (const yBand of [21.1, 23.9]) {
    slabs.push(box(uBand, [252.3, 260.7], yBand, 0.35, "limestone"));
  }
}

// Slim limestone water-table sills at lawn grade on West front + E-side wing cornice bands
slabs.push(
  box([-270.2, -232.9], [229.02, 229.45], 7.32, 0.22, "limestone"),
  box([-233.1, -223.1], [223.02, 237.7], 7.32, 0.22, "limestone"),
  box([-279.6, -269.9], [222.62, 237.7], 7.32, 0.22, "limestone"),
  box([-233.2, -223.1], [223.0, 237.65], 14.7, 0.3, "limestone"), // about 1.7 m under the coping in the photo from the walk
  box([-279.7, -269.9], [222.6, 237.65], 15.85, 0.3, "limestone"),
  box([-233.2, -223.1], [237.55, 268.0], LIME_TOP - 0.3, 0.3, "limestone"),
  box([-279.7, -269.9], [237.55, 266.8], LIME_TOP - 0.3, 0.3, "limestone"),
  box([-233.2, -223.1], [237.55, 261.2], 16.4, 0.35, "limestone"),
  box([-279.7, -269.9], [237.55, 261.2], 16.4, 0.35, "limestone"),
  box([-233.2, -223.1], [260.8, 268.0], 15.7, 0.3, "limestone"),
  box([-279.7, -269.9], [260.8, 266.8], 15.7, 0.3, "limestone"),
);

// Limestone coping cap on 1941 central rooftop penthouse & stepped brick parapet on West attic line
slabs.push(box([-251.75, -246.25], [244.65, 251.35], 24.3, 0.22, "limestone"));
slabs.push(box([-263.48, -239.72], [230.4, 231.65], 21.5, 0.22, "limestone"));
slabs.push(box([-263.45, -239.75], [230.42, 231.55], 19.65, 0.22, "limestone"));
const PARAPET_STEPS: [number, number, number, number][] = [
  [-260.2, -243.0, 21.5, 1.25],
  [-256.0, -247.2, 22.75, 1.1],
];
for (const [u0, u1, y0, h] of PARAPET_STEPS) {
  slabs.push(box([u0, u1], [230.5, 231.4], y0, h, "libraryBrick"));
  slabs.push(box([u0 - 0.08, u1 + 0.08], [230.4, 231.5], y0 + h, 0.22, "limestone"));
}

// 13 evenly spaced dark recessed attic clerestory windows along West reading-room frieze
for (let i = 0; i < 13; i++) {
  const u = -261.8 + i * (20.6 / 12);
  featureWindows.push({
    u, w: 230.5, axis: "w", flip: true, y: 18.2, width: 0.56, height: 0.78,
    columns: 1, depth: 0.14, trimTone: "iron", glassTone: "libraryDarkGlass",
  });
}

// Central West 2-storey reading room bays (7 bays on upper Floor 6; 6 flanking bays + Gothic portal on Floor 4)
const WEST_BAYS: { u: number; wide: boolean; lower: boolean }[] = [
  { u: -241.5, wide: false, lower: true },
  { u: -244.7, wide: true, lower: true },
  { u: -247.8, wide: false, lower: true },
  { u: -251.5, wide: true, lower: false }, // centered above Gothic portal 400VB
  { u: -255.2, wide: false, lower: true },
  { u: -258.3, wide: true, lower: true },
  { u: -261.5, wide: false, lower: true },
];
for (const b of WEST_BAYS) {
  const width = b.wide ? 2.75 : 1.85, columns = b.wide ? 3 : 2;
  featureWindows.push({
    u: b.u, w: 229.2, axis: "w", flip: true, y: 12.85, width, height: 3.3,
    columns, profile: "sash", trimTone: "limestone",
  });
  if (b.lower) {
    featureWindows.push({
      u: b.u, w: 229.2, axis: "w", flip: true, y: 8.35, width, height: 3.05,
      columns, profile: "sash", trimTone: "limestone",
    });
  }
  if (b.wide) {
    slabs.push(onFace(WEST_CENTER, [b.u - width / 2, b.u + width / 2], 11.45, 1.35, 0.12, "limestone"));
  }
}

// Splayed stone/brick jambs and flanking Gothic piers around West Main Portal 400VB
for (const side of [-1, 1]) {
  slabs.push(box([-251.5 + side * 2.05 - 0.3, -251.5 + side * 2.05 + 0.3], [228.5, 229.2], 7.45, 5.4, "limestone"));
  slabs.push(box([-251.5 + side * 2.05 - 0.18, -251.5 + side * 2.05 + 0.18], [228.65, 229.1], 12.85, 0.7, "limestone"));
}

// NW & SW Tower West Faces (tall Gothic traceried lancet + carved spandrel + lower 2-light window + carved limestone corner door frames)
for (const [gothicU, doorU, innerU] of [[-236.2, -234.05, -238.5], [-266.95, -269.1, -264.65]] as [number, number, number][]) {
  const towerMid = (gothicU + innerU) / 2;
  slabs.push(onFace(WEST_CENTER, [gothicU - 0.65, gothicU + 0.65], 12.0, 1.7, 0.14, "limestone")); // carved spandrel linking lancet & lower window
  // Limestone jambs & lintel + recessed dark wood/iron door leaf for NW & SW tower corner entrances
  slabs.push(
    onFace(WEST_CENTER, [doorU - 0.92, doorU + 0.92], 9.3, 0.28, 0.16, "limestone"),
    onFace(WEST_CENTER, [doorU - 0.92, doorU - 0.68], 6.8, 2.5, 0.14, "limestone"),
    onFace(WEST_CENTER, [doorU + 0.68, doorU + 0.92], 6.8, 2.5, 0.14, "limestone"),
    onFace(WEST_CENTER, [doorU - 0.68, doorU + 0.68], 6.8, 2.5, 0.06, "door"),
    onFace(WEST_CENTER, [doorU - 0.05, doorU + 0.05], 6.8, 2.5, 0.09, "iron"),
  );
  featureWindows.push(
    { u: gothicU, w: 229.2, axis: "w", flip: true, y: 13.7, width: 1.4, height: 4.1, arch: 0.85, columns: 2, lancets: true, profile: "tracery", trimTone: "limestone" },
    { u: gothicU, w: 229.2, axis: "w", flip: true, y: 9.45, width: 1.25, height: 2.55, columns: 2, profile: "sash", trimTone: "limestone" },
    { u: towerMid, w: 229.2, axis: "w", flip: true, y: 21.7, width: 1.15, height: 1.65, columns: 1, profile: "sash", trimTone: "limestone" },
    { u: innerU, w: 229.2, axis: "w", flip: true, y: 12.6, width: 1.0, height: 1.85, columns: 1, profile: "sash", trimTone: "limestone" },
    { u: innerU, w: 229.2, axis: "w", flip: true, y: 8.4, width: 1.0, height: 1.75, columns: 1, profile: "sash", trimTone: "limestone" },
    { u: doorU, w: 229.2, axis: "w", flip: true, y: 15.6, width: 0.9, height: 1.45, columns: 1, profile: "sash", trimTone: "limestone" },
  );
}

// NW & SW Forecourt Return Stacked Windows (on inward walls u -233.0 & u -270.1 facing center plaza) + West Banner Walls (w 223.2 & w 222.8)
featureWindows.push(
  { u: -233.0, w: 226.2, axis: "u", flip: true, y: 8.4, width: 2.35, height: 2.8, columns: 3, profile: "sash", trimTone: "limestone" },
  { u: -233.0, w: 226.2, axis: "u", flip: true, y: 12.1, width: 2.35, height: 2.8, columns: 3, profile: "sash", trimTone: "limestone" },
  { u: -270.1, w: 226.0, axis: "u", flip: false, y: 8.4, width: 2.35, height: 2.8, columns: 3, profile: "sash", trimTone: "limestone" },
  { u: -270.1, w: 226.0, axis: "u", flip: false, y: 12.1, width: 2.35, height: 2.8, columns: 3, profile: "sash", trimTone: "limestone" },
);
// Hanging dark-green Vanderbilt Library banners & black iron brackets on the SW west face
for (const u of [-277.6, -274.8, -272.0]) {
  slabs.push(box([u - 0.55, u + 0.55], [222.7, 222.82], 10.75, 3.9, "umbrellaGreen"));
  slabs.push(box([u - 0.72, u + 0.72], [222.6, 222.84], 14.65, 0.14, "iron"));
}
// NW arm west face as it stands in the 2026-12 photo from the walk: no banners, two rows of black bracket arms with a small lamp on the end,
// a double stone course at eye level, a brick pier near the south corner and a green copper downpipe with a leader head at each end.
const NW_FACE: Face = { axis: "w", at: 223.2, flip: true };
for (const y of [10.7, 14.1]) for (let i = 0; i < 7; i++) {
  const u = -230.6 + i * 1.02, long = i % 3 === 1 ? 0.95 : 0.5;
  slabs.push(onFace(NW_FACE, [u - 0.025, u + 0.025], y, 0.05, long, "iron"));
  slabs.push(onFace(NW_FACE, [u - 0.09, u + 0.09], y - 0.09, 0.2, 0.2, "iron", long - 0.2));
}
slabs.push(onFace(NW_FACE, [-232.9, -223.4], 8.12, 0.16, 0.14, "limestone"));
slabs.push(onFace(NW_FACE, [-232.9, -223.4], 8.34, 0.12, 0.09, "limestone"));
slabs.push({ u: [-232.0, -231.5], w: [223.02, 223.3], y0: 5, h: WEST_WING_EAVE - 5, facade: BRICK_FACADE });
for (const y of [8.1, 12.4, 14.66]) slabs.push(onFace(NW_FACE, [-232.06, -231.44], y, 0.36, 0.22, "limestone"));
for (const u of [-232.6, -223.75]) {
  slabs.push(onFace(NW_FACE, [u - 0.06, u + 0.06], 6.6, 8.9, 0.13, "verdigris", 0.03));
  slabs.push(onFace(NW_FACE, [u - 0.17, u + 0.17], 15.3, 0.42, 0.3, "verdigris"));
  slabs.push(onFace(NW_FACE, [u - 0.11, u + 0.11], 15.05, 0.27, 0.2, "verdigris"));
}
// Stone-framed SW Patio Door centered beneath the SW banners (u -274.8, w 222.8, y 7.97) + double bins
slabs.push(
  box([-275.78, -273.82], [222.62, 222.84], 10.3, 0.3, "limestone"),
  box([-275.78, -275.52], [222.64, 222.84], 7.97, 2.35, "limestone"),
  box([-274.08, -273.82], [222.64, 222.84], 7.97, 2.35, "limestone"),
  box([-275.52, -274.08], [222.74, 222.86], 7.97, 2.35, "door"),
  box([-274.84, -274.76], [222.7, 222.84], 7.97, 2.35, "iron"),
  box([-276.45, -275.9], [222.15, 222.75], 7.97, 0.88, "iron"),
);

// North & South Wing Long Faces (Ready Floor 2/4/6 bays: limestone ground floor + 2 brick floors)
const WING_WINDOW_W = [226.4, 230.8, 235.2, 240.4, 252.6, 256.8, 260.2, 264.2];
for (const [uFace, flip] of [[-223.3, false], [-279.5, true]] as [number, boolean][]) {
  for (const w of WING_WINDOW_W) {
    const isEastBay = w > 261;
    const width = isEastBay ? 1.8 : 2.35, columns = isEastBay ? 2 : 3;
    if (w >= 239) {
      featureWindows.push({
        u: uFace, w, axis: "u", flip, y: 4.1, width, height: 2.6, columns, profile: "sash", trimTone: "limestone",
      });
    }
    featureWindows.push(
      { u: uFace, w, axis: "u", flip, y: 8.45, width, height: 3.0, columns, profile: "sash", trimTone: "limestone" },
      { u: uFace, w, axis: "u", flip, y: 12.95, width, height: 3.0, columns, profile: "sash", trimTone: "limestone" },
    );
  }
  // Polygonal bay central windows (w 246.6)
  featureWindows.push(
    { u: flip ? -281.4 : -221.4, w: 246.6, axis: "u", flip, y: 4.1, width: 2.3, height: 2.6, columns: 3, profile: "sash", trimTone: "limestone" },
    { u: flip ? -281.4 : -221.4, w: 246.6, axis: "u", flip, y: 8.45, width: 2.3, height: 3.0, columns: 3, profile: "sash", trimTone: "limestone" },
    { u: flip ? -281.4 : -221.4, w: 246.6, axis: "u", flip, y: 12.95, width: 2.3, height: 3.0, columns: 3, profile: "sash", trimTone: "limestone" },
  );
}

// East-facing oriel corbels and windows on N/S brick wings
for (const [u, w] of [[-228.5, 269.4], [-274.7, 268.2]] as [number, number][]) {
  slabs.push(box([u - 2.6, u + 2.6], [w - 1.6, w], 7.1, 0.7, "limestone"));
  featureWindows.push(
    { u, w, axis: "w", flip: false, y: 8.45, width: 2.2, height: 3.0, columns: 3, profile: "sash", trimTone: "limestone" },
    { u, w, axis: "w", flip: false, y: 12.95, width: 2.2, height: 3.0, columns: 3, profile: "sash", trimTone: "limestone" },
  );
}

// ---- 1969 East Concrete Flowers Wing: Precast Grid (4 floors per sv-east-21st), Clerestory Fins & Podium ----
function addConcreteGrid(f: Face, span: [number, number], bays: number, solidBay?: number): void {
  const step = (span[1] - span[0]) / bays;
  // 5 horizontal spandrel ledges framing all 4 concrete office/reading floors (7.95..17.6) above the 7.5..7.95 soffit band
  for (const y of [7.95, 10.35, 12.75, 15.15, 17.3]) {
    slabs.push(onFace(f, [span[0] - 0.15, span[1] + 0.15], y, 0.34, 0.34, "libraryConcrete"));
  }
  // Vertical precast piers across all 4 tiers + narrow vertical dark-glass windows
  for (let i = 0; i <= bays; i++) {
    const c = span[0] + i * step;
    slabs.push(onFace(f, [c - 0.22, c + 0.22], 7.95, 9.65, 0.34, "libraryConcrete"));
    if (i < bays && i !== solidBay) {
      const mid = c + step / 2;
      for (const y0 of [8.32, 10.72, 13.12, 15.52]) {
        slabs.push(onFace(f, [mid - 0.38, mid + 0.38], y0, 1.88, 0.08, "libraryDarkGlass"));
      }
    }
  }
  // Vertical concrete fins across the recessed clerestory band (y 17.6..20.5, ~3 fins per bay)
  const finCount = bays * 3;
  const finStep = (span[1] - span[0] - 0.8) / finCount;
  for (let i = 0; i <= finCount; i++) {
    const c = span[0] + 0.4 + i * finStep;
    slabs.push(onFace(f, [c - 0.11, c + 0.11], WING_EAVE, 2.9, 0.88, "libraryConcrete", -0.88));
  }
}

addConcreteGrid({ axis: "w", at: 290.8, flip: false }, [-269.3, -233.8], 11); // East 21st Ave face (11 bays)
addConcreteGrid({ axis: "u", at: -269.3, flip: true }, [262.6, 290.8], 9); // South face (9 bays)
addConcreteGrid({ axis: "u", at: -233.8, flip: false }, [262.6, 290.8], 10, 5); // North face (3 west bays + solid panel + 4 east bays)

// Corner piers at NE and SE of the Flowers Wing clerestory
for (const uCorner of [[-269.3, -268.4], [-234.7, -233.8]] as [number, number][]) {
  slabs.push(box(uCorner, [289.9, 290.8], WING_EAVE, 2.9, "libraryConcrete"));
}

// Recessed 2nd-floor terrace curtain-wall vertical mullions & North vestibule (u -237.0..-233.8, w 266.5..279.2)
for (let i = 0; i <= 9; i++) {
  const u = -266.2 + i * (29.2 / 9);
  slabs.push(box([u - 0.08, u + 0.08], [287.55, 287.75], DECK_Y, 3.8, "iron"));
}
for (let i = 0; i <= 7; i++) {
  const w = 264.0 + i * (23.6 / 7);
  slabs.push(box([-266.35, -266.15], [w - 0.08, w + 0.08], DECK_Y, 3.8, "iron"));
  if (w < 266.5 || w > 279.2) slabs.push(box([-237.05, -236.85], [w - 0.08, w + 0.08], DECK_Y, 3.8, "iron"));
}
for (const w of [266.5, 269.7, 276.0, 279.2]) {
  slabs.push(box([-233.9, -233.7], [w - 0.08, w + 0.08], DECK_Y, 3.8, "iron"));
}
for (const u of [-236.9, -235.4, -233.9]) {
  slabs.push(box([u - 0.08, u + 0.08], [266.4, 266.6], DECK_Y, 3.8, "iron"));
  slabs.push(box([u - 0.08, u + 0.08], [279.1, 279.3], DECK_Y, 3.8, "iron"));
}
slabs.push(box([-234.1, -233.5], [266.5, 279.2], 6.3, 1.15, "iron"));

// ---- East 21st Ave S Lower Exposed-Aggregate Podium (107A), Terrace Deck & North Underpass Bridge ----
slabs.push(box([-265.2, -233.8], [295.0, 296.0], -1.6, 4.9, "divinityDark", { foundation: true }));
const PODIUM_SLOTS = 13;
const PODIUM_SPAN = -233.8 - -265.2;
const PODIUM_PITCH = PODIUM_SPAN / PODIUM_SLOTS;
for (let i = 0; i <= PODIUM_SLOTS; i++) {
  const uCenter = -265.2 + i * PODIUM_PITCH;
  const half = i === 0 || i === PODIUM_SLOTS ? 0.55 : 0.72;
  slabs.push(box([uCenter - half, uCenter + half], [295.9, 297.2], -1.6, 4.9, "libraryAggregate", { foundation: true }));
}
slabs.push(box([-267.5, -225.0], [295.8, 297.35], 3.25, 0.45, "libraryAggregate"));
// Open north underpass bridge soffit (sv-ne-21st): deck spans over driveway onto NE pier & solid hillside retaining wall
slabs.push(box([-233.8, -225.0], [284.0, 297.2], 3.2, 0.5, "libraryAggregate", { facadeGrade: true }));
slabs.push(box([-233.8, -225.0], [283.6, 284.5], -1.6, 5.3, "libraryAggregate", { foundation: true })); // Solid west bridge abutment wall under 284 m edge
slabs.push(box([-225.6, -224.4], [295.6, 297.2], -1.6, 5.3, "libraryAggregate", { foundation: true })); // NE bridge corner pier
// Continuous driveway-edge retaining wall tying north bridge abutment cleanly down to North Plaza 200PA curb (sv-ne-21st)
slabs.push(
  box([-225.5, -224.6], [279.0, 284.5], -1.6, 5.3, "libraryAggregate", { foundation: true }),
  box([-225.6, -224.5], [278.9, 284.6], 3.7, 0.16, "limestone"),
  box([-225.5, -224.6], [271.5, 279.0], -1.6, 3.0, "libraryAggregate", { foundation: true }),
  box([-225.6, -224.5], [271.4, 279.1], 1.4, 0.16, "limestone"),
);
slabs.push({ onGround: true, u: [-284.0, -234.0], w: [300.6, 301.3], h: 0.75, tone: "stone" });

// Walkable 2nd-floor East Terrace Deck, grounded under-terrace & underpass walls, North Plaza 200PA, South Plaza 200PB
slabs.push(
  box([-267.5, -233.8], [284.0, 297.2], 3.2, 0.5, "alumniBrick", { facadeGrade: true }),
  box([-266.5, -233.8], [262.6, 296.0], -2.5, 5.7, "divinityDark", { foundation: true }), // Solid plinth beneath all Floor 2 terrace slabs
  box([-234.4, -233.8], [284.0, 297.2], -2.0, 5.7, "libraryAggregate", { foundation: true }), // North underpass solid south wall & NE podium corner wrap
  box([-267.5, -264.0], [284.0, 296.0], -2.0, 5.2, "libraryAggregate", { foundation: true }), // Solid south podium return down to grade
  box([-237.5, -225.5], [262.6, 284.5], -2.0, 5.7, "patio", { facadeGrade: true, foundation: true }), // Grounded North Plaza 200PA all the way under vestibule & covered walk
  box([-225.5, -221.5], [268.0, 274.4], -1.0, 2.4, "patio", { facadeGrade: true, foundation: true }), // Solid North mid-terrace ramp landing (y 1.4 m)
  // Smooth coped cheek walls flanking North upper/lower stairs and North ramps
  box([-225.5, -224.2], [274.55, 275.15], -1.0, 4.7, "libraryAggregate", { foundation: true }),
  box([-225.6, -224.1], [274.5, 275.2], 3.7, 0.14, "limestone"),
  box([-224.2, -222.9], [274.55, 275.15], -1.0, 3.9, "libraryAggregate", { foundation: true }),
  box([-224.2, -222.85], [274.5, 275.2], 2.9, 0.14, "limestone"),
  box([-222.9, -221.5], [274.55, 275.15], -1.0, 3.1, "libraryAggregate", { foundation: true }),
  box([-222.9, -221.45], [274.5, 275.2], 2.1, 0.14, "limestone"),
  box([-225.5, -224.2], [280.45, 281.05], -1.0, 4.7, "libraryAggregate", { foundation: true }),
  box([-225.6, -224.1], [280.4, 281.1], 3.7, 0.14, "limestone"),
  box([-224.2, -222.9], [280.45, 281.05], -1.0, 3.9, "libraryAggregate", { foundation: true }),
  box([-224.2, -222.85], [280.4, 281.1], 2.9, 0.14, "limestone"),
  box([-222.9, -221.5], [280.45, 281.05], -1.0, 3.1, "libraryAggregate", { foundation: true }),
  box([-222.9, -221.45], [280.4, 281.1], 2.1, 0.14, "limestone"),
  box([-221.5, -218.6], [274.55, 275.15], -1.0, 2.4, "libraryAggregate", { foundation: true }),
  box([-221.5, -218.55], [274.5, 275.2], 1.4, 0.14, "limestone"),
  box([-221.5, -218.6], [280.45, 281.15], -1.0, 2.4, "libraryAggregate", { foundation: true }),
  box([-221.5, -218.55], [280.4, 281.2], 1.4, 0.14, "limestone"),
  box([-225.5, -216.0], [267.55, 268.15], -1.0, 2.4, "libraryAggregate", { foundation: true }),
  box([-225.5, -221.5], [272.25, 272.85], -1.0, 3.0, "libraryAggregate", { foundation: true }),
  // Landscaped mulch terrace berm tucked neatly behind North retaining wall (sv-ne-21st)
  box([-233.6, -225.5], [281.1, 284.1], 1.2, 1.8, "mulch", { foundation: true }),
  // Solid South Plaza 200PB + full dark masonry plinth beneath Flowers Wing south glass wall (closes floating under-wall void)
  box([-266.6, -263.5], [263.5, 290.8], -2.0, 5.65, "divinityDark", { foundation: true }),
  box([-270.6, -266.2], [272.2, 291.2], -1.5, 5.2, "patio", { facadeGrade: true, foundation: true }),
  // Landscaped south planter bed west of ramp & retaining brick planter between South Ramp and South Stair
  box([-270.5, -266.7], [266.8, 272.15], -1.5, 5.25, "mulch", { foundation: true }),
  box([-271.5, -270.6], [278.6, 285.2], -1.5, 5.2, "libraryBrick", { foundation: true }),
  box([-271.6, -270.5], [278.5, 285.3], 3.7, 0.16, "limestone"),
  // Low flanking brick curbs along South Plaza brick-paver ramp (sv-south-walk.png)
  box([-274.8, -270.6], [272.65, 272.98], 1.5, 2.35, "libraryBrick", { foundation: true }),
  box([-279.0, -274.8], [272.65, 272.98], 1.0, 1.85, "libraryBrick", { foundation: true }),
  box([-274.8, -270.6], [278.52, 278.85], 1.5, 2.35, "libraryBrick", { foundation: true }),
  box([-279.0, -274.8], [278.52, 278.85], 1.0, 1.85, "libraryBrick", { foundation: true }),
);
// 2nd-floor east terrace planters/benches, SE concentric circular plaza feature, & projecting vestibule 200VA
slabs.push(
  box([-246.0, -244.6], [291.5, 294.8], DECK_Y, 0.45, "stone", { sit: { face: "+u" } }),
  box([-242.0, -240.6], [291.5, 294.8], DECK_Y, 0.45, "stone", { sit: { face: "+u" } }),
  box([-238.0, -236.6], [291.5, 294.8], DECK_Y, 0.45, "stone", { sit: { face: "+u" } }),
  box([-243.2, -239.8], [287.5, 289.4], DECK_Y, 3.6, "libraryDarkGlass"),
  box([-243.4, -239.6], [287.4, 289.6], DECK_Y + 3.4, 0.4, "libraryConcrete"),
);
for (const turn of [0, 45]) {
  slabs.push(
    box([-263.1, -258.7], [290.3, 294.7], DECK_Y, 0.08, "stone", { turn }),
    box([-262.4, -259.4], [291.0, 294.0], DECK_Y, 0.13, "libraryBrick", { turn }),
    box([-261.6, -260.2], [291.8, 293.2], DECK_Y, 0.19, "limestone", { turn }),
  );
}

// SE corner stepped brick retaining wall + smooth stepped cheek curbs for South Stair 200SH (sv-se-21st.png)
slabs.push(
  box([-266.5, -264.2], [290.8, 297.2], -0.5, 4.2, "libraryBrick", { foundation: true }),
  box([-266.6, -264.1], [290.7, 297.3], 3.7, 0.18, "limestone"),
  box([-266.5, -264.2], [285.5, 290.8], -0.5, 3.1, "libraryBrick", { foundation: true }),
  box([-266.6, -264.1], [285.4, 290.9], 2.6, 0.18, "limestone"),
);
for (const [cw0, cw1] of [[284.55, 285.05], [289.95, 290.45]] as [number, number][]) {
  slabs.push(
    box([-276.6, -274.2], [cw0, cw1], 1.1, 1.0, "libraryBrick", { foundation: true }),
    box([-274.2, -272.2], [cw0, cw1], 1.8, 1.1, "libraryBrick", { foundation: true }),
    box([-272.2, -270.6], [cw0, cw1], 2.6, 1.1, "libraryBrick", { foundation: true }),
  );
}

// Metal railing along the 2nd-floor east terrace & north bridge edge
for (let u = -267.2; u <= -225.2; u += 2.0) {
  slabs.push(box([u - 0.04, u + 0.04], [296.95, 297.05], DECK_Y, 1.05, "iron"));
}
slabs.push(box([-267.5, -225.0], [296.94, 297.06], DECK_Y + 0.98, 0.08, "iron"));
for (let w = 284.0; w <= 297.0; w += 2.0) {
  slabs.push(box([-225.25, -225.15], [w - 0.04, w + 0.04], DECK_Y, 1.05, "iron"));
}
slabs.push(box([-225.26, -225.14], [284.0, 297.06], DECK_Y + 0.98, 0.08, "iron"));

// ---- West (Library Lawn) Portal Hood, Round Planter & Curved Plaza Walls ----
const hoods: ArchHood[] = [
  {
    u: -251.5, w: 229.2, axis: "w", flip: true, y: 7.45, width: 3.4, height: 4.5, rise: 1.4, pointed: true,
    frameTone: "limestone", opening: { width: 2.5, spring: 2.2, height: 3.6, orders: 2, step: 0.22, depthStep: 0.08, soffit: 0.35, soffitTone: "limestone" },
  },
];

// Round west plaza: bench wall seats and the stone set in the brick. Paving, wall and furniture come from shared/libraryPlaza.ts.
slabs.push(...plazaSeats, plazaStone, lawnStone);

// Dense manicured evergreen hedges along the West brick walk & front facade base (Image 1 & Image 2)
for (const uSide of [-255.05, -247.95]) {
  slabs.push({ onGround: true, u: [uSide - 0.68, uSide + 0.68], w: [219.6, 228.5], h: 0.96, tone: "ivy", foundation: true });
  slabs.push({ onGround: true, u: [uSide - 0.45, uSide + 0.45], w: [219.9, 228.2], h: 1.15, tone: "ivy", foundation: true });
}
for (const [u0, u1] of [[-266.2, -254.6], [-248.4, -236.8]] as [number, number][]) {
  slabs.push({ onGround: true, u: [u0, u1], w: [227.3, 229.1], h: 0.96, tone: "ivy", foundation: true });
  slabs.push({ onGround: true, u: [u0 + 0.3, u1 - 0.3], w: [227.6, 228.8], h: 1.14, tone: "ivy", foundation: true });
}

// ---- Elevated SW Patio Terrace (u -280.4..-270.1, w 215.8..222.8; stair recessed in NW corner facing +u North) ----
slabs.push(
  box([-280.4, -272.0], [215.8, 222.8], 5.5, 2.35, "libraryBrick", { foundation: true }),
  box([-272.0, -270.1], [218.1, 222.8], 5.5, 2.35, "libraryBrick", { foundation: true }),
  box([-272.0, -270.1], [215.7, 216.22], 5.5, 2.35, "libraryBrick", { foundation: true }),
  box([-280.2, -272.0], [216.0, 222.8], 7.75, 0.22, "alumniBrick", { facadeGrade: true }),
  box([-272.0, -270.3], [218.1, 222.8], 7.75, 0.22, "alumniBrick", { facadeGrade: true }),
  // Limestone coping around N edge (east of stair opening w 216.2..218.1), continuous W edge, & S edge
  box([-270.45, -270.05], [218.1, 222.8], 7.82, 0.2, "limestone"),
  box([-280.45, -270.05], [215.7, 216.25], 7.82, 0.2, "limestone"),
  box([-280.45, -279.95], [215.75, 222.8], 7.82, 0.2, "limestone"),
  // NW corner brick pier + north stair cheek pier + two tall capped brick parapet piers on W patio edge
  box([-270.75, -270.05], [215.65, 216.32], 6.5, 1.54, "libraryBrick", { foundation: true }),
  box([-270.82, -269.98], [215.58, 216.38], 8.04, 0.16, "limestone"),
  box([-270.75, -270.05], [218.02, 218.7], 6.5, 1.54, "libraryBrick", { foundation: true }),
  box([-270.82, -269.98], [217.95, 218.76], 8.04, 0.16, "limestone"),
  box([-276.0, -275.15], [215.55, 216.4], 6.5, 2.55, "libraryBrick", { foundation: true }),
  box([-276.08, -275.07], [215.47, 216.48], 9.05, 0.18, "limestone"),
  box([-279.0, -278.15], [215.55, 216.4], 6.5, 2.55, "libraryBrick", { foundation: true }),
  box([-279.08, -278.07], [215.47, 216.48], 9.05, 0.18, "limestone"),
);
function addCopingRail(u0: number, w0: number, u1: number, w1: number, yBase = 8.02, h = 0.96): void {
  const len = Math.hypot(u1 - u0, w1 - w0);
  const steps = Math.max(1, Math.round(len / 0.28));
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const u = u0 + (u1 - u0) * t, w = w0 + (w1 - w0) * t;
    const post = s === 0 || s === steps ? 0.035 : 0.018;
    slabs.push(box([u - post, u + post], [w - post, w + post], yBase, h, "iron"));
  }
  const minU = Math.min(u0, u1) - 0.03, maxU = Math.max(u0, u1) + 0.03;
  const minW = Math.min(w0, w1) - 0.03, maxW = Math.max(w0, w1) + 0.03;
  slabs.push(box([minU, maxU], [minW, maxW], yBase + 0.08, 0.05, "iron"));
  slabs.push(box([minU, maxU], [minW, maxW], yBase + h - 0.05, 0.06, "iron"));
}
addCopingRail(-270.25, 218.2, -270.25, 222.7);
addCopingRail(-270.25, 215.98, -275.15, 215.98);
addCopingRail(-276.0, 215.98, -278.15, 215.98);
addCopingRail(-279.0, 215.98, -280.2, 215.98);
addCopingRail(-280.2, 215.98, -280.2, 222.7);

// ---- Pavements (ground-level approaches, forecourt center brick walk + NW/SW cross walks leaving lawns green) ----
// The pebble walk along the west front (LIBRARY_WALK) is a path in src/world/paths.ts. The cross walks meet its east edge.
const pavements: Pavement[] = [
  ...plazaPavements,
  ...walkBeds,
  { points: [[-270.0, 216.4], [-267.8, 216.4], [-267.8, 229.2], [-270.0, 229.2]], tone: "paving" },
  { points: [[-233.6, 272.0], [-225.6, 272.0], [-225.6, 303.2], [-233.6, 303.2]], tone: "cobble2" }, // North underpass drive
  { points: [[-221.5, 266.0], [-215.5, 266.0], [-215.5, 283.5], [-221.5, 283.5]], tone: "patio" }, // North Plaza walk join
  { points: [[-285.5, 248.0], [-282.3, 248.0], [-282.3, 291.0], [-285.5, 291.0]], tone: "paving" }, // Main South E-W walk (sv-south-walk.png)
  { points: [[-282.3, 273.0], [-279.0, 273.0], [-279.0, 278.5], [-282.3, 278.5]], tone: "paving" }, // South walk spur to ramp
  { points: [[-282.3, 285.2], [-276.4, 285.2], [-276.4, 289.8], [-282.3, 289.8]], tone: "paving" }, // South walk spur to stair 200SH
  { points: [[-290.5, 263.4], [-285.5, 263.4], [-285.5, 266.2], [-290.5, 266.2]], tone: "paving" }, // SW side walk
];

// ---- Ramps & Stairs ----
const ramps: Ramp[] = [
  // Upper North ramp from mid-terrace (y 1.4) up to 200PA (y 3.7)
  { u: [-225.5, -221.5], w: [268.2, 272.2], y: [3.7, 1.4], axis: "u", rails: true, tone: "patio", foundation: true },
  // Lower North ramp from north walk (y 0.0) up to mid-terrace (y 1.4)
  { u: [-221.5, -216.0], w: [268.2, 272.2], y: [1.4, 0.0], axis: "u", rails: true, tone: "patio", foundation: true },
  // South Plaza approach ramp from way/764482814 up to 200PB / 210B (brick paver tone per sv-south-walk)
  { u: [-279.0, -270.6], w: [273.0, 278.5], y: [1.7, 3.7], axis: "u", rails: false, tone: "alumniBrick", foundation: true },
];

const stairs: Stair[] = [
  // SW Patio 5-step stone stair rotated 90 deg facing +u North (left from Library Lawn NW approach)
  { u: -273.5, w: 217.15, axis: "u", flip: false, width: 1.85, minW: 1.85, y0: 6.9, rise: 1.08, risers: 5, tread: 0.34, rails: true, light: true, bare: true },
  // Terraced North flights: lower 6-riser flight from walk to mid-terrace (y 1.4), upper flight to 200PA (y 3.7)
  { u: -221.5, w: 277.8, axis: "u", flip: false, width: 4.8, minW: 4.8, y0: -0.05, rise: 1.45, risers: 6, tread: 0.36, rails: true, light: true },
  { u: -225.5, w: 277.8, axis: "u", flip: false, width: 4.8, minW: 4.8, y0: 1.4, rise: 2.3, risers: 9, tread: 0.36, rails: true, light: true },
  // South Plaza stair tucked beside the SE retaining wall, footed below grade for smooth step-on
  { u: -270.6, w: 287.5, axis: "u", flip: true, width: 4.2, minW: 4.2, y0: 1.25, rise: 2.45, risers: 13, tread: 0.36, rails: true, light: true },
];

// ---- Black Wrought-Iron Lawn Fences (continuous top rail + dense pickets) ----
const groundRails: [number, number][][] = [
  [[-270.0, 217.0], [-279.5, 217.0], [-279.5, 222.8]],
  [[-284.0, 298.8], [-268.0, 298.8]],
];
for (const polyline of groundRails) {
  for (let i = 0; i < polyline.length - 1; i++) {
    const [u0, w0] = polyline[i]!;
    const [u1, w1] = polyline[i + 1]!;
    const len = Math.hypot(u1 - u0, w1 - w0);
    const steps = Math.max(1, Math.round(len / 0.45));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const u = u0 + (u1 - u0) * t;
      const w = w0 + (w1 - w0) * t;
      const post = s % 4 === 0 ? 0.04 : 0.02;
      slabs.push({ onGround: true, u: [u - post, u + post], w: [w - post, w + post], h: s % 4 === 0 ? 1.08 : 0.96, tone: "iron", foundation: true });
    }
    const curbSteps = Math.max(1, Math.round(len / 1.8));
    for (let s = 0; s < curbSteps; s++) {
      const t = (s + 0.5) / curbSteps;
      const u = u0 + (u1 - u0) * t;
      const w = w0 + (w1 - w0) * t;
      const du = Math.max(0.03, Math.abs(u1 - u0) / (curbSteps * 2));
      const dw = Math.max(0.03, Math.abs(w1 - w0) / (curbSteps * 2));
      slabs.push({ onGround: true, u: [u - du, u + du], w: [w - dw, w + dw], h: 0.1, tone: "iron", foundation: true });
    }
  }
}
// ---- Interactive Exterior Doors & SW Patio Tables/Umbrellas ----
const doors: FittedDoor[] = [
  { name: "Central Library", u: -251.5, w: 229.2, y: 7.45, axis: "w", flip: true, width: 2.3, height: 3.2, arch: 0.95, pointed: true, glazed: true },
  { name: "Central Library (NW Lawn)", u: -234.05, w: 229.2, y: 6.8, axis: "w", flip: true, width: 1.4, height: 2.5, visual: false },
  { name: "Central Library (SW Lawn)", u: -269.1, w: 229.2, y: 6.8, axis: "w", flip: true, width: 1.4, height: 2.5, visual: false },
  { name: "Central Library (SW Patio)", u: -274.8, w: 222.8, y: 7.97, axis: "w", flip: true, width: 1.44, height: 2.35, visual: false },
  { name: "Central Library (North Plaza)", u: -233.8, w: 273.0, y: DECK_Y, axis: "u", flip: false, width: 2.8, height: 2.6, storefront: true, glazed: true },
  { name: "Central Library (South Plaza)", u: -266.2, w: 275.5, y: DECK_Y, axis: "u", flip: true, width: 2.8, height: 2.6, storefront: true, glazed: true },
  { name: "Central Library (21st Ave Terrace)", u: -241.5, w: 289.4, y: DECK_Y, axis: "w", flip: false, width: 2.2, height: 2.6, storefront: true, glazed: true },
  { name: "Central Library (East Terrace South)", u: -262.0, w: 287.6, y: DECK_Y, axis: "w", flip: false, width: 1.3, height: 2.4, glazed: true },
];

const patioTables = [
  { u: -271.7, w: 220.4, y: 7.97, tone: "iron" as const },
  { u: -273.3, w: 220.6, y: 7.97, tone: "iron" as const },
  { u: -276.7, w: 219.3, y: 7.97, tone: "iron" as const },
  { u: -278.5, w: 219.7, y: 7.97, tone: "iron" as const },
];
const umbrellas = [
  { u: -276.7, w: 219.3 },
  { u: -278.5, w: 219.7 },
];

export const CENTRAL_LIBRARY: Massing = {
  grid: GRID,
  baseH: 0, // limestone_calhoun ground storey runs straight into the grass on East slopes
  volumes,
  slabs,
  featureWindows,
  hoods,
  pavements,
  ramps,
  stairs,
  groundRails,
  pavingCourses: plazaCourses,
  gardenWalls: plazaWalls,
  gardenKit: plazaKit,
  plants: walkPlants,
  bronzeTrees,
  doors,
  patioTables,
  umbrellas,
  umbrellaY: 7.97,
  umbrellaTone: "stadiumCharcoal",
};
