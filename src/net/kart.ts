// Go-kart races at K1 Speed: what the relay and the game tell each other, and the rules that need no clock. No engine imports.
import { K1_LAPS } from "../../shared/k1Track";
import type { RaceTime } from "./race";

/** trial: the fastest single lap wins. grid: lined up on the grid, the first over the line wins. */
export type KartMode = "trial" | "grid";
/** open: nobody waiting. countdown: the next race is filling up. grid: karts sit in their boxes. lights: the five red lights come on, one a second,
 * then go out after a wait nobody knows. race: under way. results: the podium, then on to the next. */
export type KartPhase = "open" | "countdown" | "grid" | "lights" | "race" | "results";

/** Someone checked in for the next race. This list fills during any phase. */
export interface KartEntry { id: number; name: string; vote: KartMode | null }
export interface KartRacer {
  id: number; name: string;
  slot: number; // grid box, 0 is pole
  laps: number; // laps finished
  last: number | null; best: number | null; // seconds
  total: number; // seconds from lights out to the end of the last finished lap, without penalties
  penalty: number; // seconds added at the end: a jump start costs KART_JUMP_SEC
  done: boolean; // took the checkered flag
  out: boolean; // retired, or left
}
/** Everything about the race, sent whole after any change and to everyone who comes in. left: seconds to the end of a phase that has a clock
 * (countdown, grid, results, and a race once the first kart is home), else null. The lights phase never says when they go out. */
export interface KartState { phase: KartPhase; mode: KartMode; left: number | null; next: KartEntry[]; racers: KartRacer[] }

export type KartOut =
  | { t: "kjoin" } // check in for the next race
  | { t: "kleave" } // and take that back
  | { t: "kvote"; mode: KartMode }
  | { t: "klap"; lap: number; sec: number } // we finished lap `lap` (1 first), in sec
  | { t: "kquit" }; // retire from the race
export interface KartMsg { t: "kart"; state: KartState }
/** The fastest laps ever driven, one a player, best first. record: board[0] was set just now. */
export interface KartTopMsg { t: "ktop"; board: RaceTime[]; record?: true }

export const KART_COUNTDOWN_SEC = 25; // from the first check in, or the end of the last race
export const KART_GRID_SEC = 6;
export const KART_LIGHTS = 5; // one a second
export const KART_HOLD_SEC: readonly [number, number] = [0.6, 3]; // then this long until they go out
export const KART_FINISH_SEC = 60; // after the first kart is home the rest have this long
export const KART_RACE_MAX_SEC = 900; // nobody has finished: call it off
export const KART_RESULTS_SEC = 15;
export const KART_JUMP_SEC = 5;
export const KART_JUMP_M = 0.6; // farther than this out of the box at lights out is a jump start
export const KART_MIN_LAP_SEC = 15; // the real record is about 25 s
export const KART_LAPS = K1_LAPS;
export const KART_TOP_SIZE = 10; // laps kept for all time

/** Finishing order, best first. Trial: by best lap, which stands even if they retired later. Grid: more laps first, then less time with penalties, and those who are out last. */
export function classify(racers: readonly KartRacer[], mode: KartMode): KartRacer[] {
  const time = (r: KartRacer): number => r.total + r.penalty;
  return [...racers].sort((a, b) => mode === "trial"
    ? (a.best ?? Infinity) - (b.best ?? Infinity) || a.slot - b.slot
    : +a.out - +b.out || b.laps - a.laps || time(a) - time(b) || a.slot - b.slot);
}
