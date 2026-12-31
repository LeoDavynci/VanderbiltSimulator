// Walks the player's body through real collision triangles with gravity, for tests of floors, stairs, doors and rails.
import { Mesh, NullEngine, Scene, Vector3, VertexData } from "@babylonjs/core";
import "@babylonjs/core/Collisions/collisionCoordinator";
import { CONFIG } from "../../src/core/config";
import type { MeshData } from "../../src/world/buildingGeometry";
import { indexCollisionTwin } from "../../src/world/collisionTwin";
import type { PlanInteriorBuild } from "../../src/world/planInterior";

export type Spot = readonly [number, number];
export interface Walked { x: number; y: number; z: number; stuck?: string }

const S = CONFIG.student, DT = 1 / 60, STEP = CONFIG.avatar.gait.walkRef * DT;

/** Something that stops people, cut into indexed blocks as the game does it: uncut, every step tests every triangle and the suite crawls. */
export function addSolid(scene: Scene, data: MeshData | undefined): Mesh | undefined {
  if (!data?.indices.length) return undefined;
  const mesh = new Mesh("solid", scene), v = new VertexData();
  v.positions = data.positions;
  v.indices = data.indices;
  if (data.normals.length) v.normals = data.normals;
  v.applyToMesh(mesh);
  mesh.checkCollisions = true;
  mesh.computeWorldMatrix(true);
  indexCollisionTwin(mesh);
  return mesh;
}

/** walk(feet, route) goes to each point in turn and says where the feet end up, and which point it could not reach in `limit` steps. */
export function bodyWalker(scene: Scene, toWorld: (a: number, b: number) => Spot, limit = 900): (feet: number, route: readonly Spot[]) => Walked {
  const body = new Mesh("body", scene);
  body.ellipsoid = new Vector3(S.radius, S.height / 2, S.radius);
  return (feet, route) => {
    const p = body.position, [sx, sz] = toWorld(...route[0]!);
    p.set(sx, feet + S.height / 2 + 0.05, sz);
    body.computeWorldMatrix(true);
    let vy = 0;
    const step = (dx: number, dz: number): void => {
      vy -= S.gravity * DT;
      const before = p.y;
      body.moveWithCollisions(new Vector3(dx, vy * DT, dz));
      if (p.y - before > vy * DT + 1e-4) vy = 0;
      body.computeWorldMatrix(true);
    };
    const at = (): Walked => ({ x: p.x, y: p.y - S.height / 2, z: p.z });
    for (const [i, point] of route.entries()) {
      const [x, z] = toWorld(...point);
      for (let left = limit; ; left--) {
        const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
        if (d <= 0.15) break;
        if (!left) return { ...at(), stuck: `waypoint ${i}, feet at ${at().y.toFixed(2)}` };
        step((dx / d) * STEP, (dz / d) * STEP);
      }
    }
    for (let i = 0; i < 30; i++) step(0, 0); // settle
    return at();
  };
}

/** The floors and walls of an interior. walk() gives the height the feet end at, and throws when it gets stuck. */
export function walkInterior(built: Pick<PlanInteriorBuild, "walk" | "solid" | "storeys">, toWorld: (a: number, b: number) => Spot, limit?: number): (feet: number, route: readonly Spot[]) => number {
  const scene = new Scene(new NullEngine());
  for (const data of [built.walk, built.solid, ...(built.storeys ?? []).map((s) => s.solid)]) addSolid(scene, data);
  const walk = bodyWalker(scene, toWorld, limit);
  return (feet, route) => {
    const end = walk(feet, route);
    if (end.stuck) throw new Error(`stuck before ${end.stuck}`);
    return end.y;
  };
}
