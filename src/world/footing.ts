// Where people can stand among the real building meshes: walls, railings, planters, raised patios and slabs, as the same triangles that stop the player.
// Pure: no engine imports, so it is unit tested. Units are meters, +y up. Tiles are filled a slice at a time, nearest first, and asking is a few bit tests.
import { CONFIG } from "../core/config";

const F = CONFIG.crowd.footing, N = Math.round(F.tile / F.cell), WORDS = 3, LEVELS = WORDS * 32; // LEVELS of F.voxel meters from the tile's own base height
const tileKey = (tx: number, tz: number): number => (tx + 5000) * 10007 + tz + 5000;

const AROUND = Array.from({ length: 8 }, (_, k) => [Math.sin((k * Math.PI) / 4) * F.wideM, Math.cos((k * Math.PI) / 4) * F.wideM] as const);

/** One mesh's solid cells in a tile: a bit per height step, and the exact heights of level tops at each cell's middle. */
interface Tile { base: number; bits: Uint32Array; tops: Map<number, number[]>; mixed?: true } // mixed: of several meshes, and nobody else's
interface Layer { pos: ArrayLike<number>; idx: ArrayLike<number>; at: { x: number; y: number; z: number }; binned: boolean; tris: Map<number, number[]>; tiles: Map<number, Tile> }

/** Keeps the part of polygon p (x, y, z triples, n points) on one side of the plane axis = at. Returns the new point count, in out. */
function clip(p: Float64Array, n: number, out: Float64Array, axis: 0 | 2, at: number, sign: 1 | -1): number {
  let m = 0;
  for (let i = 0; i < n; i++) {
    const a = i * 3, b = ((i + 1) % n) * 3, da = (p[a + axis]! - at) * sign, db = (p[b + axis]! - at) * sign;
    if (da >= 0) { out[m * 3] = p[a]!; out[m * 3 + 1] = p[a + 1]!; out[m * 3 + 2] = p[a + 2]!; m++; }
    if ((da > 0 && db < 0) || (da < 0 && db > 0)) { const u = da / (da - db); for (let k = 0; k < 3; k++) out[m * 3 + k] = p[a + k]! + (p[b + k]! - p[a + k]!) * u; m++; }
  }
  return m;
}
const A = new Float64Array(30), B = new Float64Array(30), C = new Float64Array(30), D = new Float64Array(30);

export class Footing {
  private layers = new Map<unknown, Layer>();
  private all = new Map<number, Tile>(); // every mesh's tiles laid over each other, which is what gets asked
  private work: Generator<void> | null = null;
  private idle = 0;
  /** Tiles still to fill near the player, at the last look. */
  pending = 0;
  /** Goes up each time everything near is known again after a change. */
  version = 0;
  private fresh = false;

  constructor(private heightAt: (x: number, z: number) => number) {}

  /** A solid mesh came in: its corner positions, triangle indices and where it stands. */
  add(id: unknown, pos: ArrayLike<number>, idx: ArrayLike<number>, at = { x: 0, y: 0, z: 0 }): void {
    this.layers.set(id, { pos, idx, at, binned: false, tris: new Map(), tiles: new Map() }); this.idle = 0;
  }
  has(id: unknown): boolean { return this.layers.has(id); }
  /** Drops every mesh that is not in the world any more. */
  keep(there: (id: unknown) => boolean): void {
    for (const [id, gone] of this.layers) {
      if (there(id)) continue;
      this.layers.delete(id);
      for (const key of gone.tiles.keys()) { this.all.delete(key); for (const l of this.layers.values()) { const t = l.tiles.get(key); if (t) this.merge(key, t); } }
    }
  }
  private merge(key: number, t: Tile): void {
    let to = this.all.get(key);
    if (!to) { this.all.set(key, t); return; } // most tiles have one mesh in them, and 50 KB is a lot to keep twice
    if (!to.mixed) this.all.set(key, (to = { base: to.base, bits: to.bits.slice(), tops: new Map(to.tops), mixed: true }));
    for (let i = 0; i < t.bits.length; i++) to.bits[i]! |= t.bits[i]!;
    for (const [cell, ys] of t.tops) to.tops.set(cell, [...(to.tops.get(cell) ?? []), ...ys]);
  }

  /** Fills tiles around (x, z) for about ms milliseconds. */
  fill(x: number, z: number, dt: number, ms: number): void {
    if (!this.work && (this.idle -= dt) > 0) return;
    const end = performance.now() + ms;
    do {
      this.work ??= this.next(x, z);
      if (!this.work) { this.idle = 0.5; if (this.fresh) { this.fresh = false; this.version++; } return; }
      this.fresh = true;
      if (this.work.next().done) this.work = null;
    } while (performance.now() < end);
  }

