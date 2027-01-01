// Where all the players of both teams are on the ground and what they are seen doing: the 14 of a play follow the sim, and between plays they run to the next
// line up, or off to the bench when the other half of their team comes on. Pure: only the drawing is in src/systems/footballPlayers.ts.
import { CONFIG } from "../core/config";
import { attacks } from "../modes/footballRules";
import { mulberry32 } from "../props/ambientMath";
import { DEFENSE_PLAYS, OFFENSE_PLAYS } from "./footballPlays";
import { FIELD_M, toGround, turned, wrap, type Flat, type Ground, type Heading } from "./footballView";
import { FIELD_PLAYERS, other, TEAM_SIZE, YARD, type Act,type GameState, type PlaySim, type Side } from "./footballTypes";

const G = CONFIG.football.game, W = G.walk, S = G.settle, K = CONFIG.fieldGoal;
const HALF_W = (CONFIG.stadium.field.wEast - CONFIG.stadium.field.wWest) / 2;
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** A team is 15: the offense in OFFENSE_SLOTS order, the defense in DEFENSE_SLOTS order, and the kicker. */
export const SQUAD = FIELD_PLAYERS + 1, KICKER = FIELD_PLAYERS;
export const BODIES = 2 * SQUAD;
/** Which body stands at index i of a play that side `offense` snapped. */
export const bodyOf = (offense: Side, i: number): number => (i < TEAM_SIZE ? offense : other(offense)) * SQUAD + i;
export const kickerOf = (side: Side): number => side * SQUAD + KICKER;

export interface Body {
  e: number; n: number; h: number; yaw: number; speed: number;
  act: Act; actT: number; facing: number; // facing: the yaw a hit came from, on the ground
  kick: number; // seconds into the kick, below 0 when not kicking
  holds: boolean; // down beside the tee with his hands on the ball
  shown: boolean;
}
interface Mover extends Body { offE: number; offN: number; follows: boolean; goal: Ground | null; goalYaw: number; ready: Act; leaves: boolean }

/** Where everyone waits for the call: an ordinary formation a step off the ball. In the frame of the play. */
export function waiting(s: GameState): { at: Flat; yaw: number }[] {
  const x = s.hashX, z = s.on * YARD, wide = HALF_W - 1, L = G.line;
  const offense = OFFENSE_PLAYS.find((p) => p.group === "short") ?? OFFENSE_PLAYS[0]!, defense = DEFENSE_PLAYS[0]!;
  return [
    ...offense.line.map(([dx, dz]) => ({ at: { x: clamp(x + dx * YARD, -wide, wide), z: z + dz * YARD - L.offense }, yaw: 0 })),
    ...defense.line.map(([dx, dz]) => ({ at: { x: clamp(x + dx * YARD, -wide, wide), z: Math.min(FIELD_M + 8, z + dz * YARD + L.defense) }, yaw: Math.PI })),
  ];
}
/** The kicking team in front of the ball, and the men who rush it. spot: the ball, in the frame of the play. The running back makes room for the kicker. */
function kicking(s: GameState, spot: Flat): ({ at: Flat; yaw: number } | null)[] {
  const { gap, line, holder } = G.kick, z = s.on * YARD, front = [5, 6, 2, 3, 4]; // the line and the receivers, by slot
  const spots: ({ at: Flat; yaw: number } | null)[] = Array.from({ length: FIELD_PLAYERS }, () => null);
  const across = [-1, 1, -2, 2, 0];
  front.forEach((slot, i) => { spots[slot] = { at: { x: s.hashX + across[i]! * gap, z: z + line }, yaw: 0 }; });
  spots[0] = { at: { x: spot.x + holder[0], z: spot.z + holder[1] + 0.9 }, yaw: Math.PI * 0.9 }; // on a knee ahead of the ball, turned to it
  for (let i = 0; i < TEAM_SIZE; i++) spots[TEAM_SIZE + i] = { at: { x: s.hashX + (i - (TEAM_SIZE - 1) / 2) * gap * 0.95,z: z - line + 0.35 + (i % 2) * 0.3 }, yaw: Math.PI };
  return spots;
}

/** Beside the ball, seen from it toward the middle of the posts. */
function beside(spot: Flat, look: number, back: number, left: number): Flat {
  return { x: spot.x - Math.sin(look) * back - Math.cos(look) * left, z: spot.z - Math.cos(look) * back + Math.sin(look) * left };
}
/** The kicker t seconds from the ball: the run up before it, a few steps on after it. In the frame of the play. */
export function kickerAt(spot: Flat, look: number, t: number): { at: Flat; yaw: number } {
  const from = beside(spot, look, K.stance.back, K.stance.side), to = beside(spot, look, K.plant.back, K.plant.side), u = clamp(1 + t / G.kick.runSec, 0, 1) ** K.runPower;
  const on = t > 0 ? (Math.hypot(K.stance.back, K.stance.side) * K.runPower / G.kick.runSec) * (1 - Math.exp(-K.followDrag * t)) / K.followDrag : 0, run = Math.atan2(to.x - from.x, to.z - from.z);
  return {
    at: { x: lerp(from.x, to.x, u) + Math.sin(look) * on, z: lerp(from.z, to.z, u) + Math.cos(look) * on },
    yaw: t < -G.kick.runSec || t > -CONFIG.emotes.kick.contactSec ? look : run,
  };
}

