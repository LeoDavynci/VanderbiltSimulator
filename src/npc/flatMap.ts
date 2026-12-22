// Pure: the campus as the relay knows it, seen from above. Which half meter squares hold something solid at body height, and the sidewalks
// between them. Written by tests/e2e/botMap.ts from the running game. No engine imports.
import { CONFIG } from "../core/config";
import { buildGraph, type Graph, type Pt } from "../props/sidewalkGraph";

export const CELL = 0.5; // meters a square
const SIDE = 64, BYTES = (SIDE * SIDE) / 8; // squares along a chunk, and its bits
const R = CONFIG.student.radius, SOLID_R = 0.3, STEP = 0.2; // a solid square pushes like a post of SOLID_R; moves go STEP meters at a time
const chunkKey = (cx: number, cz: number): number => (cx + 512) * 1024 + cz + 512;

export interface Wall { x: number; z: number; nx: number; nz: number }

export class FlatMap {
  constructor(readonly walks: Graph, private chunks: ReadonlyMap<number, Uint8Array>) {}

  /** Is there something solid here (inside a building counts). */
  blocked(x: number, z: number): boolean { return this.solid(Math.floor(x / CELL), Math.floor(z / CELL)); }

  private solid(i: number, j: number): boolean {
    const chunk = this.chunks.get(chunkKey(Math.floor(i / SIDE), Math.floor(j / SIDE)));
    if (!chunk) return false;
    const bit = (((i % SIDE) + SIDE) % SIDE) * SIDE + (((j % SIDE) + SIDE) % SIDE);
    return (chunk[bit >> 3]! & (1 << (bit & 7))) !== 0;
  }

  /** Walk a person's circle by (dx, dz), sliding along whatever is in the way. */
  move(x: number, z: number, dx: number, dz: number): { x: number; z: number } {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / STEP)), min = R + SOLID_R;
    for (let s = 0; s < n; s++) {
      let px = x + dx / n, pz = z + dz / n;
      for (let pass = 0; pass < 3; pass++) {
        const ci = Math.floor(px / CELL), cj = Math.floor(pz / CELL);
        for (let i = ci - 2; i <= ci + 2; i++) for (let j = cj - 2; j <= cj + 2; j++) {
          if (!this.solid(i, j)) continue;
          const ox = px - (i + 0.5) * CELL, oz = pz - (j + 0.5) * CELL, d = Math.hypot(ox, oz);
          if (d < min && d > 1e-6) { px += (ox / d) * (min - d); pz += (oz / d) * (min - d); }
        }
      }
      if (this.blocked(px, pz)) break;
      x = px; z = pz;
    }
    return { x, z };
  }

  /** The first solid thing within reach on heading yaw, and the way its face points. */
  wall(x: number, z: number, yaw: number, reach: number): Wall | null {
    const dx = Math.sin(yaw), dz = Math.cos(yaw);
    for (let t = CELL / 2; t <= reach; t += CELL / 2) {
      const px = x + dx * t, pz = z + dz * t;
      if (![0, R, -R].some((o) => this.blocked(px + dz * o, pz - dx * o))) continue;
      let nx = 0, nz = 0; // away from the solid squares round the point, as seen from a little before it
      const qx = px - dx * 1.5 * CELL, qz = pz - dz * 1.5 * CELL;
      const ci = Math.floor(px / CELL), cj = Math.floor(pz / CELL);
      for (let i = ci - 3; i <= ci + 3; i++) for (let j = cj - 3; j <= cj + 3; j++) if (this.solid(i, j)) { nx += qx - (i + 0.5) * CELL; nz += qz - (j + 0.5) * CELL; }
      const l = Math.hypot(nx, nz);
      return l < 1e-6 || nx * dx + nz * dz >= 0 ? { x: px, z: pz, nx: -dx, nz: -dz } : { x: px, z: pz, nx: nx / l, nz: nz / l };
    }
    return null;
  }

  /** Can a person get from a to b by heading straight for it, stepping round a tree or a lamp on the way. */
  clear(a: Pt, b: Pt): boolean {
    let [x, z] = a;
    for (let left = Math.ceil((Math.hypot(b[0] - x, b[1] - z) / STEP) * 1.3) + 10; left > 0; left--) {
      const dx = b[0] - x, dz = b[1] - z, d = Math.hypot(dx, dz);
      if (d < 0.5) return true;
      ({ x, z } = this.move(x, z, (dx / d) * STEP, (dz / d) * STEP));
    }
    return false;
  }
}

