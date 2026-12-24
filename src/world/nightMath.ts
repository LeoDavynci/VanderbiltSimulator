import { CONFIG } from "../core/config";
import type { Rgb } from "./sky";

const N = CONFIG.night, B = CONFIG.postProcess;
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number): number => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** 0 in daylight, 1 once the sun is well below the horizon. */
export function nightAmount(elevationDeg: number): number {
  return smooth(N.nightFromDeg, N.nightFullDeg, elevationDeg);
}

/** Star visibility from the zenith color: stars show only while the sky overhead is dark. */
export function starVisibility(zenith: Rgb): number {
  const lum = 0.2126 * zenith[0] + 0.7152 * zenith[1] + 0.0722 * zenith[2];
  return 1 - smooth(N.starZenithLum[0], N.starZenithLum[1], lum);
}

/** Bloom threshold and weight for a night amount (0 day, 1 night). Day values equal the base config. */
export function bloomFor(night: number, profile: typeof B | typeof CONFIG.realism.post | typeof CONFIG.hyper.post = B): { threshold: number; weight: number } {
  const t = clamp01(night);
  return {
    threshold: profile.bloom.threshold + (N.bloom.threshold - profile.bloom.threshold) * t,
    weight: profile.bloom.weight + (N.bloom.weight - profile.bloom.weight) * t,
  };
}

/** Exposure for a night amount: base exposure up to +exposureBoost at full night. */
export function exposureFor(night: number, profile: typeof B | typeof CONFIG.realism.post | typeof CONFIG.hyper.post = B): number {
  return profile.exposure * (1 + N.exposureBoost * clamp01(night));
}

/** Lamp pool alpha from the lamp head emissive level (0 in day, glow value at night). */
export function poolAlpha(emissive: number, fullEmissive: number): number {
  return fullEmissive > 0 ? clamp01(emissive / fullEmissive) * N.poolAlpha : 0;
}
