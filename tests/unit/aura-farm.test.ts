import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { auraHour, heldDistance, moonHeight, moonRadius, moonRise, pullDistance } from "../../src/systems/auraFarmMath";

const K = CONFIG.auraFarm, HELD = K.pullAt + K.pullSec;

describe("aura farm", () => {
  it("runs the sky forward to night from any hour, within a few seconds, and stays there", () => {
    for (const from of [5, 10, 17, 18.5, 20]) {
      expect(auraHour(K.sky.at, from)).toBe(from);
      let last = from;
      for (let t = 0; t < 5; t += 0.05) { const h = auraHour(t, from); expect(h).toBeGreaterThanOrEqual(last); last = h; }
      expect(auraHour(5, from)).toBe(K.sky.to);
      expect(auraHour(600, from)).toBe(K.sky.to);
    }
  });

  it("leaves a night sky alone", () => {
    for (const from of [22, 0.5, 4]) expect(auraHour(8, from)).toBe(from);
  });

  it("has the moon up almost at once, day or night", () => {
    expect(moonRise(K.sky.at, 14)).toBe(0);
    expect(moonRise(3.2, 14)).toBe(1);
    expect(moonRise(2.5, 23)).toBe(1);
  });

  it("lifts the moon over a high skyline without leaving the head", () => {
    const head = moonHeight(K.holdM, 0);
    expect(moonHeight(K.holdM, 0.1)).toBeGreaterThan(head);
    expect(moonHeight(K.holdM, 1) - head).toBeLessThan(moonRadius(K.holdM));
  });

  it("starts close, pulls back, and stays nearer when the skyline asks for it", () => {
    expect(pullDistance(0, 13)).toBe(K.closeM);
    expect(pullDistance(HELD, 13)).toBe(13);
    expect(pullDistance(0, 2)).toBe(2);
    expect(heldDistance(0)).toBe(K.holdM);
    expect(heldDistance(0.25)).toBeLessThan(6);
    expect(heldDistance(1.5)).toBe(K.leastM);
  });
});
