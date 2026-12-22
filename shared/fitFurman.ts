import type { FeatureWindow, Massing, Slab, Volume } from "./buildingSpecs";

// Furman Hall, front facing +w. OSM and lidar set the footprint and heights.
// Google Maps satellite (Dec 2026) shows flat wings and a lower rear court.
// Furman_Hall.png (2022) and IMG_5558 guide the entrance and side elevations.
// Opening sizes, rear windows, coping and paving grades are estimates.
const bands = [1.6, 5.8, 9.9, 13.9];
const wing = (u: [number, number], w: [number, number], eave: number, extra: Partial<Volume> = {}): Volume =>
  ({ u, w, eave, roof: "flat", roofColor: "membrane", coping: true, quoins: true, bands: bands.filter((b) => b < eave), ...extra });

const WING_EAVE = 17.8;
const longFaces = [{ face: 73.5, out: -1 }, { face: 120.6, out: 1 }] as const;
const longSpan: [number, number] = [80.3, 107.9];
const bayCenters = [0, 1, 2, 3, 4].map((k) => 83.2 + k * 5.5);

// Arched triple-light basement row on both long faces, one group per bay (SW and NE photos).
const basement: FeatureWindow[] = longFaces.flatMap(({ face, out }) =>
  bayCenters.map((c): FeatureWindow => ({
    u: face, w: c, axis: "u", flip: out < 0, y: 0.3, width: 3.2, height: 1.3, arch: 0.5, columns: 3, })));

// Break the rear wall at each pier so each section seats on the sloping lawn.
const rear: Slab[] = [];
for (const run of [[70, 76, 82, 88], [90.5, 96, 100]]) {
  run.forEach((u, i) => {
    rear.push({ u: [u - 0.4, u + 0.4], w: [70.3, 71.7], onGround: true, h: 1.8, tone: "stone", cap: true });
    const previous = run[i - 1];
    if (previous !== undefined) rear.push({ u: [previous + 0.35, u - 0.35], w: [70.6, 71.4], onGround: true, h: 1.35, tone: "stone", ashlar: true, cap: true });
  });
}

// IMG_5558, the sculpture-facing wing. The three storeys above the basement
// have separate dark sashes, broad stone piers and a deep seamed metal brow.
const west: Slab[] = [
  { u: [73.36, 73.54], w: longSpan, y0: 1.56, h: 13.94, facade: "limestone_calhoun" },
  { u: [72.91, 73.55], w: longSpan, y0: 15.36, h: 0.23, tone: "iron" },
];
for (const y of [1.62, 6.05, 10.76])
  west.push({ u: [73.23, 73.38], w: longSpan, y0: y, h: 0.15, tone: "limestone" });
for (const c of bayCenters) {
  for (const [y, h] of [[2.35, 2.88], [6.87, 3.02], [10.95, 4.38]] as const) {
    west.push({ u: [73.16, 73.4], w: [c - 1.66, c + 1.66], y0: y - 0.13, h: 0.13, tone: "limestone" });
    for (const offset of [-1.05, 0, 1.05]) {
      const w = c + offset;
      west.push(
        { u: [73.28, 73.37], w: [w - 0.45, w + 0.45], y0: y, h, tone: "iron" },
        { u: [73.25, 73.29], w: [w - 0.38, w + 0.38], y0: y + 0.09, h: h - 0.18, tone: "garlandPane" },
        { u: [73.22, 73.26], w: [w - 0.39, w + 0.39], y0: y + h * 0.47, h: 0.065, tone: "iron" },
      );
    }
    for (const offset of [-0.525, 0.525])
      west.push({ u: [73.13, 73.37], w: [c + offset - 0.085, c + offset + 0.085], y0: y, h, tone: "limestone" });
  }
}
for (const w of [85.95, 96.95, 102.45])
  west.push({ u: [73.13, 73.36], w: [w - 0.056, w + 0.056], y0: 0, h: 15.4, tone: "garlandBronze" });

// The opposite wing repeats the sculpture-side bays and metal fascia.
const east = west.map((part): Slab => ({
  ...part, u: [194.1 - part.u[1], 194.1 - part.u[0]],
}));
const detail: Slab[] = [];
// Rear tracery is estimated from the Vanderbilt Special Collections aerial.
const lights: FeatureWindow[] = [
  { u: 96.5, w: 93.4, axis: "w", flip: true, y: 9, width: 5.8, height: 7.9,
    arch: 1.7, columns: 5, trim: 0.22, glassTone: "garlandPane", trimTone: "limestone" },
];
function block(u: number, w: number, y0: number, width: number, depth: number, h: number, tone: Slab["tone"]) {
  detail.push({ u: [u - width / 2, u + width / 2], w: [w - depth / 2, w + depth / 2], y0, h, tone });
}
function sash(u: number, w: number, y: number, width: number, height: number, turn = 0, flip = false) {
  lights.push({ u, w, turn, flip: flip || undefined, axis: "w", y, width, height, trim: 0.085, depth: 0.12,
    trimTone: "iron", glassTone: "garlandPane", columns: 1, transomFraction: 0.48 });
}

