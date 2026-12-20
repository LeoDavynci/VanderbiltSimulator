import { Color3, Mesh, StandardMaterial, VertexData, type Scene } from "@babylonjs/core";
import { contactAoStrip } from "./contactAo";

const materials = new WeakMap<Scene, StandardMaterial>();
function material(scene: Scene): StandardMaterial {
  let m = materials.get(scene);
  if (!m) {
    m = new StandardMaterial("contactAo", scene);
    m.disableLighting = true;
    m.emissiveColor = Color3.Black();
    m.specularColor = Color3.Black();
    m.backFaceCulling = false;
    m.zOffset = -2; // wins the depth tie with the ground it lies on
    materials.set(scene, m);
  }
  return m;
}

/** One soft dark band around every building footprint of a chunk, or null when there is nothing to draw. Not cached: it is cheap and always rebuilt with the chunk. */
export function chunkContactAo(scene: Scene, name: string, footprints: readonly (readonly [number, number][])[], heightAt: (x: number, z: number) => number): Mesh | null {
  const positions: number[] = [], colors: number[] = [], indices: number[] = [];
  for (const f of footprints) {
    const s = contactAoStrip(f, heightAt), base = positions.length / 3;
    for (const v of s.positions) positions.push(v);
    for (const c of s.colors) colors.push(c);
    for (const i of s.indices) indices.push(base + i);
  }
  if (!indices.length) return null;
  const mesh = new Mesh(name, scene), data = new VertexData();
  data.positions = positions; data.colors = colors; data.indices = indices;
  data.applyToMesh(mesh);
  mesh.hasVertexAlpha = true;
  mesh.material = material(scene);
  mesh.isPickable = false;
  mesh.checkCollisions = false;
  mesh.alphaIndex = 1;
  return mesh;
}
