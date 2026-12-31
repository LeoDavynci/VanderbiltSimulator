// The servery of the Zeppos College dining hall, one public room in the east wing. The rest of the college stays shut.
// There is no floor plan: the walls come from the footprint (shared/zepposFit.ts), the bays, heights and finishes from one 2021 panorama.
// The plan is in meters: x runs from the kitchen toward the court windows, y away from the dining hall, so (x, y) is grid (u -412.6 - x, w -90 - y).
// Seen: vault, ribs, lunettes, tile, floor, counters, lamps, arch, side door, kitchen hood. Guessed: what stands in the kitchen and how
// deep it is, the far end of the window bay, and all of the dining hall past the arch, which is only a view.
import type { InteriorPlan, PlanBackdrop, PlanBeam, PlanFixture, PlanPanel, PlanPoint, PlanPoint3, PlanPrism, PlanTube, PlanWall } from "../interiorPlan";

type Color = PlanFixture["color"];
type Range = readonly [number, number];
const plaster: Color = [0.93, 0.92, 0.89, 1], stone: Color = [0.72, 0.68, 0.6, 1], glaze: Color = [0.9, 0.89, 0.85, 1], iron: Color = [0.05, 0.05, 0.055, 1];
const steel: Color = [0.6, 0.6, 0.59, 1], darkSteel: Color = [0.3, 0.3, 0.31, 1], paleSteel: Color = [0.76, 0.76, 0.75, 1], black: Color = [0.07, 0.07, 0.075, 1];
const wood: Color = [0.25, 0.15, 0.09, 1], darkWood: Color = [0.15, 0.09, 0.06, 1], bowl: Color = [1, 0.95, 0.84, 1], daylight: Color = [0.62, 0.78, 1, 1], paper: Color = [0.88, 0.86, 0.8, 1];

/** Lines across the room: back wall, faces of the piers and of the arched wall, the glass, and the outside. */
const BACK = -6.9, PIER = 2.45, ARCHED = 2.82, GLASS = 2.99, OUTER = 3.15;
/** Lines along it: the wall to the dining hall and the end of the kitchen. */
const HALL = -7.6, END = 10.2;
const STOREY = 4.3, TILED = 2, SEAT = 0.5;
/** Middles of the court bays from the dining end. The fourth door leads out, and each lines up with an opening of the exterior fit. */
const BAYS = [{ y: -3.9, door: true }, { y: -1 }, { y: 2 }, { y: 4.9, door: true }, { y: 7.8 }] as const;
const HALF = 1.04; // half a bay between its piers
const RIBS = [-5.4, -2.45, 0.5, 3.4, 6.4] as const;

const box = (x: Range, y: Range, low: number, top: number, color: Color, surface: PlanFixture["surface"] = "detail"): PlanFixture =>
  ({ rect: [x[0], x[1], y[0], y[1]], y: low, h: top - low, color, surface });
const times = <T>(n: number, make: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => make(i));
const around = (at: number, half: number): Range => [at - half, at + half];

// The vault: flat in the middle, one slope to the back wall and one to the court, which the lunettes over the bays cut into.
const CROWN = { height: 3.98, back: -4, court: 0 }, SPRING = { height: 2.5, back: 2.9 }, TIP = 0.75;
const courtSlope = (CROWN.height - SPRING.height) / PIER;
const vaultAt = (x: number): number => CROWN.height - courtSlope * x;
/** Height of a pointed arch, 0 at t = 1 and 1 in the middle. */
const pointed = (t: number): number => Math.sqrt(Math.max(0, 4 - (1 + Math.abs(t)) ** 2) / 3);
/** From one springing to the other, closer together where the arch is steep. */
const STEPS = 7, SIDE = times(STEPS + 1, (i) => 1 - 2 * Math.cos(i / STEPS * Math.PI / 3)), STATIONS = [...SIDE.slice(0, -1), 0, ...SIDE.slice(0, -1).map((t) => -t).reverse()];
interface Arch { half: number; spring: number; rise: number }
const LIGHT: Arch = { half: 0.95, spring: 2.2, rise: 0.8 }, SURROUND: Arch = { half: HALF, spring: 2.2, rise: 0.96 }, LUNETTE: Arch = { half: HALF, spring: SPRING.height, rise: 0.75 };

const panel = (color: Color, ...points: PlanPoint3[]): PlanPanel => ({ color, points });
/** Strips between two lines of points, one panel to each pair of stations. */
const strips = (color: Color, a: (t: number) => PlanPoint3, b: (t: number) => PlanPoint3): PlanPanel[] =>
  STATIONS.slice(1).map((t, i) => panel(color, a(STATIONS[i]!), a(t), b(t), b(STATIONS[i]!)));
