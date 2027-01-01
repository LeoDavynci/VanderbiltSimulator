import { describe, expect, it, vi } from "vitest";
import { CONFIG } from "../../src/core/config";
import { kickoff } from "../../src/modes/footballRules";
import { mulberry32 } from "../../src/props/ambientMath";
import { choose, offered, situation, wantsTimeout } from "../../src/sim/footballCalls";
import { FootballMatch, meterDistance } from "../../src/sim/footballMatch";
import { IDLE_PAD, YARD, type Card, type GameState, type MatchEvent, type MatchSetup, type MatchSnap, type Pad, type PlayResult, type PlaySetup, type PlaySim, type PlaySnap, type SimPlayer } from "../../src/sim/footballTypes";
import { plainRoster } from "../support/footballRoster";

vi.mock("../../src/sim/footballPlays", () => {
  const groups = ["run", "run", "run", "short", "short", "short", "deep", "deep", "trick", "trick"];
  return {
    OFFENSE_PLAYS: groups.map((group, i) => ({ id: `o${i}`, name: `o${i}`, blurb: "", group, line: [], jobs: [], reads: [] })),
    DEFENSE_PLAYS: [3, 4, 4, 5, 6, 7].map((n, i) => ({ id: `d${i}`, name: `d${i}`, blurb: "", line: [], jobs: Array.from({ length: n }, () => ({ kind: "rush" })), group: "zone" })),
  };
});

const M = CONFIG.football.match, DT = 1 / 60;
/** A play that is drawn from a hat, with a body as big as a real one in its snapshot. */
class FakePlay implements PlaySim {
  phase: "set" | "live" | "dead" = "set"; t = 0; result: PlayResult | null = null;
  controlled = [0, 7] as const; stamina = [1, 1] as const; blocked = [false, false] as const;
  players: SimPlayer[] = Array.from({ length: 14 }, () => ({ x: 0, z: 0, h: 0, yaw: 0, speed: 0, act: "ready", actT: 0, facing: 0 }));
  ball = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, held: 0, target: -1, land: null };
  constructor(readonly setup: PlaySetup) {}
  step(dt: number, pads: readonly [Readonly<Pad> | null, Readonly<Pad> | null]): void {
    if (this.phase === "set" && pads[this.setup.offense]?.action) this.phase = "live";
    else if (this.phase === "live" && (this.t += dt) >= 5) { this.phase = "dead"; this.result = this.draw(); }
  }
  private draw(): PlayResult {
    const rnd = mulberry32(this.setup.seed), what = rnd(), { offense, on } = this.setup, them = offense ? 0 : 1, sec = this.t;
    if (what < 0.25) return { kind: "incomplete", sec };
    const turned = what > 0.97, to = Math.min(104, on - 4 + rnd() * 16);
    return { kind: "down", on: to, x: rnd() * 20 - 10, sec, ball: turned ? them : offense, how: rnd() < 0.2 ? "out" : "tackle", play: turned ? "fumble" : what < 0.6 ? "run" : "pass" };
  }
  drain(): [] { return []; }
  snapshot(): PlaySnap { return [["set", "live", "dead"].indexOf(this.phase), Math.round(this.t * 1000), ...Array.from({ length: 125 }, () => -4321)]; }
  applySnapshot(s: PlaySnap): void {
    this.phase = (["set", "live", "dead"] as const)[s[0]!]!; this.t = s[1]! / 1000;
    if (this.phase === "dead") this.result = this.draw();
    if (s[2] === 666) this.players[0]!.x = NaN;
    if (s[2] === 667) throw new Error("bad");
  }
}
const setup = (o: Partial<MatchSetup> = {}): MatchSetup => ({ teams: ["vanderbilt", "auburn"], rosters: [plainRoster(), plainRoster()], difficulty: "normal", human: [false, false], seed: 7, ...o });
const game = (o: Partial<MatchSetup> = {}): FootballMatch => new FootballMatch(setup(o), (s) => new FakePlay(s));
const pad = (o: Partial<Pad> = {}): Pad => ({ ...IDLE_PAD, ...o });
const NONE = [null, null] as const;
/** Steps until it is true, or fails. */
function until(m: FootballMatch, done: () => boolean, pads: () => readonly [Pad | null, Pad | null] = () => [null, null], max = 200_000): MatchEvent[] {
  const out: MatchEvent[] = [];
  for (let i = 0; !done(); i++) { if (i > max) throw new Error(`stuck in ${m.phase}`); m.step(DT, pads()); out.push(...m.drain()); }
  return out;
}
const state = (o: Partial<GameState> = {}): GameState => ({ ...kickoff(0), ...o });
const kinds = (c: readonly Card[]): string[] => c.map((x) => (x.kind === "offense" ? x.play.group : x.kind));

