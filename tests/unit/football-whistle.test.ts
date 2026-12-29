import { expect, it } from "vitest";
import { gameRoster } from "../../shared/secTeams";
import { FootballMatch } from "../../src/sim/footballMatch";
import { FootballSim } from "../../src/sim/footballSim";

// The real play sim, unlike football-match.test.ts which plays from a hat.
it("lets the players finish their falls after the whistle instead of freezing", () => {
  const m = new FootballMatch({ teams: ["vanderbilt", "auburn"], rosters: [gameRoster("vanderbilt"), gameRoster("auburn")], difficulty: "normal", human: [false, false], seed: 7 }, (s) => new FootballSim(s));
  for (let i = 0; m.phase !== "result" || !m.play; i++) { if (i > 20_000) throw new Error("no play ended"); m.step(1 / 60, [null, null]); }
  const pose = (): string => JSON.stringify(m.play!.players), before = pose(), result = JSON.stringify(m.play.result);
  for (let i = 0; i < 20; i++) m.step(1 / 60, [null, null]);
  expect(m.phase).toBe("result"); expect(pose()).not.toBe(before); expect(JSON.stringify(m.play.result)).toBe(result);
});
