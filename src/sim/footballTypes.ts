// The types every part of the football game is built against (docs/plans/football.md). Pure: no engine imports.
// Field frame of a play: meters. x is to the offense's right from the middle of the field, z runs toward the goal the offense attacks, from 0 on its
// own goal line to 91.44 on the other. Yaw 0 faces +z and positive turns toward +x. "On" is the same line in yards: 0 to 100, always from the offense of that play.

export const YARD = 0.9144;
export const FIELD_YARDS = 100;
/** Side 0 is the home team, always Vanderbilt. Side 1 is the visitors. Nothing below may treat either one as "the player". */
export type Side = 0 | 1;
export const other = (s: Side): Side => (s ? 0 : 1);
export type RGB = readonly [number, number, number]; // 0 to 1

// Teams and players

export type Position = "QB" | "RB" | "WR" | "TE" | "OL" | "DL" | "LB" | "CB" | "S" | "K";
/** 1 to 99 each. */
export interface Ratings { speed: number; strength: number; block: number; rush: number; cover: number; catch: number; throw: number; carry: number; tackle: number; kick: number }
export interface FootballPlayer { readonly name: string; readonly number: number; readonly pos: Position; readonly heightCm: number; readonly weightKg: number; readonly ratings: Ratings }
export const TEAM_SIZE = 7;
/** Both teams: the length of FootballSim.players. */
export const FIELD_PLAYERS = TEAM_SIZE * 2;
/** Who stands at each index of a seven man Roster.offense, and in the first 7 of FootballSim.players. */
export const OFFENSE_SLOTS = ["QB", "RB", "WR1", "WR2", "WR3", "LT", "RT"] as const;
/** The same for Roster.defense, and the last 7 of FootballSim.players. */
export const DEFENSE_SLOTS = ["DE1", "DE2", "LB1", "LB2", "CB1", "CB2", "S1"] as const;
/** The three who can be thrown to, on keys 1 to 3: indexes into OFFENSE_SLOTS. */
export const RECEIVERS = [2, 3, 4] as const;
export interface Roster { readonly offense: readonly FootballPlayer[]; readonly defense: readonly FootballPlayer[]; readonly kicker: FootballPlayer }
/** Which of the 11 in a full roster (shared/secRosters.ts) play seven a side, in the order of the slots above. */
export const OFFENSE_PICK = [0, 1, 2, 3, 4, 6, 10] as const;
export const DEFENSE_PICK = [0, 3, 4, 5, 7, 8, 9] as const;
/** Takes a full roster of 11 a side. Not for one that is already seven. */
export const toSevenRoster = (r: Roster): Roster => ({ offense: OFFENSE_PICK.map((i) => r.offense[i]!), defense: DEFENSE_PICK.map((i) => r.defense[i]!), kicker: r.kicker });
export type TeamId = "alabama" | "arkansas" | "auburn" | "florida" | "georgia" | "kentucky" | "lsu" | "mississippi-state" | "missouri" | "oklahoma" | "ole-miss" | "south-carolina" | "tennessee" | "texas" | "texas-am" | "vanderbilt";
export interface FootballTeam {
  readonly id: TeamId; readonly name: string; readonly short: string; // short: up to 4 letters for the score bug
  readonly home: Uniform; readonly away: Uniform;
  readonly logo: string; // served path, "" when there is none: everything must still work without it
  readonly rank: number; // 1 to 16 in the final 2026 SEC standings: how strong it plays, shown on the opponent card
}
export interface Uniform { readonly helmet: RGB; readonly jersey: RGB; readonly pants: RGB; readonly trim: RGB; readonly digits: RGB }

// Rules (src/modes/footballRules.ts)

export type Difficulty = "easy" | "normal" | "hard";
export interface GameState {
  readonly quarter: number; // 1 to 4, then 5 and up for each overtime
  readonly clock: number; // seconds left in the quarter. Not used in overtime
  readonly running: boolean; // the clock keeps going between plays
  readonly offense: Side;
  readonly on: number; // yards from the offense's own goal line
  readonly hashX: number; // where across the field the ball is put down, meters
  readonly down: 1 | 2 | 3 | 4;
  readonly toGo: number; // yards to a first down, or to the goal line when that is closer
  readonly score: readonly [number, number];
  readonly timeouts: readonly [number, number];
  readonly stage: "scrimmage" | "try" | "onside" | "over"; // try: after a touchdown, one point kick or a two point play. onside: the choice of kickoff after a score
  readonly opening: Side; // who had the ball first: the other side opens the second half
  readonly overtime: OvertimeState | null;
}
export interface OvertimeState { readonly first: Side; readonly possession: 0 | 1 }
/** How a play ended. on: where, in yards from the goal line of the offense that snapped it, below 0 and above 100 in the end zones. */
export type PlayResult =
  | { readonly kind: "down"; readonly on: number; readonly x: number; readonly sec: number; readonly ball: Side; readonly how: "tackle" | "out" | "score"; readonly play: "run" | "pass" | "sack" | "interception" | "fumble" } // ball: who had it at the whistle; play "fumble": the other team got it at some point, one fallen on by its own team stays a run or pass
  | { readonly kind: "incomplete"; readonly sec: number }
  | { readonly kind: "fieldGoal"; readonly good: boolean; readonly sec: number } // also the one point try
  | { readonly kind: "punt"; readonly yards: number; readonly sec: number };
