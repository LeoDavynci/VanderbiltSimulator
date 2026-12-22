import type { FeatureWindow, Massing, Override, Slab, SlabTone } from "../buildingSpecs";

const slabs: Slab[] = [];
const windows: FeatureWindow[] = [];
const shrubs: NonNullable<Massing["shrubs"]> = [];
function box(u: number, w: number, y: number, du: number, dw: number, h: number, tone: SlabTone) {
  slabs.push({ u: [u - du / 2, u + du / 2], w: [w - dw / 2, w + dw / 2], y0: y, h, tone });
}
function sash(u: number, w: number, y: number, width: number, height: number, axis: "u" | "w", flip: boolean) {
  windows.push({ u, w, y, axis, flip, width, height, columns: width > 1.4 ? 4 : 2,
    trimTone: "white", glassTone: "stadiumGlass", transomFraction: 0.74 });
  for (let i = 1; i < 6; i++) box(u, w, y + height * i / 6, axis === "u" ? 0.12 : width,
    axis === "u" ? width : 0.12, 0.026, "white");
}

// Preserve the lidar roof deck and stepped rear footprint.
box(-268, 40.75, 9, 8, 8.5, 1.1, "slate");
for (const [y, lip, height] of [[3.82, 0.14, 0.14], [6.95, 0.23, 0.19], [7.2, 0.48, 0.13]] as const) {
  box(-268.9, 39.75, y, 21.6 + lip, 20.3 + lip, height, y < 4 ? "blairBuff" : "white");
}
for (const w of [33.4, 46.15]) {
  sash(-279.79, w, 0.56, 1.84, 2.65, "u", true);
  sash(-279.79, w, 4.61, 2.04, 1.94, "u", true);
}
for (const w of [37.68, 41.92]) sash(-279.79, w, 0.61, 0.88, 2.53, "u", true);
for (const w of [36.38, 43.22]) box(-279.83, w, 0.48, 0.28, 0.39, 3.6, "white");

// Open balustrade above the round columns, with a heavier top rail.
box(-281.11, 39.8, 4.19, 2.89, 7.44, 0.19, "white");
box(-282.48, 39.8, 5.19, 0.22, 7.47, 0.13, "white");
for (const w of [36.16, 37.94, 41.66, 43.44]) box(-282.47, w, 4.37, 0.23, 0.23, 0.87, "white");
for (const w of [36.16, 43.44]) box(-281.1, w, 5.19, 2.79, 0.23, 0.13, "white");

// Front terrace, split flight across the falling lawn, and shaded seating at the south end.
slabs.push({ u: [-283.5, -279.7], w: [31.7, 48.2], y0: -0.65, h: 1.13, tone: "patio", facadeGrade: true });
for (const w of [34.02, 45.98]) {
  box(-283.44, w, -0.62, 0.29, 4.54, 1.41, "blairBuff");
  box(-283.44, w, 0.79, 0.37, 4.62, 0.09, "stone");
  for (const d of [-1.65, -0.56, 0.56, 1.65]) shrubs.push({ u: -284.06, w: w + d, size: [0.94, 1.04, 0.91] });
}
for (const w of [31.76, 48.14]) box(-281.57, w, -0.48, 3.8, 0.27, 1.27, "blairBuff");
box(-281.62, 46.02, 2.82, 3.1, 3.78, 0.09, "garlandBronze");
for (const w of [44.26, 47.78]) for (const u of [-283, -280.24]) box(u, w, 0.48, 0.065, 0.065, 2.36, "iron");

// The south side has a paired light and French doors, with no regular upper window row.
for (const w of [29.52, 49.98]) {
  const north = w < 30;
  sash(-261.35, w, 1.12, 1.94, 1.98, "w", north);
  sash(-266.84, w, 4.6, 0.96, 1.91, "w", north);
  for (const u of [-279.5, -264.62, -258.26]) box(u, w, 0.1, 0.1, 0.14, 7, "white");
  for (const u of [-274.53, -271.1]) box(u, w, 0.46, 0.45, 0.28, 2.98, "white");
  sash(-272.82, w, 0.52, 1.79, 2.81, "w", north);
}
slabs.push({ u: [-268.3, -265.4], w: [49.9, 51.42], y0: -0.1, h: 0.84, tone: "patio", facadeGrade: true });

for (const [a, b] of [[-268.3, -265.24], [-263.16, -259.2]] as const) {
  box((a + b) / 2, 51.74, 0.24, b - a, 0.36, 0.85, "blairBuff");
  box((a + b) / 2, 51.74, 1.09, b - a, 0.45, 0.085, "stone");
}

// IMG_5847-48 show a high covered landing and curved path.
box(-254.55, 33.5, 6.87, 1.12, 7.5, 0.22, "white");
for (const w of [30.4, 36.6]) box(-254.38, w, 1.3, 0.32, 0.32, 5.6, "white");
slabs.push({ u: [-258.1, -254.3], w: [30, 37], y0: 0, h: 1.52, tone: "patio", facadeGrade: true });

