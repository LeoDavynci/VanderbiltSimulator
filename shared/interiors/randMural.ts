// The gold, black and white music mural along the Rand Lounge walk, as flat shapes: string instruments over a row of white
// feathers. Composed by hand after the August 2026 lounge photo, which shows about the far 9 m; the near part repeats it.
import type { PlanMural } from "../interiorPlan";

type Shape = PlanMural["layers"][number][number];
type Color = Shape["color"];
// White is over 1 because the warm lamps would turn it beige.
const BLACK: Color = [0.15, 0.15, 0.18, 1], WHITE: Color = [1.08, 1.1, 1.2, 1], GOLD: Color = [0.82, 0.67, 0.36, 1], BEIGE: Color = [0.8, 0.76, 0.68, 1];
const LENGTH = 15.1, TOP = 3.88, REPEAT = 8.7, FEATHER = LENGTH / 40; // meters

const bar = (a: number, b: number, low: number, high: number, color: Color): Shape => ({ points: [[a, low], [b, low], [b, high], [a, high]], color });
const oval = (s: number, h: number, rs: number, rh: number, color: Color): Shape => ({
  points: Array.from({ length: 24 }, (_, i) => [s + rs * Math.cos((i * Math.PI) / 12), h + rh * Math.sin((i * Math.PI) / 12)] as const), color,
});
const times = (n: number, make: (i: number) => Shape): Shape[] => Array.from({ length: n }, (_, i) => make(i));
const both = (make: (o: number) => Shape[]): Shape[] => [0, -REPEAT].flatMap(make);

export const MURAL_LAYERS: PlanMural["layers"] = [
  [
    bar(6.45, 7.05, 0, TOP, BLACK), bar(8.6, 9.1, 2.5, TOP, WHITE), bar(14.4, 15.05, 0, TOP, BLACK),
    { points: [[8.1, 0], [8.6, 0], [8.5, TOP], [7.85, TOP]], color: BLACK }, // the neck of a guitar
    ...both((o) => [bar(9.1 + o, 11.4 + o, 0, 3.3, BLACK), bar(11.4 + o, 12.5 + o, 0, TOP, WHITE), bar(12.5 + o, 13.1 + o, 0, TOP, BLACK), bar(13.1 + o, 13.6 + o, 0, TOP, WHITE)]),
  ],
  [
    ...times(6, (i) => ({ points: [[8.17 + i * 0.07, 1], [8.18 + i * 0.07, 1], [8.0 + i * 0.09, TOP], [7.985 + i * 0.09, TOP]], color: WHITE })),
    oval(7.45, 2.75, 0.3, 0.85, WHITE), // the outline of a guitar body
    ...both((o) => [oval(10.25 + o, 2.35, 0.95, 1.3, GOLD), oval(10.25 + o, 3.62, 0.13, 0.25, WHITE)]),
  ],
  [oval(7.45, 2.75, 0.28, 0.83, GOLD), ...both((o) => [oval(10.25 + o, 2.35, 0.82, 1.15, BLACK)])],
  [
    // Strings of the lute, each as long as the oval is wide there.
    ...both((o) => times(9, (i) => {
      const h = 1.65 + i * 0.2, half = 0.82 * Math.sqrt(1 - ((h - 2.35) / 1.15) ** 2);
      return bar(10.25 + o - half, 10.25 + o + half, h, h + 0.02, WHITE);
    })),
    bar(0, LENGTH, 0, 1.3, WHITE), ...times(40, (i) => oval((i + 0.5) * FEATHER, 1.3, FEATHER / 2, 0.3, WHITE)),
  ],
  [
    ...both((o) => [oval(10.5 + o, 2.2, 0.13, 0.42, GOLD)]),
    ...times(39, (i) => oval((i + 1) * FEATHER, 0.65, 0.05, 0.5, i % 2 ? GOLD : BLACK)),
  ],
  [bar(0, LENGTH, 0.75, 0.85, BEIGE)],
];
