import { CONFIG } from "../core/config";

const M = CONFIG.moves;

/** Count a timer down to zero. */
export const tick = (t: number, dt: number): number => Math.max(0, t - dt);

/** A jump fires when a press is buffered and the player was grounded within the coyote window. */
export const canJump = (buffer: number, coyote: number): boolean => buffer > 0 && coyote > 0;

export interface Ledge { top: number; nx: number; nz: number } // top surface height, wall normal pointing away from the wall

/**
 * Decide whether a probed ledge can be grabbed. `feetY` is the player's feet height, `topY` the height of the
 * walkable surface above the wall, `headRoomOk` whether the space above that surface is clear.
 */
export function grabbable(feetY: number, topY: number, headRoomOk: boolean): boolean {
  const rise = topY - feetY;
  return headRoomOk && rise >= M.ledgeMin && rise <= M.ledgeReach;
}

/** Body (feet) height while hanging: hands on the edge. */
export const hangFeetY = (top: number): number => top - M.hangDrop;

const ease = (t: number): number => t * t * (3 - 2 * t);

/** Position during the climb-up: rise first, then slide over the edge. t in 0..1. */
export function climbPos(from: [number, number, number], to: [number, number, number], t: number): [number, number, number] {
  const k = Math.min(Math.max(t, 0), 1);
  const up = ease(Math.min(k / 0.6, 1));
  const over = ease(Math.max((k - 0.4) / 0.6, 0));
  return [from[0] + (to[0] - from[0]) * over, from[1] + (to[1] - from[1]) * up, from[2] + (to[2] - from[2]) * over];
}

/** Along-wall unit vector for a wall normal (rightward as seen facing the wall), yaw convention of the project. */
export const wallRight = (nx: number, nz: number): { x: number; z: number } => ({ x: -nz, z: nx });

/** Slide speed: current speed plus boost, never below the minimum that starts a slide. */
export const slideSpeed = (speed: number): number => (speed >= M.slideMinSpeed ? speed + M.slideBoost : 0);

export interface RideSpec { maxSpeed: number; accel: number; brake: number; turnRate: number; drag: number; hopHeight: number; reverse?: number; stallMin?: number; radius?: number; camDistance?: number; seated?: boolean; carve?: number; leanAngle?: number; tip?: number;
  offRoad?: number; climb?: number; land?: number; airTurn?: number; rattle?: number; kick?: { sec: number; from: number; to: number } }

/** Forward speed of a ride. throttle +1 pushes, -1 brakes (then backs up if the ride can), 0 coasts. */
export function rideSpeed(speed: number, throttle: number, spec: RideSpec, dt: number): number {
  if (speed < 0 && throttle > 0) { // stop rolling back, then pull away with the time left: stopping at 0 left it stuck on a hill, which pulls it back again
    const left = dt + speed / spec.brake;
    return left > 0 ? spec.accel * left : speed + spec.brake * dt;
  }
  if (speed < 0) return throttle < 0 ? Math.max(speed - spec.accel * dt, -(spec.reverse ?? 0)) : Math.min(speed + spec.drag * dt, 0);
  if (throttle < 0 && speed === 0 && spec.reverse) return -spec.accel * dt;
  if (throttle > 0) return Math.min(speed + spec.accel * dt, Math.max(spec.maxSpeed, speed - spec.drag * dt)); // faster than that only downhill, and it eases off
  const decel = throttle < 0 ? spec.brake : spec.drag;
  return Math.max(speed - decel * dt, 0);
}

/** Heading change in radians. Steering needs motion: a parked ride does not pivot. steer +1 is right (clockwise). */
export const rideTurn = (speed: number, steer: number, spec: RideSpec, dt: number): number =>
  steer * spec.turnRate * Math.max(-1, Math.min(speed / 3, 1)) * dt;

/** How a ride at this speed handles on ground this soft (0 pavement, 1 grass): a lower top speed, and more drag until it is down to it. The throttle keeps its strength, so every bank can still be climbed. */
export function onSoftGround(spec: RideSpec, soft: number, drag: number, speed: number): RideSpec {
  const lost = (1 - (spec.offRoad ?? 1)) * soft, maxSpeed = spec.maxSpeed * (1 - lost);
  return lost > 0 ? { ...spec, maxSpeed, drag: spec.drag + (speed > maxSpeed ? lost * drag : 0) } : spec;
}

const TURN = Math.PI * 2;
/** A kick scooter's stroke, 0 to a full turn. It goes round while pushing, and once let go the foot still comes back up to the deck. */
export function kickStep(phase: number, pushing: boolean, dt: number, sec: number): number {
  if (phase === 0 && !pushing) return 0;
  const next = phase + (TURN * dt) / sec;
  return next < TURN ? next : pushing ? next - TURN : 0;
}
/** Whether the foot is on the ground, driving it. */
export const kickOn = (phase: number, k: { from: number; to: number }): boolean => phase / TURN >= k.from && phase / TURN < k.to;

/** Rolling speed after landing a spin, `off` radians away from the way it was flying: backward after a half turn, slowed only when it comes down well sideways. */
export const landSpin = (speed: number, off: number): number => speed * Math.max(-1, Math.min(1, 2 * Math.cos(off)));
