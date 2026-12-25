import { Mesh, NullEngine, Scene, Vector3, VertexData } from "@babylonjs/core";
import "@babylonjs/core/Collisions/collisionCoordinator";
import { CONFIG } from "../../src/core/config";
import type { PlanInteriorBuild } from "../../src/world/planInterior";

export function walkInterior(built: PlanInteriorBuild, toWorld: (x: number, b: number) => [number, number]) {
  const S = CONFIG.student;
  const scene = new Scene(new NullEngine());
  for (const data of [built.walk!, built.solid, ...built.storeys!.map((s) => s.solid)]) { const mesh = new Mesh("m", scene), v = new VertexData(); v.positions = data.positions; v.indices = data.indices; v.applyToMesh(mesh); mesh.checkCollisions = true; mesh.computeWorldMatrix(true); }
  const body = new Mesh("body", scene); body.ellipsoid = new Vector3(S.radius, S.height / 2, S.radius);
  /** Walks a line of plan points with gravity and reports how high the feet end up. */
  function walk(y: number, route: readonly (readonly [number, number])[]): number {
    const [sx, sz] = toWorld(...route[0]!); body.position.set(sx, y + S.height / 2 + 0.05, sz); body.computeWorldMatrix(true); let vy = 0;
    for (const [i, p] of route.entries()) { const [x, z] = toWorld(...p); let left = 900; while (Math.hypot(x - body.position.x, z - body.position.z) > 0.15) { if (!left--) throw new Error(`stuck before point ${i}, feet at ${(body.position.y - S.height / 2).toFixed(2)}`); const dx = x - body.position.x, dz = z - body.position.z, d = Math.hypot(dx, dz); vy -= S.gravity / 60; const before = body.position.y; body.moveWithCollisions(new Vector3((dx / d) * 2.2 / 60, vy / 60, (dz / d) * 2.2 / 60)); if (body.position.y - before > vy / 60 + 1e-4) vy = 0; body.computeWorldMatrix(true); } }
    return body.position.y - S.height / 2;
  }
  return walk;
}
