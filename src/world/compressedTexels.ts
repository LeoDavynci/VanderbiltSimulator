// Block texture compressor (DXT1/BC1 for desktop, ETC1 for mobile) with mipmap generation.
// Adapted from flyaroundbkk's js/texels.js (MIT). Pure functions with no DOM/Babylon dependency so workers and tests can use them.
import { CONFIG } from "../core/config";

export type CompressedFormat = "dxt" | "etc";

export interface MipLevel {
  data: Uint8Array;
  width: number;
  height: number;
}

export type FittedSize = readonly [number, number] | { readonly step: number; readonly half: number };

const ETC_TABLE: readonly (readonly [number, number])[] = [
  [2, 8],
  [5, 17],
  [9, 29],
  [13, 42],
  [18, 60],
  [24, 80],
  [33, 106],
  [47, 183],
];

// Reusable scratch buffers for 4x4 block encoding.
const P = new Float32Array(48);
const T = new Float32Array(16);
const HALF = new Float32Array(6);
const ETC_CANDIDATES = [new Float32Array(6), new Float32Array(6)] as const;
const ETC_Q5 = new Int32Array(6);
const ETC_Q = new Int32Array(6);
const ETC_BASE = new Float32Array(6);

const clampByte = (x: number): number => (x < 0 ? 0 : x > 255 ? 255 : x);
const to565 = (r: number, g: number, b: number): number =>
  (Math.round((r * 31) / 255) << 11) | (Math.round((g * 63) / 255) << 5) | Math.round((b * 31) / 255);
const swap32 = (v: number): number =>
  (v >>> 24) | ((v >>> 8) & 0xff00) | ((v << 8) & 0xff0000) | (v << 24) | 0;

/** Target dimensions rounded down to a multiple of `step` and optionally halved `half` times. */
export function fittedSize(size: FittedSize, width: number, height: number): [number, number] {
  if (Array.isArray(size)) return [size[0], size[1]];
  const spec = size as { readonly step: number; readonly half: number };
  return [
    (Math.max(1, Math.floor(width / spec.step)) * spec.step) >> spec.half,
    (Math.max(1, Math.floor(height / spec.step)) * spec.step) >> spec.half,
  ];
}

/** True if a dimension is valid for a compressed mipmap level (1, 2, or multiple of 4). */
export const isValidMipSide = (n: number): boolean => n === 1 || n === 2 || n % 4 === 0;

/** Encode the 16 RGB pixels currently in scratch buffer `P` as one 8-byte DXT1/BC1 block (little-endian). */
function encodeDxtBlock(out: Uint32Array, offset: number): void {
  let mr = 0, mg = 0, mb = 0;
  for (let i = 0; i < 48; i += 3) {
    mr += P[i]!;
    mg += P[i + 1]!;
    mb += P[i + 2]!;
  }
  mr /= 16;
  mg /= 16;
  mb /= 16;

  // Covariance matrix + 2 rounds of power iteration to find the principal color axis.
  let rr = 0, rg = 0, rb = 0, gg = 0, gb = 0, bb = 0;
  for (let i = 0; i < 48; i += 3) {
    const r = P[i]! - mr;
    const g = P[i + 1]! - mg;
    const b = P[i + 2]! - mb;
    rr += r * r; rg += r * g; rb += r * b;
    gg += g * g; gb += g * b; bb += b * b;
  }
  let x = rr + rg + rb;
  let y = rg + gg + gb;
  let z = rb + gb + bb;
  for (let k = 0; k < 2; k++) {
    const a = rr * x + rg * y + rb * z;
    const b = rg * x + gg * y + gb * z;
    const c = rb * x + gb * y + bb * z;
    const m = Math.max(Math.abs(a), Math.abs(b), Math.abs(c)) || 1;
    x = a / m; y = b / m; z = c / m;
  }
  const len = Math.hypot(x, y, z);
  if (len < 1e-6) {
    x = y = z = 0.577;
  } else {
    x /= len; y /= len; z /= len;
  }

  let lo = 1e9, hi = -1e9;
  for (let i = 0, k = 0; i < 16; i++, k += 3) {
    const t = (P[k]! - mr) * x + (P[k + 1]! - mg) * y + (P[k + 2]! - mb) * z;
    T[i] = t;
    if (t < lo) lo = t;
    if (t > hi) hi = t;
  }

  // Pull endpoints slightly inward, then do one least-squares refinement pass.
  const trim = (hi - lo) / CONFIG.textures.dxtEndTrim;
  lo += trim;
  hi -= trim;

  let c0 = 0, c1 = 0, bits = 0;
  for (let round = 0; round < 2; round++) {
    c0 = to565(clampByte(mr + x * hi), clampByte(mg + y * hi), clampByte(mb + z * hi));
    c1 = to565(clampByte(mr + x * lo), clampByte(mg + y * lo), clampByte(mb + z * lo));
    const scale = hi - lo > 1e-3 ? 3 / (hi - lo) : 0;
    bits = 0;
    let aa = 0, ab = 0, b2 = 0, at = 0, bt = 0;
    for (let i = 0; i < 16; i++) {
      let q = Math.round((hi - T[i]!) * scale);
      q = q < 0 ? 0 : q > 3 ? 3 : q;
      bits |= (q === 0 ? 0 : q === 3 ? 1 : q + 1) << (i * 2);
      const w = 1 - q / 3;
      const u = q / 3;
      aa += w * w; ab += w * u; b2 += u * u;
      at += w * T[i]!; bt += u * T[i]!;
    }
    if (round === 1) break;
    const det = aa * b2 - ab * ab;
    if (Math.abs(det) < 1e-3) break;
    hi = (at * b2 - bt * ab) / det;
    lo = (bt * aa - at * ab) / det;
  }

  if (c0 < c1) {
    const tmp = c0;
    c0 = c1;
    c1 = tmp;
    bits ^= 0x55555555;
  } else if (c0 === c1) {
    bits = 0;
  }
  out[offset] = c0 | (c1 << 16);
  out[offset + 1] = bits;
}

