import { windowFrame } from "./windowFrame";
import type { Massing, Override, SlabTone, Volume } from "../buildingSpecs";

// The lawn is two metres above the north garden. Both entries use the same datum.
const center = -439.6,
  front = 112.7,
  porch = 2.94,
  garden = 0.32;
const windowCuts: NonNullable<Massing["windowCuts"]> = [];
const slabs: NonNullable<Massing["slabs"]> = [],
  beams: NonNullable<Massing["beams"]> = [],
  shrubs: NonNullable<Massing["shrubs"]> = [];
function box(
  u: number,
  w: number,
  y0: number,
  a: number,
  b: number,
  h: number,
  tone: SlabTone = "white",
) {
  slabs.push({
    u: [u - a / 2, u + a / 2],
    w: [w - b / 2, w + b / 2],
    y0,
    h,
    tone,
    ...(tone === "patio" ? { foundation: true, facadeGrade: true } : {}),
  });
}
function wall(axis: "u" | "w", plane: number, flip = false) {
  function panel(
    x: number,
    y: number,
    width: number,
    h: number,
    tone: SlabTone = "white",
    offset = 0.05,
    depth = 0.11,
  ) {
    const p = plane + (flip ? -offset : offset);
    if (axis === "w") box(x, p, y, width, depth, h, tone);
    else box(p, x, y, depth, width, h, tone);
  }
  function sash(
    x: number,
    y: number,
    width: number,
    h: number,
    blinds = false,
  ) {
    windowFrame(
      windowCuts,
      panel,
      axis,
      plane,
      x,
      y,
      width,
      h,
      "white",
      blinds ? "towerGlassPale" : "garlandPane",
      0.155,
    );
    panel(x, y + 0.09, 0.058, h - 0.18, "white", -0.1, 0.05);
    panel(x, y - 0.06, width + 0.14, 0.1, "white", -0.02, 0.28);
    if (blinds) {
      for (let i = 0; i < 15; i++)
        panel(
          x,
          y + 0.16 + (i * (h - 0.69)) / 15,
          width - 0.23,
          0.038,
          "limestone",
          -0.14,
          0.016,
        );
      panel(x, y + h - 0.45, width - 0.22, 0.33, "garlandPane", -0.138, 0.018);
      panel(x, y + h - 0.5, width - 0.2, 0.09, "white", -0.09, 0.065);
    }
  }
  return { panel, sash };
}
const street = wall("w", front),
  east = wall("u", -430.3),
  west = wall("u", -449.2, true),
  rear = wall("w", 96.3, true);
const volumes: Volume[] = [
  {
    u: [-449.2, -430.3],
    w: [96.3, front],
    y0: -0.6,
    eave: 6.38,
    roof: "flat",
    solidWall: "white",
    roofColor: "membrane",
  },
  {
    u: [-448.27, -431.23],
    w: [97.23, 111.77],
    y0: 6.37,
    eave: 6.85,
    solidWall: "white",
    roof: "flat",
    roofColor: "membrane",
  },
  {
    u: [center - 1.81, center + 1.81],
    w: [112, 113.96],
    y0: 5.69,
    eave: 6.31,
    roof: "gable",
    ridge: 1.06,
    ridgeFlat: 1.74,
    ridgeAlong: "w",
    gableTone: "white",
    rakeTone: "white",
    solidWall: "white",
    plainRoof: true,
    roofSoffit: true,
    eaveOver: 0.08,
    roofColor: "slate",
    ridgeColor: "slate",
    gableTrim: 0.07,
  },
  {
    u: [-442.87, -436.8],
    w: [94.48, 96.3],
    y0: -0.3,
    eave: 3.12,
    roof: "flat",
    roofColor: "membrane",
    solidWall: "white",
    outline: [
      [-442.87, 96.3],
      [-441.54, 94.48],
      [-438.13, 94.48],
      [-436.8, 96.3],
    ],
  },
];
// Dark sloped edging around the white membrane roof.
const ramps: NonNullable<Massing["ramps"]> = [];
for (const s of [-1, 1]) {
  const w = s === 1 ? front : 96.3,
    u = s === 1 ? -430.3 : -449.2;
  const y: [number, number] = s === 1 ? [6.87, 6.42] : [6.42, 6.87];
  ramps.push(
    {
      axis: "w",
      u: [-449.34, -430.16],
      w: [w + (s === 1 ? -1 : -0.18), w + (s === 1 ? 0.18 : 1)],
      y,
      tone: "slate",
      canopyThickness: 0.08,
    },
    {
      axis: "u",
      w: [96.3, front],
      u: [u + (s === 1 ? -1 : -0.18), u + (s === 1 ? 0.18 : 1)],
      y,
      tone: "slate",
      canopyThickness: 0.08,
    },
  );
  box(-439.75, w, 6.18, 19.24, 0.34, 0.19);
  box(u, 104.5, 6.18, 0.34, 16.41, 0.19);
  box(u - s * 0.16, 104.5, 5.71, 0.43, 16.43, 0.055, "limestone");
}
box(-447.97, 108.76, 6.36, 1.22, 1.13, 0.91);
box(-447.97, 108.76, 7.27, 1.36, 1.22, 0.1, "slate");
for (const x of [-447.1, -444.94, -442.78, -436.42, -434.26, -432.1])
  street.sash(x, 2.86, 1.36, 2.56, true);
