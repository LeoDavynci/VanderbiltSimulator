// What the Chemistry lobby glazing looks out on: the pocket court to the west, the terrace and Molecular Biology to
// the east. Flat painted scenery on the lobby plan (centimeters, west at the top), heights in meters over the lobby
// floor. The campus itself is not loaded while someone is indoors. Seen in IMG_5733.
import type { PlanBackdrop, PlanBeam, PlanPoint, PlanPoint3 } from "../interiorPlan";

type Box = PlanBackdrop["boxes"][number];
type Prism = NonNullable<PlanBackdrop["prisms"]>[number];
type Color = Box["color"];
const box = (x0: number, x1: number, y0: number, y1: number, bottom: number, top: number, color: Color): Box => ({ rect: [x0, x1, y0, y1], y: bottom, h: top - bottom, color });
const count = (n: number) => Array.from({ length: n }, (_, i) => i);
const noise = (i: number, k: number) => (Math.sin(i * 12.9898 + k * 78.233) * 43758.5453 % 1 + 1) % 1;
const tint = ([r, g, b]: Color, k: number): Color => [r * k, g * k, b * k, 1];

const brick: Color = [0.7, 0.38, 0.28, 1], brickEast: Color = [0.68, 0.33, 0.24, 1], concrete: Color = [0.86, 0.8, 0.66, 1];
const pane: Color = [0.56, 0.61, 0.56, 1], shadow: Color = [0.13, 0.13, 0.11, 1], paving: Color = [0.88, 0.76, 0.56, 1];
const redBrick: Color = [0.7, 0.36, 0.28, 1], leaves: Color = [0.58, 0.47, 0.29, 1], lawn: Color = [0.55, 0.62, 0.26, 1];
const iron: Color = [0.1, 0.11, 0.13, 1], ashlar: Color = [0.8, 0.75, 0.64, 1], sky: Color = [1.3, 1.25, 1.2, 1];
const GROUND = -0.28;

/** A brick front along the plan's y (facing +x) or x (facing `out`), with strip windows between pale ribs. */
function front(axis: "x" | "y", at: number, out: 1 | -1, from: number, to: number, base: number, top: number, color: Color, storey = 4.4, bay = 420): Box[] {
  const layer = (a: number, b: number, depth: number, bottom: number, high: number, c: Color): Box => {
    const [n, f] = out > 0 ? [at - 60, at + depth] : [at - depth, at + 60];
    return axis === "x" ? box(a, b, n, f, bottom, high, c) : box(n, f, a, b, bottom, high, c);
  };
  const bays = Math.round((to - from) / bay), rows = Math.floor((top - base) / storey);
  return [
    layer(from, to, 0, base, top, color), layer(from, to, 14, top, top + 0.5, concrete),
    ...count(rows).flatMap((r) => {
      const y = base + r * storey + 2.1;
      return [layer(from, to, 2, y, y + 1.15, pane), layer(from, to, 9, y - 0.2, y, concrete), layer(from, to, 6, y + 1.15, y + 1.27, iron)];
    }),
    ...count(bays + 1).map((i) => { const c = from + (to - from) * i / bays; return layer(c - 14, c + 14, 18, base, top, concrete); }),
    ...count(bays).flatMap((i) => count(rows).flatMap((r) => [1, 2, 3].map((k) => {
      const c = from + (to - from) * (i + k / 4) / bays, y = base + r * storey + 2.1;
      return layer(c - 3, c + 3, 5, y, y + 1.15, iron);
    }))),
  ];
}

const ring = (x: number, y: number, rx: number, ry: number, turn: number, sides = 6): PlanPoint[] =>
  count(sides).map((j): PlanPoint => { const t = turn + j * Math.PI * 2 / sides; return [x + rx * Math.cos(t), y + ry * Math.sin(t)]; });
const stoneTone: Color = [0.7, 0.68, 0.56, 1], moss: Color = [0.56, 0.6, 0.43, 1];
const rock = (x: number, y: number, r: number, base: number, i: number, color = i % 3 ? stoneTone : moss): Prism[] => {
  const k = 0.82 + noise(i, 1) * 0.26, turn = noise(i, 2) * 3, h = r / 100 * (0.7 + noise(i, 3) * 0.5);
  return [
    { points: ring(x, y, r, r * 0.8, turn), y: base, h: h * 0.7, color: tint(color, k * 0.88) },
    { points: ring(x, y, r * 0.68, r * 0.52, turn), y: base + h * 0.7, h: h * 0.3, color: tint(color, k * 1.06) },
  ];
};

