import type { DynamicTexture, Mesh, Scene } from "@babylonjs/core";

interface Budget { textureScale?: number; gpuOnly?: boolean; lite?: boolean } // set in scene.metadata from the quality tier

/** Phones: take the shortcuts in CONFIG.lite. */
export const isLite = (scene: Scene): boolean => (scene.metadata as Budget | null)?.lite === true;

/** Send a finished drawing to the GPU and free its canvas, which otherwise keeps a second copy. Phones get it at the tier's textureScale. The texture cannot be drawn on again. */
export function uploadOnce(tex: DynamicTexture, invertY = true): void {
  const canvas = tex.getContext().canvas as HTMLCanvasElement, scale = (tex.getScene()?.metadata as Budget | null)?.textureScale ?? 1;
  if (scale < 1) {
    const small = document.createElement("canvas");
    small.width = canvas.width * scale; small.height = canvas.height * scale;
    small.getContext("2d")!.drawImage(canvas, 0, 0, small.width, small.height);
    tex.scaleTo(small.width, small.height);
    (tex.getContext() as CanvasRenderingContext2D).drawImage(small, 0, 0);
    small.width = small.height = 0; // Safari holds canvas memory until the size is zero
  }
  tex.update(invertY);
  canvas.width = canvas.height = 0;
}

/** On phones, keep only the GPU copy of a mesh that no ray or collision ever tests. */
export function dropCpuCopy(mesh: Mesh): void {
  if ((mesh.getScene().metadata as Budget | null)?.gpuOnly) mesh.geometry?.clearCachedData();
}
