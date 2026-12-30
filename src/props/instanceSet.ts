import { Matrix, Scene, Vector3, type Camera, type Material, type Mesh } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { dropCpuCopy, isLite } from "../core/gpuMemory";
import type { Colliders } from "./colliders";
import type { System } from "../core/game";
import { fragmentTemplates, spawnInstanceFragments } from "./instanceFragments";
import { allocBuckets, bucketInstances, faceCamera, indexInstances, screenCone, type Buckets, type ViewCone } from "./instanceLod";
import { needsShadowTwin } from "../systems/shadowRules";
import { isHyper } from "../world/hyperMaterial";

export interface InstanceSetOptions { farDist: readonly number[]; nearRadius: number; cosHalf: number; refillSec: number; billboardLast?: boolean; breakup?: { level: number; span: number; material?: Material } }

/** How far a small prop is drawn: nearer on phones. */
export const propFar = (scene: Scene, farDist: readonly number[]): readonly number[] => isLite(scene) ? farDist.map((d) => d * CONFIG.lite.propFar) : farDist;

const RAD = Math.PI / 180, now = new Vector3();

/** The box round all levels at unit size, as wide in x as in z since the last level turns to the camera. */
function unitShape(levels: readonly Mesh[]): Pick<ViewCone, "center" | "half"> {
  const boxes = levels.map((m) => m.getBoundingInfo().boundingBox), side = Math.max(...boxes.flatMap(({ minimum: a, maximum: b }) => [-a.x, b.x, -a.z, b.z]));
  const low = Math.min(...boxes.map((b) => b.minimum.y)), high = Math.max(...boxes.map((b) => b.maximum.y));
  return { center: { x: 0, y: (low + high) / 2, z: 0 }, half: { x: side, y: (high - low) / 2, z: side } };
}

/** A copy of a level that only the shadow map draws. */
function shadowTwin(level: Mesh): Mesh {
  const twin = level.clone(`propShadow_${level.name}`);
  twin.makeGeometryUnique(); // thin-instance buffers belong to the geometry
  twin.layerMask = 0;
  return twin;
}

/** Owns one mesh per LOD level (levels[0] is the most detailed) and re-buckets all instances a few times a second. */
export class InstanceSet implements System {
  private buckets: Buckets;
  private readonly shadowBuckets: Buckets;
  private readonly shape: Pick<ViewCone, "center" | "half"> | null;
  private lastCone: number | null = null;
  private nearby: ReturnType<typeof indexInstances>;
  private timer: number;
  private readonly refillInterval: number;
  private readonly lastCamPos = new Vector3(Infinity, Infinity, Infinity);
  private readonly lastCamFwd = new Vector3(0, 0, 1);
  private blasted = new Set<number>();
  private templates?: ReturnType<typeof fragmentTemplates>;

  /** Level meshes become thin-instance hosts and must not be reused elsewhere. */
  constructor(private scene: Scene, readonly levels: Mesh[], private matrices: Float32Array, private colors: Float32Array, private opts: InstanceSetOptions, /** What casts the shadows of the first levels. The shadow map is reused while the camera turns, so these stay in all around it. */ private shadowLevels: readonly Mesh[] = []) {
    if (levels.length !== opts.farDist.length) throw new Error("InstanceSet: need one far distance per level");
    if (isLite(scene)) this.opts = opts = { ...opts, nearRadius: CONFIG.lite.nearRadius, cosHalf: CONFIG.lite.cosHalf };
    this.nearby = indexInstances(matrices);
    this.buckets = allocBuckets(matrices.length / 16, levels.length);
    if (!isLite(scene) && !shadowLevels.length) this.shadowLevels = shadowLevels = levels.filter((m) => needsShadowTwin(m.name)).map(shadowTwin); // phones have no shadows
    this.shadowBuckets = allocBuckets(matrices.length / 16, shadowLevels.length);
    this.shape = isHyper(scene) || opts.cosHalf <= -1 || opts.nearRadius === Infinity ? null : unitShape(levels); // all around where a set asks for it, and in Hyper, whose water mirrors see what the camera does not
    levels.forEach((m, k) => {
      this.initLevel(m, this.buckets.matrices[k]!);
      m.thinInstanceSetBuffer("color", this.buckets.colors[k]!, 4, false);
    });
    shadowLevels.forEach((m, k) => this.initLevel(m, this.shadowBuckets.matrices[k]!));
    if (!opts.breakup) for (const m of [...levels, ...shadowLevels]) dropCpuCopy(m); // fragments are cut from the shape of a level
    const refillMul = (scene.metadata as { propRefillMul?: number } | null)?.propRefillMul ?? 1;
    this.refillInterval = opts.refillSec * refillMul;
    this.timer = this.refillInterval; // refill on the first update
  }

