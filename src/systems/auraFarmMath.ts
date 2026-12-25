// Pure timing and framing for the aura farm emote (systems/auraFarm.ts). Seconds since the pose began, meters, radians.
import { CONFIG } from "../core/config";

const K = CONFIG.auraFarm, S = K.sky;
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
export const smooth = (v: number): number => { const t = clamp01(v); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, k: number): number => a + (b - a) * k;

/** Camera distance: close on the pose, then back to held. */
export const pullDistance = (t: number, held: number): number => mix(Math.min(K.closeM, held), held, smooth((t - K.pullAt) / K.pullSec));

const isNight = (hour: number): boolean => hour >= S.to || hour < S.dawn;
/** Seconds the sky takes from this hour to night: a rush through plain daylight, then an even run through sunset. */
const sweepSec = (from: number): number => (isNight(from) ? 0 : from < S.from ? S.rushSec + S.sec : S.sec * (S.to - from) / (S.to - S.from));

/** The hour the sky shows t seconds in, having started at `from`. In steps, so the light is not worked out again every frame. */
export function auraHour(t: number, from: number): number {
  const total = sweepSec(from), s = t - S.at;
  if (total === 0 || s <= 0) return from;
  if (s >= total) return S.to;
  const rush = from < S.from ? S.rushSec : 0;
  const hour = s < rush ? mix(from, S.from, s / rush) : mix(Math.max(from, S.from), S.to, (s - rush) / (total - rush));
  return Math.min(S.to, Math.max(from, Math.round(hour / S.step) * S.step));
}

/** How far the moon has risen, 0 under the horizon to 1 behind the head. It comes up while the sunset fades. */
export const moonRise = (t: number, from: number): number => smooth((t - S.at - sweepSec(from) * K.moon.riseFrom) / K.moon.riseSec);

/** The furthest the camera stands back with the head still above a skyline this steep. */
export const heldDistance = (skyline: number): number => Math.max(K.leastM, Math.min(K.holdM, (K.headM - K.camUp) / Math.tan(Math.max(skyline, 0.01))));

/** Radians: the moon is as big as a disc of radiusM standing at the player. */
export const moonRadius = (held: number): number => Math.min(K.moon.maxDeg * Math.PI / 180, Math.atan2(K.moon.radiusM, held));

/** Where the moon stops: behind the head, or higher to clear the skyline, but always with the head in front of it. */
export function moonHeight(held: number, skyline: number): number {
  const head = Math.atan2(K.headM - K.camUp, held), r = moonRadius(held);
  return Math.min(head + r * K.moon.overHead, Math.max(head, skyline + r * K.moon.overSkyline));
}
