// The day's disc golf board. Pure rules, used by the relay and the game. Every course has the same nine targets at the same distances, so the throws at each say it all.
import { CONFIG } from "../core/config";
import { dailyCourse, holePoints, venueAt } from "../modes/discGolf";
import { RACE_BOARD_SIZE } from "./race";

const K = CONFIG.discGolf;
const MAX_THROWS = 99, THROW_SEC = 1.3, NEAR_M = 5; // THROW_SEC: quicker than anyone can throw, see it land and have it back. NEAR_M: poses arrive late

export interface DiscScore { name: string; pts: number; sec: number }

export const roundPoints = (day: string, throws: readonly number[]): number => dailyCourse(day).reduce((sum, spot, i) => sum + holePoints(spot, throws[i]!), 0);
export const cleanThrows = (v: unknown): number[] | null => (Array.isArray(v) && v.length === K.round && v.every((n) => Number.isInteger(n) && n >= 1 && n <= MAX_THROWS) ? (v as number[]) : null);

/** More points first, then the quicker round. */
const order = (a: Omit<DiscScore, "name">, b: Omit<DiscScore, "name">): number => b.pts - a.pts || a.sec - b.sec;
export const beats = (a: Omit<DiscScore, "name">, b: Omit<DiscScore, "name"> | undefined): boolean => !b || order(a, b) < 0;

/** Whether the relay may count it: the thrower is by a course's ring, and that many throws and targets fit in the time since the round began.
 *  shortcut: the throws are taken on trust, since the relay does not see the disc; have it fly each one if friends fake scores. */
export const roundCounts = (throws: readonly number[], sec: number, at: { x: number; z: number } | null): boolean =>
  !!at && Math.hypot(at.x - K.venues[venueAt(at)]!.x, at.z - K.venues[venueAt(at)]!.z) <= K.ringR + NEAR_M && sec >= throws.reduce((a, b) => a + b, 0) * THROW_SEC + (K.round - 1) * K.hitSec;

/** The board with this round on it: one best per name, the best first. */
export function addRound(board: readonly DiscScore[], mine: DiscScore): DiscScore[] {
  const old = board.find((e) => e.name === mine.name), best = beats(mine, old) ? mine : old!;
  return [...board.filter((e) => e.name !== mine.name), best].sort(order).slice(0, RACE_BOARD_SIZE);
}
