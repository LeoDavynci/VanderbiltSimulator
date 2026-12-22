import { describe, expect, it } from "vitest";
import { guideSteps, splitKeys, stepAfter, type GuideKeys } from "../../src/ui/howToPlayData";
import { SLOTS } from "../../src/ui/hotbarMath";

const keys: GuideKeys = { swing: "R", glider: "Z", dive: "Q", map: "M" };

describe("how to play guide", () => {
  const steps = guideSteps(keys);
  it("covers walking, modes, swinging, the map, talking and pausing in order", () => {
    expect(steps.map((s) => s.id)).toEqual(["walk", "modes", "swing", "map", "talk", "pause"]);
    for (const s of steps) {
      expect(s.title.length).toBeGreaterThan(0);
      expect(s.body.length).toBeGreaterThan(0);
      expect(s.figures.length).toBeGreaterThan(0);
    }
  });
  it("shows every hotbar slot on the modes step with its number", () => {
    const slots = steps[1]!.figures.flatMap((f) => (f.kind === "slot" ? [f] : []));
    expect(slots.map((f) => f.mode)).toEqual(SLOTS.map((s) => s.id));
    expect(slots.map((f) => f.number)).toEqual(["1", "2", "3", "4", "5", "6", "7"]);
    expect(slots.map((f) => f.mode)).toContain("squirrel");
  });
  it("explains both marker shapes and uses the swing, glider and dive keys it is given", () => {
    const swing = steps[2]!;
    const text = swing.body.join(" ");
    expect(swing.figures.filter((f) => f.kind === "marker").map((f) => f.kind === "marker" && f.shape)).toEqual(["swing", "zip"]);
    expect(text).toContain("[R]");
    expect(text).toContain("[Z]");
    expect(text).toContain("[Q]");
    const rebound = guideSteps({ ...keys, swing: "F" })[2]!.body.join(" ");
    expect(rebound).toContain("[F]");
    expect(rebound).not.toContain("[R]");
  });
  it("mentions only that M opens the map", () => {
    expect(steps[3]!.body.join(" ")).toContain("[M]");
  });
  it("mentions Esc on the last step", () => {
    expect(steps.at(-1)!.body.join(" ")).toContain("[Esc]");
  });
});

describe("splitKeys", () => {
  it("turns bracketed names into keycap parts", () => {
    expect(splitKeys("Press [M] to open")).toEqual([{ text: "Press " }, { key: "M" }, { text: " to open" }]);
    expect(splitKeys("[W] [A]")).toEqual([{ key: "W" }, { text: " " }, { key: "A" }]);
  });
  it("leaves plain and unclosed text alone", () => {
    expect(splitKeys("no keys")).toEqual([{ text: "no keys" }]);
    expect(splitKeys("open [M")).toEqual([{ text: "open [M" }]);
    expect(splitKeys("")).toEqual([]);
  });
});

describe("stepAfter", () => {
  it("moves one step and stays in range", () => {
    expect(stepAfter(0, 1, 5)).toBe(1);
    expect(stepAfter(4, 1, 5)).toBe(4);
    expect(stepAfter(0, -1, 5)).toBe(0);
    expect(stepAfter(3, -1, 5)).toBe(2);
  });

  it("teaches web swing as a click, with the key only as a fallback", () => {
    const swing = guideSteps(keys).find((x) => x.id === "swing")!;
    expect(swing.body.join(" ")).toContain("[Click]");
    expect(swing.body[0]).not.toContain("[R]");
    expect(swing.body.join(" ")).toContain("No mouse? Hold [R]");
    expect(swing.figures.some((f) => f.kind === "mouse" && f.button === "left")).toBe(true);
  });
});
