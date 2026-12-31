import { avatarPose, strideLen } from "../player/avatarAnim";
import { CONFIG } from "../core/config";
import { ragdollPose } from "../player/knock";
import { SLAP, type Pursuer } from "./barPursuit";

export function pursuitPose(r: Pursuer, time: number, scale: number) {
  if (r.fall !== undefined) return ragdollPose(SLAP, r.fall, CONFIG.barFight.chairRest);
  const pose = avatarPose({ mode: "walk", speed: r.speed, grounded: true, vy: 0, slide: false,
    ride: null, phase: r.phase, time, climbT: 0, stride: strideLen(r.speed), scale, punchP: r.punchP, punchMove: SLAP });
  if (r.stun) pose.lean -= Math.min(0.45, r.stun * 2);
  return pose;
}
