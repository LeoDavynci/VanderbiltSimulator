import { CONFIG } from "../core/config";
import type { Squirrel } from "./ambientMath";

// Pure: how a wild squirrel holds itself. A pose is a weighted mix of the modes below, turned into one matrix per body part.
// Leg swing is forward, pitch is nose up, tail bends curl up toward the head. Lengths are in meters before the build's scale.

const A = CONFIG.ambient.anim;
const TAU = Math.PI * 2;
/** Torso, head, front left and right leg, hind left and right leg, four tail segments. */
export const SQUIRREL_PARTS = 10;
const KEYS = ["lift", "pitch", "roll", "flex", "head", "look", "fl", "fr", "hl", "hr", "splay", "t0", "t1", "t2", "t3", "wag"] as const;
export type SquirrelPose = Record<(typeof KEYS)[number], number>;
const zero = (): SquirrelPose => Object.fromEntries(KEYS.map((k) => [k, 0])) as SquirrelPose;
type Mode = "look" | "flick" | "sit" | "dig" | "alert" | "run" | "hop" | "climb";
const MODES: readonly Mode[] = ["look", "flick", "sit", "dig", "alert", "run", "hop", "climb"];

export interface SquirrelAnim { t: number; phase: number; yaw: number; weights: Record<Mode, number>; pose: SquirrelPose }
export const newSquirrelAnim = (seed: number): SquirrelAnim =>
  ({ t: seed * 3.7, phase: 0, yaw: 0, weights: { look: 1, flick: 0, sit: 0, dig: 0, alert: 0, run: 0, hop: 0, climb: 0 }, pose: zero() });

const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));
const by = ([base, perSpeed]: readonly [number, number], speed: number): number => base + perSpeed * speed;
/** On for part of the time, 0 to 1 with soft ends: bursts of digging or nibbling. */
const burst = (t: number, hz: number): number => clamp(0.8 + 1.6 * Math.sin(t * TAU * hz), 0, 1);

