import type { Massing, Override, SlabTone, Volume } from "../buildingSpecs";

const slabs: NonNullable<Massing["slabs"]> = [],
  signs: NonNullable<Massing["signs"]> = [];
const doors: NonNullable<Massing["doors"]> = [],
  fences: NonNullable<Massing["fences"]> = [];
const shrubs: NonNullable<Massing["shrubs"]> = [];
const volumes: Volume[] = [];
function box(
  u: number,
  w: number,
  y: number,
  a: number,
  b: number,
  h: number,
  tone: SlabTone,
  facade?: string,
) {
  slabs.push({
    u: [u - a / 2, u + a / 2],
    w: [w - b / 2, w + b / 2],
    y0: y,
    h,
    tone,
    facade,
    ...(tone === "patio" ? { facadeGrade: true } : {}),
  });
}
// Survey grid runs ENE. The entrance faces +u, the court +w.
const brick = "brick_student_center";
const beams: NonNullable<Massing["beams"]> = [];
function wing(
  u: Volume["u"],
  w: Volume["w"],
  eave: number,
  ridge = 0,
  gable = false,
) {
  volumes.push({
    u,
    w,
    eave,
    roof: gable ? "gable" : ridge ? "hip" : "flat",

    ridge,
    ridgeAlong: "u",
    roofColor: "slate",
    bands: [],
    facade: brick,
    ...(gable
      ? { rakeTone: "limestone" as const, gableTrim: 0.11, roofSoffit: true }
      : ridge
        ? { roofSoffit: true, seamedHip: true, fineSeams: true }
        : { plainRoof: true }),
  });
}
wing([-346.5, -326], [64.3, 73.8], 6.8, 1.05, true);
wing([-326, -319.4], [62.8, 73.6], 6.05);
wing([-332.7, -326], [62.5, 64.3], 4);
wing([-340.4, -325.95], [73.8, 77.7], 4.55, 0.83);
wing([-345.85, -340.4], [73.8, 77.64], 7.03);
function panes(
  u: number,
  w: number,
  axis: "u" | "w",
  flip: boolean,
  y: number,
  width: number,
  height: number,
  cols: number,
  rows: number,
  entry = false,
) {
  const s = flip ? -1 : 1;
  function piece(
    x: number,
    out: number,
    bottom: number,
    a: number,
    d: number,
    h: number,
    tone: SlabTone,
  ) {
    if (axis === "u") box(u + s * out, w + x, bottom, d, a, h, tone);
    else box(u + x, w + s * out, bottom, a, d, h, tone);
  }
  piece(0, 0.025, y, width, 0.06, height, "towerGlass");
  const frame = entry ? "white" : "limestone";
  const front = axis === "u" && !flip && u === -319.4;
  if (front && entry) {
    // AEPi-001: two divided lights in each leaf, inside a continuous stone surround.
    for (const side of [-1, 1]) {
      piece(
        side * (width / 2 + 0.055),
        0.068,
        y,
        0.12,
        0.135,
        3.06,
        "limestone",
      );
      piece(side * (width / 2 - 0.066), 0.102, y, 0.13, 0.065, height, "white");
      piece(side * 0.49, 0.112, y + 0.99, 0.78, 0.056, 0.035, "white");
    }
    piece(0, 0.11, y, 0.21, 0.065, height, "white");
    piece(0, 0.1, y + height - 0.09, width, 0.09, 0.15, "white");
    piece(0, 0.075, y + 3.04, width + 0.25, 0.15, 0.13, "limestone");
    piece(0, 0.09, y + 3.03, 0.18, 0.17, 0.22, "limestone");
  }
  for (let i = 0; i <= cols; i++)
    piece((i / cols - 0.5) * width, 0.08, y, 0.061, 0.09, height, frame);
  for (let i = 0; i <= rows; i++)
    piece(
      0,
      0.085,
      y + (i * height) / rows - 0.035,
      width + 0.08,
      0.11,
      0.07,
      frame,
    );
  if (entry) {
    doors.push({ u, w, y, width, height, axis, flip, visual: false });
    piece(0, 0.09, y, width, 0.11, 0.21, "white");
    for (const side of cols === 1 ? [1] : [-1, 1])
      piece(
        cols === 1 ? width * 0.38 : side * 0.065,
        0.17,
        y + 0.85,
        0.036,
        0.055,
        0.32,
        "iron",
      );
  }
}
// Stepped parapet and deep stone return around the central pair.
box(-322.7, 68.2, 6.05, 6.78, 10.97, 0.13, "limestone");
box(-319.08, 68.25, 4.92, 0.68, 3.72, 1.93, "brick", brick);
box(-319.08, 68.25, 6.85, 0.83, 3.88, 0.14, "limestone");
for (const s of [-1, 1]) {
  box(-319.08, 68.25 + s * 1.54, 1.72, 0.68, 0.64, 3.2, "brick", brick);
  box(-319.08, 68.25 + s * 1.22, 1.72, 0.73, 0.095, 3.2, "limestone");
  box(-319.26, 68.25 + s * 4.96, 4.04, 0.25, 0.28, 0.34, "iron");
  box(-319.1, 68.25 + s * 4.96, 4.21, 0.27, 0.32, 0.16, "white");
  box(-318.64, 68.25 + s * 1.55, 4.52, 0.21, 0.16, 0.17, "white");
}
box(-319.04, 68.25, 4.85, 0.8, 2.63, 0.15, "limestone");
box(-319.28, 68.2, 5.93, 0.3, 10.91, 0.075, "stone");
for (const side of [-1, 1]) {
  box(-319.1, 68.25 + side * 4.96, 4.16, 0.27, 0.29, 0.14, "festoon");
  box(-318.69, 68.25 + side * 1.55, 4.24, 0.16, 0.17, 0.15, "limestone");
  box(-318.68, 68.25 + side * 1.55, 3.05, 0.09, 0.17, 0.24, "iron");
  box(-319.08, 68.25 + side * 1.91, 6.86, 0.85, 0.13, 0.12, "stone");
  beams.push({
    from: [-318.72, 68.25, 7.1],
    to: [-318.72, 68.25 + side * 1.9, 6.83],
    width: 0.055,
    depth: 0.055,
    tone: "stone",
  });
}
for (const w of [64.88, 68.25, 71.63]) {
  panes(-319.4, w, "u", false, 1.75, 1.96, 2.15, 2, 1, true);
  panes(-319.4, w, "u", false, 3.93, 1.96, 0.84, 4, 2);
}
signs.push({
  axis: "u",
  u: -318.71,
  w: 68.25,
  y0: 5.12,
  width: 1.61,
  height: 1.61,
  text: "ΑΕΠ",
  motif: "medallion",
  bg: "transparent",
  fg: "#715942",
});
signs.push({
  axis: "u",
  u: -318.7,
  w: 69.78,
  y0: 3.7,
  width: 0.46,
  height: 0.51,
  text: "✡",
  bg: "transparent",
  fg: "#fff9ec",
});
box(-317.83, 68.22, 0.5, 3.38, 10.92, 1.12, "brick", brick);
box(-317.83, 68.22, 1.62, 3.4, 11, 0.13, "patio");
for (const w of [70.43, 72.31])
  box(-317.47, w, 1.75, 0.5, 0.13, 0.48, "woodOrange");
