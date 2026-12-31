import { describe, expect, it } from "vitest";
import { STADIUM_MASSING } from "../../shared/fitStadium";
import { gameRoster, teamOf } from "../../shared/secTeams";
import { CONFIG } from "../../src/core/config";
import { applyResult, kickoff } from "../../src/modes/footballRules";
import { FootballMatch } from "../../src/sim/footballMatch";
import type { GameState, MatchSnap, PlayResult, Side } from "../../src/sim/footballTypes";
import { BOARD_ART, BOARD_HEIGHT, BoardShow, cardOf, scoreOf, type BoardMatch } from "../../src/systems/footballBoard";

const B = CONFIG.football.board, R = CONFIG.football.rules, TEAMS = [teamOf("vanderbilt"), teamOf("georgia")] as const;
const state = (more: Partial<GameState> = {}): GameState => ({ ...kickoff(0), on: 40, clock: 60, ...more });
const calm = (s: GameState): BoardMatch => ({ state: s, ruling: null, skipping: false, play: null });
/** What the match looks like right after a play. */
const after = (s: GameState, r: PlayResult): BoardMatch => { const ruling = applyResult(s, r); return { state: ruling.state, ruling, skipping: false, play: { phase: "dead", t: 5, setup: { offense: s.offense } } }; };
const down = (more: object): PlayResult => ({ kind: "down", play: "run", how: "tackle", ball: 0, on: 45, x: 0, sec: 5, ...more }) as PlayResult;
const lines = (m: BoardMatch): unknown => { const c = cardOf(m, TEAMS); return c && [...c.lines, c.side]; };

