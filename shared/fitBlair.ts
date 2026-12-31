import type { FittedDoor, Massing, Pavement, Slab, SlabTone, Volume } from "./buildingSpecs";

/**
 * Blair School of Music (way/256716167) and the Martha Rivers Ingram Center for the Performing Arts (way/256716252).
 * One shared grid (7.6 deg): +u runs north toward Childrens Way, +w runs east toward 24th Ave S.
 * 25th Ave S is west (w about -240) and Blakemore Ave is south (u about -1146).
 *
 * Heights are meters above each record's baseY. The Blair base (3.71 m) is 1.01 m above the Ingram base (2.70 m), so every
 * Ingram height is the Blair-datum LiDAR height plus INGRAM_DATUM.
 *
 * Registered from:
 * - OSM footprints (public/world/buildings.json) and paths (public/world/paths.json)
 * - 0.5 m USGS LiDAR CHM (data/lidar/out/building-chm.json): every eave below is measured unless marked otherwise
 * - Google Earth 3D (Oct 2025) and Street View (2019 to 2025) captures indexed in data/reference/blair/README.md
 * Floor plans were not used. Door positions in the north plaza are hidden by trees in every view and are unverified.
 */

const GRID = 7.6;
const BRICK = "brick_blair_plain";
const BUFF = "brick_ingram_buff";
const GLASS = "glass_ingram";
export const INGRAM_DATUM = 1.01;

// Blair heights (Blair datum, LiDAR).
const ARM = 13.0; // three-storey 2000s blocks around the west drum (12.6 to 13.4)
const DRUM = 18.0; // west drum roof (17.6 to 18.4)
const DRUM_GLASS = 17.2; // top of the drum glazing below a 0.8 m brick band (photo estimate)
const LOW = 9.5; // 1980 two-storey building parapet (9.0 to 10.0)
const SOUTH_FRONT = 10.0; // the Blakemore front reads 4 m of brick above the window piers (sv-s-mid), top of the LiDAR range
const MID = 10.5; // raised centre block south of the plaza (10 to 11)
const LOW_COURT = 6.0; // one-storey roof south of the west court (5 to 6.5)
const TURNER = 14.0; // raised recital hall box (13.6 to 14.4)
const SW_BOX = 13.5; // raised box at the south notch (12.6 to 14)
const BUFF_TOP = 14.0; // buff brick box on Blakemore, parapet rim (roof inside it is 12)

// Ingram heights (Ingram datum, LiDAR + INGRAM_DATUM).
const I = (h: number): number => Math.round((h + INGRAM_DATUM) * 100) / 100;
const LOBBY = I(10.0); // glass lobby and west wing roof
const LOBBY_GLASS = I(8.8); // top of the curtain wall below the white fascia (photo estimate)
const LOBBY_BASE = I(0.5); // top of the brick base course under the glass (photo estimate)
const HALL_S = I(21.5); // hall roof at the fly tower (21 to 21.5)
const HALL_N = I(13.3); // hall roof at the lobby edge (13 to 14)
const FLY = I(27.0); // fly tower parapet rim (26.5 to 27.4), roof inside it 25 to 26
const STAIR = I(14.0); // brick boxes flanking the hall (13.6 to 14.4)
const EAST = I(9.5); // east service wing on the parking lot (9 to 10)

type Face = { axis: "u" | "w"; at: number; flip: boolean };

const flat = (u: [number, number], w: [number, number], eave: number, extra: Partial<Volume> = {}): Volume => ({
  u, w, eave, roof: "flat", bands: [], facade: BRICK, roofColor: "gravel", coping: false, ...extra,
});

/** Tiles of one continuous roof: no coping, so the seams between them do not draw pale lines across the roof. */
const tile = (u: [number, number], w: [number, number], eave: number): Volume => flat(u, w, eave, { coping: false });

const box = (u: [number, number], w: [number, number], y0: number, h: number, tone: SlabTone, extra: Partial<Slab> = {}): Slab => ({
  u, w, y0, h, tone, ...extra,
});