// Two groups of three sashes on each level, separated by a wide central pier.
for (const [y, h] of [[9.5, 2.95], [13.75, 3.1]] as const) {
  for (const side of [-1, 1]) for (const d of [1.12, 2.09, 3.06])
    sash(96.5 + side * d, 109.24, y, 0.78, h);
  block(96.5, 109.3, y - 0.17, 8, 0.38, 0.17, "limestone");
}
for (const u of [95.98, 97.02]) sash(u, 109.24, 17.85, 0.54, 1.08);
for (const [width, y] of [[7.9, 19.45], [6.5, 19.91], [4.9, 20.37], [3.1, 20.83], [1.5, 21.29]] as const) {
  block(96.5, 108.98, y, width, 0.54, 0.46, "limestone");
  block(96.5, 108.98, y + 0.45, width + 0.14, 0.69, 0.1, "stone");
}

// Chamfer lights are centred in the angled faces of the two towers.
for (const [u, half, bevel] of [[90.2, 2.3, 1.05], [103.1, 2.6, 1.1]] as const) {
  for (const [y, h] of [[1.67, 2.96], [5.67, 3.3], [9.54, 3.02], [13.74, 3.22], [19.35, 1.25]] as const) {
    const width = y > 19 ? 0.33 : 0.88;
    for (const side of [-1, 0, 1]) {
      const x = u + side * (half - bevel / 2);
      const w = side ? 110.7 - bevel / 2 : 110.7;
      const turn = -45 * side;
      sash(x, w, y, width, h, turn);
      const span = width / 2 + 0.12;
      detail.push({ u: [x - span, x + span], w: [w - 0.22, w + 0.22], y0: y - 0.11, h: 0.11, turn, tone: "limestone" });
    }
  }
}
// The archive view confirms paired triplets on the rear wing ends. Repeat
// the front's current stonework and metal brow there, keeping the surveyed
// offsets of each wall and the flat roof shown on the modern satellite view.
function wingEnd(left: number, face: number, out: 1 | -1) {
  const outer = (depth: number) => face + out * depth;
  const skin: [number, number] = out === 1 ? [outer(-0.04), outer(0.14)] : [outer(0.14), outer(-0.04)];
  detail.push({ u: [left, left + 13], w: skin, y0: 0, h: 15.6, facade: "limestone_calhoun" });
  for (const x of [left + 3.25, left + 9.75]) {
    for (const [y, h] of [[1.1, 1.85], [3.68, 3.28], [7.6, 3.38], [11.68, 3.6]] as const) {
      for (const offset of [-1.15, 0, 1.15]) sash(x + offset, outer(0.15), y, 0.96, h, 0, out < 0);
      block(x, outer(0.18), y - 0.13, 3.6, 0.33, 0.13, "limestone");
    }
  }
  block(left + 6.5, outer(0.1), 15.55, 13.5, 0.52, 2.28, "stadiumCharcoal");
  for (let i = 0; i < 45; i++) block(left - 0.1 + i * 0.3, outer(0.37), 15.56, 0.04, 0.06, 2.26, "iron");
}
for (const [left, front, back] of [[73.5, 107.9, 80.3], [107.6, 108.3, 80.2]] as const) {
  wingEnd(left, front, 1);
  wingEnd(left, back, -1);
  for (const w of [86.5, 99.5]) block(left + 6.5, w, WING_EAVE, 1.26, 1.22, 0.5, "stone");
}

// Inferred court openings. Keep the low addition below the archival arch.
detail.push({ u: [86.6, 107.6], w: [73.16, 73.34], y0: 0, h: 8.45, facade: "limestone_calhoun" });
for (const u of [89.6, 94.6, 99.6, 104.6]) {
  for (const [y, height] of [[1.1, 1.85], [3.68, 3.28]] as const) {
    for (const offset of [-1.15, 0, 1.15]) sash(u + offset, 73.15, y, 0.96, height, 0, true);
    block(u, 73.12, y - 0.13, 3.6, 0.33, 0.13, "limestone");
  }
}
block(97.1, 73.2, 8.23, 21.25, 0.48, 0.25, "limestone");
// Short returns of the two wings face each other over the court.
for (const flip of [false, true]) {
  const u = flip ? 107.6 : 86.5;
  for (const w of [83.42, 89.92]) {
    for (const y of [9.5, 13.75]) {
      for (const offset of [-1.05, 0, 1.05]) {
        lights.push({ u, w: w + offset, flip, y, width: 0.9, height: 2.96, trim: 0.085,
          trimTone: "iron", glassTone: "garlandPane", columns: 1, transomFraction: 0.48 });
      }
      block(u, w, y - 0.13, 0.46, 3.44, 0.13, "limestone");
    }
  }
}
block(96.5, 93.2, 8.77, 6.54, 0.58, 0.21, "limestone");
for (const side of [-1, 1]) {
  block(96.5 + side * 3.21, 93.26, 8.96, 0.28, 0.48, 6.24, "limestone");
  for (const y of [9.5, 13.75]) {
    for (const offset of [-1.05, 0, 1.05]) sash(96.5 + side * 6.45 + offset, 93.4, y, 0.9, 2.96, 0, true);
    block(96.5 + side * 6.45, 93.31, y - 0.13, 3.44, 0.4, 0.13, "limestone");
  }
}

