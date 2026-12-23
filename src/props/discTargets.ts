// What there is to throw at on the lawn, and how each one takes it: a chain basket, a giant donut, a trash can with a tenant, an office chair on the run and someone with their hands up.
import { Color3, Mesh, MeshBuilder, TransformNode, Vector3, type Scene, type StandardMaterial } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { intoFrame, type TargetKind } from "../modes/discGolf";
import type { V3 } from "../modes/snow";
import { Avatar, merge, paint, vertexColorMaterial } from "../player/avatar";
import { advancePhase, avatarPose, strideLen } from "../player/avatarAnim";
import { ease } from "../player/ballPose";
import { randomLook, type RGB } from "../player/character";
import { SquirrelRig } from "../world/squirrelMesh";
import { mulberry32 } from "./ambientMath";

const K = CONFIG.discGolf, T = K.targets, M = K.react, TAU = Math.PI * 2;
const STEEL: RGB = [0.62, 0.65, 0.68], GOLD: RGB = [0.95, 0.72, 0.16], BLACK: RGB = [0.1, 0.1, 0.11], WHITE: RGB = [0.94, 0.94, 0.92], RED: RGB = [0.82, 0.16, 0.14], DOUGH: RGB = [0.85, 0.6, 0.32], ICING: RGB = [0.96, 0.48, 0.66], WOOD: RGB = [0.5, 0.36, 0.22];
const SPRINKLES: readonly RGB[] = [[0.98, 0.9, 0.3], [0.4, 0.8, 0.95], [0.98, 0.98, 0.98], [0.55, 0.85, 0.4], [0.95, 0.35, 0.3]];

/** The disc as a target sees it. */
export interface Flying { p: V3; v: V3; flying: boolean }
interface Target { root: TransformNode; update(dt: number, disc: Flying | null, sinceHit: number): void; held?(): V3; shake?(from: V3, speed: number): void }

const cyl = (scene: Scene, c: RGB, d0: number, d1: number, h: number, y: number, x = 0, z = 0, sides = 20): Mesh => paint(MeshBuilder.CreateCylinder("part", { diameterBottom: d0, diameterTop: d1, height: h, tessellation: sides }, scene), c, x, y + h / 2, z);
const box = (scene: Scene, c: RGB, w: number, h: number, d: number, x: number, y: number, z: number): Mesh => paint(MeshBuilder.CreateBox("part", { width: w, height: h, depth: d }, scene), c, x, y, z);
/** A flat band standing on edge round the middle. */
const hoop = (scene: Scene, c: RGB, r: number, y0: number, y1: number): Mesh => paint(MeshBuilder.CreateLathe("part", { shape: [[r, y0], [r, y1], [r + 0.012, y1], [r + 0.012, y0], [r, y0]].map(([x, y]) => new Vector3(x!, y!, 0)), tessellation: 28, sideOrientation: Mesh.DOUBLESIDE }, scene), c);
const bar = (scene: Scene, c: RGB, a: readonly [number, number, number], b: readonly [number, number, number], r: number): Mesh => paint(MeshBuilder.CreateTube("part", { path: [new Vector3(...a), new Vector3(...b)], radius: r, tessellation: 8, cap: Mesh.CAP_ALL }, scene), c);

