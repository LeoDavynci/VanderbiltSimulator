import type { Override, Volume, SlabTone, Massing } from "../buildingSpecs";
import { houseDetails } from "./houseDetails";
const { slabs, beams, windowCuts, doors, box, wall, column, beam } =
  houseDetails();
const brick = "brick_student_center";
function wing(
  u: Volume["u"],
  w: Volume["w"],
  eave: number,
  ridge = 0,
  ridgeAlong: Volume["ridgeAlong"] = "w",
): Volume {
  return {
    u,
    w,
    eave,
    ridgeAlong,
    roof: ridge ? "gable" : "flat",
    ridge,
    roofColor: ridge ? "garlandSlate" : "membrane",
    rakeTone: "white",
    gableTrim: 0.16,
    facade: brick,
    bands: [],
    y0: 0,
    plainRoof: true,
    roofSoffit: true,
  };
}
const volumes: Volume[] = [
  wing([-392, -381.7], [22.5, 46.6], 7.2, 2.6),
  wing([-396.8, -392], [39.1, 46.6], 7, 1.9, "u"),
  wing([-396.4, -392], [25.5, 31.2], 7),
  wing([-396.1, -381.7], [46.6, 53.9], 4.22),
  {
    ...wing([-399.55, -391.75], [20.43, 28.23], 7.2),
    chamfer: 2.29,
    turretRoof: [
      [0.04, 1.065, "white"],
      [0.18, 1.065, "white"],
      [1.83, 0, "slate"],
    ],
  },
];
const front = wall("w", 22.5, true),
  back = wall("w", 53.9),
  east = wall("u", -381.7),
  west = wall("u", -396.1, true);
const floor = 0.19;
function stone(
  u: number,
  w: number,
  y: number,
  a: number,
  b: number,
  h: number,
) {
  box(u, w, y, a, b, h, "brick").facade = brick;
}
// Shallow segmental lintels on the rear and the faceted bay.
function arch(
  u: number,
  w: number,
  turn: number,
  y: number,
  width: number,
  rise: number,
  thickness: number,
  tone: SlabTone,
) {
  const angle = (turn * Math.PI) / 180;
  const pt = (i: number): [number, number, number] => {
    const t = i / 8 - 1;
    return [
      u + (Math.cos(angle) * width * t) / 2,
      w + (Math.sin(angle) * width * t) / 2,
      y + rise * (1 - t * t),
    ];
  };
  for (let i = 0; i < 16; i++)
    beam(pt(i), pt(i + 1), thickness, tone, thickness);
}
function archedWindow(face: typeof front, x: number, width: number) {
  face.window(x, 1, width, 2.22, "towerGlassPale");
  for (const s of [-1, 1])
    face.panel(x + s * width * 0.26, 1.1, 0.046, 2, "white", -0.07, 0.05);
  face.panel(x, 2.58, width - 0.15, 0.055, "white", -0.06, 0.06);
  for (let i = 0; i < 14; i++)
    face.panel(
      x,
      1.16 + i * 0.098,
      width - 0.22,
      0.018,
      "limestone",
      -0.1,
      0.014,
    );
  const [u, w] = face.point(x, 0, 0.06);
  arch(u, w, 0, 2.83, width + 0.12, 0.36, 0.25, "limestone");
  for (let i = -8; i <= 8; i++) {
    const bottom = 2.83 + 0.36 * (1 - (i / 8) ** 2);
    face.panel(
      x + (i * width) / 17,
      bottom,
      width / 17 + 0.001,
      3.24 - bottom,
      "limestone",
      0.014,
      0.042,
    );
  }
}
function vent(face: typeof front, x: number, y: number) {
  face.round(x, y, 0.46, "white");
  for (let i = -4; i <= 4; i++)
    face.panel(
      x,
      y + i * 0.087,
      2 * Math.sqrt(0.18 - (i * 0.087) ** 2),
      0.024,
      "stone",
      0.058,
      0.015,
    );
}
vent(wall("w", 22.36, true), -386.85, 8.17);
vent(wall("w", 46.74), -386.85, 8.17);
vent(wall("u", -396.94, true), 42.85, 7.76);
// IMG_6072: three curved spans below a slender open iron rail.
front.door(-389.2, floor, 1.06, false, "bcmGlass");
for (const x of [-389.2, -386.75, -384.3]) {
  front.window(x, 4.52, 0.83, 1.81, "towerGlassPale");
  front.panel(x, 6.32, 0.99, 0.1, "limestone");
  if (x !== -389.2) front.window(x, 0.71, 0.86, 1.86);
  arch(x, 20.42, 0, 2.91, 2.45, 0.31, 0.18, "white");
  for (let j = -6; j <= 6; j++) {
    const y = 2.91 + 0.31 * (1 - (j / 6) ** 2);
    box(x + (j * 2.45) / 13, 20.42, y, 0.19, 0.29, 3.57 - y);
  }
}
box(-386.75, 21.42, 3.53, 7.72, 2.21, 0.23);
const fences: NonNullable<Massing["fences"]> = [];
for (let i = 0; i < 4; i++) {
  const x = -390.425 + i * 2.45;
  column(x, 20.42, floor, 2.82, 0.3);
  box(x, 20.42, floor, 0.42, 0.42, 0.15);
  box(x, 20.42, 2.83, 0.44, 0.44, 0.15);
  box(x, 20.42, 3.71, 0.36, 0.36, 1.04);
  box(x, 20.42, 4.75, 0.45, 0.45, 0.085);
  if (i < 3)
    fences.push({
      points: [
        [x + 0.18, 20.42],
        [x + 2.27, 20.42],
      ],
      y: 3.76,
      height: 0.73,
      pitch: 0.14,
      tone: "iron",
    });
}
for (const u of [-390.425, -383.075])
  fences.push({
    points: [
      [u, 20.42],
      [u, 22.5],
    ],
    y: 3.76,
    height: 0.73,
    pitch: 0.14,
    tone: "iron",
  });
