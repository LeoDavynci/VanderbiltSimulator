import { describe, expect, it } from "vitest";
import { gameRoster, SEC_TEAMS } from "../../shared/secTeams";
import { CONFIG } from "../../src/core/config";
import { readFootball } from "../../src/core/save";
import { attacks } from "../../src/modes/footballRules";
import { BODIES, FootballBodies } from "../../src/sim/footballBodies";
import { FootballMatch } from "../../src/sim/footballMatch";
import { IDLE_PAD, YARD, type Pad } from "../../src/sim/footballTypes";
import { DEFENSE_PLAYS, OFFENSE_PLAYS } from "../../src/sim/footballPlays";
import { FootballSim } from "../../src/sim/footballSim";
import { FIELD_M, POSTS_M, toGround, wrap } from "../../src/sim/footballView";
import { puntAt } from "../../src/systems/footballField";
import { recordGame } from "../../src/systems/footballGame";
import { FootballKeys, powerOf, type KeysNow } from "../../src/systems/footballKeys";
import { jobShape, lineTo, playShape } from "../../src/systems/footballMarks";
import { inStadium } from "../../src/systems/stadiumOnly";

const DT = 1 / 60, G = CONFIG.football.game;
class Keys {
  taps = new Set<string>(); down = new Set<string>();
  press(code: string): void { this.taps.add(code); this.down.add(code); }
  pressed(code: string): boolean { return this.taps.delete(code); }
  held(code: string): boolean { return this.down.has(code); }
}
const now = (more: Partial<KeysNow>): KeysNow => ({ on: "live", attack: true, passing: true, ready: true, cards: 0, needle: 0, ...more });
const ahead = (r: number, f: number): { mx: number; mz: number } => ({ mx: r, mz: f });

describe("the keys", () => {
  it("keeps a press until a step takes it, and gives it to one step only", () => {
    const keys = new Keys(), k = new FootballKeys();
    k.read(keys, now({ attack: false }), ahead, DT);
    keys.press("KeyE"); keys.press("KeyW");
    k.read(keys, now({ attack: false }), ahead, DT); // a frame with no step
    k.read(keys, now({ attack: false }), ahead, DT);
    const a = k.take(), b = k.take();
    expect([a.hit, a.mz]).toEqual([true, 1]);
    expect([b.hit, b.mz]).toEqual([false, 1]); // what is held goes on
  });
  it("sends Space, E and X on your own play too: in the pocket and with the pass in the air", () => {
    for (const passing of [true, false]) for (const [code, what] of [["Space", "action"], ["KeyE", "hit"], ["KeyX", "dive"]] as const) {
      const keys = new Keys(), k = new FootballKeys();
      k.read(keys, now({ passing }), ahead, DT); keys.press(code); k.read(keys, now({ passing }), ahead, DT);
      expect(k.take()[what]).toBe(true); expect(k.take()[what]).toBe(false);
    }
  });
  it("throws when the key is let go: a tap is a lob, half a second a bullet", () => {
    const power = (sec: number): Pad => {
      const keys = new Keys(), k = new FootballKeys();
      k.read(keys, now({}), ahead, DT);
      keys.press("Digit3");
      for (let t = 0; t < sec; t += DT) { k.read(keys, now({}), ahead, DT); expect(k.take().throwTo).toBe(-1); }
      expect(k.held?.key).toBe(2);
      keys.down.clear();
      k.read(keys, now({}), ahead, DT);
      return k.take();
    };
    expect(power(0.02)).toMatchObject({ throwTo: 2, power: 0 });
    expect(power(0.7)).toMatchObject({ throwTo: 2, power: 1 });
    expect(powerOf(G.bulletSec)).toBe(1);
    const keys = new Keys(), k = new FootballKeys(); // down and up between two frames
    k.read(keys, now({}), ahead, DT); keys.taps.add("Digit1"); k.read(keys, now({}), ahead, DT);
    expect(k.take()).toMatchObject({ throwTo: 0, power: 0 });
  });
  it("does not carry a press into what comes next: the 2 that picked a play is no throw", () => {
    const keys = new Keys(), k = new FootballKeys();
    k.read(keys, now({ on: "call", cards: 6 }), ahead, DT);
    keys.press("Digit2");
    k.read(keys, now({ on: "call", cards: 6 }), ahead, DT);
    expect(k.take().call).toBe(1);
    k.read(keys, now({ on: "live" }), ahead, DT);
    keys.down.clear();
    k.read(keys, now({ on: "live" }), ahead, DT);
    expect(k.take().throwTo).toBe(-1);
    keys.press("Digit6"); k.read(keys, now({ on: "call", cards: 4 }), ahead, DT);
    expect(k.take().call).toBe(-1); // no such card
  });
  it("holds the snap until everyone is in place", () => {
    const keys = new Keys(), k = new FootballKeys();
    k.read(keys, now({ on: "set", ready: false }), ahead, DT);
    keys.press("Space"); k.read(keys, now({ on: "set", ready: false }), ahead, DT);
    expect(k.take().action).toBe(false);
    k.read(keys, now({ on: "set", ready: true }), ahead, DT);
    expect(k.take().action).toBe(true);
    k.read(keys, now({ on: "set", ready: true }), ahead, DT);
    expect(k.take().action).toBe(false);
  });
  it("stops the needle where it is, and only for whoever kicks", () => {
    for (const attack of [true, false]) {
      const keys = new Keys(), k = new FootballKeys();
      k.read(keys, now({ on: "kick", attack }), ahead, DT);
      keys.press("KeyE"); k.read(keys, now({ on: "kick", attack, needle: 0.31 }), ahead, DT);
      expect(k.take().needle).toBe(attack ? 0.31 : null);
    }
  });
});

