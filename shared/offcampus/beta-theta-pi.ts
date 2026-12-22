import type { FeatureWindow, FittedBeam, Massing, Override, Slab, SlabTone } from "../buildingSpecs";

// +w faces Vanderbilt Place. The east service drive is higher than the front lawn.
const grid = 58.6;
const porch = 0.94;
const slabs: Slab[] = [];
const windows: FeatureWindow[] = [];
const shrubs: NonNullable<Massing["shrubs"]> = [];
const beams: FittedBeam[] = [];
const pavilion: Slab[] = [];
const timber: FittedBeam[] = [];

function box(u: number, w: number, y: number, width: number, depth: number, h: number, tone: SlabTone, target = slabs) {
  target.push({ u: [u - width / 2, u + width / 2], w: [w - depth / 2, w + depth / 2], y0: y, h, tone });
}
function sash(u: number, w: number, y: number, width: number, height: number, axis: "u" | "w", flip: boolean) {
  windows.push({ u, w, axis, flip, y, width, height, columns: Math.round(width / 0.48), transomFraction: 0.61,
    trimTone: "white", glassTone: "garlandCurtainDark" });
}
function corner(u: number, w: number) {
  box(u, w, -0.24, 0.34, 0.34, 4.23, "blairStone");
  for (let i = 0; i < 14; i++) {
    const long = i % 2 === 0;
    box(u, w, 0.31 + i * 0.264, long ? 0.69 : 0.39, long ? 0.39 : 0.69, 0.25, long ? "blairStone" : "limestone");
  }
}

// Broad blank gable, alternating stone quoins and a recessed entrance.
for (const u of [-280.22, -269.78]) for (const w of [91.91, 112.89]) corner(u, w);
for (const w of [95.11, 108.39]) corner(-244.28, w);
// Shield under the letters, built from short courses tapering to a point.
for (let row = 0; row < 10; row++) {
  const half = Math.min(0.38, 0.065 + row * 0.053);
  for (const side of [-1, 1]) box(-275 + side * half / 2, 113.07, 1.58 + row * 0.091,
    half, 0.1, 0.093, (row < 5) === (side < 0) ? "signBlue" : "terracotta");
}
for (const side of [-1, 1]) beams.push({ from: [-275, 113.14, 2.2], to: [-275 + side * 0.36, 113.14, 1.97],
  width: 0.086, depth: 0.084, tone: "white" });
box(-275, 113.12, 4.5, 0.43, 0.31, 0.16, "iron");
for (const w of [92.41, 99.21, 104.33, 112.48]) box(-280.43, w, -0.14, 0.13, 0.1, 4.23, "stadiumWhite");
box(-280.47, 102.4, 3.94, 0.43, 21.72, 0.18, "white");
for (const w of [96.45, 101.75, 107.12]) sash(-280.36, w, 2.16, 2.21, 1.54, "u", true);
for (const w of [97.8, 101.6]) sash(-244.14, w, 2.31, 1.7, 1.22, "u", false);
for (const u of [-256.95, -252.25, -247.55]) sash(u, 108.56, 1.49, 3.36, 2.23, "w", false);
for (const u of [-260.18, -255.18, -250.24]) sash(u, 94.94, 1.44, 3.19, 2.33, "w", true);
for (const u of [-269.32, -263.51]) {
  slabs.push({ u: [u - 0.19, u + 0.19], w: [111.13, 111.56], y0: 0, h: 3.91, facade: "brick_divinity_plain" });
}
// Panelled leaves, recessed surrounds and lamps beneath the portico.
for (const side of [-1, 1]) {
  const u = -266.47 + side * 0.61;
  box(u, 108.61, porch, 1.2, 0.14, 2.42, "stripDeck");
  for (const y of [1.14, 2.26]) for (const dx of [-0.25, 0.25]) box(u + dx, 108.7, y, 0.4, 0.058, 0.94, "door");
  box(-266.47 + side * 0.14, 108.76, 1.94, 0.05, 0.11, 0.31, "iron");
  box(-266.47 + side * 2.39, 108.69, 2.45, 0.21, 0.29, 0.39, "festoon");
}
for (const u of [-268.36, -264.57]) sash(u, 108.56, porch + 0.08, 0.82, 2.29, "w", false);
sash(-261.32, 108.56, 1.42, 2.81, 2.2, "w", false);
box(-266.47, 110, 3.87, 6.6, 3.8, 0.18, "stadiumWhite");
box(-266.47, 111.85, 4.05, 6.62, 0.16, 0.11, "blairStone");
slabs.push({ u: [-269.7, -263.1], w: [108.5, 110.41], y0: -0.2, h: porch + 0.2, tone: "recApron", facadeGrade: true });
// The uncovered walk slopes down to the east sidewalk.
for (const w of [108.76, 111.38]) {
  for (let i = 0; i <= 10; i++) box(-263.1 + 1.89 * i, w, porch - 0.047 * i, 0.05, 0.05, 0.91, "iron");
  beams.push({ from: [-263.1, w, porch + 0.9], to: [-244.2, w, 1.37], width: 0.055, depth: 0.055, tone: "iron" });
}

