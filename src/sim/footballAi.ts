// How football players without a person think: who to block, whom to cover, where to run and when to throw. Pure: it only sets where each body wants to go
// (wx, wz) and which way it looks, or fills in a pad with the same buttons a person has. src/sim/footballSim.ts does the moving and decides what comes of it.
import { CONFIG } from "../core/config";
import { FIELD_PLAYERS, FIELD_YARDS, RECEIVERS, TEAM_SIZE, YARD, type DefenseJob, type FootballPlayer, type OffenseJob, type Pad, type PlaySetup, type SimBall, type SimPlayer } from "./footballTypes";

const A = CONFIG.football.ai, S = CONFIG.football.sim;
export const GOAL = FIELD_YARDS * YARD, HALF_W = S.halfW;
export const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
/** Many times quicker than Math.hypot, which was a third of a step. */
export const hypot = (x: number, z: number): number => Math.sqrt(x * x + z * z);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export interface Body extends SimPlayer {
  readonly i: number; readonly team: 0 | 1; // 0 is the offense of this play, whoever has the ball
  readonly who: FootballPlayer; readonly top: number; readonly accel: number; readonly r: number; readonly react: number;
  homeX: number; homeZ: number; // where he lined up
  vx: number; vz: number; air: number; // air: seconds into a jump, 0 on the ground
  wait: number; // seconds: until a blocked man gets loose, else until he can block or tackle again, else since a cut (counting down from cutSec)
  tie: number; // who he is locked up with in a block, -1 for nobody
  leg: number; // which leg of his route he is on
  wx: number; wz: number; look: number; // what he wants: a velocity, and a yaw to face (NaN: the way he runs)
}
export type BallMode = "held" | "pass" | "missed" | "loose"; // missed: a pass nobody caught, on its way to the turf
/** What the players can see of a play. */
export interface World {
  readonly setup: PlaySetup; readonly bodies: readonly Body[]; readonly ball: SimBall; readonly mode: BallMode;
  readonly los: number; readonly spotX: number; // the line of scrimmage, and the ball's place along it
  readonly t: number; readonly since: number; // seconds since the snap, and since the ball last changed hands or was thrown
  readonly ballTeam: 0 | 1; // who has it, or had it last
  readonly passed: boolean; // a forward pass has been thrown
  readonly handoffs: number; readonly carries: readonly number[]; // who takes the handoffs of this play, in order
  readonly ways: readonly (readonly { x: number; z: number }[] | null)[]; // routes in meters
  readonly mark: Int8Array; // who each blocker goes for, -1 for nobody
  readonly poise: number; // 0 to 1: how soon the quarterback feels a rusher on this play
  readonly rnd: () => number;
}

export const offenseJob = (w: World, i: number): OffenseJob => w.setup.offensePlay.jobs[i]!;
/** His card says to stay back in coverage: when he comes anyway, he is one more than they sent. */
export const covers = (w: World, i: number): boolean => { const k = defenseJob(w, i).kind; return k === "man" || k === "zone"; };
const defenseJob = (w: World, i: number): DefenseJob => w.setup.defensePlay.jobs[i - TEAM_SIZE]!;
/** The quarterback still has it behind the line, with a pass or a handoff to come. */
export const inPocket = (w: World): boolean => w.mode === "held" && w.ball.held === 0 && w.bodies[0]!.z <= w.los;
/** Which way the team with the ball is going: 1 up the field, -1 back. */
export const heading = (w: World): 1 | -1 => (w.ballTeam ? -1 : 1);
const skillOf = (w: World, team: 0 | 1): (typeof A.skill)["mates" | "easy" | "normal" | "hard"] => {
  const side = team ? 1 - w.setup.offense : w.setup.offense;
  return A.skill[w.setup.human[side] ? "mates" : w.setup.difficulty];
};
/** 0 to 1: how well a team knows what the other side called, by how many of its last calls were the same one. */
const knows = (times = 0): number => clamp((times - A.learn.free) / A.learn.full, 0, 1);
export const reactionOf = (setup: PlaySetup, team: 0 | 1, rating: number, luck: number): number => {
  const side = team ? 1 - setup.offense : setup.offense, skill = A.skill[setup.human[side] ? "mates" : setup.difficulty], known = team ? knows(setup.seen) : 0;
  return Math.max(0.05, (A.react - (rating - S.par) * A.reactPer + (luck - 0.5) * 2 * A.reactSpread) * skill.react * (1 - known * skill.learn));
};
export const throwSkill = (w: World): number => skillOf(w, 0).error;
/** How often a second a blocked man tries something. */
export const shedRate = (w: World, team: 0 | 1): number => skillOf(w, team).shed;
const up = (b: Body): boolean => b.act !== "down" && b.act !== "dive";
/** Free to go after somebody: on his feet and not blocked. */
const free = (b: Body): boolean => b.tie < 0 && up(b);

/** Flat out in a direction. */
function run(b: Body, dx: number, dz: number, effort = 1): void {
  const d = hypot(dx, dz) || 1, s = b.top * S.effort * effort;
  b.wx = (dx / d) * s; b.wz = (dz / d) * s;
}
/** Go to a spot that may itself be moving, and slow down in time to be there. */
function go(b: Body, x: number, z: number, effort = 1, vx = 0, vz = 0): void {
  let wx = (x - b.x) * A.arrive + vx, wz = (z - b.z) * A.arrive + vz;
  const s = hypot(wx, wz), top = b.top * S.effort * effort;
  if (s > top) { wx *= top / s; wz *= top / s; }
  b.wx = wx; b.wz = wz;
}
const face = (b: Body, x: number, z: number): void => { b.look = Math.atan2(x - b.x, z - b.z); };
const inX = (x: number): number => clamp(x, -HALF_W + 0.8, HALF_W - 0.8);
const inZ = (z: number): number => clamp(z, -S.back + 0.8, GOAL + S.back - 0.8);

// Routes

