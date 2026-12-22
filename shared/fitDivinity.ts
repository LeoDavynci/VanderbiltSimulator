import type { Fence, FittedBeam, FittedDoor, Massing, Pavement, PavingCourse, Slab, SlabTone, Spire, Stair, Volume } from "./buildingSpecs";
import { BENTON_LEAD, type ChapelFront } from "./chapelFront";
import type { GabledWall } from "./gabledWall";
import type { GardenItem } from "./gardenKit";

// Vanderbilt Divinity School (Oberlin Divinity Quadrangle, 1959) with Benton Chapel. Grid 5.4: u runs north-ish, w east-ish.
// Plan from the OSM ring (relation/7779785) and the class 6 lidar grid (data/lidar/out/building-chm.json, sampled on this grid);
// the look from the Google Earth frames in data/reference/divinity (README there). Lidar heights win over photo reads. They are
// meters above the CHM base, which sits about 0.2 m below the game base; that is inside the lidar rounding and is ignored.
//
// Grade falls about 6.5 m across the complex (terrain heights above the base, the lowest footprint corner at the east gable):
// west walk 3.5 (north) to 6.3 (south), inner courtyard and chapel south door about 5.5, north entrance about 1.6, east gable 0.
// So the west wing shows two to three storeys to the walk, the north and east faces four.
//
// Facade zones (Google Earth frames) and the tile each uses:
// - west wing, north range, courtyard range: dark purple-brown brick, small pale-framed punched windows in even rows (brick_divinity)
// - chapel nave: pierced brick screen, a dense grid of small openings two to a 3.75 m bay (brick_benton_pierced)
// - chapel aisles: tall narrow windows under copper lean-to roofs (brick_divinity_aisle)
// - tower, gable ends, the plain nave bay by the tower: plain brick (brick_divinity_plain), openings fitted as slabs
// - gable ends of the east range and (README) the west wing south end: five tall window strips with spandrel panels, fitted

const BRICK = "brick_divinity", PLAIN = "brick_divinity_plain", AISLE = "brick_divinity_aisle", PIERCED = "brick_benton_pierced";
// fineSeams: tighter, thinner standing seams on the copper (round 3 validator read of the obliques).
const ROOF: Partial<Volume> = { roofColor: "verdigris", gableTone: "divinityBrick", bands: [], fineSeams: true };
const BAY = 2.6; // punched window pitch on the west wing and east range (estimate)
// North range and narthex: smaller windows at a tighter pitch (north-face.png, round 3): about 0.73 x 1.26 m at 2.2 m.
const SMALL = "brick_divinity_small", NR_BAY = 2.2;

// West wing along the walk. Lidar: roof cells from w 163 to 177.5, ridge 16 m at w 170 to 170.5, eaves 13 m; the OSM ring's
// east edge at 174.6 is the courtyard face of a lower strip, but the lidar roof runs on to 177.5, so the wing is 14.2 m deep.
const WW: [number, number] = [163.2, 177.4], WW_C = (WW[0] + WW[1]) / 2;
// Ridge kept at 3.1: a third lidar read (round 4) gives a median ridge of 15.9 m over base at w 169.5 to 170.5, so the
// validator's +0.8 m would overshoot it. The 17.4 m and higher cells are the roof vents and the stack.
const WW_S = -199.0, WW_EAVE = 13.0, WW_RIDGE = 3.1;
// North range (lidar ridge 16.4 at u -151, eaves 13.4) and its east part, offset 3.5 m south (ridge 17 at u -154.5).
const NR_U: [number, number] = [-157.0, -145.0], NR_EAVE = 13.4;
const ER_U: [number, number] = [-160.3, -148.7], ER_W: [number, number] = [222.9, 245.3], ER_EAVE = 14.0, ER_C = (ER_U[0] + ER_U[1]) / 2;
// Chapel nave: eave 20.8, ridge 24.3, from the south end to u -158.6 (lidar). The lidar cells put the walls at w 209.5 and 223, 0.5 m
// cells that take in the roof edge. The overhead roof and the front's own height to width in the 2026-12 photo both give 12.5 m. The
// lidar roof runs to u -201.5 (round 2 check at 0.5 m; the validator read -203.5 off top.png, lidar wins).
const CH_W: [number, number] = [209.75, 222.25], CH_C = (CH_W[0] + CH_W[1]) / 2, CH_S = -201.6, CH_N = -158.6, CH_EAVE = 20.8;
// Bell tower: lidar 33.2 at the edges to 33.9 in the middle over u -174.5..-168.6, w 205.5..211.5 on the nave's west side.
// Top set to the lidar maximum (the validator asked for 34.5; the lidar does not reach it).
// The shaft is slimmer than the lidar cells: about 5.2 m across in the 2026-12 photo from the walk.
const TW_U: [number, number] = [-174.2, -169.0], TW_W: [number, number] = [205.7, 210.9], TW_TOP = 33.9;
const TW_C: [number, number] = [(TW_U[0] + TW_U[1]) / 2, (TW_W[0] + TW_W[1]) / 2];

