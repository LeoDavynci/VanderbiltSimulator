import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { mulberry32 } from "../../src/props/ambientMath";
import { DEFENSE_PLAYS, OFFENSE_PLAYS } from "../../src/sim/footballPlays";
import { FootballSim } from "../../src/sim/footballSim";
import { IDLE_PAD, type Pad, type PlayResult, type PlaySetup, type SimEvent } from "../../src/sim/footballTypes";
import { plainRoster } from "../support/footballRoster";

const DT = 1 / 60, S = CONFIG.football.sim, AVERAGE = plainRoster(75), SNAP: Pad = { ...IDLE_PAD, action: true };
type Pads = readonly [Readonly<Pad> | null, Readonly<Pad> | null];
const NOBODY: Pads = [null, null];
const setup = (o: string, d: string, more: Partial<PlaySetup> = {}): PlaySetup => ({
  offense: 0, on: 30, hashX: 0, rosters: [AVERAGE, AVERAGE], offensePlay: OFFENSE_PLAYS.find((p) => p.id === o)!, defensePlay: DEFENSE_PLAYS.find((p) => p.id === d)!,
  difficulty: "normal", human: [false, false], seed: 1, ...more });
const snapped = (s: PlaySetup): FootballSim => { const sim = new FootballSim(s); sim.step(DT, s.offense ? [null, SNAP] : [SNAP, null]); return sim; };
/** Plays on to the whistle. */
const finish = (sim: FootballSim, pads: (sim: FootballSim) => Pads = () => NOBODY, each: () => void = () => {}): SimEvent[] => {
  const out: SimEvent[] = sim.drain();
  for (let i = 0; i < 1200 && sim.phase !== "dead"; i++) { sim.step(DT, pads(sim)); out.push(...sim.drain()); each(); }
  return out;
};
const sane = (sim: FootballSim): boolean => sim.players.every((p) => Number.isFinite(p.x + p.z + p.yaw + p.h + p.speed) && Math.abs(p.x) <= S.halfW + 3 && p.z > -13 && p.z < 104);

interface Tally { runs: number; runYards: number; passes: number; yards: number; thrown: number; caught: number; sacks: number; picks: number; fumbles: number; plays: number; longest: number; bad: number }
/** Many plays by the AI on both sides: every offense play against every defense, all over the field. */
function season(n: number, more: Partial<PlaySetup> = {}): Tally {
  const t: Tally = { runs: 0, runYards: 0, passes: 0, yards: 0, thrown: 0, caught: 0, sacks: 0, picks: 0, fumbles: 0, plays: n, longest: 0, bad: 0 };
  for (let i = 0; i < n; i++) {
    const op = OFFENSE_PLAYS[i % 12]!, on = 10 + (i * 37) % 80, sim = snapped(setup(op.id, DEFENSE_PLAYS[Math.floor(i / 12) % 6]!.id, { on, hashX: ((i % 3) - 1) * 6, offense: i % 2 ? 1 : 0, seed: i * 7919 + 1, ...more }));
    const events = finish(sim), r = sim.result, down = r?.kind === "down" ? r : null, pick = down?.play === "interception", gain = down && !pick ? down.on - on : 0;
    t.longest = Math.max(t.longest, sim.t);
    if (!r || !sane(sim)) t.bad++;
    if (events.some((e) => e.kind === "fumble")) t.fumbles++;
    t.yards += gain;
    if (op.reads.length === 0) { t.runs++; t.runYards += gain; continue; }
    t.passes++;
    if (events.some((e) => e.kind === "throw")) t.thrown++;
    if (events.some((e) => e.kind === "catch")) t.caught++;
    if (pick || events.some((e) => e.kind === "interception")) t.picks++;
    if (down?.play === "sack") t.sacks++;
  }
  return t;
}

