import { CONFIG } from "../core/config";
import type { V3 } from "../modes/snow";
import type { AvatarPose } from "./avatarAnim";
import { reach } from "./rideFit";

// How a body handles a basketball: where the ball goes in a hold, a shot and a catch, what each hand does, and what the rest of the body adds.
// Pure. Points and directions are from the feet, x to the right, y up, z the way the player faces. The hands are put there by Avatar.reach.
const B = CONFIG.basketball, P = B.pose, S = B.shot, R = B.ball.r, L = CONFIG.riderBody, G = P.spots;

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
/** 0 to 1 as t goes from a to b, easing in and out. */
export const ease = (a: number, b: number, t: number): number => { const k = clamp01((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
export const mixV = (a: V3, b: V3, k: number): V3 => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), z: mix(a.z, b.z, k) });
const v = ([x, y, z]: readonly [number, number, number]): V3 => ({ x, y, z });
const add = (a: V3, b: V3, k = 1): V3 => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k });
const unit = (a: V3): V3 => { const n = Math.hypot(a.x, a.y, a.z) || 1; return { x: a.x / n, y: a.y / n, z: a.z / n }; };

/** One hand: the wrist, the way the palm faces, the way the fingers point, the way the elbow points, and how much of the arm it takes over. */
export interface HandTarget { wrist: V3; palm: V3; fingers: V3; pole: V3; weight: number }

/** A hand flat on a ball at c. palm looks at the middle of the ball. The fingers are bent square to it. */
function onBall(c: V3, palm: V3, fingers: V3, pole: V3, weight: number): HandTarget {
  const p = unit(palm), along = fingers.x * p.x + fingers.y * p.y + fingers.z * p.z, f = unit(add(fingers, p, -along));
  return { wrist: add(add(c, p, -(R + P.palmOut)), f, -P.palmUp), palm: p, fingers: f, pole, weight };
}

/** Where the ball is held, ready. In first person it rides higher and further out, and goes up with the look (pitch, up positive), so it stays at the bottom of the view. */
export function holdSpot(first: boolean, bob = 0, pitch = 0): V3 {
  const p = v(first ? G.holdFirst : G.hold), a = first ? Math.min(P.holdFollowMax, Math.max(P.holdFollowMin, pitch)) * P.holdFollow : 0, eye = CONFIG.student.eyeHeight, y = p.y - eye;
  return { x: p.x, y: eye + y * Math.cos(a) + p.z * Math.sin(a) + bob, z: p.z * Math.cos(a) - y * Math.sin(a) };
}

/** Where the ball is t seconds into a shot, from the hold up to the set point beside the brow, then up and away faster and faster to the release. */
export function shotSpot(t: number, first: boolean, from: V3): V3 {
  const load = v(first ? G.loadFirst : G.load), out = v(first ? G.releaseFirst : G.release);
  if (t < S.loadSec) {
    const k = ease(0, S.loadSec, t), p = mixV(from, load, k);
    p.y -= Math.sin(Math.PI * clamp01(t / (S.loadSec * 0.6))) * P.dip; // the ball dips as the knees bend
    return p;
  }
  const k = clamp01((t - S.loadSec) / (S.releaseSec - S.loadSec));
  return mixV(load, out, k * k * 0.75 + k * 0.25);
}

const side = (s: 0 | 1, x: number, y: number, z: number): V3 => ({ x: s ? x : -x, y, z });

/** Both hands cupping a held ball from either side, a little behind and under it. */
export const holdHands = (c: V3, weight = 1): [HandTarget, HandTarget] =>
  ([0, 1] as const).map((s) => onBall(c, side(s, -0.86, 0.3, 0.42), side(s, 0.25, 0.55, 0.8), side(s, 0.7, -1, -0.25), weight)) as [HandTarget, HandTarget];

/** The angle of the shooting hand: fingers back over the wrist under the ball at the set point, forward and down after it leaves. */
function shootingAngle(t: number): number {
  return t < S.releaseSec ? mix(P.wristBack, P.wristRelease, ease(S.loadSec, S.releaseSec, t)) : mix(P.wristRelease, P.wristSnap, 1 - (1 - clamp01((t - S.releaseSec) / P.snapSec)) ** 3);
}

