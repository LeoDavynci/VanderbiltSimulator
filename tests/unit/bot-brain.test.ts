import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { BotBrain, pathAhead, sidewalkPlan, veer, type BotSense } from "../../src/npc/botBrain";
import { TAG_IMMUNE_SEC } from "../../src/net/tag";
import { playerHue } from "../../src/ui/mapMath";
import { buildGraph } from "../../src/props/sidewalkGraph";
import { botId, botName } from "../../src/npc/botNames";

const DT = 1 / 60;
const seeded = (seed = 1) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** Runs the brain over open ground at the player's pace. tagAlong: the player stays in view until it comes over. */
function run(brain: BotBrain, s: BotSense, sec: number, moves = true, tagAlong = false) {
  const modes = new Set<string>(), rides = new Set<number>();
  let jumps = 0, punches = 0, slides = 0, held = false, walked = 0;
  for (let i = 0; i < sec / DT; i++) {
    if (tagAlong && (brain.mode === "travel" || brain.mode === "look")) s.player = { ...s.player, x: s.x + 10, z: s.z };
    const k = brain.step(DT, s);
    s.speed = k.forward > 0 && moves ? (k.sprint ? CONFIG.student.sprint : CONFIG.student.walk) : 0;
    s.x += Math.sin(k.yaw) * s.speed * DT;
    s.z += Math.cos(k.yaw) * s.speed * DT;
    walked += s.speed * DT;
    if (k.jump && !held) jumps++;
    if (k.punch) punches++;
    if (k.slide) slides++;
    held = k.jump;
    modes.add(brain.mode);
    rides.add(k.ride);
  }
  return { modes, rides, jumps, punches, slides, walked };
}
const sense = (px: number, reachable = true): BotSense => ({ x: 0, z: 0, speed: 0, grounded: true, player: { x: px, z: 0, down: false, reachable } });

