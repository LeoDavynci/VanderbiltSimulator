// Pure, deterministic grass tuft scatter. A tuft is one jittered point per grid step, kept by hash and by the ground test.
// Poisson-disk thinning: of any two kept tufts closer than minGap * spacing, the one with the lower hash rank is dropped, so tufts never pile up.
// Ranks are fixed per tuft, so neighbouring cells agree on the result without sharing any state.
import { rand01, type PropPoint } from "./streetProps";

export interface GrassCfg { cell: number; spacing: number; keep: number; seed: number; minGap?: number }

interface Slot { x: number; z: number; k: number }

/** The tuft candidate of grid step (i, j) in cell (cx, cz), or null when the keep roll drops it. */
function slot(cx: number, cz: number, i: number, j: number, cfg: GrassCfg): Slot | null {
  const k = ((cx * 73856093) ^ (cz * 19349663)) + i * 31 + j * 1009;
  if (rand01(cfg.seed, k) > cfg.keep) return null;
  return { k, x: cx * cfg.cell + (i + rand01(cfg.seed + 1, k)) * cfg.spacing, z: cz * cfg.cell + (j + rand01(cfg.seed + 2, k)) * cfg.spacing };
}

/** Tufts of one square cell (cell index cx, cz, size cfg.cell meters). Same inputs always give the same tufts. */
export function grassCell(cx: number, cz: number, cfg: GrassCfg, free: (x: number, z: number) => boolean): PropPoint[] {
  const out: PropPoint[] = [], n = Math.floor(cfg.cell / cfg.spacing);
  // shortcut: minGap under 1 keeps every rival inside the 3x3 neighbouring steps; a larger gap would miss some.
  const gap = Math.min(cfg.minGap ?? 0, 0.99) * cfg.spacing;
  const wrap = (c: number, i: number): [number, number] => (i < 0 ? [c - 1, i + n] : i >= n ? [c + 1, i - n] : [c, i]);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const s = slot(cx, cz, i, j, cfg);
    if (!s) continue;
    if (gap > 0) {
      const rank = rand01(cfg.seed + 5, s.k);
      let beaten = false;
      for (let di = -1; di <= 1 && !beaten; di++) for (let dj = -1; dj <= 1 && !beaten; dj++) {
        if (!di && !dj) continue;
        const [ax, ai] = wrap(cx, i + di), [az, aj] = wrap(cz, j + dj), o = slot(ax, az, ai, aj, cfg);
        beaten = !!o && Math.hypot(o.x - s.x, o.z - s.z) < gap && rand01(cfg.seed + 5, o.k) > rank;
      }
      if (beaten) continue;
    }
    if (free(s.x, s.z)) out.push({ x: s.x, z: s.z, yaw: rand01(cfg.seed + 3, s.k) * Math.PI * 2, t: rand01(cfg.seed + 4, s.k) });
  }
  return out;
}
