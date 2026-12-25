// One cafe order in the player's hands: the same model that stood on the counter, moved to the mouth and back, with the drink going down or the
// food bitten off. The left hand has the cup or the plate, the right hand the food. The timing and the shapes are heldMath.ts.
import { Color3, Mesh, MeshBuilder, Quaternion, type Scene, StandardMaterial, TransformNode, Vector3, VertexBuffer, VertexData } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { buildFood } from "../props/cafeModels";
import type { Avatar } from "./avatar";
import type { AvatarPose } from "./avatarAnim";
import { biteEdge, biteOff, cupWall, goneAt, handAt, heldPose, liftAt, pieceGone, pourOff, type HeldKind } from "./heldMath";

const H = CONFIG.avatar.held;
type V3 = readonly [number, number, number];
/** A model's mesh with its vertices counted from the model's base, as they were before anything was eaten. */
interface Part { mesh: Mesh; from: Float32Array; colors: Float32Array }
/** edge: where the next bite goes. side and under: where the hand takes it off the plate and has it at the mouth. */
interface Piece { node: TransformNode; parts: Part[]; near: number; far: number; gone: number; edge: Vector3; side: Vector3; under: Vector3 }
export interface FirstPerson { eye: Vector3; yaw: number; pitch: number }

const PIECES: Readonly<Record<number, number>> = { 8: 2 }; // the burrito's halves, modeled one after the other, are eaten one after the other
const mix = (a: V3, b: V3, k: number): Vector3 => new Vector3(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k).normalize();

export class HeldFood {
  readonly kind: HeldKind;
  private readonly root: TransformNode;
  private readonly drink: Part[] = [];
  private readonly floating: Mesh[] = []; // foam, cream or mint on top of the drink
  private readonly pearls: { mesh: Mesh; indices: number }[] = [];
  private readonly beads: Mesh[] = [];
  private readonly pieces: Piece[] = [];
  private readonly lips = new Vector3(); // the rim or the end of the straw, seen from the drinker: x right, z ahead
  private readonly strawFoot = new Vector3();
  private readonly turn: number; // about its own axis, so the handle meets the hand or the straw leans to the drinker
  private wall = (_y: number): number => 0;
  private low = 0;
  private high = 0;
  private gripR = 0;
  private bites = 0;
  private t = 0; // 0..1 through a sip or bite, 0 when still
  private shown = 0; // how much has been taken out of the model

  constructor(private readonly scene: Scene, item: number, private readonly servings: number) {
    this.root = buildFood(scene, item);
    this.root.rotationQuaternion = Quaternion.Identity();
    const meshes = this.root.getChildMeshes() as Mesh[], named = (name: string): Part[] => meshes.filter((m) => m.name === name).map((m) => this.part(m));
    this.kind = meshes.some((m) => m.name === "plate") ? "plate" : meshes.some((m) => m.name === "straw") ? "straw" : "mug";
    this.turn = this.kind === "mug" ? Math.PI : this.kind === "straw" ? Math.PI / 2 : 0;
    for (const m of meshes) {
      m.layerMask = CONFIG.render.sharedLayerMask;
      m.setEnabled(m.name !== "saucer"); // stays at the counter
    }
    if (this.kind === "plate") { for (const p of named("food")) this.addPieces(p, PIECES[item] ?? 1); for (const p of this.pieces) this.bite(p, 0); return; }
    this.drink = named("liquid");
    this.floating = meshes.filter((m) => m.name === "extra" && m.material!.name.endsWith("matte"));
    const all = this.drink.flatMap((p) => Array.from(p.from)), ys = all.filter((_, i) => i % 3 === 1);
    this.low = Math.min(...minMax(ys)); this.high = Math.max(...minMax(ys));
    this.wall = cupWall(all, this.low, this.high);
    if (this.kind === "mug") {
      const cup = named("extra")[0]!.from, across = minMax(Array.from(cup).filter((_, i) => i % 3 === 0));
      this.gripR = across[1]; // out to the handle, which goes through the fingers
      this.lips.set(0, minMax(Array.from(cup).filter((_, i) => i % 3 === 1))[1], across[0]);
      return;
    }
    this.gripR = this.wall(this.high * H.straw.grip);
    const straw = named("straw")[0]!.from, [foot, tip] = minMax(Array.from(straw).filter((_, i) => i % 3 === 1));
    const end = (y: number): Vector3 => { // the middle of the straw at one end
      const at = Vector3.Zero(); let n = 0;
      for (let i = 0; i < straw.length; i += 3) if (Math.abs(straw[i + 1]! - y) < 0.003) { at.addInPlaceFromFloats(straw[i]!, straw[i + 1]!, straw[i + 2]!); n++; }
      return at.scaleInPlace(1 / n);
    };
    this.strawFoot = end(foot);
    this.lips = end(tip);
    for (const { mesh } of named("pearl")) this.pearls.push({ mesh, indices: mesh.getTotalIndices() });
    if (!this.pearls.length) return;
    const dark = new StandardMaterial("food bead", scene);
    dark.diffuseColor = new Color3(0.1, 0.045, 0.03);
    for (let i = 0; i < H.pearls.count; i++) {
      const b = MeshBuilder.CreateSphere("bead", { diameter: H.pearls.sizeM, segments: 6 }, scene);
      b.parent = this.root; b.material = dark; b.isPickable = false; b.layerMask = CONFIG.render.sharedLayerMask;
      b.setEnabled(false);
      this.beads.push(b);
    }
  }

