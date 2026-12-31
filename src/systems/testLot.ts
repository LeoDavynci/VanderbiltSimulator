// The demolition lot north of Lower Broadway: draws the three buildings of loose pieces, follows them while they fall, keeps a mesh to walk into, and
// takes the fireballs thrown there (LocalBlast in meteorSandbox.ts). What breaks and falls is worked out in src/props/breakSite.ts.
import { Color3, DynamicTexture, Mesh, MeshBuilder, Quaternion, StandardMaterial, TransformNode, Vector3, VertexData, type Scene } from "@babylonjs/core";
import { BOARDS, BUILDINGS, fromLot, inLot, LOT_AT, LOT_YAW, PIECES, toLot, type Matter } from "../../shared/broadway/testLot";
import type { Sign } from "../../shared/broadway/kit";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import { isLite, uploadOnce } from "../core/gpuMemory";
import type { System } from "../core/game";
import type { Walker } from "../player/walker";
import { BreakSite } from "../props/breakSite";
import type { Box } from "../props/rubble";
import { loadSignFonts, paintSign } from "../world/broadwaySignArt";
import type { LocalBlast } from "./meteorSandbox";

const C = CONFIG.testLot;
type G = CanvasRenderingContext2D;
type HeightAt = (x: number, z: number) => number;
const spot = (i: number, k: number): number => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };

/** Pure: a tile of the material in shades of gray, colored by each piece's own tint. */
export function paintMatter(g: G, matter: Matter, n: number): void {
  const gray = (v: number): string => { const q = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${q},${q},${q})`; };
  g.fillStyle = gray(0.92); g.fillRect(0, 0, n, n);
  if (matter === "brick") { // eight courses of four to the tile, half a brick over in every second one
    g.fillStyle = "rgb(255,255,250)"; g.fillRect(0, 0, n, n);
    for (let r = 0; r < 16; r++) for (let c = -1; c < 5; c++) { g.fillStyle = gray(0.62 + 0.24 * spot((c + 5) % 5 + r * 7, 3)); g.fillRect((c + (r % 2) / 2) * (n / 5) + n * 0.006, (r * n) / 16 + n * 0.006, n / 5 - n * 0.012, n / 16 - n * 0.012); }
  } else if (matter === "wood" || matter === "tank" || matter === "crate") { // boards
    const up = matter === "tank", boards = up ? 10 : 7;
    for (let i = 0; i < boards; i++) { g.fillStyle = gray(0.74 + 0.26 * spot(i, 9)); const a = (i * n) / boards; if (up) g.fillRect(a, 0, n / boards - 2, n); else g.fillRect(0, a, n, n / boards - 2); }
    g.strokeStyle = "rgba(40,25,12,0.25)"; for (let i = 0; i < 40; i++) { const a = spot(i, 1) * n, b = spot(i, 2) * n, l = n * 0.3; g.beginPath(); g.moveTo(up ? a : b, up ? b : a); g.lineTo(up ? a : b + l, up ? b + l : a); g.stroke(); }
    if (matter === "crate") { g.strokeStyle = "rgba(70,45,20,0.8)"; g.lineWidth = n * 0.09; g.strokeRect(0, 0, n, n); }
  } else if (matter !== "glass") for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(${spot(i, 4) > 0.5 ? "255,255,255" : "40,40,40"},${0.05 + 0.1 * spot(i, 5)})`; const s = 1 + spot(i, 6) * n * 0.03; g.fillRect(spot(i, 7) * n, spot(i, 8) * n, s, s); }
  if (matter === "glass") { g.fillStyle = gray(1); g.fillRect(0, 0, n, n); g.fillStyle = gray(0.35); g.fillRect(0, 0, n, n * 0.05); g.fillRect(0, 0, n * 0.04, n); g.fillStyle = gray(0.85); g.beginPath(); g.moveTo(n * 0.2, n); g.lineTo(n * 0.6, 0); g.lineTo(n * 0.75, 0); g.lineTo(n * 0.35, n); g.fill(); }
}