/** What the whistle meant, for the result line, the sounds and the crowd. */
export interface Ruling { readonly state: GameState; readonly points: { readonly side: Side; readonly n: 1 | 2 | 3 | 6 } | null; readonly call: "gain" | "loss" | "firstDown" | "incomplete" | "sack" | "touchdown" | "fieldGoal" | "missed" | "extraPoint" | "twoPoint" | "tryFailed" | "safety" | "interception" | "fumble" | "downs" | "punt" | "touchback" | "onsideRecovered" | "onsideFailed"; readonly gained: number; readonly quarterEnded: boolean }

// Plays (src/sim/footballPlays.ts)

export type RouteStep = readonly [dx: number, dz: number]; // yards from where the player lined up. dx positive is toward the nearer sideline
/** What one of the offense does. route: run it, then keep open. carry: take the handoff and aim for a gap dx yards from the center. */
export type OffenseJob =
  | { readonly kind: "quarterback" } | { readonly kind: "passBlock" } | { readonly kind: "runBlock"; readonly dx: number }
  | { readonly kind: "carry"; readonly dx: number } | { readonly kind: "route"; readonly steps: readonly RouteStep[] };
export type DefenseJob =
  | { readonly kind: "rush" } | { readonly kind: "blitz" } | { readonly kind: "contain" }
  | { readonly kind: "man"; readonly slot: number } // slot: the OFFENSE_SLOTS index covered
  | { readonly kind: "zone"; readonly x: number; readonly z: number; readonly r: number }; // yards: from the middle of the field, and past the line of scrimmage
/** line: where each of the 7 lines up, yards from the ball, x to the offense's right and z back from the line of scrimmage as a negative number. */
export interface OffensePlay { readonly id: string; readonly name: string; readonly blurb: string; readonly group: "run" | "short" | "deep" | "trick"; readonly line: readonly (readonly [number, number])[]; readonly jobs: readonly OffenseJob[]; readonly reads: readonly number[] } // reads: receivers in the order the AI looks, OFFENSE_SLOTS indexes
export interface DefensePlay { readonly id: string; readonly name: string; readonly blurb: string; readonly group: "zone" | "man" | "blitz" | "run" | "deep"; readonly line: readonly (readonly [number, number])[]; readonly jobs: readonly DefenseJob[] } // z positive: past the line of scrimmage
/** One card on the play call screen. */
export type Card = { readonly kind: "offense"; readonly play: OffensePlay } | { readonly kind: "defense"; readonly play: DefensePlay } | { readonly kind: "punt" } | { readonly kind: "fieldGoal" } | { readonly kind: "kickoff" } | { readonly kind: "onside" };

// Input: all a person, the AI or a friend across the network can tell the game (one a step)

export interface Pad {
  mx: number; mz: number; // the way to go in the field frame of the play, length 0 to 1
  sprint: boolean;
  action: boolean; // Space went down: snap, juke, go for a pass, spin off a block
  hit: boolean; // E went down: stiff arm, make sure of a catch, big hit, knock a pass down, push off a block
  dive: boolean; // X went down: dive, throw the ball away
  swap: boolean; // Q went down: the defender nearest the ball, or the next one toward mx, mz
  throwTo: number; // 0 to 2 in RECEIVERS on the step the key is pressed, else -1
  power: number; // 0 a lob to 1 a bullet, with throwTo
  call: number; // the card picked, else -1
  needle: number | null; // where the kick meter stood when it was stopped, -1 to 1
  timeout: boolean;
  skip: boolean; // on defense: play the rest of their drive out at once
}
export const IDLE_PAD: Readonly<Pad> = { mx: 0, mz: 0, sprint: false, action: false, hit: false, dive: false, swap: false, throwTo: -1, power: 0, call: -1, needle: null, timeout: false, skip: false };

// One play (src/sim/footballSim.ts)

