// Pure pooled-light slot fading: pins each active light to its slot so lights never teleport,
// fades leaving lights down before reusing their slot, and fades new lights smoothly in.

export interface LightSlot<K> {
  key: K | null;
  fade: number;
  active: boolean;
}

export interface LightFadeConfig {
  fadeSec: number;
  swapFadeSec: number;
  edgeFadeFrac: number;
}

/** Smoothly fades light strength down to 0 across the outer edgeFadeFrac of maxRange. */
export function edgeFade(dist: number, maxRange: number, edgeFadeFrac: number): number {
  if (maxRange <= 0 || edgeFadeFrac <= 0) return dist <= maxRange ? 1 : 0;
  const start = maxRange * (1 - edgeFadeFrac);
  if (dist <= start) return 1;
  if (dist >= maxRange) return 0;
  const t = (dist - start) / (maxRange - start);
  return 1 - t * t * (3 - 2 * t);
}

/**
 * Smoothly fades a light in as it rotates into the 180-degree front hemisphere.
 * Lights within rearKeepM stay full strength regardless of view direction.
 * Returns 0 at or behind cosStart, 1 at or ahead of cosFull, smoothstep in between.
 */
export function angleFade(
  dx: number, dz: number, fx: number, fz: number,
  rearKeepM: number, cosStart: number, cosFull: number,
): number {
  const dist = Math.hypot(dx, dz);
  if (dist <= rearKeepM) return 1;
  const fl = Math.hypot(fx, fz);
  if (fl < 1e-4) return 1;
  const cos = (dx * fx + dz * fz) / (dist * fl);
  if (cos <= cosStart) return 0;
  if (cos >= cosFull) return 1;
  const t = (cos - cosStart) / (cosFull - cosStart);
  return t * t * (3 - 2 * t);
}

/** Creates an empty pool of light slots. */
export function createLightSlots<K>(count: number): LightSlot<K>[] {
  return Array.from({ length: Math.max(0, count) }, () => ({ key: null, fade: 0, active: false }));
}

/**
 * Advances pooled light slots toward `wanted` keys without teleporting live lights.
 * Keys already holding a slot keep it and fade up; keys no longer wanted fade down.
 * Unassigned wanted keys fill empty slots immediately (starting at fade 0) or wait for
 * the dimmest fading-out slot to reach 0 before replacing it.
 */
export function stepLightSlots<K>(
  slots: LightSlot<K>[],
  wanted: readonly K[],
  dt: number,
  cfg: LightFadeConfig,
): void {
  if (!slots.length) return;
  const wantSet = new Set(wanted);
  const fadeRate = cfg.fadeSec > 0 ? 1 / cfg.fadeSec : Infinity;
  const swapRate = cfg.swapFadeSec > 0 ? 1 / cfg.swapFadeSec : Infinity;

  const held = new Set<K>();
  for (const s of slots) {
    if (s.key !== null && wantSet.has(s.key)) {
      s.active = true;
      held.add(s.key);
    } else {
      s.active = false;
    }
  }

  const missing: K[] = [];
  for (const k of wanted) {
    if (!held.has(k)) missing.push(k);
  }

  // Fill completely idle slots first so new lights start fading in right away.
  let mIdx = 0;
  for (const s of slots) {
    if (mIdx >= missing.length) break;
    if (s.key === null || (!s.active && s.fade <= 0)) {
      s.key = missing[mIdx++]!;
      s.fade = 0;
      s.active = true;
    }
  }

  // Any remaining wanted keys accelerate the fade-out of the dimmest leaving slots.
  const waiting = missing.length - mIdx;
  const fastSlots = new Set<LightSlot<K>>();
  if (waiting > 0) {
    const leaving = slots.filter((s) => !s.active && s.key !== null).sort((a, b) => a.fade - b.fade);
    for (let i = 0; i < Math.min(waiting, leaving.length); i++) fastSlots.add(leaving[i]!);
  }

  for (const s of slots) {
    if (s.key === null) continue;
    if (s.active) {
      s.fade = Math.min(1, s.fade + dt * fadeRate);
    } else {
      const rate = fastSlots.has(s) ? swapRate : fadeRate;
      s.fade = Math.max(0, s.fade - dt * rate);
      if (s.fade <= 0) {
        if (mIdx < missing.length) {
          s.key = missing[mIdx++]!;
          s.active = true;
        } else {
          s.key = null;
        }
      }
    }
  }
}

/** Clears every slot instantly (e.g. entering an interior or turning off at dawn). */
export function clearLightSlots<K>(slots: LightSlot<K>[]): void {
  for (const s of slots) {
    s.key = null;
    s.fade = 0;
    s.active = false;
  }
}