/** Encode the 16 RGB pixels currently in scratch buffer `P` as one 8-byte ETC1 block (big-endian bytes). */
function encodeEtcBlock(out: Uint32Array, offset: number): void {
  const mean = (flip: number, h: number, c: number): number => {
    let s = 0;
    for (let i = 0; i < 16; i++) {
      if ((flip ? i >> 3 : (i & 3) >> 1) === h) s += P[i * 3 + c]!;
    }
    return s / 8;
  };

  let best = 1e18;
  let flip = 0;
  for (let f = 0; f < 2; f++) {
    const cand = ETC_CANDIDATES[f]!;
    for (let h = 0; h < 2; h++) {
      for (let c = 0; c < 3; c++) cand[h * 3 + c] = mean(f, h, c);
    }
    let err = 0;
    for (let i = 0; i < 16; i++) {
      const h = (f ? i >> 3 : (i & 3) >> 1) * 3;
      const r = P[i * 3]! - cand[h]!;
      const g = P[i * 3 + 1]! - cand[h + 1]!;
      const b = P[i * 3 + 2]! - cand[h + 2]!;
      const l = (r + g + b) / 3;
      err += (r - l) ** 2 + (g - l) ** 2 + (b - l) ** 2;
    }
    if (err < best) {
      best = err;
      flip = f;
    }
  }

  HALF.set(ETC_CANDIDATES[flip]!);
  for (let i = 0; i < 6; i++) ETC_Q5[i] = Math.round((HALF[i]! * 31) / 255);
  let diff = true;
  for (let c = 0; c < 3; c++) {
    const d = ETC_Q5[c + 3]! - ETC_Q5[c]!;
    if (d < -4 || d > 3) { diff = false; break; }
  }
  for (let i = 0; i < 6; i++) {
    if (diff) {
      const v = ETC_Q5[i]!;
      ETC_Q[i] = v;
      ETC_BASE[i] = (v << 3) | (v >> 2);
    } else {
      const v = Math.round((HALF[i]! * 15) / 255);
      ETC_Q[i] = v;
      ETC_BASE[i] = v * 17;
    }
  }

  let hi = 0, lsb = 0, msb = 0;
  if (diff) {
    for (let c = 0; c < 3; c++) hi |= ((ETC_Q[c]! << 3) | ((ETC_Q[c + 3]! - ETC_Q[c]!) & 7)) << (24 - c * 8);
  } else {
    for (let c = 0; c < 3; c++) hi |= ((ETC_Q[c]! << 4) | ETC_Q[c + 3]!) << (24 - c * 8);
  }

  const threshold = CONFIG.textures.etcThreshold;
  for (let h = 0; h < 2; h++) {
    let wide = 0;
    for (let i = 0; i < 16; i++) {
      if ((flip ? i >> 3 : (i & 3) >> 1) === h) {
        const d = (
          P[i * 3]! - ETC_BASE[h * 3]! +
          P[i * 3 + 1]! - ETC_BASE[h * 3 + 1]! +
          P[i * 3 + 2]! - ETC_BASE[h * 3 + 2]!
        ) / 3;
        T[i] = d;
        const ad = Math.abs(d);
        if (ad > wide) wide = ad;
      }
    }
    let k = 0;
    while (k < 7 && ETC_TABLE[k]![1] < wide * threshold) k++;
    hi |= k << (h ? 2 : 5);
    const [a, b] = ETC_TABLE[k]!;
    for (let i = 0; i < 16; i++) {
      if ((flip ? i >> 3 : (i & 3) >> 1) === h) {
        const bitPos = (i & 3) * 4 + (i >> 2); // column-major order
        if (Math.abs(T[i]!) > (a + b) / 2) lsb |= 1 << bitPos;
        if (T[i]! < 0) msb |= 1 << bitPos;
      }
    }
  }
  hi |= (diff ? 2 : 0) | flip;
  out[offset] = swap32(hi);
  out[offset + 1] = swap32((msb << 16) | (lsb & 0xffff));
}

