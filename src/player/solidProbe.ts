import { Vector3, type AbstractMesh } from "@babylonjs/core";
import type { V3 } from "../modes/snow";
import type { Hit } from "../sim/ballPhysics";
import { SolidTris } from "./freeSpot";
import { trianglesIn } from "./solidTris";

/** The way out of the walls, fences and built floors around something small that flies. Keeps the triangles within pad meters until it leaves them. */
export class SolidProbe {
  private tris: { at: V3; solids: SolidTris } | null = null;

  constructor(private readonly meshes: () => AbstractMesh[], private readonly pad: number) {}

  at(p: V3, r: number): Hit | null {
    const pad = this.pad;
    if (!this.tris || Math.max(Math.abs(p.x - this.tris.at.x), Math.abs(p.y - this.tris.at.y), Math.abs(p.z - this.tris.at.z)) > pad - r * 3)
      this.tris = { at: { ...p }, solids: new SolidTris(trianglesIn(this.meshes(), new Vector3(p.x - pad, p.y - pad, p.z - pad), new Vector3(p.x + pad, p.y + pad, p.z + pad))) };
    const out = { x: 0, y: 0, z: 0 };
    if (this.tris.solids.depth(p, { r, h: r, mid: 0 }, out) <= 0) return null;
    const depth = Math.hypot(out.x, out.y, out.z);
    return depth > 1e-5 ? { x: out.x / depth, y: out.y / depth, z: out.z / depth, depth } : null;
  }
}
