import type { ArchHood, FeatureWindow, Massing, ParapetGable, Slab, Volume } from "./buildingSpecs";
import { GARLAND_SITE } from "./garlandGarden";

// Garland Hall, grid 6.6 deg. u runs north-ish, w runs east-ish. Plan from the OSM ring.
// Historic brick wings use USGS lidar eaves and rises. The east addition (opened 2025) postdates the lidar, so its
// heights are estimates read from the October 2025 Google Earth obliques against the historic eave.
const flat = (u: Volume["u"], w: Volume["w"], eave: number, extra: Partial<Volume> = {}): Volume =>
  ({ u, w, eave, roof: "flat", ...extra });

// Addition plan from the October 2025 Google Earth frames (README in the private reference folder), south to north:
// a brick pavilion with a flat roof, a narrow glazed joint, the red fiber-cement wing over a dark glazed ground floor,
// and a glazed north end. Corners are square in earth-oblique-h0 and h315, so the earlier chamfer is gone.
// Splits along u are estimates scaled from the straight-on east face in earth-oblique-h270 (about 46 m end to end).
const SOUTH = -196, PAVILION_N = -186.5, RED_S = -185.1, NORTH = -150;
// Round 4: the red cladding stops about 2.8 m short of the north face and a glazed corner block wraps the north-east
// corner with narrow facets (web IMG_0901, earth-oblique-h270 shows about 2.8 m of glass on the east face). Estimate.
// Round 5: IMG_0901 shows the corner crisp, glass meeting glass at a near-sharp edge, so the wrap is one narrow chamfer.
const RED_N = -152.8, CORNER_R = 0.45; // corner chamfer radius, estimate from IMG_0901
const EAST = 160, JOINT_W = 146; // pavilion spans w 146..160; the glazed joint fills w 141..146 beside it on the south face
const GROUND = 4.4; // dark glazed ground floor under the red panels (estimate)
const GROUND_RECESS = 0.5; // the ground-floor glass sits a little behind the red panels, which oversail it (IMG_0901, corner-ne)
const RED_TOP = 20; // red parapet top. Estimate: about 1.15 times the 17.1 m lidar eave of the historic hip, from h225 and h270
const GLASS_TOP = 20.7; // the curtain wall rises a little above the red parapet before the panel band (IMG_0901, estimate)
const PAVILION_TOP = 20.4; // pavilion parapet sits a little above the red wing in h270 (estimate)
const WHITE_TOP = 23.5; // white top storey, about 2.8 m of panel band above the glass in img0897 (estimate)
const WHITE_U: [number, number] = [-187, NORTH], WHITE_W: [number, number] = [149, 157.5]; // set back 2.5 m from the east face, west edge from earth-topdown
// At the north end the white storey widens west to about w 145.7 over the glazed end (earth-oblique-h180), with a lower
// screened mechanical box beside it reaching the slate hip. A shallow panel screen at full height runs in front of the box
// so the band reads level across the whole north face (img0897, IMG_0901).
const WHITE_NORTH: [number, number] = [-153, NORTH], WHITE_NORTH_W0 = 145.7;
const MECH_TOP = RED_TOP + 2.5; // mechanical box about 4.2 x 3 x 2.5 m (estimate)

const additionDetails: Slab[] = [];
const box = (u: [number, number], w: [number, number], y0: number, h: number, tone: Slab["tone"], turn?: number): Slab =>
  turn === undefined ? { u, w, y0, h, tone } : { u, w, y0, h, tone, turn };

// Glazed north end: reflective blue-teal curtain wall. The volume colour is the mid tone; slabs a hair proud give the dark
// ground floor (interior shows through) and the sky-lit upper rows (IMG_0901). Bronze mullions about 1.5 m apart and a
// transom every 2.3 m, the floor lines heavier (rows counted in IMG_0901, estimate).
const GLASS_ROWS = [GROUND, 6.9, 9.2, 11.5, 13.8, 16.1, 18.4];
const GLASS_FLOORS = [GROUND, 9.2, 13.8, 18.4];
const SKY_FROM = 11.5;
// Double-height lobby behind the lower two glass rows (img0897, IMG_0901): the curtain wall stays in one plane down to its
// pale base, and through it the lobby reads dark with a few slim pale round columns and the entrance doors at the west end,
// beside the pavilion where the ramp arrives. Column positions scaled from img0897 (estimates).
const LOBBY_TOP = 9.2, LOBBY_COLUMNS = [145.5, 151.5, 156.0], LOBBY_DOOR: [number, number] = [142.1, 144.4];
// Corner facets: arc centre and the vertex angles from +u (north) round to +w (east).
const CORNER_C: [number, number] = [NORTH - CORNER_R, EAST - CORNER_R];
const FACET_A = [0, 45, 90];
const facetPoint = (a: number, r = CORNER_R): [number, number] =>
  [CORNER_C[0] + r * Math.cos(a * Math.PI / 180), CORNER_C[1] + r * Math.sin(a * Math.PI / 180)];
