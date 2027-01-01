// A whole football game, from the opening call to the final score: calls, plays, kicks, the clock and the numbers. Pure and seeded.
// It never knows who is a person: a side with no pad is played by the AI.
import { CONFIG } from "../core/config";
import { applyResult, attacks, callTimeout, kickoff, kickYards, runOff } from "../modes/footballRules";
import { inZone, kickDistance, sweepRate, zoneHalf } from "../modes/kick";
import { mulberry32 } from "../props/ambientMath";
import { choose, offered, situation, wantsTimeout } from "./footballCalls";
import { DEFENSE_PLAYS, OFFENSE_PLAYS } from "./footballPlays";
import { FootballSim } from "./footballSim";
import { FIELD_YARDS, IDLE_PAD, other, YARD, type Card, type Difficulty, type GameState, type MatchEvent, type MatchPhase, type MatchSetup, type MatchSim, type MatchSnap, type Pad, type PlayResult, type PlaySetup, type PlaySim, type Ruling, type Side, type TeamStats } from "./footballTypes";

const M = CONFIG.football.match, R = CONFIG.football.rules;
const SIDES = [0, 1] as const;
const ONSIDE_METER = R.onsideMeterYards * YARD; // the kick meter is as easy for an onside kick as for a field goal from here
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
type Pads = readonly [Readonly<Pad> | null, Readonly<Pad> | null];
const NOBODY: Pads = [null, null];
const noStats = (): TeamStats => ({ plays: 0, runYards: 0, passYards: 0, completions: 0, attempts: 0, sacks: 0, turnovers: 0, firstDowns: 0 });

/** How far a kick counts as for the meter, its sweep and its zone. Whoever draws the meter must use this too. */
export const meterDistance = (stage: GameState["stage"], spot: { readonly x: number; readonly z: number }): number => (stage === "onside" ? ONSIDE_METER : kickDistance(spot));

export class FootballMatch implements MatchSim {
  state: GameState;
  phase: MatchPhase = "call";
  play: PlaySim | null = null;
  ruling: Ruling | null = null;
  playClock: number = M.playClock;
  stats: [TeamStats, TeamStats] = [noStats(), noStats()];
  /** Which way the last snap or kick went, as attacks(). It holds through the result, when state may already be the other team's ball or the next quarter. */
  heading: 1 | -1;
  private picks: [Card | null, Card | null] = [null, null];
  private human: [boolean, boolean];
  private t = 0; // seconds in this phase, or since the last thing that happened in it
  private needle: number | null = null; // where it stopped: the kick is in the air
  private draws = 0; // how far along the match's generator is
  private snaps = 0; // calls made so far, for the seed of the cards
  private dealt = 0; // the game clock when they were dealt: it runs on, and they must not change under a finger
  private seen: [number[], number[]] = [[], []]; // the last plays each side ran on offense, as places in OFFENSE_PLAYS, for the coach across the field
  private met: [number[], number[]] = [[], []]; // and the last defenses each side called, as places in DEFENSE_PLAYS
  private skip: Side | null = null; // whose drive is being played out at once
  private events: MatchEvent[] = [];

  constructor(readonly setup: MatchSetup, private makePlay: (s: PlaySetup) => PlaySim = (s) => new FootballSim(s)) {
    this.human = [...setup.human];
    this.state = kickoff(this.rnd() < 0.5 ? 0 : 1);
    this.heading = attacks(this.state); this.dealt = this.state.clock;
  }

  get picked(): readonly [boolean, boolean] { return [!!this.picks[0], !!this.picks[1]]; }
  /** A drive is being played out, over a few steps. */
  get skipping(): boolean { return this.skip !== null; }
  /** A new list each time, always the same for one call. */
  cards(side: Side): readonly Card[] { return this.phase === "call" && !this.picks[side] ? this.hand(side) : []; }
  get kickSpot(): { readonly x: number; readonly z: number; readonly yards: number } | null {
    if (this.phase !== "kick") return null;
    if (this.state.stage === "onside") return { x: this.state.hashX, z: -(FIELD_YARDS - this.state.on + R.endZone) * YARD, yards: R.onsideWinOn - R.onsideOn }; // on the tee, and as far as it has to go
    const yards = kickYards(this.state);
    return { x: this.state.hashX, z: -yards * YARD, yards: Math.round(yards) };
  }

