// A small solver for loose boxes: gravity, tumbling, bouncing, friction and rest. Boxes touch the ground and each other at their corners, which is
// enough for rubble. Standing pieces are boxes that do not move until something hits them hard. Pure, fixed step, no engine imports.
export type Phase = "gone" | "stands" | "loose" | "asleep";
export interface Box {
  p: [number, number, number]; q: [number, number, number, number]; v: [number, number, number]; w: [number, number, number];
  h: readonly [number, number, number]; mass: number; phase: Phase; still: number; /** Seconds it has been moving. */ age: number;
  /** Speed of a knock, in m/s times the hitter's share of its mass, that breaks it loose while it stands. */ tough: number;
  /** Light bits that only meet the ground. */ light: boolean;
  /** Rotation matrix by rows, kept up to date by turn(). */ r: Float64Array; reach: number;
}
export interface RubbleConfig { gravity: number; bounce: number; friction: number; spinDrag: number; sleepSpeed: number; sleepSec: number; wake: number; calm: number; settle: number; tired: number; air: number; cell: number; maxSpeed: number; push: number; slop: number }
export interface World { boxes: Box[]; ground: (x: number, z: number) => number; /** A standing box was knocked loose. */ knocked: (i: number) => void; /** A box landed, at this speed. */ landed: (i: number, speed: number) => void }

