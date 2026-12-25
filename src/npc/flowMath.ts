// Pure: neighbor rules for the crowd, on a spatial grid. No Babylon imports so Vitest can run it.
import type { SpatialGrid } from "./grid";

/** Same push as props/crowdMath separationPush (and the same numbers, in the same order), but only looks at the people near i. out receives it. together: people with the same number there, other than 0, are in company and do not push each other. */
export function separationPushGrid(i: number, xs: ArrayLike<number>, zs: ArrayLike<number>, grid: SpatialGrid, radius: number, scratch: number[], out: { x: number; z: number }, together?: ArrayLike<number>): void {
  const mine = together?.[i] ?? 0;
  let px = 0, pz = 0;
  const n = grid.query(xs[i]!, zs[i]!, radius, scratch);
  for (let k = 0; k < n; k++) {
    const j = scratch[k]!;
    if (j === i || (mine !== 0 && together![j] === mine)) continue;
    const dx = xs[i]! - xs[j]!, dz = zs[i]! - zs[j]!, d = Math.hypot(dx, dz);
    if (d >= radius) continue;
    const w = 1 - d / radius;
    if (d < 1e-6) { px += w * (i < j ? 1 : -1); continue; }
    px += (dx / d) * w; pz += (dz / d) * w;
  }
  out.x = px; out.z = pz;
}

/** Same pairs as props/crowdMath findChatPairs for the same random stream, without looking at everyone. live students only are in the grid. */
export function findChatPairsGrid(xs: ArrayLike<number>, zs: ArrayLike<number>, eligible: ArrayLike<boolean>, grid: SpatialGrid, dist: number, chance: number, rnd: () => number, scratch: number[]): [number, number][] {
  const used = new Set<number>(), out: [number, number][] = [];
  for (let i = 0; i < xs.length; i++) {
    if (!eligible[i] || used.has(i)) continue;
    const n = grid.query(xs[i]!, zs[i]!, dist, scratch);
    for (let k = 0; k < n; k++) {
      const j = scratch[k]!;
      if (j <= i || !eligible[j] || used.has(j) || Math.hypot(xs[i]! - xs[j]!, zs[i]! - zs[j]!) > dist) continue;
      if (rnd() < chance) { used.add(i); used.add(j); out.push([i, j]); break; }
    }
  }
  return out;
}

export interface FlowCfg { look: number; width: number; oncoming: number; push: number; minSpeed: number }

/** Keep right: a walker with someone coming straight at them (heading nearly opposite, ahead within look meters and less than width off to the side) edges to their own
 * right, more the closer it gets. Both do it, so they pass on opposite sides instead of both dodging the same way. yaws are heading (0 north, positive east), speeds m/s. */
export function keepRightPush(i: number, xs: ArrayLike<number>, zs: ArrayLike<number>, yaws: ArrayLike<number>, speeds: ArrayLike<number>, grid: SpatialGrid, cfg: FlowCfg, scratch: number[], out: { x: number; z: number }): void {
  out.x = out.z = 0;
  if (speeds[i]! < cfg.minSpeed) return;
  const fx = Math.sin(yaws[i]!), fz = Math.cos(yaws[i]!), rx = fz, rz = -fx; // forward, and to their right
  const n = grid.query(xs[i]!, zs[i]!, cfg.look, scratch);
  let best = 0;
  for (let k = 0; k < n; k++) {
    const j = scratch[k]!;
    if (j === i || speeds[j]! < cfg.minSpeed || Math.sin(yaws[j]!) * fx + Math.cos(yaws[j]!) * fz > cfg.oncoming) continue;
    const dx = xs[j]! - xs[i]!, dz = zs[j]! - zs[i]!, ahead = dx * fx + dz * fz, lateral = dx * rx + dz * rz;
    if (ahead <= 0 || ahead > cfg.look || Math.abs(lateral) > cfg.width) continue;
    best = Math.max(best, cfg.push * (1 - ahead / cfg.look));
  }
  out.x = rx * best; out.z = rz * best;
}