  setHuman(side: Side, human: boolean): void { this.human[side] = human; }
  drain(): MatchEvent[] { const e = this.events; this.events = []; return e; }

  step(dt: number, pads: Pads): void {
    const p: Pads = [this.human[0] ? pads[0] : null, this.human[1] ? pads[1] : null], us = this.state.offense;
    if (this.phase !== "over" && !p[us] && p[other(us)]?.skip) this.skip ??= us;
    if (this.skip === null) return this.advance(dt, p);
    for (let i = 0; i < M.skipSteps && this.skip !== null; i++) this.advance(M.stepSec, NOBODY);
  }

  /** The nth number of mulberry32(seed), so that n alone is its position. */
  private nth(n: number): number { return mulberry32(this.setup.seed + Math.imul(n, 0x6d2b79f5))(); }
  private rnd = (): number => this.nth(this.draws++);
  private hand(side: Side): Card[] { return offered({ ...this.state, clock: this.dealt }, side, this.setup.seed + this.snaps * 7919); }
  /** The difficulty is only for a side without a person. When the AI fills in for someone it plays them as normal. */
  private level(side: Side): Difficulty { return this.human[side] ? "normal" : this.setup.difficulty; }

  private enter(phase: MatchPhase): void {
    this.phase = phase; this.t = 0; this.picks = [null, null]; this.needle = null;
    if (phase === "over") this.skip = null;
    this.events.push({ kind: "phase", phase });
  }
  private startCall(): void {
    this.play = null; this.ruling = null;
    this.playClock = M.playClock; this.snaps++; this.dealt = this.state.clock;
    this.enter(this.state.stage === "over" ? "over" : "call");
  }
  private setState(s: GameState): void {
    const swap = s.quarter !== this.state.quarter, onside = (s.stage === "onside") !== (this.state.stage === "onside");
    this.state = s;
    if (swap) this.events.push({ kind: "swapSides" });
    // A skipped drive is over with the ball, the half or the overtime, and before an onside kick and after it, when the same team may have a new one.
    if (this.skip !== null && (s.offense !== this.skip || onside || s.stage === "over" || (swap && s.quarter !== 2 && s.quarter !== 4))) this.skip = null;
  }

  private advance(dt: number, pads: Pads): void {
    if (this.phase === "over") return;
    const waiting = this.phase === "call" || (this.phase === "play" && this.play?.phase === "set") || (this.phase === "kick" && this.needle === null);
    this.t += dt;
    if (waiting) this.playClock = Math.max(0, this.playClock - dt);
    if (waiting || this.phase === "result") {
      const before = this.state;
      for (const side of SIDES) if (pads[side] ? pads[side].timeout : wantsTimeout(this.state, side)) {
        const was = this.state;
        this.state = callTimeout(was, side);
        if (this.state !== was && this.skip === null) this.events.push({ kind: "timeout", side });
      }
      this.setState(runOff(this.state, dt));
      if (waiting && (this.state.quarter !== before.quarter || this.state.stage !== before.stage)) return this.startCall(); // too late to snap it
    }
    if (this.phase === "call") this.call(pads);
    else if (this.phase === "play") this.run(dt, pads);
    else if (this.phase === "kick") this.kick(pads);
    else {
      if (this.play && this.skip === null) { this.play.step(dt, NOBODY); this.events.push(...this.play.drain()); } // falls end, people get up and celebrate
      if (this.t >= M.resultSec || (this.t >= M.resultMinSec && pads.some((p) => p?.action))) this.startCall();
    }
  }

