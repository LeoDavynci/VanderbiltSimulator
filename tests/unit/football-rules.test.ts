import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { applyResult, attacks, callTimeout, kickoff, kickYards, mustGoForTwo, runOff, shouldOfferOnside } from "../../src/modes/footballRules";
import type { GameState, PlayResult, Side } from "../../src/sim/footballTypes";

const R = CONFIG.football.rules;
const at = (o: Partial<GameState> = {}): GameState => ({ ...kickoff(0), ...o });
type Down = Extract<PlayResult, { kind: "down" }>;
const down = (on: number, o: Partial<Down> = {}): PlayResult => ({ kind: "down", on, x: 0, sec: 5, ball: 0, how: "tackle", play: "run", ...o });
const kick = (good: boolean): PlayResult => ({ kind: "fieldGoal", good, sec: 4 });
const punt = (yards: number): PlayResult => ({ kind: "punt", yards, sec: 5 });
const miss: PlayResult = { kind: "incomplete", sec: 5 };
const go = (o: Partial<GameState>, r: PlayResult) => applyResult(at(o), r);

describe("downs", () => {
  it("counts them, and gives a new first down at the line", () => {
    let r = applyResult(at(), down(28.3));
    expect(r).toMatchObject({ call: "gain", gained: 3.3, state: { down: 2, toGo: 6.7, on: 28.3 } });
    r = applyResult(r.state, down(26, { play: "sack" }));
    expect(r).toMatchObject({ call: "sack", gained: -2.3, state: { down: 3, toGo: 9 } });
    expect(applyResult(r.state, down(34.9)).state).toMatchObject({ down: 4, toGo: 0.1, offense: 0 });
    expect(applyResult(r.state, down(35)).state).toMatchObject({ down: 1, toGo: 10, on: 35 });
    expect(go({}, down(24)).call).toBe("loss");
  });
  it("gives a new first down for a ball lost and won back on one play", () => {
    for (const play of ["interception", "fumble"] as const) expect(go({ down: 4, on: 60 }, down(58, { play }))).toMatchObject({ call: "firstDown", state: { offense: 0, down: 1, toGo: 10, on: 58 } });
  });
  it("stops the clock on a first down in the second and fourth quarters only", () => {
    expect([1, 2, 3, 4].map((quarter) => go({ quarter }, down(40)).state.running)).toEqual([true, false, true, false]);
    expect(go({ quarter: 4 }, down(28)).state.running).toBe(true);
  });
  it("never asks for more than the goal line", () => {
    expect(go({ on: 80 }, down(94))).toMatchObject({ call: "firstDown", state: { toGo: 6 } });
  });
  it("turns the ball over on downs where the play ended, mirrored for the other side", () => {
    expect(go({ down: 4, on: 60, toGo: 5 }, down(62, { x: 20 }))).toMatchObject({ call: "downs", state: { offense: 1, on: 38, down: 1, toGo: 10, hashX: -CONFIG.stadium.field.hashOffset, running: false } });
    expect(go({ down: 4, on: 60 }, miss)).toMatchObject({ call: "downs", state: { offense: 1, on: 40 } });
  });
});

describe("scoring", () => {
  it("scores a touchdown, then a kick or two points, then the other side starts on the 25", () => {
    const td = go({ on: 90 }, down(101, { how: "score" }));
    expect(td).toMatchObject({ call: "touchdown", points: { side: 0, n: 6 }, gained: 10, state: { score: [6, 0], stage: "try", offense: 0, on: 97, clock: 115 } });
    expect(applyResult(td.state, kick(true))).toMatchObject({ call: "extraPoint", points: { side: 0, n: 1 }, state: { score: [7, 0], offense: 1, on: 25, stage: "scrimmage", clock: 115 } });
    expect(applyResult(td.state, down(100, { how: "score" }))).toMatchObject({ call: "twoPoint", points: { n: 2 }, state: { score: [8, 0] } });
    for (const r of [kick(false), miss, down(98), down(98, { ball: 1, play: "interception" })]) expect(applyResult(td.state, r)).toMatchObject({ call: "tryFailed", points: null, state: { score: [6, 0], offense: 1 } });
    expect(applyResult(td.state, down(-1, { ball: 1, play: "interception" }))).toMatchObject({ points: { side: 1, n: 2 }, state: { score: [6, 2], offense: 1 } });
  });
  it("scores field goals, and gives a miss to the other side where it was kicked, never inside the 20", () => {
    expect(kickYards(at({ on: 70 }))).toBe(47);
    expect(go({ on: 70 }, kick(true))).toMatchObject({ call: "fieldGoal", points: { side: 0, n: 3 }, state: { score: [3, 0], offense: 1, on: 25 } });
    expect(go({ on: 60 }, kick(false))).toMatchObject({ call: "missed", state: { offense: 1, on: 40 } });
    expect(go({ on: 95 }, kick(false)).state.on).toBe(20);
  });
  it("gives the defense two points and the ball for a safety", () => {
    expect(go({ on: 4 }, down(-2, { play: "sack" }))).toMatchObject({ call: "safety", points: { side: 1, n: 2 }, state: { score: [0, 2], offense: 1, on: 25, running: false } });
  });
});

