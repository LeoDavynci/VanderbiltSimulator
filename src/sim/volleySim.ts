// Pure: a grass volleyball match, 3 on 3, that a person can play in. No Babylon imports so Vitest can run it.
// Court frame, meters: u runs along the net, v across it (the net is v = 0, side 0 is v < 0, side 1 is v > 0), h is height above the grass.
import { CONFIG } from "../core/config";

const V = CONFIG.lawnGames.volley, HALF = V.length / 2, EDGE = V.width / 2;
const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export type Side = 0 | 1;
export type Touch = "bump" | "set" | "spike" | "serve";
export type Phase = "serve" | "rally" | "dead";
/** Which way the player is looking: a direction on the court, and how far down (radians). */
export interface Aim { du: number; dv: number; down: number }
export interface VolleyPlayer {
  readonly side: Side; readonly slot: number;
  u: number; v: number; jump: number; vj: number; // jump: feet above the grass
  speed: number; yaw: number; // yaw in the court frame, 0 toward +v, positive toward +u
  human: boolean;
  touch: Touch; touchT: number; // the last touch and the seconds since, for the animation
}
export type VolleyEvent =
  | { kind: "touch"; touch: Touch; who: number }
  | { kind: "call"; who: number } // the ball is meant for the human
  | { kind: "point"; side: Side; why: "in" | "out" | "net" }
  | { kind: "win"; side: Side; score: readonly [number, number] };

interface Ball { u: number; v: number; h: number; vu: number; vv: number; vh: number }
/** Who goes for the ball, where and when they meet it, and which of their team's three touches it is. */
interface Plan { who: number; u: number; v: number; at: number; touch: 1 | 2 | 3; spike: boolean }

/** -1 for the side at v < 0, +1 for the other. */
export const sideSign = (s: Side): -1 | 1 => (s ? 1 : -1);
export const inCourt = (u: number, v: number): boolean => Math.abs(u) <= EDGE + V.ballR && Math.abs(v) <= HALF + V.ballR;

/** Seconds until a ball at height h rising at vh comes down to height to. null if it never gets that high. */
export function fallTime(h: number, vh: number, to: number): number | null {
  const d = vh * vh + 2 * V.gravity * (h - to);
  return d < 0 ? null : (vh + Math.sqrt(d)) / V.gravity;
}

/** Velocity that lobs a ball from b to (u, v, h), peaking at apex. */
export function lob(b: Readonly<Ball>, u: number, v: number, h: number, apex: number): Ball {
  const top = Math.max(apex, b.h + 0.2, h + 0.2), vh = Math.sqrt(2 * V.gravity * (top - b.h)), t = fallTime(b.h, vh, h)!;
  return { u: b.u, v: b.v, h: b.h, vu: (u - b.u) / t, vv: (v - b.v) / t, vh };
}

/** Velocity that drives a ball at the grass at (u, v): as fast as asked, or as slow as it takes to clear the net. */
export function drive(b: Readonly<Ball>, u: number, v: number, speed: number): Ball {
  let out: Ball = { ...b };
  for (let t = Math.max(0.2, Math.hypot(u - b.u, v - b.v) / speed); t < 2; t += 0.03) {
    out = { ...b, vu: (u - b.u) / t, vv: (v - b.v) / t, vh: (V.ballR - b.h + 0.5 * V.gravity * t * t) / t };
    const cross = -b.v / out.vv;
    if (!(cross > 0) || b.h + out.vh * cross - 0.5 * V.gravity * cross * cross > V.netH + V.netClear) break;
  }
  return out;
}

/** Where a human attack goes: along the way they look, deeper the higher they look, pulled inside the lines when it is close. */
export function aimSpot(b: { u: number; v: number }, aim: Aim, side: Side): { u: number; v: number } {
  const over = -sideSign(side), ahead = aim.dv * over, depth = lerp(V.aim.deep, V.aim.short, clamp((aim.down - V.aim.level) / V.aim.range, 0, 1));
  const v = over * depth, u = b.u + (ahead > 0.25 ? (aim.du / ahead) * Math.abs(v - b.v) : 0); // looking away from the net: straight over
  return { u: Math.abs(u) > EDGE && Math.abs(u) < EDGE + V.aim.assist ? Math.sign(u) * (EDGE - 0.35) : u, v };
}

const HOME: readonly (readonly [number, number])[] = [[-2.2, 5.2], [0, 2.4], [2.2, 5.2]]; // left back, front, right back