  private call(pads: Pads): void {
    const us = this.state.offense, onside = this.state.stage === "onside";
    for (const side of onside ? [us] : [us, other(us)]) {
      if (this.picks[side]) continue;
      const hand = this.hand(side), pad = pads[side], called = !!this.picks[us];
      const now = pad ? this.playClock <= 0 || (called && side !== us && this.t >= M.defenseSec) : called || this.t >= M.callSec;
      this.picks[side] = (pad && hand[pad.call]) ?? (now ? hand[choose(this.state, hand, this.level(side), this.rnd, side === us ? this.met[other(us)] : this.seen[us])] : null) ?? null;
      if (side === us && this.picks[side]) this.t = 0; // the defense's time to answer starts here
    }
    const mine = this.picks[us], theirs = this.picks[other(us)];
    if (mine?.kind === "punt") return this.finish({ kind: "punt", yards: this.puntYards(), sec: M.punt.sec });
    if (mine?.kind === "kickoff") return this.finish({ kind: "punt", yards: 0, sec: 0 }); // nobody runs it back
    if (mine?.kind === "fieldGoal" || mine?.kind === "onside") {
      this.playClock = M.kick.clockSec; this.heading = attacks(this.state);
      return this.enter("kick");
    }
    if (mine?.kind !== "offense" || theirs?.kind !== "defense") return;
    const which = OFFENSE_PLAYS.indexOf(mine.play), seen = this.seen[us].filter((i) => i === which).length;
    this.seen[us] = [...this.seen[us], which].slice(-SEEN);
    const front = DEFENSE_PLAYS.indexOf(theirs.play), met = this.met[other(us)].filter((i) => i === front).length;
    this.met[other(us)] = [...this.met[other(us)], front].slice(-SEEN);
    const { offense, on, hashX } = this.state, { rosters, difficulty } = this.setup;
    this.play = this.makePlay({ offense, on, hashX, rosters, offensePlay: mine.play, defensePlay: theirs.play, difficulty, human: [...this.human], seed: Math.floor(this.rnd() * 2 ** 32), seen, met, last: this.state.down === 4 || this.state.stage === "try" });
    this.playClock = Math.max(this.playClock, M.setSec); this.heading = attacks(this.state);
    this.enter("play");
  }

  private run(dt: number, pads: Pads): void {
    const sim = this.play, us = this.state.offense;
    if (!sim) return;
    if (sim.phase === "set" && (this.playClock <= 0 || (!pads[us] && this.t >= M.snapSec[situation(this.state)]))) {
      const snap = { ...(pads[us] ?? IDLE_PAD), action: true };
      pads = us ? [pads[0], snap] : [snap, pads[1]];
    }
    sim.step(dt, pads);
    const events = sim.drain();
    if (this.skip === null) this.events.push(...events);
    if (sim.phase === "dead" && sim.result) this.finish(sim.result);
  }

  private kick(pads: Pads): void {
    const us = this.state.offense, pad = pads[us], spot = this.kickSpot!, dist = meterDistance(this.state.stage, spot);
    if (this.needle === null) {
      const theirs = pad && typeof pad.needle === "number" && Number.isFinite(pad.needle) ? Math.min(1, Math.max(-1, pad.needle)) : null;
      this.needle = theirs ?? ((pad ? this.playClock <= 0 : this.t >= M.kick.aiSec) ? this.aiNeedle(us, dist) : null);
      if (this.needle === null) return;
      this.t = 0;
      if (this.skip !== null) return;
      const seed = Math.floor(this.rnd() * 2 ** 32); // drawn first: kickGood looks at the number after it
      this.events.push({ kind: "kick", needle: this.needle, good: this.kickGood(this.needle, dist), yards: spot.yards, seed });
    } else if (this.t >= M.kick.flightSec) {
      const good = this.kickGood(this.needle, dist);
      if (this.state.stage === "onside") this.draws++; // now that number is used
      this.finish({ kind: "fieldGoal", good, sec: M.kick.flightSec });
    }
  }
  /** Good, or for an onside kick recovered. That takes luck: the next number of the generator, only looked at, so that it is the same when the ball is kicked and when it is down, on any computer. */
  private kickGood(needle: number, dist: number): boolean {
    const hit = inZone(needle, zoneHalf(dist));
    return this.state.stage === "onside" ? this.nth(this.draws) < (hit ? R.onsideGoodOdds : R.onsideMissOdds) : hit;
  }
  /** Around 0, about one standard deviation wide. */
  private spread(): number { return Math.sqrt(-2 * Math.log(1 - this.rnd())) * Math.cos(2 * Math.PI * this.rnd()); }
  private aiNeedle(side: Side, dist: number): number {
    const late = this.spread() * lerp(...M.aim.sec, this.setup.rosters[side].kicker.ratings.kick / 99) * M.aim.by[this.level(side)];
    return Math.min(1, Math.max(-1, late * 2 * sweepRate(dist))); // a sweep is 2 long
  }
  private puntYards(): number {
    return Math.max(M.punt.min, lerp(...M.punt.yards, this.setup.rosters[this.state.offense].kicker.ratings.kick / 99) + this.spread() * M.punt.spread);
  }