const vault: PlanPanel[] = [
  panel(plaster, [CROWN.back, HALL, CROWN.height], [CROWN.court, HALL, CROWN.height], [CROWN.court, END, CROWN.height], [CROWN.back, END, CROWN.height]),
  panel(plaster, [BACK, HALL, SPRING.back], [CROWN.back, HALL, CROWN.height], [CROWN.back, END, CROWN.height], [BACK, END, SPRING.back]),
  // Between the lunettes the court slope comes down whole.
  ...[HALL, ...BAYS.map((b) => b.y + HALF)].map((from, i) => {
    const to = i < BAYS.length ? BAYS[i]!.y - HALF : END;
    return panel(plaster, [CROWN.court, from, CROWN.height], [CROWN.court, to, CROWN.height], [PIER, to, SPRING.height], [PIER, from, SPRING.height]);
  }),
  ...BAYS.flatMap(({ y }) => {
    const curve = (x: number, { half, spring, rise }: Arch) => (t: number): PlanPoint3 => [x, y + t * half, spring + rise * pointed(t)];
    const groin = (t: number): PlanPoint3 => {
      const height = SPRING.height + (vaultAt(TIP) - SPRING.height) * pointed(t);
      return [(CROWN.height - height) / courtSlope, y + t * HALF, height];
    };
    return [
      ...strips(plaster, (t) => [CROWN.court, y + t * HALF, CROWN.height], groin),
      ...strips(plaster, groin, curve(ARCHED, LUNETTE)), ...strips(plaster, curve(ARCHED, LUNETTE), curve(ARCHED, SURROUND)),
      ...strips(stone, curve(ARCHED, SURROUND), curve(ARCHED, LIGHT)), ...strips(stone, curve(ARCHED, LIGHT), curve(OUTER, LIGHT)),
    ];
  }),
];
const ribs: PlanBeam[] = RIBS.flatMap((y) => ([[0.5, 0.12, 0], [0.32, 0.12, -0.07]] as const).flatMap(([wide, deep, drop]) => {
  const line: PlanPoint3[] = [[PIER, y, 2.46 + drop], [CROWN.court, y, 3.94 + drop], [CROWN.back, y, 3.94 + drop], [BACK, y, 2.86 + drop]];
  return line.slice(1).map((to, i): PlanBeam => ({ from: line[i]!, to, size: [wide, deep], color: plaster }));
}));
const corbels: PlanFixture[] = RIBS.flatMap((y) => [-0.15, 0.15].flatMap((side) => times(3, (i) => 0.12 + i * 0.09).flatMap((out, i) => [
  box([PIER - out, PIER], around(y + side, 0.1), 2.1 + i * 0.09, 2.19 + i * 0.09, plaster), box([BACK, BACK + out], around(y + side, 0.1), 2.5 + i * 0.09, 2.59 + i * 0.09, plaster),
])));

