import { Vector3 } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { V3 } from "../modes/snow";
import type { Stroke } from "../sim/spikeballSim";
import type { Avatar } from "./avatar";
import type { AvatarPose } from "./avatarAnim";
import { ballPose, BODY_REST, ease, easeBody, type BallBody } from "./ballPose";

// How a body plays spikeball: knees and back get down to the ball, and the right hand is led through the spot where the ball will be, so the two meet.
// The same for the player and the computer players. The legs come from ballPose, the arm from Avatar.reach.
const S = CONFIG.spikeball, P = S.pose;

/** How far along its line the hand is, t seconds after (before when negative) it meets the ball at 0. */
export function handAlong(kind: Stroke["kind"], t: number): number {
  const { back, on } = P[kind];
  return t < 0 ? -back * ease(0, P.inSec, -t) : on * (1 - Math.exp(-t / 0.08));
}
/** How much of the arm the hit has, 0..1. */
export const handShare = (t: number): number => (t < 0 ? 1 - ease(P.inSec, P.inSec + 0.14, -t) : 1 - ease(0.1, P.outSec, t));

/** What the body does for a hit at height h above its feet. k: 0..1 of it. */
export function strokeBody(kind: Stroke["kind"], h: number, k: number, ready: boolean): BallBody {
  const low = Math.max(0, P.fromH - h), smash = kind === "smash" || kind === "serve", R = P.ready, base = ready ? R : { drop: 0, lean: 0 };
  return { drop: Math.max(base.drop, k * Math.min(P.dropMax, low * P.perM)), rise: 0, lean: base.lean + k * (Math.min(1, low * P.leanPerM) + (smash ? P.smashLean : 0) - base.lean), twist: k * -P.twist * (smash ? 1 : 0.3), nod: 0, low: k * Math.min(1, low / 0.6) };
}

const v3 = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z);

export class SpikeballBody {
  private body: BallBody = { ...BODY_REST };
  private planted = 1;
  private arm = 0; // how much of the right arm the hit has now
  private hold = 0; // and of the left, holding the ball for a serve
  private on: { s: Stroke; t: number } | null = null;
  private met: { s: Stroke; at: Vector3 } | null = null; // where the body was when hand and ball met: from there on the hand goes with it

  /** simple: the crowd's body, whose hand does not bend at the wrist. */
  constructor(private simple: boolean) {}

  /** A frame on. s: the hit being made, t seconds from it. ready: down in the knees, waiting. up: how far the feet are off the ground. */
  step(dt: number, s: Stroke | null, t: number, speed: number, up: number, ready: boolean, holding: boolean): void {
    this.on = s && { s, t };
    const k = s ? handShare(t) : 0;
    this.body = easeBody(this.body, s ? strokeBody(s.kind, s.h - up, k, ready) : strokeBody("pass", 9, 0, ready), dt, 22);
    this.planted += (Math.max(0, 1 - speed / 1.4) * (up > 0.05 ? 0 : 1) - this.planted) * (1 - Math.exp(-14 * dt));
    this.arm += (k - this.arm) * (1 - Math.exp(-(k > this.arm ? 34 : 16) * dt));
    this.hold += ((holding ? 1 : 0) - this.hold) * (1 - Math.exp(-14 * dt));
  }

  /** Lays the body over a pose of its own. */
  pose = (p: AvatarPose): AvatarPose => ballPose(p, this.body, this.planted, [this.hold, this.arm]);

  /** Puts the hands where they go, after the body has been posed. ground: the height the hit's own height counts from. ball: the ball in the left hand. */
  hands(a: Avatar, middle: V3, ground: number, ball: V3 | null, yaw: number): void {
    const fwd = v3(Math.sin(yaw), 0, Math.cos(yaw)), right = v3(Math.cos(yaw), 0, -Math.sin(yaw));
    if (this.on && this.on.t >= 0 && this.met?.s !== this.on.s) this.met = { s: this.on.s, at: a.root.position.clone() };
    if (this.on && this.arm > 0.01) {
      const { s, t } = this.on, n = v3(s.nx, s.nh, s.nz), pass = s.kind === "pass" || s.kind === "pick";
      const at = v3(middle.x + s.x, ground + s.h, middle.z + s.z).addInPlace(n.scale(handAlong(s.kind, t)));
      if (t >= 0 && this.met) at.addInPlace(a.root.position).subtractInPlace(this.met.at);
      this.lay(a, 1, at, n, pass ? fwd : fwd.scale(0.35).add(v3(0, 1, 0)), pass ? right.scale(0.5).add(v3(0, -1, 0)).add(fwd.scale(-0.4)) : right.add(v3(0, -0.25, 0)).add(fwd.scale(-0.35)), this.arm);
    }
    if (ball && this.hold > 0.01) this.lay(a, 0, v3(ball.x, ball.y, ball.z), v3(0, 1, 0), fwd, right.scale(-0.5).add(v3(0, -1, 0)).add(fwd.scale(-0.4)), this.hold);
  }

  /** A palm flat on a ball at c, facing along n. */
  private lay(a: Avatar, side: 0 | 1, c: Vector3, n: Vector3, along: Vector3, pole: Vector3, weight: number): void {
    const shoulder = a.bones.upperArm[side]!;
    shoulder.computeWorldMatrix(true);
    const f = this.simple ? c.subtract(shoulder.getAbsolutePosition()).normalize() : along.subtract(n.scale(Vector3.Dot(along, n))).normalize();
    a.reach(side, c.subtract(n.scale(S.ballR + P.palmOut)).subtractInPlace(f.scale(P.palmUp)), n, f, pole, weight);
  }
}