/** A slab standing on a wall face: span runs along the face, depth sticks out from the wall plane. */
const onFace = (f: Face, span: [number, number], y0: number, h: number, depth: number, tone: SlabTone, inset = 0): Slab => {
  const d: [number, number] = f.flip ? [f.at - depth - inset, f.at - inset] : [f.at + inset, f.at + depth + inset];
  return f.axis === "u" ? box(d, span, y0, h, tone) : box(span, d, y0, h, tone);
};

/** Along-face direction of the viewer's right hand when facing the wall from outside. */
const rightOf = (f: Face): number => (f.axis === "u" ? (f.flip ? 1 : -1) : (f.flip ? -1 : 1));

const SLOT = { glass: 0.62, strip: 0.3, depth: 0.08, stripDepth: 0.14 };
const SQUARE = { width: 0.95, height: 1.15, strip: 0.26 };

/** Tall slot window with the pale precast strip on its right, as on every 2000s Blair block. */
function slot(out: Slab[], f: Face, at: number, y0: number, y1: number): void {
  const g = SLOT.glass / 2, r = rightOf(f);
  out.push(onFace(f, [at - g, at + g], y0, y1 - y0, SLOT.depth, "blairGlass"));
  const s0 = at + r * g, s1 = at + r * (g + SLOT.strip);
  out.push(onFace(f, [Math.min(s0, s1), Math.max(s0, s1)], y0 - 0.1, y1 - y0 + 0.2, SLOT.stripDepth, "blairStone"));
}

/** Small square window with a pale strip on its right. */
function square(out: Slab[], f: Face, at: number, sill: number): void {
  const g = SQUARE.width / 2, r = rightOf(f);
  out.push(onFace(f, [at - g, at + g], sill, SQUARE.height, SLOT.depth, "blairGlass"));
  const s0 = at + r * g, s1 = at + r * (g + SQUARE.strip);
  out.push(onFace(f, [Math.min(s0, s1), Math.max(s0, s1)], sill - 0.1, SQUARE.height + 0.2, SLOT.stripDepth, "blairStone"));
}

const ARM_SILLS = [1.9, 5.8, 9.6];
const SLOT_Y: [number, number] = [1.8, ARM - 1.2];

// ---------------------------------------------------------------------------------------------------------------
// Blair volumes (Blair datum)

// West drum: curved west face from the OSM ring, glazing between brick piers, brick plinth and top band.
const DRUM_CURVE: [number, number][] = [
  [-1095.9, -214.1], [-1092.5, -215.4], [-1088.9, -216.3], [-1083.9, -216.8], [-1078.7, -216.7], [-1074.1, -215.9], [-1071.9, -215.4], [-1069.8, -214.6],
];
const DRUM_FRONT: [number, number][] = [[-1095.9, -214.0], ...DRUM_CURVE, [-1069.8, -214.0]];
const drumFront = (y0: number, eave: number, extra: Partial<Volume>): Volume =>
  flat([-1095.9, -1069.8], [-216.8, -214.0], eave, { outline: DRUM_FRONT, y0, ...extra });

