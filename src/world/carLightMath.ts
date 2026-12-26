import { CONFIG } from "../core/config";
import { writeMatrix } from "../props/instanceLod";

const C = CONFIG.carLights;

/** One of a pair of lamps, in the car's own frame (+z forward): how far to either side, how high, and the z of its face. */
export interface Lamp { x: number; y: number; z: number; w: number; h: number }
export interface CarLamps { head: Lamp; tail: Lamp }
/** Where a car stands. pitch is Babylon's: positive puts the nose down. */
export interface CarPose { x: number; y: number; z: number; yaw: number; pitch: number }
/** Lights a car for this frame. */
export type LightCar = (lamps: CarLamps, x: number, y: number, z: number, yaw: number, pitch: number, braking: boolean) => void;

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

/** How strong the lamps are, from daylight (night 0) to full dark (1). They are never off. */
export const lampLevel = (night: number): number => C.day + (1 - C.day) * clamp01(night);

/** The glow of one lamp as instance i: a quad just off the lamp's face, looking the way it shines. side: -1 left, 1 right. */
export function writeLamp(out: Float32Array, i: number, lamp: Lamp, side: number, car: CarPose): void {
  const dir = Math.sign(lamp.z), s = Math.sin(car.yaw), c = Math.cos(car.yaw), sp = Math.sin(car.pitch), cp = Math.cos(car.pitch);
  const halo = 2 * Math.min(C.halo, C.haloShare * Math.max(lamp.w, lamp.h));
  const lx = side * lamp.x, lz = lamp.z + dir * C.ahead, flat = lamp.y * sp + lz * cp; // flat: how far forward along the ground
  writeMatrix(out, i, car.x + c * lx + s * flat, car.y + lamp.y * cp - lz * sp, car.z - s * lx + c * flat,
    dir > 0 ? car.yaw : car.yaw + Math.PI, lamp.w + halo, lamp.h + halo, 1, -dir * car.pitch);
}

/** The road under a car's pool of light: how much its far end is higher than its near end, its right than its left, and how far the middle stands above the line between. from: where the car was then. */
export interface PoolGround { from: CarPose; flat: boolean; rise: number; tilt: number; hump: number }

const poolStart = (lamp: Lamp): number => lamp.z + C.pool.start;
const slopeOf = (car: CarPose): number => -Math.tan(car.pitch);

/** Has the car come far enough, or turned enough, for its pool to lie on different ground? */
export function poolMoved({ from }: PoolGround, car: CarPose): boolean {
  const P = C.pool, dx = car.x - from.x, dy = car.y - from.y, dz = car.z - from.z;
  return !(dx * dx + dy * dy + dz * dz < P.resample * P.resample && Math.abs(car.yaw - from.yaw) < P.resampleYaw);
}

/** Feels out the road under the pool: its two far corners and its middle. Not flat where the ground falls away or rises, as at the edge of a bridge or a wall. */
export function readPool(g: PoolGround, lamp: Lamp, car: CarPose, heightAt: (x: number, z: number, y: number) => number): void {
  const P = C.pool, s = Math.sin(car.yaw), c = Math.cos(car.yaw), near = poolStart(lamp), end = near + P.length, half = near + P.length / 2, w = P.width / 2;
  const ny = car.y + slopeOf(car) * near, fx = car.x + s * end, fz = car.z + c * end;
  const left = heightAt(fx - c * w, fz + s * w, car.y), right = heightAt(fx + c * w, fz - s * w, car.y);
  g.from.x = car.x; g.from.y = car.y; g.from.z = car.z; g.from.yaw = car.yaw;
  g.rise = (left + right) / 2 - ny; g.tilt = right - left;
  g.flat = Math.abs(g.tilt) <= P.step && Math.abs(g.rise - slopeOf(car) * P.length) <= P.step;
  g.hump = g.flat ? Math.max(0, heightAt(car.x + s * half, car.z + c * half, car.y) - ny - g.rise / 2) : 0; // over the brow of a hill the middle would sink into the road
}

/** The light on the road ahead as instance i, laid along that ground, or nothing where it is not flat. */
export function writePool(out: Float32Array, i: number, lamp: Lamp, car: CarPose, g: PoolGround): void {
  const P = C.pool, s = Math.sin(car.yaw), c = Math.cos(car.yaw), near = poolStart(lamp), o = i * 16;
  out.fill(0, o, o + 16);
  if (!g.flat) return;
  out[o] = c * P.width; out[o + 1] = g.tilt; out[o + 2] = -s * P.width;
  out[o + 5] = 1;
  out[o + 8] = s * P.length; out[o + 9] = g.rise; out[o + 10] = c * P.length;
  out[o + 12] = car.x + s * near; out[o + 13] = car.y + slopeOf(car) * near + g.hump + P.lift; out[o + 14] = car.z + c * near; out[o + 15] = 1;
}

/** How much to shrink the pools toward an eye this high over the road. That leaves them where they are on the screen, yet in front of road as high as the bumps they must lie over. */
export const poolShrink = (eyeHeight: number): number => Math.min(C.pool.shrinkMost, C.pool.over / Math.max(0.01, Math.abs(eyeHeight)));

/** Glow across a lamp's quad, u and v from 0 to 1: a hot middle that fades to nothing at the rim. */
export function haloAt(u: number, v: number): number {
  const r = clamp01(1 - Math.hypot(u - 0.5, v - 0.5) * 2);
  return Math.min(1, r ** C.falloff * C.core);
}

/** Light on the road: two beams that widen and fade with distance. u across from 0 to 1, v away from the car. */
export function poolAt(u: number, v: number): number {
  const P = C.pool, spread = P.spread[0] + (P.spread[1] - P.spread[0]) * v;
  const beam = (at: number): number => Math.exp(-(((u - 0.5 - at) / spread) ** 2));
  const edge = clamp01((0.5 - Math.abs(u - 0.5)) * 6);
  return clamp01((beam(-P.apart) + beam(P.apart)) * edge * clamp01(v / P.rise) * (1 - v) ** P.fade);
}
