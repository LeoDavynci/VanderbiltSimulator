import type { Massing, Override, SlabTone, Volume } from "../buildingSpecs";

// Local metre grid follows the 58.9 degree lidar survey. Promenade faces -w.
const slabs: NonNullable<Massing["slabs"]> = [],
  signs: NonNullable<Massing["signs"]> = [];
const doors: NonNullable<Massing["doors"]> = [],
  hoods: NonNullable<Massing["hoods"]> = [];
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
function wing(
  l: number,
  r: number,
  f: number,
  b: number,
  roof: "gable" | "hip",
  along: "u" | "w",
  rise: number,
  eave = 11.7,
) {
  volumes.push({
    u: [l, r],
    w: [f, b],
    roof,
    ridgeAlong: along,
    ridge: rise,
    eave,
    bands: [],
    roofColor: "slate",
    seamedHip: true,
    fineSeams: true,
    facade: "brick_nphc_brown",
    gableTone: "divinityBrick",
    rakeTone: "stone",
    eaveOver: roof === "gable" ? 0.05 : 0.25,
    roofSoffit: true,
  });
  const u = (l + r) / 2,
    w = (f + b) / 2;
  box(u, w, -0.5, r - l + 0.04, b - f + 0.04, 4.59, "stone", "brick_nphc_buff");
  box(u, w, 4.06, r - l + 0.13, b - f + 0.13, 0.17, "limestone");
  if (roof === "hip")
    box(u, w, eave - 0.13, r - l + 0.36, b - f + 0.36, 0.15, "stone");
}
wing(-376, -360.5, 15.8, 38.1, "hip", "w", 2.8);
wing(-369, -360.5, 38.1, 48.3, "hip", "w", 1.6, 11.68);
wing(-373.2, -363.2, 15.2, 23.3, "gable", "w", 2.32, 11.95);
wing(-368.3, -359.75, 26.3, 36.7, "gable", "u", 2.09, 11.94);