describe("play calling", () => {
  it("offers four different cards, the same ones every time", () => {
    const c = offered(state(), 0, 5);
    expect(c).toHaveLength(4); expect(new Set(c.map((x) => (x.kind === "offense" ? x.play.id : ""))).size).toBe(4);
    expect(offered(state(), 0, 5)).toEqual(c); expect(offered(state(), 0, 6)).not.toEqual(c);
    expect(kinds(offered(state(), 1, 5))).toEqual(Array(4).fill("defense"));
    expect(offered(state({ stage: "over" }), 0, 5)).toEqual([]);
  });
  it("adds the kicks when they make sense", () => {
    const kicks = (o: Partial<GameState>): string[] => { const c = offered(state(o), 0, 1); expect(c.length).toBe(4); return kinds(c).filter((k) => k === "punt" || k === "fieldGoal"); };
    expect(kicks({ down: 4, on: 30 })).toEqual(["punt"]); expect(kicks({ down: 4, on: 60 })).toEqual(["punt", "fieldGoal"]); expect(kicks({ down: 4, on: 80 })).toEqual(["fieldGoal"]);
    expect(kicks({ down: 3, on: 80 })).toEqual([]); expect(kicks({ down: 2, on: 80, quarter: 2, clock: 5 })).toEqual(["fieldGoal"]);
    expect(kinds(offered(state({ stage: "try", on: 97 }), 0, 1))[0]).toBe("fieldGoal");
    expect(kicks({ stage: "try", on: 97, quarter: 7, overtime: { first: 0, possession: 0 } })).toEqual([]);
  });
  it("asks only the scoring side how to kick off when it may try to keep the ball", () => {
    const s = state({ stage: "onside", quarter: 4, clock: 60, score: [3, 10] });
    expect(offered(s, 0, 1)).toEqual([{ kind: "kickoff" }, { kind: "onside" }]); expect(offered(s, 1, 1)).toEqual([]);
    const ai = (o: Partial<GameState>): Card["kind"] => { const c = offered({ ...s, ...o }, 0, 1); return c[choose({ ...s, ...o }, c, "normal", mulberry32(1))]!.kind; };
    expect(ai({ score: [3, 10], clock: 119 })).toBe("onside"); // a field goal would not catch up
    expect(ai({ score: [7, 10], clock: 30 })).toBe("onside"); // or there is no time
    expect(ai({ score: [7, 10], clock: 119 })).toBe("kickoff");
  });
  it("picks for the down, the score and the clock", () => {
    const share = (o: Partial<GameState>, want: (k: string) => boolean): number => {
      const s = state(o), rnd = mulberry32(3); let n = 0;
      for (let i = 0; i < 400; i++) { const c = offered(s, 0, i); n += +want(kinds(c)[choose(s, c, "normal", rnd)]!); }
      return n / 400;
    };
    const run = (k: string): boolean => k === "run", fg = (k: string): boolean => k === "fieldGoal", pt = (k: string): boolean => k === "punt";
    expect(share({ down: 3, toGo: 1 }, run)).toBeGreaterThan(share({ down: 3, toGo: 12 }, run) + 0.3);
    expect(share({ quarter: 4, clock: 30, score: [7, 0] }, run)).toBeGreaterThan(0.75);
    expect(share({ quarter: 4, clock: 30, score: [0, 7] }, run)).toBeLessThan(0.2);
    expect(share({ down: 4, on: 30, toGo: 8 }, pt)).toBe(1); expect(share({ down: 4, on: 75, toGo: 8 }, fg)).toBe(1);
    expect(share({ down: 4, on: 75, toGo: 8, quarter: 4, clock: 20, score: [0, 7] }, fg)).toBe(0);
    expect(share({ down: 4, on: 40, toGo: 8, quarter: 4, clock: 20, score: [0, 3] }, pt)).toBe(0);
    expect(share({ stage: "try", on: 97, score: [6, 0] }, fg)).toBe(1); expect(share({ stage: "try", on: 97, quarter: 4, score: [6, 8] }, fg)).toBe(0);
    expect(choose(state(), [], "easy", () => 0.5)).toBe(-1);
  });
  it("hurries and calls timeouts only when behind at the end", () => {
    const s = state({ quarter: 4, clock: 20, running: true, score: [0, 7] });
    expect(situation(s)).toBe("hurry"); expect(wantsTimeout(s, 0)).toBe(true); expect(wantsTimeout(s, 1)).toBe(false);
    expect(situation({ ...s, offense: 1 })).toBe("milk"); expect(wantsTimeout({ ...s, timeouts: [0, 3] }, 0)).toBe(false);
  });
});

