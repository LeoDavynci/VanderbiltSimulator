import { describe, expect, it } from "vitest";
import { approach, fleeYaw, isBump } from "../../src/npc/dodgeMath";

describe("approach", () => {
  it("sees someone dead ahead of a fast mover", () => {
    const a = approach(0, 0, 0, 10, 0, 8, 3.5, 1.5, 1.5, 1)!;
    expect(a.t).toBeCloseTo(0.8, 6);
    expect(a.lat).toBeCloseTo(0, 6);
  });
  it("ignores slow movers, people behind and people far off the line or far ahead", () => {
    expect(approach(0, 0, 0, 2, 0, 3, 3.5, 1.5, 1.5, 1)).toBeNull();
    expect(approach(0, 0, 0, 10, 0, -3, 3.5, 1.5, 1.5, 1)).toBeNull();
    expect(approach(0, 0, 0, 10, 3, 8, 3.5, 1.5, 1.5, 1)).toBeNull();
    expect(approach(0, 0, 0, 10, 0, 20, 3.5, 1.5, 1.5, 1)).toBeNull();
  });
  it("steps away from the line, to the side the person is already on", () => {
    const east = approach(0, 0, 0, 10, 0.5, 6, 3.5, 1.5, 1.5, 1)!;
    expect(east.dx).toBeCloseTo(1, 6);
    expect(east.dz).toBeCloseTo(0, 6);
    const west = approach(0, 0, 0, 10, -0.5, 6, 3.5, 1.5, 1.5, 1)!;
    expect(west.dx).toBeCloseTo(-1, 6);
  });
  it("uses the tie-break side when dead center, and the step is perpendicular to the heading", () => {
    const a = approach(0, 0, 6, 8, 3, 4, 3.5, 1.5, 1.5, -1)!; // exactly on a line at 36.87 degrees
    expect(a.dx * 6 + a.dz * 8).toBeCloseTo(0, 6);
    expect(Math.hypot(a.dx, a.dz)).toBeCloseTo(1, 6);
    const b = approach(0, 0, 0, 10, 0, 6, 3.5, 1.5, 1.5, 1)!, c = approach(0, 0, 0, 10, 0, 6, 3.5, 1.5, 1.5, -1)!;
    expect(b.dx).toBeCloseTo(-c.dx, 6);
  });
});

describe("isBump", () => {
  it("fires on someone close and in the way", () => expect(isBump(0, 0, 0, 3, 0, 1, 1.4, 1, 0.4)).toBe(true));
  it("not when slow, far or behind", () => {
    expect(isBump(0, 0, 0, 0.5, 0, 1, 1.4, 1, 0.4)).toBe(false);
    expect(isBump(0, 0, 0, 3, 0, 2, 1.4, 1, 0.4)).toBe(false);
    expect(isBump(0, 0, 0, 3, 0, -1, 1.4, 1, 0.4)).toBe(false);
    expect(isBump(0, 0, 0, 3, 1.3, 0.2, 1.4, 1, 0.4)).toBe(false);
  });
});

describe("fleeYaw", () => {
  it("runs straight away when open", () => expect(fleeYaw(0, 5, 0, 0, [0, 0.5], () => true)).toBeCloseTo(0, 6));
  it("takes the first open turn", () => expect(fleeYaw(0, 5, 0, 0, [0, 0.5, -0.5], (y) => y < -0.1)).toBeCloseTo(-0.5, 6));
  it("null when boxed in", () => expect(fleeYaw(0, 5, 0, 0, [0, 0.5], () => false)).toBeNull());
});
