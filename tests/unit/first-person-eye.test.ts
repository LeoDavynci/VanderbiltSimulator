import { MeshBuilder, NullEngine, Scene } from "@babylonjs/core";
import { expect, it, vi } from "vitest";
import { CONFIG } from "../../src/core/config";
import { Input } from "../../src/core/input";
import { Avatar } from "../../src/player/avatar";
import { eyeTarget } from "../../src/player/cameraRig";
import { defaultLook, HEIGHTS } from "../../src/player/character";
import { Walker } from "../../src/player/walker";

/** Height of the drawn eyes over the drawn feet, from the face joints in the world. */
function drawnEyes(avatar: Avatar): number {
  const nodes = avatar.root.getChildTransformNodes(false), eyes = nodes.filter((n) => n.name === "avatar_eye");
  avatar.root.computeWorldMatrix(true);
  for (const n of nodes) n.computeWorldMatrix(true);
  expect(eyes).toHaveLength(2);
  return (eyes[0]!.getAbsolutePosition().y + eyes[1]!.getAbsolutePosition().y) / 2 - avatar.root.position.y;
}

it("puts the first person view at the avatar's own eyes, standing and seated, whatever their height", () => {
  vi.stubGlobal("window", new EventTarget());
  const engine = new NullEngine(), scene = new Scene(engine);
  try {
    const ground = MeshBuilder.CreateGround("ground", { width: 20, height: 20 }, scene);
    ground.checkCollisions = true;
    const walker = new Walker(scene, new Input(new EventTarget() as HTMLCanvasElement), { x: 0, y: 0.05, z: 0 });
    walker.setFirstPerson(true, true);
    const run = (sec: number): void => { for (let i = 0; i < sec * 60; i++) { scene.incrementRenderId(); walker.update(1 / 60); } };
    const view = (): number => walker.camera.position.y - walker.pose.y;
    for (const female of [false, true]) for (const height of HEIGHTS.keys()) {
      walker.setLook({ ...defaultLook(), female, height });
      run(1);
      const label = `${female ? "woman" : "man"}, ${HEIGHTS[height]!.label}`;
      expect(Math.abs(view() - drawnEyes(walker.avatarView)), label).toBeLessThan(0.04); // the idle sway is not in the view
      expect(walker.aim.origin.y, label).toBeCloseTo(walker.camera.position.y, 3);
      const { x, y, z } = walker.pose;
      walker.sit({ x, y, z, yaw: 0, height: 0.46, kind: "bench" });
      run(1);
      expect(Math.abs(view() - drawnEyes(walker.avatarView)), `${label}, seated`).toBeLessThan(0.02);
      walker.stand();
    }
    // A low ceiling: the tallest player's eyes are over the top of the collider, and stay under it.
    walker.setLook({ ...defaultLook(), height: HEIGHTS.length - 1 });
    run(1);
    expect(view()).toBeGreaterThan(CONFIG.student.height);
    const ceiling = MeshBuilder.CreateBox("ceiling", { width: 4, height: 0.1, depth: 4 }, scene);
    ceiling.position.y = walker.pose.y + CONFIG.student.height + 0.08;
    ceiling.checkCollisions = true;
    ceiling.computeWorldMatrix(true);
    run(0.1);
    expect(walker.camera.position.y).toBeLessThanOrEqual(ceiling.position.y - 0.05 - CONFIG.camera.nearM + 1e-3);
  } finally {
    scene.dispose();
    engine.dispose();
    vi.unstubAllGlobals();
  }
});

it("reads the eyes of a hidden head the same", () => {
  const engine = new NullEngine(), scene = new Scene(engine);
  try {
    for (const disguise of [null, "chancellor", "mrC"] as const) {
      const avatar = new Avatar(scene, defaultLook(), "player", disguise), { eyeRest, eyePosed } = avatar;
      expect(eyePosed).toBeCloseTo(eyeRest, 6);
      expect(eyeRest * avatar.restScale).toBeCloseTo(drawnEyes(avatar), 6);
      avatar.setHeadless(true);
      expect([avatar.eyeRest, avatar.eyePosed]).toEqual([eyeRest, eyePosed]);
    }
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

it("leaves the bob of a gait out of the view and follows a pose that goes well down", () => {
  const F = CONFIG.camera.firstEye;
  expect(eyeTarget(1.65, 1.5, false)).toBe(1.65);
  expect(eyeTarget(1.65, 1.5, true)).toBe(1.5); // on a ride
  expect(eyeTarget(1.65, 0.83, false)).toBe(0.83); // sliding
  expect(eyeTarget(1.65, 0.1, false)).toBe(F.minM);
});
