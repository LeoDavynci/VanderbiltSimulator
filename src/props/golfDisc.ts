// The flying disc of the lawn game: the disc, its shadow on the grass, the streak behind it and the dots that show how a throw will start.
import { Color3, Mesh, MeshBuilder, Quaternion, StandardMaterial, TrailMesh, Vector3, VertexBuffer, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { V3 } from "../modes/snow";
import { vertexColorMaterial } from "../player/avatar";
import { PropSet } from "../systems/crowdProps";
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
  private readonly mesh: Mesh;
  private readonly shadow: Mesh;
  private readonly dots: PropSet;
  private trail: TrailMesh | null = null;
  private readonly tip = new Quaternion();
  private readonly spun = new Quaternion();

  constructor(private readonly scene: Scene) {
    this.mesh = discMesh(scene);
    this.shadow = ballShadow(scene);
    const dot = MeshBuilder.CreateSphere("discPreview", { diameter: K.preview.r * 2, segments: 6 }, scene), mat = new StandardMaterial("discPreview", scene);
    mat.disableLighting = true;
    mat.emissiveColor = Color3.White();
    mat.alpha = 0.6;
    dot.material = mat;
    this.dots = new PropSet(dot, K.preview.dots);
    dot.setEnabled(false);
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

  /** Dots along the start of a throw, or none. */
  preview(points: readonly V3[]): void {
    this.dots.mesh.setEnabled(points.length > 0);
    if (points.length) this.dots.set(points.map((p, i) => ({ ...p, yaw: 0, scale: 1 - 0.6 * i / points.length })));
  }

  dispose(): void { this.endTrail(); this.mesh.dispose(false, true); this.shadow.dispose(false, true); this.dots.mesh.dispose(false, true); }
}
