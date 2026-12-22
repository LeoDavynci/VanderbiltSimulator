import type { Massing, Override } from "../buildingSpecs";
import { houseDetails } from "./houseDetails";
const { slabs, beams, windowCuts, doors, box, wall, column, beam } =
  houseDetails();
const front = wall("w", 110.6),
  rear = wall("w", 87.3, true);
const terrace = 2.42,
  court = 0.38;
const fences: NonNullable<Massing["fences"]> = [];
const shrubs: NonNullable<Massing["shrubs"]> = [];
// IMG_6160: seven round columns frame six bays, with glazed doors at each end.
box(-470.2, 113.15, 6.72, 24.12, 5.4, 0.34);
box(-470.2, 115.35, 6.54, 23.7, 0.4, 0.18, "limestone");
for (let i = 0; i < 7; i++) {
  const u = -481 + 3.6 * i;
  column(u, 115.13, terrace, 4.3, 0.77);
  front.panel(u, terrace, 0.07, 4.29, "white");
  if (i === 6) break;
  const x = u + 1.8;
  if (i === 0 || i === 5) front.door(x, terrace, 1.82, true, "bcmGlass");
  else {
    front.window(x, 2.93, 1.72, 1.94, "towerGlassPale");
    for (const s of [-1, 1])
      front.panel(x + s * 0.33, 3, 0.055, 1.82, "white", -0.065, 0.07);
  }
  front.round(x, 5.55, 0.405, "bcmGlass");
  front.panel(u + 0.45, 5.07, 0.13, 0.26, "festoon", 0.13, 0.14);
}
// Painted relief along 25th Avenue, the short east return and the flashing.
for (const s of [-1, 1]) {
  const u = -470.2 + s * 11.8;
  box(u, 99, 6.89, 0.29, 23.7, 0.18, "limestone");
  for (let i = 0; i < 27; i++) {
    const w = 87.8 + i * 0.85;
    box(u + s * 0.05, w, 0, 0.13, 0.18, 6.88);
    for (let j = 0; j < 18; j++)
      box(u + s * 0.12, w, 0.26 + j * 0.37, 0.07, 0.24, 0.095, "white");
  }
}
for (const [u, w] of [
  [-471, 96],
  [-469, 99],
  [-460, 92],
  [-474, 94],
] as const) {
  box(u, w, 7.04, 1.23, 1.42, 0.43, "garlandMetal");
  box(u, w, 7.47, 0.85, 0.85, 0.07, "slate");
}
function parapet(u: number, w: number, a: number, b: number) {
  box(u, w, 1.23, a, b, 1.69);
  box(u, w, 2.92, a + 0.05, b + 0.05, 0.085, "stone");
}
parapet(-479.77, 119.34, 4.46, 0.29);
parapet(-468.3, 119.34, 13.9, 0.29);
for (const u of [-481.88, -458.52]) parapet(u, 117.27, 0.24, 4.37);
box(-482, 115.99, 1.94, 0.5, 1.68, 1.81, "limestone");
for (const u of [-473, -469, -465])
  box(u, 119.5, 2.48, 0.28, 0.13, 0.13, "iron");
for (const u of [-475.6, -473.2, -465.8, -463.4]) {
  for (const s of [-1, 1])
    box(u + s * 0.77, 114.45, terrace, 0.08, 0.49, 0.46, "iron");
  for (let j = 0; j < 5; j++)
    box(u, 114.23, 2.96 + j * 0.083, 1.96, 0.055, 0.054, "iron");
  box(u, 114.45, 2.87, 1.97, 0.49, 0.075, "iron").sit = {
    face: "+w",
    height: 0.45,
  };
}
// IMG_6155 and 6156: court, retaining wall, open gate and basket at the far end.
for (let i = 0; i < 11; i++) {
  const x = -480.2 + i * 2;
  rear.window(x, 4.58, 1.79, 1.79, "towerGlassPale");
  if (i === 5 || i === 6) rear.door(x, court, 1.72);
  else if (i > 1 && i < 9) rear.window(x, 1.17, 1.72, 1.84);
}
for (const points of [
  [
    [-482, 87.3],
    [-482, 85.3],
  ],
  [
    [-482, 83.65],
    [-482, 78.6],
    [-458.4, 78.6],
    [-458.4, 87.3],
  ],
] as [number, number][][])
  fences.push({ points, y: court, height: 1.87, pitch: 0.135, tone: "iron" });