  private part(mesh: Mesh): Part {
    const from = Float32Array.from(mesh.getVerticesData(VertexBuffer.PositionKind)!);
    for (let i = 1; i < from.length; i += 3) from[i]! += mesh.position.y;
    return { mesh, from, colors: Float32Array.from(mesh.getVerticesData(VertexBuffer.ColorKind) ?? []) };
  }

  /** Shares a mesh of the food out over the pieces it is eaten in. */
  private addPieces(p: Part, count: number): void {
    const n = p.from.length / 3 / count, indices = p.mesh.getIndices()!;
    for (let k = 0; k < count; k++) {
      const piece = this.pieces[k] ??= { node: this.childNode(), parts: [], near: Infinity, far: -Infinity, gone: -1, edge: new Vector3(), side: new Vector3(), under: new Vector3() };
      const mesh = new Mesh("food", this.scene), data = new VertexData(), from = p.from.slice(k * n * 3, (k + 1) * n * 3), colors = p.colors.slice(k * n * 4, (k + 1) * n * 4);
      data.positions = Float32Array.from(from); data.colors = Float32Array.from(colors);
      data.indices = Array.from(indices).filter((i) => i >= k * n && i < (k + 1) * n).map((i) => i - k * n);
      data.normals = p.mesh.getVerticesData(VertexBuffer.NormalKind)!.slice(k * n * 3, (k + 1) * n * 3);
      data.applyToMesh(mesh, true);
      mesh.parent = piece.node; mesh.material = p.mesh.material; mesh.isPickable = false; mesh.layerMask = p.mesh.layerMask;
      piece.parts.push({ mesh, from, colors });
      const [near, far] = minMax(Array.from(from).filter((_, i) => i % 3 === 2));
      piece.near = Math.min(piece.near, near); piece.far = Math.max(piece.far, far);
    }
    p.mesh.dispose();
  }

  private childNode(): TransformNode {
    const n = new TransformNode("bite", this.scene);
    n.parent = this.root;
    return n;
  }

  get busy(): boolean { return this.t > 0; }

  /** Start a sip or bite. False while the last one is still going, or when nothing is left. */
  start(): boolean {
    if (this.t > 0 || this.bites >= this.servings) return false;
    this.t = 1e-6;
    return true;
  }

  step(dt: number): void {
    if (!this.t) return;
    this.t += dt / H[this.kind].sec;
    if (this.t >= 1) { this.t = 0; this.bites++; }
  }

  pose(p: AvatarPose): AvatarPose { return heldPose(p, this.kind, this.t); }

