// Vertex-clustering LOD simplifier and vertex deduplicator (adapted from flyaroundbkk's js/coarse.js, MIT).
// Pure TypeScript with no Babylon dependency so workers and unit tests can run it directly.
import { CONFIG } from "../core/config";

export type AttrArray = Float32Array | Int8Array | Uint8Array | Uint16Array | Int16Array | Uint32Array | Int32Array;
export type VertexPart = readonly [AttrArray, number];

export interface SimplifiedMesh {
  parts: [AttrArray, number][];
  index: Uint16Array | Uint32Array;
  /** Which of the given triangles each one came from. */
  from?: number[];
}

export interface CoarseOptions {
  /** Index of the attribute part whose first component holds a material/group ID. Corners with different IDs never merge. */
  materialPart?: number;
  /** Material IDs clustered at `size / fineDivisor` so thin bright strips (signs, neon, trim) survive at distance. */
  fineMaterials?: readonly number[];
  /** Override the ratio above which simplification is skipped and `null` is returned. */
  minKeepRatio?: number;
  /** Index of the normal attribute part (default 1 when present) used to keep the upward face of collapsed slabs. */
  normalPart?: number;
}

export interface SimpleGeometry {
  positions: number[];
  normals: number[];
  colors: number[];
  uvs: number[];
  indices: number[];
}

function sameComponents(a: AttrArray, stride: number, i: number, j: number): boolean {
  for (let q = 0; q < stride; q++) {
    if (a[i * stride + q] !== a[j * stride + q]) return false;
  }
  return true;
}

function newTypedArray(sample: AttrArray, length: number): AttrArray {
  if (sample instanceof Float32Array) return new Float32Array(length);
  if (sample instanceof Int8Array) return new Int8Array(length);
  if (sample instanceof Uint8Array) return new Uint8Array(length);
  if (sample instanceof Uint16Array) return new Uint16Array(length);
  if (sample instanceof Int16Array) return new Int16Array(length);
  if (sample instanceof Uint32Array) return new Uint32Array(length);
  return new Int32Array(length);
}

/**
 * Simplify a mesh by merging vertices that fall in the same cubic cell of width `size`.
 * `parts[0]` must be positions (stride 3). `parts[1]` is treated as normals if present.
 * Returns `null` when simplification would keep more than `minKeepRatio` of the input triangles.
 */