const blairVolumes: Volume[] = [
  // North-west arm on Childrens Way and the recessed glass entrance slot beside the drum.
  flat([-1068.4, -1061.0], [-213.0, -190.7], ARM),
  flat([-1069.8, -1068.4], [-211.7, -198.0], ARM, { facade: undefined, solidWall: "blairGlass" }),
  // Drum body, its glazed curved front, the brick plinth and the top band.
  flat([-1095.9, -1069.8], [-214.0, -198.0], DRUM),
  drumFront(0, 0.8, {}),
  drumFront(0.8, DRUM_GLASS, { facade: undefined, solidWall: "blairGlass", coping: false }),
  drumFront(DRUM_GLASS, DRUM, {}),
  // Spine east of the drum and the south-west arm on 25th Ave and Blakemore.
  flat([-1095.9, -1068.4], [-198.0, -192.0], ARM),
  flat([-1109.4, -1095.9], [-212.0, -194.5], ARM),
  tile([-1098.0, -1095.9], [-194.5, -192.0], LOW),
  flat([-1119.8, -1109.4], [-211.7, -196.3], ARM),

  // 1980 two-storey building, tiled around the two open courts.
  tile([-1072.0, -1064.1], [-192.0, -169.1], LOW),
  tile([-1068.6, -1059.4], [-187.9, -178.6], MID), // raised north bay on Childrens Way
  tile([-1085.0, -1072.0], [-192.0, -190.0], LOW), // west court: open u -1085..-1072, w -190..-181
  tile([-1095.0, -1072.0], [-181.0, -169.1], LOW),
  tile([-1098.0, -1085.0], [-192.0, -181.0], LOW_COURT),
  tile([-1095.0, -1079.2], [-169.1, -156.5], LOW),
  tile([-1109.4, -1095.0], [-181.0, -167.0], LOW), // library court: open u -1102.5..-1095, w -167..-156.5
  tile([-1109.4, -1098.0], [-194.5, -181.0], LOW),
  tile([-1109.4, -1102.5], [-167.0, -156.5], LOW),
  tile([-1109.4, -1083.6], [-156.5, -149.0], LOW),
  tile([-1109.4, -1083.6], [-149.0, -129.1], MID),
  flat([-1116.5, -1109.4], [-177.1, -168.0], SW_BOX),
  tile([-1119.4, -1109.4], [-168.0, -129.1], SOUTH_FRONT),
  flat([-1115.0, -1106.5], [-146.5, -131.5], TURNER),
  // South strip below the Ingram fly tower: brick, the buff box, brick again at 24th Ave.
  tile([-1119.4, -1101.6], [-129.1, -114.0], LOW),
  flat([-1119.4, -1103.5], [-114.0, -91.5], BUFF_TOP, { facade: BUFF, roofColor: "gravel" }),
  tile([-1119.4, -1101.6], [-91.5, -77.7], LOW),
];

// ---------------------------------------------------------------------------------------------------------------
// Blair facade detail

const blairSlabs: Slab[] = [];

// North-west arm, north face (sv-n-west): five tall slots at the west end, two columns of squares to the east.
const NW_N: Face = { axis: "u", at: -1061.0, flip: false };
for (const w of [-197.1, -194.1]) for (const y of ARM_SILLS) square(blairSlabs, NW_N, w, y);
for (const w of [-209.8, -207.7, -205.5, -203.0, -200.4]) slot(blairSlabs, NW_N, w, ...SLOT_Y);
// North-west arm, west face on the parking court (sv-w-25th): one column of squares.
const NW_W: Face = { axis: "w", at: -213.0, flip: true };
for (const y of ARM_SILLS) square(blairSlabs, NW_W, -1064.4, y);

// Drum piers: brick fins standing proud of the glass, wide brick ends at both sides.
const along = (t: number): { u: number; w: number; turn: number } => {
  const pts = DRUM_CURVE, seg = pts.length - 1, x = Math.min(seg - 1e-6, Math.max(0, t * seg)), i = Math.floor(x), f = x - i;
  const a = pts[i]!, b = pts[i + 1]!;
  return { u: a[0] + (b[0] - a[0]) * f, w: a[1] + (b[1] - a[1]) * f, turn: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI };
};
const DRUM_PIERS = 11;
for (let k = 0; k <= DRUM_PIERS; k++) {
  const t = 0.09 + 0.82 * k / DRUM_PIERS, p = along(t), end = k === 0 || k === DRUM_PIERS;
  const width = end ? 1.6 : 0.62, depth = 0.38, nu = Math.sin(p.turn * Math.PI / 180), nw = -Math.cos(p.turn * Math.PI / 180);
  const cu = p.u + nu * (depth / 2 - 0.15), cw = p.w + nw * (depth / 2 - 0.15);
  blairSlabs.push({ u: [cu - width / 2, cu + width / 2], w: [cw - depth / 2, cw + depth / 2], y0: 0.8, h: DRUM_GLASS - 0.8, turn: p.turn, tone: "blairBrick" });
}
// Dark louvre band at the head of the drum glazing (sv-w-25th).
for (let k = 0; k < 24; k++) {
  const p = along(0.1 + 0.8 * (k + 0.5) / 24), nu = Math.sin(p.turn * Math.PI / 180), nw = -Math.cos(p.turn * Math.PI / 180);
  const cu = p.u + nu * 0.02, cw = p.w + nw * 0.02;
  blairSlabs.push({ u: [cu - 0.45, cu + 0.45], w: [cw - 0.04, cw + 0.04], y0: DRUM_GLASS - 3.1, h: 3.0, turn: p.turn, tone: "blairDark" });
}