/** Solid squares ("i,j" pairs) sorted into chunks of bits. */
export function packChunks(squares: Iterable<readonly [number, number]>): Map<number, Uint8Array> {
  const chunks = new Map<number, Uint8Array>();
  for (const [i, j] of squares) {
    const k = chunkKey(Math.floor(i / SIDE), Math.floor(j / SIDE)), chunk = chunks.get(k) ?? new Uint8Array(BYTES);
    chunks.set(k, chunk);
    const bit = (((i % SIDE) + SIDE) % SIDE) * SIDE + (((j % SIDE) + SIDE) % SIDE);
    chunk[bit >> 3]! |= 1 << (bit & 7);
  }
  return chunks;
}

/** Only the links a person fits along, and of what is left the largest piece that hangs together. */
export function walkable(map: FlatMap): Graph {
  const { xs, zs, adj } = map.walks, at = (n: number): Pt => [xs[n]!, zs[n]!];
  const open = adj.map((links, a) => links.filter(({ to }) => map.clear(at(a), at(to)) && map.clear(at(to), at(a))));
  const piece = new Int32Array(xs.length).fill(-1);
  let largest = -1, most = 0;
  for (let from = 0; from < xs.length; from++) {
    if (piece[from]! >= 0) continue;
    const queue = [from];
    piece[from] = from;
    for (let q = 0; q < queue.length; q++) for (const { to } of open[queue[q]!]!) if (piece[to]! < 0) { piece[to] = from; queue.push(to); }
    if (queue.length > most) { most = queue.length; largest = from; }
  }
  return buildGraph(open.flatMap((links, a) => (piece[a] === largest ? links.filter(({ to }) => to > a).map(({ to }) => ({ points: [at(a), at(to)] })) : [])), 0);
}

// File: counts of nodes, links and chunks (u32), nodes (f32 x, z), links (u16 a, b), then each chunk's key (u32) and bits.
export function writeFlatMap(walks: Graph, chunks: ReadonlyMap<number, Uint8Array>): ArrayBuffer {
  const links = walks.adj.flatMap((l, a) => l.filter(({ to }) => to > a).map(({ to }) => [a, to] as const));
  const b = new DataView(new ArrayBuffer(12 + walks.xs.length * 8 + links.length * 4 + chunks.size * (4 + BYTES)));
  b.setUint32(0, walks.xs.length); b.setUint32(4, links.length); b.setUint32(8, chunks.size);
  let o = 12;
  walks.xs.forEach((x, i) => { b.setFloat32(o, x); b.setFloat32(o + 4, walks.zs[i]!); o += 8; });
  for (const [a, c] of links) { b.setUint16(o, a); b.setUint16(o + 2, c); o += 4; }
  for (const [k, bits] of chunks) { b.setUint32(o, k); new Uint8Array(b.buffer, o + 4, BYTES).set(bits); o += 4 + BYTES; }
  return b.buffer;
}

export function readFlatMap(buf: ArrayBuffer): FlatMap {
  const b = new DataView(buf), nodes = b.getUint32(0), links = b.getUint32(4), n = b.getUint32(8);
  const node = (i: number): Pt => [b.getFloat32(12 + i * 8), b.getFloat32(16 + i * 8)];
  let o = 12 + nodes * 8;
  const lines: { points: Pt[] }[] = [];
  for (let i = 0; i < links; i++, o += 4) lines.push({ points: [node(b.getUint16(o)), node(b.getUint16(o + 2))] });
  const chunks = new Map<number, Uint8Array>();
  for (let i = 0; i < n; i++, o += 4 + BYTES) chunks.set(b.getUint32(o), new Uint8Array(buf, o + 4, BYTES));
  return new FlatMap(buildGraph(lines, 0), chunks);
}