const GLASS_OUTLINE: [number, number][] = [[RED_N, 141], [NORTH, 141], ...FACET_A.map((a) => facetPoint(a)), [RED_N, EAST]];
{
  const out = 0.03;
  // North face, w 141 to the first facet.
  const northW: [number, number] = [141, EAST - CORNER_R];
  const bands: [number, number, Slab["tone"]][] = [[0, LOBBY_TOP, "garlandCurtainDark"], [SKY_FROM, GLASS_TOP - SKY_FROM, "garlandCurtainSky"]];
  for (const [y0, h, tone] of bands) {
    additionDetails.push(box([NORTH, NORTH + out], northW, y0, h, tone));
    additionDetails.push(box([RED_N, NORTH - CORNER_R], [EAST, EAST + out], y0, h, tone));
  }
  for (let w = 141 + 0.75; w < EAST - CORNER_R - 0.3; w += 1.5) {
    additionDetails.push(box([NORTH, NORTH + 0.14], [w - 0.05, w + 0.05], 0, GLASS_TOP, "garlandBronze"));
  }
  for (const u of [RED_N + 0.1, (RED_N + NORTH - CORNER_R) / 2]) {
    additionDetails.push(box([u - 0.05, u + 0.05], [EAST, EAST + 0.14], 0, GLASS_TOP, "garlandBronze"));
  }
  for (const y of GLASS_ROWS) {
    const h = GLASS_FLOORS.includes(y) ? 0.22 : 0.1;
    additionDetails.push(box([NORTH, NORTH + 0.13], northW, y - h / 2, h, "garlandBronze"));
    additionDetails.push(box([RED_N, NORTH - CORNER_R], [EAST, EAST + 0.13], y - h / 2, h, "garlandBronze"));
  }
  // Cap and base along both faces.
  additionDetails.push(box([NORTH, NORTH + 0.16], northW, GLASS_TOP - 0.3, 0.3, "garlandBronze"));
  additionDetails.push(box([RED_N, NORTH - CORNER_R], [EAST, EAST + 0.16], GLASS_TOP - 0.3, 0.3, "garlandBronze"));
  // Facets: tone bands and transoms turned to each facet, posts at the facet vertices.
  for (let i = 0; i < FACET_A.length - 1; i++) {
    const a0 = FACET_A[i]!, a1 = FACET_A[i + 1]!, mid = (a0 + a1) / 2;
    const chord = 2 * CORNER_R * Math.sin((a1 - a0) / 2 * Math.PI / 180);
    const reach = CORNER_R * Math.cos((a1 - a0) / 2 * Math.PI / 180);
    const facet = (d: number, y0: number, h: number, tone: Slab["tone"]): Slab => {
      const [cu, cw] = facetPoint(mid, reach + d);
      return box([cu - d, cu + d], [cw - chord / 2, cw + chord / 2], y0, h, tone, mid);
    };
    for (const [y0, h, tone] of bands) additionDetails.push(facet(out / 2, y0, h, tone));
    for (const y of GLASS_ROWS) {
      const h = GLASS_FLOORS.includes(y) ? 0.22 : 0.1;
      additionDetails.push(facet(0.065, y - h / 2, h, "garlandBronze"));
    }
    additionDetails.push(facet(0.08, GLASS_TOP - 0.3, 0.3, "garlandBronze"));
  }
  for (const a of FACET_A) {
    const [u, w] = facetPoint(a, CORNER_R + 0.02);
    additionDetails.push(box([u - 0.07, u + 0.07], [w - 0.07, w + 0.07], 0, GLASS_TOP, "garlandBronze"));
  }
  // Lobby seen through the glass: slim pale columns just behind the mullion line, a lit ceiling edge, and the doors.
  for (const w of LOBBY_COLUMNS) {
    additionDetails.push(box([NORTH, NORTH + 0.05], [w - 0.28, w + 0.28], 0.15, LOBBY_TOP - 0.4, "towerGlassPale"));
  }
  additionDetails.push(box([NORTH, NORTH + 0.045], northW, LOBBY_TOP - 0.55, 0.12, "garlandCurtain"));
  const [d0, d1] = LOBBY_DOOR, dm = (d0 + d1) / 2;
  additionDetails.push(box([NORTH, NORTH + 0.17], [d0 - 0.1, d1 + 0.1], 0, 2.95, "garlandBronze"));
  for (const [a, b] of [[d0, dm - 0.04], [dm + 0.04, d1]] as const) {
    additionDetails.push(box([NORTH, NORTH + 0.19], [a + 0.06, b - 0.06], 0.12, 2.45, "garlandPane"));
    const pull = a < dm ? b - 0.2 : a + 0.2;
    additionDetails.push(box([NORTH + 0.19, NORTH + 0.25], [pull - 0.025, pull + 0.025], 0.85, 1.1, "towerConcrete"));
  }
  // Pale concrete base under the curtain wall (IMG_0901).
  additionDetails.push(box([NORTH, NORTH + 0.1], [141, EAST - CORNER_R], 0, 0.15, "towerConcrete"));
}

