import type { Massing, Override, Volume } from "../buildingSpecs";
import { houseDetails } from "./houseDetails";

const { box, beam, wall, slabs, doors, windowCuts, beams } = houseDetails();
const brick = "brick_student_center",
  floor = 0.97,
  court = 1.09;
// The entry glazing stays on the old wall line. The two shuttered bays
// project into the portico and turn back toward the glass on a quarter circle.
const entryU = -482.5,
  bayU = -483.97,
  returnW = 24.48,
  radius = entryU - bayU;
const entry = wall("u", entryU, true),
  front = wall("u", bayU, true),
  north = wall("w", 20.4, true),
  south = wall("w", 32.9),
  back = wall("u", -461.7);
const volumes: Volume[] = [
  {
    u: [-482.5, -461.7],
    w: [20.4, 32.9],
    eave: 7.24,
    roof: "gable",
    ridge: 2.46,
    ridgeAlong: "u",
    roofColor: "garlandSlate",
    plainRoof: true,
    roofSoffit: true,
    facade: brick,
    bands: [],
  },
  {
    u: [bayU, entryU],
    w: [returnW, 32.9],
    outline: [
      ...Array.from({ length: 13 }, (_, i): [number, number] => {
        const angle = (i * Math.PI) / 24;
        return [
          entryU - radius * Math.sin(angle),
          returnW + radius * (1 - Math.cos(angle)),
        ];
      }),
      [bayU, 32.9],
      [entryU, 32.9],
    ],
    eave: 7.24,
    roof: "flat",
    roofColor: "slate",
    facade: brick,
    bands: [],
  },
  {
    u: [-478.8, -471.5],
    w: [13.9, 20.4],
    outline: [
      [-478.8, 14.75],
      [-477, 14.12],
      [-475.16, 13.9],
      [-473.3, 14.1],
      [-471.5, 14.75],
      [-471.5, 20.4],
      [-478.8, 20.4],
    ],
    eave: 5.08,
    roof: "flat",
    roofColor: "gravel",
    facade: brick,
    bands: [],
  },
  {
    u: [-479, -471.5],
    w: [32.9, 37.65],
    eave: 4.82,
    roof: "flat",
    roofColor: "gravel",
    facade: brick,
    bands: [],
  },
];
function pier(
  u: number,
  w: number,
  y: number,
  a: number,
  b: number,
  h: number,
) {
  box(u, w, y, a, b, h, "brick").facade = brick;
}
function light(face: typeof front, x: number, y: number) {
  face.panel(x, y, 0.24, 0.12, "festoon", 0.12, 0.18);
  face.panel(x, y + 0.12, 0.3, 0.085, "garlandMetal", 0.12, 0.22);
}
function sash(
  face: typeof front,
  x: number,
  y: number,
  width: number,
  h: number,
  shutters = false,
  panes = false,
) {
  face.window(x, y, width, h, panes ? "towerGlassPale" : "bcmGlass");
  face.panel(x, y + 0.075, 0.038, h - 0.15, "white", -0.052, 0.044);
  if (panes) {
    for (let i = 1; i < 8; i++)
      face.panel(
        x,
        y + (i * h) / 8,
        width - 0.14,
        i === 4 ? 0.064 : 0.019,
        "white",
        -0.05,
        0.035,
      );
    for (const s of [-1, 1])
      face.panel(
        x + s * width * 0.21,
        y + 0.09,
        0.022,
        h - 0.18,
        "white",
        -0.05,
        0.035,
      );
  }
  if (shutters)
    for (const s of [-1, 1]) {
      const shutter = width < 1 ? 0.26 : 0.53;
      const c = x + s * (width / 2 + shutter / 2 + 0.02);
      const bottom = panes ? floor : y;
      face.panel(c, bottom, shutter, y + h - bottom, "iron", 0.059, 0.11);
      for (const t of [0.24, 0.74])
        face.panel(
          c,
          bottom + (t - 0.205) * (y + h - bottom),
          shutter - 0.095,
          (y + h - bottom) * 0.41,
          "deck",
          0.124,
          0.026,
        );
    }
  if (shutters && panes) face.panel(x, floor, width, y - floor - 0.02, "white");
}
// Keep the full ramp opening between the projecting bay and the column bases.
const porchDepth = 4.15;
const porchEdge = entryU - porchDepth;
const postU = porchEdge + 0.26;
const rampU = (postU + 0.255 + bayU) / 2;
// The three branches meet at the edges of a clear, level turning space.
const halfRamp = 0.9, gateW = 38.96, landingY = 0.39;
const nearW = gateW - halfRamp, farW = gateW + halfRamp;
const streetU = rampU - halfRamp, gateU = rampU + halfRamp;
const stairU = porchEdge - 0.01;
const stairLanding = 0.24, stairTread = 0.35, stairRisers = 7;
const stairFoot = stairU - stairLanding - (stairRisers - 1) * stairTread;
// IMG_6104: four square posts and offset stairs. Use just the pediment from the portico kit.
for (const w of [20.65, 24.65, 28.65, 32.65]) {
  box(postU, w, floor, 0.34, 0.34, 5.71);
  box(postU, w, floor, 0.51, 0.51, 0.125);
  box(postU, w, 6.47, 0.49, 0.49, 0.14);
}
for (const x of [27.12, 30.61]) {
  sash(front, x, 1.78, 1.23, 1.99, true, true);
  sash(front, x, 4.86, 1.25, 1.47, true);
}
front.round(27.12, 6.83, 0.38, "iron");
for (let j = -2; j <= 2; j++)
  front.panel(27.12, 6.83 + j * 0.122, 0.68, 0.034, "slate", 0.145, 0.055);