for (const side of [east, west]) {
  for (const w of [111.1, 108.5]) side.sash(w, 2.86, 1.3, 2.56, true);
  for (const w of [98.1, 100.7, 103.3]) side.sash(w, 3.87, 0.84, 1.5);
  side.panel(97.23, 0.69, 1.38, 1.68, "stone");
}
street.panel(-439.75, 5.74, 18.91, 0.055, "limestone");
for (const s of [-1, 1]) {
  const x = center + s * 1.43;
  box(x, 113.29, porch, 0.55, 1.18, 2.78);
  for (const y of [porch, 5.51, 6.18])
    box(x, 113.29, y, 0.67, 1.27, 0.14, "limestone");
  box(x, 113.9, 3.11, 0.25, 0.09, 2.38);
  street.panel(center + s * 0.365, porch, 0.72, 2.03, "cupRed", 0.15, 0.13);
  for (const [y, h] of [
    [3.09, 0.59],
    [3.83, 1.01],
  ] as const)
    street.panel(center + s * 0.365, y, 0.56, h, "terracotta", 0.23, 0.055);
  street.panel(
    center + s * 0.064,
    3.81,
    0.08,
    0.14,
    "pergolaYellow",
    0.31,
    0.1,
  );
  street.panel(center + s * 0.92, porch, 0.36, 2.77);
  street.panel(center + s * 0.92, 3.07, 0.24, 2.55, "garlandGlass", 0.13);
  street.panel(center + s * 0.92, 4.97, 0.34, 0.08, "white", 0.2);
  const lamp = center + s * 2.15;
  street.panel(lamp, 4.37, 0.19, 0.61, "iron", 0.24, 0.22);
  street.panel(lamp, 4.44, 0.15, 0.43, "festoon", 0.25, 0.24);
  street.panel(lamp, 4.94, 0.3, 0.08, "iron", 0.24, 0.32);
  street.panel(lamp, 5, 0.065, 0.13, "iron", 0.24);
  box(center + s * 0.74, 113.46, 5.65, 0.19, 0.19, 0.06, "festoon");
}
street.panel(center, 4.98, 1.55, 0.73);
street.panel(center, 5.06, 1.42, 0.58, "garlandPane", 0.13);
// Shallow arched trim over the recessed doorway.
for (let i = 0; i < 16; i++) {
  const end = (j: number): [number, number, number] => [
    center + 1.13 * Math.cos((Math.PI * j) / 16),
    114.03,
    6.12 + 0.6 * Math.sin((Math.PI * j) / 16),
  ];
  beams.push({
    from: end(i),
    to: end(i + 1),
    width: 0.13,
    depth: 0.1,
    tone: "limestone",
  });
}
box(center, 113.98, 6.27, 3.7, 0.31, 0.08);
box(center, 114.21, 6.63, 0.19, 0.12, 0.09, "festoon");
box(center + 0.68, 113.62, 0, 8.27, 1.84, porch, "patio");
for (const x of [-442.36, -441.42, -437.29, -435.35]) {
  box(x, 114.08, porch, 0.36, 0.36, 0.46, "iron");
  box(x, 114.08, porch + 0.44, 0.46, 0.46, 0.14, "iron");
  shrubs.push({ u: x, w: 114.08, y: porch + 0.58, size: [0.46, 0.54, 0.46] });
}
for (const x of [-436.73, -435.98]) {
  box(x, 113.66, porch + 0.42, 0.47, 0.47, 0.045, "iron");
  for (const s of [-1, 1]) {
    box(x + s * 0.2, 113.86, porch, 0.036, 0.036, 0.43, "iron");
    box(x + s * 0.2, 113.46, porch, 0.036, 0.036, 0.86, "iron");
  }
  for (let i = 0; i < 3; i++)
    box(x, 113.46, porch + 0.6 + i * 0.12, 0.46, 0.04, 0.032, "iron");
}
// IMG_6165 and IMG_6166 show the white lawn letters east of the walk.
const letterW = 114.13;
function stroke(a: number, y: number, b: number, h: number) {
  beams.push({
    from: [a, letterW, 2.12 + y],
    to: [b, letterW, 2.12 + h],
    width: 0.19,
    depth: 0.19,
    tone: "white",
  });
}
for (const s of [-1, 1])
  stroke(-430.72 + s * 0.54, 0, -430.72 - s * 0.54, 1.31);
