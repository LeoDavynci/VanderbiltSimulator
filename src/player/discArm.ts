import type { TransformNode } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { V3 } from "../modes/snow";
import type { GolfDisc } from "../props/golfDisc";
import type { Avatar } from "./avatar";
import type { AvatarPose } from "./avatarAnim";
import { ease, mixV, type HandTarget } from "./ballPose";
import { bent, carry, DISC_REST, discPose, easeDisc, followHand, gripHand, pulled, throwBody, windBody, wound, type DiscBody, type Held } from "./discPose";
import { feetAt, layHand, scaleV, toLocal, toWorld, turnOut, type Feet } from "./handFrame";

const K = CONFIG.discGolf, P = K.pose, B = CONFIG.basketball.pose;

/** none: no disc. hold: in the hand, free to walk. wind: feet planted, the power builds. throw: the pull, until the release. away: just thrown. take: on its way back into the hand by itself. */
export type DiscState = "none" | "hold" | "wind" | "throw" | "away" | "take";
/** How the body stands this frame. yaw: the way it faces when it is not throwing. pitch: of the look. */
export interface Stance { avatar: Avatar; yaw: number; pitch: number; speed: number; grounded: boolean; first: boolean }

/** One person's throwing arm and the body behind it, for a player or anyone else: carries a disc, winds up, throws, reaches for one that comes and takes it. */
export class DiscArm {
  state: DiscState = "none";
  t = 0; // seconds in this state
  thrownT = Infinity; // seconds since the pull began, running on through the follow through
  power = 0;
  lean = 0; // of the disc, radians: positive curves right
  line = { yaw: 0, pitch: 0 }; // where the throw is going
  held: Held = carry(false, 0, 0); // the disc in the hand, in the world
  body: DiscBody = { ...DISC_REST };
  prone: Held | null = null; // where the disc is carried instead, in the frame, by someone flat out on the grass
  private wind = 0; // how far back the arm is, chasing the power
  private back: Held = this.held; // the disc when this state began, in the frame of the throw for one, else in the world
  private blendSec: number = P.blendSec;
  private skew = 0; // how far round the disc was from the hand when it was taken
  private popped = false; // this one appears in the hand instead of flying there
  private planted = 1;
  private hand: HandTarget | null = null;
  private want: Held | null = null; // a disc to reach for, in the world
  private reach: Held = this.held; // the last of those, in the frame
  private reachK = 0;
  private frameYaw = 0;
  private s!: Stance;

  reset(state: DiscState): void {
    this.go(state);
    this.thrownT = Infinity;
    this.body = { ...DISC_REST };
    this.want = null;
    this.reachK = 0;
  }
  private go(state: DiscState): void { this.state = state; this.t = 0; }

  windUp(): void { this.power = this.wind = this.lean = 0; this.back = this.held; this.blendSec = P.blendSec; this.go("wind"); }
  /** Changed their mind: back to carrying it. */
  lower(): void { this.power = 0; this.back = this.held; this.blendSec = P.blendSec; this.go("hold"); }
  pull(first = false): void { this.back = wound(this.wind, this.lean, this.line.pitch, first); this.thrownT = 0; this.go("throw"); }
  /** The disc flies to the hand by itself from wherever it is, or pops up in it. */
  take(from: Held, pop = false): void { this.back = from; this.popped = pop; this.skew = 0; this.thrownT = Infinity; this.go("take"); }
  /** The hand has just closed on a disc: brings it in over sec seconds. turn: how far round it had spun. */
  grab(from: Held, turn: number, sec: number): void {
    this.back = this.held = from;
    this.blendSec = sec;
    this.skew = Math.atan2(Math.sin(turn - from.hand), Math.cos(turn - from.hand));
    this.thrownT = Infinity;
    this.want = null;
    this.reachK = 0;
    this.go("hold");
  }
  /** Say every frame what to put the hand to, null for nothing. The arm eases there and back. */
  reachFor(disc: Held | null): void { this.want = disc; }

  get planting(): boolean { return this.state === "wind" || this.thrownT < P.freeSec; }
  get swinging(): boolean { return this.state === "wind" || this.thrownT < P.releaseSec + P.followSec + P.lowerSec; }

