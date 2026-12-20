// Pure sky-driven look: aerial perspective haze, the blue hour glow, and the indoor fill that follows the sky.
import { CONFIG } from "../core/config";
import type { Rgb } from "./sky";

const A = CONFIG.aerial, B = CONFIG.blueHour, I = CONFIG.interiorLight;
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number): number => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Fog distance multiplier for a sun elevation: a low sun shines through more air, so distant things haze out sooner. 1 with the sun high. */
export function lowSunHazeMul(elevationDeg: number): number {
  return A.lowSunMul + (1 - A.lowSunMul) * smooth(A.fromDeg, A.toDeg, elevationDeg);
}

/** 0 in daylight and deep night, 1 at the peak of the blue hour. */
export function blueHourAmount(elevationDeg: number): number {
  return smooth(B.inDeg[0], B.inDeg[1], elevationDeg) * (1 - smooth(B.outDeg[0], B.outDeg[1], elevationDeg));
}

/** Window and lamp glow multiplier: 1 normally, up to 1 + glowBoost at the blue hour peak. */
export const blueHourGlow = (elevationDeg: number): number => 1 + B.glowBoost * blueHourAmount(elevationDeg);

/** Indoor ambient for a room whose own fill is `intensity` and `color`: dimmer at night, brighter and sky tinted while daylight comes in. */
export function interiorFill(elevationDeg: number, skyAmbient: Rgb, intensity: number, color: Readonly<Rgb>): { intensity: number; color: Rgb } {
  const leak = smooth(I.leakFromDeg, I.leakFullDeg, elevationDeg), t = I.skyTint * leak;
  return {
    intensity: intensity * (I.nightMul + (I.dayMul - I.nightMul) * leak),
    color: [color[0] + (skyAmbient[0] - color[0]) * t, color[1] + (skyAmbient[1] - color[1]) * t, color[2] + (skyAmbient[2] - color[2]) * t],
  };
}
