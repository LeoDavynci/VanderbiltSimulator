// Field goal points: scoring one kick from what the player sends, and the week's board of best visits. Pure rules, used by the relay and the game.
import { greensAfter, kickDistance, kickPoints, ringOf, teeProblem, toLocal, zoneHalf, type End, type Spot } from "../modes/kick";

export interface KickScore { name: string; pts: number }
/** One kick: where the ball was teed (local to that end's posts), where the needle stopped, and whether it was on a phone held upright, which gets a wider zone. */
export interface Kick { end: End; x: number; z: number; needle: number; upright?: boolean }

const BOARD_SIZE = 100, PODIUM = 3, NEAR_M = 8; // NEAR_M: how far from the tee the kicker's last pose may be, after the follow through
export const KICK_GAP_MS = 2500; // stepping back, running up and the flight take longer than this

/** What a kick is worth to a player with this many greens in a row, and the greens they have after it. */
export function scoreKick(k: Kick, greens: number): { pts: number; greens: number } {
  const dist = kickDistance(k), ring = ringOf(k.needle, zoneHalf(dist, k.upright));
  return { pts: kickPoints(dist, ring, greens), greens: greensAfter(greens, ring) };
}

/** Whether the relay may count it: a legal tee, with the kicker standing by it.
 *  shortcut: the needle is taken on trust, since the relay does not run the meter; have it time the sweeps if friends fake scores. */
export const kickCounts = (k: Kick, at: Spot | null): boolean => {
  if (!at || teeProblem(k.end, k)) return false;
  const me = toLocal(k.end, at);
  return Math.hypot(me.x - k.x, me.z - k.z) <= NEAR_M;
};

/** The week's board with this visit on it: one best per name, highest first. */
export function addVisit(board: readonly KickScore[], name: string, pts: number): KickScore[] {
  const best = Math.max(pts, board.find((e) => e.name === name)?.pts ?? 0);
  return [...board.filter((e) => e.name !== name), { name, pts: best }].sort((a, b) => b.pts - a.pts).slice(0, BOARD_SIZE);
}

/** The podium, and your own place under it if you are not on it. */
export function kickStandings<T extends { name: string }>(board: readonly T[], me: string | null): (T & { rank: number })[] {
  return board.map((e, i) => ({ ...e, rank: i + 1 })).filter((e) => e.rank <= PODIUM || e.name === me);
}

export const formatPoints = (pts: number): string => pts.toLocaleString("en-US");