describe("BotBrain", () => {
  it("roams, looks around, jumps, slides and rides, staying around where it started", () => {
    const s = sense(500, false), r = run(new BotBrain(0, seeded(), {}, undefined, false), s, 900);
    expect([...r.modes]).toEqual(expect.arrayContaining(["travel", "look", "stand"]));
    expect([...r.rides]).toEqual(expect.arrayContaining([0, 1, 2]));
    expect(r.jumps).toBeGreaterThan(5);
    expect(r.slides).toBeGreaterThan(3);
    expect(Math.hypot(s.x, s.z)).toBeLessThan(CONFIG.bot.leashM + CONFIG.bot.goalM[1] + 5);
  });
  it("now and then stands there doing nothing, player or not, until it is hit", () => {
    const b = new BotBrain(0, seeded(4), { standOdds: 1 }, undefined, false), s = sense(500, false);
    for (let i = 0; i < 60 / DT && b.mode !== "stand"; i++) { const k = b.step(DT, s); s.speed = k.forward * 8; s.x += Math.sin(k.yaw) * s.speed * DT; s.z += Math.cos(k.yaw) * s.speed * DT; }
    expect(b.mode).toBe("stand");
    s.speed = 0; s.player = { x: s.x + 3, z: s.z, down: false, reachable: true };
    for (let i = 0; i < CONFIG.bot.standSec[0] / DT - 2; i++) expect(b.step(DT, s)).toMatchObject({ forward: 0, strafe: 0, jump: false, slide: false, punch: false, ride: 0 });
    b.hurt();
    expect(b.mode).not.toBe("stand");
  });
  it("comes over to a nearby player for up to about 10 seconds, never hitting them unprovoked", () => {
    expect(CONFIG.bot.seekOdds).toBe(0.1);
    expect(CONFIG.bot.visitSec).toBe(10);
    const r = run(new BotBrain(0, seeded(5)), sense(10), 300, true, true);
    expect([...r.modes]).toEqual(expect.arrayContaining(["approach", "greet"]));
    expect([...r.modes]).not.toContain("fight");
    expect(r.punches).toBe(0);

    // A single visit (approach + greet) finishes within visitSec.
    const b = new BotBrain(0, seeded(5)), s = sense(10);
    let visitSec = 0, maxVisitSec = 0, left = false;
    for (let i = 0; i < 60 / DT; i++) {
      const k = b.step(DT, s);
      s.speed = k.forward > 0 ? CONFIG.student.sprint : 0;
      s.x += Math.sin(k.yaw) * s.speed * DT;
      s.z += Math.cos(k.yaw) * s.speed * DT;
      if (b.visiting) { visitSec += DT; maxVisitSec = Math.max(maxVisitSec, visitSec); }
      else if (visitSec > 0) { left = true; break; }
    }
    expect(left).toBe(true);
    expect(maxVisitSec).toBeLessThanOrEqual(CONFIG.bot.visitSec + DT * 2);
  });
  it("can hit the player back once the player hits it first", () => {
    const b = new BotBrain(0, () => 0.1), s = sense(1.2);
    b.hurt(false);
    const r = run(b, s, 5);
    expect(r.modes.has("fight")).toBe(true);
    expect(r.punches).toBeGreaterThan(0);
  });
  it("goes to where the player is if it seeks them, and minds its own business if not", () => {
    const s = sense(400, false);
    run(new BotBrain(0, seeded(5)), s, 200);
    expect(Math.hypot(s.x - 400, s.z)).toBeLessThan(CONFIG.bot.seekM + CONFIG.bot.goalM[1] + 5);
    expect([...run(new BotBrain(0, seeded(5), {}, undefined, false), sense(10), 300, true, true).modes]).not.toContain("approach");
  });
  it("rides on and on with somebody on the back", () => {
    const b = new BotBrain(0, seeded(3), { rideOdds: 1, standOdds: 1 }, undefined, false), s = sense(500, false);
    for (let i = 0; i < 600 / DT && !b.ride; i++) run(b, s, DT);
    expect(b.ride).toBeGreaterThan(0);
    expect([...run(b, { ...s, carrying: true }, 200).modes]).toEqual(["travel"]);
    expect(b.ride).toBeGreaterThan(0);
  });
  it("plays tag: catches whoever it is after, but no tag backs, and keeps away inside the ring when it is not it", () => {
    const it = { ...sense(3), tag: { it: true, x: 0, z: 0, foeIsMate: false } }, b = new BotBrain(0, seeded(3));
    expect(run(b, it, TAG_IMMUNE_SEC - 0.1).punches).toBe(0);
    expect(run(b, it, 3).punches).toBeGreaterThan(0);
    const s = { ...sense(3), tag: { it: false, x: 0, z: 0, foeIsMate: false } };
    expect(run(new BotBrain(0, seeded(3)), s, 5).punches).toBe(0);
    expect(Math.hypot(s.x - 3, s.z)).toBeGreaterThan(10);
    let far = 0;
    const chased = new BotBrain(0, seeded(4));
    for (let i = 0; i < 60; i++) { s.player = { ...s.player, x: s.x * 0.8, z: s.z * 0.8 }; run(chased, s, 0.5); far = Math.max(far, Math.hypot(s.x, s.z)); }
    expect(far).toBeLessThan(CONFIG.tag.radiusM);
  });
  it("never swings at a player it cannot reach", () => {
    expect(run(new BotBrain(0, seeded(5)), sense(10, false), 120, true, true).punches).toBe(0);
  });
  it("leaves the player alone while others are on them", () => {
    const s = { ...sense(10), busy: true };
    expect(run(new BotBrain(0, seeded(5)), s, 120, true, true).modes).not.toContain("approach");
  });
  it("hits back or runs when hit", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed < 30; seed++) { const b = new BotBrain(0, seeded(seed * 9973)); b.hurt(); seen.add(b.mode); }
    expect(seen).toEqual(new Set(["approach", "flee"]));
  });
  it("messes with another bot without counting as bothering the player", () => {
    const b = new BotBrain(0, seeded(2), { hostileOdds: 1, standOdds: 0 }, undefined, false), s: BotSense = { ...sense(500, false), mate: { x: 8, z: 0, down: false } };
    let swung = false;
    for (let i = 0; i < 6000 && !swung; i++) {
      const k = b.step(DT, s);
      if (k.punch) { swung = true; expect(k.atMate).toBe(true); expect(b.visiting).toBe(false); }
      s.speed = k.forward > 0 ? CONFIG.student.sprint : 0;
      s.x += Math.sin(k.yaw) * s.speed * DT;
      s.z += Math.cos(k.yaw) * s.speed * DT;
      s.mate = { x: s.x + Math.sin(k.yaw), z: s.z + Math.cos(k.yaw), down: false };
      if (b.mode === "travel") s.mate = { x: s.x + 8, z: s.z, down: false };
    }
    expect(swung).toBe(true);
  });
  it("takes it out on the bot that hit it, not on the player", () => {
    const b = new BotBrain(0, () => 0.1);
    b.hurt(true);
    expect(b.visiting).toBe(false);
  });
  it("routes along the sidewalks and stops using a corner it cannot reach", () => {
    const plan = sidewalkPlan(buildGraph([{ points: [[0, 0], [10, 0], [20, 0], [30, 0]] }], 1), () => 0.99);
    expect(plan(0, 0, 0, 0, 0)!.length).toBeGreaterThan(1);
    expect(plan(0, 0, 0, 0, 0, [10, 0])!.every(([x]) => x > 10)).toBe(true); // the rest of the way still works from there
  });
  it("looks past the next corner, and no further than the end", () => {
    expect(pathAhead([[0, 4], [10, 4]], 0, 0, 6)).toEqual([2, 4]);
    expect(pathAhead([[0, 4]], 0, 0, 6)).toEqual([0, 4]);
  });
  it("veers along a wall ahead, not away from one it is leaving", () => {
    const wall = { d: 0, nx: 0, nz: -1 }; // faces south, straight across the way north
    expect(veer(0.3, wall, 6)).toBeCloseTo(Math.PI / 2);
    expect(veer(-0.3, wall, 6)).toBeCloseTo(-Math.PI / 2);
    expect(veer(0.3, { ...wall, d: 6 }, 6)).toBeCloseTo(0.3);
    expect(veer(Math.PI, wall, 6)).toBe(Math.PI);
  });
  it("starts into a corner before reaching it", () => {
    const s = sense(500, false), b = new BotBrain(0, () => 0.99, {}, () => [[0, 20], [20, 20]]);
    let early = 0, widest = 0;
    for (let i = 0; i < 5 / DT; i++) {
      const k = b.step(DT, s);
      if (b.mode === "travel" && s.x < 0.2 && s.z < 19) early = Math.max(early, k.yaw);
      widest = Math.max(widest, s.z);
      s.speed = k.forward > 0 ? CONFIG.student.sprint : 0;
      s.x += Math.sin(k.yaw) * s.speed * DT;
      s.z += Math.cos(k.yaw) * s.speed * DT;
    }
    expect(early).toBeGreaterThan(0.05); // already turning before it gets there
    expect(s.x).toBeGreaterThan(5);
    expect(widest).toBeLessThan(21.5); // and not swinging wide of it
  });
  it("jumps at a wall instead of pushing on it", () => {
    const r = run(new BotBrain(0, seeded()), sense(500, false), 10, false);
    expect(r.walked).toBe(0);
    expect(r.jumps).toBeGreaterThan(2);
  });
});

