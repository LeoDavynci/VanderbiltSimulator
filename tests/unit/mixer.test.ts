import { describe, expect, it } from "vitest";
import { MIX_KEYS, mixLevel } from "../../src/core/mixer";

describe("mixer", () => {
  it("defaults to full and clamps", () => {
    expect(mixLevel(undefined, "steps")).toBe(1);
    expect(mixLevel({ steps: 0.3 }, "steps")).toBe(0.3);
    expect(mixLevel({ steps: 5 }, "steps")).toBe(1);
    expect(mixLevel({ steps: -1 }, "steps")).toBe(0);
    expect(mixLevel({ steps: NaN }, "steps")).toBe(1);
    expect(MIX_KEYS.length).toBe(7);
  });
});