// The middle facet faces the promenade. The two returns are at 45 degrees.
const bay = wall("w", 20.43, true);
archedWindow(bay, -395.65, 1.99);
bay.window(-395.65, 4.65, 1.98, 1.75, "bcmGlass");
for (const s of [-1, 1]) {
  const angle = s * 45,
    u = -395.65 + s * 2.755;
  const pane = (
    x: number,
    d: number,
    y: number,
    a: number,
    h: number,
    tone: SlabTone,
  ) =>
    box(
      u + (x + s * d) * Math.SQRT1_2,
      21.575 + (s * x - d) * Math.SQRT1_2,
      y,
      a,
      0.055,
      h,
      tone,
      angle,
    );
  for (const y of [1, 4.65]) {
    const h = y === 1 ? 2.03 : 1.75;
    pane(0, 0.048, y, 1.44, h, "towerGlassPale");
    for (const x of [-0.7, 0, 0.7]) pane(x, 0.095, y, 0.062, h, "white");
    for (const level of [y, y + h - 0.07])
      pane(0, 0.094, level, 1.5, 0.075, "white");
  }
  arch(u + s * 0.075, 21.5, angle, 2.87, 1.61, 0.25, 0.2, "limestone");
}
for (const y of [1, 4.65])
  wall("u", -399.55, true).window(24.33, y, 1.56, 1.74);
for (const x of [26, 30, 34, 38, 42, 45]) {
  east.window(x, 4.62, 0.85, 1.66);
  if (x === 42 || x === 30) east.door(x, 0.14, 0.96, false);
  else east.window(x, 0.92, 0.85, 1.64);
}
for (const x of [48, 50.3, 52.5]) {
  west.window(x, 1.32, 0.71, 1.39);
  east.window(x, 1.32, 0.71, 1.39);
}
for (const y of [1, 4.73]) {
  for (const w of [40.45, 44.88])
    wall("u", -396.8, true).window(w, y, 0.8, 1.57);
  for (const w of [33, 36.6]) wall("u", -392, true).window(w, y, 0.88, 1.58);
}
wall("w", 46.6).window(-386.85, 4.79, 0.92, 1.53, "towerGlassPale");
// IMG_6084: recessed windows and double doors beneath the roof terrace.
doors.push({
  axis: "w",
  u: -388.9,
  w: 53.9,
  y: floor,
  width: 1.87,
  height: 2.32,
  visual: false,
});
back.panel(-388.9, floor, 2, 2.32, "garlandBronze");
back.panel(-388.9, 2.51, 2.16, 0.15, "limestone", 0.11, 0.23);
for (const side of [-1, 1]) {
  const x = -388.9 + side * 0.48;
  back.panel(x, floor, 0.95, 2.32, "white", 0.1, 0.08);
  back.panel(x, 1.31, 0.64, 0.97, "towerGlassPale", 0.15, 0.035);
  back.panel(x, 0.47, 0.66, 0.58, "limestone", 0.15, 0.04);
  back.panel(x, 0.51, 0.58, 0.5, "white", 0.17, 0.03);
  back.panel(-388.9 + side * 0.065, 0.95, 0.045, 0.23, "iron", 0.2, 0.09);
  back.panel(-388.9 + side * 1.5, 2.89, 0.33, 0.18, "iron", 0.12, 0.23);
}
for (const x of [-394.51, -392.06, -385.74, -383.29])
  archedWindow(back, x, 1.93);
