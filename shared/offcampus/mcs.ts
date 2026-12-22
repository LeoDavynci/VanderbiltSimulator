import { gridPoint, toGrid } from "../grid";
import { courtEdge } from "./mcsCourt";
import type { Override, Massing, Volume } from "../buildingSpecs";
import { houseDetails } from "./houseDetails";
const { wall, box, beam, slabs, doors, beams, windowCuts } = houseDetails();
const brick = "brick_student_center",
  floor = 0.71;
function wing(
  u: Volume["u"],
  w: Volume["w"],
  eave: number,
  ridge = 0,
  ridgeAlong: Volume["ridgeAlong"] = "u",
): Volume {
  const x = (u[0] + u[1]) / 2,
    z = (w[0] + w[1]) / 2;
  const over = ridge ? 0.3 : 0.06;
  for (const side of [-1, 1]) {
    box(
      x,
      side < 0 ? w[0] - over : w[1] + over,
      eave - 0.12,
      u[1] - u[0] + 2 * over + 0.1,
      0.12,
      0.15,
    );
    box(
      side < 0 ? u[0] - over : u[1] + over,
      z,
      eave - 0.12,
      0.12,
      w[1] - w[0] + 2 * over,
      0.15,
    );
  }
  return {
    u,
    w,
    eave,
    roof: ridge ? "hip" : "flat",
    ridge,
    ridgeAlong,
    roofColor: ridge ? "garlandSlate" : "slate",
    eaveOver: over,
    roofSoffit: true,
    facade: brick,
    bands: [],
    plainRoof: true,
    y0: 0,
  };
}
// The two dark flat roofs south of the main ridge step uphill toward the rear walk.
const volumes = [
  wing([-427.65, -401.4], [28.45, 38.3], 4.27, 1.59),
  wing([-425.3, -415.15], [21.15, 28.45], 4.29, 1.44, "w"),
  wing([-415.15, -411.8], [24.5, 28.45], 4.08),
  wing([-425, -415.15], [38.3, 44.05], 4.06),
  wing([-426.55, -413.25], [44.05, 54.65], 4.41),
];
const front = wall("w", 28.45, true),
  rear = wall("w", 38.3),
  porch = wall("w", 24.5, true);
const shrubs: NonNullable<Massing["shrubs"]> = [];
// IMG_6067 and IMG_6085. The lower grille projects beyond the recessed sash.
function sash(
  face: typeof front,
  x: number,
  base = floor,
  width = 1.32,
  blind = true,
) {
  face.window(
    x,
    base + 0.29,
    width,
    2.57,
    blind ? "towerGlassPale" : "bcmGlass",
  );
  face.panel(x, base + 0.97, width - 0.13, 0.075, "white", -0.052, 0.08);
  face.panel(x, base + 0.3, 0.046, 2.49, "white", -0.05, 0.06);
  if (blind)
    for (let i = 0; i < 13; i++)
      face.panel(
        x,
        base + 1.05 + i * 0.124,
        width - 0.24,
        0.027,
        "limestone",
        -0.09,
        0.018,
      );
  face.panel(x, base + 0.28, width - 0.08, 0.64, "limestone", 0.013, 0.08);
  for (let i = 0; i < 5; i++)
    face.panel(
      x,
      base + 0.39 + i * 0.095,
      width - 0.31,
      0.042,
      "garlandMetal",
      0.06,
      0.025,
    );
}
function lamp(face: typeof front, x: number, y = 3.08) {
  face.panel(x, y, 0.18, 0.25, "festoon", 0.12, 0.21);
  face.panel(x, y + 0.25, 0.24, 0.07, "iron", 0.12, 0.27);
}
// Each triangular light sits behind a pair of folded metal soffit panels.
function canopy(
  face: typeof front,
  edge: number,
  sign: number,
  start: number,
  count: number,
) {
  const pitch = 1.46;
  for (let i = 0; i < count; i++) {
    const c = start + pitch * (i + 0.5);
    for (const side of [-1, 1]) {
      beam(
        [c + (side * pitch) / 2, edge + sign * 0.82, 3.69],
        [c, edge + sign * 0.82, 4.09],
        1.68,
        "limestone",
        0.067,
      );
      beam(
        [c + (side * pitch) / 2, edge + sign * 1.66, 3.69],
        [c, edge + sign * 1.66, 4.09],
        0.065,
        "white",
        0.068,
      );
    }
    for (let j = 0; j < 8; j++)
      face.panel(
        c,
        3.69 + j * 0.048,
        pitch * (1 - (j + 0.5) / 8),
        0.05,
        "towerGlassPale",
        1.47,
        0.04,
      );
  }
  box(
    start + (count * pitch) / 2,
    edge + sign * 1.66,
    3.61,
    count * pitch + 0.11,
    0.1,
    0.09,
  );
  for (const x of [start, start + count * pitch])
    box(x, edge + sign * 1.54, floor, 0.075, 0.075, 2.99);
}
canopy(front, 28.45, -1, -411.76, 7);
canopy(rear, 38.3, 1, -413.12, 8);
for (const x of [-410.25, -407.31, -404.37, -402.13]) sash(front, x);
for (const x of [-411.52, -408.6, -405.68, -402.76]) sash(rear, x);
for (const x of [-409, -403.25]) {
  lamp(front, x);
  lamp(rear, x);
}
const bay = wall("w", 21.15, true);
for (const x of [-424.03, -416.48]) sash(bay, x, floor, 1.48);
for (const x of [-425.15, -415.3])
  bay.panel(x, 0.04, 0.11, 4.18, "white", 0.085, 0.12);