/** The corners of a receiver's route on the field. A last leg that is long keeps going, a short one ends in a spot to stand. */
export function routeOf(homeX: number, homeZ: number, out: number, steps: readonly (readonly [number, number])[]): { x: number; z: number }[] {
  const pts = steps.map(([dx, dz]) => ({ x: homeX + out * dx * YARD, z: homeZ + dz * YARD }));
  const n = steps.length, last = steps[n - 1]!, before = n > 1 ? steps[n - 2]! : [0, 0] as const, lx = last[0] - before[0], lz = last[1] - before[1], len = hypot(lx, lz);
  if (len > A.farLegYd && lz > 0) pts.push({ x: homeX + out * (last[0] + lx / len * A.extendYd) * YARD, z: homeZ + (last[1] + lz / len * A.extendYd) * YARD });
  // A leg that would leave the field stops at its edge, on the same line.
  let px = homeX, pz = homeZ;
  const maxX = HALF_W - 1.2, maxZ = GOAL + S.back - 1.2;
  for (const p of pts) {
    const kx = Math.abs(p.x) > maxX && p.x !== px ? (Math.sign(p.x) * maxX - px) / (p.x - px) : 1, kz = p.z > maxZ && p.z !== pz ? (maxZ - pz) / (p.z - pz) : 1, k = clamp(Math.min(kx, kz), 0, 1);
    p.x = clamp(px + (p.x - px) * k, -maxX, maxX); p.z = Math.min(maxZ, pz + (p.z - pz) * k);
    px = p.x; pz = p.z;
  }
  return pts;
}

/** Where a receiver will be in sec seconds if he runs his route. */
function aheadOf(w: World, i: number, sec: number, out: { x: number; z: number }): void {
  const b = w.bodies[i]!, way = w.ways[i];
  if (!way) { out.x = inX(b.x + b.vx * sec); out.z = inZ(b.z + b.vz * sec); return; }
  const v = b.top * S.effort, now = hypot(b.vx, b.vz), ramp = Math.min(sec, (v - now) / (b.accel * 0.6));
  let left = now * ramp + (v - now) * ramp * 0.5 + v * (sec - ramp), x = b.x, z = b.z;
  for (let k = b.leg; k < way.length && left > 0; k++) {
    const p = way[k]!, d = hypot(p.x - x, p.z - z);
    if (d > left) { x += (p.x - x) * left / d; z += (p.z - z) * left / d; left = 0; }
    else { x = p.x; z = p.z; left -= d; }
  }
  out.x = x; out.z = z;
}

function runRoute(w: World, b: Body): void {
  const way = w.ways[b.i]!, qb = w.bodies[0]!, p = way[b.leg];
  if (!p) { // done: stand open, a step away from whoever is closest
    const end = way[way.length - 1]!;
    let near: Body | null = null, nd = 5;
    for (let i = TEAM_SIZE; i < FIELD_PLAYERS; i++) { const d = w.bodies[i]!, q = hypot(d.x - b.x, d.z - b.z); if (q < nd) { nd = q; near = d; } }
    const k = near ? 1.6 / Math.max(nd, 0.6) : 0;
    go(b, inX(end.x + (near ? (b.x - near.x) * k : 0)), inZ(end.z + (near ? (b.z - near.z) * k : 0)), 0.6);
    face(b, qb.x, qb.z);
    return;
  }
  const dx = p.x - b.x, dz = p.z - b.z, d = hypot(dx, dz) || 1, next = way[b.leg + 1];
  if (!next) { go(b, p.x, p.z); if (d < 0.7) b.leg++; return; }
  // Start the cut early enough that it is made at the corner: the sharper it is, the earlier.
  const nx = next.x - p.x, nz = next.z - p.z, nd = hypot(nx, nz) || 1, sharp = (1 - (dx * nx + dz * nz) / (d * nd)) / 2, v2 = b.vx * b.vx + b.vz * b.vz;
  if (d < 0.35 + v2 / (2 * S.brake) * sharp * 1.5) { b.leg++; if (sharp > 0.03) b.wait = A.cutSec; }
  run(b, dx, dz);
}

// Blocking

const cost = new Float32Array(TEAM_SIZE * TEAM_SIZE), who = new Int8Array(TEAM_SIZE * TEAM_SIZE);
/** A man who should cover is on his way to the quarterback instead. */
function comes(w: World, d: Body): boolean {
  const q = w.bodies[0]!, x = q.x - d.x, z = q.z - d.z;
  return covers(w, d.i) && d.vx * x + d.vz * z > A.pocket.coming * hypot(x, z);
}