const flat = (u: Volume["u"], w: Volume["w"], eave: number, extra: Partial<Volume> = {}): Volume => ({ u, w, eave, roof: "flat", bands: [], ...extra });

const slabs: Slab[] = [];
const box = (u: [number, number], w: [number, number], y0: number, h: number, tone: SlabTone): Slab => ({ u, w, y0, h, tone });

// A thin piece on a wall face. axis "u": the face is at u = face, normal +u (out 1) or -u (out -1), spanning across in w.
// axis "w": the face is at w = face, normal +w or -w, spanning across in u. depth is how far it stands proud.
type Face = { axis: "u" | "w"; face: number; out: 1 | -1 };
const onFace = (f: Face, across: [number, number], y0: number, h: number, depth: number, tone: SlabTone, from = 0): Slab => {
  const d: [number, number] = f.out > 0 ? [f.face + from, f.face + from + depth] : [f.face - from - depth, f.face - from];
  return f.axis === "u" ? box(d, across, y0, h, tone) : box(across, d, y0, h, tone);
};
// Plain brick plate over a face that the volume tiles with windows (gable ends, the plain nave bays).
const plate = (f: Face, across: [number, number], y0: number, h: number): Slab => {
  const d: [number, number] = f.out > 0 ? [f.face, f.face + 0.08] : [f.face - 0.08, f.face];
  return f.axis === "u" ? { u: d, w: across, y0, h, facade: PLAIN } : { u: across, w: d, y0, h, facade: PLAIN };
};

// Five tall window strips on a gable end (east gable in oblique-h270, read close up; the README notes the same on the
// south-pointing gable of the west wing). Each strip: a pale frame, dark glass per floor and a mauve spandrel panel between
// floors. Strip width, pitch and floor heights scaled from the east gable (11.6 m wide, about 0.95 m strips at 1.45 m); estimates.
function gableStrips(f: Face, centre: number, pitch: number, width: number, floors: number[], paneH: number): void {
  for (let i = -2; i <= 2; i++) {
    const c = centre + i * pitch, half = width / 2;
    const y0 = floors[0]! - 0.15, y1 = floors[floors.length - 1]! + paneH + 0.15;
    slabs.push(onFace(f, [c - half - 0.08, c + half + 0.08], y0, y1 - y0, 0.05, "limestone"));
    slabs.push(onFace(f, [c - half, c + half], y0 + 0.1, y1 - y0 - 0.2, 0.03, "divinitySlat", 0.05));
    for (const y of floors) slabs.push(onFace(f, [c - half, c + half], y, paneH, 0.04, "glass", 0.05));
  }
}