/** Pole, tray, band and a curtain of chains that swings away from a disc and jangles. */
function basket(scene: Scene, mat: StandardMaterial): Target {
  const B = T.basket, root = new TransformNode("discBasket", scene), n = B.chains * B.links;
  const spokes = Array.from({ length: 8 }, (_, i) => (i / 8) * TAU), at = (a: number, r: number, y: number): [number, number, number] => [Math.cos(a) * r, y, Math.sin(a) * r];
  const frame = merge([cyl(scene, STEEL, B.poleR * 2, B.poleR * 2, B.topY + 0.12, 0), cyl(scene, BLACK, 0.5, 0.42, 0.05, 0),
    hoop(scene, GOLD, B.r, B.bandY, B.topY), hoop(scene, GOLD, B.trayR, B.trayY - 0.05, B.trayY), hoop(scene, STEEL, B.trayR * 0.9, B.trayY - B.trayH, B.trayY - B.trayH + 0.02),
    ...spokes.flatMap((a) => [bar(scene, STEEL, at(a, B.trayR, B.trayY), at(a, B.trayR * 0.9, B.trayY - B.trayH), 0.008), bar(scene, STEEL, at(a, B.trayR * 0.9, B.trayY - B.trayH), at(a, 0, B.trayY - B.trayH), 0.008), bar(scene, STEEL, at(a, B.r, B.topY - 0.02), at(a, 0, B.topY - 0.02), 0.008)]),
  ], "discBasket", mat);
  frame.parent = root;
  const link = merge([paint(MeshBuilder.CreateTorus("link", { diameter: 0.05, thickness: 0.013, tessellation: 7 }, scene), [0.78, 0.8, 0.83])], "discChains", mat), m = new Float32Array(n * 16);
  link.parent = root;
  link.thinInstanceSetBuffer("matrix", m, 16, false);
  link.alwaysSelectAsActiveMesh = true;
  let t = 0, rattle = 0, push = { x: 0, z: 0 };
  const drape = (): void => {
    for (let c = 0; c < B.chains; c++) {
      const a = (c / B.chains) * TAU, x0 = Math.cos(a) * B.r * 0.94, z0 = Math.sin(a) * B.r * 0.94, x1 = Math.cos(a) * B.inner, z1 = Math.sin(a) * B.inner, top = B.topY - 0.03, low = B.trayY + 0.06;
      for (let k = 0; k < B.links; k++) {
        const s = (k + 0.5) / B.links, loose = Math.sin(Math.PI * s), buzz = rattle * loose * 0.05;
        const x = x0 + (x1 - x0) * s ** 1.6 + push.x * loose + Math.sin(t * 41 + c * 2.1 + k) * buzz, z = z0 + (z1 - z0) * s ** 1.6 + push.z * loose + Math.cos(t * 37 + c * 1.7 + k) * buzz, y = top + (low - top) * s * (0.7 + 0.3 * s);
        const o = (c * B.links + k) * 16, flat = k % 2 ? 0 : Math.PI / 2, ca = Math.cos(a + flat), sa = Math.sin(a + flat); // links stand on edge, every other one turned
        m.set([ca, 0, sa, 0, -sa, 0, ca, 0, 0, 1.45, 0, 0, x, y, z, 1], o); // hole sideways, long way down
      }
    }
    link.thinInstanceBufferUpdated("matrix");
  };
  drape();
  let v = { x: 0, z: 0 };
  return {
    root,
    shake: (dir, speed) => { v = { x: dir.x * M.chainPush, z: dir.z * M.chainPush }; rattle = Math.min(1, speed / 8 + 0.4); },
    update: (dt) => {
      if (rattle < 0.004 && Math.hypot(push.x, push.z) < 5e-4) return;
      t += dt;
      const steps = Math.max(1, Math.ceil(dt * 120)), h = dt / steps;
      for (let i = 0; i < steps; i++) { v = { x: (v.x - push.x * M.chainStiff * h) * (1 - M.chainDamp * h), z: (v.z - push.z * M.chainStiff * h) * (1 - M.chainDamp * h) }; push = { x: push.x + v.x * h, z: push.z + v.z * h }; }
      rattle *= Math.exp(-2.2 * dt);
      drape();
    },
    held: () => ({ x: 0.13, y: B.trayY - B.trayH + 0.05, z: 0.1 }),
  };
}

