import { describe, expect, it } from "vitest";
import { cupName, DRINKS, makerBlend, NO_ORDER, stepOrder, WRONG_NAMES } from "../../src/props/cafeOrderMath";

describe("cafe order", () => {
  it("goes menu, making, ready, then back to idle on pickup", () => {
    let s = stepOrder(NO_ORDER, { kind: "open" }, 6);
    expect(s.phase).toBe("menu");
    s = stepOrder(s, { kind: "pick", drink: 2 }, 6);
    expect(s).toEqual({ phase: "making", drink: 2, t: 0 });
    s = stepOrder(s, { kind: "tick", dt: 5 }, 6);
    expect(s.phase).toBe("making");
    s = stepOrder(s, { kind: "tick", dt: 1.5 }, 6);
    expect(s).toEqual({ phase: "ready", drink: 2, t: 0 });
    expect(stepOrder(s, { kind: "pickup" }, 6)).toEqual(NO_ORDER);
  });

  it("ignores actions that do not fit the phase", () => {
    expect(stepOrder(NO_ORDER, { kind: "pickup" }, 6)).toBe(NO_ORDER);
    expect(stepOrder(NO_ORDER, { kind: "pick", drink: 0 }, 6)).toBe(NO_ORDER);
    const menu = stepOrder(NO_ORDER, { kind: "open" }, 6);
    expect(stepOrder(menu, { kind: "pick", drink: DRINKS.length }, 6)).toBe(menu);
    expect(stepOrder(menu, { kind: "cancel" }, 6)).toEqual(NO_ORDER);
    const making = stepOrder(menu, { kind: "pick", drink: 0 }, 6);
    expect(stepOrder(making, { kind: "open" }, 6)).toBe(making);
    expect(stepOrder(making, { kind: "cancel" }, 6)).toBe(making);
  });

  it("walks the barista out, holds at the machine, and walks back", () => {
    expect(makerBlend(0.5, 6, 1)).toEqual({ k: 0.5, walking: true });
    expect(makerBlend(3, 6, 1)).toEqual({ k: 1, walking: false });
    expect(makerBlend(5.5, 6, 1)).toEqual({ k: 0.5, walking: true });
    expect(makerBlend(6, 6, 1)).toEqual({ k: 0, walking: false });
    expect(makerBlend(0.5, 1, 3).k).toBe(1); // the walk never takes more than half the wait
  });

  it("gets the name right only sometimes", () => {
    expect(cupName("Sam", 0.1, 0.25)).toBe("Sam");
    expect(WRONG_NAMES).toContain(cupName("Sam", 0.6, 0.25));
    expect(WRONG_NAMES).toContain(cupName(null, 0.1, 0.25));
    expect(WRONG_NAMES).toContain(cupName("Sam", 0.9999, 0.25));
  });
});
