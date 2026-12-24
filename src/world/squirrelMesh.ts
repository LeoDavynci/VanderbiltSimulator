import { Color3, MaterialPluginBase, Mesh, type Scene, StandardMaterial, TransformNode, type UniformBuffer, VertexData } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { mulberry32 } from "../props/ambientMath";
import { SQUIRREL_PARTS } from "../props/squirrelAnim";

// Low poly squirrel: flat shaded vertex colored ellipsoids, one mesh per jointed part.
// Root sits on the ground under the body, +z forward. Positive leg swing is forward, positive pitch is nose up.

type V = readonly [number, number, number];
type RGB = V;
const R = CONFIG.squirrelRig;

export interface SquirrelBuild {
  id: string; label: string;
  /** Shape multipliers: overall size, body width, height and length, head size, leg length, tail length and fluff, fur roughness (0 smooth). */
  scale: number; w: number; h: number; len: number; head: number; leg: number; tail: number; fluff: number; fur: number;
  /** Colors: sides, back, belly, tail fringe. */
  coat: RGB; back: RGB; belly: RGB; rim: RGB;
}

const GRAY = { coat: [0.46, 0.44, 0.41], back: [0.36, 0.31, 0.26], belly: [0.9, 0.88, 0.83], rim: [0.86, 0.85, 0.82] } as const;
const BASE = { scale: 1.15, w: 1, h: 1, len: 1, head: 1, leg: 1, tail: 1, fluff: 1, fur: 0.06, ...GRAY };

export const SQUIRREL_BUILDS: readonly SquirrelBuild[] = [
  { ...BASE, id: "gray", label: "Eastern gray" },
  { ...BASE, id: "chunky", label: "Chunky campus regular", w: 1.32, h: 1.15, len: 1.05, head: 1.06, leg: 0.88, coat: [0.48, 0.44, 0.39] },
  { ...BASE, id: "lean", label: "Lean sprinter", w: 0.82, h: 0.9, len: 1.12, leg: 1.15, tail: 1.05, fluff: 0.82, coat: [0.5, 0.42, 0.34], back: [0.4, 0.32, 0.24], belly: [0.86, 0.8, 0.7], rim: [0.78, 0.74, 0.66] },
  { ...BASE, id: "juvenile", label: "Tiny juvenile", scale: 0.78, head: 1.28, leg: 0.92, tail: 0.9, fluff: 0.85, fur: 0.1, coat: [0.52, 0.5, 0.47] },
  { ...BASE, id: "fluffy", label: "Fluffy tail", tail: 1.12, fluff: 1.45, fur: 0.16, coat: [0.58, 0.57, 0.55], back: [0.45, 0.43, 0.41], belly: [0.95, 0.94, 0.9], rim: [0.97, 0.97, 0.95] },
  { ...BASE, id: "fox", label: "Fox squirrel (red)", scale: 1.28, w: 1.08, coat: [0.62, 0.38, 0.2], back: [0.45, 0.3, 0.2], belly: [0.85, 0.55, 0.3], rim: [0.88, 0.6, 0.32] },
  { ...BASE, id: "black", label: "Black morph", coat: [0.12, 0.11, 0.1], back: [0.08, 0.07, 0.07], belly: [0.2, 0.17, 0.15], rim: [0.3, 0.26, 0.22] },
];

const EYE: RGB = [0.03, 0.03, 0.035], NOSE: RGB = [0.22, 0.13, 0.13], WHISKER: RGB = [0.1, 0.09, 0.08];
const dim = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
const TAIL_N = 4;
const TAIL_REST = [0.95, 0.5, 0.35, -0.35]; // segment bends, positive curls up toward the head: rises behind, tip flips back