for (let i = 0; i < 24; i++) {
  const angle = (j: number) => -Math.PI / 3 + (j * Math.PI * 5) / 72;
  stroke(
    -429.25 + 0.66 * Math.cos(angle(i)),
    0.74 + 0.64 * Math.sin(angle(i)),
    -429.25 + 0.66 * Math.cos(angle(i + 1)),
    0.74 + 0.64 * Math.sin(angle(i + 1)),
  );
}
for (const s of [-1, 1])
  stroke(-429.25 + s * 0.22, 0.11, -429.25 + s * 0.77, 0.11);
// Rear sunroom with angled returns and a half-round green awning, IMG_6091.
box(-439.835, 94.43, 2.94, 3.57, 0.24, 0.16);
for (const s of [-1, 1]) {
  box(-439.835 + s * 1.71, 94.43, 0.24, 0.15, 0.18, 2.73);
  box(-439.835 + s * 3, 96.15, 0.24, 0.15, 0.18, 2.73);
}
const sun = wall("w", 94.48, true);
for (const x of [-440.98, -439.84, -438.7]) sun.sash(x, 0.5, 1.12, 2.31, true);
for (const s of [-1, 1]) {
  // Match the angled faces of the sunroom. The glass sits behind the trim and blinds.
  const len = Math.hypot(1.33, 1.82);
  function strip(
    t: number,
    out: number,
    y0: number,
    a: number,
    h: number,
    tone: SlabTone,
  ) {
    const u = -439.835 + s * (2.37 + (1.33 * t + 1.82 * out) / len);
    const w = 95.39 + (1.82 * t - 1.33 * out) / len;
    slabs.push({
      u: [u - a / 2, u + a / 2],
      w: [w - 0.014, w + 0.014],
      turn: (s * Math.atan2(1.82, 1.33) * 180) / Math.PI,
      y0,
      h,
      tone,
    });
  }
  strip(0, 0.027, 0.5, len - 0.08, 2.31, "towerGlassPale");
  strip(0, 0.06, 2.36, len - 0.1, 0.39, "garlandPane");
  for (let i = 0; i < 15; i++)
    strip(0, 0.062, 0.66 + i * 0.108, len - 0.1, 0.038, "limestone");
  for (const y of [0.45, 2.31, 2.76]) strip(0, 0.09, y, len, 0.1, "white");
  for (let j = -2; j <= 2; j++)
    strip(
      (j * (len - 0.1)) / 4,
      0.124,
      0.49,
      j % 2 === 0 ? 0.096 : 0.052,
      2.36,
      "white",
    );
}
for (const x of [-446.82, -434.52]) rear.sash(x, 0.54, 1.41, 2.15, true);
for (const x of [-444.96, -441.45, -437.82]) rear.sash(x, 3.92, 0.98, 1.62);
rear.panel(-445, garden, 1.66, 2.23);
for (const s of [-1, 1])
  rear.panel(-445 + s * 0.37, 0.5, 0.56, 1.93, "garlandPane", 0.14);
