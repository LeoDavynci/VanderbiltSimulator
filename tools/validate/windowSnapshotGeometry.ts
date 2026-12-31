import { createHash } from "node:crypto";
import type { CachedBuildingChunk, PackedMesh } from "../../src/world/chunkCache";

export type Area = [number, number, number, number, number, number];

export function snapshotArea(values: unknown): Area {
  if (!Array.isArray(values) || values.length !== 6 || !values.every(Number.isFinite)
    || [0, 1, 2].some((axis) => values[axis] >= values[axis + 3])) {
    throw new Error("Area requires six finite numbers: minX,minY,minZ,maxX,maxY,maxZ, with min < max on each axis");
  }
  return values as Area;
}

type Normals = PackedMesh["normals"] | NonNullable<CachedBuildingChunk["casters"]>["normals"];
type Geometry = Pick<PackedMesh, "positions" | "indices"> &
  Partial<Pick<PackedMesh, "uvs" | "colors"> & { normals: Normals }>;

export function geometryLayers(chunk: CachedBuildingChunk) {
  const common = [
    ...chunk.walls.map(({ id, mesh }) => [`wall/${id}`, mesh] as const),
    ["roofs", chunk.roofs], ["glass", chunk.glass], ["windows", chunk.windows], ["roof accent", chunk.roofAccent],
  ] as const;
  return {
    near: [...common, ["roof detail", chunk.roofDetail], ["lamps", chunk.lamps],
      ...(chunk.tiles ?? []).map(({ near }) => ["site near", near] as const)] as const,
    far: [...common, ...(chunk.tiles ?? []).map(({ far }) => ["site far", far] as const)] as const,
    extra: [["collision", chunk.solid], ["distant shell", chunk.casters], ["distant fields", chunk.fields]] as const,
  };
}

export function geometryFingerprints(layers: readonly (readonly [string, Geometry | null | undefined])[], area?: Area) {
  const groups = new Map<string, Map<string, number>>();
  for (const [name, mesh] of layers) {
    if (!mesh?.indices.length) continue;
    const normalStride = mesh.normals instanceof Int8Array ? 4 : 3;
    for (let i = 0; i < mesh.indices.length; i += 3) {
      const indices = [mesh.indices[i]!, mesh.indices[i + 1]!, mesh.indices[i + 2]!];
      // shortcut: boundary triangles count as outside, clip them if boundary warnings become noisy
      if (area && indices.every((index) => [0, 1, 2].every((axis) => {
        const n = mesh.positions[index * 3 + axis]!;
        return n >= area[axis]! && n <= area[axis + 3]!;
      }))) continue;
      const vertices = indices.map((index) => [
        ...mesh.positions.subarray(index * 3, index * 3 + 3),
        ...mesh.normals?.subarray(index * normalStride, index * normalStride + 3) ?? [],
        ...mesh.uvs?.subarray(index * 2, index * 2 + 2) ?? [],
        ...mesh.colors?.subarray(index * 4, index * 4 + 4) ?? [],
      ].join(","));
      const [a, b, c] = vertices;
      const triangle = [`${a}|${b}|${c}`, `${b}|${c}|${a}`, `${c}|${a}|${b}`].sort()[0]!;
      let group = groups.get(name);
      if (!group) groups.set(name, group = new Map());
      group.set(triangle, (group.get(triangle) ?? 0) + 1);
    }
  }
  return Object.fromEntries([...groups].map(([name, group]) => {
    const hash = createHash("sha256");
    for (const triangle of [...group.keys()].sort()) hash.update(`${triangle}:${group.get(triangle)}\n`);
    return [name, hash.digest("hex")];
  }));
}