describe("what the video boards say", () => {
  it("shows the score, the clock, the down and whose ball it is", () => {
    expect(scoreOf(calm(state({ offense: 1, on: 25, down: 2, toGo: 4, quarter: 2, clock: 65, score: [7, 3] })), TEAMS)).toEqual({ kind: "score", names: ["VAN", "UGA"], score: [7, 3], quarter: "2nd", clock: "1:05", down: "2nd & 4", offense: 1 });
    expect(scoreOf({ ...calm(state()), play: { phase: "live", t: 4, setup: { offense: 0 } } }, TEAMS).clock).toBe("0:56");
    expect(scoreOf(calm(state({ quarter: 5, clock: 0, overtime: { first: 0, possession: 1 } })), TEAMS)).toMatchObject({ quarter: "OT", clock: "" });
  });
  it("names whoever made the big play, for either side", () => {
    for (const us of [0, 1] as Side[]) {
      const them: Side = us ? 0 : 1, s = state({ offense: us }), name = (i: Side): string => TEAMS[i].name.toUpperCase();
      expect(lines(after(s, down({ ball: us, on: 100 })))).toEqual(["TOUCHDOWN", name(us), us]);
      expect(lines(after(s, down({ ball: them, play: "interception", on: 0 })))).toEqual(["TOUCHDOWN", name(them), them]);
      expect(lines(after(s, down({ ball: them, play: "interception", on: 60 })))).toEqual(["INTERCEPTION", name(them), them]);
      expect(lines(after(s, down({ ball: them, play: "fumble", on: 41 })))).toEqual(["FUMBLE", name(them), them]);
      expect(lines(after(s, down({ ball: us, play: "sack", on: 33 })))).toEqual(["SACK", name(them), them]);
      expect(lines({ ...after(s, { kind: "fieldGoal", good: true, sec: 3 }), play: null })).toEqual(["FIELD GOAL", name(us), us]);
      expect(lines(after(s, down({ ball: us, on: 43 })))).toBeNull();
    }
  });
  it("asks for noise when Vanderbilt defends a third down, once the play before is over", () => {
    expect(lines(calm(state({ offense: 1, down: 3 })))).toEqual(["MAKE SOME", "NOISE", 0]);
    expect(lines(calm(state({ offense: 0, down: 3 })))).toEqual(["SHHH.", "THINKING.", 0]);
    expect(lines(after(state({ offense: 1, down: 2 }), down({ ball: 1, on: 42 })))).toBeNull();
  });
  it("marks the half, an overtime and the end", () => {
    expect(lines(calm(state({ quarter: 3, clock: R.quarterSec, score: [7, 3] })))).toEqual(["HALFTIME", "VAN 7  UGA 3", null]);
    expect(lines(calm(state({ quarter: 3, clock: R.quarterSec - 1 })))).toBeNull();
    const ot = { clock: 0, on: R.overtimeOn, down: 1, overtime: { first: 0, possession: 0 } } as const;
    expect(lines(calm(state({ quarter: 5, ...ot })))).toEqual(["OVERTIME", "VAN 0  UGA 0", null]);
    expect(lines(calm(state({ quarter: 5, ...ot, overtime: { first: 0, possession: 1 } })))).toBeNull();
    expect(lines(calm(state({ quarter: 4, stage: "over", score: [3, 10] })))).toEqual(["FINAL", "VAN 3  UGA 10", 1]);
  });
  it("puts a card up for a few seconds, once, and keeps the final score up", () => {
    const show = new BoardShow(TEAMS), third = calm(state({ offense: 1, down: 3 })), over = calm(state({ stage: "over" }));
    expect(show.next(third, 0.1).kind).toBe("card");
    expect(show.next(third, B.cardSec - 0.1).kind).toBe("card");
    expect(show.next(third, 0.2).kind).toBe("score");
    show.next(calm(state()), 0.1);
    expect(show.next(third, 0.1).kind).toBe("card"); // the next third down
    expect(show.next({ ...third, skipping: true }, B.cardSec).kind).toBe("score");
    for (let i = 0; i < 3; i++) expect(show.next(over, B.cardSec)).toMatchObject({ kind: "card", lines: ["FINAL", expect.any(String)] });
  });
  it("says the same on the friend's computer, from ten snapshots a second of which some are lost", () => {
    const setup = { teams: ["vanderbilt", "georgia"], rosters: [gameRoster("vanderbilt"), gameRoster("georgia")], difficulty: "normal", human: [false, false], seed: 11 } as const;
    const host = new FootballMatch(setup), guest = new FootballMatch({ ...setup, human: [true, true] }), here = new BoardShow(TEAMS), there = new BoardShow(TEAMS), seen = new Set<string>();
    expect(there.next(guest, 0).kind).toBe("score"); // nothing from the host yet
    for (let i = 0; host.phase !== "over"; i++) {
      host.step(1 / 60, [null, null]);
      if (i % 6 || i % 30 === 0) continue;
      guest.applySnapshot(JSON.parse(JSON.stringify(host.snapshot())) as MatchSnap);
      const a = here.next(host, 0.1), b = there.next(guest, 0.1);
      if (a.kind === "card") { expect(b).toEqual(a); seen.add(a.lines[0]); }
      else expect(b).toEqual({ ...a, clock: expect.any(String) }); // sent in hundredths, so it may turn a second a moment earlier
    }
    guest.applySnapshot(host.snapshot());
    expect(there.next(guest, 0.1)).toEqual(cardOf(host, TEAMS));
    expect(seen).toContain("HALFTIME"); expect(seen.size).toBeGreaterThan(3);
  });
  it("still names the right side when the play itself has not arrived", () => {
    for (const us of [0, 1] as Side[]) for (const r of [down({ ball: us, play: "sack", on: 33 }), down({ ball: us ? 0 : 1, play: "interception", on: 60 })]) {
      const m = after(state({ offense: us }), r);
      expect(cardOf({ ...m, play: null }, TEAMS)).toEqual(cardOf(m, TEAMS));
    }
  });
});

it("fits both pictures on one sheet, in front of the screens of the stadium", () => {
  expect(BOARD_HEIGHT).toBeLessThanOrEqual(1024);
  for (const [x, , w] of BOARD_ART) expect(x + w).toBeLessThanOrEqual(B.width);
  const slabs = STADIUM_MASSING.slabs!.filter((s) => s.tone === "stadiumScreen"), mid = ([a, b]: readonly [number, number]): number => (a + b) / 2;
  expect(slabs).toHaveLength(B.screens.length);
  slabs.forEach((slab) => {
    const s = B.screens.find((q) => q.y === slab.y0)!, half = (slab.u[1] - slab.u[0]) / 2, a = s.bearing * Math.PI / 180;
    expect([s.height, s.width]).toEqual([slab.h, expect.closeTo(slab.w[1] - slab.w[0], 5)]);
    expect(s.u).toBeCloseTo(mid(slab.u) + Math.cos(a) * half, 2);
    expect(s.w).toBeCloseTo(mid(slab.w) + Math.sin(a) * half, 2);
  });
});