/** The hands t seconds into a shot. c is the ball, or where it left from once it has gone. */
export function shotHands(t: number, c: V3, first: boolean): [HandTarget, HandTarget] {
  const gone = Math.max(0, t - S.releaseSec), a = shootingAngle(t), under = ease(0, S.loadSec, t), end = 1 - ease(S.followSec, S.followSec + S.lowerSec, gone);
  const hold = holdHands(c), sin = Math.sin(a), cos = Math.cos(a), palm: V3 = { x: 0, y: -sin, z: cos }, fingers: V3 = { x: 0, y: cos, z: sin };
  const pole: V3 = first ? { x: 0.9, y: -1, z: 0 } : { x: 0.25, y: -1, z: 0.3 };
  let right = onBall(c, mixV(hold[1].palm, palm, under), mixV(hold[1].fingers, fingers, under), mixV(hold[1].pole, pole, under), 1);
  if (gone > 0) { // the wrist goes on up the line of the shot and hangs there while the hand snaps over
    const from = onBall(v(first ? G.releaseFirst : G.release), { x: 0, y: -Math.sin(P.wristRelease), z: Math.cos(P.wristRelease) }, { x: 0, y: Math.cos(P.wristRelease), z: Math.sin(P.wristRelease) }, pole, 1).wrist;
    right = { wrist: add(from, v(P.followOut), 1 - Math.exp(-gone / P.snapSec)), palm, fingers, pole, weight: end };
  }
  // The other hand only steadies the ball from its side, and comes off as the shot goes up.
  const guide = onBall(c, { x: 1, y: 0.1, z: 0 }, { x: 0, y: 0.95, z: 0.3 }, first ? { x: -0.2, y: -1, z: -0.3 } : { x: -0.5, y: -1, z: 0.1 }, 1), off = ease(S.releaseSec - 0.05, S.releaseSec + 0.18, t), rest = v(first ? P.guideRestFirst : P.guideRest);
  const left: HandTarget = { wrist: mixV(mixV(hold[0].wrist, guide.wrist, under), rest, off), palm: unit(mixV(hold[0].palm, guide.palm, under)), fingers: unit(mixV(hold[0].fingers, guide.fingers, under)), pole: guide.pole, weight: 1 - ease(P.guideSec, P.guideSec + S.lowerSec, gone) };
  return [left, right];
}

/** The dribbling hand, on top of a ball at c and a little behind it when the ball is out ahead. */
export const dribbleHandTarget = (c: V3, weight = 1): HandTarget => onBall(c, { x: -0.12, y: -1, z: 0.1 }, { x: -0.1, y: 0.05, z: 1 }, { x: 0.8, y: -0.5, z: -0.6 }, weight);

/** What the body adds to its walk, stand or jump. All ease in and out, see easeBody. */
export interface BallBody {
  drop: number; // how far the hips come down
  rise: number; // up on the toes
  lean: number; // waist forward
  twist: number; // shoulders turned, positive right
  nod: number; // head tipped down
  low: number; // 0 to 1: one foot back, reaching down for the ball
}
export const BODY_REST: Readonly<BallBody> = { drop: 0, rise: 0, lean: 0, twist: 0, nod: 0, low: 0 };

/** Moves every value a frame's worth toward its target. */
export function easeBody(cur: BallBody, to: BallBody, dt: number, rate: number = B.ease): BallBody {
  const k = 1 - Math.exp(-rate * dt), o = { ...to };
  for (const key of Object.keys(o) as (keyof BallBody)[]) o[key] = mix(cur[key], to[key], k);
  return o;
}

/** The body t seconds into a shot: sink into the knees, then rise through it onto the toes and hang there. look is the pitch of the view, up positive. */
export function shotBody(t: number, look: number): BallBody {
  const load = ease(0, S.loadSec * 0.7, t), up = ease(S.loadSec * 0.75, S.releaseSec, t), end = 1 - ease(S.releaseSec + S.followSec, S.releaseSec + S.followSec + S.lowerSec, t);
  return { drop: P.loadDrop * load * (1 - up), rise: P.toes * up * (1 - ease(S.releaseSec + P.toesSec, S.releaseSec + P.toesSec + 0.25, t)), lean: P.holdLean * (1 - up) + P.shotLean * up * end, twist: P.shotTwist * load * end, nod: -Math.max(0, look) * P.gaze, low: 0 };
}

/** Lays the body over a pose of the walker's own. planted: 1 standing still on the ground, 0 walking or in the air, where the legs keep their own motion. */
export function ballPose(p: AvatarPose, b: BallBody, planted: number, grip: readonly [number, number]): AvatarPose {
  const drop = (b.drop - b.rise) * planted, back = b.lean * P.hipsBack * planted, hipY = L.hipY - drop, ankle = L.ankle + b.rise * planted;
  const leg = (foot: number, up: number): { angle: number; bend: number } => reach(foot + back, hipY - ankle - up, L.thigh, L.shin, false);
  const left = leg(P.feet, 0), right = leg(-P.feet - b.low * P.lowFoot, b.low * P.lowHeel); // right foot behind, further when low
  const m = (from: number, to: number): number => mix(from, to, planted);
  return {
    ...p,
    drop: m(p.drop, -drop), shiftZ: m(p.shiftZ, -back), lean: mix(p.lean, 0, planted) + b.lean, twist: m(p.twist, 0) + b.twist, nod: p.nod + b.nod,
    legL: m(p.legL, left.angle), kneeL: m(p.kneeL, left.bend), legR: m(p.legR, right.angle), kneeR: m(p.kneeR, right.bend),
    legIn: m(p.legIn, -P.splay), hipX: m(p.hipX, 0), sway: m(p.sway, 0), flat: m(p.flat, 1),
    footL: m(p.footL, -b.rise * P.toeOff), footR: m(p.footR, -b.rise * P.toeOff - b.low * P.lowHeel * P.toeOff),
    thumbL: mix(p.thumbL, P.thumb, grip[0]), indexL: mix(p.indexL, P.curl, grip[0]), curlL: mix(p.curlL, P.curl, grip[0]),
    thumbR: mix(p.thumbR, P.thumb, grip[1]), indexR: mix(p.indexR, P.curl, grip[1]), curlR: mix(p.curlR, P.curl, grip[1]),
  };
}