function face(axis: "u" | "w", plane: number, flip = false) {
  const dir = flip ? -1 : 1;
  const at = (a: number, d = 0) =>
    axis === "w" ? { u: a, w: plane + dir * d } : { u: plane + dir * d, w: a };
  function block(
    a: number,
    d: number,
    y: number,
    width: number,
    depth: number,
    h: number,
    t: SlabTone,
    skin?: string,
  ) {
    const { u, w } = at(a, d);
    box(
      u,
      w,
      y,
      axis === "w" ? width : depth,
      axis === "w" ? depth : width,
      h,
      t,
      skin,
    );
  }
  function sash(a: number, y: number, pair = true, trim = false, d = 0) {
    const span = pair ? 1.62 : 0.73;
    if (trim) {
      block(a, d + 0.05, y - 0.15, span + 0.34, 0.12, 1.99, "limestone");
      for (const h of [0, 0.73, 1.52])
        block(a, d + 0.08, y + h, span + 0.49, 0.1, 0.19, "limestone");
    }
    for (const offset of pair ? [-0.45, 0.45] : [0]) {
      const x = a + offset;
      block(x, d + 0.126, y, 0.73, 0.076, 1.7, "stadiumCharcoal");
      block(x, d + 0.17, y + 0.058, 0.62, 0.023, 1.58, "towerGlassPale");
      block(x, d + 0.19, y, 0.026, 0.026, 1.68, "iron");
      for (const h of [0.44, 0.86, 1.28])
        block(x, d + 0.19, y + h, 0.65, 0.026, 0.028, "iron");
      block(x, d + 0.125, y - 0.065, 0.82, 0.22, 0.075, "stone");
    }
  }
  function stack(a: number, pair = true, lower = true) {
    if (lower) sash(a, 1.18, pair, true);
    for (const y of [5.08, 8.94]) sash(a, y, pair);
  }
  function letters(a: number) {
    chapters.forEach((text, i) =>
      signs.push({
        ...at(a, 0.083),
        axis,
        flip,
        text,
        width: 1.48,
        height: 0.65,
        y0: 10.38 - i * 0.8,
        fg: "#ece9df",
        bg: "transparent",
      }),
    );
  }
  function porch(a: number, front: boolean) {
    const y = front ? 0.62 : 0.47;
    doors.push({
      ...at(a, 0.04),
      axis,
      flip,
      y,
      width: 1.38,
      height: 2.35,
      visual: false,
    });
    // Recessed white door, upper light, threshold and access reader.
    block(a, 0.24, y, 1.5, 0.46, 2.48, "stone");
    block(a, 0.48, y, 1.17, 0.08, 2.28, "iron");
    block(a, 0.53, y, 1.1, 0.05, 2.24, "white");
    block(a, 0.565, y + 0.88, 0.73, 0.03, 1.17, "towerGlass");
    block(a + 0.43, 0.59, y + 0.79, 0.06, 0.08, 0.23, "garlandBronze");
    block(a - 1.72, 2.04, y + 1.16, 0.15, 0.11, 0.32, "iron");
    block(a, 1, y - 0.27, 4.2, 2.2, 0.27, "patio");
    for (const s of [-1, 1]) {
      block(a + s * 1.72, 1, y, 0.89, 2, 4.88, "stone", "brick_nphc_buff");
      block(a + s * 1.72, 1, y + 4.86, 1, 2.09, 0.12, "limestone");
      block(a + s * 1.16, 1, y, 0.25, 1.98, 2.52, "stone");
    }
    hoods.push({
      ...at(a, 1.99),
      axis,
      flip,
      y,
      width: 2.62,
      height: 3.42,
      pointed: true,
      frameTone: "limestone",
      opening: {
        width: 2.07,
        spring: 2.34,
        height: 3.14,
        orders: 1,
        step: 0,
        depthStep: 0,
        soffit: 1.98,
        soffitTone: "stone",
      },
    });
    block(a, 1, y + 3.42, 2.66, 2, 1.17, "stone", "brick_nphc_buff");
    block(a, 1, y + 4.59, 2.7, 2.08, 0.1, "limestone");
    if (front) {
      signs.push({
        ...at(a, 2.04),
        axis,
        flip,
        text: "NPHC",
        bg: "#ccbdab",
        fg: "#6e6054",
        width: 2.37,
        height: 0.63,
        y0: y + 3.73,
      });
      signs.push({
        ...at(a + 1.72, 2.035),
        axis,
        flip,
        text: "200E",
        bg: "transparent",
        fg: "#211f1d",
        width: 0.71,
        height: 0.26,
        y0: y + 1.64,
      });
      block(a + 1.72, 2.1, y + 1.12, 0.48, 0.25, 0.31, "iron");
    }
  }
  return { stack, sash, block, porch, letters };
}
const chapters = ["ΑΦΑ", "ΑΚΑ", "ΚΑΨ", "ΩΨΦ", "ΔΣΘ", "ΦΒΣ", "ΖΦΒ", "ΣΓΡ"];
const front = face("w", 15.2, true),
  side = face("u", -359.75);
front.porch(-368.2, true);
side.porch(31.5, false);
for (const s of [-1, 1]) {
  front.sash(-368.2 + s * 3.23, 1.18, false, true);
  side.stack(31.5 + s * 3.37);
  for (const y of [5.08, 8.94]) front.sash(-368.2 + s * 3.23, y);
}
for (const y of [5.74, 9.05]) front.sash(-368.2, y, false, true);
front.block(-368.2, 0.1, 11.55, 0.43, 0.15, 1.33, "stone");
front.block(-368.2, 0.19, 11.65, 0.22, 0.05, 1.13, "cobble");
side.block(31.5, 0.18, 5.35, 2.35, 0.46, 5.61, "limestone");
for (const y of [5.54, 9.02]) side.sash(31.5, y, true, false, 0.4);
for (let i = 0; i < 9; i++)
  side.block(31.5, 0.09, 11.41 + i * 0.139, 0.48, 0.15, 0.08, "iron");
const east = face("u", -360.5),
  west = face("u", -376, true),
  north = face("w", 15.8, true);
north.letters(-361.88);
east.letters(43.65);
north.stack(-374.61, false, false);
for (const w of [18.2, 23.6, 39.84, 46.74])
  east.stack(w, w === 23.6 || w === 39.84, w !== 18.2);
for (const w of [17.5, 21.7, 26.8, 30.9, 35.75])
  west.stack(w, w !== 17.5 && w !== 30.9, w !== 21.7);
for (const [u, w] of [
  [-375.67, 15.69],
  [-360.82, 15.71],
  [-360.42, 26],
  [-360.42, 37.15],
  [-360.4, 47.55],
  [-375.68, 38.2],
  [-368.97, 48.39],
] as const)
  box(u, w, 0.35, 0.105, 0.11, 11.32, "iron");