/** Flat shaded vertex colored triangle soup. */
class Geo {
  pos: number[] = []; nrm: number[] = []; col: number[] = [];
  get triangles(): number { return this.pos.length / 9; }
  /** Wound so the face points away from ref (Babylon front face: (a - b) x (c - b)). */
  tri(a: V, b: V, c: V, rgb: RGB, ref: V): void {
    const u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - b[0], c[1] - b[1], c[2] - b[2]];
    let n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    const l = Math.hypot(n[0]!, n[1]!, n[2]!);
    if (l < 1e-12) return; // collapsed pole slivers
    const m = [(a[0] + b[0] + c[0]) / 3 - ref[0], (a[1] + b[1] + c[1]) / 3 - ref[1], (a[2] + b[2] + c[2]) / 3 - ref[2]];
    const pts = m[0]! * n[0]! + m[1]! * n[1]! + m[2]! * n[2]! < 0 ? (n = n.map((x) => -x), [a, c, b]) : [a, b, c];
    for (const p of pts) { this.pos.push(p[0], p[1], p[2]); this.nrm.push(n[0]! / l, n[1]! / l, n[2]! / l); this.col.push(rgb[0], rgb[1], rgb[2], 1); }
  }
}

const hash = (a: number, b: number, s: number): number => { const x = Math.sin(a * 12.9898 + b * 78.233 + s * 37.719) * 43758.5453; return x - Math.floor(x); };

interface Ell { c: V; r: V; paint: RGB | ((d: V) => RGB); seg?: number; rings?: number; pitch?: number; yaw?: number; egg?: number; jitter?: number; seed?: number }

/** Ellipsoid of radii r at c. paint gets the unit direction of each face in the part's own frame. pitch tips +z up, yaw turns +z toward +x. egg grows the +z end; jitter roughens the surface like fur. */
function ell(g: Geo, o: Ell): void {
  const seg = o.seg ?? 8, rings = o.rings ?? 6, cp = Math.cos(o.pitch ?? 0), sp = Math.sin(o.pitch ?? 0), cy = Math.cos(o.yaw ?? 0), sy = Math.sin(o.yaw ?? 0);
  const paint = typeof o.paint === "function" ? o.paint : (): RGB => o.paint as RGB;
  const dirs: V[][] = [], pts: V[][] = [];
  for (let i = 0; i <= rings; i++) {
    const th = (Math.PI * i) / rings, dr: V[] = [], pr: V[] = [];
    for (let j = 0; j < seg; j++) {
      const ph = (2 * Math.PI * j) / seg, d: V = [Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph)];
      const k = 1 + (o.egg ?? 0) * d[2] + (i > 0 && i < rings ? (o.jitter ?? 0) * (hash(i, j, o.seed ?? 0) * 2 - 1) : 0);
      const x = d[0] * o.r[0] * k, y0 = d[1] * o.r[1] * k, z0 = d[2] * o.r[2] * k;
      const y = y0 * cp + z0 * sp, z = z0 * cp - y0 * sp;
      dr.push(d); pr.push([o.c[0] + x * cy + z * sy, o.c[1] + y, o.c[2] + z * cy - x * sy]);
    }
    dirs.push(dr); pts.push(pr);
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) {
    const j1 = (j + 1) % seg, q: [number, number][] = [[i, j], [i, j1], [i + 1, j1], [i + 1, j]];
    const s = [0, 0, 0];
    for (const [x, y] of q) for (let e = 0; e < 3; e++) s[e]! += dirs[x]![y]![e]!;
    const l = Math.hypot(s[0]!, s[1]!, s[2]!) || 1, rgb = paint([s[0]! / l, s[1]! / l, s[2]! / l]);
    const [a, b, c, d] = q.map(([x, y]) => pts[x]![y]!) as [V, V, V, V];
    g.tri(a, b, c, rgb, o.c); g.tri(a, c, d, rgb, o.c);
  }
}

/** Closed cone from a base ring of radius r at base to tip (ear tufts). */
function cone(g: Geo, base: V, tip: V, r: number, rgb: RGB, seg = 4): void {
  const ring: V[] = Array.from({ length: seg }, (_, j) => { const a = (2 * Math.PI * j) / seg; return [base[0] + r * Math.cos(a), base[1], base[2] + r * Math.sin(a)]; });
  const mid: V = [(base[0] * 2 + tip[0]) / 3, (base[1] * 2 + tip[1]) / 3, (base[2] * 2 + tip[2]) / 3];
  ring.forEach((p, j) => { const q = ring[(j + 1) % seg]!; g.tri(p, q, tip, rgb, mid); g.tri(p, q, base, rgb, mid); });
}