/** Shares out the defenders among the blockers, cheapest pairing first, so two never chase the same man while another runs free. */
export function markBlocks(w: World): void {
  w.mark.fill(-1);
  if (w.mode === "missed" || w.mode === "loose") return;
  const team = w.ballTeam, from = team ? TEAM_SIZE : 0, foes = team ? 0 : TEAM_SIZE, g = heading(w), pocket = team === 0 && inPocket(w), pass = w.mode === "pass";
  const fx = pass ? w.ball.land!.x : w.ball.x, fz = pass ? w.ball.land!.z : w.ball.z, qb = w.bodies[0]!, L = A.lead;
  let n = 0;
  for (let i = from; i < from + TEAM_SIZE; i++) {
    const b = w.bodies[i]!;
    if (b.i === w.ball.held || b.i === w.ball.target || b.tie >= 0 || b.wait > 0 || !up(b)) continue; // the ball, the target, the busy and the just beaten
    const job = team ? null : offenseJob(w, i), protect = job?.kind === "passBlock" && (pocket || (pass && i >= 5));
    if (team === 0 && pocket && job!.kind !== "passBlock" && job!.kind !== "runBlock") continue;
    if (pass && !protect && i !== w.ball.target && w.ways[i] && w.since < 0.25) continue;
    const shift = job?.kind === "runBlock" && pocket ? job.dx * YARD : 0, wide = i >= 2 && i <= 4;
    for (let j = foes; j < foes + TEAM_SIZE; j++) {
      const d = w.bodies[j]!;
      if (!free(d)) continue;
      const dist = hypot(d.x - b.x, d.z - b.z);
      let c: number;
      if (protect) {
        const extra = covers(w, j), qd = hypot(qb.x - d.x, qb.z - d.z) || 1;
        if (extra && d.z > w.los + 0.5 && !comes(w, d)) continue;
        const px = d.x + (qb.x - d.x) / qd, pz = d.z + (qb.z - d.z) / qd;
        c = hypot(px - b.x, pz - b.z) + qd * 0.12; // the nearer to the quarterback, the sooner he needs a blocker
        if (c > (extra ? A.pocket.wide : A.pocket.area) + qd * 0.12) continue;
      } else if (pocket) {
        if (d.z < b.z - 0.6) continue;
        c = hypot(d.x - b.x - shift, d.z - b.z) + Math.abs(d.x - w.spotX - shift) * (wide ? 0 : 0.15);
        if (dist > (wide ? L.wide : L.area)) continue;
      } else { // out in front of whoever has the ball, or is about to
        if ((d.z - fz) * g < -1.5 || (d.z - b.z) * g < -2 || dist > L.wide) continue;
        c = dist + hypot(d.x - fx, d.z - fz) * 0.6;
      }
      cost[n] = c; who[n] = (i % TEAM_SIZE) * TEAM_SIZE + (j % TEAM_SIZE); n++;
    }
  }
  let usedB = 0, usedD = 0;
  for (;;) {
    let best = -1, low = Infinity;
    for (let k = 0; k < n; k++) {
      if (cost[k]! >= low) continue;
      const b = Math.floor(who[k]! / TEAM_SIZE), d = who[k]! % TEAM_SIZE;
      if (usedB >> b & 1 || usedD >> d & 1) continue;
      low = cost[k]!; best = k;
    }
    if (best < 0) return;
    const b = Math.floor(who[best]! / TEAM_SIZE), d = who[best]! % TEAM_SIZE;
    usedB |= 1 << b; usedD |= 1 << d;
    w.mark[from + b] = foes + d;
  }
}

/** Get between a man and the spot he wants to reach. */
function cutOff(b: Body, d: Body, x: number, z: number): void {
  const px = d.x + d.vx * 0.2, pz = d.z + d.vz * 0.2, gx = x - px, gz = z - pz, gd = hypot(gx, gz) || 1, far = Math.min(0.85, gd * 0.5);
  go(b, px + gx / gd * far, pz + gz / gd * far, 1, d.vx * 0.5, d.vz * 0.5);
  face(b, d.x, d.z);
}

function passBlock(w: World, b: Body): void {
  const qb = w.bodies[0]!, m = w.mark[b.i]!, P = A.pocket;
  if (m >= 0) {
    const d = w.bodies[m]!;
    // He gives ground to a rusher who is still coming rather than running out to meet him.
    if (hypot(d.x - b.x, d.z - b.z) > 2.4 && b.i >= 5) go(b, lerp(b.homeX, d.x, 0.35), b.homeZ - P.back * 0.6, 0.7);
    else cutOff(b, d, qb.x, qb.z);
    face(b, d.x, d.z);
    return;
  }
  if (b.wait > 0) { run(b, qb.x - b.x, qb.z + 1 - b.z, 0.55); return; } // beaten: he turns and trails after
  // Nobody to block: help the closest teammate who has his hands full, else hold a place in the pocket.
  let near: Body | null = null, nd: number = P.help;
  for (let i = 1; i < TEAM_SIZE; i++) { const o = w.bodies[i]!; if (o.tie < 0 || i === b.i) continue; const q = hypot(o.x - b.x, o.z - b.z); if (q < nd) { nd = q; near = w.bodies[o.tie]!; } }
  if (near) { const side = Math.sign(b.x - near.x) || 1; go(b, near.x + side * 0.75, near.z - 0.6, 0.5); face(b, near.x, near.z); return; }
  if (b.i < 5) go(b, b.homeX, Math.min(b.homeZ, w.los - 2.2), 0.6); else go(b, w.spotX + (b.homeX - w.spotX) * P.squeeze, b.homeZ - P.back, 0.5);
  b.look = 0;
}

function runBlock(w: World, b: Body, dx: number): void {
  const m = w.mark[b.i]!;
  if (m >= 0) {
    const d = w.bodies[m]!, lead = clamp(hypot(d.x - b.x, d.z - b.z) * 0.08, 0, 0.5);
    go(b, d.x + d.vx * lead - Math.sign(dx) * 0.1, d.z + d.vz * lead - 0.5, 1);
    if (hypot(d.x - b.x, d.z - b.z) < 3) face(b, d.x, d.z);
  } else go(b, b.homeX + dx * YARD * 1.3, w.los + (dx > 3 || dx < -3 ? 2 : 5), 0.75);
}

/** Out in front of a teammate who runs with it: at the nearest man in his way, or along with him. */
function escort(w: World, b: Body): void {
  const g = heading(w), pass = w.mode === "pass", x = pass ? w.ball.land!.x : w.ball.x, z = pass ? w.ball.land!.z : w.ball.z, m = w.mark[b.i]!;
  if (m >= 0) { cutOff(b, w.bodies[m]!, x, z); return; }
  const side = b.x - x, wide = Math.abs(side) > 3 ? side : Math.sign(side || 1) * 3, d = hypot(side, b.z - z);
  if ((b.z - z) * g < -A.lead.wide) { run(b, x - b.x, z - b.z, 0.45); return; } // far behind it: jog after
  go(b, inX(x + wide * 0.8), inZ(z + g * A.lead.ahead), d > 12 ? 0.6 : 0.85);
}

// The offense

