import type { ArchHood, FeatureWindow, Massing, ParapetGable, RoofTone, Slab, SlabTone } from "./buildingSpecs";

// Calhoun Hall (way/261715433). Grid 5.2 deg: u runs north-south, w runs east. Plan from the OSM footprint (west face w 117.9,
// main block east face w 135.4, east wing to w 149.4), heights from the lidar fit (public/world/lidar-massing.json). Massing read from
// fresh Google Earth obliques (data/reference/calhoun-hall, 2026-12-10). Heights are above the building base (lowest footprint
// corner, at the NE corner of the east wing); the ground rises about 2.5 m to the west and south.
//
// Zones and their wall kinds (estimates by eye unless noted):
// - Main block, cross wings and end pavilions: brick_calhoun_plain over ashlar, with separate fitted sashes on four storeys.
// - Hidden window cells and the east wing brick: brick_calhoun_plain (same brick, no windows); wing windows are fitted sashes.
// - East wing ground storey (basement and ground floor where the grade falls east): limestone_calhoun coursed ashlar, 8.5 m high,
//   with the open stone portico at the SE corner. Three tall brick floors above it (round 2, see ROWS).
// - Gables: masonry parapet gables with stone coping and kneelers (no crow steps in the 2025 imagery), a cream stone arch over the
//   top-floor windows on every east, north and south gable, tall pointed arched window bays on the two west gables.
// - Pale limestone recess between the south pavilion and the east wing (ge-se-recess-h330, ge-h0-t65).
// - West entrance: tall limestone bay at the centre of the west face (ge-h90-t65 puts it mid-length, not at u -80) with a pointed door.
// - South entrance: stone surround at grade under the south gable arch (ge-h0-t65).

const PLAIN = "brick_calhoun_plain", LIME = "limestone_calhoun";
const BRICK: SlabTone = "calhounBrick", STONE: SlabTone = "calhounStone";
// Near-white stone of the gable arch rings (zoom-east-gable-arch: lit ring about [0.90, 0.89, 0.88], brighter than the trim stone).
const RING: SlabTone = "calhounRing";
// Pale light-grey speckled slate of the Earth roofs (ge-east-low-h270, ge-h0-t65), lighter than the shared slate tone.
const SLATE: RoofTone = "calhounSlate";

// Main block (OSM): west face, east edge of the hipped range, east face of the flat-roofed strip, south and north ends.
const W_WEST = 117.9, W_HIP = 131.5, W_EAST = 135.4, U_S = -114.9, U_N = -70.9;
const EAVE = 20; // lidar main eave
const CROSS_RISE = 2.4; // estimate: ridges of the cross wings meet the main hip ridge (lidar top about 22.3)
const SP_RISE = 1.7, NP_RISE = 2.0; // lidar ridges of the south and north end pavilions
// East wing (OSM u -104.8 to -81.2, w 135.4 to 149.4; notch at the NW corner of its north end). Lidar eave 19.3, ridge 2.2.
const WING_S = -104.8, WING_N = -81.2, WING_NOTCH_U = -85.5, WING_NOTCH_W = 138.9, WING_E = 149.4, WING_EAVE = 19.3, WING_RISE = 2.2;
const WING_RIDGE_W = (W_EAST + WING_E) / 2;
// East gable bay: the bay is 0.48 of the wing's east face in structure/east-h270 (283 of 590 px) and structure/top.png (131 of
// 275 px), so 11.2 m wide on the 23.6 m OSM wing; centre from the same frames. The window column sits in a recess (BAY_FACE) between
// brick faces BAY_FRONT, read from the dark and lit jamb bands either side of the column in ge-east-low-h270. Round 4: the shaded
// jamb reads as a 0.2 to 0.25 m dark strip in zoom-east-gable-arch, so the recess is about 0.4 m deep (estimate); the front stays at
// w 150.5. The recess is as wide as the arch ring outside (BAY_ARCH): the ring legs land on the jamb lines.
const BAY_C = -93.5, BAY_HALF = 5.6, BAY_FACE = 150.1, BAY_FRONT = BAY_FACE + 0.4;
// East gable arch (zoom-east-gable-arch, ge-arch-e-h270-t78, about 79 px/m from the 1.17 m window spacing): outer 4.13 to 4.3 m
// (drawn 4.2), ring 0.38 to 0.44 m, springing at the top-row window heads, rise about 2.2 to 2.3 m (0.52 to 0.55 of the width),
// tympanum from the window heads to the intrados about 0.9 of a window. The crown has a clear point (each side about 14 deg off
// level) while the head is no taller than a round one and the legs lean in a little where they meet the jambs, so it is drawn as a
// two-centered arch with its centres 0.28 of the half span off the axis and 0.18 under the spring (rise 2.27 m, 0.54 of the width;
// sides 12.5 deg off level at the crown, legs 82 deg at the spring). 0.34 and 0.22 read too Gothic against the photo.
// Round 3 drew a semicircle; a plain two-centered head with legs rising vertically (round 4 first pass, centres 0.12 and 0.2 off
// the axis) read round at the crown or too tall. Round 4 review: 0.28 and 0.18 still read sharper than the photo's gentle point, so
// centres 0.18 and 0.08 (sides 8.8 deg off level at the crown, legs 86 deg, rise 2.29 m, 0.545 of the width). Round 5 validator:
// that head reads nearly round against the photo's gentle point, while the straight-on frame (ge-arch-e-h270-t78) measures rise
// 0.545 of the width, so centres 0.22 and 0.12 keep the rise (2.28 m) with a clearer point (sides about 10.5 deg off level).
// The ring lines (ringArch) are drawn inside the frame, so the frame is the white ring (about 0.38 m, 0.09 of the width) plus the
// inner line.
// Round 6 validator: the tympanum (window heads to the intrados crown) reads 1.0 window heights against 0.85 in the photo, so the
// sashes grow to 2.15 m (heads and spring up 0.15) and centres 0.24 and 0.2 lower the rise to 2.17 m (0.52 of the width): the crown
// stays within 0.05 m of round 5 and the tympanum drops to about 0.8 of the taller window.
const BAY_ARCH = { width: 4.2, frame: 0.46, point: 0.24, drop: 0.2 };
const RECESS = BAY_ARCH.width / 2;
// Three brick floors over the limestone storey on every wing face (ge-portico-se-h315-t60 and t72: three rows of windows on the
// south, east and bay faces, the bottom sills on the stone). Storey about 3.6 m: the bay face is 3.14 storeys wide in
// ge-east-low-h270 and 75 px per storey against 23.75 px/m in ge-portico-se-h315-t60. The lidar eave 19.3 sits 2.97 storeys over the
// stone top, so the limestone storey is about 8.5 m over the base (about 7.4 m over the SE grade, 1.86 storeys in the t72 frame).
const STONE_TOP = 8.5;
const ROWS = [8.75, 12.35, 15.95]; // sills; top-row sill 3.35 m under the eave (ge-east-low-h270: about 3.3 m)
// Round 4 (zoom-east-gable-arch, 75 to 79 px/m): frames 0.80 to 0.82 m wide and 1.85 to 2.13 m tall, brick mullions about 0.35 m.
const SASH_H = 2.15, SASH_W = 0.85; // round 6: 2.15 m (height 2.5 of the width, zoom-east-gable-arch)
const SPRING = ROWS[2]! + SASH_H; // the cream arches spring at the top-row window heads (zoom-east-gable-arch, ge-arch-e-h270-t78)
// Gable parapets of the wing: the kneeler tops stand about 2.0 m over the wing eave and the arch crowns about 0.95 m over it
// (ge-east-low-h270 and ge-ground-east-h270; t60 reads more), so the parapet shoulders sit 1.0 m over the eave.
const PAR_EAVE = WING_EAVE + 1.0;

