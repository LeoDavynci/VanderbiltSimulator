// Babylon.js helper for uploading block-compressed mipmap chains (DXT1/BC1, ETC1, or ETC2 RGB8)
// built by compressedTexels.ts. Uses direct gl.compressedTexImage2D so ETC1 and NPOT mip chains work
// reliably on both WebGL1 and WebGL2, and returns null on any error so callers fall back cleanly.
import { Constants, type DynamicTexture, type Engine, type Scene, Texture } from "@babylonjs/core";
import { InternalTexture, InternalTextureSource } from "@babylonjs/core/Materials/Textures/internalTexture";
import { CONFIG } from "../core/config";
import { isLite, uploadOnce } from "../core/gpuMemory";
import { moveNormal } from "./proceduralNormals";
import { type CompressedFormat, compressRgbaMipmaps, type MipLevel } from "./compressedTexels";

interface Budget { textureScale?: number }

export interface CompressedTarget {
  readonly encoder: CompressedFormat;
  readonly glFormat: number;
}

/** Pick the best opaque block-compressed texture format supported by the engine, or null if none. */
export function detectCompressedTarget(engine: Engine): CompressedTarget | null {
  if (typeof engine.getCaps !== "function") return null;
  const caps = engine.getCaps();
  if (caps.s3tc) return { encoder: "dxt", glFormat: Constants.TEXTUREFORMAT_COMPRESSED_RGB_S3TC_DXT1 };
  // Our ETC1 encoder emits only individual and in-range differential blocks, which are valid ETC2 RGB8.
  if (caps.etc2) return { encoder: "etc", glFormat: Constants.TEXTUREFORMAT_COMPRESSED_RGB8_ETC2 };
  if (caps.etc1) return { encoder: "etc", glFormat: Constants.TEXTUREFORMAT_COMPRESSED_RGB_ETC1_WEBGL };
  return null;
}

/** Pick the encoder format corresponding to the engine's best compressed target. */
export function detectCompressedFormat(engine: Engine): CompressedFormat | null {
  return detectCompressedTarget(engine)?.encoder ?? null;
}

/** Babylon/GL internal format enum corresponding to our encoder format (prefer ETC2 on callers that pass it explicitly). */
export const glFormatFor = (format: CompressedFormat): number =>
  format === "dxt" ? Constants.TEXTUREFORMAT_COMPRESSED_RGB_S3TC_DXT1 : Constants.TEXTUREFORMAT_COMPRESSED_RGB_ETC1_WEBGL;

