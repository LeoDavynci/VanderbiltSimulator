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
// The promenade (+w) is two metres above the garden. Leave the rear
// stair bay open under the main roof, and the front door under its lean-to.
const brick = "brick_student_center";
const beams: NonNullable<Massing["beams"]> = [];
const shell = { facade: brick, roofColor: "slate", plainRoof: true } as const;
volumes.push(
  {
    ...shell,
    bands: [],
    u: [-457.3, -436.1],
    w: [-29.5, -14.7],
    outline: [
      [-457.3, -29.5],
      [-456.42, -29.5],
      [-456.42, -27.22],
      [-448.35, -27.22],
      [-448.35, -29.5],
      [-436.1, -29.5],
      [-436.1, -14.7],
      [-457.3, -14.7],
    ],
    eave: 6.02,
    roof: "gable",
    ridge: 2.64,
    ridgeAlong: "u",
    gableTone: "divinityBrick",
    rakeTone: "limestone",
    roofSoffit: true,
    eaveOver: 0.25,
  },
  {
    ...shell,
    bands: [],
    // Short outer pitch and long brick rake toward the picture window.
    w: [-21.6, -11.1],
    u: [-457.3, -455.94],
    eave: 5.69,
    slopeU: 2.84,
    roof: "flat",
  },
  {
    ...shell,
    bands: [],
    u: [-455.94, -449.3],
    w: [-21.6, -11.1],
    eave: 8.53,
    slopeU: -2.84,
    roof: "flat",
  },
  {
    ...shell,
    bands: [],
    u: [-441.5, -436.1],
    w: [-14.7, -12.9],
    outline: [
      [-441.5, -14.7],
      [-436.1, -14.7],
      [-436.1, -12.9],
      [-439.17, -12.9],
      [-439.17, -14.55],
      [-441.5, -14.55],
    ],
    eave: 5.96,
    slopeW: -0.65,
    roof: "flat",
  },
);
// Flush roof light on the forward slope and fascia along both gable ends.
for (const u of [-457.38, -436.02]) {
  for (const side of [-1, 1])
    beams.push({
      from: [u, -22.1, 8.66],
      to: [u, -22.1 + 7.61 * side, 5.94],
      width: 0.2,
      depth: 0.16,
      tone: "limestone",
    });
}
for (const [width, lift, tone] of [
  [1.64, 0.08, "iron"],
  [1.43, 0.129, "towerGlass"],
] as const)
  beams.push({
    from: [-441.1, -20.68, 8.153 + lift],
    to: [-441.1, -19.44, 7.71 + lift],
    width,
    depth: 0.085,
    tone,
  });
// Entrance canopy follows the main pitch over the recessed doorway.
beams.push({
  from: [-438.81, -14.86, 6.1],
  to: [-438.81, -12.54, 5.26],
  width: 5.85,
  depth: 0.16,
  tone: "slate",
});
box(-438.8, -12.53, 5.13, 5.86, 0.17, 0.15, "limestone");
// Shaded soffit between the entrance canopy and the recessed jambs.
box(-440.34, -13.58, 5.03, 2.43, 1.95, 0.12, "limestone");
box(-446.7, -29.58, 5.89, 21.69, 0.24, 0.15, "limestone");
box(-445.37, -14.58, 5.86, 8.14, 0.2, 0.16, "limestone");
box(-452.385, -28.36, 5.84, 8.07, 2.34, 0.15, "limestone");
box(-447.6, -22.12, 6.38, 1.04, 0.84, 2.9, "brick", brick);
box(-447.6, -22.12, 9.28, 1.17, 0.97, 0.13, "stone");
for (const end of [-457.3, -449.3]) {
  beams.push({
    from: [-455.94, -11.05, 8.53],
    to: [end, -11.05, 5.69],
    width: 0.17,
    depth: 0.14,
    tone: "limestone",
  });
  box(end, -12.94, 5.55, 0.16, 3.9, 0.14, "limestone");
}
function sash(
  u: number,
  w: number,
  y: number,
  width: number,
  h: number,
  side: "front" | "rear" | "east" | "west",
  panes = 1,
  entry = false,
) {
  const across = side === "front" || side === "rear",
    s = side === "front" || side === "east" ? 1 : -1;
  function strip(
    x: number,
    out: number,
    low: number,
    a: number,
    b: number,
    height: number,
    tone: SlabTone,
  ) {
    if (across) box(u + x, w + s * out, low, a, b, height, tone);
    else box(u + s * out, w + x, low, b, a, height, tone);
  }
  strip(0, 0.035, y, width, 0.08, h, "iron");
  strip(
    0,
    0.085,
    y + 0.07,
    width - 0.13,
    0.055,
    h - 0.14,
    entry ? "towerGlass" : "towerGlassPale",
  );
  for (let i = 0; i <= panes; i++)
    strip(
      (i / panes - 0.5) * (width - 0.13),
      0.13,
      y + 0.045,
      0.047,
      0.055,
      h - 0.09,
      "white",
    );
  if (entry) {
    doors.push({
      u,
      w,
      axis: across ? "w" : "u",
      flip: s < 0,
      width,
      height: h,
      y,
      visual: false,
    });
    strip(0, 0.14, y + h - 0.39, width, 0.06, 0.065, "white");
    strip(width * 0.33, 0.18, y + 0.82, 0.04, 0.075, 0.35, "iron");
    strip(0, 0.12, y, width, 0.06, 0.13, "limestone");
  } else {
    strip(0, 0.13, y + 0.49 * h, width, 0.055, 0.045, "white");
    strip(0, 0.08, y - 0.064, width + 0.1, 0.18, 0.067, "stone");
  }
}
// Front picture window, inset glazed door, chapter tablet and white bench.
sash(-447.35, -14.7, 2.64, 3.43, 2.12, "front", 4);
for (const s of [-1, 1])
  box(-447.35 + s * 1.89, -14.62, 2.57, 0.32, 0.1, 2.25, "white");
