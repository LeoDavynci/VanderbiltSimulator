import { describe, expect, it } from "vitest";
import { gameRoster, SEC_TEAMS } from "../../shared/secTeams";
import { DEFENSE_PLAYS, OFFENSE_PLAYS } from "../../src/sim/footballPlays";
import { DEFENSE_SLOTS, OFFENSE_SLOTS, RECEIVERS, TEAM_SIZE, toSevenRoster } from "../../src/sim/footballTypes";

const HALF = 53.3 / 2, HASH = 6.7; // yards

describe("the playbook", () => {
  it("has a dozen offense plays in every group and ten defenses, each with its own name", () => {
    expect(OFFENSE_PLAYS).toHaveLength(12); expect(DEFENSE_PLAYS).toHaveLength(10);
    for (const g of ["run", "short", "deep", "trick"]) expect(OFFENSE_PLAYS.filter((p) => p.group === g).length, g).toBeGreaterThanOrEqual(2);
    const all = [...OFFENSE_PLAYS, ...DEFENSE_PLAYS];
    for (const key of ["id", "name", "blurb"] as const) expect(new Set(all.map((p) => p[key])).size).toBe(all.length);
    for (const p of all) { expect(p.name.length).toBeLessThanOrEqual(18); expect(p.blurb.length).toBeLessThanOrEqual(60); }
  });

  it.each(OFFENSE_PLAYS.map((p) => [p.id, p] as const))("%s is a legal formation", (_, p) => {
    expect(p.line).toHaveLength(7); expect(p.jobs).toHaveLength(7);
    const [lt, rt] = [p.line[5]!, p.line[6]!]; // two tackles, on the line with the ball between them
    expect(lt[0]).toBeLessThan(0); expect(rt[0]).toBeGreaterThan(0);
    for (const t of [lt, rt]) expect(t[1]).toBeGreaterThan(-1);
    for (const j of p.jobs.slice(5)) expect(["passBlock", "runBlock"]).toContain(j.kind);
    for (const r of RECEIVERS) expect(Math.abs(p.line[r]![0])).toBeGreaterThan(rt[0]); // three receivers, all outside the tackles
    for (const r of RECEIVERS) expect(["route", "runBlock", "carry"]).toContain(p.jobs[r]!.kind);
    p.line.forEach(([x, z], i) => {
      expect(z).toBeLessThan(0); expect(Math.abs(x) + HASH).toBeLessThan(HALF);
      p.line.forEach(([ox, oz], j) => { if (j > i) expect(Math.hypot(x - ox, z - oz)).toBeGreaterThan(0.95); });
    });
  });

  it("gives every play a quarterback and something to do with the ball", () => {
    for (const p of OFFENSE_PLAYS) {
      expect(p.jobs[0]!.kind).toBe("quarterback");
      const runs = p.jobs.filter((j) => j.kind === "carry").length;
      expect(p.reads.length > 0).toBe(runs === 0); // a pass has someone to look for, a run someone to hand it to
      for (const r of p.reads) { expect(RECEIVERS).toContain(r); expect(p.jobs[r]!.kind).toBe("route"); }
    }
  });

  it("lines the defense up on its own side with a job for each, and covers every receiver in man", () => {
    for (const p of DEFENSE_PLAYS) {
      expect(p.line).toHaveLength(7); expect(p.jobs).toHaveLength(7);
      for (const [, z] of p.line) expect(z).toBeGreaterThan(0.5);
      expect(p.jobs.filter((j) => j.kind !== "man" && j.kind !== "zone").length).toBeGreaterThanOrEqual(2);
      const men = p.jobs.flatMap((j) => (j.kind === "man" ? [j.slot] : []));
      expect(new Set(men).size, p.id).toBe(men.length); // nobody is doubled
      for (const m of men) expect([1, 2, 3, 4], p.id).toContain(m); // the back or a receiver
    }
    for (const id of ["man", "blitz", "goalLine", "edgeBlitz", "twoMan"]) expect(DEFENSE_PLAYS.find((p) => p.id === id)!.jobs.flatMap((j) => (j.kind === "man" ? [j.slot] : [])), id).toEqual(expect.arrayContaining([...RECEIVERS]));
    // The first six are counted on by saved calls, and every card needs a defense of its kind left to deal.
    expect(DEFENSE_PLAYS.slice(0, 6).map((p) => p.id)).toEqual(["cover2", "cover3", "man", "blitz", "goalLine", "prevent"]);
  });

  it("picks seven a side out of every full roster, each in a slot he can play", () => {
    expect([OFFENSE_SLOTS.length, DEFENSE_SLOTS.length]).toEqual([TEAM_SIZE, TEAM_SIZE]);
    for (const { id } of SEC_TEAMS) {
      const r = toSevenRoster(gameRoster(id));
      expect(r.offense.map((p) => p.pos === "TE" ? "WR" : p.pos), id).toEqual(["QB", "RB", "WR", "WR", "WR", "OL", "OL"]);
      expect(r.defense.map((p) => p.pos), id).toEqual(["DL", "DL", "LB", "LB", "CB", "CB", "S"]);
      expect(r.kicker).toBe(gameRoster(id).kicker);
    }
  });
});
