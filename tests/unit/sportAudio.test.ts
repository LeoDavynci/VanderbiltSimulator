import { describe, expect, it, vi } from "vitest";
import { EventBus } from "../../src/core/events";
import { impactLevel, SportAudio } from "../../src/systems/sportAudio";

describe("impactLevel", () => {
  it("scales with speed, clamps, and ignores soft or bad input", () => {
    expect(impactLevel(4, 8)).toBe(0.5);
    expect(impactLevel(-4, 8)).toBe(0.5);
    expect(impactLevel(100, 8)).toBe(1);
    expect(impactLevel(0.1, 8)).toBe(0);
    expect(impactLevel(NaN, 8)).toBe(0);
  });
});

describe("SportAudio indoors", () => {
  it("silences remote outdoor sports when indoors", () => {
    vi.stubGlobal("document", { hidden: false, addEventListener() {}, removeEventListener() {} });
    vi.stubGlobal("window", new EventTarget());
    const events = new EventBus();
    const audio = new SportAudio(events, 1);
    const hit = vi.fn();
    audio.from(5, hit);
    expect(hit).toHaveBeenCalledTimes(1);
    events.emit("indoorsChanged", { indoors: true });
    audio.from(5, hit);
    expect(hit).toHaveBeenCalledTimes(1);
    events.emit("indoorsChanged", { indoors: false });
    audio.from(5, hit);
    expect(hit).toHaveBeenCalledTimes(2);
    vi.unstubAllGlobals();
  });
});
