// One play of football from the snap to the whistle. Pure and seeded: no Babylon, no Math.random. It moves the 14 bodies and the ball and decides blocks, passes and tackles;
// where the ones without a person want to go comes from src/sim/footballAi.ts. A person, a friend and the AI all play through the same Pad, and nobody gets help in secret.
import { CONFIG } from "../core/config";
import { mulberry32 } from "../props/ambientMath";
import { aimPass, catchStyle, clamp, covers, GOAL, HALF_W, headed, heading, hypot, inPocket, lerp, markBlocks, offenseJob, quarterback, reactionOf, routeOf, runner, shedRate, tacklerMove, thinkDefense, thinkOffense, throwSkill, type BallMode, type Body, type Throw, type World } from "./footballAi";
import { FIELD_PLAYERS, IDLE_PAD, other, RECEIVERS, TEAM_SIZE, YARD, type Act, type FootballPlayer, type Pad, type PlayResult, type PlaySetup, type PlaySim, type PlaySnap, type SimBall, type SimEvent } from "./footballTypes";

const S = CONFIG.football.sim, A = CONFIG.football.ai;
const DT = S.stepSec, TAU = Math.PI * 2;
const ACTS: readonly Act[] = ["ready", "stance", "run", "block", "throw", "handoff", "catch", "drop", "swat", "juke", "stiffArm", "dive", "tackle", "down", "celebrate", "slump"];
const MODES: readonly BallMode[] = ["held", "pass", "missed", "loose"];
const PLAYS = ["run", "pass", "sack", "interception", "fumble"] as const, HOWS = ["tackle", "out", "score"] as const, PHASES = ["set", "live", "dead"] as const;
const wrap = (a: number): number => a - TAU * Math.round(a / TAU);
const k = (ratingDiff: number, per: number): number => ratingDiff * per;

type Pads = readonly [Readonly<Pad> | null, Readonly<Pad> | null];

// Snapshots. Every number is a whole number from 0 up to its size, and as many as fit are packed into one by multiplying: that is what keeps 14 players well under 650 bytes.
const X = 2750, Z = 5900, V = 111; // 2 cm steps, and 0.2 m/s steps
const BODY_A = [X, Z, 16, 16] as const, BODY_B = [V, V, 64, 64, 16, 64, 8] as const; // x, z, act, air | vx, vz, yaw, actT, tie or facing, wait, leg
const HEAD = [
  [3, 1000, 1000, 1000, 200, 11], // phase, steps since the snap, since the ball changed hands, since the whistle, wrap up time left and how hard
  [7000, 3000, 14000], [8000, 8000, 8000], // the ball: place in cm, velocity in cm/s
  [100000, 4, FIELD_PLAYERS + 1, TEAM_SIZE, 2, 3, 2, FIELD_PLAYERS, FIELD_PLAYERS], // random numbers used, ball mode, held, target, ball team, handoffs, passed, controlled
  [101, 101, 101, 201, 201, 4, 4], // stamina, throw power and lead, which kind of play so far, the plan
  [4, 14000, 7000, 3, 5, 2, 1000], // result: 0 none 1 down 2 incomplete, where, how, play, ball team, steps
] as const;
const pack = (v: readonly number[], size: readonly number[]): number => { let n = 0; for (let i = v.length - 1; i >= 0; i--) n = n * size[i]! + clamp(Math.round(v[i]!), 0, size[i]! - 1); return n; };
const unpack = (n: number, size: readonly number[]): number[] => size.map((s) => { const v = n % s; n = Math.floor(n / s); return v; });
const room = (size: readonly number[]): number => size.reduce((a, b) => a * b, 1);

export class FootballSim implements PlaySim, World {
  readonly bodies: readonly Body[];
  readonly ball: SimBall;
  phase: "set" | "live" | "dead" = "set";
  result: PlayResult | null = null;
  readonly los: number; readonly spotX: number;
  mode: BallMode = "held";
  ballTeam: 0 | 1 = 0;
  handoffs = 0;
  readonly carries: readonly number[];
  readonly ways: readonly (readonly { x: number; z: number }[] | null)[];
  readonly mark = new Int8Array(FIELD_PLAYERS).fill(-1);
  readonly poise: number;
  private steps = 0; private sinceSteps = 0; private deadSteps = 0;
  private wrapLeft = 0; // seconds until a wrapped up runner is down, 0 when nobody has him
  private plan: 0 | 1 | 2 | 3 = 0; // what the man on the pad has set out to do with a pass: 1 go up for it, 2 make sure of it, 3 throw it away. 0 keeps his stride
  private burst = false; // whoever has the ball is sprinting this step
  private hard = 0; // 0 to 1: how hard he was hit
  passed = false; private kind: "run" | "pass" | "interception" | "fumble" = "run";
  private power = 0; private leadX = 0; private leadZ = 0;
  private draws = 0; private roll: () => number;
  private left = 0; // time not stepped yet
  private latch: [Pad, Pad] = [{ ...IDLE_PAD }, { ...IDLE_PAD }]; // buttons pressed since the last step
  private ai: [Pad, Pad] = [{ ...IDLE_PAD }, { ...IDLE_PAD }];
  private fresh = true; // everyone has to choose again: a new play or a new snapshot
  private hands: [number, number] = [0, TEAM_SIZE + 3]; // by team: who the pad moves
  private wind: [number, number] = [1, 1];
  private events: SimEvent[] = [];

  constructor(readonly setup: PlaySetup) {
    this.roll = mulberry32(setup.seed);
    this.los = setup.on * YARD; this.spotX = setup.hashX; this.poise = this.rnd();
    const { offensePlay: op, defensePlay: dp, offense } = setup, spot = this.spotX, wide = HALF_W - 1;
    const make = (i: number, who: FootballPlayer, x: number, z: number): Body => {
      const team = i < TEAM_SIZE ? 0 : 1, over = who.ratings.speed - S.par;
      return { i, team, who, top: S.top[who.pos] + over * S.topPer, accel: (S.accel[who.pos] + over * S.accelPer) * (1 + (this.rnd() - 0.5) * 2 * S.startLuck), r: S.radius[who.pos], react: reactionOf(setup, team, team === 0 ? who.ratings.catch : who.ratings.cover, this.rnd()),
        x, z, homeX: x, homeZ: z, h: 0, yaw: team ? Math.PI : 0, speed: 0, act: "ready", actT: 0, facing: 0, vx: 0, vz: 0, air: 0, wait: 0, tie: -1, leg: 0, wx: 0, wz: 0, look: NaN };
    };
    const bodies: Body[] = [];
    op.line.forEach(([x, z], i) => bodies.push(make(i, setup.rosters[offense].offense[i]!, clamp(spot + x * YARD, -wide, wide), Math.max(-S.back + 1, this.los + z * YARD))));
    let lo = 0, hi = 0;
    for (const b of bodies) { lo = Math.min(lo, b.homeX - spot); hi = Math.max(hi, b.homeX - spot); }
    dp.line.forEach(([dx, dz], n) => {
      const job = dp.jobs[n]!, corner = n === 4 || n === 5;
      let x = spot + dx * YARD;
      const m = job.kind === "man" ? bodies[job.slot]! : null, inside = Math.abs((m?.homeX ?? spot) - spot) > 3 ? 0.4 : 0;
      if (m) x = m.homeX + (m.i === 1 ? S.backShade * YARD : -inside) * Math.sign(m.homeX - spot); // a step ahead of a back, who is quicker than he is
      else if (corner) x = spot + (n === 4 ? lo : hi); // over his man, or over the widest receiver
      bodies.push(make(n + TEAM_SIZE, setup.rosters[other(offense)].defense[n]!, clamp(x, -wide, wide), Math.min(GOAL + S.back - 1.5, this.los + dz * YARD)));
    });
    for (let i = TEAM_SIZE + 1; i < FIELD_PLAYERS; i++) for (let j = TEAM_SIZE; j < i; j++) if (hypot(bodies[i]!.x - bodies[j]!.x, bodies[i]!.z - bodies[j]!.z) < 1.5) bodies[i]!.homeZ = bodies[i]!.z += 2.2; // two called to one spot: one plays behind the other
    this.bodies = bodies;
    this.ball = { x: spot, y: S.ballR, z: this.los, vx: 0, vy: 0, vz: 0, held: 5, target: -1, land: null }; // the left tackle snaps it
    this.carries = op.jobs.flatMap((j, i) => (j.kind === "carry" ? [i] : [])).sort((a, b) => a - b);
    this.ways = bodies.map((b, i) => { const j = i < TEAM_SIZE ? op.jobs[i]! : null; return j?.kind === "route" ? routeOf(b.homeX, b.homeZ, Math.sign(op.line[i]![0]) || 1, j.steps) : null; });
    for (const b of bodies) this.pose(b);
  }

