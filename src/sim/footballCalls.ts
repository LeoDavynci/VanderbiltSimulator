// Which cards a side may pick from, and what the AI picks. Pure: chance comes in as a seed or a generator.
import { CONFIG } from "../core/config";
import { kickYards, mustGoForTwo } from "../modes/footballRules";
import { mulberry32 } from "../props/ambientMath";
import { DEFENSE_PLAYS, OFFENSE_PLAYS } from "./footballPlays";
import { FIELD_YARDS, other, type Card, type Difficulty, type GameState, type OffensePlay, type Side } from "./footballTypes";

const C = CONFIG.football.match.calls;
/** The AI kicks it onside when a field goal would not catch up, or with this little time left. */
const ONSIDE = { behind: CONFIG.football.rules.onsideBehind, sec: CONFIG.football.rules.onsideClockSec } as const;
type Situation = keyof typeof C.mix;
type Rnd = () => number;

/** Points the side is ahead by. */
const lead = (s: GameState, side: Side): number => s.score[side] - s.score[other(side)];
const late = (s: GameState): boolean => s.quarter === 4 && s.clock < C.lateSec;
const halfEnding = (s: GameState): boolean => s.quarter === 2 && s.clock < C.halfSec;

/** What kind of down it is for the offense. */
export function situation(s: GameState): Situation {
  const ahead = lead(s, s.offense);
  if (s.stage === "try") return "short";
  if ((late(s) && ahead < 0) || halfEnding(s)) return "hurry";
  if (late(s) && ahead > 0) return "milk";
  return s.toGo <= C.shortYards ? "short" : s.toGo >= C.longYards && s.down > 1 ? "long" : "normal";
}

/** One play for each kind asked for, or any other when that kind has run out. */
function deal<P extends { readonly group: string }>(plays: readonly P[], slots: readonly P["group"][], seed: number): P[] {
  const rnd = mulberry32(seed), pool = plays.map((play) => ({ play, at: rnd() })).sort((a, b) => a.at - b.at).map((p) => p.play);
  return slots.flatMap((group) => pool.splice(Math.max(0, pool.findIndex((p) => p.group === group)), 1));
}

/** The cards for a side, at most C.cards. The same state and seed always give the same cards, so both computers in a match agree on them. */
export function offered(s: GameState, side: Side, seed: number): Card[] {
  if (s.stage === "over") return [];
  if (s.stage === "onside") return side === s.offense ? [{ kind: "kickoff" }, { kind: "onside" }] : []; // the other side only waits for it
  if (side !== s.offense) return deal(DEFENSE_PLAYS, C.defense[FIELD_YARDS - s.on <= C.nearYards ? "short" : situation(s)], seed).map((play) => ({ kind: "defense", play }));
  const kicks: Card[] = [], half = (s.quarter === 2 || s.quarter === 4) && s.clock < C.lastKickSec;
  if (s.stage === "try") { if (!mustGoForTwo(s)) kicks.push({ kind: "fieldGoal" }); }
  else {
    if (s.down === 4 && !s.overtime && s.on <= C.puntTo) kicks.push({ kind: "punt" });
    if ((s.down === 4 || half) && kickYards(s) <= C.kickYards) kicks.push({ kind: "fieldGoal" });
  }
  const slots: readonly OffensePlay["group"][] = FIELD_YARDS - s.on <= C.nearYards ? C.nearSlots : C.slots;
  const plays = deal(OFFENSE_PLAYS, slots.slice(0, C.cards - kicks.length), seed).map((play): Card => ({ kind: "offense", play }));
  return s.stage === "try" ? [...kicks, ...plays] : [...plays, ...kicks];
}

/** The kick the AI wants, or null to run a play. */
function wantsKick(s: GameState, cards: readonly Card[], difficulty: Difficulty, rnd: Rnd): Exclude<Card["kind"], "offense" | "defense"> | null {
  const ahead = lead(s, s.offense), has = (kind: Card["kind"]): boolean => cards.some((c) => c.kind === kind);
  if (s.stage === "onside") return ahead <= -ONSIDE.behind || s.clock <= ONSIDE.sec ? "onside" : "kickoff";
  if (s.stage === "try") return has("fieldGoal") && (s.quarter < 4 || !C.goForTwo.includes(ahead)) ? "fieldGoal" : null;
  const last = s.overtime ? s.overtime.possession === 1 : late(s);
  if (last && ahead < -3) return null; // three points are not enough
  const fieldGoal = has("fieldGoal") && kickYards(s) <= C.aiKickYards;
  if (s.down < 4) return fieldGoal && (s.quarter === 2 || ahead <= 0) ? "fieldGoal" : null;
  if (fieldGoal && last && ahead <= 0) return "fieldGoal";
  if (s.toGo <= C.goYards && s.on >= C.goFrom && rnd() < C.goFor[difficulty]) return null;
  if (fieldGoal) return "fieldGoal";
  return has("punt") && !(last && ahead < 0) ? "punt" : null;
}

const GIVES: Readonly<Record<string, Readonly<Record<string, number>>>> = C.gives, KNOWN = Object.values(GIVES);
const mean = (v: readonly number[]): number => v.reduce((a, b) => a + b, 0) / (v.length || 1);
/** Yards a call may expect to gain, or give up, against the other side's last calls, over what that defense gives up to all plays alike: a team that mixes its calls gives nothing away. */
const expected = (card: Extract<Card, { play: unknown }>, seen: readonly number[]): number => mean(seen.map((i, n) => {
  const attack = card.kind === "offense";
  if (attack && seen.slice(0, n).filter((j) => j === i).length < C.chance) return 0; // a few times may be chance, only a defense that keeps coming tells it something
  const defense = (attack ? DEFENSE_PLAYS[i]?.id : card.play.id) ?? "", yards = GIVES[(attack ? card.play.id : OFFENSE_PLAYS[i]?.id) ?? ""]?.[defense];
  return yards === undefined ? 0 : yards - mean(KNOWN.map((g) => g[defense]!));
}));

/** The AI's pick: an index into cards, -1 when there are none. seen: what the other side called last, as places in OFFENSE_PLAYS or DEFENSE_PLAYS. */
export function choose(s: GameState, cards: readonly Card[], difficulty: Difficulty, rnd: Rnd, seen: readonly number[] = []): number {
  const kick = cards[0]?.kind === "defense" ? null : wantsKick(s, cards, difficulty, rnd);
  if (kick) return cards.findIndex((c) => c.kind === kick);
  const now = situation(s), anything = rnd() < C.blunder[difficulty];
  const weights = cards.map((c) => {
    if (c.kind !== "offense" && c.kind !== "defense") return 0;
    if (anything) return 1;
    if (c.kind === "offense") return C.mix[now][c.play.group] * Math.exp(C.answer[difficulty] * expected(c, seen));
    return Math.exp(C.rushers[now] * (c.play.jobs.filter((j) => j.kind === "rush" || j.kind === "blitz" || j.kind === "contain").length - 4) - C.adapt[difficulty] * expected(c, seen));
  });
  let left = rnd() * weights.reduce((a, b) => a + b, 0);
  const i = weights.findIndex((w) => w > 0 && (left -= w) <= 0);
  return i < 0 ? weights.indexOf(Math.max(...weights)) : i;
}

/** The AI stops the clock when it is running out on it. */
export const wantsTimeout = (s: GameState, side: Side): boolean =>
  s.running && s.timeouts[side] > 0 && ((late(s) && lead(s, side) < 0) || (halfEnding(s) && side === s.offense));
