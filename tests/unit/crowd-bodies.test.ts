import { NullEngine, Scene } from "@babylonjs/core";
import { expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { Colliders } from "../../src/props/colliders";
import { Crowd } from "../../src/systems/crowd";

it("a full body appears where its student stands, only so many at once, and goes back", () => {
  const engine = new NullEngine(), scene = new Scene(engine);
  try {
    const crowd = new Crowd(scene, () => 0, () => ({ x: 0, z: 0 }), new Colliders(), () => true, () => false);
    for (let i = 0; i < 40; i++) crowd.update(0.1);
    const bodies = () => scene.meshes.filter((m) => m.name === "avatarBodyMesh"), at: number[] = [];
    for (let i = 0; i < CONFIG.crowd.count && at.length < CONFIG.crowd.lod.fullBodies; i++) {
      const body = crowd.promote(i);
      if (!body) continue;
      at.push(i);
      expect(Math.hypot(body.root.position.x, body.root.position.z)).toBeGreaterThan(1); // at the student, before any update
    }
    expect(bodies()).toHaveLength(CONFIG.crowd.lod.fullBodies);
    expect(crowd.promote(at[at.length - 1]! + 1)).toBeNull();
    for (let t = 0; t < CONFIG.crowd.lod.holdSec + 1; t += 0.1) crowd.update(0.1);
    expect(bodies()).toHaveLength(0);
  } finally { engine.dispose(); }
}, 30_000); // builds a crowd and six full bodies, slow on a loaded machine

it("changes the crowd outfits only on island crossings and restores campus batches", () => {
  const engine = new NullEngine(), scene = new Scene(engine), player = { x: 0, z: 0 };
  try {
    const crowd = new Crowd(scene, () => 0, () => player, new Colliders(), () => true, () => false);
    const batches = () => scene.meshes.map((m) => m.name).filter((n) => n.startsWith("crowd_")).sort();
    const campus = batches();
    expect(campus).not.toContain("crowd_head.western");
    player.x = 2300;
    crowd.update(0.1);
    const hats = scene.getMeshByName("crowd_head.western");
    expect(hats).toBeTruthy();
    expect(batches()).toContain("crowd_torso.delta");
    crowd.update(0.1);
    expect(scene.getMeshByName("crowd_head.western")).toBe(hats);
    player.x = 0;
    crowd.update(0.1);
    expect(batches()).toEqual(campus);
    expect(scene.materials.filter((m) => m.name === "crowd")).toHaveLength(1);
    crowd.dispose();
  } finally { engine.dispose(); }
}, 30_000);