// Rounded limestone planter beside the steps, with a continuous cap.
for (let i = 0; i < 12; i++) {
  const a = i * Math.PI / 22;
  const u = -263.39 + 3.12 * Math.sin(a), w = 111.76 + 1.14 * Math.cos(a);
  for (let row = 0; row < 5; row++) slabs.push({ u: [u - 0.25, u + 0.25], w: [w - 0.16, w + 0.16],
    turn: -a * 180 / Math.PI, y0: 0.24 + row * 0.23, h: 0.222, tone: row === 4 ? "white" : "blairStone" });
}
for (const u of [-262.69, -261.67]) shrubs.push({ u, w: 112.04, size: [1.34, 1.45, 1.24] });
for (let u = -279.5; u < -270; u += 1.26) shrubs.push({ u, w: 113.93, size: [1.51, 1, 1.38] });
for (let u = -258.5; u < -245; u += 1.24) shrubs.push({ u, w: 112.18, size: [1.56, 1.16, 1.26] });
for (let w = 93; w < 113; w += 1.45) shrubs.push({ u: -281.21, w, size: [1.23, 1.06, 1.64] });
// Short door hoods leave the rear windows exposed.
for (const u of [-246.52, -263.17]) box(u, 94.24, 3.2, 2.58, 1.87, 0.17, "stadiumWhite");
for (const [u, y] of [[-246.52, 0.1], [-263.17, 0.1]] as const) {
  box(u, 94.87, y, 1.15, 0.14, 2.38, "white");
  box(u, 94.78, y + 1.16, 0.15, 0.05, 1.04, "stadiumGlass");
  box(u - 0.4, 94.75, y + 0.96, 0.12, 0.12, 0.09, "iron");
  box(u + 0.92, 94.82, y + 1.8, 0.18, 0.2, 0.32, "festoon");
}
for (const u of [-249.29, -247.7]) {
  box(u, 93.56, 0.08, 1.12, 0.84, 0.93, "recPole");
  box(u, 93.56, 1.01, 1.19, 0.88, 0.06, "iron");
}
// Grill and serving shelf beside the gate, outside the through route.
for (const u of [-278.63, -277.24]) box(u, 91.36, 0.02, 0.09, 0.54, 0.99, "iron");
box(-277.94, 91.36, 0.97, 1.89, 0.68, 0.12, "recPole");
box(-277.94, 91.36, 1.08, 1.14, 0.65, 0.41, "recIron");
box(-277.94, 90.99, 1.28, 0.91, 0.095, 0.055, "recApron");
// The side lawn slopes toward the fence. Sample the same center for each
// cabinet and its cap, with a buried footing that meets the downhill edge.
for (const w of [96.9, 99]) {
  const u = -242.42;
  slabs.push(
    { u: [u - 0.75, u + 0.75], w: [w - 0.76, w + 0.76], onGround: true, rise: -0.7, h: 0.82, tone: "towerConcrete" },
    { u: [u - 0.655, u + 0.655], w: [w - 0.67, w + 0.67], onGround: true, rise: 0.12, h: 1.56, tone: "calhounOlive" },
    { u: [u - 0.686, u + 0.686], w: [w - 0.69, w + 0.69], onGround: true, rise: 1.68, h: 0.055, tone: "garlandBronze" },
  );
}

