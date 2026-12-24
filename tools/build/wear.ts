// What people wear that we shape ourselves for tools/build/people.ts: hats, bags, scarf, headphones, coffee cup, sunglasses, a hoodie's hood and locs.
// Straps and shells are laid on the real body by rays, once per build.
import { jointIndex, KIND, type Slot } from "../../src/player/realBodyData";
import { mulberry32 } from "../../src/props/ambientMath";
import { packWeights } from "./bodyRig";
import { Caster } from "./meshTools";
import type { Work } from "./people";

type V3 = [number, number, number];
export interface Context {
  gender: "male" | "female"; avg: Float64Array; bodies: Float64Array[]; head: number[]; bn: Float64Array; bodyTri: number[]; noArms: (w: Work) => Work; trunkTri: number[];
  tops: Record<string, Work>; bottoms: Record<string, Work>; joints: Record<string, V3>; eye: V3; mouth: V3; top: number; zMid: number; ear: number;
  scalp: Map<number, number>; layerOf: (n: string) => number;
}
export interface Worn { work: Work; hat?: Int16Array; near?: boolean; lods?: number[] }

const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a: V3, b: V3): V3 => add(a, b, -1);
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A smooth line through the points, n steps per span. */
export function curve(p: readonly V3[], n: number, closed = false): V3[] {
  const at = (i: number): V3 => (closed ? p[(i + p.length) % p.length]! : p[Math.max(0, Math.min(p.length - 1, i))]!), out: V3[] = [];
  for (let i = 0; i < (closed ? p.length : p.length - 1); i++) for (let s = 0; s < n; s++) {
    const t = s / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push([0, 1, 2].map((k) => 0.5 * (2 * b[k]! + (c[k]! - a[k]!) * t + (2 * a[k]! - 5 * b[k]! + 4 * c[k]! - d[k]!) * t * t + (3 * b[k]! - a[k]! - 3 * c[k]! + d[k]!) * t ** 3)) as V3);
  }
  if (!closed) out.push(p[p.length - 1]!);
  return out;
}

/** Collects grids of points into one piece. */
class Maker {
  pts: number[] = []; corner: Work["corner"] = []; tri: number[] = []; owner: [string, number][][] = [];
  constructor(private kind: number, private layer: number) {}
  /** Rows of points; wrap joins the last column to the first. flip turns it inside out. */
  grid(rows: readonly (readonly V3[])[], slot: Slot | ((r: number, c: number) => Slot), own: [string, number][] | ((p: V3) => [string, number][]), o: { wrap?: boolean; flip?: boolean; caps?: boolean; tile?: number } = {}): void {
    const m = rows[0]!.length, start = this.pts.length / 3, pick = typeof slot === "function" ? slot : () => slot, who = typeof own === "function" ? own : () => own;
    for (const row of rows) for (const p of row) { this.pts.push(...p); this.owner.push(who(p)); }
    const tile = o.tile ?? 1, id = new Map<string, number>(), at = (r: number, c: number, s: Slot): number => {
      const k = `${r}_${c}_${s}`; let i = id.get(k);
      if (i === undefined) { id.set(k, (i = this.corner.length)); this.corner.push({ p: start + r * m + (c % m), u: (c / m) * tile, v: r / Math.max(1, rows.length - 1), slot: s }); }
      return i;
    };
    const face = (a: number, b: number, c: number): void => { if (o.flip) this.tri.push(a, c, b); else this.tri.push(a, b, c); };
    for (let r = 0; r + 1 < rows.length; r++) for (let c = 0; c < (o.wrap ? m : m - 1); c++) {
      const s = pick(r, c), a = at(r, c, s), b = at(r, c + 1, s), d = at(r + 1, c, s), e = at(r + 1, c + 1, s);
      face(a, b, e); face(a, e, d);
    }
    if (o.caps) for (const r of [0, rows.length - 1]) {
      const mid = rows[r]!.reduce((s, p) => add(s, p, 1 / m), [0, 0, 0] as V3), n = this.pts.length / 3, s = pick(Math.min(r, rows.length - 2), 0), c0 = this.corner.length;
      this.pts.push(...mid); this.owner.push(who(mid)); this.corner.push({ p: n, u: 0.5, v: 0.5, slot: s });
      for (let c = 0; c < m; c++) { const a = at(r, c, s), b = at(r, c + 1, s); if (r) face(a, b, c0); else face(b, a, c0); }
    }
  }
  /** A tube or flat band along a line. rx is its half width along side(i), ry the half thickness. */
  sweep(line: readonly V3[], rx: number | ((t: number) => number), ry: number | ((t: number) => number), side: (i: number, d: V3) => V3, slot: Slot, own: [string, number][] | ((p: V3) => [string, number][]), o: { n?: number; closed?: boolean; tile?: number; square?: number } = {}): void {
    const n = o.n ?? 10, rows = line.map((p, i) => {
      const a = line[o.closed ? (i + line.length - 1) % line.length : Math.max(0, i - 1)]!, b = line[o.closed ? (i + 1) % line.length : Math.min(line.length - 1, i + 1)]!, d = unit(sub(b, a)), t = i / (line.length - 1);
      const hint = side(i, d), x = unit(add(hint, d, -dot(hint, d))), y = cross(d, x), w = typeof rx === "function" ? rx(t) : rx, h = typeof ry === "function" ? ry(t) : ry;
      return Array.from({ length: n }, (_, k): V3 => {
        const q = (k / n) * Math.PI * 2, e = o.square ?? 1, c = Math.cos(q), s = Math.sin(q);
        return add(add(p, x, w * Math.sign(c) * Math.abs(c) ** e), y, h * Math.sign(s) * Math.abs(s) ** e);
      });
    });
    if (o.closed) rows.push(rows[0]!);
    this.grid(rows, slot, own, { wrap: true, caps: !o.closed, tile: o.tile, flip: true });
  }
  /** A box with rounded edges: a grid over the six sides pushed out from an inner box. */
  box(c: V3, half: V3, r: number, slot: Slot, own: [string, number][], turn: (p: V3) => V3 = (p) => p, n = 5): void {
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
      const b = (a + 1) % 3, d = (a + 2) % 3, rows: V3[][] = [], step = (i: number): number => { const t = (i / n) * 2 - 1; return Math.sign(t) * Math.abs(t) ** 0.6; };
      for (let i = 0; i <= n; i++) { const row: V3[] = []; for (let j = 0; j <= n; j++) {
        const p: V3 = [0, 0, 0]; p[a] = s * half[a]!; p[b] = step(i) * half[b]!; p[d] = step(j) * half[d]!;
        const inn = p.map((v, k) => Math.max(-half[k]! + r, Math.min(half[k]! - r, v))) as V3;
        row.push(turn(add(c, add(inn, unit(sub(p, inn)), r))));
      } rows.push(row); }
      this.grid(rows, slot, own, { flip: s < 0 });
    }
  }
  done(builds?: (p: Float64Array, b: number) => Float64Array): Work {
    const n = this.pts.length / 3, joints = new Uint8Array(n * 4), weights = new Uint8Array(n * 4), base = Float64Array.from(this.pts);
    this.owner.forEach((l, i) => packWeights(l.map(([j, w]) => [jointIndex(j), w]), i, joints, weights));
    return { at: builds ? [0, 1, 2, 3].map((b) => (b ? builds(base, b) : base)) : [base], joints, weights, corner: this.corner, tri: this.tri, kind: this.kind, layer: this.layer };
  }
}

