import { Mesh, MeshBuilder, StandardMaterial, Color3, TransformNode, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { writeMatrix } from "../props/instanceLod";
import { vertexColorMaterial } from "../player/avatar";
import { buildCrankMeshes, buildRideMeshes } from "../world/vehicleMeshes";
import { pedalAt } from "../player/rideFit";
import type { RideKind } from "../player/avatarAnim";

const FAR = -1000;
export interface Prop { x: number; y: number; z: number; yaw: number; scale?: number; tint?: number } // tint: which of the blanket colors

/** One thin-instanced mesh holding up to `max` copies, each with its own tint. A set is one draw call however many it shows. */
export class PropSet {
  private m: Float32Array;
  constructor(readonly mesh: Mesh, readonly max: number) {
    this.m = new Float32Array(max * 16);
    mesh.thinInstanceSetBuffer("matrix", this.m, 16, false);
    mesh.isPickable = false;
    mesh.layerMask = CONFIG.render.sharedLayerMask;
    mesh.alwaysSelectAsActiveMesh = true;
    mesh.thinInstanceCount = 0;
    mesh.isVisible = false; // Babylon draws an empty thin instance host as an ordinary mesh
  }
  set(items: readonly Prop[]): void {
    const n = Math.min(items.length, this.max);
    if (!n && !this.mesh.thinInstanceCount) return; // still nothing to show: no upload
    for (let i = 0; i < n; i++) { const p = items[i]!; const k = p.scale ?? 1; writeMatrix(this.m, i, p.x, p.y, p.z, p.yaw, k, k, k); }
    this.mesh.thinInstanceCount = n;
    this.mesh.isVisible = n > 0;
    this.mesh.thinInstanceBufferUpdated("matrix");
  }
  dispose(): void { this.mesh.dispose(); }
}

export const BLANKETS: readonly (readonly [number, number, number])[] = [[0.85, 0.25, 0.25], [0.25, 0.45, 0.8], [0.95, 0.75, 0.2], [0.3, 0.65, 0.4], [0.7, 0.4, 0.75], [0.95, 0.5, 0.2]];
export const WOOD: readonly [number, number, number] = [0.55, 0.38, 0.22];

/** A box of size w x h x d with its base center at (x, y, z), for merging into one prop. */
function box(scene: Scene, w: number, h: number, d: number, x: number, y: number, z: number, rx = 0): Mesh {
  const m = MeshBuilder.CreateBox("b", { width: w, height: h, depth: d }, scene);
  m.position.set(x, y + h / 2, z); m.rotation.x = rx;
  return m;
}
const merged = (name: string, parts: Mesh[], mat: StandardMaterial): Mesh => { const m = Mesh.MergeMeshes(parts, true, true)!; m.name = name; m.material = mat; return m; };

/** Benches, lawn chairs, blankets (one set per color), volleyball nets, balls, discs and snowmen. Each set is one draw call. Local +z is the way the seat faces. */
export function buildCrowdProps(scene: Scene): { benches: PropSet; chairs: PropSet; blankets: PropSet[]; signs: PropSet[]; nets: PropSet; balls: PropSet; discs: PropSet; snowmen: PropSet } {
  const paint = (name: string, c: readonly [number, number, number]): StandardMaterial => { const m = new StandardMaterial(name, scene); m.diffuseColor = new Color3(...c); m.specularColor = Color3.Black(); return m; };
  const wood = paint("propWood", WOOD), white = paint("propWhite", [0.92, 0.92, 0.9]);
  const bench = merged("bench", [box(scene, 1.6, 0.06, 0.45, 0, 0.42, 0), box(scene, 1.6, 0.4, 0.05, 0, 0.5, -0.22, -0.15), box(scene, 0.08, 0.42, 0.4, -0.7, 0, 0), box(scene, 0.08, 0.42, 0.4, 0.7, 0, 0)], wood);
  const chair = merged("lawnChair", [box(scene, 0.55, 0.04, 0.5, 0, 0.28, 0), box(scene, 0.55, 0.5, 0.04, 0, 0.3, -0.27, -0.35), box(scene, 0.04, 0.28, 0.04, -0.25, 0, 0.2), box(scene, 0.04, 0.28, 0.04, 0.25, 0, 0.2), box(scene, 0.04, 0.28, 0.04, -0.25, 0, -0.2), box(scene, 0.04, 0.28, 0.04, 0.25, 0, -0.2)], paint("propChair", [0.25, 0.5, 0.75]));
  const blankets = BLANKETS.map((c, k) => new PropSet(merged(`blanket${k}`, [box(scene, 2.1, 0.02, 1.7, 0, 0, 0)], paint(`blanket${k}`, c)), 8));
  // A protest sign: a pole with a board on top, one set per board color. Local +z is the way the board faces, held a step in front of its holder.
  const signs = BLANKETS.map((c, k) => new PropSet(merged(`sign${k}`, [box(scene, 0.04, 1.9, 0.04, 0, 0, 0), box(scene, 0.8, 0.55, 0.03, 0, 1.4, 0.03)], paint(`sign${k}`, c)), 12));
  const net = merged("net", [box(scene, 0.07, 2.3, 0.07, -4.5, 0, 0), box(scene, 0.07, 2.3, 0.07, 4.5, 0, 0), box(scene, 9, 0.9, 0.02, 0, 1.4, 0)], white);
  const ball = MeshBuilder.CreateSphere("ball", { diameter: 0.22, segments: 8 }, scene); ball.material = white;
  const disc = MeshBuilder.CreateCylinder("disc", { diameter: 0.27, height: 0.025, tessellation: 12 }, scene); disc.material = paint("propDisc", [0.95, 0.45, 0.15]);
  const ball2 = (d: number, y: number): Mesh => { const m = MeshBuilder.CreateSphere("snowball", { diameter: d, segments: 8 }, scene); m.position.y = y; return m; };
  const snowman = merged("snowman", [ball2(0.9, 0.4), ball2(0.65, 1.05), ball2(0.45, 1.6)], white);
  return { signs, snowmen: new PropSet(snowman, 8), benches: new PropSet(bench, 80), chairs: new PropSet(chair, 12), blankets, nets: new PropSet(net, 4), balls: new PropSet(ball, 4), discs: new PropSet(disc, 4) };
}

interface PoolRide { kind: RideKind; root: TransformNode; wheels: TransformNode[]; pedals: TransformNode[]; spin: number }

/** A few shared bikes and scooters that riding students borrow. Hidden while free. Frames and wheels are hardware instances, so draw calls stay at four. */
export class RidePool {
  readonly rides: PoolRide[] = [];
  readonly owner: number[] = [];
  constructor(scene: Scene, n: number) {
    const mat = vertexColorMaterial(scene, "crowdRides");
    const src = { bike: buildRideMeshes(scene, "bike", mat), scooter: buildRideMeshes(scene, "scooter", mat) }, cranks = buildCrankMeshes(scene, mat);
    for (const m of [src.bike.frame, src.bike.wheel, src.scooter.frame, src.scooter.wheel, cranks.crank, cranks.pedal]) { m.isVisible = false; m.layerMask = CONFIG.render.sharedLayerMask; }
    for (let i = 0; i < n; i++) {
      const kind: RideKind = i < n * CONFIG.crowd.ride.bikeShare ? "bike" : "scooter", M = CONFIG.rideModel[kind], root = new TransformNode(kind, scene);
      src[kind].frame.createInstance(kind).parent = root;
      const wheels = [M.frontZ, M.rearZ].map((z) => { const w = new TransformNode("wheel", scene); w.parent = root; w.position.set(0, M.wheelR, z); src[kind].wheel.createInstance("wheel").parent = w; return w; });
      const pedals: TransformNode[] = [];
      if (kind === "bike") for (const source of [cranks.crank, cranks.pedal, cranks.pedal]) { const m = source.createInstance(source.name); m.parent = root; pedals.push(m); }
      root.setEnabled(false);
      this.rides.push({ kind, root, wheels, pedals, spin: 0 });
      this.owner.push(-1);
    }
  }
  /** Index of a free ride of this kind, or -1. free(owner) says whether that student still uses it. */
  take(kind: RideKind, student: number, free: (owner: number, ride: number) => boolean): number {
    const i = this.rides.findIndex((r, k) => r.kind === kind && (this.owner[k]! < 0 || free(this.owner[k]!, k)));
    if (i >= 0) this.owner[i] = student;
    return i;
  }
  place(i: number, x: number, y: number, z: number, yaw: number, rolled: number, crank: number): void {
    const r = this.rides[i]!;
    r.root.setEnabled(true); r.root.position.set(x, y, z); r.root.rotation.y = yaw;
    for (const w of r.wheels) w.rotation.x = rolled / CONFIG.rideModel[r.kind].wheelR;
    if (r.pedals.length) {
      const [c, right, left] = r.pedals as [TransformNode, TransformNode, TransformNode];
      c.position.set(0, CONFIG.rideModel.bike.bbY, CONFIG.rideModel.bike.bbZ); c.rotation.x = crank;
      for (const [n, side] of [[right, 1], [left, -1]] as const) { const q = pedalAt(crank, side); n.position.set(q.x, q.y, q.z); }
    }
  }
  /** Not drawn until placed again, but still the student's. */
  unseen(i: number): void { this.rides[i]!.root.setEnabled(false); }
  hide(i: number): void { this.rides[i]!.root.setEnabled(false); this.owner[i] = -1; }
  dispose(): void { this.rides.forEach((r) => r.root.dispose()); }
}
export { FAR };