/** One thin sliver, seen from both sides through the two sided material. */
const sliver = (g: Geo, a: V, b: V, w: number, rgb: RGB): void =>
  g.tri([a[0], a[1] + w, a[2]], [a[0], a[1] - w, a[2]], b, rgb, [a[0], a[1], a[2] - 1]);

/** Rest layout and per-part geometry for one build, in meters before build.scale. Pivots are in the parent's frame. */
export function squirrelParts(b: SquirrelBuild) {
  const hipH = 0.075 * b.leg, hs = b.head, seed = b.id.length * 7;
  const fur = (d: V): RGB => (d[1] < -0.45 ? b.belly : d[1] > 0.55 ? b.back : b.coat);
  const paw = dim(b.coat, 0.7);

  const torso = new Geo();
  ell(torso, { c: [0, 0.028 * b.h, 0.055 * b.len], r: [0.05 * b.w, 0.052 * b.h, 0.095 * b.len], paint: fur, seg: 10, rings: 7, egg: -0.12, jitter: b.fur * 0.5, seed });
  for (const s of [-1, 1]) ell(torso, { c: [s * 0.03 * b.w, 0.012 * b.h, -0.005 * b.len], r: [0.034 * b.w, 0.045 * b.h, 0.05 * b.len], paint: fur, seg: 8, rings: 5, jitter: b.fur * 0.5, seed: seed + s });
  ell(torso, { c: [0, 0.012 * b.h, 0.125 * b.len], r: [0.038 * b.w, 0.042 * b.h, 0.045 * b.len], paint: (d) => (d[1] < -0.2 || d[2] > 0.6 ? b.belly : fur(d)), seg: 8, rings: 5 });

  const head = new Geo(), H = (x: number, y: number, z: number): V => [x * hs, y * hs, z * hs];
  ell(head, { c: H(0, 0.012, 0.022), r: H(0.04, 0.038, 0.045), paint: (d) => (d[1] < -0.35 && d[2] > -0.3 ? b.belly : fur(d)), seg: 10, rings: 7, jitter: b.fur * 0.3, seed: seed + 3 });
  ell(head, { c: H(0, -0.002, 0.06), r: H(0.024, 0.022, 0.028), paint: (d) => (d[1] < -0.2 ? b.belly : b.coat), pitch: -0.15, seg: 8, rings: 5 });
  ell(head, { c: H(0, 0.004, 0.087), r: H(0.008, 0.007, 0.006), paint: NOSE, seg: 6, rings: 4 });
  for (const s of [-1, 1]) {
    ell(head, { c: H(s * 0.033, 0.023, 0.047), r: H(0.005, 0.005, 0.005), paint: EYE, seg: 8, rings: 5 }); // plain black dot, derpy
    ell(head, { c: H(s * 0.022, 0.048, 0.012), r: H(0.012, 0.021, 0.006), paint: (d) => (d[2] > 0.5 ? dim(b.belly, 0.85) : b.back), yaw: s * 0.3, seg: 6, rings: 4 });
    cone(head, H(s * 0.024, 0.063, 0.011), H(s * 0.028, 0.063 + 0.014 * b.fluff, 0.006), 0.005 * hs, b.back);
    for (const k of [-1, 0, 1]) sliver(head, H(s * 0.017, -0.004, 0.075), H(s * 0.062, 0.006 + k * 0.012, 0.068 - k * 0.006), 0.0012 * hs, WHISKER);
  }

  const legF = new Geo(), lf = hipH - 0.005;
  ell(legF, { c: [0, -lf * 0.45, 0], r: [0.013 * b.w ** 0.5, lf * 0.55, 0.015], paint: b.coat, seg: 6, rings: 4 });
  ell(legF, { c: [0, -lf + 0.007, 0.008], r: [0.011, 0.007, 0.014], paint: paw, seg: 6, rings: 4 });
  const legH = new Geo();
  ell(legH, { c: [0, -hipH * 0.5, -0.012], r: [0.013 * b.w ** 0.5, hipH * 0.52, 0.016], paint: fur, pitch: -0.25, seg: 6, rings: 4 });
  ell(legH, { c: [0, -hipH + 0.007, 0.02], r: [0.012, 0.007, 0.03], paint: paw, seg: 6, rings: 4 }); // long hind foot

  const tailLen = [0.05, 0.07, 0.075, 0.07].map((l) => l * b.tail), girth = [0.55, 0.85, 1, 0.9];
  const tail = tailLen.map((L, k) => {
    const g = new Geo(), rx = 0.03 * b.fluff * girth[k]!, ry = 0.042 * b.fluff * girth[k]!;
    ell(g, { c: [0, 0, -L / 2], r: [rx, ry, L * 0.7], paint: (d) => (d[1] > 0.6 ? b.back : dim(b.coat, 0.95)), seg: 8, rings: 5, jitter: b.fur, seed: seed + 10 + k });
    ell(g, { c: [0, 0, -L / 2], r: [rx * 0.45, ry * 1.2, L * 0.78], paint: b.rim, seg: 6, rings: 4, jitter: b.fur * 1.3, seed: seed + 20 + k }); // pale fringe shows only on the rim
    return g;
  });

  return {
    hipH, torso, head, legF, legH, tail, tailLen, tailRest: TAIL_REST,
    hips: [0, hipH, -0.04 * b.len] as V, // root frame
    headAt: [0, 0.055 * b.h, 0.165 * b.len] as V, tailAt: [0, 0.05 * b.h, -0.035 * b.len] as V, // hips frame
    shoulder: [0.026 * b.w, -0.005, 0.12 * b.len] as V, hip: [0.036 * b.w, 0, -0.005 * b.len] as V, // hips frame, x mirrored per side
  };
}

