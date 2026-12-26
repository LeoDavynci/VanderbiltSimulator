import { Matrix, Scene, Vector3, type Material, type Mesh } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { isLite } from "../core/gpuMemory";
import type { Colliders } from "./colliders";
import type { System } from "../core/game";
import { fragmentTemplates, spawnInstanceFragments } from "./instanceFragments";
import { allocBuckets, bucketInstances, faceCamera, indexInstances, type Buckets } from "./instanceLod";

export interface InstanceSetOptions { farDist: readonly number[]; nearRadius: number; cosHalf: number; refillSec: number; billboardLast?: boolean; breakup?: { level: number; span: number; material?: Material } }

/** How far a small prop is drawn: nearer on phones. */
export const propFar = (scene: Scene, farDist: readonly number[]): readonly number[] => isLite(scene) ? farDist.map((d) => d * CONFIG.lite.propFar) : farDist;

/** Owns one mesh per LOD level (levels[0] is the most detailed) and re-buckets all instances a few times a second. */
export class InstanceSet implements System {
  private buckets: Buckets;
  private nearby: ReturnType<typeof indexInstances>;
  private timer: number;
  private readonly refillInterval: number;
  private readonly lastCamPos = new Vector3(Infinity, Infinity, Infinity);
  private readonly lastCamFwd = new Vector3(0, 0, 1);
  private blasted = new Set<number>();
  private templates?: ReturnType<typeof fragmentTemplates>;

  /** Level meshes become thin-instance hosts and must not be reused elsewhere. */
  constructor(private scene: Scene, readonly levels: Mesh[], private matrices: Float32Array, private colors: Float32Array, private opts: InstanceSetOptions, private shadowLevels: readonly Mesh[] = []) {
    if (levels.length !== opts.farDist.length) throw new Error("InstanceSet: need one far distance per level");
    if (isLite(scene)) this.opts = opts = { ...opts, nearRadius: CONFIG.lite.nearRadius, cosHalf: CONFIG.lite.cosHalf };
    this.nearby = indexInstances(matrices);
    this.buckets = allocBuckets(matrices.length / 16, levels.length);
    levels.forEach((m, k) => {
      this.initLevel(m, k);
      m.thinInstanceSetBuffer("color", this.buckets.colors[k]!, 4, false);
    });
    shadowLevels.forEach((m, k) => this.initLevel(m, k));
    const refillMul = (scene.metadata as { propRefillMul?: number } | null)?.propRefillMul ?? 1;
    this.refillInterval = opts.refillSec * refillMul;
    this.timer = this.refillInterval; // refill on the first update
  }

  private initLevel(m: Mesh, k: number): void {
    m.alwaysSelectAsActiveMesh = true; // culling is done in refill
    m.isPickable = false;
    m.freezeWorldMatrix(); // thin-instance host sits at origin; only instance buffers change
    m.thinInstanceSetBuffer("matrix", this.buckets.matrices[k]!, 16, false);
    m.thinInstanceCount = 0;
    m.isVisible = false; // Babylon renders an empty thin-instance host as an ordinary mesh
  }

  update(dt: number): void {
    this.timer += dt;
    if (this.timer >= this.refillInterval) { this.timer = 0; this.refill(); }
  }

  /** Rebuild the draw index only when a temporary surface comes or goes. Keep every original transform. */
  cover(test?: (x: number, z: number) => boolean): void {
    this.nearby = indexInstances(this.matrices, test);
    this.refill(true);
  }

  /** Hide hit instances immediately, then return a callback that raises them back to their original position. */
  blast(x: number, z: number, radius: number, colliders: Colliders, emit?: (piece: Mesh) => void): ((progress: number) => void) | null {
    const hits: { offset: number; y: number; depth: number; restoreCollision: () => void }[] = [];
    const top = this.levels[0]!.getBoundingInfo().boundingBox.maximum.y;
    for (let i = 0; i < this.matrices.length; i += 16) {
      const px = this.matrices[i + 12]!, y = this.matrices[i + 13]!, pz = this.matrices[i + 14]!;
      if (this.blasted.has(i + 13) || !Number.isFinite(y) || Math.hypot(px - x, pz - z) > radius) continue;
      const offset = i + 13;
      const depth = Math.max(0, top * this.matrices[i + 5]!) + CONFIG.meteor.scenerySkirt;
      const breakup = this.opts.breakup;
      if (emit && breakup) {
        const source = this.levels[breakup.level]!;
        this.templates ??= fragmentTemplates(source, breakup.span, breakup.material ?? source.material);
        spawnInstanceFragments(this.templates, Matrix.FromArray(this.matrices, i), emit);
      }
      this.blasted.add(offset);
      this.matrices[offset] = Infinity;
      hits.push({ offset, y, depth, restoreCollision: colliders.hideAt(px, pz) });
    }
    if (!hits.length) return null;
    this.refill(true);
    return (progress) => {
      for (const hit of hits) {
        this.matrices[hit.offset] = hit.y - hit.depth * (1 - progress);
        if (progress === 1) { this.blasted.delete(hit.offset); hit.restoreCollision(); }
      }
      if (progress === 1) this.refill(true);
    };
  }

  refill(force = false): void {
    const cam = this.scene.activeCamera;
    if (!cam) return;
    const p = cam.globalPosition, f = cam.getForwardRay(1).direction;
    if (!force && Vector3.DistanceSquared(p, this.lastCamPos) < CONFIG.props.refillMoveEps ** 2 && Vector3.Dot(f, this.lastCamFwd) >= CONFIG.props.refillTurnDot) return;
    this.lastCamPos.copyFrom(p);
    this.lastCamFwd.copyFrom(f);
    const o = this.opts, b = this.buckets, fog = isLite(this.scene) && this.scene.fogMode === Scene.FOGMODE_LINEAR ? this.scene.fogEnd : Infinity;
    const farDist = o.farDist.map((d) => Math.min(d, fog));
    bucketInstances(this.matrices, this.colors, p, f, farDist, o.nearRadius, o.cosHalf, b, this.nearby(p, farDist[farDist.length - 1] ?? 0));
    const last = this.levels.length - 1;
    if (o.billboardLast) faceCamera(b.matrices[last]!, b.counts[last]!, p);
    this.levels.forEach((m, k) => {
      this.uploadLevel(m, k);
      m.thinInstancePartialBufferUpdate("color", b.colors[k]!.subarray(0, b.counts[k]! * 4), 0);
    });
    this.shadowLevels.forEach((m, k) => this.uploadLevel(m, k));
  }

  private uploadLevel(m: Mesh, k: number): void {
    const count = this.buckets.counts[k]!;
    m.thinInstanceCount = count;
    m.isVisible = count > 0;
    m.thinInstancePartialBufferUpdate("matrix", this.buckets.matrices[k]!.subarray(0, count * 16), 0);
  }

  dispose(): void { for (const m of [...this.levels, ...this.shadowLevels]) m.dispose();
    this.templates?.forEach(({ mesh }) => mesh.dispose()); }
}
