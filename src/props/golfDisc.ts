// The flying disc of the lawn game: the disc, its shadow on the grass, the streak behind it and the line that shows where a throw will go.
import { Color3, Constants, Mesh, MeshBuilder, Quaternion, StandardMaterial, TrailMesh, Vector3, VertexBuffer, type AbstractMesh, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { V3 } from "../modes/snow";
import { vertexColorMaterial } from "../player/avatar";
import { ballShadow } from "../world/basketballMesh";

const K = CONFIG.discGolf, R = K.disc.r, H = K.disc.thick;
const GOLD = [0.98, 0.72, 0.12], DARK = [0.1, 0.09, 0.08], CREAM = [0.98, 0.94, 0.82];

/** A driver: a low dome with a blunt rim, hollow underneath. The stamp is off center on purpose, so the spin shows. */
function discMesh(scene: Scene): Mesh {
  const shape = [[0, H / 2], [0.35, H * 0.49], [0.62, H * 0.42], [0.82, H * 0.24], [0.96, 0], [1, -H * 0.18], [0.95, -H / 2], [0.86, -H / 2], [0.84, H * 0.08], [0.6, H * 0.26], [0, H * 0.32]] as const;
  const m = MeshBuilder.CreateLathe("golfDisc", { shape: shape.map(([r, y]) => new Vector3(Math.max(r * R, 1e-4), y, 0)), tessellation: 32, sideOrientation: Mesh.DOUBLESIDE }, scene);
  const p = m.getVerticesData(VertexBuffer.PositionKind)!;
  m.setVerticesData(VertexBuffer.ColorKind, Array.from({ length: p.length / 3 }, (_, i) => {
    const x = p[i * 3]! / R, z = p[i * 3 + 2]! / R, r = Math.hypot(x, z), a = Math.atan2(z, x);
    return [...(r > 0.9 ? DARK : r > 0.3 && r < 0.84 && Math.abs(a) < 0.75 ? DARK : r > 0.3 && r < 0.84 && Math.abs(Math.abs(a) - Math.PI) < 0.35 ? CREAM : GOLD), 1];
  }).flat());
  const mat = vertexColorMaterial(scene, "golfDisc");
  mat.backFaceCulling = false;
  mat.emissiveColor = new Color3(0.12, 0.09, 0.03); // easy to follow in the shade
  m.material = mat;
  m.isPickable = false;
  m.layerMask = CONFIG.render.sharedLayerMask;
  m.rotationQuaternion = Quaternion.Identity();
  m.setEnabled(false);
  return m;
}

export class GolfDisc {
  private readonly mesh: AbstractMesh;
  private readonly shadow: Mesh;
  private aim: { line: Mesh; ring: Mesh; mat: StandardMaterial } | null = null;
  private trail: TrailMesh | null = null;
  private readonly tip = new Quaternion();
  private readonly spun = new Quaternion();

  /** like: another one to draw this one with, in the same draw calls. It must outlive this one. */
  constructor(private readonly scene: Scene, private readonly like?: GolfDisc) {
    if (like) {
      this.mesh = (like.mesh as Mesh).createInstance("golfDisc");
      this.mesh.rotationQuaternion = Quaternion.Identity();
      this.mesh.isPickable = false;
      this.mesh.layerMask = CONFIG.render.sharedLayerMask;
      this.shadow = like.shadow.clone("discShadow", null);
      this.hide();
      return;
    }
    this.mesh = discMesh(scene);
    this.shadow = ballShadow(scene);
  }

  /** The preview, made the first time someone winds up. */
  private aimLine(): NonNullable<GolfDisc["aim"]> {
    if (this.aim) return this.aim;
    const mat = new StandardMaterial("discPreview", this.scene);
    mat.disableLighting = true;
    mat.emissiveColor = Color3.White();
    mat.alpha = K.preview.alpha;
    mat.depthFunction = Constants.ALWAYS; // over the player and the leaves, or a throw to the left hides behind their head
    const line = this.tube(Array.from({ length: K.preview.points }, (_, i) => new Vector3(0, 0, i)));
    const ring = MeshBuilder.CreateTorus("discLanding", { diameter: K.preview.ring * 2, thickness: K.preview.ringThick, tessellation: 32 }, this.scene);
    for (const m of [line, ring]) { m.material = mat; m.isPickable = false; m.alwaysSelectAsActiveMesh = true; m.layerMask = CONFIG.render.sharedLayerMask; }
    line.setEnabled(false);
    return (this.aim = { line, ring, mat });
  }

  /** up is the way the top faces, turn how far round it has spun, floor the ground under it. */
  show(at: V3, up: V3, turn: number, floor: number, size = 1): void {
    const m = this.mesh, dir = new Vector3(up.x, up.y, up.z);
    m.setEnabled(true);
    m.position.set(at.x, at.y, at.z);
    m.scaling.setAll(size);
    Quaternion.FromUnitVectorsToRef(Vector3.UpReadOnly, dir, this.tip);
    Quaternion.RotationAxisToRef(Vector3.UpReadOnly, turn, this.spun);
    this.tip.multiplyToRef(this.spun, m.rotationQuaternion!);
    const high = Math.max(0, at.y - floor);
    this.shadow.setEnabled(high < K.shadowM);
    this.shadow.position.set(at.x, floor + 0.03, at.z);
    this.shadow.scaling.setAll(0.85 + high * 0.12);
    this.shadow.visibility = 1 - high / K.shadowM;
  }

  hide(): void { this.endTrail(); this.mesh.setEnabled(false); this.shadow.setEnabled(false); }

  startTrail(): void {
    this.endTrail();
    this.mesh.computeWorldMatrix(true);
    this.trail = new TrailMesh("discTrail", this.mesh, this.scene, { diameter: K.trail.width, length: K.trail.length, sections: 4, doNotTaper: false });
    const mat = new StandardMaterial("discTrail", this.scene), [r, g, b] = K.trail.color;
    mat.disableLighting = true;
    mat.emissiveColor = new Color3(r, g, b);
    mat.alpha = K.trail.alpha;
    this.trail.material = mat;
    this.trail.isPickable = false;
  }

  endTrail(): void { this.trail?.dispose(false, true); this.trail = null; }

  private tube(path: Vector3[], instance?: Mesh): Mesh {
    const V = K.preview;
    return MeshBuilder.CreateTube("discPreview", { path, tessellation: 6, updatable: true, instance, radiusFunction: (i) => V.r + V.perM * Vector3.Distance(path[0]!, path[i]!) }, this.scene);
  }

  /** The line a throw will take, with a ring where it comes down on the grass, or nothing. */
  preview(way: { points: readonly V3[]; lands: boolean } | null): void {
    const show = !!way && way.points.length > 1;
    if (!show) { this.aim?.line.setEnabled(false); this.aim?.ring.setEnabled(false); return; }
    const { line, ring } = this.aimLine();
    line.setEnabled(true);
    ring.setEnabled(way.lands);
    const p = way.points, n = K.preview.points, end = p[p.length - 1]!;
    this.tube(Array.from({ length: n }, (_, i) => { // the same number of points however long the flight is, which an update needs
      const at = i / (n - 1) * (p.length - 1), a = p[Math.floor(at)]!, b = p[Math.ceil(at)]!, k = at % 1;
      return new Vector3(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k);
    }), line);
    ring.position.set(end.x, end.y + 0.02, end.z);
  }

  /** Only the ring, on the ground where one is coming down. */
  mark(at: V3): void { const { ring } = this.aimLine(); ring.setEnabled(true); ring.position.set(at.x, at.y + 0.02, at.z); }

  dispose(): void { this.endTrail(); this.mesh.dispose(false, !this.like); this.shadow.dispose(false, !this.like); this.aim?.line.dispose(); this.aim?.ring.dispose(); this.aim?.mat.dispose(); }
}