// IMG_6083, the L-shaped service court, glazed overhead door and seating.
const rear = face("w", 38.1),
  tail = face("w", 48.3),
  inner = face("u", -369, true);
for (const y of [5.08, 8.94]) {
  rear.sash(-374.4, y);
  rear.sash(-370.7, y);
  tail.sash(-366.8, y);
  tail.sash(-362.55, y, false);
  inner.sash(39.4, y);
  inner.sash(46.9, y, false);
}
rear.block(-371.04, 0.11, 0.43, 3.42, 0.17, 2.87, "iron");
for (let i = 0; i < 3; i++)
  for (let j = 0; j < 4; j++)
    rear.block(
      -372.12 + i * 1.08,
      0.21,
      0.56 + j * 0.67,
      1.02,
      0.04,
      0.59,
      "towerGlass",
    );
doors.push({
  u: -374.4,
  w: 38.16,
  y: 0.45,
  width: 1.04,
  height: 2.34,
  axis: "w",
  glazed: true,
  paint: "black",
});
box(-373.76, 42.78, 0.04, 9.4, 9.32, 0.42, "patio");
for (const w of [41, 44.3]) {
  box(-377.68, w, 0.45, 0.19, 2.68, 0.46, "stone");
  box(-377.68, w, 0.91, 0.32, 2.78, 0.09, "limestone");
  box(-376.99, w, 0.87, 0.54, 1.81, 0.09, "iron");
  for (const s of [-1, 1])
    box(-376.99, w + s * 0.73, 0.46, 0.09, 0.09, 0.43, "iron");
}
box(-373.43, 45, 0.46, 0.18, 0.18, 0.73, "iron");
box(-373.43, 45, 1.19, 1.65, 0.88, 0.09, "deck");

// Approach from the promenade, with a shallow flight at the east end.
box(-368.2, 12.12, -0.51, 8, 2.02, 1.13, "patio");
for (const s of [-1, 1]) {
  const u = -368.2 + s * 2.98;
  box(u, 13.87, 0.1, 1.66, 1.61, 0.52, "patio");
  box(u, 13.81, 1.04, 1.48, 0.5, 0.075, "iron");
  for (const d of [-0.62, 0.62])
    box(u + d, 13.81, 0.62, 0.068, 0.47, 0.47, "iron");
  for (let i = 0; i < 5; i++)
    box(u, 14, 1.16 + i * 0.083, 1.46, 0.055, 0.047, "iron");
  for (let i = 0; i < 4; i++)
    shrubs.push({
      u: -368.2 + s * (2.45 + i * 0.93),
      w: 9.7,
      size: [1.17, 0.74, 1.2],
    });
}
box(-355.96, 31.5, 0.05, 3.63, 2.45, 0.42, "patio");
// The eight chapter markers bend along the garden path in IMG_6047.
chapters.forEach((text, i) => {
  const w = 22.95 + i * 2.15 + (i >= 4 ? 2.05 : 0),
    u = -355.46 - 0.028 * (w - 31.5) ** 2;
  box(u, w, 0.18, 0.47, 0.53, 1.14, "cobble2");
  box(u, w, 1.32, 0.55, 0.61, 0.095, "garlandBronze");
  signs.push({
    u: u + 0.25,
    w,
    axis: "u",
    text,
    width: 0.44,
    height: 0.18,
    y0: 1.04,
    fg: "#372d29",
    bg: "transparent",
  });
  if (Math.abs(w - 31.5) > 1.5)
    shrubs.push({ u: -358.99, w, size: [1.12, 0.78, 1.45] });
});
// The marker walk curves away from the foundation bed on both sides of the entry.
for (const start of [17.8, 33.78]) {
  for (let i = 0; i < 9; i++)
    shrubs.push({
      u: -358.83,
      w: start + i * 1.33,
      size: [1.08, 0.43 + 0.12 * (i % 3), 1.47],
    });
}
for (const s of [-1, 1])
  for (let i = 0; i < 6; i++) {
    shrubs.push({
      u: -368.2 + s * (1.11 + i * 0.96),
      w: 7.32 + 0.09 * i * i,
      size: [1.3, 0.46 + 0.09 * i, 1.3],
    });
  }
