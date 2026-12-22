import type { FeatureWindow, Massing, Override, Slab, SlabTone } from "../buildingSpecs";
const slabs: Slab[] = [];
const windows: FeatureWindow[] = [];
const shrubs: NonNullable<Massing["shrubs"]> = [];

function block(u: number, w: number, y: number, width: number, depth: number, h: number, tone: SlabTone) {
  slabs.push({ u: [u - width / 2, u + width / 2], w: [w - depth / 2, w + depth / 2], y0: y, h, tone });
}

function sash(u: number, w: number, y: number, width: number, height: number, flip: boolean, axis: "u" | "w" = "u") {
  windows.push({ u, w, y, width, height, flip, axis, columns: width > 1.6 ? 4 : 2,
    trimTone: "stadiumWhite", glassTone: "garlandCurtain", transomFraction: 0.51 });
}

const volumes: Massing["volumes"] = [];
const ramps: NonNullable<Massing["ramps"]> = [];

// The roof steps up behind the glass. Each pair of white barges runs to grade.
for (const [front, rear, rise] of [[-281, -276, 8.25], [-276, -257, 10.35]] as const) {
  volumes.push({ u: [front, rear], w: [16.7, 25.3], eave: 0.68, roof: "gable", ridge: rise,
    ridgeAlong: "u", solidWall: "white", roofColor: "bronze", smoothRoof: true, gableTone: "slate", eaveOver: 0 });
  for (let i = 0; i < rear - front; i++) {
    const u = front + i;
    const tone = i ? "garlandBronze" : "white";
    const span: [number, number] = i ? [u, u + 0.035] : [u - 0.72, u + 0.06];
    const top = rise + (i ? 0.74 : 1.05);
    for (const left of [true, false]) ramps.push({ u: span, axis: "w", w: left ? [16.7, 21] : [21, 25.3],
      y: left ? [0.68, top] : [top, 0.68], tone, canopyThickness: i ? 0.055 : 0.99 });
  }
}
block(-281.68, 21, 0.56, 0.16, 0.32, 8.14, "white");
block(-281.68, 21, 5.43, 0.16, 2.86, 0.34, "white");

// Horizontal clapboard courses, corner boards and deep fascia on the flat wings.
function hall(a: number, b: number, c: number, d: number, h: number, fascia: number) {
  volumes.push({ u: [a, b], w: [c, d], eave: h, roof: "flat", plainRoof: true, solidWall: "mcnCream", roofColor: "membrane" });
  const u = (a + b) / 2, w = (c + d) / 2;
  block(u, w, h - fascia, b - a + 0.09, d - c + 0.09, fascia, "stadiumWhite");
  block(u, w, h, b - a + 0.17, d - c + 0.17, 0.09, "white");
  for (let y = 0.55; y < h - fascia; y += 0.24) block(u, w, y, b - a + 0.035, d - c + 0.035, 0.027, "blairBuff");
  for (const x of [a, b]) for (const z of [c, d]) block(x, z, 0.18, 0.14, 0.14, h - 0.18, "white");
}
hall(-274, -253, 5, 16.9, 6.14, 0.85);
hall(-279, -274, 10, 16.9, 4.65, 0.22);
hall(-257, -243, 7.9, 25, 4.83, 0.21);
hall(-253, -243, 3, 8, 5.15, 0.18);
hall(-243, -238.6, 4, 8, 4.55, 0.14);
ramps.push({ axis: "w", u: [-243.1, -238.45], w: [7.93, 9.3], y: [4.56, 3.87], tone: "slate", canopyThickness: 0.14 });

sash(-274.06, 7.45, 1.21, 3.43, 3.78, true);
for (const u of [-270.9, -265.85, -257.25]) sash(u, 4.95, 1.26, 3.18, 3.76, true, "w");
for (const u of [-250.7, -240.85]) sash(u, u < -245 ? 2.95 : 3.95, 1.95, 2.83, 1.19, true, "w");
sash(-238.55, 6.13, 2.06, 2.77, 1.13, false);
for (const w of [14, 21.6]) sash(-242.94, w, 1.38, 2.28, 1.47, false);
for (const u of [-269, -260, -246]) block(u, u < -250 ? 4.87 : 2.87, 4.38, 0.43, 0.29, 0.19, "iron");
for (const u of [-246.3, -245.5]) block(u, 2.75, 2.08, 0.67, 0.5, 1.03, "recPole");

