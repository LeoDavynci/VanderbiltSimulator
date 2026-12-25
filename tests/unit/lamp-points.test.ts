import { describe, expect, it } from "vitest";
import { lampPoints } from "../../src/props/lampPoints";

describe("lampPoints", () => {
  it("spaces lamps along a line, half a spacing in", () => {
    const p = lampPoints([[0, 0], [100, 0]], 30, 0);
    expect(p.map((q) => q.x)).toEqual([15, 45, 75]);
  });
  it("offsets to the left of travel, and flips", () => {
    expect(lampPoints([[0, 0], [10, 0]], 10, 2)[0]).toMatchObject({ x: 5, z: 2 }); // heading +x, left is +z
    expect(lampPoints([[0, 0], [10, 0]], 10, 2, true)[0]).toMatchObject({ x: 5, z: -2 });
  });
  it("keeps spacing across corners", () => {
    const p = lampPoints([[0, 0], [20, 0], [20, 20]], 20, 0);
    expect(p.length).toBe(2); // at 10 m and at 30 m
    expect(p[1]).toMatchObject({ x: 20, z: 10 });
  });
  it("handles degenerate input", () => {
    expect(lampPoints([], 10, 1)).toEqual([]);
    expect(lampPoints([[1, 1], [1, 1]], 10, 1)).toEqual([]);
  });
});