  private next(x: number, z: number): Generator<void> | null {
    let best: { layer: Layer; key: number; tx: number; tz: number } | null = null, near = Infinity;
    this.pending = 0;
    for (const layer of this.layers.values()) {
      if (!layer.binned) return this.bin(layer);
      const r = Math.ceil(F.reach / F.tile), cx = Math.floor(x / F.tile), cz = Math.floor(z / F.tile);
      for (let tx = cx - r; tx <= cx + r; tx++) for (let tz = cz - r; tz <= cz + r; tz++) {
        const key = tileKey(tx, tz), d = Math.hypot((tx + 0.5) * F.tile - x, (tz + 0.5) * F.tile - z);
        if (d > F.reach || layer.tiles.has(key) || !layer.tris.has(key)) continue;
        this.pending++;
        if (d < near) { near = d; best = { layer, key, tx, tz }; }
      }
    }
    return best && this.raster(best.layer, best.key, best.tx, best.tz);
  }

  /** Sorts a mesh's triangles by the tiles they touch. */
  private *bin(l: Layer): Generator<void> {
    const { pos, idx, at } = l;
    for (let i = 0; i + 2 < idx.length; i += 3) {
      const a = idx[i]! * 3, b = idx[i + 1]! * 3, c = idx[i + 2]! * 3;
      const x0 = Math.floor((Math.min(pos[a]!, pos[b]!, pos[c]!) + at.x) / F.tile), x1 = Math.floor((Math.max(pos[a]!, pos[b]!, pos[c]!) + at.x) / F.tile);
      const z0 = Math.floor((Math.min(pos[a + 2]!, pos[b + 2]!, pos[c + 2]!) + at.z) / F.tile), z1 = Math.floor((Math.max(pos[a + 2]!, pos[b + 2]!, pos[c + 2]!) + at.z) / F.tile);
      for (let tx = x0; tx <= x1; tx++) for (let tz = z0; tz <= z1; tz++) { const k = tileKey(tx, tz), list = l.tris.get(k); if (list) list.push(i); else l.tris.set(k, [i]); }
      if (i % 1536 === 0) yield;
    }
    l.binned = true;
  }

  private *raster(l: Layer, key: number, tx: number, tz: number): Generator<void> {
    const { pos, idx, at } = l, X = tx * F.tile, Z = tz * F.tile, base = this.heightAt(X + F.tile / 2, Z + F.tile / 2) - F.below, top = base + LEVELS * F.voxel;
    const tile: Tile = { base, bits: new Uint32Array(N * N * WORDS), tops: new Map() };
    let n = 0;
    for (const i of l.tris.get(key)!) {
      if (++n % 64 === 0) yield;
      for (let k = 0; k < 3; k++) { const v = idx[i + k]! * 3; A[k * 3] = pos[v]! + at.x - X; A[k * 3 + 1] = pos[v + 1]! + at.y; A[k * 3 + 2] = pos[v + 2]! + at.z - Z; }
      if (Math.max(A[1]!, A[4]!, A[7]!) < base || Math.min(A[1]!, A[4]!, A[7]!) > top) continue;
      const ux = A[3]! - A[0]!, uy = A[4]! - A[1]!, uz = A[5]! - A[2]!, vx = A[6]! - A[0]!, vy = A[7]! - A[1]!, vz = A[8]! - A[2]!;
      const area = ux * vz - vx * uz, level = Math.abs(area) > F.level * Math.hypot(uy * vz - uz * vy, area, ux * vy - uy * vx); // either winding: a slab's top is told from its underside by the room over it
      const i0 = Math.max(0, Math.floor(Math.min(A[0]!, A[3]!, A[6]!) / F.cell)), i1 = Math.min(N - 1, Math.floor(Math.max(A[0]!, A[3]!, A[6]!) / F.cell));
      for (let ix = i0; ix <= i1; ix++) {
        const strip = clip(B, clip(A, 3, B, 0, ix * F.cell, 1), C, 0, (ix + 1) * F.cell, -1);
        if (!strip) continue;
        let lo = Infinity, hi = -Infinity;
        for (let k = 0; k < strip; k++) { lo = Math.min(lo, C[k * 3 + 2]!); hi = Math.max(hi, C[k * 3 + 2]!); }
        for (let iz = Math.max(0, Math.floor(lo / F.cell)); iz <= Math.min(N - 1, Math.floor(hi / F.cell)); iz++) {
          const m = clip(D, clip(C, strip, D, 2, iz * F.cell, 1), B, 2, (iz + 1) * F.cell, -1);
          if (!m) continue;
          let y0 = Infinity, y1 = -Infinity;
          for (let k = 0; k < m; k++) { y0 = Math.min(y0, B[k * 3 + 1]!); y1 = Math.max(y1, B[k * 3 + 1]!); }
          const cell = ix * N + iz, a = Math.max(0, Math.floor((y0 - base) / F.voxel)), b = Math.min(LEVELS - 1, Math.floor((y1 - base) / F.voxel));
          for (let v = a; v <= b; v++) tile.bits[cell * WORDS + (v >> 5)]! |= 1 << (v & 31);
          if (!level) continue;
          const px = (ix + 0.5) * F.cell - A[0]!, pz = (iz + 0.5) * F.cell - A[2]!, s = (px * vz - vx * pz) / area, q = (ux * pz - px * uz) / area;
          if (s < -1e-6 || q < -1e-6 || s + q > 1 + 1e-6) continue;
          const y = A[1]! + s * uy + q * vy, list = tile.tops.get(cell);
          if (!list) tile.tops.set(cell, [y]); else if (!list.some((t) => Math.abs(t - y) < 0.01)) list.push(y);
        }
      }
    }
    l.tris.delete(key);
    if (![...this.layers.values()].includes(l)) return; // its building went while this was being worked out
    l.tiles.set(key, tile);
    this.merge(key, tile);
  }

