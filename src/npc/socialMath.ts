// Pure: how people walk, stand, talk and notice things together. The numbers come from studies of real pedestrians (docs/social-crowd.md).
// No Babylon imports so Vitest can run it.
import { CONFIG } from "../core/config";
import { pickWeighted } from "../props/campusSchedule";

const S = CONFIG.crowd.social;
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

/** Where friend k of n walks, relative to the leader (friend 0): meters to the right and behind. Two go side by side, three bend into a V and four into a U, so everyone sees everyone. */
export function formation(n: number, k: number): { lat: number; back: number } {
  const lead = Math.floor((n - 1) / 2), at = k === 0 ? lead : k <= lead ? k - 1 : k; // left to right, with the leader in the middle
  const back = (p: number): number => (n > 2 && p > 0 && p < n - 1 ? S.crew.bend : 0);
  return { lat: (at - lead) * S.crew.gap, back: back(at) - back(lead) };
}

/** Bigger groups walk slower. */
export const crewPace = (n: number): number => 1 - S.crew.slowPer * (n - 1);
/** How many friends set out together, 2 to 4. */
export const crewSize = (rnd: number): number => 2 + pickWeighted(S.crew.sizes, rnd);

/** Whether a circle of n that has stood for age seconds is now two conversations: one holds about four people. */
export const hasSplit = (n: number, age: number): boolean => n > S.circle.most && age > S.circle.splitSec;

/** Who person slot of n is listening to (their own slot when they are the one talking). Until the circle splits, anyone past the fourth only listens. */
export function speakerOf(slot: number, n: number, turn: number, split: boolean): number {
  if (!split) return turn % Math.min(n, S.circle.most);
  const half = Math.ceil(n / 2);
  return slot < half ? turn % half : half + (turn % (n - half));
}

/** Where person slot of n stands around (cx, cz), and the middle they face. A split circle becomes two, drawn a little apart. */
export function circleSpot(slot: number, n: number, split: boolean, cx: number, cz: number, a0: number): { x: number; z: number; fx: number; fz: number } {
  const H = CONFIG.crowd.huddle, half = Math.ceil(n / 2), first = slot < half;
  const m = split ? (first ? half : n - half) : n, k = split && !first ? slot - half : slot, side = split ? (first ? 1 : -1) * S.circle.apart : 0;
  const fx = cx + Math.sin(a0) * side, fz = cz + Math.cos(a0) * side, r = H.radius + H.radiusPerExtra * (m - 2), a = a0 + (k * 2 * Math.PI) / m;
  return { x: fx + Math.sin(a) * r, z: fz + Math.cos(a) * r, fx, fz };
}

export type Busy = "phone" | "music" | "group" | "alone";
/** Chance of noticing something odd nearby, next to people in company (1), who notice the most. */
export const noticeOdds = (b: Busy): number => S.notice[b] / S.notice.group;

/** Of the people passing a crowd of n staring at something, the share who look too and the share who stop. Grows with every doubling. */
export function drawOdds(n: number): { look: number; stop: number } {
  const u = clamp01(Math.log(Math.max(1, n)) / Math.log(S.sky.full)), at = (r: readonly [number, number]): number => r[0] + (r[1] - r[0]) * u;
  return { look: at(S.sky.look), stop: at(S.sky.stop) };
}

/** Chance of holding a door for the nearest follower d meters back: near certain close by, never quite zero far off, which is the joke. */
export const holdOdds = (d: number, followers: number): number => (d > S.door.far ? 0 : Math.min(1, S.door.least + (1 - S.door.least) * clamp01(1 - (d - S.door.near) / (S.door.far - S.door.near)) + S.door.perExtra * (followers - 1)));
/** Seconds they wait, longer for more people. */
export const holdSec = (d: number, followers: number): number => Math.min(S.door.maxSec, S.door.sec + d / S.door.jogSpeed + S.door.secPerExtra * (followers - 1));
