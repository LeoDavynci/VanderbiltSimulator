import { describe, expect, it } from "vitest";
import { impactLevel } from "../../src/systems/sportAudio";

describe("impactLevel", () => {
  it("scales with speed, clamps, and ignores soft or bad input", () => {
    expect(impactLevel(4, 8)).toBe(0.5);
    expect(impactLevel(-4, 8)).toBe(0.5);
    expect(impactLevel(100, 8)).toBe(1);
    expect(impactLevel(0.1, 8)).toBe(0);
    expect(impactLevel(NaN, 8)).toBe(0);
  });
});