describe("botName", () => {
  it("never gives two players the same name, and guests the game's default one", () => {
    const taken = new Set<string>(), rnd = seeded(3);
    for (let i = 0; i < 40; i++) taken.add(botName(rnd, taken, i < 20));
    expect(taken.size).toBe(40);
    expect([...taken].map((n) => /^Commodore\d{4}$/.test(n))).toEqual(Array.from({ length: 40 }, (_, i) => i < 20));
  });
});

describe("botId", () => {
  it("gives a newcomer a free id, with a map color unlike the one it replaces and apart from everyone here", () => {
    const gap = (a: number, b: number): number => { const d = Math.abs(playerHue(a) - playerHue(b)) % 360; return Math.min(d, 360 - d); };
    const rnd = seeded(7), here = Array.from({ length: CONFIG.bot.count }, () => 0);
    for (let i = 0; i < 400; i++) {
      const k = i < here.length ? i : Math.floor(rnd() * here.length), was = here[k]!, others = here.filter((o, j) => o && j !== k), id = botId(new Set(others), others, was);
      expect(id).toBeGreaterThanOrEqual(CONFIG.bot.ids[0]);
      expect(id).toBeLessThanOrEqual(CONFIG.bot.ids[1]);
      if (was) expect(gap(id, was)).toBeGreaterThanOrEqual(CONFIG.bot.hueChange);
      for (const o of others) expect(gap(id, o)).toBeGreaterThan(12);
      here[k] = id;
    }
  });
});
