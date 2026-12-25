// Pure: poses the rider so hips, feet and hands land on the saddle, pedals (or deck) and grips of each ride model.
import { CONFIG } from "../core/config";
import type { RideSpec } from "./moves";

/** Every bike frame, the city bike first. The order is on the wire (src/net/protocol.ts): add new ones at the end. */
export const BIKES = ["bike", "roadBike", "mountainBike", "cruiser", "bmx"] as const;
export type BikeModel = typeof BIKES[number];
/** Every scooter, the electric one first. On the wire like BIKES. */
export const SCOOTERS = ["scooter", "kickScooter", "trailScooter"] as const;
export type ScooterModel = typeof SCOOTERS[number];
/** What it looks like, how it fits the rider and how it handles. */
export type RideModel = "onewheel" | ScooterModel | BikeModel;
export type RideKind = "scooter" | "bike" | "onewheel";
export const isScooter = (model: RideModel): model is ScooterModel => (SCOOTERS as readonly string[]).includes(model);
export const kindOf = (model: RideModel): RideKind => (model === "onewheel" ? model : isScooter(model) ? "scooter" : "bike");
export const SPECS: Readonly<Record<RideModel, RideSpec>> = { bike: CONFIG.bike, scooter: CONFIG.scooter, onewheel: CONFIG.onewheel, ...CONFIG.rideTypes };
export const isBike = (model: RideModel): model is BikeModel => kindOf(model) === "bike";
/** Where the axles are along the ride, front first. */
export const axles = (model: RideModel): number[] => (model === "onewheel" ? [0] : [CONFIG.rideModel[model].frontZ, CONFIG.rideModel[model].rearZ]);

const BIKE = CONFIG.rideModel.bike, KICK = CONFIG.rideModel.kickScooter, ONE = CONFIG.rideModel.onewheel, B = CONFIG.riderBody;

/** Two-bone reach in the side view. Returns the first bone's angle from straight down (forward positive) and the joint bend. bendBack: elbow style. */
export function reach(dz: number, down: number, a: number, b: number, bendBack: boolean): { angle: number; bend: number } {
  const r = Math.min(Math.max(Math.hypot(dz, down), Math.abs(a - b) + 1e-4), a + b - 1e-4);
  const acos = (v: number) => Math.acos(Math.min(1, Math.max(-1, v)));
  const open = acos((a * a + r * r - b * b) / (2 * a * r));
  return { angle: Math.atan2(dz, down) + (bendBack ? -open : open), bend: Math.PI - acos((a * a + b * b - r * r) / (2 * a * b)) };
}

/** Where the top of a pedal is. side 1 is the right pedal; crank 0 has it at the top, turning forward. */
export function pedalAt(crank: number, side: 1 | -1, model: BikeModel = "bike"): { x: number; y: number; z: number } {
  const M = CONFIG.rideModel[model];
  return { x: side * BIKE.pedalX, y: M.bbY + side * BIKE.crankR * Math.cos(crank), z: M.bbZ + side * BIKE.crankR * Math.sin(crank) };
}

/** Pitch angle (radians, negative nose up) so a vehicle's axles follow the ground slope under (x, z) along yaw. */
export function hillPitch(x: number, z: number, yaw: number, frontZ: number, rearZ: number, heightAt: (x: number, z: number) => number): number {
  const span = frontZ - rearZ;
  if (span <= 0) return 0;
  const sx = Math.sin(yaw), cz = Math.cos(yaw);
  const rise = heightAt(x + sx * frontZ, z + cz * frontZ) - heightAt(x + sx * rearZ, z + cz * rearZ);
  return -Math.atan2(rise, span);
}

/** One leg to an ankle that is out to the side by lat, ahead by fwd and down from the hip joint. The leg rolls out about the hip, then swings,
 * so the reach is solved in the rolled plane. */
export function legTo(lat: number, fwd: number, down: number): { angle: number; bend: number; out: number } {
  const r = Math.min(Math.hypot(lat, down, fwd), B.thigh + B.shin - 1e-4), bend = Math.PI - Math.acos((B.thigh ** 2 + B.shin ** 2 - r * r) / (2 * B.thigh * B.shin));
  const long = B.thigh + B.shin * Math.cos(bend), out = Math.asin(lat / long);
  return { angle: Math.atan2(fwd, down) + Math.atan2(B.shin * Math.sin(bend), long * Math.cos(out)), bend, out };
}

