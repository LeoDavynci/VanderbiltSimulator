import { CONFIG } from "../core/config";
import { tileNoise } from "./tileNoise";
import { CHUNK_SIZE, TERRAIN_SPACING } from "../../shared/world";

export const CELLS = CHUNK_SIZE / TERRAIN_SPACING; // 64
export const VERTS = CELLS + 1; // 65

// Bin layout: float32 min, then VERTS*VERTS uint16 in 1 cm steps above min. Row-major, ix east, iz north.
export function decodeChunk(buf: ArrayBuffer): Float32Array {
  const min = new DataView(buf).getFloat32(0, true);
  const u = new Uint16Array(buf.slice(4));
  if (u.length !== VERTS * VERTS) throw new Error(`terrain chunk has ${u.length} vertices, expected ${VERTS * VERTS}`);
  return Float32Array.from(u, (v) => min + v / 100);
}

const key = (cx: number, cz: number): string => `${cx},${cz}`;

// Heights across many chunks, sampled on one global grid so seams match exactly.
export class TerrainHeights {
  constructor(readonly chunks = new Map<string, Float32Array>()) {}

  set(cx: number, cz: number, grid: Float32Array): void { this.chunks.set(key(cx, cz), grid); this.indexed = -1; }

  // Everything that touches the ground samples heights every frame, and building a string key for each one allocated heavily.
  private readonly byNumber = new Map<number, Float32Array>();
  private indexed = -1; // chunks.size when byNumber was filled
  private chunk(cx: number, cz: number): Float32Array | undefined {
    if (this.indexed !== this.chunks.size) {
      this.byNumber.clear();
      for (const [k, grid] of this.chunks) { const [x, z] = k.split(","); this.byNumber.set(Number(x) * 4096 + Number(z), grid); }
      this.indexed = this.chunks.size;
    }
    return this.byNumber.get(cx * 4096 + cz);
  }

  // Global vertex (i, j) = world (i*spacing, j*spacing). Edge vertices are stored in two chunks, either works.
  private vertex(i: number, j: number): number {
    const cx = Math.floor(i / CELLS), cz = Math.floor(j / CELLS);
    const ix = i - cx * CELLS, iz = j - cz * CELLS;
    const own = this.chunk(cx, cz);
    if (own) return own[iz * VERTS + ix] ?? NaN;
    // Fall back to the west/south neighbor, where this vertex is index CELLS.
    const w = ix === 0 ? this.chunk(cx - 1, cz) : undefined;
    if (w) return w[iz * VERTS + CELLS] ?? NaN;
    const s = iz === 0 ? this.chunk(cx, cz - 1) : undefined;
    if (s) return s[CELLS * VERTS + ix] ?? NaN;
    const sw = ix === 0 && iz === 0 ? this.chunk(cx - 1, cz - 1) : undefined;
    return sw?.[CELLS * VERTS + CELLS] ?? NaN;
  }

  /** Rewrites the grid vertices inside a world box with fn(x, z, h). All new values are computed before any is written. */
  adjust(x0: number, z0: number, x1: number, z1: number, fn: (x: number, z: number, h: number) => number): void {
    const writes: [number, number, number][] = [];
    for (let i = Math.ceil(x0 / TERRAIN_SPACING); i <= Math.floor(x1 / TERRAIN_SPACING); i++)
      for (let j = Math.ceil(z0 / TERRAIN_SPACING); j <= Math.floor(z1 / TERRAIN_SPACING); j++) {
        const h = this.vertex(i, j);
        if (Number.isNaN(h)) continue;
        const n = fn(i * TERRAIN_SPACING, j * TERRAIN_SPACING, h);
        if (n !== h) writes.push([i, j, n]);
      }
    for (const [i, j, n] of writes) {
      const cx = Math.floor(i / CELLS), cz = Math.floor(j / CELLS);
      for (const ox of i === cx * CELLS ? [cx, cx - 1] : [cx]) for (const oz of j === cz * CELLS ? [cz, cz - 1] : [cz]) {
        const grid = this.chunks.get(key(ox, oz));
        if (grid) grid[(j - oz * CELLS) * VERTS + (i - ox * CELLS)] = n; // edge vertices live in two chunks, keep both in step
      }
    }
  }