// ---- West wing (the face along the walk gets the most detail) ----
// South gable end: plain plate, the five strips, a small apex window. The strips sit on the floors above the south grade (6.3).
const WW_SOUTH: Face = { axis: "u", face: WW_S, out: -1 };
slabs.push(plate(WW_SOUTH, WW, 0, WW_EAVE));
gableStrips(WW_SOUTH, WW_C, 1.6, 1.0, [7.0, 10.1], 2.3);
slabs.push(onFace(WW_SOUTH, [WW_C - 0.3, WW_C + 0.3], 14.0, 0.9, 0.09, "glass", 0.04));
// Pale fascia under the copper eave along both long faces (the light line under the eaves in north-face.png), estimate 0.3 m.
for (const [f, span] of [[{ axis: "w", face: WW[0], out: -1 }, [WW_S, -157]], [{ axis: "w", face: WW[1], out: 1 }, [WW_S, -168.7]]] as [Face, [number, number]][]) {
  slabs.push(onFace(f, span, WW_EAVE - 0.3, 0.3, 0.12, "limestone"));
}
// Copper downpipes on the walk face, about every 16 m (estimate; not visible in the frames, typical for the copper gutters).
for (const u of [-196.6, -181, -165.5]) slabs.push(onFace({ axis: "w", face: WW[0], out: -1 }, [u - 0.07, u + 0.07], 0, WW_EAVE - 0.3, 0.14, "verdigris"));
// Two boxy roof vents on the ridge with pale caps (validator read of the obliques: about 1.2 x 1.2 x 1.0 m at u -178 and -163).
for (const u of [-178, -163]) slabs.push(box([u - 0.6, u + 0.6], [WW_C - 0.6, WW_C + 0.6], WW_EAVE + WW_RIDGE - 0.4, 1.4, "limestone"));
// Brick stack where the west wing ridge meets the north range (westwing-along-n, walk-top), estimate 1.2 x 0.9 x 2 m.
slabs.push(box([-153.2, -152.0], [WW_C - 0.45, WW_C + 0.45], 15.6, 2.0, "divinityBrick"));

// ---- North range ----
// Main entrance on the north face (north-face.png, scaled from the narthex width): a tall stone frame round a dark recess,
// glazed doors at the bottom, about 9.5 m wide and two storeys high, centred about w 190.75. Estimates.
const NORTH: Face = { axis: "u", face: NR_U[1], out: 1 };
const ENT_C = 190.75, ENT_Y = 1.75, ENT_TOP = 10.4, ENT_HALF = 4.75; // frame about three floors tall (north-face.png)
slabs.push(onFace(NORTH, [ENT_C - ENT_HALF + 0.6, ENT_C + ENT_HALF - 0.6], ENT_Y, ENT_TOP - ENT_Y - 0.5, 0.03, "divinityDark"));
for (const side of [-1, 1]) {
  const c = ENT_C + side * (ENT_HALF - 0.3);
  slabs.push(onFace(NORTH, [c - 0.3, c + 0.3], 0, ENT_TOP, 0.45, "limestone"));
}
slabs.push(onFace(NORTH, [ENT_C - ENT_HALF, ENT_C + ENT_HALF], ENT_TOP - 0.55, 0.55, 0.5, "limestone"));
// Glazed screen either side of the doors and a dark glazed band over them (the pale band of panes in north-face.png).
for (const side of [-1, 1]) slabs.push(onFace(NORTH, [ENT_C + side * 1.35, ENT_C + side * 3.95].sort((a, b) => a - b) as [number, number], ENT_Y, 2.6, 0.05, "garlandCurtainDark", 0.03));
slabs.push(onFace(NORTH, [ENT_C - 3.95, ENT_C + 3.95], ENT_Y + 2.75, 1.2, 0.05, "glass", 0.03));
// Stack on the north slope (north-face.png, about w 184), estimate.
slabs.push(box([-148.9, -147.9], [183.7, 184.7], 14.2, 2.4, "divinityBrick"));
// Top-floor windows are shorter than the ones below (north-face.png): a plain brick band over the top 30 percent of them.
// The small window runs 0.84 to 2.09 m up a 3.35 m floor, so the band covers 11.76 to 12.2 on the top floor; estimate.
slabs.push(plate(NORTH, [WW[0], 208.0], 11.76, 0.45));
// Tall narrow glazed strip at the west end of the north face (north-face.png), about 1.8 m wide from grade (3.1) to 13 m,
// in a limestone frame over a plain brick panel that hides the punched windows behind it. Estimate.
slabs.push(plate(NORTH, [167.8, 171.0], 3.0, 10.3));
slabs.push(onFace(NORTH, [168.3, 170.5], 3.0, 10.2, 0.12, "limestone", 0.08));
slabs.push(onFace(NORTH, [168.5, 170.3], 3.1, 9.8, 0.05, "glass", 0.2));
for (let y = 5.6; y < 13; y += 3.35) slabs.push(onFace(NORTH, [168.5, 170.3], y, 0.12, 0.08, "limestone", 0.2)); // floor transoms