/** Wrap compressed mipmaps in a minimal KTX1 container (handy for offline caching or debugging). */
export function packKtx1(mips: readonly MipLevel[], format: CompressedFormat, glFormat = glFormatFor(format)): Uint8Array {
  const headerLen = 12 + 13 * 4;
  let bodyLen = 0;
  for (const m of mips) {
    const pad = 3 - ((m.data.byteLength + 3) % 4);
    bodyLen += 4 + m.data.byteLength + pad;
  }
  const out = new Uint8Array(headerLen + bodyLen);
  out.set([0xab, 0x4b, 0x54, 0x58, 0x20, 0x31, 0x31, 0xbb, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  const hdr = new DataView(out.buffer, 12, 13 * 4);
  hdr.setUint32(0, 0x04030201, true); // endianness
  hdr.setUint32(4, 0, true); // glType (compressed)
  hdr.setUint32(8, 1, true); // glTypeSize
  hdr.setUint32(12, 0, true); // glFormat (compressed)
  hdr.setUint32(16, glFormat, true); // glInternalFormat
  hdr.setUint32(20, 0x1907, true); // glBaseInternalFormat (GL_RGB)
  hdr.setUint32(24, mips[0]?.width ?? 0, true);
  hdr.setUint32(28, mips[0]?.height ?? 0, true);
  hdr.setUint32(32, 0, true); // pixelDepth
  hdr.setUint32(36, 0, true); // numberOfArrayElements
  hdr.setUint32(40, 1, true); // numberOfFaces
  hdr.setUint32(44, mips.length, true); // numberOfMipmapLevels
  hdr.setUint32(48, 0, true); // bytesOfKeyValueData

  let offset = headerLen;
  const view = new DataView(out.buffer);
  for (const m of mips) {
    view.setUint32(offset, m.data.byteLength, true);
    offset += 4;
    out.set(m.data, offset);
    offset += m.data.byteLength;
    offset += 3 - ((m.data.byteLength + 3) % 4);
  }
  return out;
}

function glFiltersFor(gl: WebGLRenderingContext | WebGL2RenderingContext, samplingMode: number, hasMips: boolean): { mag: number; min: number } {
  if (samplingMode === Texture.NEAREST_SAMPLINGMODE || samplingMode === Texture.NEAREST_NEAREST) {
    return { mag: gl.NEAREST, min: gl.NEAREST };
  }
  if (samplingMode === Texture.NEAREST_NEAREST_MIPLINEAR || samplingMode === Texture.NEAREST_LINEAR_MIPLINEAR) {
    return { mag: gl.NEAREST, min: hasMips ? gl.NEAREST_MIPMAP_LINEAR : gl.NEAREST };
  }
  if (samplingMode === Texture.LINEAR_LINEAR_MIPNEAREST) {
    return { mag: gl.LINEAR, min: hasMips ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR };
  }
  if (samplingMode === Texture.BILINEAR_SAMPLINGMODE || !hasMips) {
    return { mag: gl.LINEAR, min: gl.LINEAR };
  }
  return { mag: gl.LINEAR, min: gl.LINEAR_MIPMAP_LINEAR };
}

/**
 * Synchronously upload an RGBA buffer as a compressed DXT1/ETC1/ETC2 Babylon Texture with precomputed mipmaps.
 * Returns null if compression is disabled, unsupported, dimensions are invalid, or WebGL reports an error.
 */
export function uploadCompressedRgba(
  scene: Scene,
  name: string,
  rgba: ArrayLike<number>,
  width: number,
  height: number,
  invertY = true,
  samplingMode = Texture.TRILINEAR_SAMPLINGMODE,
): Texture | null {
  if (!CONFIG.textures.compressOpaque) return null;
  if (width < 4 || height < 4 || width % 4 !== 0 || height % 4 !== 0) return null;
  const engine = scene.getEngine() as Engine;
  const target = detectCompressedTarget(engine);
  if (!target) return null;

  const glHost = engine as unknown as {
    _bindTextureDirectly?(target: number, texture: InternalTexture | null, forTextureDataUpdate?: boolean): void;
    _gl?: WebGLRenderingContext | WebGL2RenderingContext;
  };
  const gl = glHost._gl;
  if (!gl || typeof glHost._bindTextureDirectly !== "function") return null;

  const mips = compressRgbaMipmaps(rgba, width, height, target.encoder, invertY);
  if (!mips.length) return null;

  // delayAllocation = true avoids leaking an extra WebGLTexture before assigning _hardwareTexture.
  const internal = new InternalTexture(engine, InternalTextureSource.Raw, true);
  internal.width = width;
  internal.height = height;
  internal.baseWidth = width;
  internal.baseHeight = height;
  internal.generateMipMaps = false;
  internal.useMipMaps = mips.length > 1;
  internal.invertY = false; // rows were already flipped before block compression
  internal.format = target.glFormat;
  internal.type = Constants.TEXTURETYPE_UNSIGNED_BYTE;
  internal.samplingMode = samplingMode;

  let bound = false;
  try {
    internal._hardwareTexture = engine._createHardwareTexture();
    // Clear any stale GL error so we only attribute errors from our upload calls.
    while (gl.getError() !== gl.NO_ERROR) { /* drain */ }

    glHost._bindTextureDirectly(gl.TEXTURE_2D, internal, true);
    bound = true;
    for (let level = 0; level < mips.length; level++) {
      const m = mips[level]!;
      gl.compressedTexImage2D(gl.TEXTURE_2D, level, target.glFormat, m.width, m.height, 0, m.data);
    }
    const maxLevel = mips.length - 1;
    const filters = glFiltersFor(gl, samplingMode, maxLevel > 0);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filters.mag);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filters.min);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    if (typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext) {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, maxLevel);
    }
    const err = gl.getError();
    if (err !== gl.NO_ERROR) {
      internal.dispose();
      return null;
    }

    internal._cachedWrapU = Texture.WRAP_ADDRESSMODE;
    internal._cachedWrapV = Texture.WRAP_ADDRESSMODE;
    internal.isReady = true;
    internal.onLoadedObservable.notifyObservers(internal);
    internal.onLoadedObservable.clear();

    const tex = new Texture(null, scene, {
      noMipmap: maxLevel === 0,
      invertY: false,
      samplingMode,
      internalTexture: internal,
    });
    tex.name = name;
    tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
    return tex;
  } catch {
    internal.dispose();
    return null;
  } finally {
    if (bound) glHost._bindTextureDirectly(gl.TEXTURE_2D, null);
  }
}

/**
 * Attempt to compress a finished DynamicTexture's opaque RGB canvas into DXT1/ETC1/ETC2 (respecting tier `textureScale`).
 * Returns the compressed Texture on success, or null so the caller can fall back to standard uploadOnce().
 */
export function tryCompressDynamicTexture(tex: DynamicTexture, invertY = true): Texture | null {
  if (!CONFIG.textures.compressOpaque) return null;
  const scene = tex.getScene();
  if (!scene) return null;
  const engine = scene.getEngine() as Engine;
  if (!detectCompressedTarget(engine)) return null;

  const srcCanvas = tex.getContext().canvas as HTMLCanvasElement;
  const scale = (scene.metadata as Budget | null)?.textureScale ?? 1;
  const w = Math.max(4, Math.floor((srcCanvas.width * scale) / 4) * 4);
  const h = Math.max(4, Math.floor((srcCanvas.height * scale) / 4) * 4);

  const scratch = document.createElement("canvas");
  scratch.width = w;
  scratch.height = h;
  const ctx = scratch.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(srcCanvas, 0, 0, w, h);
  const pixels = ctx.getImageData(0, 0, w, h).data;
  scratch.width = scratch.height = 0;

  const compressed = uploadCompressedRgba(scene, tex.name, pixels, w, h, invertY);
  if (!compressed) return null;
  compressed.wrapU = tex.wrapU;
  compressed.wrapV = tex.wrapV;
  compressed.uScale = tex.uScale;
  compressed.vScale = tex.vScale;
  compressed.anisotropicFilteringLevel = tex.anisotropicFilteringLevel;
  return compressed;
}

/** Sends a finished opaque drawing to the GPU at an eighth of its size where the graphics chip can read that, and frees its canvas. Use the texture this returns: the drawing may be gone. */
export function uploadOpaque(tex: DynamicTexture): Texture {
  const compressed = tryCompressDynamicTexture(tex);
  if (!compressed) { uploadOnce(tex); return tex; }
  moveNormal(tex, compressed);
  const canvas = tex.getContext().canvas as HTMLCanvasElement;
  canvas.width = canvas.height = 0;
  tex.dispose();
  return compressed;
}

/** The same on phones only. Everywhere else the drawing goes up as it is. */
export function uploadDrawing(tex: DynamicTexture): Texture {
  if (isLite(tex.getScene()!)) return uploadOpaque(tex);
  uploadOnce(tex);
  return tex;
}
