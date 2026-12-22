import { worldJson } from "../core/worldJson";
import type { Mesh, Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import {
  birdPose, birdsAbroad, mulberry32, nearbyTrees, nearestTree, newSquirrel, spawnLeaf, stepLeaf, stepSquirrel, writeClimber,
  type Leaf, type Squirrel, type TreeLite,
} from "../props/ambientMath";
import { planHunt, swoop, type Hunt } from "../props/hunt";
import { writeMatrix } from "../props/instanceLod";
import { animateSquirrel, newSquirrelAnim, SQUIRREL_PARTS, writeSquirrelParts } from "../props/squirrelAnim";
import { makeGroundTest } from "../props/streetProps";
import { drawnTrees, leafColor, treeTrunks } from "../world/trees";
import { SQUIRREL_BUILDS, squirrelInstanceMesh, squirrelParts } from "../world/squirrelMesh";
import { skyState } from "../world/sky";
import { buildAmbientMeshes } from "../world/ambientMeshes";

const A = CONFIG.ambient;
type HeightAt = (x: number, z: number) => number;
const FAR = -1000; // parked leaves sit far below the world with zero scale

// Squirrels, birds and falling leaves around the player. Thin-instance meshes: one per squirrel build (posed in the vertex shader), plus birds and leaves.
export class AmbientLife implements System {
  private rng = mulberry32(A.seed);
  private squirrels: Squirrel[] = Array.from({ length: A.squirrelCount }, () => newSquirrel(this.rng));
  private leaves: (Leaf | null)[] = new Array<Leaf | null>(A.leafCount).fill(null);
  private near: TreeLite[] = [];
  private nearTimer = 10;
  private t = 0;
  private meshes: ReturnType<typeof buildAmbientMeshes>;
  private rabbits = Array.from({ length: A.rabbitCount }, () => newSquirrel(this.rng));
  private rabbitBuffer = new Float32Array(16 * A.rabbitCount);
  private hunt: Hunt | null = null;
  private nextHunt: number = A.huntFirst;
  // Squirrel i uses build i % n at slot floor(i / n) of that build's buffer.
  private builds = A.squirrelBuilds.map((b) => {
    const slots = Math.ceil(A.squirrelCount / A.squirrelBuilds.length);
    return { matrices: new Float32Array(16 * slots), parts: new Float32Array(12 * SQUIRREL_PARTS * slots), joints: squirrelParts(SQUIRREL_BUILDS[b]!), scale: SQUIRREL_BUILDS[b]!.scale * A.squirrelScale };
  });
  private anims = this.squirrels.map((_, i) => newSquirrelAnim(i));
  private squirrelMeshes: Mesh[];
  private bBuf = new Float32Array(16 * A.birdCount);
  private lBuf = new Float32Array(16 * A.leafCount);
  private cBuf = new Float32Array(4 * A.leafCount).fill(1);
  private center = { x: 0, z: 0 };
  private started = false;
  /** True inside a building. Defaults to open ground until footprints load. */
  private blocked: (x: number, z: number) => boolean = () => false;
  setBuildings(inBuilding: (x: number, z: number) => boolean): void { this.blocked = inBuilding; }
  /** Straight line from a to b crosses no building (sampled every ~1 m). */
  private pathClear(ax: number, az: number, bx: number, bz: number): boolean {
    const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, bz - az)));
    for (let k = 1; k <= n; k++) if (this.blocked(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n)) return false;
    return true;
  }

  constructor(
    scene: Scene, private trees: readonly TreeLite[], private heightAt: HeightAt,
    private player: () => { x: number; z: number }, private hour: () => number,
  ) {
    this.meshes = buildAmbientMeshes(scene);
    this.squirrelMeshes = this.builds.map((b, i) => squirrelInstanceMesh(scene, A.squirrelBuilds[i]!, `ambientSquirrel${i}`, b.parts));
    ([...this.squirrelMeshes.map((m, i) => [m, this.builds[i]!.matrices] as const), [this.meshes.bird, this.bBuf], [this.meshes.leaf, this.lBuf]] as const)
      .forEach(([m, b]) => m.thinInstanceSetBuffer("matrix", b, 16, false));
    this.meshes.rabbit.thinInstanceSetBuffer("matrix", this.rabbitBuffer, 16, false);
    this.meshes.leaf.thinInstanceSetBuffer("color", this.cBuf, 4, false);
  }

  update(dt: number): void {
    dt = Math.min(dt, 0.1);
    this.t += dt;
    const p = this.player();
    if (!this.started) { this.started = true; this.center = { ...p }; }
    this.nearTimer += dt;
    if (this.nearTimer >= 1) { this.nearTimer = 0; this.near = nearbyTrees(this.trees, p.x, p.z, A.radius); }
    this.updateHunt(p);
    this.updateSquirrels(dt, p);
    this.updateRabbits(dt, p);
    this.updateBirds(dt, p);
    this.updateLeaves(dt);
  }

  private updateRabbits(dt: number, p: { x: number; z: number }): void {
    const ctx = { px: p.x, pz: p.z, rng: this.rng, blocked: this.blocked, findTree: () => null };
    const params = { ...A, speed: A.rabbitSpeed, fleeSpeed: A.rabbitFlee, boltDist: A.rabbitBolt };
    this.rabbits.forEach((old, i) => {
      const r = this.rabbits[i] = stepSquirrel(old, dt, ctx, params);
      if (r.state === "gone") { writeMatrix(this.rabbitBuffer, i, 0, FAR, 0, 0, 0, 0, 0); return; }
      const moving = r.x !== old.x || r.z !== old.z;
      const bounce = moving ? Math.abs(Math.sin((this.t + i) * Math.PI * A.rabbitHopHz)) : 0;
      const hop = bounce * A.rabbitHopHeight * (r.state === "flee" ? 1.5 : 1);
      const nibble = !moving && r.state === "idle" ? -0.15 * (1 + Math.sin(this.t * 5 + i)) : 0;
      writeMatrix(this.rabbitBuffer, i, r.x, this.heightAt(r.x, r.z) + hop, r.z, r.heading, 1, 1, 1, nibble);
    });
    this.meshes.rabbit.thinInstanceBufferUpdated("matrix");
  }

  private updateHunt(p: { x: number; z: number }): void {
    if (this.hunt && this.t - this.hunt.start >= A.huntDuration) this.hunt = null;
    if (!this.hunt && this.t >= this.nextHunt) {
      const night = !birdsAbroad(skyState(this.hour()).elevationDeg, A);
      this.hunt = planHunt(this.t, night, p, this.squirrels, this.pathClear.bind(this));
      this.nextHunt = this.t + (this.hunt ? A.huntInterval : A.huntDuration);
    }
    this.meshes.owl.isVisible = this.hunt?.owl === true;
    this.meshes.falcon.isVisible = this.hunt?.owl === false;
    if (!this.hunt) return;
    const m = this.hunt.owl ? this.meshes.owl : this.meshes.falcon;
    const b = swoop(this.hunt, this.t);
    m.position.set(b.x, this.heightAt(b.x, b.z) + b.height, b.z);
    m.rotation.set(-b.pitch, this.hunt.yaw, 0);
  }

  private updateSquirrels(dt: number, p: { x: number; z: number }): void {
    const ctx = {
      px: p.x, pz: p.z, rng: this.rng, blocked: this.blocked, groundAt: this.heightAt,
      // only trees the squirrel can reach without crossing a building
      findTree: (x: number, z: number) => nearestTree(this.near.filter((t) => t.trunk && Math.hypot(t.x - x, t.z - z) <= A.treeSearch && this.pathClear(x, z, t.x, t.z)), x, z, A.treeSearch),
    };
    const n = this.builds.length;
    const bird = this.hunt && swoop(this.hunt, this.t);
    this.squirrels.forEach((s0, i) => {
      const alarm = bird && Math.hypot(s0.x - bird.x, s0.z - bird.z, bird.height) < A.huntAlarm;
      const danger = alarm ? { ...ctx, px: bird.x, pz: bird.z } : ctx;
      const s = (this.squirrels[i] = stepSquirrel(s0, dt, danger, alarm ? { ...A, boltDist: A.huntAlarm } : A)), { matrices, parts, joints, scale } = this.builds[i % n]!, slot = Math.floor(i / n), anim = this.anims[i]!;
      if (s.state === "gone") { writeMatrix(matrices, slot, 0, FAR, 0, 0, 0, 0, 0); return; }
      const moved = Math.hypot(s.x - s0.x, s.z - s0.z), jumped = moved > 1; // respawned
      if (jumped) anim.yaw = s.heading;
      const speed = dt > 0 && !jumped ? (s0.state === "climb" ? Math.hypot(s.climbY - s0.climbY, moved) : moved) / dt : 0;
      animateSquirrel(anim, s, speed, s === s0, dt);
      writeSquirrelParts(anim.pose, joints, parts, slot * SQUIRREL_PARTS * 12);
      if (s.state === "climb") { writeClimber(matrices, slot, s, A.mountR, scale); return; }
      const ax = Math.sin(anim.yaw) * 0.12, az = Math.cos(anim.yaw) * 0.12, slope = Math.atan2(this.heightAt(s.x + ax, s.z + az) - this.heightAt(s.x - ax, s.z - az), 0.24);
      writeMatrix(matrices, slot, s.x, this.heightAt(s.x, s.z), s.z, anim.yaw, scale, scale, scale, slope);
    });
    for (const m of this.squirrelMeshes) m.thinInstanceBufferUpdated("matrix");
  }

  private updateBirds(dt: number, p: { x: number; z: number }): void {
    const on = birdsAbroad(skyState(this.hour()).elevationDeg, A);
    const m = this.meshes.bird;
    if (m.isVisible !== on) m.isVisible = on;
    if (!on) return;
    const k = Math.min(1, dt * 0.5); // the flock center lags the player so it drifts rather than snaps
    this.center.x += (p.x - this.center.x) * k;
    this.center.z += (p.z - this.center.z) * k;
    for (let i = 0; i < A.birdCount; i++) {
      const b = birdPose(i, this.t, this.center.x, this.center.z, A);
      writeMatrix(this.bBuf, i, b.x, b.y, b.z, b.yaw, A.birdSize, A.birdSize * b.flap, A.birdSize);
    }
    m.thinInstanceBufferUpdated("matrix");
  }

  private updateLeaves(dt: number): void {
    const p = this.player();
    const inReach = (x: number, z: number) => Math.hypot(x - p.x, z - p.z) <= A.leafRadius;
    const pool = this.near.filter((t) => Math.hypot(t.x - p.x, t.z - p.z) <= A.leafRadius + t.crownRadius); // any leafy crown reaching into range
    const spawn = (stagger: boolean): Leaf | null => {
      const tree = pool[Math.floor(this.rng() * pool.length)];
      const leaf = tree ? spawnLeaf(tree, this.heightAt(tree.x, tree.z), this.rng, stagger ? this.rng() : 1) : null;
      return leaf && inReach(leaf.x, leaf.z) ? leaf : null;
    };
    this.leaves.forEach((l0, i) => {
      let l = l0 ?? (this.t < 1 || this.rng() < A.leafRefill * dt ? spawn(this.t < 1) : null); // idle slots refill gradually so leaves do not fall in waves
      if (l && l0) {
        const r = stepLeaf(l, dt, this.heightAt(l.x, l.z), A);
        l = r.landed || !inReach(r.leaf.x, r.leaf.z) ? null : r.leaf;
      }
      this.leaves[i] = l;
      if (l?.color) this.cBuf.set(l.color, i * 4);
      if (l) writeMatrix(this.lBuf, i, l.x, l.y, l.z, l.phase, A.leafSize, 1, A.leafSize, Math.sin(l.phase * 1.7) * 1.4); // tumble, a level leaf is edge-on and invisible
      else writeMatrix(this.lBuf, i, 0, FAR, 0, 0, 0, 0, 0);
    });
    this.meshes.leaf.thinInstanceBufferUpdated("matrix");
    this.meshes.leaf.thinInstanceBufferUpdated("color");
  }

  dispose(): void { [...this.squirrelMeshes, this.meshes.rabbit, this.meshes.owl, this.meshes.falcon, this.meshes.bird, this.meshes.leaf].forEach((m) => m.dispose()); }
}

