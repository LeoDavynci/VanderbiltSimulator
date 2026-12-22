import { worldJson } from "../core/worldJson";
import { Color3, Matrix, Mesh, MeshBuilder, type Scene, StandardMaterial } from "@babylonjs/core";
import { inPlayZone } from "../../shared/playZone";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import { type SaveData, writeSave } from "../core/save";
import { roadTest } from "../props/roadSurface";
import type { Road } from "../props/roadMath";
import { treeHitsBuilding } from "../props/treeClearance";
import { pickSquirrelSpots, type SquirrelSpot } from "../props/goldenSquirrels";
import { mulberry32, newSquirrel, stepSquirrel, type Squirrel } from "../props/ambientMath";
import { makeGroundTest } from "../props/streetProps";

const G = CONFIG.goldenSquirrels;
// The ambient squirrel brain, minus the running away: they stay catchable, freeze and stare when you get close, and never leave.
const PARAMS = { ...CONFIG.ambient, boltDist: 0, freezeDist: G.freezeM, leash: 1e9 };

/** Squirrel-shaped gold: a body, a head, a tail and ears, merged into one mesh. Local +z is the way it faces. */
function buildMesh(scene: Scene): Mesh {
  const part = (m: Mesh, x: number, y: number, z: number, sx: number, sy: number, sz: number): Mesh => { m.position.set(x, y, z); m.scaling.set(sx, sy, sz); return m; };
  const ball = (d: number): Mesh => MeshBuilder.CreateSphere("gs", { diameter: d, segments: 6 }, scene);
  const merged = Mesh.MergeMeshes([
    part(ball(0.2), 0, 0.14, 0, 0.9, 0.9, 1.4), part(ball(0.13), 0, 0.24, 0.15, 1, 1, 1), // body, head
    part(ball(0.08), 0.045, 0.31, 0.14, 0.6, 1.2, 0.6), part(ball(0.08), -0.045, 0.31, 0.14, 0.6, 1.2, 0.6), // ears
    part(ball(0.2), 0, 0.27, -0.16, 0.55, 1.5, 0.8), // tail curled up behind
  ], true)!;
  merged.name = "goldenSquirrel";
  const mat = new StandardMaterial("goldenSquirrel", scene);
  mat.diffuseColor = new Color3(1, 0.78, 0.15);
  mat.emissiveColor = new Color3(0.55, 0.38, 0.04); // reads as gold even in shade
  mat.specularColor = new Color3(1, 0.9, 0.5);
  merged.material = mat;
  merged.isPickable = false;
  merged.alwaysSelectAsActiveMesh = true;
  return merged;
}

/** Fifteen golden squirrels pottering around the foot of trees across campus. Walk up to one to collect it; the count is saved. */
class GoldenSquirrels implements System {
  private mesh: Mesh;
  private buf: Float32Array;
  private t = 0;
  private hinted = new Set<number>();
  private rng = mulberry32(G.seed);
  private brains: Squirrel[];

  constructor(scene: Scene, private events: EventBus, private save: SaveData, private spots: readonly SquirrelSpot[], private heightAt: (x: number, z: number) => number, private pos: () => { x: number; y?: number; z: number }, private blocked: (x: number, z: number) => boolean) {
    this.brains = spots.map((s) => ({ ...newSquirrel(this.rng), state: "idle" as const, x: s.x, z: s.z, heading: s.yaw }));
    this.mesh = buildMesh(scene);
    this.buf = new Float32Array(spots.length * 16);
    this.mesh.thinInstanceSetBuffer("matrix", this.buf, 16, false);
  }

  update(dt: number): void {
    this.t += dt;
    const me = this.pos(), done = new Set(this.save.goldenSquirrels ?? []);
    const ctx = { px: me.x, pz: me.z, rng: this.rng, blocked: this.blocked, findTree: () => null };
    this.spots.forEach((home, i) => {
      let s = stepSquirrel(this.brains[i]!, dt, ctx, PARAMS);
      if (Math.hypot(s.x - home.x, s.z - home.z) > G.roamM) s = { ...s, heading: Math.atan2(home.x - s.x, home.z - s.z) }; // wandered far enough: head back to the tree
      this.brains[i] = s;
      const d = Math.hypot(s.x - me.x, s.z - me.z);
      const dy = me.y !== undefined ? Math.abs(this.heightAt(s.x, s.z) - (me.y - CONFIG.student.height / 2)) : 0;
      if (!done.has(i) && d < G.grabM && dy <= CONFIG.rides.verticalReach) {
        this.save.goldenSquirrels = [...done, i];
        writeSave(this.save);
        done.add(i);
        this.events.emit("squirrelFound", { found: done.size, total: this.spots.length });
        this.events.emit("toast", { title: "Golden squirrel", body: `${done.size} of ${this.spots.length} found` });
      } else if (!done.has(i) && d < G.hintM && !this.hinted.has(i)) {
        this.hinted.add(i);
        this.events.emit("toast", { title: "Something glints", body: "A golden squirrel is hiding near a tree." });
      }
      const hop = s.state === "forage" ? Math.abs(Math.sin(this.t * CONFIG.ambient.hopHz * Math.PI + i)) * CONFIG.ambient.hopHeight : 0;
      const k = done.has(i) ? 0 : G.scale;
      const m = Matrix.Scaling(k, k, k).multiply(Matrix.RotationY(s.heading)).multiply(Matrix.Translation(s.x, this.heightAt(s.x, s.z) + hop, s.z));
      m.copyToArray(this.buf, i * 16);
    });
    this.mesh.thinInstanceBufferUpdated("matrix");
  }
}

/** Reads the tree data, picks the hiding places, and returns the system. Null when the data is missing: the hunt is optional. */
export async function loadGoldenSquirrels(scene: Scene, events: EventBus, save: SaveData, heightAt: (x: number, z: number) => number, pos: () => { x: number; z: number }): Promise<System | null> {
  try {
    const [{ trees }, buildings, paths] = await Promise.all([
      worldJson<{ trees: { x: number; z: number; crownRadius: number; genus?: string }[] }>("trees.json"),
      worldJson<{ footprint: [number, number][] }[]>("buildings.json"),
      worldJson<(Road & { kind: string; area?: boolean })[]>("paths.json"),
    ]);
    const footprints = buildings.map((b) => b.footprint);
    const onRoad = roadTest(paths.filter((q) => q.kind === "road" && !q.area));
    // Same trees the game plants: inside the play zone, off the roads, clear of walls.
    const near = trees.filter((t) => inPlayZone(t.x, t.z) && Math.hypot(t.x, t.z) < G.maxFromOriginM && !onRoad(t.x, t.z, 2)
      && !treeHitsBuilding(t.x, t.z, t.crownRadius, footprints, t.genus ? 0 : CONFIG.trees.buildingClearFrac));
    return new GoldenSquirrels(scene, events, save, pickSquirrelSpots(near), heightAt, pos, makeGroundTest(footprints, [], 0).inBuilding);
  } catch {
    return null;
  }
}
