// What the Owen lounge looks out on: the round court with the old brick hall, its glazed link and stair bay, and the glass on the far side of
// the ring. Flat painted scenery, heights in meters over the lounge floor. The campus itself is not loaded while someone is indoors.
import type { PlanBackdrop, PlanBeam, PlanPoint } from "../interiorPlan";
import { count, onRing, px, quad, RING, type Color } from "./owenFrame";

type Prism = NonNullable<PlanBackdrop["prisms"]>[number];
const brick: Color = [0.78, 0.42, 0.27, 1], slate: Color = [0.42, 0.43, 0.46, 1], frame: Color = [0.95, 0.95, 0.93, 1], pane: Color = [0.3, 0.38, 0.42, 1];
const aggregate: Color = [0.74, 0.65, 0.53, 1], band: Color = [0.88, 0.83, 0.74, 1], lawn: Color = [0.4, 0.5, 0.22, 1], bark: Color = [0.38, 0.3, 0.24, 1];
const sky: Color = [1.15, 1.2, 1.28, 1], green: Color = [0.12, 0.42, 0.36, 1];
const GROUND = -0.2, COURT = -0.1;

const noise = (i: number, k: number): number => (Math.sin(i * 12.9898 + k * 78.233) * 43758.5453 % 1 + 1) % 1;
const circle = ([x, y]: PlanPoint, r: number, sides: number, turn = 0): PlanPoint[] =>
  count(sides).map((i): PlanPoint => [x + r * 100 * Math.cos(turn + i / sides * 2 * Math.PI), y + r * 100 * Math.sin(turn + i / sides * 2 * Math.PI)]);
const slab = (points: PlanPoint[], y0: number, y1: number, color: Color): Prism => ({ points, y: y0, h: y1 - y0, color });

// The old hall's frame in the exterior fit: a north east along it, b toward the court.
const HALL = { centre: [247.35, 64.55], turn: -36.6 * Math.PI / 180 } as const;
const hall = (a: number, b: number): PlanPoint =>
  px(HALL.centre[0] + a * Math.cos(HALL.turn) - b * Math.sin(HALL.turn), HALL.centre[1] + a * Math.sin(HALL.turn) + b * Math.cos(HALL.turn));
const hallBox = (a0: number, a1: number, b0: number, b1: number, y0: number, y1: number, color: Color): Prism => slab([hall(a0, b0), hall(a1, b0), hall(a1, b1), hall(a0, b1)], y0, y1, color);
/** Glass with a white grid on the line from p to q. */
const grid = (p: PlanPoint, q: PlanPoint, y0: number, y1: number, across: number, up: number): PlanBeam[] => [
  ...count(across + 1).map((i): PlanBeam => {
    const t = i / across, x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t;
    return { from: [x, y, y0], to: [x, y, y1], size: [0.09, 0.09], color: frame };
  }),
  ...count(up + 1).map((i): PlanBeam => ({ from: [...p, y0 + (y1 - y0) * i / up], to: [...q, y0 + (y1 - y0) * i / up], size: [0.09, 0.09], color: frame })),
];

const FACE = 5.4; // the hall's court side
const windows = [0.3, 2.6, 4.9, 7.2].flatMap((a) => [[0.3, 3], [5.2, 7.6]].flatMap(([y0 = 0, y1 = 0]) => [
  hallBox(a - 0.08, a + 1.33, FACE, FACE + 0.02, y0 - 0.08, y1 + 0.08, frame), hallBox(a, a + 1.25, FACE + 0.02, FACE + 0.04, y0, y1, pane),
]));
const bay: PlanPoint[] = [[-2.4, -1], [-1, -2.4], [1, -2.4], [2.4, -1], [2.4, 1], [1, 2.4], [-1, 2.4], [-2.4, 1]].map(([a = 0, b = 0]) => hall(a - 4.5, b + 11.8));
const oldHall: Prism[] = [
  hallBox(-9.9, 9.3, -FACE, FACE, GROUND, 11.3, brick),
  ...count(8).map((i) => hallBox(-10.1, 9.4, -(FACE + 0.3) * (1 - i / 8), (FACE + 0.3) * (1 - i / 8), 11.3 + i * 0.65, 11.95 + i * 0.65, slate)),
  ...windows,
  hallBox(-9.9, -1.6, FACE, 9.4, GROUND, 8.1, pane), hallBox(-10, -1.5, FACE, 9.5, 8.1, 8.5, frame),
  slab(bay, GROUND, 2.3, frame), slab(bay, 2.3, 9.1, pane), slab(bay, 9.1, 9.6, frame),
];
const oldHallGrid = [
  ...grid(hall(-1.6, 9.42), hall(-9.9, 9.42), GROUND, 8.1, 8, 7), ...grid(hall(-1.58, FACE), hall(-1.58, 9.4), GROUND, 8.1, 4, 7),
  ...bay.flatMap((p, i) => grid(p, bay[(i + 1) % bay.length]!, 2.3, 9.1, 2, 6)),
];