type Face = { axis: "u" | "w"; at: number; flip: boolean };
const EAST_WING: Face = { axis: "w", at: WING_E, flip: false };
const EAST_BAY: Face = { axis: "w", at: BAY_FACE, flip: false };
const BAY_FRONT_FACE: Face = { axis: "w", at: BAY_FRONT, flip: false };
const SOUTH_WING: Face = { axis: "u", at: WING_S, flip: true };
const NORTH_WING: Face = { axis: "u", at: WING_N, flip: false };

/** A rectangle standing out of a face by `out` meters, `c` the span along the face. */
const onFace = (f: Face, c: [number, number], y0: number, h: number, out: number, tone: SlabTone, inset = 0): Slab => {
  const n: [number, number] = f.flip ? [f.at - out, f.at - inset] : [f.at + inset, f.at + out];
  return f.axis === "w" ? { u: c, w: n, y0, h, tone } : { u: n, w: c, y0, h, tone };
};
const windowAt = (f: Face, c: number, y: number, width: number, height: number, depth?: number): FeatureWindow =>
  f.axis === "w" ? { u: c, w: f.at, axis: "w", flip: f.flip, y, width, height, profile: "sash", depth }
    : { u: f.at, w: c, flip: f.flip, y, width, height, profile: "sash", depth };
const hoodAt = (f: Face, c: number, h: Omit<ArchHood, "u" | "w" | "axis" | "flip">): ArchHood =>
  f.axis === "w" ? { u: c, w: f.at, axis: "w", flip: f.flip, ...h } : { u: f.at, w: c, flip: f.flip, ...h };
const gableAt = (f: Face, c: number, g: Omit<ParapetGable, "u" | "w" | "axis" | "flip">): ParapetGable =>
  f.axis === "w" ? { u: c, w: f.at, axis: "w", flip: f.flip, tone: BRICK, ...g } : { u: f.at, w: c, flip: f.flip, tone: BRICK, ...g };

const windows: FeatureWindow[] = [];
const details: Slab[] = [];
/** Fitted sash on its own chunky white stone sill block (every window in zoom-east-gable-arch and ge-arch-se-h315-t80: a separate
 * block a little wider than the frame and about 0.28 m tall, standing well proud; no continuous sill band). */
function sash(f: Face, c: number, y: number, width = SASH_W, height = SASH_H, depth?: number): void {
  windows.push(windowAt(f, c, y, width, height, depth));
  details.push(onFace(f, [c - width / 2 - 0.06, c + width / 2 + 0.06], y - 0.3, 0.3, 0.22, "calhounSill"));
}
/** Cream ring arch with a slight point, outlined by warm brown shadow lines about 0.1 m wide (zoom-east-gable-arch: about 0.015 of
 * the arch width outside, a wider shadow under the intrados). y is the spring. */
const ringArch = (outer: number, spring: number, frame = BAY_ARCH.frame, shade?: number): Omit<ArchHood, "u" | "w" | "axis" | "flip"> => {
  const { point, drop } = BAY_ARCH, half = outer / 2, c = point * half, d = drop * half;
  const rise = Math.sqrt((half + c) ** 2 + d * d - c * c) - d; // twoCenteredArc crown over the spring
  return { y: spring, width: outer, height: rise, frame, ring: true, point, drop, panel: BRICK, frameTone: RING,
    ringLines: { tone: "calhounLine", outer: 0.1, inner: 0.08, shade } };
};