function toMesh(g: Geo, name: string, scene: Scene, mat: StandardMaterial, parent: TransformNode | null): Mesh {
  const m = new Mesh(name, scene), vd = new VertexData();
  vd.positions = g.pos; vd.normals = g.nrm; vd.colors = g.col;
  vd.indices = Array.from({ length: g.pos.length / 3 }, (_, i) => i);
  vd.applyToMesh(m);
  m.material = mat; m.parent = parent; m.isPickable = false;
  return m;
}

const POSE_KEYS = ["lift", "pitch", "roll", "flex", "head", "look", "fl", "fr", "hl", "hr", "t0", "t1", "t2", "t3", "w0", "w1", "w2", "w3"] as const;
type Pose = Record<(typeof POSE_KEYS)[number], number>;
const zeroPose = (): Pose => Object.fromEntries(POSE_KEYS.map((k) => [k, 0])) as Pose;
type Mode = "idle" | "bound" | "leap" | "climb";
const MODES: readonly Mode[] = ["idle", "bound", "leap", "climb"];

/** Posable player squirrel: about 0.45 m nose to tail for the standard builds. */
export class SquirrelRig {
  readonly root: TransformNode;
  readonly meshes: Mesh[] = [];
  readonly triangles: number;
  private mat: StandardMaterial;
  private hips: TransformNode;
  private torso: Mesh;
  private headN: TransformNode;
  private legs: TransformNode[]; // fl, fr, hl, hr
  private tail: TransformNode[];
  private hipH: number;
  private headZ: number;
  private shoulderZ: number;
  private t = 0;
  private phase = 0;
  private weights: Record<Mode, number> = { idle: 1, bound: 0, leap: 0, climb: 0 };
  private sit = 0;
  private look = 0;
  private rng: () => number;
  private act: { kind: "none" | "sit" | "look" | "flick"; left: number; gap: number; yaw: number; t: number } = { kind: "none", left: 0, gap: 1, yaw: 0, t: 0 };

