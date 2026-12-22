import { waveSection } from "../waveRoof";
import type { Massing, Override, SlabTone, WaveRoof } from "../buildingSpecs";

// The camera-facing side of IMG_6177 is +w. Offset all details from the
// centre of the roof so the bowed canopies stay aligned with their supports.
const roof: WaveRoof = {
  u: -371.1,
  w: 90.8,
  halfWidth: 11.8,
  halfDepth: 11.1,
  shoulder: 4.9,
  rise: 1.27,
  canopyHalfWidth: 6.55,
  projection: 4.05,
};
const U = roof.u,
  W = roof.w,
  floor = 1.46,
  end = roof.halfDepth - 1.15;
const wall = "brick_nphc_brown";
const slabs: NonNullable<Massing["slabs"]> = [],
  beams: NonNullable<Massing["beams"]> = [];
const doors: NonNullable<Massing["doors"]> = [],
  signs: NonNullable<Massing["signs"]> = [];
const shrubs: NonNullable<Massing["shrubs"]> = [];
function box(
  x: number,
  z: number,
  y: number,
  a: number,
  b: number,
  h: number,
  tone: SlabTone,
) {
  slabs.push({
    u: [U + x - a / 2, U + x + a / 2],
    w: [W + z - b / 2, W + z + b / 2],
    y0: y,
    h,
    tone,
    ...(tone === "brick" ? { facade: wall } : {}),
  });
}
function hedge(x: number, z: number, size: number) {
  shrubs.push({ u: U + x, w: W + z, size: [size, size * 0.87, size] });
}
function chair(x: number, z: number, side: number) {
  for (const dx of [-0.285, 0.285]) {
    for (const dz of [-0.24, 0.24])
      box(x + dx, z + dz, floor, 0.068, 0.07, 0.45, "iron");
    box(x + dx, z, floor + 0.44, 0.075, 0.09, 0.19, "iron");
    box(x + dx, z, floor + 0.63, 0.09, 0.69, 0.05, "deck");
  }
  box(x, z, floor + 0.4, 0.61, 0.55, 0.065, "deck");
  slabs[slabs.length - 1]!.sit = {
    face: side === 1 ? "+w" : "-w",
    height: 0.465,
  };
  for (let i = -2; i <= 2; i++) {
    const u = U + x + i * 0.108;
    beams.push({
      from: [u, W + z - side * 0.23, floor + 0.42],
      to: [u, W + z - side * 0.39, floor + 1.09 - Math.abs(i) * 0.033],
      width: 0.095,
      depth: 0.05,
      tone: "iron",
    });
  }
}
for (const side of [-1, 1]) {
  const front = side === 1;
  // Recessed glazing, continuous transom and paired entrance doors.
  const line = side * end;
  const doorX = -5.45;
  const face = { axis: "w" as const, flip: !front };
  // IMG_6077 and IMG_6081 show separate single leaves at the lawn ends.
  const entrances = front ? [doorX] : [-6.5, 6.5];
  for (const x of entrances)
    doors.push({
      ...face,
      u: U + x,
      w: W + line,
      y: floor,
      width: front ? 1.87 : 0.91,
      height: 2.33,
      visual: false,
    });
  for (let i = -9; i < 9; i++) {
    const x = i + 0.5;
    const knee = !front && Math.abs(x) < 3;
    const signPier = !front && x === -5.5;
    const lawnDoor = !front && entrances.includes(x);
    const sill = knee && i !== -3 ? 3.81 : floor;
    if (knee || signPier) box(x, line, 0.12, 1, 0.14, 3.73, "brick");
    else if (!lawnDoor)
      box(x, line, floor, 1, 0.085, 3.85 - floor,
        Math.abs(x) < 4 || !front ? "bcmGlass" : "garlandPane");
    box(
      x,
      line,
      3.85,
      1,
      0.085,
      1.05,
      "garlandGlass",
    );
    const height = waveSection(roof, i).y;
    box(
      i,
      line + side * 0.07,
      sill,
      0.053,
      0.086,
      height - sill,
      "garlandMetal",
    );
  }
  box(0, line + side * 0.08, 3.81, 18, 0.095, 0.065, "garlandMetal");
  if (front) box(0, line + 0.055, floor, 18, 0.095, 0.08, "stone");
  const frame = line + side * 0.14;
  for (const center of entrances) {
    const half = front ? 0.98 : 0.5;
    for (const dx of front ? [-half, 0, half] : [-half, half])
      box(center + dx, frame, floor, 0.09, 0.1, 2.38, "iron");
    box(center, frame, floor + 2.27, half * 2 + 0.09, 0.1, 0.11, "iron");
    box(center, frame, floor, half * 2 + 0.09, 0.16, 0.035, "garlandMetal");
    for (const dx of front ? [-0.49, 0.49] : [0]) {
      const x = center + dx;
      // The vertical pull sits on the latch edge, clear of the inset glass.
      const pull = front ? center + Math.sign(dx) * 0.13 : center - Math.sign(center) * 0.35;
      box(x, line + side * 0.12, floor + 0.16, 0.92, 0.04, 0.78, "bcmGlass");
      box(x, line + side * 0.12, floor + 1.04, 0.92, 0.04, 1.23, "towerGlassPale");
      box(x, frame, floor + 0.035, 0.92, 0.1, 0.125, "iron");
      box(x, frame, floor + 0.94, 0.92, 0.1, 0.1, "iron");
      for (const y of [0.99, 1.4])
        box(pull, line + side * 0.21, floor + y, 0.048, 0.15, 0.048, "garlandMetal");
      box(pull, line + side * 0.275, floor + 0.96, 0.045, 0.045, 0.52, "garlandMetal");
    }
  }
  for (const x of [-5.94, 5.94]) {
    box(x, side * 12.84, floor, 0.21, 0.22, 3.1, "white");
    box(x, side * 12.84, 4.53, 0.36, 0.36, 0.14, "limestone");
  }
  for (const x of [-8.82, 8.82]) {
    box(x, side * end, 0, 3.35, 0.15, 3.99, "brick");
    box(x, line + side * 0.055, 3.99, 3.35, 0.12, 0.79, "garlandPane");
    box(x, line + side * 0.09, 3.96, 3.4, 0.14, 0.08, "stone");
  }
  const label = front ? -3.41 : -5.5;
  box(
    label,
    line + side * 0.145,
    front ? floor : 3.14,
    front ? 2.08 : 0.94,
    0.105,
    front ? 2.35 : 0.5,
    "iron",
  );
  signs.push({
    ...face,
    u: U + label,
    w: W + line + side * 0.22,
    y0: front ? 2.87 : 3.17,
    width: front ? 1.89 : 0.92,
    height: front ? 0.78 : 0.44,
    fontScale: 1.65,
    text: "BCM",
    subtitle: "at Vanderbilt Place",
    bg: "#20232a",
    fg: "#f2e9d9",
  });
  for (const x of [-4.72, -1.85, 1.85, 4.72]) {
    box(
      x,
      side * 10.55,
      4.23,
      0.021,
      0.021,
      waveSection(roof, x).y - 4.23,
      "iron",
    );
    box(x, side * 10.55, 4, 0.245, 0.245, 0.245, "festoon");
  }
  for (let i = 0; i < 4; i++)
    chair((front ? 0.22 : -1.96) + i * 1.07, side * 10.94, side);

  // Exposed joists, dark soffit, rainwater pipes and planting along the brick sides.
  for (const x of [-8.76, 8.76])
    box(x, side * 10.29, 4.71, 4.3, 0.54, 0.18, "garlandBronze");
  box(side * 12.41, 0, 0, 0.18, 20.6, 0.89, "stone");
  box(side * 11.06, 0, 4.79, 1.43, 22.16, 0.1, "garlandBronze");
  for (let i = -5; i <= 5; i++) {
    const z = i * 1.97;
    box(side * 11.07, z, 4.54, 1.38, 0.13, 0.25, "stone");
    if (i % 2 === 0 || Math.abs(i) === 5)
      box(side * 10.58, z, 0, 0.14, 0.135, 4.57, "limestone");
    if (Math.abs(i) === 5) {
      beams.push({
        from: [U + side * 10.58, W + z, 4.03],
        to: [U + side * 11.68, W + z, 4.56],
        width: 0.104,
        depth: 0.106,
        tone: "white",
      });
      box(side * 11.68, z, 4.51, 0.104, 0.105, 0.39, "white");
    }
  }
  for (let i = -7; i <= 7; i++)
    if (i !== -5) hedge(side * 11.36, i * 1.34, 1.37);
  for (const x of [-9.95, -8.64, -7.3, 7.27, 8.45, 9.6])
    hedge(x, side * 10.94, 1);
  box(side * 10.98, -7.08, 0, 0.95, 1.56, 1.94, "garlandMetal");
  for (let i = 0; i < 7; i++)
    box(side * 11.47, -7.08, 1.02 + i * 0.11, 0.055, 1.26, 0.044, "slate");
}
// Chimney and utility screens at the lawn end.
box(7.74, -6.4, 4.88, 1.07, 1.24, 0.85, "slate");
box(7.74, -6.4, 5.73, 0.77, 0.96, 0.34, "iron");
box(7.74, -6.4, 6.07, 1.24, 1.38, 0.09, "slate");
for (const x of [-8.95, -6.93])
  box(x, -13.83, 0, 1.69, 1.18, 1.41, "recScreen");
