// Daily race: the day's two buildings and the fastest times. Pure rules, no engine imports, used by the relay and the game.

import { centroid } from "../world/buildingChunks";

export interface RaceSpot { id: string; x: number; z: number }
export interface RaceTime { name: string; sec: number }

export const RACE_MIN_M = 200;
export const RACE_MAX_M = 500;
export const RACE_BOARD_SIZE = 5;
/** Faster than anyone can run RACE_MIN_M, and longer than any honest run. */
export const RACE_MIN_SEC = 20;
export const RACE_MAX_SEC = 3600;

const nashvilleDay = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }); // slow to make, and asked for every frame
/** The campus date, so everyone gets a new race at midnight in Nashville. */
export const raceDay = (now: Date): string => nashvilleDay.format(now);

/** Today's start and finish: the same for everyone with the same buildings. Null if none are far enough apart. */
export function dailyRoute<T extends RaceSpot>(day: string, spots: readonly T[]): [T, T] | null {
  let h = 2166136261;
  for (const c of day) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const next = (): number => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const sorted = [...spots].sort((a, b) => (a.id < b.id ? -1 : 1));
  const pairs = sorted.flatMap((a) => {
    const far = sorted.filter((b) => { const d = Math.hypot(a.x - b.x, a.z - b.z); return d >= RACE_MIN_M && d <= RACE_MAX_M; });
    return far.length ? [{ a, far }] : [];
  });
  const from = pairs[Math.floor(next() * pairs.length)];
  return from ? [from.a, from.far[Math.floor(next() * from.far.length)]!] : null;
}

export interface RaceGround extends RaceSpot { radius: number } // radius: how far its walls reach from (x, z)

/** The named buildings a race can use, as the game and the relay both see them. */
export function raceSpots(buildings: readonly { id?: string; name?: string; footprint: readonly (readonly [number, number])[] }[]): (RaceGround & { name: string; footprint: [number, number][] })[] {
  return buildings.flatMap((b) => {
    if (!b.id || !b.name) return [];
    const footprint = b.footprint as [number, number][], { x, z } = centroid(footprint);
    return [{ id: b.id, name: b.name, footprint, x, z, radius: Math.max(...footprint.map(([px, pz]) => Math.hypot(px - x, pz - z))) }];
  });
}

const RING_SLACK_M = 40; // the ring is on open ground beside the building, not at its middle
export const atSpot = (s: RaceGround, x: number, z: number): boolean => Math.hypot(x - s.x, z - s.z) <= s.radius + RING_SLACK_M;

const CLOCK_SLACK_SEC = 3; // poses arrive a few times a second, and late
/** Whether the relay saw this run: they were last at the start `leftAt` (ms, 0 for never) and it cannot have taken less time than has passed since. */
export const believable = (sec: number, leftAt: number, now: number): boolean => leftAt > 0 && sec >= (now - leftAt) / 1000 - CLOCK_SLACK_SEC;

/** The board with this time on it: one best per name, fastest first. */
export function addTime(board: readonly RaceTime[], name: string, sec: number): RaceTime[] {
  const best = Math.min(sec, board.find((e) => e.name === name)?.sec ?? Infinity);
  return [...board.filter((e) => e.name !== name), { name, sec: best }].sort((a, b) => a.sec - b.sec).slice(0, RACE_BOARD_SIZE);
}
