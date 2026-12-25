import { CONFIG } from "../core/config";
import { smoothstep01 } from "./avatarAnim";

const B = CONFIG.luckyClub.show.ride, F = B.fall;

/** Roll about the saddle. The left hand reaches for the strap and the free arm rises as balance goes. */
export function buckPose(lean: number, roll: number, pitch: number, calm: boolean) {
  return {
    tilt: roll - lean * B.riderTilt * (calm ? 0.5 : 1), pitch: pitch * 0.65,
    legIn: -B.legSpread, legL: 0.95, legR: 0.95, kneeL: 1.1, kneeR: 1.1,
    armL: 0.15, elbowL: 0.56, armOut: 0, armR: 0.35, elbowR: 0.52,
    outR: 0.65 + B.armLift * Math.abs(lean), lean: 0.14,
  };
}

/** Keep horizontal momentum until impact. Solve the launch velocity for the pad height,
 * then absorb the landing with a small bounce, bent knees and a bracing arm. */
export function fallFrame(time: number, startHip: number, roll: number, pitch: number, calm: boolean) {
  const t = Math.min(time, F.flight), travel = t / F.flight, turn = smoothstep01(travel);
  const settle = Math.max(0, Math.min(1, (time - F.flight) / F.settle));
  const bounce = calm ? 0 : Math.sin(Math.PI * settle) * (1 - settle) * F.rebound;
  const hip = startHip + (F.matHip - startHip) * travel + 0.5 * F.gravity * t * (F.flight - t) + bounce;
  const sign = Math.sign(roll), reach = Math.sin(Math.PI * travel);
  const spread = 0.9 * turn + 0.45 * reach;
  return {
    hip, travel, side: -sign * F.sideM, done: time >= F.flight + F.settle,
    pose: {
      tilt: roll + (sign * F.roll - roll) * turn - sign * bounce,
      pitch: pitch * (1 - turn), lean: 0.14 + turn * 0.18,
      armL: 0.15 + turn, armR: 0.35 + turn * 0.7, armOut: spread * (1 - turn) + 0.12 * turn,
      outR: (0.65 + B.armLift) * (1 - turn), elbowL: 0.56 + turn * 0.32, elbowR: 0.52 + turn * 0.38,
      legIn: -B.legSpread * (1 - turn), legL: 0.95 + 0.3 * reach, legR: 0.95 - 0.5 * reach,
      kneeL: 1.1 + 0.55 * turn, kneeR: 1.1 - 0.45 * reach,
    },
  };
}