  get players(): readonly Body[] { return this.bodies; }
  get t(): number { return this.steps * DT; }
  get since(): number { return this.sinceSteps * DT; }
  get controlled(): readonly [number, number] { return this.setup.offense ? [this.hands[1], this.hands[0]] : [this.hands[0], this.hands[1]]; }
  get stamina(): readonly [number, number] { return this.setup.offense ? [this.wind[1], this.wind[0]] : [this.wind[0], this.wind[1]]; }
  get blocked(): readonly [boolean, boolean] { const [a, b] = this.controlled; return [this.bodies[a]!.tie >= 0, this.bodies[b]!.tie >= 0]; }
  readonly rnd = (): number => { this.draws++; return this.roll(); };
  drain(): SimEvent[] { const e = this.events; this.events = []; return e; }

  step(dt: number, pads: Pads): void {
    // A button pressed between two steps still counts, and only once.
    for (const side of [0, 1] as const) {
      const p = pads[side], l = this.latch[side];
      if (!p) { l.action = l.hit = l.dive = l.swap = false; l.throwTo = -1; continue; }
      l.action ||= p.action; l.hit ||= p.hit; l.dive ||= p.dive; l.swap ||= p.swap;
      if (RECEIVERS[p.throwTo] !== undefined) { l.throwTo = p.throwTo; l.power = p.power; }
      l.mx = p.mx || 0; l.mz = p.mz || 0; l.sprint = p.sprint;
    }
    this.left = Math.min(S.frameSec, this.left + (dt > 0 ? dt : 0));
    while (this.left > DT - 1e-9) {
      this.left -= DT;
      this.tick(pads[0] ? this.latch[0] : null, pads[1] ? this.latch[1] : null);
      for (const l of this.latch) { l.action = l.hit = l.dive = l.swap = false; l.throwTo = -1; }
    }
  }

  private tick(home: Pad | null, away: Pad | null): void {
    const mine = this.setup.offense ? away : home, theirs = this.setup.offense ? home : away;
    if (this.phase === "set") { this.lineUp(mine, theirs); return; }
    if (this.phase === "dead") { this.deadSteps = Math.min(999, this.deadSteps + 1); this.after(); return; }
    this.steps++; this.sinceSteps = Math.min(999, this.sinceSteps + 1);
    const think = this.fresh || this.steps % A.every === 0;
    this.fresh = this.burst = false;
    if (think) markBlocks(this);
    for (const b of this.bodies) { if (b.team) thinkDefense(this, b); else thinkOffense(this, b); }
    this.drive(0, mine, think); this.drive(1, theirs, think);
    this.blocks();
    this.move();
    this.flight();
    if (this.phase === "live") this.mesh();
    if (this.phase === "live") this.tackles();
    if (this.phase === "live") this.lines();
    for (const b of this.bodies) this.pose(b);
    this.carryBall();
    if (this.phase === "live" && this.t >= S.maxSec) this.whistle("tackle");
  }

  /** Before the snap: the offense holds still, a person on defense may walk his man around on his own side. */
  private lineUp(mine: Pad | null, theirs: Pad | null): void {
    if (theirs) {
      const b = this.bodies[this.hands[1]]!;
      if (theirs.swap) this.swap(1, theirs.mx, theirs.mz);
      b.wx = theirs.mx * b.top * 0.5; b.wz = theirs.mz * b.top * 0.5;
      this.accelerate(b);
      const least = this.los + (b.i < TEAM_SIZE + 2 ? S.lineUp.front : S.lineUp.back);
      b.x = clamp(b.x + b.vx * DT, -HALF_W, HALF_W); b.z = clamp(b.z + b.vz * DT, least, GOAL + S.back);
      if (b.z === least) b.vz = 0; // as close as he may: no running start from there
      b.homeX = b.x; b.homeZ = b.z;
    }
    for (const b of this.bodies) this.pose(b);
    if (!mine?.action) return;
    this.phase = "live"; this.steps = this.sinceSteps = 0;
    this.ball.held = 0;
    this.events.push({ kind: "snap" });
  }

  // Pads

  /** A team's controlled player does what its pad says, whether a person or the AI filled it in. */
  private drive(team: 0 | 1, human: Pad | null, think: boolean): void {
    const q = this.ball, attack = this.ballTeam === team;
    // Who the pad moves: whoever has the ball, else the man a pass is about to reach, else as it was.
    const next = attack && this.mode === "held" ? q.held : attack && this.mode === "pass" && q.target >= 0 && q.land!.t < 0.6 ? q.target : this.hands[team];
    if (next !== this.hands[team]) this.take(team, next);
    if (human?.swap && !attack) this.swap(team, human.mx, human.mz);
    const b = this.bodies[this.hands[team]]!;
    if (this.mode === "pass" && attack && q.target >= 0) {
      const r = this.bodies[q.target]!, near = q.land!.t < A.hands.sec;
      if (this.plan === 0) this.plan = human ? (human.action ? 1 : human.hit ? 2 : 0) : near ? catchStyle(this, r) : 0; // a key pressed any time in the flight counts
      if (this.plan === 1 && near && r.air <= 0 && r.act !== "down") { r.air = DT; this.act(r, "catch"); } // but he only leaves the ground to be at his height when it comes
    }
    if (!human) {
      if (this.mode !== "held" || q.held !== b.i) { for (const o of this.bodies) if (o.team === team) this.defenderMove(o); return; }
      const pad = this.ai[team];
      pad.action = pad.hit = pad.dive = pad.sprint = false; pad.throwTo = -1;
      if (inPocket(this) || (b.i === 0 && this.passed)) quarterback(this, b, pad, think); else runner(this, b, pad, DT, think);
      this.obey(b, pad);
      return;
    }
    for (const o of this.bodies) if (o.team === team && o !== b) this.defenderMove(o);
    // While a pass is on its way the receiver finds the ball by himself. The keys held then are obeyed from the first step he has it.
    if (!(this.mode === "pass" && attack)) this.obey(b, human);
  }