// ---- East range gable on 21st Avenue (oblique-h270 close up) ----
const EAST: Face = { axis: "w", face: ER_W[1], out: 1 };
slabs.push(plate(EAST, ER_U, 0, ER_EAVE));
gableStrips(EAST, ER_C, 1.45, 0.95, [4.4, 7.9, 11.4], 1.9);
// Ground storey: one wide window under a pale lintel between two single windows; small apex window.
slabs.push(onFace(EAST, [ER_C - 2.9, ER_C + 2.9], 0.6, 2.3, 0.05, "glass"));
slabs.push(onFace(EAST, [ER_C - 3.05, ER_C + 3.05], 2.9, 0.3, 0.12, "limestone"));
for (const s of [-1, 1]) slabs.push(onFace(EAST, [ER_C + s * 4.4 - 0.45, ER_C + s * 4.4 + 0.45], 0.8, 2.0, 0.05, "glass"));
slabs.push(onFace(EAST, [ER_C - 0.25, ER_C + 0.25], 15.0, 0.9, 0.09, "glass", 0.04));
// Lower flat block south of the east gable: glazed ground floor on its east face (oblique-h270), estimate 4 m tall.
const SE_FACE: Face = { axis: "w", face: 244.4, out: 1 };
slabs.push(onFace(SE_FACE, [-164.3, -160.4], 0, 4.0, 0.05, "garlandCurtainDark"));
for (let u = -163.4; u < -160.4; u += 1.0) slabs.push(onFace(SE_FACE, [u - 0.04, u + 0.04], 0, 4.0, 0.08, "garlandBronze"));

// ---- Benton Chapel ----
// Plain brick over the north bay of the west face beside the tower (courtyard.png, westwing-1.png: the pierced screen starts at the
// tower), over the nave's north gable above the north range, and behind the south portal.
const AISLE_S = CH_S + 2.2;
const CH_BACK = CH_S + 1.0; // the nave proper starts behind the metre-thick south front
slabs.push(plate({ axis: "u", face: CH_BACK, out: -1 }, CH_W, 0, CH_EAVE));
slabs.push(plate({ axis: "u", face: CH_N, out: 1 }, CH_W, 12, CH_EAVE - 12));
slabs.push(plate({ axis: "w", face: CH_W[0], out: -1 }, [CH_N, TW_U[0]], 12.5, CH_EAVE - 12.5));
// South front (photo from the walk, 2026-12, scaled on the lidar eave and ridge at 67 px a meter): plain brick gable under a pale stone
// coping, and one tall angular stone portal, splayed a meter deep. Window, amber screen and doors stand at its back.
const CH_DOOR_Y = 5.7; // south grade about 5.65 above the base
const gabledWalls: GabledWall[] = [{
  u: CH_S, w: CH_C, flip: true, width: CH_W[1] - CH_W[0], y0: 0, eave: CH_EAVE + 0.1, ridge: CH_EAVE + 3.6, thick: CH_BACK - CH_S, facade: PLAIN, coping: 0.36,
  openings: [{ at: 0, width: 3.3, y: CH_DOOR_Y, shoulder: CH_DOOR_Y + 13.05, apex: CH_DOOR_Y + 13.9, frame: 0.56, proud: 0.1,
    back: { width: 2.5, shoulder: CH_DOOR_Y + 12.45, apex: CH_DOOR_Y + 13.05 } }],
}];
const chapelFront: ChapelFront = {
  u: CH_BACK - 0.08, w: CH_C, flip: true,
  window: { y: CH_DOOR_Y + 4.95, width: 2.4, shoulder: CH_DOOR_Y + 12.42, apex: CH_DOOR_Y + 13.0, columns: 3,
    rows: [0.96, 1.91, 2.31, 3.24, 4.15, 4.56, 5.5, 6.42],
    braces: [[[-1.2, 6.45], [0.8, 7.62]], [[1.2, 6.45], [-0.8, 7.62]], [[-1.2, 7.42], [0, 6.5], [1.2, 7.42]]], lead: BENTON_LEAD },
  screen: { y: CH_DOOR_Y + 3.12, width: 2.76, height: 1.76, depth: 0.5, columns: 8, rows: 5 },
  doors: { y: CH_DOOR_Y, width: 2.36, height: 3.12, panels: [0.52, 1.18, 1.86, 2.54], pane: [0.62, 0.34], kick: 0.24 },
};
// Address letters on the west jamb and the cornerstone low on the brick west of the portal.
slabs.push(onFace({ axis: "u", face: CH_S, out: -1 }, [CH_C - 6.1, CH_C - 5.55], CH_DOOR_Y + 0.42, 0.3, 0.02, "limestone"));