// Entry canopy, sidelights and porch.
for (const w of [11.21, 15.79]) {
  block(-279.13, w, 0.59, 0.13, 2.24, 2.5, "garlandCurtain");
  for (const offset of [-1.09, 0, 1.09]) block(-279.23, w + offset, 0.56, 0.14, 0.12, 2.55, "white");
  for (const y of [0.59, 2.54]) block(-279.23, w, y, 0.14, 2.27, 0.11, "white");
}
for (let w = 10; w < 16.9; w += 0.44) ramps.push({
  u: [-280.47, -278.95], w: [w, w + 0.034], y: [3.23, 3.72], tone: "blairBuff", canopyThickness: 0.05,
});
ramps.push({ u: [-280.47, -278.95], w: [9.88, 16.88], y: [3.19, 3.68], tone: "garlandBronze", canopyThickness: 0.15 });
block(-280.45, 13.38, 3.02, 0.14, 7, 0.19, "white");
slabs.push({ u: [-281.55, -279], w: [10, 16.9], y0: -0.1, h: 0.66, tone: "paving", facadeGrade: true });
ramps.push({ u: [-283.45, -281.55], w: [12.35, 14.65], y: [0.12, 0.56], tone: "paving" });
for (const w of [10.12, 12.31, 14.69, 16.65]) block(-280.35, w, 0.56, 0.14, 0.14, 2.52, "white");
block(-242.4, 10.69, 3.36, 1.39, 2.58, 0.15, "slate");

// Break the limestone bank at the stair. The side handrail climbs with the path.
const groundPaint: NonNullable<Massing["groundPaint"]> = [];
function paint(a: number, b: number, c: number, d: number, tone: SlabTone) {
  groundPaint.push({ points: [[a, c], [b, c], [b, d], [a, d]], tone, layer: 1, paved: true });
}
for (const [a, b] of [[3.35, 6.1], [8.4, 24]] as const) {
  block(-289.43, (a + b) / 2, -1.55, 0.42, b - a, 1.55, "recTrack");
  for (let row = 0; row < 6; row++) {
    for (let w = a; w < b - 0.02;) {
      const length = Math.min(b - w, 0.5 + 0.43 * Math.abs(Math.sin(w * 8 + row)));
      block(-289.66, w + length / 2, -1.25 + row * 0.21, 0.12, length - 0.015, 0.195,
        row % 2 ? "blairStone" : "limestone");
      w += length;
    }
  }
  block(-289.44, (a + b) / 2, 0, 0.58, b - a, 0.08, "limestone");
  paint(-289.2, -286.9, a, b, "mulch");
}
for (const w of [10.67, 12.93]) block(-288, w, -0.54, 0.14, 0.14, 2.66, "iron");
for (let w = 9; w < 24; w += 0.79) {
  // Short fans of sword leaves along the outer edge of the planting bed.
  const root = -0.28 - (w - 9) * 0.018;
  for (const side of [-1, 1]) {
    const tip = 0.41 + 0.1 * Math.sin(w * 3 + side);
    ramps.push({ axis: "w", u: [-288.8, -288.68], w: side < 0 ? [w - 0.37, w] : [w, w + 0.37],
      y: side < 0 ? [tip, root] : [root, tip], tone: "calhounOlive", canopyThickness: 0.045 });
    ramps.push({ u: [-289.08, -288.6], w: [w + side * 0.1, w + side * 0.1 + 0.09],
      y: [tip - 0.12, root], tone: "recTurf", canopyThickness: 0.05 });
  }
  shrubs.push({ u: -288.42, w, size: [0.94, 0.68, 0.91] });
  shrubs.push({ u: -287.6, w: w + 0.28, size: [1.2, 1.06, 1.23] });
}
paint(-287, -274, 3.6, 6, "mulch");
paint(-274, -255, 3.6, 5, "mulch");
paint(-285, -281.7, 15.8, 18.2, "mulch");
for (let u = -288; u < -275; u += 1.1) {
  shrubs.push({ u, w: 4.31, size: [1.55, 1.23, 1.43] });
  shrubs.push({ u, w: 5.52, size: [1.4, 1.46, 1.36] });
}
for (let u = -273; u < -255; u += 1.2) shrubs.push({ u, w: 4.32, size: [1.36, 0.76, 1.03] });
for (const w of [16.3, 17.2, 18]) shrubs.push({ u: -283.3, w, size: [1.52, 1.42, 1.32] });
for (const [a, b, low, high] of [[-289.5, -280, 0.07, 0.38], [-280, -266, 0.38, 1.17]] as const) {
  ramps.push({ u: [a, b], w: [3.18, 3.61], y: [low, high], tone: "limestone", foundation: true });
}
for (const u of [-251, -244, -239]) block(u, u === -239 ? 3.85 : 2.85, 1.64, 0.12, 0.13, 2.84, "white");
paint(-242.8, -238.2, 3.26, 3.93, "mulch");
paint(-238.6, -237.8, 4, 8, "mulch");
for (const w of [4.44, 5.55, 6.66, 7.77]) shrubs.push({ u: -238.15, w, size: [0.81, 0.39, 1.08] });
block(-260.99, 4.37, 3.66, 3.42, 1.47, 0.14, "slate");
for (const u of [-262.47, -259.51]) block(u, 4.14, 3.1, 0.1, 0.1, 0.58, "white");