/** Pink icing, sprinkles, and a hole worth aiming at. Wobbles when clipped and twirls when beaten. */
function donut(scene: Scene, mat: StandardMaterial): Target {
  const D = T.donut, root = new TransformNode("discDonut", scene), spin = new TransformNode("discDonutTurn", scene), rng = mulberry32(5), up = (m: Mesh): Mesh => { m.rotation.x = Math.PI / 2; m.bakeCurrentTransformIntoVertices(); return m; };
  spin.parent = root;
  const ring = (c: RGB, r: number, tube: number, z: number): Mesh => { const m = up(MeshBuilder.CreateTorus("part", { diameter: r * 2, thickness: tube * 2, tessellation: 40 }, scene)); return paint(m, c, 0, D.y, z); };
  const sprinkles = Array.from({ length: 70 }, (_, i) => {
    const a = rng() * TAU, b = -0.85 + rng() * 1.7, side = i % 2 ? 1 : -1, r = D.r + Math.sin(b) * (D.tube + 0.012), z = side * Math.cos(b) * (D.tube + 0.012);
    const m = MeshBuilder.CreateBox("part", { width: 0.035, height: 0.11, depth: 0.03 }, scene);
    m.rotation.z = rng() * TAU;
    m.bakeCurrentTransformIntoVertices();
    return paint(m, SPRINKLES[i % SPRINKLES.length]!, Math.cos(a) * r, D.y + Math.sin(a) * r, z);
  });
  const low = D.y - D.r - D.tube;
  merge([ring(DOUGH, D.r, D.tube, 0), ring(ICING, D.r, D.tube * 0.93, D.tube * 0.13), ring(ICING, D.r, D.tube * 0.93, -D.tube * 0.13), ...sprinkles], "discDonut", mat).parent = spin;
  merge([cyl(scene, WOOD, 0.16, 0.16, low + 0.1, 0), box(scene, WOOD, 1.1, 0.08, 0.16, 0, 0.04, 0), box(scene, WOOD, 0.16, 0.08, 0.9, 0, 0.04, 0)], "discDonutStand", mat).parent = root;
  let wob = 0, wv = 0;
  return {
    root,
    shake: (_, speed) => { wv += Math.min(3, speed * 0.25); },
    update: (dt, _, since) => {
      for (let i = 0, n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; i < n; i++) { wv += (-wob * 90 - wv * 2.5) * h; wob += wv * h; }
      spin.rotation.y = wob * 0.5 + (since >= 0 ? TAU * 2 * (1 - (1 - Math.min(1, since / M.twirlSec)) ** 3) : 0);
    },
  };
}

/** Rattles, blows its lid, and the resident comes up to complain. */
function bin(scene: Scene, mat: StandardMaterial): Target {
  const B = T.bin, root = new TransformNode("discBin", scene), can = new TransformNode("discBinCan", scene), r = B.r;
  can.parent = root;
  const shell = paint(MeshBuilder.CreateLathe("part", { shape: [[0.001, 0.02], [r * 0.82, 0.02], [r * 0.9, B.h * 0.5], [r, B.h * 0.94], [r * 0.93, B.h * 0.94], [r * 0.8, 0.08], [0.001, 0.08]].map(([x, y]) => new Vector3(x!, y!, 0)), tessellation: 22, sideOrientation: Mesh.DOUBLESIDE }, scene), [0.16, 0.17, 0.18]);
  merge([shell, hoop(scene, GOLD, r * 0.985, B.h * 0.88, B.h * 0.94), hoop(scene, GOLD, r * 0.915, B.h * 0.48, B.h * 0.55), ...Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * TAU; return bar(scene, BLACK, [Math.cos(a) * r * 0.84, 0.05, Math.sin(a) * r * 0.84], [Math.cos(a) * r * 0.985, B.h * 0.88, Math.sin(a) * r * 0.985], 0.012); })], "discBin", mat).parent = can;
  const lid = merge([paint(MeshBuilder.CreateLathe("part", { shape: [[0.001, 0.13], [r * 0.6, 0.1], [r * 1.05, 0.02], [r * 1.05, 0], [0.001, 0.01]].map(([x, y]) => new Vector3(x!, y!, 0)), tessellation: 22, sideOrientation: Mesh.DOUBLESIDE }, scene), GOLD), box(scene, BLACK, 0.16, 0.03, 0.04, 0, 0.14, 0)], "discBinLid", mat);
  lid.parent = root;
  const pet = new SquirrelRig(scene, 1);
  pet.root.parent = root;
  for (const m of pet.meshes) { m.isPickable = false; m.layerMask = CONFIG.render.sharedLayerMask; }
  pet.setVisible(false);
  let dir = { x: 0, z: -1 };
  return {
    root,
    shake: (d) => { dir = { x: d.x, z: d.z }; },
    update: (dt, _, since) => {
      const s = Math.max(0, since), hit = since >= 0, rock = hit ? Math.sin(s * 15) * Math.exp(-s * 3.2) * 0.3 : 0;
      can.rotation.set(dir.z * rock, 0, -dir.x * rock);
      const fall = Math.min(s, M.lidSec), up = hit ? 3.4 * fall - (3.4 / M.lidSec + B.h * 0.94 / M.lidSec ** 2) * fall * fall : 0; // up, over and onto the grass
      lid.position.set(dir.x * fall * 1.1, Math.max(0.02, B.h * 0.94 + up), dir.z * fall * 1.1);
      lid.rotation.set(fall >= M.lidSec ? 0.08 : fall * TAU / M.lidSec, fall * 3, 0);
      const out = ease(M.petAt, M.petAt + 0.22, s) * (1 - ease(K.hitSec - 0.4, K.hitSec - 0.1, s));
      pet.setVisible(hit && out > 0.01);
      if (out > 0.01) {
        pet.place(0, B.h * 0.94 - 0.3 + out * 0.27 + Math.max(0, Math.sin((s - M.petAt) * 11)) * 0.05 * Math.exp(-(s - M.petAt) * 2), 0, Math.sin(s * 2.6) * 0.5, 0.9);
        pet.animate(0, true, false, dt);
      }
    },
  };
}

