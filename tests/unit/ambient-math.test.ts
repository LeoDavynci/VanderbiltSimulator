import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import {
  birdPose, birdsAbroad, mulberry32, nearestTree, newSquirrel, spawnLeaf, stepLeaf, stepSquirrel, type Squirrel, type SquirrelCtx, writeClimber,
} from "../../src/props/ambientMath";
import { animateSquirrel, newSquirrelAnim } from "../../src/props/squirrelAnim";
import { treeTrunks } from "../../src/world/trees";

const P = CONFIG.ambient;
const record = { x: 10, z: 0, height: 10, crownRadius: 3, genus: "Acer" };
const tree = { ...record, trunk: treeTrunks([record]).get(record)! };
const ctx = (px: number, pz: number) => ({ px, pz, rng: mulberry32(1), findTree: () => tree });
const base: Squirrel = { ...newSquirrel(mulberry32(1)), state: "idle", t: 5, x: 0, z: 0 };

describe("squirrel state machine", () => {
  it("is deterministic for a seed", () => {
    expect(mulberry32(7)()).toBe(mulberry32(7)());
  });
  it("freezes when the player is within freeze distance but beyond bolt distance", () => {
    expect(stepSquirrel(base, 0.1, ctx(4, 0), P)).toEqual(base);
  });
  it("bolts toward the nearest tree when the player is very close", () => {
    const s = stepSquirrel(base, 0.1, ctx(-1, 0), P);
    expect(s.state).toBe("flee");
    expect(s.tree).toBe(tree);
    expect(Math.sin(s.heading)).toBeGreaterThan(0.99); // faces east
  });
  it("flees, climbs, vanishes, then respawns away from the player", () => {
    let s = stepSquirrel(base, 0.1, ctx(-1, 0), P);
    const c = ctx(-1, 0);
    for (let i = 0; i < 400 && s.state === "flee"; i++) s = stepSquirrel(s, 0.05, c, P);
    expect(s.state).toBe("climb");
    for (let i = 0; i < 400 && s.state === "climb"; i++) s = stepSquirrel(s, 0.05, c, P);
    expect(s.state).toBe("gone");
    for (let i = 0; i < 400 && s.state === "gone"; i++) s = stepSquirrel(s, 0.05, c, P);
    expect(s.state).toBe("idle");
    const d = Math.hypot(s.x + 1, s.z);
    expect(d).toBeGreaterThanOrEqual(P.spawnMin - 1e-6);
    expect(d).toBeLessThanOrEqual(P.spawnMax + 1e-6);
  });
  it("runs away and vanishes when no tree is near", () => {
    let s = stepSquirrel(base, 0.1, { ...ctx(-1, 0), findTree: () => null }, P);
    expect(s.tree).toBeNull();
    for (let i = 0; i < 100 && s.state === "flee"; i++) s = stepSquirrel(s, 0.05, ctx(-1, 0), P);
    expect(s.state).toBe("gone");
  });
  it("never forages into a building", () => {
    const wall = (x: number): boolean => x > 0.05;
    let s: Squirrel = { ...base, state: "forage", t: 5, heading: Math.PI / 2 }; // heading east, wall just ahead
    for (let i = 0; i < 20; i++) s = stepSquirrel(s, 0.1, { ...ctx(40, 0), blocked: wall }, P);
    expect(s.x).toBeLessThanOrEqual(0.05);
  });
  it("vanishes instead of running through a building when it flees with no tree", () => {
    const wall = (x: number): boolean => x > 0.5;
    let s = stepSquirrel({ ...base, x: 0, z: 0 }, 0.1, { ...ctx(-1, 0), findTree: () => null, blocked: wall }, P);
    for (let i = 0; i < 100 && s.state === "flee"; i++) s = stepSquirrel(s, 0.05, { ...ctx(-1, 0), findTree: () => null, blocked: wall }, P);
    expect(s.state).toBe("gone");
    expect(s.x).toBeLessThanOrEqual(0.5);
  });
  it("respawns outside buildings", () => {
    const inside = (x: number): boolean => x > 0; // east half is a building
    const s = stepSquirrel({ ...base, state: "gone", t: 0 }, 0.1, { ...ctx(0, 0), blocked: inside }, P);
    expect(s.x).toBeLessThanOrEqual(0);
  });
  it("stays hidden and retries when every spawn position is blocked", () => {
    const s = stepSquirrel({ ...base, state: "gone", t: 0 }, 0.1, { ...ctx(0, 0), blocked: () => true }, P);
    expect(s.state).toBe("gone");
    expect(s.t).toBeGreaterThan(0);
  });
  it("respawns when the player leaves it behind", () => {
    const s = stepSquirrel(base, 0.1, ctx(P.leash + 10, 0), P);
    expect(Math.hypot(s.x - (P.leash + 10), s.z)).toBeLessThanOrEqual(P.spawnMax + 1e-6);
  });
});