// Level parking apron above the lower door. Leave the stair opening out of the deck.
const parking = 2.32;
function deck(a: number, b: number, c: number, d: number) {
  slabs.push({ u: [a, b], w: [c, d], y0: 0.75, h: parking - 0.75, tone: "paving", facadeGrade: true });
}
deck(-241.8, -236.85, 12, 25);
deck(-239, -236.85, 9.36, 12);
// A level threshold below the eight risers (IMG_5867).
slabs.push({ u: [-243, -241.5], w: [9.59, 11.79], y0: 0.55, h: 0.4, tone: "paving", facadeGrade: true });
// The treads face away from the parking lot. Mark their leading edges
// so the descending flight stays visible from above in diffuse light.
for (let i = 0; i < 8; i++) {
  block(-239.58 - i * 0.27, 10.69, parking - i * (parking - 0.95) / 8, 0.047, 2.15, 0.006, "recTrack");
}
for (const w of [12.4, 15.2, 18, 20.8, 24.4]) block(-239.15, w, parking, 4.5, 0.094, 0.014, "white");
for (const u of [-241.6, -238, -237.04]) block(u, 18.5, parking, 0.029, 13, 0.012, "recTrack");
block(-238.9, 22.6, parking + 0.02, 1.75, 1.75, 0.01, "signBlue");
block(-241.51, 22.6, parking, 0.07, 0.07, 1.58, "iron");
for (const w of [9.65, 11.73]) block(-242.89, w, 1, 0.19, 0.14, 2.36, "white");
block(-242.91, 10.69, 3.48, 0.22, 0.52, 0.13, "recLamp");
for (const w of [14, 19, 23]) {
  block(-242.88, w, 3.97, 0.26, 0.44, 0.21, "iron");
  block(-241.54, w, parking, 0.17, 0.17, 0.94, "recIron");
}
for (const w of [9.5, 11.89]) {
  block(-241, w, 0.6, 4, 0.19, parking - 0.6, "paving");
  // Guard the open sides at deck height, above the sloped handrails.
  block(-241, w, parking + 0.9, 4, 0.055, 0.055, "iron");
  for (const u of [-242.95, -241.65, -240.35, -239.05]) block(u, w, parking, 0.055, 0.055, 0.9, "iron");
}
// The concrete return and sloping run share a landing at the fence.
// The lower run continues into the planted side passage.
deck(-238.1, -236.85, 25, 28.38);
ramps.push(
  { u: [-240.3, -238.1], w: [25.1, 26.67], y: [2.66, parking], tone: "paving", rails: true },
  { u: [-240.3, -238.1], w: [26.67, 28.27], y: [2.66, parking], tone: "paving" },
  { u: [-251.4, -242], w: [26.67, 28.27], y: [1.55, 2.66], tone: "paving", rails: true },
);
slabs.push({ u: [-242, -240.3], w: [25.1, 28.27], y0: 1.36, h: 1.3, tone: "paving", facadeGrade: true });
// Raised curb and lower rail distinguish the two runs at eye level.
ramps.push(
  { u: [-240.3, -238.1], w: [26.59, 26.75], y: [2.81, 2.47], tone: "recTrack" },
  { u: [-240.3, -238.1], w: [26.64, 26.7], y: [3.15, 2.81], tone: "iron", canopyThickness: 0.045 },
  { u: [-240.3, -238.1], w: [24.93, 25.09], y: [2.97, 2.63], tone: "recTrack" },
);
for (const w of [25.02, 28.35]) {
  if (w > 28) ramps.push({ u: [-240.3, -238.1], w: [w - 0.08, w + 0.08], y: [2.88, 2.54], tone: "paving" });
  block(-241.15, w, 1.48, 1.7, 0.16, 1.32, "recApron");
  block(-237.86, w, 2.31, 0.16, 0.16, 1.15, "recIron");
}
for (const w of [25.14, 26.63]) {
  for (const u of [-240.58, -237.82]) {
    const y = u < -239 ? 2.66 : parking;
    for (const h of [0.46, 0.91]) block(u, w, y + h, 0.65, 0.05, 0.05, "iron");
    block(u + (u < -239 ? -0.3 : 0.3), w, y + 0.46, 0.05, 0.05, 0.46, "iron");
  }
}
block(-241.89, 25.84, 1.6, 0.22, 1.58, 1.2, "recApron");
for (let u = -241; u < -237; u += 0.72) {
  slabs.push({ u: [u - 0.046, u + 0.046], w: [23.72, 25.02], turn: 32, y0: parking + 0.016, h: 0.01, tone: "white" });
}
for (const w of [13.8, 16.6, 19.4, 22.25]) block(-240.95, w, parking, 0.19, 1.82, 0.13, "recTrack");
for (const w of [16.2, 24.84]) block(-242.91, w, 1.27, 0.15, 0.11, 3.56, "white");
for (const u of [-245, -249]) sash(u, 25.04, 1.82, 1.14, 1.66, false, "w");
for (let u = -257; u < -245; u += 1.19) shrubs.push({ u, w: 25.94, size: [1.56, 1.53, 1.64] });
for (let u = -255; u < -234; u += 1.35) shrubs.push({ u, w: 30.7, size: [1.68, 2.14, 1.76] });