describe("a match", () => {
  it("plays AI against AI to a winner, the same way each time", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const m = game({ seed }), ev = until(m, () => m.phase === "over"), again = game({ seed });
      until(again, () => again.phase === "over");
      expect(m.state.score[0]).not.toBe(m.state.score[1]); expect(again.state).toEqual(m.state); expect(again.stats).toEqual(m.stats);
      const pts = [0, 0]; for (const e of ev) if (e.kind === "ruling" && e.ruling.points) pts[e.ruling.points.side]! += e.ruling.points.n;
      expect(pts).toEqual(m.state.score); expect(ev.filter((e) => e.kind === "swapSides").length).toBe(m.state.quarter - 1);
      expect(m.stats[0].plays + m.stats[1].plays).toBeGreaterThan(20);
      expect(m.stats[0].attempts).toBeGreaterThanOrEqual(m.stats[0].completions);
    }
  });
  it("waits for a person to call, snap and stop the needle, on either side", () => {
    for (const side of [0, 1] as const) {
      const m = game({ human: [side === 0, side === 1] });
      let p = pad(); const both = (): readonly [Pad | null, Pad | null] => (side ? [null, p] : [p, null]);
      until(m, () => m.phase === "call" && m.state.offense === side && m.state.stage === "scrimmage", both);
      expect(m.cards(side)).toHaveLength(4);
      for (let i = 0; i < 120; i++) m.step(DT, both());
      expect(m.picked[side]).toBe(false);
      const [want] = m.cards(side); p = pad({ call: 0 }); m.step(DT, both()); p = pad();
      expect(m.phase).toBe("play"); expect(want?.kind === "offense" && m.play!.setup.offensePlay === want.play).toBe(true);
      for (let i = 0; i < 120; i++) m.step(DT, both());
      expect(m.play!.phase).toBe("set");
      p = pad({ action: true }); m.step(DT, both()); p = pad();
      expect(m.play!.phase).toBe("live");
      until(m, () => m.phase === "result", both); expect(m.ruling).not.toBeNull(); expect(m.play).not.toBeNull();
      let steps = 0;
      until(m, () => m.phase !== "result", () => { steps++; return [pad({ action: side === 0 }), pad({ action: side === 1 })]; });
      expect(steps * DT).toBeLessThan(M.resultMinSec + 0.1); expect(m.play).toBeNull();
    }
  });
  it("picks and snaps for a person who does nothing", () => {
    const m = game({ human: [true, true] }), idle = (): readonly [Pad, Pad] => [pad(), pad()];
    let sec = 0;
    until(m, () => m.phase === "play", () => { sec += DT; return idle(); });
    expect(sec).toBeCloseTo(M.playClock, 0);
    until(m, () => m.play!.phase === "live", () => { sec += DT; return idle(); });
    expect(sec).toBeCloseTo(M.playClock + M.setSec, 0);
    until(m, () => m.phase === "over", idle);
  });
  it("does not let the defense sit on its call", () => {
    const m = game({ human: [true, true] }), us = m.state.offense; let sec = 0;
    m.step(DT, us ? [pad(), pad({ call: 1 })] : [pad({ call: 1 }), pad()]);
    until(m, () => m.phase === "play", () => { sec += DT; return [pad(), pad()]; });
    expect(sec).toBeCloseTo(M.defenseSec, 0);
  });
  it("goes back to the call when the half runs out before the snap", () => {
    const m = game({ human: [true, true] });
    m.state = state({ opening: 0, quarter: 2, clock: 1, running: true, on: 60 });
    const ev = until(m, () => m.state.quarter === 3, () => [pad({ call: 0 }), pad({ call: 0 })]);
    expect(m).toMatchObject({ phase: "call", play: null, state: { offense: 1, on: 25 } }); expect(ev.map((e) => e.kind)).toContain("swapSides");
  });
  it("lets a person stop the clock", () => {
    const m = game({ human: [true, true] });
    m.state = state({ running: true });
    m.step(DT, [pad(), pad({ timeout: true })]);
    expect(m.state).toMatchObject({ running: false, timeouts: [3, 2] });
  });
});