for (const s of [-1, 1]) {
  back.panel(-388.9 + s * 1.26, 1.89, 0.14, 0.26, "festoon", 0.115, 0.18);
  back.panel(-388.9 + s * 1.26, 2.15, 0.21, 0.075, "iron", 0.12, 0.21);
  back.panel(-388.9 + s * 4.4, 0, 0.14, 4.22, "white", 0.1, 0.15);
  box(-386.85 + s * 5.15, 34.55, 7.12, 0.26, 24.34, 0.15);
}
box(-388.9, 53.9, 4.14, 14.52, 0.27, 0.13);
function guard(u: number, w: number, du: number, dw: number, n: number) {
  for (let i = 0; i <= n; i++) {
    const x = u + du * i,
      z = w + dw * i;
    stone(x, z, 4.22, 0.46, 0.46, 0.91);
    box(x, z, 5.13, 0.53, 0.53, 0.065, "stone");
    if (i === n) continue;
    for (const y of [4.37, 5.01]) {
      beam([x, z, y], [x + du, z + dw, y], 0.04);
      for (const f of [0, 0.5])
        beam(
          [x + du * f, z + dw * f, y],
          [x + du * (f + 0.5), z + dw * (f + 0.5), 9.38 - y],
          0.025,
        );
    }
    box(x + du / 2, z + dw / 2, 4.22, 0.04, 0.04, 0.84, "iron");
  }
}
guard(-395.84, 53.65, 13.88 / 5, 0, 5);
for (const u of [-395.84, -381.96]) guard(u, 53.65, 0, -3.35, 2);
function chair(u: number, w: number, s: number) {
  for (const a of [-0.27, 0.27])
    for (const b of [-0.24, 0.24])
      box(u + a, w + b, floor, 0.055, 0.055, 0.44, "garlandBronze");
  box(u, w, 0.61, 0.65, 0.62, 0.07, "garlandBronze").sit = {
    face: s > 0 ? "+w" : "-w",
    height: 0.45,
  };
  for (let j = -2; j <= 2; j++)
    box(u + j * 0.128, w - s * 0.28, 0.67, 0.094, 0.06, 0.59, "garlandBronze");
}
for (const u of [-387.21, -386.27]) chair(u, 21.99, -1);
// IMG_6084: a pair of green lounge chairs and three narrower rockers.
for (const u of [-394.65, -391.64, -386.72, -384.04, -383.15]) {
  const lounge = u === -394.65 || u === -383.15;
  const tone = lounge ? "umbrellaGreen" : "garlandBronze";
  const w = 54.75,
    lean = lounge ? 0.26 : 0.09;
  box(u, w, 0.59, 0.62, 0.6, 0.07, tone).sit = { face: "+w", height: 0.43 };
  for (const side of [-0.28, 0.28]) {
    for (const offset of [-0.22, 0.22])
      box(u + side, w + offset, floor, 0.055, 0.055, 0.64, tone);
    box(u + side, w, 0.81, lounge ? 0.135 : 0.075, 0.74, 0.05, tone);
    if (!lounge) box(u + side, w, floor, 0.05, 0.88, 0.045, tone);
  }
  for (let j = -2; j <= 2; j++) {
    const x = u + j * 0.123;
    beam(
      [x, w - 0.24, 0.64],
      [x, w - 0.24 - lean, 1.33],
      lounge ? 0.105 : 0.05,
      tone,
      0.05,
    );
  }
  box(u, w - 0.24 - lean, 1.28, 0.62, 0.07, 0.065, tone);
}
// IMG_6079 and IMG_6085: stairs at the east end, continuous bowed wall opposite the doors.
const edge: [number, number][] = [];
const planting: NonNullable<Massing["shrubs"]> = [];
const beds: NonNullable<Massing["ramps"]> = [];
for (let i = 0; i <= 16; i++) {
  const t = i / 16;
  edge.push([
    -384.27 - 12.9 * t,
    56.35 + 1.12 * Math.sin(t * Math.PI) - 0.63 * t,
  ]);
}
edge.push([-397.65, 55.18], [-397.88, 54.55], [-397.88, 53.9]);
for (let i = 1; i < edge.length; i++) {
  const [a, b] = edge[i - 1]!,
    [c, d] = edge[i]!;
  const u = (a + c) / 2,
    w = (b + d) / 2,
    span = Math.hypot(c - a, d - b),
    turn = (Math.atan2(d - b, c - a) * 180) / Math.PI;
  box(u, w, -0.1, span + 0.065, 0.34, 1.06, "brick", turn).facade = brick;
  box(u, w, 0.96, span + 0.08, 0.43, 0.095, "limestone", turn);
  if (i > 16) continue;
  const start = Math.max(b, d) + 0.08;
  beds.push({
    u: [c, a],
    w: [start, 63.25],
    axis: "w",
    y: [0.68, 1.65],
    tone: "mulch",
    foundation: true,
  });
  for (let row = 1; row < 6; row++) {
    const f = (row + 0.48) / 6;
    planting.push({
      u: u + 0.09 * Math.sin(i + row),
      w: start + (63.25 - start) * f,
      y: 0.62 + 0.97 * f,
      size: [1.05, 0.27 + 0.07 * Math.cos(i * row), 1.07],
    });
  }
}
const stairU = -382.9;
for (const side of [-1, 1]) {
  const u = stairU + side * 1.37;
  if (side < 0) {
    stone(u, 57.81, -0.1, 0.34, 3.04, 1.06);
    box(u, 57.81, 0.96, 0.43, 3.04, 0.095, "limestone");
  } else {
    stone(u, 57.81, -0.1, 0.34, 3.04, 0.33);
    box(u, 57.81, 0.23, 0.42, 3.04, 0.07, "limestone");
  }
  const rail = stairU + side * 1.2;
  beam([rail, 59.27, 1.305], [rail, 57.95, 1.305], 0.055);
  box(rail, 57.95, 0.2, 0.055, 0.055, 1.105, "iron");
  stone(u, 62.36, 0.62, 0.54, 0.54, 1.35);
  box(u, 62.36, 1.97, 0.62, 0.62, 0.09, "limestone");
}
for (const u of [-395.53, -382.87])
  box(u, 13.54, -1.24, 10.2, 0.46, 1.26, "stone");