// Dark glazed double doors and fanlight inside the round stone surround.
for (const side of [-1, 1]) {
  block(96.5 + side * 0.8, 109.45, 1.39, 1.55, 0.1, 3.44, "iron");
  block(96.5 + side * 0.8, 109.51, 1.72, 1.25, 0.06, 2.89, "garlandPane");
  block(96.5 + side * 0.17, 109.58, 2.26, 0.06, 0.08, 0.58, "limestone");
  block(96.5 + side * 1.9, 109.42, 1.32, 0.49, 0.55, 4.68, "limestone");
  block(96.5 + side * 1.9, 109.42, 5.9, 0.68, 0.69, 0.22, "stone");
}
block(96.5, 109.49, 4.82, 3.32, 0.11, 0.15, "iron");
block(96.5, 109.47, 4.91, 0.09, 0.09, 2.53, "iron");
block(96.5, 109.49, 5.93, 3.32, 0.08, 0.08, "iron");
block(96.5, 109.45, 8.04, 0.31, 0.4, 0.57, "iron");

export const FURMAN: Massing = {
  grid: 57.7,
  baseH: 1.4, baseTone: "stone", // raised basement course (SW and NE photos)
  volumes: [
    wing([73.5, 86.5], longSpan, WING_EAVE, { quoins: false, bands: [1.6, 6.05, 10.76] }),
    { u: [72.88, 73.68], w: longSpan, y0: 15.54, eave: 15.63, slopeU: 2.28,
      roof: "flat", roofColor: "stadiumCharcoal", solidWall: "stadiumCharcoal", smoothRoof: false },
    { u: [120.42, 121.22], w: longSpan, y0: 15.54, eave: 17.91, slopeU: -2.28,
      roof: "flat", roofColor: "stadiumCharcoal", solidWall: "stadiumCharcoal", smoothRoof: false },
    wing([86.5, 107.6], [93.4, 109.2], 17.7, { facade: "limestone_calhoun" }),
    wing([107.6, 120.6], [80.2, 108.3], WING_EAVE),
    wing([86.6, 107.6], [73.3, 93.4], 8.5, { roofColor: "gravel", quoins: false }),
    // Two short octagonal turrets with crenellated tops (Furman_Hall.png).
    wing([87.9, 92.5], [106.5, 110.7], 22.2, { chamfer: 1.05, parapet: true, facade: "limestone_calhoun", bands: [1.5, 5.1, 17.35, 21.63] }),
    wing([100.5, 105.7], [106.5, 110.7], 22.3, { chamfer: 1.1, parapet: true, facade: "limestone_calhoun", bands: [1.5, 5.1, 17.35, 21.63] }),
    wing([92.5, 100.5], [102, 109.24], 19.45, { facade: "limestone_calhoun", bands: [9.17, 13.54, 17.12] }),
  ],
  hoods: [{ u: 96.5, w: 109.24, axis: "w", y: 1.32, width: 4.3, height: 6.63, rise: 2.05,
    frame: 0.46, frameTone: "limestone", panel: "garlandPane", ring: true,
    ringLines: { tone: "iron", outer: 0.045, inner: 0.1 } }],
  doors: [{ u: 96.5, w: 109.24, y: 1.32, axis: "w", width: 3.2, height: 3.5, visual: false }],
  signs: [{ u: 96.5, w: 109.43, axis: "w", y0: 12.58, width: 6.8, height: 0.84,
    text: "F U R M A N   H A L L", bg: "transparent", fg: "#73654c" }],
  ramps: [{ axis: "w", u: [94.36, 98.64], w: [112.4, 115.5], y: [1.3, 0.68], tone: "patio", foundation: true }],
  featureWindows: [...lights, ...basement],
  slabs: [
    // Flat entrance landing about 6 m wide with two low planter walls (wiki-2022).
    { u: [93.5, 99.5], w: [109.2, 112.4], y0: 0, h: 1.3, tone: "stone", foundation: true, facadeGrade: true },
    { u: [93.5, 94.3], w: [109.4, 112.4], y0: 1.3, h: 0.8, tone: "stone", cap: true },
    { u: [98.7, 99.5], w: [109.4, 112.4], y0: 1.3, h: 0.8, tone: "stone", cap: true },
    ...detail, ...west, ...east,
    ...rear,
  ],
};