// Bell tower: louvered openings near the top, three across and five high on every face (chapel-tower.png close up), two small single
// openings lower on the shaft, a pale stone cap, a low copper pyramid and the slim copper spire. Spire height about 11.5 m
// (scaled against the 6 m tower face in south-face.png and north-face.png); opening sizes about 0.6 x 0.75 m at 1.05 m pitch.
const TOWER_FACES: Face[] = [
  { axis: "u", face: TW_U[1], out: 1 }, { axis: "u", face: TW_U[0], out: -1 },
  { axis: "w", face: TW_W[1], out: 1 }, { axis: "w", face: TW_W[0], out: -1 },
];
for (const f of TOWER_FACES) {
  const c = f.axis === "u" ? TW_C[1] : TW_C[0];
  for (let row = 0; row < 5; row++) {
    const y = 27.4 + row * 1.05;
    for (const d of [-0.95, 0, 0.95]) {
      slabs.push(onFace(f, [c + d - 0.28, c + d + 0.28], y, 0.75, 0.03, "divinityDark"));
      for (const s of [0.22, 0.47]) slabs.push(onFace(f, [c + d - 0.26, c + d + 0.26], y + s, 0.06, 0.06, "divinitySlat"));
    }
  }
  for (const y of [22.0, 24.6]) slabs.push(onFace(f, [c - 0.25, c + 0.25], y, 0.7, 0.03, "divinityDark"));
}
// From the ground the cap is only a pale line under a thin dark metal edge, and the slim spire carries a small cross.
slabs.push(box([TW_U[0] - 0.06, TW_U[1] + 0.06], [TW_W[0] - 0.06, TW_W[1] + 0.06], TW_TOP - 0.32, 0.18, "limestone"));
slabs.push(box([TW_U[0] - 0.2, TW_U[1] + 0.2], [TW_W[0] - 0.2, TW_W[1] + 0.2], TW_TOP - 0.14, 0.2, "divinityDark"));
const SPIRE_Y = TW_TOP + 0.3, SPIRE_H = 11.6;
const spires: Spire[] = [
  { u: TW_C[0], w: TW_C[1], y: TW_TOP + 0.05, half: 2.5, h: 0.7 },
  { u: TW_C[0], w: TW_C[1], y: SPIRE_Y, half: 0.52, h: SPIRE_H },
];
const crossY = SPIRE_Y + SPIRE_H - 0.5;
const beams: FittedBeam[] = [
  { from: [TW_C[0], TW_C[1], crossY], to: [TW_C[0], TW_C[1], crossY + 1.7], width: 0.09, depth: 0.09, tone: "limestone" },
  { from: [TW_C[0], TW_C[1] - 0.45, crossY + 1.15], to: [TW_C[0], TW_C[1] + 0.45, crossY + 1.15], width: 0.09, depth: 0.09, tone: "limestone" },
];