export class VolleySim {
  readonly players: VolleyPlayer[];
  readonly ball: Ball = { u: 0, v: 0, h: 1, vu: 0, vv: 0, vh: 0 };
  readonly score: [number, number] = [0, 0];
  phase: Phase = "serve";
  serving: Side = 0;
  /** Touches in this rally, for tests and the crowd. */
  rally = 0;
  private turn: [number, number] = [0, 0]; // whose serve it is on each side
  private t = 0; // seconds in this phase
  private time = 0;
  private touches = 0;
  private touchSide: Side = 0;
  private last = -1; // who touched it last
  private want = -1; // who it was played to
  private plan: Plan | null = null;
  private readyAt = 0; // people take a moment to read a hit
  private swing: { left: number; aim: Aim; over: boolean } | null = null;
  private over: Side | null = null; // who won, until the next match starts
  private events: VolleyEvent[] = [];

  constructor(private rnd: () => number) {
    this.players = ([0, 1] as const).flatMap((side) => HOME.map(([u, v], slot): VolleyPlayer => ({
      side, slot, u, v: v * sideSign(side), jump: 0, vj: 0, speed: 0, yaw: side ? Math.PI : 0, human: false, touch: "bump", touchT: Infinity })));
  }

  /** Events since the last call. */
  drain(): VolleyEvent[] { const e = this.events; this.events = []; return e; }

  get server(): number { return this.serving * 3 + this.turn[this.serving]; }
  get human(): number { return this.players.findIndex((p) => p.human); }
  /** The human serves next and holds the ball. */
  get humanServes(): boolean { return this.phase === "serve" && !!this.players[this.server]?.human; }
  /** The ball is the human's to play. */
  get yours(): boolean { return this.phase === "rally" && !!this.plan && !!this.players[this.plan.who]?.human; }
  /** Which of the team's touches the human's would be, 1 to 3. */
  get touchNo(): number { const h = this.human; return h < 0 ? 0 : this.countFor(this.players[h]!.side) + 1; }
  /** For whoever is going for the ball: seconds until they meet it, and how. */
  contact(i: number): { left: number; touch: Touch } | null { const q = this.plan; return q?.who === i ? { left: q.at - this.time, touch: q.spike ? "spike" : q.touch === 1 ? "bump" : "set" } : null; }

  /** Where the ball in the air will land, and whether that is in. */
  landing(): { u: number; v: number; in: boolean; t: number } | null {
    if (this.phase !== "rally") return null;
    const b = this.ball, t = fallTime(b.h, b.vh, V.ballR);
    if (t === null) return null;
    const u = b.u + b.vu * t, v = b.v + b.vv * t;
    return { u, v, in: inCourt(u, v), t };
  }

  /** A person takes the place of the closest player on the side they are standing on. The match starts over, with their serve. */
  join(u: number, v: number): number {
    const side: Side = v > 0 ? 1 : 0;
    let best = side * 3, d = Infinity;
    for (let i = side * 3; i < side * 3 + 3; i++) { const p = this.players[i]!, q = Math.hypot(p.u - u, p.v - v); if (q < d) { d = q; best = i; } }
    const p = this.players[best]!;
    p.human = true; p.u = u; p.v = v; p.jump = 0;
    this.score[0] = this.score[1] = 0;
    this.serving = side;
    this.turn[side] = p.slot;
    this.over = null;
    this.startServe();
    return best;
  }

  leave(): void {
    for (const p of this.players) p.human = false;
    this.swing = null;
  }

  /** Where the human really is. */
  setHuman(u: number, v: number, jump: number): void {
    const p = this.players[this.human];
    if (p) { p.u = u; p.v = v; p.jump = Math.max(0, jump); }
  }

  /** The human swings. The ball only has to come within reach during the next moment. over: send it across whatever touch it is. */
  hit(aim: Aim, over = false): void { this.swing = { left: V.swingSec, aim, over }; }

  /** The human serves. power 0..1 is how far. */
  serve(power: number, aim: Aim): void { if (this.humanServes) this.doServe(power, aim); }

  step(dt: number): void {
    for (let left = Math.min(dt, 0.25); left > 1e-6;) { const h = Math.min(left, 1 / 60); this.tick(h); left -= h; }
  }

  private tick(dt: number): void {
    this.time += dt; this.t += dt;
    for (const p of this.players) p.touchT += dt;
    if (this.swing && (this.swing.left -= dt) <= 0) this.swing = null;
    if (this.phase === "serve") this.tickServe();
    else {
      this.fly(dt);
      if (this.phase === "rally") { this.tryHuman(); this.tryPlan(); }
      else if (this.t >= (this.over === null ? V.deadSec : V.winSec)) {
        if (this.over !== null) { this.score[0] = this.score[1] = 0; this.over = null; }
        this.startServe();
      }
    }
    this.players.forEach((p, i) => { if (!p.human) this.move(p, i, dt); });
  }

