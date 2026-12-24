import { CONFIG } from "../../src/core/config";
import { describe, expect, it } from "vitest";
import { rideSpeed, rideTurn, canJump, climbPos, grabbable, hangFeetY, slideSpeed, tick, wallRight } from "../../src/player/moves";

describe("moves", () => {
  it("timers floor at zero", () => expect(tick(0.05, 0.1)).toBe(0));
  it("jumps need both a buffered press and coyote time", () => {
    expect(canJump(0.1, 0.05)).toBe(true);
    expect(canJump(0, 0.05)).toBe(false);
    expect(canJump(0.1, 0)).toBe(false);
  });
  it("grabs ledges inside the reach window with headroom", () => {
    expect(grabbable(0, 1.5, true)).toBe(true);
    expect(grabbable(0, 0.3, true)).toBe(false); // too low, just step
    expect(grabbable(0, 3, true)).toBe(false); // too high
    expect(grabbable(0, 1.5, false)).toBe(false);
  });
  it("hangs below the edge", () => expect(hangFeetY(5)).toBeCloseTo(3.2));
  it("climb starts and ends at its endpoints and rises before moving over", () => {
    const a: [number, number, number] = [0, 0, 0], b: [number, number, number] = [2, 3, 4];
    expect(climbPos(a, b, 0)).toEqual(a);
    expect(climbPos(a, b, 1)).toEqual(b);
    const mid = climbPos(a, b, 0.2);
    expect(mid[1]).toBeGreaterThan(0);
    expect(mid[0]).toBe(0);
  });
  it("wall right is perpendicular", () => expect(wallRight(0, 1)).toEqual({ x: -1, z: 0 }));
  it("slide needs speed", () => {
    expect(slideSpeed(2)).toBe(0);
    expect(slideSpeed(5.5)).toBeCloseTo(5.5 + CONFIG.moves.slideBoost);
  });
  const spec = { maxSpeed: 8, accel: 5, brake: 10, turnRate: 2, drag: 1.5, hopHeight: 0.5 };
  it("rides accelerate to the cap, brake and never reverse", () => {
    expect(rideSpeed(7.9, 1, spec, 1)).toBe(8);
    expect(rideSpeed(3, -1, spec, 0.1)).toBeCloseTo(2);
    expect(rideSpeed(0.5, -1, spec, 1)).toBe(0);
    expect(rideSpeed(4, 0, spec, 1)).toBeCloseTo(2.5);
  });
  it("steering needs speed", () => {
    expect(rideTurn(0, 1, spec, 1)).toBe(0);
    expect(rideTurn(6, 1, spec, 0.5)).toBeCloseTo(1);
    expect(rideTurn(6, -1, spec, 0.5)).toBeCloseTo(-1);
  });
});

it("a car brakes to a stop, then reverses up to its limit; a bike never does", () => {
  const spec = { maxSpeed: 10, accel: 4, brake: 8, turnRate: 1, drag: 1, hopHeight: 0, reverse: 3 };
  expect(rideSpeed(1, -1, spec, 1)).toBe(0);
  expect(rideSpeed(0, -1, spec, 0.5)).toBe(-2);
  expect(rideSpeed(-2, -1, spec, 1)).toBe(-3);
  expect(rideSpeed(-2, 1, spec, 0.1)).toBeCloseTo(-2 + spec.brake * 0.1);
  expect(rideSpeed(-2, 1, spec, 1)).toBeCloseTo(spec.accel * (1 - 2 / spec.brake)); // stopped, then pulls away
  expect(rideSpeed(0, -1, { ...spec, reverse: undefined }, 1)).toBe(0);
});