// Court wall. Piers of tile stand between the bays, each bay has its own surround, black tracery and seat or door.
const EDGES: readonly Range[] = [HALL, ...BAYS.map((b) => b.y + HALF)].map((from, i): Range => [from, i < BAYS.length ? BAYS[i]!.y - HALF : END]);
const PIERS = EDGES.slice(1, -1);
const walls: PlanWall[] = [
  ...EDGES.map(([a, b]): PlanWall => ({ dir: "x", at: (a + b) / 2, from: PIER, to: OUTER, t: b - a, height: SPRING.height })),
  ...BAYS.map((b): PlanWall => "door" in b
    ? { dir: "y", at: 3, from: b.y - HALF, to: b.y + HALF, t: 0.3, height: b.y > 0 ? 3.3 : 2.3, openings: [b.y > 0 ? { kind: "exit", name: "Zeppos dining", glazed: true, a: b.y - HALF, b: b.y + HALF, out: "right" } : { kind: "shut", a: b.y - HALF, b: b.y + HALF }] }
    : { dir: "y", at: 2.72, from: b.y - HALF, to: b.y + HALF, t: 0.5, height: SEAT }),
  { dir: "y", at: BACK - 0.1, from: HALL - 0.1, to: END + 0.1, t: 0.2 },
  { dir: "x", at: END + 0.1, from: BACK - 0.1, to: OUTER, t: 0.2 },
  { dir: "x", at: HALL - 0.1, from: BACK - 0.1, to: -1.6, t: 0.2, openings: [{ kind: "shut", a: -4.4, b: -2.9 }] },
  // The dining hall, only as far as the arch shows it.
  { dir: "y", at: -3.4, from: -11.4, to: HALL - 0.2, t: 0.2 }, { dir: "y", at: 4, from: -11.4, to: HALL - 0.2, t: 0.2 }, { dir: "x", at: -11.4, from: -3.4, to: 4, t: 0.2 },
  { dir: "x", at: HALL - 0.1, from: 2.4, to: 4, t: 0.2 },
];
const mullion = (from: PlanPoint3, to: PlanPoint3, size = 0.07): PlanBeam => ({ from, to, size: [size, size + 0.02], color: iron });
const LIGHTS = [-1 / 3, 1 / 3]; // two mullions, as shares of half the glass
/** Three lights whose mullions branch at the springing and cross, each arm as curved as the arch itself. */
function tracery(y: number, foot: number): PlanBeam[] {
  const { half, spring, rise } = LIGHT, x = GLASS - 0.05, count = 8;
  const edge = (n: number): number => Math.sqrt(4 - 3 * (n / count) ** 2) - 1; // the arch at n steps up, as a share of its half width
  const arms = [[-1, 1], [1, -1], ...LIGHTS.flatMap((m) => [[m, -1], [m, 1]])].flatMap(([m, way]) => times(count, (n): PlanBeam[] => {
    const a = m! + way! * (1 - edge(n)), top = edge(n + 1), b = Math.max(-top, Math.min(top, m! + way! * (1 - top)));
    return Math.abs(a) > edge(n) + 1e-6 ? [] : [mullion([x, y + a * half, spring + rise * n / count], [x, y + b * half, spring + rise * (n + 1) / count], 0.04)];
  }).flat());
  const bars = Math.round((spring - foot) / 0.34);
  return [...arms, ...[-1, ...LIGHTS, 1].map((m) => mullion([x, y + m * half, foot], [x, y + m * half, spring])),
    ...[-2, 0, 2].map((m) => mullion([x, y + m / 3 * half, foot], [x, y + m / 3 * half, spring + rise * (m ? 0.35 : 0.6)], 0.018)),
    ...times(bars, (i) => mullion([x, y - half, foot + (i + 1) * (spring - foot) / bars], [x, y + half, foot + (i + 1) * (spring - foot) / bars], 0.018))];
}
const courtWall: PlanFixture[] = BAYS.flatMap((b) => {
  const { y } = b, jambs = (foot: number) => [-1, 1].map((s) => box([ARCHED, OUTER], s < 0 ? [y - HALF, y - LIGHT.half] : [y + LIGHT.half, y + HALF], foot, LIGHT.spring, stone));
  if ("door" in b) return [...jambs(0), box([OUTER - 0.4, OUTER], around(y, LIGHT.half), 0, 0.012, stone)];
  return [...jambs(SEAT), box([PIER - 0.02, GLASS + 0.03], around(y, HALF), SEAT, SEAT + 0.04, stone), box([GLASS - 0.01, GLASS + 0.01], around(y, HALF), SEAT + 0.04, 3.2, daylight, "glass"),
    ...[-0.66, 0, 0.66].map((s) => box([2.53, 2.71], around(y + s, 0.22), SEAT + 0.04, SEAT + 0.046, darkSteel))];
});
// Raised panel of moulded tile on each pier, with its dark plate.
const pierPanels: PlanFixture[] = PIERS.flatMap(([a, b]) => {
  const y = (a + b) / 2, frame = (half: number, out: number, low: number, top: number) => [box([PIER - out, PIER], around(y, half), top - 0.04, top, glaze), box([PIER - out, PIER], around(y, half), low, low + 0.04, glaze),
    ...[-1, 1].map((s) => box([PIER - out, PIER], around(y + s * (half - 0.02), 0.02), low, top, glaze))];
  return [...frame(0.3, 0.035, 0.28, 1.84), ...frame(0.24, 0.026, 0.34, 1.78), box([PIER - 0.03, PIER], around(y, 0.05), 1.18, 1.38, darkSteel)];
});
/** The door that stays shut shows daylight in its panes. */
const shutPanes: PlanPanel = panel(daylight, [2.93, BAYS[0].y - LIGHT.half, 0.3], [2.93, BAYS[0].y + LIGHT.half, 0.3],
  ...[...STATIONS].reverse().map((t): PlanPoint3 => [2.93, BAYS[0].y + t * LIGHT.half, LIGHT.spring + LIGHT.rise * pointed(t)]));