// IMG_6103–6105: tall divided glazing between the outside pier and curved return.
pier(-483.17, 20.54, 0, 1.35, 0.28, 7.23);
entry.door(22.73, floor, 1.24, false);
entry.panel(22.73, 1.09, 1.04, 0.69, "garlandPane", 0.137, 0.03);
for (const s of [-1, 1]) {
  const w = 22.73 + s * 1.16;
  sash(entry, w, 1.02, 1, 2.35);
  entry.panel(w, 2.12, 0.95, 0.07, "white", -0.04, 0.06);
}
entry.window(22.73, 3.42, 3.34, 3.75, "garlandPane");
for (const dx of [-0.835, 0, 0.835])
  entry.panel(22.73 + dx, 3.48, 0.068, 3.61, "white", -0.046, 0.073);
for (const y of [4.33, 5.25, 6.17])
  entry.panel(22.73, y, 3.21, 0.08, "white", -0.05, 0.055);
// Only the fascia drops to the capitals. Set the soffit back above the vent.
box(porchEdge + 0.19, 26.65, 6.6, 0.38, 12.5, 0.64);
for (const w of [20.54, 32.76]) box(postU + (entryU - postU) / 2, w, 6.6, entryU - postU, 0.28, 0.64);
for (const w of [22.44, 30.83])
  box(porchEdge + 0.73, w, 7.14, 0.21, 0.21, 0.065, "festoon");
pier(porchEdge + 0.035, 28.76, -0.48, 0.17, 8.32, 1.44);
box(porchEdge - 0.035, 28.76, 0.935, 0.11, 8.32, 0.06, "terracotta");
for (const w of [20.43, 32.87]) pier(entryU - porchDepth / 2, w, -0.35, porchDepth, 0.14, 1.31);
for (const w of [20.4, 32.9]) {
  box(-472.84, w, 7.05, 22.46, 0.37, 0.18);
  for (const u of [-483.79, -461.93])
    box(u, w + (w < 25 ? -0.08 : 0.08), 0.12, 0.105, 0.12, 6.96);
}
pier(-462.36, 26.7, 7.01, 0.81, 1.23, 3.06);
box(-462.36, 26.7, 10.07, 0.94, 1.34, 0.1, "stone");
// Eight straight edges, with a dark inset centre on the bowed masonry wall.
const cx = -475.16;
for (let i = 0; i < 8; i++) {
  const point = (n: number): [number, number, number] => [
    cx + 0.68 * Math.cos(((n + 0.5) * Math.PI) / 4),
    13.76,
    2.93 + 0.68 * Math.sin(((n + 0.5) * Math.PI) / 4),
  ];
  beam(point(i), point(i + 1), 0.17, "white", 0.095);
}
for (let j = -10; j <= 10; j++) {
  const z = j * 0.056;
  box(
    cx,
    13.836,
    2.9 + z,
    2 * Math.min(0.6, 0.84 - Math.abs(z)),
    0.14,
    0.059,
    "garlandPane",
  );
}
light(wall("w", 13.9, true), cx, 3.77);
sash(wall("u", -478.8, true), 17.5, 1.52, 1.28, 2.12, true, true);
for (const x of [-469.64, -467.05, -464.46]) sash(north, x, 5, 1.41, 1.92);
north.door(-470.06, 1.04, 1.23, false);
for (const x of [-467.58, -466.46, -465.34, -464.22]) {
  sash(north, x, 1.17, 0.94, 2.15);
  for (let j = 1; j < 4; j++)
    north.panel(x, 1.17 + j * 0.53, 0.83, 0.045, "white", -0.04, 0.056);
}
pier(-465.03, 16.35, 0.1, 6.66, 0.34, 1.13);
box(-465.03, 16.35, 1.23, 6.73, 0.42, 0.075, "stone");
for (const x of [-478.46, -476.21, -473.96, -471.71, -469.46, -467.21, -464.96])
  sash(south, x, 5, 1.39, 1.92);