// ---- East wing, east face (the user's "arch on the east side"; ge-east-low-h270, ge-ground-east-h270, ge-portico-se-h315-t60).
// Gable bay: a single sash, a column of three sashes per floor set in a recess under the big cream arch (BAY_ARCH), a single sash.
// Column windows 1.17 m apart, singles 3.6 m off centre.
// The bay column rows line up with the wing face rows (no half storey offset: ge-east-low-h270 puts both top-row sills on one line;
// the apparent step in ge-portico-se-h315-t72 is perspective).
const COLUMN = [-1.17, 0, 1.17];
for (const y of ROWS) {
  for (const d of COLUMN) sash(EAST_BAY, BAY_C + d, y);
  for (const d of [-3.6, 3.6]) sash(BAY_FRONT_FACE, BAY_C + d, y);
}
// Brick faces either side of the recessed window column and over it from the arch spring, up to the parapet (textured brick).
const bayBrick = (u: [number, number], y0: number): Slab => ({ u, w: [BAY_FACE, BAY_FRONT], y0, h: PAR_EAVE - y0, facade: PLAIN });
details.push(
  bayBrick([BAY_C - BAY_HALF, BAY_C - RECESS], STONE_TOP), bayBrick([BAY_C + RECESS, BAY_C + BAY_HALF], STONE_TOP),
  bayBrick([BAY_C - RECESS, BAY_C + RECESS], SPRING),
);
// Dark jamb strips down both sides of the recessed column from the ring legs to the limestone storey: the shaded south reveal reads
// 0.25 to 0.3 m wide in zoom-east-gable-arch, the lit north one a thin dark line. Their outer edges line up with the ring outside.
for (const [a, b] of [[-RECESS, 0.3 - RECESS], [RECESS - 0.08, RECESS]]) {
  details.push(onFace(EAST_BAY, [BAY_C + a!, BAY_C + b!], STONE_TOP, SPRING - STONE_TOP, 0.03, "calhounJamb"));
}
// Wing east face beside the gable bay, three rows: three sashes south of the bay (a single and a pair, ge-portico-se-h315-t60) and
// a pair north of it (ge-east-low-h270).
for (const y of ROWS) for (const u of [-103.5, -101.5, -100.0, -85.3, -83.8]) sash(EAST_WING, u, y);

// Wing gable ends rise to the parapet shoulders: a brick band from the eave up, flush with the parapet front (0.14 m proud).
const PAR_OUT = 0.14;
const gableFill = (f: Face, c: [number, number]): Slab => {
  const { u, w } = onFace(f, c, 0, 0, PAR_OUT, BRICK);
  return { u, w, y0: WING_EAVE - 0.1, h: PAR_EAVE - WING_EAVE + 0.1, facade: PLAIN };
};
const SOUTH_FRONT: Face = { ...SOUTH_WING, at: WING_S - PAR_OUT }, NORTH_FRONT: Face = { ...NORTH_WING, at: WING_N + PAR_OUT };

// ---- East wing, south face: gable with the arch over a pair of sashes framed in stone blocks (the chequered stone column in
// ge-portico-se-h315-t72), single sashes near each corner. Round 4 (ge-arch-s-h0-t76 head on): pair windows about 0.95 m wide and
// 1.35 m apart on separate sill blocks.
const S_C = WING_RIDGE_W;
for (const y of ROWS) {
  for (const d of [-0.68, 0.68]) sash(SOUTH_WING, S_C + d, y, 0.95);
  for (const c of [137.6, 147.3]) sash(SOUTH_WING, c, y);
}
for (const d of [-1.5, 1.5]) { // stone frame strips with alternating blocks
  details.push(onFace(SOUTH_WING, [S_C + d - 0.22, S_C + d + 0.22], STONE_TOP, SPRING - STONE_TOP, 0.08, STONE));
  for (let y = STONE_TOP + 0.35; y < SPRING - 0.3; y += 0.7) details.push(onFace(SOUTH_WING, [S_C + d - 0.42, S_C + d + 0.42], y, 0.35, 0.1, STONE));
}
for (const y of ROWS.slice(0, 2)) details.push(onFace(SOUTH_WING, [S_C - 1.6, S_C + 1.6], y + SASH_H + 0.2, 0.5, 0.06, STONE));
details.push(gableFill(SOUTH_WING, [W_EAST, WING_E]));

// ---- East wing, north face (ge-h225-t65): a parapet gable (not a hip: the gable, its arch and the wing roof behind it read clearly
// in that frame) with an arch over a pair of sashes, singles near the corners, three rows.
const N_C = (WING_NOTCH_W + WING_E) / 2;
for (const y of ROWS) {
  for (const d of [-0.62, 0.62]) sash(NORTH_WING, N_C + d, y);
  for (const c of [140.6, 147.7]) sash(NORTH_WING, c, y);
}
details.push(gableFill(NORTH_WING, [WING_NOTCH_W, WING_E]));

