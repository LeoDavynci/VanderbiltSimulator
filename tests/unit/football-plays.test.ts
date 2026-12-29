import { describe, expect, it } from "vitest";
import { DEFENSE_PLAYS, OFFENSE_PLAYS } from "../../src/sim/footballPlays";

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
    expect(p.line).toHaveLength(11); expect(p.jobs).toHaveLength(11);
    const on = p.line.map((s, i) => ({ i, x: s[0], z: s[1] })).filter((s) => s.z > -1).sort((a, b) => a.x - b.x);
    expect(on).toHaveLength(7);
    for (const end of [on[0]!, on[6]!]) expect(end.i).toBeLessThan(6); // the ends can catch a pass, the five in the middle are the line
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
      for (const r of p.reads) expect(p.jobs[r]!.kind).toBe("route");
    }
  });

  it("lines the defense up on its own side with a job for each, and covers every receiver in man", () => {
    for (const p of DEFENSE_PLAYS) {
      expect(p.line).toHaveLength(11); expect(p.jobs).toHaveLength(11);
      for (const [, z] of p.line) expect(z).toBeGreaterThan(0.5);
      expect(p.jobs.filter((j) => j.kind !== "man" && j.kind !== "zone").length).toBeGreaterThanOrEqual(4);
    }
    for (const id of ["blitz", "goalLine", "edgeBlitz", "twoMan"]) expect(DEFENSE_PLAYS.find((p) => p.id === id)!.jobs.flatMap((j) => (j.kind === "man" ? [j.slot] : [])).sort(), id).toEqual([1, 2, 3, 4, 5]);
    // The first six are counted on by saved calls, and every card needs a defense of its kind left to deal.
    expect(DEFENSE_PLAYS.slice(0, 6).map((p) => p.id)).toEqual(["cover2", "cover3", "man", "blitz", "goalLine", "prevent"]);
  });
});
