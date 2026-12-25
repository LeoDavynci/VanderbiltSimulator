// Pure: how a body plays volleyball. Ready, holding the ball, serving, bumping, setting, spiking, and how a point is taken.
// Each hit runs along keys timed from the moment the ball is met, and around that moment the arms are solved so the hands are on the ball.
import { CONFIG } from "../core/config";
import type { Met, Touch } from "../sim/volleySim";
import { blendPose, type AvatarPose } from "./avatarAnim";
import { emotePose } from "./emotePose";
import { setHand } from "./hand";
import { reach } from "./rideFit";

const B = CONFIG.riderBody, SERVE = CONFIG.lawnGames.volley.serve;
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
const smooth = (x: number): number => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };

export interface VolleyAct {
  ready: number; // 0..1: how far down in the ready stance
  hit: { touch: Touch; t: number; met: Met } | null; // t: seconds from the ball being met, negative before it
  mood: { won: boolean; t: number } | null; // seconds since a point
}

/** t; how much of the pose shows; knees bent, meters; trunk lean and twist (right shoulder back); each arm's swing and elbow; then where the hands go, ahead and up from the ball, and how much each arm follows them. */
type Key = readonly [t: number, show: number, crouch: number, lean: number, twist: number, armL: number, elbowL: number, armR: number, elbowR: number, ahead: number, up: number, onL: number, onR: number];
const KEYS: Record<Touch, readonly Key[]> = {
  // Down low with the arms straight out together, then up through the ball with the legs.
  bump: [
    [-0.4, 0, 0.08, 0.2, 0, 0.7, 0.3, 0.7, 0.3, -0.05, -0.15, 1, 1],
    [-0.2, 1, 0.2, 0.42, 0, 0.6, 0.05, 0.6, 0.05, -0.04, -0.2, 1, 1],
    [0, 1, 0.15, 0.32, 0, 0.8, 0, 0.8, 0, 0, 0, 1, 1],
    [0.12, 1, 0.03, 0.14, 0, 1.1, 0, 1.1, 0, 0.04, 0.18, 1, 1],
    [0.42, 0, 0.05, 0.1, 0, 0.7, 0.3, 0.7, 0.3, 0, 0, 0, 0],
  ],
  // Hands over the forehead with the elbows out in front, then a push up to full stretch.
  set: [
    [-0.42, 0, 0.05, 0, 0, 1.6, 1.4, 1.6, 1.4, 0, -0.35, 1, 1],
    [-0.18, 1, 0.12, -0.03, 0, 1.9, 1.5, 1.9, 1.5, 0, -0.2, 1, 1],
    [0, 1, 0.03, 0, 0, 2.6, 0.4, 2.6, 0.4, 0, 0, 1, 1],
    [0.12, 1, 0, 0.04, 0, 2.8, 0.1, 2.8, 0.1, 0.06, 0.2, 1, 1],
    [0.28, 0.8, 0, 0.03, 0, 2.6, 0.2, 2.6, 0.2, 0.06, 0.15, 1, 1],
    [0.5, 0, 0.03, 0, 0, 1.2, 0.8, 1.2, 0.8, 0, 0, 0, 0],
  ],
  // Arms swung back into a crouch, both thrown up in the jump, the right cocked behind the head with the left pointing at the ball, then the swing and a soft landing.
  spike: [
    [-0.5, 0, 0.05, 0.15, 0, 0, 0.3, 0, 0.3, 0, 0, 0, 0],
    [-0.31, 1, 0.24, 0.42, 0, -0.8, 0.2, -0.8, 0.2, 0, 0, 0, 0],
    [-0.2, 1, 0, 0, 0.15, 1.7, 0.3, 1.5, 0.9, 0, 0, 0, 0],
    [-0.09, 1, 0, -0.16, 0.5, 2.5, 0.2, 2, 2.1, 0, 0, 0, 0],
    [0, 1, 0, 0.08, -0.1, 1.5, 0.5, 2.8, 0.1, 0, 0, 0, 1],
    [0.09, 1, 0, 0.34, -0.35, 0.5, 0.9, 1.3, 0.2, 0, 0, 0, 0],
    [0.22, 1, 0, 0.26, -0.25, 0.3, 0.8, 0.3, 0.4, 0, 0, 0, 0],
    [0.34, 0.9, 0.2, 0.3, 0, 0.4, 0.7, 0.4, 0.7, 0, 0, 0, 0],
    [0.6, 0, 0.05, 0.1, 0, 0.4, 0.5, 0.4, 0.5, 0, 0, 0, 0],
  ],
  // From holding the ball (carry, below): a dip, the left hand lifts it up, the right goes behind the head and swings through.
  serve: [
    [-0.55, 1, 0.1, 0.08, 0, 0.9, 0.9, 0.5, 1.1, 0, 0, 0, 0],
    [-0.36, 1, 0, -0.04, 0.2, 2.3, 0.1, 0.9, 1.6, 0, 0, 0, 0],
    [-0.14, 1, 0, -0.15, 0.5, 2.5, 0.2, 2, 2.1, 0, 0, 0, 0],
    [0, 1, 0, 0.08, -0.1, 1.2, 0.6, 2.8, 0.1, 0, 0, 0, 1],
    [0.1, 1, 0, 0.28, -0.35, 0.5, 0.9, 1.3, 0.2, 0, 0, 0, 0],
    [0.24, 1, 0.05, 0.24, -0.25, 0.2, 0.7, 0.3, 0.4, 0, 0, 0, 0],
    [0.55, 0, 0, 0.05, 0, 0.1, 0.4, 0.1, 0.4, 0, 0, 0, 0],
  ],
};
/** Where the palms are from the middle of the ball. A bump is played on the forearms, so the hands are past it. */
const PALMS: Record<Touch, { ahead: number; up: number; in: number }> = { bump: { ahead: 0.09, up: -0.12, in: 0.17 }, set: { ahead: -0.03, up: -0.07, in: 0.09 }, spike: { ahead: -0.05, up: -0.09, in: 0 }, serve: { ahead: -0.05, up: -0.09, in: 0 } };
const READY = { crouch: 0.13, lean: 0.3, arm: 0.75, elbow: 0.75, out: 0.1, wide: 0.13, nod: -0.12 };
const SAD = { lean: 0.22, nod: 0.45, sec: 1.6 }, STAGGER = 0.12;
const HOP = { most: 0.2, sec: 0.16, toes: 4 };
const LIFT = -0.4; // seconds before a serve is hit that the ball has left the hands
const REACH = B.upperArm + B.forearm;

