import { CONFIG } from "../core/config";
import type { V3 } from "../modes/snow";
import { shotVelocity } from "./ballPhysics";

// Shot timing: hold to fill the meter, let go in the green. Pure, no engine and no player.
const B = CONFIG.basketball, M = B.meter, S = B.shot;

export interface Zone { from: number; to: number } // the green part of the meter, both 0 to 1
export interface ShotState { dist: number; speed: number; air: boolean; fire: boolean } // dist: player to ring, level

/** Wide near the hoop, narrower all the way out with distance, on the run and in the air, wider on fire. */
export function greenZone({ dist, speed, air, fire }: ShotState): Zone {
  const far = Math.max(0, (Math.min(dist, M.farM) - M.nearM) / (M.farM - M.nearM)), run = Math.min(1, speed / CONFIG.student.run);
  const half = (M.near + (M.far - M.near) * far) * Math.min(1, M.farM / dist) ** M.fade * (1 - (1 - M.moving) * run) * (air ? M.air : 1) * (fire ? M.fire : 1);
  return { from: M.center - half, to: M.center + half };
}

export type Verdict = "Perfect" | "Early" | "Late" | "Slightly early" | "Slightly late";
export interface Release { verdict: Verdict; long: number; side: number } // long, side: how far past the middle of the ring and to the side the ball goes, meters

/** What letting go at this point of the meter does. rand gives 0 to 1. */
export function judge(at: number, zone: Zone, rand: () => number): Release {
  const off = at < zone.from ? at - zone.from : at > zone.to ? at - zone.to : 0, by = Math.abs(off), late = off > 0;
  if (!by) return { verdict: "Perfect", long: 0, side: 0 };
  const close = by < Math.min(M.closeBy, (zone.to - zone.from) / 2), verdict: Verdict = close ? (late ? "Slightly late" : "Slightly early") : late ? "Late" : "Early";
  if (close && rand() < M.dropChance) return { verdict, long: M.dropM, side: 0 }; // off the back of the iron and in
  const m = Math.min(M.maxM, M.missM + by * M.perMeter);
  return { verdict, long: late ? m : -m, side: (rand() * 2 - 1) * m * M.side };
}

/** The throw from a hand at `from` toward a ring, off by what the timing earned. */
export function throwAt(from: V3, ring: V3, { long, side }: Pick<Release, "long" | "side">): V3 {
  const dx = ring.x - from.x, dz = ring.z - from.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
  const to = { x: ring.x + ux * long + uz * side, y: ring.y, z: ring.z + uz * long - ux * side };
  if (d >= S.closeM) return shotVelocity(from, to, S.loft, S.maxSpeed);
  // Near the ring the flattest arc would hit it from below, so the ball is lobbed a set height over it.
  const g = B.ball.gravity, up = to.y - from.y, y = Math.sqrt(2 * g * (Math.max(0, up) + S.lobM)), t = (y + Math.sqrt(y * y - 2 * g * up)) / g;
  return { x: (to.x - from.x) / t, y, z: (to.z - from.z) / t };
}

/** The spin a shot leaves the fingers with: backward, square to its way. */
export function backspin(v: V3): V3 { const yaw = Math.atan2(v.x, v.z); return { x: -Math.cos(yaw) * S.spin, y: 0, z: Math.sin(yaw) * S.spin }; }

/** What the distance multiplies a basket by: one more for every timesM. */
export const shotTimes = (dist: number): number => 1 + Math.floor(dist / B.timesM);
/** A basket is worth two, or three from beyond the line, times the distance multiplier. */
export const shotPoints = (dist: number): number => (dist >= B.threeM ? 3 : 2) * shotTimes(dist);
