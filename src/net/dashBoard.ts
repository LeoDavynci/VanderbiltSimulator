// The dash records: the best time ever for each distance. Pure rules, used by the relay and the game.
import { gridPoint } from "../../shared/grid";
import { breakGain, laneLap, laneMid, laneOf, laneS, lapStep, LAP_M, onTrack, TRACK, trackAt, trackFromWorld, trackPoint } from "../../shared/track";
import { CONFIG } from "../core/config";

export const DASHES = [100, 200, 400, 800] as const;
export type Dash = (typeof DASHES)[number];
export const isDash = (d: unknown): d is Dash => DASHES.includes(d as Dash);
export interface DashTime { name: string; sec: number }
/** One per distance, in the order of DASHES. null: nobody has run it. */
export type DashRecords = readonly (DashTime | null)[];
export const noRecords = (): DashRecords => DASHES.map(() => null);

const D = CONFIG.dash;
/** Where a dash starts in a lane (grid u, w), ahead meters on from the line. All finish on the same line, so the outside lanes start
 *  further round. The 100 is dead straight, from the chute. The 800 runs one bend in lanes, then everyone may cut to the inside. */
export function startPoint(dist: Dash, lane: number, ahead = 0): [number, number] {
  if (dist === 100) return [TRACK.n - dist + ahead, TRACK.w + TRACK.r + laneMid(lane)];
  const lap = laneLap(lane), from = dist === 800 ? (lap - LAP_M) / 2 + breakGain(lane) : lap - dist;
  return trackPoint(laneS(lane, from + ahead), laneMid(lane));
}
export const startWorld = (dist: Dash, lane: number, ahead = 0): { x: number; z: number } => { const [x, z] = gridPoint(TRACK.grid, ...startPoint(dist, lane, ahead)); return { x, z }; };
/** The same start in meters round the lap. */
export const startS = (dist: Dash, lane: number): number => trackAt(...startPoint(dist, lane)).s;
/** Whether someone at a world point is on the track within reach of s. */
export function nearLine(at: { x: number; z: number }, s: number): boolean {
  const t = trackFromWorld(at.x, at.z);
  return onTrack(t.off) && Math.abs(lapStep(s, t.s)) <= D.relayReachM;
}

/** Whether someone at a world point is by the start of a dash, in the lane they stand in. */
export const nearStart = (at: { x: number; z: number }, dist: Dash): boolean => nearLine(at, startS(dist, laneOf(trackFromWorld(at.x, at.z).off)));

/** Whether the relay may count a time: possible to run, as long as the relay saw it take, and the runner now by the finish.
 *  shortcut: the relay does not follow the runner round the lap; track their poses if friends fake times. */
export const dashCounts = (dist: Dash, sec: number, elapsed: number, at: { x: number; z: number } | null): boolean =>
  !!at && sec >= dist / D.maxAvgMps && Math.abs(elapsed - sec) <= D.slackSec && nearLine(at, 0);