/** Seconds before a touch that its pose starts, and after it that it ends. */
export const swingSpan = (touch: Touch): readonly [number, number] => { const k = KEYS[touch]; return [-k[0]![0], k[k.length - 1]![0]]; };

/** The hips down by d with both feet left where they are. */
function crouch(p: AvatarPose, d: number): AvatarPose {
  const leg = (swing: number, knee: number): { angle: number; bend: number } =>
    reach(B.thigh * Math.sin(swing) + B.shin * Math.sin(swing - knee), B.thigh * Math.cos(swing) + B.shin * Math.cos(swing - knee) - d, B.thigh, B.shin, false);
  const l = leg(p.legL, p.kneeL), r = leg(p.legR, p.kneeR);
  return { ...p, drop: p.drop - d, legL: l.angle, kneeL: l.bend, legR: r.angle, kneeR: r.bend };
}

/** Arm swing and elbow that put a palm ahead of and above the feet, in a body this deep and leaning. */
function armTo(p: AvatarPose, lean: number, ahead: number, up: number): { angle: number; bend: number } {
  const arm = reach(ahead - B.shoulder * Math.sin(lean), B.hipY + p.drop + B.shoulder * Math.cos(lean) - up, B.upperArm, B.forearm, true);
  return { angle: arm.angle + lean, bend: arm.bend };
}

function at(keys: readonly Key[], t: number): Key {
  if (t <= keys[0]![0]) return keys[0]!;
  let i = 1;
  while (i < keys.length - 1 && t > keys[i]![0]) i++;
  const a = keys[i - 1]!, b = keys[i]!, k = smooth((t - a[0]) / (b[0] - a[0]));
  return a.map((x, n) => lerp(x, b[n]!, k)) as unknown as Key;
}

/** Holding the ball in front of the belly before a serve, the left hand under it and the right on top. */
export function carry(p: AvatarPose, scale: number): AvatarPose {
  const { ahead, up } = SERVE.held, l = armTo(p, p.lean, ahead / scale - 0.02, up / scale - 0.13), r = armTo(p, p.lean, ahead / scale - 0.04, up / scale + 0.03);
  return { ...p, armL: l.angle, elbowL: l.bend, armR: r.angle, elbowR: r.bend, armOut: -0.28, outR: -0.24, turnL: 0, turnR: 0 };
}