// The rest of the ring: curtain glass, a pale roof band and the brick storey set back over it.
const FAR = count(29).map((i) => RING.to + 0.3 + i * RING.step);
/** The glass leaves the circle toward the west wing. */
const farGlass = (deg: number): number => RING.glass + Math.max(0, deg - 100) / 69 * 4.2;
const farRing: Prism[] = FAR.flatMap((a) => {
  const b = a + RING.step, at = (out: number): PlanPoint[] => [onRing(farGlass(a) + out, a), onRing(farGlass(a) + out + 0.4, a), onRing(farGlass(b) + out + 0.4, b), onRing(farGlass(b) + out, b)];
  return [
    slab(at(0.1), GROUND, 8.2, pane), slab(at(0), 8.2, 8.7, frame), slab(at(1.2), 8.7, 9.7, [0.86, 0.86, 0.83, 1]),
    ...(b < 145 ? [slab(quad(24.6, 25, a, b), 8.2, 14.3, brick), slab(quad(24.5, 24.6, a + 1.5, a + 3.5), 10.6, 12.2, pane)] : []),
  ];
});
const farGrid = FAR.flatMap((a) => grid(onRing(farGlass(a) + 0.05, a), onRing(farGlass(a + RING.step) + 0.05, a + RING.step), GROUND, 8.2, 1, 6));

/** A small court tree: a few stems under a loose crown. */
const crown = (at: PlanPoint, height: number, spread: number, seed: number): Prism[] => count(26).map((i): Prism => {
  const t = noise(seed, i), turn = noise(i, seed + 3) * 6.3, wide = spread * (0.35 + 0.65 * Math.sin(Math.PI * (0.15 + t * 0.8))), away = wide * Math.sqrt(noise(seed + 7, i));
  const k = 0.75 + noise(i, seed + 11) * 0.5;
  return slab(circle([at[0] + Math.cos(turn) * away * 100, at[1] + Math.sin(turn) * away * 100], spread * (0.26 + noise(i, seed + 5) * 0.14), 7, turn),
    height * (0.36 + t * 0.58), height * (0.36 + t * 0.58) + 0.35 + noise(i, seed) * 0.3, [0.36 * k, 0.52 * k, 0.2 * k, 1]);
});
const stems = ([x, y]: PlanPoint, height: number, spread: number, seed: number): PlanBeam[] => count(4).map((i): PlanBeam => {
  const turn = seed + i * 1.6;
  return { from: [x, y, COURT], to: [x + Math.cos(turn) * spread * 45, y + Math.sin(turn) * spread * 45, height * 0.75], size: [0.11, 0.11], color: bark };
});
const TREES: readonly (readonly [at: PlanPoint, height: number, spread: number])[] = [
  [onRing(10.4, -32), 7.6, 2.4], [onRing(10.8, 6), 6.8, 2.2], [onRing(10.6, 60), 7.2, 2.3], [onRing(10.4, 132), 7.4, 2.4], [hall(3.6, 7.6), 2.6, 1.3],
  [px(255, 44), 11, 3.8], [px(262.5, 40), 13, 4.4], [px(270, 43), 10, 3.6], [px(246, 42), 12, 4],
];

const table = (at: PlanPoint): Prism[] => [slab(circle(at, 0.6, 14), 0.6, 0.65, green), slab(circle(at, 0.05, 6), COURT, 0.6, green),
  ...count(4).map((i) => slab(circle([at[0] + Math.cos(i * 1.57 + 0.8) * 95, at[1] + Math.sin(i * 1.57 + 0.8) * 95], 0.2, 8), 0.3, 0.35, green))];

const [x0, y0] = px(205, 28), [x1, y1] = px(300, 125);
const middle = px(...RING.centre);
export const owenBackdrop: PlanBackdrop = {
  boxes: [
    { rect: [x0, x1, y0, y1], y: GROUND - 0.4, h: 0.4, color: lawn },
    { rect: [x0, x1, y0 - 50, y0], y: -1, h: 41, color: sky }, { rect: [x0, x1, y1, y1 + 50], y: -1, h: 41, color: sky },
    { rect: [x0 - 50, x0, y0, y1], y: -1, h: 41, color: sky }, { rect: [x1, x1 + 50, y0, y1], y: -1, h: 41, color: sky }, { rect: [x0, x1, y0, y1], y: 40, h: 0.5, color: sky },
    // The brick porch outside the red doors, and the walk up to it.
    ...[[259.2, 259.75], [262.85, 263.4]].map(([a = 0, b = 0]) => ({ rect: [px(a, 0)[0], px(b, 0)[0], px(0, 53.7)[1], px(0, 55.9)[1]] as const, y: GROUND, h: 4.3, color: brick })),
    { rect: [px(259, 0)[0], px(263.6, 0)[0], px(0, 53.5)[1], px(0, 55.95)[1]], y: GROUND + 4.3, h: 0.2, color: slate },
    { rect: [px(258, 0)[0], px(265, 0)[0], px(0, 46)[1], px(0, 55.9)[1]], y: GROUND, h: 0.08, color: aggregate },
  ],
  prisms: [
    slab(circle(middle, 15.3, 48), GROUND, COURT, aggregate), slab(circle(middle, 12.9, 48), COURT, COURT + 0.012, band), slab(circle(middle, 12.55, 48), COURT, COURT + 0.024, aggregate), slab(circle(middle, 11.3, 40), COURT, COURT + 0.05, lawn),
    ...oldHall, ...farRing, ...[-26, 40, 78].flatMap((deg) => table(onRing(13.9, deg))),
    ...TREES.flatMap(([at, height, spread], i) => crown(at, height, spread, i + 1)),
  ],
  beams: [...oldHallGrid, ...farGrid, ...TREES.flatMap(([at, height, spread], i) => stems(at, height, spread, i))],
  sun: [-0.35, 0.5, 0.8],
  shade: 0.78,
};
