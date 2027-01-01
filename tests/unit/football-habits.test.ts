import { describe, expect, it } from "vitest";
import { gameRoster } from "../../shared/secTeams";
import { CONFIG } from "../../src/core/config";
import { kickoff } from "../../src/modes/footballRules";
import { mulberry32 } from "../../src/props/ambientMath";
import { choose, offered } from "../../src/sim/footballCalls";
import { FootballMatch } from "../../src/sim/footballMatch";
import { DEFENSE_PLAYS, OFFENSE_PLAYS } from "../../src/sim/footballPlays";
import { runner } from "../../src/sim/footballAi";
import { FootballSim } from "../../src/sim/footballSim";
import { IDLE_PAD, TEAM_SIZE, toSevenRoster, type Difficulty, type GameState, type MatchSnap, type Pad } from "../../src/sim/footballTypes";

/** A team as the game fields it: seven a side. */
const seven = (id: Parameters<typeof gameRoster>[0]) => toSevenRoster(gameRoster(id));

/** One thing done on every play. plays: what it calls, the first one offered. qb: until he throws or hands it off. */
interface Habit { plays: readonly string[]; qb: (s: FootballSim) => Partial<Pad> }
/** Flat out up the field, away from the man in front, with one well timed juke. */
function run(s: FootballSim): Partial<Pad> {
  const me = s.players[s.controlled[0]]!;
  let near = 7, dx = 0;
  for (const p of s.players.slice(TEAM_SIZE)) { const d = Math.hypot(p.x - me.x, p.z - me.z); if (d < near && p.act !== "down" && p.z > me.z - 0.5) { near = d; dx = me.x - p.x; } }
  return { mx: Math.abs(me.x) > 21 ? -Math.sign(me.x) * 0.3 : near < 7 ? Math.sign(dx) * (near < 4 ? 1 : 0.6) : 0, mz: 1, sprint: true, action: near < 1.7 };
}
/** Never throws: flat out toward one side after so many seconds, then the way the AI carries it. */
const sideways = (side: 1 | -1, late: number): Habit => ({ plays: ["verticals", "flood", "postCorner", "crossers"], qb: (s) => {
  const t = s.t - late, pad: Pad = { ...IDLE_PAD };
  if (t < 1.35) return t < 0 ? { mz: -0.3 } : { mx: side, mz: t < 0.55 ? -0.2 : 0.45, sprint: true };
  runner(s, s.bodies[0]!, pad, 1 / 60, true); return { ...pad, throwTo: -1 };
} });
const HABITS: Record<string, Habit> = {
  ...Object.fromEntries([0, 1, 2].map((to): [string, Habit] => [`throws to key ${to + 1} every time`, { plays: ["flood", "crossers", "curls", "slants"], qb: (s) => (s.t < (s.setup.offensePlay.id === "flood" ? 1.1 : 0.5) ? { mz: -0.6 } : { throwTo: to, power: 1 }) }])),
  "rolls out and runs": { plays: ["verticals", "flood", "curls", "slants"], qb: (s) => (s.t < 1.5 ? { mx: 1, mz: -0.2, sprint: true } : run(s)) },
  "sprints to the right at the snap": sideways(1, 0), "sprints to the left a moment later": sideways(-1, 0.3), // nobody kept the edge
  "runs up the middle": { plays: ["inside", "draw", "outside"], qb: () => ({}) },
};

/** Yards a run gets from a patient runner of Vanderbilt's: to his hole, and flat out only once he is through it. */
function patient(id: string, difficulty: Difficulty): number {
  const rosters = [seven("vanderbilt"), seven("georgia")] as const, n = 400; let sum = 0;
  for (let i = 0; i < n; i++) {
    const s = new FootballSim({ offense: 0, on: 30, hashX: ((i % 3) - 1) * 6, rosters, offensePlay: OFFENSE_PLAYS.find((p) => p.id === id)!, defensePlay: DEFENSE_PLAYS[i % 10]!, difficulty, human: [true, false], seed: i * 31 + 7 });
    s.step(1 / 60, [{ ...IDLE_PAD, action: true }, null]);
    while (s.phase !== "dead") {
      const b = s.bodies[s.controlled[0]]!, pad: Pad = { ...IDLE_PAD };
      if (s.ball.held === b.i && b.i) { runner(s, b, pad, 1 / 60, true); pad.sprint = b.z > s.los - 0.3; }
      s.step(1 / 60, [pad, null]);
    }
    sum += s.result?.kind === "down" && s.result.ball === 0 ? s.result.on - 30 : 0;
  }
  return sum / n;
}