  private initLevel(m: Mesh, matrices: Float32Array): void {
    m.alwaysSelectAsActiveMesh = true; // culling is done in refill
    m.isPickable = false;
    m.freezeWorldMatrix(); // thin-instance host sits at origin; only instance buffers change
    m.thinInstanceSetBuffer("matrix", matrices, 16, false);
    m.thinInstanceCount = 0;
    m.isVisible = false; // Babylon renders an empty thin-instance host as an ordinary mesh
  }

  update(dt: number): void {
    this.timer += dt;
    if (this.timer >= this.refillInterval || this.viewLeft()) { this.timer = 0; this.refill(); }
  }

  /** The cone round the screen of the camera now, or null to draw all around it. */
  private cone(cam: Camera): number | null {
    return this.shape && screenCone(cam.fov, this.scene.getEngine().getAspectRatio(cam), CONFIG.props.view.marginDeg * RAD);
  }

  /** The camera sees past the margin of the last refill. */
  private viewLeft(): boolean {
    const cam = this.scene.activeCamera, V = CONFIG.props.view;
    if (!cam || this.lastCone === null) return false;
    cam.getWorldMatrix().getRow(2)!.toVector3().normalizeToRef(now); // also brings globalPosition up to date
    const turned = Math.acos(Math.min(1, Vector3.Dot(now, this.lastCamFwd)));
    return turned + (this.cone(cam) ?? Math.PI) - this.lastCone > V.marginDeg * RAD || Vector3.DistanceSquared(cam.globalPosition, this.lastCamPos) > V.marginM ** 2;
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
    const f = cam.getForwardRay(1).direction, p = cam.globalPosition, half = this.cone(cam);
    if (!force && Vector3.DistanceSquared(p, this.lastCamPos) < CONFIG.props.refillMoveEps ** 2 && Vector3.Dot(f, this.lastCamFwd) >= CONFIG.props.refillTurnDot && half === this.lastCone) return;
    this.lastCamPos.copyFrom(p);
    this.lastCamFwd.copyFrom(f);
    this.lastCone = half;
    const o = this.opts, b = this.buckets, fog = isLite(this.scene) && this.scene.fogMode === Scene.FOGMODE_LINEAR ? this.scene.fogEnd : Infinity;
    const farDist = fog === Infinity ? o.farDist : o.farDist.map((d) => Math.min(d, fog));
    bucketInstances(this.matrices, this.colors, p, f, farDist, o.nearRadius, o.cosHalf, b, this.nearby(p, farDist[farDist.length - 1] ?? 0),
      half === null ? null : { cos: Math.cos(half), sin: Math.sin(half), pad: CONFIG.props.view.marginM, ...this.shape! });
    const last = this.levels.length - 1;
    if (o.billboardLast) faceCamera(b.matrices[last]!, b.counts[last]!, p);
    for (let k = 0; k < this.levels.length; k++) {
      const m = this.levels[k]!;
      const count = b.counts[k]!;
      this.uploadLevel(m, b, k);
      if (count > 0) m.thinInstancePartialBufferUpdate("color", b.colors[k]!.subarray(0, count * 4), 0);
    }
    const s = this.shadowBuckets, shadowFar = farDist.slice(0, this.shadowLevels.length);
    if (!shadowFar.length) return;
    bucketInstances(this.matrices, this.colors, p, f, shadowFar, o.nearRadius, o.cosHalf, s, this.nearby(p, shadowFar[shadowFar.length - 1]!));
    this.shadowLevels.forEach((m, k) => this.uploadLevel(m, s, k));
  }

  private uploadLevel(m: Mesh, b: Buckets, k: number): void {
    const count = b.counts[k]!;
    m.thinInstanceCount = count;
    m.isVisible = count > 0;
    if (count > 0) m.thinInstancePartialBufferUpdate("matrix", b.matrices[k]!.subarray(0, count * 16), 0);
  }

  dispose(): void { for (const m of [...this.levels, ...this.shadowLevels]) m.dispose();
    this.templates?.forEach(({ mesh }) => mesh.dispose()); }
}
