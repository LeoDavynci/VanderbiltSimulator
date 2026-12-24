import type { Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { V3 } from "../modes/snow";
import { Avatar } from "../player/avatar";
import { advancePhase, avatarPose, blendPose, gaitStyle, strideLen, type AvatarPose, type GaitStyle } from "../player/avatarAnim";
import { ease } from "../player/ballPose";
import { randomLook } from "../player/character";
import type { DiscGround } from "../player/discControl";
import { DiscArm } from "../player/discArm";
import { bent, DISC_REST } from "../player/discPose";
import type { Spot } from "../sim/frisbeeCatch";

const C = CONFIG.frisbeeCatch, D = C.dive, HIP = CONFIG.riderBody.hipY;
/** Flat out: arms ahead, legs trailing, head up. */
const FLAT: Partial<AvatarPose> = { legL: -0.12, legR: 0.1, kneeL: 0.4, kneeR: 0.15, footL: -1, footR: -1, armL: 2.9, armR: 2.9, elbowL: 0.15, elbowR: 0.15, lean: 0, twist: 0, nod: -0.8, drop: 0, hipX: 0, shiftZ: 0 };
/** A dive under way. hip: their height, vy: how fast that changes, down: seconds on the belly, 0 in the air. */
interface Dive { way: number; pace: number; sec: number; t: number; hip: number; vy: number; down: number }

/** One of the people throwing a frisbee about: runs, turns, and has a throwing arm like the player's. What to do is the game's to say (src/systems/frisbeeCatch.ts). */
export class FrisbeePal {
  readonly arm = new DiscArm();
  readonly avatar: Avatar;
  x: number;
  z: number;
  yaw: number;
  hop = 0; // how far off the ground they want to be
  private up = 0;
  private fall: Dive | null = null;
  private speed = 0;
  private step = 0; // the speed asked for this frame
  private turnTo: number;
  private phase = 0;
  private time: number;
  private readonly style: GaitStyle;

  constructor(scene: Scene, readonly name: string, readonly home: Spot, mid: Spot, private readonly ground: DiscGround, rnd: () => number) {
    this.avatar = new Avatar(scene, { ...randomLook(rnd), cup: 0, bag: 0 }); // hands free
    this.x = home.x; this.z = home.z;
    this.yaw = this.turnTo = Math.atan2(mid.x - home.x, mid.z - home.z);
    this.time = rnd() * 60;
    this.style = gaitStyle(Math.floor(rnd() * 1000));
  }

  get floor(): number { return this.ground.floorAt(this.x, this.z); }
  /** The yaw to a point. */
  toward(p: Spot): number { return Math.atan2(p.x - this.x, p.z - this.z); }
  off(p: Spot): number { return Math.hypot(p.x - this.x, p.z - this.z); }
  face(yaw: number): void { this.turnTo = yaw; }
  /** Off their feet, from the dive until they are up again. */
  get down(): boolean { return !!this.fall; }
  /** Where the hands of someone in the air are, null for anyone else. */
  get hands(): V3 | null {
    const f = this.fall;
    return f && !f.down ? { x: this.x + Math.sin(f.way) * D.arm, y: this.floor + f.hip, z: this.z + Math.cos(f.way) * D.arm } : null;
  }

  /** Headlong for a point, `high` off the grass there, to have the hands at it in sec seconds. */
  dive(to: Spot, high: number, sec: number): void {
    const hip = HIP * this.avatar.restScale, end = Math.min(D.hipMax, Math.max(D.hipMin, high));
    this.fall = { way: this.toward(to), pace: Math.min(D.mps, Math.max(0, this.off(to) - D.arm) / sec), sec, t: 0, hip, vy: (end - hip) / sec + D.gravity * sec / 2, down: 0 };
  }

  /** Moves a dive on. How much of the way over they are, 0 to 1. */
  private falling(dt: number, scale: number): number {
    const f = this.fall!, arm = this.arm;
    f.t += dt;
    if (!f.down) {
      f.hip += f.vy * dt - D.gravity * dt * dt / 2; f.vy -= D.gravity * dt;
      if (f.hip <= D.lieH && f.vy < 0) { f.hip = D.lieH; f.down = 1e-3; }
    } else { f.down += dt; f.pace *= Math.exp(-D.slide * dt); }
    this.x += Math.sin(f.way) * f.pace * dt; this.z += Math.cos(f.way) * f.pace * dt;
    this.clear();
    this.turnTo = f.way;
    const over = f.down ? 1 - ease(D.lieSec, D.lieSec + D.riseSec, f.down) : ease(0, f.sec * 0.9, f.t);
    const flat = f.down < D.lieSec, mix = (from: number, to: number): number => from + (to - from) * over;
    arm.prone = { at: { x: 0.12, y: flat ? HIP - 0.08 : mix(0.5, HIP - 0.08), z: flat ? D.arm : mix(0.6, D.arm) }, hand: Math.PI, up: { x: 0, y: 1, z: 0 } };
    if (!flat) arm.body = bent(DISC_REST, 0, 1); // up onto the feet by way of a crouch
    this.up = (f.hip - HIP * scale) * (f.down ? over * over : 1); // the hips first, so the feet come under them and not under the grass
    if (over === 0 && f.down) {
      this.fall = arm.prone = null;
      if (arm.state === "hold") arm.lower();
    }
    return over;
  }

  /** Out of whatever they walked into. */
  private clear(): void {
    const out = this.ground.blocked({ x: this.x, y: this.floor + 0.5, z: this.z }, C.bodyR, false);
    if (out) { this.x += out.x * out.depth; this.z += out.z * out.depth; }
  }

  /** Goes for a spot, looking where they run, and at `look` once nearly there. True on arrival. */
  go(to: Spot, pace: number, look: number, dt: number): boolean {
    if (this.fall) return false;
    const d = this.off(to), way = this.toward(to);
    this.turnTo = d > 0.7 ? way : look;
    if (d < 0.03 || dt <= 0) return true;
    const step = Math.min(d, Math.min(pace, d * 6 + 0.3) * dt); // slows into it
    this.step = step / dt;
    this.x += Math.sin(way) * step; this.z += Math.cos(way) * step;
    this.clear();
    return d < 0.35;
  }

  /** Moves the body on and poses it. True when a throw leaves the hand. */
  update(dt: number): boolean {
    const a = this.avatar, arm = this.arm, scale = a.restScale;
    this.time += dt;
    this.speed += (this.step - this.speed) * (1 - Math.exp(-12 * dt));
    this.step = 0;
    const speed = this.speed < 0.05 ? 0 : this.speed, turn = (arm.swinging ? arm.line.yaw + arm.body.face : this.turnTo) - this.yaw;
    this.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-C.turn * dt));
    const over = this.fall ? this.falling(dt, scale) : 0;
    if (!this.fall) this.up += (this.hop - this.up) * (1 - Math.exp(-14 * dt));
    this.hop = 0;
    const stride = strideLen(speed, this.style.stride), air = this.up > 0.04 || (this.fall !== null && this.fall.down < D.lieSec);
    this.phase = advancePhase(this.phase, speed, dt, stride);
    a.place(this.x, this.floor + this.up, this.z, this.yaw);
    const out = arm.step(dt, { avatar: a, yaw: this.yaw, pitch: 0, speed, grounded: !air, first: false });
    let pose = arm.pose(avatarPose({ mode: "walk", speed, grounded: !air || over > 0, vy: 0, slide: false, ride: null, phase: this.phase, time: this.time, climbT: 0, stride, scale, style: this.style, noStretch: true }));
    if (over > 0) {
      const at = (m: number): number => this.ground.floorAt(this.x + Math.sin(this.yaw) * m, this.z + Math.cos(this.yaw) * m);
      pose = blendPose(pose, { ...pose, ...FLAT, pitch: D.pitch + Math.atan2(at(-0.8) - at(0.8), 1.6) }, over); // along the slope they lie on
    }
    a.apply(pose, speed > 0.1 || over > 0 ? 0 : dt);
    arm.place();
    return out;
  }

  get spot(): V3 { return { x: this.x, y: this.floor, z: this.z }; }
  dispose(): void { this.avatar.dispose(); }
}
