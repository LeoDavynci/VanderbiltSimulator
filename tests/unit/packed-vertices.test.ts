import { Mesh, NullEngine, Ray, Scene, Vector3, VertexBuffer } from "@babylonjs/core";
import { expect, it } from "vitest";
import { applyPacked, hitNormal } from "../../src/world/packedMesh";
import { packColors, packNormals } from "../../src/world/packedVertices";

it("reads back the same normals and colors from their bytes", () => {
  const engine = new NullEngine();
  try {
    const normals = [0, 1, 0, 0.6, 0, -0.8, -1, 0, 0], colors = [1, 0.5, 0, 1, 0.25, 0.75, 1, 1, 0, 0, 0, 0.5];
    const m = new Mesh("packed", new Scene(engine));
    applyPacked(m, { positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), normals: packNormals(normals), uvs: new Float32Array(6), colors: packColors(colors), indices: new Uint32Array([0, 1, 2]) });
    m.getVerticesData(VertexBuffer.NormalKind)!.forEach((v, i) => expect(v).toBeCloseTo(normals[i]!, 2));
    m.getVerticesData(VertexBuffer.ColorKind)!.forEach((v, i) => expect(v).toBeCloseTo(colors[i]!, 2));
  } finally { engine.dispose(); }
});

it("keeps colors brighter than 1 in floats", () => {
  expect(packColors([1.3, 0, 0, 1])).toEqual(new Float32Array([1.3, 0, 0, 1]));
});

it("gives the facing side of a packed wall a ray hits", () => {
  const engine = new NullEngine();
  try {
    const scene = new Scene(engine), m = new Mesh("wall", scene);
    applyPacked(m, { positions: new Float32Array([-1, 0, 0, 1, 0, 0, 0, 2, 0]), normals: packNormals([0, 0, -1, 0, 0, -1, 0, 0, -1]), indices: new Uint32Array([0, 2, 1]) });
    for (const from of [-3, 3]) {
      const hit = scene.pickWithRay(new Ray(new Vector3(0, 0.5, from), new Vector3(0, 0, -Math.sign(from)), 9), (x) => x === m)!;
      expect(hit.hit).toBe(true);
      expect(hitNormal(hit)!.z).toBeCloseTo(hit.getNormal(true)!.z);
    }
  } finally { engine.dispose(); }
});
