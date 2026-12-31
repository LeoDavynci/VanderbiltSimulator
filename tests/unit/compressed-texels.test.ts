import { describe, expect, it } from "vitest";
import { compressBlock, compressRgbaMipmaps, fittedSize, flipRgbaY, isValidMipSide } from "../../src/world/compressedTexels";
import { packKtx1 } from "../../src/world/compressedTextureUpload";

function decodeDxt1Block(block: Uint8Array): number[] {
  const view = new DataView(block.buffer, block.byteOffset, 8);
  const c0 = view.getUint16(0, true);
  const c1 = view.getUint16(2, true);
  const bits = view.getUint32(4, true);
  const unpack = (v: number): [number, number, number] => [
    (((v >> 11) & 31) * 255) / 31,
    (((v >> 5) & 63) * 255) / 63,
    ((v & 31) * 255) / 31,
  ];
  const p0 = unpack(c0);
  const p1 = unpack(c1);
  const palette: readonly (readonly [number, number, number])[] = [
    p0,
    p1,
    [(2 * p0[0] + p1[0]) / 3, (2 * p0[1] + p1[1]) / 3, (2 * p0[2] + p1[2]) / 3],
    [(p0[0] + 2 * p1[0]) / 3, (p0[1] + 2 * p1[1]) / 3, (p0[2] + 2 * p1[2]) / 3],
  ];
  const out: number[] = [];
  for (let i = 0; i < 16; i++) {
    const idx = (bits >>> (i * 2)) & 3;
    const entry = palette[idx]!;
    out.push(entry[0], entry[1], entry[2], 255);
  }
  return out;
}

function makeTestImage(w: number, h: number): Uint8Array {
  const px = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      px[i] = Math.round((x / Math.max(1, w - 1)) * 220);
      px[i + 1] = Math.round((y / Math.max(1, h - 1)) * 180 + 40);
      px[i + 2] = 60 + (((x >> 2) ^ (y >> 2)) & 1) * 80;
      px[i + 3] = 255;
    }
  }
  return px;
}

const ETC_DECODE_TABLE: readonly (readonly [number, number, number, number])[] = [
  [2, 8, -2, -8],
  [5, 17, -5, -17],
  [9, 29, -9, -29],
  [13, 42, -13, -42],
  [18, 60, -18, -60],
  [24, 80, -24, -80],
  [33, 106, -33, -106],
  [47, 183, -47, -183],
];

function decodeEtc1Block(block: Uint8Array): number[] {
  const view = new DataView(block.buffer, block.byteOffset, 8);
  const hi = view.getUint32(0, false);
  const lo = view.getUint32(4, false);
  const diff = (hi & 2) !== 0;
  const flip = (hi & 1) !== 0;
  const cw = [(hi >>> 5) & 7, (hi >>> 2) & 7] as const;
  const base: [[number, number, number], [number, number, number]] = [[0, 0, 0], [0, 0, 0]];
  for (let c = 0; c < 3; c++) {
    const byte = (hi >>> (24 - c * 8)) & 0xff;
    if (diff) {
      const a = byte >>> 3;
      const d = (byte & 7) >= 4 ? (byte & 7) - 8 : (byte & 7);
      const b = a + d;
      base[0][c] = (a << 3) | (a >>> 2);
      base[1][c] = (b << 3) | (b >>> 2);
    } else {
      const a = byte >>> 4;
      const b = byte & 0x0f;
      base[0][c] = a * 17;
      base[1][c] = b * 17;
    }
  }
  const msb = lo >>> 16;
  const lsb = lo & 0xffff;
  const clamp = (v: number): number => Math.max(0, Math.min(255, v));
  const out = new Array<number>(16 * 4);
  for (let i = 0; i < 16; i++) {
    const x = i & 3;
    const y = i >>> 2;
    const sub = flip ? (y >= 2 ? 1 : 0) : (x >= 2 ? 1 : 0);
    const bitPos = x * 4 + y;
    const idx = ((msb >>> bitPos) & 1) * 2 + ((lsb >>> bitPos) & 1);
    const mod = ETC_DECODE_TABLE[cw[sub]!]![idx]!;
    out[i * 4] = clamp(base[sub]![0] + mod);
    out[i * 4 + 1] = clamp(base[sub]![1] + mod);
    out[i * 4 + 2] = clamp(base[sub]![2] + mod);
    out[i * 4 + 3] = 255;
  }
  return out;
}