// Dark glazed ground floor along the red wing, set back under the oversailing panels, a bronze mullion every 1.85 m.
const GROUND_FACE = EAST - GROUND_RECESS;
additionDetails.push(box([RED_S, RED_N], [GROUND_FACE, GROUND_FACE + 0.04], 0, GROUND, "garlandCurtainDark"));
for (let u = RED_S + 0.9; u < RED_N - 0.2; u += 1.85) {
  additionDetails.push(box([u, u + 0.085], [GROUND_FACE, GROUND_FACE + 0.075], 0, GROUND, "garlandBronze"));
}
additionDetails.push(box([RED_S, RED_N], [GROUND_FACE, GROUND_FACE + 0.09], GROUND - 0.35, 0.12, "garlandBronze"));

// Red wing (earth-oblique-h270 straight on, IMG_0901): ten column groups south to north, pairs except a single in the 6th
// and 10th, three window rows. Each group is a vertical strip of cladding a little proud of the wall, holding its windows
// with red spandrels between them. Windows read about 0.84 m wide by 3 m, lighter glass in a dark frame, pale sill.
// The coral cladding has long horizontal panel joints about every 1.2 m. Sizes scaled from h270, estimates.
const RED_GROUPS = [2, 2, 2, 2, 2, 1, 2, 2, 2, 1];
const RED_FIRST = RED_S + 3.6, RED_LAST = RED_N - 2.9;
const RED_PITCH = (RED_LAST - RED_FIRST) / (RED_GROUPS.length - 1);
const RED_SILLS = [5.5, 10.3, 15.0], RED_WIN_H = 3.0, RED_WIN_W = 0.84, RED_GAP = 0.26;
const STRIP_OUT = 0.1; // column strip proud of the wall
const darkWindow = (u: number, w: number, y: number, width: number, height: number, axis: "u" | "w", out: 1 | -1, tone: Slab["tone"], frameTone: Slab["tone"] = "towerConcrete", base = 0): void => {
  const span = (c: number, half: number): [number, number] => [c - half, c + half];
  const face = (d0: number, d1: number): [number, number] => out > 0 ? [base + d0, base + d1] : [-base - d1, -base - d0];
  const frame = face(0, 0.05), pane = face(0, 0.07);
  const at = (d: [number, number], half: number, c: number): Pick<Slab, "u" | "w"> =>
    axis === "w" ? { u: span(c, half), w: [w + d[0], w + d[1]] } : { u: [u + d[0], u + d[1]], w: span(c, half) };
  const c = axis === "w" ? u : w;
  additionDetails.push({ ...at(frame, width / 2 + 0.06, c), y0: y - 0.06, h: height + 0.12, tone: frameTone });
  additionDetails.push({ ...at(pane, width / 2 - 0.02, c), y0: y + 0.02, h: height - 0.04, tone });
};
for (let y = GROUND + 1.2; y < RED_TOP - 0.4; y += 1.2) {
  additionDetails.push(box([RED_S, RED_N], [EAST, EAST + 0.012], y, 0.035, "garlandCoralDeep"));
}
RED_GROUPS.forEach((count, i) => {
  const u = RED_FIRST + RED_PITCH * i;
  const offsets = count === 2 ? [-(RED_WIN_W + RED_GAP) / 2, (RED_WIN_W + RED_GAP) / 2] : [0];
  const half = count === 2 ? RED_WIN_W + RED_GAP / 2 + 0.28 : RED_WIN_W / 2 + 0.28;
  const y0 = RED_SILLS[0]! - 0.45, y1 = RED_SILLS[2]! + RED_WIN_H + 0.45;
  additionDetails.push(box([u - half, u + half], [EAST, EAST + STRIP_OUT], y0, y1 - y0, "garlandCoral"));
  for (const side of [-1, 1]) { // shadow joint down each side of the strip
    additionDetails.push(box([u + side * half - 0.035, u + side * half + 0.035], [EAST, EAST + 0.02], y0, y1 - y0, "garlandCoralDeep"));
  }
  RED_SILLS.forEach((y) => {
    for (const d of offsets) darkWindow(u + d, EAST, y, RED_WIN_W, RED_WIN_H, "w", 1, "garlandPane", "garlandBronze", STRIP_OUT);
    additionDetails.push(box([u - half + 0.12, u + half - 0.12], [EAST + STRIP_OUT, EAST + STRIP_OUT + 0.1], y - 0.14, 0.1, "towerConcrete")); // pale sill
  });
});
// Thin pale coping on the red parapet.
additionDetails.push(box([RED_S, RED_N], [EAST - 0.25, EAST + 0.06], RED_TOP - 0.05, 0.2, "white"));
// The west face of the addition above the slate eave reads pale grey panel, not red (h315).
additionDetails.push(box([RED_S, NORTH], [140.92, 141], 17.1, RED_TOP - 17.1, "white"));
// Grey metal panel band over the glazed north end: vertical joints about every 1.5 m and a mid joint (img0897).
for (let w = 142.2; w < WHITE_W[1]; w += 1.5) {
  additionDetails.push(box([NORTH, NORTH + 0.03], [w - 0.025, w + 0.025], GLASS_TOP, WHITE_TOP - GLASS_TOP, "towerConcrete"));
}
additionDetails.push(box([NORTH, NORTH + 0.03], [141.5, WHITE_W[1]], (GLASS_TOP + WHITE_TOP) / 2, 0.04, "towerConcrete"));
additionDetails.push(box([NORTH - 0.1, NORTH + 0.08], [141.5, WHITE_W[1]], WHITE_TOP - 0.15, 0.2, "towerConcrete")); // darker cap line