export function thinkOffense(w: World, b: Body): void {
  b.look = NaN;
  if (w.ballTeam === 1) { pursue(w, b); return; }
  if (w.mode === "loose") { chaseLoose(w, b); return; }
  if (w.mode === "missed") { b.wx = b.vx * 0.5; b.wz = b.vz * 0.5; return; }
  const job = offenseJob(w, b.i);
  if (w.mode === "pass") {
    if (b.i === w.ball.target) { toBall(w, b); return; }
    if (b.i === 0) { b.wx = b.wz = 0; face(b, w.ball.x, w.ball.z); return; }
    if (job.kind === "passBlock" && b.i >= 5 && w.since < 0.5) { passBlock(w, b); return; }
    if (job.kind === "route" && w.since < 0.25) { runRoute(w, b); return; }
    escort(w, b);
    return;
  }
  if (!inPocket(w)) {
    const next = w.carries[w.handoffs];
    if (b.i === next && w.bodies[w.ball.held]!.z < w.los - 1) { toMesh(w, b, w.bodies[w.ball.held]!); return; }
    if (b.i === 0) { run(b, b.x >= w.ball.x ? 1 : -1, -0.2, 0.35); face(b, w.ball.x, w.ball.z); return; }
    escort(w, b);
    return;
  }
  if (job.kind === "passBlock") passBlock(w, b);
  else if (job.kind === "runBlock") { if (b.i === 1 && w.t < 0.3) b.wx = b.wz = 0; else runBlock(w, b, job.dx); }
  else if (job.kind === "route") runRoute(w, b);
  else if (job.kind === "carry") {
    const draw = offenseJob(w, 6).kind === "passBlock";
    if (draw && w.t < S.mesh.drawSec) { go(b, b.homeX, b.homeZ, 0.3); b.look = 0; }
    else if (w.carries[0] === b.i) toMesh(w, b, w.bodies[0]!);
    else if (w.t < 0.75) go(b, b.homeX, b.homeZ - 1.2, 0.5); // the second man of a reverse lets the first one get going
    else toMesh(w, b, w.bodies[w.carries[0]!]!);
  }
}

/** Run past whoever is holding the ball, close enough to take it. */
function toMesh(w: World, b: Body, from: Body): void {
  const job = offenseJob(w, b.i), dir = Math.sign(job.kind === "carry" ? job.dx : 1), d = hypot(from.x - b.x, from.z - b.z), lead = Math.min(0.5, d / (b.top * 1.5));
  const front = b.i === 1 ? 0.75 : -0.6; // a back goes by in front of the quarterback, a receiver behind him
  run(b, from.x + from.vx * lead - b.x + dir * 0.15, from.z + from.vz * lead + front - b.z, 0.9);
}

/** How a receiver without a person takes a pass: in stride with room, else up for it over a weaker man or down with it. */
export function catchStyle(w: World, b: Body): 0 | 1 | 2 {
  const l = w.ball.land!;
  for (let i = TEAM_SIZE; i < FIELD_PLAYERS; i++) {
    const d = w.bodies[i]!;
    if (!free(d) || hypot(d.x + d.vx * l.t - l.x, d.z + d.vz * l.t - l.z) > A.hands.tight) continue;
    return b.who.ratings.catch >= d.who.ratings.cover + A.hands.better ? 1 : 2;
  }
  return 0;
}

/** Go to where the ball comes down, and be there on time. */
function toBall(w: World, b: Body): void {
  const l = w.ball.land!, t = Math.max(l.t, 0.08), dx = l.x - b.x, dz = l.z - b.z, s = hypot(dx, dz) / t, k = s > b.top ? b.top / s : 1;
  b.wx = dx / t * k; b.wz = dz / t * k;
  if (l.t < 0.45 || s < 3) face(b, w.ball.x, w.ball.z);
}

function chaseLoose(w: World, b: Body): void {
  const q = w.ball, d = hypot(q.x - b.x, q.z - b.z);
  let ahead = 0;
  for (const o of w.bodies) if (o.team === b.team && o !== b && up(o) && hypot(q.x - o.x, q.z - o.z) < d) ahead++;
  if (ahead < 3) go(b, inX(q.x + q.vx * 0.3), inZ(q.z + q.vz * 0.3)); else go(b, inX(q.x + (b.x - q.x) * 0.6), inZ(q.z + (b.z - q.z) * 0.6), 0.6);
}

// The defense

export function thinkDefense(w: World, b: Body): void {
  b.look = NaN;
  if (w.ballTeam === 1 && w.mode === "held") { escort(w, b); return; }
  if (w.mode === "loose") { chaseLoose(w, b); return; }
  if (w.mode === "missed") { b.wx = b.vx * 0.5; b.wz = b.vz * 0.5; return; }
  if (w.t < b.react * 0.7) { b.wx = b.wz = 0; return; }
  // The arm going back is what gives a throw away, so the time it takes to react runs from there.
  const seen = w.since > b.react, qb = w.bodies[0]!, l = w.ball.land;
  if (l) { if (w.since + S.releaseSec > b.react) onBall(w, b, l.x, l.z, l.t); else defend(w, b); return; }
  if (w.mode === "held" && qb.act === "throw" && w.ball.target >= 0 && qb.actT > b.react) { aheadOf(w, w.ball.target, A.air.guessSec, spot); onBall(w, b, spot.x, spot.z, A.air.guessSec); return; }
  if (!inPocket(w) && (seen || w.passed || w.ball.held === 0)) { pursue(w, b); return; } // a handoff takes a moment to see, a catch they saw coming
  defend(w, b);
}

const spot = { x: 0, z: 0 };
/** Where the quarterback is about to be, sideways, when he runs with it behind the line. */
export const headed = (w: World): number => w.bodies[0]!.x + w.bodies[0]!.vx * A.edge.read;
/** The one of these who is closest to a place, -1 for nobody. Whoever has a man of his own is the later choice. */
function closest(w: World, x: number, z: number, ok: (d: Body, job: DefenseJob) => boolean): number {
  let best = -1, low = Infinity;
  for (let i = TEAM_SIZE + 2; i < FIELD_PLAYERS; i++) { const d = w.bodies[i]!, job = defenseJob(w, i), q = hypot(d.x - x, d.z - z) + (job.kind === "man" ? A.edge.spare : 0); if (q < low && free(d) && ok(d, job)) { low = q; best = i; } }
  return best;
}
const short = (_: Body, job: DefenseJob): boolean => job.kind === "zone" && job.z < A.zone.deepYd;
const inFront = (_: Body, job: DefenseJob): boolean => job.kind !== "zone" || job.z < A.zone.deepYd;
const rushes = (job: DefenseJob): job is Extract<DefenseJob, { kind: "rush" | "contain" | "blitz" }> => job.kind === "rush" || job.kind === "contain" || job.kind === "blitz";

