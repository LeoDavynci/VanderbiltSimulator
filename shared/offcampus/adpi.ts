import { windowFrame } from "./windowFrame";
import type { Massing, Override, SlabTone, Volume } from "../buildingSpecs";

// Vanderbilt Place faces +w. Dimensions follow the surveyed 58.4 degree grid.
const brick = "brick_student_center",
  front = 0.62,
  deck = 1.02;
const windowCuts: NonNullable<Massing["windowCuts"]> = [];
const slabs: NonNullable<Massing["slabs"]> = [],
  beams: NonNullable<Massing["beams"]> = [],
  doors: NonNullable<Massing["doors"]> = [],
  featureWindows: NonNullable<Massing["featureWindows"]> = [],
  signs: NonNullable<Massing["signs"]> = [],
  shrubs: NonNullable<Massing["shrubs"]> = [];
function box(
  u: number,
  w: number,
  y0: number,
  a: number,
  b: number,
  h: number,
  tone: SlabTone,
) {
  slabs.push({
    u: [u - a / 2, u + a / 2],
    w: [w - b / 2, w + b / 2],
    y0,
    h,
    tone,
    ...(tone === "brick" ? { facade: brick } : {}),
    ...(tone === "patio" ? { facadeGrade: true } : {}),
  });
}
function wing(
  u: Volume["u"],
  w: Volume["w"],
  eave: number,
  ridge: number,
  hip = false,
): Volume {
  return {
    u,
    w,
    eave,
    ridge,
    roof: hip ? "hip" : "gable",
    ridgeAlong: hip ? "u" : "w",
    roofColor: "garlandSlate",
    facade: brick,
    bands: [],
    y0: 0,
    plainRoof: true,
    rakeTone: "limestone",
    gableTrim: 0.14,
    roofSoffit: true,
  };
}
const volumes = [
  wing([-402.85, -389.9], [90.85, 102.4], 7.05, 2.92, true),
  wing([-393.65, -386], [89, 106.52], 7.09, 2.88),
  wing([-396.1, -386.05], [106.52, 109.94], 4.05, 3.03),
  wing([-403.55, -398.6], [95.8, 104.02], 7.04, 1.84),
];
box(-403.2, 94.2, -0.15, 0.7, 3.2, 7.19, "brick");
// Fill the setback between the chimney and upstairs return below the sloping roof.
volumes.push({
  u: [-396.1, -393.65],
  w: [102.4, 106.52],
  y0: 0,
  eave: 4.05,
  roof: "flat",
  slopeU: 1.48,
  roofColor: "garlandSlate",
  facade: brick,
  bands: [],
});
box(-395.65, 109.27, 0, 1.45, 1.72, 8.86, "brick");
box(-395.65, 109.27, 8.86, 1.55, 1.81, 0.16, "brick");
box(-395.65, 109.27, 9.02, 1.58, 1.86, 0.06, "slate");
// IMG_6176 shows a short stone patch on the street face. The return stays brick.
box(-395.34, 110.15, 0.18, 0.75, 0.06, 1.36, "stone");
for (const u of [-396.12, -386.03])
  box(
    u,
    u < -390 ? 105.44 : 108.2,
    3.98,
    0.31,
    u < -390 ? 6.04 : 3.72,
    0.16,
    "limestone",
  );
for (const u of [-386.02, -393.64])
  box(u, 97.76, 7, 0.29, 17.69, 0.15, "limestone");
for (const w of [90.84, 102.41])
  box(-398.25, w, 6.98, 9.28, 0.28, 0.15, "limestone");