/** Pure: the sides of everything that stands or lies still and is big enough to stop somebody, facing out. */
export function solidMesh(boxes: readonly Box[]): { positions: number[]; indices: number[]; normals: number[] } {
  const positions: number[] = [], indices: number[] = [], normals: number[] = [];
  for (const b of boxes) {
    if ((b.phase !== "stands" && b.phase !== "asleep") || (b.phase === "asleep" && [...b.h].sort((p, q) => p - q)[1]! < C.solidFrom)) continue;
    for (let k = 0; k < 3; k++) for (const s of [-1, 1]) {
      const u = (k + 1) % 3, v = (k + 2) % 3, o = positions.length / 3;
      for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) for (let q = 0; q < 3; q++) { positions.push(b.p[q]! + b.r[q * 3 + k]! * s * b.h[k]! + b.r[q * 3 + u]! * a * b.h[u]! + b.r[q * 3 + v]! * c * b.h[v]!); normals.push(b.r[q * 3 + k]! * s); }
      indices.push(...(s > 0 ? [o, o + 2, o + 1, o, o + 3, o + 2] : [o, o + 1, o + 2, o, o + 2, o + 3]));
    }
  }
  return { positions, indices, normals };
}

interface Group { mesh: Mesh; members: number[]; matrices: Float32Array; colors: Float32Array }
type Cloud = "dust" | "smoke" | "fire";
type Pose = { p: [number, number, number]; q: [number, number, number, number] };

export class TestLot implements System, LocalBlast {
  /** On a phone: fewer bits, clouds and steps. */
  private lite: boolean;
  readonly site: BreakSite;
  private root: TransformNode;
  private groups = new Map<string, Group>();
  private known = 0;
  private solid: Mesh;
  private solidRevision = -1;
  private solidAge = 0;
  private signs: { mesh: Mesh; i: number }[] = [];
  private paint = new Map<Matter, StandardMaterial>();
  private clouds: { mesh: Mesh; age: number; from: Vector3; drift: Vector3; size: readonly [number, number]; sec: number; thick: number }[] = [];
  private spare: Mesh[] = [];
  private cloudPaints = new Map<Cloud, StandardMaterial>();
  private bases: number[];
  private rising: { age: number; from: Pose[] } | null = null;
  private quiet = false;
  private thudAt = 0;
  private creakAt = 0;
  private clock = 0;
  /** Milliseconds the last update of the pieces took, and the most since the last reset. For the check in docs/broadway.md. */
  readonly cost = { last: 0, worst: 0, steps: 0 };