/** Evergreens are stacked ragged tiers. */
const evergreen = (x: number, y: number, height: number, r: number, seed: number): Prism[] => [
  { points: ring(x, y, 11, 11, 0), y: GROUND, h: height * 0.5, color: [0.34, 0.28, 0.23, 1] },
  ...count(11).flatMap((i): Prism[] => {
    const t = i / 11, wide = r * (1 - t * 0.85) * (0.7 + noise(seed, i) * 0.5);
    return count(3).map((j): Prism => {
      const a = noise(seed + j, i) * 6.3;
      return { points: ring(x + Math.cos(a) * wide * 0.55, y + Math.sin(a) * wide * 0.55, wide * 0.62, wide * 0.4, a, 5), y: GROUND + height * (0.2 + t * 0.78) + j * 0.08, h: height * 0.045, color: tint([0.4, 0.5, 0.24, 1], 0.7 + noise(j, i + seed) * 0.6) };
    });
  }),
];
/** Three orders of limbs, each leaning out from the one before. */
const bare = (x: number, y: number, height: number, spread: number, seed: number, bark: Color): PlanBeam[] => {
  const limb = (from: PlanPoint3, lean: number, length: number, rise: number, width: number, order: number, key: number): PlanBeam[] => {
    const to: PlanPoint3 = [from[0] + Math.cos(lean) * length, from[1] + Math.sin(lean) * length, from[2] + rise];
    const beam: PlanBeam = { from, to, size: [width, width], color: bark };
    if (!order) return [beam];
    return [beam, ...count(4).flatMap((i) => {
      const t = 0.45 + i * 0.18, turn = noise(key, i) - 0.5;
      const start: PlanPoint3 = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + rise * t];
      return limb(start, lean + (i % 2 ? 0.8 : -0.8) + turn, length * 0.55, rise * (0.45 + noise(key, i + 7) * 0.3), width * 0.5, order - 1, key * 3 + i);
    })];
  };
  const fork = GROUND + height * 0.3;
  return [{ from: [x, y, GROUND], to: [x, y, fork], size: [height * 0.022, height * 0.022], color: bark },
    ...count(5).flatMap((i) => limb([x, y, fork - i * height * 0.02], seed + i * 1.257, spread * 0.5, height * (0.36 + noise(seed, i) * 0.18), height * 0.011, 2, seed * 11 + i))];
};

const south = -130, stoneSide = 1232;
const west: Box[] = [
  // Entry walk with brick bands, the kerb of the rock bed and the plaza beyond.
  box(590, 2400, -2100, -10, GROUND - 0.1, GROUND, paving), ...[-560, -1240, -1660].map((y) => box(590, stoneSide, y - 24, y + 24, GROUND, GROUND + 0.004, redBrick)),
  box(-170, 590, -2100, -12, GROUND - 0.1, GROUND + 0.02, leaves), box(562, 592, -1300, -12, GROUND, 0.02, concrete), box(560, 594, -1300, -12, GROUND, -0.09, redBrick),
  box(-9000, 9000, -8600, -2100, GROUND - 0.2, GROUND - 0.02, [0.72, 0.62, 0.52, 1]),
  // South side: arched precast ground storey under brick with strip windows.
  box(south - 60, south, -2300, -20, GROUND, 3.2, concrete), ...count(6).flatMap((i) => {
    const y = -20 - i * 385;
    return [box(south, south + 3, y - 350, y - 35, GROUND + 0.3, 2.25, shadow), box(south, south + 3, y - 325, y - 60, 2.25, 2.45, shadow),
      ...count(9).map((k) => box(south + 3, south + 5, y - 340 + k * 35, y - 334 + k * 35, GROUND + 0.3, 2.2, [0.32, 0.33, 0.31, 1]))];
  }),
  ...front("y", south - 4, 1, -2300, -20, 3.2, 21, brick, 3.6, 380),
  // North side: the cut stone of the lecture hall, then the overhanging brick storeys.
  box(stoneSide, stoneSide + 60, -1650, -20, GROUND, 4.75, tint(ashlar, 0.8)),
  ...count(9).flatMap((r) => count(12).map((k) => {
    const a = -1650 + k * 140 + (r % 2) * 62, b = Math.min(-22, a + 137), y = GROUND + r * 0.56;
    return box(stoneSide - 2, stoneSide, a, b, y + 0.01, Math.min(4.75, y + 0.55), tint(ashlar, 0.9 + noise(r, k) * 0.2));
  })),
  box(stoneSide - 20, stoneSide + 60, -2050, -20, 4.75, 5.6, concrete), ...front("y", stoneSide, -1, -2050, -330, 5.6, 28, brick, 4.8, 430),
  ...front("x", -7600, 1, -2600, 3600, GROUND, 14.5, [0.72, 0.5, 0.45, 1], 3.6, 520),
  box(-9000, 10000, -9050, -9000, -1, 75, sky), box(-9050, -9000, -9000, 11000, -1, 75, sky), box(10000, 10050, -9000, 11000, -1, 75, sky),
];