// ---- Limestone storey of the east wing and the stone portico (ge-portico-se-h315-t72 / t60; web article: the "stone portico" facing
// the law and business schools, east, shelters the Seasonal Cycles tile mural, 2.4 x 4.9 m with a segmental top).
// Read as: a big round arch on the south face near the SE corner, a stone corner pier, a solid stone wall on the east face with two
// dark doorways, then a second round arch of about the same size under the east gable. Behind them an open vaulted space at grade,
// the mural on its back wall seen through the east arch. Sizes are estimates: south arch 5.6 m clear with its outer crown about 1 m
// under the stone top (t72); east arch 5.4 m clear, its ring about 2.3 m under the stone top (t60), both semicircular heads.
// ge-portico-se-h315-t60 (23.75 px/m at the corner, south face seen at 50 deg, east face at 40 deg): about 3 m of solid stone between
// the corner and the south arch opening, doorways about 1.4 x 3.0 m (round 2 validator, t60), the east arch's outer edge 8.7 m from
// the corner. Round 4 (round 3 validator, t60): the solid corner pier on the east face is about 2.1 m, so the doorways sit 2.7 and
// 4.75 m from the corner (the second just clear of the gable bay).
//
// Passage (2026-12-12, the user knows the building): the hollow is a straight breezeway, not an L. A paved walk runs from the
// south sidewalk in through the south arch, straight north under the wing and out through an arch in the north face to the
// north sidewalk; the corner stays hollow and the east arch is a side opening of it with no path, only a small wall and some
// chairs (the user's words). Evidence: passage/ge-top-south-d60 and passage/ge-south-arch-h5-t40 show a walk about 3.5 to 4.5 m
// wide between two light edge lines running straight south from the south arch; the north mouth is under the canopy and in the
// wing's shadow in every Earth frame (passage/ge-north-face-h185-t35 and ge-north-mouth-h150-t45 show only a dark zone at the foot
// of the north face), so the north arch copies the south one (estimate). The passage keeps the south arch's line and width
// (PASS_W, 5 cm outside the arch jambs so the jamb soffits do not z-fight the side walls). The ground falls about 0.65 m from
// the south mouth to the north mouth (terrain: 1.08 and 0.42 over the base), so the floor follows the grade with no steps.
const PORTICO_U: [number, number] = [WING_S, -90.2]; // the wider corner porch under the east arch; the passage runs on to WING_N
const PASS_W: [number, number] = [140.95, 146.65];
const EAST_ARCH_C = -93.3, EAST_ARCH_HALF = 3.6; // hood (outer surround) half width
const PIER_W = 147.6; // corner pier and east wall from here to the east face
const SOUTH_ARCH_C = 143.8; // south arch opening w 141.0 to 146.6, and the passage axis
const STONE_FRONT = BAY_FRONT + 0.05; // stone storey face under the gable bay
const LIME_SLAB = (u: [number, number], w: [number, number]): Slab => ({ u, w, y0: -0.5, h: STONE_TOP + 0.5, facade: LIME });
details.push(
  // Corner pier, flush with the arch surrounds (they stand 0.12 m proud).
  LIME_SLAB([WING_S - 0.12, WING_S + 1.0], [PIER_W, WING_E + 0.12]),
  // East wall between the corner pier and the east arch: flush with the wing face south of the gable bay, the bay face north of it.
  LIME_SLAB([WING_S + 1.0, BAY_C - BAY_HALF], [PIER_W, WING_E + 0.12]),
  LIME_SLAB([BAY_C - BAY_HALF, EAST_ARCH_C - EAST_ARCH_HALF], [PIER_W, STONE_FRONT]),
  LIME_SLAB([EAST_ARCH_C + EAST_ARCH_HALF, BAY_C + BAY_HALF], [PIER_W, STONE_FRONT]),
  // Two dark doorways in the east wall.
  ...[-102.1, -100.05].map((u): Slab => onFace({ axis: "w", at: WING_E + 0.12, flip: false }, [u - 0.7, u + 0.7], 0.8, 3.0, 0.05, "glass")),
  // Stone sill course on top of the limestone storey, all round the wing.
  onFace(EAST_WING, [WING_S - 0.2, BAY_C - BAY_HALF], STONE_TOP - 0.25, 0.3, 0.2, STONE),
  onFace({ ...EAST_BAY, at: STONE_FRONT }, [BAY_C - BAY_HALF, BAY_C + BAY_HALF], STONE_TOP - 0.25, 0.3, 0.12, STONE),
  onFace(EAST_WING, [BAY_C + BAY_HALF, WING_N + 0.2], STONE_TOP - 0.25, 0.3, 0.2, STONE),
  onFace(SOUTH_WING, [W_EAST, WING_E + 0.2], STONE_TOP - 0.25, 0.3, 0.2, STONE),
  onFace(NORTH_WING, [WING_NOTCH_W, WING_E + 0.2], STONE_TOP - 0.25, 0.3, 0.2, STONE),
);
const PASS_ARCH = { width: 5.6, spring: 3.4, height: 6.1, orders: 2, step: 0.22, depthStep: 0.1, soffit: 1.0, soffitTone: "calhounSoffit" } as const;
const NORTH_ARCH_Y = 0.2; // the north mouth grade is 0.42 over the base (south 1.08 with the hood foot at 0.8): the foot sits just under it
const hoods: ArchHood[] = [
  hoodAt(SOUTH_WING, SOUTH_ARCH_C, { y: 0.8, width: 2 * (PIER_W - SOUTH_ARCH_C), height: STONE_TOP - 0.8, frameTone: STONE, opening: { ...PASS_ARCH } }),
  // North mouth of the passage: the south arch's twin on the same line (estimate, see Passage above).
  hoodAt(NORTH_WING, SOUTH_ARCH_C, { y: NORTH_ARCH_Y, width: 2 * (PIER_W - SOUTH_ARCH_C), height: STONE_TOP - NORTH_ARCH_Y, frameTone: STONE, opening: { ...PASS_ARCH } }),
  hoodAt({ ...EAST_BAY, at: STONE_FRONT }, EAST_ARCH_C, { y: 0.3, width: 2 * EAST_ARCH_HALF, height: STONE_TOP - 0.3, frameTone: STONE,
    opening: { width: 5.4, spring: 3.1, height: 5.8, orders: 2, step: 0.2, depthStep: 0.1, soffit: STONE_FRONT - PIER_W, soffitTone: "calhounSoffit" } }),
];
// Plinth step across the foot of the east arch and the stone piers either side (round 3 validator; height an estimate). It starts
// behind the low wall below.
const LOW_WALL: [number, number] = [PIER_W, PIER_W + 0.45];
details.push({ onGround: true, u: [EAST_ARCH_C - EAST_ARCH_HALF - 0.1, EAST_ARCH_C + EAST_ARCH_HALF + 0.1], w: [LOW_WALL[1], STONE_FRONT + 0.25], h: 0.3, tone: STONE });
// The east arch is a side opening with no path (the user: "just a small wall and some chairs"): a low stone wall across the
// opening at the inner end of its reveal, about 0.85 m over the porch floor with a stone cap (height an estimate), and two cafe
// tables with chairs in the porch east of the walk line (patioTables; y is the flagstone floor there: grade 0.55 to 0.62 plus the
// 0.17 m pavement lift).
details.push({ onGround: true, u: [EAST_ARCH_C - 2.75, EAST_ARCH_C + 2.75], w: LOW_WALL, h: 0.85, tone: STONE, cap: true, capTone: STONE });
const chairs = [{ u: -94.7, y: 0.79 }, { u: -91.9, y: 0.72 }].map(({ u, y }) => ({ u, w: 146.2, y, tone: "umbrellaGreen" as SlabTone }));
// Flat stone ceiling over the porch and the passage, just over the arch crowns (south crown 6.9 m over the base, north 6.3); the
// brick floors above sit on it. The soffits reach 0.88 m in from each face (0.12 proud plus 1.0 deep), so the ceiling starts
// 0.85 m in, just behind their inner faces, and runs into the side walls and behind the east arch's inner face (w 147.72).
details.push({ u: [WING_S + 0.85, WING_N - 0.85], w: [PASS_W[0] - 0.05, PIER_W + 0.15], y0: 7.2, h: 0.3, tone: "calhounSoffit" });
// Mural panel on the passage west wall, facing out through the east arch: a stone-edged panel with a segmental top, filled with
// four plain warm colour fields (season blocks). Not a copy of the artwork.
const MURAL_WALL: Face = { axis: "w", at: PASS_W[0], flip: false };
hoods.push(hoodAt(MURAL_WALL, EAST_ARCH_C, { y: 1.2, width: 5.2, height: 2.75, rise: 0.5, frame: 0.15, panel: "calhounOchre", frameTone: STONE }));
(["calhounOlive", "calhounOchre", "calhounRust", "sky"] as const).forEach((tone, i) => {
  const u0 = EAST_ARCH_C - 2.4 + i * 1.2;
  details.push(onFace(MURAL_WALL, [u0 + 0.05, u0 + 1.15], 1.6, 1.75, 0.19, tone, 0.15));
});
// Small windows in the limestone storey north of the portico (basement and ground floor, estimates). The north face's three went
// with the north arch, whose surround now fills that face from w 140.0 to 147.6.
for (const u of [-88.8, -85.9, -83.3]) windows.push(windowAt(u > BAY_C + BAY_HALF ? EAST_WING : { ...EAST_BAY, at: STONE_FRONT }, u, 2.3, 0.9, 2.0));
windows.push(windowAt(SOUTH_WING, 138.2, 2.8, 0.9, 2.0));