describe("kicks", () => {
  const lineUp = (o: Partial<GameState>): FootballMatch => {
    const m = game({ human: [true, false] }); m.state = state(o);
    m.step(DT, [pad({ call: kinds(m.cards(0)).indexOf("fieldGoal") }), null]);
    expect(m.phase).toBe("kick"); return m;
  };
  it("is good when the needle is in the zone, and the score waits for the ball to get there", () => {
    for (const [needle, score] of [[0.05, 3], [-0.9, 0]] as const) {
      const m = lineUp({ on: 70, down: 4, hashX: 3 });
      expect(m.kickSpot!.yards).toBe(47); expect(m.kickSpot!.x).toBe(3); expect(m.kickSpot!.z).toBeCloseTo(-42.98, 1);
      m.step(DT, [pad({ needle }), null]);
      expect(m.drain().find((e) => e.kind === "kick")).toMatchObject({ needle, good: score > 0, yards: 47 }); expect(m.state.score[0]).toBe(0);
      until(m, () => m.phase === "result", () => [pad({ needle: 0 }), null]);
      expect(m.state).toMatchObject({ score: [score, 0], offense: 1 }); expect(m.kickSpot).toBeNull();
    }
  });
  it("kicks for a person who waits too long, and ignores a needle that is not a number", () => {
    const m = lineUp({ on: 97, stage: "try" }); let sec = 0;
    until(m, () => m.phase === "result", () => { sec += DT; return [pad({ needle: NaN }), null]; });
    expect(sec).toBeCloseTo(M.kick.clockSec + M.kick.flightSec, 0);
  });
  it("makes nearly every short one for the AI, and fewer from far out", () => {
    const made = (on: number): number => { let n = 0; for (let seed = 0; seed < 300; seed++) { const m = game({ seed }); m.state = state({ on, down: 4, toGo: 9 }); until(m, () => m.phase === "result"); n += +(m.ruling!.call === "fieldGoal"); } return n / 300; };
    expect(made(95)).toBeGreaterThan(0.93); const far = made(67); expect(far).toBeGreaterThan(0.5); expect(far).toBeLessThan(0.85);
  });
  it("punts for a sensible distance", () => {
    const m = game(); m.state = state({ down: 4, on: 25, toGo: 9 }); until(m, () => m.phase === "result");
    expect(m.ruling).toMatchObject({ call: "punt", state: { offense: 1 } }); expect(m.ruling!.gained).toBeGreaterThan(20); expect(m.ruling!.gained).toBeLessThan(65);
  });
});