// White top storey: three small square openings and four downpipes on the east face (h270, h315).
// Sizes remeasured from h270 against the red window pitch: about 1.6 x 1.7, 2.4 x 2.0 and 1.0 x 2.0 m (estimates).
for (const [u, width, height] of [[-176.5, 1.6, 1.7], [-165, 2.4, 2.0], [-153.2, 1.0, 2.0]] as const) {
  additionDetails.push(box([u - width / 2 - 0.07, u + width / 2 + 0.07], [WHITE_W[1], WHITE_W[1] + 0.04], 20.9 - 0.07, height + 0.14, "iron"));
  additionDetails.push(box([u - width / 2, u + width / 2], [WHITE_W[1], WHITE_W[1] + 0.06], 20.9, height, "towerGlassPale"));
}
for (const u of [-180.3, -168.2, -156.2]) {
  additionDetails.push(box([u - 0.08, u + 0.08], [WHITE_W[1], WHITE_W[1] + 0.12], RED_TOP, WHITE_TOP - RED_TOP - 0.2, "iron"));
}
// Low parapet rim round the white storey roof, read as the pale inset outline in earth-topdown (estimate 0.35 m).
for (const [u, w] of [[WHITE_U, [WHITE_W[1] - 0.25, WHITE_W[1]]], [WHITE_U, [WHITE_W[0], WHITE_W[0] + 0.25]],
  [[WHITE_U[0], WHITE_U[0] + 0.25], WHITE_W]] as [[number, number], [number, number]][]) {
  additionDetails.push(box(u, w, WHITE_TOP, 0.35, "white"));
}
// Raised inner strip of white membrane along the top storey roof (earth-topdown, earth2 h180; round 5 validator), estimate.
additionDetails.push({ u: [-186, -151], w: [150.5, 156.5], y0: WHITE_TOP, h: 0.6, tone: "white" });
// Four skylights in a row between the slate hip and the white storey (earth-topdown, h0): about 5.6 x 3.6 m, the middle
// two nearly touching. Low glass boxes with bronze ribs.
for (const c of [-158.8, -166.4, -170.4, -177.4]) {
  const u: [number, number] = [c - 1.8, c + 1.8], w: [number, number] = [143.3, 149]; // earth-topdown: about 2.3 m east of the slate eave, abutting the white storey
  additionDetails.push({ u, w, y0: RED_TOP, h: 0.25, tone: "white" }); // curb
  additionDetails.push({ u: [u[0] + 0.12, u[1] - 0.12], w: [w[0] + 0.12, w[1] - 0.12], y0: RED_TOP + 0.25, h: 0.55, tone: "garlandGlass" });
  for (let k = 1; k < 4; k++) {
    const r = u[0] + (u[1] - u[0]) * k / 4;
    additionDetails.push({ u: [r - 0.05, r + 0.05], w: [w[0] + 0.1, w[1] - 0.1], y0: RED_TOP + 0.25, h: 0.6, tone: "iron" });
  }
}

