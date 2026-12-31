import { describe, expect, it } from "vitest";
import { SEC_TEAMS, teamOf } from "../../shared/secTeams";
import type { DefensePlay, FootballTeam, GameState, OffensePlay, RGB, Ruling, Uniform } from "../../src/sim/footballTypes";
import { arrowTarget, defenseArt, offenseArt, type Mark } from "../../src/ui/footballHud";
import { ANNOUNCER, cardColors, clockText, contrast, downLine, downShort, finalLine, gamePaints, HINTS, inkOn, quarterShort, quarterText, passName, resultLine, resultView, spotText, statRows, teamPaint, TEXT } from "../../src/ui/footballText";

const VANDY = { name: "Vanderbilt" }, TENN = { name: "Tennessee" }, TEAMS = [VANDY, TENN] as const;
const state = (more: Partial<GameState> = {}): GameState => ({ quarter: 1, clock: 90, running: true, offense: 0, on: 40, hashX: 0, down: 2, toGo: 4, score: [0, 0], timeouts: [3, 3], stage: "scrimmage", opening: 0, overtime: null, ...more });
const ruling = (call: Ruling["call"], gained = 6, more: Partial<Ruling> = {}): Ruling => ({ state: state(), points: null, call, gained, quarterEnded: false, ...more });

describe("downs, clock and quarters", () => {
  it("names the down, and the goal line when that is what is left", () => {
    expect(downLine(state())).toBe("2nd and 4");
    expect(downLine(state({ on: 94, toGo: 6, down: 1 }))).toBe("1st and goal");
    expect(downLine(state({ on: 90, toGo: 9.2 }))).toBe("2nd and 9");
    expect(downLine(state({ toGo: 0.2, down: 4 }))).toBe("4th and 1"); // never "and 0"
    expect(downShort(state({ on: 94, toGo: 6, down: 1 }))).toBe("1st & Goal");
    expect(downShort(state({ stage: "try" }))).toBe("Try");
    expect(downShort(state({ stage: "over" }))).toBe("Final");
    expect([0, 0.5, 1].map(passName)).toEqual(["Lob", "Touch", "Bullet"]);
    const teams = [{ short: "VAN" }, { short: "UGA" }];
    expect([25, 50, 64.6, 99.8].map((on) => spotText(state({ on, offense: 0 }), teams))).toEqual(["VAN 25", "50", "UGA 35", "UGA 1"]);
    expect(spotText(state({ on: 25, offense: 1 }), teams)).toBe("UGA 25");
    expect(spotText(state({ on: 97, stage: "try" }), teams)).toBe("");
  });
  it("counts the clock down to 0:00 only when it is out", () => {
    expect([120, 60, 59.2, 9, 0.3, 0, -1].map(clockText)).toEqual(["2:00", "1:00", "1:00", "0:09", "0:01", "0:00", "0:00"]);
  });
  it("names quarters and every overtime", () => {
    expect([1, 4, 5, 6].map(quarterText)).toEqual(["1st Quarter", "4th Quarter", "Overtime", "Overtime 2"]);
    expect([2, 5, 7].map(quarterShort)).toEqual(["2nd", "OT", "OT3"]);
  });
});

