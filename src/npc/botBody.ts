// Pure: one fake player's body on the flat map. BotBrain picks the keys and the player's own movement rules turn them into motion.
// The relay does not know how high the ground is, so h is meters above it and each player's game puts the feet on the ground it draws.
import { CONFIG } from "../core/config";
import { smoothYaw } from "../player/avatarAnim";
import type { Emote } from "../player/emotes";
import { airStep, cutJump, fallStep } from "../player/jumpPhysics";
import { knockAt, launch, restFor } from "../player/knock";
import { groundStep, paceSpeed, type Vel } from "../player/locomotion";
import { jumpSpeed, moveDir } from "../player/math";
import { canStartSlide, slideStep } from "../player/slide";
import { BotBrain, type BotKeys, type BotSense, type Persona, type Plan } from "./botBrain";
import type { FlatMap, Wall } from "./flatMap";

const S = CONFIG.student, B = CONFIG.bot, M = CONFIG.moves, P = CONFIG.avatar.punch;
const FLAT = { x: 0, y: 1, z: 0 };

/** What the others see of it at one moment. */
export interface BotPose { x: number; z: number; h: number; yaw: number; speed: number; vy: number; grounded: boolean; slide: boolean; ride: 0 | 1 | 2; down: boolean; punch: boolean; emote?: Emote }
/** Who a punch is for, and how. */
export interface Swing { atMate: boolean; yaw: number; move: number }

export class BotBody {
  readonly brain: BotBrain;
  trapped = 0; // seconds of holding W without getting anywhere
  private h = 0;
  private v: Vel = { x: 0, z: 0 };
  private vy = 0;
  private speed = 0;
  private grounded = true;
  private jumpHeld = false;
  private jumpT = 0;
  private ride: 0 | 1 | 2 = 0;
  private rideV = 0;
  private slideT = 0;
  private slideCool = 0;
  private punchT = 0;
  private punchMove = 0;
  private ko = -1; // seconds into being knocked down, -1 on its feet
  private koMove = 0;
  private emote: Emote | undefined;
  private anchor: { x: number; z: number };
  private feelIn = 0; // seconds until it next looks for a wall ahead
  private wall: Wall | null = null;

  constructor(private map: FlatMap, public x: number, public z: number, private face: number, private rnd: () => number, persona: Persona, plan: Plan, seeks = true) {
    this.anchor = { x, z };
    this.brain = new BotBrain(face, rnd, persona, plan, seeks);
  }

  get down(): boolean { return this.ko >= 0; }

  get pose(): BotPose {
    return { x: this.x, z: this.z, h: this.h, yaw: this.face, speed: this.speed, vy: this.vy, grounded: this.grounded, slide: this.slideT > 0, ride: this.ride,
      down: this.down, punch: this.punchT > 0, ...(this.emote ? { emote: this.emote } : {}) };
  }

  /** Back to where the others see it now: what it was going to do next has not happened yet. */
  rewind(p: BotPose): void {
    this.x = p.x; this.z = p.z; this.h = p.h; this.face = p.yaw; this.speed = p.speed; this.vy = p.vy; this.grounded = p.grounded;
    this.v = { x: Math.sin(p.yaw) * p.speed, z: Math.cos(p.yaw) * p.speed };
    this.ride = p.ride; this.rideV = p.ride ? p.speed : 0;
    this.slideT = this.punchT = 0;
    this.ko = -1;
  }

  /** A punch or a bumper from someone facing yaw floors it. */
  hit(yaw: number, move: number, byBot: boolean): void {
    this.ko = 0; this.koMove = move; this.v = launch(move, yaw);
    this.face = yaw + Math.PI;
    this.punchT = this.slideT = this.vy = this.rideV = this.ride = 0;
    this.emote = undefined;
    this.brain.hurt(byBot);
  }

  /** A squirrel got its ankle: a hop, no knockdown. */
  startle(): void {
    if (!this.grounded) return;
    this.vy = jumpSpeed(S.jumpHeight / 2, S.gravity);
    this.grounded = false;
    this.brain.hurt();
  }

  /** One physics step. Returns a punch at the moment it would land. */
  step(dt: number, sense: Pick<BotSense, "player" | "mate" | "busy" | "carrying" | "tag">): Swing | null {
    const x0 = this.x, z0 = this.z;
    this.slideCool -= dt;
    if ((this.feelIn -= dt) <= 0) { this.feelIn = B.feelSecs; this.wall = Math.hypot(this.v.x, this.v.z) < 1 ? null : this.map.wall(this.x, this.z, Math.atan2(this.v.x, this.v.z), B.feelM); }
    const w = this.wall;
    const keys = this.brain.step(dt, { ...sense, ...(w ? { wall: { d: (this.x - w.x) * w.nx + (this.z - w.z) * w.nz - S.radius, nx: w.nx, nz: w.nz } } : {}), x: this.x, z: this.z, speed: this.speed, grounded: this.grounded });
    let swing: Swing | null = null;
    if (this.down) this.knocked(dt);
    else { this.drive(dt, keys); swing = this.punch(dt, keys, sense); }
    this.speed = this.ride ? this.rideV : Math.hypot(this.x - x0, this.z - z0) / dt;
    if (keys.forward <= 0 || this.down || Math.hypot(this.x - this.anchor.x, this.z - this.anchor.z) > 0.5) { this.anchor = { x: this.x, z: this.z }; this.trapped = 0; } else this.trapped += dt;
    return swing;
  }

