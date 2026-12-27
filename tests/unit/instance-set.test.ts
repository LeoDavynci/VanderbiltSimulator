import { FreeCamera, MeshBuilder, NullEngine, Scene, Vector3 } from "@babylonjs/core";
import { expect, it } from "vitest";
import { writeMatrix } from "../../src/props/instanceLod";
import { InstanceSet } from "../../src/props/instanceSet";

it("draws only what is in view, follows a turn at once, and keeps the shadows of what is behind", () => {
  const engine = new NullEngine(), scene = new Scene(engine);
  try {
    const camera = new FreeCamera("eye", Vector3.Zero(), scene), lamp = MeshBuilder.CreateBox("lamp_pole_0", {}, scene);
    const matrices = new Float32Array(48);
    [[0, 30], [3, 40], [0, -30]].forEach(([x, z], i) => writeMatrix(matrices, i, x!, 0, z!, 0, 1, 1, 1)); // two ahead, one behind
    const set = new InstanceSet(scene, [lamp], matrices, new Float32Array(12).fill(1), { farDist: [100], nearRadius: 140, cosHalf: -0.15, refillSec: 1000 });
    const twin = scene.getMeshByName("propShadow_lamp_pole_0")! as typeof lamp;
    set.update(1000);
    expect([lamp.thinInstanceCount, twin.thinInstanceCount, twin.layerMask]).toEqual([2, 3, 0]);
    camera.rotation.y = 0.05; // inside the margin: nothing new can be on screen
    set.update(0.001);
    expect(lamp.thinInstanceCount).toBe(2);
    camera.rotation.y = Math.PI;
    set.update(0.001);
    expect([lamp.thinInstanceCount, twin.thinInstanceCount]).toEqual([1, 3]);
  } finally { engine.dispose(); }
});