for (const w of [82.84, 86.08]) {
  box(-482, w, 1.04, 0.08, 1.47, 0.62, "iron");
  shrubs.push({ u: -482.9, w, size: [1.55, 1.55, 2.52] });
}
for (let i = 0; i < 8; i++)
  shrubs.push({ u: -481 + i * 2.92, w: 77.94, size: [1.44, 1.05, 1.14] });
box(-470.2, 78.6, -0.6, 23.75, 0.3, 0.98, "stone");
for (const w of [79.42, 86.55])
  box(-470.2, w, court + 0.006, 21.6, 0.07, 0.009);
for (const u of [-481, -470.2, -459.4])
  box(u, 83, court + 0.006, 0.07, 7.19, 0.009);
box(-459.24, 83, court, 0.12, 0.12, 3.66, "iron");
box(-459.63, 83, 3.86, 0.86, 0.1, 0.11, "iron");
box(-460.02, 83, 3.16, 0.09, 1.85, 1.13, "garlandMetal");
box(-460.08, 83, 3.24, 0.05, 1.67, 0.97, "towerGlassPale");
for (let i = 0; i < 16; i++) {
  const rim = (j: number, r: number, y: number): [number, number, number] => [
    -460.39 + r * Math.cos((j * Math.PI) / 8),
    83 + r * Math.sin((j * Math.PI) / 8),
    y,
  ];
  beam(rim(i, 0.24, 3.43), rim(i + 1, 0.24, 3.43), 0.035, "terracotta");
  if (i % 2 === 0)
    beam(rim(i, 0.24, 3.43), rim(i + 1, 0.16, 3.06), 0.018, "white");
}
export const SIGMA_CHI: Override = {
  family: "F7",
  recipe: "greek-north",
  levels: 1,
  floorHeight: 7.04,
  wall: "concrete",
  trim: "white_column",
  roof: "flat",
  parapet: false,
  parts: [],
  confidence: "medium",
  needsPhoto: false,
  massing: {
    grid: 59,
    baseH: 0,
    slabs,
    beams,
    doors,
    windowCuts,
    fences,
    shrubs,
    volumes: [
      {
        u: [-482, -458.4],
        w: [87.3, 110.6],
        eave: 7.04,
        roof: "flat",
        solidWall: "white",
        roofColor: "bronze",
      },
    ],
    pavements: [
      {
        points: [
          [-482, 110.6],
          [-458.4, 110.6],
          [-458.4, 119.44],
          [-482, 119.44],
        ],
        tone: "patio",
        y: terrace,
        foundation: true,
        finish: "jointed",
      },
      {
        points: [
          [-482, 78.6],
          [-458.4, 78.6],
          [-458.4, 87.3],
          [-482, 87.3],
        ],
        tone: "patio",
        y: court,
        foundation: true,
      },
    ],
    stairs: [
      {
        axis: "w",
        u: -476.4,
        w: 119.44,
        width: 2.28,
        minW: 2.28,
        y0: 2.02,
        rise: 0.4,
        risers: 3,
        landing: 0.24,
        tread: 0.36,
        bare: true,
      },
    ],
    walks: [
      { points: [[-476.4, 120.4], [-476.4, 125]], width: 2.3 },
      { points: [[-460, 119.44], [-460, 125]], width: 2.7 },
    ],
    ramps: [
      {
        axis: "u",
        u: [-486, -482],
        w: [83.65, 85.3],
        y: [0.03, court],
        tone: "paving",
        foundation: true,
      },
    ],
  },
};
