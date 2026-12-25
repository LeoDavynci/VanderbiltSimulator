// Pure placement of street lamps along path polylines.
export type Pt = readonly [number, number];
export interface LampPoint { x: number; z: number; yaw: number } // yaw looks at the path

/**
 * Walk a polyline and drop a point every `spacing` meters (first one half a spacing in), pushed `offset`
 * meters to the left of the direction of travel. Each path alternates sides via `flip` so pairs of paths do not mirror.
 */
export function lampPoints(points: readonly Pt[], spacing: number, offset: number, flip = false): LampPoint[] {
  const out: LampPoint[] = [];
  let next = spacing / 2;
  let walked = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    const [x0, z0] = points[i]!, [x1, z1] = points[i + 1]!;
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
    if (len < 1e-6) continue;
    const nx = (-dz / len) * (flip ? -1 : 1), nz = (dx / len) * (flip ? -1 : 1);
    while (next <= walked + len) {
      const t = (next - walked) / len;
      out.push({ x: x0 + dx * t + nx * offset, z: z0 + dz * t + nz * offset, yaw: Math.atan2(-nx, -nz) });
      next += spacing;
    }
    walked += len;
  }
  return out;
}