// Terraced stone seats and western approach in IMG_6052 and IMG_6071.
for (const u of [-374.1, -372.74, -371.38, -370.02, -368.66, -367.3]) {
  box(u, 5.37, -0.68, 1.35, 0.56, 0.78, "patio");
  box(u, 5.37, 0.1, 1.35, 0.66, 0.09, "limestone");
}
for (const u of [-380.52, -377.48]) {
  box(u, 6.48, -0.68, 0.44, 2.73, 1.03, "cobble2");
  box(u, 6.48, 0.35, 0.51, 2.77, 0.12, "stone");
}
for (const u of [-376.57, -375.38, -374.19, -373, -371.81, -370.62]) {
  box(u, 6.19, -0.7, 1.18, 0.86, 1.1, "cobble2");
  box(u, 6.19, 0.4, 1.18, 0.97, 0.095, "limestone");
}
box(-379, 9.88, -0.68, 3.56, 4.27, 0.99, "patio");
// The terrain-following approach meets the bottom tread directly.
for (let i = 0; i < 9; i++) {
  shrubs.push({
    u: -371 + i * 0.78,
    w: 8.25 + Math.sin(i * 0.45),
    size: [1.26, 0.69, 1.52],
  });
}
for (const [u, w] of [
  [-374.6, 14.1],
  [-362.1, 14.3],
  [-377.15, 19],
  [-377.28, 22],
  [-369.9, 46.5],
  [-369.4, 48.95],
  [-375.4, 48.35],
] as const)
  shrubs.push({ u, w, size: [1.9, w > 40 ? 3.25 : 1.65, 1.89] });
for (const w of [44.12, 45.88]) {
  box(-373.43, w, 0.9, 1.28, 0.4, 0.075, "deck");
  for (const s of [-1, 1])
    box(-373.43 + s * 0.47, w, 0.46, 0.08, 0.08, 0.46, "iron");
}
export const NPHC: Override = {
  family: "F7",
  recipe: "greek-mid",
  wall: "brick_nphc_brown",
  trim: "stone",
  roof: "hip",
  levels: 3,
  floorHeight: 3.9,
  parts: [],
  confidence: "medium",
  needsPhoto: false,
  massing: {
    grid: 58.9,
    baseH: 0,
    volumes,
    slabs,
    signs,
    doors,
    hoods,
    shrubs,
    stairs: [
      {
        u: -379,
        w: 7.76,
        axis: "w",
        flip: true,
        width: 2.6,
        y0: -0.44,
        rise: 0.75,
        risers: 5,
        landing: 0.44,
        tread: 0.34,
        bare: true,
        rails: true,
      },
      {
        u: -364.2,
        w: 12.12,
        axis: "u",
        width: 1.95,
        minW: 1.95,
        y0: -0.1,
        rise: 0.72,
        risers: 4,
        landing: 0.27,
        tread: 0.32,
        rails: true,
        bare: true,
      },
    ],
    ramps: [
      {
        u: [-378.59, -372.18],
        w: [11.12, 13.12],
        axis: "u",
        y: [0.33, 0.62],
        foundation: true,
        tone: "patio",
      },
    ],
    pavements: [
      {
        points: [
          [-374.8, 10.95],
          [-373.45, 8.04],
          [-370, 6.61],
          [-366, 6.61],
          [-362, 8.61],
          [-361.8, 10.95],
        ],
        tone: "mulch",
      },
      ...[17.35, 33.21].map((w) => ({
        points: [
          [-359.65, w],
          [-357.96, w],
          [-357.96, w + 12.51],
          [-359.65, w + 12.51],
        ] as [number, number][],
        tone: "mulch" as const,
      })),
    ],
    walks: [
      {
        points: [
          [-379, 1.4],
          [-379, 5.92],
          [-379, 13],
          [-378.25, 18],
        ],
        width: 2.58,
        tone: "sidewalk",
      },
      {
        points: [
          [-355.8, 50.45],
          [-363, 50.45],
          [-370.5, 49.8],
          [-373, 47],
        ],
        width: 1.44,
        tone: "sidewalk",
      },
      {
        points: [
          [-363, 12.12],
          [-357.3, 12.12],
          [-356.52, 21],
          [-354.45, 26],
          [-353.66, 31.5],
          [-354.45, 37],
          [-356.52, 43],
          [-355.8, 52],
        ],
        width: 2.12,
        tone: "sidewalk",
      },
    ],
  },
};
