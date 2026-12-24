// Moves a MakeHuman body, and anything that hangs on it, onto the game's skeleton: standing straight, arms down, in meters, with the joints
// exactly where src/player/avatar.ts puts them. Output space is the game's: +x is the person's right, +y up, +z the way they face.
import { type Rig, jointAt, type V3 } from "./makehuman";
import { BODY_JOINTS, jointIndex } from "../../src/player/realBodyData";

type M34 = Float64Array; // 3x3 then translation
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Turns the source axes into the target axes, scaled along each. Rows: x' = t0 (s0 . x) k0 + ... */
function frame(src: readonly [V3, V3, V3], dst: readonly [V3, V3, V3], k: V3, from: V3, to: V3): M34 {
  const m = new Float64Array(12);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) for (let a = 0; a < 3; a++) m[r * 3 + c]! += dst[a]![r]! * src[a]![c]! * k[a]!;
  for (let r = 0; r < 3; r++) m[9 + r] = to[r]! - (m[r * 3]! * from[0] + m[r * 3 + 1]! * from[1] + m[r * 3 + 2]! * from[2]);
  return m;
}
/** Axes with the first along d and the second as near to hint as it gets. */
function axes(d: V3, hint: V3): [V3, V3, V3] { const a = unit(d), h = dot(hint, a), b = unit(sub(hint, [a[0] * h, a[1] * h, a[2] * h])); return [a, b, cross(a, b)]; }
/** Rotates v by angle about the unit axis a. */
function turn(v: V3, a: V3, angle: number): V3 {
  const c = Math.cos(angle), s = Math.sin(angle), x = cross(a, v), d = dot(a, v) * (1 - c);
  return [v[0] * c + x[0] * s + a[0] * d, v[1] * c + x[1] * s + a[1] * d, v[2] * c + x[2] * s + a[2] * d];
}
const apply = (m: M34, p: V3): V3 => [m[0]! * p[0] + m[1]! * p[1] + m[2]! * p[2] + m[9]!, m[3]! * p[0] + m[4]! * p[1] + m[5]! * p[2] + m[10]!, m[6]! * p[0] + m[7]! * p[1] + m[8]! * p[2] + m[11]!];

/** The flesh of hip and knee sits a little above the pivots, which keeps the short shins of the rig from showing; arms hang a little lower than the shoulder line, as they do. */
const HIP = 0.865, KNEE = 0.435, SHOULDER = 1.345, ARM = 1.322, ELBOW = 1.05, WRIST = 0.795, ANKLE = 0.08;
/** out: how far the wrist hangs outward of the elbow, clear of the hips. */
export interface Shape { scale: number; hand: number; armX: number; legX: number; out: number }
export const SHAPES: Record<"male" | "female", Shape> = { male: { scale: 0.1, hand: 0.93, armX: 0.186, legX: 0.1, out: 0.012 }, female: { scale: 0.104, hand: 0.92, armX: 0.176, legX: 0.1, out: 0.026 } };
const FINGERS = [1, 2, 3, 4, 5] as const;

export interface Posed { bone: Map<string, M34>; joints: Record<string, V3> }