  constructor(private scene: Scene, private events: EventBus, private walker: Walker, private heightAt: HeightAt, private shadowsMoved: () => void = () => undefined) {
    const high = (lx: number, lz: number): number => { const [x, z] = fromLot(lx, lz); return heightAt(x, z); };
    this.bases = BUILDINGS.map((b) => { let top = -Infinity; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) top = Math.max(top, high(b.x + (b.hx * i) / 4, b.z + (b.hz * j) / 4)); return top + C.slab.rise; });
    const ground = (x: number, z: number): number => { const k = BUILDINGS.findIndex((b) => Math.abs(x - b.x) < b.hx && Math.abs(z - b.z) < b.hz); return k >= 0 ? this.bases[k]! : high(x, z); };
    this.lite = isLite(scene);
    this.site = new BreakSite(PIECES, (b) => this.bases[b]!, ground, (i, speed) => this.landed(i, speed), this.lite ? C.lite.effort : C.effort);
    this.root = new TransformNode("testLot", scene); this.root.position.set(LOT_AT[0], 0, LOT_AT[1]); this.root.rotation.y = LOT_YAW;
    this.solid = new Mesh("testLot_solid", scene); this.solid.parent = this.root; this.solid.isVisible = false; this.solid.isPickable = false; this.solid.material = this.material("brick"); // never drawn, but the engine only stops a walker on both sides of a mesh that has a material
    this.solid.checkCollisions = true; // from the start: the walker lists what is solid when a mesh is added (MeshList)
    this.slabs(high);
    void loadSignFonts().finally(() => this.boards());
    this.sort(); this.pose();
  }

  private material(matter: Matter): StandardMaterial {
    let m = this.paint.get(matter); if (m) return m;
    m = new StandardMaterial(`testLot_${matter}`, this.scene); const n = this.lite ? C.lite.texture : C.texture, t = new DynamicTexture(`testLot_${matter}`, { width: n, height: n }, this.scene, true);
    paintMatter(t.getContext() as unknown as G, matter, n); uploadOnce(t); t.anisotropicFilteringLevel = 8; m.diffuseTexture = t; m.specularColor = new Color3(0.04, 0.04, 0.04);
    if (matter === "glass") { m.alpha = 0.62; m.specularColor = new Color3(0.4, 0.4, 0.4); m.backFaceCulling = false; }
    this.paint.set(matter, m); return m;
  }
  /** A box, or a barrel for the tank, with its picture at the same scale on every size. */
  private shape(matter: Matter, h: Box["h"]): Mesh {
    const name = `testLot_${matter}_${h.map((v) => Math.round(v * 200)).join("x")}`;
    let mesh: Mesh;
    if (matter === "tank" && h[0] > 1) mesh = MeshBuilder.CreateCylinder(name, { diameter: h[0] * 2, height: h[1] * 2, tessellation: 20 }, this.scene);
    else {
      mesh = MeshBuilder.CreateBox(name, { width: h[0] * 2, height: h[1] * 2, depth: h[2] * 2 }, this.scene);
      const p = mesh.getVerticesData("position")!, n = mesh.getVerticesData("normal")!, uv: number[] = [], whole = matter === "glass" || matter === "crate";
      for (let i = 0; i < p.length; i += 3) { const flat = Math.abs(n[i + 1]!) > 0.5, a = flat ? p[i]! : Math.abs(n[i]!) > 0.5 ? p[i + 2]! : p[i]!, b = flat ? p[i + 2]! : p[i + 1]!; if (whole) { const wide = Math.abs(n[i]!) > 0.5 ? h[2] : h[0]; uv.push(a / wide / 2 + 0.5, b / (flat ? h[2] : h[1]) / 2 + 0.5); } else uv.push(a / C.tileM, b / C.tileM); }
      mesh.setVerticesData("uv", uv);
    }
    mesh.parent = this.root; mesh.material = this.material(matter); mesh.isPickable = false; mesh.receiveShadows = true; mesh.alwaysSelectAsActiveMesh = true;
    return mesh;
  }
  /** Gives every new box a place in the mesh of its material and size. */
  private sort(): void {
    const { boxes, of } = this.site, grown = new Set<Group>();
    if (boxes.length < this.known) { for (const g of this.groups.values()) { g.members = g.members.filter((i) => i < boxes.length); grown.add(g); } this.known = boxes.length; }
    for (; this.known < boxes.length; this.known++) {
      const i = this.known, { matter } = of[i]!, h = boxes[i]!.h; if (matter === "sign") continue;
      const key = `${matter}:${h.map((v) => Math.round(v * 200)).join(",")}`; let g = this.groups.get(key);
      if (!g) { g = { mesh: this.shape(matter, h), members: [], matrices: new Float32Array(0), colors: new Float32Array(0) }; this.groups.set(key, g); }
      g.members.push(i); grown.add(g);
    }
    for (const g of grown) this.color(g);
  }
  /** Each piece's own shade of its material, blackened where it burned. */
  private color(g: Group): void {
    const { of, soot } = this.site;
    if (g.members.length * 16 > g.matrices.length) { const room = Math.max(8, Math.ceil(g.members.length * 1.6)); g.matrices = new Float32Array(room * 16); g.colors = new Float32Array(room * 4); g.mesh.thinInstanceSetBuffer("matrix", g.matrices, 16, false); g.mesh.thinInstanceSetBuffer("color", g.colors, 4, false); }
    g.members.forEach((i, k) => { const { matter, piece } = of[i]!, m = C.matter[matter], s = (1 + (spot(piece, 11) - 0.5) * 2 * m.vary) * (1 - C.soot * Math.sqrt(soot[i]!)); g.colors.set([m.tint[0] * s, m.tint[1] * s, m.tint[2] * s, 1], k * 4); });
    g.mesh.thinInstanceBufferUpdated("color");
  }
  private at(i: number): Pose {
    const b = this.site.boxes[i]!, r = this.rising, was = r?.from[i], p: Pose["p"] = [b.p[0], b.p[1] - (i < PIECES.length ? this.site.droop[i]! : 0), b.p[2]];
    if (!was) return { p, q: b.q };
    const t = Math.min(1, Math.max(0, r.age / C.rebuildSec - 0.25 * spot(i, 12)) / 0.75), k = t * t * (3 - 2 * t), sign = was.q[0] * b.q[0] + was.q[1] * b.q[1] + was.q[2] * b.q[2] + was.q[3] * b.q[3] < 0 ? -1 : 1, q = was.q.map((v, j) => v * sign * (1 - k) + b.q[j]! * k) as Pose["q"], l = Math.hypot(...q) || 1;
    return { p: p.map((v, j) => was.p[j]! * (1 - k) + v * k) as Pose["p"], q: q.map((v) => v / l) as Pose["q"] };
  }
  /** Writes where every piece is into the instance buffers. */
  private pose(): void {
    for (const g of this.groups.values()) {
      let n = 0, moved = g.mesh.thinInstanceCount !== g.members.length; const m = g.matrices;
      for (const i of g.members) {
        const gone = this.site.boxes[i]!.phase === "gone", { p, q: [x, y, z, w] } = this.at(i), o = n * 16, s = gone ? 0 : 1, turned = (1 - 2 * (y * y + z * z)) * s; // a broken piece keeps its slot, so colors stay put
        if (!moved && !this.rising && !(Math.abs(m[o + 12]! - p[0]) + Math.abs(m[o + 13]! - p[1]) + Math.abs(m[o + 14]! - p[2]) + Math.abs(m[o]! - turned) > 1e-5) && this.site.boxes[i]!.phase !== "loose") { n++; continue; }
        moved = true;
        m[o] = turned; m[o + 1] = 2 * (x * y + z * w) * s; m[o + 2] = 2 * (x * z - y * w) * s; m[o + 3] = 0;
        m[o + 4] = 2 * (x * y - z * w) * s; m[o + 5] = (1 - 2 * (x * x + z * z)) * s; m[o + 6] = 2 * (y * z + x * w) * s; m[o + 7] = 0;
        m[o + 8] = 2 * (x * z + y * w) * s; m[o + 9] = 2 * (y * z - x * w) * s; m[o + 10] = (1 - 2 * (x * x + y * y)) * s; m[o + 11] = 0;
        m[o + 12] = p[0]; m[o + 13] = p[1]; m[o + 14] = p[2]; m[o + 15] = 1; n++;
      }
      if (moved) { g.mesh.thinInstanceCount = n; g.mesh.thinInstanceBufferUpdated("matrix"); } // only what moved goes to the graphics card g.mesh.setEnabled(n > 0);
    }
    for (const s of this.signs) { const { p, q } = this.at(s.i); s.mesh.position.set(...p); s.mesh.rotationQuaternion?.set(...q); s.mesh.setEnabled(this.site.boxes[s.i]!.phase !== "gone"); }
  }
  /** A picture on a board: the front toward +x, dark at the back and edges. */
  private board(name: string, sign: Sign, t: number): Mesh {
    const k = Math.min(110, 700 / Math.max(sign.w, sign.h)), w = Math.round(sign.w * k), h = Math.round(sign.h * k), tex = new DynamicTexture(name, { width: w, height: h }, this.scene, true), g = tex.getContext() as unknown as G;
    g.fillStyle = sign.bg; g.fillRect(0, 0, w, h); paintSign(g, sign, w, h, false); uploadOnce(tex);
    const paint = new StandardMaterial(name, this.scene); paint.diffuseTexture = tex; paint.specularColor = Color3.Black(); paint.emissiveColor = new Color3(0.12, 0.12, 0.12);
    const mesh = MeshBuilder.CreateBox(name, { width: t, height: sign.h, depth: sign.w }, this.scene), p = mesh.getVerticesData("position")!, n = mesh.getVerticesData("normal")!, uv: number[] = [];
    for (let i = 0; i < p.length; i += 3) uv.push(...(n[i]! > 0.5 ? [p[i + 2]! / sign.w + 0.5, p[i + 1]! / sign.h + 0.5] : [0.004, 0.004])); // read from +x, right is +z
    mesh.setVerticesData("uv", uv); mesh.material = paint; mesh.isPickable = false; mesh.receiveShadows = true;
    return mesh;
  }
  private boards(): void {
    PIECES.forEach((p, i) => { if (!p.sign) return; const mesh = this.board(`testLot_sign${i}`, p.sign, p.t); mesh.parent = this.root; mesh.rotationQuaternion = Quaternion.Identity(); this.signs.push({ mesh, i }); });
    const wood = this.material("wood");
    BOARDS.forEach(({ at, sign }, i) => {
      if (i < 2) return; // the wagon no longer takes players beyond the strip
      const mesh = this.board(`testLot_board${i}`, { ...sign, x: 0, y: 0 }, 0.1), y = this.heightAt(at.x, at.z); mesh.position.set(at.x, y + sign.y + sign.h / 2, at.z); mesh.rotation.y = at.yaw - Math.PI / 2;
      for (const e of [-1, 1]) { const post = MeshBuilder.CreateBox("testLot_post", { width: 0.12, depth: 0.12, height: sign.y + sign.h + 0.5 }, this.scene); post.parent = mesh; post.position.set(-0.1, -sign.h / 2 - sign.y + (sign.y + sign.h + 0.5) / 2 - 0.4, e * (sign.w / 2 - 0.15)); post.material = wood; post.isPickable = false; }
    });
    this.pose();
  }
  /** The slabs the buildings stand on, with steps up to each door. They stay when everything else has gone. */
  private slabs(high: HeightAt): void {
    const paint = new StandardMaterial("testLot_slab", this.scene); paint.diffuseColor = new Color3(...C.slab.tone); paint.specularColor = Color3.Black();
    const put = (x: number, z: number, sx: number, sz: number, top: number, low: number): void => { const m = MeshBuilder.CreateBox("testLot_slab", { width: sx, depth: sz, height: top - low }, this.scene); m.parent = this.root; m.position.set(x, (top + low) / 2, z); m.material = paint; m.receiveShadows = true; m.isPickable = false; m.checkCollisions = true; };
    BUILDINGS.forEach((b, i) => {
      const top = this.bases[i]!, low = Math.min(...[-1, 1].flatMap((s) => [-1, 1].map((q) => high(b.x + s * b.hx, b.z + q * b.hz)))) - C.slab.skirt; put(b.x, b.z, b.hx * 2, b.hz * 2, top, low);
      const door = b.z - (i === 2 ? 3.2 : 0), drop = top - high(b.x + b.hx + 0.6, door), n = Math.max(0, Math.ceil(drop / 0.24) - 1);
      for (let k = 0; k < n; k++) put(b.x + b.hx + 0.2 + k * 0.4, door, 0.4, 3.2, top - ((k + 1) * drop) / (n + 1), low);
    });
  }

  // ---- what the fireball asks
  get broken(): boolean { return this.site.touched; }
  inside(x: number, z: number): boolean { return inLot(x, z); }
  private local(p: Vector3): [number, number, number] { const [x, z] = toLot(p.x, p.z); return [x, p.y, z]; }
  private localDir(d: Vector3): [number, number, number] { const c = Math.cos(LOT_YAW), s = Math.sin(LOT_YAW); return [d.x * c - d.z * s, d.y, d.x * s + d.z * c]; }
  aim(o: Vector3, d: Vector3, range: number): number { return this.root.isEnabled() ? this.site.aim(this.local(o), this.localDir(d), range) : Infinity; }
  hit(at: Vector3, dir: Vector3): void { if (this.rising) this.rising = null; this.burst(at); this.site.hit(this.local(at), this.localDir(dir)); this.quiet = false; }
  restore(): void {
    if (!this.site.touched) return;
    const from = PIECES.map((_, i): Pose => { const { p, q } = this.at(i); return { p: [...p], q: [...q] }; });
    this.site.reset(); this.sort(); this.rising = { age: 0, from }; this.quiet = false; this.cost.worst = 0;
    const [x, z] = toLot(this.walker.pose.x, this.walker.pose.z), b = BUILDINGS.find((q) => Math.abs(x - q.x) < q.hx && Math.abs(z - q.z) < q.hz);
    if (b) { const [wx, wz] = fromLot(b.x + b.hx + 3, b.z); this.walker.rescue(wx, this.heightAt(wx, wz) + 0.1, wz); } // out from under it
  }

  private landed(i: number, speed: number): void {
    const b = this.site.boxes[i]!; if (speed < C.dust.minSpeed || b.light) return;
    const [x, z] = fromLot(b.p[0], b.p[2]);
    if (b.mass > 60 && spot(i, 14) > 0.4) this.puff(x, b.p[1], z, C.dust.size * (0.6 + 0.8 * spot(i, 13)) * Math.min(1.8, 0.4 + b.mass / 900));
    if (this.clock - this.thudAt > C.thudGapSec) { this.thudAt = this.clock; const p = this.walker.pose, near = 1 - Math.hypot(x - p.x, z - p.z) / C.thudRange; if (near > 0) this.events.emit("rubble", { force: Math.min(1, (0.25 + speed / 16) * near) }); }
  }
  /** A soft round cloud that drifts, grows and fades. */
  private cloud(kind: Cloud, from: Vector3, drift: Vector3, size: readonly [number, number], sec: number, thick: number): void {
    if (this.clouds.length >= (this.lite ? C.lite.clouds : C.dust.most)) return;
    const mesh = this.spare.pop() ?? MeshBuilder.CreatePlane("testLotDust", { size: 1 }, this.scene);
    mesh.material = this.cloudPaint(kind); mesh.billboardMode = Mesh.BILLBOARDMODE_ALL; mesh.isPickable = false; mesh.setEnabled(true); mesh.visibility = 0; mesh.position.copyFrom(from);
    this.clouds.push({ mesh, age: 0, from, drift, size, sec, thick });
  }
  private cloudPaint(kind: Cloud): StandardMaterial {
    let m = this.cloudPaints.get(kind); if (m) return m;
    const n = 64, tex = new DynamicTexture(`testLot_${kind}`, { width: n, height: n }, this.scene, true), g = tex.getContext() as unknown as G, D = C.dust[kind];
    for (let i = 0; i < 14; i++) { const a = spot(i, 21) * Math.PI * 2, d = i ? spot(i, 22) * n * 0.22 : 0, x = n / 2 + Math.cos(a) * d, y = n / 2 + Math.sin(a) * d, r = i ? n * (0.12 + 0.12 * spot(i, 23)) : n * 0.4, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,255,255,${i ? 0.3 : 0.55})`); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, n, n); }
    uploadOnce(tex); tex.hasAlpha = true; m = new StandardMaterial(`testLot_${kind}`, this.scene); m.opacityTexture = tex; m.specularColor = Color3.Black(); m.backFaceCulling = false; m.disableDepthWrite = true;
    if (kind === "fire") { m.diffuseColor = Color3.Black(); m.emissiveColor = new Color3(...D); m.disableLighting = true; m.alphaMode = 1; } else { m.diffuseColor = new Color3(...D); m.emissiveColor = new Color3(...D).scale(0.25); }
    this.cloudPaints.set(kind, m); return m;
  }
  private puff(x: number, y: number, z: number, size: number): void { this.cloud("dust", new Vector3(x, y, z), new Vector3((spot(this.clock, 1) - 0.5) * 0.8, 0.9, (spot(this.clock, 2) - 0.5) * 0.8), [size * 0.7, size * 2.4], C.dust.sec, C.dust.thick); }
  /** The fireball going off: a flash, tongues of fire, then smoke that climbs. */
  private burst(at: Vector3): void {
    const B = C.burst; this.cloud("fire", at.clone(), Vector3.Zero(), [B.size, B.size * 1.6], B.flashSec, 1);
    const count = this.lite ? C.lite.burst : B.count;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + spot(i, 31), out = new Vector3(Math.cos(a), 0.25 + spot(i, 32), Math.sin(a)).scaleInPlace(B.size * 0.5);
      this.cloud("fire", at.add(out.scale(0.25)), out, [B.size * 0.5, B.size * 0.15], B.fireSec * (0.7 + 0.6 * spot(i, 33)), 0.9);
      this.cloud("smoke", at.add(out.scale(0.4)), out.scale(0.7).addInPlaceFromFloats(0, B.climb * (0.6 + 0.8 * spot(i, 34)), 0), [B.size * 0.35, B.size * 1.15], B.smokeSec * (0.7 + 0.5 * spot(i, 35)), B.thick);
    }
  }
  /** Mortar dust off a piece that is about to go. */
  private trickle(): void {
    const next = this.site.pending; if (next === null) return;
    const b = this.site.boxes[next]!, [x, z] = fromLot(b.p[0], b.p[2]); this.puff(x, b.p[1] - b.h[1], z, C.dust.size * 0.4);
  }
  /** What stands and what has come to rest, as one mesh to walk into. */
  private rebuildSolid(): void {
    this.solidRevision = this.site.revision; this.solidAge = 0;
    const { positions, indices, normals } = solidMesh(this.site.boxes);
    const data = new VertexData(); data.positions = positions; data.indices = indices; data.normals = normals; data.applyToMesh(this.solid, true); this.shadowsMoved();
  }

  update(dt: number): void {
    this.clock += dt;
    const p = this.walker.pose, near = Math.hypot(p.x - LOT_AT[0], p.z - LOT_AT[1]) < C.far;
    if (this.root.isEnabled() !== near) this.root.setEnabled(near);
    this.clouds = this.clouds.filter((d) => {
      d.age += dt; const k = d.age / d.sec; if (k >= 1) { d.mesh.setEnabled(false); this.spare.push(d.mesh); return false; }
      const s = Math.sqrt(k), { from, drift } = d; d.mesh.position.set(from.x + drift.x * s, from.y + drift.y * s, from.z + drift.z * s); d.mesh.scaling.setAll(d.size[0] + (d.size[1] - d.size[0]) * s); d.mesh.visibility = d.thick * Math.min(1, k * 14) * (1 - k) ** 1.5; return true;
    });
    if (!near) return;
    this.solidAge += dt;
    if (this.solidRevision !== this.site.revision && this.solidAge > (this.lite ? C.lite.solidSec : C.solidSec) && !this.rising) this.rebuildSolid();
    if (this.rising) { this.rising.age += dt; if (this.rising.age >= C.rebuildSec) this.rising = null; this.pose(); return; }
    if (this.quiet) return;
    const from = performance.now(); this.cost.steps = this.site.update(dt); this.cost.last = performance.now() - from; this.cost.worst = Math.max(this.cost.worst, this.cost.last);
    if (this.site.boxes.length !== this.known) this.sort();
    if (this.site.scorched) for (const g of this.groups.values()) this.color(g);
    this.pose();
    if (this.site.creaking && this.clock - this.creakAt > C.creakSec) { this.creakAt = this.clock; this.trickle(); }
    this.quiet = this.site.still && !this.sagging();
  }
  private before = 0;
  private sagging(): boolean { let sum = 0; for (const d of this.site.droop) sum += d; const moving = Math.abs(sum - this.before) > 1e-4; this.before = sum; return moving; }
}