  /** Whether anything solid reaches into the cell at (x, z) between heights y0 and y1. */
  private solid(x: number, z: number, y0: number, y1: number): boolean {
    const tx = Math.floor(x / F.tile), tz = Math.floor(z / F.tile), t = this.all.get(tileKey(tx, tz));
    if (!t) return false;
    const o = (Math.floor((x - tx * F.tile) / F.cell) * N + Math.floor((z - tz * F.tile) / F.cell)) * WORDS, a = Math.max(0, Math.floor((y0 - t.base) / F.voxel)), b = Math.min(LEVELS - 1, Math.floor((y1 - t.base) / F.voxel));
    for (let w = a >> 5; w <= b >> 5; w++) {
      const word = t.bits[o + w];
      if (word && word & (w === a >> 5 ? -1 << (a & 31) : -1) & (w === b >> 5 ? -1 >>> (31 - (b & 31)) : -1)) return true;
    }
    return false;
  }

  /** The floor to stand on at (x, z) for someone who would otherwise stand at y: a slab or step just above it, or the top of whatever is in the way if there is room on it. */
  floor(x: number, z: number, y: number): number {
    const tx = Math.floor(x / F.tile), tz = Math.floor(z / F.tile), tops = this.all.get(tileKey(tx, tz))?.tops.get(Math.floor((x - tx * F.tile) / F.cell) * N + Math.floor((z - tz * F.tile) / F.cell));
    if (!tops) return y;
    let best = y, open = !this.solid(x, z, y + F.step, y + F.head);
    for (let from = y; ;) { // the next level surface up, while there is no room to stand below it
      let next = Infinity;
      for (const t of tops) if (t > from + 0.01 && t < next) next = t;
      if (next > y + F.rise || (open && next > best + F.step)) return open ? best : y;
      from = next;
      if (this.solid(x, z, next + F.step, next + F.head) || (next > y + F.step && !this.wide(x, z, next))) continue; // nobody stands on a railing
      best = next; open = true;
    }
  }

  /** Whether the surface at height y goes on around (x, z), far enough for both feet. */
  private wide(x: number, z: number, y: number): boolean {
    let sides = 0;
    for (const [dx, dz] of AROUND) {
      const px = x + dx, pz = z + dz, tx = Math.floor(px / F.tile), tz = Math.floor(pz / F.tile), tops = this.all.get(tileKey(tx, tz))?.tops.get(Math.floor((px - tx * F.tile) / F.cell) * N + Math.floor((pz - tz * F.tile) / F.cell));
      if (tops?.some((t) => Math.abs(t - y) < F.voxel)) sides++;
    }
    return sides >= 6;
  }

  /** Whether a body standing at height y would be in a wall. */
  blocked(x: number, z: number, y: number): boolean {
    const r = F.r, y0 = y + F.step, y1 = y + F.head;
    return this.solid(x, z, y0, y1) || this.solid(x + r, z, y0, y1) || this.solid(x - r, z, y0, y1) || this.solid(x, z + r, y0, y1) || this.solid(x, z - r, y0, y1);
  }
}

/** For someone who follows a line drawn on the map: eases them around whatever the line clips, and back onto it after. */
export class StepAside {
  private off = new WeakMap<object, { x: number; z: number }>();
  constructor(private footing: Pick<Footing, "blocked">, private floor: (x: number, z: number) => number) {}

  at(who: object, x: number, z: number, dt: number): { x: number; z: number } {
    const o = this.off.get(who) ?? { x: 0, z: 0 };
    this.off.set(who, o);
    const to = this.gap(x, z), k = Math.min(1, dt * F.asideRate), nx = o.x + (to.x - o.x) * k, nz = o.z + (to.z - o.z) * k;
    const clear = !this.footing.blocked(x + nx, z + nz, this.floor(x + nx, z + nz));
    o.x = clear ? nx : to.x; o.z = clear ? nz : to.z; // already in it: no easing through a wall
    return { x: x + o.x, z: z + o.z };
  }

  /** The way to the closest open spot, or none when there is none within asideM. */
  private gap(x: number, z: number): { x: number; z: number } {
    for (let r = 0; r <= F.asideM; r += F.cell) for (let k = 0; k < (r ? 12 : 1); k++) {
      const dx = Math.sin((k * Math.PI) / 6) * r, dz = Math.cos((k * Math.PI) / 6) * r;
      if (!this.footing.blocked(x + dx, z + dz, this.floor(x + dx, z + dz))) return { x: dx, z: dz };
    }
    return { x: 0, z: 0 };
  }
}