export class FootballBodies {
  readonly all: readonly Body[];
  private readonly movers: Mover[];
  private readonly was = new Float64Array(FIELD_PLAYERS * 4); // of the play: x, z, h and yaw a step ago
  private wasPlay: PlaySim | null = null;
  /** On a friend's screen: how far the man you move (an index into the play) is drawn ahead of the last news of him, in meters on the ground. */
  readonly lead = { who: -1, e: 0, n: 0 };
  private rnd = mulberry32(1);

  constructor() {
    this.movers = Array.from({ length: BODIES }, () => ({ e: 0, n: 0, h: 0, yaw: 0, speed: 0, act: "ready", actT: 0, facing: 0, kick: -1, holds: false, shown: false, offE: 0, offN: 0, follows: false, goal: null, goalYaw: 0, ready: "ready", leaves: false }));
    this.all = this.movers;
  }

  /** Before each step of the match: where the play was, to draw between two steps. part: only this much of the way there, for a picture between two snapshots. */
  remember(play: PlaySim | null, part = 1): void {
    const k = this.wasPlay === play ? part : 1, w = this.was;
    this.wasPlay = play;
    play?.players.forEach((p, i) => { const j = i * 4; w[j] = lerp(w[j]!, p.x, k); w[j + 1] = lerp(w[j + 1]!, p.z, k); w[j + 2] = lerp(w[j + 2]!, p.h, k); w[j + 3] = w[j + 3]! + wrap(p.yaw - w[j + 3]!) * k; });
  }
  /** Whom the lead is for from now on. The one before glides back to where he is. */
  leadFor(play: PlaySim, who: number): void {
    const L = this.lead;
    if (who === L.who) return;
    const m = L.who >= 0 ? this.movers[bodyOf(play.setup.offense, L.who)]! : null;
    if (m?.follows) { m.offE += L.e; m.offN += L.n; }
    Object.assign(L, { who, e: 0, n: 0 });
  }

  /** Everyone on their marks at once, for the first play and after a jump in the game. */
  place(s: GameState): void {
    for (const m of this.movers) { m.shown = false; m.holds = false; m.follows = false; m.goal = null; m.leaves = false; }
    const h = attacks(s);
    waiting(s).forEach(({ at, yaw }, i) => {
      const m = this.movers[bodyOf(s.offense, i)]!, g = toGround(h, at);
      Object.assign(m, { e: g.e, n: g.n, h: 0, yaw: turned(h, yaw), speed: 0, act: "ready", actT: 0, kick: -1, shown: true });
    });
  }

  /** The 14 of the play, part of the way (alpha) from the step before to this one. Whoever is not in their place yet hurries to it. age: seconds since the play was last heard of, on a friend's screen. */
  follow(play: PlaySim, h: Heading, alpha: number, dt: number, age = 0): void {
    const from = this.wasPlay === play ? alpha : 1, set = play.phase === "set", on = new Set<Mover>();
    play.players.forEach((p, i) => {
      const m = this.movers[bodyOf(play.setup.offense, i)]!, w = this.was, j = i * 4, at = toGround(h, { x: lerp(w[j]!, p.x, from), z: lerp(w[j + 1]!, p.z, from) });
      on.add(m);
      if (!m.follows) {
        if (!m.shown) this.enter(m, m === this.movers[bodyOf(0, i)] ? 0 : 1, at.n);
        m.follows = true; m.offE = m.e - at.e; m.offN = m.n - at.n; m.goal = null; m.leaves = false; m.kick = -1; m.holds = false;
      }
      const gap = Math.hypot(m.offE, m.offN), v = gap > W.farM ? Infinity : set ? clamp(gap / S.set, S.setMin, Math.max(S.setMax, gap / S.set)) : S.live, left = gap > 1e-3 ? Math.max(0, gap - v * dt) / gap : 0;
      m.offE *= left; m.offN *= left;
      const ahead = i === this.lead.who ? this.lead : null, e = at.e + m.offE + (ahead?.e ?? 0), n = at.n + m.offN + (ahead?.n ?? 0), de = e - m.e, dn = n - m.n, moved = Math.hypot(de, dn), far = gap * left > S.run || (!!ahead && Math.hypot(ahead.e, ahead.n) > S.run);
      if (dt > 0) m.speed = Math.min(12, moved / dt);
      m.e = e; m.n = n; m.h = lerp(w[j + 2]!, p.h, from); m.facing = turned(h, p.facing);
      if (far && (p.act === "ready" || p.act === "stance" || p.act === "run")) { this.turn(m, Math.atan2(de, dn), dt); this.does(m, "run", dt); }
      else { this.turn(m, turned(h, this.wasPlay === play ? w[j + 3]! + wrap(p.yaw - w[j + 3]!) * alpha : p.yaw), p.act === "down" ? 1 : dt * 2); m.actT = age && m.act === p.act && Math.abs(p.actT + age - m.actT) < S.act ? m.actT + dt : p.actT + age; m.act = p.act; }
    });
    for (const m of this.movers) if (!on.has(m)) { m.follows = false; this.leave(m); this.walk(m, dt); }
  }

