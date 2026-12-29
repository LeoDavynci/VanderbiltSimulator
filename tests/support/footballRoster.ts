import type { FootballPlayer, Position, Ratings, Roster } from "../../src/sim/footballTypes";

const OFF: readonly Position[] = ["QB", "RB", "WR", "WR", "WR", "TE", "OL", "OL", "OL", "OL", "OL"], DEF: readonly Position[] = ["DL", "DL", "DL", "DL", "LB", "LB", "LB", "CB", "CB", "S", "S"];

/** A made-up team whose every rating is `level`, for tests of the sim. */
export function plainRoster(level = 75): Roster {
  const ratings: Ratings = { speed: level, strength: level, block: level, rush: level, cover: level, catch: level, throw: level, carry: level, tackle: level, kick: level };
  const player = (pos: Position, number: number): FootballPlayer => ({ name: `Test ${number}`, number, pos, heightCm: 188, weightKg: 100, ratings });
  return { offense: OFF.map((p, i) => player(p, i + 1)), defense: DEF.map((p, i) => player(p, i + 40)), kicker: player("K", 99) };
}