describe("onside kicks", () => {
  const late: Partial<GameState> = { stage: "onside", quarter: 4, clock: 60, score: [3, 10], on: CONFIG.football.rules.onsideOn };
  const lineUp = (seed: number, call: "kickoff" | "onside"): FootballMatch => {
    const m = game({ seed, human: [true, true] }); m.state = state(late);
    expect(kinds(m.cards(0))).toEqual(["kickoff", "onside"]); expect(m.cards(1)).toEqual([]);
    m.step(DT, [pad({ call: kinds(m.cards(0)).indexOf(call) }), pad({ call: 0 })]); // the other side has no say
    return m;
  };
  /** Stops the needle and plays it to the result: what the kick said, and what it came to. */
  const boot = (m: FootballMatch, needle: number): { good: boolean; call: string } => {
    m.drain(); m.step(DT, [pad({ needle }), pad()]);
    const k = m.drain().find((e) => e.kind === "kick");
    until(m, () => m.phase === "result", () => [pad(), pad()]);
    return { good: k?.kind === "kick" && k.good, call: m.ruling!.call };
  };
  it("kicks off to the other side's 25 without a needle", () => {
    const m = lineUp(1, "kickoff");
    expect(m.phase).toBe("result"); expect(m.ruling!.call).toBe("touchback"); expect(m.state).toMatchObject({ stage: "scrimmage", offense: 1, on: 25, clock: 60 });
  });
  it("aims on the kick meter, as easy as a field goal from 30 yards", () => {
    const m = lineUp(1, "onside");
    expect(m.phase).toBe("kick"); expect(m.kickSpot!.yards).toBe(10);
    expect(meterDistance("onside", m.kickSpot!)).toBeCloseTo(CONFIG.football.rules.onsideMeterYards * YARD);
    expect(meterDistance("scrimmage", m.kickSpot!)).not.toBeCloseTo(meterDistance("onside", m.kickSpot!));
  });
  it("is the same kick for the same seed, and gets the ball back far more often with a good needle", () => {
    const got = (needle: number): number => {
      let n = 0;
      for (let seed = 0; seed < 400; seed++) {
        const m = lineUp(seed, "onside"), r = boot(m, needle);
        expect(r.call).toBe(r.good ? "onsideRecovered" : "onsideFailed");
        expect(m.state).toMatchObject(r.good ? { offense: 0, on: 45, stage: "scrimmage" } : { offense: 1, on: 55, stage: "scrimmage" });
        if (seed < 20) expect(boot(lineUp(seed, "onside"), needle)).toEqual(r);
        n += +r.good;
      }
      return n / 400;
    };
    expect(Math.abs(got(0) - CONFIG.football.rules.onsideGoodOdds)).toBeLessThan(0.08);
    expect(Math.abs(got(1) - CONFIG.football.rules.onsideMissOdds)).toBeLessThan(0.06);
  });
  it("hands the other computer a kick at any point, and it comes out the same there", () => {
    const copy = (s: MatchSnap): MatchSnap => JSON.parse(JSON.stringify(s)) as MatchSnap;
    for (let seed = 0; seed < 20; seed++) for (const at of ["call", "kick", "flight"] as const) {
      const m = game({ seed, human: [true, true] }), far = game({ seed, human: [true, true] }); m.state = state(late);
      if (at !== "call") m.step(DT, [pad({ call: 1 }), pad()]);
      if (at === "flight") m.step(DT, [pad({ needle: 0 }), pad()]);
      far.applySnapshot(copy(m.snapshot()));
      expect(far.snapshot()).toEqual(m.snapshot()); expect(far.state.stage).toBe("onside"); expect(far.cards(0)).toEqual(m.cards(0));
      for (const x of [m, far]) {
        if (at === "call") x.step(DT, [pad({ call: 1 }), pad()]);
        if (at !== "flight") x.step(DT, [pad({ needle: 0 }), pad()]);
        until(x, () => x.phase === "result", () => [pad(), pad()]);
      }
      expect(far.ruling).toEqual(m.ruling); expect(["onsideRecovered", "onsideFailed"]).toContain(far.ruling!.call);
      const third = game({ seed }); third.applySnapshot(copy(m.snapshot())); expect(third.ruling!.call).toBe(m.ruling!.call);
    }
  });
  it("is chosen and kicked by the AI when it is behind", () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 30; seed++) {
      const m = game({ seed }); m.state = state({ ...late, score: [3, 14] });
      until(m, () => m.phase === "result"); seen.add(m.ruling!.call);
    }
    expect([...seen].sort()).toEqual(["onsideFailed", "onsideRecovered"]);
  });
  it("ends a skipped drive where the kick is to be decided", () => {
    const m = game({ human: [true, false] }); m.state = state({ ...late, stage: "try", offense: 1, on: 97, score: [20, 6] });
    m.step(DT, [pad({ skip: true }), null]);
    for (let i = 0; i < 100 && m.skipping; i++) m.step(DT, [pad(), null]);
    expect(m.skipping).toBe(false); expect(m.state).toMatchObject({ stage: "onside", offense: 1 });
  });
});

describe("skipping their drive", () => {
  it("plays it out to the ball changing hands, a bit at a time", () => {
    for (let seed = 0; seed < 15; seed++) {
      const m = game({ seed, human: [true, false] });
      m.state = state({ offense: 1, opening: 1 });
      m.step(DT, [pad({ skip: true }), null]);
      let calls = 1; const ev = m.drain();
      while (m.skipping) { m.step(DT, [pad(), null]); ev.push(...m.drain()); expect(++calls).toBeLessThan(100); }
      expect(m.phase).toBe("result"); expect(m.state.offense === 0 || m.state.quarter === 3).toBe(true);
      expect(ev.some((e) => e.kind === "ruling")).toBe(true); expect(ev.every((e) => ["ruling", "phase", "swapSides"].includes(e.kind))).toBe(true);
    }
  });
  it("is not for your own drive or a drive a person is playing", () => {
    const m = game({ human: [true, false] }); m.state = state({ offense: 0 }); m.step(DT, [pad({ skip: true }), null]); expect(m.skipping).toBe(false);
    const two = game({ human: [true, true] }); two.state = state({ offense: 1 }); two.step(DT, [pad({ skip: true }), pad()]); expect(two.skipping).toBe(false);
  });
});

