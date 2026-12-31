import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { effectiveCap, frameDue, smoothDt } from "../../src/core/frameTime";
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
  /** Milliseconds between drawn frames on a screen of hz, when a frame keeps the browser busy for work() ms. */
  const gaps = (hz: number, cap: number, work: () => number = () => 1): number[] => {
    const out: number[] = [];
    for (let k = 1, last = 0, busy = 0; k < hz * 4; k++) {
      const t = (k * 1000) / hz;
      if (t < busy || !frameDue(t - last, cap)) continue;
      out.push(t - last); last = t; busy = t + work();
    }
    return out;
  };
  const rate = (hz: number, cap: number): number => { const g = gaps(hz, cap); return Math.round((g.length * 1000) / g.reduce((a, b) => a + b, 0)); };
  it("divides the screen's own rate evenly", () => {
    expect([60, 75, 120, 144, 180, 240].map((hz) => rate(hz, 60))).toEqual([60, 75, 60, 72, 60, 60]);
    expect([60, 120, 180].map((hz) => rate(hz, 30))).toEqual([30, 30, 36]);
    expect(rate(144, 0)).toBe(144);
    for (const hz of [60, 75, 100, 120, 144, 165, 180, 240]) { const g = gaps(hz, 60); expect(Math.max(...g) - Math.min(...g)).toBeLessThan(0.01); }
  });
  it("does not show quick frames early, which is the stutter an uncapped 180 Hz screen has", () => {
    const work = (): (() => number) => { const rnd = mulberry32(3); return () => 9 + rnd() * 7; }; // 9 to 16 ms, always inside the 16.7 there are
    expect(Math.min(...gaps(180, 0, work()))).toBeLessThan(12);
    expect(gaps(180, 60, work()).every((g) => Math.abs(g - 1000 / 60) < 0.01)).toBe(true);
  });
  it("does not catch up after a stall", () => {
    let n = 0;
    const g = gaps(180, 60, () => (++n === 5 ? 200 : 1));
    expect(g.filter((ms) => Math.abs(ms - 1000 / 60) > 0.01).length).toBe(1);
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
  it("a 5 fps cap skips the frames between", () => {
    expect(frameDue(100, 5)).toBe(false);
    expect(frameDue(205, 5)).toBe(true);
  });
});
