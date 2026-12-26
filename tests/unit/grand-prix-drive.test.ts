import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { circuitLap, courseAt, drivePrix, gridPosition, prixLevels, type PrixLevel } from "../../src/modes/grandPrixDrive";

const dt = 1 / CONFIG.physics.hz;
const G = CONFIG.grandPrix;

// React to the same cues as the HUD, sampling four times a second.
function lap(direction: -1 | 0 | 1 | "line", level: PrixLevel = "Easy") {
  let car = gridPosition(), steer = 0, ticks = 0, widest = 0;
  while (car.m < circuitLap.length && ticks * dt < 120) {
    if (ticks % Math.round(CONFIG.physics.hz / 4) === 0) {
      const turn = courseAt(car.m).turn, offset = turn * G.apexM - car.side;
      steer = direction === "line" ? (Math.abs(offset) > 0.45 ? Math.sign(offset) : 0) : direction * turn;
    }
    car = drivePrix(car, { throttle: true, brake: false, steer }, dt, level);
    widest = Math.max(widest, Math.abs(car.side));
    ticks++;
  }
  expect(widest).toBeLessThanOrEqual(G.sideM);
  expect(car.m).toBe(circuitLap.length);
  return ticks * dt;
}

describe("Grand Prix driving", () => {
  it("rewards following the cues and still lets a driver finish after missing every turn", () => {
    const guided = lap(1);
    expect(guided).toBeLessThan(90);
    expect(lap(0)).toBeGreaterThan(guided);
    expect(lap(-1)).toBeGreaterThan(guided);
  });

  it("keeps Easy as the default and lets drivers hold more of their chosen line", () => {
    const keys = { throttle: true, brake: false, steer: 0 };
    const start = { ...gridPosition(), m: 2800, speed: G.sweepSpeed, side: 1 };
    expect(drivePrix(start, keys, dt)).toEqual(drivePrix(start, keys, dt, "Easy"));
    const released = (level: PrixLevel) => {
      let s: ReturnType<typeof gridPosition> = start;
      for (let i = 0; i < CONFIG.physics.hz / 2; i++) s = drivePrix(s, keys, dt, level);
      return s.side;
    };
    expect(released("Easy")).toBeLessThan(released("Medium"));
    expect(released("Medium")).toBeLessThan(released("Hard"));
    expect(released("Hard")).toBeCloseTo(start.side, 1);
  });

  it.each(prixLevels)("keeps %s inside the kerbs and a deliberate lap under 90 seconds", (level) => {
    const guided = lap("line", level);
    expect(guided).toBeLessThan(90);
    expect(lap(0, level)).toBeGreaterThan(guided);
  });

  it("resets onto the center line without skipping distance or adding speed", () => {
    const car = { m: circuitLap.length / 2, steering: -1, side: -G.sideM, speed: G.maxSpeed };
    expect(gridPosition(car)).toEqual({ m: car.m, steering: 0, side: 0, speed: G.recoverySpeed });
    expect(gridPosition({ ...car, speed: 0 }).speed).toBe(0);
  });

  it("eases back toward center on a straight and stops without reversing", () => {
    const car = { ...gridPosition(), speed: G.sweepSpeed, side: G.sideM };
    const keys = { throttle: false, brake: true, steer: 0 };
    let next = drivePrix(car, keys, dt);
    expect(next.side).toBeGreaterThan(0);
    expect(next.side).toBeLessThan(car.side);
    for (let i = 0; i < CONFIG.physics.hz; i++) next = drivePrix(next, keys, dt);
    expect(next.speed).toBe(0);
    expect(drivePrix(next, keys, dt).m).toBe(next.m);
  });
});