// ---- Doors and steps ----
const doors: FittedDoor[] = [
  { name: "north", u: NR_U[1], w: ENT_C, y: ENT_Y, width: 2.5, height: 2.6, glazed: true },
  { name: "chapel", u: CH_BACK - 0.16, w: CH_C, flip: true, y: CH_DOOR_Y, width: 2.36, height: 3.1, visual: false }, // drawn by chapelFront
  // Glazed door in the lower block's curtain wall on the east (oblique-h270), estimate.
  { name: "east", u: -162.35, w: 244.4, axis: "w", y: 0.1, width: 1.9, height: 2.6, glazed: true },
  // Courtyard door into the low block at the tower foot (lidar 7 m block, courtyard.png), estimate.
  { name: "tower", u: -172.8, w: 201.5, axis: "w", flip: true, y: 5.45, width: 1.6, height: 2.4 },
];
// The north entrance sits a little above the forecourt: two steps up to the doors (grade about 1.55 there), across the full
// width of the stone frame (north-face.png, about 9.5 m).
const stairs: Stair[] = [
  // Two 4.75 m flights side by side, without end blocks so they read as one 9.5 m stair: a single flight is capped at the
  // shared stair maxWidth (6 m).
  ...[-1, 1].map((side): Stair => ({ u: NR_U[1], w: ENT_C + side * ENT_HALF / 2, width: ENT_HALF, y0: 1.4, rise: ENT_Y - 1.4, light: true, bare: true })),
];
// Chapel south steps (photos from the walk, 2026-12): a flagged forecourt, three low risers across the front up to a flagged terrace and
// three more to the door landing. Brick risers under stone treads, 0.15 m each. A terrain cut in CONFIG.terrain.cuts keeps the lidar
// slope under them.
const STEP = 0.15, TREAD = 0.38, TERRACE = CH_DOOR_Y - 3 * STEP;
const flight = (front: number, back: number, w: [number, number], top: number, treads: number): void => {
  for (let i = 0; i <= treads; i++) { // the landing, then the treads in front of it
    const u: [number, number] = [front - i * TREAD, i ? front - (i - 1) * TREAD : back], y = top - i * STEP;
    slabs.push({ u, w, y0: 3.6, h: y - 0.05 - 3.6, facade: PLAIN });
    slabs.push(box([u[0] - 0.03, u[1]], [w[0] - 0.03, w[1] + 0.03], y - 0.05, 0.05, "limestone"));
  }
};
const TERRACE_S = -206.9, TERRACE_W: [number, number] = [209.6, 221.4];
flight(-203.4, CH_S, [CH_C - 3.2, CH_C + 3.2], CH_DOOR_Y, 2);
flight(TERRACE_S, CH_S, TERRACE_W, TERRACE, 2);
const FORE_N = TERRACE_S - 2 * TREAD, FORE_S = -213.6, FORE_W: [number, number] = [208.6, 222.4];
const pavingCourses: PavingCourse[] = [
  { points: [[TERRACE_S + 0.3, TERRACE_W[0]], [CH_S, TERRACE_W[0]], [CH_S, TERRACE_W[1]], [TERRACE_S + 0.3, TERRACE_W[1]]], bond: "flag", y: TERRACE + 0.02 }, // slab tops stand 0.02 over their nominal height
  { points: [[FORE_S, FORE_W[0]], [FORE_N, FORE_W[0]], [FORE_N, FORE_W[1]], [FORE_S, FORE_W[1]]], bond: "flag" },
];
// Low brick planter walls with stone caps either side of the forecourt, planted behind with evergreens.
for (const w of [FORE_W[0] - 0.2, FORE_W[1] + 0.2]) {
  slabs.push({ u: [-212.9, -204.6], w: [w - 0.2, w + 0.2], y0: 3.6, h: 1.95, facade: PLAIN });
  slabs.push(box([-213.0, -204.5], [w - 0.28, w + 0.28], 5.55, 0.14, "limestone"));
}
const plants: NonNullable<Massing["plants"]> = [
  ...([[-211.6, 206.9, 1.3], [-209.7, 206.4, 1.7], [-207.6, 206.8, 1.5], [-205.6, 206.2, 1.9], [-203.4, 207.6, 1.6], [-203.0, 205.2, 2.1]] as const),
  ...([[-211.4, 224.0, 1.0], [-208.8, 224.2, 1.3], [-206.2, 223.9, 1.2]] as const),
].map(([u, w, h], i) => ({ kind: "evergreen" as const, u, w, h, r: h * 0.62, seed: 300 + i }));
const gardenKit: GardenItem[] = [
  { kind: "bench", u: -210.6, w: FORE_W[0] + 0.55, facing: 90, length: 1.6, seed: 5 },
  { kind: "bin", u: FORE_S + 0.7, w: 221.4 },
  // Black posts with gold bands keep carts off the forecourt.
  ...[214.35, 216.75].map((w): GardenItem => ({ kind: "bandedPost", u: FORE_S - 0.35, w, facing: 180 })),
];
// Black iron fence round the lawn: along the walk past the chapel lawn, then down the west side of the walk to the library.
const fences: Fence[] = [
  { points: [[-214.7, 183], [-214.7, 198], [-214.7, 212.5], [-223, 212.05], [-232, 211.45], [-239, 210.75]], height: 1.05, pitch: 0.14 },
  { points: [[-214.1, 220.6], [-214.1, 227]], height: 1.05, pitch: 0.14 },
];

