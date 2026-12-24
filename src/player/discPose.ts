import { CONFIG } from "../core/config";
import type { V3 } from "../modes/snow";
import type { AvatarPose } from "./avatarAnim";
import { ballPose, BODY_REST, ease, mixV, type BallBody, type HandTarget } from "./ballPose";

// A right handed backhand: where the disc is in a carry, a wind up, a throw and a follow through, the hand on its rim, and what the body does. Pure.
// Points are from the feet, x to the right of the line of the throw, y up, z along it. The hand is put there by Avatar.reach.
const P = CONFIG.discGolf.pose, R = CONFIG.discGolf.disc.r, L = CONFIG.riderBody, EYE = CONFIG.student.eyeHeight;
type At = readonly [number, number, number];
const v = ([x, y, z]: At): V3 => ({ x, y, z });
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const add = (a: V3, b: V3, k: number): V3 => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k });
const unit = (a: V3): V3 => { const n = Math.hypot(a.x, a.y, a.z) || 1; return { x: a.x / n, y: a.y / n, z: a.z / n }; };

/** A disc in the hand: its middle, the bearing from there to the hand (0 along the throw, positive right), and which way its top faces. */
export interface Held { at: V3; hand: number; up: V3 }

/** The top of a disc tipped about the line of the throw: tilt positive lowers the right edge, pitch lifts the front. */
export const facing = (tilt: number, pitch: number): V3 => unit({ x: Math.sin(tilt), y: Math.cos(tilt) * Math.cos(pitch), z: -Math.sin(pitch) * Math.cos(tilt) });

/** Turns a first person spot with the look, about the eye, so it keeps its place in the view. */
function look(p: V3, first: boolean, pitch: number): V3 {
  if (!first) return p;
  const a = Math.max(-0.7, Math.min(0.7, pitch)) * 0.8, y = p.y - EYE;
  return { x: p.x, y: EYE + y * Math.cos(a) + p.z * Math.sin(a), z: p.z * Math.cos(a) - y * Math.sin(a) };
}

/** Walking about with it. */
export function carry(first: boolean, bob: number, pitch: number): Held {
  const h = first ? P.holdFirst : P.hold;
  return { at: look(add(v(h.at), { x: 0, y: 1, z: 0 }, bob), first, pitch), hand: h.hand, up: unit({ x: h.lean[0], y: 1, z: h.lean[1] }) };
}

/** Winding up: from in front of the belt back past the far hip as the power grows. */
export function wound(power: number, tilt: number, pitch: number, first: boolean): Held {
  const a = first ? P.setFirst : P.set, b = first ? P.backFirst : P.back;
  return { at: look(mixV(v(a.at), v(b.at), power), first, pitch), hand: mix(a.hand, b.hand, power), up: facing(tilt, pitch) };
}

/** The pull, t seconds into the throw: close past the chest, faster and faster, and out toward the target. The disc turns round the hand on the way. */
export function pulled(t: number, from: Held, tilt: number, pitch: number, first: boolean): Held {
  const k = Math.min(1, Math.max(0, t / P.releaseSec)) ** 1.6, m = first ? P.throughFirst : P.through, o = first ? P.outFirst : P.out;
  const mid = look(v(m.at), first, pitch), out = look(v(o.at), first, pitch), bend = add(mixV(from.at, out, 0.5), add(mid, mixV(from.at, out, 0.5), -1), 2); // the curve that passes through the chest half way
  return { at: mixV(mixV(from.at, bend, k), mixV(bend, out, k), k), hand: k < 0.5 ? mix(from.hand, m.hand, k * 2) : mix(m.hand, o.hand, k * 2 - 1), up: facing(tilt, pitch) };
}

/** The right hand on the rim: palm to the disc, thumb over the top, fingers under it. */
export function gripHand(d: Held, weight = 1): HandTarget {
  const flat: V3 = { x: Math.sin(d.hand), y: 0, z: Math.cos(d.hand) }, along = flat.x * d.up.x + flat.z * d.up.z, out = unit(add(flat, d.up, -along));
  const fingers: V3 = { x: out.y * d.up.z - out.z * d.up.y, y: out.z * d.up.x - out.x * d.up.z, z: out.x * d.up.y - out.y * d.up.x };
  const palm = unit(add({ x: -out.x, y: -out.y, z: -out.z }, d.up, P.cup));
  const wrist = add(add(add(d.at, out, R + P.palmOut), fingers, -P.palmUp), d.up, -P.under);
  return { wrist, palm, fingers, pole: { x: 0.35, y: -1, z: -0.35 }, weight };
}