/** What a body is doing, for its pose. The first four go on, the rest are moments that last actT seconds and more. */
export type Act = "ready" | "stance" | "run" | "block" | "throw" | "handoff" | "catch" | "drop" | "swat" | "juke" | "stiffArm" | "dive" | "tackle" | "down" | "celebrate" | "slump";
export interface SimPlayer { x: number; z: number; h: number; yaw: number; speed: number; act: Act; actT: number; facing: number } // h: feet above the turf. actT: seconds into act. facing: the yaw a hit came from, for the fall
/** held: index of who has it, -1 in the air or loose. target: who a pass is for, -1 for none. land: where a pass comes down. */
export interface SimBall { x: number; y: number; z: number; vx: number; vy: number; vz: number; held: number; target: number; land: { x: number; z: number; t: number } | null }
export type SimEvent =
  | { readonly kind: "snap" } | { readonly kind: "throw"; readonly who: number; readonly power: number } | { readonly kind: "handoff"; readonly who: number }
  | { readonly kind: "catch"; readonly who: number } | { readonly kind: "drop"; readonly who: number } | { readonly kind: "swat"; readonly who: number }
  | { readonly kind: "interception"; readonly who: number } | { readonly kind: "fumble"; readonly who: number } | { readonly kind: "recover"; readonly who: number }
  | { readonly kind: "tackle"; readonly who: number; readonly by: number; readonly hard: number } | { readonly kind: "broken"; readonly who: number; readonly by: number } // hard: 0 to 1
  | { readonly kind: "whistle" };
export interface PlaySetup {
  readonly offense: Side; readonly on: number; readonly hashX: number;
  readonly rosters: readonly [Roster, Roster]; // by side
  readonly offensePlay: OffensePlay; readonly defensePlay: DefensePlay;
  readonly difficulty: Difficulty; readonly human: readonly [boolean, boolean]; // by side: the difficulty is only for a side without a person
  readonly seed: number;
  readonly seen?: number; // how often the offense ran this play among its last few: the defense knows it when it comes again
  readonly met?: number; // and how many of the defense's last calls were this same one
  readonly last?: boolean; // fourth down or a try: no use in throwing it away
}
/** FootballSim: `new FootballSim(setup)`. players: 7 of the offense in OFFENSE_SLOTS order, then 7 of the defense in DEFENSE_SLOTS order. */
export interface PlaySim {
  readonly setup: PlaySetup;
  readonly players: readonly SimPlayer[];
  readonly ball: Readonly<SimBall>;
  readonly phase: "set" | "live" | "dead"; // set: lined up, before the snap
  readonly t: number; // seconds since the snap
  readonly controlled: readonly [number, number]; // by side: who that side's pad moves. An index into players
  readonly stamina: readonly [number, number]; // by side, 0 to 1: how much sprint its controlled player has left
  readonly blocked: readonly [boolean, boolean]; // by side: its controlled player is locked up in a block, so a shove or a spin does something
  readonly result: PlayResult | null; // once dead
  step(dt: number, pads: readonly [Readonly<Pad> | null, Readonly<Pad> | null]): void; // by side. null: the AI plays it
  drain(): SimEvent[];
  snapshot(): PlaySnap;
  applySnapshot(s: PlaySnap): void;
}
/** Small whole numbers in a fixed order, so it stays short as JSON. Only footballSim.ts knows the order. */
export type PlaySnap = readonly number[];

// The whole game (src/sim/footballMatch.ts)

export type MatchPhase = "call" | "play" | "kick" | "result" | "over";
export type MatchEvent = SimEvent | { readonly kind: "ruling"; readonly ruling: Ruling } | { readonly kind: "kick"; readonly needle: number; readonly good: boolean; readonly yards: number; readonly seed: number } | { readonly kind: "phase"; readonly phase: MatchPhase } | { readonly kind: "swapSides" } | { readonly kind: "timeout"; readonly side: Side };
export interface MatchSetup { readonly teams: readonly [TeamId, TeamId]; readonly rosters: readonly [Roster, Roster]; readonly difficulty: Difficulty; readonly human: readonly [boolean, boolean]; readonly seed: number }
/** FootballMatch: `new FootballMatch(setup)`. Plays from the opening call to the final score when stepped, with an AI for every side without a pad. */
export interface MatchSim {
  readonly setup: MatchSetup;
  readonly state: GameState;
  readonly phase: MatchPhase;
  readonly play: PlaySim | null; // set from the call to the end of result
  readonly ruling: Ruling | null; // of the last play, during result
  readonly playClock: number; // seconds left to call and snap
  readonly picked: readonly [boolean, boolean]; // who has chosen a card
  /** The cards a side may pick from now, at most 6. Empty when it has nothing to choose. */
  cards(side: Side): readonly Card[];
  /** While phase is kick: from the middle of the crossbar, in the axes of src/modes/kick.ts, and yards. */
  readonly kickSpot: { readonly x: number; readonly z: number; readonly yards: number } | null;
  readonly stats: readonly [TeamStats, TeamStats];
  step(dt: number, pads: readonly [Readonly<Pad> | null, Readonly<Pad> | null]): void;
  /** A person left or came: the AI takes over that side, or hands it back. */
  setHuman(side: Side, human: boolean): void;
  drain(): MatchEvent[];
  snapshot(): MatchSnap;
  applySnapshot(s: MatchSnap): void;
}
export interface TeamStats { plays: number; runYards: number; passYards: number; completions: number; attempts: number; sacks: number; turnovers: number; firstDowns: number }
/** Under 1,000 bytes as JSON, the relay's limit for one event being 1,024. */
export type MatchSnap = readonly (number | readonly number[])[];