// South brick pavilion (earth-oblique-h0, h270, h315): piers, two columns of three full-height slot windows under
// three short upper windows with stone sills on the south face, one such column on the east face.
const SLOT_Y = 0.7, SLOT_H = 9.5, SLOT_W = 0.68, SLOT_PITCH = 1.02; // estimates scaled from h0
const UPPER_Y = 12.3, UPPER_H = 3.6, UPPER_W = 0.74;
const pavilionColumn = (c: number, axis: "u" | "w", face: number, out: 1 | -1): void => {
  for (const d of [-SLOT_PITCH, 0, SLOT_PITCH]) {
    const u = axis === "w" ? c + d : face, w = axis === "w" ? face : c + d;
    darkWindow(u, w, SLOT_Y, SLOT_W, SLOT_H, axis, out, "iron");
    darkWindow(u, w, UPPER_Y, UPPER_W, UPPER_H, axis, out, "iron");
    const sill = (lo: number, hi: number): [number, number] => out > 0 ? [lo, hi] : [-hi, -lo];
    const s = sill(0, 0.14);
    additionDetails.push(axis === "w"
      ? { u: [u - UPPER_W / 2 - 0.1, u + UPPER_W / 2 + 0.1], w: [face + s[0], face + s[1]], y0: UPPER_Y - 0.22, h: 0.16, tone: "limestone" }
      : { u: [face + s[0], face + s[1]], w: [w - UPPER_W / 2 - 0.1, w + UPPER_W / 2 + 0.1], y0: UPPER_Y - 0.22, h: 0.16, tone: "limestone" });
  }
};
pavilionColumn(150.6, "u", SOUTH, -1);
pavilionColumn(155.4, "u", SOUTH, -1);
pavilionColumn((SOUTH + PAVILION_N) / 2, "w", EAST, 1);
// Plain brick piers framing the two slot bays, full height and a little proud (earth-oblique-h0 shows brick, not stone,
// at the pier heads; round 4 drops the limestone blocks). A low limestone base and a pale coping.
for (const [w0, w1] of [[JOINT_W, 147.7], [152.15, 153.85], [158.3, EAST]] as const) {
  additionDetails.push({ u: [SOUTH - 0.3, SOUTH], w: [w0, w1], y0: 0.6, h: PAVILION_TOP - 0.75, facade: "brick_garland_plain" });
}
additionDetails.push({ u: [SOUTH - 0.1, SOUTH + 0.02], w: [JOINT_W, EAST + 0.1], y0: 0, h: 0.6, tone: "limestone", foundation: true });
additionDetails.push({ u: [SOUTH, PAVILION_N], w: [EAST - 0.02, EAST + 0.1], y0: 0, h: 0.6, tone: "limestone", foundation: true });
additionDetails.push({ u: [SOUTH - 0.36, PAVILION_N], w: [JOINT_W, EAST + 0.12], y0: PAVILION_TOP - 0.2, h: 0.5, tone: "limestone" }); // cream stone cap
// Glazed joints: the south face west of the pavilion and the east face between the pavilion and the red wing.
additionDetails.push({ u: [SOUTH + 0.52, SOUTH + 0.6], w: [141, JOINT_W], y0: 0, h: RED_TOP - 0.2, tone: "glass" });
additionDetails.push({ u: [PAVILION_N, RED_S], w: [EAST - 0.3, EAST - 0.22], y0: 0, h: RED_TOP - 0.2, tone: "glass" });
for (let w = 141.9; w < JOINT_W; w += 1.25) {
  additionDetails.push({ u: [SOUTH + 0.48, SOUTH + 0.52], w: [w - 0.04, w + 0.04], y0: 0, h: RED_TOP - 0.2, tone: "iron" });
}
for (const y of [GROUND, 8.6, 12.8, 17.0]) {
  additionDetails.push({ u: [SOUTH + 0.48, SOUTH + 0.52], w: [141, JOINT_W], y0: y, h: 0.08, tone: "iron" });
  additionDetails.push({ u: [PAVILION_N, RED_S], w: [EAST - 0.22, EAST - 0.18], y0: y, h: 0.08, tone: "iron" });
}

const windows: FeatureWindow[] = [];
// Library Lawn archive view: three tall sashes per bay, with a common pale sill.
// The end blocks project past the central wall, so each row has its own wall plane.
for (const [w, bays] of [
  [124.8, [-187.4, -182.8, -178.2, -165, -160.4, -155.8]],
  [119.6, [-149.8, -144.1]],
  [120.5, [-197.5, -192.8]],
] as const) {
  for (const y of [4.85, 8.95, 13.05]) {
    for (const u of bays) {
      for (const offset of [-1.09, 0, 1.09]) {
        windows.push({ u: u + offset, w, y, axis: "w", flip: true, width: 0.85, height: 2.48, profile: "sash" });
      }
      additionDetails.push({ u: [u - 1.58, u + 1.58], w: [w - 0.20, w + 0.02], y0: y - 0.12, h: 0.14, tone: "limestone" });
    }
  }
}
// Continue the sash rhythm along exposed sides where the panel wing stops.
{
  const u = -200, flip = true;
  for (const y of [2.0, 5.2, 9.1, 13.05]) {
    for (const w of [123.3, 126.3, 129.3, 132.3, 135.3, 138.3]) {
      windows.push({ u, w, y, flip, width: 1.18, height: 2.38, profile: "sash" });
    }
  }
}
for (const y of [1.6, 5.2, 9.1, 13.05]) {
  for (let u = -200 + 1.15; u < -196 - 0.5; u += 2.55) {
    windows.push({ u, w: 142.6, y, axis: "w", width: 1.18, height: 2.38, profile: "sash" });
  }
}
// North pavilion east gable beside the glazed north end (web IMG_0901): on each brick floor a single sash, a group of three
// and a single sash, centred on the part of the face clear of the curtain wall (u -150 to -141), and four large windows in
// the limestone ground storey. Positions are estimates read from IMG_0901.
const NP_EAST_C = -145.35; // centre of the exposed east gable face
for (const y of [5.2, 9.1, 13.05]) {
  for (const d of [-2.9, -0.95, 0, 0.95, 2.9]) windows.push({ u: NP_EAST_C + d, w: 141, y, axis: "w", width: 0.82, height: 2.38, profile: "sash" });
}
for (const d of [-3, -1, 1, 3]) {
  windows.push({ u: NP_EAST_C + d, w: 141, y: 1.2, axis: "w", width: 1.3, height: 2.3, profile: "sash" });
}
for (const u of [-174.25, -168.75]) {
  additionDetails.push({ u: [u - 0.68, u + 0.68], w: [121.87, 122.04], y0: 4.85, h: 4.8, tone: "limestone" });
}
// Refinished wood leaves, each with three glazed lights above three inset panels.
for (const u of [-172.1, -170.9]) {
  additionDetails.push({ u: [u - 0.57, u + 0.57], w: [124.54, 124.61], y0: 4.88, h: 2.67, tone: "door" });
  for (const d of [-0.33, 0, 0.33]) {
    additionDetails.push({ u: [u + d - 0.125, u + d + 0.125], w: [124.50, 124.54], y0: 6.35, h: 0.94, tone: "glass" });
  }
}