// ---- Main block gables: parapet gables with an arch over three top-floor lights (east, north, south) or a tall pointed window
// bay (west, ge-h90-t65). Cross wings at both ends carry gables to the west and east; the end pavilions to the south and north.
const CW_S: [number, number] = [U_S, -106.3], CW_N: [number, number] = [-79.5, U_N];
const cwS = (CW_S[0] + CW_S[1]) / 2, cwN = (CW_N[0] + CW_N[1]) / 2;
const SP_W: [number, number] = [120.9, 130.9], NP_W: [number, number] = [120.8, 132.8]; // OSM pavilion projections
const SP_U = -117.1, NP_U = -68.1;
const RECESS_E = SP_W[1] + 3.8; // east edge of the pale limestone recess on the south face
const WEST: Face = { axis: "w", at: W_WEST, flip: true }, EAST: Face = { axis: "w", at: W_EAST, flip: false };
const SOUTH_END: Face = { axis: "u", at: SP_U, flip: true }, NORTH_END: Face = { axis: "u", at: NP_U, flip: false };
const crossGable = (width: number, rise = CROSS_RISE) => ({ width, eave: EAVE, rise, above: 0.9, apex: 1.0, kneeler: [0.8, 1.0] as [number, number], foot: 0.4 });
// Wing parapets stand on the brick bands that carry the faces up to PAR_EAVE, so their foot is short. Bay apex about 4.3 m over the
// wing eave in ge-east-low-h270 and ge-ground-east-h270 (drawn 4.4).
const wingGable = (width: number, rise: number, above: number) => ({ width, eave: PAR_EAVE, rise, above, apex: 1.0, kneeler: [0.8, 1.0] as [number, number], foot: 0.1 });
const parapetGables: ParapetGable[] = [
  gableAt({ ...EAST_BAY, at: BAY_FRONT - PAR_OUT }, BAY_C, wingGable(2 * BAY_HALF, WING_RISE, 1.2)),
  gableAt(SOUTH_WING, WING_RIDGE_W, wingGable(WING_E - W_EAST, WING_RISE, 1.0)),
  gableAt(NORTH_WING, N_C, wingGable(WING_E - WING_NOTCH_W, 1.65, 1.2)),
  gableAt(WEST, cwS, crossGable(CW_S[1] - CW_S[0])), gableAt(WEST, cwN, crossGable(CW_N[1] - CW_N[0])),
  gableAt(EAST, cwS, crossGable(CW_S[1] - CW_S[0])), gableAt(EAST, cwN, crossGable(CW_N[1] - CW_N[0])),
  gableAt(SOUTH_END, (SP_W[0] + SP_W[1]) / 2, crossGable(SP_W[1] - SP_W[0], SP_RISE)),
  gableAt(NORTH_END, (NP_W[0] + NP_W[1]) / 2, crossGable(NP_W[1] - NP_W[0], NP_RISE)),
];
// Cream ring arches with a slight point, drawn on the brick faces that carry each gable up. East bay: BAY_ARCH, crown 20.22.
// South: outer about 4.6 to 5.0 m with a 0.45 m ring and its crown about 20.75 (ge-arch-s-h0-t76), drawn 4.8. North: 4.2, crown
// 20.22 (ge-north-end-h200-t70 shows the same motif, too far for a finer read).
hoods.push(
  // East bay: the recess shadow runs on up under the south half of the ring from the wide south jamb strip, thinning to nothing at
  // the crown (zoom-east-gable-arch, both frames).
  hoodAt(BAY_FRONT_FACE, BAY_C, ringArch(BAY_ARCH.width, SPRING, BAY_ARCH.frame, 0.4)),
  hoodAt(SOUTH_FRONT, S_C, ringArch(4.8, 18.13, 0.49)),
  hoodAt(NORTH_FRONT, N_C, ringArch(4.2, SPRING)),
);
// Main block east, south and north gables (ge-arch-se-h315-t80, ge-east-low-h270): the same cream pointed ring over three equal
// top-floor windows with dark jambs, their heads at the spring, a brick tympanum about a window high with a narrow slit under the
// crown. Sizes are estimates scaled from the wing arches: outer 4.2 m, spring 17.9, crown 20.17.
const MAIN_SPRING = 17.9;
for (const [f, c] of [[EAST, cwS], [EAST, cwN], [SOUTH_END, (SP_W[0] + SP_W[1]) / 2], [NORTH_END, (NP_W[0] + NP_W[1]) / 2]] as [Face, number][]) {
  hoods.push(hoodAt(f, c, ringArch(4.2, MAIN_SPRING)));
  // Brick backing under the arch (hides the storey texture behind the fitted windows), with dark jamb lines under the ring legs.
  details.push(onFace(f, [c - 2.1, c + 2.1], MAIN_SPRING - 2.6, 2.6, 0.1, BRICK));
  for (const [a, b] of [[-2.1, -1.9], [1.95, 2.1]]) details.push(onFace(f, [c + a!, c + b!], MAIN_SPRING - 2.6, 2.6, 0.12, "calhounJamb"));
  for (const d of [-1.1, 0, 1.1]) sash(f, c + d, MAIN_SPRING - 2.0, 0.75, 2.0, 0.3);
  details.push(onFace(f, [c - 0.1, c + 0.1], MAIN_SPRING + 0.55, 0.8, 0.22, "glass")); // the slit, in front of the arch panel
}
for (const c of [cwS, cwN]) {
  hoods.push(hoodAt(WEST, c, { y: 12.8, width: 4.6, height: 6.6, rise: 3.0, frame: 0.5, pointed: true, panel: BRICK, frameTone: STONE }));
  windows.push({ ...windowAt(WEST, c, 13.3, 3.2, 5.3, 0.26), profile: undefined, arch: 1.5, columns: 3 });
  details.push(onFace(WEST, [c - 1.8, c + 1.8], 13.15, 0.15, 0.2, "limestone"));
}

