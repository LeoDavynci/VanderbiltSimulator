// Pure: what the campus is doing at an hour of the game clock (0..24). No Babylon imports so Vitest can run it.
import { CONFIG } from "../core/config";

const S = CONFIG.schedule;
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 1 at the center of a meal, easing to 0 at one width away. */
const bump = (h: number, at: number, width: number): number => 1 - smooth(0, width, Math.abs(h - at));

export interface Phase { target: number; rush: number; meal: number; lawn: number }
export type GoalKind = "class" | "dine" | "home" | "hang" | "late";
const TUESDAY = 2;
const isWeekend = (weekday: number): boolean => weekday === 0 || weekday === 6;
/** Thursday, Friday or Saturday night, still going in the small hours of the next day. */
export const isPartyNight = (hour: number, weekday: number): boolean => { const d = hour < 5 ? (weekday + 6) % 7 : weekday; return d >= 4 && (hour < 5 || hour >= 18); };
/** 0..1: how much of the campus that is still up is out for food, coming from the library or on the way to a party. */
export const lateness = (hour: number): number => (hour < 12 ? 1 - smooth(S.late.fade[0], S.late.fade[1], hour) : smooth(S.late.rise[0], S.late.rise[1], hour));

/** Minutes since the last class let out, or Infinity before the first one. Only inside the passing window do halls empty. */
function sinceBell(hour: number): number {
  const m = hour * 60;
  for (let h = S.lastEnd; h >= S.firstEnd; h--) { const d = m - (h * 60 + S.endMinute); if (d >= -4 && d <= S.passMin) return d; }
  return Infinity;
}

/** How full the campus is (share of the crowd pool), plus the three things that lift it. rush: 1 the moment a class lets out, easing to 0
 * over the passing period (a little before the bell, as people gather at doors). weekday 0 is Sunday: weekends have no classes, a slow morning and lawns from noon. */
export function dayPhase(hour: number, weekday = TUESDAY): Phase {
  const off = isWeekend(weekday), d = off ? Infinity : sinceBell(hour);
  const rush = d === Infinity ? 0 : d < 0 ? 0.35 : d < 2 ? 1 : 1 - smooth(2, S.passMin, d);
  const meal = Math.max(bump(hour, S.lunch.at, S.lunch.width), bump(hour, S.dinner.at, S.dinner.width));
  const lawn = smooth(off ? S.weekend.lawnFrom : S.lawnFrom, off ? S.weekend.lawnFull : S.lawnFull, hour) * (1 - smooth(S.lawnFade[0], S.lawnFade[1], hour));
  const up = S.awake[0] + (off ? S.weekend.sleepIn : 0);
  const awake = smooth(up - 1, up + 0.5, hour) * (1 - smooth(S.awake[1] - 1.5, S.awake[1] + 1.5, hour));
  const base = S.base.night + (S.base.day - S.base.night) * awake;
  const night = lateness(hour) * (1 - awake) * (isPartyNight(hour, weekday) ? S.late.party : S.late.quiet);
  const target = Math.min(1, base + night + awake * (S.boost.rush * rush + S.boost.meal * meal + S.boost.lawn * lawn));
  return { target, rush, meal, lawn };
}

/** How full Lower Broadway is: slow mornings, lunch, and packed from sundown until the bars close. No classes, no lawns. */
export function barPhase(hour: number): Phase {
  const line = CONFIG.broadway.crowd, i = Math.max(1, line.findIndex(([h]) => h >= hour)), [h0, a] = line[i - 1]!, [h1, b] = line[i]!;
  return { target: a + ((b - a) * (hour - h0)) / (h1 - h0), rush: 0, meal: 0, lawn: 0 };
}

/** 0..1: how far Lower Broadway is into its nightly madness: nothing before nine, everything by a few minutes past, over when the bars close. */
export function barRush(hour: number): number {
  const { rise, fade } = CONFIG.broadway.night;
  return hour < 12 ? 1 - smooth(fade[0], fade[1], hour) : smooth(rise[0], rise[1], hour);
}

/** Relative chance that a student heading somewhere is going to class, a meal, home to a residence or to hang out. */
export function goalWeights(hour: number, weekday = TUESDAY): Record<GoalKind, number> {
  const p = dayPhase(hour, weekday), classTime = isWeekend(weekday) ? S.weekend.study : 1 - smooth(S.lawnFrom - 0.5, S.lawnFrom + 0.5, hour);
  const night = 1 - smooth(S.awake[0] - 1, S.awake[0] + 0.5, hour) * (1 - smooth(S.awake[1] - 1.5, S.awake[1] + 1.5, hour));
  return {
    class: (0.25 + 0.9 * p.rush) * classTime * (1 - night),
    dine: 0.08 + 1.1 * p.meal,
    home: 0.12 + 0.9 * night + 0.35 * (1 - classTime),
    late: 1.2 * lateness(hour),
    hang: 0.1 + 0.35 * p.lawn + 0.1 * (1 - night),
  };
}

/** Index chosen with chance proportional to each weight; -1 when every weight is zero. */
export function pickWeighted(weights: readonly number[], rnd: number): number {
  const sum = weights.reduce((a, w) => a + Math.max(0, w), 0);
  if (sum <= 0) return -1;
  let r = rnd * sum;
  for (let i = 0; i < weights.length; i++) { r -= Math.max(0, weights[i]!); if (r < 0) return i; }
  return weights.length - 1;
}