for (const side of [-1, 1]) {
  for (let j = 0; j < 12; j++)
    box(
      -447.35 + side * 1.89,
      -14.55,
      2.62 + j * 0.18,
      0.3,
      0.052,
      0.04,
      "limestone",
    );
}
box(-447.35, -14.54, 4.83, 4.17, 0.36, 0.21, "brick", brick);
sash(-440.22, -14.55, 2.23, 1.62, 2.34, "front", 2, true);
box(-438.09, -12.83, 3.71, 1.16, 0.15, 0.5, "limestone");
signs.push({
  axis: "w",
  u: -438.09,
  w: -12.73,
  y0: 3.74,
  width: 1.01,
  height: 0.42,
  text: "ΚΚΓ",
  bg: "transparent",
  fg: "#332b28",
});
box(-439.16, -12.82, 4.49, 0.13, 0.32, 0.42, "iron");
box(-439.16, -12.75, 4.37, 0.27, 0.32, 0.16, "festoon");
box(-438.8, -12.33, 1.21, 5.48, 4.77, 1.02, "patio");
for (const s of [-1, 1]) {
  box(-438.09 + s * 0.56, -12.23, 2.23, 0.13, 0.41, 0.44, "white");
  beams.push({
    from: [-438.09, -12.45, 3.09],
    to: [-438.09 + s * 0.72, -12.45, 2.9],
    width: 0.08,
    depth: 0.09,
    tone: "white",
  });
}
box(-438.09, -12.23, 2.67, 1.54, 0.55, 0.09, "white");
box(-438.09, -12.45, 2.76, 1.44, 0.08, 0.17, "white");
for (const x of [-0.39, 0.39])
  box(-438.09 + x, -12.44, 2.93, 0.43, 0.075, 0.066, "white");
for (const u of [-441.44, -441.04]) {
  for (const w of [-13.62, -13.03]) box(u, w, 2.23, 0.052, 0.05, 0.74, "iron");
  box(u, -13.32, 2.94, 0.062, 0.7, 0.065, "iron");
}
box(-441.24, -13.32, 2.62, 0.44, 0.66, 0.081, "deck");
for (const w of [-25.8, -20.1, -16.82]) {
  sash(-436.1, w, 3.83, 0.83, 1.62, "east");
  if (w < -18) sash(-436.1, w, 0.86, 0.84, 1.75, "east");
}
for (const w of [-26.55, -22, -18.2]) sash(-457.3, w, 3.84, 0.9, 1.65, "west");
// IMG_6131 garden wall, French doors and white timber arbor.
for (const u of [-446.48, -441.83]) {
  sash(u, -29.5, 3.58, 0.92, 1.67, "rear");
  sash(u, -29.5, 0.36, 0.96, 2.14, "rear");
}
sash(-442.96, -29.5, 0.15, 1.52, 2.42, "rear", 2, true);
signs.push({
  axis: "w",
  flip: true,
  u: -439.14,
  w: -29.55,
  y0: 4.03,
  width: 1.53,
  height: 0.61,
  text: "ΚΚΓ",
  bg: "transparent",
  fg: "#241c1a",
});
for (const u of [-456.92, -448.27, -443.9, -436.47])
  box(u, -29.59, -0.17, 0.099, 0.12, 6.14, "limestone");
box(-447.23, -32.65, -0.35, 18.52, 6.32, 0.5, "patio");
box(-452.385, -28.355, -0.26, 8.07, 2.27, 0.41, "patio");
box(-444.97, -36.42, -0.23, 13.2, 1.43, 0.22, "mulch");
for (let i = 0; i < 6; i++)
  shrubs.push({ u: -447.8 - i * 0.68, w: -36.28, size: [0.75, 0.52, 0.9] });
for (let i = 0; i < 5; i++)
  shrubs.push({ u: -437.53 + i * 0.71, w: -35.62, size: [0.78, 0.36, 0.7] });