function hitPose(p: AvatarPose, touch: Touch, t: number, met: Met, scale: number, grounded: boolean): AvatarPose {
  const [, show, low, lean, twist, armL, elbowL, armR, elbowR, ahead, up, onL, onR] = at(KEYS[touch], t);
  if (show <= 0) return p;
  const palm = PALMS[touch], one = touch === "spike" || touch === "serve", far = one ? met.ahead : Math.hypot(met.ahead, met.side), deep = grounded ? low * show : 0;
  // Someone too short for the ball bends less, then gets the rest of the way with a hop off the toes.
  const over = touch === "bump" ? 0 : Math.hypot(far / scale + palm.ahead - B.shoulder * Math.sin(lean), met.up / scale + palm.up - B.hipY - p.drop + deep - B.shoulder * Math.cos(lean)) - REACH;
  const rise = clamp(over, 0, deep + HOP.most) * smooth(1 - Math.abs(t) / HOP.sec), hop = Math.max(0, rise - deep), bent = grounded ? crouch(p, deep - rise) : { ...p, drop: p.drop + rise };
  const body = { ...bent, footL: bent.footL - hop * HOP.toes, footR: bent.footR - hop * HOP.toes };
  const aim = armTo(body, lean, far / scale + palm.ahead + ahead, met.up / scale + palm.up + up);
  const turn = one ? 0 : clamp(Math.atan2(met.side, Math.max(met.ahead, 0.2)), -0.8, 0.8); // the shoulders turn to a ball off to a side
  const sideR = one ? Math.asin(clamp((met.side / scale - B.shoulderX) / REACH, -0.6, 0.6)) * onR : 0, inward = one ? 0.12 : -Math.asin(palm.in / REACH);
  const to: AvatarPose = { ...body, lean, twist: twist + turn, chestX: 0, neckX: 0, chestY: 0, neckY: 0, roll: 0, turnL: 0, turnR: 0,
    armL: lerp(armL, aim.angle, onL), elbowL: lerp(elbowL, aim.bend, onL), armR: lerp(armR, aim.angle, onR), elbowR: lerp(elbowR, aim.bend, onR),
    armOut: inward, outR: one ? sideR - inward * onR : 0, look: 0, nod: touch === "bump" ? -0.1 : t < 0.05 ? -0.45 : -0.1 }; // eyes on the ball
  const out = { ...body };
  for (const key of ["lean", "twist", "chestX", "neckX", "chestY", "neckY", "roll", "turnL", "turnR", "armL", "elbowL", "armR", "elbowR", "armOut", "outR", "look", "nod"] as const) out[key] = lerp(body[key], to[key], show);
  return setHand(setHand(out, 0, "open"), 1, "open");
}

/** The pose with volleyball laid over it. speed: m/s over the ground, so a runner keeps their arms and only stands ready once they stop. */
export function volleyPose(p: AvatarPose, act: VolleyAct, speed: number, scale: number, grounded: boolean): AvatarPose {
  const still = 1 - clamp(speed / 1.6, 0, 1), k = grounded ? act.ready * (0.35 + 0.65 * still) : 0, { hit, mood } = act;
  if (mood) return mood.won ? emotePose(p, { kind: "cheer", elapsed: Math.max(0, mood.t - STAGGER), upperOnly: true }) : { ...p, lean: p.lean + SAD.lean * smooth(mood.t * 3) * smooth((SAD.sec - mood.t) * 3), nod: p.nod + SAD.nod * smooth(mood.t * 3) * smooth((SAD.sec - mood.t) * 3) };
  if (k > 0) {
    const low = crouch(p, READY.crouch * k), arms = act.ready * still;
    p = { ...low, legIn: low.legIn - READY.wide * act.ready * still, lean: lerp(low.lean, READY.lean, k), nod: low.nod + READY.nod * k, armL: lerp(low.armL, READY.arm, arms), armR: lerp(low.armR, READY.arm, arms),
      elbowL: lerp(low.elbowL, READY.elbow, arms), elbowR: lerp(low.elbowR, READY.elbow, arms), armOut: lerp(low.armOut, READY.out, arms) };
  }
  if (!hit) return p;
  if (hit.touch !== "serve") return hitPose(p, hit.touch, hit.t, hit.met, scale, grounded);
  const held = hit.t < LIFT ? carry(p, scale) : p, k0 = smooth((hit.t + SERVE.tossSec) / (LIFT + SERVE.tossSec));
  return hit.t <= -SERVE.tossSec ? held : k0 >= 1 ? hitPose(p, "serve", hit.t, hit.met, scale, grounded) : blendPose(held, hitPose(p, "serve", hit.t, hit.met, scale, grounded), k0);
}