// ---- South cloister ----
// An open arcaded walk joins the west wing to the chapel (the OSM ring runs the whole way, the photo from the walk shows the arches and a
// copper roof over them; the lidar only lost it under the trees). Angular pointed openings like the portal, pitch and height by eye.
const CL_U: [number, number] = [-198.3, -194.0], CL_W: [number, number] = [WW[1], 207.4], CL_FLOOR = 5.9, CL_WALL = 9.75, CL_BAYS = 8, CL_PITCH = 3.45;
gabledWalls.push({
  u: CL_U[0], w: (CL_W[0] + CL_W[1]) / 2, flip: true, width: CL_W[1] - CL_W[0], y0: 3.6, eave: CL_WALL, thick: 0.5, facade: PLAIN, open: true,
  openings: Array.from({ length: CL_BAYS }, (_, i) => ({ at: (i - (CL_BAYS - 1) / 2) * CL_PITCH, width: 2.25, y: CL_FLOOR, shoulder: CL_FLOOR + 2.65, apex: CL_FLOOR + 3.3, frame: 0.2, proud: 0.06 })),
});
slabs.push(
  box([CL_U[0] + 0.02, CL_U[1]], CL_W, 3.6, CL_FLOOR - 3.61, "patio"),
  box([CL_U[0] + 0.5, CL_U[1]], CL_W, CL_WALL - 0.12, 0.12, "divinityDark"), // ceiling
  { u: [CL_U[1] - 0.4, CL_U[1]], w: CL_W, y0: 3.6, h: CL_WALL - 3.6, facade: PLAIN },
);

// Paver apron in front of the north entrance (oblique-h180), extent estimated; the chapel south landing and forecourt.
const pavements: Pavement[] = [
  { points: [[-145, 182], [-135, 182], [-135, 199.5], [-145, 199.5]], tone: "divinityLanding" }, // dark stone landing (north-face.png)
  { points: [[FORE_S, FORE_W[0]], [FORE_N, FORE_W[0]], [FORE_N, FORE_W[1]], [FORE_S, FORE_W[1]]], tone: "gardenPaving" },
  // The ground between Garland's walk and the west wing is the rock garden's east bed (shared/garlandGarden/hardscape.ts).
];

