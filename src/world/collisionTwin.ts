import { type AbstractMesh, type Mesh, PickingInfo, type Ray, type Scene, SubMesh } from "@babylonjs/core";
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

/** Could this mesh ever stop the player? A twin counts while its chunk is too far to collide with, updateChunkCollisions turns it on and off. */
export const canCollide = (m: AbstractMesh): boolean =>
  m.checkCollisions || !!(m.metadata as { collidableChunk?: unknown } | null)?.collidableChunk;

/** The scene's meshes that pass keep, listed again when the scene gains or loses one. Babylon's own collisions and ray picks loop over every mesh there is. */
export class MeshList {
  private list: AbstractMesh[] = [];
  private of = -1; // scene mesh count when listed

  constructor(private scene: Scene, private keep: (m: AbstractMesh) => boolean) { scene.onMeshRemovedObservable.add(() => { this.of = -1; }); }

  get meshes(): AbstractMesh[] {
    if (this.of !== this.scene.meshes.length) { this.list = this.scene.meshes.filter(this.keep); this.of = this.scene.meshes.length; }
    return this.list;
  }

  /** The closest hit, as scene.pickWithRay gives it. */
  pick(ray: Ray, allow: (m: AbstractMesh) => boolean = () => true): PickingInfo | null {
    let best: PickingInfo | null = null;
    for (const m of this.meshes) {
      if (!allow(m)) continue;
      const hit = ray.intersectsMesh(m);
      if (hit.hit && (!best || hit.distance < best.distance)) best = hit;
    }
    if (best) best.ray = ray; // turns the hit normal to face the ray
    return best;
  }
}

// Keep the original submesh for distant ray picks until player collisions need the spatial index.
export function indexCollisionTwin(twin: Mesh): void {
  twin.releaseSubMeshes();
  const total = twin.getTotalIndices(), per = 3 * CONFIG.massing.collisionTris;
  for (let o = 0; o < total; o += per) SubMesh.CreateFromIndices(0, o, Math.min(per, total - o), twin);
  twin.createOrUpdateSubmeshesOctree(32, 2);
  // A ray through the bounding box that meets none of the blocks counts as a hit on the middle of the mesh in Babylon (block -1): an invisible wall.
  const intersects = twin.intersects.bind(twin);
  twin.intersects = (...args) => { const hit = intersects(...args); return hit.hit && hit.subMeshId === -1 ? new PickingInfo() : hit; };
}