// Adirondack chairs on the patio, clear of the door and sideline (IMG_5846).
for (const u of [-268.22, -266.94]) {
  const w = 94.15;
  for (const side of [-1, 1]) {
    const x = u + side * 0.31;
    box(x, w - 0.24, 0.1, 0.07, 0.08, 0.59, "stripDeck");
    beams.push({ from: [x, w - 0.31, 0.49], to: [x, w + 0.53, 0.14],
      width: 0.07, depth: 0.1, tone: "stripDeck" });
    box(x, w, 0.69, 0.13, 0.76, 0.055, "woodOrange");
  }
  for (let i = 0; i < 6; i++) box(u, w - 0.3 + i * 0.094, 0.547 - i * 0.039, 0.62, 0.087, 0.045, "woodOrange");
  for (let i = -3; i <= 3; i++) {
    const x = u + 0.087 * i;
    beams.push({ from: [x, w + 0.19, 0.32], to: [x, w + 0.54, 1.14 - i * i * 0.01],
      width: 0.078, depth: 0.048, tone: "woodOrange" });
  }
  for (const [z, y] of [[0.24, 0.37], [0.39, 0.71], [0.48, 0.92]] as const)
    box(u, w + z, y, 0.69, 0.055, 0.06, "stripDeck");
}

export const betaGates = [
  { u: -280.2, start: 89.89, end: 91.54, slide: -1 },
  { u: -244.31, start: 90.04, end: 91.82, slide: 1 },
] as const;
const [west, east] = betaGates;
export const yardFence: NonNullable<Massing["fences"]> = [
  { points: [[west.u, 91.82], [west.u, west.end]], height: 1.76, pitch: 0.13, y: 0.08 },
  { points: [[west.u, west.start], [west.u, 83.55], [-269.7, 83.55], [-269.7, 85.15],
    [east.u, 85.15], [east.u, east.start]], height: 1.76, pitch: 0.13, y: 0.08 },
  { points: [[east.u, east.end], [east.u, 95]], height: 1.76, pitch: 0.13, y: 0.08 },
];