// Exterior panels in a local wall frame. Coordinates increase along the wall.
function wall(axis: "u" | "w", plane: number, flip = false) {
  const s = flip ? -1 : 1;
  const at = (x: number, d = 0) => ({
    axis,
    flip,
    ...(axis === "w" ? { u: x, w: plane + s * d } : { u: plane + s * d, w: x }),
  });
  function panel(
    x: number,
    y: number,
    width: number,
    h: number,
    tone: SlabTone,
    d = 0.04,
    depth = 0.09,
  ) {
    const { u, w } = at(x, d);
    box(
      u,
      w,
      y,
      axis === "w" ? width : depth,
      axis === "w" ? depth : width,
      h,
      tone,
    );
  }
  function window(x: number, y: number, width = 0.91, h = 1.33) {
    windowFrame(
      windowCuts,
      panel,
      axis,
      plane,
      x,
      y,
      width,
      h,
      "garlandBronze",
      "towerGlassPale",
      0.125,
    );
    panel(x, y - 0.065, width + 0.06, 0.072, "stone", 0.018, 0.18);
  }
  function inset(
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
      "stone",
      "towerGlassPale",
      0.085,
    );
    // Dark masonry courses with pale stone end blocks in IMG_6178.
    for (const level of [y - 0.105, y + h - 0.015]) {
      panel(x, level, width, 0.12, "garlandBronze", 0.012, 0.065);
      for (const side of [-1, 1])
        panel(
          x + side * (width / 2 + 0.055),
          level,
          0.11,
          0.12,
          "stone",
          0.012,
          0.065,
        );
    }
    if (blinds)
      for (let i = 1; i < 10; i++)
        panel(
          x,
          y + 0.11 + (i * (h - 0.22)) / 10,
          width - 0.22,
          0.014,
          "limestone",
          -0.072,
          0.012,
        );
  }
  function entry(x: number, y: number, tone: SlabTone) {
    doors.push({ ...at(x), width: 1.8, height: 2.26, y, visual: false });
    panel(x, y, 1.98, 2.4, "limestone");
    for (const side of [-1, 1]) {
      panel(x + side * 0.45, y, 0.88, 2.26, tone, 0.1);
      panel(x + side * 0.45, y + 0.35, 0.65, 1.72, "garlandPane", 0.16, 0.04);
      panel(x + side * 0.105, y + 0.88, 0.04, 0.35, "iron", 0.21);
      panel(x + side * 1.26, y + 2.14, 0.16, 0.18, "festoon", 0.16, 0.21);
    }
  }
  function arch(x: number, y: number, r: number, glazed: boolean) {
    featureWindows.push({
      ...at(x, 0.16),
      y,
      width: r * 2,
      height: r + 0.13,
      arch: r,
      trimTone: "stone",
      trim: 0.09,
      glassTone: glazed ? "towerGlassPale" : "garlandBronze",
      columns: 1,
      transomFraction: 0.04,
    });
    panel(x, y - 0.11, 2 * r + 0.24, 0.14, "limestone", 0.2, 0.18);
    if (!glazed)
      for (let i = 0; i < 6; i++) {
        const t = i / 6;
        panel(
          x,
          y + 0.12 + t * r,
          1.84 * r * Math.sqrt(1 - t * t),
          0.046,
          "stone",
          0.29,
        );
      }
  }
  function awning(x: number, y: number, width: number) {
    // Successive courses narrow toward the ridge of the blue canvas hood.
    for (let i = 0; i < 12; i++)
      panel(
        x,
        y + i * 0.073,
        width * (1 - i / 12),
        0.085,
        "stripAwning",
        0.56 - i * 0.04,
        1.13 - i * 0.08,
      );
    panel(x, y - 0.15, width, 0.16, "stripAwning", 1.09, 0.07);
  }
  return { panel, window, inset, entry, arch, awning, at };
}
const street = wall("w", 109.94),
  porch = wall("w", 102.4),
  bay = wall("w", 104.02),
  east = wall("u", -386),
  west = wall("u", -403.55, true);
const rear = wall("w", 90.85, true),
  returnWall = wall("w", 89, true);
// IMG_6170, 6174 and 6176. The front door sits back between the two gables.
porch.entry(-397.36, front, "signBlue");
porch.window(-397.36, 4.68, 1.04, 1.59);
signs.push({
  ...porch.at(-397.36, 0.15),
  y0: 3.23,
  width: 2.23,
  height: 0.77,
  text: "ΑΔΠ",
  bg: "transparent",
  fg: "#6986ff",
});
box(-397.36, 103.88, 0, 2.51, 2.98, front, "patio");
for (const x of [-1, 0, 1]) {
  street.window(-391.08 + x * 1.2, 2.25, 1.06, 0.97);
  street.window(-391.08 + x * 1.2, 1.04, 1.06, 0.97);
}
for (const x of [-0.6, 0.6]) street.window(-391.08 + x, 3.42, 1.05, 0.93);
wall("u", -393.65, true).window(104.22, 5.64, 0.91, 1.18);
wall("w", 106.52).arch(-389.825, 7.62, 0.68, false);
street.arch(-391.08, 4.64, 0.94, true);
for (const [i, text] of [..."ΑΔΠ"].entries())
  signs.push({
    ...street.at(-389.41 + i * 0.51, 0.19),
    y0: 5.13 - i * 0.34,
    width: 0.5,
    height: 0.51,
    text,
    bg: "transparent",
    fg: "#fff3d6",
  });