box(-317.47, 71.37, 2.23, 0.54, 2.26, 0.09, "woodOrange");
for (let i = 0; i < 4; i++)
  box(-317.72, 71.37, 2.33 + i * 0.13, 0.08, 2.26, 0.11, "woodOrange");
for (let i = 0; i < 5; i++)
  shrubs.push({ u: -315.28, w: 63.15 + i * 0.78, size: [2.08, 1.9, 1.6] });
// Low wall and walk continue from the terrace past the service entry in IMG_6023.
box(-320.28, 73.78, 0.64, 8.26, 0.22, 1.02, "brick", brick);
box(-320.28, 73.78, 1.66, 8.29, 0.29, 0.09, "limestone");
box(-322.04, 73.69, 3.89, 2.04, 0.19, 0.13, "limestone");
box(-322.04, 73.68, 2, 2.04, 0.18, 0.1, "limestone");
// A short section of exposed metal railing above the low wall.
box(-321.75, 73.78, 2.03, 4.58, 0.055, 0.055, "iron");
for (const u of [-324, -322.5, -321, -319.5])
  box(u, 73.78, 1.75, 0.05, 0.05, 0.28, "iron");
// South service wing and steel-framed stairwell, IMG_6023 and IMG_6038.
panes(-322, 73.6, "w", false, 2.09, 1.72, 1.78, 3, 1);
panes(-325.95, 75.59, "u", false, 1.2, 1.12, 2.21, 1, 1, true);
for (const side of [-1, 1])
  box(-325.91, 75.59 + side * 0.96, 1.2, 0.1, 0.76, 2.21, "garlandMetal");