  constructor(scene: Scene, buildIndex: number) {
    const b = SQUIRREL_BUILDS[((buildIndex % SQUIRREL_BUILDS.length) + SQUIRREL_BUILDS.length) % SQUIRREL_BUILDS.length]!;
    const p = squirrelParts(b);
    this.rng = mulberry32(buildIndex * 977 + 13);
    this.mat = new StandardMaterial(`squirrel-${b.id}`, scene);
    this.mat.specularColor = Color3.Black();
    this.mat.backFaceCulling = false; // whiskers are single slivers
    this.mat.twoSidedLighting = true;
    this.root = new TransformNode(`squirrel-${b.id}`, scene);
    this.root.scaling.setAll(b.scale);
    this.hipH = p.hipH; this.headZ = p.headAt[2]; this.shoulderZ = p.shoulder[2];
    this.hips = new TransformNode("squirrel-hips", scene);
    this.hips.parent = this.root;
    this.hips.position.set(...p.hips);
    const node = (name: string, parent: TransformNode, at: V): TransformNode => {
      const n = new TransformNode(name, scene); n.parent = parent; n.position.set(...at); return n;
    };
    const add = (g: Geo, name: string, parent: TransformNode): Mesh => { const m = toMesh(g, name, scene, this.mat, parent); this.meshes.push(m); return m; };
    this.torso = add(p.torso, "squirrel-torso", this.hips);
    this.headN = node("squirrel-head", this.hips, p.headAt);
    add(p.head, "squirrel-headMesh", this.headN);
    this.legs = [
      node("squirrel-fl", this.hips, [-p.shoulder[0], p.shoulder[1], p.shoulder[2]]), node("squirrel-fr", this.hips, p.shoulder),
      node("squirrel-hl", this.hips, [-p.hip[0], p.hip[1], p.hip[2]]), node("squirrel-hr", this.hips, p.hip),
    ];
    this.legs.forEach((n, i) => add(i < 2 ? p.legF : p.legH, `${n.name}Mesh`, n));
    let parent = node("squirrel-tail0", this.hips, p.tailAt);
    this.tail = [parent];
    p.tail.forEach((g, k) => {
      add(g, `squirrel-tail${k}Mesh`, parent);
      if (k < TAIL_N - 1) { parent = node(`squirrel-tail${k + 1}`, parent, [0, 0, -p.tailLen[k]!]); this.tail.push(parent); }
    });
    this.triangles = [p.torso, p.head, p.legF, p.legF, p.legH, p.legH, ...p.tail].reduce((s, g) => s + g.triangles, 0);
    this.apply(zeroPose());
  }

  /** Root on the ground at (x, y, z). Yaw 0 faces +z (north), positive turns toward +x. Positive pitch tips the nose up, for a trunk. */
  place(x: number, y: number, z: number, yaw: number, pitch = 0): void {
    this.root.position.set(x, y, z);
    this.root.rotation.set(-pitch, yaw, 0); // Babylon's positive x rotation tips +z down
  }

  /** speed in m/s along the ground or up the trunk. Blends between idle, bounding run, leap and climb poses. */
  animate(speed: number, grounded: boolean, climbing: boolean, dt: number): void {
    dt = Math.min(Math.max(dt, 0), 0.1);
    this.t += dt;
    const mode: Mode = climbing ? "climb" : !grounded ? "leap" : speed > R.runMin ? "bound" : "idle";
    const hz = mode === "climb" ? (speed > R.runMin ? Math.max(R.climbMinHz, speed * R.climbPerM) : 0) : Math.min(speed / R.strideM, R.maxHz);
    this.phase = (this.phase + hz * dt) % 1;
    const k = 1 - Math.exp(-R.blend * dt);
    for (const m of MODES) this.weights[m] += ((m === mode ? 1 : 0) - this.weights[m]) * k;
    this.idleTick(mode === "idle", dt);
    const out = zeroPose();
    let sum = 0;
    for (const m of MODES) {
      const w = this.weights[m];
      if (w < 1e-3) continue;
      const p = this.pose(m, speed);
      sum += w;
      for (const key of POSE_KEYS) out[key] += p[key] * w;
    }
    for (const key of POSE_KEYS) out[key] /= sum || 1;
    this.apply(out);
  }