  private finish(r: PlayResult): void {
    const before = this.state;
    this.ruling = applyResult(before, r);
    if (before.stage === "scrimmage") this.count(before.offense, r, this.ruling);
    this.events.push({ kind: "ruling", ruling: this.ruling });
    this.setState(this.ruling.state);
    this.enter("result");
  }
  private count(us: Side, r: PlayResult, ruling: Ruling): void {
    if (r.kind !== "down" && r.kind !== "incomplete") return;
    const mine = this.stats[us], play = r.kind === "down" ? r.play : "incomplete", kept = r.kind === "down" && r.ball === us;
    mine.plays++;
    if (play === "run" || (play === "fumble" && kept)) mine.runYards += ruling.gained;
    if (play === "pass" || play === "sack") mine.passYards += kept ? ruling.gained : 0;
    if (play === "pass") mine.completions++;
    if (play === "pass" || play === "incomplete" || play === "interception") mine.attempts++;
    if (play === "sack") this.stats[other(us)].sacks++;
    if (r.kind === "down" && !kept) mine.turnovers++;
    if (ruling.call === "firstDown" || (ruling.call === "touchdown" && kept)) mine.firstDowns++;
  }

  snapshot(): MatchSnap {
    const s = this.state, r = this.ruling, p = this.play, k = Math.round;
    return [
      [PHASES.indexOf(this.phase), k(this.t * 100), k(this.playClock * 100), this.draws, this.snaps, this.heading, encodeCard(this.picks[0]), encodeCard(this.picks[1]), this.needle === null ? NO_NEEDLE : k(this.needle * 10000), ...[...this.seen, ...this.met].map(packSeen), Math.ceil(this.dealt * 100 - 1e-6)],
      // The clock is rounded up: at 0 the quarter would be over.
      [s.quarter, Math.ceil(s.clock * 100 - 1e-6), +s.running, s.offense, k(s.on * 10), k(s.hashX * 10), s.down, k(s.toGo * 10), ...s.score, ...s.timeouts, STAGES.indexOf(s.stage), s.opening, s.overtime ? 1 + s.overtime.first : 0, s.overtime?.possession ?? 0],
      this.stats.flatMap((x) => STATS.map((f) => k(x[f] * (f.endsWith("Yards") ? 10 : 1)))),
      r ? [CALLS.indexOf(r.call), k(r.gained * 10), +r.quarterEnded, r.points?.side ?? 0, r.points?.n ?? 0] : [],
      p ? [OFFENSE_PLAYS.indexOf(p.setup.offensePlay), DEFENSE_PLAYS.indexOf(p.setup.defensePlay), p.setup.seed, p.setup.offense, k(p.setup.on * 10), k(p.setup.hashX * 10), +p.setup.human[0], +p.setup.human[1], p.setup.seen ?? 0, p.setup.met ?? 0] : [],
      p ? p.snapshot() : [],
    ];
  }

