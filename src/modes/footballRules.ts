// The rules of a football game: downs, clock, score, possession and overtime. Pure: every function gives back a new state.
import { CONFIG } from "../core/config";
import { FIELD_YARDS, other, type GameState, type PlayResult, type Ruling, type Side } from "../sim/footballTypes";

const R = CONFIG.football.rules, HASH = CONFIG.stadium.field.hashOffset;
const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
/** Spots are kept to a tenth of a yard, so sums of them stay exact enough to compare. */
const tenth = (x: number): number => Math.round(x * 10) / 10;
const onField = (on: number): number => clamp(tenth(on), 0.1, FIELD_YARDS - 0.1);

/** The first snap of a game. opening: who gets the ball first. */
export const kickoff = (opening: Side): GameState => ({
  quarter: 1, clock: R.quarterSec, running: false, offense: opening, on: R.driveOn, hashX: 0, down: 1, toGo: 10,
  score: [0, 0], timeouts: [R.timeouts, R.timeouts], stage: "scrimmage", opening, overtime: null,
});

/** Which way the offense goes: 1 toward the north posts, -1 toward the south ones, as End in src/modes/kick.ts. Both sides use the same end in an overtime. */
export const attacks = (s: Pick<GameState, "quarter" | "offense" | "overtime">): 1 | -1 => (s.quarter % 2 === 1) === (!!s.overtime || s.offense === 0) ? 1 : -1;

/** Yards from the kick to the posts. */
export const kickYards = (s: Pick<GameState, "on">): number => FIELD_YARDS - s.on + R.kickBack + R.endZone;
/** Two points or nothing after a touchdown, late in overtime. */
export const mustGoForTwo = (s: GameState): boolean => s.quarter - 4 >= R.twoPointFrom;

const plus = (s: GameState, side: Side, n: number): GameState => ({ ...s, score: side ? [s.score[0], s.score[1] + n] : [s.score[0] + n, s.score[1]] });
const tied = (s: GameState): boolean => s.score[0] === s.score[1];
const over = (s: GameState): GameState => ({ ...s, stage: "over", running: false });
/** First and ten, with the clock stopped. */
const first = (s: GameState, offense: Side, on: number, hashX = 0): GameState =>
  ({ ...s, stage: "scrimmage", running: false, offense, on: onField(on), hashX, down: 1, toGo: tenth(Math.min(10, FIELD_YARDS - onField(on))) });

/** A turn in overtime: a drive, or from the third one on a single try for two. */
const turn = (s: GameState, side: Side): GameState => (s.quarter - 4 >= R.onlyTriesFrom ? { ...first(s, side, R.tryOn), stage: "try" } : first(s, side, R.overtimeOn));
function overtime(s: GameState, starts: Side): GameState {
  return { ...turn({ ...s, quarter: s.quarter + 1 }, starts), clock: 0, overtime: { first: starts, possession: 0 } };
}
/** The ball changes hands: a new drive there, or the next possession in overtime. */
function handOver(s: GameState, to: Side, on: number, hashX = 0): GameState {
  const o = s.overtime;
  if (!o) return first(s, to, on, hashX);
  const second = other(o.first);
  if (o.possession === 0) return s.score[second] > s.score[o.first] ? over(s) : { ...turn(s, second), overtime: { ...o, possession: 1 } }; // ahead already, from a try run all the way back
  return tied(s) ? overtime(s, second) : over(s);
}

/** Behind late in the game, a team that has just scored may try to keep the ball. Never with no time left to use it. */
export const shouldOfferOnside = (s: GameState, side: Side): boolean => !s.overtime && s.quarter === 4 && s.clock > 0 && s.score[side] < s.score[other(side)];
/** After a try or a field goal: the other side's ball, or the choice of an onside kick first. */
const afterScore = (s: GameState, us: Side): GameState => (shouldOfferOnside(s, us) ? { ...first(s, us, R.onsideOn), stage: "onside" } : handOver(s, other(us), R.driveOn));

/** Ends the quarter when its clock has run out, but never before a try. */
function settle(s: GameState): GameState {
  if (s.overtime || s.clock > 0 || s.stage !== "scrimmage") return s;
  if (s.quarter === 4) return tied(s) ? overtime(s, s.opening) : over(s);
  const next = { ...s, quarter: s.quarter + 1, clock: R.quarterSec, running: false };
  return s.quarter === 2 ? { ...first(next, other(s.opening), R.driveOn), timeouts: [R.timeouts, R.timeouts] } : next;
}

/** Time between plays: it only passes while the clock runs, and it can end the quarter. */
export const runOff = (s: GameState, sec: number): GameState => (s.running ? settle({ ...s, clock: Math.max(0, s.clock - sec) }) : s);

/** Stops the clock. The same state when that side has none left or it is stopped already. */
export function callTimeout(s: GameState, side: Side): GameState {
  if (!s.running || s.timeouts[side] <= 0) return s;
  return { ...s, running: false, timeouts: side ? [s.timeouts[0], s.timeouts[1] - 1] : [s.timeouts[0] - 1, s.timeouts[1]] };
}

