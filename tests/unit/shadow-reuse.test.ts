import { FreeCamera, Mesh, TransformNode, NullEngine, Scene, Vector3 } from "@babylonjs/core";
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
  const time = { skyHour: 11 };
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
  time.skyHour += 0.01; // under one step: the light must stay where its map was drawn
  expect(step(0.5)).toBe(0);
  expect(lighting.sun.direction.equals(direction)).toBe(true);
  camera.position.x = CONFIG.shadowFx.recenterM + 1;
  expect(step(0.5)).toBe(1);
  expect(step(1)).toBe(1); // settles
  time.skyHour += 1;
  step(0.5); // the new hour is applied, then drawn
  expect(lighting.sun.direction.equals(direction)).toBe(false);
  scene.getEngine().dispose();
});

it("tracks only the local avatar and current ride when casters change", () => {
  const scene = new Scene(new NullEngine());
  const lighting = new Lighting(scene, { skyHour: 11 } as TimeOfDay, () => Vector3.Zero(), () => 0);
  const list = lighting.sun.getShadowGenerator()!.getShadowMap()!.renderList!;
  const avatar = [new Mesh("avatarBodyMesh", scene)], other = new Mesh("avatarBodyMesh", scene);
  const ride = new TransformNode("bike", scene), frame = new Mesh("frame", scene);
  frame.parent = ride;
  lighting.setCasters(avatar, ride);
  expect(list).toHaveLength(0);
  vi.spyOn(lighting, "cascaded", "get").mockReturnValue(true);
  lighting.setCasters(avatar, ride);
  lighting.setCasters(avatar, ride);
  expect([...list]).toEqual([avatar[0], frame]);
  lighting.setCasters([other], null);
  expect([...list]).toEqual([other]);
  scene.getEngine().dispose();
});