describe("2,000 plays", () => {
  const t = season(2000), show = JSON.stringify(t);
  it("come out like football", () => {
    expect(t.bad, show).toBe(0);
    expect(t.longest, show).toBeLessThanOrEqual(15.01);
    expect(t.runYards / t.runs, show).toBeGreaterThan(3); expect(t.runYards / t.runs, show).toBeLessThan(6);
    expect(t.caught / t.thrown, show).toBeGreaterThan(0.5); expect(t.caught / t.thrown, show).toBeLessThan(0.7);
    expect(t.sacks / t.passes, show).toBeGreaterThan(0.04); expect(t.sacks / t.passes, show).toBeLessThan(0.1);
    expect(t.picks / t.thrown, show).toBeGreaterThan(0.015); expect(t.picks / t.thrown, show).toBeLessThan(0.05);
    expect(t.fumbles / t.plays, show).toBeGreaterThan(0); expect(t.fumbles / t.plays, show).toBeLessThan(0.03);
  });
  it("go better for a better team, on both sides of the ball", () => {
    const good = plainRoster(90), up = season(300, { offense: 0, rosters: [good, AVERAGE] }), down = season(300, { offense: 0, rosters: [AVERAGE, good] });
    const mine = t.yards / t.plays;
    expect(up.yards / up.plays).toBeGreaterThan(mine + 0.8); expect(down.yards / down.plays).toBeLessThan(mine - 0.8);
  });
  it("go better for the AI on hard than on easy, on both sides of the ball", () => {
    const by = (difficulty: "easy" | "hard", side: 0 | 1): number => { const s = season(720, { offense: 0, difficulty, human: side ? [true, false] : [false, true] }); return (s.yards - 30 * s.picks) / s.plays; }; // a pick costs about 30 yards
    expect(by("hard", 0)).toBeGreaterThan(by("easy", 0) + 0.3); // it has the ball
    expect(by("hard", 1)).toBeLessThan(by("easy", 1) - 0.3); // it defends
  });
});

describe("one play", () => {
  it("waits for the snap, and is the same play for the same seed", () => {
    const sim = new FootballSim(setup("slants", "man"));
    for (let i = 0; i < 300; i++) sim.step(DT, NOBODY);
    expect(sim.phase).toBe("set"); expect(sim.t).toBe(0);
    const run = (seed: number): string => { const s = snapped(setup("slants", "man", { seed })), e = finish(s); return JSON.stringify([s.result, e, s.snapshot()]); };
    expect(run(5)).toBe(run(5)); expect(run(5)).not.toBe(run(6));
  });

  it("moves nobody faster than he can run, or anywhere in one step", () => {
    for (const [o, d] of [["verticals", "cover2"], ["inside", "goalLine"], ["reverse", "blitz"]] as const) {
      const sim = snapped(setup(o, d)), last = sim.players.map((p) => [p.x, p.z] as const).map((p) => [...p] as [number, number]);
      const check = (): void => sim.players.forEach((p, i) => { expect(Math.hypot(p.x - last[i]![0], p.z - last[i]![1])).toBeLessThan(0.35); expect(p.speed).toBeLessThan(11); last[i] = [p.x, p.z]; });
      finish(sim, () => NOBODY, check);
      for (let i = 0; i < 240; i++) { sim.step(DT, NOBODY); check(); }
    }
  });

  it("winds up for 0.24 seconds before the ball leaves", () => {
    const sim = snapped(setup("curls", "cover3"));
    for (let i = 0; i < 60; i++) sim.step(DT, [IDLE_PAD, null]);
    sim.step(DT, [{ ...IDLE_PAD, throwTo: 0, power: 1 }, null]);
    expect(sim.players[0]!.act).toBe("throw"); expect(sim.ball.held).toBe(0);
    let steps = 0;
    while (sim.ball.held === 0) { sim.step(DT, [IDLE_PAD, null]); steps++; }
    expect(Math.abs(steps * DT - S.releaseSec)).toBeLessThan(DT * 1.5);
    expect(sim.ball.target).toBe(2); expect(sim.ball.y).toBeGreaterThan(1.7);
    const land = { ...sim.ball.land! }; // it flies a true arc: what it says about where it comes down holds all the way
    while (sim.ball.target >= 0) { const b = sim.ball, t = b.land!.t; expect(Math.hypot(b.x + b.vx * t - land.x, b.z + b.vz * t - land.z)).toBeLessThan(0.05); sim.step(DT, [IDLE_PAD, null]); }
  });

  it("does not let the quarterback throw once he is past the line", () => {
    let past = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const sim = snapped(setup("verticals", "prevent", { seed })); // he runs for it, and tries to throw as soon as he is over
      const e = finish(sim, (s) => { const over = s.players[0]!.z > s.los + 0.2; if (over) past++; return [{ ...IDLE_PAD, mx: 0.6, mz: 0.8, sprint: true, throwTo: over ? 1 : -1 }, null]; });
      expect(e.some((x) => x.kind === "throw")).toBe(false);
      if (sim.result?.kind === "down" && sim.result.on > 30) expect(["run", "fumble"]).toContain(sim.result.play);
    }
    expect(past).toBeGreaterThan(100);
  });

  it("hands off by itself, twice on a reverse, and gives the pad the runner", () => {
    const one = snapped(setup("inside", "cover2")), e = finish(one, () => [IDLE_PAD, null]);
    expect(e.filter((x) => x.kind === "handoff")).toEqual([{ kind: "handoff", who: 1 }]); expect(one.controlled[0]).toBe(1);
    let both = 0;
    for (let seed = 1; seed <= 20; seed++) both += finish(snapped(setup("reverse", "cover2", { seed }))).filter((x) => x.kind === "handoff").length === 2 ? 1 : 0;
    expect(both).toBeGreaterThan(14);
  });

  it("gets everyone back on his feet after the whistle, some glad and some not", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 6; seed++) {
      const sim = snapped(setup("curls", "blitz", { seed }));
      finish(sim);
      for (let i = 0; i < 200; i++) { sim.step(DT, NOBODY); for (const p of sim.players) seen.add(p.act); }
      expect(sim.players.every((p) => p.act !== "down")).toBe(true); expect(sane(sim)).toBe(true);
    }
    for (const a of ["down", "celebrate", "slump", "run", "ready"]) expect(seen).toContain(a);
  });

  it("scores at the goal line and calls a safety spot by its place", () => {
    const results: PlayResult[] = [];
    for (let seed = 1; seed <= 40; seed++) { const sim = snapped(setup("inside", "cover3", { on: 98, seed })); finish(sim); results.push(sim.result!); }
    const td = results.filter((r) => r.kind === "down" && r.how === "score");
    expect(td.length).toBeGreaterThan(8);
    for (const r of td) if (r.kind === "down" && r.ball === 0) expect(r.on).toBeGreaterThanOrEqual(100);
    const own = snapped(setup("verticals", "blitz", { on: 2 })); // a quarterback who stands in his own end zone
    finish(own, () => [IDLE_PAD, null]);
    expect(own.result).toMatchObject({ kind: "down", play: "sack", ball: 0 }); expect(own.result!.kind === "down" && own.result!.on).toBeLessThan(0);
  });
});

