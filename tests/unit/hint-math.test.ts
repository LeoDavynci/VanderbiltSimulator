import { describe, expect, it } from "vitest";
import { defaultFun } from "../../src/core/save";
import { touchLayout } from "../../src/ui/touchMath";
import { hintId, hintsFor, type HintCtx } from "../../src/ui/hintMath";

const base: HintCtx = { squirrel: false, indoors: false, ride: 0, seated: false, heli: "none", drone: false, flying: false, swingMode: false, fun: defaultFun() };
const label = (c: string): string => c.replace("Key", "");
const text = (c: Partial<HintCtx>): string => hintsFor({ ...base, ...c }, label).map(([k, t]) => `${k} ${t}`).join("\n");

describe("key hints", () => {
  it("changes with the situation", () => {
    const ids = [{}, { indoors: true }, { ride: 1 as const }, { ride: 3 as const }, { heli: "pilot" as const }, { heli: "rider" as const }, { drone: true }, { squirrel: true }, { swingMode: true }]
      .map((c) => hintId(hintsFor({ ...base, ...c }, label)));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("shows the right keys for each place", () => {
    expect(text({ ride: 3 })).toContain("Honk");
    expect(text({ ride: 1 })).not.toContain("Honk");
    expect(text({ indoors: true })).not.toContain("Drone");
    expect(text({ heli: "pilot" })).toContain("Climb out");
    expect(text({ drone: true })).toContain("Esc Land the drone");
    expect(text({ drone: true })).not.toContain("Missile");
    for (const gone of ["Map", "Drone", "Call bike", "Punch"]) expect(text({})).not.toContain(gone); // the hotbar covers these
  });
  it("lists fun mode toys with their keys, only in swing mode", () => {
    const fun = defaultFun();
    expect(text({ swingMode: true })).toContain("Web swing");
    expect(text({ swingMode: true })).toContain("Dive");
    expect(text({ swingMode: true })).not.toContain("Wall run");
    expect(text({ swingMode: true, fun: { ...fun, toys: { ...fun.toys, swing: false } } })).not.toContain("Web swing");
    expect(text({ swingMode: false })).not.toContain("Web swing");
  });
  it("puts the more specific mode first", () => {
    expect(text({ drone: true, ride: 3 })).toContain("Land the drone");
    expect(text({ indoors: true, ride: 2 })).toContain("Hop");
  });
  it("says how to start, clear and play the lawn games", () => {
    expect(text({})).not.toContain("lawn games");
    expect(text({ lawn: "off" })).toContain("J Start lawn games");
    expect(text({ lawn: "on" })).toContain("J Clear the lawn games");
    expect(text({ lawn: "playing" })).toContain("L Leave the match");
    expect(text({ lawn: "off", ride: 3 })).not.toContain("lawn games");
  });
  it("gives a phone hit, over, jump and leave buttons in a match", () => {
    const pad = touchLayout({ ...base, aiming: false, lawn: "playing" });
    expect([pad.act?.label, pad.slide?.label, pad.jump?.label, pad.use?.label]).toEqual(["HIT", "OVER", "JUMP", "LEAVE"]);
  });
});
