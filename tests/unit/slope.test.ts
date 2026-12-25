import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { kickOn, kickStep, onSoftGround, rideSpeed } from "../../src/player/moves";
import { SPECS } from "../../src/player/rideFit";
import { carAt, carStep, type CarInput, type CarState } from "../../src/vehicles/carPhysics";
import { climbPull, gradeAlong, hillPull, wheelY } from "../../src/vehicles/slope";

const H = CONFIG.hills;
const coast: CarInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, grip: 0.75 };
const drive = (input: CarInput, seconds: number, from: CarState = carAt(0)): CarState => {
  let s = from;
  for (let i = 0; i < seconds * 60; i++) s = carStep(s, input, 1 / 60).s;
  return s;
};

describe("hills", () => {
  it("measures a slope, and ignores a ledge under one end", () => {
    expect(gradeAlong((_x, z) => z * 0.3, 0, 0, 0, 1.35)).toBeCloseTo(0.3);
    expect(gradeAlong((_x, z) => z * 0.3, 0, 0, Math.PI, 1.35)).toBeCloseTo(-0.3);
    expect(gradeAlong((_x, z) => (z > 0.5 ? -3 : 0), 0, 0, 0, 1.35)).toBe(0);
    expect(gradeAlong((_x, z) => z * 9, 0, 0, 0, 1.35)).toBe(H.maxGrade);
  });

  it("pulls downhill, harder the steeper it is, and not on lawn bumps", () => {
    expect(hillPull(0.3)).toBeLessThan(0);
    expect(hillPull(-1)).toBeGreaterThan(hillPull(-0.3));
    expect(hillPull(H.deadGrade / 2)).toBe(0);
    expect(climbPull(-10, 1)).toBe(-H.climbCap);
    expect(climbPull(10, 1)).toBe(10);
  });

  it("draws a car's wheels on a bank it is leaning on, but not through a deck", () => {
    const bank = (x: number) => x, flat = () => 0;
    expect(wheelY(bank, 0, 0, 0.6, 1.1, 0.85)).toBe(0);
    expect(wheelY(flat, 0, 0, 0.6, 1.1, 0.85)).toBe(0.6);
    expect(wheelY(bank, 0, 0, 3, 1.1, 0.85)).toBe(3);
    expect(wheelY((x) => 1.7 * x, 0, 0, 1.24, 1.1, 0.875)).toBe(0); // the 59 degree bank by (249, -921)
    expect(wheelY((x) => (x > 0.2 ? 4 : 0), 0, 0, 3.6, 1.1, 0.875)).toBe(3.6); // straddling a courtyard edge
  });

  it("rolls a coasting car from a standstill and keeps it speeding up", () => {
    const after = drive({ ...coast, hill: hillPull(-0.5) }, 3);
    expect(after.vLong).toBeGreaterThan(12);
    expect(drive({ ...coast, hill: hillPull(0.5) }, 2).vLong).toBeLessThan(-6); // nose uphill: it runs back
  });

  it("holds on the handbrake and on flat ground", () => {
    expect(drive({ ...coast, hill: hillPull(-1), handbrake: true }, 2).vLong).toBe(0);
    expect(drive(coast, 2).vLong).toBe(0);
  });

  it("can still drive up the steepest bank", () => {
    expect(drive({ ...coast, throttle: 1, hill: hillPull(H.maxGrade) }, 2).vLong).toBeGreaterThan(2);
  });

  it("lets every ride pull away uphill after rolling back a little, on the steepest hill there is", () => {
    for (const soft of [0, 1]) for (const [model, base] of Object.entries(SPECS)) {
      let v = -0.01, phase = 0;
      for (let i = 0; i < 144; i++) { // 2.4 s, three whole kicks
        const spec = onSoftGround(base, soft, CONFIG.softGround.drag, v);
        if (spec.kick) phase = kickStep(phase, true, 1 / 60, spec.kick.sec);
        v = rideSpeed(v, spec.kick ? +kickOn(phase, spec.kick) : 1, spec, 1 / 60) - (CONFIG.hills.climbCap * (spec.climb ?? 1)) / 60;
      }
      expect(v, `${model} ${soft}`).toBeGreaterThan(0.5);
    }
  });

  it("lets a bike keep the speed a hill gave it instead of snapping to its top speed", () => {
    const bike = CONFIG.bike;
    expect(rideSpeed(bike.maxSpeed + 5, 1, bike, 0.1)).toBeGreaterThan(bike.maxSpeed + 4);
    expect(rideSpeed(bike.maxSpeed - 0.1, 1, bike, 1)).toBe(bike.maxSpeed);
  });
});