bay.arch(-401.07, 6.76, 0.87, false);
for (const [i, x] of [-1.5, -0.5, 0.5, 1.5].entries()) {
  if (i < 3) bay.window(-401.07 + x, 5.59, 0.91, 0.91);
  if (i > 0) bay.window(-401.07 + x, 4.55, 0.91, 0.91);
  if (i > 1) bay.window(-401.07 + x, 2.52, 0.91, 0.98);
}
bay.window(-399.57, 1.36, 0.91, 0.96);
bay.panel(-402.87, 0, 1.31, 2.23, "stone");
signs.push({
  ...bay.at(-402.87, 0.12),
  y0: 1.61,
  width: 0.45,
  height: 0.22,
  text: "FDC",
  bg: "#962d28",
  fg: "#ffffff",
});
// The upper sash faces the street above the roof, not the long east wall.
wall("w", 106.52).inset(-387.2, 5.46, 0.86, 1.26);
const eastBay = wall("u", -386.05);
for (const x of [107.56, 108.68]) {
  eastBay.inset(x, 0.79, 0.94, 1.02, true);
  eastBay.inset(x, 2.09, 0.94, 1.02, true);
}
for (const x of [106.48, 107.61])
  for (const y of [1.18, 2.44])
    wall("u", -396.1, true).window(x, y, 0.96, 1.01);
eastBay.panel(106.76, -0.15, 0.54, 2.06, "stone", 0.01, 0.045);
eastBay.panel(108.48, -0.15, 2.92, 0.78, "stone", 0.012, 0.045);
east.panel(102.71, -0.45, 7.62, 2.78, "stone");
west.panel(95.4, -0.42, 5.6, 2.63, "stone");
for (const w of [96.35, 99.2, 102.05]) east.inset(w, 4.79, 0.91, 1.45);
east.inset(94.28, 1.28, 0.76, 0.86);
for (const w of [94.2, 96.95]) west.window(w, 4.82);
west.window(96.85, 1.28, 0.76, 0.76);
for (const w of [89.24, 95.2, 105.5])
  east.panel(w, 0, 0.095, 7.01, "garlandBronze", 0.11);
for (const x of [-394.72, -387.36])
  street.panel(x, 3.73, 0.17, 0.18, "festoon", 0.19, 0.22);
east.panel(104.5, 3.96, 0.21, 0.18, "festoon", 0.17, 0.26);
east.entry(91.42, 0.56, "white");
east.awning(91.42, 3.14, 2.58);
box(-385.27, 91.42, -0.95, 1.5, 2.76, 1.51, "patio");
// IMG_6174: pale blue faces on thick white cutouts, within the chimney bed.
// Turn the row toward the diagonal approach, keeping the first foot off the ramp.
const turn = 31;
const angle = (turn * Math.PI) / 180;
function letterPoint(x: number, offset: number): [number, number] {
  return [
    -396.04 + x * Math.cos(angle) - offset * Math.sin(angle),
    110.47 + x * Math.sin(angle) + offset * Math.cos(angle),
  ];
}
function stroke(x: number, y: number, a: number, b: number) {
  for (const face of [false, true]) {
    const offset = face ? 0.126 : 0;
    beams.push({
      from: [...letterPoint(x, offset), 0.48 + y],
      to: [...letterPoint(a, offset), 0.48 + b],
      width: face ? 0.018 : 0.24,
      depth: face ? 0.21 : 0.3,
      tone: face ? "stripBlue" : "white",
    });
  }
}
for (const x of [0, 1.18]) {
  stroke(x, 0, x + 0.47, 1.46);
  stroke(x + 0.47, 1.46, x + 0.94, 0);
  const y = x === 0 ? 0.51 : 0.13;
  stroke(x + y * 0.32, y, x + 0.94 - y * 0.32, y);
}
for (const x of [2.37, 3.16]) {
  for (const face of [false, true]) {
    const [u, w] = letterPoint(x, face ? 0.126 : 0);
    const half = face ? 0.105 : 0.15,
      depth = face ? 0.009 : 0.12;
    slabs.push({
      u: [u - half, u + half],
      w: [w - depth, w + depth],
      turn,
      y0: 0.46,
      h: 1.44,
      tone: face ? "stripBlue" : "white",
    });
  }
}
stroke(2.13, 1.4, 3.4, 1.4);
for (let i = 0; i < 12; i++) {
  const [u, w] = letterPoint(i * 0.31, 0.32);
  shrubs.push({ u, w, size: [0.52, 0.22, 0.44] });
}
for (let i = 0; i < 9; i++)
  shrubs.push({ u: -396.34, w: 104.98 + i * 0.63, size: [0.58, 0.58, 0.86] });

