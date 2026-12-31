import { describe, expect, it } from "vitest";
import { blinkDepth, blinkGap, blinkShut, tripAt } from "../../src/systems/tipsyMath";

describe("tipsy screen effect", () => {
  it("is off sober, grows with every cup and is full at the last", () => {
    const zero = tripAt(0);
    expect(Object.values(zero).every((v) => v === 0)).toBe(true);
    const cups = Array.from({ length: 11 }, (_, i) => tripAt(i / 10));
    for (const k of ["fringe", "warp", "hue", "ghost", "vignette", "pop"] as const)
      for (let i = 1; i < cups.length; i++) expect(cups[i]![k]).toBeGreaterThanOrEqual(cups[i - 1]![k]);
    expect(tripAt(0.2).warp).toBe(0); // a couple of cups only fringe the colours
    expect(tripAt(1).ghost).toBeGreaterThan(0);
  });

  it("blinks from three cups left, at uneven gaps, more often and deeper the drunker", () => {
    expect(blinkGap(0.6, 0.5, 1)).toBe(Infinity);
    expect(blinkGap(0.7, 0.5, 1)).toBeLessThan(Infinity);
    expect(blinkGap(1, 0.5, 1)).toBeLessThan(blinkGap(0.7, 0.5, 1));
    expect(blinkGap(1, 0, 1)).toBeLessThan(blinkGap(1, 1, 1)); // uneven
    expect(blinkGap(0.8, 0.5, 0)).toBeLessThan(0.5); // sometimes twice in a row
    expect(blinkDepth(1, 1)).toBeGreaterThan(blinkDepth(0.7, 1));
    expect(blinkShut(0.4, 1)).toBeGreaterThan(0.9);
    expect(blinkShut(-1, 1)).toBe(0);
    expect(blinkShut(5, 1)).toBe(0);
  });
});
