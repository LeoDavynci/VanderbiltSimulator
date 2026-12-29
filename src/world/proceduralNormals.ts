import { type BaseTexture, DynamicTexture } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { isLite, uploadOnce } from "../core/gpuMemory";

const T = CONFIG.realism.textures;

// Canvas rows run downward. The uploaded texture has its V axis flipped.
export function encodeNormals(heights: Float32Array, size: number, rgba: Uint8ClampedArray): void {
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const row = y * size, i = (row + x) * 4;
    const dx = (heights[row + (x + size - 1) % size]! - heights[row + (x + 1) % size]!) * T.relief;
    const dy = (heights[((y + 1) % size) * size + x]! - heights[((y + size - 1) % size) * size + x]!) * T.relief;
    const scale = 127.5 / Math.hypot(dx, dy, 1);
    rgba[i] = 127.5 + dx * scale;
    rgba[i + 1] = 127.5 + dy * scale;
    rgba[i + 2] = 127.5 + scale;
    rgba[i + 3] = 255;
  }
}

const normals = new WeakMap<BaseTexture, DynamicTexture>();
export const normalOf = (texture: BaseTexture): DynamicTexture | null => normals.get(texture) ?? null;

/** Re-key a generated normal map when its diffuse texture is replaced by a block-compressed copy. */
export function moveNormal(from: BaseTexture, to: BaseTexture): void {
  const bump = normals.get(from);
  if (!bump) return;
  normals.set(to, bump);
  normals.delete(from);
}

/** Sample the finished tile before uploadOnce releases its canvas. Shared tiles share relief. */
export function makeNormal(tex: DynamicTexture, level: number, brick = false): void {
  const scene = tex.getScene();
  if (!scene?.metadata?.realistic || scene.metadata.hyper || isLite(scene) || !scene.getEngine().getCaps().standardDerivatives) return;
  const size = T.normalSize, bump = new DynamicTexture(tex.name + "Normal", size, scene, true);
  const ctx = bump.getContext() as CanvasRenderingContext2D;
  ctx.drawImage(tex.getContext().canvas as HTMLCanvasElement, 0, 0, size, size);
  const pixels = ctx.getImageData(0, 0, size, size), data = pixels.data;
  const heights = new Float32Array(size * size);
  for (let i = 0; i < heights.length; i++) {
    const r = data[i * 4]!, g = data[i * 4 + 1]!, b = data[i * 4 + 2]!;
    // Red brick stands proud of pale mortar. Cool panes sit behind the frames.
    heights[i] = brick ? Math.max(0, r - b) / 255 : (r + g + b) / (3 * 255);
  }
  encodeNormals(heights, size, data);
  ctx.putImageData(pixels, 0, 0);
  bump.uScale = tex.uScale;
  bump.vScale = tex.vScale;
  bump.anisotropicFilteringLevel = tex.anisotropicFilteringLevel;
  bump.level = level;
  uploadOnce(bump);
  normals.set(tex, bump);
}