  /** Sit up and show the belly for this long, unless it has to move. */
  sitUp(sec: number): void { Object.assign(this.act, { kind: "sit", left: sec, t: 0 }); }

  setVisible(on: boolean): void { this.root.setEnabled(on); }

  dispose(): void { this.root.dispose(false, false); this.mat.dispose(); }

  /** Idle behavior: after a random gap, sit up, look around, or flick the tail. Moving cancels it. */
  private idleTick(idle: boolean, dt: number): void {
    const a = this.act, range = (lo: number, hi: number) => lo + (hi - lo) * this.rng();
    if (!idle) { a.kind = "none"; a.gap = range(R.idleGapMin, R.idleGapMax); }
    else if (a.kind === "none") {
      a.gap -= dt;
      if (a.gap <= 0) {
        const r = this.rng();
        if (r < R.sitChance) Object.assign(a, { kind: "sit", left: range(R.sitMin, R.sitMax) });
        else if (r < R.sitChance + R.lookChance) Object.assign(a, { kind: "look", left: range(0.8, 1.6), yaw: (this.rng() < 0.5 ? -1 : 1) * range(0.4, 1) * R.lookYaw });
        else Object.assign(a, { kind: "flick", left: R.flickSec });
        a.t = 0;
      }
    } else {
      a.left -= dt; a.t += dt;
      if (a.left <= 0) { a.kind = "none"; a.gap = range(R.idleGapMin, R.idleGapMax); }
    }
    const k = 1 - Math.exp(-R.blend * 0.5 * dt); // sitting and head turns ease in slower than gait changes
    this.sit += ((a.kind === "sit" ? 1 : 0) - this.sit) * k;
    this.look += ((a.kind === "look" ? a.yaw : 0) - this.look) * k;
  }

  private pose(m: Mode, speed: number): Pose {
    const p = zeroPose(), ph = this.phase * Math.PI * 2, t = this.t;
    if (m === "idle") {
      const s = this.sit;
      p.pitch = s * R.sitAngle; p.head = -s * R.sitAngle * 0.7; p.look = this.look;
      p.fl = p.fr = s * 0.7; // paws up at the chest
      p.hl = p.hr = 0;
      p.t0 = 0.05 * Math.sin(t * 1.3) - s * 0.35; p.t1 = s * 0.3; // tail props against the ground when sitting
      const f = this.act.kind === "flick" ? 1 - this.act.t / R.flickSec : 0;
      for (let i = 0; i < TAIL_N; i++) {
        p[`t${i}` as "t0"] += f * R.flickAmp * Math.sin(2 * Math.PI * R.flickHz * this.act.t - i * 0.9);
        p[`w${i}` as "w0"] = 0.06 * Math.sin(t * 0.9 - i * 0.6);
      }
    } else if (m === "bound") {
      const a = Math.min(1, speed / 2), S = R.boundSwing * a;
      p.fl = S * Math.sin(ph); p.fr = S * Math.sin(ph + 0.35); // half bound: each pair lands a touch apart
      p.hl = S * Math.sin(ph + Math.PI); p.hr = S * Math.sin(ph + Math.PI + 0.35);
      p.pitch = R.boundPitch * a * Math.cos(ph); p.head = -p.pitch * 0.6;
      p.lift = R.boundBob * a * Math.max(0, Math.cos(ph));
      p.flex = R.boundFlex * a * Math.sin(ph);
      for (let i = 0; i < TAIL_N; i++) p[`t${i}` as "t0"] = (i === 0 ? -0.45 * a : 0) + 0.25 * a * Math.sin(ph - i * 0.8);
    } else if (m === "leap") {
      p.fl = R.leapReach; p.fr = R.leapReach * 0.9; p.hl = p.hr = -R.leapTrail;
      p.pitch = 0.1; p.head = 0.1; p.flex = R.boundFlex;
      p.t0 = -0.6; p.t1 = -0.2; p.t2 = -0.15; p.t3 = 0.2;
    } else {
      const a = Math.min(1, speed), S = R.climbSwing * a;
      p.fl = p.hr = S * Math.sin(ph); p.fr = p.hl = S * Math.sin(ph + Math.PI); // diagonal pairs
      p.roll = R.climbRoll * a * Math.sin(ph); p.head = 0.15;
      p.t0 = -0.75; p.t1 = -0.2; p.t2 = -0.1;
      for (let i = 0; i < TAIL_N; i++) p[`w${i}` as "w0"] = 0.15 * a * Math.sin(ph - i * 0.7);
    }
    return p;
  }