describe("changes of possession", () => {
  it("spots interceptions and fumbles after the return, and scores a return", () => {
    expect(go({ on: 40 }, down(70, { ball: 1, play: "interception" }))).toMatchObject({ call: "interception", state: { offense: 1, on: 30, down: 1, running: false } });
    expect(go({ on: 40 }, down(42, { ball: 1, play: "fumble" }))).toMatchObject({ call: "fumble", state: { offense: 1, on: 58 } });
    expect(go({ on: 40 }, down(-1, { ball: 1, play: "interception", how: "score" }))).toMatchObject({ call: "touchdown", points: { side: 1, n: 6 }, state: { offense: 1, stage: "try", score: [0, 6] } });
  });
  it("brings a pick in the end zone and a long punt out to the 20", () => {
    expect(go({ on: 80 }, down(104, { ball: 1, play: "interception" }))).toMatchObject({ call: "interception", state: { offense: 1, on: 20 } });
    expect(go({ on: 65, down: 4 }, punt(40))).toMatchObject({ call: "touchback", state: { offense: 1, on: 20 } });
    expect(go({ on: 30, down: 4 }, punt(40))).toMatchObject({ call: "punt", gained: 40, state: { offense: 1, on: 30 } });
  });
});

describe("the clock", () => {
  it("runs after a tackle in bounds and stops for everything else", () => {
    expect(go({}, down(30)).state).toMatchObject({ running: true, clock: 115 });
    expect(go({}, down(40)).state.running).toBe(true);
    for (const r of [miss, down(30, { how: "out" }), down(101), kick(true), punt(40), down(30, { ball: 1, play: "fumble" })]) expect(go({ running: true }, r).state.running).toBe(false);
    expect(runOff(at(), 9).clock).toBe(R.quarterSec);
    expect(runOff(at({ running: true }), 9).clock).toBe(R.quarterSec - 9);
  });
  it("has three timeouts a half", () => {
    let s = at({ running: true });
    expect(callTimeout(at(), 0).timeouts).toEqual([3, 3]); // stopped already
    for (const left of [2, 1, 0, 0]) { s = callTimeout({ ...s, running: true }, 1); expect(s.timeouts).toEqual([3, left]); }
    expect(s.running).toBe(true); // none left
    expect(runOff({ ...s, quarter: 2, clock: 1 }, 2)).toMatchObject({ quarter: 3, timeouts: [3, 3] });
  });
  it("ends a quarter between plays or after the last one, keeps the ball and swaps ends", () => {
    const s = at({ clock: 3, on: 50 }), r = applyResult(s, down(54));
    expect(r).toMatchObject({ quarterEnded: true, state: { quarter: 2, clock: R.quarterSec, offense: 0, on: 54, down: 2, running: false } });
    expect(attacks(r.state)).toBe(-attacks(s));
    expect(attacks({ ...s, offense: 1 })).toBe(-attacks(s));
    expect(runOff(at({ running: true, clock: 1 }), 2).quarter).toBe(2);
  });
  it("gives the other side the ball for the second half", () => {
    for (const opening of [0, 1] as Side[]) expect(go({ opening, quarter: 2, clock: 2, on: 60 }, down(70)).state).toMatchObject({ quarter: 3, offense: 1 - opening, on: 25, down: 1 });
  });
  it("plays the try after time runs out, then ends the game", () => {
    const td = go({ quarter: 4, clock: 2, on: 90, score: [0, 7] }, down(100));
    expect(td).toMatchObject({ quarterEnded: false, state: { stage: "try", clock: 0, quarter: 4 } });
    expect(applyResult(td.state, down(100))).toMatchObject({ quarterEnded: true, state: { stage: "over", score: [8, 7] } });
    expect(applyResult(td.state, kick(true)).state).toMatchObject({ stage: "scrimmage", quarter: 5 });
  });
});