const FRONT = 4330;
const biology = front("x", FRONT, -1, -900, 4200, 0.35, 20, brickEast, 3.85, 600);
const seatBench = (x: number, y: number, long: "x" | "y"): Box[] => {
  const [dx, dy] = long === "x" ? [96, 22] : [22, 96];
  return [box(x - dx, x + dx, y - dy, y + dy, 0.12, 0.19, [0.3, 0.27, 0.25, 1]), long === "x" ? box(x - dx, x + dx, y + dy - 4, y + dy, 0.26, 0.62, [0.33, 0.3, 0.27, 1]) : box(x + dx - 4, x + dx, y - dy, y + dy, 0.26, 0.62, [0.33, 0.3, 0.27, 1])];
};
const lampPost = (x: number, y: number): Box[] => [box(x - 7, x + 7, y - 7, y + 7, GROUND, 3.55, iron), box(x - 34, x + 34, y - 34, y + 34, 3.62, 3.74, iron), box(x - 15, x + 15, y - 15, y + 15, 3.48, 3.62, [0.8, 0.8, 0.76, 1])];
const east: Box[] = [
  box(-3400, 4600, 1640, 2085, GROUND - 0.1, -0.24, paving), box(885, 1200, 1642, 1860, -0.24, -0.1, tint(paving, 0.95)), box(905, 1130, 1646, 1760, -0.1, -0.09, [0.2, 0.2, 0.21, 1]),
  box(300, 775, 2085, 3600, GROUND - 0.1, -0.25, redBrick), box(-950, 300, 2085, 3600, GROUND - 0.1, -0.2, leaves), box(775, 1021, 2085, 3600, GROUND - 0.1, -0.2, leaves),
  box(-3400, 4600, 3600, 3720, GROUND - 0.1, -0.24, redBrick), box(-3400, 4600, 3720, 5600, GROUND - 0.1, -0.22, lawn), box(1021, 4600, 2085, 3600, GROUND - 0.1, -0.21, tint(lawn, 0.9)), box(-3400, -950, 2085, 3600, GROUND - 0.1, -0.25, redBrick),
  ...biology, box(-900, 4200, FRONT - 24, FRONT, GROUND, 0.35, concrete),
  // The pale glass link and white entrance canopy south of it, and the brick wing closing the court.
  box(-1700, -900, 5180, 5240, 0.6, 32, [0.83, 0.87, 0.86, 1]), ...count(7).flatMap((r) => [box(-1700, -900, 5174, 5180, 5.6 + r * 4.1, 7.9 + r * 4.1, [0.62, 0.76, 0.74, 1]), box(-1700, -900, 5172, 5180, 5.2 + r * 4.1, 5.5 + r * 4.1, [0.97, 0.98, 0.97, 1])]),
  box(-1680, -920, 5160, 5180, 1.1, 4.2, [0.22, 0.27, 0.28, 1]), box(-1720, -880, 4720, 5200, 4.3, 4.75, [0.94, 0.94, 0.92, 1]), ...count(5).map((i) => box(-1600, -1000, 4700 + i * 34, 4990, GROUND + i * 0.28, GROUND + 0.28 + i * 0.28, concrete)),
  ...front("y", -1720, 1, 2600, 5200, 0.3, 17, tint(brickEast, 0.95), 3.9, 520),
  // Rail along the planted beds, benches, bins and lamps.
  box(-945, 520, 2085, 2090, 0.6, 0.66, iron), ...count(11).map((i) => box(-945 + i * 146, -941 + i * 146, 2085, 2090, GROUND, 0.62, iron)),
  ...[[755, 2610, "y"], [755, 2940, "y"], [755, 3270, "y"], [340, 2370, "y"], [340, 2900, "y"], [340, 3350, "y"]].flatMap(([x, y, d]) => seatBench(Number(x), Number(y), d as "x" | "y")),
  ...[2330, 2400].flatMap((y, i) => [box(751, 803, y, y + 54, GROUND, 0.92, [0.16, 0.17, 0.18, 1]), box(747, 751, y + 6, y + 48, 0.6, 0.8, i ? [0.3, 0.31, 0.32, 1] : [0.12, 0.4, 0.7, 1])]),
  ...lampPost(-70, 2128), ...lampPost(865, 3215), ...lampPost(1599, 2155),
  box(-9000, 10000, 9000, 9050, -1, 75, sky), box(-9000, 10000, 5600, 9000, -0.5, -0.3, lawn),
  // Clipped growth in the beds.
  ...count(46).map((i) => { const x = -900 + noise(i, 4) * 1150, y = 2180 + noise(i, 5) * 1350, r = 14 + noise(i, 6) * 26; return box(x - r, x + r, y - r, y + r, -0.2, -0.1 + noise(i, 7) * 0.25, tint([0.42, 0.5, 0.24, 1], 0.75 + noise(i, 8) * 0.5)); }),
];

