import type { Pt } from "../../src/world/pathsGeometry";

/** Drops the points of a line that lie within `within` meters of it anyway. */
export function thin(points: readonly Pt[], within: number): Pt[] {
  const [a, b] = [points[0]!, points.at(-1)!], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
  let far = 0, at = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i]!, d = len ? Math.abs((p[0] - a[0]) * dz - (p[1] - a[1]) * dx) / len : Math.hypot(p[0] - a[0], p[1] - a[1]);
    if (d > far) { far = d; at = i; }
  }
  return far > within ? [...thin(points.slice(0, at + 1), within), ...thin(points.slice(at), within).slice(1)] : [a, b];
}
