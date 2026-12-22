import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { nightLampLevel, skyState, twilightGradient } from "../../src/world/sky";

describe("skyState", () => {
  it("keeps exterior lamps off through daylight and fades them in below the horizon", () => {
    const level = (hour: number) => nightLampLevel(skyState(hour).elevationDeg, CONFIG.exteriorLamps.fadeDegrees);
    for (const hour of [6, 12, 18 + 19 / 60, 19.49, 19.5]) expect(level(hour)).toBeCloseTo(0, 12);
    for (const hour of [20, 23, 0, 5]) expect(level(hour)).toBe(1);
    expect(level(19.6)).toBeGreaterThan(0);
    expect(level(19.6)).toBeLessThan(1);
  });
  it("noon: sun high in the south, bright and neutral", () => {
    const s = skyState(12.75);
    expect(s.elevationDeg).toBeGreaterThan(60);
    expect(s.toSun[2]).toBeLessThan(0); // south is -z
    expect(s.sunIntensity).toBeGreaterThan(0.9);
  });
  it("morning sun rises in the east, evening sets in the west", () => {
    expect(skyState(7.5).toSun[0]).toBeGreaterThan(0.5);
    expect(skyState(18.5).toSun[0]).toBeLessThan(-0.5);
  });
  it("sunset is warmer than noon", () => {
    const n = skyState(12.75).sunColor, s = skyState(19).sunColor;
    expect(s[2]).toBeLessThan(n[2]);
  });
  it("night is dark and wraps past 24", () => {
    const s = skyState(1), w = skyState(25);
    expect(s.sky[2]).toBeLessThan(0.15);
    expect(s.sunIntensity).toBeLessThan(0.6);
    expect(w).toEqual(s);
  });
  it("direction is a unit vector", () => {
    for (const h of [0, 6.2, 9, 13, 19.4, 22]) expect(Math.hypot(...skyState(h).toSun)).toBeCloseTo(1, 5);
  });
});

describe("skyState continuity", () => {
  const dist = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]!));
  it("sky, light and ambient do not snap through sunset or sunrise", () => {
    for (const edge of [6, 19.5]) {
      const a = skyState(edge - 0.01), b = skyState(edge + 0.01);
      expect(dist(a.sky, b.sky)).toBeLessThan(0.1); // golden and blue hour ramp quickly here, but never jump
      expect(dist(a.toSun, b.toSun)).toBeLessThan(0.02);
      expect(Math.abs(a.sunIntensity - b.sunIntensity)).toBeLessThan(0.05);
      expect(dist(a.toLight, b.toLight)).toBeLessThan(0.1);
    }
  });
  it("the shadow light never drops below the minimum elevation", () => {
    for (let h = 0; h < 24; h += 0.25) expect(skyState(h).toLight[1]).toBeGreaterThan(0.15);
  });
});

describe("golden and blue hour", () => {
  it("moves from a sunward glow to an antisolar belt as the sun sets", () => {
    expect(twilightGradient(25)).toEqual({ glow: 0, belt: 0 });
    expect(twilightGradient(5).glow).toBeGreaterThan(0.9);
    expect(twilightGradient(5).belt).toBe(0);
    expect(twilightGradient(-5).belt).toBe(1);
    expect(twilightGradient(-5).glow).toBeLessThan(twilightGradient(5).glow);
    expect(twilightGradient(-16)).toEqual({ glow: 0, belt: 0 });
  });

  it("dims the sky, fill and sun disc through the sunset sequence", () => {
    const skies = [16, 18.8, 19.6, 20.2, 22].map(skyState);
    const luminance = ([r, g, b]: [number, number, number]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
    for (const [i, sky] of skies.slice(1).entries()) {
      const before = skies[i]!;
      expect(luminance(sky.sky)).toBeLessThan(luminance(before.sky));
      expect(sky.ambient).toBeLessThan(before.ambient);
      expect(sky.sunGlow).toBeLessThanOrEqual(before.sunGlow);
    }
    expect(skies[2]!.toSun[1]).toBeLessThan(0);
    expect(skies[3]!.sunGlow).toBe(0);
  });

  it("golden hour has a warmer sun and a warmer horizon than midday", () => {
    const gold = skyState(18.6), noon = skyState(12.75);
    expect(gold.sunColor[2] / gold.sunColor[0]).toBeLessThan(noon.sunColor[2] / noon.sunColor[0]);
    expect(gold.sky[0]).toBeGreaterThan(gold.sky[2]);
  });
  it("blue hour is cool: blue-dominant sky and shade, and brighter than deep night", () => {
    const blue = skyState(20.0), night = skyState(1);
    expect(blue.sky[2]).toBeGreaterThan(blue.sky[0]);
    expect(blue.ambientColor[2]).toBeGreaterThan(blue.ambientColor[0]);
    expect(blue.sky[2]).toBeGreaterThan(night.sky[2]);
  });
});