  /** True once everyone on the offense is close to where the play has them. */
  settled(play: PlaySim): boolean {
    for (let i = 0; i < TEAM_SIZE; i++) { const m = this.movers[bodyOf(play.setup.offense, i)]!; if (m.follows && Math.hypot(m.offE, m.offN) > G.snapM) return false; }
    return true;
  }

  /** After the whistle: those who are up and have had their moment (free) start for the next line up. */
  release(play: PlaySim, free: boolean): boolean {
    if (!free) return false;
    for (let i = 0; i < FIELD_PLAYERS; i++) { const m = this.movers[bodyOf(play.setup.offense, i)]!; if (m.act === "down" && m.actT < CONFIG.football.sim.act.down) return false; }
    return true;
  }

  /** Everyone walks or runs to where the next play begins. */
  lineUp(s: GameState, dt: number): void { this.gather(s, attacks(s), waiting(s), dt); }
  /** A kick is next: nobody has far to go, whoever is not in it is gone, and the kicker will be at his spot. Between plays, with the camera somewhere new. */
  kickOn(s: GameState, h: Heading, spot: Flat): void {
    const on = new Set<Mover>(), far = G.kick.inM;
    kicking(s, spot).forEach((to, i) => {
      if (!to) return;
      const m = this.movers[bodyOf(s.offense, i)]!, g = toGround(h, to.at);
      on.add(m);
      if (!m.shown) this.enter(m, i < TEAM_SIZE ? s.offense : other(s.offense), g.n);
      const de = m.e - g.e, dn = m.n - g.n, d = Math.hypot(de, dn);
      if (d > far) { m.e = g.e + de / d * far; m.n = g.n + dn / d * far; }
    });
    for (const m of this.movers) if (!on.has(m)) { m.shown = false; m.follows = false; m.goal = null; }
  }
  /** Everyone is where he should be for the kick. */
  get lined(): boolean { return this.movers.every((m) => !m.shown || m.leaves || !m.goal || Math.hypot(m.goal.e - m.e, m.goal.n - m.n) < G.kick.lineM); }
  /** The same for a kick: at contact (t 0) the line blocks and the others jump. */
  kick(s: GameState, h: Heading, spot: Flat, look: number, t: number | null, dt: number): void {
    const m = this.movers[kickerOf(s.offense)]!;
    this.gather(s, h, kicking(s, spot), dt, W.hurrySec, m);
    const { at, yaw } = kickerAt(spot, look, t ?? -Infinity), g = toGround(h, at);
    if (!m.shown) { this.enter(m, s.offense, g.n); m.e = g.e; m.n = g.n; m.yaw = turned(h, yaw); } // the ball is his at once, with the clock running
    m.leaves = false; m.goal = g; m.goalYaw = turned(h, yaw); m.ready = "ready";
    if (t !== null) {
      const moved = Math.hypot(g.e - m.e, g.n - m.n);
      m.speed = dt > 0 ? Math.min(12, moved / dt) : 0; m.e = g.e; m.n = g.n; m.goal = null;
      this.turn(m, turned(h, yaw), dt); this.does(m, "run", dt);
      m.kick = t + CONFIG.emotes.kick.contactSec;
      if (m.kick > CONFIG.emotes.duration.kick) { m.kick = -1; }
    }
    for (let i = 0; i < FIELD_PLAYERS; i++) {
      const b = this.movers[bodyOf(s.offense, i)]!;
      if (i === 1 || !b.shown || b.speed > 0.5) continue;
      b.holds = i === 0;
      const rush = t !== null && t > -0.15 && t < G.kick.rush;
      this.does(b, rush && i > 0 ? (i < TEAM_SIZE ? "block" : "swat") : i > 0 && t !== null && t >= G.kick.rush ? "ready" : "stance", dt);
      b.h = rush && i >= TEAM_SIZE ?0.45 * Math.max(0, Math.sin(Math.PI * clamp(t / G.kick.rush, 0, 1))) : 0;
    }
  }
  /** The passer swings his leg at a punt. t: seconds since the ball left it. */
  punter(side: Side, t: number): void {
    const m = this.movers[bodyOf(side, 0)]!, at = t + CONFIG.emotes.kick.contactSec;
    m.kick = m.shown && at < CONFIG.emotes.duration.kick ? at : -1;
  }
  /** Glad or sorry on the spot. */
  mood(side: Side, happy: boolean, dt: number): void {
    for (let i = side * SQUAD; i < (side + 1) * SQUAD; i++) { const m = this.movers[i]!; if (m.shown && !m.leaves) { m.speed = 0; m.h = 0; m.kick = -1; m.holds = false; this.does(m, happy ? "celebrate" : "slump", dt); } }
  }