  private startServe(): void {
    this.phase = "serve"; this.t = 0; this.touches = 0; this.last = this.want = -1; this.plan = null; this.rally = 0; this.swing = null;
    this.touchSide = this.serving;
    this.carry();
  }

  /** The ball sits in the server's hand. */
  private carry(): void {
    const s = this.players[this.server]!;
    Object.assign(this.ball, { u: s.u + 0.3, v: s.v - sideSign(s.side) * 0.25, h: s.jump + 1.15, vu: 0, vv: 0, vh: 0 });
  }

  private tickServe(): void {
    this.carry();
    const s = this.players[this.server]!, straight: Aim = { du: 0, dv: -sideSign(s.side), down: 0 };
    if (s.human) { if (this.t > V.serve.waitSec) this.doServe(0.5, straight); return; } // no stalling
    if (this.t < V.serve.npcSec || Math.abs(s.v) < HALF - 0.1) return;
    const r = this.rnd(), power = r < V.serve.error ? 1 : lerp(0.34, 0.64, this.rnd());
    this.doServe(power, { ...straight, du: (this.rnd() - 0.5) * 0.35 });
  }

  /** The ball as a serve of this power would send it off. */
  private served(power: number, aim: Aim): Ball {
    const s = this.players[this.server]!, over = -sideSign(s.side), dv = aim.dv * over > 0.25 ? aim.dv : over, len = Math.hypot(aim.du, dv);
    const b = { ...this.ball, h: s.jump + V.serve.handH }, dist = lerp(V.serve.short, V.serve.long, clamp(power, 0, 1));
    return lob(b, b.u + (aim.du / len) * dist, b.v + (dv / len) * dist, V.ballR, V.serve.apex);
  }

  /** The powers that clear the net and land in, for the serve meter. null when none do, facing this way. */
  serveZone(aim: Aim): { from: number; to: number } | null {
    let from = -1, to = -1;
    for (let i = 0; i <= V.serve.zoneSteps; i++) {
      const p = i / V.serve.zoneSteps, b = this.served(p, aim), t = fallTime(b.h, b.vh, V.ballR)!, cross = -b.v / b.vv, u = b.u + b.vu * t, v = b.v + b.vv * t;
      if (!(cross > 0 && cross < t) || Math.abs(u) > EDGE || Math.abs(v) > HALF || b.h + b.vh * cross - 0.5 * V.gravity * cross * cross < V.netH + V.serve.clear) continue;
      if (from < 0) from = p;
      to = p;
    }
    return from < 0 ? null : { from, to };
  }

  private doServe(power: number, aim: Aim): void {
    Object.assign(this.ball, this.served(power, aim));
    this.phase = "rally"; this.t = 0;
    this.touched(this.server, "serve", -1);
  }

  private fly(dt: number): void {
    const b = this.ball, v0 = b.v;
    b.vh -= V.gravity * dt;
    b.u += b.vu * dt; b.v += b.vv * dt; b.h += b.vh * dt;
    if (v0 * b.v < 0 || (v0 !== 0 && b.v === 0)) { // crossing the net
      if (b.h < V.netH + V.ballR * 0.5 && Math.abs(b.u) < EDGE + 0.5) {
        b.v = Math.sign(v0) * V.ballR; b.vv *= -0.12; b.vu *= 0.3; b.vh = Math.min(b.vh, 0);
        this.plan = null;
      }
    }
    if (b.h > V.ballR) return;
    b.h = V.ballR;
    if (this.phase === "rally") this.landed();
    b.vh = Math.abs(b.vh) > 0.8 ? -b.vh * V.bounce : 0;
    b.vu *= 0.6; b.vv *= 0.6;
  }

  private landed(): void {
    const b = this.ball, inside = inCourt(b.u, b.v), at: Side = b.v > 0 ? 1 : 0, other = (s: Side): Side => (s ? 0 : 1);
    const winner = inside ? other(at) : other(this.touchSide);
    this.score[winner]++;
    if (winner !== this.serving) { this.serving = winner; this.turn[winner] = (this.turn[winner] + 1) % 3; }
    this.phase = "dead"; this.t = 0; this.plan = null; this.swing = null;
    this.events.push({ kind: "point", side: winner, why: !inside ? "out" : at === this.touchSide ? "net" : "in" });
    const a = this.score[winner], c = this.score[other(winner)];
    if ((a >= V.points && a - c >= 2) || a >= V.cap) { this.over = winner; this.events.push({ kind: "win", side: winner, score: [this.score[0], this.score[1]] }); }
  }