  /** Takes over the host's game. It comes from the network, so anything that does not fit is ignored as a whole. */
  applySnapshot(snap: MatchSnap): void {
    const v: unknown = snap;
    if (!Array.isArray(v) || v.length !== 6) return;
    const [m, s, st, r, p, body] = v as unknown[];
    if (!fits(m, MATCH) || !fits(s, STATE) || !fits(st, STAT) || !(empty(r) || fits(r, RULING)) || !(empty(p) || fits(p, PLAY))) return;
    const phase = PHASES[m[0]!]!, stage = STAGES[s[12]!]!, ot = s[14]!;
    // What the phase needs has to be there, and nothing else.
    if ((phase === "play") !== (!empty(p) && phase !== "result") || (phase === "result") !== !empty(r) || (s[0]! > 4) !== ot > 0 || (stage === "over" && phase !== "over" && phase !== "result") || (phase === "over" && stage !== "over") || (phase === "play" && !empty(p) && (p[3] !== s[3] || stage === "onside"))) return;
    const picks = [decodeCard(m[6]!), decodeCard(m[7]!)] as [Card | null, Card | null];
    if (picks.some((c, side) => c && (phase !== "call" || (c.kind === "defense") !== (side !== s[3]) || (c.kind === "kickoff" || c.kind === "onside") !== (stage === "onside")))) return;
    const play = empty(p) ? null : this.restorePlay(p, body, s[6] === 4 || stage === "try");
    if (play === undefined) return;

    const at = (i: number, by: number): number => s[i]! / by;
    this.play = play;
    this.state = {
      quarter: s[0]!, clock: at(1, 100), running: !!s[2], offense: s[3] as Side, on: at(4, 10), hashX: at(5, 10), down: s[6] as GameState["down"], toGo: at(7, 10),
      score: [s[8]!, s[9]!], timeouts: [s[10]!, s[11]!], stage, opening: s[13] as Side, overtime: ot ? { first: (ot - 1) as Side, possession: s[15] as 0 | 1 } : null,
    };
    this.phase = phase; this.t = m[1]! / 100; this.playClock = m[2]! / 100; this.draws = m[3]!; this.snaps = m[4]!; this.heading = m[5]! < 0 ? -1 : 1;
    this.picks = picks; this.needle = phase !== "kick" || m[8] === NO_NEEDLE ? null : m[8]! / 10000; this.skip = null; this.seen = [unpackSeen(m[9]!), unpackSeen(m[10]!)]; this.met = [unpackSeen(m[11]!), unpackSeen(m[12]!)]; this.dealt = m[13]! / 100;
    this.stats = [0, 1].map((side) => Object.fromEntries(STATS.map((f, i) => [f, st[side * STATS.length + i]! / (f.endsWith("Yards") ? 10 : 1)])) as unknown as TeamStats) as [TeamStats, TeamStats];
    this.ruling = empty(r) ? null : { state: this.state, call: CALLS[r[0]!]!, gained: r[1]! / 10, quarterEnded: !!r[2], points: r[4] ? { side: r[3] as Side, n: r[4] as 1 | 2 | 3 | 6 } : null };
  }

  /** The play in a snapshot, or undefined when it makes no sense. It is tried on a spare first, so the one on the field is never spoiled. */
  private restorePlay(p: readonly number[], body: unknown, last: boolean): PlaySim | undefined {
    const offensePlay = OFFENSE_PLAYS[p[0]!], defensePlay = DEFENSE_PLAYS[p[1]!];
    if (!offensePlay || !defensePlay || !Array.isArray(body) || body.length > MAX_BODY || !body.every((x) => Number.isFinite(x))) return undefined;
    const { rosters, difficulty } = this.setup, numbers = body as number[], old = this.play;
    try {
      const spare = this.makePlay({ offense: p[3] as Side, on: p[4]! / 10, hashX: p[5]! / 10, rosters, offensePlay, defensePlay, difficulty, human: [!!p[6], !!p[7]], seed: p[2]!, seen: p[8]!, met: p[9]!, last });
      spare.applySnapshot(numbers);
      if (!spare.players.every((q) => Number.isFinite(q.x + q.z + q.h + q.yaw)) || !Number.isFinite(spare.ball.x + spare.ball.y + spare.ball.z)) return undefined;
      if (!old || old.setup.seed !== p[2] || old.setup.offensePlay !== offensePlay || old.setup.defensePlay !== defensePlay) return spare;
      old.applySnapshot(numbers); // the same play goes on in the same object, for whoever draws it
      return old;
    } catch { return undefined; }
  }
}

