import { CONFIG } from "../core/config";
import type { RideKind } from "../player/rideFit";
import { bodyMiddle } from "./carPhysics";

const T = CONFIG.wheelTrails, SN = T.snow, SP = T.splash;

/** What the player is riding that leaves wheel trails. */
export type TrailKind = RideKind | "car";

/** Most wheels any ride has (a car's four); the contact buffers hold this many x, z pairs. */
export const MAX_WHEELS = 4;

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

/**
 * Pure: where the wheels touch the ground, written as x, z pairs into out. Returns how many wheels. Yaw 0 faces +z.
 * A bike or scooter has a front and a rear wheel on its centerline (pose is the rider's feet, wheels at rideModel frontZ and rearZ).
 * A onewheel has just the one, under the rider.
 * A car has four: front left, front right, rear left, rear right, from the body middle (pose is the physics point, ahead of the model's middle).
 */
export function wheelContacts(kind: TrailKind, x: number, z: number, yaw: number, out: number[], fsae = false): number {
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  if (kind === "onewheel") { out[0] = x; out[1] = z; return 1; }
  if (kind !== "car") {
    const M = CONFIG.rideModel[kind];
    out[0] = x + fx * M.frontZ; out[1] = z + fz * M.frontZ;
    out[2] = x + fx * M.rearZ; out[3] = z + fz * M.rearZ;
    return 2;
  }
  const mid = bodyMiddle(x, z, yaw), rx = fz, rz = -fx; // right of the car
  const F = CONFIG.fsae, axle = fsae ? F.axleF : CONFIG.traffic.models.sedan.axleF, track = fsae ? F.wheelX : CONFIG.traffic.models.sedan.wheelX;
  const rear = fsae ? F.axleR : CONFIG.traffic.models.sedan.axleR;
  for (let i = 0; i < 4; i++) {
    const a = i < 2 ? axle : rear, s = i % 2 ? track : -track;
    out[i * 2] = mid.x + fx * a + rx * s;
    out[i * 2 + 1] = mid.z + fz * a + rz * s;
  }
  return 4;
}

/** Pure: how strongly snow shows the wheel, 0..1. Nothing on bare ground (under minCover), then as deep as the snow lies. */
export function snowStrength(cover: number): number {
  return cover < SN.minCover ? 0 : clamp01(cover);
}

/** Pure: how dark a track laid at this strength still is at this age. Full when laid, down to nothing at lifeSec. */
export function trackAlpha(age: number, strength: number): number {
  return SN.alpha * clamp01(strength) * clamp01(1 - age / SN.lifeSec);
}

/** Pure: how deep the snow layer lies at this cover, meters. The ground shader lifts flat ground by depthGround at full cover. */
export function snowDepth(cover: number): number {
  return CONFIG.weather.depthGround * clamp01(cover);
}

/**
 * Pure: where a wheel's track lies. The terrain, unless the ride is on a deck or a bridge well off it; then the ride's own height.
 * Plus the snow layer on top, plus lift, enough to clear the path ribbons that stand proud of the terrain.
 */
export function trackHeight(terrain: number, rideY: number, cover: number): number {
  return (Math.abs(terrain - rideY) < SN.maxStep ? terrain : rideY) + snowDepth(cover) + SN.lift;
}

/** What a wheel does when it has moved from its last mark. */
export type TrackStep = "wait" | "lay" | "restart";

/** Pure: lay a quad once the wheel has gone minStep from its last mark; start a new strip after a jump of more than maxGap. */
export function trackStep(dist: number): TrackStep {
  if (dist < SN.minStep) return "wait";
  return dist > SN.maxGap ? "restart" : "lay";
}

/** Pure: how wide the strip is for this ride, meters. */
export function trackWidth(kind: TrailKind): number {
  return SN.width[kind];
}

/** Pure: speed (m/s) from how far the ride moved in dt, 0 for a stalled or very long frame and for a teleport. */
export function speedFromMove(dist: number, dt: number): number {
  return dt > 0 && dt < 0.25 && dist <= SN.maxGap ? dist / dt : 0;
}

/** Pure: spray drops a second per wheel. None in a drizzle (under minRain) or at a crawl; full rate by fullSpeed in a downpour. */
export function splashRate(kind: TrailKind, speed: number, rain: number): number {
  if (rain < SP.minRain || speed < SP.minSpeed) return 0;
  return SP.rate[kind] * clamp01((speed - SP.minSpeed) / (SP.fullSpeed - SP.minSpeed)) * clamp01(rain);
}

/**
 * Pure: launch velocity of one drop into out (vx, vy, vz). It flicks back against the way the ride heads and up, both growing with
 * speed, with a sideways spread. r1..r3 are random numbers in 0..1 (back, up, side) so a test can pick them.
 */
export function splashKick(yaw: number, speed: number, r1: number, r2: number, r3: number, out: number[]): void {
  const k = clamp01(speed / SP.fullSpeed), back = (SP.back[0] + (SP.back[1] - SP.back[0]) * r1) * (0.3 + 0.7 * k);
  const up = (SP.up[0] + (SP.up[1] - SP.up[0]) * r2) * (0.5 + 0.5 * k), side = (r3 * 2 - 1) * SP.spread;
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  out[0] = -fx * back + fz * side;
  out[1] = up;
  out[2] = -fz * back - fx * side;
}

/** Pure: a drop's lifetime in seconds from a random number in 0..1. */
export function splashLife(r: number): number {
  return SP.lifeSec[0] + (SP.lifeSec[1] - SP.lifeSec[0]) * r;
}

/** Pure: a drop's opacity share, 1 for its first 40 percent then down to 0 at the end of its life. */
export function splashFade(age: number, life: number): number {
  return clamp01((1 - age / life) / 0.6);
}

/** Pure: a drop's diameter from a random number in 0..1. */
export function splashSize(r: number): number {
  return SP.size[0] + (SP.size[1] - SP.size[0]) * r;
}