export const DIVINITY: Massing = {
  grid: 5.4,
  baseH: 0, // brick runs to grade, no stone plinth seen
  closedEaves: true,
  gabledWalls,
  chapelFront,
  spires,
  beams,
  doors,
  stairs,
  pavements,
  pavingCourses,
  gardenKit,
  plants,
  fences,
  volumes: [
    // West wing along the walk: copper gable, south gable end, the north end runs into the north range.
    { u: [WW_S, -151], w: WW, eave: WW_EAVE, roof: "gable", ridge: WW_RIDGE, ridgeAlong: "u", facade: BRICK, bayWidth: BAY, floors: 4, ...ROOF },
    // North range: hipped copper roof along w (the west end hip shows at the north-west corner in westwing-along-n.png).
    { u: NR_U, w: [WW[0], CH_W[1]], eave: NR_EAVE, roof: "hip", ridge: 3.0, ridgeAlong: "w", seamedHip: true, facade: SMALL, bayWidth: NR_BAY, floors: 4, ...ROOF },
    // Narthex projection at the chapel's north end, hipped toward the north (north-face.png; lidar ridge 17 at w 216).
    { u: [-152, -141.2], w: [208.0, 221.7], eave: 13.8, roof: "hip", ridge: 3.2, ridgeAlong: "u", seamedHip: true, facade: SMALL, bayWidth: NR_BAY, floors: 4, ...ROOF },
    // East range to 21st Avenue: copper gable with its brick gable end facing east (oblique-h270).
    { u: ER_U, w: ER_W, eave: ER_EAVE, roof: "gable", ridge: 3.0, ridgeAlong: "w", facade: BRICK, bayWidth: BAY, floors: 4, ...ROOF },
    // Lower flat block south of it (lidar 10 m, pale membrane in oblique-h270).
    flat([-164.4, -160.3], [ER_W[0], 244.4], 10.0, { facade: BRICK, bayWidth: BAY, floors: 3, roofColor: "membrane" }),
    // Courtyard range south of the north range: flat brown roof at 11 m (lidar; courtyard.png). South edge at -169.8 where the
    // lidar roof ends (round 2 check; the validator read -171.5, which the lidar only reaches by the tower).
    flat([-169.8, NR_U[0]], [WW[1], 204.0], 11.0, { facade: BRICK, bayWidth: BAY, floors: 3, roofColor: "gravel" }),
    // Low connector between the north range and the nave's north gable (lidar 16 to 17), hidden behind the roofs.
    flat([CH_N - 0.1, NR_U[0] + 0.1], CH_W, 15.5, { facade: PLAIN, roofColor: "verdigris" }),
    // Chapel nave: pierced brick screen, eleven 3.75 m bays, rows about 1.04 m apart (chapel-tower.png close up).
    { u: [CH_BACK, CH_N], w: CH_W, eave: CH_EAVE, roof: "gable", ridge: 3.5, ridgeAlong: "u", facade: PIERCED, bayWidth: 3.75, floors: 10, ...ROOF },
    // Aisles: copper lean-tos along both sides (lidar 10 m beside the walls), seamed, with tall windows below. They stop short of the front.
    flat([AISLE_S, TW_U[0]], [207.4, CH_W[0]], 9.0, { slopeW: 1.4, smoothRoof: false, roofColor: "verdigris", facade: AISLE, bayWidth: 3.75, floors: 2 }),
    flat([AISLE_S, -164.4], [CH_W[1], 225.2], 10.4, { slopeW: -1.4, smoothRoof: false, roofColor: "verdigris", facade: AISLE, bayWidth: 3.75, floors: 2 }),
    // Plain lean-to block between the north range and the tower on the nave's west side (lidar 12 to 13.5; courtyard.png).
    flat([TW_U[1], NR_U[0]], [204.0, CH_W[0]], 12.2, { slopeW: 1.3, smoothRoof: false, roofColor: "verdigris", facade: PLAIN }),
    // Bell tower: plain brick shaft to the lidar top, openings and cap fitted above.
    flat(TW_U, TW_W, TW_TOP, { facade: PLAIN, roofColor: "verdigris" }),
    // Low block at the tower foot on the courtyard (lidar 7 to 8 m), estimate.
    flat([-176.0, -169.5], [201.5, TW_W[0]], 7.4, { facade: PLAIN, roofColor: "gravel" }),
    // South cloister roof over the arcade: a low copper gable along w (lidar 9.8 m at the eaves).
    { u: CL_U, w: CL_W, y0: CL_WALL, eave: 10.1, roof: "gable", ridge: 1.9, ridgeAlong: "w", facade: PLAIN, ...ROOF },
  ],
  slabs,
};