// The snapshot: whole numbers in a fixed order, each with the least and the most it may be. Hundredths of a second, tenths of a yard and of a meter.
const PHASES: readonly MatchPhase[] = ["call", "play", "kick", "result", "over"];
const STAGES: readonly GameState["stage"][] = ["scrimmage", "try", "onside", "over"];
const CALLS: readonly Ruling["call"][] = ["gain", "loss", "firstDown", "incomplete", "sack", "touchdown", "fieldGoal", "missed", "extraPoint", "twoPoint", "tryFailed", "safety", "interception", "fumble", "downs", "punt", "touchback", "onsideRecovered", "onsideFailed"];
const KICKS = ["punt", "fieldGoal", "kickoff", "onside"] as const, FIRST_PLAY = KICKS.length + 1; // the cards without a play, numbered from 1
const STATS = ["plays", "runYards", "passYards", "completions", "attempts", "sacks", "turnovers", "firstDowns"] as const;
const NO_NEEDLE = 10001, MAX_BODY = 400, MANY = 1e6, HASH = Math.round(CONFIG.stadium.field.hashOffset * 10);
type Range = readonly [number, number];
const BIT: Range = [0, 1], COUNT: Range = [0, MANY], CARD: Range = [0, OFFENSE_PLAYS.length + DEFENSE_PLAYS.length + KICKS.length];
const SEEN = M.calls.memory, BASE = Math.max(OFFENSE_PLAYS.length, DEFENSE_PLAYS.length) + 1, CALLED: Range = [0, BASE ** SEEN - 1]; // one number for the remembered calls of a side, 0 where there is none
const MATCH: readonly Range[] = [[0, 4], COUNT, [0, M.playClock * 100], COUNT, COUNT, [-1, 1], CARD, CARD, [-10000, NO_NEEDLE], CALLED, CALLED, CALLED, CALLED, [0, R.quarterSec * 100]];
const STATE: readonly Range[] = [[1, 1000], [0, R.quarterSec * 100], BIT, BIT, [1, 999], [-HASH, HASH], [1, 4], [1, 999], COUNT, COUNT, [0, R.timeouts], [0, R.timeouts], [0, STAGES.length - 1], BIT, [0, 2], BIT];
const STAT: readonly Range[] = Array.from({ length: 2 * STATS.length }, () => [-MANY, MANY] as const);
const RULING: readonly Range[] = [[0, CALLS.length - 1], [-1000, 1000], BIT, BIT, [0, 6]];
const PLAY: readonly Range[] = [[0, OFFENSE_PLAYS.length - 1], [0, DEFENSE_PLAYS.length - 1], [0, 2 ** 32 - 1], BIT, [1, 999], [-HASH, HASH], BIT, BIT, [0, SEEN], [0, SEEN]];
const empty = (a: unknown): a is readonly [] => Array.isArray(a) && a.length === 0;
const fits = (a: unknown, ranges: readonly Range[]): a is readonly number[] =>
  Array.isArray(a) && a.length === ranges.length && ranges.every(([lo, hi], i) => Number.isInteger(a[i]) && (a[i] as number) >= lo && (a[i] as number) <= hi);

const packSeen = (seen: readonly number[]): number => seen.reduce((n, i) => n * BASE + i + 1, 0);
function unpackSeen(n: number): number[] {
  const out: number[] = [];
  for (; n > 0; n = Math.floor(n / BASE)) if (n % BASE) out.unshift(n % BASE - 1);
  return out;
}
/** 0 none, 1 a punt, 2 a field goal, 3 a kickoff, 4 an onside kick, then the offense's plays and the defense's. */
function encodeCard(c: Card | null): number {
  if (!c) return 0;
  return c.kind === "offense" ? FIRST_PLAY + OFFENSE_PLAYS.indexOf(c.play) : c.kind === "defense" ? FIRST_PLAY + OFFENSE_PLAYS.length + DEFENSE_PLAYS.indexOf(c.play) : 1 + KICKS.indexOf(c.kind);
}
function decodeCard(n: number): Card | null {
  if (n === 0) return null;
  if (n < FIRST_PLAY) return { kind: KICKS[n - 1]! };
  const offense = OFFENSE_PLAYS[n - FIRST_PLAY];
  return offense ? { kind: "offense", play: offense } : { kind: "defense", play: DEFENSE_PLAYS[n - FIRST_PLAY - OFFENSE_PLAYS.length]! };
}