porch.door(-413.48, floor, 1.14, false);
for (const s of [-1, 1])
  porch.window(-413.48 + s * 0.94, floor + 0.06, 0.5, 2.31, "towerGlassPale");
porch.window(-413.48, 3.18, 2.59, 0.51, "towerGlassPale");
box(-413.48, 22.78, 3.78, 3.5, 3.58, 0.18);
for (const u of [-415, -411.96]) box(u, 21.19, floor, 0.09, 0.09, 3.08);
const east = wall("u", -401.4);
for (const w of [30.2, 36.55]) sash(east, w);
const west = wall("u", -427.65, true);
for (const w of [29.8, 36.9]) sash(west, w);
lamp(west, 33.4);
rear.door(-414.19, floor, 1.04, false);
const link = wall("u", -415.15);
for (const w of [40.49, 42.79]) sash(link, w, floor, 1.14, false);
const annex = wall("u", -413.25);
for (const w of [45.28, 48.22, 52.13]) sash(annex, w, 1.35, 1.29, false);
for (const w of [46.5, 53.78]) lamp(annex, w, 3.73);
const south = wall("w", 54.65);
for (const u of [-424.35, -420.1, -415.9]) sash(south, u, 1.46, 1.21, false);
for (const u of [-422, -416.8])
  box(u, 48, 4.41, 1.63, 1.4, 0.36, "towerConcrete");
function retaining(
  u: number,
  w: number,
  len: number,
  base: number,
  top: number,
) {
  box(u, w, base, len, 0.34, top - base, "stone");
  // Stagger the joints in the exposed courses below the coping.
  const n = Math.round(len / 0.87),
    pitch = len / n;
  for (let row = 0; row < 4; row++) {
    for (let j = 0; j < n + (row % 2); j++) {
      const a = Math.max(0, j - (row % 2) / 2),
        b = Math.min(n, j + 1 - (row % 2) / 2);
      box(
        u - len / 2 + ((a + b) * pitch) / 2,
        w - 0.177,
        top - (row + 1) * 0.275,
        (b - a) * pitch - 0.021,
        0.044,
        0.26,
        (row + j) % 3 === 0 ? "stone" : "towerConcrete",
      );
    }
  }
  box(u, w, top, len + 0.04, 0.43, 0.085, "limestone");
}
retaining(-420.15, 18.82, 10.95, -0.9, 0.66);
retaining(-407.07, 18.82, 10.52, -0.94, 0.66);
retaining(-422.35, 13.54, 13.5, -1.79, -0.74);
retaining(-407.47, 13.54, 11.54, -1.79, -0.74);
for (const u of [
  -424, -423, -422, -421, -420, -419, -418, -417, -416, -410.7, -409.65, -408.6,
  -407.55, -406.5, -405.45, -404.4, -403.35,
])
  shrubs.push({ u, w: 19.69, y: floor, size: [1.22, 1.02, 0.87] });