export function makeBox(p: readonly [number, number, number], h: readonly [number, number, number], density: number, tough: number, yaw = 0, light = false): Box {
  const b: Box = { p: [...p], q: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], v: [0, 0, 0], w: [0, 0, 0], h, mass: 8 * h[0] * h[1] * h[2] * density, phase: "stands", still: 0, age: 0, tough, light, r: new Float64Array(9), reach: Math.hypot(...h) };
  turn(b); return b;
}
export function turn(b: Box): void {
  const [x, y, z, w] = b.q, r = b.r;
  r[0] = 1 - 2 * (y * y + z * z); r[1] = 2 * (x * y - z * w); r[2] = 2 * (x * z + y * w);
  r[3] = 2 * (x * y + z * w); r[4] = 1 - 2 * (x * x + z * z); r[5] = 2 * (y * z - x * w);
  r[6] = 2 * (x * z - y * w); r[7] = 2 * (y * z + x * w); r[8] = 1 - 2 * (x * x + y * y);
}
/** Inverse inertia times a vector, in world axes. */
function invI(b: Box, x: number, y: number, z: number, out: number[]): void {
  const r = b.r, [a, c, d] = b.h, k = 3 / b.mass, lx = (r[0]! * x + r[3]! * y + r[6]! * z) * k / (c * c + d * d), ly = (r[1]! * x + r[4]! * y + r[7]! * z) * k / (a * a + d * d), lz = (r[2]! * x + r[5]! * y + r[8]! * z) * k / (a * a + c * c);
  out[0] = r[0]! * lx + r[1]! * ly + r[2]! * lz; out[1] = r[3]! * lx + r[4]! * ly + r[5]! * lz; out[2] = r[6]! * lx + r[7]! * ly + r[8]! * lz;
}
const T1 = [0, 0, 0];
/** Pushes a box with an impulse at a point, given from its middle. */
export function kick(b: Box, jx: number, jy: number, jz: number, x: number, y: number, z: number): void {
  b.v[0] += jx / b.mass; b.v[1] += jy / b.mass; b.v[2] += jz / b.mass;
  invI(b, y * jz - z * jy, z * jx - x * jz, x * jy - y * jx, T1); b.w[0] += T1[0]!; b.w[1] += T1[1]!; b.w[2] += T1[2]!;
}
/** Distance from a point to the nearest point of a box, and that point. */
export function nearest(b: Box, x: number, y: number, z: number): { d: number; at: [number, number, number] } {
  const r = b.r, dx = x - b.p[0], dy = y - b.p[1], dz = z - b.p[2], c = (v: number, h: number): number => Math.max(-h, Math.min(h, v));
  const l = [c(r[0]! * dx + r[3]! * dy + r[6]! * dz, b.h[0]), c(r[1]! * dx + r[4]! * dy + r[7]! * dz, b.h[1]), c(r[2]! * dx + r[5]! * dy + r[8]! * dz, b.h[2])] as const;
  const at: [number, number, number] = [b.p[0] + r[0]! * l[0] + r[1]! * l[1] + r[2]! * l[2], b.p[1] + r[3]! * l[0] + r[4]! * l[1] + r[5]! * l[2], b.p[2] + r[6]! * l[0] + r[7]! * l[1] + r[8]! * l[2]];
  return { d: Math.hypot(at[0] - x, at[1] - y, at[2] - z), at };
}
/** Where a ray enters a box, in meters along it, or Infinity. */
export function rayBox(b: Box, o: readonly [number, number, number], d: readonly [number, number, number]): number {
  const r = b.r, dx = o[0] - b.p[0], dy = o[1] - b.p[1], dz = o[2] - b.p[2]; let t0 = 0, t1 = Infinity;
  for (let k = 0; k < 3; k++) {
    const s = r[k]! * dx + r[k + 3]! * dy + r[k + 6]! * dz, v = r[k]! * d[0] + r[k + 3]! * d[1] + r[k + 6]! * d[2], h = b.h[k]!;
    if (Math.abs(v) < 1e-9) { if (Math.abs(s) > h) return Infinity; continue; }
    const a = (-h - s) / v, c = (h - s) / v; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c));
  }
  return t0 <= t1 ? t0 : Infinity;
}
/** What a blast does to a box it reaches: a push that falls off with distance and grows with the face it meets, so heavy pieces move less. */
export function blast(b: Box, x: number, y: number, z: number, radius: number, power: number, along: readonly [number, number, number], lift: number, maxSpeed: number): boolean {
  const { d, at } = nearest(b, x, y, z);
  if (d >= radius) return false;
  let nx = b.p[0] - x, ny = b.p[1] - y, nz = b.p[2] - z; const n = Math.hypot(nx, ny, nz) || 1;
  nx = nx / n + along[0]; ny = ny / n + along[1] + lift; nz = nz / n + along[2]; const m = Math.hypot(nx, ny, nz) || 1;
  const face = 4 * Math.max(b.h[0] * b.h[1], b.h[1] * b.h[2], b.h[0] * b.h[2]), j = Math.min(power * (1 - d / radius) * face, maxSpeed * b.mass) / m;
  kick(b, nx * j, ny * j, nz * j, (at[0] - b.p[0]) * 0.6, (at[1] - b.p[1]) * 0.6, (at[2] - b.p[2]) * 0.6);
  return true;
}
/** Two by two by one, whichever way it is long: the pieces a box breaks into. Sizes are halves of the parent's, so they share its meshes. */
export function split(b: Box): Box[] {
  const long = b.h.map((h, k) => ({ h, k })).sort((p, q) => q.h - p.h).slice(0, 2).map((e) => e.k), h = b.h.map((v, k) => (long.includes(k) ? v / 2 : v)) as [number, number, number], out: Box[] = [];
  for (const s of [-1, 1]) for (const u of [-1, 1]) {
    const l = [0, 0, 0]; l[long[0]!] = s * h[long[0]!]!; l[long[1]!] = u * h[long[1]!]!; const r = b.r, c = makeBox([0, 0, 0], h, b.mass / (8 * b.h[0] * b.h[1] * b.h[2]), b.tough, 0, b.light), o = [0, 1, 2].map((k) => r[k * 3]! * l[0]! + r[k * 3 + 1]! * l[1]! + r[k * 3 + 2]! * l[2]!);
    c.p = [b.p[0] + o[0]!, b.p[1] + o[1]!, b.p[2] + o[2]!]; c.q = [...b.q]; c.w = [...b.w]; c.phase = "loose";
    c.v = [b.v[0] + b.w[1] * o[2]! - b.w[2] * o[1]!, b.v[1] + b.w[2] * o[0]! - b.w[0] * o[2]!, b.v[2] + b.w[0] * o[1]! - b.w[1] * o[0]!]; turn(c); out.push(c);
  }
  return out;
}

/** How much an impulse of one along (dx, dy, dz), at (ax, ay, az) from the middle of b, changes b's speed there along it. */
function give(b: Box, ax: number, ay: number, az: number, dx: number, dy: number, dz: number): number {
  invI(b, ay * dz - az * dy, az * dx - ax * dz, ax * dy - ay * dx, T1);
  return 1 / b.mass + dx * (T1[1]! * az - T1[2]! * ay) + dy * (T1[2]! * ax - T1[0]! * az) + dz * (T1[0]! * ay - T1[1]! * ax);
}

