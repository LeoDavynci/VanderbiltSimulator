// A player who leaves does not vanish: their avatar stays on as an NPC for a while (standing here, strolling in wanderMath). Pure, no engine imports.
import { CONFIG } from "../core/config";
import type { NetPose, RideCode } from "./protocol";

/** The part of a remote player's drawn state that decides where they end up. */
export interface Shown { x: number; y: number; z: number; yaw: number; ride: RideCode; squirrel: boolean; grounded: boolean; seatHeight?: number; fsae?: boolean }

const BESIDE_RIDE_M = 2; // out of a car, bike or scooter, onto the ground to its right

/** The pose of the NPC they become. On foot they stay put (a sitter keeps the chair). Out of a ride, a squirrel suit or the air they stand on the ground below, beside the ride. */
export function standingPose(s: Shown, ground: (x: number, z: number) => number): NetPose {
  const off = s.ride !== 0 || s.squirrel || !s.grounded || !!s.fsae;
  const side = s.ride !== 0 ? BESIDE_RIDE_M : 0;
  const x = s.x + Math.cos(s.yaw) * side, z = s.z - Math.sin(s.yaw) * side; // yaw 0 faces north, so east (+x) is the right hand
  const sitting = !off && s.seatHeight !== undefined;
  return {
    x, z, y: off ? ground(x, z) : s.y, yaw: s.yaw, speed: 0, vy: 0, grounded: true, slide: false, glide: false, squirrel: false, ride: 0, down: false, punch: false,
    ...(sitting ? { seatHeight: s.seatHeight } : {}),
  };
}

/** Whether an NPC left behind should go now: never while the player is looking close, once the linger is over and they are far, and always after the cap. */
export function leftBehindDone(ageSec: number, distM: number): boolean {
  const L = CONFIG.leftBehind;
  return ageSec >= L.capSec || (ageSec >= L.lingerSec && distM >= L.farM);
}

/** What the NPC's name plate says. */
export const npcName = (name: string): string => `${name} (NPC)`;
