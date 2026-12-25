// Loads the photo scans into two texture arrays: color (height in alpha) and normal xy, roughness (occlusion in alpha).
import { Constants, RawTexture2DArray, Texture, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";

const H = CONFIG.hyper;
const LAYERS = Object.values(H.scans);

export interface SurfaceArrays { color: RawTexture2DArray; normal: RawTexture2DArray }

function arrays(scene: Scene, size: number, color: Uint8Array, normal: Uint8Array): SurfaceArrays {
  const make = (name: string, data: Uint8Array): RawTexture2DArray => {
    const t = new RawTexture2DArray(data, size, size, LAYERS.length, Constants.TEXTUREFORMAT_RGBA, scene, size > 1, false, size > 1 ? Texture.TRILINEAR_SAMPLINGMODE : Texture.NEAREST_SAMPLINGMODE);
    t.name = name;
    t.wrapU = t.wrapV = Texture.WRAP_ADDRESSMODE;
    t.anisotropicFilteringLevel = Math.min(CONFIG.realism.textures.anisotropy, scene.getEngine().getCaps().maxAnisotropy);
    return t;
  };
  return { color: make("scanColor", color), normal: make("scanNormal", normal) };
}

/** Flat grey stand-ins, so the world can draw before the scans arrive. */
export function neutralArrays(scene: Scene): SurfaceArrays {
  const fill = (px: readonly number[]): Uint8Array => Uint8Array.from({ length: LAYERS.length * 4 }, (_, i) => px[i % 4]!);
  return arrays(scene, 1, fill([128, 128, 128, 128]), fill([128, 128, 200, 255]));
}

export async function pixels(url: string, size: number): Promise<Uint8ClampedArray> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const image = await createImageBitmap(await r.blob()), canvas = new OffscreenCanvas(size, size), ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0, size, size);
  image.close();
  return ctx.getImageData(0, 0, size, size).data;
}

export async function loadSurfaceArrays(scene: Scene): Promise<SurfaceArrays> {
  const size = H.scanSize, layer = size * size * 4, color = new Uint8Array(layer * LAYERS.length), normal = new Uint8Array(layer * LAYERS.length);
  await Promise.all(LAYERS.map(async ({ scan }, i) => {
    const [c, n, h] = await Promise.all(["c", "n", "h"].map((k) => pixels(`/assets/surfaces/${scan}_${k}.webp`, size))) as [Uint8ClampedArray, Uint8ClampedArray, Uint8ClampedArray];
    color.set(c, i * layer);
    normal.set(n, i * layer);
    for (let p = 0; p < layer; p += 4) { color[i * layer + p + 3] = h[p + 1]!; normal[i * layer + p + 3] = h[p]!; }
  }));
  return arrays(scene, size, color, normal);
}