describe("the players on the ground", () => {
  /** A few minutes of the AI against itself, with everyone drawn the way the game does it. */
  function watch(seed: number, sec: number, each: (b: FootballBodies, before: readonly { e: number; n: number; shown: boolean }[], m: FootballMatch, placed: boolean) => void): void {
    const m = new FootballMatch({ teams: ["vanderbilt", "georgia"], rosters: [gameRoster("vanderbilt"), gameRoster("georgia")], difficulty: "normal", human: [false, false], seed }), b = new FootballBodies();
    b.place(m.state);
    let free = false, t = 0, phase = m.phase, kick: { s: FootballMatch["state"]; h: 1 | -1; spot: { x: number; z: number }; look: number } | null = null, quarter = m.state.quarter;
    for (let i = 0; i < sec * 60; i++) {
      const before = b.all.map((p) => ({ e: p.e, n: p.n, shown: p.shown })), was = m.state;
      b.remember(m.play);
      m.step(DT, [null, null]);
      m.drain();
      let placed = false;
      t += DT;
      if (m.phase !== phase) {
        phase = m.phase; t = 0; free = phase === "result" && !m.play && !kick;
        if (phase === "kick") { const k = m.kickSpot!; kick = { s: m.state, h: m.heading, spot: { x: k.x, z: FIELD_M + POSTS_M + k.z }, look: Math.atan2(-k.x, -k.z) }; }
        if (phase === "call") { kick = null; if (m.state.quarter !== quarter) { quarter = m.state.quarter; b.place(m.state); placed = true; } }
      }
      if (phase === "over") return;
      if (phase === "call" || (phase === "result" && free && m.state.quarter === quarter)) b.lineUp(m.state, DT);
      else if (phase === "play") b.follow(m.play!, m.heading, 1, DT);
      else if (phase === "kick") b.kick(was, kick!.h, kick!.spot, kick!.look, t - CONFIG.football.match.kick.aiSec > -G.kick.runSec ? t - CONFIG.football.match.kick.aiSec : null, DT);
      else if (m.play) { b.follow(m.play, m.heading, 1, DT); free = b.release(m.play, t > G.moodSec); }
      else if (kick) { b.mood(kick.s.offense, true, DT); free = t > G.moodSec; }
      each(b, before, m, placed);
    }
  }
  it("walk or run everywhere: nobody jumps from one spot to another", () => {
    let far = 0, frames = 0;
    for (const seed of [3, 8]) watch(seed, 150, (b, before, m, placed) => {
      if (placed) return;
      frames++;
      b.all.forEach((p, i) => { const q = before[i]!; if (p.shown && q.shown) { const d = Math.hypot(p.e - q.e, p.n - q.n); if (d > 0.4) far++; } });
      expect(b.all.filter((p) => p.shown).length).toBeLessThanOrEqual(BODIES);
      expect(m.phase === "over").toBe(false);
    });
    expect(frames).toBeGreaterThan(5000);
    expect(far / frames).toBeLessThan(0.02); // the odd one who is a whole field away
  });
  it("are in their places when the ball is snapped", () => {
    let snaps = 0, late = 0, live = false;
    watch(5, 200, (b, _was, m) => {
      const on = m.phase === "play" && m.play!.phase === "live";
      if (on && !live) { snaps++; if (!b.settled(m.play!)) late++; }
      live = on;
    });
    expect(snaps).toBeGreaterThan(6);
    expect(late).toBeLessThanOrEqual(2); // after a turnover the other eleven have to come on
  });
  it("glide between the snapshots of a friend's game, with your own man ahead of the news", () => {
    const make = (): FootballSim => new FootballSim({ offense: 0, on: 40, hashX: 0, rosters: [gameRoster("vanderbilt"), gameRoster("lsu")], offensePlay: OFFENSE_PLAYS[0]!, defensePlay: DEFENSE_PLAYS[0]!, difficulty: "normal", human: [true, true], seed: 4 });
    const host = make(), guest = make(), b = new FootballBodies(), pad: Pad = { ...IDLE_PAD, mz: 1 }, ease = CONFIG.football.net.easeSec;
    let left = 0, age = 0, alpha = 0, fastest = 0;
    b.follow(guest, 1, 1, 60); // everyone on from the benches
    for (let f = 0; f < 150; f++) {
      host.step(DT, [{ ...pad, action: f === 5 }, IDLE_PAD]); host.drain();
      const was = b.all.map((p) => ({ e: p.e, n: p.n }));
      b.remember(guest, alpha); age += DT;
      if (f % 6 === 0) { guest.applySnapshot(host.snapshot()); left = ease; age = 0; }
      alpha = DT < left ? DT / left : 1; left = Math.max(0, left - DT);
      b.follow(guest, 1, alpha, DT, age);
      if (f > 30) b.all.forEach((p, i) => { if (p.shown) fastest = Math.max(fastest, Math.hypot(p.e - was[i]!.e, p.n - was[i]!.n) / DT); });
    }
    expect(fastest).toBeLessThan(15); // flat out is 9 m/s, and a snapshot is 100 ms of it: a jump would be 50 and more
    const me = b.all[0]!, at = me.n;
    b.leadFor(guest, 0); b.lead.n = 1;
    b.remember(guest); b.follow(guest, 1, 1, 0);
    expect(me.n - toGround(1, guest.players[0]!).n).toBeCloseTo(1, 1);
    expect(at).toBeLessThan(me.n);
    b.leadFor(guest, 3); b.remember(guest); b.follow(guest, 1, 1, 0);
    expect(me.n - toGround(1, guest.players[0]!).n).toBeCloseTo(1, 1); // another man now: he does not jump back
    for (let f = 0; f < 30; f++) { b.remember(guest); b.follow(guest, 1, 1, DT); }
    expect(me.n).toBeCloseTo(toGround(1, guest.players[0]!).n);
  });
  it("start out on either side of the ball, facing each other", () => {
    const m = new FootballMatch({ teams: ["vanderbilt", "auburn"], rosters: [gameRoster("vanderbilt"), gameRoster("auburn")], difficulty: "easy", human: [true, false], seed: 1 }), b = new FootballBodies();
    b.place(m.state);
    const up = b.all.filter((p) => p.shown), h = attacks(m.state), ball = h > 0 ? m.state.on * YARD : FIELD_M - m.state.on * YARD;
    expect(up).toHaveLength(22);
    for (const p of up) { const behind = (p.n - ball) * h < 0; expect(Math.abs(wrap(p.yaw - (behind === h > 0 ? 0 : Math.PI)))).toBeLessThan(1e-6); }
  });
});

