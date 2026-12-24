// Pure: the games people play around the volleyball court. Throwing a football or a frisbee. No Babylon imports so Vitest can run it.
// Frame: x and z in meters around the middle of the game, height above the grass.
import { CONFIG } from "../core/config";
import { flight } from "../props/crowdScenes";

const G = CONFIG.lawnGames;
export type SideKind = "football" | "frisbee";
export interface Lawnie { x: number; z: number; homeX: number; homeZ: number; yaw: number; speed: number; jump: number; act: "throw"; k: number }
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

export const makeSideGame = (kind: SideKind, rnd: () => number): SideGame => new CatchGame(kind, rnd);
