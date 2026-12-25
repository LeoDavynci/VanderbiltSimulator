// Pure helpers for day/night ambient audio crossfading and owl hoot scheduling. No DOM/Babylon imports so Vitest can run it.
import { CONFIG } from "../core/config";
import { birdsAbroad } from "../props/ambientMath";
import { skyState } from "../world/sky";

export interface OwlNote {
  delaySec: number;
  durSec: number;
  startHz: number;
  endHz: number;
  gain: number;
}

/** Day ambience (bird chirps) runs only while the sun is high enough for birds; night swaps to breeze and owls. */
export const isAmbientDay = (hour: number): boolean => birdsAbroad(skyState(hour).elevationDeg, CONFIG.ambient);

/** Whether outdoor nature audio should play right now (silenced when unfocused or indoors). */
export const ambientAudible = (focused: boolean, indoors: boolean): boolean => focused && !indoors;

/** Layer multipliers: never birds at night, never owls or night breeze in the morning/day, and silent indoors. */
export function ambientGains(audible: boolean, day: boolean, dayMix: number): { day: number; night: number } {
  if (!audible) return { day: 0, night: 0 };
  return day ? { day: dayMix, night: 0 } : { day: 0, night: 1 - dayMix };
}

/** Linearly approach target over fadeSec, snapping to exact 0 or 1 at the endpoints. */
export function stepFade(cur: number, target: 0 | 1, fadeSec: number, dt: number): number {
  const step = fadeSec > 0 ? Math.max(0, dt) / fadeSec : 1;
  return cur < target ? Math.min(target, cur + step) : Math.max(target, cur - step);
}

/** Four-note owl call ("hoo, hoo, hoo-hooo") with slight downward pitch bend on each note. */
export function owlCallNotes(baseHz: number, gain: number): readonly OwlNote[] {
  return [
    { delaySec: 0, durSec: 0.16, startHz: baseHz, endHz: baseHz * 0.96, gain: gain * 0.8 },
    { delaySec: 0.36, durSec: 0.16, startHz: baseHz * 1.02, endHz: baseHz * 0.97, gain: gain * 0.9 },
    { delaySec: 0.78, durSec: 0.14, startHz: baseHz * 0.98, endHz: baseHz * 0.94, gain: gain * 0.85 },
    { delaySec: 0.98, durSec: 0.52, startHz: baseHz, endHz: baseHz * 0.84, gain },
  ];
}

/** One background at a time. Clubs that run their own show leave the shared channel quiet. */
export function background(campus: boolean, indoors: boolean, bar: boolean): "nature" | "street" | "bar" | "quiet" {
  if (indoors) return bar ? "bar" : "quiet";
  return campus ? "nature" : "street";
}
