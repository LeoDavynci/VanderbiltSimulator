import { NullEngine, Scene } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { COOK_OUT_OUTLINE } from "../../shared/fitCookOut";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../../src/core/config";
import { EventBus } from "../../src/core/events";
import type { Input } from "../../src/core/input";
import { distToFootprint } from "../../src/systems/landmarks";
import { carSpeed, pathAt, RideHail, TO_CAMPUS } from "../../src/systems/rideHail";

const R = CONFIG.rideHail;
const elbow = [[0, 0], [10, 0], [10, 10]] as const;

describe("ride hail car", () => {
  it("follows the path, facing the way it goes and turning smoothly", () => {
    expect(pathAt(elbow, 4)).toMatchObject({ x: 4, z: 0 });
    expect(pathAt(elbow, 4).yaw).toBeCloseTo(Math.PI / 2);
    expect(pathAt(elbow, 15)).toMatchObject({ x: 10, z: 5 });
    expect(pathAt(elbow, 15).yaw).toBeCloseTo(0);
    expect(pathAt(elbow, 10).yaw).toBeCloseTo(Math.PI / 4);
    expect(pathAt(elbow, 99)).toMatchObject({ x: 10, z: 10 });
  });

  it("pulls up beside the ring in six to eight seconds", () => {
    let stop = 0;
    for (let i = 1; i <= R.stopAt; i++) stop += Math.hypot(R.path[i]![0] - R.path[i - 1]![0], R.path[i]![1] - R.path[i - 1]![1]);
    let s = 0, t = 0;
    while (s < stop && t < 30) { s += carSpeed(s, stop) / 60; t += 1 / 60; }
    expect(t).toBeGreaterThan(6);
    expect(t).toBeLessThan(8);
    const at = pathAt(R.path, stop), gap = Math.hypot(at.x - R.spot.x, at.z - R.spot.z);
    expect(gap).toBeGreaterThan(R.inM + 1);
    expect(gap).toBeLessThan(R.cancelM / 4);
  });
});

describe("the ride home from Cook Out", () => {
  const T = TO_CAMPUS, wall = COOK_OUT_OUTLINE.map(([u, w]) => gridPoint(59.1, u, w)), S = T.spot;
  /** Someone in the ring with a finger on E. */
  function hail() {
    const me = { ...S, y: 0 }, prompts: string[] = [], toasts: string[] = [], events = new EventBus();
    let tap = false, trips = 0;
    events.on("activityPrompt", ({ text }) => { prompts.push(text); });
    events.on("toast", ({ title }) => { toasts.push(title); });
    const ride = new RideHail(new Scene(new NullEngine()), events, { pressed: () => { const t = tap; tap = false; return t; } } as unknown as Input, () => me,
      { allowed: () => true, talking: () => false, floorAt: () => 0, travel: () => { trips++; Object.assign(me, R.home.to); } }, T);
    const run = (sec: number): void => { for (let i = 0; i < sec * 60; i++) ride.update(1 / 60); };
    return { me, prompts, toasts, run, press: () => { tap = true; run(0.05); }, trips: () => trips, cars: () => { let n = 0; ride.solid(() => { n++; }); return n; } };
  }

  it("comes when called, takes us along and has no hard feelings", () => {
    const h = hail();
    h.run(0.1);
    expect(h.prompts.at(-1)).toBe("Call a ride back to campus");
    h.press();
    h.run(15);
    expect(h.prompts.at(-1)).toBe("Get in");
    expect(h.cars()).toBeGreaterThan(0);
    h.press();
    h.run(1);
    expect(h.trips()).toBe(1);
    expect(h.cars()).toBe(0);
    expect(h.toasts).toHaveLength(1); // on the way, and nobody rated us
  });

  it("rates whoever walks off instead", () => {
    const h = hail();
    h.run(0.1);
    h.press();
    h.me.x += R.cancelM + 1;
    h.run(1);
    expect(h.trips()).toBe(0);
    expect(h.toasts.at(-1)).toMatch(/1 star/);
  });

  it("pulls up in reach of the ring, both clear of the building", () => {
    expect(distToFootprint(S.x, S.z, wall)).toBeGreaterThan(T.radius + 1);
    for (const [x, z] of T.path) expect(distToFootprint(x, z, wall)).toBeGreaterThan(2);
    const [x, z] = T.path[T.stopAt]!, gap = Math.hypot(x - S.x, z - S.z);
    expect(gap).toBeGreaterThan(R.clearM + 1); // never waits for someone standing in the ring
    expect(gap).toBeLessThan(R.boardM);
  });
});