// The wall to the dining hall: a wide low arch, its casing, and the panelled side door.
const ARCH = { x: 0.4, half: 2, spring: 2.35, rise: 0.95 };
const round = (grow: number, y: number) => (t: number): PlanPoint3 => {
  const turn = (t + 1) / 2 * Math.PI;
  return [ARCH.x - (ARCH.half + grow) * Math.cos(turn), y, ARCH.spring + (ARCH.rise + grow) * Math.sin(turn)];
};
const archway: PlanPanel[] = [
  ...[HALL, HALL - 0.2].flatMap((y) => strips(plaster, round(0, y), (t) => [round(0, y)(t)[0], y, STOREY - 0.16])),
  ...strips(plaster, round(0, HALL), round(0, HALL - 0.2)), ...strips(glaze, round(0, HALL + 0.03), round(0.12, HALL + 0.03)),
];
const casing = (x: Range, low: number, top: number, color: Color = glaze): PlanFixture => box(x, [HALL, HALL + 0.04], low, top, color);
const endWall: PlanFixture[] = [
  casing([-1.72, -1.6], 0, ARCH.spring), casing([-4.52, -4.4], 0, 2.42), casing([-2.9, -2.78], 0, 2.42), casing([-4.52, -2.78], 2.3, 2.42),
  box([-3.66, -3.64], [HALL - 0.06, HALL - 0.05], 0, 2.3, black),
  ...[-4.28, -3.52].flatMap((x) => [[0.2, 0.95], [1.1, 2.15]].map(([low, top]) => box([x, x + 0.5], [HALL - 0.07, HALL - 0.045], low!, top!, wood))),
  // Drinks cooler with plain doors.
  box([-2.72, -1.76], [HALL + 0.02, HALL + 0.7], 0, 2.02, black, "solid"), ...[-2.67, -2.22].map((x) => box([x, x + 0.41], [HALL + 0.7, HALL + 0.715], 0.25, 1.72, [0.12, 0.14, 0.18, 1])),
  box([-2.7, -1.78], [HALL + 0.7, HALL + 0.712], 1.78, 1.98, [0.16, 0.22, 0.34, 1]), ...[-2.24, -2.2].map((x) => box([x - 0.012, x + 0.012], [HALL + 0.715, HALL + 0.75], 0.7, 1.4, darkSteel)),
];

// The counter, from the kitchen end past the hot food and round to the drinks along the back wall. Meters behind its front line are `out`.
const FRONT: readonly PlanPoint[] = [[1.2, 9], [1.2, 6.7], [-2.1, 7], [-3.5, 6.2], [-3.5, -0.5], [-6.2, -3.3], [-6.2, HALL]];
const RUNS = FRONT.slice(1).map((b, i) => {
  const a = FRONT[i]!, length = Math.hypot(b[0] - a[0], b[1] - a[1]), along: PlanPoint = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
  return { a, length, along, back: [along[1], -along[0]] as PlanPoint };
});
/** The front line moved back, mitred at its corners. */
const setBack = (out: number): PlanPoint[] => FRONT.map(([x, y], i) => {
  const p = RUNS[Math.max(0, i - 1)]!.back, q = RUNS[Math.min(RUNS.length - 1, i)]!.back, by = out / (1 + p[0] * q[0] + p[1] * q[1]);
  return [x + (p[0] + q[0]) * by, y + (p[1] + q[1]) * by];
});
const layer = (near: number, far: number, low: number, top: number, color: Color, solid = false): PlanPrism[] => {
  const a = setBack(near), b = setBack(far);
  return RUNS.map((_, i) => ({ points: [a[i]!, a[i + 1]!, b[i + 1]!, b[i]!], y: low, h: top - low, color, solid }));
};
/** A block on run `n`: from `along` its start and `out` behind its front. */
const on = (n: number, along: Range, out: Range, low: number, top: number, color: Color, more: Partial<PlanPrism> = {}): PlanPrism => {
  const { a, along: d, back } = RUNS[n]!, at = (s: number, o: number): PlanPoint => [a[0] + d[0] * s + back[0] * o, a[1] + d[1] * s + back[1] * o];
  return { points: [at(along[0], out[0]), at(along[1], out[0]), at(along[1], out[1]), at(along[0], out[1])], y: low, h: top - low, color, ...more };
};
const FOOD: readonly Color[] = [[0.55, 0.3, 0.12, 1], [0.32, 0.5, 0.16, 1], [0.78, 0.62, 0.28, 1], [0.66, 0.18, 0.1, 1], [0.86, 0.8, 0.62, 1], [0.8, 0.42, 0.1, 1]];
/** Food wells under a glass guard with a shelf on top. */
const hotFood = (n: number, from: number, to: number): PlanPrism[] => {
  const pans = Math.floor((to - from) / 0.42), pitch = (to - from) / pans;
  return [
    on(n, [from, to], [0.2, 0.68], 0.9, 0.915, paleSteel), on(n, [from, to], [0.06, 0.075], 0.96, 1.34, daylight, { glass: true }), on(n, [from, to], [0.05, 0.42], 1.34, 1.352, daylight, { glass: true }),
    ...times(pans, (i) => [on(n, [from + i * pitch + 0.03, from + (i + 1) * pitch - 0.03], [0.24, 0.64], 0.915, 0.93, darkSteel), on(n, [from + i * pitch + 0.05, from + (i + 1) * pitch - 0.05], [0.26, 0.62], 0.93, 0.945, FOOD[(i * 5 + n) % FOOD.length]!)]).flat(),
    ...times(Math.ceil((to - from) / 1.6) + 1, (i) => { const s = from + Math.min(to - from - 0.03, i * 1.6); return on(n, [s, s + 0.03], [0.075, 0.105], 0.9, 1.34, paleSteel); }),
  ];
};
const counter: PlanPrism[] = [
  ...layer(0.03, 0.7, 0.08, 0.86, steel, true), ...layer(0.09, 0.7, 0, 0.08, black), ...layer(-0.02, 0.7, 0.86, 0.9, black, true),
  ...RUNS.flatMap(({ length }, n) => times(Math.floor(length / 1.2), (i) => on(n, around((i + 1) * length / (Math.floor(length / 1.2) + 1), 0.006), [0.026, 0.04], 0.1, 0.86, darkSteel))),
  ...hotFood(1, 0.2, 3.1), ...hotFood(2, 0.15, 1.45), ...hotFood(3, 0.2, 4.6), ...hotFood(4, 0.3, 2.2),
  // Fruit on the shelf of the middle run, the register, and vents in the doors of the drinks run.
  ...times(12, (i) => on(3, around(1.5 + (i % 6) * 0.13, 0.05), around(0.16 + Math.floor(i / 6) * 0.12, 0.05), 1.352, 1.45, i % 3 ? [0.62, 0.14, 0.08, 1] : [0.5, 0.6, 0.16, 1])),
  on(3, [3.2, 3.75], [0.1, 0.38], 1.352, 1.42, [0.9, 0.74, 0.12, 1]), on(4, [2.75, 3.1], [0.2, 0.5], 0.9, 1.0, black), on(4, [2.8, 3.05], [0.32, 0.36], 1, 1.32, black),
  ...[0.35, 0.8].map((s) => on(5, [s, s + 0.32], [0.022, 0.03], 0.4, 0.72, darkSteel)),
  // Along the drinks run: bundles of bags, a box and the coffee brewer.
  ...[0.5, 1.6, 3.6].map((s) => on(5, [s, s + 0.24], [0.2, 0.42], 0.9, 1.12, paper)), on(5, [1, 1.4], [0.2, 0.5], 0.9, 0.98, [0.4, 0.62, 0.3, 1]),
  on(5, [2.45, 2.75], [0.3, 0.6], 0.9, 1.0, steel), on(5, [2.45, 2.75], [0.45, 0.6], 1, 1.4, darkSteel), on(5, [2.45, 2.75], [0.25, 0.6], 1.4, 1.56, black), on(5, [3, 3.35], [0.2, 0.5], 0.9, 1.04, [0.62, 0.46, 0.28, 1]),
];