panes(-325.95, 75.59, "u", false, 3.45, 2.7, 0.52, 3, 1);
box(-325.84, 75.59, 4.07, 0.15, 0.28, 0.24, "festoon");
for (const u of [-337.4, -333, -328.6])
  panes(u, 77.7, "w", false, 1.69, 2.25, 1.97, 3, 2);
for (const u of [-343, -338, -334, -330])
  panes(u, 73.8, "w", false, 5.45, 1.66, 1.04, 2, 1);
box(-343.12, 75.74, 6.46, 5.64, 4.05, 0.69, "limestone");
box(-343.12, 75.74, 7.15, 5.78, 4.17, 0.1, "white");
panes(-343.12, 77.64, "w", false, 3.77, 5.11, 2.63, 7, 3);
// Continuous corner framing and the stair stringer visible through the glass.
box(-345.79, 77.59, 4.55, 0.2, 0.23, 1.91, "limestone");
box(-343.12, 75.74, 7.04, 5.73, 4.13, 0.052, "stone");
for (const side of [-1, 1]) {
  box(-343.12 + side * 2.62, 77.69, 1.15, 0.18, 0.23, 5.31, "brick", brick);
  box(-343.12 + side * 1.77, 77.75, 2.12, 1.49, 0.06, 0.055, "limestone");
}
beams.push({
  from: [-345.6, 77.705, 3.86],
  to: [-341.55, 77.705, 5.61],
  width: 0.09,
  depth: 0.04,
  tone: "garlandMetal",
});
panes(-345.85, 76.62, "u", true, 4.59, 1.93, 1.81, 3, 3);
box(-343.12, 77.72, 3.28, 5.24, 0.18, 0.47, "limestone");
panes(-343.12, 77.64, "w", false, 1.15, 1.93, 2.12, 2, 1, true);
for (const s of [-1, 1])
  panes(-343.12 + s * 1.77, 77.64, "w", false, 1.15, 1.48, 2.12, 2, 2);
// Western landing, return windows and mechanical equipment.
doors.push({
  axis: "u",
  flip: true,
  u: -346.5,
  w: 68.81,
  y: 1.24,
  width: 1,
  height: 2.08,
  visual: false,
});
box(-346.54, 68.81, 1.24, 0.12, 1.05, 2.14, "limestone");
box(-346.62, 68.81, 1.24, 0.055, 0.91, 2.07, "white");
box(-346.68, 68.47, 2.18, 0.09, 0.17, 0.045, "iron");
box(-346.55, 69, 3.48, 0.09, 0.76, 0.5, "limestone");
box(-346.6, 66.61, 3.85, 0.21, 0.32, 0.33, "stone");
panes(-346.5, 69.2, "u", true, 4.67, 2.07, 1.36, 3, 1);
for (let i = 0; i < 6; i++)
  box(-346.61, 69, 3.54 + 0.065 * i, 0.12, 0.64, 0.04, "slate");
box(-347.17, 68.83, 0.03, 1.36, 2.1, 1.21, "patio");
fences.push({
  points: [
    [-346.52, 69.84],
    [-347.83, 69.84],
    [-347.83, 67.8],
  ],
  y: 1.24,
  height: 0.96,
  pitch: 0.13,
  tone: "iron",
});
for (const u of [-343.76, -339.75, -335.4, -331.55, -328.12]) {
  panes(u, 64.3, "w", true, 4.7, 1.51, 1.29, 3, 1);
  panes(u, u < -332.7 ? 64.3 : 62.5, "w", true, 1.41, 1.83, 1.55, 3, 1);
}
for (const u of [-345.6, -344.2]) {
  box(u, 63.56, 0.08, 1.28, 1.14, 1.16, "garlandMetal");
  box(u, 63.56, 1.24, 1.36, 1.21, 0.08, "slate");
  for (let j = 0; j < 8; j++)
    box(u, 62.96, 0.23 + j * 0.11, 1.09, 0.07, 0.046, "iron");
}
// West landing, short path to the sidewalk and screened condenser pad.
for (let i = 0; i < 18; i++)
  box(-346.16 + i * 0.152, 62.83, 0.07, 0.135, 0.09, 1.23, "deck");