for (const w of [-33.36, -35.25]) {
  box(-437.98, w, 0.15, 0.18, 0.19, 2.78, "white");
  box(-437.98, w, 2.83, 0.27, 0.28, 0.13, "limestone");
  box(-437.98, w, 2.96, 0.81, 0.11, 0.13, "white");
}
for (const u of [-438.14, -437.82])
  box(u, -34.3, 2.78, 0.085, 2.4, 0.17, "white");
fences.push({
  points: [
    [-438.01, -33.42],
    [-439.28, -33.95],
  ],
  height: 1.15,
  y: 0.15,
  pitch: 0.125,
  tone: "iron",
});
for (let i = 0; i < 7; i++)
  shrubs.push({ u: -439.65 - 1.17 * i, w: -36.08, size: [1.22, 0.75, 1.29] });
for (const [u, w] of [
  [-456, -10.62],
  [-455, -10.72],
  [-449, -13.74],
  [-444, -13.93],
  [-442.39, -13.99],
  [-435.58, -13.51],
  [-437.5, -31.1],
  [-437.59, -32.2],
] as const)
  shrubs.push({ u, w, size: [1.24, 0.88, 1.19] });
for (const w of [-26.2, -24.8]) {
  box(-435.37, w, 0.09, 1.15, 1.26, 1.04, "garlandMetal");
  box(-435.37, w, 1.13, 1.22, 1.31, 0.08, "slate");
  for (let i = 0; i < 8; i++)
    box(-434.78, w, 0.24 + i * 0.1, 0.05, 1.21, 0.032, "iron");
}
// Upper landing connects to the brick-sided flight inside the recess.
box(-449.31, -28.355, 3.02, 1.93, 2.27, 0.19, "patio");
box(-448.51, -28.38, 0.15, 0.29, 1.98, 2.87, "brick", brick);
box(-450.105, -28.38, 0.15, 0.29, 1.98, 2.87, "brick", brick);
box(-449.44, -29.4, 3.21, 2.19, 0.19, 0.98, "brick", brick);
box(-449.44, -29.4, 4.19, 2.21, 0.23, 0.072, "stone");
sash(-449.25, -27.22, 0.15, 1.01, 2.34, "rear", 1, true);
sash(-449.25, -27.22, 3.21, 1.01, 2.25, "rear", 1, true);
box(-448.76, -27.36, 5.59, 0.18, 0.3, 0.16, "iron");
box(-448.76, -27.51, 5.55, 0.28, 0.19, 0.12, "festoon");
// The outside parapet starts at the landing. The opposite edge hugs the back wall.
volumes.push({
  ...shell,
  bands: [],
  u: [-454.85, -450.53],
  w: [-29.49, -29.22],
  y0: 0.12,
  eave: 1.31,
  slopeU: 2.88,
  roof: "flat",
});
beams.push({
  from: [-454.86, -29.355, 1.35],
  to: [-450.53, -29.355, 4.23],
  width: 0.31,
  depth: 0.074,
  tone: "stone",
});
box(-450.4, -29.355, 0.15, 0.26, 0.27, 3.06, "brick", brick);
for (const u of [-454.66, -452.68, -450.54])
  box(u, -27.61, 0.15 + ((u + 454.85) * 2) / 3, 0.05, 0.05, 1.14, "iron");
beams.push({
  from: [-454.85, -27.61, 1.26],
  to: [-450.53, -27.61, 4.14],
  width: 0.055,
  depth: 0.055,
  tone: "iron",
});
export const KKG: Override = {
  family: "F7",
  recipe: "greek-west",
  levels: 2,
  floorHeight: 3.1,
  wall: brick,
  trim: "white_column",
  roof: "gable",
  parapet: false,
  parts: [],
  confidence: "medium",
  needsPhoto: false,
  massing: {
    grid: 60.4,
    baseH: 0,
    volumes,
    slabs,
    beams,
    fences,
    doors,
    signs,
    shrubs,
    patioTables: [
      { u: -441.1, w: -31.7, y: 0.15, tone: "iron", cafe: true },
      { u: -452, w: -33.29, y: 0.15, tone: "iron", cafe: true },
    ],
    stairs: [
      {
        u: -450.27,
        w: -28.46,
        axis: "u",
        flip: true,
        y0: 0.15,
        rise: 3.06,
        width: 1.52,
        minW: 1.52,
        tread: 0.27,
        landing: 0.26,
        risers: 17,
        bare: true,
        tone: "patio",
      },
    ],
    ramps: [
      {
        u: [-438.87, -437.01],
        w: [-9.96, -3.22],
        axis: "w",
        y: [2.23, 1.52],
        foundation: true,
        tone: "patio",
      },
    ],
    walks: [
      {
        points: [
          [-438, -34.29],
          [-433, -34.29],
        ],
        width: 1.6,
        tone: "sidewalk",
      },
    ],
  },
};