export const ZETA_TAU_ALPHA: Override = {
  family: "F7",
  recipe: "greek-mid",
  levels: 2,
  floorHeight: 3.6,
  wall: brick,
  trim: "white_column",
  roof: "gable",
  parapet: false,
  parts: [],
  confidence: "medium",
  needsPhoto: false,
  massing: {
    grid: 59.5,
    baseH: 0,
    volumes,
    slabs,
    doors,
    beams,
    windowCuts,
    fences,
    signs: [
      {
        axis: "w",
        flip: true,
        u: -386.85,
        w: 22.39,
        y0: 6.59,
        width: 2.25,
        height: 0.67,
        text: "ΖΤΑ",
        bg: "transparent",
        fg: "#171d28",
      },
    ],
    pavements: [
      {
        points: [
          [-391, 20],
          [-382.6, 20],
          [-382.6, 22.5],
          [-391, 22.5],
        ],
        tone: "patio",
        foundation: true,
        y: floor,
      },
      {
        points: [[-396.8, 53.9], [-381.65, 53.9], [-381.65, 56.45], ...edge],
        tone: "patio",
        foundation: true,
        y: floor,
      },
      {
        points: [
          [-381.7, 26.5],
          [-379, 26.5],
          [-379, 43.2],
          [-381.7, 43.2],
        ],
        tone: "paving",
        foundation: true,
        y: 0.14,
      },
    ],
    ramps: [
      ...beds,
      {
        u: [stairU - 1.2, stairU + 1.2],
        w: [62.63, 65.6],
        axis: "w",
        y: [1.53, 1.68],
        tone: "stone",
        foundation: true,
      },
      {
        u: [-390.38, -388.02],
        w: [13.79, 20],
        axis: "w",
        y: [0.02, floor],
        tone: "paving",
        foundation: true,
      },
      {
        u: [stairU - 1.2, stairU + 1.2],
        w: [56.43, 59.31],
        axis: "w",
        y: [floor, 0.22],
        tone: "patio",
        foundation: true,
      },
    ],
    walks: [
      { points: [[-389.2, 11.72], [-389.2, 8.5]], width: 2.42, tone: "sidewalk" },
    ],
    stairs: [
      {
        axis: "w",
        flip: true,
        u: -389.2,
        w: 13.8,
        width: 2.42,
        minW: 2.42,
        y0: -0.96,
        rise: 0.98,
        risers: 6,
        landing: 0.42,
        tread: 0.35,
        rails: true,
        bare: true,
      },
      {
        axis: "w",
        flip: true,
        u: stairU,
        w: 62.63,
        width: 2.4,
        minW: 2.4,
        y0: 0.22,
        rise: 1.31,
        cheekHeight: 0.42,
        cheekWidth: 0.34,
        light: true,
        risers: 8,
        tread: 0.36,
        landing: 0.84,
        brickCheeks: true,
        slopedCheeks: true,
        rails: true,
      },
    ],
    shrubs: [
      ...planting,
      ...[
        -390.85, -388.09, -387.42, -386.74, -386, -385.3, -384.6, -383.9,
        -383.2,
      ].map((u) => ({
        u,
        w: 19.63,
        size: [0.82, 0.7, 0.58] as [number, number, number],
      })),
    ],
  },
};