// ---- West entrance at the middle of the west face (ge-h90-t65, ge-ground-west-h90): a tall limestone bay between stone piers from
// grade to just under the eave, a stone-mullioned window stack and a pointed arched door on a short stoop. Sizes are estimates.
const ENTRY_U = -92.5, ENTRY_FACE = W_WEST - 0.3;
const WEST_BAY: Face = { axis: "w", at: ENTRY_FACE, flip: true };
details.push(
  { u: [ENTRY_U - 2.1, ENTRY_U + 2.1], w: [ENTRY_FACE, W_WEST + 0.05], y0: 0, h: 19.0, tone: STONE },
  ...[-1, 1].map((s): Slab => ({ u: [ENTRY_U + s * 2.1 - 0.25, ENTRY_U + s * 2.1 + 0.25], w: [ENTRY_FACE - 0.25, W_WEST + 0.05], y0: 0, h: 19.6, tone: STONE })),
);
windows.push({ ...windowAt(WEST_BAY, ENTRY_U, 8.0, 2.7, 10.2, 0.16), profile: undefined, columns: 3, arch: 0.6 });
// The terrace levels out at the entrance. Use the high end of each 1.8 m
// opening from the terrain profile, relative to the low corner of the wing.
for (const [u, grade] of [[-111, 2.44], [-106, 2.3], [-101, 2.15], [-97, 2.13],
  [-88, 1.92], [-84, 1.57], [-79, 0.95], [-74.5, 0.82]] as const) {
  windows.push(windowAt(WEST, u, grade + 0.38, 1.8, 1.3, 0.18));
}

// ---- South entrance under the south gable arch (ge-h0-t65): stone surround at grade and stone strips framing the window column.
const SP_C = (SP_W[0] + SP_W[1]) / 2;
details.push(
  onFace(SOUTH_END, [SP_C - 1.6, SP_C + 1.6], 0, 6.7, 0.25, STONE),
  ...[-1, 1].map((s) => onFace(SOUTH_END, [SP_C + s * 1.42 - 0.18, SP_C + s * 1.42 + 0.18], 6.7, 9.5, 0.15, STONE)),
  // Pale limestone recess between the south pavilion and the east wing, eave high (ge-se-recess-h330: 90 px against 28 px/m on the
  // pavilion gable, about 3.2 m seen at 30 degrees, so about 3.8 m wide from the pavilion; the last 0.7 m to the corner stays brick).
  { u: [U_S - 0.12, U_S], w: [SP_W[1], RECESS_E], y0: 0, h: EAVE + 0.1, tone: STONE },
);
for (const y of [7.6, 10.9, 14.2]) windows.push(windowAt({ axis: "u", at: U_S - 0.12, flip: true }, (SP_W[1] + RECESS_E) / 2, y, 0.7, 1.3));