/** The leg swings are measured from the body in front and from the ground behind, so the hind feet stay put when the body pitches. */
function writeMode(m: Mode, p: SquirrelPose, t: number, phase: number, speed: number): void {
  for (const k of KEYS) p[k] = 0;
  const ph = phase * TAU;
  if (m === "look" || m === "flick") {
    p.look = A.lookYaw * clamp(2.5 * Math.sin(t * 1.9), -1, 1); p.head = 0.12 * Math.sin(t * 1.1);
    const f = m === "flick" ? burst(t, 0.6) : 0;
    p.t0 = 0.35 * f * Math.sin(t * 19); p.t1 = 0.4 * f * Math.sin(t * 19 - 0.9); p.t2 = 0.45 * f * Math.sin(t * 19 - 1.8);
    p.wag = 0.07 * Math.sin(t * 0.9) + 0.2 * f * Math.sin(t * 11);
  } else if (m === "sit") { // upright on its haunches, paws at the mouth, tail up its back
    const n = burst(t, 0.35), chew = Math.sin(t * TAU * A.nibbleHz);
    p.pitch = A.sitPitch; p.lift = -0.022; p.head = -A.sitPitch * 0.8 + 0.05 * n * chew; p.look = (1 - n) * 0.5 * Math.sin(t * 1.3);
    p.fl = 0.75 + 0.1 * n * chew; p.fr = 0.75 - 0.1 * n * chew;
    p.t0 = 0.7; p.t1 = 0.1; p.t2 = 0.05; p.t3 = -0.2 + 0.1 * Math.sin(t * 2.1);
  } else if (m === "dig") { // nose down, front paws scrabbling in bursts, a sniff in between
    const n = burst(t, 0.4), s = Math.sin(t * TAU * A.digHz) * n;
    p.pitch = -0.3; p.lift = 0.004 * s; p.head = -0.45 + 0.35 * (1 - n); p.look = 0.25 * (1 - n) * Math.sin(t * 5);
    p.fl = 1.05 + 0.55 * s; p.fr = 1.05 - 0.55 * s; p.hl = 0.12; p.hr = -0.12;
    p.roll = 0.05 * s; p.t0 = 0.25; p.t1 = 0.12 * s; p.t2 = 0.15 * Math.sin(t * 6); p.wag = 0.12 * Math.sin(t * 5);
  } else if (m === "alert") { // bolt upright and still
    p.pitch = A.alertPitch; p.lift = -0.016; p.head = -A.alertPitch * 0.85; p.fl = p.fr = 0.3;
    p.t0 = 0.45; const f = burst(t, 0.3); p.t2 = 0.3 * f * Math.sin(t * 17); p.t3 = 0.3 * f * Math.sin(t * 17 - 1);
  } else if (m === "run") { // low scamper on diagonal pairs, tail out behind
    const S = Math.min(A.maxSwing, by(A.runSwing, speed)), k = Math.min(1, speed / 3);
    p.fl = p.hr = S * Math.sin(ph); p.fr = p.hl = -S * Math.sin(ph);
    p.lift = -0.008 + 0.006 * Math.abs(Math.cos(ph)); p.pitch = 0.05 * Math.sin(2 * ph); p.head = 0.05 - p.pitch; p.flex = 0.05 * Math.sin(2 * ph); p.roll = 0.05 * Math.sin(ph);
    p.t0 = -0.45 - 0.25 * k; p.t1 = -0.2 * k + 0.12 * Math.sin(2 * ph - 0.8); p.t2 = 0.14 * Math.sin(2 * ph - 1.6); p.t3 = 0.16 * Math.sin(2 * ph - 2.4);
    p.wag = 0.1 * Math.sin(ph);
  } else if (m === "hop") { // bound: hind legs push, body arcs through the air, front paws land first and the hind feet swing in under
    const air = phase < A.hopAir, q = air ? phase / A.hopAir : (phase - A.hopAir) / (1 - A.hopAir), tip = Math.min(0.32, 0.12 + 0.04 * speed);
    p.lift = air ? by(A.hopHeight, speed) * 4 * q * (1 - q) : -0.014 * Math.sin(Math.PI * q);
    p.pitch = (air ? 1 : -1) * tip * Math.cos(Math.PI * q); p.head = -0.6 * p.pitch;
    p.fl = 0.95 * Math.cos(ph - 0.9); p.fr = 0.95 * Math.cos(ph - 1.15);
    p.hl = -1.05 * Math.cos(ph - 0.7); p.hr = -1.05 * Math.cos(ph - 0.85);
    p.flex = 0.09 * Math.sin(ph); p.t0 = -0.5 + 0.3 * Math.sin(ph - 0.6); p.t1 = 0.25 * Math.sin(ph - 1.4); p.t2 = 0.25 * Math.sin(ph - 2.2);
  } else { // flat against the bark with the legs spread
    const a = Math.min(1, speed / 0.5), S = 0.7 * a, still = 1 - a;
    p.lift = -0.026; p.splay = A.splay; p.fl = p.hr = 0.25 + S * Math.sin(ph); p.fr = p.hl = 0.25 - S * Math.sin(ph); p.hl -= 0.5; p.hr -= 0.5;
    p.roll = 0.1 * a * Math.sin(ph); p.head = 0.1 + 0.25 * still; p.look = still * A.lookYaw * clamp(2 * Math.sin(t * 1.6), -1, 1);
    p.t0 = -0.8 + 0.15 * still; p.t1 = -0.35; p.t2 = -0.2 + 0.4 * still * burst(t, 0.3) * Math.sin(t * 17); p.wag = 0.12 * a * Math.sin(ph) + 0.06 * Math.sin(t);
  }
}

const scratch = zero();
/** Advance one squirrel's pose. speed is how fast it really moved, frozen that it stares at the player. */
export function animateSquirrel(a: SquirrelAnim, s: Squirrel, speed: number, frozen: boolean, dt: number): void {
  a.t += dt;
  const mode: Mode = s.state === "climb" ? "climb" : s.state === "flee" ? s.gait : frozen ? "alert" : s.state === "idle" ? s.act : s.gait;
  const stride = mode === "climb" ? A.climbStride : s.gait === "hop" ? A.hopStride : A.runStride;
  a.phase = (a.phase + (speed / by(stride, speed)) * dt) % 1;
  const k = 1 - Math.exp(-A.blend * dt), pose = a.pose;
  let sum = 0;
  for (const m of MODES) {
    const w = a.weights[m] + ((m === mode ? 1 : 0) - a.weights[m]) * k;
    sum += a.weights[m] = w < 0.004 ? 0 : w;
  }
  for (const key of KEYS) pose[key] = 0;
  for (const m of MODES) {
    const w = a.weights[m] / sum;
    if (!w) continue;
    writeMode(m, scratch, a.t, a.phase, speed);
    for (const key of KEYS) pose[key] += scratch[key] * w;
  }
  if (s.state === "climb") { // near the ground the tail (going up) or the nose (coming down) curls clear of it
    const low = clamp(1.4 - s.climbY / 0.45, 0, 1) * Math.cos(s.spin);
    if (low > 0) pose.t0 += 1.1 * low; else pose.head -= 0.9 * low;
  }
  const turn = Math.atan2(Math.sin(s.heading - a.yaw), Math.cos(s.heading - a.yaw));
  a.yaw += clamp(turn, -A.yawRate * dt, A.yawRate * dt);
}

