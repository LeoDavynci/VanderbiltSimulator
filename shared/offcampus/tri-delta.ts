import type { FeatureWindow, Massing, Override, Slab, SlabTone } from "../buildingSpecs";

// 24th Avenue is -u. Elevations are relative to the lowest footprint vertex.
// The porch is recessed between the two outer bays, under the main roof.
const front = -279.8;
const porch = -277.15;
const rear = -265.3;
const floor = 1.79;
const patio = 2.18;
const slabs: Slab[] = [];
const windows: FeatureWindow[] = [];
const shrubs: NonNullable<Massing["shrubs"]> = [];

function block(u: number, w: number, y: number, width: number, depth: number, h: number, tone: SlabTone) {
  slabs.push({ u: [u - width / 2, u + width / 2], w: [w - depth / 2, w + depth / 2], y0: y, h, tone });
}

function sash(u: number, w: number, y: number, width: number, height: number, flip: boolean, axis: "u" | "w" = "u") {
  windows.push({ u, w, y, width, height, flip, axis, columns: width > 1.6 ? 4 : 2,
    trimTone: "stadiumWhite", glassTone: "blairGlass", transomFraction: 0.51 });
}

// Cream square posts and a shallow lintel frame three pairs of shuttered windows.
for (const w of [-21.8, -17.73, -13.67, -9.6]) {
  block(front, w, floor, 0.32, 0.32, 6.31, "stadiumWhite");
  for (const y of [floor, 7.93]) block(front, w, y, 0.43, 0.43, 0.17, "white");
}
block(front, -15.7, 8.04, 0.43, 12.65, 0.3, "stadiumWhite");
block(-278.47, -15.7, 8.19, 2.65, 12.2, 0.1, "blairBuff");
slabs.push({ u: [-280.35, porch], w: [-21.96, -9.44], y0: 1, h: floor - 1, tone: "paving", facadeGrade: true });
for (const w of [-19.76, -15.7, -11.64]) {
  for (const y of [2.43, 5.69]) {
    if (w === -15.7 && y < 3) continue;
    sash(porch, w, y, 2.14, 1.82, true);
    for (const side of [-1, 1]) block(porch - 0.09, w + side * 1.29, y, 0.15, 0.37, 1.82, "calhounOlive");
  }
  block(-279.06, w, 7.4, 0.045, 0.045, 0.8, "iron");
  block(-279.06, w, 7.12, 0.23, 0.23, 0.32, "stadiumSoffit");
}
for (const w of [-24.1, -7.2]) {
  sash(front, w, 2.41, 1.22, 1.98, true);
  for (const side of [-1, 1]) block(front - 0.09, w + side * 0.87, 2.41, 0.15, 0.43, 1.98, "calhounOlive");
  windows.push({ u: front, w, flip: true, y: 6.37, width: 1.18, height: 1.18, round: true, trimTone: "white" });
}
for (const w of [-22.24, -9.16]) block(front - 0.1, w, floor, 0.16, 0.1, 6.57, "white");

// Each gable has a different window pattern. The service side has a downpipe and condensers.
for (const u of [-277, -273.5, -269.7, -266.85]) sash(u, -26.4, 2.88, u === -273.5 ? 1.65 : 0.97, 1.4, true, "w");
for (const u of [-275.3, -272.55, -269.8]) sash(u, -26.4, 5.93, 1, 1.52, true, "w");
for (const y of [2.95, 5.97]) sash(-270.4, -4.7, y, 1.16, 1.58, false, "w");
sash(-275.6, -4.7, 3.8, 1.12, 1.55, false, "w");
block(-271.6, -4.59, 1.7, 0.15, 0.16, 6.63, "white");
for (const u of [-271, -268.7, -266.4]) {
  block(u, -3.91, 1.65, 1.27, 1.1, 1.36, "recPole");
  block(u, -3.91, 3.01, 1.32, 1.14, 0.08, "iron");
}

// The patio is on the north side of the projecting rear sunroom.
for (const w of [-7, -10.4, -21.6, -24.93]) {
  sash(rear, w, w === -24.93 ? 6.53 : 5.91, 1.18, w === -24.93 ? 1 : 1.76, false);
}
sash(rear, -24.93, 3.24, 1.29, 1.57, false);
sash(rear, -7, 3.21, 1.05, 1.54, false);
sash(rear, -10.4, 3.21, 1.05, 1.54, false);
sash(rear, -16.75, 5.85, 3.12, 1.78, false);
for (const u of [-263.9, -262.35, -260.8]) sash(u, -20.2, 2.42, 1.4, 2.56, true, "w");
block(-262.3, -16.8, 5.46, 6.24, 7.05, 0.16, "stadiumWhite");
block(-262.3, -16.8, 5.62, 6.29, 7.1, 0.08, "slate");
block(rear + 0.08, -15.55, 8.19, 0.35, 22, 0.18, "white");
for (const w of [-20.5, -8.5]) block(rear + 0.08, w, 2, 0.14, 0.14, 6.24, "white");
block(-264.52, -21.6, 4.91, 1.62, 2.46, 0.18, "white");
slabs.push({ u: [rear, -258.55], w: [-26.25, -20.2], y0: -0.5, h: patio + 0.5, tone: "patio", facadeGrade: true });
for (const w of [-25.33, -23.25]) {
  block(-261.82, w, patio, 2.28, 0.85, 0.44, "iron");
  block(-261.82, w, patio + 0.44, 2.25, 0.83, 0.16, "stripBlue");
  block(-261.82, w + (w < -24 ? -0.38 : 0.38), patio + 0.58, 2.28, 0.16, 0.44, "recTeal");
}
block(-261.82, -24.29, patio, 1.6, 0.66, 0.41, "stripDeck");
block(-263.6, -23.4, patio, 0.065, 0.065, 2.56, "iron");
block(-263.6, -23.4, patio + 1.12, 0.34, 0.34, 1.31, "blairGlass");
for (const w of [-25.45, -24.35, -23.25]) {
  block(-264.75, w, patio, 0.73, 0.87, 1.04, "stadiumCharcoal");
  block(-264.75, w, patio + 1.04, 0.79, 0.93, 0.08, "iron");
}

