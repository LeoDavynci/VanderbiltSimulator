import { type Mesh, type Scene, VertexBuffer } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { MeshList } from "../world/collisionTwin";
import type { Footing } from "../world/footing";

/** Hands the building meshes near the player to the footing as they stream in and out, and gives it a little time each frame. */
export class FootingFeed implements System {
  readonly runWhilePreparing = true;
  private readonly list: MeshList;
  private t = 0;
  suspended = false;

  constructor(scene: Scene, private footing: Footing, private player: () => { x: number; z: number }, private preparing: () => boolean) {
    this.list = new MeshList(scene, (m) => !!(m.metadata as { collidableChunk?: unknown } | null)?.collidableChunk && !m.name.endsWith("_terrain")); // the ground's own height is known without it
  }

  update(dt: number): void {
    if (this.suspended) return; // the time trial uses a fixed road and needs no new pedestrian floor tiles
    const p = this.player(), F = CONFIG.crowd.footing;
    if ((this.t -= dt) <= 0) {
      this.t = 0.5;
      const near = new Set<unknown>(this.list.meshes.filter((m) => m.checkCollisions));
      this.footing.keep((id) => near.has(id));
      for (const m of near as Set<Mesh>) if (!this.footing.has(m)) { // one a look: reading a chunk's corners back is not free
        const pos = m.getVerticesData(VertexBuffer.PositionKind), idx = m.getIndices(), at = m.getWorldMatrix().getTranslation();
        this.footing.add(m, pos ?? [], idx ?? [], at);
        this.t = 0;
        break;
      }
    }
    this.footing.fill(p.x, p.z, dt, this.preparing() ? F.preparingMs : Math.min(F.maxMs, dt * 1000 * F.share));
  }
}