function defend(w: World, b: Body): void {
  const job = defenseJob(w, b.i), qb = w.bodies[0]!, B = A.back, E = skillOf(w, 1) === A.skill.hard ? A.edge.hard : A.edge;
  // A quarterback on the move outside his blockers: the rushers and the closest man who is not deep go and get him, before he is around the end. A second one
  // leaves his cover only when he is about to cross the line, too late to throw over him. On hard he comes sooner, later when he has a receiver to leave open.
  if (w.ball.held === 0 && w.t > b.react && Math.abs(headed(w) - w.spotX) > A.edge.box) {
    const x = qb.x + qb.vx * E.lead, z = w.los - qb.z - qb.vz * A.edge.read, one = closest(w, x, w.los, inFront);
    if (rushes(job) || b.i === one || (z < E.near && b.i === closest(w, x, w.los, (d, j) => d.i !== one && !rushes(j) && inFront(d, j) && (z < E.man || j.kind !== "man" || !w.ways[j.slot])))) { pursue(w, b); return; }
  }
  if (rushes(job)) { rush(w, b, job.kind); return; }
  // Linemen firing out means a run: the ones up front step toward the line before they see who has it, the outside ones nearly straight ahead.
  const deep = job.kind === "zone" && job.z >= A.zone.deepYd, F = A.flow;
  if (deep && b.i === FIELD_PLAYERS - 1 && offenseJob(w, 6).kind === "runBlock" && w.t > b.react + F.sec) { go(b, lerp(b.homeX, w.ball.x, F.deepLean), b.homeZ - F.fill, F.effort); face(b, w.ball.x, w.ball.z); return; } // a safety stops backing up
  if (!deep && (b.i < TEAM_SIZE + 4 || (b.i === FIELD_PLAYERS - 1 && job.kind === "man" && !w.ways[job.slot])) && offenseJob(w, 6).kind === "runBlock" && w.t > b.react + F.sec) { const m = w.bodies[1]!; go(b, job.kind === "man" && job.slot === 1 ? m.x + m.vx * B.lead : Math.abs(b.homeX - w.spotX) > F.edge ? lerp(b.homeX, w.ball.x, F.edgeLean) : lerp(b.x, w.ball.x, F.lean), w.los + F.past, F.effort); face(b, w.ball.x, w.ball.z); return; }
  if (job.kind === "man") { if (job.slot === 1 && w.ways[1]) flat(w, b, B.over); else cover(w, b, w.bodies[job.slot]!); return; }
  // In zone, the closest short defender takes the back when he leaves for a pass.
  const back = w.bodies[1]!;
  if (!deep && w.ways[1] && w.t > b.react && !w.setup.defensePlay.jobs.some((j) => j.kind === "man" && j.slot === 1) && (Math.abs(back.x - w.spotX) > B.wide || back.z > w.los - B.near) && b.i === closest(w, back.x + back.vx * B.lead, w.los + 2, short)) { flat(w, b, Math.max(B.over, job.z * B.give)); return; }
  guard(w, b, job);
}

/** Covers the back out of the backfield: gets to where he is going on the near side of the line, over yards past him. */
function flat(w: World, b: Body, over: number): void {
  const m = w.bodies[1]!, B = A.back;
  go(b, inX(m.x + m.vx * B.lead), Math.max(m.z + m.vz * B.lead + over, w.los + B.line), 1, m.vx, Math.max(0, m.vz));
  if (hypot(b.vx, b.vz) < 4.5) face(b, m.x, m.z);
}

function rush(w: World, b: Body, kind: "rush" | "contain" | "blitz"): void {
  const q = w.mode === "pass" ? w.bodies[0]! : w.bodies[Math.max(0, w.ball.held)]!, R = A.rush, d = hypot(q.x - b.x, q.z - b.z), edge = b.i === TEAM_SIZE || b.i === TEAM_SIZE + 1;
  const side = Math.sign(b.homeX - w.spotX) || 1;
  let x = q.x + q.vx * 0.2;
  if (edge && d > R.containM) x += side * clamp((b.z - q.z - 1) * R.arc, 0, R.arcMax); // around the corner, not through it
  if (kind === "contain" && d > R.containM) x += side * R.contain;
  if (kind === "blitz" && b.z > w.los + 0.5) x = lerp(b.homeX, x, 0.3); // through his gap first
  run(b, x - b.x, q.z + q.vz * 0.2 - b.z);
}

function cover(w: World, b: Body, m: Body): void {
  const M = A.man, way = w.ways[m.i], qb = w.bodies[0]!;
  if (m.i === 1) { go(b, m.x * 0.6 + b.homeX * 0.4, w.los + M.spy, 0.6); face(b, qb.x, qb.z); return; } // his man stays in to block
  let vx = m.vx, vz = m.vz;
  if (way && m.wait > A.cutSec - b.react && m.leg > 0) { // he has not seen the cut yet, and goes on the old way
    const to = way[m.leg - 1]!, fx = m.leg > 1 ? way[m.leg - 2]!.x : m.homeX, fz = m.leg > 1 ? way[m.leg - 2]!.z : m.homeZ, d = hypot(to.x - fx, to.z - fz) || 1, v = m.top * 0.9;
    vx = (to.x - fx) / d * v; vz = (to.z - fz) / d * v;
  }
  const inside = -Math.sign(m.homeX - w.spotX) * M.inside, gap = b.z - m.z; // he keeps between his man and the goal, and lets him come rather than run up to him
  go(b, m.x + inside, m.z + (gap > M.over ? Math.max(M.over, gap * (1 - M.close)) : M.over * 0.4), 1, vx, vz);
  if (gap > 1.5 || hypot(b.vx, b.vz) < 4.5) face(b, m.x, m.z);
}