it("flies a punt from the foot to where it comes down", () => {
  const from = { e: 2, n: 20 }, to = { e: -4, n: 60 };
  expect(puntAt(from, to, 0).at).toEqual(from); expect(puntAt(from, to, 1).at).toEqual(to);
  expect(puntAt(from, to, 0.5).y).toBeGreaterThan(G.punt.peak * 0.9);
  expect(puntAt(from, to, 1).y).toBeCloseTo(CONFIG.fieldGoal.ball.radius);
});

describe("the marks on the turf", () => {
  const far = (c: number[], at: { e: number; n: number }): number[] => Array.from({ length: c.length / 2 }, (_, i) => Math.hypot(c[i * 2]! - at.e, c[i * 2 + 1]! - at.n));
  it("draw a line between two men that touches neither", () => {
    const a = { e: 3, n: 20 }, b = { e: -8, n: 34 }, J = G.job;
    for (const dashed of [true, false]) { const c = lineTo(a, b, dashed); expect(c.length % 6).toBe(0); expect(Math.min(...far(c, a))).toBeGreaterThanOrEqual(J.gap - 1e-9); expect(Math.min(...far(c, b))).toBeGreaterThanOrEqual(J.gap - 1e-9); }
    expect(lineTo(a, { e: 3.5, n: 20 }, false)).toEqual([]); // face to face: nothing to draw
  });
  it("say every job of every defense, both ways up the field", () => {
    for (const defensePlay of DEFENSE_PLAYS) for (const h of [1, -1] as const) {
      const p = new FootballSim({ offense: 1, on: 40, hashX: 5, rosters: [gameRoster("vanderbilt"), gameRoster("lsu")], offensePlay: OFFENSE_PLAYS[0]!, defensePlay, difficulty: "normal", human: [true, false], seed: 2 });
      const at = (i: number): { e: number; n: number } => toGround(h, p.players[i]!);
      defensePlay.jobs.forEach((job, k) => {
        const c = jobShape(p, h, 11 + k, at);
        expect(c.every(Number.isFinite)).toBe(true);
        const to = at(job.kind === "man" ? job.slot : 0), me = at(11 + k);
        if (job.kind === "zone" || Math.hypot(to.e - me.e, to.n - me.n) > 3) expect(c.length).toBeGreaterThan(0); // closer than that he can see it himself
        if (job.kind === "zone") expect(Math.max(...c.filter((_, i) => i % 2 === 0)) - Math.min(...c.filter((_, i) => i % 2 === 0))).toBeCloseTo(2 * job.r * YARD, 1);
      });
      expect(jobShape(p, h, 0, at)).toEqual([]); // the offense has none
    }
  });
});

