// Daily race: the day's speed runs and their fastest times. Pure rules, no engine imports, used by the relay and the game.

import { downtown } from "../../shared/broadway/frame";
import { centroid } from "../../shared/centroid";
import { RACE_STARTS } from "./raceStarts";

export interface RaceSpot { id: string; x: number; z: number; start?: boolean } // start false: only ever a finish
export interface RaceTime { name: string; sec: number }

export const RACE_MIN_M = 200;
export const RACE_MAX_M = 500;
export const RACE_COUNT = 3;
export const RACE_PODIUM = 3; // places everyone sees
export const RACE_BOARD_SIZE = 100; // times kept, so someone off the podium can still see their own
export const raceName = (i: number): string => `Speed run ${i + 1}`;
/** A sanity floor only: the rings are far closer than the building centers, so a bike run can take seconds. The relay times runs itself. */
export const RACE_MIN_SEC = 3;
export const RACE_MAX_SEC = 3600;

const nashvilleDay = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }); // slow to make, and asked for every frame
/** The campus date, so everyone gets a new race at midnight in Nashville. */
export const raceDay = (now: Date): string => nashvilleDay.format(now);

/** The Monday that starts the campus week, as a date: weekly boards start over at midnight in Nashville. */
export function raceWeek(now: Date): string {
  const day = new Date(`${raceDay(now)}T00:00Z`);
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  return day.toISOString().slice(0, 10);
}

/** Random numbers that are the same for everyone who starts from the same text. */
export function seeded(text: string): () => number {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Today's start and finish: the same for everyone with the same buildings. Null if none are far enough apart. */
export function dailyRoute<T extends RaceSpot>(day: string, spots: readonly T[]): [T, T] | null {
  const next = seeded(day), sorted = [...spots].sort((a, b) => (a.id < b.id ? -1 : 1));
  const pairs = sorted.flatMap((a) => {
    if (a.start === false) return [];
    const far = sorted.filter((b) => { const d = Math.hypot(a.x - b.x, a.z - b.z); return d >= RACE_MIN_M && d <= RACE_MAX_M; });
    return far.length ? [{ a, far }] : [];
  });
  const from = pairs[Math.floor(next() * pairs.length)];
  return from ? [from.a, from.far[Math.floor(next() * from.far.length)]!] : null;
}

/** The day's speed runs, sharing no building. The relay and the game must get the same list in the same order. */
export function dailyRoutes<T extends RaceSpot>(day: string, spots: readonly T[]): [T, T][] {
  const routes: [T, T][] = [];
  let left = spots;
  for (let i = 0; i < RACE_COUNT; i++) {
    const r = dailyRoute(i ? `${day}#${i}` : day, left);
    if (!r) break;
    routes.push(r);
    left = left.filter((s) => s !== r[0] && s !== r[1]);
  }
  return routes;
}

export interface Standing extends RaceTime { rank: number; behind?: number } // behind: seconds off the last podium place

/** The podium, and your own place under it if you are not on it. */
export function standings(board: readonly RaceTime[], me: string | null): Standing[] {
  const rows: Standing[] = board.slice(0, RACE_PODIUM).map((e, i) => ({ ...e, rank: i + 1 }));
  const mine = board.findIndex((e) => e.name === me);
  if (mine >= RACE_PODIUM) rows.push({ ...board[mine]!, rank: mine + 1, behind: board[mine]!.sec - board[RACE_PODIUM - 1]!.sec });
  return rows;
}

export interface RaceGround extends RaceSpot { radius: number } // radius: how far its walls reach from (x, z)

/** The named buildings a race can use, as the game and the relay both see them. */
export function raceSpots(buildings: readonly { id?: string; name?: string; footprint: readonly (readonly [number, number])[] }[]): (RaceGround & { name: string; footprint: [number, number][] })[] {
  return buildings.flatMap((b) => {
    if (!b.id || !b.name || downtown(b.footprint[0]![0])) return []; // nobody runs from campus to Lower Broadway: you ride there
    const footprint = b.footprint as [number, number][], { x, z } = centroid(footprint);
    return [{ id: b.id, name: b.name, footprint, x, z, start: RACE_STARTS.has(b.name), radius: Math.max(...footprint.map(([px, pz]) => Math.hypot(px - x, pz - z))) }];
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