/** The move for every MakeHuman bone of this body. `joints` returns finger and eye joints in game space, by game joint name. */
export function poseBones(rig: Rig, body: Float64Array, cubes: Record<string, number[]>, shape: Shape): Posed {
  const head = (b: string): V3 => jointAt(rig[b]!.head, body, cubes), tail = (b: string): V3 => jointAt(rig[b]!.tail, body, cubes);
  const g = shape.scale, bone = new Map<string, M34>(), joints: Record<string, V3> = {};
  const I: [V3, V3, V3] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const hip = head("upperleg01.L"), sh = head("upperarm01.L"), neck = head("neck01");
  // Trunk: stretched a little to the rig's shoulders and straightened so hips and shoulders are over each other.
  const ky = (SHOULDER - HIP) / (sh[1] - hip[1]), lean = (sh[2] - hip[2]) / (sh[1] - hip[1]);
  const trunk = Float64Array.from([g, 0, 0, 0, ky, 0, 0, -g * lean, g, 0, HIP - ky * hip[1], g * (lean * hip[1] - hip[2])]);
  const neckTo = apply(trunk, neck), up = frame(I, I, [g, g, g], neck, neckTo);
  for (const b of Object.keys(rig)) bone.set(b, /^(root|spine|pelvis|clavicle|shoulder|breast)/.test(b) ? trunk : up);
  for (const s of ["L", "R"] as const) {
    const o = s === "L" ? 1 : -1, H = (b: string): V3 => head(`${b}.${s}`);
    const down: V3 = [0, -1, 0], fwd: V3 = [0, 0, 1];
    // Legs: straight down, feet forward with the toes a touch out.
    const hipS = H("upperleg01"), knee = H("lowerleg01"), ankle = H("foot"), ball = H("toe1-1"), x = o * shape.legX;
    const leg = (a: V3, b: V3, y0: number, y1: number): M34 => frame(axes(sub(b, a), fwd), axes(down, fwd), [(y0 - y1) / Math.hypot(...sub(b, a)), g, g], a, [x, y0, 0]);
    const thigh = leg(hipS, knee, HIP, KNEE), shin = leg(knee, ankle, KNEE, ANKLE);
    for (const b of ["upperleg01", "upperleg02"]) bone.set(`${b}.${s}`, thigh);
    for (const b of ["lowerleg01", "lowerleg02"]) bone.set(`${b}.${s}`, shin);
    const along = unit([ball[0] - ankle[0], 0, ball[2] - ankle[2]]), out: V3 = unit([o * 0.09, 0, 1]);
    const foot = frame([along, [0, 1, 0], cross(along, [0, 1, 0])], [out, [0, 1, 0], cross(out, [0, 1, 0])], [g * 0.95, g, g], ankle, [x, ANKLE, 0]);
    for (const b of Object.keys(rig)) if (/^(foot|toe)/.test(b) && b.endsWith(`.${s}`)) bone.set(b, foot);
    // Shoulder and arm.
    const sho = H("upperarm01"), elbow = H("lowerarm01"), wrist = H("wrist"), ax = o * shape.armX;
    const to: V3 = [ax, ARM, 0], shoulderHome = apply(trunk, sho), blade = trunk.slice();
    for (let k = 0; k < 3; k++) blade[9 + k]! += (to[k]! - shoulderHome[k]!) * 0.6;
    bone.set(`shoulder01.${s}`, blade);
    const span = (a: V3, b: V3, y0: number, y1: number, hint: V3, hintTo: V3, way = down): M34 => frame(axes(sub(b, a), hint), axes(way, hintTo), [(y0 - y1) / Math.hypot(...sub(b, a)), g, g], a, [ax, y0, 0]);
    const upper = span(sho, elbow, ARM, ELBOW, fwd, fwd);
    for (const b of ["upperarm01", "upperarm02"]) bone.set(`${b}.${s}`, upper);
    // The hand ends with the thumb side forward and the palm on the thigh; the forearm turns into that along its length.
    const index = H("finger2-1"), pinky = H("finger5-1"), middle = H("finger3-1"), across = sub(index, pinky), reach = sub(middle, wrist);
    const src = axes(sub(wrist, elbow), fwd), flat = axes(sub(wrist, elbow), across), twist = Math.atan2(dot(flat[1], src[2]), dot(flat[1], src[1]));
    const fore = (share: number): M34 => { const hint = turn(src[1], src[0], twist * share); return span(elbow, wrist, ELBOW, WRIST, hint, fwd, [o * shape.out, WRIST - ELBOW, 0]); };
    bone.set(`lowerarm01.${s}`, fore(0.3)); bone.set(`lowerarm02.${s}`, fore(0.75));
    const h = g * shape.hand, palm = frame(axes(reach, across), axes(down, fwd), [h, h, h], wrist, [ax + o * shape.out, WRIST, 0]);
    for (const b of Object.keys(rig)) if (/^(wrist|metacarpal)/.test(b) && b.endsWith(`.${s}`)) bone.set(b, palm);
    // Fingers straight down, fanned a hair; the thumb forward and down.
    const srcPalm = axes(reach, across), name = s === "L" ? "L" : "R";
    for (const f of FINGERS) {
      let at = apply(palm, H(`finger${f}-1`));
      const fan = f === 1 ? 0 : [0, 0, 0.05, 0.012, -0.025, -0.07][f]!;
      const dir: V3 = f === 1 ? unit([o * 0.04, -0.8, 0.55]) : unit([0, -1, fan]);
      const hint: V3 = f === 1 ? unit([o * 0.75, 0.1, 0.6]) : fwd;
      for (const k of [1, 2, 3] as const) {
        const b = `finger${f}-${k}`, a = H(b), e = k < 3 ? H(`finger${f}-${k + 1}`) : tail(`${b}.${s}`);
        const bend = f === 1 && k > 1 ? unit(mix(dir, [o * 0.02, -1, 0.35], (k - 1) * 0.3)) : dir;
        joints[`finger${f}${k}${name}`] = at;
        const m = frame(axes(sub(e, a), f === 1 ? srcPalm[2] : srcPalm[1]), axes(bend, f === 1 ? (o > 0 ? cross(hint, bend) : cross(bend, hint)) : hint), [h, h, h], a, at);
        bone.set(`${b}.${s}`, m);
        at = apply(m, e);
      }
    }
    joints[`eye${name}`] = apply(up, H("eye"));
  }
  joints["jaw"] = apply(up, head("jaw"));
  return { bone, joints };
}