// Carry the east gable's dressed sills around the main block. The plans show
// triples under each gable and four more stacks between the west projections.
// Keep the upper west arches and the tall entrance light clear of every stack.
const mainSills = [5.15, ...ROWS];
const stack = (face: Face, c: number, sills: number[], count = 1) => {
  for (const y of sills) {
    // The pane grid is textured. One backing and sill for each group keeps
    // the mullioned windows cheap even across the long west elevation.
    const width = SASH_W + (count - 1) * 1.06;
    windows.push({ ...windowAt(face, c, y, width, SASH_H), columns: count });
    details.push(onFace(face, [c - width / 2 - 0.06, c + width / 2 + 0.06], y - 0.3, 0.3, 0.22, "calhounSill"));
  }
};
for (const c of [cwS, cwN]) {
  for (const d of [-3.18, 3.18]) {
    stack(EAST, c + d, mainSills);
    stack(WEST, c + d, mainSills);
  }
  stack(EAST, c, mainSills.slice(0, -1), 3);
  stack(WEST, c, mainSills.slice(0, 2), 3);
}
for (const c of [-102.4, -98.5, -86.4, -82.5]) stack(WEST, c, mainSills, 3);
for (const c of [-95.55, -89.45]) stack(WEST, c, mainSills);
for (const face of [SOUTH_END, NORTH_END]) {
  const c = face === SOUTH_END ? SP_C : (NP_W[0] + NP_W[1]) / 2;
  stack(face, c, face === SOUTH_END ? ROWS.slice(0, 2) : mainSills.slice(0, -1), 2);
  for (const d of [-3.42, 3.42]) stack(face, c + d, mainSills);
}
// The end of the main range shows either side of each projecting pavilion.
stack({ axis: "u", at: U_S, flip: true }, 119.4, mainSills);
const northReturn: Face = { axis: "u", at: U_N, flip: false };
for (const c of [119.4, 134.1]) stack(northReturn, c, mainSills);
for (const [face, span] of [[WEST, [U_S, ENTRY_U - 2.35]], [WEST, [ENTRY_U + 2.35, U_N]], [EAST, CW_S], [EAST, CW_N],
  [NORTH_END, NP_W], [SOUTH_END, [SP_W[0], SP_C - 1.6]], [SOUTH_END, [SP_C + 1.6, SP_W[1]]]] as [Face, [number, number]][]) {
  details.push(onFace(face, span, 4.52, 0.16, 0.14, STONE));
}

// Set the north double doors on a stone surround proud of the ashlar courses.
const northDoor = { centre: 125, projection: 0.2 };
details.push(
  onFace(NORTH_END, [northDoor.centre - 1.14, northDoor.centre + 1.14], 0, 3.25, northDoor.projection, STONE),
  onFace(NORTH_END, [northDoor.centre - 1.24, northDoor.centre + 1.24], 3.25, 0.17, 0.32, "calhounSill"),
);

