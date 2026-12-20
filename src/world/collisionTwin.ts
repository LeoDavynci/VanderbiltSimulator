import { type Mesh, SubMesh } from "@babylonjs/core";
import { CONFIG } from "../core/config";

/**
 * Rays and collisions use an invisible twin (shared geometry) cut into small submeshes: Babylon tests every triangle of a submesh it
 * touches, so one merged mesh per chunk made each step against a wall or the ground cost milliseconds.
 */
export function collisionTwin(m: Mesh, cx: number, cz: number, name = `${m.name}pick`): Mesh {
  const twin = m.clone(name, null, true) as Mesh;
  twin.isVisible = false;
  twin.layerMask = 0;
  twin.checkCollisions = true;
  twin.metadata = { ...twin.metadata, collidableChunk: { cx, cz, prepare: () => indexCollisionTwin(twin) } };
  m.checkCollisions = false;
  m.isPickable = false;
  return twin;
}

// Keep the original submesh for distant ray picks until player collisions need the spatial index.
function indexCollisionTwin(twin: Mesh): void {
  twin.releaseSubMeshes();
  const total = twin.getTotalIndices(), per = 3 * CONFIG.massing.collisionTris;
  for (let o = 0; o < total; o += per) SubMesh.CreateFromIndices(0, o, Math.min(per, total - o), twin);
  twin.createOrUpdateSubmeshesOctree(32, 2);
}
