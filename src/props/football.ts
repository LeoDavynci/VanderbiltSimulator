// The football of the field goal game: a stitched ball on a tee, its shadow on the turf and the streak it leaves in the air.
import { Color3, Mesh, MeshBuilder, Quaternion, StandardMaterial, TrailMesh, TransformNode, Vector3, VertexBuffer, type AbstractMesh, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { Flight, Spot } from "../modes/kick";
import { vertexColorMaterial } from "../player/avatar";

type Point = { readonly x: number; readonly y: number; readonly z: number };
const K = CONFIG.fieldGoal, B = K.ball;
const LEATHER = [0.45, 0.21, 0.1], WHITE = [0.95, 0.93, 0.88], RUBBER = [0.95, 0.45, 0.08];

const paint = (m: Mesh, color: (y: number) => readonly number[]): Mesh => {
  const p = m.getVerticesData(VertexBuffer.PositionKind)!;
  m.setVerticesData(VertexBuffer.ColorKind, Array.from({ length: p.length / 3 }, (_, i) => [...color(p[i * 3 + 1]!), 1]).flat());
  return m;
};

/** Pointed ends on y, a white band near each, laces on +z. */
function ballMesh(scene: Scene): Mesh {
  const L = B.halfLength, R = B.radius, arc = (L * L + R * R) / (2 * R); // two arcs meeting at the points
  const band = [0.6 * L, 0.72 * L], width = (y: number): number => Math.sqrt(arc * arc - y * y) - arc + R;
  const ys = [...Array.from({ length: 17 }, (_, i) => -L + (i / 8) * L), ...[-1, 1].flatMap((s) => band.flatMap((b) => [s * b - 5e-4, s * b + 5e-4]))].sort((a, b) => a - b);
  const skin = paint(MeshBuilder.CreateLathe("football", { shape: ys.map((y) => new Vector3(Math.max(width(y), 0.004), y, 0)), tessellation: 16, sideOrientation: Mesh.DOUBLESIDE }, scene),
    (y) => (Math.abs(y) > band[0]! && Math.abs(y) < band[1]! ? WHITE : LEATHER));
  const box = (w: number, h: number, y: number): Mesh => {
    const m = MeshBuilder.CreateBox("lace", { width: w, height: h, depth: 0.008 }, scene);
    m.position.set(0, y, width(y));
    m.bakeCurrentTransformIntoVertices();
    return paint(m, () => WHITE);
  };
  return Mesh.MergeMeshes([skin, box(0.007, 0.1, 0), ...[-0.036, -0.012, 0.012, 0.036].map((y) => box(0.036, 0.007, y))], true)!;
}

/** Draws a Flight whose local axes have their origin at at() and look along yaw. */
export class Football {
  private readonly root: TransformNode;
  private readonly ball: AbstractMesh;
  private readonly tee: AbstractMesh;
  private readonly shadow: Mesh;
  private trail: TrailMesh | null = null;
  private readonly along = new Vector3();
  private readonly turn = new Quaternion();

  /** like: another one to draw this one with, in the same draw calls. It must outlive this one. */
  constructor(private readonly scene: Scene, private readonly like?: Football) {
    this.root = new TransformNode("footballSpot", scene);
    if (like) {
      this.ball = (like.ball as Mesh).createInstance("football");
      this.tee = (like.tee as Mesh).createInstance("footballTee");
      this.shadow = like.shadow.clone("footballShadow", null);
      for (const m of [this.ball, this.tee, this.shadow]) { m.parent = this.root; m.isPickable = false; m.setEnabled(true); }
      this.hide();
      return;
    }
    this.ball = ballMesh(scene);
    this.tee = paint(MeshBuilder.CreateCylinder("footballTee", { height: B.teeY - B.halfLength + 0.02, diameterTop: 0.055, diameterBottom: 0.11, tessellation: 12 }, scene), () => RUBBER);
    const mat = vertexColorMaterial(scene, "football");
    this.shadow = MeshBuilder.CreateDisc("footballShadow", { radius: K.shadow.radius, tessellation: 20 }, scene);
    const dark = new StandardMaterial("footballShadow", scene);
    dark.disableLighting = true;
    dark.diffuseColor = dark.emissiveColor = Color3.Black();
    dark.alpha = K.shadow.alpha;
    this.shadow.material = dark;
    this.shadow.rotation.x = Math.PI / 2;
    for (const m of [this.ball, this.tee]) { m.material = mat; m.parent = this.root; }
    for (const m of [this.ball, this.tee, this.shadow]) m.isPickable = false;
    this.shadow.parent = this.root;
    this.hide();
  }

  /** Origin and heading of the local axes. */
  frame(x: number, y: number, z: number, yaw: number): void {
    this.root.position.set(x, y, z);
    this.root.rotation.y = yaw;
  }

  /** Down on its tee. */
  place(s: Spot): void {
    this.endTrail();
    this.root.setEnabled(true);
    this.tee.setEnabled(true);
    this.ball.rotationQuaternion = null;
    this.tee.position.set(s.x, (B.teeY - B.halfLength + 0.02) / 2, s.z);
    this.ball.rotation.set(B.lean, 0, 0);
    this.ball.position.set(s.x, B.teeY, s.z);
    this.shade(0);
  }

  /** Draw the ball in flight. The streak starts at the first call after place(). */
  show(f: Flight, floor: number): void {
    this.ball.position.set(f.p.x, f.p.y, f.p.z);
    this.ball.rotation.x = f.spin;
    if (f.v.x || f.v.z) this.ball.rotation.y = Math.atan2(f.v.x, Math.abs(f.v.z) || 1e-3); // tumbles along its way, without turning round when it bounces back
    this.shade(floor);
    if (!f.result) this.streak(); // once the call is made the streak may end, and must stay ended
    if (f.result && f.p.y < floor + 2 * B.halfLength) this.endTrail(); // no streak along the ground
  }

  /** Anywhere, without a tee: lengthwise along a direction, turned about it by spin, with a streak behind it or not. floor: for the shadow. */
  put(p: Point, along: Point, spin: number, floor: number, streak: boolean): void {
    this.root.setEnabled(true);
    this.tee.setEnabled(false);
    this.ball.position.set(p.x, p.y, p.z);
    const turn = (this.ball.rotationQuaternion ??= new Quaternion());
    Quaternion.FromUnitVectorsToRef(Vector3.UpReadOnly, this.along.set(along.x, along.y, along.z).normalize(), turn);
    turn.multiplyInPlace(Quaternion.RotationAxisToRef(Vector3.UpReadOnly, spin, this.turn));
    this.shade(floor);
    if (streak) this.streak(); else this.endTrail();
  }

  private streak(): void {
    if (this.trail) return;
    this.ball.computeWorldMatrix(true);
    this.trail = new TrailMesh("footballTrail", this.ball, this.scene, { diameter: K.trail.width, length: K.trail.length, sections: 5, doNotTaper: false });
    const mat = new StandardMaterial("footballTrail", this.scene), [r, g, b] = K.trail.color;
    mat.disableLighting = true;
    mat.emissiveColor = new Color3(r, g, b);
    mat.alpha = K.trail.alpha;
    this.trail.material = mat;
    this.trail.isPickable = false;
  }

  get position(): Vector3 { return this.ball.getAbsolutePosition(); }

  hide(): void { this.endTrail(); this.root.setEnabled(false); }

  private endTrail(): void {
    this.trail?.dispose(false, true);
    this.trail = null;
  }

  private shade(floor: number): void {
    const p = this.ball.position, up = Math.max(0, p.y - floor), show = up < K.shadow.fadeM && Number.isFinite(floor);
    this.shadow.setEnabled(show);
    this.shadow.position.set(p.x, floor + 0.07, p.z); // over the painted lines
    this.shadow.visibility = 1 - up / K.shadow.fadeM;
    this.shadow.scaling.setAll(1 + (2 * up) / K.shadow.fadeM);
  }

  dispose(): void { this.endTrail(); this.root.dispose(false, !this.like); }
}