  private take(team: 0 | 1, i: number): void { this.hands[team] = i; this.wind[team] = 1; }
  /** To the teammate closest to the ball, or with a direction held to the closest one that way. */
  private swap(team: 0 | 1, mx = 0, mz = 0): void {
    const now = this.bodies[this.hands[team]]!, n = hypot(mx, mz), aimed = n > 0.3, from = aimed ? now : this.ball;
    let best = -1, d = Infinity;
    for (const b of this.bodies) {
      if (b.team !== team || b === now || b.act === "down") continue;
      const dx = b.x - from.x, dz = b.z - from.z, q = hypot(dx, dz);
      if (q < d && !(aimed && dx * mx + dz * mz < S.swapCos * q * n)) { d = q; best = b.i; }
    }
    if (best >= 0) this.take(team, best); else if (aimed) this.swap(team);
  }

  private obey(b: Body, p: Readonly<Pad>): void {
    const n = hypot(p.mx, p.mz), len = n > 1 ? 1 / n : 1, wind = this.wind[b.team], sprint = p.sprint && wind > 0.02 && n > 0.1, holds = this.mode === "held" && this.ball.held === b.i, up = holds && b.air > 0; // still coming down with a catch
    if (holds) this.burst = sprint;
    const v = b.top * (sprint ? 1 : S.cruise);
    this.wind[b.team] = clamp(wind + (sprint ? -DT / S.drainSec : DT / S.restSec), 0, 1);
    b.wx = up ? b.vx : p.mx * len * v; b.wz = up ? b.vz : p.mz * len * v; b.look = NaN;
    if (b.act === "down" || b.act === "dive") return;
    if (b.i === 0 && inPocket(this) && holds) {
      if (n < 0.8 || p.mz < 0.3) b.look = b.act === "throw" && this.ball.target >= 0 ? Math.atan2(this.bodies[this.ball.target]!.x - b.x, this.bodies[this.ball.target]!.z - b.z) : 0; // eyes down the field
      if (p.throwTo >= 0 && b.act !== "throw" && !this.passed && this.wrapLeft <= 0 && this.t > S.snapSec) {
        this.ball.target = RECEIVERS[p.throwTo]!; this.power = Number.isFinite(p.power) ? clamp(p.power, 0, 1) : 1; this.leadX = p.mx * len; this.leadZ = p.mz * len;
        this.act(b, "throw");
      } else if (p.dive && b.act !== "throw" && !this.passed && this.wrapLeft <= 0 && this.t > S.snapSec) { this.plan = 3; this.ball.target = -1; this.act(b, "throw"); }
      return;
    }
    if (holds) {
      const T = S.tackle;
      if (this.wrapLeft > 0 || up) return;
      if (p.dive) this.lunge(b, "dive");
      else if (p.hit || p.action) {
        const early = b.wait > 0, keep = early ? T.stumble : T.moveKeep;
        b.wait = T.moveSec; b.vx *= keep; b.vz *= keep;
        if (early) return; // not over the last one yet
        this.act(b, p.hit ? "stiffArm" : "juke");
        if (!p.hit) b.vx += Math.cos(b.yaw) * Math.sign(p.mx || 1) * T.sidestep;
      }
    } else if (this.ballTeam !== b.team) {
      if (b.tie >= 0) { if (p.hit || p.action) this.shed(b, p.hit); return; }
      const air = this.mode === "pass";
      if (p.action) this.jump(b, air ? "catch" : "swat"); else if (p.hit && air) this.jump(b, "swat");
      if (b.wait <= 0) { if (p.dive) this.lunge(b, "dive"); else if (p.hit && !air) this.lunge(b, "tackle"); }
    }
  }

  private defenderMove(b: Body): void {
    if (b.team === this.ballTeam) return;
    if (b.tie >= 0) { if (b.act === "block" && b.actT >= S.shed.soonSec && this.rnd() < shedRate(this, b.team) * DT) this.shed(b, b.who.ratings.strength >= b.who.ratings.speed); return; }
    const m = tacklerMove(this, b, DT);
    if (m === "pick" || m === "knock") this.jump(b, m === "pick" ? "catch" : "swat"); else if (m) this.lunge(b, m === "hit" ? "tackle" : "dive");
  }

  /** catch: he goes for the interception, and is on the ground if he does not get it. swat: he only knocks it down. */
  private jump(b: Body, act: "catch" | "swat"): void { if (b.air > 0 || b.tie >= 0 || b.act === "down") return; b.air = DT; this.act(b, act); }
  /** A blocked man works at getting loose: by power, or by quickness. Too soon after they met or after the last try, and the blocker only gets a better hold. */
  private shed(b: Body, power: boolean): void {
    if (b.act === "stiffArm" || b.act === "juke") return; // still at it
    const H = S.shed, r = b.who.ratings, skill = ((power ? r.strength : r.speed) + r.rush) / 2 - this.bodies[b.tie]!.who.ratings.block;
    b.wait = b.act === "block" && b.actT >= H.soonSec ? Math.max(0, b.wait - clamp(H.mid + k(skill, H.k), H.least, H.most)) : b.wait + H.cost;
    this.act(b, power ? "stiffArm" : "juke");
  }
  /** Throws himself the way he is going, or at the man with the ball. */
  private lunge(b: Body, act: "dive" | "tackle"): void {
    const L = S.lunge, c = this.mode === "held" && this.ball.held !== b.i ? this.bodies[this.ball.held]! : null, near = c && hypot(c.x - b.x, c.z - b.z) < L.aimM;
    const a = near ? Math.atan2(c.x + c.vx * L.lead - b.x, c.z + c.vz * L.lead - b.z) : b.speed > 1 ? Math.atan2(b.vx, b.vz) : b.yaw, v = act === "dive" ? b.top * L.dive : Math.max(b.speed, b.top * L.hit);
    b.vx = lerp(b.vx, Math.sin(a) * v, L.turn); b.vz = lerp(b.vz, Math.cos(a) * v, L.turn);
    this.act(b, act);
  }

  private act(b: Body, a: Act): void { b.act = a; b.actT = 0; }

  // Bodies

  private accelerate(b: Body): void {
    const dx = b.wx - b.vx, dz = b.wz - b.vz, d = hypot(dx, dz);
    if (d < 1e-6) return;
    const s = hypot(b.vx, b.vz), cut = s > 0.1 ? (1 - (dx * b.vx + dz * b.vz) / (d * s)) / 2 : 0; // 0 speeding up straight ahead, 1 stopping
    const runs = this.mode === "held" && this.ball.held === b.i && !inPocket(this), m = Math.min(1, (lerp(b.accel * (1 - S.fade * Math.min(1, s / b.top)), runs ? lerp(S.carryBrake[0], S.carryBrake[1], clamp(s / b.top * 2 - 1, 0, 1)) : S.brake, cut) * DT) / d);
    b.vx += dx * m; b.vz += dz * m;
  }