south.door(-466.38, court, 2.06);
for (const x of [-469.48, -463.66]) sash(south, x, 1.34, 1.62, 2);
for (const x of [-470.72, -467.9, -462.44]) light(south, x, 4.23);
for (const w of [22.5, 25.36, 28.1, 30.96]) sash(back, w, 5, 1.38, 1.89);
for (const w of [22.5, 25.36, 30.96]) sash(back, w, 1.94, 1.38, 1.74);
const wing = wall("u", -479, true),
  service = wall("w", 37.65);
for (const w of [33.78, 35.24, 36.7]) sash(wing, w, 1.59, 0.83, 1.95, true);
service.door(-476.63, court, 1, false);
sash(service, -478.15, 1.7, 0.61, 1.62);
light(service, -476.63, 3.55);
box(-478.94, 37.69, 0.42, 0.13, 0.12, 4.32);
box(-475.25, 37.65, 4.73, 7.64, 0.22, 0.11, "stone");
box(-479, 35.27, 4.73, 0.22, 4.82, 0.11, "stone");
// South court. Keep the west ramp gate open and enclose the lawn side.
const fences: NonNullable<Massing["fences"]> = [];
function rail(points: [number, number][]) {
  fences.push({ points, y: court, height: 1.89, pitch: 0.137, tone: "iron" });
}
rail([
  [-479, 37.65],
  [-479, 38.18],
]);
rail([
  [-479, 39.74],
  [-479, 49.18],
  [-466.12, 49.18],
  [-461.74, 49.18],
  [-461.74, 32.9],
]);
for (const [u, w] of [
  [-479, 49.18],
  [-479, 44.35],
  [-474.52, 49.18],
  [-470.39, 49.18],
  [-466.12, 49.18],
  [-461.74, 49.18],
] as const) {
  box(u, w, 0.32, 0.67, 0.67, 1.06, "limestone");
  pier(u, w, 1.38, 0.6, 0.6, 1.97);
  box(u, w, 3.35, 0.7, 0.7, 0.12, "stone");
}
// Backboard and basket on the east end, visible beyond the west gate in IMG_6101.
box(-462.56, 42.74, court, 0.13, 0.13, 3.7, "iron");
box(-462.96, 42.74, 4.47, 0.91, 0.1, 0.12, "iron");
box(-463.38, 42.74, 3.9, 0.1, 1.81, 1.09, "white");
box(-463.44, 42.74, 3.97, 0.04, 1.66, 0.95, "slate");
for (const s of [-1, 1]) {
  box(-463.47, 42.74 + s * 0.29, 4.14, 0.04, 0.04, 0.43);
  box(-463.47, 42.74, 4.34 + s * 0.21, 0.04, 0.61, 0.04);
}
const rim = (j: number, r: number, y: number): [number, number, number] => [
  -463.76 + r * Math.cos((j * Math.PI) / 8),
  42.74 + r * Math.sin((j * Math.PI) / 8),
  y,
];
for (let j = 0; j < 16; j++) {
  beam(rim(j, 0.24, 4.14), rim(j + 1, 0.24, 4.14), 0.034, "terracotta");
  if (j % 2 === 0)
    beam(rim(j, 0.24, 4.14), rim(j + 1, 0.15, 3.79), 0.017, "white");
}
const shrubs: NonNullable<Massing["shrubs"]> = [];
for (let i = 0; i < 12; i++)
  shrubs.push({ u: -478.6 + i * 1.12, w: 50.04, size: [1.24, 1.71, 1.21] });
for (const w of [40.74, 42, 43.4, 45, 46.3, 47.7])
  shrubs.push({ u: -479.77, w, size: [1.28, 1.85, 1.36] });
for (const w of [15.04, 16.2, 17.4, 18.6, 19.8])
  shrubs.push({ u: -479.56, w, size: [1.4, 1.66, 1.34] });
// North terrace, IMG_6108. Keep the door and its approach open.
pier(-461.84, 18.42, -0.05, 0.28, 3.84, 1.28);
box(-461.84, 18.42, 1.23, 0.36, 3.92, 0.075, "stone");
light(north, -469.17, 3.37);
for (let i = 0; i < 7; i++)
  shrubs.push({
    u: -467.96 + i * 0.93,
    w: 15.74,
    size: [1.04, 0.59 + 0.13 * (i % 3), 0.92],
  });
for (const w of [17, 18.18, 19.36])
  shrubs.push({ u: -461.19, w, size: [1.15, 0.89, 1.32] });