/** Rolls back and forth with a bullseye on its back, and spins off when hit. */
function chair(scene: Scene, mat: StandardMaterial): Target {
  const root = new TransformNode("discChair", scene), top = new TransformNode("discChairSeat", scene), legs = Array.from({ length: 5 }, (_, i) => (i / 5) * TAU);
  top.parent = root;
  merge([cyl(scene, BLACK, 0.06, 0.06, 0.34, 0.12, 0, 0, 10), ...legs.flatMap((a) => [bar(scene, BLACK, [0, 0.13, 0], [Math.cos(a) * 0.32, 0.09, Math.sin(a) * 0.32], 0.024), paint(MeshBuilder.CreateSphere("part", { diameter: 0.075, segments: 6 }, scene), [0.25, 0.25, 0.27], Math.cos(a) * 0.33, 0.038, Math.sin(a) * 0.33)])], "discChairBase", mat).parent = root;
  const disc = (c: RGB, d: number, z: number): Mesh => { const m = MeshBuilder.CreateCylinder("part", { diameter: d, height: 0.012, tessellation: 28 }, scene); m.rotation.x = Math.PI / 2; m.bakeCurrentTransformIntoVertices(); return paint(m, c, 0, 0.93, z); };
  merge([box(scene, [0.2, 0.24, 0.32], 0.5, 0.09, 0.48, 0, 0.5, 0), box(scene, [0.2, 0.24, 0.32], 0.5, 0.58, 0.07, 0, 0.93, -0.2), box(scene, BLACK, 0.06, 0.3, 0.04, 0, 0.6, -0.25),
    ...[-1, 1].flatMap((s) => [box(scene, BLACK, 0.04, 0.2, 0.04, s * 0.29, 0.62, 0), box(scene, BLACK, 0.06, 0.035, 0.3, s * 0.29, 0.73, 0.02)]),
    ...[1, -1].flatMap((s) => [disc(WHITE, 0.52, -0.2 + s * 0.037), disc(RED, 0.4, -0.2 + s * 0.043), disc(WHITE, 0.27, -0.2 + s * 0.049), disc(RED, 0.13, -0.2 + s * 0.055)])], "discChairTop", mat).parent = top;
  let t = 0;
  return { root, update: (dt, _, since) => {
    t += dt;
    top.rotation.y = since < 0 ? Math.sin(t * 1.3) * 0.35 : TAU * 4 * (1 - (1 - Math.min(1, since / M.chairSpinSec)) ** 3);
    top.rotation.z = since < 0 ? 0 : Math.sin(since * 14) * 0.12 * Math.exp(-since * 2);
  } };
}

