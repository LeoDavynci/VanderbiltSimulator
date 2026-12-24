// Pure helpers for the player sound effects. Units are meters and seconds.
export const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Seconds between footfalls at horizontal speed hs, or Infinity when standing. */
export function stepInterval(hs: number, running: boolean, walkLen: number, runLen: number): number {
  return hs < 0.4 ? Infinity : (running ? runLen : walkLen) / hs;
}

/** 0..1 loudness of the wind rush for a total speed. Zero on foot. */
export const airGain = (speed: number, airborne: boolean, min: number, full: number): number => (airborne ? smooth(min, full, speed) : 0);

/** 0..1 loudness of rustling leaves for a distance to the nearest trunk (Infinity when none). */
export const rustleGain = (dist: number, range: number): number => (Number.isFinite(dist) ? 1 - smooth(range * 0.25, range, dist) : 0);

/** 0..1 loudness of a voice or horn `range` meters from full to silent. Height counts only past `slack`, so level ground sounds as it does flat. */
export function earGain(dx: number, dy: number, dz: number, range: number, slack: number): number {
  return Math.max(0, 1 - Math.hypot(dx, Math.max(0, Math.abs(dy) - slack), dz) / range);
}

/** Tire squeal gain (0..1) and center frequency (Hz) from axle skid (0..1) and car speed (m/s). */
export function tireSqueal(skid: number, speed: number, minSkid: number, fullSkid: number, minSpeed: number, fullSpeed: number, baseHz: number, spanHz: number): { gain: number; hz: number } {
  const g = smooth(minSkid, fullSkid, skid) * smooth(minSpeed, fullSpeed, speed);
  return { gain: g, hz: baseHz + g * spanHz };
}

/** Engine tone pitch (Hz) and gain (0..1) from engine rpm and idle/shift bounds. */
export function engineTone(rpm: number, idleRpm: number, maxRpm: number, baseHz: number, spanHz: number, speed: number): { gain: number; hz: number } {
  const frac = Math.min(1, Math.max(0, (rpm - idleRpm) / Math.max(1, maxRpm - idleRpm)));
  return { gain: 0.45 + 0.55 * smooth(0, 20, speed), hz: baseHz + frac * spanHz };
}

/** How much of the idle and high rev engine recordings to play at a pitch: all idle below `from`, all revs above `to`, equally loud between. */
export function engineBlend(hz: number, from: number, to: number): { idle: number; rev: number } {
  const a = smooth(from, to, hz) * Math.PI / 2;
  return { idle: Math.cos(a), rev: Math.sin(a) };
}

export interface SurfacePath { kind: string; width: number; points: readonly (readonly [number, number])[]; area?: boolean }
export type Surface = "grass" | "hard";

const segDist = (px: number, pz: number, a: readonly [number, number], b: readonly [number, number]): number => {
  const ex = b[0] - a[0], ez = b[1] - a[1], l2 = ex * ex + ez * ez;
  const t = l2 === 0 ? 0 : Math.min(1, Math.max(0, ((px - a[0]) * ex + (pz - a[1]) * ez) / l2));
  return Math.hypot(px - (a[0] + ex * t), pz - (a[1] + ez * t));
};
const inPolygon = (px: number, pz: number, ring: readonly (readonly [number, number])[]): boolean => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i]!, b = ring[j]!;
    if (a[1] > pz !== b[1] > pz && px < ((b[0] - a[0]) * (pz - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
};

/** What the ground is made of at a point: paved (sidewalks, roads, steps, plazas) or grass everywhere else. */
export class SurfaceMap {
  private readonly items: { p: SurfacePath; half: number; minX: number; maxX: number; minZ: number; maxZ: number }[] = [];

  constructor(paths: readonly SurfacePath[], edge: number) {
    for (const p of paths) {
      if (p.kind === "lawn" || p.points.length < 2) continue;
      const half = p.area ? 0 : Math.max(p.width / 2, 1) + edge, xs = p.points.map((q) => q[0]), zs = p.points.map((q) => q[1]);
      this.items.push({ p, half, minX: Math.min(...xs) - half, maxX: Math.max(...xs) + half, minZ: Math.min(...zs) - half, maxZ: Math.max(...zs) + half });
    }
  }

  at(x: number, z: number): Surface {
    for (const it of this.items) {
      if (x < it.minX || x > it.maxX || z < it.minZ || z > it.maxZ) continue;
      if (it.p.area ? inPolygon(x, z, it.p.points) : it.p.points.some((a, i) => i > 0 && segDist(x, z, it.p.points[i - 1]!, a) <= it.half)) return "hard";
    }
    return "grass";
  }
}