  private countFor(side: Side): number { return this.touchSide === side ? this.touches : 0; }

  /** Book a touch by player i, now that the ball has its new velocity, and work out who goes for it next. want: who it was played to. */
  private touched(i: number, touch: Touch, want: number): void {
    const p = this.players[i]!;
    this.touches = touch === "serve" ? 3 : this.countFor(p.side) + 1; // nobody plays their own serve
    this.touchSide = p.side; this.last = i; this.want = want; this.rally++;
    p.touch = touch; p.touchT = 0;
    this.swing = null;
    this.readyAt = this.time + lerp(V.react[0], V.react[1], this.rnd());
    this.plan = this.nextPlan();
    this.events.push({ kind: "touch", touch, who: i });
    if (this.plan && this.players[this.plan.who]!.human) this.events.push({ kind: "call", who: this.plan.who });
  }

  /** The closest teammate to where the ball comes down goes for it, unless it is theirs to leave. */
  private nextPlan(): Plan | null {
    const land = this.landing();
    if (!land) return null;
    const b = this.ball, side: Side = land.v > 0 ? 1 : 0, n = this.countFor(side) + 1;
    if (n > 3) return null;
    if (side !== this.touchSide && !land.in && Math.hypot(Math.max(0, Math.abs(land.u) - EDGE), Math.max(0, Math.abs(land.v) - HALF)) > 0.4 && this.rnd() < V.letGo) return null;
    const near = Math.abs(land.v) < V.spikeFrom, high = fallTime(b.h, b.vh, V.reach.spike);
    const spike = n === 3 && near && high !== null && b.h + b.vh * b.vh / (2 * V.gravity) > V.reach.spike + 0.2;
    const t = spike ? high : fallTime(b.h, b.vh, n === 1 ? V.reach.bump : V.reach.set) ?? fallTime(b.h, b.vh, V.reach.bump);
    if (t === null) return null;
    const u = b.u + b.vu * t, v = b.v + b.vv * t;
    let who = -1, best = Infinity;
    for (let i = side * 3; i < side * 3 + 3; i++) {
      if (i === this.last) continue;
      const p = this.players[i]!, d = Math.hypot(p.u - u, p.v - v) - (i === this.want ? V.wantBias : 0) - (p.human ? V.humanBias : 0);
      if (d < best) { best = d; who = i; }
    }
    return { who, u, v, at: this.time + t, touch: n as 1 | 2 | 3, spike };
  }

  /** The human could touch the ball this moment. */
  get inReach(): boolean {
    const i = this.human, p = this.players[i], b = this.ball;
    if (this.phase !== "rally" || !p || i === this.last || this.countFor(p.side) >= 3 || b.v * sideSign(p.side) < -0.35) return false;
    return Math.hypot(b.u - p.u, b.v - p.v) <= V.reach.human && b.h >= p.jump && b.h <= p.jump + V.reach.up;
  }

  private tryHuman(): void {
    const s = this.swing, i = this.human, p = this.players[i], b = this.ball;
    if (!s || !p || !this.inReach) return;
    const n = this.countFor(p.side) + 1;
    if (p.jump > V.spikeJump && b.h > V.netH - 0.1) return this.attack(i, aimSpot(b, s.aim, p.side), true);
    if (n === 3 || s.over) { const at = aimSpot(b, s.aim, p.side); return this.send(i, at.u, at.v, V.ballR, V.apex.over, "set", -1); }
    n === 1 ? this.pass(i) : this.setUp(i);
  }

  private tryPlan(): void {
    const q = this.plan;
    if (!q || this.time < q.at) return;
    const p = this.players[q.who]!;
    if (p.human) return; // it is up to them now, nobody else can get there
    this.plan = null;
    if (Math.hypot(p.u - this.ball.u, p.v - this.ball.v) > V.reach.npc) return; // too late
    const pace = Math.hypot(this.ball.vu, this.ball.vv);
    if (q.touch < 3 && this.rnd() < (q.touch === 1 && pace > V.hardPace ? V.miss.hard : V.miss.easy)) { // off the arms and away
      return this.send(q.who, this.ball.u + (this.rnd() - 0.5) * 12, this.ball.v + sideSign(p.side) * (this.rnd() * 7 - 1), V.ballR, 3, "bump", -1);
    }
    if (q.touch === 1) this.pass(q.who);
    else if (q.touch === 2) this.setUp(q.who);
    else this.npcAttack(q.who, q.spike);
  }