// Behind the counter: the cooking line under its hood, then the prep wall. Nobody gets here, so nothing needs to collide.
const shelf = (x: Range, y: Range, levels: readonly number[], top: number): PlanFixture[] => [
  ...levels.map((h) => box(x, y, h, h + 0.03, steel)), ...x.flatMap((a, i) => y.map((b, k) => box(i ? [a - 0.03, a] : [a, a + 0.03], k ? [b - 0.03, b] : [b, b + 0.03], 0, top, darkSteel)))];
const kitchen: PlanFixture[] = [
  box([-5.2, 0.4], [8.7, END], 2.15, 2.55, steel), box([-5.1, 0.3], [8.8, END], 2.11, 2.15, bowl, "glow"), box([-4.8, 0], [9.1, END], 2.55, 3.4, paleSteel), ...times(8, (i) => box(around(-4.5 + i * 0.6, 0.008), [9.085, 9.1], 2.55, 3.4, darkSteel)),
  box([-5.2, 0.4], [10.14, END], 0.9, 2.11, steel), ...times(6, (i): PlanFixture[] => {
    const x = -5.1 + i * 0.9;
    return [box([x, x + 0.86], [9.25, END], 0, 0.92, i % 2 ? darkSteel : steel), box([x + 0.1, x + 0.76], [9.235, 9.25], 0.2, 0.65, black), box([x + 0.06, x + 0.8], [9.215, 9.235], 0.72, 0.75, paleSteel), box([x + 0.05, x + 0.81], [9.4, 10], 0.92, i % 2 ? 1.16 : 0.96, black)];
  }).flat(),
  // Cold storage across the end of the window bay.
  box([0.95, PIER], [9.05, 9.85], 0, 2.1, paleSteel, "solid"), box([1.69, 1.71], [9.04, 9.05], 0.1, 2.05, darkSteel), ...[1.6, 1.8].map((x) => box(around(x, 0.015), [9, 9.05], 0.9, 1.4, darkSteel)),
  // Prep wall: tables, racks, a warmer, a cooler, machines and the way to the back kitchen.
  box([BACK, -6.2], [-0.6, 5.2], 0.84, 0.9, steel), box([BACK, -6.25], [-0.6, 5.2], 0.15, 0.18, steel), ...[-0.6, 1.3, 3.2, 5.14].flatMap((y) => [BACK + 0.02, -6.26].map((x) => box([x, x + 0.05], [y, y + 0.05], 0, 0.84, darkSteel))),
  box([BACK, -6.35], [0.1, 0.75], 0.9, 1.35, black), box([BACK, -6.3], [1, 1.7], 0.9, 1.7, steel), box([-6.3, -6.29], [1.08, 1.62], 1, 1.6, black), box([BACK, -6.4], [2.2, 2.6], 0.9, 1.25, [0.6, 0.12, 0.1, 1]), box([BACK, -6.4], [2.8, 3.3], 0.9, 1.3, darkSteel),
  box([BACK, -6.2], [-1.4, -0.75], 0, 1.95, black), box([-6.2, -6.19], [-1.34, -0.81], 0.35, 1.8, [0.2, 0.34, 0.42, 1]),
  ...shelf([-6.8, -6.2], [5.5, 6.7], [0.3, 0.75, 1.2, 1.65], 1.9), ...[0.33, 0.78, 1.23].flatMap((h, r) => times(3, (i) => box([-6.7, -6.35], [5.58 + i * 0.37, 5.86 + i * 0.37], h, h + 0.24 - ((i + r) % 2) * 0.08, (i + r) % 3 ? paper : [0.62, 0.46, 0.28, 1]))),
  box([BACK, BACK + 0.03], [7.1, 8.3], 0, 2.25, paleSteel), box([BACK + 0.03, BACK + 0.04], [7.69, 7.71], 0, 2.25, darkSteel), ...[7.45, 7.95].map((y) => box([BACK + 0.03, BACK + 0.04], around(y, 0.1), 1.3, 1.8, black)),
  // Hanging rack of tools at the end of the hot food.
  ...times(9, (i) => box([-5.6, -5.585], around(-0.9 + i * 0.14, 0.006), 0.9, 1.9, black)), ...times(6, (i) => box([-5.6, -5.585], [-0.9, 0.22], 0.95 + i * 0.19, 0.965 + i * 0.19, black)),
];

