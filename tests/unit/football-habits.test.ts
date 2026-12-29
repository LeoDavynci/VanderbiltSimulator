import { describe, expect, it } from "vitest";
import { gameRoster } from "../../shared/secTeams";
import { CONFIG } from "../../src/core/config";
import { kickoff } from "../../src/modes/footballRules";
import { mulberry32 } from "../../src/props/ambientMath";
import { choose, offered } from "../../src/sim/footballCalls";
import { FootballMatch } from "../../src/sim/footballMatch";
import { DEFENSE_PLAYS, OFFENSE_PLAYS } from "../../src/sim/footballPlays";
import type { FootballSim } from "../../src/sim/footballSim";
import { IDLE_PAD, type Difficulty, type GameState, type Pad } from "../../src/sim/footballTypes";

/** One thing done on every play. plays: what it calls, the first one offered. qb: until he throws or hands it off. */
interface Habit { plays: readonly string[]; qb: (s: FootballSim) => Partial<Pad> }
/** Flat out up the field, away from the man in front, with one well timed juke. */
function run(s: FootballSim): Partial<Pad> {
  const me = s.players[s.controlled[0]]!;
  let near = 7, dx = 0;
  for (const p of s.players.slice(11)) { const d = Math.hypot(p.x - me.x, p.z - me.z); if (d < near && p.act !== "down" && p.z > me.z - 0.5) { near = d; dx = me.x - p.x; } }
  return { mx: Math.abs(me.x) > 21 ? -Math.sign(me.x) * 0.3 : near < 7 ? Math.sign(dx) * (near < 4 ? 1 : 0.6) : 0, mz: 1, sprint: true, action: near < 1.7 };
}
const HABITS: Record<string, Habit> = {
  "throws to the back": { plays: ["flood", "crossers", "curls", "slants"], qb: (s) => (s.t < (s.setup.offensePlay.id === "flood" ? 1.1 : 0.5) ? { mz: -0.6 } : { throwTo: 4, power: 0.6 }) },
  "rolls out and runs": { plays: ["verticals", "flood", "curls", "slants"], qb: (s) => (s.t < 1.5 ? { mx: 1, mz: -0.2, sprint: true } : run(s)) },
  "runs up the middle": { plays: ["inside", "draw", "outside"], qb: () => ({}) },
};

/** Share of Vanderbilt's drives that end in a touchdown against Georgia on hard. */
function touchdowns(h: Habit, games: number): number {
  let drives = 0, scored = 0;
  for (let g = 0; g < games; g++) {
    const m = new FootballMatch({ teams: ["vanderbilt", "georgia"], rosters: [gameRoster("vanderbilt"), gameRoster("georgia")], difficulty: "hard", human: [true, false], seed: g * 31 + 7 });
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

// Before anyone covered the back, throwing to him every time scored on two drives of three.
describe("one habit does not beat a good team on hard", () => {
  for (const [name, h] of Object.entries(HABITS)) it(name, () => { expect(touchdowns(h, 10)).toBeLessThan(0.25); });
});

describe("a coach who has seen it before", () => {
  const G = CONFIG.football.match.calls.gives as Readonly<Record<string, Readonly<Record<string, number>>>>, s = kickoff(0), cards = DEFENSE_PLAYS.map((play) => ({ kind: "defense", play }) as const);
  /** Yards the calls give up on average to a play after the offense ran these. */
  const gives = (id: string, difficulty: Difficulty, seen: readonly string[]): number => {
    const rnd = mulberry32(5), last = seen.map((x) => OFFENSE_PLAYS.findIndex((p) => p.id === x)); let sum = 0;
    for (let i = 0; i < 600; i++) { const c = cards[choose(s, cards, difficulty, rnd, last)]!; if (c.kind === "defense") sum += G[id]![c.play.id]!; }
    return sum / 600;
  };
  it("is dealt six different calls that fit the down", () => {
    const has = (o: Partial<GameState>, id: string): number => Array.from({ length: 60 }, (_, i) => offered({ ...kickoff(0), ...o }, 1, i)).filter((c) => { expect(new Set(c.map((x) => (x.kind === "defense" ? x.play.id : ""))).size).toBe(6); return c.some((x) => x.kind === "defense" && x.play.id === id); }).length;
    expect(has({ down: 3, toGo: 1 }, "goalLine")).toBe(60); expect(has({ down: 3, toGo: 12 }, "goalLine")).toBe(0); expect(has({ down: 3, toGo: 12 }, "prevent")).toBe(60); expect(has({ down: 3, toGo: 1 }, "prevent")).toBe(0);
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
});
