import { describe, expect, it } from "vitest";
import { BIKES, SCOOTERS } from "../../src/player/rideFit";
import { ICONS } from "../../src/ui/hotbarIcons";
import { activeMode, RIDE_TYPES, SLOTS, slotForCode, slotNumber, slotOf, stepType, targetMode, typeOf, wheelStep, type ModeState } from "../../src/ui/hotbarMath";

const idle: ModeState = { squirrel: false, ride: null, drone: false, swing: false };

describe("hotbar math", () => {
  it("numbers the seven slots 1 to 7 in order", () => {
    expect(SLOTS.map(slotNumber)).toEqual(["1", "2", "3", "4", "5", "6", "7"]);
    expect(SLOTS.map((s) => s.id)).toEqual(["walk", "bike", "squirrel", "car", "scooter", "drone", "swing"]);
  });
  it("finds a slot by key code", () => {
    expect(slotForCode("Digit4")?.id).toBe("car");
    expect(slotForCode("KeyA")).toBeUndefined();
  });
  it("picks the active slot, with a ride or flight beating the swing switch", () => {
    expect(activeMode(idle)).toBe("walk");
    expect(activeMode({ ...idle, swing: true })).toBe("swing");
    expect(activeMode({ ...idle, ride: "car", swing: true })).toBe("car");
    expect(activeMode({ ...idle, squirrel: true })).toBe("squirrel");
    expect(activeMode({ ...idle, drone: true, ride: "bike" })).toBe("drone");
  });
  it("offers every bike, and every scooter with the onewheel, each with a name, a line and an icon of its own", () => {
    expect(RIDE_TYPES.bike.map((t) => t.model)).toEqual([...BIKES]);
    expect(RIDE_TYPES.scooter.map((t) => t.model)).toEqual([...SCOOTERS, "onewheel"]);
    const all = [...RIDE_TYPES.bike, ...RIDE_TYPES.scooter];
    for (const of of [(t: typeof all[number]) => t.name, (t: typeof all[number]) => t.about, (t: typeof all[number]) => JSON.stringify(ICONS[t.model])]) expect(new Set(all.map(of)).size).toBe(all.length);
    expect(typeOf("onewheel").slot).toBe("scooter"); expect(slotOf("onewheel")).toBe("scooter"); expect(slotOf("car")).toBe("car");
  });
  it("goes round the types in both directions", () => {
    expect(stepType("bike", "bike", 1)).toBe("roadBike");
    expect(stepType("bike", "bike", -1)).toBe("bmx");
    expect(stepType("scooter", "onewheel", 1)).toBe("scooter");
  });
  it("moves one type a wheel notch, and adds up a trackpad's small scrolls", () => {
    const wheel = { sum: 0, at: 0 }, step = (dy: number, now: number) => wheelStep(wheel, dy, now, 40, 0.06);
    expect(step(100, 1)).toBe(1); expect(step(100, 1.01)).toBe(0); expect(step(-120, 1.2)).toBe(-1);
    expect([15, 15, 15].map((dy, i) => step(dy, 2 + i * 0.01))).toEqual([0, 0, 1]);
    expect(step(30, 3)).toBe(0); expect(step(-30, 3.1)).toBe(0); // turning back starts over
  });
  it("pressing the active slot again goes back on foot", () => {
    expect(targetMode("bike", "bike")).toBe("walk");
    expect(targetMode("bike", "car")).toBe("car");
    expect(targetMode("walk", "walk")).toBe("walk");
  });
});
