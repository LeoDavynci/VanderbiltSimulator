// Pure: the games people play around the volleyball court. Throwing a football or a frisbee, and spikeball. No Babylon imports so Vitest can run it.
// Frame: x and z in meters around the middle of the game, height above the grass.
import { CONFIG } from "../core/config";
import { flight } from "../props/crowdScenes";

const G = CONFIG.lawnGames;
export type SideKind = "football" | "frisbee" | "spikeball";
export interface Lawnie { x: number; z: number; homeX: number; homeZ: number; yaw: number; speed: number; jump: number; act: "throw" | "bump" | "spike"; k: number }
export interface LawnBall { x: number; y: number; z: number; pitch: number }
export interface SideGame { readonly kind: SideKind; readonly people: Lawnie[]; readonly ball: LawnBall; step(dt: number): void }

const person = (x: number, z: number): Lawnie => ({ x, z, homeX: x, homeZ: z, yaw: Math.atan2(-x, -z), speed: 0, jump: 0, act: "throw", k: 0 });
const pulse = (t: number, sec: number): number => (t < 0 || t > sec ? 0 : Math.sin((Math.PI * t) / sec));

function runTo(p: Lawnie, x: number, z: number, speed: number, dt: number, faceX: number, faceZ: number): void {
  const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), step = Math.min(d, speed * dt);
  if (d > 0.02) { p.x += (dx / d) * step; p.z += (dz / d) * step; }
  p.speed = d > 0.05 && dt > 0 ? step / dt : 0;
  const face = p.speed > 1.5 ? Math.atan2(dx, dz) : Math.atan2(faceX - p.x, faceZ - p.z);
  p.yaw += Math.atan2(Math.sin(face - p.yaw), Math.cos(face - p.yaw)) * (1 - Math.exp(-G.turn * dt));
}

/** Two people with a football or three with a frisbee: hold it, throw it a little off someone, who runs to catch it. */
export class CatchGame implements SideGame {
  readonly people: Lawnie[];
  readonly ball: LawnBall = { x: 0, y: 1, z: 0, pitch: 0 };
  private from = 0;
  private to = 1;
  private t = 0;
  private hold = 1;
  private dur = 1;
  private a = { x: 0, z: 0 };
  private b = { x: 0, z: 0 };

  constructor(readonly kind: "football" | "frisbee", private rnd: () => number) {
    const C = G[kind];
    this.people = Array.from({ length: C.people }, (_, i) => { const q = (i / C.people) * Math.PI * 2; return person(Math.sin(q) * C.radius, Math.cos(q) * C.radius); });
    this.aim(0);
  }

  private aim(from: number): void {
    const C = G[this.kind], n = this.people.length;
    this.from = from;
    this.to = (from + 1 + Math.floor(this.rnd() * (n - 1))) % n;
    const p = this.people[this.to]!, q = this.rnd() * Math.PI * 2, r = this.rnd() * C.lead;
    this.b = { x: p.homeX + Math.sin(q) * r, z: p.homeZ + Math.cos(q) * r };
    this.t = 0;
    this.hold = C.holdSec[0] + this.rnd() * (C.holdSec[1] - C.holdSec[0]);
  }

  step(dt: number): void {
    const C = G[this.kind], thrower = this.people[this.from]!, was = this.t;
    this.t += dt;
    if (was < this.hold && this.t >= this.hold) { this.a = { x: thrower.x, z: thrower.z }; this.dur = Math.hypot(this.b.x - thrower.x, this.b.z - thrower.z) / C.speed; }
    const u = this.t < this.hold ? -1 : (this.t - this.hold) / this.dur, catcher = this.people[this.to]!;
    this.people.forEach((p, i) => {
      const going = i === this.to && this.t > this.hold - C.breakSec; // the catcher breaks as it is about to be thrown
      runTo(p, going ? this.b.x : p.homeX, going ? this.b.z : p.homeZ, going ? G.run : G.walk, dt, i === this.from ? catcher.x : thrower.x, i === this.from ? catcher.z : thrower.z);
      p.k = i === this.from ? pulse(this.t - this.hold + 0.2, 0.5) : i === this.to && u > 0 ? Math.min(1, Math.max(0, 1 - (1 - u) * this.dur / 0.3)) : 0;
    });
    if (u < 0) Object.assign(this.ball, { x: thrower.x + Math.sin(thrower.yaw) * 0.35, y: 1.05, z: thrower.z + Math.cos(thrower.yaw) * 0.35, pitch: 0 });
    else {
      const p = flight(this.a, this.b, Math.min(1, u), 1.35, C.peak);
      Object.assign(this.ball, p, { pitch: this.kind === "football" ? -Math.atan2(4 * C.peak * (1 - 2 * u), Math.hypot(this.b.x - this.a.x, this.b.z - this.a.z)) : 0 }); // nose up, then down
    }
    if (u >= 1) this.aim(this.to);
  }
}

interface Hop { ax: number; az: number; ah: number; bx: number; bz: number; bh: number; peak: number; sec: number; next: "net" | "reach" | "spike" | "lost"; who: number }