// Bands of soldier bricks cross the scales under every rib, as far as the counter.
const frontAt = (y: number): number => Math.max(...RUNS.map(({ a, length, along }) => { const t = (y - a[1]) / (along[1] || 1e-9); return t >= 0 && t <= length ? a[0] + along[0] * t : BACK; }));
const bands: PlanFixture[] = RIBS.flatMap((y) => {
  const from = frontAt(y) + 0.1, count = Math.floor((PIER - from) / 0.11);
  return [box([from, PIER], around(y, 0.22), 0.008, 0.011, [0.6, 0.47, 0.38, 1]), ...times(count, (i) => box([from + i * 0.11 + 0.006, from + (i + 1) * 0.11 - 0.006], around(y, i % 4 ? 0.21 : 0.17), 0.011, 0.014, i % 4 ? [0.5 + (i % 3) * 0.03, 0.27, 0.19, 1] : [0.2, 0.13, 0.12, 1]))];
});

// Hanging bowls in iron straps, two under every rib.
const LAMPS = RIBS.flatMap((y) => [-0.2, -3.6].map((x): PlanPoint => [x, y]));
const BOWL = [[2.98, 0.31], [2.88, 0.27], [2.8, 0.18], [2.76, 0.06]] as const;
const pendants = LAMPS.map(([x, y]) => {
  const at = (r: number, turn: number, h: number): PlanPoint3 => [x + r * Math.cos(turn), y + r * Math.sin(turn), h], quarter = (i: number) => (i + 0.5) * Math.PI / 2;
  const line = (from: PlanPoint3, to: PlanPoint3, size: number): PlanBeam => ({ from, to, size: [size, size], color: iron });
  return {
    tubes: [
      { from: [x, y, 2.98], to: [x, y, 3.09], radius: 0.335, color: iron }, { from: [x, y, 2.76], to: [x, y, 2.69], radius: 0.035, endRadius: 0.012, color: iron }, { from: [x, y, 3.76], to: [x, y, 3.83], radius: 0.05, endRadius: 0.1, color: iron },
      ...BOWL.slice(1).map(([h, r], i): PlanTube => ({ from: [x, y, BOWL[i]![0]], to: [x, y, h], radius: BOWL[i]![1], endRadius: r, color: bowl, glow: true })),
    ] satisfies PlanTube[],
    beams: [
      ...times(4, (i) => [line(at(0.32, quarter(i), 3.09), at(0.03, quarter(i), 3.6), 0.012), ...BOWL.slice(1).map(([h, r], k) => line(at(BOWL[k]![1] + 0.012, quarter(i), BOWL[k]![0]), at(r + 0.012, quarter(i), h - 0.01), 0.022))]).flat(),
      line([x, y, 3.58], [x, y, 3.78], 0.03), ...times(10, (i): PlanBeam => { const turn = i / 10 * 2 * Math.PI; return { from: at(0.326, turn, 3.035), to: at(0.342, turn, 3.035), size: [0.05, 0.05], color: bowl, glow: true }; }),
    ],
  };
});

