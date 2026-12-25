// What a driver's own screen works out about a kart race: laps from our position, the live order, gaps and flags. Pure.
import { K1_LAP_M } from "../../shared/k1Track";
import { classify, type KartMode, type KartRacer } from "../net/kart";

const mod = (s: number): number => ((s % K1_LAP_M) + K1_LAP_M) % K1_LAP_M;
/** Meters from track position a to b, the short way round: negative is backwards. */
export const alongDelta = (a: number, b: number): number => mod(b - a + K1_LAP_M / 2) - K1_LAP_M / 2;

/** passed: thirds of the lap driven forwards in order. back: meters driven the wrong way and not yet made up. */
export interface LapTrack { s: number; t: number; passed: number; back: number }
export const startTrack = (s: number, t: number): LapTrack => ({ s, t, passed: 0, back: 0 });

/** One frame on: at track position s at time t. crossed is the moment we went over the line, when that finished a lap. */
export function lapStep(a: LapTrack, s: number, t: number): { track: LapTrack; crossed: number | null } {
  const d = alongDelta(a.s, s);
  let passed = a.passed, crossed: number | null = null;
  if (d > 0) {
    if (passed >= 3 && a.s + d >= K1_LAP_M) { crossed = a.t + (t - a.t) * ((K1_LAP_M - a.s) / d); passed = 0; }
    if (Math.floor((s / K1_LAP_M) * 3) === passed) passed++;
  }
  return { track: { s, t, passed, back: Math.max(0, a.back - d) }, crossed };
}

/** Meters raced, for the order: carried on from the last frame, or read off the lap count when there is none or it no longer fits.
 * The grid is just behind the line, so a kart first seen there has not raced yet. */
export function raceDist(prev: number | undefined, s: number, laps: number): number {
  if (prev !== undefined) {
    const d = prev + alongDelta(mod(prev), s);
    if (Math.abs(d - (laps + 0.5) * K1_LAP_M) <= K1_LAP_M) return d;
  }
  return laps * K1_LAP_M + (laps === 0 && s > K1_LAP_M * 0.85 ? s - K1_LAP_M : s);
}

/** First to last as things stand: a trial by best lap, a grid race with the finishers first, then by distance, the retired last. */
export function liveOrder(racers: readonly KartRacer[], mode: KartMode, dist: ReadonlyMap<number, number>): KartRacer[] {
  if (mode === "trial") return classify(racers, mode);
  const at = (r: KartRacer): number => dist.get(r.id) ?? r.laps * K1_LAP_M - r.slot;
  return [
    ...classify(racers.filter((r) => r.done && !r.out), mode),
    ...racers.filter((r) => !r.done && !r.out).sort((a, b) => at(b) - at(a)),
    ...classify(racers.filter((r) => r.out), mode),
  ];
}

/** Seconds to the kart ahead, from the meters between and our speed. */
export const gapSec = (meters: number, speed: number, minSpeed: number): number => Math.max(0, meters) / Math.max(Math.abs(speed), minSpeed);

/** Someone a lap or more up is within `within` meters behind us. */
export const blueFlag = (mine: number, others: readonly number[], within: number): boolean =>
  others.some((o) => o > mine && mod(mine - o) <= within);

/** 26.512, or 5:01.250 from a minute up. */
export function formatLap(sec: number): string {
  const ms = Math.round(sec * 1000), m = Math.floor(ms / 60000), rest = ((ms % 60000) / 1000).toFixed(3);
  return m ? `${m}:${rest.padStart(6, "0")}` : rest;
}