  /** Puts everything where the pose of this frame has it. Call after the avatar has been posed and placed. null puts it away. */
  place(a: Avatar | null, yaw: number, seated: boolean, first: FirstPerson | null): void {
    const on = !!a?.root.isEnabled();
    this.root.setEnabled(on);
    if (!on) return;
    const M = H[this.kind], k = liftAt(this.kind, this.t);
    let hold: Vector3, mouth: Vector3;
    if (first) { // what is in hand stays in view, up to as far as the arms go round
      const off = Math.atan2(Math.sin(first.yaw - yaw), Math.cos(first.yaw - yaw)), to = yaw + Math.min(H.fpTurn, Math.max(-H.fpTurn, off));
      yaw = to;
      const from = (at: V3, pitch: number): Vector3 => first.eye.add(new Vector3(...at).applyRotationQuaternion(Quaternion.RotationYawPitchRoll(to, -pitch, 0)));
      hold = from(M.fp, first.pitch * H.follow);
      mouth = from(M.lips, first.pitch);
    } else {
      hold = a!.chestPos().add(new Vector3(M.at[0], M.at[1] + (seated ? H.seatUp : 0), M.at[2]).applyRotationQuaternion(Quaternion.RotationYawPitchRoll(yaw, 0, 0)));
      mouth = a!.mouthPos().add(new Vector3(Math.sin(yaw), 0, Math.cos(yaw)).scale(H.mouthOut));
    }
    const facing = Quaternion.RotationYawPitchRoll(yaw, 0, 0), world = (v: Vector3): Vector3 => v.applyRotationQuaternion(facing);
    const eaten = this.bites + goneAt(this.kind, this.t);
    if (this.kind === "plate") {
      this.root.position.copyFrom(hold);
      this.root.rotationQuaternion!.copyFrom(facing);
      this.lay(a!, 0, hold.add(world(new Vector3(...H.plate.under))), world(mix(H.plate.palm, H.plate.palm, 0)), world(mix(H.plate.fingers, H.plate.fingers, 0)), world(new Vector3(-0.6, -0.8, -0.3)), 1);
      this.pieces.forEach((p, i) => this.bite(p, pieceGone(eaten, this.servings, i, this.pieces.length)));
      const piece = this.pieces.find((_, i) => pieceGone(this.bites, this.servings, i, this.pieces.length) < 1);
      if (!piece || !this.t) return;
      const B = H.bite, tip = Quaternion.RotationYawPitchRoll(0, B.tilt * k, 0), inRoot = mouth.subtract(hold).applyRotationQuaternion(Quaternion.Inverse(facing));
      piece.node.rotation.x = B.tilt * k;
      piece.node.position = inRoot.subtract(piece.edge.applyRotationQuaternion(tip)).scale(k);
      const grip = hold.add(world(Vector3.Lerp(piece.side, piece.under, k).applyRotationQuaternion(tip).add(piece.node.position)));
      this.lay(a!, 1, grip, world(mix(B.palm, B.palmUp, k)), world(mix(B.fingers, B.fingersUp, k)), world(new Vector3(0.35, -1, 0)), handAt(this.t));
      return;
    }
    const D = H[this.kind], gone = eaten / this.servings, tilt = D.tilt[0] + (D.tilt[1] - D.tilt[0]) * gone;
    const tipped = facing.multiply(Quaternion.RotationYawPitchRoll(0, -tilt * k, 0)), own = Quaternion.RotationYawPitchRoll(this.turn, 0, 0);
    const lips = this.kind === "mug" ? this.lips : this.lips.applyRotationQuaternion(own);
    this.root.rotationQuaternion = tipped.multiply(own);
    this.root.position = Vector3.Lerp(hold, mouth.subtract(lips.applyRotationQuaternion(tipped)), k);
    const palm = world(mix(D.palm, D.palmUp, k)), grip = this.root.position.add(new Vector3(0, this.high * D.grip, 0).applyRotationQuaternion(tipped));
    this.lay(a!, 0, grip.subtract(palm.scale(this.gripR)), palm, world(mix(D.fingers, D.fingersUp, k)), world(new Vector3(-0.6, -0.8, -0.2 * (1 - k))), 1);
    this.pour(gone);
  }