/** The empty hand t seconds after the release: on round to the right and up, then down to the side. */
export function followHand(t: number, tilt: number, pitch: number, first: boolean): HandTarget {
  const from = gripHand(pulled(P.releaseSec, wound(1, tilt, pitch, first), tilt, pitch, first)), k = 1 - (1 - Math.min(1, t / P.followSec)) ** 2, down = ease(P.followSec * 0.8, P.followSec + P.lowerSec, t);
  const to = look(v(first ? P.followFirst : P.follow), first, pitch), wrist = mixV(mixV(from.wrist, to, k), v(P.rest), down);
  return { wrist, palm: unit(mixV(from.palm, { x: -0.3, y: -0.9, z: 0.3 }, k)), fingers: unit(mixV(from.fingers, { x: 0.8, y: 0.5, z: 0.35 }, k)), pole: { x: 0.6, y: -1, z: -0.3 }, weight: 1 - down };
}

/** The body: ballPose's, plus how wide the feet are, how far the hips are over one of them, where it faces from the line of the throw, and how far the free arm is out. */
export interface DiscBody extends BallBody { wide: number; shift: number; face: number; off: number; grip: number }
export const DISC_REST: Readonly<DiscBody> = { ...BODY_REST, wide: 0, shift: 0, face: 0, off: 0, grip: 0 };

export const windBody = (power: number, first: boolean): DiscBody => {
  const f = first ? P.faceFirst : P.face;
  return { ...BODY_REST, drop: P.drop.back * (0.5 + power / 2), lean: P.leanBack, twist: P.twist.back * power, wide: P.wide, shift: P.shift.back * power, face: mix(f.set, f.back, power), off: 0.35 * power, grip: 1 };
};
/** t seconds into the throw, through the release and the follow through. */
export const throwBody = (t: number, first: boolean): DiscBody => {
  const f = first ? P.faceFirst : P.face, on = ease(0, P.releaseSec, t), past = ease(P.releaseSec, P.releaseSec + P.followSec, t), end = 1 - ease(P.releaseSec + P.followSec, P.releaseSec + P.followSec + P.lowerSec, t);
  return { ...BODY_REST, drop: P.drop.out * end, lean: P.leanOut * end, twist: mix(mix(P.twist.back, P.twist.out, on), P.twist.follow, past) * end, wide: P.wide * (1 - past),
    shift: mix(P.shift.back, P.shift.out, on) * end, face: mix(mix(f.back, f.out, on), f.follow, past), off: Math.sin(Math.PI * Math.min(1, t / (P.releaseSec + P.followSec))), grip: t < P.releaseSec ? 1 : 0 };
};

/** Down for a disc that is y up from the feet: knees, back and one foot behind, as for a ball on the ground. k: how much of it. */
export function bent(b: DiscBody, y: number, k: number): DiscBody {
  const d = k * (1 - ease(P.bendLow, P.bendHigh, y));
  return { ...b, drop: b.drop + P.bendDrop * d, lean: b.lean + P.bendLean * d, low: Math.max(b.low, d), nod: b.nod + 0.2 * d };
}

export function easeDisc(cur: DiscBody, to: DiscBody, dt: number, rate: number = P.ease): DiscBody {
  const k = 1 - Math.exp(-rate * dt), o = { ...to };
  for (const key of Object.keys(o) as (keyof DiscBody)[]) o[key] = mix(cur[key], to[key], k);
  return o;
}

/** Lays the body over the walker's pose. planted: 1 standing, 0 walking, where the legs keep their own motion. */
export function discPose(p: AvatarPose, b: DiscBody, planted: number): AvatarPose {
  const legs = L.hipY - L.ankle, q = ballPose(p, { ...b, drop: b.drop + legs * (1 - Math.cos(b.wide)) }, planted, [0, 0]);
  return {
    ...q, legIn: q.legIn - b.wide * planted, hipX: q.hipX + b.shift * planted, sway: q.sway - Math.asin(b.shift / legs) * planted,
    armL: q.armL + P.off.arm * b.off * -0.4, elbowL: q.elbowL + P.off.elbow * b.off, armOut: q.armOut + P.off.out * b.off, outR: q.outR - P.off.out * b.off, // the free arm out for balance; armOut moves both
    curlR: mix(q.curlR, P.curl, b.grip), indexR: mix(q.indexR, P.curl * 0.8, b.grip), thumbR: mix(q.thumbR, P.thumb, b.grip),
  };
}