box(-344.87, 62.83, 1.3, 2.77, 0.15, 0.07, "woodOrange");
for (const u of [-346.22, -343.52])
  box(u, 63.55, 0.05, 0.095, 1.51, 1.27, "deck");
box(-350, 62, -0.3, 0.29, 0.29, 3.1, "signBlue");
box(-350, 62, 2.8, 0.18, 0.18, 0.19, "signBlue");
box(-350, 62, 2.98, 0.075, 0.075, 0.62, "signBlue");
box(-350, 61.75, 3.59, 0.08, 0.58, 0.074, "signBlue");
box(-350, 61.52, 3.66, 0.14, 0.14, 0.21, "sky");
signs.push({
  axis: "u",
  flip: true,
  u: -350.156,
  w: 62,
  y0: 1.4,
  width: 0.19,
  height: 1.09,
  text: "EMERGENCY",
  layout: "stacked",
  bg: "transparent",
  fg: "#ffffff",
});
box(-350, 61.84, 1.12, 0.21, 0.05, 0.32, "iron");
// Raised playing surface with an open gate aligned to the west walk.
const courtY = 1.15;
const wallTop = 2.48;
const wallW = 84.19;
const wallFace = wallW - 0.12;
const west = -345.9,
  east = -327.3;
box(-336.6, 80.93, 0.63, 18.64, 6.44, courtY - 0.63, "patio");
box(-336.6, wallW, 0.7, 19, 0.24, 1.69, "brick", brick);
box(-336.6, wallW, 2.39, 19.06, 0.31, wallTop - 2.39, "limestone");

// Each run sits on one level. The raised panel starts on the coping,
// while both end panels meet the inner brick face at court grade.
const iron = { height: 1.84, pitch: 0.135, tone: "iron" } as const;
fences.push(
  {
    ...iron,
    points: [
      [west, 81.6],
      [west, 77.69],
    ],
    y: courtY,
  },
  {
    ...iron,
    points: [
      [west, 83.08],
      [west, wallFace],
    ],
    y: courtY,
  },
  {
    ...iron,
    points: [
      [west, wallW],
      [east, wallW],
    ],
    y: wallTop,
  },
  {
    ...iron,
    points: [
      [east, wallFace],
      [east, 77.71],
    ],
    y: courtY,
  },
);
// IMG_6039: the open leaf folds outward along the walk. Keep the gate clear.
fences.push({
  ...iron,
  points: [
    [west, 81.6],
    [-347.24, 81.46],
  ],
  y: courtY,
});
box(-347.12, 81.47, 1.87, 0.16, 0.14, 0.29, "iron");
for (const w of [81.6, 83.08]) box(west, w, courtY, 0.105, 0.105, 2.05, "iron");
const panelWidth = (east - west) / 5;
for (let i = 0; i < 5; i++) {
  const u = west + (i + 0.5) * panelWidth;
  box(
    u,
    wallW - 0.08,
    wallTop + 0.11,
    panelWidth - 0.03,
    0.038,
    1.32,
    "garlandBronze",
  );
  box(u, wallW - 0.1, wallTop + 1.43, panelWidth, 0.048, 0.038, "iron");
}
shrubs.push({ u: -346.6, w: 83.87, size: [1.53, 2.48, 1.46] });
for (let i = 0; i < 5; i++)
  shrubs.push({ u: -346.58, w: 77.88 + i * 0.71, size: [1.32, 1.93, 1.31] });
// The hoop itself is the shared playable one, placed in shared/basketballHoops.ts.
// Coping, gutters and downspouts follow the roof breaks.
box(-346.51, 69.05, 6.68, 0.22, 9.71, 0.16, "limestone");
box(-336.25, 64.25, 6.68, 20.61, 0.19, 0.16, "limestone");
box(-333.17, 77.76, 4.44, 14.62, 0.23, 0.15, "limestone");
box(-325.94, 75.75, 4.43, 0.18, 4.07, 0.16, "limestone");
for (const [u, w, h] of [
  [-346.54, 64.36, 6.7],
  [-326.17, 77.82, 4.45],
  [-319.68, 73.68, 6.08],
  [-332.6, 62.41, 4],
] as const)
  box(u, w, 0, 0.1, 0.11, h, "white");