const prisms: Prism[] = [
  // Cobbles in the pocket court, their edge stones smaller, and the spill along the terrace rail.
  ...count(120).flatMap((i) => rock(-85 + (i % 8) * 84 + noise(i, 11) * 34, -95 - Math.floor(i / 8) * 82 - noise(i, 12) * 34, 34 + noise(i, 13) * 20, GROUND, i)),
  ...count(34).flatMap((i) => rock(255 - i * 34, 2115 + noise(i, 14) * 55, 15 + noise(i, 15) * 16, -0.24, i, [0.66, 0.6, 0.5, 1])),
  // Octagonal brick columns outside the east glazing.
  ...[0, 1220].flatMap((x): Prism[] => [
    { points: ring(x, 1704, 95, 95, Math.PI / 8, 8), y: GROUND - 0.1, h: 0.62, color: [0.82, 0.79, 0.71, 1] },
    { points: ring(x, 1704, 91, 91, Math.PI / 8, 8), y: 0.23, h: 3, color: tint(brickEast, 0.92) }, { points: ring(x, 1704, 100, 100, Math.PI / 8, 8), y: 3.23, h: 1.7, color: [0.8, 0.77, 0.68, 1] },
    ...count(14).map((k): Prism => ({ points: ring(x, 1704, 91.6, 91.6, Math.PI / 8, 8), y: 0.34 + k * 0.2, h: 0.018, color: [0.72, 0.62, 0.56, 1] })),
  ]),
  ...evergreen(230, -1280, 8.6, 200, 1), ...evergreen(900, -4300, 11, 330, 4), ...evergreen(-350, -4600, 10, 300, 9),
  ...evergreen(1250, 3150, 8, 230, 14), ...evergreen(-700, 3050, 12, 300, 18), ...evergreen(-350, 3500, 13, 330, 23),
];

const beams: PlanBeam[] = [
  ...bare(1050, -3500, 11, 330, 3, [0.45, 0.38, 0.34, 1]), ...bare(150, -3900, 12, 380, 8, [0.45, 0.38, 0.34, 1]),
  ...bare(450, 2160, 5.2, 170, 2, [0.72, 0.66, 0.6, 1]), ...bare(-250, 2560, 6, 210, 6, [0.72, 0.66, 0.6, 1]), ...bare(960, 2750, 5.4, 190, 11, [0.74, 0.69, 0.62, 1]), ...bare(1500, 2420, 6, 200, 17, [0.72, 0.66, 0.6, 1]),
  ...bare(-1050, 3900, 10, 320, 21, [0.42, 0.36, 0.32, 1]),
];

export const courtBackdrop: PlanBackdrop = { boxes: [...west, ...east], prisms, beams, sun: [-0.5, -0.25, 0.8], shade: 0.84 };
