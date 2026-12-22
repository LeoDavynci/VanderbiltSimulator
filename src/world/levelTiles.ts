// Pure: cuts the near and far versions of planted sites into ground tiles, so each tile can switch by its own distance and the
// tiles behind the camera are not drawn at all. No Babylon imports.
import type { Levels, MeshData } from "./buildingGeometry";
import { emptyMesh } from "./buildingGeometry";
import type { PackedMesh } from "./chunkCache";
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