describe("pads", () => {
  /** Drops back, throws to a receiver by the clock, then runs for it. */
  const thrower = (who: number, power: number) => (s: FootballSim, side: 0 | 1): Pad => {
    const me = s.players[s.controlled[side]]!;
    if (s.ball.held === 0) return { ...IDLE_PAD, mz: s.t < 0.8 ? -0.7 : 0, throwTo: s.t > 1.5 && me.act !== "throw" ? who : -1, power };
    return { ...IDLE_PAD, mz: 1, sprint: true, action: Math.floor(s.t * 60) % 40 === 0 };
  };
  /** Chases the ball with the nearest man. */
  const chaser = (s: FootballSim, side: 0 | 1): Pad => {
    const me = s.players[s.controlled[side]]!, dx = s.ball.x - me.x, dz = s.ball.z - me.z, d = Math.hypot(dx, dz) || 1;
    return { ...IDLE_PAD, mx: dx / d, mz: dz / d, sprint: true, hit: d < 1.6, action: s.ball.target >= 0 && (s.ball.land?.t ?? 9) < 0.25, swap: Math.floor(s.t * 60) % 45 === 0 };
  };

  it("lets two scripted people play each other, whichever has the ball", () => {
    const kinds = new Set<string>();
    for (const offense of [0, 1] as const) for (let seed = 1; seed <= 25; seed++) {
      const sim = snapped(setup("crossers", "man", { offense, seed, human: [true, true] })), qb = thrower(seed % 5, (seed % 3) / 2);
      const e = finish(sim, (s) => (offense ? [chaser(s, 0), qb(s, 1)] : [qb(s, 0), chaser(s, 1)]), () => { const [a, b] = sim.controlled; expect((offense ? b : a) < 11 && (offense ? a : b) > 10).toBe(true); });
      for (const x of e) kinds.add(x.kind);
      expect(sim.result).not.toBeNull(); expect(sane(sim)).toBe(true);
    }
    for (const k of ["snap", "throw", "catch", "tackle", "whistle"]) expect(kinds).toContain(k);
  });

  it("counts a button pressed between two steps once, and moves who it should", () => {
    const sim = snapped(setup("inside", "cover2", { human: [false, true] })), first = sim.controlled[1];
    sim.step(DT / 3, [null, { ...IDLE_PAD, swap: true }]); expect(sim.controlled[1]).toBe(first);
    sim.step(DT, [null, IDLE_PAD]); const next = sim.controlled[1]; expect(next).not.toBe(first);
    sim.step(DT, [null, IDLE_PAD]); expect(sim.controlled[1]).toBe(next);
    const pass = snapped(setup("verticals", "cover2", { human: [false, true] })), x = pass.players[pass.controlled[1]]!.x;
    for (let i = 0; i < 40; i++) pass.step(DT, [null, { ...IDLE_PAD, mx: 1, sprint: true }]);
    expect(pass.players[pass.controlled[1]]!.x).toBeGreaterThan(x + 1); expect(pass.stamina[1]).toBeLessThan(1);
  });
});

