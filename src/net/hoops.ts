// Basketball leaderboard: most points in a row without a miss, the week's board and the best ever. Pure rules, no engine imports, used by the relay and the game.
import { CONFIG } from "../core/config";
import { shotPoints } from "../sim/shotMeter";
import { HOOP_SITES } from "../../shared/basketballHoops";
import { RACE_BOARD_SIZE, RACE_PODIUM } from "./race";

export interface HoopScore { name: string; points: number }
export const HOOP_MAX_POINTS = 9999;

const NEAR_M = 150; // well past where the game takes the ball away
const SHOT_SEC = 1.5; // quicker than anyone can shoot, watch it drop and pick it up again
export const nearHoop = (x: number, z: number): boolean => HOOP_SITES.some((h) => Math.hypot(x - h.x, z - h.z) < NEAR_M);
/** Whether someone at the hoops since `since` (ms, 0 for not there) could have scored this many by now, at the most a shot can be worth. */
export const possiblePoints = (points: number, since: number, now: number): boolean => since > 0 && points <= shotPoints(CONFIG.basketball.shot.aimM) * (1 + (now - since) / 1000 / SHOT_SEC);

/** The week's board with this streak on it: one best per name, highest first. */
export function addScore(board: readonly HoopScore[], name: string, points: number): HoopScore[] {
  const best = Math.max(points, board.find((e) => e.name === name)?.points ?? 0);
  return [...board.filter((e) => e.name !== name), { name, points: best }].sort((a, b) => b.points - a.points).slice(0, RACE_BOARD_SIZE);
}

/** The podium, and your own place under it if you are not on it. */
export const topScores = (board: readonly HoopScore[], me: string | null): (HoopScore & { rank: number })[] =>
  board.map((e, i) => ({ ...e, rank: i + 1 })).filter((e) => e.rank <= RACE_PODIUM || e.name === me);
