// A flat, evenly lit panel on a wall: a projected picture, a chalkboard.
import { Color3, Mesh, type Scene, StandardMaterial, VertexData } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { Corners } from "../props/lecture";

export function wallPanel(scene: Scene, name: string, corners: Corners): { mesh: Mesh; mat: StandardMaterial } {
  const data = new VertexData(), [a, b] = corners, u = [b[0] - a[0], b[2] - a[2]], n = Math.hypot(u[0]!, u[1]!);
  data.positions = corners.flat();
  data.normals = Array.from({ length: 4 }, () => [u[1]! / n, 0, -u[0]! / n]).flat();
  data.uvs = [0, 0, 1, 0, 1, 1, 0, 1];
  data.indices = [0, 1, 2, 0, 2, 3];
  const mesh = new Mesh(name, scene), mat = new StandardMaterial(name, scene);
  data.applyToMesh(mesh);
  mat.disableLighting = true; mat.backFaceCulling = false; mat.fogEnabled = false;
  mat.diffuseColor = Color3.Black(); mat.specularColor = Color3.Black();
  mesh.material = mat; mesh.isPickable = false; mesh.layerMask = CONFIG.render.interiorLayerMask;
  mesh.freezeWorldMatrix();
  return { mesh, mat };
}