describe("squirrel life", () => {
  /** Runs one squirrel for sec seconds beside a far away player and calls each with every step. */
  const live = (seed: number, sec: number, each: (now: Squirrel, before: Squirrel, dt: number) => void, over: Partial<SquirrelCtx> = {}): void => {
    const c = { px: 30, pz: 0, rng: mulberry32(seed), findTree: () => tree, ...over }, dt = 1 / 30;
    let s = base;
    for (let i = 0; i < sec / dt; i++) { const before = s; s = stepSquirrel(s, dt, c, P); each(s, before, dt); }
  };

  it("digs, sits, looks about and flicks its tail between short trips that bend and mix runs with hops", () => {
    const acts = new Set<string>(), gaits = new Set<string>();
    let turned = 0;
    live(3, 120, (s, b) => {
      if (s.state === "idle") { acts.add(s.act); if (b.state === "idle") expect([s.x, s.z]).toEqual([b.x, b.z]); }
      if (s.state === "forage" && b.state === "forage") { gaits.add(s.gait); turned += Math.abs(s.heading - b.heading); }
    }, { findTree: () => null });
    expect([...acts].sort()).toEqual(["dig", "flick", "look", "sit"]);
    expect([...gaits].sort()).toEqual(["hop", "run"]);
    expect(turned).toBeGreaterThan(1);
  });

  it("switches gait on a long flight too", () => {
    const gaits = new Set<string>(), at20 = { ...record, x: 20 }, far = { ...at20, trunk: treeTrunks([at20]).get(at20)! };
    let s = stepSquirrel(base, 0.02, { ...ctx(-1, 0), findTree: () => far }, P);
    for (let i = 0; i < 1000 && s.state === "flee"; i++) { gaits.add(s.gait); s = stepSquirrel(s, 0.02, ctx(-1, 0), P); }
    expect(gaits.size).toBe(2);
    expect(s.state).toBe("climb");
  });

  it("goes up a tree while calm, rests on the trunk and comes back down to its foot", () => {
    let climbs = 0, rests = 0, down = 0;
    live(5, 600, (s, b, dt) => {
      if (s.state === "climb" && b.state === "forage") climbs++;
      if (s.state === "climb" && s.climbY > 0.5 && s.climbY === b.climbY) rests++;
      if (s.state === "climb" && b.state === "climb") expect(Math.abs(s.climbY - b.climbY)).toBeLessThanOrEqual(P.calmClimbSpeed * dt + 1e-9);
      if (s.state === "idle" && b.state === "climb") {
        down++;
        expect(Math.abs(Math.hypot(s.x - tree.x, s.z - tree.z) - tree.trunk.reach - P.mountR)).toBeLessThan(0.3); // the trunk leans and has flat sides
      }
    });
    expect(climbs).toBeGreaterThan(2);
    expect(rests).toBeGreaterThan(30);
    expect(down).toBeGreaterThan(0);
  });

  it("does not climb a tree whose trunk is unknown", () => {
    const c = { ...ctx(-1, 0), findTree: () => ({ ...record }) };
    expect(stepSquirrel(base, 0.1, c, P).tree).toBeNull();
    live(5, 120, (s) => expect(s.state).not.toBe("climb"), { findTree: c.findTree });
  });

  it("slips round to the far side of the trunk when scared up it", () => {
    let s: Squirrel = { ...base, state: "climb", tree, calm: false, climbY: 0.4, climbTo: 1e3, around: 0, x: 9, z: 0 };
    const m = new Float32Array(16);
    for (let i = 0; i < 60; i++) s = { ...stepSquirrel(s, 0.02, ctx(8, 0), P), climbY: 1 };
    writeClimber(m, 0, s, P.mountR, 1);
    expect(m[4]!).toBeGreaterThan(0.5); // its back points away from the player to the west
  });

  it("joins the ground to the trunk without a jump, up and down", () => {
    const m = new Float32Array(16);
    let last: number[] | null = null, steps = 0;
    live(5, 200, (s) => {
      if (s.state !== "climb") { last = null; return; }
      writeClimber(m, 0, s, P.mountR, 1);
      const p = [m[12]!, m[13]!, m[14]!];
      if (last) { steps++; expect(Math.hypot(p[0]! - last[0]!, p[1]! - last[1]!, p[2]! - last[2]!)).toBeLessThan(P.calmClimbSpeed / 30 * 2.3); }
      last = p;
    });
    expect(steps).toBeGreaterThan(100);
  });

  it("climbs from the ground that is there when the tree stands on a slope", () => {
    const m = new Float32Array(16), slope = (x: number) => (10 - x) * 0.3;
    let s: Squirrel = { ...base, state: "flee", tree, x: 8.5 }; // uphill of the tree
    for (let i = 0; i < 100 && s.state === "flee"; i++) s = stepSquirrel(s, 0.02, { ...ctx(0, 0), groundAt: slope }, P);
    expect(s.state).toBe("climb");
    writeClimber(m, 0, s, P.mountR, 1);
    expect(m[13]).toBeCloseTo(slope(s.x), 1);
    expect(m[13]).toBeGreaterThan(0.1);
    expect(m[5]).toBeCloseTo(1); // still upright
  });

  it("keeps a standing squirrel's feet on the ground, without a bob", () => {
    const a = newSquirrelAnim(1);
    for (const act of ["look", "flick"] as const) {
      animateSquirrel(a, { ...base, state: "forage", gait: "hop" }, 1.2, false, 0.1);
      for (let i = 0; i < 60; i++) animateSquirrel(a, { ...base, act }, 0, false, 1 / 30);
      for (let i = 0; i < 60; i++) { animateSquirrel(a, { ...base, act }, 0, false, 1 / 30); expect([a.pose.lift, a.pose.pitch, a.pose.fl, a.pose.hl]).toEqual([0, 0, 0, 0]); }
    }
  });

  it("leaves the ground in a hop, higher when fleeing, and swings its legs faster at speed", () => {
    const air = (speed: number): number => {
      const a = newSquirrelAnim(1);
      let top = 0;
      for (let i = 0; i < 90; i++) { animateSquirrel(a, { ...base, state: "flee", gait: "hop" }, speed, false, 1 / 60); top = Math.max(top, a.pose.lift); }
      return top;
    };
    expect(air(1.2)).toBeGreaterThan(0.05);
    expect(air(5.5)).toBeGreaterThan(air(1.2) * 1.8);
  });
});