/** Somebody with both hands up: follows the disc, takes a step for it, catches it and says so with their arms. */
function catcher(scene: Scene, rng: () => number): Target {
  const C = T.catcher, root = new TransformNode("discCatcher", scene), who = new Avatar(scene, randomLook(rng));
  who.root.parent = root;
  let t = 0, x = 0, phase = 0, got: V3 = { x: 0.3, y: 1.6, z: 0.3 }, near = 0, at: V3 = { x: 0, y: 1.72, z: 0.24 };
  return {
    root,
    update: (dt, disc, since) => {
      t += dt;
      const p = disc && intoFrame({ x: root.position.x, y: root.position.y, z: root.position.z, yaw: root.rotation.y }, disc.p), coming = since < 0 && !!p && disc.flying && p.z > 0 && p.z < C.noticeM;
      const to = coming ? Math.max(-C.step, Math.min(C.step, p.x)) : since < 0 ? 0 : x, go = Math.max(-C.pace * dt, Math.min(C.pace * dt, to - x)), speed = dt > 0 ? Math.abs(go) / dt : 0;
      x += go;
      phase = advancePhase(phase, speed, dt, strideLen(speed));
      const hop = since >= 0 ? Math.abs(Math.sin(since * 9)) * 0.16 * Math.exp(-since * 0.7) : 0;
      who.place(x, hop, 0, 0);
      who.apply(avatarPose({ mode: "walk", speed, grounded: true, vy: 0, slide: false, ride: null, phase, time: t, climbT: 0, stride: strideLen(speed), scale: who.restScale, noStretch: true, ...(since >= 0 ? { emote: { kind: "cheer", elapsed: Math.min(since, 1.6) } } : {}) }), speed > 0.1 ? 0 : dt);
      if (since < 0) {
        near = coming ? ease(C.noticeM, 3, p.z) : 0;
        if (coming) at = { x: Math.max(-0.35, Math.min(0.35, p.x - x)), y: Math.max(0.6, Math.min(1.95, p.y)), z: 0.42 };
      }
      const hold = 1 - ease(0.12, 0.45, since); // the hands stay on the catch for a moment, then go up
      if (hold > 0) {
        const k = who.restScale, wave = Math.sin(t * 5) * 0.05 * (1 - near); // hands up asking for it, then to where it is
        for (const side of [0, 1] as const) {
          const s = side ? 1 : -1, w = { x: x + (at.x * near + s * (0.3 - 0.18 * near)) * k, y: ((1.72 + wave * s) * (1 - near) + at.y * near) * k, z: (0.24 * (1 - near) + at.z * near) * k };
          const world = (q: V3, dir: boolean): Vector3 => { const c = Math.cos(root.rotation.y), n = Math.sin(root.rotation.y), o = dir ? { x: 0, y: 0, z: 0 } : root.position; return new Vector3(o.x + q.x * c + q.z * n, o.y + q.y, o.z + q.z * c - q.x * n); };
          who.reach(side, world(w, false), world({ x: -s * 0.35 * near, y: 0, z: 1 }, true), world({ x: 0, y: 1, z: 0.1 }, true), world({ x: s * 0.9, y: -0.6, z: -0.1 }, true), hold);
        }
      }
      if (since < 0) who.face.express("happy", 0.6, 0.3);
      else if (since < 0.05) who.face.express("happy", 1, K.hitSec);
      const hand = who.handPos(1);
      if (hand) got = { x: hand.x, y: hand.y, z: hand.z };
    },
    held: () => got,
  };
}

/** The one target on the lawn. Each kind is built the first time it comes up and kept. */
export class DiscTargets {
  /** Where it is now and which way it faces, for the disc to meet. */
  readonly at = { x: 0, y: 0, z: 0, yaw: 0 };
  kind: TargetKind | null = null;
  private readonly built = new Map<TargetKind, Target>();
  private readonly mat: StandardMaterial;
  private home = { x: 0, z: 0 };
  private slid = { x: 0, z: 0 }; // how the chair is rolling once hit
  age = 0; // seconds it has been up: where the chair is on its way
  private since = -1; // seconds since it was hit, or -1
  private leaving = -1;