  private go(dx: number, dz: number): void { const p = this.map.move(this.x, this.z, dx, dz); this.x = p.x; this.z = p.z; }

  private knocked(dt: number): void {
    const rest = restFor(0.5), flying = knockAt(this.koMove, this.ko, rest).q < 1, now = knockAt(this.koMove, (this.ko += dt), rest);
    if (flying) this.go(this.v.x * dt, this.v.z * dt);
    this.h = now.y;
    this.grounded = !flying;
    if (now.done) { this.ko = -1; this.h = 0; this.v = { x: 0, z: 0 }; }
  }

  private drive(dt: number, keys: BotKeys): void {
    if (keys.ride !== this.ride && this.grounded) { // out of the pocket and back, like a player's hotbar
      this.ride = keys.ride;
      this.rideV = this.ride ? Math.hypot(this.v.x, this.v.z) : 0;
      this.slideT = 0;
    }
    const R = this.ride ? (this.ride === 2 ? CONFIG.bike : CONFIG.scooter) : null, dir = moveDir(keys.yaw, keys.forward, keys.strafe);
    if (R) { // a ride goes where its front points, and that only comes round so fast
      const turn = Math.atan2(Math.sin(keys.yaw - this.face), Math.cos(keys.yaw - this.face));
      this.face += Math.max(-R.turnRate * dt, Math.min(R.turnRate * dt, turn));
      this.rideV = keys.forward > 0 ? Math.min(R.maxSpeed, this.rideV + R.accel * dt) : Math.max(0, this.rideV - R.brake * 0.4 * dt);
      this.v = { x: Math.sin(this.face) * this.rideV, z: Math.cos(this.face) * this.rideV };
    } else {
      const hs = Math.hypot(this.v.x, this.v.z);
      if (keys.slide && canStartSlide(this.grounded, this.slideT, this.slideCool, hs)) {
        const k = Math.min(M.slideMaxSpeed, hs + M.slideBoost) / hs;
        this.v = { x: this.v.x * k, z: this.v.z * k };
        this.slideT = M.slideSec;
      }
      if (this.slideT > 0) {
        const s = slideStep(this.v, dir, FLAT, this.slideT, dt);
        this.v = { x: s.vx, z: s.vz };
        this.slideT = s.slideT;
        if (!s.active) this.slideCool = M.slideCooldownSec;
      } else this.v = (this.grounded ? groundStep : airStep)(this.v, dir, paceSpeed(keys.sprint), dt);
    }
    if (keys.jump && !this.jumpHeld && this.grounded) {
      this.vy = jumpSpeed(R ? R.hopHeight : S.jumpHeight, S.gravity);
      this.grounded = false;
      this.jumpT = 0;
      if (this.slideT > 0) { this.slideT = 0; this.slideCool = M.slideCooldownSec; } // slide hop
    }
    this.jumpHeld = keys.jump;
    this.jumpT += dt;
    if (!this.grounded) {
      this.vy = fallStep(cutJump(this.vy, keys.jump, this.jumpT).vy, dt, true);
      this.h += this.vy * dt;
      if (this.h <= 0) { this.h = this.vy = 0; this.grounded = true; }
    }

    const x0 = this.x, z0 = this.z, want = Math.hypot(this.v.x, this.v.z) * dt;
    if (want > 1e-4) {
      this.go(this.v.x * dt, this.v.z * dt);
      if (Math.hypot(this.x - x0, this.z - z0) < want * 0.5) { // ran into something: only what slides along it is left
        this.rideV = 0;
        this.v = { x: (this.x - x0) / dt, z: (this.z - z0) / dt };
      }
    }
    if (!R && this.punchT === 0 && Math.hypot(this.v.x, this.v.z) > CONFIG.avatar.turnMinSpeed) this.face = smoothYaw(this.face, Math.atan2(this.v.x, this.v.z), dt);
    this.emote = !R && this.grounded && want < 1e-3 ? keys.emote : undefined;
    if (this.emote) this.face = smoothYaw(this.face, keys.yaw, dt);
  }

  private punch(dt: number, keys: BotKeys, sense: Pick<BotSense, "player" | "mate">): Swing | null {
    if (keys.punch && this.punchT === 0 && !this.ride) { this.punchT = P.sec; this.punchMove = Math.floor(this.rnd() * P.moves.length); }
    if (this.punchT === 0) return null;
    const t = keys.atMate && sense.mate ? sense.mate : sense.player, yaw = Math.atan2(t.x - this.x, t.z - this.z);
    const before = this.punchT, hitAt = P.sec * (1 - P.windup - P.strike);
    this.punchT = Math.max(0, this.punchT - dt);
    if (before > hitAt) this.face = yaw;
    return before > hitAt && this.punchT <= hitAt ? { atMate: keys.atMate, yaw, move: this.punchMove } : null;
  }
}