describe("compressedTexels", () => {
  it("fits dimensions and checks valid mip sizes", () => {
    expect(fittedSize([128, 64], 500, 300)).toEqual([128, 64]);
    expect(fittedSize({ step: 4, half: 1 }, 103, 66)).toEqual([50, 32]);
    expect(isValidMipSide(64)).toBe(true);
    expect(isValidMipSide(2)).toBe(true);
    expect(isValidMipSide(1)).toBe(true);
    expect(isValidMipSide(6)).toBe(false);
  });

  it("encodes DXT1 blocks accurately (8 bytes per 4x4 block)", () => {
    const solid = new Uint8Array(16 * 4);
    for (let i = 0; i < 16; i++) solid.set([180, 96, 48, 255], i * 4);
    const block = compressBlock(solid, "dxt");
    expect(block.byteLength).toBe(8);
    const decoded = decodeDxt1Block(block);
    for (let i = 0; i < 16; i++) {
      expect(Math.abs(decoded[i * 4]! - 180)).toBeLessThan(12);
      expect(Math.abs(decoded[i * 4 + 1]! - 96)).toBeLessThan(12);
      expect(Math.abs(decoded[i * 4 + 2]! - 48)).toBeLessThan(12);
    }

    // Smooth 0..240 gradient: optimal 4-level DXT1 quantization has half-step ~40 max error, low RMSE.
    const grad = new Uint8Array(16 * 4);
    for (let i = 0; i < 16; i++) grad.set([i * 16, 40 + i * 10, 220 - i * 12, 255], i * 4);
    const dGrad = decodeDxt1Block(compressBlock(grad, "dxt"));
    let maxErr = 0;
    let sqErr = 0;
    for (let i = 0; i < 16; i++) {
      for (let c = 0; c < 3; c++) {
        const diff = Math.abs(dGrad[i * 4 + c]! - grad[i * 4 + c]!);
        maxErr = Math.max(maxErr, diff);
        sqErr += diff * diff;
      }
    }
    const rmse = Math.sqrt(sqErr / 48);
    expect(maxErr).toBeLessThan(42);
    expect(rmse).toBeLessThan(20);
  });

  it("encodes ETC1 blocks accurately (8 bytes, valid header and decoded colors)", () => {
    const solid = new Uint8Array(16 * 4);
    for (let i = 0; i < 16; i++) solid.set([120, 175, 80, 255], i * 4);
    const solidDecoded = decodeEtc1Block(compressBlock(solid, "etc"));
    for (let i = 0; i < 16; i++) {
      expect(Math.abs(solidDecoded[i * 4]! - 120)).toBeLessThan(8);
      expect(Math.abs(solidDecoded[i * 4 + 1]! - 175)).toBeLessThan(8);
      expect(Math.abs(solidDecoded[i * 4 + 2]! - 80)).toBeLessThan(8);
    }

    // 1D luminance gradient tests flip/table/LSB/MSB encoding tightly.
    const lumGrad = new Uint8Array(16 * 4);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const i = (y * 4 + x) * 4;
        const delta = x * 18 + y * 8;
        lumGrad.set([70 + delta, 110 + delta, 150 + delta, 255], i);
      }
    }
    const lumDecoded = decodeEtc1Block(compressBlock(lumGrad, "etc"));
    let lumSqErr = 0;
    for (let i = 0; i < 16; i++) {
      for (let c = 0; c < 3; c++) {
        const diff = lumDecoded[i * 4 + c]! - lumGrad[i * 4 + c]!;
        lumSqErr += diff * diff;
      }
    }
    expect(Math.sqrt(lumSqErr / 48)).toBeLessThan(12);

    // Individual mode (two distinct hues beyond diff range [-4, 3])
    const split = new Uint8Array(16 * 4);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const i = (y * 4 + x) * 4;
        if (x < 2) split.set([220, 40, 40, 255], i);
        else split.set([40, 60, 220, 255], i);
      }
    }
    const splitDecoded = decodeEtc1Block(compressBlock(split, "etc"));
    let splitSqErr = 0;
    for (let i = 0; i < 16; i++) {
      for (let c = 0; c < 3; c++) {
        const diff = splitDecoded[i * 4 + c]! - split[i * 4 + c]!;
        splitSqErr += diff * diff;
      }
    }
    expect(Math.sqrt(splitSqErr / 48)).toBeLessThan(12);
  });

  it("builds a full 8x smaller mipmap chain for DXT1 and ETC1", () => {
    const w = 32, h = 32;
    const img = makeTestImage(w, h);
    for (const fmt of ["dxt", "etc"] as const) {
      const mips = compressRgbaMipmaps(img, w, h, fmt, true);
      expect(mips.map((m) => m.width)).toEqual([32, 16, 8, 4, 2, 1]);
      expect(mips[0]!.data.byteLength).toBe((w * h) / 2); // 4 bpp vs 32 bpp RGBA = 8x smaller
    }
  });

  it("flips rows vertically for invertY uploads", () => {
    const img = new Uint8Array([
      10, 20, 30, 255,  40, 50, 60, 255,
      70, 80, 90, 255,  100, 110, 120, 255,
    ]);
    const flipped = flipRgbaY(img, 2, 2);
    expect(Array.from(flipped.subarray(0, 4))).toEqual([70, 80, 90, 255]);
    expect(Array.from(flipped.subarray(8, 12))).toEqual([10, 20, 30, 255]);
  });

  it("packs mipmaps into a valid KTX1 binary header", () => {
    const mips = compressRgbaMipmaps(makeTestImage(16, 16), 16, 16, "dxt", false);
    const ktx = packKtx1(mips, "dxt");
    expect(Array.from(ktx.subarray(0, 12))).toEqual([0xab, 0x4b, 0x54, 0x58, 0x20, 0x31, 0x31, 0xbb, 0x0d, 0x0a, 0x1a, 0x0a]);
    const view = new DataView(ktx.buffer, 12, 52);
    expect(view.getUint32(16, true)).toBe(0x83f0); // COMPRESSED_RGB_S3TC_DXT1
    expect(view.getUint32(24, true)).toBe(16);
    expect(view.getUint32(28, true)).toBe(16);
    expect(view.getUint32(44, true)).toBe(mips.length);
  });
});