// South-west arm: squares then slots on the 25th Ave face, squares and slots on Blakemore, slots on the east return.
const SW_W: Face = { axis: "w", at: -212.0, flip: true };
for (const u of [-1099.0, -1102.4]) for (const y of ARM_SILLS) square(blairSlabs, SW_W, u, y);
for (const u of [-1106.4, -1109.0, -1111.6, -1114.2, -1116.8]) slot(blairSlabs, SW_W, u, ...SLOT_Y);
const SW_S: Face = { axis: "u", at: -1119.8, flip: true };
for (const y of ARM_SILLS) square(blairSlabs, SW_S, -210.6, y);
for (const w of [-207.3, -204.0, -200.7]) slot(blairSlabs, SW_S, w, ...SLOT_Y);
const SW_E: Face = { axis: "w", at: -196.3, flip: false };
for (const u of [-1111.6, -1114.0, -1116.4, -1118.6]) slot(blairSlabs, SW_E, u, 2.2, ARM - 1.2);
// Drum body north and south returns above the arms carry two slots each.
const DRUM_N: Face = { axis: "u", at: -1069.8, flip: false };
for (const w of [-209.0, -206.0]) slot(blairSlabs, DRUM_N, w, ARM + 0.6, DRUM - 1.0);

// 1980 building, low south wing under the south-west arm (sv-s-west): two rows of small squares.
const LOW_S: Face = { axis: "u", at: -1109.4, flip: true };
for (const w of [-193.4, -190.6, -187.8, -185.0, -182.2, -179.4]) for (const y of [2.0, 5.5]) square(blairSlabs, LOW_S, w, y);
// Raised south box: two slots facing Blakemore.
const SWB_S: Face = { axis: "u", at: -1116.5, flip: true };
for (const w of [-175.0, -172.4]) slot(blairSlabs, SWB_S, w, 2.3, SW_BOX - 1.2);

// 1980 south front on Blakemore (sv-s-mid): two short window rows between pale full-height piers, blank brick above.
const S_FRONT: Face = { axis: "u", at: -1119.4, flip: true };
const BAY = 1.75, FRONT0 = -166.0, FRONT_BAYS = 22;
// Baked grade along the south front, meters above the Blair base, sampled every 8 m from w -166 to w -126.
const FRONT_GRADE = [1.55, 1.44, 1.14, 0.73, 0.84, 0.87];
const gradeAt = (w: number): number => {
  const t = Math.min(FRONT_GRADE.length - 1.001, Math.max(0, (w - FRONT0) / 8)), i = Math.floor(t);
  return FRONT_GRADE[i]! + (FRONT_GRADE[i + 1]! - FRONT_GRADE[i]!) * (t - i);
};
for (let k = 0; k <= FRONT_BAYS; k++) {
  const w = FRONT0 + k * BAY;
  const g = gradeAt(w + BAY / 2);
  blairSlabs.push(onFace(S_FRONT, [w - 0.13, w + 0.13], 0, g + 4.9, 0.16, "blairStone"));
  if (k === FRONT_BAYS) break;
  for (const [y0, h] of [[g + 0.2, 1.25], [g + 3.5, 1.3]] as const) blairSlabs.push(onFace(S_FRONT, [w + 0.18, w + BAY - 0.18], y0, h, 0.07, "blairGlass"));
}