// The old north pavilion's north face: groups of three close-set sashes, the nearest about 2.9 m and 7.1 m in from each
// corner (web img0897, scaled against the window width; estimates).
for (const y of [1.15, 5.2, 9.1, 13.05]) {
  for (const c of [122.5, 126.7, 133.9, 138.1]) {
    for (const d of [-1.0, 0, 1.0]) windows.push({ u: -141, w: c + d, y, width: 0.86, height: 2.45, columns: 1 });
  }
}
// Brick corbel table under the north cornice (img0897): a small round brick arch over each top-floor sash, springing from
// little stone corbels. Arch row from about 16.45 to 17.3 m, scaled from the top window head (estimates).
const CORBEL_Y = 16.45, CORBEL_H = 0.85, CORBEL_W = 0.84;
const corbelArches: ArchHood[] = [];
for (const c of [122.5, 126.7, 133.9, 138.1]) {
  for (const d of [-1.0, 0, 1.0]) {
    corbelArches.push({ u: -141, w: c + d, y: CORBEL_Y, width: CORBEL_W, height: CORBEL_H, rise: CORBEL_W / 2, frame: 0.12, frameTone: "garlandGableBrick" });
  }
  for (const d of [-1.5, -0.5, 0.5, 1.5]) {
    additionDetails.push({ u: [-141, -140.86], w: [c + d - 0.1, c + d + 0.1], y0: CORBEL_Y + CORBEL_H - CORBEL_W / 2 - 0.26, h: 0.26, tone: "limestone" });
  }
}
// Brick corner pier at the north-east corner of the north pavilion, under the gable kneeler, with two stone set-offs (img0897).
additionDetails.push({ u: [-141, -140.75], w: [140.15, 141.05], y0: 4.2, h: 13.4, facade: "brick_wilson" });
for (const y of [11.2, 15.1]) additionDetails.push({ u: [-141, -140.65], w: [140.1, 141.1], y0: y, h: 0.32, tone: "limestone" });
// Three tall separate windows over the portal with stone mullions between them (web img0872-west-entrance), estimates.
for (const d of [-1.4, 0, 1.4]) windows.push({ u: -171.5 + d, w: 123.2, axis: "w", flip: true, y: 10.25, width: 1.05, height: 3.05, columns: 1 });

// Small triangular vents on the east slope of the slate hip (earth-topdown, h180, h315), stepped boxes in a pale grey
// to read as about 1.6 m triangles. The slope surface height at w comes from the lidar eave 17.1 and rise 3.1.
const hipVents: Slab[] = [-181, -160.2].flatMap((u): Slab[] => {
  const w = 137.5, roof = 17.1 + 3.1 * (141 - w) / 8.1 - 0.25;
  return [[0.8, 0, 0.45], [0.5, 0.45, 0.35], [0.2, 0.8, 0.3]].map(([half, lift, h]): Slab =>
    ({ u: [u - half!, u + half!], w: [w - 0.5, w + 0.6], y0: roof + lift!, h: h!, tone: "patio" }));
});