describe("snapshots", () => {
  const copy = (s: MatchSnap): MatchSnap => JSON.parse(JSON.stringify(s)) as MatchSnap;
  it("fit the relay in every phase and carry the whole game to another computer", () => {
    const m = game({ seed: 4 }), seen = new Set<string>(), far = game({ seed: 4 }); let own = 0;
    for (let i = 0; m.phase !== "over"; i++) {
      m.step(DT, NONE);
      if (i % 23) continue;
      const s = m.snapshot(), text = JSON.stringify(s); seen.add(m.phase);
      expect(text.length).toBeLessThan(1000); own = Math.max(own, JSON.stringify(s.slice(0, 5)).length);
      far.applySnapshot(copy(s)); expect(far.snapshot()).toEqual(s); expect(far.phase).toBe(m.phase); expect(far.cards(0)).toEqual(m.cards(0));
    }
    far.applySnapshot(copy(m.snapshot())); expect(far.phase).toBe("over"); expect(far.state).toEqual(m.state);
    expect(seen.size).toBe(4); expect(own).toBeLessThan(260);
  });
  it("keeps the cards the same while the clock runs into another situation", () => {
    const m = game({ human: [true, true] }), far = game({ human: [true, true] });
    m.state = state({ quarter: 2, clock: M.calls.halfSec + 0.5, running: true }); (m as unknown as { startCall(): void }).startCall();
    const cards = [m.cards(0), m.cards(1)];
    for (let i = 0; i < 90; i++) m.step(DT, [pad(), pad()]);
    expect(m.phase).toBe("call"); expect(m.state.clock).toBeLessThan(M.calls.halfSec);
    expect([m.cards(0), m.cards(1)]).toEqual(cards);
    far.applySnapshot(copy(m.snapshot())); expect([far.cards(0), far.cards(1)]).toEqual(cards);
  });
  it("lets the other computer finish the game", () => {
    for (const steps of [30, 200, 400, 700, 5000]) {
      const m = game({ human: [true, true] }), far = game();
      for (let i = 0; i < steps; i++) m.step(DT, [pad({ call: 0, action: true }), pad({ call: 0, action: true })]);
      far.applySnapshot(copy(m.snapshot())); expect(far.phase).toBe(m.phase);
      until(far, () => far.phase === "over"); expect(far.state.score[0]).not.toBe(far.state.score[1]);
    }
  });
  it("keeps the same play object while a play goes on", () => {
    const m = game(), far = game(); until(m, () => m.phase === "play"); far.applySnapshot(m.snapshot()); const p = far.play;
    for (let i = 0; i < 200; i++) m.step(DT, NONE);
    far.applySnapshot(m.snapshot()); expect(far.play).toBe(p); expect(far.play!.phase).toBe("live");
  });
  it("ignores garbage", () => {
    const m = game(); until(m, () => m.phase === "play"); const good = m.snapshot(), before = JSON.stringify(good);
    const bad: unknown[] = [null, undefined, 3, "x", {}, [], [1, 2, 3, 4, 5, 6], [[], [], [], [], [], []], good.slice(0, 5), [...good, []]];
    for (let part = 0; part < 5; part++) for (let i = 0; i < (good[part] as readonly number[]).length; i++) for (const v of [NaN, null, "7", 1e12, -1e12, 0.5]) {
      const s = good.map((x) => [...(x as readonly number[])]) as unknown[][]; s[part]![i] = v; bad.push(s);
    }
    const body = good[5] as readonly number[], swap = (i: number, v: unknown): unknown[] => [...good.slice(0, 5), body.map((x, j) => (i === j ? v : x))];
    bad.push(swap(2, 666), swap(2, 667), swap(2, NaN), swap(2, {}), [...good.slice(0, 5), Array(5000).fill(0)], [...good.slice(0, 4), [], []]);
    bad.push(good.map((x, i) => (i === 1 ? (x as readonly number[]).map((v, j) => (j === 3 ? 1 - v : v)) : x))); // a play run by the side without the ball
    for (const b of bad) { m.applySnapshot(b as MatchSnap); expect(JSON.stringify(m.snapshot())).toBe(before); }
    until(m, () => m.phase === "over");
  });
  it("hands a side to the AI and back", () => {
    const m = game({ human: [true, true] }); m.setHuman(0, false); m.setHuman(1, false);
    until(m, () => m.phase === "result", () => [pad(), pad()]);
    m.setHuman(0, true); m.setHuman(1, true); expect(m.phase).toBe("result");
  });
});