for (const u of [-470.93, -469.17]) {
  beam([u, 16.35, 1.96], [u, 6.4, 0.63], 0.045);
  for (let j = 0; j <= 5; j++)
    box(u, 16.35 - j * 1.99, 1.04 - j * 0.266, 0.05, 0.05, 0.94, "iron");
}
export const PHI_DELTA_THETA: Override = {
  family: "F7",
  recipe: "greek-west",
  levels: 2,
  floorHeight: 3.62,
  wall: brick,
  trim: "white_column",
  roof: "gable",
  parapet: false,
  parts: [],
  confidence: "medium",
  needsPhoto: false,
  massing: {
    grid: 58.5,
    baseH: 0,
    volumes,
    slabs,
    beams,
    windowCuts,
    doors,
    fences,
    shrubs,
    patioTables: [{ u: -465.1, w: 18.35, y: 1.04, tone: "iron", cafe: true }],
    porticos: [
      {
        u: -482.5,
        w: 26.65,
        axis: "u",
        flip: true,
        width: 12.5,
        depth: porchDepth,
        base: floor,
        eave: 7.24,
        ridge: 2.46,
        columns: 0,
        roofColor: "slate",
        soffitThickness: 0.07,
        gableTone: "white",
      },
    ],
    signs: [
      {
        u: porchEdge - 0.15,
        w: 26.65,
        axis: "u",
        flip: true,
        y0: 7.54,
        width: 3.65,
        height: 1.41,
        text: "ΦΔΘ",
        bg: "transparent",
        fg: "#22242c",
      },
      {
        u: postU - 0.2,
        w: 24.65,
        axis: "u",
        flip: true,
        y0: 2.2,
        width: 0.25,
        height: 1.02,
        text: "200A",
        layout: "stacked",
        bg: "transparent",
        fg: "#22242c",
      },
    ],
    pavements: [
      {
        points: [[streetU, nearW], [gateU, nearW], [gateU, farW], [streetU, farW]],
        y: landingY,
        tone: "paving",
        foundation: true,
      },
      {
        points: [
          [-468.32, 16.16],
          [-468.32, 15.1],
          [-460.55, 15.1],
          [-460.55, 20.4],
          [-461.68, 20.4],
          [-461.68, 16.16],
        ],
        tone: "mulch",
      },
      {
        points: [
          [porchEdge, 20.4],
          [-482.5, 20.4],
          [-482.5, 32.9],
          [porchEdge, 32.9],
        ],
        y: floor,
        tone: "patio",
        finish: "runningBond",
        foundation: true,
      },
      {
        points: [
          [-471.5, 16.35],
          [-461.7, 16.35],
          [-461.7, 20.4],
          [-471.5, 20.4],
        ],
        tone: "patio",
        y: 1.04,
        finish: "jointed",
        foundation: true,
      },
      {
        points: [
          [-479, 37.65],
          [-471.5, 37.65],
          [-471.5, 32.9],
          [-461.7, 32.9],
          [-461.7, 49.23],
          [-479, 49.23],
        ],
        tone: "patio",
        y: court,
        foundation: true,
      },
    ],
    stairs: [
      {
        axis: "u",
        flip: true,
        u: stairU,
        w: 22.61,
        width: 3.98,
        minW: 3.98,
        y0: -0.32,
        rise: 1.29,
        risers: stairRisers,
        landing: stairLanding,
        tread: stairTread,
        rails: true,
        bare: true,
        tone: "terracotta",
      },
    ],
    ramps: [
      {
        axis: "u",
        u: [-490.86, stairFoot],
        w: [20.62, 24.6],
        y: [-0.47, -0.32],
        tone: "paving",
        foundation: true,
      },
      {
        axis: "w",
        u: [-470.98, -469.12],
        w: [6.4, 16.35],
        y: [-0.29, 1.04],
        tone: "paving",
        foundation: true,
      },
      {
        axis: "w",
        u: [streetU, gateU],
        w: [32.9, nearW],
        y: [floor, landingY],
        rails: true,
        foundation: true,
        tone: "paving",
      },
      {
        axis: "u",
        u: [gateU, -479],
        w: [38.18, 39.74],
        y: [landingY, court],
        rails: true,
        foundation: true,
        tone: "paving",
      },
    ],
    walks: [
      {
        points: [
          [rampU, farW - 0.12],
          [rampU, 40.9],
          [rampU + 0.16, 41.66],
          [-482.62, 46.18],
          [-482.46, 46.93],
          [-482.62, 47.68],
          [-484.9, 52.24],
          [-490.89, 55.69],
        ],
        width: 2 * halfRamp,
        tone: "sidewalk",
      },
    ],
  },
};