describe("snapshots", () => {
  it("stay under 650 bytes and carry on to a whistle on a new sim with nobody jumping", () => {
    let biggest = 0;
    for (let i = 0; i < 48; i++) {
      const s = setup(OFFENSE_PLAYS[i % 12]!.id, DEFENSE_PLAYS[i % 6]!.id, { seed: i + 1, on: 5 + i * 2, hashX: 6, offense: i % 2 ? 1 : 0 }), sim = snapped(s), cut = 20 + i * 4;
      for (let n = 0; n < cut && sim.phase !== "dead"; n++) { sim.step(DT, NOBODY); biggest = Math.max(biggest, JSON.stringify(sim.snapshot()).length); }
      const snap = JSON.parse(JSON.stringify(sim.snapshot())) as number[], twin = new FootballSim(s);
      expect(snap.every((n) => Number.isSafeInteger(n) && n >= 0)).toBe(true);
      twin.applySnapshot(snap);
      expect(twin.phase).toBe(sim.phase); expect(twin.controlled).toEqual(sim.controlled); expect(twin.ball.held).toBe(sim.ball.held); expect(twin.ball.target).toBe(sim.ball.target);
      expect(Math.hypot(twin.ball.x - sim.ball.x, twin.ball.y - sim.ball.y, twin.ball.z - sim.ball.z)).toBeLessThan(0.03);
      twin.players.forEach((p, n) => { const q = sim.players[n]!; expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(0.03); expect(p.act).toBe(q.act); expect(Math.abs(p.h - q.h)).toBeLessThan(0.1); });
      if (sim.result) expect(twin.result?.kind).toBe(sim.result.kind);
      // The random numbers go on from the same place.
      expect(twin.rnd()).toBe(sim.rnd());
      const last = twin.players.map((p) => ({ x: p.x, z: p.z }));
      finish(twin, () => NOBODY, () => twin.players.forEach((p, n) => { expect(Math.hypot(p.x - last[n]!.x, p.z - last[n]!.z)).toBeLessThan(0.35); last[n] = { x: p.x, z: p.z }; }));
      expect(twin.result).not.toBeNull(); expect(sane(twin)).toBe(true);
    }
    expect(biggest).toBeLessThan(650);
  });

  it("ignores anything of the wrong shape, and survives anything of the right one", () => {
    const sim = snapped(setup("flood", "man"));
    for (let i = 0; i < 70; i++) sim.step(DT, NOBODY);
    const good = sim.snapshot(), before = JSON.stringify(good);
    const junk: unknown[] = [null, undefined, 7, "x", {}, [], good.slice(1), [...good, 1], good.map(() => NaN), good.map(() => -1), good.map(() => Number.MAX_SAFE_INTEGER), good.map((n, i) => (i === 9 ? 0.5 : n)), good.map((n, i) => (i === 3 ? "1" : n)), good.map((n) => [n])];
    for (const j of junk) { expect(() => sim.applySnapshot(j as number[])).not.toThrow(); expect(JSON.stringify(sim.snapshot())).toBe(before); }
    const rnd = mulberry32(3);
    for (let i = 0; i < 300; i++) {
      const s = snapped(setup(OFFENSE_PLAYS[i % 12]!.id, DEFENSE_PLAYS[i % 6]!.id));
      s.applySnapshot(good.map((n) => (rnd() < 0.15 ? Math.floor(n * rnd()) : n)));
      expect(() => { for (let n = 0; n < 120; n++) s.step(DT, NOBODY); s.snapshot(); }).not.toThrow();
      expect(sane(s)).toBe(true);
    }
  });
});

it("costs well under 0.3 ms a step", () => {
  const sim = snapped(setup("verticals", "cover2")), t = performance.now();
  let steps = 0;
  for (let i = 0; i < 10; i++) { const s = snapped(setup("verticals", "cover2", { seed: i })); while (s.phase !== "dead") { s.step(DT, NOBODY); steps++; } }
  expect((performance.now() - t) / steps).toBeLessThan(0.3); expect(sim.phase).toBe("live");
});
