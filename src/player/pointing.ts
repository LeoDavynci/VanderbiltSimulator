// What the dot in the middle of the screen is on. E uses that and not just whatever is nearest. Pure math, no engine imports.
import { CONFIG } from "../core/config";

const P = CONFIG.pointing;

/** A line from the camera through the dot. `skip`: how far along it the player stands, so nothing behind them counts. */
export interface Pointer { x: number; y: number; z: number; dx: number; dy: number; dz: number; skip: number }
/** An upright shape to point at: a line on the floor from a to b, `wide` meters to every side, from y up to y + tall. */
export interface Shape { ax: number; az: number; bx: number; bz: number; wide: number; y: number; tall: number }

/** How far along the pointer it first meets the shape, or Infinity. */
export function pointedAt(p: Pointer, s: Shape): number {
  const ex = s.bx - s.ax, ez = s.bz - s.az, long = ex * ex + ez * ez;
  for (let t = Math.max(0, p.skip); t <= Math.max(0, p.skip) + P.reachM; t += P.stepM) {
    const y = p.y + p.dy * t;
    if (y < s.y || y > s.y + s.tall) continue;
    const x = p.x + p.dx * t - s.ax, z = p.z + p.dz * t - s.az, k = long ? Math.max(0, Math.min(1, (x * ex + z * ez) / long)) : 0;
    if (Math.hypot(x - ex * k, z - ez * k) <= s.wide) return t;
  }
  return Infinity;
}

/** Something round on the floor, like a seat. */
export const spot = (at: { x: number; y: number; z: number }, wide: number, tall: number): Shape => ({ ax: at.x, az: at.z, bx: at.x, bz: at.z, wide, y: at.y - P.underM, tall: tall + P.underM });
/** A doorway of an entrance, whose wall faces (nx, nz). */
export const doorway = (d: { x: number; y: number; z: number; nx: number; nz: number; width: number; height?: number }): Shape =>
  ({ ax: d.x - d.nz * d.width / 2, az: d.z + d.nx * d.width / 2, bx: d.x + d.nz * d.width / 2, bz: d.z - d.nx * d.width / 2, wide: P.doorM, y: d.y - P.underM, tall: Math.max(d.height ?? 0, P.doorTallM) + P.underM });

/** The one of these the dot is on, the nearest along the line when several are, and how far that is. */
export function pointedOf<T>(p: Pointer, all: readonly T[], shape: (one: T) => Shape): { one: T; far: number } | undefined {
  let best: { one: T; far: number } | undefined;
  for (const one of all) {
    const far = pointedAt(p, shape(one));
    if (far < (best?.far ?? Infinity)) best = { one, far };
  }
  return best;
}