/** Standing sideways on a onewheel. The whole body is turned by stance, so each foot's spot on the board is turned back into the body's own
 * frame. */
function onewheelPose() {
  const sin = Math.sin(ONE.stance), cos = Math.cos(ONE.stance), down = ONE.hipY - ONE.deckY - B.ankle;
  const leg = (side: 1 | -1) => { // the left foot is the front one
    const x = -ONE.hipX, z = -side * ONE.footZ;
    return legTo(side * (x * cos - z * sin) - B.hipX, x * sin + z * cos - B.footAhead, down);
  };
  const left = leg(-1), right = leg(1);
  return {
    lean: ONE.lean, drop: ONE.hipY - B.hipY, shiftZ: 0, hipX: ONE.hipX, stance: ONE.stance, twist: ONE.twist,
    look: ONE.gaze - ONE.stance - ONE.twist * (1 - CONFIG.avatar.headTwist), // the eyes on the way ahead
    legL: left.angle, legR: right.angle, kneeL: left.bend, kneeR: right.bend, legIn: -(left.out + right.out) / 2, sway: (right.out - left.out) / 2,
    armL: ONE.armFront, armR: ONE.armBack, elbowL: ONE.elbow, elbowR: ONE.elbow, armOut: ONE.armOut, flat: 1,
  };
}

/** Where the kicking foot is through a stroke: z along the scooter, and how far down it is (0 on the deck, 1 on the ground). */
export function kickFoot(phase: number): { z: number; down: number } {
  const t = phase / (Math.PI * 2), { from, to } = CONFIG.rideTypes.kickScooter.kick, [ahead, behind] = KICK.kick.reach;
  const ease = (k: number): number => k * k * (3 - 2 * k), mix = (a: number, b: number, k: number): number => a + (b - a) * k;
  if (t < from) return { z: mix(KICK.rearFootZ, ahead, ease(t / from)), down: ease(t / from) };
  if (t < to) return { z: mix(ahead, behind, (t - from) / (to - from)), down: 1 };
  const k = ease((t - to) / (1 - to));
  return { z: mix(behind, KICK.rearFootZ, k), down: 1 - k };
}

/** crank: how far round the pedals are, or through a kick on a kick scooter. */
export function ridePose(model: RideModel, crank: number) {
  if (model === "onewheel") return onewheelPose();
  const M = CONFIG.rideModel[model], kick = model === "kickScooter" ? kickFoot(crank) : null, hipY = M.hipY - (kick ? KICK.kick.dip * kick.down : 0), hipZ = M.hipZ, lean = M.lean;
  const sole = (z: number, y: number) => reach(z - B.footAhead - hipZ, hipY - (y + B.ankle), B.thigh, B.shin, false);
  // Scooter: left foot in front, right foot behind (or kicking). Bike: each foot on its pedal.
  const deck = "deckY" in M ? M.deckY + 0.02 : 0;
  const foot = (side: 1 | -1) => "deckY" in M ? (kick && side > 0 ? sole(kick.z, deck * (1 - kick.down)) : sole(side < 0 ? M.frontFootZ : M.rearFootZ, deck))
    : sole(pedalAt(crank, side, model as BikeModel).z, pedalAt(crank, side, model as BikeModel).y + 0.01);
  const out = kick ? Math.asin((KICK.kick.out * kick.down) / hipY) : 0; // the kicking leg clears the deck, the other stays on it
  const left = foot(-1), right = foot(1);
  const shoulderZ = hipZ + B.shoulder * Math.sin(lean), shoulderY = hipY + B.shoulder * Math.cos(lean);
  const hand = reach(M.gripZ - shoulderZ, shoulderY - M.gripY, B.upperArm, B.forearm, true);
  return {
    lean, drop: hipY - B.hipY, shiftZ: hipZ, legL: left.angle, legR: right.angle, kneeL: left.bend, kneeR: right.bend,
    armL: hand.angle + lean, armR: hand.angle + lean, elbowL: hand.bend, elbowR: hand.bend,
    armOut: Math.asin((M.gripX - B.shoulderX) / (B.upperArm + B.forearm)),
    legIn: "deckY" in M ? Math.asin(B.hipX / (hipY - M.deckY)) - out / 2 : 0, // both feet on the center line of the narrow deck
    ...(kick ? { sway: out / 2 } : {}),
    flat: 1,
  };
}