// IMG_6086: narrow evergreens against the brick, clear of the tables.
for (const u of [-409.98, -407.12, -404.18, -401.99]) {
  box(u, 39.34, floor, 0.11, 0.11, 2.34, "garlandBronze");
  for (const [h, d] of [
    [0.55, 1.52],
    [1.38, 1.25],
    [2.12, 0.86],
  ] as const)
    shrubs.push({ u, w: 39.34, y: floor + h, size: [d, 1.58, d] });
}
for (const w of [47.25, 48.55, 49.85, 51.15])
  shrubs.push({ u: -412.43, w, size: [1.31, 1.46, 1.42] });
// MCS-001 and IMG_6087: the low seat borders the open end of the court.
box(-402.7, 42.24, floor + 0.39, 0.46, 2.05, 0.1, "limestone").sit = {
  face: "-u",
  height: 0.49,
};
for (const w of [41.52, 42.96]) box(-402.7, w, floor, 0.33, 0.25, 0.4, "stone");
const courtY = -0.19; // ZTA threshold relative to the MCS foundation.
// Close the exposed soil edge where the lower court meets the bay planting.
box(-398.33, 31.2, -0.55, 3.88, 0.24, 0.77, "brick").facade = brick;
box(-398.33, 31.2, 0.22, 3.92, 0.31, 0.075, "limestone");
for (const u of [-399.71, -398.85, -397.99, -397.13])
  shrubs.push({ u, w: 30.67, size: [1.14, 1.38, 1.15] });
// Capped brick edge separating the low walkway from the raised lawn.
for (let i = 1; i < courtEdge.length; i++) {
  const [a, b] = courtEdge[i - 1]!,
    [c, d] = courtEdge[i]!;
  const u = (a + c) / 2,
    w = (b + d) / 2,
    angle = (Math.atan2(d - b, c - a) * 180) / Math.PI;
  const len = Math.hypot(c - a, d - b) + 0.04;
  const top = w < 40 ? 0.33 : w < 49 ? 0.27 : 0.27 + (w - 49) * 0.07;
  box(u, w, -0.45, len, 0.26, top + 0.45, "brick", angle).facade = brick;
  box(u, w, top, len, 0.35, 0.08, "limestone", angle);
}
function pad(
  u: number,
  v: number,
  w: number,
  z: number,
): NonNullable<Massing["pavements"]>[number] {
  return {
    points: [
      [u, w],
      [v, w],
      [v, z],
      [u, z],
    ],
    tone: "patio",
    finish: "jointed",
    foundation: true,
    y: floor,
  };
}
// Keep the low planting outside the loop, clear of both rails.
for (const [u, w] of [
  [-412.31, 45.1], [-412.31, 46.2], [-411.85, 50.2],
  [-411.32, 51.45], [-410.64, 52.52], [-409.85, 53.54],
  [-409.26, 54.66], [-408.39, 55.52],
] as const)
  shrubs.push({ u, w, size: [1.1, 0.63, 1.13] });
for (const [u, w] of [
  [-399.45, 51.9], [-399.99, 52.59], [-400.53, 53.27], [-401.12, 53.85],
] as const)
  shrubs.push({ u, w, size: [0.79, 0.42, 0.78] });