describe("result lines", () => {
  it("follow the text file", () => {
    expect(resultLine(ruling("gain"), TEAMS, 0)).toBe("Gain of 6. 2nd and 4.");
    expect(resultLine(ruling("loss", -3), TEAMS, 0)).toBe("Loss of 3. 2nd and 4.");
    expect(resultLine(ruling("gain", 0.2), TEAMS, 0)).toBe("No gain. 2nd and 4.");
    expect(resultLine(ruling("firstDown", 12), TEAMS, 1)).toBe("First down, Tennessee! Gain of 12.");
    expect(resultLine(ruling("punt", 41), TEAMS, 0)).toBe("Punt of 41 yards. Tennessee ball.");
    expect(resultLine(ruling("touchback"), TEAMS, 1)).toBe("Touchback. Vanderbilt ball on the 20.");
  });
  it("credit whoever scored, not whoever snapped it", () => {
    expect(resultLine(ruling("touchdown", 0, { points: { side: 1, n: 6 } }), TEAMS, 0)).toBe("Touchdown, Tennessee!"); // an interception run back
    expect(resultLine(ruling("safety", -4, { points: { side: 1, n: 2 } }), TEAMS, 0)).toBe("Safety! Two points for Tennessee.");
  });
  it("do not name the next down when there is none, and get the ball right across the half", () => {
    const half = { quarterEnded: true, state: state({ quarter: 3, offense: 1, down: 1, toGo: 10 }) };
    expect(resultLine(ruling("gain", 4, half), TEAMS, 0)).toBe("Gain of 4.");
    expect(resultLine(ruling("firstDown", 14, half), TEAMS, 0)).toBe("First down, Vanderbilt! Gain of 14.");
    const again = { state: state({ quarter: 6, offense: 1, overtime: { first: 1, possession: 0 } }), quarterEnded: true }; // a new overtime, and the same side starts it
    expect(resultLine(ruling("downs", 0, again), TEAMS, 1)).toBe("Turnover on downs.");
    expect(resultLine(ruling("downs"), TEAMS, 1)).toBe("Turnover on downs. Vanderbilt ball.");
    expect(resultLine(ruling("gain", 4, { state: state({ stage: "over" }) }), TEAMS, 0)).toBe("Gain of 4.");
    expect(resultLine(ruling("gain", 4, { quarterEnded: true, state: state({ quarter: 2 }) }), TEAMS, 0)).toBe("Gain of 4. 2nd and 4.");
  });
  it("are big for a touchdown and small for a gain, in the colors of the side they help", () => {
    expect(resultView(ruling("touchdown", 5, { points: { side: 0, n: 6 } }), TEAMS, 0, 0)).toMatchObject({ size: "big", side: 0, cheer: true });
    expect(resultView(ruling("touchdown", 5, { points: { side: 1, n: 6 } }), TEAMS, 1, 0).cheer).toBe(false); // not for theirs
    expect(resultView(ruling("interception"), TEAMS, 0, 0)).toMatchObject({ size: "mid", side: 1, text: "Intercepted by Tennessee!" });
    expect(resultView(ruling("gain"), TEAMS, 0, 0)).toMatchObject({ size: "small", side: null, cheer: false });
  });
  it("tell a friend nothing about losing", () => {
    expect([finalLine(TEAMS, [21, 14]), finalLine(TEAMS, [3, 14]), finalLine(TEAMS, [3, 14], true)]).toEqual(["Final: Vanderbilt wins!", "Final: Tennessee wins.", "Final"]);
  });
  it("list both teams' numbers", () => {
    const s = { plays: 40, runYards: 90.4, passYards: 151.2, completions: 12, attempts: 20, sacks: 2, turnovers: 1, firstDowns: 11 };
    expect(statRows([s, { ...s, runYards: -4, passYards: 0 }]).slice(0, 4)).toEqual([["242", "Total yards", "-4"], ["90", "Rushing", "-4"], ["151", "Passing", "0"], ["12/20", "Completions", "12/20"]]);
  });
  it("have no em dashes", () => {
    for (const words of [...Object.values(TEXT), ...Object.values(HINTS), ...Object.values(ANNOUNCER)]) expect(words).not.toContain("\u2014");
  });
  it("spell out movement keys as separate keycaps matching the rest of the game", () => {
    for (const words of Object.values(HINTS)) expect(words).not.toContain("[WASD]");
    expect(HINTS.quarterback).toContain("[W] [A] [S] [D]");
    expect(HINTS.runner).toContain("[W] [A] [S] [D]");
    expect(HINTS.defense).toContain("[W] [A] [S] [D]");
  });
});

describe("team colors", () => {
  const uniform = (jersey: RGB, trim: RGB): Uniform => ({ helmet: trim, jersey, pants: trim, trim, digits: [1, 1, 1] });
  const kit = (jersey: RGB, trim: RGB, away: RGB = [1, 1, 1]): Pick<FootballTeam, "home" | "away"> => ({ home: uniform(jersey, trim), away: uniform(away, trim) });
  it("put readable ink on every color there is", () => {
    for (let r = 0; r <= 1; r += 0.05) for (let g = 0; g <= 1; g += 0.05) for (let b = 0; b <= 1; b += 0.05) if (contrast([r, g, b], inkOn([r, g, b])) < 4.5) throw new Error(`${r} ${g} ${b}`);
  });
  it("gives every team a card with a darker edge that shows, black teams too", () => {
    for (const team of SEC_TEAMS) {
      const { main, edge, ink } = cardColors(teamPaint(team));
      expect(Math.max(...main) - Math.max(...edge), team.name).toBeGreaterThan(0.08);
      expect(contrast(main, ink), team.name).toBeGreaterThanOrEqual(4.5);
    }
    expect(cardColors(teamPaint(teamOf("vanderbilt"))).edge.map((c) => Math.round(c * 20))).toEqual([0, 0, 0]); // black
  });
  it("show the away color of a team that wears white at home", () => {
    expect(teamPaint(kit([1, 1, 1], [0.99, 0.82, 0.14], [0.27, 0.11, 0.49])).main).toEqual([0.27, 0.11, 0.49]);
  });
  it("tell two black and gold teams apart", () => {
    const [us, them] = gamePaints([kit([0.06, 0.06, 0.06], [0.81, 0.68, 0.44]), kit([0, 0, 0], [0.95, 0.72, 0.18])]);
    expect(us.main).toEqual([0.06, 0.06, 0.06]);
    expect(them.main).toEqual([0.95, 0.72, 0.18]);
    expect(contrast(them.main, them.ink)).toBeGreaterThan(4.5);
  });
});