export const CALHOUN: Massing = {
  grid: 5.2,
  baseH: 4.6, // estimate: warm ashlar base, about the basement storey on the west (historic photo)
  baseTone: "stone",
  baseWarm: true,
  volumes: [
    // Main hipped range (lidar eave 20), with a flat-roofed strip along its east side (flat membrane roof between the hip and the
    // east wing in ge-portico-s-h350-t72 and ge-h0-t65).
    { u: [U_S, U_N], w: [W_WEST, W_HIP], eave: EAVE, roof: "hip", roofColor: SLATE, ridge: 2.4, ridgeAlong: "u", floors: 6, facade: PLAIN, bands: [], blankFacade: PLAIN },
    { u: [CW_S[1], CW_N[0]], w: [W_HIP, W_EAST], eave: 19.6, roof: "flat", coping: true, roofColor: "membrane", floors: 6, facade: PLAIN, bands: [], blankFacade: PLAIN },
    // Cross wings at both ends, ridge across the building, gables west and east.
    { u: CW_S, w: [W_WEST, W_EAST], eave: EAVE, roof: "gable", roofColor: SLATE, ridge: CROSS_RISE, ridgeAlong: "w", floors: 6, facade: PLAIN, bands: [], smoothRoof: true, blankFacade: PLAIN },
    { u: CW_N, w: [W_WEST, W_EAST], eave: EAVE, roof: "gable", roofColor: SLATE, ridge: CROSS_RISE, ridgeAlong: "w", floors: 6, facade: PLAIN, bands: [], smoothRoof: true, blankFacade: PLAIN },
    // End pavilions (OSM projections), ridge along the building, gables south and north.
    { u: [SP_U, -110], w: SP_W, eave: EAVE, roof: "gable", roofColor: SLATE, ridge: SP_RISE, ridgeAlong: "u", floors: 6, facade: PLAIN, bands: [], smoothRoof: true, blankFacade: PLAIN },
    { u: [-76, NP_U], w: NP_W, eave: EAVE, roof: "gable", roofColor: SLATE, ridge: NP_RISE, ridgeAlong: "u", floors: 6, facade: PLAIN, bands: [], smoothRoof: true, blankFacade: PLAIN },
    // East wing limestone storey either side of the passage (west part, north end west of the passage, east part from the porch
    // to the north face). Their inner faces are the passage side walls.
    { u: [WING_S, WING_NOTCH_U], w: [W_EAST, PASS_W[0]], y0: -0.5, eave: STONE_TOP, roof: "flat", facade: LIME, blankFacade: LIME, floors: 2, bands: [] },
    { u: [WING_NOTCH_U, WING_N], w: [WING_NOTCH_W, PASS_W[0]], y0: -0.5, eave: STONE_TOP, roof: "flat", facade: LIME, blankFacade: LIME, floors: 2, bands: [] },
    { u: [PORTICO_U[1], WING_N], w: [PASS_W[1], WING_E], y0: -0.5, eave: STONE_TOP, roof: "flat", facade: LIME, blankFacade: LIME, floors: 2, bands: [] },
    // East wing brick floors over the stone storey: ridge along the wing (lidar), gables south and north. The north end keeps a low
    // gable under its north parapet: lidar fits that end as a 21.5 m hip, but ge-h225-t65 shows the parapet gable with its arch and the
    // wing roof running back from it; the raised parapet (kneelers 21.3 m, apex 23.2 m) is what the lidar sees there.
    { u: [WING_S, WING_NOTCH_U], w: [W_EAST, WING_E], y0: STONE_TOP, eave: WING_EAVE, roof: "gable", roofColor: SLATE, ridge: WING_RISE, ridgeAlong: "u", facade: PLAIN, blankFacade: PLAIN, floors: 3, bands: [], smoothRoof: true },
    { u: [WING_NOTCH_U, WING_N], w: [WING_NOTCH_W, WING_E], y0: STONE_TOP, eave: WING_EAVE, roof: "gable", roofColor: SLATE, ridge: 1.65, ridgeAlong: "u", facade: PLAIN, blankFacade: PLAIN, floors: 3, bands: [], smoothRoof: true },
    // East gable bay: 0.8 m projection to the recessed column face, walls up to the parapet shoulders, and its cross gable roof
    // running back to the wing ridge (ridge level with the wing ridge, 21.5 m).
    { u: [BAY_C - BAY_HALF, BAY_C + BAY_HALF], w: [WING_E, BAY_FACE], y0: STONE_TOP, eave: PAR_EAVE, roof: "flat", facade: PLAIN, blankFacade: PLAIN, floors: 3, bands: [] },
    // Its east end stops 0.25 m short of the parapet gable's back face (BAY_FRONT - 0.55; the roof runs 0.1 past its end), over the
    // bay's flat roof: round 3 ended it inside the parapet, and its slope edge showed through the gable brick as a dotted diagonal
    // (still faintly at 0.05 m short). Its sides sit 0.3 m in so the eave overhang ends flush with the bay walls.
    { u: [BAY_C - BAY_HALF + 0.3, BAY_C + BAY_HALF - 0.3], w: [WING_RIDGE_W, BAY_FRONT - 0.55 - 0.35], y0: WING_EAVE, eave: PAR_EAVE, roof: "gable", roofColor: SLATE, ridge: WING_EAVE + WING_RISE - PAR_EAVE, ridgeAlong: "w", facade: PLAIN, blankFacade: PLAIN, floors: 1, bands: [], smoothRoof: true },
  ],
  parapetGables,
  hoods,
  featureWindows: windows,
  doors: [
    { u: ENTRY_U, w: ENTRY_FACE, y: 2.8, width: 3.0, height: 4.4, axis: "w", flip: true, arch: 1.5, pointed: true },
    { u: SP_U - 0.25, w: SP_C, y: 2.65, width: 2.2, height: 3.3, flip: true, arch: 1.1 },
    // The basement corridor below suite 102 runs out at the north pavilion, where the grade drops away.
    { u: NP_U + northDoor.projection, w: northDoor.centre, y: 0.65, width: 1.86, height: 2.45, paint: "black", glazed: true },
  ],
  slabs: details,
  pavements: [
    // Entry walk west from the stoop (3 m wide, path position estimated).
    { points: [[ENTRY_U - 1.5, ENTRY_FACE - 2.3], [ENTRY_U + 1.5, ENTRY_FACE - 2.3], [ENTRY_U + 1.5, 104], [ENTRY_U - 1.5, 104]], tone: "paving" },
    // Flagstone floor the whole length of the passage, face to face through both arch reveals, plus the wider porch under the east
    // arch (its east edge runs 0.1 m into the porch walls, up to the east arch's inner face). It follows the grade.
    { points: [[WING_S, PASS_W[0] + 0.01], [WING_N, PASS_W[0] + 0.01], [WING_N, PASS_W[1] - 0.01], [PORTICO_U[1], PASS_W[1] - 0.01],
      [PORTICO_U[1], PIER_W + 0.1], [WING_S + 0.88, PIER_W + 0.1], [WING_S + 0.88, PASS_W[1] - 0.01], [WING_S, PASS_W[1] - 0.01]], tone: "flagstone" },
  ],
  // The walk through the passage, in the campus sidewalk tone, from each mouth (0.5 m under the passage floor, which stands 0.09 m
  // over it) straight out along the passage line to the centre line of the next sidewalk: way/259811256 crosses the line at u
  // -117.44 (34.8 deg off square, so the square end lies past its near edge and short of its far edge across the whole 3.4 m), and
  // way/259997610 at u -64.84 (5.3 deg off square). 3.4 m wide: the light edge lines in passage/ge-top-south-d60 and
  // ge-south-arch-h5-t40 are 3.4 to 4.6 m apart. The walks follow the grade (1.75 m over the base at the south sidewalk, 1.08 at
  // the south mouth, 0.42 at the north mouth, -0.65 at the north sidewalk), so no steps.
  walks: [
    { points: [[WING_S + 0.5, SOUTH_ARCH_C], [-117.44, SOUTH_ARCH_C]], width: 3.4, tone: "sidewalk" },
    { points: [[WING_N - 0.5, SOUTH_ARCH_C], [-64.84, SOUTH_ARCH_C]], width: 3.4, tone: "sidewalk" },
  ],
  patioTables: chairs,
  stairs: [
    { u: ENTRY_U, w: ENTRY_FACE, width: 4, axis: "w", flip: true, y0: 1.9, rise: 0.9 },
    { u: SP_U - 0.25, w: SP_C, width: 3, flip: true, y0: 2.35, rise: 0.3 },
  ],
};