describe("the called play on the turf", () => {
  it("shows a way for everyone who runs a route and for the runner, on the field", () => {
    for (const offensePlay of OFFENSE_PLAYS) for (const h of [1, -1] as const) for (const on of [4, 97]) {
      const p = new FootballSim({ offense: 0, on, hashX: -5, rosters: [gameRoster("vanderbilt"), gameRoster("lsu")], offensePlay, defensePlay: DEFENSE_PLAYS[0]!, difficulty: "normal", human: [true, false], seed: 2 });
      const { routes, carry } = playShape(p, h), kinds = offensePlay.jobs.map((j) => j.kind as string);
      expect(routes.length > 0, offensePlay.id).toBe(kinds.includes("route")); expect(carry.length > 0, offensePlay.id).toBe(kinds.includes("carry"));
      [...routes, ...carry].forEach((v, i) => { if (i % 2) { expect(v).toBeGreaterThan(-POSTS_M - 1); expect(v).toBeLessThan(FIELD_M + POSTS_M + 1); } else expect(Math.abs(v), offensePlay.id).toBeLessThan(25); });
    }
  });
});

describe("the record", () => {
  it("counts each finished game once, for its own team", () => {
    let r = recordGame(undefined, "georgia", true);
    r = recordGame(r, "georgia", false); r = recordGame(r, "lsu", false);
    expect(r).toEqual({ georgia: { wins: 1, losses: 1 }, lsu: { wins: 0, losses: 1 } });
  });
  it("keeps a record against every team there is", () => {
    const all = Object.fromEntries(SEC_TEAMS.filter((t) => t.id !== "vanderbilt").map((t) => [t.id, { wins: 1, losses: 2 }]));
    expect(readFootball(all)).toEqual(all);
  });
  it("survives anything in the stored text", () => {
    for (const bad of [null, 3, "x", [], { georgia: 5 }, { georgia: null }, { georgia: { wins: "9", losses: NaN } }, { nobody: { wins: 1, losses: 1 } }, { vanderbilt: { wins: 1, losses: 0 } }]) expect(readFootball(bad)).toEqual({});
    expect(readFootball({ georgia: { wins: 2.7, losses: -4, extra: 1 } })).toEqual({ georgia: { wins: 2, losses: 0 } });
    expect(readFootball(JSON.parse('{"__proto__":{"wins":1},"texas-am":{"wins":1,"losses":2}}'))).toEqual({ "texas-am": { wins: 1, losses: 2 } });
  });
});

it("draws the stadium, its ground, the closest buildings as blocks and the sky, and nothing else of campus", () => {
  for (const name of ["buildings_-5_-4_walls", "paths_-5_-4_paint", "chunk_-4_-3_terrain", "floodHeads", "skyDome", "rain", "snow"]) expect(inStadium(name), name).toBe("keep");
  for (const name of ["buildings_-4_-4_shell", "buildings_-6_-5_shell"]) expect(inStadium(name), name).toBe("block");
  for (const name of ["buildings_-4_-4_walls", "buildings_-5_-4_shell", "chunk_-7_-4_terrain", "chunk_-5_-4_lod_terrain", "paths_-4_-4_paint", "treeL0_oak", "crowd_torso", "sedanBody", "cityFar", "buildingShadow_-5_-4", "football"]) expect(inStadium(name), name).toBeNull();
  expect(IDLE_PAD.call).toBe(-1);
});