export const ST_AUGUSTINE = {
  family: "F11", recipe: "greek-vandy", levels: 1, floorHeight: 5, trim: "white_column",
  roof: "gable", parapet: false, confidence: "medium", needsPhoto: false, parts: [],
  massing: {
    grid: 59.2, baseH: 0.2, slabs, shrubs, featureWindows: windows, volumes, ramps,
    curtainGables: [{ u: -281.23, w: 21, flip: true, width: 8.22, y0: 0.49, eave: 0.68, ridge: 8.25,
      col: 1.17, row: 2.42, glass: "garlandCurtain", frame: "white" }],
    doors: [
      { u: -279, w: 13.5, flip: true, y: 0.56, width: 2.16, height: 2.54, paint: "cream", glazed: true },
      { u: -243, w: 10.69, y: 1, width: 1.35, height: 2.35, paint: "cream" },
    ],
    signs: [{ u: -288.1, w: 11.8, flip: true, y0: 1.05, width: 2.65, height: 1.07,
      text: "ST. AUGUSTINE’S", subtitle: "EPISCOPAL CHAPEL", border: "#ead3a0", bg: "#17345b", fg: "#fff4ce" },
      ...[15.25, 19.52].map(w => ({ u: -241.73, w, y0: parking + 0.64, width: 0.36, height: 0.54,
        text: "Reserved", subtitle: "Parking", bg: "#692339", fg: "#ffffff" })),
      { u: -241.45, w: 22.6, y0: parking + 1.18, width: 0.5, height: 0.57,
        text: "♿", subtitle: "RESERVED", bg: "#184984", fg: "#ffffff", border: "#ffffff" }],
    stairs: [
      { u: -239, w: 10.69, flip: true, width: 2.18, minW: 2.18, y0: 0.95, rise: parking - 0.95,
        landing: 0.61, tread: 0.27, risers: 8, rails: true, bare: true, tone: "paving" },
      { u: -287.9, w: 7.25, flip: true, width: 2.3, minW: 2.3, y0: -1.47, rise: 1.32, tread: 0.31,
      risers: 8, rails: true, bare: true, tone: "paving" }],
    walks: [
      // Let the shared pavement layout trim the apron against the curved paver edge.
      { points: [[-236.85, 18.87], [-233.6, 18.87]], width: 19.02, tone: "sidewalk" },
      { points: [[-258, 27.47], [-251.4, 27.47]], width: 1.8, tone: "sidewalk" },
      { points: [[-298.4, 7.25], [-292.07, 7.25]], width: 2.3, tone: "sidewalk" },
      { points: [[-287.9, 7.25], [-285.6, 7.25], [-285.6, 13.5], [-283.45, 13.5]], width: 2.3, tone: "sidewalk" },
      { points: [[-298.4, 1.82], [-268, 1.82], [-260, 1.42], [-254, 0.56], [-249, 0.38], [-243, 0.69], [-239, 1.3], [-236, 4], [-236, 9.4]], width: 2.65, tone: "sidewalk" },
    ],
    groundRails: [
      [[-289, 3.21], [-280, 3.21], [-268, 3.21], [-260, 2.81], [-254, 1.95], [-252, 1.88]],
      [[-267, 0.38], [-260, 0.03], [-254, -0.83], [-249, -1.01]],
    ],
    fences: [
      { points: [[-241.8, 12], [-241.8, 25.09], [-243, 25.09]], height: 1.29, pitch: 0.13, y: parking },
    ],
    groundPaint,
  },
} satisfies Override;