export function coarseMesh(
  parts: readonly VertexPart[],
  index: ArrayLike<number> | null,
  size: number,
  options: CoarseOptions = {},
): SimplifiedMesh | null {
  if (!parts.length || size <= 0) return null;
  const C = CONFIG.meshCoarse;
  const pos = parts[0]![0];
  const total = Math.floor(pos.length / 3);
  const count = index ? index.length : total;
  if (total === 0 || count < 3) return null;

  const materialPart = options.materialPart ?? -1;
  const fineSet = options.fineMaterials?.length ? new Set(options.fineMaterials) : null;
  const minKeepRatio = options.minKeepRatio ?? C.minKeepRatio;
  const matEntry = materialPart >= 0 ? parts[materialPart] : undefined;

  let bits = 10;
  while ((1 << bits) < total * 1.5) bits++;
  const mask = (1 << bits) - 1;
  const slot = new Int32Array(mask + 1).fill(-1);
  const kx: number[] = [];
  const ky: number[] = [];
  const kz: number[] = [];
  const km: number[] = [];
  const sum: number[] = [];
  const cube = new Int32Array(total);

  for (let i = 0; i < total; i++) {
    const m = matEntry ? matEntry[0][i * matEntry[1]]! : 0;
    const u = fineSet?.has(m) ? size / C.fineDivisor : size;
    const x = Math.floor(pos[i * 3]! / u);
    const y = Math.floor(pos[i * 3 + 1]! / u + C.yOffset); // keep whole-meter floors off cell seams
    const z = Math.floor(pos[i * 3 + 2]! / u);
    let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791) ^ Math.imul(m, 2654435761 | 0)) & mask;
    let c = slot[h]!;
    while (c >= 0 && (kx[c] !== x || ky[c] !== y || kz[c] !== z || km[c] !== m)) {
      h = (h + 1) & mask;
      c = slot[h]!;
    }
    if (c < 0) {
      c = kx.length;
      slot[h] = c;
      kx.push(x);
      ky.push(y);
      kz.push(z);
      km.push(m);
      sum.push(0, 0, 0, 0);
    }
    cube[i] = c;
    sum[c * 4]! += pos[i * 3]!;
    sum[c * 4 + 1]! += pos[i * 3 + 1]!;
    sum[c * 4 + 2]! += pos[i * 3 + 2]!;
    sum[c * 4 + 3]! += 1;
  }

  const normalEntry = options.normalPart !== undefined ? parts[options.normalPart] : parts[1];
  const nArr = normalEntry?.[0];
  const nStride = normalEntry?.[1] ?? 0;

  const keep: number[] = [], from: number[] = [];
  const seen = new Map<number | string, number>();
  for (let t = 0; t + 2 < count; t += 3) {
    const i = index ? index[t]! : t;
    const j = index ? index[t + 1]! : t + 1;
    const k = index ? index[t + 2]! : t + 2;
    let a = cube[i]!;
    let b = cube[j]!;
    let c = cube[k]!;
    if (a === b || b === c || a === c) continue;
    if (a > b) [a, b] = [b, a];
    if (b > c) [b, c] = [c, b];
    if (a > b) [a, b] = [b, a];
    const key: number | string = c < 131072 ? (a * 131072 + b) * 131072 + c : `${a},${b},${c}`;
    const was = seen.get(key);
    if (was === undefined) {
      seen.set(key, keep.length);
      keep.push(i, j, k);
      from.push(t / 3);
    } else if (nArr && nStride >= 2 && nArr[i * nStride + 1]! > nArr[keep[was]! * nStride + 1]!) {
      // Of a collapsed thin slab, keep the upward-facing side.
      keep[was] = i;
      keep[was + 1] = j;
      keep[was + 2] = k;
      from[was / 3] = t / 3;
    }
  }

  if (keep.length > count * minKeepRatio) return null;

  // Deduplicate output corners that match in both cluster ID and non-position attributes.
  const at: number[] = [];
  const ix = new Uint32Array(keep.length);
  let small = 10;
  while ((1 << small) < keep.length * 1.5) small++;
  const m2 = (1 << small) - 1;
  const tab = new Int32Array(m2 + 1).fill(-1);
  const rest = parts.slice(1);

  for (let t = 0; t < keep.length; t++) {
    const i = keep[t]!;
    let h = Math.imul(cube[i]!, 2654435761 | 0);
    for (const [arr, stride] of rest) {
      for (let q = 0; q < stride; q++) h = Math.imul(h ^ ((arr[i * stride + q]! * 997) | 0), 16777619);
    }
    h = (h ^ (h >>> 15)) & m2;
    let v = tab[h]!;
    while (v >= 0) {
      const o = at[v]!;
      if (cube[o] === cube[i] && rest.every(([arr, stride]) => sameComponents(arr, stride, o, i))) break;
      h = (h + 1) & m2;
      v = tab[h]!;
    }
    if (v < 0) {
      v = at.length;
      tab[h] = v;
      at.push(i);
    }
    ix[t] = v;
  }

  const out: [AttrArray, number][] = parts.map(([arr, stride], f) => {
    const dst = newTypedArray(arr, at.length * stride);
    if (f === 0) {
      for (let v = 0; v < at.length; v++) {
        const c = cube[at[v]!]! * 4;
        const w = sum[c + 3]!;
        dst[v * 3] = sum[c]! / w;
        dst[v * 3 + 1] = sum[c + 1]! / w;
        dst[v * 3 + 2] = sum[c + 2]! / w;
      }
    } else {
      for (let v = 0; v < at.length; v++) {
        const src = at[v]! * stride;
        const base = v * stride;
        for (let q = 0; q < stride; q++) dst[base + q] = arr[src + q]!;
      }
    }
    return [dst, stride];
  });

  return { parts: out, index: at.length > 65535 ? ix : new Uint16Array(ix), from };
}