function blockCount(w: number, h: number): number {
  return Math.ceil(w / 4) * Math.ceil(h / 4);
}

/** Compress one strip of RGBA pixels (rows `0..h-1`) into 4x4 blocks starting at block index `firstBlock`. */
function packRgbaStrip(
  px: ArrayLike<number>,
  w: number,
  h: number,
  format: CompressedFormat,
  out: Uint32Array,
  firstBlock: number,
): void {
  const encode = format === "etc" ? encodeEtcBlock : encodeDxtBlock;
  let o = firstBlock * 2;
  for (let y = 0; y < h; y += 4) {
    for (let x = 0; x < w; x += 4) {
      for (let j = 0, k = 0; j < 4; j++) {
        const yy = Math.min(y + j, h - 1) * w;
        for (let i = 0; i < 4; i++, k += 3) {
          const p = (yy + Math.min(x + i, w - 1)) * 4;
          P[k] = px[p]!;
          P[k + 1] = px[p + 1]!;
          P[k + 2] = px[p + 2]!;
        }
      }
      encode(out, o);
      o += 2;
    }
  }
}

/** Downsample an RGBA buffer by 2x using a box filter into `dst` starting at row `dstFirstRow`. */
export function halveRgba(px: ArrayLike<number>, w: number, h: number, dst: Uint8Array, dstFirstRow = 0): void {
  const outW = Math.max(1, w >> 1);
  const outH = Math.max(1, h >> 1);
  const dx = w > 1 ? 4 : 0;
  const dy = h > 1 ? w * 4 : 0;
  let o = dstFirstRow * outW * 4;
  for (let y = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++, o += 4) {
      const p = (y * 2 * w + x * 2) * 4;
      for (let c = 0; c < 3; c++) {
        dst[o + c] = (px[p + c]! + px[p + dx + c]! + px[p + dy + c]! + px[p + dx + dy + c]! + 2) >> 2;
      }
      dst[o + 3] = 255;
    }
  }
}

/** Flip an RGBA image vertically in a new buffer (WebGL compressedTexImage2D ignores UNPACK_FLIP_Y_WEBGL). */
export function flipRgbaY(px: ArrayLike<number>, width: number, height: number): Uint8Array {
  const rowBytes = width * 4;
  const out = new Uint8Array(rowBytes * height);
  if (px instanceof Uint8Array || px instanceof Uint8ClampedArray) {
    for (let y = 0; y < height; y++) {
      const srcStart = (height - 1 - y) * rowBytes;
      out.set(px.subarray(srcStart, srcStart + rowBytes), y * rowBytes);
    }
    return out;
  }
  for (let y = 0; y < height; y++) {
    const srcStart = (height - 1 - y) * rowBytes;
    const dstStart = y * rowBytes;
    for (let i = 0; i < rowBytes; i++) out[dstStart + i] = px[srcStart + i]!;
  }
  return out;
}

/**
 * Compress an opaque RGBA buffer into a full DXT1 or ETC1 mipmap chain (largest first).
 * Pure function safe for Node, Vitest, Web Workers, and browsers.
 */
export function compressRgbaMipmaps(
  rgba: ArrayLike<number>,
  width: number,
  height: number,
  format: CompressedFormat,
  invertY = false,
): MipLevel[] {
  if (width <= 0 || height <= 0) return [];
  const src = invertY ? flipRgbaY(rgba, width, height) : rgba;
  const out: MipLevel[] = [];

  const topBlocks = blockCount(width, height);
  const top = new Uint32Array(topBlocks * 2);
  packRgbaStrip(src, width, height, format, top, 0);
  out.push({ data: new Uint8Array(top.buffer), width, height });

  let prev: ArrayLike<number> = src;
  let pw = width;
  let ph = height;
  let w = Math.max(1, width >> 1);
  let h = Math.max(1, height >> 1);

  while ((pw > 1 || ph > 1) && isValidMipSide(w) && isValidMipSide(h)) {
    const next = new Uint8Array(w * h * 4);
    halveRgba(prev, pw, ph, next, 0);
    const buf = new Uint32Array(blockCount(w, h) * 2);
    packRgbaStrip(next, w, h, format, buf, 0);
    out.push({ data: new Uint8Array(buf.buffer), width: w, height: h });
    if (w === 1 && h === 1) break;
    prev = next;
    pw = w;
    ph = h;
    w = Math.max(1, w >> 1);
    h = Math.max(1, h >> 1);
  }
  return out;
}

/** Encode a single 4x4 RGBA block into 8 bytes (utility for targeted tests and streaming strips). */
export function compressBlock(rgba16: ArrayLike<number>, format: CompressedFormat): Uint8Array {
  const out = new Uint32Array(2);
  packRgbaStrip(rgba16, 4, 4, format, out, 0);
  return new Uint8Array(out.buffer);
}