// Shared walking surface under the painted court and seating.
slabs.push(
  { u: [-269.7, -244.2], w: [85.15, 95], y0: -0.2, h: 0.3, tone: "recApron", facadeGrade: true },
  { u: [-280.3, -269.7], w: [83.55, 91.8], y0: -0.2, h: 0.3, tone: "recApron", facadeGrade: true },
);
// IMG_5829 looks through the back of the basket toward Beta. Positive w points into play.
const center = -262.4;
const baseline = 85.88;
const rim = 86.98;
const halfWidth = 6.1;
slabs.push({ u: [center - 6.3, center + 6.3], w: [85.68, 93.34], y0: -0.22, h: 0.337, tone: "teal" });
function stripe(a: number, b: number, c: number, d: number, h = 0.13, tone: SlabTone = "white") {
  beams.push({ from: [center + a, b, h], to: [center + c, d, h], width: 0.055, depth: 0.025, tone });
}
for (const w of [baseline, 93.14]) stripe(-halfWidth, w, halfWidth, w);
for (const side of [-1, 1]) {
  stripe(side * halfWidth, baseline, side * halfWidth, 93.14);
  stripe(side * 1.8, baseline, side * 1.8, 91.22);
}
stripe(-1.8, 91.22, 1.8, 91.22);
function arc(w: number, radius: number, sweep: number, h: number, tone: SlabTone) {
  for (let i = 0; i < 36; i++) {
    const a = sweep * (i / 18 - 1), b = sweep * ((i + 1) / 18 - 1);
    stripe(radius * Math.sin(a), w + radius * Math.cos(a),
      radius * Math.sin(b), w + radius * Math.cos(b), h, tone);
  }
}
arc(91.22, 1.8, Math.PI, 0.13, "white");
arc(rim, 5.95, Math.PI / 2, 0.13, "white");
for (const side of [-5.95, 5.95]) stripe(side, baseline, side, rim);
box(center, 85.32, 0.1, 0.16, 0.16, 3.52, "iron");
box(center, 85.98, 3.52, 0.12, 1.34, 0.12, "iron");
box(center, 86.64, 3, 1.8, 0.09, 1.06, "stadiumGlass");
for (const side of [-1, 1]) {
  box(center + side * 0.88, 86.64, 3, 0.055, 0.12, 1.06, "iron");
  box(center + side * 0.3, 86.64, 3.15, 0.045, 0.13, 0.48, "white");
}
for (const y of [3, 4.02]) box(center, 86.64, y, 1.8, 0.12, 0.055, "iron");
for (const y of [3.15, 3.59]) box(center, 86.64, y, 0.64, 0.13, 0.045, "white");
box(center, 86.72, 3.14, 0.16, 0.16, 0.05, "terracotta");
arc(rim, 0.235, Math.PI, 3.17, "terracotta");
for (let i = 0; i < 12; i++) {
  const a = Math.PI * i / 6, x = Math.cos(a), z = Math.sin(a);
  beams.push({ from: [center + 0.23 * x, rim + 0.23 * z, 3.16],
    to: [center + 0.15 * x, rim + 0.15 * z, 2.76], width: 0.015, depth: 0.015, tone: "white" });
}

export const BETA = {
  family: "F7", recipe: "greek-east", levels: 1, floorHeight: 3.4, wall: "brick_divinity_plain", trim: "white_column",
  roof: "gable", parapet: false, parts: [], confidence: "medium", needsPhoto: false,
  massing: {
    grid, baseH: 0.12, slabs, beams, shrubs, featureWindows: windows,
    volumes: [
      { u: [-280.3, -269.7], w: [91.8, 113], eave: 4.04, roof: "gable", ridge: 1.39, ridgeAlong: "w",
        gableTone: "divinityBrick", gableRake: true, rakeTone: "white", roofColor: "slate", floors: 1 },
      { u: [-269.7, -244.2], w: [95, 108.5], eave: 4.03, roof: "hip", ridge: 1.08, ridgeAlong: "u", roofColor: "slate", floors: 1 },
    ],
    doors: [
      { u: -266.47, w: 108.5, axis: "w", width: 2.42, height: 2.42, y: porch },
      { u: -246.52, w: 95, axis: "w", flip: true, width: 1.13, height: 2.37, y: 0.1, paint: "cream" },
      { u: -263.17, w: 95, axis: "w", flip: true, width: 1.13, height: 2.37, y: 0.1, paint: "cream" },
    ],
    signs: [
      { u: -275, w: 113.08, axis: "w", width: 2.84, height: 1.11, y0: 2.97, text: "ΒΘΠ", fg: "#fff3d4", bg: "#854b3c" },
      { u: -266.47, w: 111.96, axis: "w", width: 1.42, height: 0.24, y0: 3.86, text: "2306 A", fg: "#30261e", bg: "#e1d9c7" },
    ],
    stairs: [
      { u: -266.47, w: 110.41, axis: "w", width: 5.29, minW: 5.29, rise: 0.77, risers: 5, tread: 0.34, y0: 0.17, rails: true, bare: true, tone: "recApron" },
    ],
    ramps: [
      { u: [-263.1, -244.2], w: [108.5, 111.6], y: [porch, 0.47], tone: "recApron", foundation: true },
    ],
    walks: [
      { points: [[-266.47, 112.05], [-266.47, 122.4]], width: 4.34, tone: "sidewalk" },
      { points: [[-244.2, 110.2], [-242.9, 110.2], [-242.9, 121]], width: 1.96, tone: "sidewalk" },
      { points: [[-289, 90.71], [-280.44, 90.71]], width: 1.51, tone: "sidewalk" },
      { points: [[-284.2, 90.71], [-284.2, 99.2], [-284.2, 114.65], [-281, 115.6]], width: 1.64, tone: "sidewalk" },
      { points: [[-244.3, 90.92], [-241, 90.92], [-240.2, 96.9], [-240.2, 110.2], [-242.9, 110.2]], width: 1.68, tone: "sidewalk" },
    ],
    fences: yardFence,
    groundPaint: [
      { points: [[-282.13, 91.1], [-280.36, 91.1], [-280.36, 113.3], [-282.13, 113.3]], tone: "mulch", layer: 1, paved: true },
      { points: [[-280.3, 113], [-269.7, 113], [-269.7, 114.77], [-280.3, 114.77]], tone: "mulch", layer: 1 },
    ],
  },
} satisfies Override;