/** A rope between posts. The ropes across the arch are what stops people. */
const ROPE = { y: HALL + 0.45, posts: [-1.45, 0.4, 2.25] };
const rope: PlanFixture[] = [box([-1.6, 2.4], around(ROPE.y, 0.015), 0.88, 0.94, black, "solid"), box([0.85, 1.65], [HALL + 0.6, HALL + 1.2], 0, 0.76, black, "solid")];
const posts: PlanTube[] = ROPE.posts.flatMap((x): PlanTube[] => [{ from: [x, ROPE.y, 0], to: [x, ROPE.y, 0.04], radius: 0.17, endRadius: 0.15, color: black }, { from: [x, ROPE.y, 0.04], to: [x, ROPE.y, 1], radius: 0.03, color: black }]);

// The dining hall behind the rope: panelled walls, tall lattice windows and rings of small lamps.
const BEYOND = { x: [-3.3, 3.9] as Range, y: [-11.3, HALL - 0.2] as Range };
const beyond: PlanFixture[] = [
  ...times(9, (i) => box(around(BEYOND.x[0] + (i + 0.5) * 0.8, 0.05), [BEYOND.y[0], BEYOND.y[0] + 0.05], 0, 3.1, darkWood)), ...[0.12, 0.95, 3.1].map((h) => box(BEYOND.x, [BEYOND.y[0], BEYOND.y[0] + 0.06], h, h + 0.1, wood)),
  ...[-0.9, 0.4, 1.7].flatMap((x) => [box(around(x, 0.52), [BEYOND.y[0], BEYOND.y[0] + 0.08], 1.1, 3.05, stone), ...[-0.24, 0.24].flatMap((s) => [box(around(x + s, 0.2), [BEYOND.y[0] + 0.08, BEYOND.y[0] + 0.09], 1.2, 2.95, daylight, "glow"),
    ...times(3, (i) => box(around(x + s - 0.1 + i * 0.1, 0.006), [BEYOND.y[0] + 0.09, BEYOND.y[0] + 0.1], 1.2, 2.95, iron)), ...times(11, (i) => box(around(x + s, 0.2), [BEYOND.y[0] + 0.09, BEYOND.y[0] + 0.1], 1.33 + i * 0.15, 1.34 + i * 0.15, iron))])]),
];
const RING = { at: [0.4, -9.6] as PlanPoint, height: 2.75, radius: 0.75 };
const globes: PlanTube[] = times(10, (i) => { const turn = i / 10 * 2 * Math.PI, x = RING.at[0] + RING.radius * Math.cos(turn), y = RING.at[1] + RING.radius * Math.sin(turn); return { from: [x, y, RING.height - 0.17], to: [x, y, RING.height - 0.03], radius: 0.07, endRadius: 0.05, color: bowl, glow: true }; });
const hoop: PlanBeam[] = times(10, (i) => { const at = (k: number): PlanPoint3 => [RING.at[0] + RING.radius * Math.cos(k / 10 * 2 * Math.PI), RING.at[1] + RING.radius * Math.sin(k / 10 * 2 * Math.PI), RING.height]; return { from: at(i), to: at(i + 1), size: [0.05, 0.05], color: iron }; });