/** Two on two around a little net: smash it down onto the net, it pops up at the other pair, who pass once and smash it back. */
export class Spikeball implements SideGame {
  readonly kind = "spikeball" as const;
  readonly people: Lawnie[]; // 0 and 1 against 2 and 3
  readonly ball: LawnBall = { x: 0, y: 1, z: 0, pitch: 0 };
  private hop!: Hop;
  private t = 0;
  private rest = 0;
  private hitter = 0;
  private held = false; // someone has picked the lost ball up

  constructor(private rnd: () => number) {
    const R = G.spikeball.radius;
    this.people = [[0, R], [R, 0], [0, -R], [-R, 0]].map(([x, z]) => person(x!, z!));
    this.smash(0);
  }

  private start(h: Omit<Hop, "ax" | "az" | "ah">, ax: number, az: number, ah: number): void { this.hop = { ...h, ax, az, ah }; this.t = 0; }

  private smash(i: number): void {
    const p = this.people[i]!;
    this.hitter = i; p.act = "spike";
    this.start({ bx: 0, bz: 0, bh: G.spikeball.netH, peak: 0, sec: 0.28, next: "net", who: i }, p.x - Math.sign(p.x) * 0.3, p.z - Math.sign(p.z) * 0.3, 1.5);
  }

  private advance(): void {
    const h = this.hop, S = G.spikeball;
    if (h.next === "net") { // up off the net at one of the other pair
      const who = (h.who < 2 ? 2 : 0) + (this.rnd() < 0.5 ? 0 : 1), p = this.people[who]!, r = S.pop[0] + this.rnd() * (S.pop[1] - S.pop[0]);
      const q = Math.atan2(p.homeX, p.homeZ) + (this.rnd() - 0.5) * 1.1, lost = this.rnd() < S.missOdds;
      p.act = "bump";
      this.start({ bx: Math.sin(q) * r * (lost ? 1.5 : 1), bz: Math.cos(q) * r * (lost ? 1.5 : 1), bh: lost ? 0.1 : 0.8, peak: 1, sec: lost ? 0.95 : 0.8, next: lost ? "lost" : "reach", who }, h.bx, h.bz, h.bh);
    } else if (h.next === "reach") { // popped up to their partner
      const who = h.who ^ 1, p = this.people[who]!, l = Math.hypot(p.homeX, p.homeZ);
      this.start({ bx: (p.homeX / l) * 1.3, bz: (p.homeZ / l) * 1.3, bh: 1.5, peak: 1.4, sec: 1, next: "spike", who }, h.bx, h.bz, h.bh);
      p.act = "spike";
    } else if (h.next === "spike") this.smash(h.who);
    else { this.rest = S.restSec; this.held = false; } // nobody got it
  }

  step(dt: number): void {
    if (this.rest > 0) return this.fetch(dt);
    const h = this.hop, u = Math.min(1, (this.t += dt) / h.sec);
    this.people.forEach((p, i) => {
      const going = h.next !== "net" && i === h.who, pad = h.next === "spike" ? 0.35 : 0.2, l = Math.hypot(h.bx, h.bz) || 1;
      runTo(p, going ? h.bx + (h.bx / l) * pad : p.homeX, going ? h.bz + (h.bz / l) * pad : p.homeZ, going ? G.run : G.walk * 1.6, dt, this.ball.x, this.ball.z);
      p.k = going ? Math.max(0, 1 - (1 - u) * h.sec / 0.25) : i === this.hitter && h.next === "net" ? 1 - u : 0;
    });
    const pos = flight({ x: h.ax, z: h.az }, { x: h.bx, z: h.bz }, u, 0, h.peak);
    Object.assign(this.ball, { x: pos.x, y: h.ah + (h.bh - h.ah) * u + pos.y, z: pos.z });
    if (u >= 1) this.advance();
  }

  /** Whoever missed it picks it up, carries it back and starts the next point. */
  private fetch(dt: number): void {
    const who = this.hop.who, b = this.ball;
    this.people.forEach((p, i) => {
      const going = i === who && !this.held;
      runTo(p, going ? b.x : p.homeX, going ? b.z : p.homeZ, G.walk * 1.6, dt, b.x, b.z);
      p.k = 0;
    });
    const p = this.people[who]!, l = Math.hypot(p.homeX, p.homeZ);
    this.rest -= dt;
    if (!this.held) { this.held = Math.hypot(p.x - b.x, p.z - b.z) < 0.5; this.rest = Math.max(this.rest, dt); return; }
    const k = 1 - Math.exp(-10 * dt); // up into the hands, held toward the net
    b.x += (p.x - (p.homeX / l) * 0.3 - b.x) * k; b.z += (p.z - (p.homeZ / l) * 0.3 - b.z) * k; b.y += (1.2 - b.y) * k;
    if (Math.hypot(p.x - p.homeX, p.z - p.homeZ) > 0.1) this.rest = Math.max(this.rest, dt);
    if (this.rest <= 0) this.smash(who);
  }
}

export const makeSideGame = (kind: SideKind, rnd: () => number): SideGame => (kind === "spikeball" ? new Spikeball(rnd) : new CatchGame(kind, rnd));