/** One contact: b is hit at (x, y, z) with the normal pointing out of `other` toward b. Returns the closing speed. */
function solve(b: Box, other: Box | null, x: number, y: number, z: number, nx: number, ny: number, nz: number, C: RubbleConfig): number {
  const ax = x - b.p[0], ay = y - b.p[1], az = z - b.p[2]; let vx = b.v[0] + b.w[1] * az - b.w[2] * ay, vy = b.v[1] + b.w[2] * ax - b.w[0] * az, vz = b.v[2] + b.w[0] * ay - b.w[1] * ax;
  const o = other?.phase === "loose" ? other : null, bx = o ? x - o.p[0] : 0, by = o ? y - o.p[1] : 0, bz = o ? z - o.p[2] : 0;
  if (o) { vx -= o.v[0] + o.w[1] * bz - o.w[2] * by; vy -= o.v[1] + o.w[2] * bx - o.w[0] * bz; vz -= o.v[2] + o.w[0] * by - o.w[1] * bx; }
  const vn = vx * nx + vy * ny + vz * nz;
  if (vn >= 0) return 0;
  const jn = (-(1 + (vn < -1 ? C.bounce : 0)) * vn) / (give(b, ax, ay, az, nx, ny, nz) + (o ? give(o, bx, by, bz, nx, ny, nz) : 0));
  let tx = vx - vn * nx, ty = vy - vn * ny, tz = vz - vn * nz; const slide = Math.hypot(tx, ty, tz); let jt = 0;
  if (slide > 1e-4) { tx /= slide; ty /= slide; tz /= slide; jt = Math.min(slide / (give(b, ax, ay, az, tx, ty, tz) + (o ? give(o, bx, by, bz, tx, ty, tz) : 0)), C.friction * jn); }
  const jx = nx * jn - tx * jt, jy = ny * jn - ty * jt, jz = nz * jn - tz * jt;
  kick(b, jx, jy, jz, ax, ay, az); if (o) kick(o, -jx, -jy, -jz, bx, by, bz);
  return -vn;
}

/** The eight corners of a box into `out`. */
function corners(b: Box, out: Float64Array): Float64Array {
  const r = b.r, a = b.h[0], c = b.h[1], d = b.h[2], [px, py, pz] = b.p;
  for (let i = 0; i < 8; i++) { const x = i & 1 ? a : -a, y = i & 2 ? c : -c, z = i & 4 ? d : -d; out[i * 3] = px + r[0]! * x + r[1]! * y + r[2]! * z; out[i * 3 + 1] = py + r[3]! * x + r[4]! * y + r[5]! * z; out[i * 3 + 2] = pz + r[6]! * x + r[7]! * y + r[8]! * z; }
  return out;
}
const MINE = new Float64Array(24), THEIRS = new Float64Array(24);
/** The last hit of inside(): the way out through the nearest face, and how deep. */
const HIT = new Float64Array(4);
function inside(o: Box, x: number, y: number, z: number): boolean {
  const r = o.r, dx = x - o.p[0], dy = y - o.p[1], dz = z - o.p[2], a = r[0]! * dx + r[3]! * dy + r[6]! * dz, ea = o.h[0] - Math.abs(a); if (ea <= 0) return false;
  const b = r[1]! * dx + r[4]! * dy + r[7]! * dz, eb = o.h[1] - Math.abs(b); if (eb <= 0) return false;
  const c = r[2]! * dx + r[5]! * dy + r[8]! * dz, ec = o.h[2] - Math.abs(c); if (ec <= 0) return false;
  const k = ea <= eb && ea <= ec ? 0 : eb <= ec ? 1 : 2, s = (k === 0 ? a : k === 1 ? b : c) < 0 ? -1 : 1;
  HIT[0] = r[k]! * s; HIT[1] = r[k + 3]! * s; HIT[2] = r[k + 6]! * s; HIT[3] = Math.min(ea, eb, ec);
  return true;
}
/** Whether a point is near enough to a box that it could be in it. Cheap, and turns most of them down. */
const close = (o: Box, x: number, y: number, z: number): boolean => { const p = o.p, dx = x - p[0], dy = y - p[1], dz = z - p[2]; return dx * dx + dy * dy + dz * dz < o.reach * o.reach; };
const len = (v: readonly [number, number, number]): number => Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);

export class Rubble {
  /** Boxes that move, sorted afresh every step, and those that lie or stand still, kept until they move. */
  private cells = new Map<number, number[]>();
  private fixed = new Map<number, number[]>();
  private kept = new Map<number, number[]>();
  private loose: number[] = [];
  constructor(readonly world: World, private C: RubbleConfig) { this.reset(); }
  /** Reads every box again: after they were put back. */
  reset(): void { this.fixed.clear(); this.kept.clear(); this.loose = []; this.world.boxes.forEach((b, i) => { if (b.phase === "loose") this.loose.push(i); else this.keep(i); }); }
  get awake(): number { return this.loose.length; }
  /** Sets a box moving, or adds one that already does. */
  free(i: number): void {
    const b = this.world.boxes[i]!; if (this.loose.includes(i)) return;
    b.phase = "loose"; b.still = b.age = 0; this.loose.push(i);
    for (const k of this.kept.get(i) ?? []) { const l = this.fixed.get(k)!; l.splice(l.indexOf(i), 1); }
    this.kept.delete(i);
  }
  /** Takes a box out: it came apart, or fell off the world. */
  drop(i: number): void { this.free(i); this.world.boxes[i]!.phase = "gone"; }
  private keep(i: number): void {
    const b = this.world.boxes[i]!; if (b.light || b.phase === "gone") return;
    const keys: number[] = []; this.put(this.fixed, b, i, keys); this.kept.set(i, keys);
  }

