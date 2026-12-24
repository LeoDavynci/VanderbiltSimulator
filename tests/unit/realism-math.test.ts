import { expect, it } from "vitest";
import { effectiveRenderScale, resolveRealistic, shadowCascadeConfig, wetSurfaceResponse } from "../../src/systems/realismMath";

it("keeps old saves on Storybook and respects URL and lite precedence", () => {
  expect(resolveRealistic(null)).toBe(false);
  expect(resolveRealistic("invalid", true)).toBe(true);
  expect(resolveRealistic("0", true)).toBe(false);
  expect(resolveRealistic("1", false)).toBe(true);
  expect(resolveRealistic("1", true, true)).toBe(false);
});

it("keeps tier scaling and shadow limits", () => {
  expect(effectiveRenderScale("high", false)).toBe(2);
  expect(effectiveRenderScale("high", true)).toBe(1);
  expect(effectiveRenderScale("low", true)).toBeGreaterThan(1);
  expect(shadowCascadeConfig("mobile", true)).toBeNull();
  expect(shadowCascadeConfig("high", false)).toBeNull();
  expect(shadowCascadeConfig("high", true)?.cascades).toBe(3);
});

it("darkens and tightens highlights as rain accumulates", () => {
  const dry = wetSurfaceResponse(0, true), wet = wetSurfaceResponse(1, true);
  expect(wet.diffuse).toBeLessThan(dry.diffuse);
  expect(wet.power).toBeGreaterThan(dry.power);
  expect(wet.specular).toBeGreaterThan(dry.specular);
  expect(wetSurfaceResponse(2, true)).toEqual(wet);
  expect(wetSurfaceResponse(1, false).specular).toBe(0);
});