type V = readonly [number, number, number];
/** The joints of one build (squirrelMesh.squirrelParts). tailRest are the tail's bends at rest. */
export interface SquirrelJoints { hipH: number; hips: V; headAt: V; tailAt: V; shoulder: V; hip: V; tailLen: readonly number[]; tailRest: readonly number[] }

const hipsM = new Float32Array(12), tailM = new Float32Array(12), parentM = new Float32Array(12);
/** out[o..] = parent * move(x, y, z) * turn(ry, rx, rz), as 3 rows of 4. */
function joint(parent: Float32Array | null, out: Float32Array, o: number, x: number, y: number, z: number, rx: number, ry: number, rz: number, sy = 1, sz = 1): void {
  const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sn = Math.sin(ry), cz = Math.cos(rz), sr = Math.sin(rz);
  const a00 = cy * cz + sn * sx * sr, a01 = (sn * sx * cz - cy * sr) * sy, a02 = sn * cx * sz;
  const a10 = cx * sr, a11 = cx * cz * sy, a12 = -sx * sz;
  const a20 = cy * sx * sr - sn * cz, a21 = (sn * sr + cy * sx * cz) * sy, a22 = cy * cx * sz;
  for (let r = 0; r < 3; r++) {
    const p0 = parent ? parent[r * 4]! : r === 0 ? 1 : 0, p1 = parent ? parent[r * 4 + 1]! : r === 1 ? 1 : 0, p2 = parent ? parent[r * 4 + 2]! : r === 2 ? 1 : 0, p3 = parent ? parent[r * 4 + 3]! : 0, k = o + r * 4;
    out[k] = p0 * a00 + p1 * a10 + p2 * a20; out[k + 1] = p0 * a01 + p1 * a11 + p2 * a21; out[k + 2] = p0 * a02 + p1 * a12 + p2 * a22;
    out[k + 3] = p0 * x + p1 * y + p2 * z + p3;
  }
}

/** The matrices of every part of one squirrel, 12 numbers each from out[o]. Legs shorten rather than reach through the ground. */
export function writeSquirrelParts(p: SquirrelPose, j: SquirrelJoints, out: Float32Array, o: number): void {
  joint(null, hipsM, 0, j.hips[0], j.hipH + p.lift, j.hips[2], -p.pitch, 0, p.roll);
  joint(hipsM, out, o, 0, 0, 0, 0, 0, 0, 1, 1 + p.flex);
  joint(hipsM, out, o + 12, j.headAt[0], j.headAt[1], j.headAt[2] * (1 + p.flex), -p.head, p.look, 0);
  for (let i = 0; i < 4; i++) {
    const front = i < 2, side = i % 2 ? 1 : -1, at = front ? j.shoulder : j.hip, x = side * at[0], z = front ? at[2] * (1 + p.flex) : at[2];
    const swing = i === 0 ? p.fl : i === 1 ? p.fr : i === 2 ? p.hl : p.hr, level = front ? swing + p.pitch : swing;
    const down = j.hipH * Math.cos(level) * Math.cos(p.splay), y = hipsM[4]! * x + hipsM[5]! * at[1] + hipsM[6]! * z + hipsM[7]!;
    joint(hipsM, out, o + 24 + i * 12, x, at[1], z, -swing + (front ? 0 : p.pitch), 0, side * p.splay, down > 0 ? clamp(y / down, A.minLeg, 1) : 1);
  }
  for (let i = 0; i < 4; i++) {
    const bend = j.tailRest[i]! + (i === 0 ? p.t0 : i === 1 ? p.t1 : i === 2 ? p.t2 : p.t3);
    if (i === 0) joint(hipsM, tailM, 0, j.tailAt[0], j.tailAt[1], j.tailAt[2], bend, p.wag, 0);
    else { parentM.set(tailM); joint(parentM, tailM, 0, 0, 0, -j.tailLen[i - 1]!, bend, p.wag, 0); }
    out.set(tailM, o + 72 + i * 12);
  }
}
