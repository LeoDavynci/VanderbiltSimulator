// Walls round a floor made of rectangles, so a plan with no drawing to trace does not list them by hand.
import type { PlanOpening, PlanRect, PlanWall } from "./interiorPlan";

/** An opening on the wall line `dir`/`at`. */
export interface OutlineGap extends PlanOpening { dir: "x" | "y"; at: number }

/** One wall per straight run of the outer edge of the rectangles taken together. Coordinates are plan pixels. */
export function outlineWalls(rects: readonly PlanRect[], t: number, gaps: readonly OutlineGap[] = []): PlanWall[] {
  const xs = [...new Set(rects.flatMap((r) => [r[0], r[1]]))].sort((a, b) => a - b);
  const ys = [...new Set(rects.flatMap((r) => [r[2], r[3]]))].sort((a, b) => a - b);
  const filled = (i: number, j: number): boolean => {
    if (i < 0 || j < 0 || i >= xs.length - 1 || j >= ys.length - 1) return false;
    const x = (xs[i]! + xs[i + 1]!) / 2, y = (ys[j]! + ys[j + 1]!) / 2;
    return rects.some((r) => x > r[0] && x < r[1] && y > r[2] && y < r[3]);
  };
  const walls: PlanWall[] = [];
  const run = (dir: "x" | "y", line: readonly number[], along: readonly number[], edge: (l: number, a: number) => boolean): void => {
    line.forEach((at, l) => {
      let from: number | undefined;
      for (let a = 0; a < along.length; a++) {
        const on = a < along.length - 1 && edge(l, a);
        if (on) from ??= along[a]!;
        else if (from !== undefined) {
          const start = from, end = along[a]!;
          const openings = gaps.filter((g) => g.dir === dir && g.at === at && g.a >= start && g.b <= end)
            .map(({ kind, a: a0, b, name, head, out }) => ({ kind, a: a0, b, name, head, out }));
          walls.push({ dir, at, from: start, to: end, t, openings });
          from = undefined;
        }
      }
    });
  };
  run("x", ys, xs, (j, i) => filled(i, j - 1) !== filled(i, j));
  run("y", xs, ys, (i, j) => filled(i - 1, j) !== filled(i, j));
  return walls;
}
