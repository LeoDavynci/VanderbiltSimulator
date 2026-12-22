import { FreeCamera, NullEngine, Scene, Vector3 } from "@babylonjs/core";
import { afterEach, expect, it, vi } from "vitest";
import { CONFIG } from "../../src/core/config";
import { Lighting } from "../../src/systems/lighting";
import type { TimeOfDay } from "../../src/systems/timeOfDay";

afterEach(() => vi.restoreAllMocks());

it("reuses the shadow map while the camera turns and redraws it after a walk or a sun step", () => {
  const scene = new Scene(new NullEngine());
  const camera = new FreeCamera("eye", new Vector3(0, 3, 0), scene);
  scene.activeCamera = camera;
  let now = 1000;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  const time = { hour: 11 };
  const lighting = new Lighting(scene, time as TimeOfDay, () => camera.position, () => 0);
  const redraws = vi.spyOn(lighting.sun.getShadowGenerator()!.getShadowMap()!, "resetRefreshCounter");
  const step = (sec: number): number => {
    now += sec * 1000;
    camera.computeWorldMatrix();
    const before = redraws.mock.calls.length;
    lighting.update(sec);
    return redraws.mock.calls.length - before;
  };
  expect(step(1)).toBe(1); // first draw
  expect(step(1)).toBe(1); // settles once
  camera.rotation.y = Math.PI;
  expect(step(0.5)).toBe(0);
  const direction = lighting.sun.direction.clone();
  time.hour += 0.01; // under one step: the light must stay where its map was drawn
  expect(step(0.5)).toBe(0);
  expect(lighting.sun.direction.equals(direction)).toBe(true);
  camera.position.x = CONFIG.shadowFx.recenterM + 1;
  expect(step(0.5)).toBe(1);
  expect(step(1)).toBe(1); // settles
  time.hour += 1;
  step(0.5); // the new hour is applied, then drawn
  expect(lighting.sun.direction.equals(direction)).toBe(false);
  scene.getEngine().dispose();
});