export const THETA = {
  family: "F9", recipe: "greek-vandy", levels: 2, floorHeight: 3.4, wall: "limestone", trim: "white_column",
  roof: "hip", parapet: false, parts: [], confidence: "medium", needsPhoto: false,
  massing: {
    grid: 58.8, baseH: 0.5, slabs, shrubs, featureWindows: windows,
    volumes: [
      { u: [-279.7, -258.1], w: [29.6, 49.9], eave: 7.3, roof: "hip", ridge: 2.8, ridgeAlong: "u", roofColor: "bronze", facade: "brick_ingram_buff" },
      { u: [-258.1, -254.3], w: [30, 37], y0: 6.71, eave: 7, roof: "flat", roofColor: "membrane", solidWall: "stadiumTan" },
    ],
    porticos: [{ u: -279.7, w: 39.8, flip: true, width: 7.38, depth: 2.8, base: 0.48, eave: 4.29, ridge: 0, columns: 2, cornice: true }],
    patioTables: [{ u: -281.62, w: 46, y: 0.48, tone: "iron", cafe: true }],
    signs: [
      { u: -282.79, w: 39.8, y0: 3.91, width: 6.5, height: 0.37, flip: true, text: "KAPPA ALPHA THETA", fg: "#392d25", bg: "#eee9da" },
      { u: -282.38, w: 39.8, y0: 2.9, width: 2.09, height: 0.93, flip: true, text: "THETA", fg: "#b99235", bg: "#fff5d6" },
    ],
    doors: [
      { u: -279.7, w: 39.8, y: 0.48, width: 1.8, height: 2.71, flip: true },
      { u: -279.7, w: 39.8, y: 4.38, width: 1.4, height: 2.2, flip: true, glazed: true },
      { u: -266.84, w: 49.9, axis: "w", y: 0.74, width: 1.58, height: 2.54, glazed: true, storefront: "ivory" },
      { u: -258.1, w: 33.5, y: 1.52, width: 1.43, height: 2.52, glazed: true },
    ],
    fences: [
      { points: [[-279.7, 36.16], [-282.47, 36.16], [-282.47, 43.44], [-279.7, 43.44]], y: 4.38, height: 0.87, pitch: 0.15, tone: "white" },
      { points: [[-283.45, 36.26], [-283.45, 38.55]], y: 0.48, height: 1.02, pitch: 0.13 },
      { points: [[-283.45, 41.05], [-283.45, 43.74]], y: 0.48, height: 1.02, pitch: 0.13 },
      { points: [[-268.3, 49.9], [-268.3, 51.4], [-265.4, 51.4]], y: 0.74, height: 0.96, pitch: 0.13 },
    ],
    stairs: [
      { u: -283.5, w: 39.8, flip: true, y0: -0.27, rise: 0.75, risers: 5, tread: 0.32, width: 2.5, minW: 2.5, bare: true, rails: true, tone: "stone" },
      { u: -287.1, w: 39.8, flip: true, bare: true, y0: -1.2, rise: 0.93, risers: 6, tread: 0.34, width: 2.23, minW: 2.23, tone: "stone" },
    ],
    ramps: [{ u: [-287.1, -285.1], w: [38.68, 40.92], y: [-0.27, -0.27], foundation: true, tone: "stone" }],
    groundRails: [
      [[-288, 55.98], [-279.4, 53.88], [-270, 52.17], [-265.24, 52.09]],
      [[-263.22, 52.06], [-260.3, 52.03], [-258.16, 52.1]],
      // IMG_5847–48: resume past the curved entry and follow the lawn to the bend.
      [[-255.35, 52.22], [-251.1, 52.4], [-245.5, 52.49], [-239.48, 52.78], [-238, 53.41], [-236.6, 54.12]],
    ],
    groundPaint: [
      { points: [[-279.7, 49.9], [-268.4, 49.9], [-268.4, 52.09], [-279.7, 53.8]], tone: "mulch", layer: 1 },
      { points: [[-263.38, 49.9], [-258, 49.9], [-258, 52], [-263.38, 52]], tone: "mulch", layer: 1 },
    ],
    walks: [
      { points: [[-299, 39.8], [-290.8, 39.8]], width: 2.23, tone: "sidewalk" },
      { points: [[-265.4, 50.65], [-264.2, 50.65], [-264.2, 54]], width: 1.4, tone: "sidewalk" },
      { points: [[-254.32, 33.5], [-251.9, 33.6], [-250.3, 35.3], [-249.8, 38.2], [-250.5, 43], [-253, 47], [-256, 50], [-257, 54]], width: 2.1, tone: "sidewalk" },
    ],
  },
} satisfies Override;