describe("the onside kick", () => {
  const behind: Partial<GameState> = { quarter: 4, clock: 60, score: [0, 10], on: 70 };
  const choice = go(behind, kick(true)).state;
  it("is offered to a side still behind after it scores late in the fourth", () => {
    expect(choice).toMatchObject({ stage: "onside", offense: 0, on: R.onsideOn, score: [3, 10], clock: 56, running: false, quarter: 4 });
    const td = go({ ...behind, score: [0, 14], on: 90 }, down(100)).state;
    expect(td.stage).toBe("try");
    for (const r of [kick(true), kick(false), miss]) expect(applyResult(td, r).state).toMatchObject({ stage: "onside", offense: 0, on: R.onsideOn });
  });
  it("is not offered when tied or ahead, earlier, with no time left or in overtime", () => {
    const kickedOff = (o: Partial<GameState>) => go({ ...behind, ...o }, kick(true)).state;
    for (const o of [{ score: [0, 3] as const }, { score: [0, 0] as const }, { quarter: 1 }, { quarter: 2 }, { quarter: 3 }]) expect(kickedOff(o)).toMatchObject({ stage: "scrimmage", offense: 1, on: R.driveOn });
    expect(kickedOff({ clock: 4 })).toMatchObject({ stage: "over", score: [3, 10] }); // the kick used the last of it
    expect(shouldOfferOnside(at({ ...behind, clock: 1 }), 0)).toBe(true);
    expect(shouldOfferOnside(at({ ...behind, clock: 0 }), 0)).toBe(false);
    expect(shouldOfferOnside(at({ ...behind, overtime: { first: 0, possession: 0 } }), 0)).toBe(false);
    expect(shouldOfferOnside(at(behind), 1)).toBe(false); // the side in front
  });
  it("gives the other side the 25 for a kickoff, and the ball on the 45 or the 55 by who gets an onside kick", () => {
    expect(applyResult(choice, { kind: "punt", yards: 0, sec: 0 })).toMatchObject({ call: "touchback", points: null, state: { stage: "scrimmage", offense: 1, on: 25, down: 1, toGo: 10 } });
    expect(applyResult(choice, kick(true))).toMatchObject({ call: "onsideRecovered", points: null, state: { stage: "scrimmage", offense: 0, on: 45, down: 1, toGo: 10, clock: 56 } });
    expect(applyResult(choice, kick(false))).toMatchObject({ call: "onsideFailed", points: null, state: { stage: "scrimmage", offense: 1, on: 55, down: 1, toGo: 10 } });
  });
});

describe("overtime", () => {
  const start = applyResult(at({ quarter: 4, clock: 1 }), miss).state;
  it("starts tied, on the 25 going in, with no clock", () => {
    expect(start).toMatchObject({ quarter: 5, offense: 0, on: 75, toGo: 10, overtime: { first: 0, possession: 0 } });
    expect(applyResult(start, down(78)).state).toMatchObject({ running: false, quarter: 5 });
    expect(attacks(start)).toBe(attacks({ ...start, offense: 1 }));
  });
  it("gives each side the ball once, and goes again when still tied, the other side first", () => {
    const second = applyResult(start, kick(true)).state;
    expect(second).toMatchObject({ offense: 1, on: 75, overtime: { possession: 1 }, score: [3, 0] });
    expect(applyResult(second, kick(false)).state.stage).toBe("over");
    expect(applyResult(second, kick(true)).state).toMatchObject({ quarter: 6, offense: 1, overtime: { first: 1, possession: 0 } });
    const won = applyResult(second, down(100, { ball: 1 }));
    expect(won).toMatchObject({ quarterEnded: false, state: { stage: "over", score: [3, 6] } }); // no try needed
  });
  it("lets the second side answer a touchdown, and ends on a return for a score", () => {
    const td = applyResult(applyResult(start, down(100)).state, kick(true)).state;
    expect(td).toMatchObject({ score: [7, 0], offense: 1 });
    expect(applyResult(td, down(100, { ball: 1 })).state).toMatchObject({ stage: "try", score: [7, 6] });
    expect(applyResult(td, down(80, { ball: 0, play: "fumble" })).state.stage).toBe("over");
    expect(applyResult(start, down(0, { ball: 1, play: "interception" })).state).toMatchObject({ stage: "over", score: [0, 6] });
  });
  it("asks for two points from the second one on, and has nothing but tries for two from the third", () => {
    expect([5, 6, 7, 8].map((quarter) => mustGoForTwo({ ...start, quarter }))).toEqual([false, true, true, true]);
    const third = applyResult({ ...start, quarter: 6, overtime: { first: 1, possession: 1 } }, kick(false)).state, two = down(100);
    expect(third).toMatchObject({ quarter: 7, stage: "try", offense: 0, on: 97, toGo: 3, overtime: { first: 0, possession: 0 } });
    const answer = applyResult(third, two).state;
    expect(answer).toMatchObject({ quarter: 7, stage: "try", offense: 1, on: 97, score: [2, 0] });
    expect(applyResult(answer, down(100, { ball: 1 })).state).toMatchObject({ quarter: 8, stage: "try", offense: 1, score: [2, 2] });
    expect(applyResult(answer, miss).state).toMatchObject({ stage: "over", score: [2, 0] });
    expect(applyResult(third, down(0, { ball: 1, play: "interception" })).state).toMatchObject({ stage: "over", score: [0, 2] });
  });
});