function guard(w: World, b: Body, job: DefenseJob & { kind: "zone" }): void {
  const Z = A.zone, deep = job.z >= Z.deepYd, cz = inZ(w.los + job.z * YARD), r = job.r * YARD, cx = inX(job.x * YARD + (deep ? 0 : w.spotX * Z.shift)), // short areas move over with the ball
    qb = w.bodies[0]!;
  let near: Body | null = null, best = Infinity, deepest = -Infinity, sum = 0, men = 0;
  for (let i = 1; i < 5; i++) {
    const m = w.bodies[i]!;
    if (!w.ways[i]) continue;
    const x = m.x + m.vx * 0.35, z = m.z + m.vz * 0.35, d = hypot(x - cx, deep ? 0 : z - cz);
    if (d > r || (deep && z < w.los + 5)) continue;
    if (deep) { if (m.z > deepest) { if (m.z > deepest + 6) sum = men = 0; deepest = m.z; near = m; } if (m.z > deepest - 6) { sum += x; men++; } } else { const q = hypot(x - b.x, z - b.z); if (q < best) { best = q; near = m; } }
  }
  if (!near) { go(b, cx, cz, 0.85); if (b.z > w.los + 3 && hypot(cx - b.x, cz - b.z) < 6) face(b, qb.x, qb.z); return; }
  if (deep) { // never let the deepest man in the area get behind, and stay between two of them
    go(b, lerp(cx, sum / men, Z.lean), inZ(Math.max(Math.min(cz, near.z + 9), near.z + Z.over)), 1, near.vx * 0.6, near.z + Z.over > b.z - 2 ? near.vz : 0);
    if (hypot(b.vx, b.vz) < 5) face(b, near.x, near.z);
    return;
  }
  const dx = near.x - cx, dz = near.z - cz, d = hypot(dx, dz), k = Math.min(1, r / (d || 1)) * Z.lean;
  go(b, cx + dx * k, cz + dz * k + 0.4, 0.95, near.vx * 0.5, near.vz * 0.5);
  if (hypot(b.vx, b.vz) < 5) face(b, qb.x, qb.z);
}

/** The ball is in the air: the ones who can get there go for it, the rest close in to make the tackle. */
function onBall(w: World, b: Body, x: number, z: number, t: number): void {
  const l = { x, z, t }, d = hypot(l.x - b.x, l.z - b.z), mine = defenseJob(w, b.i), on = mine.kind === "man" && mine.slot === w.ball.target;
  if (on || d < l.t * b.top + A.air.extra) {
    const m = w.ball.target >= 0 ? w.bodies[w.ball.target]! : null, near = m ? hypot(m.x - b.x, m.z - b.z) : 9;
    if (l.t > 0.1 && d < l.t * b.top * 0.8) go(b, l.x, l.z + 0.4, 1); else run(b, l.x - b.x, l.z + 0.2 - b.z);
    if (near < 2 && l.t < 0.6) face(b, w.ball.x, w.ball.z);
    return;
  }
  const back = l.z + A.air.rally;
  go(b, lerp(l.x, b.x, 0.25), Math.max(back, Math.min(b.z, back + 4)), A.air.rallyEffort);
}

/** Seconds until someone at s m/s can meet a runner, capped. */
export function meetSec(dx: number, dz: number, vx: number, vz: number, s: number, most: number): number {
  const a = vx * vx + vz * vz - s * s, h = dx * vx + dz * vz, c = dx * dx + dz * dz; // |d + v t| = s t
  if (Math.abs(a) < 0.01) return h < 0 ? Math.min(most, -c / (2 * h)) : most;
  const q = h * h - a * c;
  if (q < 0) return most;
  const r = Math.sqrt(q), t1 = (-h - r) / a, t2 = (-h + r) / a, lo = Math.min(t1, t2), hi = Math.max(t1, t2);
  return Math.min(most, lo > 0 ? lo : hi > 0 ? hi : most);
}

/** After whoever has the ball: where he will be, with a cushion in front of him from far away, and spread out so everyone does not end up in one line. */
function pursue(w: World, b: Body): void {
  const c = w.ball.held >= 0 ? w.bodies[w.ball.held]! : null, P = A.pursue, g = heading(w);
  if (!c) { chaseLoose(w, b); return; }
  const dx = c.x - b.x, dz = c.z - b.z, d = hypot(dx, dz), t = meetSec(dx, dz, c.vx, c.vz, b.top * S.effort, 3.5), front = (b.z - c.z) * g;
  let x = c.x + c.vx * t, z = c.z + c.vz * t;
  if (front > 0) z += g * Math.min(P.deepMax, d * P.deep * (front / (d || 1)));
  let ahead = 0;
  for (let i = b.team * TEAM_SIZE; i < (b.team + 1) * TEAM_SIZE; i++) {
    const o = w.bodies[i]!;
    if (o === b || !free(o)) continue;
    if (hypot(c.x - o.x, c.z - o.z) < d) ahead++;
    const ox = b.x - o.x, oz = b.z - o.z, od = hypot(ox, oz);
    if (d > 2.5 && od < P.apart && od > 0.01) { x += ox / od * 1.5; z += oz / od * 1.5; }
  }
  if (ahead > 0 && d > P.wideFrom) x += (Math.sign(-dx) || 1) * Math.min(P.wideMax, (d - P.wideFrom) * P.wide);
  run(b, inX(x) - b.x, inZ(z) - b.z, front > d * 0.6 && d < P.squareM ? P.square : 1); // squares up in front of him rather than flying by
  if (d < 4) face(b, c.x, c.z);
}

// Buttons: the same ones a person has

