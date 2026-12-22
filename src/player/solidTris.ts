import { type AbstractMesh, Vector3, VertexBuffer } from "@babylonjs/core";

/** The world triangles of these meshes that touch the box from lo to hi, nine numbers each, for src/player/freeSpot.ts. */
export function trianglesIn(meshes: readonly AbstractMesh[], lo: Vector3, hi: Vector3): number[] {
  const out: number[] = [], a = new Vector3(), b = new Vector3(), c = new Vector3();
  const apart = (min: Vector3, max: Vector3): boolean => min.x > hi.x || max.x < lo.x || min.y > hi.y || max.y < lo.y || min.z > hi.z || max.z < lo.z;
  for (const m of meshes) {
    const box = m.getBoundingInfo().boundingBox;
    if (apart(box.minimumWorld, box.maximumWorld)) continue;
    const pos = m.getVerticesData(VertexBuffer.PositionKind), idx = m.getIndices(), world = m.getWorldMatrix();
    if (!pos || !idx) continue;
    for (const s of m.subMeshes ?? []) {
      const sub = s.getBoundingInfo().boundingBox;
      if (m.subMeshes.length > 1 && apart(sub.minimumWorld, sub.maximumWorld)) continue;
      for (let i = s.indexStart; i + 2 < s.indexStart + s.indexCount; i += 3) {
        Vector3.TransformCoordinatesFromFloatsToRef(pos[idx[i]! * 3]!, pos[idx[i]! * 3 + 1]!, pos[idx[i]! * 3 + 2]!, world, a);
        Vector3.TransformCoordinatesFromFloatsToRef(pos[idx[i + 1]! * 3]!, pos[idx[i + 1]! * 3 + 1]!, pos[idx[i + 1]! * 3 + 2]!, world, b);
        Vector3.TransformCoordinatesFromFloatsToRef(pos[idx[i + 2]! * 3]!, pos[idx[i + 2]! * 3 + 1]!, pos[idx[i + 2]! * 3 + 2]!, world, c);
        if (Math.min(a.x, b.x, c.x) > hi.x || Math.max(a.x, b.x, c.x) < lo.x || Math.min(a.y, b.y, c.y) > hi.y || Math.max(a.y, b.y, c.y) < lo.y || Math.min(a.z, b.z, c.z) > hi.z || Math.max(a.z, b.z, c.z) < lo.z) continue;
        out.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      }
    }
  }
  return out;
}