  // Same diagonal and planar interpolation as the rendered terrain mesh.
  meshHeightAt(x: number, z: number): number {
    const gx = x / TERRAIN_SPACING, gz = z / TERRAIN_SPACING;
    const i = Math.floor(gx), j = Math.floor(gz);
    const fx = gx - i, fz = gz - j;
    const h = (dx: number, dz: number) => this.vertex(i + dx, j + dz) || 0;
    if (fx === 0 && fz === 0) return h(0, 0);
    return fx + fz <= 1
      ? h(0, 0) * (1 - fx - fz) + h(1, 0) * fx + h(0, 1) * fz
      : h(1, 1) * (fx + fz - 1) + h(1, 0) * (1 - fz) + h(0, 1) * (1 - fx);
  }

  // Bilinear height in meters above origin ground. NaN where no chunk covers the point.
  heightAt(x: number, z: number): number {
    const gx = x / TERRAIN_SPACING, gz = z / TERRAIN_SPACING;
    const i = Math.floor(gx), j = Math.floor(gz);
    const fx = gx - i, fz = gz - j;
    const h00 = this.vertex(i, j), h10 = this.vertex(i + 1, j), h01 = this.vertex(i, j + 1), h11 = this.vertex(i + 1, j + 1);
    return (h00 * (1 - fx) + h10 * fx) * (1 - fz) + (h01 * (1 - fx) + h11 * fx) * fz;
  }
}

const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** 0 on flat ground, 1 on steep slopes. normalY is the unit surface normal's up component. */
export function slopeTint(normalY: number, grassNy: number, rockNy: number): number {
  return 1 - smooth(rockNy, grassNy, normalY);
}

/** 0 below the threshold, ramping up to max for noise (0..1) near 1. */
export function dirtAmount(noise: number, threshold: number, max: number): number {
  return max * smooth(threshold, 1, noise);
}

/** Vertex color multiplier for the green grass texture. patch is the lawn brightness, tints are target colors so we divide out the grass base. */
export function terrainColor(
  patch: number, normalY: number, dirtNoise: number,
  look: { grassNy: number; rockNy: number; rockColor: readonly number[]; dirtThreshold: number; dirtMax: number; dirtColor: readonly number[] },
  base: readonly number[],
): [number, number, number] {
  const rock = slopeTint(normalY, look.grassNy, look.rockNy);
  const dirt = dirtAmount(dirtNoise, look.dirtThreshold, look.dirtMax) * (1 - rock);
  const out: [number, number, number] = [patch, patch, patch * 0.96];
  for (let i = 0; i < 3; i++) {
    const b = base[i] || 1;
    out[i] = out[i]! * (1 - rock - dirt) + (rock * look.rockColor[i]! + dirt * look.dirtColor[i]!) / b;
  }
  return out;
}

export function lawnDirtNoise(x: number, z: number): number {
  const { dirtScale, dirtOffset } = CONFIG.terrainLook;
  return patchNoise(x * dirtScale + dirtOffset[0], z * dirtScale + dirtOffset[1]);
}

/** Color multipliers over the base lawn texture. Blades use the same tint at their roots. */
export function lawnTint(x: number, z: number, normalY: number, dirtNoise: number): [number, number, number] {
  const scale = CONFIG.ground.patchScale, look = CONFIG.terrainLook, terrain = CONFIG.terrain;
  const patch = 1 + (patchNoise(x * scale, z * scale) - 0.5) * look.patchVariation;
  const tint = terrainColor(patch, normalY, dirtNoise, look, terrain.color);
  const wear = brownAmount(x, z) * terrain.brownMix;
  for (let i = 0; i < tint.length; i++) {
    const worn = terrain.brown[i]! / terrain.color[i]! * patch;
    tint[i] = tint[i]! + (worn - tint[i]!) * wear;
  }
  return tint;
}

/** 0 green .. 1 worn: broad patches that wrap every 240 m. */
function brownAmount(x: number, z: number): number {
  const G = CONFIG.grass, u = ((x / 240) % 1 + 1) % 1, v = ((z / 240) % 1 + 1) % 1;
  const bn = 0.6 * tileNoise(u, v, G.brownScale, G.seed + 5) + 0.4 * tileNoise(u, v, G.brownScale * 4, G.seed + 6);
  return Math.min(1, Math.max(0, (bn - G.brownAt) / G.brownSoft));
}

/** Cheap smooth value noise in 0..1, used for large grass patches. */
function patchNoise(x: number, z: number): number {
  const h = (ix: number, iz: number) => { const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453; return n - Math.floor(n); };
  const fx = x - Math.floor(x), fz = z - Math.floor(z), ix = Math.floor(x), iz = Math.floor(z);
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = h(ix, iz), b = h(ix + 1, iz), c = h(ix, iz + 1), d = h(ix + 1, iz + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