// Plaza entrance on the south side of the north plaza: a glazed bay under a dark canopy.
const PLAZA_S: Face = { axis: "u", at: -1083.6, flip: false };
blairSlabs.push(onFace(PLAZA_S, [-152.6, -141.4], 0.4, 3.2, 0.07, "blairGlass"));
for (const w of [-152.6, -149.8, -144.2, -141.4]) blairSlabs.push(onFace(PLAZA_S, [w - 0.08, w + 0.08], 0.4, 3.2, 0.1, "blairDark"));
blairSlabs.push(onFace(PLAZA_S, [-153.4, -140.6], 3.6, 0.32, 2.4, "blairDark"));
// Squares along the plaza walls of the 1980 building.
const PLAZA_W: Face = { axis: "w", at: -169.1, flip: false };
for (const u of [-1067.0, -1070.5, -1075.5]) for (const y of [1.3, 5.0]) square(blairSlabs, PLAZA_W, u, y);
const LOW_N: Face = { axis: "u", at: -1064.1, flip: false };
for (const w of [-176.0, -173.0]) for (const y of [1.3, 5.0]) square(blairSlabs, LOW_N, w, y);

// West entrance: dark canopy over the glass slot between the north-west arm and the drum (sv-w-25th).
blairSlabs.push(box([-1071.2, -1067.0], [-216.2, -211.7], 3.1, 0.3, "blairDark"));
for (const u of [-1070.9, -1067.3]) blairSlabs.push(box([u - 0.1, u + 0.1], [-216.1, -215.9], 0.7, 2.4, "blairDark"));

// Site: plaza planters (sv-n-mid) and the low brick wall along the 25th Ave parking court (sv-w-25th).
const planter = (u: [number, number], w: [number, number]): Slab[] => [
  box(u, w, 0, 0.62, "blairBrick", { onGround: true }),
  box([u[0] + 0.25, u[1] - 0.25], [w[0] + 0.25, w[1] - 0.25], 0, 0.66, "mulch", { onGround: true }),
];
blairSlabs.push(
  ...planter([-1081.0, -1071.5], [-134.9, -133.0]),
  ...planter([-1078.0, -1068.5], [-167.6, -165.6]),
  ...planter([-1074.0, -1072.4], [-165.4, -154.0]),
  ...planter([-1077.0, -1075.4], [-143.0, -135.2]),
  ...planter([-1066.0, -1063.0], [-146.0, -139.0]),
  ...planter([-1059.4, -1058.2], [-146.0, -135.6]),
  box([-1102.0, -1084.5], [-232.9, -232.5], 0, 1.0, "blairBrick", { onGround: true }),
  box([-1102.1, -1084.4], [-233.0, -232.4], 1.0, 0.12, "blairStone", { onGround: true }),
);

const blairPavements: Pavement[] = [
  // North plaza from the Childrens Way walk to the Blair and Ingram doors.
  { tone: "patio", points: [[-1083.6, -156.5], [-1079.2, -156.5], [-1079.2, -169.1], [-1063.0, -169.1], [-1058.6, -158.0], [-1057.8, -150.0], [-1057.8, -131.4], [-1083.6, -131.4]] },
  // West entrance walk from the parking court drive to the door.
  { tone: "patio", points: [[-1071.0, -222.0], [-1067.2, -222.0], [-1067.2, -211.7], [-1071.0, -211.7]] },
  // Courts.
  { tone: "groundcover", points: [[-1085.0, -190.0], [-1072.0, -190.0], [-1072.0, -181.0], [-1085.0, -181.0]] },
  { tone: "mulch", points: [[-1102.5, -167.0], [-1095.0, -167.0], [-1095.0, -156.5], [-1102.5, -156.5]] },
];

const blairDoors: FittedDoor[] = [
  { name: "Turner Recital Hall", u: PLAZA_S.at, w: -147.0, y: 0.41, width: 3.0, height: 2.7, glazed: true, storefront: true }, // main entrance, north plaza (unverified position)
  { u: -1069.1, w: -211.7, axis: "w", flip: true, y: 0.72, width: 1.2, height: 2.6, glazed: true }, // west entrance in the 1.4 m glass slot under the canopy
];