/** Skin weights in game joints: how much of each game joint a MakeHuman bone stands for. */
const SHARE: [RegExp, (s: string) => [string, number][]][] = [
  [/^(root|spine05|pelvis)/, () => [["body", 0.65], ["torso", 0.35]]],
  [/^spine04/, () => [["body", 0.2], ["torso", 0.8]]],
  [/^spine03/, () => [["torso", 0.85], ["chest", 0.15]]],
  [/^spine02/, () => [["torso", 0.3], ["chest", 0.7]]],
  [/^(spine01|breast)/, () => [["chest", 1]]],
  [/^neck01/, () => [["chest", 0.45], ["neck", 0.55]]],
  [/^neck02/, () => [["neck", 0.8], ["head", 0.2]]],
  [/^neck03/, () => [["neck", 0.35], ["head", 0.65]]],
  [/^clavicle/, (s) => [["chest", 0.55], [`clavicle${s}`, 0.45]]],
  [/^shoulder01/, (s) => [[`clavicle${s}`, 1]]],
  [/^upperarm/, (s) => [[`arm${s}`, 1]]],
  [/^lowerarm01/, (s) => [[`elbow${s}`, 1]]],
  [/^lowerarm02/, (s) => [[`twist${s}`, 1]]],
  [/^(wrist|metacarpal)/, (s) => [[`wrist${s}`, 1]]],
  [/^upperleg/, (s) => [[`leg${s}`, 1]]],
  [/^lowerleg/, (s) => [[`knee${s}`, 1]]],
  [/^foot/, (s) => [[`foot${s}`, 1]]],
  [/^toe/, (s) => [[`toe${s}`, 1]]],
  [/^eye\./, (s) => [[`eye${s}`, 1]]],
  [/^orbicularis03/, (s) => [[`lid${s}`, 1]]],
  [/^orbicularis04/, (s) => [[`lidLow${s}`, 1]]],
  [/^(jaw|oris01|oris02|oris06\.|oris07|special04|tongue)/, () => [["jaw", 1]]],
];
export function gameShare(bone: string): [string, number][] {
  const m = /^finger(\d)-(\d)\.([LR])/.exec(bone);
  if (m) return [[`finger${m[1]}${m[2]}${m[3]}`, 1]];
  const s = bone.endsWith(".L") ? "L" : "R";
  return SHARE.find(([re]) => re.test(bone))?.[1](s) ?? [["head", 1]];
}

export type Weights = [string, number][][];
/** Per vertex bone lists from the rig's per bone vertex lists. */
export function vertexWeights(file: Record<string, [number, number][]>, count: number): Weights {
  const out: Weights = Array.from({ length: count }, () => []);
  for (const [bone, list] of Object.entries(file)) for (const [v, w] of list) if (w > 1e-4) out[v]!.push([bone, w]);
  for (const l of out) { const s = l.reduce((a, [, w]) => a + w, 0) || 1; for (const e of l) e[1] /= s; }
  return out;
}
/** Moves points to the game's pose and mirrors them into its left handed space. */
export function poseVertices(pos: Float64Array, weights: Weights, posed: Posed): Float64Array {
  const out = new Float64Array(pos.length);
  weights.forEach((list, i) => {
    const p: V3 = [pos[i * 3]!, pos[i * 3 + 1]!, pos[i * 3 + 2]!];
    for (const [b, w] of list) { const q = apply(posed.bone.get(b)!, p); out[i * 3]! -= q[0] * w; out[i * 3 + 1]! += q[1] * w; out[i * 3 + 2]! += q[2] * w; }
  });
  return out;
}
/** The four strongest game joints per vertex, as bytes that add up to 255. */
export function gameWeights(weights: Weights): { joints: Uint8Array; weights: Uint8Array } {
  const joints = new Uint8Array(weights.length * 4), bytes = new Uint8Array(weights.length * 4);
  weights.forEach((list, i) => {
    const sum = new Map<number, number>();
    for (const [b, w] of list) for (const [j, k] of gameShare(b)) { const n = jointIndex(j); sum.set(n, (sum.get(n) ?? 0) + w * k); }
    packWeights([...sum], i, joints, bytes);
  });
  return { joints, weights: bytes };
}
export function packWeights(list: [number, number][], i: number, joints: Uint8Array, bytes: Uint8Array): void {
  const top = list.sort((a, b) => b[1] - a[1]).slice(0, 4), s = top.reduce((a, [, w]) => a + w, 0) || 1;
  let left = 255;
  bytes.fill(0, i * 4, i * 4 + 4); // a point packed again may have fewer joints than before
  top.forEach(([j, w], k) => { const b = k === top.length - 1 ? left : Math.min(left, Math.round((w / s) * 255)); joints[i * 4 + k] = j; bytes[i * 4 + k] = b; left -= b; });
}
export const JOINT_COUNT = BODY_JOINTS.length;