/** The court outside: a paved walk round a lawn, brick walls, and the arcade across from the windows. */
function court(): PlanBackdrop {
  const boxes: PlanBackdrop["boxes"][number][] = [], beams: PlanBeam[] = [], add = (x: Range, y: Range, low: number, top: number, color: Color) => boxes.push({ rect: [x[0], x[1], y[0], y[1]], y: low, h: top - low, color });
  const brick: Color = [0.56, 0.3, 0.22, 1], trim: Color = [0.82, 0.77, 0.67, 1], shade: Color = [0.16, 0.14, 0.14, 1], pane: Color = [0.3, 0.37, 0.44, 1], far = 20.6;
  add([3.2, 24], [-9, 17], -0.3, -0.05, [0.6, 0.57, 0.53, 1]); add([5.9, 18.8], [-3.2, 14.6], -0.05, 0, [0.3, 0.5, 0.17, 1]);
  add([far, far + 0.4], [-9, 17], -0.1, 16, brick); add([far - 0.08, far], [-9, 17], 3.9, 4.25, trim); add([3.2, far], [-7.65, -7.3], -0.1, 16, brick); add([3.2, far], [15.5, 15.85], -0.1, 16, brick);
  for (const y of times(7, (i) => -5.6 + i * 3.26)) {
    add([far - 0.05, far], around(y, 1.25), 0, 3.3, trim); add([far - 0.08, far - 0.05], around(y, 1.05), 0, 2.3, shade);
    beams.push(...[-1, 1].map((s): PlanBeam => ({ from: [far - 0.1, y + s * 0.95, 2.15], to: [far - 0.1, y, 3.05], size: [0.12, 0.22], color: trim })));
    for (const low of [5.2, 9.1, 13]) { add([far - 0.05, far], around(y, 0.8), low - 0.12, low + 2.1, trim); add([far - 0.08, far - 0.05], around(y, 0.62), low, low + 1.95, pane); }
  }
  for (const x of [5.5, 9, 12.5, 16]) for (const low of [1, 5.2, 9.1]) for (const [a, b] of [[-7.3, 1], [15.5, -1]] as const) { add(around(x, 0.8), b > 0 ? [a, a + 0.05] : [a - 0.05, a], low - 0.12, low + 2.1, trim); add(around(x, 0.62), b > 0 ? [a + 0.05, a + 0.08] : [a - 0.08, a - 0.05], low, low + 1.95, pane); }
  const sky: Color = [0.72, 0.86, 1.1, 1];
  add([30, 31], [-40, 50], -1, 60, sky); add([3.2, 31], [-41, -40], -1, 60, sky); add([3.2, 31], [50, 51], -1, 60, sky);
  return { boxes, beams, sun: [-0.5, 0.4, 0.8], shade: 0.7 };
}

export const ZEPPOS_DINING_INTERIOR: InteriorPlan = {
  slug: "zepposDining",
  buildingId: "relation/14026186",
  landmark: "Nicolas S. Zeppos College",
  entranceNames: ["Zeppos dining"],
  grid: 58.9,
  elevation: 3300,
  storey: STOREY,
  frame: { px: [0, 0], uw: [-412.6, -90], pxPerM: 1, top: "+w" },
  dimensions: { snapPx: 0.1 },
  finish: { ceiling: plaster, wall: plaster, door: darkWood, stair: darkSteel, rail: iron },
  lightColor: [1, 0.94, 0.84],
  glass: { tint: [0.82, 0.9, 0.96], alpha: 0.12 },
  backdrop: court(),
  floors: [{
    id: "1", y: 0,
    slabs: [[BACK - 0.2, OUTER, HALL - 0.2, END + 0.2], [-3.5, 4.1, -11.5, HALL - 0.2]],
    finish: { floor: { kind: "scallop" }, wall: { kind: "subway" }, base: { color: glaze, height: 0.13 }, bands: [{ color: plaster, from: TILED, to: STOREY }, { color: glaze, from: TILED - 0.05, to: TILED + 0.07 }] },
    areas: [{ rect: [-3.5, 4.1, -11.5, HALL - 0.1], floor: { kind: "concrete", color: [0.26, 0.24, 0.24, 1] }, wall: { kind: "paint", color: wood }, ceiling: { kind: "plain", height: 3.9, color: plaster }, base: { color: darkWood, height: 0.15 }, bands: [] }],
    walls,
    rooms: [{ name: "Servery", at: [0.4, 0.5] }, { name: "Window bay", at: [1.85, 7.8] }],
    lights: [...LAMPS.map(([x, y]): PlanPoint3 => [x, y, 2.9]), [...RING.at, 2.7]],
    hideLamps: true,
    fixtures: [...courtWall, ...pierPanels, ...corbels, ...endWall, ...kitchen, ...bands, ...rope, ...beyond],
    prisms: counter,
    panels: [...vault, ...archway, shutPanes],
    beams: [...ribs, ...BAYS.flatMap((b) => tracery(b.y, "door" in b ? 0.3 : SEAT + 0.04)), ...pendants.flatMap((p) => p.beams), ...hoop],
    tubes: [...pendants.flatMap((p) => p.tubes), ...posts, ...globes],
    furniture: [{ kind: "pedestalTable", at: [-1.7, -9.7], size: [1.6, 0.8], color: darkWood, trim: iron, count: 4 }, { kind: "pedestalTable", at: [2.7, -9.7], size: [1.6, 0.8], color: darkWood, trim: iron, count: 4 }],
  }],
};