  private move(): void {
    const T = S.tackle;
    for (const b of this.bodies) {
      if (b.act === "down") { b.wx = b.wz = 0; }
      else if (b.act === "dive") { b.wx = b.vx; b.wz = b.vz; }
      else if (b.act === "throw" && this.ball.held === b.i) { b.wx *= 0.5; b.wz *= 0.5; }
      if (this.wrapLeft > 0 && this.ball.held === b.i) { b.wx = b.wz = 0; const m = Math.max(0, 1 - T.drag * DT); b.vx *= m; b.vz *= m; } else this.accelerate(b);
      b.x += b.vx * DT; b.z += b.vz * DT;
      b.wait = Math.max(0, b.wait - DT);
      if (b.air > 0) b.air = b.air + DT > S.hopSec ? 0 : b.air + DT;
      b.h = this.hop(b.air);
    }
    this.apart();
    const mx = HALF_W + 2.5, lo = -S.back - 2.5, hi = GOAL + S.back + 2.5;
    for (const b of this.bodies) {
      if (b.x < -mx || b.x > mx) { b.x = clamp(b.x, -mx, mx); b.vx = 0; }
      if (b.z < lo || b.z > hi) { b.z = clamp(b.z, lo, hi); b.vz = 0; }
      b.speed = hypot(b.vx, b.vz);
      const to = !Number.isNaN(b.look) ? b.look : b.speed > 0.8 ? Math.atan2(b.vx, b.vz) : b.yaw, turn = wrap(to - b.yaw);
      if (b.act !== "down") b.yaw = wrap(b.yaw + clamp(turn, -S.turn * DT, S.turn * DT));
    }
  }
  private hop(air: number): number { const u = air / S.hopSec; return 4 * S.hopH * u * (1 - u); }

  /** Two bodies cannot be in one place: they push apart, the lighter one more, and lose the speed they ran into each other with. */
  private apart(): void {
    for (let i = 0; i < FIELD_PLAYERS - 1; i++) {
      const a = this.bodies[i]!;
      if (a.act === "down") continue;
      for (let j = i + 1; j < FIELD_PLAYERS; j++) {
        const b = this.bodies[j]!, dx = b.x - a.x, dz = b.z - a.z;
        if (dx > 1 || dx < -1 || dz > 1 || dz < -1 || b.act === "down") continue;
        // A man who has just beaten his block slips by it, and so does a runner by the quarterback who hands it to him.
        const slip = j < TEAM_SIZE && this.carries.includes(j) && (i === 0 || this.carries.includes(i)) ? S.slip.mesh : i < TEAM_SIZE && j >= TEAM_SIZE && ((a.wait > 0 && a.i !== this.ball.held && !this.ways[i]) || (b.wait > 0 && this.ballTeam === 1)) ? S.slip.beaten : 1, need = (a.r + b.r) * slip, d = hypot(dx, dz);
        if (d >= need || d < 1e-6) continue;
        const ux = dx / d, uz = dz / d, push = Math.min(S.pushMax, (need - d) * S.pushTurf), share = b.who.weightKg / (a.who.weightKg + b.who.weightKg);
        a.x -= ux * push * share; a.z -= uz * push * share; b.x += ux * push * (1 - share); b.z += uz * push * (1 - share);
        const v = (b.vx - a.vx) * ux + (b.vz - a.vz) * uz;
        if (v < 0) { const m = v * S.bump; a.vx += ux * m * share; a.vz += uz * m * share; b.vx -= ux * m * (1 - share); b.vz -= uz * m * (1 - share); }
      }
    }
  }

  // Blocks

  private untie(b: Body): void { if (b.tie >= 0) { this.bodies[b.tie]!.tie = -1; b.tie = -1; } }

  /** Locks up blockers with the men in front of them, moves each pair by who is stronger, and lets the defender loose when his time is up. */
  private blocks(): void {
    const B = S.block, team = this.ballTeam, from = team ? TEAM_SIZE : 0, g = heading(this), pocket = inPocket(this), pass = this.mode === "pass";
    const fx = pass ? this.ball.land!.x : this.ball.x, fz = pass ? this.ball.land!.z : this.ball.z;
    const runs = this.carries[Math.max(0, this.handoffs - 1)], gap = runs === undefined || team ? null : offenseJob(this, runs), hole = gap?.kind === "carry" && this.ball.z < this.los + 1 ? this.spotX + gap.dx * YARD : null;
    if (this.mode === "loose" || this.mode === "missed") { for (const b of this.bodies) b.tie = -1; return; }
    for (let i = from; i < from + TEAM_SIZE; i++) {
      const b = this.bodies[i]!, m = this.mark[i]!, job = team ? null : offenseJob(this, i).kind;
      if (b.tie < 0) {
        if (m < 0 || b.wait > 0 || (pass && this.ways[i]) || i === this.ball.held || i === this.ball.target || b.act === "down" || (b.act !== "ready" && b.act !== "stance" && b.act !== "run" && b.act !== "block")) continue;
        const d = this.bodies[m]!, dx = d.x - b.x, dz = d.z - b.z;
        if (d.tie >= 0 || d.act === "down" || d.act === "dive" || hypot(dx, dz) > B.reach || dx * (fx - b.x) + dz * (fz - b.z) > B.front * hypot(dx, dz) * hypot(fx - b.x, fz - b.z) && !(job === "runBlock" && pocket)) continue; // from the front, not in the back
        b.tie = m; d.tie = i;
        const [lo, hi] = pocket && job === "passBlock" && runs === undefined ? B.pass : hole === null ? B.open : m >= TEAM_SIZE + 2 && !team ? B.fill : B.run;
        d.wait = lerp(lo, hi, this.rnd()) * Math.exp(k(b.who.ratings.block - (d.who.ratings.rush + d.who.ratings.strength) / 2, B.k)) * (job === "passBlock" && pocket && this.t > B.againFrom && !covers(this, m) ? B.again : 1); // whoever picks up a rusher who is already loose does not hold him for long
      }
      const d = this.bodies[b.tie]!, dx = d.x - b.x, dz = d.z - b.z, dist = hypot(dx, dz) || 1, better = b.who.ratings.block + b.who.ratings.strength - d.who.ratings.rush - d.who.ratings.strength;
      if (dist > B.lose || d.wait <= 0) { this.untie(b); if (dist <= B.lose) b.wait = B.beatenSec; continue; }
      if (runs !== undefined && !team && this.burst && !pocket && this.ball.z < this.los) d.wait = Math.max(0, d.wait - DT * (B.rushed - 1)); // a runner in a hurry gives his blockers away
      if (pocket && Math.abs(headed(this) - this.spotX) > A.edge.box && (headed(this) - d.x) * (d.x - b.x) > 0) d.wait = Math.max(0, d.wait - DT * B.outside); // the ball is outside them, and he is on that side
      let vx: number, vz: number;
      if (job === "passBlock" && runs === undefined && (pocket || pass)) { // the rusher works toward the quarterback, around the blocker
        const q = this.bodies[0]!, gx = q.x - d.x, gz = q.z - d.z, gd = hypot(gx, gz) || 1, v = Math.max(B.driftMin, B.passDrift - k(better, B.driftK));
        vx = gx / gd * v; vz = gz / gd * v;
        const px = d.x + lerp(-dx / dist, gx / gd, B.around) * B.hold, pz = d.z + lerp(-dz / dist, gz / gd, B.around) * B.hold;
        b.wx = vx + (px - b.x) * B.stick; b.wz = vz + (pz - b.z) * B.stick;
      } else { // driven off the ball
        const v = Math.max(B.driftMin, B.runDrift + k(better, B.driftK));
        const side = hole === null ? 0 : clamp((d.x - hole) / B.holeM, -1, 1) || 1; // and away from the hole the run is meant for
        vx = dx / dist * v * B.ahead + side * v * B.part; vz = dz / dist * v * B.ahead + g * v * B.ahead;
        b.wx = vx + (dx - dx / dist * B.hold) * B.stick; b.wz = vz + (dz - dz / dist * B.hold) * B.stick;
      }
      d.wx = vx; d.wz = vz;
      b.look = Math.atan2(dx, dz); d.look = Math.atan2(-dx, -dz);
    }
  }

