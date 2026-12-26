import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { haloAt, lampLevel, poolAt, poolMoved, poolShrink, readPool, writeLamp, writePool, type CarPose, type Lamp, type PoolGround } from "../../src/world/carLightMath";
import { takesBeams } from "../../src/world/carBeams";
import { CAR_LAMPS } from "../../src/world/vehicleMeshes";

const C = CONFIG.carLights, { head, tail } = CAR_LAMPS.sedan;
const at = (m: Float32Array) => [m[12]!, m[13]!, m[14]!], forward = (m: Float32Array) => [m[8]!, m[9]!, m[10]!];
const near = (got: number[], want: number[]) => want.forEach((v, i) => expect(got[i]).toBeCloseTo(v, 4));
const lampOf = (lamp: Lamp, side: number, yaw: number, pitch = 0): Float32Array => { const m = new Float32Array(16); writeLamp(m, 0, lamp, side, { x: 100, y: 5, z: 50, yaw, pitch }); return m; };
const origin: CarPose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
const groundOf = (heightAt: (x: number, z: number) => number, car = origin): PoolGround => { const g = { from: { ...origin }, flat: false, rise: 0, tilt: 0, hump: 0 }; readPool(g, head, car, heightAt); return g; };
const poolOf = (heightAt: (x: number, z: number) => number, pitch = 0): Float32Array => { const m = new Float32Array(16), car = { ...origin, pitch }; writePool(m, 0, head, car, groundOf(heightAt, car)); return m; };

describe("car lights", () => {
  it("sits on the lamps of a car facing north, white ahead and red behind", () => {
    const front = lampOf(head, 1, 0), back = lampOf(tail, -1, 0);
    near(at(front), [100 + head.x, 5 + head.y, 50 + head.z + C.ahead]);
    near(forward(front), [0, 0, 1]);
    near(at(back), [100 - tail.x, 5 + tail.y, 50 + tail.z - C.ahead]);
    near(forward(back), [0, 0, -1]);
  });

  it("turns with the car: facing east, the right lamp is to the south", () => {
    const m = lampOf(head, 1, Math.PI / 2);
    near(at(m), [100 + head.z + C.ahead, 5 + head.y, 50 - head.x]);
    near(forward(m), [1, 0, 0]);
  });

  it("dips with the nose downhill, and the tail lamps rise", () => {
    expect(at(lampOf(head, 1, 0, 0.1))[1]).toBeLessThan(5 + head.y);
    expect(at(lampOf(tail, 1, 0, 0.1))[1]).toBeGreaterThan(5 + tail.y);
    expect(forward(lampOf(head, 1, 0, 0.1))[1]).toBeCloseTo(-Math.sin(0.1));
    expect(forward(lampOf(tail, 1, 0, 0.1))[1]).toBeCloseTo(Math.sin(0.1));
  });

  it("lays the pool along the slope of the road, clear of a hump in the middle", () => {
    const hill = poolOf((_x, z) => z * 0.1, -Math.atan(0.1));
    expect(hill[13]).toBeCloseTo(0.1 * (head.z + C.pool.start) + C.pool.lift);
    expect(hill[9]).toBeCloseTo(0.1 * C.pool.length);
    const middle = head.z + C.pool.start + C.pool.length / 2;
    expect(poolOf((_x, z) => (Math.abs(z - middle) < 1 ? 0.2 : 0))[13]).toBeCloseTo(0.2 + C.pool.lift);
  });

  it("lays no pool over the edge of a bridge or up a wall", () => {
    expect(poolOf((_x, z) => (z > 8 ? -6 : 0))[15]).toBe(0);
    expect(poolOf((x) => (x > 1 ? 4 : 0))[15]).toBe(0);
  });

  it("reads the ground again only once the car has moved or turned enough", () => {
    const g = groundOf(() => 0);
    expect(poolMoved(g, { ...origin, z: C.pool.resample * 0.9 })).toBe(false);
    expect(poolMoved(g, { ...origin, z: C.pool.resample * 1.1 })).toBe(true);
    expect(poolMoved(g, { ...origin, yaw: C.pool.resampleYaw * 1.1 })).toBe(true);
  });

  it("lies over bumps of the same height from any eye level", () => {
    for (const eye of [3, 30]) expect(poolShrink(eye) * eye).toBeCloseTo(C.pool.over);
    expect(poolShrink(0)).toBe(C.pool.shrinkMost);
  });

  it("is on by day, and full at night", () => {
    expect(lampLevel(0)).toBe(C.day);
    expect(lampLevel(0.5)).toBeGreaterThan(C.day);
    expect(lampLevel(1)).toBe(1);
  });

  it("lights walls and people with its beams, and leaves the road to the pools", () => {
    for (const name of ["facadeMat_brick_red", "avatar", "crowd", "realCrowd", "realAvatar"]) expect(takesBeams(name)).toBe(true);
    for (const name of ["terrainMat", "paths1", "car", "carPools"]) expect(takesBeams(name)).toBe(false);
  });

  it("fades to nothing at the edge of both shapes", () => {
    expect(haloAt(0.5, 0.5)).toBe(1);
    for (const t of [0, 0.3, 1]) {
      expect(haloAt(0, t)).toBe(0);
      for (const v of [poolAt(0, t), poolAt(1, t), poolAt(t, 0), poolAt(t, 1)]) expect(v).toBe(0);
    }
    expect(poolAt(0.35, 0.2)).toBeGreaterThan(poolAt(0.35, 0.8));
  });
});