// Masonry parapet gables on both pavilions of the historic block (IMG_0901, img0897, earth2 corner-ne, corner-nw,
// face-east-1): the end wall rises above the slate with corner kneelers, stone-coped rakes and a short flat apex. Kneelers
// sit a little proud of the side walls to close the roof overhang. The exposed east gable of the north pavilion is centred
// on the face clear of the curtain wall. Heights are estimates: coping about 0.9 m over the lidar ridge.
const parapetGables: ParapetGable[] = [
  { u: NP_EAST_C, w: 141, axis: "w", width: 9.3, eave: 17.6, rise: 2.6, above: 0.9, apex: 1.6, kneeler: [1.0, 1.5], foot: 2.15 }, // face carries the arch from 15.45 m
  { u: -146.8, w: 119.6, axis: "w", flip: true, width: 12.2, eave: 17.6, rise: 2.6, above: 0.9, apex: 1.6, kneeler: [1.0, 1.1] },
  { u: -195.2, w: 142.6, axis: "w", width: 10.2, eave: 18.2, rise: 2.2, above: 0.9, apex: 1.6, kneeler: [1.0, 1.1] },
  { u: -195.2, w: 120.5, axis: "w", flip: true, width: 10.2, eave: 18.2, rise: 2.2, above: 0.9, apex: 1.6, kneeler: [1.0, 1.1] },
];
// Large pointed stone arch outlining the top windows on each exposed gable face (IMG_0901 east, corner-nw west). The hood
// sits on the parapet plane; below it limestone legs run down beside the top windows to about their mid height.
const GABLE_OUT = 0.14; // matches CONFIG.massing.parapetGable.out
const hoods: ArchHood[] = [
  { u: NP_EAST_C, w: 141 + GABLE_OUT, axis: "w", y: 15.55, width: 5.2, height: 3.6, rise: 3.3, frame: 0.42, pointed: true, panel: "garlandGableBrick" },
  { u: -146.95, w: 119.6 - GABLE_OUT, axis: "w", flip: true, y: 15.6, width: 5.0, height: 3.6, rise: 3.2, frame: 0.42, pointed: true, panel: "garlandGableBrick" },
  { u: -195.15, w: 120.5 - GABLE_OUT, axis: "w", flip: true, y: 15.6, width: 5.0, height: 3.8, rise: 3.2, frame: 0.42, pointed: true, panel: "garlandGableBrick" },
  ...corbelArches,
  // West portal (img0872-west-entrance): a deep limestone surround filling the bay, three pointed orders stepping out from the
  // vault mouth to about 4.8 m wide at the front (estimates).
  { u: -171.5, w: 122, axis: "w", flip: true, y: 4.85, width: 7.0, height: 4.8, pointed: true,
    opening: { width: 3.35, spring: 2.4, height: 3.95, orders: 3, step: 0.4, depthStep: 0.18 } },
];
// Portal piers and cap closing the sides and top of the projecting surround.
for (const u of [[-175.05, -174.0], [-169.0, -167.95]] as [number, number][]) {
  additionDetails.push({ u, w: [121.5, 122], y0: 4.85, h: 4.8, tone: "limestone" });
}
additionDetails.push({ u: [-175.2, -167.8], w: [121.4, 123.25], y0: 9.65, h: 0.28, tone: "limestone" });
for (const side of [-1, 1]) {
  const u = NP_EAST_C + side * 2.39;
  additionDetails.push({ u: [u - 0.21, u + 0.21], w: [141, 141 + GABLE_OUT + 0.12], y0: 14.2, h: 1.4, tone: "limestone" });
}