  // The ball

  private hold(b: Body, out: { x: number; y: number; z: number }): void {
    const H = S.hold, sn = Math.sin(b.yaw), cs = Math.cos(b.yaw), low = b.act === "down" || b.act === "dive", up = b.act === "throw" && this.ball.target >= 0 ? Math.min(1, b.actT / S.releaseSec) : 0;
    out.x = b.x + sn * H.ahead + cs * H.side; out.z = b.z + cs * H.ahead - sn * H.side; out.y = low ? 0.25 : lerp(H.y, S.pass.fromY, up) + b.h;
  }

  /** Moves a held ball with whoever has it, by way of the snap. */
  private carryBall(): void {
    const q = this.ball;
    if (this.mode !== "held" || this.phase === "dead" && this.result?.kind === "incomplete") return;
    this.hold(this.bodies[q.held]!, q);
    q.vx = this.bodies[q.held]!.vx; q.vz = this.bodies[q.held]!.vz; q.vy = 0;
    if (this.t < S.snapSec && q.held === 0) { const u = this.t / S.snapSec; q.x = lerp(this.spotX, q.x, u); q.y = lerp(S.ballR, q.y, u) + Math.sin(u * Math.PI) * 0.25; q.z = lerp(this.los, q.z, u); }
  }

  private flight(): void {
    const q = this.ball, b = this.bodies[0]!;
    if (this.mode === "held") {
      if (this.plan === 3 && b.act === "throw" && q.held === 0 && b.actT + DT / 2 >= S.releaseSec) { if (b.z <= this.los && this.wrapLeft <= 0) this.toss(b); else this.plan = 0; return; }
      if (b.act === "throw" && q.held === 0 && q.target >= 0 && b.actT + DT / 2 >= S.releaseSec) { if (b.z <= this.los && this.wrapLeft <= 0) this.release(b); else q.target = -1; }
      return;
    }
    q.x += q.vx * DT; q.z += q.vz * DT; q.y += q.vy * DT - 0.5 * S.pass.g * DT * DT; q.vy -= S.pass.g * DT;
    if (this.mode === "pass") {
      const P = S.pass, root = q.vy * q.vy + 2 * P.g * (q.y - P.catchY), l = q.land!;
      l.t = root <= 0 ? 0 : Math.max(0, (q.vy + Math.sqrt(root)) / P.g);
      if (l.t > DT / 2) { this.lane(); this.reachUp(); return; }
      this.arrive();
      return;
    }
    if (q.y < S.ballR) {
      if (this.mode === "missed") { q.y = S.ballR; this.end({ kind: "incomplete", sec: this.t }); return; }
      q.y = S.ballR; q.vy = Math.abs(q.vy) > 0.6 ? -q.vy * S.fumble.bounce : 0; q.vx *= 0.7; q.vz *= 0.7;
    }
    if (this.mode === "loose") this.scramble();
  }

  /** Throws it over the nearest sideline, where nobody can catch it. */
  private toss(b: Body): void {
    const q = this.ball, P = S.pass, side = Math.sign(b.x || 1);
    this.hold(b, q);
    const t = P.awaySec, x = side * (HALF_W + P.awayM), z = b.z + (HALF_W - Math.abs(b.x)) * P.awayUp;
    q.vx = (x - q.x) / t; q.vz = (z - q.z) / t; q.vy = (0.5 * P.g * t * t - q.y) / t;
    q.held = -1; q.target = -1; q.land = null; this.mode = "missed"; this.passed = true; this.plan = 0; this.sinceSteps = 0;
    this.events.push({ kind: "throw", who: 0, power: 0 });
  }

  private release(b: Body): void {
    const q = this.ball, P = S.pass, E = S.error, r = b.who.ratings.throw, to: Throw = { x: 0, z: 0, t: 0 };
    aimPass(this, q.target, this.power, this.leadX, this.leadZ, to);
    this.hold(b, q);
    let near = Infinity;
    for (let i = TEAM_SIZE; i < FIELD_PLAYERS; i++) { const d = this.bodies[i]!; if (d.tie < 0 && d.act !== "down") near = Math.min(near, hypot(d.x - b.x, d.z - b.z)); }
    const d = hypot(to.x - q.x, to.z - q.z), hurried = clamp(1 - (near - 0.8) / E.pressM, 0, 1);
    const off = (E.base + d * E.perM + d * d * E.long + hurried * E.pressure + b.speed * E.move + this.power * E.bullet) * Math.exp(k(S.par - r, E.k)) * throwSkill(this);
    const a = this.rnd() * TAU, far = (this.rnd() + this.rnd()) * off; // most land close, a few well off
    to.x += Math.sin(a) * far; to.z += Math.cos(a) * far;
    q.vx = (to.x - q.x) / to.t; q.vz = (to.z - q.z) / to.t; q.vy = (P.catchY - q.y + 0.5 * P.g * to.t * to.t) / to.t;
    q.land = to; q.held = -1; this.mode = "pass"; this.passed = true; this.plan = 0; this.sinceSteps = 0;
    for (const o of this.bodies) if (o.team === 1) o.wait = o.tie >= 0 ? o.wait : 0;
    this.events.push({ kind: "throw", who: 0, power: this.power });
  }

  /** A defender with his hands up under a pass can knock it down on its way. */
  private lane(): void {
    const q = this.ball, L = S.lane;
    for (let i = TEAM_SIZE; i < FIELD_PLAYERS; i++) {
      const b = this.bodies[i]!, y = q.y - b.h;
      if ((b.act !== "swat" && b.act !== "catch") || b.air <= 0 || b.wait > 0 || y < L.low || y > L.high || hypot(q.x - b.x, q.z - b.z) > L.reach) continue;
      b.wait = L.againSec;
      const how = S.catch[b.act], r = this.rnd(), pick = L.pick * how.pick * Math.exp(k(b.who.ratings.catch - S.par, S.catch.k * 2));
      if (r < pick) { this.catchIt(b); return; }
      if (r < pick + L.swat * how.contest) { this.miss(b, "swat"); return; }
    }
  }

  /** Hands go up just before the ball comes. */
  private reachUp(): void {
    const q = this.ball, b = q.target >= 0 ? this.bodies[q.target]! : null;
    if (!b || q.land!.t > S.reachSec || b.act === "catch" || b.act === "down" || hypot(q.land!.x - b.x - b.vx * q.land!.t, q.land!.z - b.z - b.vz * q.land!.t) > S.catch.reach + 0.6) return;
    this.act(b, "catch");
  }