for (const side of [-1, 1]) {
  beams.push({
    from: [-318.76, 68.25, 7.19],
    to: [-318.76, 68.25 + 1.9 * side, 6.92],
    width: 0.18,
    depth: 0.13,
    tone: "limestone",
  });
}
for (let i = 0; i < 5; i++)
  box(
    -319.09,
    68.25,
    6.98 + i * 0.04,
    0.7,
    3.13 - i * 0.62,
    0.042,
    "brick",
    brick,
  );

box(-325.23, 75.59, 0.64, 1.45, 2.04, 0.56, "patio");
// The utility cabinet in IMG_6023 sits on its own pad across the walk.
box(-314, 77.86, 0.58, 2.05, 1.56, 0.56, "stone");
box(-314, 77.86, 1.14, 1.68, 1.11, 1.52, "garlandMetal");
box(-314, 77.86, 2.66, 1.76, 1.18, 0.085, "slate");
box(-313.13, 77.86, 1.14, 0.09, 0.025, 1.52, "slate");
box(-313.11, 77.98, 1.75, 0.09, 0.067, 0.21, "iron");
box(-330.05, 75.75, 5.05, 2.42, 1.59, 0.72, "garlandMetal");
box(-330.05, 75.75, 5.77, 2.56, 1.72, 0.09, "limestone");

box(-350, 61.88, 2.55, 0.06, 0.43, 0.052, "signBlue");
box(-350, 61.69, 2.43, 0.09, 0.08, 0.13, "iron");
signs.push({
  axis: "w",
  flip: true,
  u: -350,
  w: 61.84,
  y0: 1.58,
  width: 0.16,
  height: 0.83,
  text: "EMERGENCY",
  layout: "stacked",
  bg: "transparent",
  fg: "#ffffff",
});
export const AEPI: Override = {
  family: "F7",
  recipe: "greek-east",
  levels: 2,
  floorHeight: 3.2,
  wall: brick,
  trim: "white_column",
  roof: "hip",
  parapet: false,
  parts: [],
  confidence: "medium",
  needsPhoto: false,
  massing: {
    grid: 58.1,
    baseH: 0,
    volumes,
    slabs,
    signs,
    shrubs,
    doors,
    fences,
    beams,
    stairs: [
      {
        axis: "w",
        flip: true,
        u: -347.17,
        w: 67.8,
        y0: 0.22,
        rise: 1.02,
        width: 1.31,
        minW: 1.31,
        landing: 0.25,
        tread: 0.3,
        risers: 6,
        rails: true,
        bare: true,
      },
    ],
    ramps: [
      {
        u: [-324.52, -322.76],
        w: [74.83, 76.31],
        axis: "u",
        y: [1.2, 1.02],
        tone: "patio",
        foundation: true,
      },
      {
        u: [-316.13, -310],
        w: [67, 73.7],
        y: [1.75, 1.06],
        axis: "u",
        tone: "patio",
        foundation: true,
      },
      {
        u: [-347.8, -345.92],
        w: [81.65, 83.03],
        y: [0.99, 1.15],
        axis: "u",
        tone: "patio",
        foundation: true,
      },
    ],
    groundPaint: [
      {
        points: [
          [-316.15, 62.34],
          [-313.92, 62.34],
          [-313.92, 66.88],
          [-316.15, 66.88],
        ],
        layer: 1,
        tone: "mulch",
        paved: true,
      },
      {
        points: [
          [-347.64, 77.12],
          [-345.99, 77.12],
          [-345.99, 81.43],
          [-347.64, 81.43],
        ],
        layer: 1,
        tone: "mulch",
        paved: true,
      },
    ],
    walks: [
      {
        points: [
          [-347.17, 66.18],
          [-347.17, 62.46],
          [-347.17, 59.08],
        ],
        width: 1.35,
        tone: "sidewalk",
      },
      {
        points: [
          [-322.81, 75.57],
          [-319.45, 75.57],
          [-313.8, 75.57],
          [-310.8, 75.57],
          [-308.45, 72.62],
        ],
        width: 1.48,
        tone: "sidewalk",
      },
      {
        points: [
          [-310.1, 70.35],
          [-302, 70.35],
        ],
        width: 5,
        tone: "sidewalk",
      },
      {
        points: [
          [-354.6, 82.33],
          [-347.7, 82.33],
        ],
        width: 1.42,
        tone: "sidewalk",
      },
    ],
  },
};
