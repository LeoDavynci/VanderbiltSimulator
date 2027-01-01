import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { mulberry32 } from "../../src/props/ambientMath";
import { DEFENSE_PLAYS, OFFENSE_PLAYS } from "../../src/sim/footballPlays";
import { runner } from "../../src/sim/footballAi";
import { FootballSim } from "../../src/sim/footballSim";
import { FIELD_PLAYERS, IDLE_PAD, RECEIVERS, TEAM_SIZE, type Pad, type PlayResult, type PlaySetup, type SimEvent } from "../../src/sim/footballTypes";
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

it("is seven a side, with three to throw to", () => {
  expect([TEAM_SIZE, FIELD_PLAYERS, [...RECEIVERS]]).toEqual([7, 14, [2, 3, 4]]);
  expect(new FootballSim(setup("curls", "cover2")).players).toHaveLength(FIELD_PLAYERS);
});

describe("2,000 plays", () => {
  const t = season(2000), show = JSON.stringify(t);
  it("come out like football", () => {
    expect(t.bad, show).toBe(0);
    expect(t.longest, show).toBeLessThanOrEqual(15.01);
    // Seven a side is an arcade game: open field, long runs, few sacks. Measured: 7.7 yards a run, 67% caught, 3.4% sacks, 1.8% picks, 2.1% fumbles.
    expect(t.runYards / t.runs, show).toBeGreaterThan(5); expect(t.runYards / t.runs, show).toBeLessThan(11);
    expect(t.caught / t.thrown, show).toBeGreaterThan(0.55); expect(t.caught / t.thrown, show).toBeLessThan(0.75);
    expect(t.sacks / t.passes, show).toBeGreaterThan(0.01); expect(t.sacks / t.passes, show).toBeLessThan(0.08);
    expect(t.picks / t.thrown, show).toBeGreaterThan(0.008); expect(t.picks / t.thrown, show).toBeLessThan(0.05);
    expect(t.fumbles / t.plays, show).toBeGreaterThan(0); expect(t.fumbles / t.plays, show).toBeLessThan(0.035);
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

  it("throws almost at once: the ball leaves 0.12 seconds after the key", () => {
    expect(S.releaseSec).toBe(0.12);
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
      const sim = snapped(setup("crossers", "man", { offense, seed, human: [true, true] })), qb = thrower(seed % RECEIVERS.length, (seed % 3) / 2);
      const e = finish(sim, (s) => (offense ? [chaser(s, 0), qb(s, 1)] : [qb(s, 0), chaser(s, 1)]), () => { const [a, b] = sim.controlled; expect((offense ? b : a) < TEAM_SIZE && (offense ? a : b) >= TEAM_SIZE).toBe(true); });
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

describe("offense choices", () => {
  const mine = { human: [true, false] } as const;
  /** Throws 200 curls to the first receiver, with a defender beside him or nobody near. */
  const caught = (button: "action" | "hit" | null, tight: boolean): { catches: number; after: number; picks: number; atOnce: number } => {
    const r = { catches: 0, after: 0, picks: 0, atOnce: 0 };
    for (let seed = 1; seed <= 200; seed++) {
      const sim = snapped(setup("curls", "prevent", { ...mine, seed })); let set = false, at = 0, spot = 0;
      const e = finish(sim, (s) => {
        if (s.ball.held === 0) return [{ ...IDLE_PAD, throwTo: s.t > 1.9 && s.players[0]!.act !== "throw" ? 0 : -1, power: 0.6 }, null];
        const l = s.ball.target >= 0 ? s.ball.land : null;
        if (l && !set && l.t < 0.25) {
          set = true;
          s.bodies.slice(TEAM_SIZE).forEach((d, i) => { if (d.tie >= 0) s.bodies[d.tie]!.tie = -1; Object.assign(d, { x: tight && i === 4 ? l.x + 0.6 : l.x + 9 + i, z: tight && i === 4 ? l.z + 0.6 : l.z + 6, vx: 0, vz: 0, tie: -1, act: "ready" }); });
          return [{ ...IDLE_PAD, ...(button ? { [button]: true } : {}) }, null];
        }
        return [s.ball.held > 0 ? { ...IDLE_PAD, mz: 1 } : IDLE_PAD, null];
      }, () => { if (!at && sim.ball.held === 2) { at = sim.t; spot = sim.players[2]!.z; } });
      if (e.some((x) => x.kind === "interception")) r.picks++;
      if (at && sim.result?.kind === "down") { r.catches++; r.after += sim.result.on * 0.9144 - spot; if (sim.t - at < 0.6) r.atOnce++; }
    }
    return { ...r, after: r.after / r.catches };
  };
  it("lets a receiver run on, go up for it, or go down with it", () => {
    const open = { run: caught(null, false), up: caught("action", false), down: caught("hit", false) }, close = { run: caught(null, true), up: caught("action", true), down: caught("hit", true) }, show = JSON.stringify({ open, close });
    expect(close.up.catches, show).toBeGreaterThan(close.run.catches * 1.05); expect(close.down.catches, show).toBeGreaterThan(close.run.catches * 1.05); // in a crowd
    expect(open.up.catches, show).toBeLessThan(open.run.catches); expect(open.run.after, show).toBeGreaterThan(open.up.after); expect(open.up.after, show).toBeGreaterThan(open.down.after + 1); // with room
    expect(open.down.atOnce, show).toBe(open.down.catches);
  });

  it("does not let keys held in the air pull a receiver off the ball, and takes him that way from the catch", () => {
    let caught = 0;
    for (const way of [-1, 1]) for (let seed = 1; seed <= 20; seed++) {
      // Two of the same play: on one the side key is held all the while the ball is in the air, on the other nothing is.
      const idle = snapped(setup("curls", "prevent", { ...mine, seed })), held = snapped(setup("curls", "prevent", { ...mine, seed })), both = [idle, held];
      const step = (): void => both.forEach((s) => {
        const air = s.ball.held !== 0;
        const pad = !air ? { ...IDLE_PAD, throwTo: s.t > 1.9 && s.players[0]!.act !== "throw" ? 0 : -1 } : s === held ? { ...IDLE_PAD, mx: way, sprint: true } : IDLE_PAD;
        s.step(DT, [pad, null]);
        if (s.ball.target >= 0 && s.ball.held < 0) s.bodies.slice(TEAM_SIZE).forEach((d, i) => { if (d.tie >= 0) s.bodies[d.tie]!.tie = -1; Object.assign(d, { x: s.players[2]!.x + 9 + i, z: s.players[2]!.z + 8, vx: 0, vz: 0, tie: -1 }); }); // nobody near
      });
      for (let i = 0; i < 600 && idle.phase === "live" && (idle.ball.held === 0 || idle.ball.target >= 0); i++) {
        step();
        expect([held.players[2]!.x, held.players[2]!.z, held.ball.held]).toEqual([idle.players[2]!.x, idle.players[2]!.z, idle.ball.held]);
      }
      if (idle.ball.held !== 2 || idle.phase !== "live") continue;
      caught++;
      for (let i = 0; i < 18; i++) step(); // 0.3 seconds
      expect((held.bodies[2]!.vx - idle.bodies[2]!.vx) * way).toBeGreaterThan(1);
      expect((held.players[2]!.x - idle.players[2]!.x) * way).toBeGreaterThan(0.1);
    }
    expect(caught).toBeGreaterThan(25);
  });

  it("keeps a quarterback who stands still clean for about four seconds against two rushers", () => {
    for (const call of ["cover2", "man", "prevent"]) {
      expect(DEFENSE_PLAYS.find((p) => p.id === call)!.jobs.filter((j) => j.kind !== "man" && j.kind !== "zone")).toHaveLength(2);
      const down: number[] = [];
      for (const play of OFFENSE_PLAYS.filter((p) => p.reads.length)) for (let seed = 1; seed <= 30; seed++) {
        const sim = snapped(setup(play.id, call, { ...mine, seed }));
        finish(sim, () => [IDLE_PAD, null]);
        down.push(sim.t);
      }
      down.sort((a, b) => a - b);
      expect(down[Math.floor(down.length * 0.05)], call).toBeGreaterThanOrEqual(3.5); // all but one in twenty
      expect(down[Math.floor(down.length / 2)], call).toBeGreaterThanOrEqual(4);
    }
  });

  it("goes up for it as well for a key pressed early as for one pressed late", () => {
    const up = (pressAt: number): { inAir: number; caught: number } => { // pressed this long before it comes down, or as soon as it is thrown
      const n = { inAir: 0, caught: 0 };
      for (let seed = 1; seed <= 150; seed++) {
        const sim = snapped(setup("curls", "prevent", { ...mine, seed })); let pressed = false, air = 0;
        const e = finish(sim, (s) => {
          if (s.ball.held === 0) return [{ ...IDLE_PAD, throwTo: s.t > 1.9 && s.players[0]!.act !== "throw" ? 0 : -1, power: 0.2 }, null];
          if (pressed || !s.ball.land || s.ball.land.t > pressAt) return [IDLE_PAD, null];
          pressed = true; return [{ ...IDLE_PAD, action: true }, null];
        }, () => { if (sim.ball.target === 2) air = sim.bodies[2]!.h; });
        if (air > 0.3) n.inAir++;
        if (e.some((x) => x.kind === "catch")) n.caught++;
      }
      return n;
    };
    const late = up(0.25);
    for (const at of [0.59, 9]) { const early = up(at), show = JSON.stringify({ at, early, late }); expect(early.inAir, show).toBeGreaterThanOrEqual(late.inAir); expect(early.caught, show).toBeGreaterThan(late.caught * 0.93); }
  });

  it("throws it away on X, unless the sack comes first, and only behind the line", () => {
    const away = (after: number): PlayResult[] => Array.from({ length: 40 }, (_, seed) => { const sim = snapped(setup("curls", "blitz", { ...mine, seed })); const e = finish(sim, (s) => [{ ...IDLE_PAD, dive: s.t > after && s.ball.held === 0 }, null]); expect(e.some((x) => x.kind === "interception" || x.kind === "catch")).toBe(false); return sim.result!; });
    expect(away(1).every((r) => r.kind === "incomplete")).toBe(true);
    const late = away(2.2); expect(late.some((r) => r.kind === "down" && r.play === "sack")).toBe(true); expect(late.some((r) => r.kind === "incomplete")).toBe(true);
  });

  it("holds blocks longer for a runner who waits behind the line", () => {
    const yards = (wait: boolean): number => {
      let sum = 0;
      for (let seed = 1; seed <= 800; seed++) {
        const sim = snapped(setup("draw", DEFENSE_PLAYS[seed % 10]!.id, { ...mine, seed }));
        const pad = { ...IDLE_PAD };
        finish(sim, (s) => { const b = s.bodies[1]!; if (s.ball.held !== 1) return [IDLE_PAD, null]; runner(s, b, pad, DT, true); return [{ ...pad, sprint: !wait || b.z > s.los - 0.3, action: false, hit: false, dive: false }, null]; });
        sum += sim.result?.kind === "down" ? sim.result.on - 30 : 0;
      }
      return sum / 800;
    };
    const patient = yards(true), hasty = yards(false); expect(patient, `${patient} ${hasty}`).toBeGreaterThan(hasty + 0.5);
  });
});

describe("defense buttons", () => {
  const people = { offense: 1, human: [true, false] } as const;
  /** Moves the pad to a defender before the snap, by holding the way to him. */
  const pick = (sim: FootballSim, who: number): void => { for (let i = 0; i < 12 && sim.controlled[0] !== who; i++) { const a = sim.players[sim.controlled[0]]!, b = sim.players[who]!, d = Math.hypot(b.x - a.x, b.z - a.z); sim.step(DT, [{ ...IDLE_PAD, swap: true, mx: (b.x - a.x) / d, mz: (b.z - a.z) / d }, null]); } expect(sim.controlled[0]).toBe(who); };

  it("switches to the nearest man the held way, and to the one by the ball without one", () => {
    const sim = new FootballSim(setup("curls", "cover2", people)), at = (): { x: number; z: number } => sim.players[sim.controlled[0]]!, from = at().x;
    sim.step(DT, [{ ...IDLE_PAD, swap: true, mx: 1 }, null]); expect(at().x).toBeGreaterThan(from + 2);
    sim.step(DT, [{ ...IDLE_PAD, swap: true, mx: -1 }, null]); // back inside, and from there to the safety
    sim.step(DT, [{ ...IDLE_PAD, swap: true, mz: 1 }, null]); expect(at().z).toBeGreaterThan(sim.los + 6);
    sim.step(DT, [{ ...IDLE_PAD, swap: true }, null]); expect(at().z).toBeLessThan(sim.los + 2);
  });

  it("lets a linebacker walk up before the snap, but not onto the line", () => {
    for (const [who, least] of [[9, 1.99], [8, 0.79]] as const) { // a linebacker, then an end
      const sim = new FootballSim(setup("curls", "goalLine", people)); pick(sim, who);
      for (let i = 0; i < 180; i++) sim.step(DT, [{ ...IDLE_PAD, mz: -1 }, null]);
      const z = sim.players[who]!.z - sim.los; expect(z).toBeGreaterThan(least); expect(z).toBeLessThan(least + 0.1);
      expect(Math.abs(sim.bodies[who]!.vz)).toBeLessThan(0.1); // and he starts from there standing still
    }
  });

  it("gives a man sent out of coverage by hand no free way to the quarterback", () => {
    const passes = OFFENSE_PLAYS.filter((p) => p.reads.length), n = 210;
    const sacks = (call: string, who: number): number => {
      let sum = 0;
      for (let seed = 1; seed <= n; seed++) {
        const sim = new FootballSim(setup(passes[seed % passes.length]!.id, call, { ...people, seed })); pick(sim, who); sim.step(DT, [null, SNAP]);
        finish(sim, (s) => { const me = s.players[s.controlled[0]]!, q = s.players[Math.max(0, s.ball.held)]!, d = Math.hypot(q.x - me.x, q.z - me.z) || 1; return [{ ...IDLE_PAD, mx: (q.x - me.x) / d, mz: (q.z - me.z) / d, sprint: true }, null]; });
        if (sim.result?.kind === "down" && sim.result.play === "sack") sum++;
      }
      return sum / n;
    };
    const lb = ["cover2", "cover3", "quarters", "man"].map((call) => sacks(call, 9)); // a linebacker from where he stands
    for (const s of lb) expect(s, `${lb}`).toBeLessThan(0.1);
    expect(sacks("cover3", 13)).toBeLessThan(0.14); // and the safety who comes around the outside
  });

  it("gets off a block sooner with good timing, and no sooner by mashing", () => {
    const blocked = (press: (act: string, t: number, n: number) => boolean): number => {
      let held = 0;
      for (let seed = 1; seed <= 60; seed++) {
        const sim = new FootballSim(setup("postCorner", "cover2", { offense: 1, human: [true, true], seed })); pick(sim, 8); sim.step(DT, [null, SNAP]); // a quarterback who holds on to it
        for (let n = 0; n < 240 && sim.phase === "live" && sim.ball.held === 0; n++) {
          const me = sim.bodies[8]!, q = sim.players[0]!, d = Math.hypot(q.x - me.x, q.z - me.z); if (me.tie >= 0) held++;
          sim.step(DT, [{ ...IDLE_PAD, mx: (q.x - me.x) / d, mz: (q.z - me.z) / d, sprint: true, hit: me.tie >= 0 && press(me.act, me.actT, n) }, IDLE_PAD]);
        }
      }
      return held;
    };
    const none = blocked(() => false), timed = blocked((act, t) => act === "block" && t > S.shed.soonSec + DT), mashed = blocked((_, _t, n) => n % 8 === 0);
    expect(timed).toBeLessThan(none * 0.92); expect(mashed).toBeGreaterThan(none * 0.95);
  });

  /** Puts the man on the pad somewhere, free, coming at v m/s down the field. */
  const place = (sim: FootballSim, x: number, z: number, v: number): void => { const b = sim.bodies[sim.controlled[0]]!; if (b.tie >= 0) sim.bodies[b.tie]!.tie = -1; Object.assign(b, { x, z, vx: 0, vz: -v, speed: v, tie: -1, wait: 0, act: "run", actT: 0 }); };

  it("goes for the pick with Space, and only knocks it down with E", () => {
    const count = (button: "action" | "hit" | null): { picks: number; catches: number; down: number } => {
      const n = { picks: 0, catches: 0, down: 0 };
      for (let seed = 1; seed <= 200; seed++) {
        const sim = new FootballSim(setup("curls", "prevent", { ...people, seed })); sim.step(DT, [null, SNAP]);
        let up = false;
        for (const e of finish(sim, (s) => { // beside where it lands, just before it does
          const l = s.ball.target >= 0 ? s.ball.land : null; if (!l || up || l.t > 0.2) return [IDLE_PAD, null];
          up = true; place(sim, l.x, l.z + 0.7, 0); return [{ ...IDLE_PAD, ...(button ? { [button]: true } : {}) }, null];
        }, () => { if (up && sim.phase === "live" && sim.players[sim.controlled[0]]!.act === "down") n.down++; })) { if (e.kind === "interception") n.picks++; if (e.kind === "catch") n.catches++; }
      }
      return n;
    };
    const pick = count("action"), knock = count("hit"), none = count(null), show = JSON.stringify({ pick, knock, none });
    expect(pick.picks, show).toBeGreaterThan(none.picks * 1.5); expect(knock.picks, show).toBeLessThan(pick.picks / 4);
    expect(knock.catches, show).toBeLessThan(none.catches * 0.85); expect(knock.catches, show).toBeLessThan(pick.catches * 0.8); // the safe stop
    expect(pick.down, show).toBeGreaterThan(knock.down); // he is on the ground after a miss
  });

  it("makes a big hit a gamble: more misses than running into him, and more fumbles", () => {
    const tackle = (hit: boolean): { missed: number; fumbles: number; made: number } => {
      const r = { missed: 0, fumbles: 0, made: 0 };
      for (let seed = 1; seed <= 900; seed++) {
        const sim = new FootballSim(setup("inside", "prevent", { ...people, seed })); sim.step(DT, [null, SNAP]);
        let met = false, first = true;
        for (const e of finish(sim, (s) => {
          const b = s.players[1]!;
          if (!met && s.ball.held === 1 && b.z > s.los) { met = true; place(sim, b.x, b.z + 1.8, 4); }
          return [{ ...IDLE_PAD, mz: -1, hit: hit && met }, null];
        })) {
          if ((e.kind === "broken" || e.kind === "tackle") && met && first) { first = false; if (e.by !== sim.controlled[0]) break; if (e.kind === "broken") r.missed++; else r.made++; }
          if (e.kind === "fumble" && !first) r.fumbles++;
        }
      }
      return r;
    };
    const safe = tackle(false), big = tackle(true), show = JSON.stringify({ safe, big });
    expect(big.missed / (big.missed + big.made), show).toBeGreaterThan(safe.missed / (safe.missed + safe.made) + 0.05); expect(big.fumbles / big.made, show).toBeGreaterThan(safe.fumbles / safe.made * 1.2);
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