export const GARLAND: Massing = {
  grid: 6.6,
  baseH: 4, // estimate: limestone ground floor, about 4 m in hustler-exterior-angled
  baseTone: "stone",
  baseWarm: true, // cream limestone ground storey in img0897, not grey
  featureWindows: windows,
  parapetGables,
  hoods,
  volumes: [
    // Main block with hipped roof between the two gabled end pavilions (lidar eave 17.1, rise 3.1).
    { u: [-190.4, -152.6], w: [124.8, 141], eave: 17.1, roof: "hip", ridge: 3.1, ridgeAlong: "u", facade: "brick_wilson", bands: [4.2], roofColor: "garlandSlate" },
    // End pavilions, ridge across the building (lidar 17.6 and 18.2 eave).
    { u: [-152.6, -141], w: [119.6, 141], eave: 17.6, roof: "gable", ridge: 2.6, ridgeAlong: "w", facade: "brick_wilson", bands: [4.2], roofColor: "garlandSlate" },
    { u: [-200, -190.4], w: [120.5, 142.6], eave: 18.2, roof: "gable", ridge: 2.2, ridgeAlong: "w", facade: "brick_wilson", bands: [4.2], roofColor: "garlandSlate" },
    // Full-height stone entrance bay, 7 m wide, 1.6 m proud of the west wall, to about 18.2 m (estimate, just above the 17.1 m eave).
    flat([-175, -168], [123.2, 124.8], 18.2, { y0: 9.65, solidWall: "stone" }),
    // South brick pavilion of the addition, plain coursed brick with fitted slot windows (y0 0 keeps the stone plinth off).
    flat([SOUTH, PAVILION_N], [JOINT_W, EAST], PAVILION_TOP, { y0: 0, facade: "brick_garland_plain", blankFacade: "brick_garland_plain", floors: 4, roofColor: "membrane" }),
    // Glazed joints: south face west of the pavilion (set back 0.6 m) and the east face strip between pavilion and red wing.
    flat([SOUTH + 0.6, RED_S], [141, JOINT_W], RED_TOP - 0.2, { solidWall: "garlandGlass", roofColor: "membrane" }),
    flat([PAVILION_N, RED_S], [JOINT_W, EAST - 0.3], RED_TOP - 0.2, { solidWall: "garlandGlass", roofColor: "membrane" }),
    // Red wing: dark glazed ground floor set back under coral fiber-cement panels to the parapet, flat white membrane roof.
    flat([RED_S, RED_N], [141, EAST - GROUND_RECESS], GROUND, { solidWall: "garlandCurtain" }),
    flat([RED_S, RED_N], [141, EAST], RED_TOP, { y0: GROUND, solidWall: "garlandCoral", roofColor: "membrane" }),
    // Glazed north end: curtain wall over the full north face, wrapping the north-east corner in narrow facets.
    { u: [RED_N, NORTH], w: [141, EAST], outline: GLASS_OUTLINE, eave: GLASS_TOP, roof: "flat", solidWall: "garlandCurtain", roofColor: "membrane" },
    // White and grey panel top storey, flat roof, flush with the glazed north end (h180, img0897).
    flat(WHITE_U, WHITE_W, WHITE_TOP, { y0: RED_TOP, solidWall: "white", roofColor: "membrane" }),
    // North end: the white storey widens west, then the screened mechanical box steps down to the slate (h180, topdown).
    flat(WHITE_NORTH, [WHITE_NORTH_W0, WHITE_W[0]], WHITE_TOP, { y0: RED_TOP, solidWall: "white", roofColor: "membrane" }),
    flat(WHITE_NORTH, [141.5, WHITE_NORTH_W0], MECH_TOP, { y0: RED_TOP, solidWall: "white", roofColor: "membrane" }),
    // Grey metal panel band over the glass, level across the whole north face in front of the mechanical box.
    flat([NORTH - 1.2, NORTH], [141.5, WHITE_W[1]], WHITE_TOP, { y0: GLASS_TOP, solidWall: "garlandMetal", roofColor: "membrane" }),
  ],
  passages: [{
    // The wooden doors sit against the main wall behind a projecting pointed stone vestibule.
    bearingOffset: 90, u: [122, 124.8], w: [168, 175], floor: [4.85, 4.85], top: 9.65,
    mouth: { width: 3.35, spring: 2.4, height: 3.95 },
    vault: { width: 3.52, spring: 2.48, height: 4.02 },
    foundation: true, bands: [], recesses: [],
  }],
  doors: [{ u: -171.5, w: 124.8, y: 4.85, width: 2.4, height: 3.45,
    axis: "w", flip: true, arch: 0.75, pointed: true }],
  stairs: [
    { u: -171.5, w: 120.2, y0: 3.14, width: 5, axis: "w", flip: true, rise: 1.71, trim: true, light: true, rails: true },
    ...GARLAND_SITE.stairs,
  ],
  ramps: [
    ...GARLAND_SITE.ramps,
    { u: [-168, -153], w: [120.2, 122], y: [4.85, 2.10], axis: "u", rails: true, tone: "stone" },
  ],
  slabs: [
    ...additionDetails,
    ...hipVents,
    ...GARLAND_SITE.slabs, // planter walls, benches and other site pieces (shared/garlandGarden)
    { u: [-175.08, -167.92], w: [123.1, 124.9], y0: 18.2, h: 0.18, tone: "limestone" },
    { u: [-174.8, -168], w: [120.2, 122], y0: 4.55, h: 0.3, tone: "limestone", foundation: true, facadeGrade: true },
    // Forecourt planter and retaining wall west of the entrance, 1.5 m, straight approximation of the curve.
    { u: [-190.4, -174.8], w: [121.2, 123.4], h: 1.5, tone: "stone", cap: true },
    { u: [-168.2, -153], w: [118.3, 120.0], h: 1.5, tone: "stone", cap: true },
    // Stone courses above the vault and below the upper tripartite window.
    { u: [-174.85, -168.15], w: [122.88, 123.2], y0: 9.65, h: 0.26, tone: "limestone" },
    { u: [-174.85, -168.15], w: [122.98, 123.2], y0: 13.55, h: 0.24, tone: "limestone" },
  ],
  // Grounds: the rock garden walk, terraces and north plaza live in shared/garlandGarden.
  pavements: GARLAND_SITE.pavements,
  pavingCourses: GARLAND_SITE.pavingCourses,
  gardenWalls: GARLAND_SITE.gardenWalls,
  pathRamps: GARLAND_SITE.pathRamps,
  fences: GARLAND_SITE.fences,
  beams: GARLAND_SITE.beams,
  boulders: GARLAND_SITE.boulders,
  tufts: GARLAND_SITE.tufts,
  patioTables: GARLAND_SITE.patioTables,
  signs: GARLAND_SITE.signs,
  groundPaint: GARLAND_SITE.groundPaint,
  groundRails: GARLAND_SITE.groundRails,
};
