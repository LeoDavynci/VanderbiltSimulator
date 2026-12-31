// The gold, black and white music mural along the Rand Lounge walk, as flat shapes: string instruments over a row of white
// feathers. Composed by hand after the August 2026 lounge photo, which shows about the far 9 m; the near part repeats it.
import type { PlanFixture } from "../interiorPlan";

type Color = PlanFixture["color"];
/** Meters along the wall from its left end, then up from the floor. */
type Strip = readonly [a: number, b: number, low: number, high: number, color: Color];
// White is over 1 because the warm lamps would turn it beige.
const BLACK: Color = [0.15, 0.15, 0.18, 1], WHITE: Color = [1.08, 1.1, 1.2, 1], GOLD: Color = [0.82, 0.67, 0.36, 1], BEIGE: Color = [0.8, 0.76, 0.68, 1];
const LENGTH = 15.1, TOP = 3.87, REPEAT = 8.7, FEATHER = LENGTH / 40;
const DEPTH = 0.015; // from one layer to the next

/** An oval as a stack of strips, since plan boxes stand square to the wall. */
const oval = (s: number, h: number, rs: number, rh: number, color: Color, rows = 20): Strip[] => Array.from({ length: rows }, (_, i): Strip => {
  const low = -rh + (2 * rh * i) / rows, mid = low + rh / rows, half = rs * Math.sqrt(1 - (mid / rh) ** 2);
  return [s - half, s + half, h + low, h + low + (2 * rh) / rows, color];
});
/** A leaning stripe, stacked the same way. */
const leaning = (from: number, low: number, to: number, width: number, color: Color, rows = 20): Strip[] => Array.from({ length: rows }, (_, i): Strip => {
  const s = from + ((to - from) * (i + 0.5)) / rows, h = (TOP - low) / rows;
  return [s - width / 2, s + width / 2, low + i * h, low + (i + 1) * h, color];
});
const times = <T>(n: number, make: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => make(i));
const both = (make: (o: number) => Strip[]): Strip[] => [0, -REPEAT].flatMap(make);

/** Back to front. */
const LAYERS: Strip[][] = [
  [
    [6.45, 7.05, 0, TOP, BLACK], [8.6, 9.1, 2.5, TOP, WHITE], [14.4, 15.05, 0, TOP, BLACK],
    ...leaning(8.35, 0, 8.17, 0.57, BLACK), // the neck of a guitar
    ...both((o) => [[9.1 + o, 11.4 + o, 0, 3.3, BLACK], [11.4 + o, 12.5 + o, 0, TOP, WHITE], [12.5 + o, 13.1 + o, 0, TOP, BLACK], [13.1 + o, 13.6 + o, 0, TOP, WHITE]]),
  ],
  [
    ...times(6, (i) => leaning(8.175 + i * 0.07, 1, 7.99 + i * 0.09, 0.012, WHITE)).flat(),
    ...oval(7.45, 2.75, 0.3, 0.85, WHITE), // the outline of a guitar body
    ...both((o) => [...oval(10.25 + o, 2.35, 0.95, 1.3, GOLD), ...oval(10.25 + o, 3.61, 0.13, 0.25, WHITE, 8)]),
  ],
  [...oval(7.45, 2.75, 0.28, 0.83, GOLD), ...both((o) => oval(10.25 + o, 2.35, 0.82, 1.15, BLACK))],
  [
    // Strings of the lute, each as long as the oval is wide there.
    ...both((o) => times(9, (i): Strip => {
      const h = 1.65 + i * 0.2, half = 0.82 * Math.sqrt(1 - ((h - 2.35) / 1.15) ** 2);
      return [10.25 + o - half, 10.25 + o + half, h, h + 0.02, WHITE];
    })),
    [0, LENGTH, 0, 1.3, WHITE], ...times(40, (i) => oval((i + 0.5) * FEATHER, 1.3, FEATHER / 2, 0.3, WHITE, 16)).flat(),
  ],
  [...both((o) => oval(10.5 + o, 2.2, 0.13, 0.42, GOLD, 10)), ...times(39, (i) => oval((i + 1) * FEATHER, 0.65, 0.05, 0.5, i % 2 ? GOLD : BLACK, 8)).flat()],
  [[0, LENGTH, 0.75, 0.85, BEIGE]],
];

/** The mural on a wall that faces the bottom of the plan. `x` is its left end and `y` the wall's face, in plan pixels. */
export const randMural = (x: number, y: number, pxPerM: number): PlanFixture[] => LAYERS.flatMap((strips, k) => strips.map(([a, b, low, high, color]): PlanFixture => ({
  rect: [x + Math.max(0, a) * pxPerM, x + b * pxPerM, y, y + (k + 1) * DEPTH * pxPerM], y: low, h: Math.min(high, TOP) - low, color, surface: "detail",
})));