/** Share of Vanderbilt's drives that end in a touchdown against Georgia on hard. */
function touchdowns(h: Habit, games: number): number {
  let drives = 0, scored = 0;
  for (let g = 0; g < games; g++) {
    const m = new FootballMatch({ teams: ["vanderbilt", "georgia"], rosters: [seven("vanderbilt"), seven("georgia")], difficulty: "hard", human: [true, false], seed: g * 31 + 7 });
    for (let n = 0; m.phase !== "over" && n < 200_000; n++) {
      const st = m.state, s = m.play as FootballSim | null;
      let p: Partial<Pad> = {};
      if (m.phase === "result") p = { action: true };
      else if (st.offense === 1) p = { skip: true };
      else if (m.phase === "call") {
        const c = m.cards(0), kick = st.stage === "try" || st.down === 4 ? c.findIndex((x) => x.kind === "fieldGoal" || x.kind === "punt") : -1;
        const rank = c.map((x) => (x.kind === "offense" && h.plays.includes(x.play.id) ? h.plays.indexOf(x.play.id) : 9));
        p = { call: kick >= 0 ? kick : rank.indexOf(Math.min(...rank)) };
      } else if (m.phase === "kick") p = { needle: 0 };
      else if (s?.phase === "set") p = { action: true };
      else if (s && s.ball.held === s.controlled[0]) p = s.ball.held === 0 && !s.passed ? h.qb(s) : run(s);
      m.step(1 / 60, [{ ...IDLE_PAD, ...p }, null]);
      for (const e of m.drain()) if (e.kind === "ruling" && st.offense === 0 && st.stage === "scrimmage" && (e.ruling.state.offense !== 0 || e.ruling.points)) { drives++; scored += e.ruling.call === "touchdown" && e.ruling.points?.side === 0 ? 1 : 0; }
    }
    expect(m.phase).toBe("over");
  }
  return scored / drives;
}

// Before anyone covered the back, throwing to him every time scored on two drives of three. Seven a side he is not a receiver.
// Cap is 0.30 because Vanderbilt secretly plays like #7 (vandyPlayRank) while still displayed as #16.
describe("one habit does not beat a good team on hard", () => {
  for (const [name, h] of Object.entries(HABITS)) it(name, () => { expect(touchdowns(h, 10)).toBeLessThan(0.30); });
});

// Reactions and shedding on hard once took a yard off every one of these.
it("leaves a patient run a sensible call against a good team on hard, and still worse than on normal", () => {
  const hard = patient("inside", "hard"); expect(hard).toBeGreaterThan(4.4); expect(hard).toBeLessThan(patient("inside", "normal"));
});