// The open timber shelter has its own footprint and a lower building datum.
const deck = 0.14;
for (const u of [-279.46, -275.57, -271.68]) {
  for (const w of [84.07, 89.57]) {
    box(u, w, deck, 0.23, 0.23, 3.19, "woodOrange", pavilion);
    for (const side of [-1, 1]) {
      if (u + side < -280 || u + side > -271) continue;
      timber.push({ from: [u, w, 3.01], to: [u + side, w, 3.96], width: 0.16, depth: 0.16, tone: "woodOrange" });
    }
    timber.push({ from: [u, w, 3.04], to: [u, w < 87 ? w + 0.95 : w - 0.95, 3.9], width: 0.16, depth: 0.16, tone: "woodOrange" });
  }
  box(u, 86.82, 3.87, 0.26, 6.18, 0.26, "woodOrange", pavilion);
}
for (const u of [-280.06, -271.1]) {
  for (const w of [83.55, 90.09]) timber.push({ from: [u, w, 4.13], to: [u, 86.82, 4.98],
    width: 0.19, depth: 0.21, tone: "woodOrange" });
}
for (const w of [84.07, 89.57]) box(-275.57, w, 3.88, 8.87, 0.22, 0.25, "stripDeck", pavilion);
for (const u of [-277.9, -273.92]) {
  box(u, 86.82, deck + 0.74, 2.66, 0.91, 0.1, "woodOrange", pavilion);
  for (const side of [-1, 1]) {
    box(u, 86.82 + side * 0.82, deck + 0.42, 2.66, 0.36, 0.09, "woodOrange", pavilion);
    for (const x of [-0.86, 0.86]) {
      box(u + x, 86.82 + side * 0.82, deck, 0.11, 0.11, 0.44, "stripDeck", pavilion);
      box(u + x, 86.82 + side * 0.29, deck, 0.11, 0.11, 0.76, "stripDeck", pavilion);
    }
  }
}
pavilion.push({ u: [-280.08, -271.06], w: [83.66, 89.97], y0: 0, h: deck, tone: "recApron", facadeGrade: true });
export const BETA_PAVILION = {
  family: "F10", recipe: "greek-east", levels: 1, floorHeight: 3.4, wall: "concrete", trim: "concrete",
  roof: "gable", parapet: false, parts: [], confidence: "medium", needsPhoto: false,
  massing: {
    grid, baseH: 0, slabs: pavilion, beams: timber, volumes: [],
    ramps: [
      { axis: "w", u: [-279.36, -271.88], w: [89.97, 91.36], y: [deck, 0.08], tone: "recApron", foundation: true },
      { axis: "w", u: [-280.21, -270.96], w: [83.48, 86.82], y: [4.14, 4.99], tone: "stripDeck", canopyThickness: 0.17 },
      { axis: "w", u: [-280.21, -270.96], w: [86.82, 90.16], y: [4.99, 4.14], tone: "stripDeck", canopyThickness: 0.17 },
    ],
    doors: [{ u: -280.2, w: 90.71, y: 0.08, flip: true, width: 1.57, height: 2.18, visual: false }],
  },
} satisfies Override;