  /** Moves the arm and body on. Call with the avatar in place, then pose it with pose() and call place(). True when the disc leaves the hand: it is the caller's from then on. */
  step(dt: number, s: Stance): boolean {
    this.s = s;
    this.t += dt;
    this.thrownT += dt;
    const { first, speed } = s, { pitch: aim } = this.line, swinging = this.swinging;
    this.planted += ((this.planting || (s.grounded && speed < B.moveFrom) ? 1 : 0) - this.planted) * (1 - Math.exp(-P.ease * 1.4 * dt));
    this.frameYaw = swinging ? this.line.yaw : s.yaw;
    let want: DiscBody = { ...DISC_REST, nod: 0, grip: 1 }, rate: number = P.ease;
    this.hand = null;
    const rest = this.prone ?? carry(first, Math.sin(this.t * B.bobHz * Math.PI * 2) * P.bob * Math.min(1, 0.3 + speed / 3), s.pitch);
    if (this.state === "hold") {
      const h = this.blend(rest, this.blendSec);
      this.inHand(h);
      if (!first && !this.prone) want = bent(want, h.at.y, 1);
    } else if (this.state === "wind") {
      this.wind += (this.power - this.wind) * (1 - Math.exp(-P.windRate * dt));
      this.inHand(this.blend(wound(this.wind, this.lean, aim, first), P.blendSec * 0.9));
      want = windBody(this.wind, first);
    } else if (this.state === "throw") {
      this.inHand(pulled(Math.min(this.thrownT, P.releaseSec), this.back, this.lean, aim, first));
      want = throwBody(this.thrownT, first);
      rate = P.ease * 2.6;
    } else if (this.state === "take") {
      this.inHand(rest);
      if (this.t >= this.takeSec) this.lower();
    } else {
      want = swinging ? throwBody(this.thrownT, first) : { ...DISC_REST };
      rate = P.ease * 1.8;
      const f = followHand(this.thrownT - P.releaseSec, this.lean, aim, first);
      if (this.want) this.reach = this.local(this.want);
      this.reachK += ((this.want ? 1 : 0) - this.reachK) * (1 - Math.exp(-P.reachRate * dt));
      if (f.weight > this.reachK) { if (f.weight > 0.01) this.hand = this.sized(f); }
      else if (this.reachK > 0.01) {
        this.hand = this.sized(gripHand(this.reach, this.reachK));
        want = { ...want, grip: this.reachK * 0.3 }; // open until it is there
        if (!first && !this.prone) want = bent(want, this.reach.at.y, this.reachK);
      }
    }
    this.body = easeDisc(this.body, want, dt, rate);
    return this.state === "throw" && this.thrownT >= P.releaseSec;
  }
  /** The disc has gone. */
  gone(): void { this.go("away"); }

  pose = (p: AvatarPose): AvatarPose => discPose(p, this.body, this.planted);

  /** Puts the hand on the disc, after the body has been posed. An arm that cannot reach takes the disc with it. */
  place(): void {
    const h = this.hand, a = this.s.avatar;
    if (!h) return;
    const want = layHand(a, 1, h, this.frame);
    if (this.state === "none" || this.state === "away" || h.weight < 1) return;
    const wrist = a.rightHand.parent as TransformNode, got = wrist.getAbsolutePosition(), at = this.held.at;
    this.held.at = { x: at.x + got.x - want.x, y: at.y + got.y - want.y, z: at.z + got.z - want.z };
  }

  /** Draws a disc that is in the hand or on its way home. */
  draw(shown: GolfDisc, floorAt: (x: number, z: number) => number): void {
    const h = this.held, take = this.state === "take", k = Math.min(1, this.t / this.takeSec);
    let at = h.at, turn = h.hand + (this.state === "hold" ? this.skew * (1 - ease(0, this.blendSec, this.t)) : 0);
    if (take && !this.popped) { // home in an arc, spinning, and into the hand
      at = mixV(this.back.at, h.at, ease(0, 1, k));
      at.y += K.back.arc * 4 * k * (1 - k);
      turn -= K.back.spin * K.back.sec * (1 - k);
    }
    shown.show(at, h.up, turn, floorAt(at.x, at.z), take && this.popped ? ease(0, 0.8, k) : 1);
  }
  private get takeSec(): number { return this.popped ? K.fetchSec : K.back.sec; }

  /** Where the disc leaves the hand, for this line. */
  get release(): V3 { const o = this.s.first ? P.outFirst.at : P.out.at; return this.world({ x: o[0], y: o[1], z: o[2] }); }

  /** Eases from where the disc was when this state began. */
  private blend(to: Held, sec: number): Held {
    const k = ease(0, sec, this.t);
    if (k >= 1) return to;
    const from = this.local(this.back), turn = Math.atan2(Math.sin(to.hand - from.hand), Math.cos(to.hand - from.hand));
    return { at: mixV(from.at, to.at, k), hand: from.hand + turn * k, up: mixV(from.up, to.up, k) };
  }

  private inHand(h: Held): void {
    this.hand = this.sized(gripHand(h));
    this.held = { at: this.world(h.at), hand: h.hand + this.frameYaw, up: turnOut(this.frame, h.up) };
  }

  // ---- frames: x right of the line, y up from the feet, z along it. Spots are for a body of standard height. ----

  private get size(): number { return this.s.first ? 1 : this.s.avatar.restScale; }
  private sized(h: HandTarget): HandTarget { return { ...h, wrist: scaleV(h.wrist, this.size) }; }
  private get frame(): Feet { return feetAt(this.s.avatar.root.position, this.frameYaw); }
  private world(l: V3): V3 { return toWorld(this.frame, scaleV(l, this.size)); }
  /** A disc in the world, seen from the frame. */
  private local(h: Held): Held {
    const f = this.frame;
    return { at: scaleV(toLocal(f, h.at), 1 / this.size), hand: h.hand - this.frameYaw, up: toLocal({ ...f, x: 0, y: 0, z: 0 }, h.up) };
  }
}