  private apply(p: Pose): void {
    this.hips.position.y = this.hipH + p.lift;
    this.hips.rotation.set(-p.pitch, 0, p.roll);
    this.torso.scaling.z = 1 + p.flex;
    this.headN.position.z = this.headZ * (1 + p.flex);
    this.headN.rotation.set(-p.head, p.look, 0);
    const swing = [p.fl, p.fr, p.hl, p.hr];
    this.legs.forEach((n, i) => {
      if (i < 2) n.position.z = this.shoulderZ * (1 + p.flex);
      n.rotation.x = -swing[i]! + (i >= 2 ? p.pitch : 0); // hind legs hold their world angle while the body pitches, so the feet stay planted when sitting
    });
    this.tail.forEach((n, i) => n.rotation.set(TAIL_REST[i]! + p[`t${i}` as "t0"], p[`w${i}` as "w0"], 0));
  }
}

/** Moves each vertex by the matrix of its body part, whose number is in the vertex color alpha. parts holds 3 rows of 4 per part and instance (squirrelAnim.ts). */
class SquirrelParts extends MaterialPluginBase {
  constructor(mat: StandardMaterial, private parts: Float32Array) { super(mat, "SquirrelParts", 200); this._enable(true); }
  getClassName(): string { return "SquirrelParts"; }
  getUniforms() { return { ubo: [{ name: "squirrelParts", size: 4, type: "vec4", arraySize: this.parts.length / 4 }], vertex: `uniform vec4 squirrelParts[${this.parts.length / 4}];` }; }
  bindForSubMesh(ub: UniformBuffer): void { ub.updateFloatArray("squirrelParts", this.parts); }
  getCustomCode(shaderType: string): { [point: string]: string } | null {
    return shaderType !== "vertex" ? null : {
      CUSTOM_VERTEX_UPDATE_POSITION: `
        int part = (gl_InstanceID * ${SQUIRREL_PARTS} + int(color.a + 0.5)) * 3;
        vec4 partX = squirrelParts[part], partY = squirrelParts[part + 1], partZ = squirrelParts[part + 2], onPart = vec4(positionUpdated, 1.0);
        positionUpdated = vec3(dot(partX, onPart), dot(partY, onPart), dot(partZ, onPart));`,
      CUSTOM_VERTEX_UPDATE_NORMAL: "normalUpdated = normalize(vec3(dot(partX.xyz, normalUpdated), dot(partY.xyz, normalUpdated), dot(partZ.xyz, normalUpdated)));",
    };
  }
}

/** One mesh of a build for thin instances, one draw call however many squirrels, each posed by its own rows in parts. */
export function squirrelInstanceMesh(scene: Scene, buildIndex: number, name: string, parts: Float32Array): Mesh {
  const p = squirrelParts(SQUIRREL_BUILDS[buildIndex]!), all = new Geo();
  [p.torso, p.head, p.legF, p.legF, p.legH, p.legH, ...p.tail].forEach((g, part) => { // the order of squirrelAnim.ts
    all.pos.push(...g.pos); all.nrm.push(...g.nrm); all.col.push(...g.col.map((c, i) => (i % 4 === 3 ? part : c)));
  });
  const mat = new StandardMaterial(name, scene);
  mat.specularColor = Color3.Black();
  mat.backFaceCulling = false; // whiskers are single slivers
  mat.twoSidedLighting = true;
  new SquirrelParts(mat, parts);
  const m = toMesh(all, name, scene, mat, null);
  m.alwaysSelectAsActiveMesh = true; // matrices are rewritten each frame, skip bounds
  return m;
}