describe("tree lookup", () => {
  it("returns the nearest tree within range or null", () => {
    expect(nearestTree([tree], 0, 0, 25)).toBe(tree);
    expect(nearestTree([tree], 0, 0, 5)).toBeNull();
  });
});

describe("birds", () => {
  it("fly by day and not by night", () => {
    expect(birdsAbroad(40, P)).toBe(true);
    expect(birdsAbroad(-20, P)).toBe(false);
  });
  it("orbit within the configured radius and altitude, flap in range", () => {
    for (let i = 0; i < P.birdCount; i++) {
      const b = birdPose(i, 12.3, 100, 200, P);
      const r = Math.hypot(b.x - 100, b.z - 200);
      expect(r).toBeGreaterThanOrEqual(P.radiusMin - 1e-6);
      expect(r).toBeLessThanOrEqual(P.radiusMax + 1e-6);
      expect(b.y).toBeGreaterThan(P.altMin - 2.01);
      expect(b.y).toBeLessThan(P.altMax + 2.01);
      expect(b.flap).toBeGreaterThanOrEqual(-0.6 - 1e-9);
      expect(b.flap).toBeLessThanOrEqual(1 + 1e-9);
    }
  });
});

describe("leaves", () => {
  it("spawn in the crown and fall until they land", () => {
    expect(stepLeaf(spawnLeaf({ ...tree, color: [0.6, 0.2, 0.1] }, 5, mulberry32(3)), 0.1, 0, { fallSpeed: 1, sway: 1 }).leaf.color).toEqual([0.6, 0.2, 0.1]); // keeps its tree color
    let l = spawnLeaf(tree, 5, mulberry32(3));
    expect(Math.hypot(l.x - tree.x, l.z - tree.z)).toBeLessThanOrEqual(tree.crownRadius);
    expect(l.y).toBeCloseTo(13);
    let landed = false;
    for (let i = 0; i < 5000 && !landed; i++) { const r = stepLeaf(l, 0.05, 5, P); l = r.leaf; landed = r.landed; }
    expect(landed).toBe(true);
    expect(l.y).toBeLessThanOrEqual(5);
  });
});