for (const x of [-4.58, 0.1, 4.58]) {
  box(x, -13.87, floor, 2.68, 0.45, 0.54, "stone");
  box(x, -14.11, floor + 0.24, 0.26, 0.03, 0.11, "festoon");
}
// IMG_6081: the graded lawn follows the central ramp between the low walls.
for (const side of [-1, 1])
  for (let i = 0; i < 9; i++)
    hedge(side * 7.28, -15.1 - i * 1.15, 1.39 - i * 0.047);
export const BCM: Override = {
  family: "F11",
  recipe: "greek-east",
  levels: 1,
  floorHeight: 3.44,
  wall,
  trim: "limestone",
  roof: "flat",
  parapet: false,
  parts: [],
  confidence: "medium",
  needsPhoto: false,
  massing: {
    grid: 58,
    baseH: 0,
    waveRoof: roof,
    slabs,
    doors,
    shrubs,
    signs,
    beams,
    volumes: [
      {
        u: [U - 10.48, U + 10.48],
        w: [W - end + 0.06, W + end - 0.06],
        eave: 4.82,
        roof: "flat",
        facade: wall,
        bands: [],
        plainRoof: true,
      },
    ],
    pavements: [
      {
        points: [
          [U - 7.15, W + end - 0.05],
          [U + 7.15, W + end - 0.05],
          [U + 7.15, W + 15.26],
          [U - 7.15, W + 15.26],
        ],
        tone: "patio",
        finish: "aggregate",
        foundation: true,
        y: floor,
      },
      {
        points: [
          [U - 6.72, W - end + 0.05],
          [U + 6.72, W - end + 0.05],
          [U + 6.72, W - 14.17],
          [U - 6.72, W - 14.17],
        ],
        tone: "patio",
        foundation: true,
        y: floor,
      },
    ],
    stairs: [
      {
        u: U + 6.72,
        w: W - 12.45,
        axis: "u",
        width: 2.2,
        minW: 2.2,
        y0: 0.17,
        rise: floor - 0.17,
        risers: 7,
        tread: 0.36,
        landing: 0.43,
        bare: true,
        tone: "patio",
      },
    ],
    ramps: [
      { u: [U - 3.2, U - 1.28], w: [64, W - 14.17], axis: "w",
        y: [-0.55, floor], tone: "paving" },
      {
        u: [U - 5.5, U - 2.75],
        w: [W + 15.26, W + 19],
        y: [floor, 1.51],
        axis: "w",
        tone: "paving",
        foundation: true,
      },
    ],
    walks: [
      {
        points: [
          [U + 8.75, W - 12.45],
          [U + 10.55, W - 12.45],
          [-354.85, 77.65],
        ],
        width: 2.2,
      },
      {
        points: [
          [U - 4.1, W + 19],
          [U - 3.8, 113.45],
          [U - 0.28, 117.85],
        ],
        width: 2.75,
      },
      {
        points: [
          [U + 7.05, W + 14.1],
          [-359.2, 105.9],
          [-353.4, 108],
        ],
        width: 2.42,
      },
      {
        points: [
          [U - 2.24, 64.3],
          [U - 2.24, 62.45],
          [-355.6, 62.5],
        ],
        width: 1.92,
      },
    ],
  },
};
