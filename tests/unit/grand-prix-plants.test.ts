import { FreeCamera, MeshBuilder, NullEngine, Scene, Vector3 } from "@babylonjs/core";
import { expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { courseAt } from "../../src/modes/grandPrixDrive";
import { grandPrixCourse } from "../../src/modes/grandPrixCourse";
import { writeMatrix } from "../../src/props/instanceLod";
import { InstanceSet } from "../../src/props/instanceSet";
import { roadTest } from "../../src/props/roadSurface";

it("covers only plants on the circuit and restores the same instances when the road reopens", () => {
  const engine = new NullEngine(), scene = new Scene(engine);
  scene.activeCamera = new FreeCamera("camera", Vector3.Zero(), scene);
  try {
    const mesh = MeshBuilder.CreateBox("shrub", {}, scene);
    const matrices = new Float32Array(32);
    for (const i of [0, 1]) {
      const { x, z } = courseAt(0, i * CONFIG.grandPrix.trafficM);
      writeMatrix(matrices, i, x, 0, z, 0, 1, 1, 1);
    }
    const originals = matrices.slice();
    const plants = new InstanceSet(scene, [mesh], matrices, new Float32Array(8).fill(1), {
      farDist: [Infinity], nearRadius: Infinity, cosHalf: 0, refillSec: 0.1,
    });
    const points = [...grandPrixCourse, grandPrixCourse[0]!].map(({ x, z }) => [x, z] as const);
    plants.cover(roadTest([{ points, width: 2 * CONFIG.grandPrix.halfM }]));
    expect(mesh.thinInstanceCount).toBe(1);
    plants.refill(true);
    expect(mesh.thinInstanceCount).toBe(1);
    plants.cover();
    expect(mesh.thinInstanceCount).toBe(2);
    expect(matrices).toEqual(originals);
  } finally {
    scene.dispose();
    engine.dispose();
  }
});