  private key(x: number, y: number, z: number): number { const c = this.C.cell; return (Math.floor(x / c) + 64) * 65536 + (Math.floor(z / c) + 64) * 256 + Math.floor(y / c) + 64; }
  private put(into: Map<number, number[]>, b: Box, i: number, keys?: number[]): void { // into every cell it reaches
    const c = this.C.cell, r = b.r, [h0, h1, h2] = b.h, [px, py, pz] = b.p, ex = Math.abs(r[0]!) * h0 + Math.abs(r[1]!) * h1 + Math.abs(r[2]!) * h2, ey = Math.abs(r[3]!) * h0 + Math.abs(r[4]!) * h1 + Math.abs(r[5]!) * h2, ez = Math.abs(r[6]!) * h0 + Math.abs(r[7]!) * h1 + Math.abs(r[8]!) * h2;
    const x1 = Math.floor((px + ex) / c), y0 = Math.floor((py - ey) / c), y1 = Math.floor((py + ey) / c), z0 = Math.floor((pz - ez) / c), z1 = Math.floor((pz + ez) / c);
    for (let x = Math.floor((px - ex) / c); x <= x1; x++) for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) {
      const k = (x + 64) * 65536 + (z + 64) * 256 + y + 64, l = into.get(k); if (l) l.push(i); else into.set(k, [i]); keys?.push(k);
    }
  }

  step(dt: number): void {
    const { boxes, ground } = this.world, C = this.C, drag = 1 - C.spinDrag * dt, h = dt / 2, loose = this.loose.slice();
    for (const l of this.cells.values()) l.length = 0;
    for (const i of loose) {
      const b = boxes[i]!, { p, q, v, w: s } = b; v[1] -= C.gravity * dt;
      const fast = len(v), cut = (fast > C.maxSpeed ? C.maxSpeed / fast : 1) * (1 - Math.min(0.5, (b.light ? C.air : C.air / 10) * fast * dt));
      for (let k = 0; k < 3; k++) { v[k]! *= cut; p[k]! += v[k]! * dt; s[k]! *= drag; }
      const x = q[0], y = q[1], z = q[2], w = q[3], wx = s[0], wy = s[1], wz = s[2];
      q[0] = x + h * (wx * w + wy * z - wz * y); q[1] = y + h * (wy * w + wz * x - wx * z); q[2] = z + h * (wz * w + wx * y - wy * x); q[3] = w - h * (wx * x + wy * y + wz * z);
      const m = 1 / Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]); q[0] *= m; q[1] *= m; q[2] *= m; q[3] *= m;
      turn(b); if (!b.light) this.put(this.cells, b, i);
    }
    for (const i of loose) {
      const b = boxes[i]!; if (b.phase !== "loose") continue;
      corners(b, MINE); let held = false, hard = 0; this.feet = 0;
      for (let c = 0; c < 8; c++) {
        const x = MINE[c * 3]!, y = MINE[c * 3 + 1]!, z = MINE[c * 3 + 2]!, g = ground(x, z);
        if (y < g) { this.feet++; hard = Math.max(hard, solve(b, null, x, y, z, 0, 1, 0, C)); b.p[1] += Math.max(0, g - y - C.slop) * C.push; }
        if (b.light) continue;
        const k = this.key(x, y, z), still = this.fixed.get(k), moving = this.cells.get(k);
        if (still) for (let n = still.length - 1; n >= 0; n--) if (close(boxes[still[n]!]!, x, y, z)) hard = Math.max(hard, this.touch(b, still[n]!, x, y, z));
        if (moving) for (let n = 0; n < moving.length; n++) if (moving[n] !== i && close(boxes[moving[n]!]!, x, y, z)) hard = Math.max(hard, this.touch(b, moving[n]!, x, y, z));
      }
      if (!b.light) this.pokes(b);
      if (hard > 1.5) this.world.landed(i, hard);
      if (b.phase !== "loose") continue;
      const v = len(b.v), s = len(b.w); held = this.feet > 0; const firm = this.feet >= 3; // on one corner or an edge it still has to tip over
      if (held && v < C.calm) { const soft = 1 - (firm ? C.settle : C.settle / 8) * dt; for (let k = 0; k < 3; k++) { b.v[k]! *= soft; b.w[k]! *= soft * soft; } } // rubble grinds to a stop
      b.still = firm && v < C.sleepSpeed && s < C.sleepSpeed * 1.6 ? b.still + dt : Math.max(0, b.still - dt / 2);
      b.age += dt; if (held && b.age > C.tired && v < C.calm) b.still += dt * 2; // whatever still trembles by now is wedged
      if (b.p[1] < -400) { this.drop(i); continue; }
      if (b.still > C.sleepSec) { b.phase = "asleep"; b.v = [0, 0, 0]; b.w = [0, 0, 0]; this.keep(i); }
    }
    this.loose = this.loose.filter((i) => boxes[i]!.phase === "loose");
  }
  /** How many corners met something this step. */
  private feet = 0;
  /** A corner of b at a point, against box j. Returns how fast they met. */
  private touch(b: Box, j: number, x: number, y: number, z: number): number {
    const o = this.world.boxes[j]!; if (o.phase === "gone" || !inside(o, x, y, z)) return 0;
    const nx = HIT[0]!, ny = HIT[1]!, nz = HIT[2]!, out = Math.max(0, HIT[3]! - this.C.slop) * this.C.push, moves = o.phase === "loose", share = moves ? o.mass / (o.mass + b.mass) : 1;
    this.feet++;
    const v = solve(b, o, x, y, z, nx, ny, nz, this.C);
    b.p[0] += nx * out * share; b.p[1] += ny * out * share; b.p[2] += nz * out * share;
    if (moves) { const back = out * (1 - share); o.p[0] -= nx * back; o.p[1] -= ny * back; o.p[2] -= nz * back; } else this.jolt(o, j, (v * b.mass) / (o.mass + b.mass));
    return v;
  }
  private seen: number[] = [];
  /** The round of pokes() that last saw each box, so none is looked at twice. */
  private marks: number[] = [];
  private round = 0;
  /** Corners of standing and sleeping boxes that stick into a loose one: a slab coming down on a post. */
  private pokes(b: Box): void {
    const { boxes } = this.world, { seen, marks } = this, r = b.reach, round = ++this.round; seen.length = 0;
    const near = (l: number[] | undefined): void => { if (l) for (let n = 0; n < l.length; n++) if (marks[l[n]!] !== round) { marks[l[n]!] = round; seen.push(l[n]!); } }, c = this.C.cell, n = r > c * 0.75 ? 1 : 0, d = n ? r * 0.7 : 0;
    for (let x = -n; x <= n; x++) for (let y = -n; y <= n; y++) for (let z = -n; z <= n; z++) near(this.fixed.get(this.key(b.p[0] + x * d, b.p[1] + y * d, b.p[2] + z * d)));
    for (let k = 0; k < seen.length; k++) {
      const j = seen[k]!, o = boxes[j]!, far = o.reach + r, dx = o.p[0] - b.p[0], dy = o.p[1] - b.p[1], dz = o.p[2] - b.p[2]; if (dx * dx + dy * dy + dz * dz > far * far) continue;
      corners(o, THEIRS);
      for (let q = 0; q < 8 && o.phase !== "loose"; q++) {
        const x = THEIRS[q * 3]!, y = THEIRS[q * 3 + 1]!, z = THEIRS[q * 3 + 2]!; if (!close(b, x, y, z) || !inside(b, x, y, z)) continue;
        this.feet++;
        const nx = -HIT[0]!, ny = -HIT[1]!, nz = -HIT[2]!, out = Math.max(0, HIT[3]! - this.C.slop) * this.C.push, v = solve(b, o, x, y, z, nx, ny, nz, this.C);
        b.p[0] += nx * out; b.p[1] += ny * out; b.p[2] += nz * out; this.jolt(o, j, (v * b.mass) / (o.mass + b.mass));
      }
    }
  }
  private jolt(o: Box, j: number, force: number): void {
    if (o.phase === "stands" ? force > o.tough : o.phase === "asleep" && force > this.C.wake) { const stood = o.phase === "stands"; this.free(j); if (stood) this.world.knocked(j); }
  }
  /** Wakes what lay on something that is no longer there. */
  wakeNear(p: readonly [number, number, number], reach: number): void {
    this.world.boxes.forEach((b, i) => { if (b.phase === "asleep" && Math.hypot(b.p[0] - p[0], b.p[1] - p[1], b.p[2] - p[2]) < reach + b.reach) this.free(i); });
  }
}
