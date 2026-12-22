import { type Mesh, type PickingInfo, VertexBuffer, VertexData } from "@babylonjs/core";

export interface PackedVertices {
  positions: Float32Array;
  normals: Int8Array;
  uvs?: Float32Array;
  colors?: Uint8Array | Float32Array;
  indices: Uint32Array;
}

/** Upload attributes packed by packedVertices.ts as they are. */
export function applyPacked(m: Mesh, d: PackedVertices): void {
  const v = new VertexData(), engine = m.getEngine();
  v.positions = d.positions; v.indices = d.indices;
  if (d.uvs?.length) v.uvs = d.uvs;
  if (d.colors instanceof Float32Array && d.colors.length) v.colors = d.colors;
  v.applyToMesh(m);
  const bytes = (data: Int8Array | Uint8Array, kind: string, size: number, type: number): void =>
    void m.setVerticesBuffer(new VertexBuffer(engine, data, kind, { updatable: false, useBytes: true, stride: 4, size, type, normalized: true }));
  bytes(d.normals, VertexBuffer.NormalKind, 3, VertexBuffer.BYTE);
  if (d.colors instanceof Uint8Array && d.colors.length) bytes(d.colors, VertexBuffer.ColorKind, 4, VertexBuffer.UNSIGNED_BYTE);
}

/** World normal where a ray hit. Babylon would unpack every normal of the mesh to read one, so a packed mesh uses the plane of the triangle. */
export const hitNormal = (hit: PickingInfo): ReturnType<PickingInfo["getNormal"]> =>
  hit.getNormal(true, hit.pickedMesh?.geometry?.getVertexBuffer(VertexBuffer.NormalKind)?.type === VertexBuffer.FLOAT);