  /** The ball is there: who has the better of it decides between a catch, a drop, a swat and an interception. */
  private arrive(): void {
    const q = this.ball, C = S.catch;
    const own = this.plan === 1 && this.bodies[Math.max(0, q.target)]!.air > 0 ? C.up : this.plan === 2 ? C.secure : C.stride;
    let rec: Body | null = null, rd: number = C.reach, def: Body | null = null, dd: number = C.defend;
    for (const b of this.bodies) {
      if (b.act === "down") continue;
      const d = hypot(b.x - q.x, b.z - q.z) - (b.i === q.target ? C.mine : 0);
      if (b.team === 0) { if (b.i >= 1 && b.i < 5 && d < rd) { rd = Math.max(0, d); rec = b; } } else if (b.tie < 0 && d < dd) { dd = d; def = b; }
    }
    const how = def?.act === "catch" ? C.catch : def?.act === "swat" ? C.swat : C.idle, skill = def ? Math.exp(k((def.who.ratings.cover + def.who.ratings.catch) / 2 - S.par, C.k * C.defendK)) : 0;
    const contest = def ? clamp(C.close - dd / C.defend, 0, 1) * skill : 0, broken = contest * how.contest * (def?.act === "swat" ? own.swat : own.contest);
    const inside = rec && Math.abs(rec.x) < HALF_W - 0.1 && rec.z < GOAL + S.back - 0.1;
    const pick = def && Math.abs(def.x) < HALF_W ? contest * how.pick * own.pick * (rec ? C.pick * (dd < rd ? C.pickNear : C.pickFar) : C.pickAlone) : 0;
    const got = rec && inside ? clamp((C.base + own.base + k(rec.who.ratings.catch - S.par, C.k)) * (1 - C.far * (rd / C.reach) ** 2) * (1 - C.contest * broken) - C.hard * this.power, 0, 0.99) : 0;
    const r = this.rnd();
    if (def && r < pick) this.catchIt(def);
    else if (rec && r < pick + (1 - pick) * got) this.catchIt(rec);
    else if (def && broken > C.swatAt) this.miss(def, "swat");
    else this.miss(rec, "drop");
  }

  private miss(b: Body | null, how: "drop" | "swat"): void {
    const q = this.ball;
    if (b) { this.act(b, how); this.events.push({ kind: how, who: b.i }); if (how === "swat" && b.air <= 0) b.air = DT; }
    if (b) { const bend = (this.rnd() - 0.5) * 4; q.vx = q.vx * 0.25 + bend; q.vz *= 0.25; q.vy = 1.5; }
    this.mode = "missed"; q.target = -1; q.land = null; this.sinceSteps = 0;
  }

  private catchIt(b: Body): void {
    const q = this.ball, pick = b.team !== this.ballTeam;
    this.kind = pick ? "interception" : "pass";
    this.give(b);
    const own = !pick && b.team === 0 ? this.plan : 0;
    this.plan = 0;
    if (own === 2) { b.vx *= S.catch.secure.keep; b.vz *= S.catch.secure.keep; this.act(b, "dive"); } else if (b.act !== "catch") this.act(b, "catch"); // he goes down with it
    if (own === 1) { b.vx *= S.catch.up.keep; b.vz *= S.catch.up.keep; }
    this.events.push({ kind: pick ? "interception" : "catch", who: b.i });
    q.target = -1; q.land = null;
  }

  /** The ball changes hands. */
  private give(b: Body): void {
    this.untie(b);
    b.wait = 0;
    this.ball.held = b.i; this.ball.target = -1; this.ball.land = null; this.mode = "held"; this.sinceSteps = 0; this.fresh = true;
    if (b.team !== this.ballTeam) {
      for (const o of this.bodies) { o.tie = -1; o.wait = 0; }
      this.ballTeam = b.team;
      this.swap(b.team ? 0 : 1); // the ones chasing now get their closest man
    }
    this.take(b.team, b.i);
  }

  /** Handoffs happen by themselves when the runner comes by. */
  private mesh(): void {
    const next = this.carries[this.handoffs], q = this.ball;
    if (next === undefined || this.mode !== "held" || this.ballTeam !== 0 || this.passed || this.wrapLeft > 0 || this.t < S.mesh.sec) return;
    const from = this.bodies[q.held]!, b = this.bodies[next]!;
    if (from.z > this.los || b.z > this.los || b.act === "down" || hypot(from.x - b.x, from.z - b.z) > S.mesh.reach) return;
    if (q.held !== (this.handoffs ? this.carries[this.handoffs - 1] : 0) || (offenseJob(this, 6).kind === "passBlock" && this.t < S.mesh.drawSec)) return;
    this.handoffs++;
    this.act(from, "handoff");
    this.give(b);
    this.events.push({ kind: "handoff", who: next });
  }

  // Tackles

  private tackles(): void {
    const q = this.ball, T = S.tackle;
    if (this.mode !== "held") return;
    const c = this.bodies[q.held]!, from = c.team ? 0 : TEAM_SIZE;
    if (c.act === "dive" && c.actT > S.act.dive * 0.7) { this.whistle("tackle"); this.fall(c, c.yaw + Math.PI); return; }
    let near = 0;
    for (let i = from; i < from + TEAM_SIZE; i++) { const b = this.bodies[i]!; if (b.act !== "down" && b.tie < 0 && hypot(b.x - c.x, b.z - c.z) < T.gangM) near++; }
    if (this.wrapLeft > 0) {
      for (let i = from; i < from + TEAM_SIZE; i++) { const b = this.bodies[i]!; if (b.act !== "down" && b.act !== "tackle" && b.tie < 0 && hypot(b.x - c.x, b.z - c.z) < T.reach) this.act(b, "tackle"); } // the pile
      this.wrapLeft -= DT;
      if (this.wrapLeft <= 0) this.bringDown(c, from);
      return;
    }
    for (let i = from; i < from + TEAM_SIZE; i++) {
      const b = this.bodies[i]!, dx = c.x - b.x, dz = c.z - b.z, d = hypot(dx, dz) || 0.01;
      const diving = b.act === "dive", hitting = b.act === "tackle" && b.actT < 0.3;
      if (d > T.reach + T.dive || b.act === "down") continue;
      if (b.tie >= 0) { if (d < T.blockedM && this.rnd() < T.blocked * DT) { this.untie(b); this.wrapUp(c, b, 0.1); return; } continue; } // an arm out of a block
      if (b.wait > 0 || d > T.reach + (diving ? T.dive : hitting ? T.hit : 0)) continue;
      const closing = Math.max(0, ((b.vx - c.vx) * dx + (b.vz - c.vz) * dz) / d), front = (dx * c.vx + dz * c.vz) / (d * (c.speed || 1)); // front: -1 head on, 1 from behind
      const r = b.who.ratings, o = c.who.ratings, juked = c.act === "juke", stiff = c.act === "stiffArm" && front < 0.6;
      const p = (T.base + (hitting ? T.hitP : 0) + (diving ? T.diveP : 0) + k((r.tackle * 2 + r.strength - o.carry * 2 - o.strength) / 3, T.k) - Math.max(0, front) * T.behind) * (juked ? T.juke : stiff ? T.stiff : 1) + (near - 1) * T.gang + (c.wait > 0 && !juked && !stiff ? T.off : 0);
      if (this.rnd() < Math.min(T.most, p)) { this.wrapUp(c, b, clamp(closing / T.hardV * T.safeHard + (hitting ? T.hitHard : 0), 0, 1)); return; }
      this.events.push({ kind: "broken", who: c.i, by: b.i });
      c.vx *= T.slow; c.vz *= T.slow;
      b.wait = T.againSec; b.vx *= 0.5; b.vz *= 0.5;
      const falls = diving || hitting || stiff || juked;
      if (falls) this.fall(b, Math.atan2(dx, dz)); else this.act(b, "tackle");
      b.actT = falls ? S.act.down - T.stumbleSec : 0.3;
      return;
    }
  }