describe("a coach who has seen it before", () => {
  const G = CONFIG.football.match.calls.gives as Readonly<Record<string, Readonly<Record<string, number>>>>, s = kickoff(0), cards = DEFENSE_PLAYS.map((play) => ({ kind: "defense", play }) as const);
  /** Yards the calls give up on average to a play after the offense ran these. */
  const gives = (id: string, difficulty: Difficulty, seen: readonly string[]): number => {
    const rnd = mulberry32(5), last = seen.map((x) => OFFENSE_PLAYS.findIndex((p) => p.id === x)); let sum = 0;
    for (let i = 0; i < 600; i++) { const c = cards[choose(s, cards, difficulty, rnd, last)]!; if (c.kind === "defense") sum += G[id]![c.play.id]!; }
    return sum / 600;
  };
  it("is dealt four different calls that fit the down", () => {
    const has = (o: Partial<GameState>, id: string): number => Array.from({ length: 60 }, (_, i) => offered({ ...kickoff(0), ...o }, 1, i)).filter((c) => { expect(new Set(c.map((x) => (x.kind === "defense" ? x.play.id : ""))).size).toBe(CONFIG.football.match.calls.cards); return c.some((x) => x.kind === "defense" && x.play.id === id); }).length;
    expect(has({ down: 3, toGo: 1 }, "goalLine")).toBe(60); expect(has({ down: 3, toGo: 12 }, "goalLine")).toBe(0); expect(has({ down: 3, toGo: 12 }, "prevent")).toBe(60); expect(has({ down: 3, toGo: 1 }, "prevent")).toBe(0);
    expect(CONFIG.football.match.calls.cards).toBe(4);
    expect(offered(s, 1, 9)).toEqual(offered(s, 1, 9));
  });
  it("knows what every defense gives up to every play", () => { for (const o of OFFENSE_PLAYS) for (const d of DEFENSE_PLAYS) expect(G[o.id]?.[d.id], `${o.id} ${d.id}`).toBeTypeOf("number"); });
  it("calls what stops a play that keeps coming, on hard more than on normal, and never on easy", () => {
    for (const id of ["outside", "crossers"]) {
      const six = Array<string>(6).fill(id), fresh = gives(id, "hard", []);
      expect(gives(id, "hard", six)).toBeLessThan(fresh - 1.5); expect(gives(id, "normal", six)).toBeLessThan(gives(id, "normal", []) - 0.5); expect(gives(id, "hard", six)).toBeLessThan(gives(id, "normal", six));
      expect(gives(id, "easy", six)).toBe(gives(id, "easy", []));
    }
  });
  it("calls what beats a defense that keeps coming, not one that came twice, and never on easy", () => {
    const plays = OFFENSE_PLAYS.map((play) => ({ kind: "offense", play }) as const);
    const gets = (id: string, difficulty: Difficulty, times: number): number => {
      const rnd = mulberry32(5), met = [...Array<string>(times).fill(id), ...["cover2", "cover3", "quarters", "prevent", "twoMan", "fireZone"].slice(times)].map((x) => DEFENSE_PLAYS.findIndex((p) => p.id === x)); let sum = 0;
      for (let i = 0; i < 600; i++) sum += G[plays[choose(s, plays, difficulty, rnd, met)]!.play.id]![id]!;
      return sum / 600;
    };
    for (const id of ["blitz", "goalLine"]) {
      expect(gets(id, "normal", 5)).toBeGreaterThan(gets(id, "normal", 0) + 0.8); expect(gets(id, "hard", 5)).toBeGreaterThan(gets(id, "normal", 5) - 0.2);
      expect(gets(id, "normal", 2)).toBe(gets(id, "normal", 0)); expect(gets(id, "easy", 5)).toBe(gets(id, "easy", 0));
    }
  });
  it("remembers a repeated defense in the snapshot, so whoever takes over calls the same game", () => {
    const setup = { teams: ["vanderbilt", "georgia"], rosters: [seven("vanderbilt"), seven("georgia")], difficulty: "hard", human: [true, false], seed: 3 } as const, m = new FootballMatch(setup), far = new FootballMatch(setup);
    let most = 0;
    for (let n = 0; most < 3 && n < 200_000; n++) {
      const st = m.state, c = m.phase === "call" ? m.cards(0) : [], blitz = c.findIndex((x) => x.kind === "defense" && x.play.id === "blitz");
      m.step(1 / 60, [{ ...IDLE_PAD, call: blitz >= 0 ? blitz : c.length - 1, needle: 0, action: st.offense === 0 && m.phase === "play" }, null]);
      if (st.offense === 1) most = Math.max(most, m.play?.setup.met ?? 0);
    }
    expect(most).toBe(3);
    far.applySnapshot(JSON.parse(JSON.stringify(m.snapshot())) as MatchSnap); expect(far.snapshot()).toEqual(m.snapshot()); expect(far.play!.setup.met).toBe(m.play!.setup.met);
  });
});