for (let i = -10; i <= 10; i++) {
  const h = 1.02 * Math.sqrt(1 - (i / 10.6) ** 2);
  box(-445 + i * 0.11, 95.76, 2.58, 0.114, 1.16, h, "teal");
}
for (const side of [-1, 1]) {
  rear.panel(-445 + side * 0.102, 1.18, 0.04, 0.33, "garlandMetal", 0.23);
  for (const y of [0.52, 2.33])
    rear.panel(-445 + side * 0.37, y, 0.59, 0.07, "white", 0.18);
}
box(-445, 95.36, -0.32, 2.62, 1.88, 0.64, "patio");
for (let i = 0; i < 9; i++)
  shrubs.push({ u: -448 + i * 0.75, w: 113.37, size: [0.98, 0.47, 0.83] });
for (const u of [-438.03, -437.07, -435.88, -434.8, -433.8, -432.74])
  shrubs.push({ u, w: 115, size: [1.06, 0.59, 0.91] });
ramps.push({
  axis: "w",
  u: [center - 1.01, center + 1.01],
  w: [115.62, 124.45],
  y: [2.43, 2.18],
  tone: "paving",
  foundation: true,
});
// The surrounding slope is graded directly in the terrain grid.
export const CHI_OMEGA: Override = {
  family: "F7",
  recipe: "greek-north",
  levels: 2,
  floorHeight: 3.2,
  wall: "brick_warm",
  trim: "white_column",
  roof: "flat",
  parapet: false,
  parts: [],
  confidence: "medium",
  needsPhoto: false,
  massing: {
    grid: 59.3,
    baseH: 0,
    volumes,
    windowCuts,
    slabs,
    beams,
    shrubs,
    ramps,
    doors: [
      {
        axis: "w",
        u: center,
        w: front,
        y: porch,
        width: 1.46,
        height: 2.1,
        visual: false,
      },
      {
        axis: "w",
        flip: true,
        u: -445,
        w: 96.3,
        y: garden,
        width: 1.5,
        height: 2.23,
        visual: false,
      },
    ],
    signs: [
      {
        axis: "w",
        u: center,
        w: 114.26,
        y0: 5.95,
        width: 1.17,
        height: 0.57,
        text: "ΧΩ",
        fg: "#342b28",
        bg: "transparent",
      },
      {
        axis: "w",
        u: center - 2.14,
        w: 112.9,
        y0: 4.02,
        width: 0.59,
        height: 0.26,
        text: "2416",
        fg: "#241d1c",
        bg: "transparent",
      },
    ],
    stairs: [
      {
        axis: "w",
        u: center,
        w: 114.54,
        width: 2.5,
        minW: 2.5,
        y0: 2.43,
        rise: 0.51,
        risers: 3,
        tread: 0.36,
        landing: 0.36,
        bare: true,
        tone: "terracotta",
      },
      {
        axis: "w",
        u: center,
        w: 124.45,
        width: 2.02,
        minW: 2.02,
        y0: 1.54,
        rise: 0.64,
        risers: 4,
        tread: 0.4,
        landing: 0.4,
        bare: true,
        tone: "white",
      },
      {
        axis: "w",
        flip: true,
        u: -445,
        w: 94.42,
        width: 2.26,
        minW: 2.26,
        y0: 0,
        rise: 0.32,
        risers: 2,
        tread: 0.34,
        landing: 0.34,
        bare: true,
        tone: "white",
      },
    ],
  },
};
