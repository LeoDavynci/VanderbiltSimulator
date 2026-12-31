import { Mesh, VertexBuffer } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { isLite } from "../core/gpuMemory";
import { coarseMesh, type VertexPart } from "./meshCoarse";
import { applyPacked } from "./packedMesh";
import { packColors, packNormals } from "./packedVertices";

/** On phones, give a finished mesh that stands alone the lighter versions that buildings and pavement get (CONFIG.lite.cut). Call it before dropCpuCopy. Nobody else changes. */
export function lightenFar(mesh: Mesh): void {
  const scene = mesh.getScene(), [positions, normals, colors, uvs] = [VertexBuffer.PositionKind, VertexBuffer.NormalKind, VertexBuffer.ColorKind, VertexBuffer.UVKind].map((kind) => mesh.getVerticesData(kind));
  if (!isLite(scene) || !positions || !normals) return;
  const parts: VertexPart[] = [[new Float32Array(positions), 3], [new Float32Array(normals), 3]];
  if (colors) parts.push([new Float32Array(colors), 4]);
  if (uvs) parts.push([new Float32Array(uvs), 2]);
  for (const [level, { fromM, sizeM }] of CONFIG.lite.cut.levels.entries()) {
    const light = coarseMesh(parts, mesh.getIndices(), sizeM);
    if (!light) continue;
    const far = new Mesh(`${mesh.name}_far${level}`, scene), data = light.parts.map(([d]) => d as Float32Array);
    applyPacked(far, { positions: data[0]!, normals: packNormals(data[1]!), colors: colors ? packColors(data[2]!) : undefined, uvs: uvs ? data[data.length - 1]! : undefined, indices: new Uint32Array(light.index) });
    far.geometry!.clearCachedData();
    far.material = mesh.material;
    far.isPickable = false;
    far.parent = mesh; // where the mesh goes, it goes
    mesh.addLODLevel(mesh.getBoundingInfo().boundingSphere.radiusWorld + fromM, far);
  }
  mesh.addLODLevel(mesh.getBoundingInfo().boundingSphere.radiusWorld + CONFIG.fog.end, null); // the fog has it by then
}