// Continuous beds flank the blue door and screen the chimney base.
for (let i = 0; i < 6; i++)
  shrubs.push({
    u: -394.5 + i * 1.37,
    w: 110.39,
    size: [1.46, 0.62 + (i % 3) * 0.13, 1.03],
  });
// IMG_6082 and 6183–6186: raised garden terrace, railed access and navy shades.
rear.entry(-401.24, deck, "white");
rear.awning(-401.24, 3.61, 2.91);
for (const x of [-401.2, -398.66, -396.12]) rear.window(x, 4.72, 1.08, 1.39);
returnWall.entry(-392.04, deck, "white");
returnWall.awning(-392.04, 3.57, 2.64);
returnWall.arch(-389.86, 7.35, 0.81, false);
for (const [x, y] of [
  [-390.66, 5.51],
  [-389.53, 5.51],
  [-389.53, 4.39],
  [-388.4, 4.39],
  [-389.53, 2.29],
  [-388.4, 2.29],
] as const)
  returnWall.window(x, y, 0.95, 0.91);
for (const [i, text] of [..."ΑΔΠ"].entries())
  signs.push({
    ...returnWall.at(-391.82 - i * 0.42, 0.18),
    y0: 4.98 - i * 0.37,
    width: 0.44,
    height: 0.49,
    text,
    bg: "transparent",
    fg: "#fff4d5",
  });
box(-397.29, 87.91, -1.4, 11.52, 5.9, 2.29, "brick");
box(-397.29, 87.91, 0.89, 11.52, 5.9, 0.13, "patio");
box(-390.94, 87, -0.49, 1.2, 4, 1.51, "patio");
box(-403.03, 86.73, -0.55, 0.25, 3.55, 1.54, "brick");
signs.push({
  ...wall("u", -403.17, true).at(86.98, 0.04),
  y0: 0.36,
  width: 1.11,
  height: 0.44,
  text: "ΑΔΠ",
  bg: "#947457",
  fg: "#ffffff",
});
const eastStair = {
  axis: "w",
  u: -385.27,
  w: 92.8,
  width: 1.46,
  minW: 1.46,
  risers: 6,
  tread: 0.3,
  y0: -0.48,
  rise: 1.04,
  landing: 2,
  rails: true,
  bare: true,
} as const;
// The sloping handrail starts halfway along the flat top landing.
const outerRail = eastStair.u + eastStair.width / 2;
const railStart = eastStair.w + eastStair.landing / 2;

// Low fence beside the shared walk ends before the terrace ramp.
const fences: NonNullable<Massing["fences"]> = [
  {
    points: [
      [-403.55, 103.38],
      [-404.96, 103.38],
      [-404.96, 96.3],
      [-403.55, 96.3],
    ],
    height: 1.18,
    pitch: 0.14,
    tone: "iron",
  },
  {
    points: [
      [-386, 90.1],
      [outerRail, 90.1],
      [outerRail, railStart],
    ],
    y: 0.56,
    height: 1.02,
    pitch: 0.13,
    tone: "iron",
  },
  {
    points: [
      [-403.03, 88.43],
      [-403.03, 85.06],
      [-390.44, 85.06],
      [-390.44, 88.95],
    ],
    height: 1.04,
    y: deck,
    pitch: 0.12,
    tone: "iron",
  },
];
for (const w of [88.67, 90.55]) {
  for (let i = 0; i <= 3; i++)
    box(-407.68 + i * 1.54, w, 0.16 + i * 0.2867, 0.055, 0.055, 0.93, "iron");
  beams.push({
    from: [-407.68, w, 1.09],
    to: [-403.06, w, 1.95],
    width: 0.06,
    depth: 0.06,
    tone: "iron",
  });
}
// Keep the dining set between the two doors and clear of the ramp.
box(-397.84, 89.21, deck, 0.34, 0.46, 0.69, "deck");
box(-397.84, 89.21, deck + 0.69, 1.69, 0.86, 0.085, "woodOrange");
for (const u of [-398.34, -397.34])
  for (const side of [-1, 1]) {
    const w = 89.21 + side * 0.76;
    box(u, w, deck, 0.49, 0.45, 0.43, "deck");
    box(u, w, deck + 0.43, 0.52, 0.48, 0.07, "limestone");
    box(u, w + side * 0.22, deck + 0.45, 0.52, 0.08, 0.49, "deck");
  }