const rooftopUnit = (u: number, w: number, roof: number): Volume =>
  flat([u - 0.8, u + 0.8], [w - 0.8, w + 0.8], roof + 1.0, { y0: roof, facade: undefined, solidWall: "white", roofColor: "membrane" });
blairVolumes.push(
  rooftopUnit(-1068.0, -183.0, LOW), rooftopUnit(-1090.0, -175.0, LOW), rooftopUnit(-1104.0, -186.0, LOW), rooftopUnit(-1105.0, -172.0, LOW),
  rooftopUnit(-1092.0, -140.0, MID), rooftopUnit(-1100.0, -136.0, MID), rooftopUnit(-1114.0, -160.0, SOUTH_FRONT), rooftopUnit(-1110.0, -122.0, LOW),
  rooftopUnit(-1110.0, -84.0, LOW), rooftopUnit(-1112.0, -100.0, BUFF_TOP - 2.0),
);

blairSlabs.push(
  box([-1110.0, -1100.0], [-204.3, -203.7], ARM, 0.5, "white"),
  box([-1084.0, -1072.0], [-180.6, -180.0], LOW, 0.5, "white"),
  box([-1084.6, -1084.0], [-192.0, -180.0], LOW_COURT, 0.5, "white"),
);

export const BLAIR: Massing = {
  grid: GRID, baseH: 0, volumes: blairVolumes, slabs: blairSlabs, pavements: blairPavements, doors: blairDoors,
};

// ---------------------------------------------------------------------------------------------------------------
// Ingram Center volumes (Ingram datum)

// The glass lobby wraps the north side and both short returns of the hall (sv-n-ingram, earth-close-ingram-lobby-from-ne).
// The LiDAR puts the west face at w -131.4 (the OSM ring leans 2 m) and the east face at w -84 (OSM -86.1).
const LOBBY_RING: [number, number][] = [
  [-1083.6, -131.4], [-1063.5, -131.4], [-1063.5, -84.0], [-1082.7, -84.0], [-1082.7, -88.5], [-1070.0, -88.5], [-1070.0, -117.5], [-1083.6, -117.5],
];
// Hall tiers: [south u, north u, south eave, north eave]. Each tier starts RISER below the one behind it.
const RISER = 0.7;
const HALL_TIERS: [number, number, number, number][] = [
  [-1090.5, -1081.5, HALL_S, I(19.8)],
  [-1081.5, -1072.8, I(19.8) - RISER, I(17.0)],
  [-1072.8, -1064.0, I(17.0) - RISER, HALL_N],
];
const lobby = (y0: number, eave: number, extra: Partial<Volume>): Volume =>
  flat([-1083.6, -1063.5], [-131.4, -84.0], eave, { outline: LOBBY_RING, y0, ...extra });

const ingramVolumes: Volume[] = [
  lobby(0, LOBBY_BASE, { coping: false }),
  lobby(LOBBY_BASE, LOBBY_GLASS, { facade: GLASS, blankFacade: "glass_ingram_plain", floors: 3, bayWidth: 2.96 }),
  lobby(LOBBY_GLASS, LOBBY, { facade: undefined, solidWall: "white" }),
  // Hall: silver metal walls and a roof rising from the lobby to the fly tower.
  ...HALL_TIERS.map(([u0, u1, south, north]): Volume =>
    flat([u0, u1], [-117.5, -88.5], south, { slopeU: north - south, facade: undefined, solidWall: "ingramMetal", roofColor: "ingramMetal" })),
  // Fly tower in buff brick with rooftop units.
  flat([-1103.5, -1090.5], [-120.5, -85.5], FLY, { facade: BUFF }),
  ...[-112.0, -103.0, -94.0].map((w): Volume => flat([-1099.5, -1095.5], [w - 2.0, w + 2.0], FLY + 1.4, { y0: FLY, facade: undefined, solidWall: "white", roofColor: "membrane", coping: false })),
  // Brick boxes flanking the hall, the west wing behind the plaza, and the east service wing.
  flat([-1090.5, -1083.6], [-129.1, -117.5], STAIR),
  flat([-1101.6, -1090.5], [-129.1, -120.5], LOBBY),
  flat([-1088.0, -1082.7], [-88.5, -77.7], STAIR),
  flat([-1101.6, -1088.0], [-88.5, -77.7], EAST),
];

