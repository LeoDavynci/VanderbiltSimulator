import { describe, expect, it } from "vitest";
import { angleFade, clearLightSlots, createLightSlots, edgeFade, stepLightSlots } from "../../src/world/lightFade";

const CFG = { fadeSec: 0.5, swapFadeSec: 0.25, edgeFadeFrac: 0.2 };

describe("edgeFade", () => {
  it("stays full inside the inner radius and smoothly reaches 0 at maxRange", () => {
    expect(edgeFade(0, 100, 0.2)).toBe(1);
    expect(edgeFade(80, 100, 0.2)).toBe(1);
    expect(edgeFade(90, 100, 0.2)).toBeCloseTo(0.5, 5);
    expect(edgeFade(100, 100, 0.2)).toBe(0);
    expect(edgeFade(120, 100, 0.2)).toBe(0);
  });
});

describe("angleFade", () => {
  it("fades smoothly as a distant light rotates into the 180-degree front hemisphere", () => {
    expect(angleFade(0, 50, 0, 1, 15, -0.3, 0)).toBe(1); // straight ahead
    expect(angleFade(50, 0, 0, 1, 15, -0.3, 0)).toBe(1); // 90 deg side
    expect(angleFade(0, -50, 0, 1, 15, -0.3, 0)).toBe(0); // straight behind
    const mid = angleFade(Math.sqrt(1 - 0.15 * 0.15) * 50, -0.15 * 50, 0, 1, 15, -0.3, 0);
    expect(mid).toBeCloseTo(0.5, 5);
  });

  it("keeps nearby rear lights at full strength inside rearKeepM", () => {
    expect(angleFade(0, -10, 0, 1, 15, -0.3, 0)).toBe(1);
    expect(angleFade(0, 0, 0, 1, 15, -0.3, 0)).toBe(1);
  });

  it("returns 1 when looking straight up or down", () => {
    expect(angleFade(0, -50, 0, 0, 15, -0.3, 0)).toBe(1);
  });
});

describe("stepLightSlots", () => {
  it("fades new lights smoothly in from 0 instead of snapping to 1", () => {
    const slots = createLightSlots<string>(2);
    stepLightSlots(slots, ["a", "b"], 0.1, CFG);
    expect(slots.map((s) => s.key)).toEqual(["a", "b"]);
    expect(slots[0]!.fade).toBeCloseTo(0.2, 5);
    stepLightSlots(slots, ["a", "b"], 0.5, CFG);
    expect(slots[0]!.fade).toBe(1);
    expect(slots[1]!.fade).toBe(1);
  });

  it("pins existing lights to their slots when the wanted list reorders", () => {
    const slots = createLightSlots<string>(2);
    stepLightSlots(slots, ["a", "b"], 1, CFG);
    stepLightSlots(slots, ["b", "a"], 0.1, CFG);
    expect(slots.map((s) => s.key)).toEqual(["a", "b"]);
    expect(slots[0]!.fade).toBe(1);
    expect(slots[1]!.fade).toBe(1);
  });

  it("fades a leaving light down to 0 before swapping in the waiting light", () => {
    const slots = createLightSlots<string>(1);
    stepLightSlots(slots, ["a"], 1, CFG);
    stepLightSlots(slots, ["b"], 0.1, CFG);
    expect(slots[0]!.key).toBe("a");
    expect(slots[0]!.fade).toBeCloseTo(0.6, 5); // swapFadeSec = 0.25 -> 0.4 drop in 0.1s
    stepLightSlots(slots, ["b"], 0.2, CFG);
    expect(slots[0]!.key).toBe("b");
    expect(slots[0]!.fade).toBe(0);
    stepLightSlots(slots, ["b"], 0.25, CFG);
    expect(slots[0]!.key).toBe("b");
    expect(slots[0]!.fade).toBeCloseTo(0.5, 5);
  });

  it("clears all slots immediately", () => {
    const slots = createLightSlots<string>(2);
    stepLightSlots(slots, ["a", "b"], 1, CFG);
    clearLightSlots(slots);
    expect(slots.every((s) => s.key === null && s.fade === 0 && !s.active)).toBe(true);
  });
});
