// Outline helpers for buildings whose walls are not a plain rectangle: chamfered and rounded plans, inset window planes and stacked brick
// spandrels. All plans are (u north, w east) in the building grid, metres. Drawn by src/world/wallBands.ts and buildingMassing.ts.
import type { Volume, WallBand } from "./buildingSpecs";

export type Plan = [number, number][];

const area = (ring: Plan): number => ring.reduce((sum, [u, w], i) => {
  const [v, x] = ring[(i + 1) % ring.length]!;
  return sum + w * v - x * u;
}, 0) / 2;

/** The same ring, walked clockwise from above, so that outside is always on the left. */
export const clockwise = (ring: Plan): Plan => area(ring) < 0 ? ring : [...ring].reverse();

/** Move every wall of a ring inward by d metres and join the neighbours again. */
export function inset(ring: Plan, d: number): Plan {
  const pts = clockwise(ring), n = pts.length;
  const line = (i: number) => {
    const [a, b] = pts[i]!, [c, e] = pts[(i + 1) % n]!;
    const len = Math.hypot(c - a, e - b), du = (c - a) / len, dw = (e - b) / len;
    return { u: a - dw * d, w: b + du * d, du, dw };
  };
  return pts.map((_, i): [number, number] => {
    const p = line((i + n - 1) % n), q = line(i);
    const cross = p.du * q.dw - p.dw * q.du;
    if (Math.abs(cross) < 1e-6) return [q.u, q.w];
    const t = ((q.u - p.u) * q.dw - (q.w - p.w) * q.du) / cross;
    return [p.u + p.du * t, p.w + p.dw * t];
  });
}

/** Points on an arc about (u, w). 0 degrees is north, 90 is east. */
export const arc = (u: number, w: number, r: number, from: number, to: number, steps: number): Plan =>
  Array.from({ length: steps + 1 }, (_, i): [number, number] => {
    const a = (from + (to - from) * i / steps) * Math.PI / 180;
    return [u + r * Math.cos(a), w + r * Math.sin(a)];
  });

/** A flat-roofed volume on an outline. */
export function planVolume(outline: Plan, eave: number, options: Partial<Volume> = {}): Volume {
  const us = outline.map((p) => p[0]), ws = outline.map((p) => p[1]);
  return { u: [Math.min(...us), Math.max(...us)], w: [Math.min(...ws), Math.max(...ws)], outline, eave, roof: "flat", bands: [], roofColor: "membrane", ...options };
}

export const box = (u: Volume["u"], w: Volume["w"], eave: number, options: Partial<Volume> = {}): Volume =>
  ({ u, w, eave, roof: "flat", bands: [], roofColor: "membrane", ...options });

/** Brick storeys that stand proud of a continuous window plane: a dark glass core with one brick spandrel between each pair of window rows. */
export function layered(outline: Plan, y0: number, top: number, sills: readonly number[], windowH: number, depth: number, brick: Partial<Volume>): { volumes: Volume[]; band: WallBand } {
  const rows = sills.filter((y) => y > y0 - 0.1 && y + windowH < top);
  const core = inset(outline, depth);
  const edges = [y0, ...rows.flatMap((y) => [y, y + windowH]), top];
  const volumes = [planVolume(core, top - 0.1, { y0, solidWall: "libraryDarkGlass" })];
  for (let i = 0; i < edges.length; i += 2) {
    const low = edges[i]!, high = edges[i + 1]!;
    if (high - low > 0.15) volumes.push(planVolume(outline, high, { ...brick, y0: low }));
  }
  return { volumes, band: { path: clockwise(core), closed: true, y: rows, h: windowH, glass: "bronze", frame: "iron", pitch: 2.4 } };
}