export async function loadAmbientLife(
  scene: Scene, heightAt: HeightAt, player: () => { x: number; z: number }, hour: () => number,
): Promise<AmbientLife> {
  let trees: Parameters<typeof drawnTrees>[0] = [], buildings: { id: string; footprint: [number, number][] }[] = [], roads: Parameters<typeof drawnTrees>[2] = [];
  try {
    trees = (await worldJson<{ trees: typeof trees }>("trees.json")).trees;
  } catch { /* no trees: squirrels just run off, no leaves */ }
  try {
    buildings = await worldJson("buildings.json");
  } catch { /* no buildings: nothing to keep squirrels out of */ }
  try { roads = await worldJson("paths.json"); } catch { /* the trees ignore them too */ }
  // The same list the renderer draws, or squirrels run up trees that are not there. Shrubs are planted as short trees.
  const drawn = trees.length ? drawnTrees(trees, buildings, roads) : [], trunks = treeTrunks(drawn, heightAt), size = CONFIG.trees.sizeMul;
  const life = new AmbientLife(scene, drawn.filter((t) => t.height >= 3)
    .map((t) => ({ ...t, color: leafColor(t), height: t.height * size, crownRadius: t.crownRadius * size, trunk: trunks.get(t) })), heightAt, player, hour);
  life.setBuildings(makeGroundTest(buildings.map((b) => b.footprint), [], 0).inBuilding);
  return life;
}