const ingramSlabs: Slab[] = [];
// Metal roof edge of the hall cantilevered over the lobby fascia (sv-n-ingram).
// Stepped like a corbel so the edge flares out about 2 m over the fascia.
const FLARE_STEPS = 6, FLARE_Y0 = LOBBY + 0.2;
for (let k = 0; k < FLARE_STEPS; k++) {
  const y0 = FLARE_Y0 + (HALL_N - FLARE_Y0) * k / FLARE_STEPS, y1 = FLARE_Y0 + (HALL_N - FLARE_Y0) * (k + 1) / FLARE_STEPS + (k === FLARE_STEPS - 1 ? 0.05 : 0);
  ingramSlabs.push(box([-1064.0, -1064.0 + 2.0 * (k + 1) / FLARE_STEPS], [-115.8, -90.6], y0, y1 - y0, "ingramMetal"));
}
// Dark clerestory risers between the hall roof tiers (earth-close-ingram-lobby-from-ne).
for (const [, u1, , north] of HALL_TIERS.slice(0, 2)) ingramSlabs.push(box([u1 - 0.08, u1 + 0.02], [-117.4, -88.6], north - RISER, RISER, "blairGlass"));
// White fascia returns slightly proud of the glass, as in sv-n-ingram.
const LOBBY_N: Face = { axis: "u", at: -1063.5, flip: false };
ingramSlabs.push(onFace(LOBBY_N, [-131.6, -83.8], LOBBY_GLASS - 0.05, 0.12, 0.25, "white"));

const EAST_FACE: Face = { axis: "w", at: -77.7, flip: false };
ingramSlabs.push(
  box([-1098.0, -1088.5], [-77.7, -74.8], 0, I(0.4) + 1.0, "patio", { foundation: true }), // loading dock
  box([-1098.4, -1088.1], [-77.7, -74.2], I(0.4) + 4.2, 0.3, "blairDark"), // dock canopy
  onFace(EAST_FACE, [-1096.5, -1093.3], I(0.4) + 1.0, 3.0, 0.06, "blairDark"), // dock door
  onFace(EAST_FACE, [-1092.4, -1089.6], I(0.4) + 1.0, 3.0, 0.06, "blairDark"),
  box([-1074.0, -1069.0], [-82.6, -82.2], 0, 1.1, "blairBrick", { onGround: true }),
  box([-1074.1, -1068.9], [-82.7, -82.1], 1.1, 0.1, "blairStone", { onGround: true }),
);
for (const u of [-1100.4, -1086.4, -1084.4]) ingramSlabs.push(onFace(EAST_FACE, [u - 0.75, u + 0.75], I(0.4) + 5.0, 1.2, 0.07, "blairGlass"));

const ingramPavements: Pavement[] = [
  // East door landing from the 24th Ave parking walk.
  { tone: "patio", points: [[-1078.2, -84.0], [-1074.0, -84.0], [-1074.0, -79.0], [-1078.2, -79.0]] },
  { tone: "deck", points: [[-1104.0, -77.7], [-1083.0, -77.7], [-1083.0, -75.0], [-1104.0, -75.0]] },
  { tone: "deck", points: [[-1110.0, -69.0], [-1080.0, -69.0], [-1080.0, -64.0], [-1110.0, -64.0]] },
];

const ingramDoors: FittedDoor[] = [
  { u: -1067.5, w: -131.4, axis: "w", flip: true, y: I(0.15), width: 2.4, height: 2.6, glazed: true, storefront: true }, // lobby doors on the plaza
  { u: -1076.1, w: -84.0, axis: "w", y: I(-0.45), width: 2.0, height: 2.6, glazed: true, storefront: true }, // east lobby doors at the parking lot (unverified)
];

export const INGRAM_CENTER: Massing = {
  grid: GRID, baseH: 0, volumes: ingramVolumes, slabs: ingramSlabs, pavements: ingramPavements, doors: ingramDoors,
};