/** What a defender presses this step, one roll at most. */
export function tacklerMove(w: World, b: Body, dt: number): "hit" | "dive" | "pick" | "knock" | null {
  if (b.wait > 0 || b.air > 0 || b.tie >= 0 || !up(b)) return null;
  const T = A.tackler, q = w.ball;
  if (w.mode === "pass") {
    if (w.since < b.react * 0.6) return null;
    const l = q.land!, hs = hypot(q.vx, q.vz) || 1, ux = q.vx / hs, uz = q.vz / hs, ax = b.x + b.vx * 0.1 - q.x, az = b.z + b.vz * 0.1 - q.z, along = ax * ux + az * uz, sec = along / hs;
    if (l.t < A.air.jumpSec && hypot(l.x - b.x, l.z - b.z) < A.air.jumpM) { const m = w.bodies[q.target]; return m && hypot(l.x - b.x, l.z - b.z) > hypot(l.x - m.x, l.z - m.z) - A.air.pickM ? "knock" : "pick"; } // for the ball only when he is there first
    if (sec > 0 && sec < A.air.laneSec && sec < l.t && Math.abs(ax * uz - az * ux) < S.lane.reach && q.y + q.vy * sec - 0.5 * S.pass.g * sec * sec < S.lane.high) return "knock";
    return null;
  }
  if (w.mode !== "held" || w.ballTeam === b.team) return null;
  const c = w.bodies[q.held]!, dx = c.x - b.x, dz = c.z - b.z, d = hypot(dx, dz);
  if (d > T.diveM || d < 0.01) return null;
  const closing = ((b.vx - c.vx) * dx + (b.vz - c.vz) * dz) / d;
  if (d < T.hitM && closing > 1 && w.rnd() < T.hitRate * dt) return "hit";
  if (closing < 2 && d > S.tackle.reach && hypot(c.vx, c.vz) > 4 && w.rnd() < T.diveRate * dt) return "dive"; // he is getting away
  return null;
}

/** Runs with the ball: the clearest of a few ways that still goes forward. think: look for a new way now, else keep going. */
export function runner(w: World, b: Body, pad: Pad, dt: number, think: boolean): void {
  const R = A.runner, g = heading(w), s = hypot(b.vx, b.vz), foes = b.team ? 0 : TEAM_SIZE, job = b.team === 0 ? offenseJob(w, b.i) : null;
  if (think) {
    let want = g > 0 ? 0 : Math.PI;
    if (job?.kind === "carry" && b.z < w.los + 0.3) want = w.carries[w.handoffs] !== undefined ? Math.sign(job.dx) * 1.75 : Math.atan2(w.spotX + job.dx * YARD - b.x, Math.max(0.8, w.los + 0.8 - b.z)); // to his hole first, or wide and slow to meet the next one
    const now = Math.atan2(b.vx, b.vz);
    let best = -Infinity, bx = 0, bz = g as number;
    for (const turn of R.turns) {
      const a = want + turn, ux = Math.sin(a), uz = Math.cos(a);
      let score = R.forward * Math.cos(turn) + (s > 1 ? R.keep * Math.cos(a - now) * s / b.top : 0);
      for (let k = 0; k < R.looks.length; k++) {
        const far = R.looks[k]!, x = b.x + ux * far, z = b.z + uz * far, sec = far / Math.max(5, s), k2 = R.weights[k]!;
        if (Math.abs(x) > HALF_W - R.edge) score -= R.edgeCost * k2;
        for (let i = 0; i < FIELD_PLAYERS; i++) {
          const o = w.bodies[i]!;
          if (o === b || o.act === "down") continue;
          const foe = i >= foes && i < foes + TEAM_SIZE, lead = Math.min(sec, 0.6), d2 = (o.x + o.vx * lead - x) ** 2 + (o.z + o.vz * lead - z) ** 2;
          if (d2 > 16) continue;
          if (!foe) { if (d2 < 0.8) score -= R.mates * k2; continue; }
          const gap = Math.sqrt(d2) - (o.tie < 0 ? R.near : R.held) - (o.tie < 0 ? sec * 1.2 : 0);
          score -= k2 * (gap <= 0 ? 1 : R.soft / (R.soft + gap * gap * 2)) * (o.tie < 0 ? 1 : 0.7);
        }
      }
      if (score > best) { best = score; bx = ux; bz = uz; }
    }
    pad.mx = bx; pad.mz = bz;
  }
  pad.sprint = (b.z - w.los) * g > -R.burst || b.team === 1; // waits for his blockers, then goes
  let near: number = R.jukeM, foe: Body | null = null;
  for (let i = foes; i < foes + TEAM_SIZE; i++) {
    const o = w.bodies[i]!, dx = o.x - b.x, dz = o.z - b.z, d = hypot(dx, dz);
    if (d < near && free(o) && dx * b.vx + dz * b.vz > -0.2 * d * s) { near = d; foe = o; }
  }
  if (b.team === 1 && b.z > GOAL + 1) { pad.dive = true; return; } // picked off in the end zone: take the touchback
  if (!foe || b.wait > 0) return;
  const left = g > 0 ? GOAL - b.z : b.z;
  if (left < R.diveM && left > 0) pad.dive = true;
  else if (near < R.stiffM && w.rnd() < R.stiffRate * dt) pad.hit = true;
  else if (w.rnd() < R.jukeRate * dt * (b.who.ratings.carry / S.par)) pad.action = true;
}

export interface Throw { x: number; z: number; t: number }
/** Where to throw to a receiver so that he is there when it lands. mx, mz: a lead on top of that. */
export function aimPass(w: World, slot: number, power: number, mx: number, mz: number, out: Throw): void {
  const P = S.pass, qb = w.bodies[0]!, pace = lerp(P.lob, P.bullet, power);
  let t = 0.6;
  for (let k = 0; k < 4; k++) {
    aheadOf(w, slot, t, out);
    t = Math.max(P.minSec, hypot(out.x - qb.x, out.z - qb.z) / pace + P.lobSec * (1 - power));
  }
  const lead = P.lead + P.leadPer * hypot(out.x - qb.x, out.z - qb.z);
  out.x += mx * lead; out.z += mz * lead; out.t = t;
}