/** Deduplicate identical vertices across all attributes using bit-level hashing. */
export function tightMesh(parts: readonly VertexPart[], index: ArrayLike<number> | null): SimplifiedMesh {
  const pos = parts[0]![0];
  const total = Math.floor(pos.length / 3);
  const count = index ? index.length : total;
  if (total === 0 || count === 0) {
    return {
      parts: parts.map(([arr, stride]) => [newTypedArray(arr, 0), stride]),
      index: new Uint16Array(0),
    };
  }
  const bits: readonly [AttrArray, number][] = parts.map(([arr, stride]) => [
    arr.BYTES_PER_ELEMENT === 4 && !(arr instanceof Uint32Array)
      ? new Uint32Array(arr.buffer, arr.byteOffset, arr.length)
      : arr,
    stride,
  ]);
  const ix = new Uint32Array(count);
  const at: number[] = [];
  let b = 10;
  while ((1 << b) < total * 1.5) b++;
  const mask = (1 << b) - 1;
  const tab = new Int32Array(mask + 1).fill(-1);

  for (let t = 0; t < count; t++) {
    const i = index ? index[t]! : t;
    let h = 0;
    for (const [arr, stride] of bits) {
      for (let q = 0; q < stride; q++) h = Math.imul(h ^ arr[i * stride + q]!, 16777619) ^ (h >>> 13);
    }
    h = (h ^ (h >>> 15)) & mask;
    let v = tab[h]!;
    while (v >= 0 && !bits.every(([arr, stride]) => sameComponents(arr, stride, at[v]!, i))) {
      h = (h + 1) & mask;
      v = tab[h]!;
    }
    if (v < 0) {
      v = at.length;
      tab[h] = v;
      at.push(i);
    }
    ix[t] = v;
  }

  const out: [AttrArray, number][] = parts.map(([arr, stride]) => {
    const dst = newTypedArray(arr, at.length * stride);
    for (let v = 0; v < at.length; v++) {
      const src = at[v]! * stride;
      const base = v * stride;
      for (let q = 0; q < stride; q++) dst[base + q] = arr[src + q]!;
    }
    return [dst, stride];
  });

  return { parts: out, index: at.length > 65535 ? ix : new Uint16Array(ix) };
}

/** Deduplicate identical vertices in a simple flat geometry buffer (positions, normals, colors, uvs, indices). */
export function tightGeometry(g: SimpleGeometry): SimpleGeometry {
  if (!g.indices.length || !g.positions.length) return g;
  const res = tightMesh(
    [
      [new Float32Array(g.positions), 3],
      [new Float32Array(g.normals), 3],
      [new Float32Array(g.colors), 4],
      [new Float32Array(g.uvs), 2],
    ],
    g.indices,
  );
  return {
    positions: Array.from(res.parts[0]![0]),
    normals: Array.from(res.parts[1]![0]),
    colors: Array.from(res.parts[2]![0]),
    uvs: Array.from(res.parts[3]![0]),
    indices: Array.from(res.index),
  };
}

/** Simplify a simple geometry buffer by vertex clustering, returning the original geometry if savings are below threshold. */
export function coarseGeometry(g: SimpleGeometry, size: number, options: CoarseOptions = {}): SimpleGeometry {
  if (!g.indices.length || !g.positions.length || size <= 0) return g;
  const res = coarseMesh(
    [
      [new Float32Array(g.positions), 3],
      [new Float32Array(g.normals), 3],
      [new Float32Array(g.colors), 4],
      [new Float32Array(g.uvs), 2],
    ],
    g.indices,
    size,
    options,
  );
  if (!res) return g;
  return {
    positions: Array.from(res.parts[0]![0]),
    normals: Array.from(res.parts[1]![0]),
    colors: Array.from(res.parts[2]![0]),
    uvs: Array.from(res.parts[3]![0]),
    indices: Array.from(res.index),
  };
}
