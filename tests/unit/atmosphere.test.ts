import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { blueHourAmount, blueHourGlow, interiorFill, lowSunHazeMul } from "../../src/world/atmosphere";

describe("lowSunHazeMul", () => {
  it("is full length with the sun high and shrinks to the config floor at the horizon", () => {
    expect(lowSunHazeMul(60)).toBe(1);
    expect(lowSunHazeMul(0)).toBeCloseTo(CONFIG.aerial.lowSunMul, 5);
    expect(lowSunHazeMul(-20)).toBeCloseTo(CONFIG.aerial.lowSunMul, 5);
    expect(lowSunHazeMul(10)).toBeGreaterThan(lowSunHazeMul(5));
  });
});

describe("blueHourAmount", () => {
  it("peaks at the sun elevation where the two ramps meet and is zero by day and deep night", () => {
    expect(blueHourAmount(CONFIG.blueHour.inDeg[1])).toBeCloseTo(1, 5);
    expect(blueHourAmount(20)).toBe(0);
    expect(blueHourAmount(-20)).toBe(0);
    expect(blueHourGlow(-6)).toBeCloseTo(1 + CONFIG.blueHour.glowBoost, 5);
    expect(blueHourGlow(30)).toBe(1);
  });
});

describe("interiorFill", () => {
  const room: [number, number, number] = [1, 0.9, 0.8], sky: [number, number, number] = [0.4, 0.6, 1];
  it("is dimmer and untinted at night, brighter and sky tinted in daylight", () => {
    const night = interiorFill(-30, sky, 1, room), day = interiorFill(40, sky, 1, room);
    expect(night.intensity).toBeCloseTo(CONFIG.interiorLight.nightMul, 5);
    expect(night.color).toEqual(room);
    expect(day.intensity).toBeCloseTo(CONFIG.interiorLight.dayMul, 5);
    expect(day.color[0]).toBeLessThan(room[0]);
    expect(day.color[2]).toBeGreaterThan(room[2]);
  });
});