for (const x of [-401.46, -395.84]) {
  box(x, 86.53, deck, 0.05, 0.05, 2.93, "iron");
  for (let i = 0; i < 9; i++)
    box(
      x,
      86.53,
      deck + 1.26 + i * 0.18,
      0.4 - i * 0.04,
      0.4 - i * 0.04,
      0.19,
      "signBlue",
    );
}
for (const x of [
  -402, -401, -400, -399, -398, -397, -396, -395, -394, -393, -392,
])
  shrubs.push({ u: x, w: 84.48, size: [1.41, 1.49, 1.04] });
for (const x of [-392, -390.86, -389.7, -388.53, -387.31, -386.16])
  shrubs.push({ u: x, w: 110.69, size: [1.32, 0.95, 1.24] });
for (const w of [99, 100.2, 101.4, 102.6])
  shrubs.push({ u: -385.37, w, size: [1.36, 1.34, 1.56] });
for (const x of [-402.55, -401.29, -400.05, -398.88])
  shrubs.push({ u: x, w: 104.61, size: [1.4, 0.92, 1.06] });
export const ADPI: Override = {
  family: "F7",
  recipe: "greek-north",
  levels: 2,
  floorHeight: 3.2,
  wall: brick,
  trim: "limestone",
  roof: "hip",
  parapet: false,
  parts: [],
  confidence: "medium",
  needsPhoto: false,
  massing: {
    grid: 58.4,
    baseH: 0,
    volumes,
    windowCuts,
    slabs,
    doors,
    signs,
    featureWindows,
    beams,
    fences,
    shrubs,
    patioTables: [-401.46, -395.84].map((u) => ({
      u,
      w: 86.53,
      y: deck,
      tone: "deck",
      cafe: true,
    })),
    ramps: [
      {
        u: [-407.68, -403.05],
        w: [88.67, 90.55],
        axis: "u",
        y: [0.16, deck],
        tone: "patio",
        foundation: true,
      },
      {
        u: [-398.39, -396.33],
        w: [105.37, 111.41],
        axis: "w",
        y: [front, 0.48],
        tone: "paving",
        foundation: true,
      },
    ],
    groundPaint: [
      {
        points: [
          [-403.9, 104],
          [-398.68, 104],
          [-398.68, 105.38],
          [-403.9, 105.9],
        ],
        layer: 1,
        tone: "mulch",
        paved: true,
      },
      {
        points: [
          [-396.26, 109.95],
          [-385.28, 109.95],
          [-385.28, 111.29],
          [-392.6, 112.8],
          [-396.26, 111.11],
        ],
        layer: 1,
        tone: "mulch",
        paved: true,
      },
      {
        points: [
          [-404.05, 85],
          [-391, 85],
          [-391, 83.33],
          [-402.4, 83.31],
        ],
        layer: 1,
        tone: "mulch",
        paved: true,
      },
    ],
    walks: [
      {
        points: [
          [-385.27, 96.2],
          [-385.27, 97.5],
          [-382.6, 97.5],
          [-382.6, 101.67],
        ],
        width: 1.46,
        tone: "sidewalk",
      },
      {
        points: [
          [-397.36, 111.36],
          [-397.36, 112.55],
          [-394.75, 114.35],
          [-391.03, 116.84],
          [-388.8, 120.35],
        ],
        width: 1.48,
        tone: "sidewalk",
      },
      {
        points: [
          [-397.36, 112.55],
          [-401.14, 111.01],
          [-406.34, 109.72],
        ],
        width: 1.48,
        tone: "sidewalk",
      },
      {
        points: [
          [-406.48, 120.13],
          [-406.48, 112.14],
          [-407.31, 105.6],
          [-407.95, 98.87],
          [-407.95, 89.6],
          [-408.14, 80.56],
        ],
        width: 1.66,
        tone: "sidewalk",
      },
    ],
    stairs: [eastStair],
  },
};