  constructor(private readonly scene: Scene, private readonly floorAt: (x: number, z: number) => number, private readonly rng: () => number = Math.random) {
    this.mat = vertexColorMaterial(scene, "discTargets");
    this.mat.backFaceCulling = false;
    this.mat.emissiveColor = new Color3(M.glow, M.glow, M.glow); // findable after dark
  }

  private make(kind: TargetKind): Target {
    const { scene, mat } = this, t = kind === "basket" ? basket(scene, mat) : kind === "donut" ? donut(scene, mat) : kind === "bin" ? bin(scene, mat) : kind === "chair" ? chair(scene, mat) : catcher(scene, this.rng);
    for (const m of t.root.getChildMeshes()) { m.isPickable = false; m.layerMask = CONFIG.render.sharedLayerMask; }
    this.built.set(kind, t);
    return t;
  }

  show(kind: TargetKind, spot: { x: number; z: number; yaw: number }): void {
    this.hide();
    const t = this.built.get(kind) ?? this.make(kind);
    this.kind = kind;
    this.home = { x: spot.x, z: spot.z };
    this.slid = { x: 0, z: 0 };
    Object.assign(this.at, { x: spot.x, y: this.floorAt(spot.x, spot.z), z: spot.z, yaw: spot.yaw });
    this.age = 0;
    this.since = this.leaving = -1;
    t.root.setEnabled(true);
    this.update(0, null);
  }

  /** The disc touched it. good: that counts. */
  touch(v: V3, good: boolean): void {
    const speed = Math.hypot(v.x, v.y, v.z) || 1, d = intoFrame({ x: 0, y: 0, z: 0, yaw: this.at.yaw }, v);
    if (good) { this.since = 0; this.slid = { x: v.x / speed * M.chairRoll, z: v.z / speed * M.chairRoll }; }
    this.now?.shake?.({ x: d.x / speed, y: d.y / speed, z: d.z / speed }, speed);
  }

  private get now(): Target | undefined { return this.kind ? this.built.get(this.kind) : undefined; }

  /** Where a caught disc sits, in the world. Null when this target does not keep it. */
  held(): V3 | null {
    const h = this.now?.held?.();
    if (!h || this.kind === "catcher") return h ?? null;
    const s = Math.sin(this.at.yaw), c = Math.cos(this.at.yaw);
    return { x: this.at.x + h.x * c + h.z * s, y: this.at.y + h.y, z: this.at.z + h.z * c - h.x * s };
  }

  /** Shrink away. */
  leave(): void { if (this.kind && this.leaving < 0) this.leaving = 0; }

  update(dt: number, disc: Flying | null): void {
    const t = this.now;
    if (!t) return;
    this.age += dt;
    if (this.since >= 0) this.since += dt;
    if (this.leaving >= 0 && (this.leaving += dt) >= K.goSec) return this.hide();
    if (this.kind === "chair") {
      const c = T.chair, side = { x: Math.cos(this.at.yaw), z: -Math.sin(this.at.yaw) };
      if (this.since >= 0) { const k = Math.exp(-M.chairSlow * dt); this.at.x += this.slid.x * dt; this.at.z += this.slid.z * dt; this.slid = { x: this.slid.x * k, z: this.slid.z * k }; }
      else { const s = Math.sin(this.age * c.speed / c.track) * c.track; this.at.x = this.home.x + side.x * s; this.at.z = this.home.z + side.z * s; }
      this.at.y = this.floorAt(this.at.x, this.at.z);
    }
    const k = Math.min(1, this.age / K.popSec), pop = 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; // past full size and back
    t.root.position.set(this.at.x, this.at.y, this.at.z);
    t.root.rotation.y = this.at.yaw;
    t.root.scaling.setAll(Math.max(0.001, this.leaving >= 0 ? 1 - this.leaving / K.goSec : pop));
    t.update(dt, disc, this.since);
  }

  hide(): void { this.now?.root.setEnabled(false); this.kind = null; }

  dispose(): void { for (const t of this.built.values()) t.root.dispose(false, false); this.mat.dispose(); }
}
