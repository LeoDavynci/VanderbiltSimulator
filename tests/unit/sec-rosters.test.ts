import { describe, expect, it } from "vitest";
import { SEC_ROSTERS, SEC_ROSTERS_DATE, SEC_STARS } from "../../shared/secRosters";
import type { FootballPlayer, Position, Ratings } from "../../src/sim/footballTypes";

const OFFENSE: Position[] = ["QB", "RB", "WR", "WR", "WR", "TE", "OL", "OL", "OL", "OL", "OL"];
const DEFENSE: Position[] = ["DL", "DL", "DL", "DL", "LB", "LB", "LB", "CB", "CB", "S", "S"];
const MAIN: Record<Position, keyof Ratings> = { QB: "throw", RB: "carry", WR: "catch", TE: "catch", OL: "block", DL: "rush", LB: "tackle", CB: "cover", S: "cover", K: "kick" };
const teams = Object.entries(SEC_ROSTERS);
const all = (r: (typeof teams)[number][1]): FootballPlayer[] => [...r.offense, ...r.defense, r.kicker];
const everyone = teams.flatMap(([, r]) => all(r));

describe("SEC rosters", () => {
  it("has 16 teams, a date and stars from 1 to 5", () => {
    expect(teams).toHaveLength(16);
    expect(SEC_ROSTERS_DATE).toMatch(/^\d{4}-\d\d-\d\d$/);
    expect(Object.keys(SEC_STARS).sort()).toEqual(Object.keys(SEC_ROSTERS).sort());
    for (const s of Object.values(SEC_STARS)) expect([1, 2, 3, 4, 5]).toContain(s);
    expect(new Set(Object.values(SEC_STARS)).size).toBeGreaterThan(3);
  });

  it.each(teams)("%s has the right positions in the right slots and nobody twice", (_, r) => {
    expect(r.offense.map((p) => p.pos)).toEqual(OFFENSE);
    expect(r.defense.map((p) => p.pos)).toEqual(DEFENSE);
    expect(r.kicker.pos).toBe("K");
    expect(new Set(all(r).map((p) => p.name)).size).toBe(23);
  });

  it("has believable numbers, sizes and ratings", () => {
    const odd = everyone.filter((p) => !p.name.trim() || !Number.isInteger(p.number) || p.number < 0 || p.number > 99
      || p.heightCm < 165 || p.heightCm > 210 || p.weightKg < 70 || p.weightKg > 180
      || Object.values(p.ratings).some((v) => !Number.isInteger(v) || v < 1 || v > 99));
    expect(odd).toEqual([]);
  });

  it("spreads the main ratings sensibly", () => {
    const main = everyone.map((p) => p.ratings[MAIN[p.pos]]);
    expect(main.filter((v) => v >= 62 && v <= 85).length / main.length).toBeGreaterThan(0.8);
    expect(main.filter((v) => v > 93).length / main.length).toBeLessThan(0.03);
    expect(main.filter((v) => v >= 75 && v <= 90).length / main.length).toBeGreaterThan(0.35);
    const line = everyone.filter((p) => p.pos === "OL");
    expect(line.every((p) => p.ratings.catch < 40 && p.ratings.throw < 40 && p.ratings.speed < 65)).toBe(true);
  });
});
