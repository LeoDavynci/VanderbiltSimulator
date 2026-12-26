// Puts the shared interior finishes on the meshes of a building: one painted sheet, lit like the rest of the room.
import { DynamicTexture, type Mesh, type Scene, type StandardMaterial, Texture, VertexBuffer } from "@babylonjs/core";
import { uploadOnce } from "../core/gpuMemory";
import { FINISH_PATTERNS, paintFinishes, patternAt, sheetSize, type FinishSheet } from "./finishSheet";
import { setSurface } from "./hyperMaterial";

export function applyFinishes(scene: Scene, base: StandardMaterial, name: string, sheet: FinishSheet, meshes: readonly Mesh[]): void {
  if (!meshes.length) return;
  const texture = new DynamicTexture(`${name}Finishes`, sheetSize(sheet), scene, true);
  paintFinishes(texture.getContext() as unknown as CanvasRenderingContext2D, sheet);
  texture.wrapU = texture.wrapV = Texture.CLAMP_ADDRESSMODE;
  texture.anisotropicFilteringLevel = (scene.metadata as { maxAnisotropy?: number } | null)?.maxAnisotropy ?? 8;
  uploadOnce(texture);
  const material = base.clone(`${name}Finish`);
  material.diffuseTexture = texture;
  for (const mesh of meshes) {
    mesh.material = material;
    const uvs = mesh.getVerticesData(VertexBuffer.UVKind)!;
    setSurface(mesh, (i) => { const pattern = patternAt(sheet, uvs[i * 2]!, uvs[i * 2 + 1]!); return pattern && FINISH_PATTERNS[pattern].scan; });
  }
  meshes[0]!.onDisposeObservable.addOnce(() => { material.dispose(); texture.dispose(); });
}