  /** The middle of a palm at a point, the wrist behind it. */
  private lay(a: Avatar, side: 0 | 1, at: Vector3, palm: Vector3, fingers: Vector3, pole: Vector3, weight: number): void {
    const f = fingers.subtract(palm.scale(Vector3.Dot(fingers, palm))).normalize();
    a.reach(side, at.subtract(palm.scale(H.palmOut)).subtractInPlace(f.scale(H.palmUp)), palm, f, pole, weight);
  }

  private pour(gone: number): void {
    const flow = goneAt(this.kind, this.t), going = flow > 0 && flow < 1;
    this.beads.forEach((b, i) => {
      b.setEnabled(going);
      if (going) Vector3.LerpToRef(this.strawFoot, this.lips, (flow * H.drink.pulls + i / this.beads.length) % 1, b.position);
    });
    if (gone === this.shown) return;
    this.shown = gone;
    const level = this.low + (this.high - this.low) * (1 - gone * (1 - H.empty));
    for (const p of this.drink) {
      const to = new Float32Array(p.from.length);
      pourOff(p.from, to, level, this.wall);
      p.mesh.position.y = 0;
      p.mesh.setVerticesData(VertexBuffer.PositionKind, to, true);
    }
    const s = this.wall(level) / this.wall(this.high);
    for (const m of this.floating) { m.scaling.set(s, 1, s); m.position.y = this.base(m) - (this.high - level) * (1 - H.keep); }
    for (const p of this.pearls) p.mesh.subMeshes[0]!.indexCount = Math.floor((p.indices / 3) * (1 - gone)) * 3; // modeled from the bottom up, so the top ones go first
  }

  private readonly bases = new Map<Mesh, number>();
  private base(m: Mesh): number {
    if (!this.bases.has(m)) this.bases.set(m, m.position.y);
    return this.bases.get(m)!;
  }

  private bite(p: Piece, gone: number): void {
    if (gone === p.gone) return;
    p.gone = gone;
    p.node.setEnabled(gone < 1);
    if (gone >= 1) return; // the hand finishes its way with nothing in it
    const cut = Math.max(p.near, biteEdge(0, p.near, p.far, gone)), lo = new Vector3(Infinity, Infinity, 0), hi = new Vector3(-Infinity, -Infinity, 0);
    let wide = -Infinity;
    for (const { mesh, from, colors } of p.parts) {
      const to = new Float32Array(from.length), bitten = biteOff(from, to, p.near, p.far, gone);
      for (let i = 0; i < from.length; i += 3) {
        if (from[i + 2]! < cut) continue;
        wide = Math.max(wide, from[i]!);
        if (from[i + 2]! > cut + H.bite.lipM) continue;
        lo.minimizeInPlaceFromFloats(from[i]!, from[i + 1]!, 0); hi.maximizeInPlaceFromFloats(from[i]!, from[i + 1]!, 0);
      }
      if (gone === 0) continue;
      const tint = Float32Array.from(colors), normals: number[] = [];
      bitten.forEach((b, i) => { if (b) for (let c = 0; c < 3; c++) tint[i * 4 + c] = Math.min(1, tint[i * 4 + c]! * H.bite.crumb); }); // paler inside
      VertexData.ComputeNormals(to, mesh.getIndices()!, normals);
      mesh.setVerticesData(VertexBuffer.PositionKind, to, true);
      mesh.setVerticesData(VertexBuffer.ColorKind, tint, true);
      mesh.setVerticesData(VertexBuffer.NormalKind, normals, true);
    }
    p.edge.set((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, cut + H.bite.lipM / 2);
    const far = (cut + p.far) / 2;
    p.side.set(p.edge.x + (wide - p.edge.x) * H.bite.grip[0], p.edge.y, far);
    p.under.set(p.edge.x + (wide - p.edge.x) * H.bite.grip[1], lo.y, far);
  }

  dispose(): void { this.root.dispose(false, true); }
}

function minMax(v: readonly number[]): [number, number] {
  let lo = Infinity, hi = -Infinity;
  for (const x of v) { if (x < lo) lo = x; if (x > hi) hi = x; }
  return [lo, hi];
}
