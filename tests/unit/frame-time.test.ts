import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { effectiveCap, paceFrame, smoothDt } from "../../src/core/frameTime";
import { mulberry32 } from "../../src/props/ambientMath";

describe("smoothed time step", () => {
  it("averages out frame timing wobble but keeps the average rate", () => {
    let dt = 0, sum = 0, n = 0;
    for (let i = 0; i < 600; i++) { const raw = i % 2 ? 0.0187 : 0.0147; dt = smoothDt(dt, raw); if (i > 100) { sum += dt; n++; expect(Math.abs(dt - 1 / 60)).toBeLessThan(0.0005); } }
    expect(sum / n).toBeCloseTo(1 / 60, 4);
  });
  it("takes a real change in frame rate at once, and caps a long stall", () => {
    expect(smoothDt(1 / 60, 1 / 30)).toBeCloseTo(1 / 30);
    expect(smoothDt(1 / 60, 3)).toBe(CONFIG.frame.maxDt);
    expect(smoothDt(0, 0.02)).toBe(0.02);
  });
});

describe("frame cap pacing", () => {
  const drawn = (hz: number, cap: number, sec = 2): number => {
    const rnd = mulberry32(1);
    let slot = 0, n = 0;
    for (let t = 0; t < sec * 1000; t += 1000 / hz) { const s = paceFrame(t + (rnd() - 0.5), slot, cap); if (s !== null) { slot = s; n++; } }
    return n / sec;
  };
  it("a 120 Hz screen capped at 60 draws every second frame", () => expect(Math.round(drawn(120, 60))).toBe(60));
  it("a 60 Hz screen capped at 60 draws every frame, and capped at 30 every other", () => {
    expect(Math.round(drawn(60, 60))).toBe(60);
    expect(Math.round(drawn(60, 30))).toBe(30);
  });
  it("uncapped draws everything, and a stall does not cause a burst", () => {
    expect(Math.abs(drawn(144, 0) - 144)).toBeLessThanOrEqual(1);
    expect(paceFrame(1000, 0, 60)).toBe(1000);
    expect(paceFrame(1016, 1000, 60)).not.toBeNull();
  });
});

describe("idle frame cap", () => {
  it("draws at idleFps while the window is not in use, never faster than the player's own cap", () => {
    const idle = CONFIG.frame.idleFps;
    expect(effectiveCap(0, true)).toBe(idle);
    expect(effectiveCap(60, true)).toBe(idle);
    expect(effectiveCap(2, true)).toBe(2);
    expect(effectiveCap(60, false)).toBe(60);
    expect(effectiveCap(0, false)).toBe(0);
  });
  it("a 5 fps cap skips frames between its slots", () => {
    expect(paceFrame(100, 0, 5)).toBeNull();
    expect(paceFrame(205, 0, 5)).not.toBeNull();
  });
});