const plan: Throw = { x: 0, z: 0, t: 0 };
/** Seconds the nearest defender would come too late to a pass by. */
function openBy(w: World, slot: number, power: number): number {
  aimPass(w, slot, power, 0, 0, plan);
  const qb = w.bodies[0]!, len = hypot(plan.x - qb.x, plan.z - qb.z) || 1, ux = (plan.x - qb.x) / len, uz = (plan.z - qb.z) / len;
  let late = 1.5;
  for (let i = TEAM_SIZE; i < FIELD_PLAYERS; i++) {
    const d = w.bodies[i]!;
    if (!up(d)) continue;
    const go2 = 0.3, x = d.x + d.vx * go2, z = d.z + d.vz * go2, far = Math.max(0, hypot(plan.x - x, plan.z - z) - 0.9);
    late = Math.min(late, far / d.top + go2 - plan.t - (d.tie < 0 ? 0 : -1));
    // Somebody standing in the way of a hard throw, past the line.
    const ax = x - qb.x, az = z - qb.z, along = ax * ux + az * uz;
    if (d.z > w.los + 2 && along > 3 && along < len - 1.5 && power > 0.5 && Math.abs(ax * uz - az * ux) < 1.4) late -= A.qb.lane;
  }
  return late;
}

/** The quarterback: hand it off, or drop back, look at one receiver after another, move from trouble, throw or run. */
export function quarterback(w: World, b: Body, pad: Pad, think: boolean): void {
  const Q = A.qb, play = w.setup.offensePlay, under = b.homeZ > w.los - 3, quick = play.group === "short", first = quick ? Q.quick : Q.first, sk = skillOf(w, 0), v = b.top * S.cruise;
  const steer = (x: number, z: number, most = 1): void => {
    const dx = (x - b.x) * A.arrive / v, dz = (z - b.z) * A.arrive / v, d = hypot(dx, dz), k = d > most ? most / d : 1;
    pad.mx = dx * k; pad.mz = dz * k;
  };
  if (play.reads.length === 0) { // a run: hold it out for whoever is coming
    const draw = offenseJob(w, 6).kind === "passBlock";
    steer(b.homeX, b.homeZ - (under ? Q.underDrop : draw ? 1.2 : 0), 0.7);
    return;
  }
  let near = Infinity, nx = 0, nz = 0, block = Infinity, extra = Infinity; // extra: how near somebody is who left his man to come after him
  for (let i = TEAM_SIZE; i < FIELD_PLAYERS; i++) {
    const d = w.bodies[i]!, dx = b.x - d.x, dz = b.z - d.z, q = hypot(dx, dz);
    if (!up(d)) continue;
    if (d.tie < 0 && q < near) { near = q; nx = dx / (q || 1); nz = dz / (q || 1); }
    if (d.tie < 0 && q < extra && comes(w, d)) extra = q;
    if (d.tie < 0 && d.z > b.z && Math.abs(d.x - b.x) < 2.5) block = Math.min(block, d.z - b.z);
  }
  const feel = lerp(Q.feel[0], Q.feel[1], lerp(w.poise, 1, knows(w.setup.met) * sk.sense)), hot = extra < Q.extraM * feel || near < (w.t < Q.blitzSec ? Q.blitzM : Q.pressM) * feel, // somebody loose this early is a blitz. Some plays he feels it coming, some he does not
    running = b.vz > 2.5 && w.t > 1.6;
  if ((w.t > Q.scramSec || near < Q.scramM * feel || running) && block > Q.scramLane && w.t > 1.3 && b.act !== "throw") { pad.mx = clamp(nx * 0.4, -0.5, 0.5); pad.mz = 0.9; pad.sprint = true; }
  else if (hot && w.t > 0.9) { // slide away from him, and up into the pocket rather than back
    const side = Math.sign(nx || 1), x = Math.abs(b.x + side * Q.slideM - w.spotX) > 9 ? b.x : b.x + side * Q.slideM * Math.max(0.35, Math.abs(nx));
    steer(inX(x), b.z + clamp(nz, -0.4, 1) * 1.6, Q.slide);
  } else steer(w.spotX + (b.x - w.spotX) * 0.8, Math.min(b.homeZ, w.los - (quick ? Q.quickDrop : Q.drop)), 0.75);
  if (!think || b.act === "throw" || b.z > w.los - 0.2 || w.t < first * 0.8) return;
  const time = w.t - first * sk.pace, late = clamp((w.t - 1.6) / (Q.late - 1.6), 0, 1), need = lerp(Q.need, Q.needLate, late) + (hot ? Q.press : 0);
  let best = -Infinity, pick = -1, power = 0, most = -Infinity, least = -1, soft = 0; // least: the one who is covered least badly
  for (let k = 0; k < play.reads.length; k++) {
    if (time < (hot ? k - 1 : k) * Q.read * sk.pace) break; // in a hurry he looks at one more
    const slot = play.reads[k]!, m = w.bodies[slot]!, way = w.ways[slot];
    if (!way || !up(m)) continue;
    const corner = way[Math.min(m.leg, way.length - 1)]!;
    if (!hot && m.leg < Math.min(1, way.length - 1) && hypot(corner.x - m.x, corner.z - m.z) > 2.2) continue; // he has not made his cut yet
    for (const pw of POWERS) {
      const open = openBy(w, slot, pw) + (w.rnd() - 0.5) * 2 * sk.eye;
      if (open > most) { most = open; least = slot; soft = pw; }
      if (open < need - Math.max(0, plan.z - w.los) * Q.brave) continue; // a long one is worth a chance
      const score = Math.min(open, Q.enough) + (plan.z - w.los) * Q.perM;
      if (score > best) { best = score; pick = slot; power = pw; }
    }
  }
  if (pick < 0 && (w.t > Q.giveUpSec || near < (w.t < Q.blitzSec ? Q.dumpBlitzM * (1 + feel) / 2 : Q.dumpM * feel))) { // out of time: get rid of it, to somebody or to nobody
    if (most < sk.away && !w.setup.last) { pad.dive = true; return; }
    pick = least; power = soft;
  }
  if (pick >= 0) { pad.throwTo = pick - RECEIVERS[0]; pad.power = power; pad.mx = pad.mz = 0; }
}
const POWERS = [0.15, 0.6, 1] as const;
