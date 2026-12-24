import { expect, it } from "vitest";
import { effectiveRenderScale, resolveStyle, shadowCascadeConfig, wetSurfaceResponse } from "../../src/systems/realismMath";

it("keeps old saves on Storybook and lets the URL win, except where the tier cannot run the style", () => {
  expect(resolveStyle(null, undefined, "high")).toBe("storybook");
  expect(resolveStyle("invalid", "realistic", "high")).toBe("realistic");
  expect(resolveStyle("storybook", "hyper", "high")).toBe("storybook");
  expect(resolveStyle("hyper", undefined, "high")).toBe("hyper");
  expect(resolveStyle("hyper", "hyper", "mobile")).toBe("storybook");
});

it("keeps tier scaling and shadow limits", () => {
  expect(effectiveRenderScale("high", false)).toBe(2);
  expect(effectiveRenderScale("high", true)).toBe(1);
  expect(effectiveRenderScale("low", true)).toBeGreaterThan(1);
  expect(shadowCascadeConfig("mobile", "hyper")).toBeNull();
  expect(shadowCascadeConfig("high", "storybook")).toBeNull();
  expect(shadowCascadeConfig("high", "realistic")?.cascades).toBe(3);
  expect(shadowCascadeConfig("high", "hyper")?.cascades).toBe(4);
});

it("darkens and tightens highlights as rain accumulates", () => {
  const dry = wetSurfaceResponse(0, true), wet = wetSurfaceResponse(1, true);
  expect(wet.diffuse).toBeLessThan(dry.diffuse);
  expect(wet.power).toBeGreaterThan(dry.power);
  expect(wet.specular).toBeGreaterThan(dry.specular);
  expect(wetSurfaceResponse(2, true)).toEqual(wet);
  expect(wetSurfaceResponse(1, false).specular).toBe(0);
});