const HAT_ROWS = 20, HAT_COLS = 32;
/** The hats' inside as distances from the head's middle by direction, so hair can be tucked under. Rows from straight up to level, columns around from the front. */
export const HAT_GRID = [HAT_ROWS, HAT_COLS] as const;

export function wearables(x: Context): Record<string, Worn> {
  const out: Record<string, Worn> = {}, plain = x.layerOf("plain"), headOwn: [string, number][] = [["head", 1]], chest: [string, number][] = [["chest", 1]];
  const skull = new Caster({ pos: x.avg, tri: x.bodyTri }), C: V3 = [0, x.eye[1] + 0.03, x.zMid];
  const dirOf = (up: number, az: number): V3 => [Math.sin(az) * Math.sin(up), Math.cos(up), Math.cos(az) * Math.sin(up)];
  // How far the skull is each way, without the ears.
  const skullAt = (d: V3): number => { const t = [0, 0.004, -0.004].map((e) => skull.cast(C[0], C[1] + e, C[2], d[0], d[1], d[2], 0.2)).filter((v) => v < 0.2); return t.length ? Math.max(...t) : 0.1; };
  const rx = skullAt([1, 0.55, 0].map((v, _, a) => v / Math.hypot(...a)) as V3) , rf = skullAt(unit([0, 0.35, 1])), rb = skullAt(unit([0, 0.2, -1])), ru = skullAt([0, 1, 0]);
  /** A round shell a little off the skull. */
  const shell = (d: V3, gap: number): number => { const f = d[2] > 0 ? rf : rb; return 1 / Math.sqrt((d[0] / (rx + gap)) ** 2 + (d[1] / (ru + gap)) ** 2 + (d[2] / (f + gap)) ** 2); };
  const fit = (gap: number): ((d: V3) => number) => (d) => Math.max(shell(d, gap), d[1] > -0.1 && !(Math.abs(d[0]) > 0.9 && d[1] < 0.12) ? Math.min(skullAt(d), shell(d, 0.012)) + gap * 0.7 : 0);
  const hatGrid = (r: (d: V3) => number, level: (az: number) => number): Int16Array => Int16Array.from({ length: HAT_ROWS * HAT_COLS }, (_, i) => {
    const up = ((Math.floor(i / HAT_COLS) + 0.5) / HAT_ROWS) * Math.PI * 0.75, az = ((i % HAT_COLS) / HAT_COLS) * Math.PI * 2;
    return up < level(az) ? Math.round(r(dirOf(up, az)) * 10000) : 0; // 0: the hat does not reach down here
  });
  const dome = (m: Maker, r: (d: V3) => number, level: (az: number) => number, rows: number, cols: number, slot: Slot | ((r: number, c: number) => Slot), swell: (t: number, az: number) => number = () => 0): V3[] => {
    const g: V3[][] = [];
    for (let i = 0; i <= rows; i++) { const row: V3[] = []; for (let k = 0; k < cols; k++) { const az = (k / cols) * Math.PI * 2, d = dirOf((i / rows) * level(az), az); row.push(add(C, d, r(d) + swell(i / rows, az))); } g.push(row); }
    m.grid(g, slot, headOwn, { wrap: true, flip: false, tile: 6 });
    return g[rows]!;
  };
  { // Baseball cap: six panels, a curved bill, a button and a strap opening at the back.
    const m = new Maker(KIND.canvas, plain), r = fit(0.009), level = (az: number): number => 1.33 + 0.12 * Math.cos(az * 2) + 0.1 * (1 - Math.cos(az)) * 0.5;
    const seam = (t: number, az: number): number => 0.004 * Math.sin(t * Math.PI) - 0.0016 * Math.exp(-((((az / (Math.PI / 3)) % 1 - 0.5) / 0.03) ** 2)) * smooth(0.02, 0.12, t) + 0.006 * smooth(0.2, 0.75, t) * Math.max(0, Math.cos(az)) ** 2;
    const rim = dome(m, r, level, 14, 48, "main", seam);
    m.grid([rim, rim.map((p) => add(p, unit(sub(p, C)), -0.005)), rim.map((p) => add(add(p, unit(sub(p, C)), -0.006), [0, 0.03, 0]))], "main", headOwn, { wrap: true });
    m.sweep(curve([add(C, [0, r([0, 1, 0]) - 0.001, 0]), add(C, [0, r([0, 1, 0]) + 0.004, 0])], 3), (t) => 0.008 * Math.sqrt(1.02 - t), (t) => 0.008 * Math.sqrt(1.02 - t), () => [1, 0, 0], "main", headOwn);
    for (const side of [1, -1]) { // top and underside of the bill
      const rows: V3[][] = [];
      for (let i = 0; i <= 7; i++) { const t = i / 7, row: V3[] = []; for (let k = 0; k <= 16; k++) {
        const a = (k / 16 - 0.5) * 1.95, d = dirOf(level(a), a), p = add(C, d, r(d) + 0.002), len = 0.072 * Math.cos(a * 0.8) ** 0.6 * smooth(-0.2, 0.25, 1 - Math.abs(k / 16 - 0.5) * 2);
        row.push([p[0] * (1 + 0.02 * t), p[1] - 0.016 * t - 0.012 * t * t - 0.018 * t * Math.abs(Math.sin(a)) ** 2 - (side < 0 ? 0.0035 : 0), p[2] + len * t]);
      } rows.push(row); }
      m.grid(rows, "main", headOwn, { flip: side > 0 });
      const edge = rows[7]!; if (side > 0) m.grid([edge, edge.map((p): V3 => [p[0], p[1] - 0.0035, p[2]])], "main", headOwn, { flip: true });
    }
    out["cap"] = { work: m.done(), hat: hatGrid(r, level), near: true, lods: [0.3, 0.1] };
  }
  { // Ribbed beanie with a turned up cuff.
    const m = new Maker(KIND.knit, plain), r = fit(0.008), level = (az: number): number => 1.42 + 0.14 * (1 - Math.cos(az)) * 0.5 + 0.06 * Math.cos(az * 2);
    const rib = (az: number): number => 0.0011 * Math.cos(az * 44);
    dome(m, (d) => r(d) + 0.018 * smooth(0.75, 1, d[1]), level, 14, 176, "main", (t, az) => rib(az) * smooth(0.05, 0.3, t) + 0.0015 * Math.sin(az * 5 + t * 9) * (1 - t));
    const cuff: V3[][] = [0, 0.12, 0.88, 1, 1.0, 0.9].map((t, i) => Array.from({ length: 176 }, (_, k) => { const az = (k / 176) * Math.PI * 2, d = dirOf(lerp(level(az) - 0.52, level(az) + 0.02, t), az); return add(C, d, r(d) + [0.001, 0.007, 0.008, 0.004, 0.0, -0.004][i]! + (i > 0 && i < 4 ? rib(az) * 1.4 : 0)); }));
    m.grid(cuff, "main", headOwn, { wrap: true, tile: 6 });
    out["beanie"] = { work: m.done(), hat: hatGrid(r, level), near: true, lods: [0.2, 0.06] };
  }
  { // Bucket hat: soft crown, sloping brim with stitch rings.
    const m = new Maker(KIND.canvas, plain), r = fit(0.011), level = (az: number): number => 1.36 + 0.06 * Math.cos(az * 2);
    const rr = (d: V3): number => r(d) * lerp(1, 1.05, smooth(0.6, 0.85, d[1]) * smooth(1, 0.86, d[1]));
    const rim = dome(m, rr, level, 12, 48, "main"), brim = [0, 0.06, 0.15, 0.32, 0.5, 0.7, 0.88, 1, 1.02, 1, 0.5, 0].map((t, i) => rim.map((p, k): V3 => {
      const az = (k / 48) * Math.PI * 2, o = unit([p[0], 0, p[2] - C[2]]), wave = 0.004 * Math.sin(az * 3 + 1) * t, y = -0.052 * t * (0.75 + 0.25 * t) + wave;
      return [p[0] + o[0] * 0.05 * t, p[1] + y - (i > 8 ? 0.004 : 0) + (i < 8 ? 0.0008 * (i % 2) : 0), p[2] + o[2] * 0.05 * t];
    }));
    m.grid(brim, "main", headOwn, { wrap: true, tile: 6 });
    out["bucket"] = { work: m.done(), hat: hatGrid(rr, level), near: true, lods: [0.3, 0.1] };
  }
  { // Headphones: cushioned cups over the ears, metal forks, a padded band.
    const m = new Maker(KIND.plastic, plain), ey = x.ear - 0.002, ez = x.zMid - 0.004;
    const earX = Math.max(...x.head.filter((i) => Math.abs(x.avg[i * 3 + 1]! - ey) < 0.02 && Math.abs(x.avg[i * 3 + 2]! - ez) < 0.02).map((i) => x.avg[i * 3]!)) - 0.004;
    for (const s of [-1, 1]) {
      const ring = (px: number, rw: number, rh: number): V3[] => Array.from({ length: 28 }, (_, k): V3 => { const a = (k / 28) * Math.PI * 2; return [s * px, ey + Math.cos(a) * rh, ez + Math.sin(a) * rw]; });
      const e = earX;
      m.grid([ring(e - 0.004, 0.02, 0.026), ring(e - 0.006, 0.027, 0.035), ring(e, 0.033, 0.041), ring(e + 0.009, 0.034, 0.042), ring(e + 0.012, 0.031, 0.039)], "dark", headOwn, { wrap: true, flip: s > 0 });
      m.grid([ring(e + 0.011, 0.0315, 0.0395), ring(e + 0.013, 0.034, 0.042), ring(e + 0.02, 0.033, 0.041), ring(e + 0.027, 0.028, 0.035), ring(e + 0.0285, 0.021, 0.027), ring(e + 0.0272, 0.02, 0.026), ring(e + 0.0272, 0.001, 0.001)], (r) => (r === 4 ? "metal" : "trim"), headOwn, { wrap: true, flip: s > 0 });
      m.sweep(curve([[s * (e + 0.018), ey, ez - 0.034], [s * (e + 0.022), ey + 0.03, ez - 0.03], [s * (e + 0.022), ey + 0.052, ez], [s * (e + 0.022), ey + 0.03, ez + 0.03], [s * (e + 0.018), ey, ez + 0.034]], 5), 0.0035, 0.002, () => [1, 0, 0], "metal", headOwn, { n: 8 });
    }
    const bandR = (a: number): V3 => { const d = unit([Math.sin(a), Math.cos(a), 0]), h = add(C, d, Math.max(shell(d, 0.012), 0)); return [Math.abs(a) > 1.05 ? Math.sign(a) * lerp(Math.abs(h[0]), earX + 0.021, smooth(1.05, 1.45, Math.abs(a))) : h[0], lerp(h[1], ey + 0.05, smooth(1.2, 1.5, Math.abs(a))), ez]; };
    m.sweep(Array.from({ length: 33 }, (_, i) => bandR((i / 32 - 0.5) * 3)), 0.013, 0.0035, () => [0, 0, 1], "trim", headOwn, { n: 12, square: 0.6 });
    m.sweep(Array.from({ length: 21 }, (_, i) => { const p = bandR((i / 20 - 0.5) * 1.8); return add(p, unit(sub(p, C)), -0.006); }), 0.011, 0.005, () => [0, 0, 1], "dark", headOwn, { n: 12 });
    out["headphones"] = { work: m.done(), near: true, lods: [0.15, 0.05] };
  }
  { // Sunglasses: two curved lenses in a frame with temples.
    const m = new Maker(KIND.plastic, plain), ey = x.eye[1] + 0.001, half = 0.031, ex = 0.034, front = x.eye[2] + 0.034, temple = Math.max(...x.head.filter((i) => Math.abs(x.avg[i * 3 + 1]! - ey) < 0.012 && x.avg[i * 3 + 2]! > x.zMid && x.avg[i * 3 + 2]! < x.zMid + 0.05).map((i) => x.avg[i * 3]!)) + 0.003;
    const lens = (s: number, k: number, grow: number, dz: number): V3 => {
      const a = k * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), px = Math.sign(c) * Math.abs(c) ** 0.72 * (half * 0.86 + grow), py = Math.sign(q) * Math.abs(q) ** 0.72 * ((q < 0 ? 0.0235 : 0.019) + grow) + 0.002 * c;
      const X = ex + px; return [s * X, ey + py, front - 0.0095 * (X / 0.06) ** 2 * 1.9 + dz];
    };
    for (const s of [-1, 1]) {
      const ring = (grow: number, dz: number): V3[] => Array.from({ length: 36 }, (_, i) => lens(s, i / 36, grow, dz));
      m.grid([ring(-0.03, 0.0025), ring(-0.018, 0.002), ring(0.0005, 0)].map((r, i) => (i ? r : r.map((): V3 => [s * ex, ey, front - 0.004 + 0.0025]))), "lens", headOwn, { wrap: true, flip: s < 0 });
      const rim = ring(0.0015, 0);
      m.sweep(rim, 0.0022, 0.0022, () => [0, 0, 1], "dark", headOwn, { n: 8, closed: true });
      m.sweep(curve([[s * (ex + half - 0.001), ey + 0.012, front - 0.016], [s * temple, ey + 0.012, front - 0.026], [s * (temple + 0.001), ey + 0.011, x.zMid + 0.03], [s * (temple + 0.001), ey + 0.008, x.zMid + 0.004], [s * (temple - 0.002), ey - 0.014, x.zMid - 0.016]], 6), 0.0035, 0.0014, () => [0, 1, 0], "dark", headOwn, { n: 8 });
    }
    m.sweep(curve([[-0.008, ey + 0.006, front], [0, ey + 0.0085, front + 0.002], [0.008, ey + 0.006, front]], 4), 0.0022, 0.002, () => [0, 1, 0], "dark", headOwn, { n: 8 });
    out["glasses.shades"] = { work: m.done(), near: true, lods: [0.15, 0.05] };
  }
  { // Coffee cup in the left hand, across the palm; the joint "cup" carries it. Upright when the forearm is level, as in bodyShapes.ts.
    const m = new Maker(KIND.canvas, plain), own: [string, number][] = [["cup", 1]], cx = -Math.abs(x.joints["finger31L"]![0]) + 0.052, cy = 1.05 - 0.335;
    const ring = (h: number, r: number): V3[] => Array.from({ length: 32 }, (_, k): V3 => { const a = (k / 32) * Math.PI * 2; return [cx + Math.cos(a) * r, cy - Math.sin(a) * r, h + 0.012]; });
    m.grid([ring(-0.062, 0.001), ring(-0.0625, 0.0285), ring(-0.06, 0.03), ring(-0.035, 0.0325)], "white", own, { wrap: true, flip: true });
    m.grid([ring(-0.036, 0.0325), ring(-0.035, 0.0345), ring(0.015, 0.0385), ring(0.016, 0.037)], "tan", own, { wrap: true, flip: true });
    m.grid([ring(0.015, 0.037), ring(0.052, 0.0405)], "white", own, { wrap: true, flip: true });
    m.grid([ring(0.05, 0.0405), ring(0.051, 0.0435), ring(0.056, 0.0435), ring(0.058, 0.041), ring(0.066, 0.0395), ring(0.0675, 0.037), ring(0.063, 0.0355), ring(0.063, 0.001)], "dark", own, { wrap: true, flip: true });
    out["cup"] = { work: m.done(), lods: [0.3, 0.12] };
  }
  { // Locs: rounded ropes of uneven length hanging from the scalp.
    const m = new Maker(KIND.hair, plain), rng = mulberry32(5), roots: number[] = [];
    for (const i of x.head) { if ((x.scalp.get(i) ?? 0) < 180) continue; const p: V3 = [x.avg[i * 3]!, x.avg[i * 3 + 1]!, x.avg[i * 3 + 2]!]; if (roots.every((r) => Math.hypot(p[0] - x.avg[r * 3]!, p[1] - x.avg[r * 3 + 1]!, p[2] - x.avg[r * 3 + 2]!) > 0.0165)) roots.push(i); }
    for (const i of roots) {
      const p: V3 = [x.avg[i * 3]!, x.avg[i * 3 + 1]!, x.avg[i * 3 + 2]!], n: V3 = [x.bn[i * 3]!, x.bn[i * 3 + 1]!, x.bn[i * 3 + 2]!], out0 = unit([p[0], 0, p[2] - C[2] - 0.02]);
      const face = Math.atan2(Math.abs(out0[0]), out0[2]), back = smooth(0.5, 1.3, face), side = unit([p[0] >= 0 ? 1 : -1, 0, -0.55]), away = unit(add([side[0] * (1 - back), 0, side[2] * (1 - back)], out0, back + 0.05));
      const line: V3[] = [p], len = 0.17 + 0.1 * rng() + 0.05 * back; let q = p, d = unit(add(add(n, away, 0.9), [0, 0.15, 0]));
      const wob = rng() * 9;
      for (let s = 0.02; s < len + (p[1] - C[1]); s += 0.02) {
        d = unit([d[0] * 0.72 + away[0] * 0.012 + 0.03 * Math.sin(s * 40 + wob), d[1] * 0.72 - 0.26, d[2] * 0.72 + away[2] * 0.012 + 0.03 * Math.cos(s * 33 + wob)]);
        q = add(q, d, 0.02);
        // Stay outside the head and rest on the shoulders.
        const e: V3 = [q[0] - C[0], q[1] - C[1], q[2] - C[2]], l = Math.hypot(...e), u = unit(e);
        if (q[1] > C[1] - 0.06) { const rr = shell(u, 0.011); if (l < rr) q = add(C, u, rr); }
        else { const h = Math.hypot(q[0], q[2] - C[2] + 0.02), want = 0.076 + 0.5 * Math.max(0, 1.47 - q[1]); if (h < want) { const f = unit([q[0], 0, q[2] - C[2] + 0.02]); q = [f[0] * want, q[1], C[2] - 0.02 + f[2] * want]; } }
        line.push(q);
      }
      const w = 0.0062 + 0.0015 * rng();
      m.sweep(line, (t) => w * (1 - 0.35 * t ** 4) * (1 + 0.08 * Math.sin(t * 50 + wob)), (t) => w * (1 - 0.35 * t ** 4), () => [0.3, 0, 1], "hair", (p2) => { const k = 0.7 * smooth(1.5, 1.38, p2[1]); return [["head", 1 - k], ["chest", k]]; }, { n: 6, tile: 1 });
    }
    // Locs carry a layer number of their own: none, so the shader draws their twist.
    out["locs"] = { work: m.done(), near: true, lods: [0.25, 0.1] };
  }

  // ---- things laid on the clothed body, once per build
  const cloth = [0, 1, 2, 3].map((b) => {
    const pos: number[] = [], tri: number[] = [];
    for (const w of [x.tops["hoodie"]!, x.tops["tee"]!, x.tops["longsleeve"]!, x.bottoms["pants"]!]) { const s = pos.length / 3, t = x.noArms(w); for (const v of t.at[b]!) pos.push(v); for (const c of t.tri) tri.push(t.corner[c]!.p + s); }
    const s = pos.length / 3; for (const v of x.bodies[b]!) pos.push(v); for (const t of x.trunkTri) tri.push(t + s);
    return new Caster({ pos: Float64Array.from(pos), tri });
  });
  /** How much farther out build b's clothes are than the average's, seen from the spine at this height and direction. */
  const spine = (y: number, d: V3, b: number): number => { let r = 0; for (const e of [-0.006, 0, 0.006]) { const from = 0.34, t = cloth[b]!.cast(d[0] * from, y + e, d[2] * from, -d[0], 0, -d[2], from); if (t < from) r = Math.max(r, from - t); } return r; };
  const torsoShift = (p: Float64Array, b: number): Float64Array => {
    const o = p.slice();
    for (let i = 0; i < p.length; i += 3) {
      const y = Math.min(1.33, p[i + 1]!), l = Math.hypot(p[i]!, p[i + 2]!);
      if (l < 0.03) continue;
      // Straps over a shoulder stay on it; what lies on the chest, back or hip moves out with it.
      const d: V3 = [p[i]! / l, 0, p[i + 2]! / l], k = (spine(y, d, b) - spine(y, d, 0)) * smooth(1.42, 1.32, p[i + 1]!), far = smooth(0.3, 0.22, l);
      o[i]! += d[0] * k * far; o[i + 2]! += d[2] * k * lerp(1, far, 0.3);
    }
    return o;
  };
  /** The point where a strap lies: on the clothes at this height and direction, or over the shoulder from above. */
  const onTorso = (y: number, az: number, off: number): V3 => { const d: V3 = [Math.sin(az), 0, Math.cos(az)], r = spine(y, d, 0) + off; return [d[0] * r, y, d[2] * r]; };
  const onShoulder = (px: number, pz: number, off: number): V3 => { const t = cloth[0]!.cast(px, 1.62, pz, 0, -1, 0, 0.5); return [px, (t < 0.5 ? 1.62 - t : 1.4) + off, pz]; };
  /** Runs a flat strap over points already on the body, its width lying along the surface. */
  const strap = (m: Maker, pts: V3[], width: number, slot: Slot, own: [string, number][]): void => {
    const line = curve(pts, 5);
    m.sweep(line, width, 0.0028, (i, d) => { const p = line[i]!, up = smooth(1.36, 1.44, p[1]), n = unit([p[0] * (1 - up * 0.7), up * 1.1, p[2] * (1 - up)]); return cross(d, n); }, slot, own, { n: 10, square: 0.6, tile: 1 });
  };
  /** On the clothes of the back, x to the side. */
  const onBack = (px: number, y: number): V3 => { let p: V3 = [0, 0, 0], r = 0.13; for (let k = 0; k < 4; k++) { p = onTorso(y, Math.PI - Math.asin(Math.max(-0.95, Math.min(0.95, px / r))), 0.007); r = Math.hypot(p[0], p[2]); } return p; };
  const back = (y: number): number => -spine(y, [0, 0, -1], 0);
  { // Backpack: main bag, front pocket with a zip, side pockets, straps with buckles, top loop.
    const m = new Maker(KIND.canvas, plain), z0 = Math.min(back(1.25), back(1.15), back(1.05)) - 0.004, y0 = 0.97, y1 = 1.42;
    const body = (t: number): [number, number] => [0.142 * (1 - 0.32 * smooth(0.6, 1, t) ** 1.6) * smooth(-0.12, 0.06, t), 0.075 * (1 - 0.55 * smooth(0.55, 1, t)) * smooth(-0.1, 0.08, t)];
    const rows: V3[][] = [];
    for (let i = 0; i <= 18; i++) {
      const t = i / 18, [w, d] = body(t), y = lerp(y0, y1, t);
      rows.push(Array.from({ length: 36 }, (_, k): V3 => { const a = (k / 36) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), sag = 0.006 * Math.sin(t * 6 + c * 3); return [Math.sign(c) * Math.abs(c) ** 0.55 * w, y + sag, z0 - d + Math.sign(s) * Math.abs(s) ** 0.55 * (d + (s < 0 ? 0.006 * Math.sin(t * Math.PI) : 0))]; }));
    }
    m.grid(rows, "main", chest, { wrap: true, caps: true, tile: 4, flip: true });
    const pocket: V3[][] = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10, y = lerp(y0 + 0.03, y0 + 0.225, t), [, d] = body((y - y0) / (y1 - y0)), w = 0.108 * Math.sin(Math.min(1, t * 3.4 + 0.35) * Math.PI / 2) * Math.sin(Math.min(1, (1 - t) * 5 + 0.3) * Math.PI / 2), deep = 0.03 * smooth(0, 0.2, t) * smooth(1.02, 0.8, t); pocket.push(Array.from({ length: 24 }, (_, k): V3 => { const a = (k / 24) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.6 * w, y, z0 - 2 * d + 0.006 + Math.sign(s) * Math.abs(s) ** 0.6 * (deep + 0.004) - deep * 0.6]; })); }
    m.grid(pocket, "main", chest, { wrap: true, caps: true, tile: 3, flip: true });
    // Zips: along the pocket's top and over the bag.
    m.sweep(curve([[-0.09, y0 + 0.2, z0 - 0.166], [0, y0 + 0.214, z0 - 0.176], [0.09, y0 + 0.2, z0 - 0.166]], 8), 0.004, 0.0025, () => [0, 1, 0], "dark", chest, { n: 8 });
    const zip = (t: number): V3 => { const a = lerp(-0.5, 0.5, t) * Math.PI * 1.02, y = y0 + 0.27 + 0.165 * Math.cos(a), [w, d] = body((y - y0) / (y1 - y0)); return [Math.sin(a) * (w * 0.985), y, z0 - d * 1.35]; };
    m.sweep(Array.from({ length: 25 }, (_, i) => zip(i / 24)), 0.0045, 0.003, () => [0, 0, 1], "dark", chest, { n: 8 });
    for (const s of [-1, 1]) {
      m.sweep(curve([[s * 0.055, y0 + 0.2, z0 - 0.178], [s * 0.056, y0 + 0.17, z0 - 0.183]], 3), 0.003, 0.0015, () => [1, 0, 0], "metal", chest, { n: 6 });
      m.sweep(curve([[s * 0.137, y0 + 0.03, z0 - 0.055], [s * 0.153, y0 + 0.07, z0 - 0.06], [s * 0.15, y0 + 0.15, z0 - 0.06]], 5), (t) => 0.045 * smooth(-0.25, 0.3, t), 0.012, () => [0, 0, 1], "main", chest, { n: 14, square: 0.7 }); // bottle pocket
      const sx = 0.098, a0 = Math.atan2(s * 0.125, 0.09);
      strap(m, [[s * 0.075, 1.375, back(1.35) - 0.004], onShoulder(s * (sx - 0.004), -0.07, 0.004), onShoulder(s * sx, -0.02, 0.005), onShoulder(s * (sx + 0.004), 0.03, 0.004), onTorso(1.33, a0 * 0.92, 0.005), onTorso(1.25, a0, 0.005), onTorso(1.16, a0 * 1.12, 0.005)], 0.027, "main", chest);
      strap(m, [onTorso(1.17, a0 * 1.1, 0.006), onTorso(1.1, a0 * 1.45, 0.005), onTorso(1.04, a0 * 2.05, 0.005), [s * 0.115, 1.0, z0 - 0.015]], 0.012, "dark", chest);
      const bk = onTorso(1.165, a0 * 1.11, 0.009);
      m.box(bk, [0.018, 0.011, 0.004], 0.003, "dark", chest, (p) => { const a = a0 * 1.11, q = sub(p, bk); return add(bk, [q[0] * Math.cos(a) + q[2] * Math.sin(a), q[1], -q[0] * Math.sin(a) + q[2] * Math.cos(a)]); }, 3);
    }
    m.sweep(curve([[-0.028, 1.405, z0 - 0.012], [-0.022, 1.437, z0 - 0.014], [0.022, 1.437, z0 - 0.014], [0.028, 1.405, z0 - 0.012]], 6), 0.009, 0.0035, () => [0, 0, 1], "dark", chest, { n: 10, square: 0.6 });
    out["backpack"] = { work: m.done(torsoShift), lods: [0.22, 0.07] };
  }
  { // Messenger bag on the left hip with a flap; the strap crosses to the right shoulder.
    const own: [string, number][] = [["chest", 0.55], ["torso", 0.45]], m = new Maker(KIND.canvas, plain), az = -2.35, hip = spine(0.96, unit([Math.sin(az), 0, Math.cos(az)]), 0) + 0.048, c: V3 = [Math.sin(az) * hip, 0.98, Math.cos(az) * hip], f = az + Math.PI;
    const turn = (p: V3): V3 => { const q = sub(p, c); return add(c, [q[0] * Math.cos(f) + q[2] * Math.sin(f), q[1], -q[0] * Math.sin(f) + q[2] * Math.cos(f)]); };
    m.box(c, [0.155, 0.108, 0.04], 0.018, "main", own, turn, 8);
    m.box(add(c, [0, 0.028, -0.006]), [0.16, 0.086, 0.041], 0.016, "main", own, turn, 8);
    for (const s of [-1, 1]) { m.box(add(c, [s * 0.08, -0.062, -0.047]), [0.013, 0.022, 0.0035], 0.003, "tan", own, turn, 3); m.box(add(c, [s * 0.08, -0.07, -0.051]), [0.0095, 0.007, 0.0025], 0.002, "metal", own, turn, 3); }
    const L = turn(add(c, [0.155, 0.085, 0])), R = turn(add(c, [-0.155, 0.085, 0]));
    const [near, far] = L[2] > R[2] ? [L, R] : [R, L];
    strap(m, [near, onTorso(1.09, -1.05, 0.006), onTorso(1.17, -0.45, 0.006), onTorso(1.27, 0.25, 0.006), onTorso(1.35, 0.68, 0.006), onShoulder(0.105, 0.03, 0.006), onShoulder(0.105, -0.03, 0.006), ...[0.2, 0.45, 0.7].map((t) => onBack(lerp(0.105, far[0], t), lerp(1.42, far[1], t))), far], 0.019, "dark", own);
    out["messenger"] = { work: m.done(torsoShift), lods: [0.25, 0.08] };
  }
  { // Tote hanging from the right shoulder, behind the arm.
    const m = new Maker(KIND.canvas, plain), own: [string, number][] = [["chest", 0.75], ["torso", 0.25]], cx = 0.165, cz = back(1.05) - 0.055;
    const ring = (y: number, w: number, d: number, inn = 0): V3[] => Array.from({ length: 32 }, (_, k): V3 => { const a = (k / 32) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [cx + Math.sign(c) * Math.abs(c) ** 0.5 * (w - inn), y + 0.006 * Math.cos(a * 2 + 1) * (y > 1 ? 1 : 0), cz + Math.sign(s) * Math.abs(s) ** 0.6 * (d - inn) + 0.006 * Math.sin(y * 40 + c * 2)]; });
    m.grid([ring(0.79, 0.1, 0.03), ring(0.795, 0.14, 0.046), ring(0.85, 0.153, 0.055), ring(0.95, 0.157, 0.052), ring(1.05, 0.16, 0.044), ring(1.12, 0.163, 0.036), ring(1.12, 0.163, 0.036, 0.004), ring(1.0, 0.155, 0.04, 0.004)], "main", own, { wrap: true, tile: 4 });
    m.grid([ring(0.79, 0.1, 0.03), ring(0.79, 0.001, 0.001)], "main", own, { wrap: true, flip: true });
    for (const s of [-1, 1]) strap(m, [[cx - 0.07, 1.07, cz + s * 0.045], [cx - 0.06, 1.2, cz + s * 0.02], [cx - 0.045, 1.34, back(1.34) - 0.012], onShoulder(0.128, -0.05, 0.005), onShoulder(0.13, s * 0.012, 0.005 + (s > 0 ? 0.003 : 0)), onShoulder(0.132, 0.045, 0.004), onTorso(1.33, 1.0, 0.006), onTorso(1.24, 1.5, 0.012), onTorso(1.16, 2.0, 0.02), [cx + 0.07, 1.07, cz + s * 0.045]], 0.0125, "main", own);
    out["tote"] = { work: m.done(torsoShift), lods: [0.3, 0.1] };
  }
  { // Scarf: two loose loops round the neck and two ends down the front.
    const m = new Maker(KIND.knit, plain), own = (p: V3): [string, number][] => { const k = smooth(1.36, 1.46, p[1]); return [["chest", 1 - k * 0.7], ["neck", k * 0.7]]; };
    const neckR = (a: number, y: number): number => { const d = unit([Math.sin(a), 0, Math.cos(a)]), t = cloth[0]!.cast(d[0] * 0.3, y, d[2] * 0.3 + 0.01, -d[0], 0, -d[2], 0.3); return t < 0.3 ? 0.3 - t : 0.07; };
    for (const [j, [y, tilt, thick, wide]] of ([[1.425, 0.022, 0.016, 0.036], [1.462, 0.014, 0.014, 0.033]] as const).entries()) {
      const line = Array.from({ length: 48 }, (_, i): V3 => { const a = (i / 48) * Math.PI * 2 + j, yy = y - tilt * Math.cos(a), r = Math.min(0.135, Math.max(neckR(a, yy - 0.012), neckR(a, yy + 0.015), 0.062)) + thick * 0.75 + 0.003 * Math.sin(a * 3 + j * 2); return [Math.sin(a) * r, yy, Math.cos(a) * r + 0.01]; });
      m.sweep(line, (t) => wide * (1 + 0.1 * Math.sin(t * 25)), (t) => thick * (1 + 0.16 * Math.sin(t * 40 + j)), () => [0, 1, 0], "main", own, { n: 16, closed: true, tile: 2 });
    }
    for (const [s, len] of [[1, 0.36], [-0.75, 0.27]] as const) {
      const line: V3[] = [];
      for (let i = 0; i <= 14; i++) { const t = i / 14, y = 1.425 - t * len, az = s * lerp(0.2, 0.34, t), p = onTorso(Math.min(y, 1.36), az, 0.014 + 0.004 * Math.sin(t * 9 + s)); line.push([p[0], y, Math.max(p[2], lerp(0.095, 0, t * 2))]); }
      m.sweep(line, (t) => 0.036 * smooth(-0.4, 0.2, t) + 0.002 * Math.sin(t * 14), 0.0075, () => [1, 0, 0], "main", own, { n: 14, square: 0.7, tile: 2 });
      const e = line[14]!; for (let k = -5; k <= 5; k++) m.sweep([[e[0] + k * 0.0062, e[1] + 0.004, e[2]], [e[0] + k * 0.0066, e[1] - 0.018, e[2] + 0.001 * (k % 2)], [e[0] + k * 0.007, e[1] - 0.034, e[2] - 0.002]], 0.0022, 0.0022, () => [1, 0, 0], "main", own, { n: 5 });
    }
    out["scarf"] = { work: m.done(torsoShift), lods: [0.15, 0.05] };
  }
  { // The hoodie's hood lying on the back, its pocket and drawstrings.
    const m = new Maker(KIND.fleece, plain), own = (p: V3): [string, number][] => { const k = 0.35 * smooth(1.4, 1.5, p[1]); return [["chest", 1 - k], ["neck", k]]; };
    const rows: V3[][] = [], cols = 40; // across the hood from one front edge round the back to the other; rows go from the collar over the roll and down
    for (let i = 0; i <= 12; i++) {
      const t = i / 12, row: V3[] = [];
      for (let k = 0; k <= cols; k++) {
        const u = k / cols, a = Math.PI + (u - 0.5) * Math.PI * 1.86, b = smooth(0.55, 1, 1 - Math.abs(u - 0.5) * 2) , q = t * Math.PI * 1.25; // the roll's angle
        const base = 0.068 + 0.004 * b, fat = lerp(0.02, 0.05, b), tall = lerp(0.024, 0.042, b), cy = lerp(1.405, 1.452, b) + (u > 0.9 || u < 0.1 ? -0.012 : 0);
        const r = base + fat * (1 - Math.cos(q)) * 0.72, y = cy + tall * Math.sin(q) - lerp(0, 0.07, b) * smooth(0.55, 1, t) + 0.004 * Math.sin(u * 23 + t * 5) * b;
        // The outer end lies on the back, so the hood hangs from the collar like a pouch.
        const low = lerp(1.392, 1.315, b), rest = Math.min(spine(low, [Math.sin(a), 0, Math.cos(a)], 0) - 0.004, lerp(0.09, 0.17, b)), down = smooth(0.6, 1, t);
        row.push([Math.sin(a) * lerp(r, rest, down) * 1.02, lerp(y, low, down), Math.cos(a) * lerp(r * lerp(0.98, 1.12, b), rest, down) + 0.004 * (1 - down)]);
      }
      rows.push(row);
    }
    m.grid(rows, "main", own, { tile: 4 });
    const inn: V3[][] = [0, 0.5, 1].map((t) => rows[0]!.map((p, k): V3 => { const b = smooth(0.55, 1, 1 - Math.abs(k / cols - 0.5) * 2); return [p[0] * (1 - 0.06 * t), p[1] - t * lerp(0.03, 0.045, b), p[2] * (1 - 0.06 * t)]; }));
    m.grid(inn, "main", own, { tile: 4, flip: true });
    // Kangaroo pocket: a patch a finger off the front, open at the slanted sides.
    const belly: [string, number][] = [["torso", 0.75], ["chest", 0.25]], pocket: V3[][] = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8, y = lerp(0.93, 1.085, t), w = lerp(0.62, 0.36, smooth(0.25, 1, t)); pocket.push(Array.from({ length: 17 }, (_, k) => { const az = (k / 16 - 0.5) * 2 * w; return onTorso(y, az * (1 + 0.6 * Math.abs(az)), 0.005 + 0.007 * Math.sin((k / 16) * Math.PI) * (1 - t * 0.7)); })); }
    m.grid(pocket, "main", belly, { tile: 3, flip: true });
    const rim = [...pocket.map((r) => r[0]!), ...pocket[8]!.slice(1), ...pocket.map((r) => r[16]!).reverse().slice(1)];
    m.grid([rim, rim.map((p): V3 => add(p, unit([p[0], 0, p[2]]), -0.014))], "main", belly, { flip: true });
    for (const s of [-1, 1]) {
      const line = curve([[s * 0.04, 1.418, 0.082], ...[1.39, 1.35, 1.3, 1.25].map((y, i) => onTorso(Math.min(y, 1.38), s * (0.36 - 0.02 * i), 0.007))], 5);
      m.sweep(line, 0.0028, 0.0028, () => [1, 0, 0], "white", chest, { n: 7 });
      const e = line[line.length - 1]!; m.sweep([[e[0], e[1] + 0.004, e[2]], [e[0], e[1] - 0.016, e[2]]], 0.0034, 0.0034, () => [1, 0, 0], "metal", chest, { n: 7 });
    }
    out["hood"] = { work: m.done(torsoShift), lods: [0.25, 0.08] };
  }
  return out;
}
