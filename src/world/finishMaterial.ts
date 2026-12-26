// Puts the shared interior finishes on the meshes of a building: one painted sheet, lit like the rest of the room.
import { DynamicTexture, type Mesh, type Scene, StandardMaterial, Texture, VertexBuffer } from "@babylonjs/core";
import { uploadOnce } from "../core/gpuMemory";
import { FINISH_PATTERNS, paintFinishes, patternAt, sheetSize, type FinishSheet } from "./finishSheet";
import { setSurface } from "./hyperMaterial";

/** A fresh material lit like `base`. Not a clone: that fails once the lamp plugin has joined the base, and new materials get the plugins by themselves. */
export function litLike(base: StandardMaterial, name: string): StandardMaterial {
  const material = new StandardMaterial(name, base.getScene());
  material.diffuseColor = base.diffuseColor.clone();
  material.emissiveColor = base.emissiveColor.clone();
  material.specularColor = base.specularColor.clone();
  material.maxSimultaneousLights = base.maxSimultaneousLights;
  material.fogEnabled = base.fogEnabled;
  return material;
}

export function applyFinishes(scene: Scene, base: StandardMaterial, name: string, sheet: FinishSheet, meshes: readonly Mesh[]): void {
  if (!meshes.length) return;
  const texture = new DynamicTexture(`${name}Finishes`, sheetSize(sheet), scene, true);
  paintFinishes(texture.getContext() as unknown as CanvasRenderingContext2D, sheet);
  texture.wrapU = texture.wrapV = Texture.CLAMP_ADDRESSMODE;
  texture.anisotropicFilteringLevel = (scene.metadata as { maxAnisotropy?: number } | null)?.maxAnisotropy ?? 8;
  uploadOnce(texture);
  const material = litLike(base, `${name}Finish`);
  material.diffuseTexture = texture;
  for (const mesh of meshes) {
    mesh.material = material;
    const uvs = mesh.getVerticesData(VertexBuffer.UVKind)!;
    setSurface(mesh, (i, was) => { const pattern = patternAt(sheet, uvs[i * 2]!, uvs[i * 2 + 1]!); return pattern && !(pattern === "trim" && was === "planks") ? FINISH_PATTERNS[pattern].scan : was; });
  }
  meshes[0]!.onDisposeObservable.addOnce(() => { material.dispose(); texture.dispose(); });
}