type Call = Omit<Ruling, "quarterEnded">;
const none = (state: GameState, call: Ruling["call"], gained = 0): Call => ({ state, points: null, call, gained });

function touchdown(s: GameState, side: Side, gained: number): Call {
  const t = plus(s, side, 6), o = t.overtime;
  // Nobody is left to answer it in overtime when the defense ran it back, or when the second team takes the lead.
  const won = !!o && (side !== s.offense || (o.possession === 1 && t.score[side] > t.score[other(side)]));
  const state = won ? over(t) : { ...first(t, side, R.tryOn), stage: "try" as const };
  return { state, points: { side, n: 6 }, call: "touchdown", gained };
}

function afterTry(s: GameState, r: PlayResult): Call {
  const us = s.offense, them = other(us);
  const two = r.kind === "down" ? (r.ball === us ? (r.on >= FIELD_YARDS ? us : null) : r.on <= 0 ? them : null) : null; // the defense gets two for running it all the way back
  const points = r.kind === "fieldGoal" && r.good ? { side: us, n: 1 as const } : two === null ? null : { side: two, n: 2 as const };
  const t = points ? plus(s, points.side, points.n) : s;
  return { state: afterScore(t, us), points, call: !points ? "tryFailed" : points.n === 1 ? "extraPoint" : "twoPoint", gained: 0 };
}

/** The kick after a score, of a team that had the choice. A punt stands for the ordinary kickoff, a field goal for the onside kick: good when the kicking team got it. */
export function afterOnside(s: GameState, r: PlayResult): Call {
  const them = other(s.offense);
  if (r.kind !== "fieldGoal") return none(handOver(s, them, R.driveOn), "touchback");
  return r.good ? none(first(s, s.offense, R.onsideWinOn), "onsideRecovered") : none(handOver(s, them, R.onsideLoseOn), "onsideFailed");
}

function afterPlay(s: GameState, r: PlayResult): Call {
  const us = s.offense, them = other(us);
  if (r.kind === "fieldGoal") {
    if (r.good) return { state: afterScore(plus(s, us, 3), us), points: { side: us, n: 3 }, call: "fieldGoal", gained: 0 };
    return none(handOver(s, them, Math.max(R.touchbackOn, FIELD_YARDS - s.on), 0 - s.hashX), "missed");
  }
  if (r.kind === "punt") {
    const to = s.on + r.yards;
    return to >= FIELD_YARDS ? none(handOver(s, them, R.touchbackOn), "touchback", tenth(FIELD_YARDS - s.on)) : none(handOver(s, them, FIELD_YARDS - to), "punt", tenth(r.yards));
  }
  if (r.kind === "incomplete") return s.down === 4 ? none(handOver(s, them, FIELD_YARDS - s.on, 0 - s.hashX), "downs") : none({ ...s, running: false, down: (s.down + 1) as GameState["down"] }, "incomplete");

  const hashX = clamp(tenth(r.x), -HASH, HASH);
  if (r.ball === them) {
    if (r.on <= 0) return touchdown(s, them, 0);
    const back = r.on >= FIELD_YARDS; // taken in their own end zone and not brought out
    return none(handOver(s, them, back ? R.touchbackOn : FIELD_YARDS - r.on, back ? 0 : 0 - hashX), r.play === "interception" ? "interception" : "fumble");
  }
  if (r.on >= FIELD_YARDS) return touchdown(s, us, tenth(FIELD_YARDS - s.on));
  if (r.on <= 0) {
    const t = plus(s, them, 2);
    return { state: t.overtime ? over(t) : first(t, them, R.driveOn), points: { side: them, n: 2 }, call: "safety", gained: tenth(-s.on) };
  }
  const on = onField(r.on), gained = tenth(on - s.on), left = tenth(s.toGo - gained), running = r.how === "tackle" && !s.overtime;
  const wonBack = r.play === "interception" || r.play === "fumble"; // lost and taken back on one play: a new set of downs
  if (left <= 0 || wonBack) return none({ ...first(s, us, on, hashX), running: running && s.quarter % 2 === 1 }, "firstDown", gained); // stops in the last two minutes of a half, which is all of the 2nd and the 4th
  if (s.down === 4) return none(handOver(s, them, FIELD_YARDS - on, 0 - hashX), "downs", gained);
  return none({ ...s, running, on, hashX, down: (s.down + 1) as GameState["down"], toGo: left }, r.play === "sack" ? "sack" : gained < 0 ? "loss" : "gain", gained);
}

/** What a play did to the game. A quarter that runs out during it ends here, after the play and any try. */
export function applyResult(s: GameState, r: PlayResult): Ruling {
  if (s.stage === "try") return close(s, afterTry(s, r));
  if (s.stage === "onside") return close(s, afterOnside(s, r));
  return close(s, afterPlay(s.overtime ? s : { ...s, clock: Math.max(0, s.clock - r.sec) }, r));
}
function close(before: GameState, c: Call): Ruling {
  const state = settle(c.state);
  return { ...c, state, quarterEnded: state.quarter !== before.quarter || (state.stage === "over" && !state.overtime) };
}