// Hold the bank at the existing sidewalk. The offset stair turns onto the porch walk.
const bankStair = { u: -289.18, w: -21, flip: true, width: 2.62, minW: 2.62, y0: -0.24,
  rise: 1.18, risers: 7, tread: 0.33, landing: 2, bare: true, tone: "paving" } as const;
// Mark the front of each tread so the descent reads from the porch too.
for (let i = 0; i < bankStair.risers; i++) {
  const edge = bankStair.u - bankStair.landing - i * bankStair.tread;
  const y = bankStair.y0 + bankStair.rise * (1 - i / bankStair.risers);
  block(edge + 0.021, bankStair.w, y, 0.04, bankStair.width, 0.005, "recTrack");
}
for (const [a, b] of [[-30, -22.35], [-19.65, -1.8]] as const) {
  block(-291.08, (a + b) / 2, 0.98, 0.61, b - a, 0.1, "limestone");
  slabs.push({ u: [-291.35, -290.82], w: [a, b], y0: -0.5, h: 1.48, facade: "stone_kirkland_plain" });
}
for (const w of [-24.9, -3.45]) {
  for (const side of [-1, 1]) block(-284, w + side * 1.04, 1.12, 0.16, 0.16, 2.45, "stripDeck");
  block(-284, w, 3.52, 0.19, 2.42, 0.16, "stripDeck");
  block(-284, w, 1.92, 0.65, 1.86, 0.13, "stripDeck");
  block(-283.71, w, 2.04, 0.11, 1.86, 0.59, "stripDeck");
  for (const side of [-1, 1]) block(-284, w + side * 0.88, 2, 0.035, 0.035, 1.54, "iron");
}
for (const w of [-26, -24.8, -23.6, -22.4, -9, -7.8, -6.6, -5.4]) shrubs.push({ u: -280.76, w, size: [1.35, 1.07, 1.4] });
for (const w of [-27, -25, -23.5, -18.4, -16, -13.4, -10.7, -8.4, -6]) shrubs.push({ u: -291.93, w, size: [1.12, 0.82, 1.13] });
for (const w of [-25.8, -24.53, -23.26]) shrubs.push({ u: -257.75, w, size: [1.4, 1.14, 1.42] });
for (const u of [-278, -276.6, -275.2, -273.8, -272.4, -271]) shrubs.push({ u, w: -3.1, size: [1.5, 1.24, 1.55] });

export const TRI_DELTA = {
  family: "F9", recipe: "greek-vandy", levels: 2, floorHeight: 3.4, wall: "brick_divinity_plain",
  trim: "white_column", roof: "gable", parapet: false, confidence: "medium", needsPhoto: false, parts: [],
  massing: {
    grid: 59, baseH: 0.25, slabs, shrubs, featureWindows: windows,
    volumes: [
      { u: [front, rear], w: [-26.4, -4.7], roof: "flat", bands: [], eave: 8.3, plainRoof: true,
        outline: [[front, -26.4], [rear, -26.4], [rear, -4.7], [front, -4.7],
          [front, -9.6], [porch, -9.6], [porch, -21.8], [front, -21.8]] },
      { u: [front, rear], w: [-26.4, -4.7], y0: 8.26, eave: 8.37, roof: "gable", ridge: 2.33,
        ridgeAlong: "w", roofColor: "slate", gableTone: "divinityBrick", gableRake: true, rakeTone: "white" },
      { u: [rear, -259.3], w: [-20.2, -13.4], eave: 5.5, bands: [], roof: "flat", roofColor: "membrane" },
    ],
    doors: [
      { u: porch, w: -15.7, flip: true, y: floor, width: 1.73, height: 2.58, paint: "cream", glazed: true },
      { u: rear, w: -21.6, y: patio, width: 1.19, height: 2.49, glazed: true },
    ],
    fences: [
      { points: [[front, -21.8], [front, -17]], y: floor, height: 0.97, pitch: 0.14 },
      { points: [[front, -14.4], [front, -9.6]], y: floor, height: 0.97, pitch: 0.14 },
      { points: [[rear, -26.2], [-258.6, -26.2], [-258.6, -22.55]], y: patio, height: 1.04, pitch: 0.14 },
      { points: [[-258.6, -20.85], [-258.6, -20.25], [-259.3, -20.25]], y: patio, height: 1.04, pitch: 0.14 },
    ],
    stairs: [
      bankStair,
      { u: front, w: -15.7, flip: true, width: 2.45, y0: 1.34, rise: floor - 1.34, risers: 3, bare: true, tone: "paving" },
    ],
    walks: [
      { points: [[-296.5, -21], [-293, -21]], width: 2.62, tone: "sidewalk" },
      { points: [[-289.4, -21], [-287.4, -21], [-283.8, -15.7], [-282.3, -15.7]], width: 1.78, tone: "sidewalk" },
      { points: [[-258.55, -21.7], [-255.7, -21.7], [-253.6, -23.2]], width: 1.7, tone: "sidewalk" },
    ],
    signs: [-0.25, 0, 0.25].map((offset, i) => ({ u: front - 0.04, w: -7.2 + offset, flip: true,
      y0: 5.57 - i * 0.34, width: 0.46, height: 0.45, text: "Δ", bg: "#934e40", fg: "#fff4da" })),
  },
} satisfies Override;