  private gather(s: GameState, h: Heading, spots: readonly ({ at: Flat; yaw: number } | null)[], dt: number, closeSec: number = W.closeSec, stays?: Mover): void {
    const on = new Set<Mover>();
    spots.forEach((spot, i) => {
      if (!spot) return;
      const m = this.movers[bodyOf(s.offense, i)]!, g = toGround(h, spot.at);
      on.add(m);
      if (!m.shown) this.enter(m, i < TEAM_SIZE ? s.offense : other(s.offense), g.n);
      m.follows = false; m.leaves = false; m.goal = g; m.goalYaw = turned(h, spot.yaw); m.kick = -1; m.holds = false; m.ready = "ready";
    });
    for (const m of this.movers) { if (m === stays) continue; if (!on.has(m)) { m.follows = false; this.leave(m); } this.walk(m, dt, closeSec); }
    this.apart(on);
  }

  /** From the side of his own bench, about level with the ball. Vanderbilt's is the west one. */
  private enter(m: Mover, side: Side, n: number): void {
    const B = G.bench;
    Object.assign(m, { e: (side ? 1 : -1) * (B.side + this.rnd() * B.spread), n: clamp(n + (this.rnd() - 0.5) * B.far, 4, FIELD_M - 4), h: 0, yaw: side ? -Math.PI / 2 : Math.PI / 2, speed: 0, act: "run", actT: 0, kick: -1, shown: true, follows: false });
  }
  private leave(m: Mover): void {
    if (!m.shown || m.leaves) return;
    m.leaves = true; m.kick = -1;
    m.goal = { e: (this.movers.indexOf(m) < SQUAD ? -1 : 1) * G.bench.side, n: clamp(m.n + (this.rnd() - 0.5) * G.bench.far, 4, FIELD_M - 4) };
  }

  private walk(m: Mover, dt: number, closeSec: number = W.closeSec): void {
    if (!m.shown || !m.goal || dt <= 0) return;
    m.h = 0;
    const de = m.goal.e - m.e, dn = m.goal.n - m.n, d = Math.hypot(de, dn);
    if (m.leaves && d < 1) { m.shown = false; m.goal = null; return; }
    if (!m.leaves && d > W.farM * 1.6) { m.e = m.goal.e; m.n = m.goal.n; m.speed = 0; return; } // the other end of the field: nobody waits for that
    const want = d < W.near ? 0 : clamp(d / closeSec, W.slow, Math.max(W.fast, d / W.wholeSec));
    m.speed += clamp(want - m.speed, -W.accel * 2 * dt, W.accel * dt);
    const step = Math.min(d, m.speed * dt);
    if (d > 1e-3) { m.e += de / d * step; m.n += dn / d * step; }
    const going = want > 0;
    if (!going) m.speed = 0;
    this.turn(m, going ? Math.atan2(de, dn) : m.goalYaw, dt);
    this.does(m, going ? "run" : m.ready, dt);
  }

  /** Nobody walks through anybody. */
  private apart(on: ReadonlySet<Mover>): void {
    const list = [...on];
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i]!, b = list[j]!, de = b.e - a.e, dn = b.n - a.n, d = Math.hypot(de, dn);
      if (d >= W.apart || d < 1e-4 || (a.speed < 0.1 && b.speed < 0.1)) continue;
      const push = (W.apart - d) / d * 0.25;
      a.e -= de * push; a.n -= dn * push; b.e += de * push; b.n += dn * push;
    }
  }

  private turn(m: Mover, yaw: number, dt: number): void { m.yaw = wrap(m.yaw + wrap(yaw - m.yaw) * (1 - Math.exp(-W.turn * dt))); }
  private does(m: Mover, act: Act, dt: number): void { if (m.act === act) m.actT += dt; else { m.act = act; m.actT = 0; } }
}