for (const u of [-414.61, -412.39]) {
  beam([u, 18.68, 1.61], [u, 16.4, 0.23], 0.05);
  for (const [w, y] of [
    [18.68, 0.71],
    [16.4, -0.67],
  ] as const)
    box(u, w, y, 0.051, 0.051, 0.92, "iron");
}
// IMG_6082 and IMG_6090 show two courses of seating along the oval bank.
// Place short stones against the grade, leaving the center passage clear.
function ovalPoint(u: number, w: number) {
  return toGrid(59.5, ...gridPoint(58.6, u, w));
}
for (const offset of [0, 3.5]) {
  const point = (u: number) => ovalPoint(u, 57.4 + offset + 0.008 * (u + 416) ** 2);
  for (const [start, end] of [[-449, -422.2], [-418.6, -386]] as const) {
    const count = Math.ceil((end - start) / 1.4);
    for (let i = 0; i < count; i++) {
      const [a, b] = point(start + (end - start) * i / count);
      const [c, d] = point(start + (end - start) * (i + 1) / count);
      const u = (a + c) / 2, w = (b + d) / 2, half = Math.hypot(c - a, d - b) / 2;
      slabs.push({ u: [u - half - 0.01, u + half + 0.01], w: [w - 0.21, w + 0.21],
        turn: Math.atan2(d - b, c - a) * 180 / Math.PI, onGround: true, h: 0.29,
        tone: "stone", cap: true, capTone: "limestone", ashlar: true });
    }
  }
}
export const MCS: Override = {
  family: "F7",
  recipe: "greek-mid",
  levels: 1,
  floorHeight: 4.27,
  wall: brick,
  trim: "white_column",
  roof: "hip",
  parapet: false,
  parts: [],
  confidence: "medium",
  needsPhoto: false,
  massing: {
    grid: 59.5,
    baseH: 0,
    volumes,
    slabs,
    beams,
    doors,
    windowCuts,
    shrubs,
    patioTables: [
      { u: -410.38, w: 41.54, y: floor, tone: "garlandBronze", cafe: true },
      { u: -405.86, w: 41.54, y: floor, tone: "garlandBronze", cafe: true },
      { u: -397.97, w: 35.6, y: courtY, tone: "garlandBronze", cafe: true },
      { u: -394.45, w: 37.32, y: courtY, tone: "garlandBronze", cafe: true },
      { u: -427.08, w: 40.68, y: floor, tone: "garlandBronze", cafe: true },
    ],
    signs: [
      {
        axis: "w",
        flip: true,
        u: -411.01,
        w: 18.58,
        y0: -0.19,
        width: 2.21,
        height: 0.77,
        text: "Multicultural",
        subtitle: "Community Space",
        layout: "horizontal",
        bg: "#403832",
        fg: "#fff9ec",
      },
    ],
    pavements: [
      {
        points: [
          [-413.23, 44.16],
          [-411.83, 44.16],
          [-411.84, 46.3],
          [-411.64, 48.4],
          [-411.19, 50.24],
          [-410.52, 51.8],
          [-409.58, 53.1],
          [-408.42, 54.21],
          [-407.07, 55.02],
          [-408.23, 55.71],
          [-410.13, 54.17],
          [-411.72, 52.25],
          [-413.23, 50.95],
        ],
        tone: "mulch",
      },
      {
        points: [
          [-399.16, 48.37],
          [-398.94, 50.81],
          [-398.52, 52.7],
          [-398.12, 53.82],
          [-402.85, 54.86],
          [-401.14, 53.09],
          [-400.04, 51.28],
        ],
        tone: "mulch",
      },
      pad(-414.68, -412.31, 18.82, 21.15),
      {
        ...pad(-425.63, -414.68, 18.82, 21.15),
        tone: "lawn",
        foundation: true,
        y: floor,
      },
      {
        ...pad(-412.31, -401.53, 18.82, 21.15),
        tone: "lawn",
        foundation: true,
        y: floor,
      },
      pad(-415.15, -411.8, 21.15, 24.5),
      {
        ...pad(-411.8, -402.94, 21.15, 24.35),
        tone: "lawn",
        foundation: true,
        y: floor,
      },
      pad(-402.94, -401.4, 21.15, 24.35),
      pad(-411.8, -401.4, 24.35, 28.45),
      // Terrace wraps the annex corner, with a separate pocket on the west.
      pad(-428.95, -425, 38.3, 43.96),
      {
        points: [
          [-415.15, 38.3],
          [-401.4, 38.3],
          [-401.4, 41.67],
          [-401.82, 42.5],
          [-402.55, 43.16],
          [-403.62, 43.55],
          [-407.8, 43.55],
          [-409.62, 44.05],
          [-415.15, 44.05],
        ],
        tone: "patio",
        foundation: true,
        y: floor,
      },
      // Shared side court broadens below the octagonal bay and narrows alongside ZTA.
      {
        points: [
          ...courtEdge,
          [-396.1, 53.9],
          [-396.1, 46.6],
          [-396.8, 46.6],
          [-396.8, 39.1],
          [-392, 39.1],
          [-392, 31.2],
        ],
        tone: "patio",
        foundation: true,
        y: courtY,
      },
    ],
    stairs: [
      {
        axis: "w",
        flip: true,
        u: -413.5,
        w: 18.85,
        width: 2.34,
        minW: 2.34,
        rise: 1.38,
        y0: -0.67,
        tread: 0.31,
        risers: 8,
        landing: 0.28,
        bare: true,
      },
      {
        axis: "w",
        flip: true,
        u: -413.94,
        w: 13.83,
        width: 2.32,
        minW: 2.32,
        rise: 1.02,
        y0: -1.69,
        risers: 6,
        landing: 0.34,
        tread: 0.36,
        rails: true,
        bare: true,
      },
    ],
    ramps: [
      // Both branches meet opposite sides of the same flush landing.
      {
        u: [-406.34, -404.66],
        w: [54.36, 55.96],
        axis: "w",
        y: [1.64, 1.64],
        tone: "patio",
        foundation: true,
      },
      {
        u: [-406.34, -404.66],
        w: [55.96, 58.22],
        axis: "w",
        y: [1.64, 1.58],
        tone: "patio",
        foundation: true,
      },
      {
        u: [-401.4, -399.9],
        w: [39.72, 41.29],
        axis: "u",
        y: [floor, 0.3],
        tone: "paving",
        foundation: true,
      },
      {
        axis: "w",
        u: [-415.58, -412.31],
        w: [13.82, 16.42],
        y: [-0.67, -0.67],
        tone: "paving",
        foundation: true,
      },
    ],
    walks: [
      {
        points: [
          [-429.98, 18.3],
          [-429.98, 39.85],
          [-429.98, 55.74],
        ],
        width: 1.27,
        tone: "sidewalk",
      },
      {
        points: [
          [-405.5, 58.1],
          [-404.5, 61.95],
        ],
        width: 1.7,
        tone: "sidewalk",
      },
    ],
    pathRamps: [
      {
        points: [
          [-410.8, 44.05, floor],
          [-410.8, 46.1, 0.88],
          [-410.6, 48.25, 1.03],
          [-410.16, 50.1, 1.17],
          [-409.52, 51.76, 1.31],
          [-408.76, 53.11, 1.43],
          [-407.94, 54.17, 1.52],
          [-407.19, 54.87, 1.59],
          [-406.68, 55.16, 1.63],
          [-406.34, 55.16, 1.64],
        ],
        width: 1.6,
        flush: true,
        tone: "patio",
      },
      {
        points: [
          [-404.66, 55.16, 1.64],
          [-404.15, 55.16, 1.6],
          [-403.39, 54.79, 1.49],
          [-402.58, 54.04, 1.32],
          [-401.75, 52.96, 1.12],
          [-401.07, 51.62, 0.91],
          [-400.59, 50.05, 0.69],
          [-400.28, 48.24, 0.49],
          [-400.19, 46.35, 0.41],
          [-400.29, 44.66, 0.43],
          [-400.52, 42.94, 0.47],
          [-400.65, 41.95, 0.49],
          [-400.65, 41.29, 0.505],
        ],
        width: 1.5,
        flush: true,
        rails: true,
        tone: "patio",
      },
    ],
  },
};