  private wrapUp(c: Body, b: Body, hard: number): void {
    this.wrapLeft = lerp(S.tackle.wrapSec, S.tackle.hardSec, hard); this.hard = hard;
    c.facing = Math.atan2(b.x - c.x, b.z - c.z);
    c.vx = lerp(c.vx, (c.vx + b.vx) / 2, 0.4 + hard * 0.6); c.vz = lerp(c.vz, (c.vz + b.vz) / 2, 0.4 + hard * 0.6);
    this.act(b, "tackle");
    if (c.i === 0 && c.act === "throw") { this.act(c, "ready"); this.ball.target = -1; this.plan = 0; }
    this.events.push({ kind: "tackle", who: c.i, by: b.i, hard });
  }

  private fall(b: Body, from: number): void { this.untie(b); b.air = 0; b.facing = wrap(from); this.act(b, "down"); }

  private bringDown(c: Body, from: number): void {
    const F = S.fumble, sack = c.i === 0 && inPocket(this);
    this.wrapLeft = 0;
    const out = this.rnd() < Math.max(0.002, F.base + F.hard * this.hard + (sack ? F.sack : 0) + (this.wind[c.team] < F.tiredAt && this.hands[c.team] === c.i ? F.tired : 0) - k(c.who.ratings.carry - S.par, F.k));
    if (!out) this.whistle("tackle");
    this.fall(c, c.facing);
    for (let i = from; i < from + TEAM_SIZE; i++) { const b = this.bodies[i]!; if (b.act === "tackle") this.fall(b, Math.atan2(c.x - b.x, c.z - b.z) + Math.PI); }
    if (!out) return;
    const q = this.ball, a = this.rnd() * TAU;
    this.mode = "loose"; q.held = -1; q.target = -1; this.sinceSteps = 0; this.fresh = true;
    q.y = 0.8; q.vx = c.vx * 0.5 + Math.sin(a) * F.out; q.vz = c.vz * 0.5 + Math.cos(a) * F.out; q.vy = F.up;
    this.events.push({ kind: "fumble", who: c.i });
  }

  /** A loose ball belongs to the first one to reach it: with others around he falls on it, alone he picks it up and runs. */
  private scramble(): void {
    const q = this.ball, F = S.fumble;
    if (this.since < F.soonSec || q.y > F.grabY) return;
    let best: Body | null = null, d: number = F.grabM;
    for (const b of this.bodies) { const n = hypot(b.x - q.x, b.z - q.z); if (n < d && b.act !== "down") { d = n; best = b; } }
    if (!best) return;
    if (best.team !== this.ballTeam) this.kind = "fumble";
    this.give(best);
    this.events.push({ kind: "recover", who: best.i });
    const b = best;
    if (this.bodies.some((o) => o.team !== b.team && o.act !== "down" && hypot(o.x - b.x, o.z - b.z) < F.scoopM)) { this.carryBall(); this.whistle("tackle"); this.fall(b, b.yaw + Math.PI); }
  }

  /** The sidelines and the goal lines. */
  private lines(): void {
    const q = this.ball;
    if (this.mode === "loose") { if (Math.abs(q.x) > HALF_W || q.z < -S.back || q.z > GOAL + S.back) this.whistle("out"); return; }
    if (this.mode !== "held") return;
    const b = this.bodies[q.held]!, g = heading(this), nose = b.z + g * S.hold.front;
    if (g > 0 ? nose >= GOAL : nose <= 0) this.whistle("score");
    else if (Math.abs(b.x) > HALF_W || b.z < -S.back || b.z > GOAL + S.back) this.whistle("out");
  }

  // The whistle

  private whistle(how: "tackle" | "out" | "score"): void {
    const q = this.ball, held = this.mode === "held", b = held ? this.bodies[q.held]! : null;
    let z = b ? b.z + heading(this) * S.hold.front : q.z, team = this.ballTeam;
    if (b && (this.ballTeam ? z <= 0 : z >= GOAL)) how = "score"; // a fumble fallen on in the right end zone too
    if (!held && how === "out") { // a fumble out of an end zone it was not going to be a safety in is a touchback for the other team
      if (z > GOAL && team === 0) team = 1; else if (z < 0 && team === 1) { team = 0; z = CONFIG.football.rules.touchbackOn * YARD; }
    }
    const sack = this.kind === "run" && !this.passed && !this.handoffs && team === 0 && this.setup.offensePlay.reads.length > 0 && z < this.los;
    this.end({ kind: "down", on: z / YARD, x: clamp(b ? b.x : q.x, -HALF_W, HALF_W), sec: this.t, ball: team ? other(this.setup.offense) : this.setup.offense, how, play: sack ? "sack" : this.kind });
  }

  private end(r: PlayResult): void {
    this.result = r; this.phase = "dead"; this.deadSteps = 0; this.wrapLeft = 0; this.ball.target = -1; this.ball.land = null;
    if (this.mode !== "held") this.mode = "loose"; // it lies where it is
    for (const b of this.bodies) b.tie = -1;
    this.events.push({ kind: "whistle" });
  }

  /** Who is happy about how it ended: 0 the offense, 1 the defense, -1 nobody much. */
  private get happy(): 0 | 1 | -1 {
    const r = this.result!;
    if (r.kind !== "down") return 1;
    if (r.how === "score" || r.play === "interception" || r.play === "fumble") return this.ballTeam;
    return r.play === "sack" || r.on < this.setup.on ? 1 : r.on > this.setup.on + 9 ? 0 : -1;
  }

  /** After the whistle everyone slows down, gets back up, is glad or sorry for a moment and walks back to his team. */
  private after(): void {
    const D = S.dead, t = this.deadSteps * DT, q = this.ball, happy = this.happy, score = this.result?.kind === "down" && this.result.how === "score";
    for (const b of this.bodies) {
      b.look = NaN; b.wx = b.wz = 0;
      const calm = b.act === "ready" || b.act === "run" || b.act === "block" || b.act === "stance";
      if (t > D.moodSec && calm) {
        if (happy >= 0 && (score || hypot(b.x - q.x, b.z - q.z) < D.moodM)) this.act(b, b.team === happy ? "celebrate" : "slump");
        else {
          const x = q.x * 0.8 + (b.homeX - this.spotX) * 0.5, z = q.z + (b.team ? D.huddle : -D.huddle) + (b.homeZ - this.los) * 0.4, dx = x - b.x, dz = z - b.z, d = hypot(dx, dz);
          if (d > 0.7) { const v = Math.min(D.walk, d); b.wx = dx / d * v; b.wz = dz / d * v; }
        }
      }
    }
    this.move();
    if (this.mode === "loose") {
      if (q.y > S.ballR || q.vy > 0) { q.y += q.vy * DT; q.vy -= S.pass.g * DT; } else { const m = 1 - 2.5 * DT; q.vx *= m; q.vz *= m; }
      if (q.y < S.ballR) { q.y = S.ballR; q.vy = q.vy < -1 ? -q.vy * S.fumble.bounce : 0; }
      q.x += q.vx * DT; q.z += q.vz * DT;
    }
    for (const b of this.bodies) this.pose(b);
    this.carryBall();
  }