  private send(i: number, u: number, v: number, h: number, apex: number, touch: Touch, want: number): void {
    Object.assign(this.ball, lob(this.ball, u, v, h, apex));
    this.touched(i, touch, want);
  }

  /** First touch: up to a teammate by the net, a computer player if there is one so the human gets to attack. */
  private pass(i: number): void {
    const p = this.players[i]!, mates = this.mates(i), to = mates.find((m) => !this.players[m]!.human && this.players[m]!.slot === 1) ?? mates.find((m) => !this.players[m]!.human) ?? mates[0]!;
    this.send(i, this.players[to]!.u * 0.5, sideSign(p.side) * 1.7, V.reach.set, V.apex.pass, "bump", to);
  }

  /** Second touch: high beside the net for the attacker, usually the human when they can take it. */
  private setUp(i: number): void {
    const p = this.players[i]!, mates = this.mates(i), human = mates.find((m) => this.players[m]!.human);
    const to = human !== undefined && this.rnd() < V.setOdds ? human : mates.find((m) => m !== human) ?? mates[0]!;
    const a = this.players[to]!;
    this.send(i, clamp(a.u, -EDGE + 0.9, EDGE - 0.9), sideSign(p.side) * 1.4, V.reach.spike, a.human ? V.apex.setHuman : V.apex.set, "set", to);
  }

  private mates(i: number): number[] { const s = this.players[i]!.side * 3; return [s, s + 1, s + 2].filter((m) => m !== i); }

  /** At the emptiest of a few random spots across the net, now and then long or into the net. */
  private npcAttack(i: number, spike: boolean): void {
    const side = this.players[i]!.side, over = -sideSign(side);
    let at = { u: 0, v: over * 4 }, best = -1;
    for (let k = 0; k < V.looks; k++) {
      const u = (this.rnd() * 2 - 1) * (EDGE - 0.5), v = over * lerp(spike ? 3 : 2, HALF - 0.5, this.rnd());
      const open = Math.min(...this.players.filter((p) => p.side !== side).map((p) => Math.hypot(p.u - u, p.v - v)));
      if (open > best) { best = open; at = { u, v }; }
    }
    const slip = this.rnd();
    if (slip < V.miss.long) at = { u: at.u, v: over * (HALF + 0.8 + this.rnd()) };
    if (!spike) return this.send(i, at.u, at.v, V.ballR, V.apex.over, "set", -1);
    this.attack(i, at, slip > 1 - V.miss.net ? false : true);
  }

  private attack(i: number, at: { u: number; v: number }, clears: boolean): void {
    const side = this.players[i]!.side, human = this.players[i]!.human, hit = drive(this.ball, at.u, at.v, human ? V.spikeSpeed.human : V.spikeSpeed.npc);
    Object.assign(this.ball, hit);
    if (!clears) { this.ball.vv = -sideSign(side) * 8; this.ball.vh = -6; }
    this.touched(i, "spike", -1);
  }

  private move(p: VolleyPlayer, i: number, dt: number): void {
    const home = HOME[p.slot]!, s = sideSign(p.side), q = this.plan?.who === i ? this.plan : null;
    let tu = home[0], tv = home[1] * s, run: number = V.walk;
    if (this.phase === "serve" && i === this.server) { tv = (HALF + 0.4) * s; run = V.run; }
    else if (q && this.time >= this.readyAt) { tu = q.u; tv = q.v; run = V.run; }
    else if (this.phase === "rally") { // shade toward the ball
      tu += clamp(this.ball.u - tu, -1, 1) * 0.6; run = V.run * 0.7;
    }
    tv = s * Math.max(0.5, tv * s); // stay on your own side of the net
    const du = tu - p.u, dv = tv - p.v, d = Math.hypot(du, dv), step = Math.min(d, run * dt);
    if (d > 0.02) { p.u += (du / d) * step; p.v += (dv / d) * step; }
    p.speed = d > 0.05 ? step / dt : 0;
    const face = p.speed > 1.2 ? Math.atan2(du, dv) : Math.atan2(this.ball.u - p.u, this.ball.v - p.v);
    p.yaw += Math.atan2(Math.sin(face - p.yaw), Math.cos(face - p.yaw)) * (1 - Math.exp(-V.turn * dt));
    if (q?.spike && p.jump === 0 && p.vj === 0 && q.at - this.time <= V.hop / V.hopGravity) p.vj = V.hop; // top of the jump at contact
    if (p.vj !== 0 || p.jump > 0) {
      p.vj -= V.hopGravity * dt; p.jump += p.vj * dt;
      if (p.jump <= 0) p.jump = p.vj = 0;
    }
  }
}
