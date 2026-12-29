// Pure: cuts the near and far versions of planted sites into ground tiles, so each tile can switch by its own distance and the
// tiles behind the camera are not drawn at all. No Babylon imports.
import { CONFIG } from "../core/config";
import type { Levels, MeshData } from "./buildingGeometry";
import { emptyMesh } from "./buildingGeometry";
import type { PackedMesh } from "./chunkCache";
import { coarseMesh, type CoarseOptions } from "./meshCoarse";
import { packNormals } from "./packedVertices";

interface Face { from: MeshData; first: number; x: number; z: number } // first: offset in from.indices, x and z: middle of the triangle

function facesOf(m: MeshData | undefined): Face[] {
  const out: Face[] = [];
  if (m) for (let first = 0; first < m.indices.length; first += 3) {
    const middle = (axis: 0 | 2): number => [0, 1, 2].reduce((sum, k) => sum + m.positions[m.indices[first + k]! * 3 + axis]!, 0) / 3;
    out.push({ from: m, first, x: middle(0), z: middle(2) });
  }
  return out;
}

/** Halves the longer side until no group is wider than size, so tiles fit the site and leave no slivers. */
function split(faces: Face[], size: number): Face[][] {
  if (!faces.length) return [];
  const span = (["x", "z"] as const).map((axis) => {
    let low = Infinity, high = -Infinity;
    for (const f of faces) { low = Math.min(low, f[axis]); high = Math.max(high, f[axis]); }
    return { axis, middle: (low + high) / 2, wide: high - low };
  });
  const { axis, middle, wide } = span[0]!.wide > span[1]!.wide ? span[0]! : span[1]!;
  if (wide <= size) return [faces];
  return [...split(faces.filter((f) => f[axis] < middle), size), ...split(faces.filter((f) => f[axis] >= middle), size)];
}

/** The given triangles of one mesh with only the vertices they use. */
function pick(m: MeshData, faces: readonly Face[]): MeshData {
  const out = emptyMesh(), ids = new Map<number, number>();
  for (const { first } of faces) for (let k = 0; k < 3; k++) {
    const v = m.indices[first + k]!;
    let id = ids.get(v);
    if (id === undefined) {
      ids.set(v, (id = out.positions.length / 3));
      for (let i = 0; i < 3; i++) { out.positions.push(m.positions[v * 3 + i]!); out.normals.push(m.normals[v * 3 + i]!); }
      for (let i = 0; i < 2; i++) out.uvs.push(m.uvs[v * 2 + i]!);
      for (let i = 0; i < 4; i++) out.colors.push(m.colors[v * 4 + i]!);
    }
    out.indices.push(id);
  }
  return out;
}

/** Both versions cut along the same lines, one entry per tile, each no wider than size. */
export function levelTiles({ near, far }: Partial<Levels>, size: number): Partial<Levels>[] {
  return split([...facesOf(near), ...facesOf(far)], size).map((faces) => {
    const part = (m: MeshData | undefined): MeshData | undefined => {
      const own = m ? faces.filter((f) => f.from === m) : [];
      return m && own.length ? pick(m, own) : undefined;
    };
    return { near: part(near), far: part(far) };
  });
}

/** Flat coloured mesh at half the usual size: no texture coordinates, one byte per colour channel. */
export const packPlain = (m: MeshData): PackedMesh => ({
  positions: new Float32Array(m.positions), normals: packNormals(m.normals), uvs: new Float32Array(0),
  colors: Uint8Array.from(m.colors, (v) => Math.round(Math.min(1, Math.max(0, v)) * 255)), indices: new Uint32Array(m.indices),
});

/** One ground tile of a mesh: all of it, and the versions that take its place from the distances of the levels it was cut with. A level that saves too little is left out, and is null once nothing of the tile is left to see. */
export interface CutTile { near: PackedMesh; far: { fromM: number; mesh: PackedMesh | null }[] }

/** Only the given triangles (offsets of their first corner) and the vertices they use. */
function subset(m: PackedMesh, index: ArrayLike<number>, firsts: readonly number[]): PackedMesh {
  const ids = new Map<number, number>(), indices = new Uint32Array(firsts.length * 3), used: number[] = [];
  firsts.forEach((first, f) => {
    for (let k = 0; k < 3; k++) {
      const v = index[first + k]!;
      let id = ids.get(v);
      if (id === undefined) { ids.set(v, (id = used.length)); used.push(v); }
      indices[f * 3 + k] = id;
    }
  });
  const total = m.positions.length / 3;
  const take = <T extends Float32Array | Int8Array | Uint8Array>(a: T): T => {
    const n = a.length / total, out = new (a.constructor as new (length: number) => T)(used.length * n);
    used.forEach((v, i) => { for (let q = 0; q < n; q++) out[i * n + q] = a[v * n + q]!; });
    return out;
  };
  return { positions: take(m.positions), normals: take(m.normals), uvs: take(m.uvs), colors: take(m.colors), indices };
}

/** Phones: a chunk's mesh cut into ground tiles of tileM, so what is behind the camera is not drawn, and each tile turns lighter by its own distance.
 * Every version of a tile holds the same triangles, however far their corners moved, so nothing is drawn twice or left out. group: corners that never join (see distantPaving). */
export function cutLevels(m: PackedMesh, tileM: number, levels: readonly { fromM: number; sizeM: number }[], group?: Uint8Array, options: CoarseOptions = {}): CutTile[] {
  const P = m.positions, middle = (first: number, axis: 0 | 2): number => (P[m.indices[first]! * 3 + axis]! + P[m.indices[first + 1]! * 3 + axis]! + P[m.indices[first + 2]! * 3 + axis]!) / 3;
  const tiles = new Map<string, number[]>(), tileOf: number[][] = [];
  for (let first = 0; first < m.indices.length; first += 3) {
    const key = `${Math.floor(middle(first, 0) / tileM)},${Math.floor(middle(first, 2) / tileM)}`;
    let tile = tiles.get(key);
    if (!tile) tiles.set(key, (tile = []));
    tile.push(first);
    tileOf.push(tile);
  }
  const kinds = (["positions", "normals", "uvs", "colors"] as const).filter((kind) => m[kind].length), corners = P.length / 3;
  const all = [...kinds.map((kind) => [m[kind], m[kind].length / corners] as const), ...(group ? [[group, 1] as const] : [])];
  const versions = levels.flatMap(({ fromM, sizeM }) => {
    const c = coarseMesh(all, m.indices, sizeM, { ...options, materialPart: group && kinds.length, minKeepRatio: 1 });
    if (!c) return [];
    const mesh = { ...m, ...Object.fromEntries(kinds.map((kind, i) => [kind, c.parts[i]![0]])) } as PackedMesh, firsts = new Map<number[], number[]>(); // coarseMesh keeps the array types it was given
    c.from!.forEach((face, i) => { const tile = tileOf[face]!; (firsts.get(tile) ?? firsts.set(tile, []).get(tile)!).push(i * 3); });
    return [{ fromM, mesh, index: c.index, firsts }];
  });
  return [...tiles.values()].map((tile) => {
    let least = tile.length;
    return { near: subset(m, m.indices, tile), far: versions.flatMap(({ fromM, mesh, index, firsts }) => {
      const own = firsts.get(tile) ?? [];
      if (own.length > least * CONFIG.meshCoarse.minKeepRatio) return [];
      least = own.length;
      return [{ fromM, mesh: own.length ? subset(mesh, index, own) : null }];
    }) };
  });
}