  /** What each body is seen doing: moments run out, and then it is standing, running or blocking. */
  private pose(b: Body): void {
    b.actT += DT;
    const lasts = (S.act as Partial<Record<Act, number>>)[b.act];
    if (lasts !== undefined && b.actT < lasts) return;
    if (b.act === "celebrate" || b.act === "slump") return;
    if (b.act === "dive" && this.phase === "live") { this.fall(b, b.yaw + Math.PI); b.actT = S.act.down - S.tackle.stumbleSec; b.wait = S.tackle.againSec; return; }
    if (b.act === "catch" && b.team === 1 && this.ballTeam === 0 && this.phase === "live") { this.fall(b, b.yaw + Math.PI); b.actT = S.act.down - S.tackle.stumbleSec; b.wait = S.tackle.againSec; return; } // went for the pick and missed
    const line = b.i >= 5 && b.i < TEAM_SIZE + 2, to: Act = this.phase === "set" ? (line ? "stance" : "ready") : b.tie >= 0 ? "block" : b.speed > (b.act === "run" ? 0.4 : 0.8) ? "run" : "ready";
    if (to !== b.act) this.act(b, to);
  }

  // Snapshots

  snapshot(): PlaySnap {
    const q = this.ball, r = this.result, down = r?.kind === "down" ? r : null, cm = (v: number, off: number): number => (v + off) * 100;
    const out = [
      pack([PHASES.indexOf(this.phase), this.steps, this.sinceSteps, this.deadSteps, Math.ceil(this.wrapLeft * 100), this.hard * 10], HEAD[0]),
      pack([cm(q.x, 35), cm(q.y, 0), cm(q.z, 24)], HEAD[1]), pack([cm(q.vx, 40), cm(q.vy, 40), cm(q.vz, 40)], HEAD[2]),
      pack([this.draws, MODES.indexOf(this.mode), q.held + 1, Math.max(0, q.target), this.ballTeam, this.handoffs, this.passed ? 1 : 0, this.hands[0], this.hands[1]], HEAD[3]),
      pack([this.wind[0] * 100, this.wind[1] * 100, this.power * 100, this.leadX * 100 + 100, this.leadZ * 100 + 100, ["run", "pass", "interception", "fumble"].indexOf(this.kind), this.plan], HEAD[4]),
      pack([down ? 1 : r ? 2 : 0, down ? cm(down.on, 20) : 0, down ? cm(down.x, 35) : 0, down ? HOWS.indexOf(down.how) : 0, down ? PLAYS.indexOf(down.play) : 0, down && down.ball !== this.setup.offense ? 1 : 0, r ? Math.round(r.sec / DT) : 0], HEAD[5]),
    ];
    for (const b of this.bodies) {
      out.push(pack([(b.x + 27.4) * 50, (b.z + 13) * 50, ACTS.indexOf(b.act), b.air / DT / 2.2], BODY_A));
      out.push(pack([(b.vx + 11) * 5, (b.vz + 11) * 5, (b.yaw / TAU + 1) * 64 % 64, b.actT * 20, b.act === "down" ? (b.facing / TAU + 1) * 16 % 16 : b.tie < 0 ? 0 : (b.tie % TEAM_SIZE) + 1, b.wait * 16, b.leg], BODY_B));
    }
    return out;
  }

  applySnapshot(s: PlaySnap): void {
    // It comes from the network: anything that is not exactly the right shape is left alone.
    const sizes = [...HEAD, ...this.bodies.flatMap(() => [BODY_A, BODY_B])];
    if (!Array.isArray(s) || s.length !== sizes.length || !s.every((n, i) => Number.isSafeInteger(n) && n >= 0 && n < room(sizes[i]!))) return;
    const v = sizes.map((size, i) => unpack(s[i] as number, size)), [time, at, speed, state, input, res] = v as [number[], number[], number[], number[], number[], number[]];
    const phase = PHASES[time[0]!]!, mode = MODES[state[1]!]!, held = state[2]! - 1, off = this.setup.offense, target = state[3]! || -1;
    if ((phase === "dead") !== (res[0]! > 0) || res[0]! > 2 || (mode === "held") !== (held >= 0) || state[7]! >= TEAM_SIZE || state[8]! < TEAM_SIZE || (held >= 0 && phase !== "set" && (held >= TEAM_SIZE ? 1 : 0) !== state[4]) || (phase === "set" && mode !== "held") || state[5]! > this.carries.length || (mode === "pass" && (phase !== "live" || target < 0))) return;
    this.phase = phase; this.steps = time[1]!; this.sinceSteps = time[2]!; this.deadSteps = time[3]!; this.wrapLeft = time[4]! / 100; this.hard = time[5]! / 10;
    this.draws = state[0]!; this.roll = mulberry32((this.setup.seed + Math.imul(this.draws, 0x6d2b79f5)) >>> 0); // the generator moves on by the same amount for each number
    this.mode = mode; this.ballTeam = state[4] as 0 | 1; this.handoffs = state[5]!; this.passed = state[6] === 1; this.hands = [state[7]!, state[8]!];
    this.wind = [input[0]! / 100, input[1]! / 100]; this.power = input[2]! / 100; this.leadX = input[3]! / 100 - 1; this.leadZ = input[4]! / 100 - 1; this.kind = (["run", "pass", "interception", "fumble"] as const)[input[5]!]!; this.plan = input[6] as 0 | 1 | 2 | 3;
    this.result = res[0] === 1 ? { kind: "down", on: res[1]! / 100 - 20, x: res[2]! / 100 - 35, sec: res[6]! * DT, ball: res[5] ? other(off) : off, how: HOWS[res[3]!]!, play: PLAYS[res[4]!]! } : res[0] === 2 ? { kind: "incomplete", sec: res[6]! * DT } : null;
    const q = this.ball;
    q.x = at[0]! / 100 - 35; q.y = at[1]! / 100; q.z = at[2]! / 100 - 24; q.vx = speed[0]! / 100 - 40; q.vy = speed[1]! / 100 - 40; q.vz = speed[2]! / 100 - 40;
    q.held = held; q.target = target; q.land = null;
    if (mode === "pass") {
      const g = S.pass.g, t = Math.max(0, (q.vy + Math.sqrt(Math.max(0, q.vy * q.vy + 2 * g * (q.y - S.pass.catchY)))) / g);
      q.land = { x: q.x + q.vx * t, z: q.z + q.vz * t, t };
    }
    this.bodies.forEach((b, i) => {
      const a = v[HEAD.length + i * 2]!, c = v[HEAD.length + i * 2 + 1]!;
      b.x = clamp(a[0]! / 50 - 27.4, -HALF_W - 2.5, HALF_W + 2.5); b.z = clamp(a[1]! / 50 - 13, -S.back - 2.5, GOAL + S.back + 2.5); b.act = ACTS[a[2]!]!; b.air = Math.min(S.hopSec, a[3]! * 2.2 * DT); b.h = this.hop(b.air);
      b.vx = c[0]! / 5 - 11; b.vz = c[1]! / 5 - 11; b.speed = hypot(b.vx, b.vz); b.yaw = wrap(c[2]! / 64 * TAU); b.actT = c[3]! / 20; b.wait = c[5]! / 16; b.leg = Math.min(c[6]!, this.ways[i]?.length ?? 0);
      b.wx = b.vx; b.wz = b.vz; b.look = NaN;
      if (b.act === "down") { b.facing = wrap(c[4]! / 16 * TAU); b.tie = -1; } else b.tie = c[4]! > 0 && c[4]! <= TEAM_SIZE ? c[4]! - 1 + (b.team ? 0 : TEAM_SIZE) : -1;
    });
    for (const b of this.bodies) if (b.tie >= 0 && this.bodies[b.tie]!.tie !== b.i) b.tie = -1; // both have to agree
    if (phase === "set") for (const b of this.bodies) if (b.team) { b.homeX = b.x; b.homeZ = b.z; }
    this.left = 0; this.fresh = true;
  }
}
