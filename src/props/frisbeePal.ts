import type { Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { V3 } from "../modes/snow";
import { Avatar } from "../player/avatar";
import { advancePhase, avatarPose, gaitStyle, strideLen, type GaitStyle } from "../player/avatarAnim";
import { randomLook } from "../player/character";
import type { DiscGround } from "../player/discControl";
import { DiscArm } from "../player/discArm";
import type { Spot } from "../sim/frisbeeCatch";

const C = CONFIG.frisbeeCatch;

/** One of the people throwing a frisbee about: runs, turns, and has a throwing arm like the player's. What to do is the game's to say (src/systems/frisbeeCatch.ts). */
export class FrisbeePal {
  readonly arm = new DiscArm();
  readonly avatar: Avatar;
  x: number;
  z: number;
  yaw: number;
  hop = 0; // how far off the ground they want to be
  private up = 0;
  private speed = 0;
  private step = 0; // the speed asked for this frame
  private turnTo: number;
  private phase = 0;
  private time: number;
  private readonly style: GaitStyle;

  constructor(scene: Scene, readonly name: string, readonly home: Spot, private readonly ground: DiscGround, rnd: () => number) {
    this.avatar = new Avatar(scene, { ...randomLook(rnd), cup: 0, bag: 0 }); // hands free
    this.x = home.x; this.z = home.z;
    this.yaw = this.turnTo = Math.atan2(C.mid.x - home.x, C.mid.z - home.z);
    this.time = rnd() * 60;
    this.style = gaitStyle(Math.floor(rnd() * 1000));
  }

  get floor(): number { return this.ground.floorAt(this.x, this.z); }
  /** The yaw to a point. */
  toward(p: Spot): number { return Math.atan2(p.x - this.x, p.z - this.z); }
  off(p: Spot): number { return Math.hypot(p.x - this.x, p.z - this.z); }
  face(yaw: number): void { this.turnTo = yaw; }

  /** Goes for a spot, looking where they run, and at `look` once nearly there. True on arrival. */
  go(to: Spot, pace: number, look: number, dt: number): boolean {
    const d = this.off(to), way = this.toward(to);
    this.turnTo = d > 0.7 ? way : look;
    if (d < 0.03 || dt <= 0) return true;
    const step = Math.min(d, Math.min(pace, d * 6 + 0.3) * dt); // slows into it
    this.step = step / dt;
    this.x += Math.sin(way) * step; this.z += Math.cos(way) * step;
    const out = this.ground.blocked({ x: this.x, y: this.floor + 0.5, z: this.z }, C.bodyR, false);
    if (out) { this.x += out.x * out.depth; this.z += out.z * out.depth; }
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
    this.up += (this.hop - this.up) * (1 - Math.exp(-14 * dt));
    this.hop = 0;
    const stride = strideLen(speed, this.style.stride), air = this.up > 0.04;
    this.phase = advancePhase(this.phase, speed, dt, stride);
    a.place(this.x, this.floor + this.up, this.z, this.yaw);
    const out = arm.step(dt, { avatar: a, yaw: this.yaw, pitch: 0, speed, grounded: !air, first: false });
    a.apply(arm.pose(avatarPose({ mode: "walk", speed, grounded: !air, vy: 0, slide: false, ride: null, phase: this.phase, time: this.time, climbT: 0, stride, scale, style: this.style, noStretch: true })), speed > 0.1 ? 0 : dt);
    arm.place();
    return out;
  }

  get spot(): V3 { return { x: this.x, y: this.floor, z: this.z }; }
  dispose(): void { this.avatar.dispose(); }
}