describe("play drawings", () => {
  const line: OffensePlay["line"] = [[0, -5], [-2, -5.2], [-16, -0.6], [16, -1.6], [-8.5, -1.6], [4.8, -0.6], [-3.2, -0.6], [-1.6, -0.6], [0, -0.6], [1.6, -0.6], [3.2, -0.6]];
  const block = { kind: "passBlock" } as const, go = { kind: "route", steps: [[2, 12], [2, 40]] } as const;
  const pass: OffensePlay = { id: "p", name: "P", blurb: "", group: "deep", line, reads: [2], jobs: [{ kind: "quarterback" }, block, go, go, { kind: "route", steps: [[-3, 5]] }, { kind: "carry", dx: 4 }, block, block, block, block, block] };
  const at = <K extends Mark["kind"]>(marks: readonly Mark[], kind: K): Extract<Mark, { kind: K }>[] => marks.filter((m): m is Extract<Mark, { kind: K }> => m.kind === kind);

  it("give each of the eleven a dot and each route its line, on the card", () => {
    const { box, marks } = offenseArt(pass), routes = at(marks, "line").filter((l) => l.role === "route");
    expect(at(marks, "dot")).toHaveLength(11);
    expect(at(marks, "bar")).toHaveLength(6);
    expect(routes).toHaveLength(3);
    for (const [x, y] of at(marks, "line").flatMap((l) => l.points)) {
      expect(Math.abs(x)).toBeLessThan(-box[0]);
      expect(y).toBeGreaterThan(box[1]);
    }
    const [left, right, slot] = routes.map((r) => r.points);
    expect(left!.at(-1)![0]).toBeLessThan(left![0]![0]); // out is toward the nearer sideline on both sides
    expect(right!.at(-1)![0]).toBeGreaterThan(right![0]![0]);
    expect(slot!.at(-1)![0]).toBeGreaterThan(slot![0]![0]); // and in is the other way
    expect(left!.at(-1)![1]).toBeLessThan(left![1]![1]); // further is still further up
  });
  it("show the defense from behind it: zones, a line to the man covered, rushers going up", () => {
    const rush = { kind: "rush" } as const;
    const play: DefensePlay = { id: "d", name: "D", blurb: "", group: "zone", line: [[-4, 1], [-1, 1], [1, 1], [4, 1], [-5, 4], [0, 5], [5, 4], [-16, 5], [16, 5], [-9, 13], [9, 13]], jobs: [{ kind: "contain" }, rush, rush, rush, { kind: "blitz" }, { kind: "zone", x: 0, z: 9, r: 6 }, { kind: "man", slot: 5 }, { kind: "man", slot: 2 }, { kind: "man", slot: 3 }, { kind: "zone", x: -12, z: 25, r: 10 }, { kind: "zone", x: 12, z: 25, r: 10 }] };
    const { box, marks } = defenseArt(play), lines = at(marks, "line"), man = lines.filter((l) => l.role === "man");
    expect(at(marks, "dot").filter((d) => d.role === "us")).toHaveLength(11);
    expect(at(marks, "zone")).toHaveLength(3);
    for (const z of at(marks, "zone")) expect(z.y + z.ry).toBeLessThan(box[1] + box[3]);
    expect(man).toHaveLength(3);
    const receivers = at(marks, "dot").filter((d) => d.role === "them");
    for (const m of man) expect(receivers.some((d) => d.x === m.points[1]![0] && d.y === m.points[1]![1])).toBe(true);
    for (const l of lines.filter((l) => l.role === "rush" || l.role === "blitz")) expect(l.points.at(-1)![1]).toBeLessThan(l.points[0]![1]);
  });
});

describe("arrow keys", () => {
  const grid = Array.from({ length: 15 }, (_, i) => ({ x: (i % 5) * 100, y: Math.floor(i / 5) * 80 })), all = [...grid, { x: 0, y: 240 }, { x: 210, y: 240 }, { x: 400, y: 240 }];
  it("go to the neighbor, stop at the edge and reach the buttons under the grid", () => {
    expect(arrowTarget(all, 0, 1, 0)).toBe(1);
    expect(arrowTarget(all, 4, 1, 0)).toBe(4);
    expect(arrowTarget(all, 7, 0, 1)).toBe(12);
    expect(arrowTarget(all, 12, 0, 1)).toBe(16);
    expect(arrowTarget(all, 17, 0, -1)).toBe(14);
    expect(arrowTarget(all, 3, 0, -1)).toBe(3);
  });
});
