import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { toWorld } from "../../src/modes/kick";
import { kickoff } from "../../src/modes/footballRules";
import { waiting } from "../../src/sim/footballBodies";
import { OFFENSE_PLAYS } from "../../src/sim/footballPlays";
import { RECEIVERS, YARD } from "../../src/sim/footballTypes";
import { eyeOf, FIELD_M, groundWorld, lookRig, moveRig, newRig, onScreen, POSTS_M, shotOf, steer, toGround, toPlay, turned, wrap, type Heading, type ViewNow } from "../../src/sim/footballView";
import { FOOTBALL_RING } from "../../src/ui/sportMarks";

const V = CONFIG.football.view, B = V.bounds, DT = 1 / 60;
const HEADINGS: Heading[] = [1, -1];
const view = (more: Partial<ViewNow>): ViewNow => ({ scene: "play", attack: true, spot: { x: 0, z: 30 }, me: { x: 0, z: 26 }, ball: { x: 0, y: 1, z: 26 }, land: null, men: [{ x: -15, z: 29.5 }, { x: 15, z: 29.5 }], deep: 26, ...more });

describe("frames", () => {
  it("round trips between the play and the ground, both ways up the field", () => {
    for (const h of HEADINGS) for (const p of [{ x: 0, z: 0 }, { x: -11, z: 63 }, { x: 24, z: 91.44 }]) {
      const q = toPlay(h, toGround(h, p));
      expect(q.x).toBeCloseTo(p.x); expect(q.z).toBeCloseTo(p.z);
    }
    expect(toGround(1, { x: 5, z: 10 })).toEqual({ e: 5, n: 10 });
    expect(toGround(-1, { x: 5, z: 10 })).toEqual({ e: -5, n: FIELD_M - 10 });
    expect(Math.abs(wrap(turned(-1, turned(-1, 1)) - 1))).toBeLessThan(1e-9);
  });
  it("agrees with the ring at midfield and the field goal posts", () => {
    const mid = groundWorld({ e: 0, n: FIELD_M / 2 });
    expect(Math.hypot(mid.x - FOOTBALL_RING.x, mid.z - FOOTBALL_RING.z)).toBeLessThan(0.1);
    for (const h of HEADINGS) { // the kick's local axes start at the posts it goes for
      const a = groundWorld(toGround(h, { x: 3, z: FIELD_M + POSTS_M - 20 })), b = toWorld(h, { x: 3, z: -20 });
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.1);
    }
  });
});

describe("the camera", () => {
  it("shows every receiver of every play before the snap, from any hash, both ways, on wide and square screens", () => {
    for (const play of OFFENSE_PLAYS) for (const h of HEADINGS) for (const hash of [-6, 0, 6]) for (const on of [2, 30, 97]) for (const aspect of [1.5, 16 / 9, 21 / 9]) {
      const at = play.line.map(([dx, dz]) => ({ x: hash + dx * YARD, z: (on + dz) * YARD })), rig = newRig();
      const v = view({ scene: "set", spot: { x: hash, z: on * YARD }, me: at[0]!, ball: { x: hash, y: 0.1, z: on * YARD }, men: RECEIVERS.map((i) => at[i]!), deep: Math.min(...at.map((p) => p.z)) });
      moveRig(rig, shotOf(v, aspect), h, DT, true, false);
      for (const i of RECEIVERS) {
        const g = toGround(h, at[i]!), s = onScreen(eyeOf(rig), { x: g.e, y: 1.5, z: g.n }, aspect * 100, 100);
        expect(s.behind, play.id).toBe(false);
        expect(s.x, `${play.id} ${i} at ${hash}, ${on}, ${aspect}`).toBeGreaterThan(0); expect(s.x, play.id).toBeLessThan(aspect * 100);
        expect(s.y).toBeGreaterThan(0); expect(s.y, `${play.id} ${i} at ${hash}, ${on}, ${aspect}`).toBeLessThan(100);
      }
    }
  });
  it("keeps all five receivers whole in the picture before the snap and during the call, a body width from its edge", () => {
    const wide = (CONFIG.stadium.field.wEast - CONFIG.stadium.field.wWest) / 2 - 1;
    const lineups = [...OFFENSE_PLAYS.map((p) => ({ id: p.id, at: (hash: number, on: number) => p.line.map(([dx, dz]) => ({ x: Math.min(wide, Math.max(-wide, hash + dx * YARD)), z: Math.max(-8.1, (on + dz) * YARD) })) })),
      { id: "the call", at: (hash: number, on: number) => waiting({ ...kickoff(0), hashX: hash, on }).slice(0, 11).map((m) => m.at) }];
    for (const { id, at } of lineups) for (const h of HEADINGS) for (const hash of [-6.1, 0, 6.1]) for (const on of [2, 35, 97]) for (const aspect of [1.6, 16 / 9]) {
      const men = at(hash, on), rig = newRig(), shot = shotOf(view({ scene: "set", spot: { x: hash, z: on * YARD }, me: men[0]!, men: RECEIVERS.map((i) => men[i]!), deep: Math.min(...men.map((p) => p.z)) }), aspect);
      moveRig(rig, id === "the call" ? { ...shot, y: V.lookY - V.callDrop } : shot, h, DT, true, false);
      for (const i of RECEIVERS) for (const side of [-0.95, 0.95]) for (const up of [0.1, 1.9]) { // half a man, and as much again
        const g = toGround(h, { x: men[i]!.x + side, z: men[i]!.z }), s = onScreen(eyeOf(rig), { x: g.e, y: up, z: g.n }, 1, 1 / aspect);
        expect(s.x, `${id} ${i} at ${hash}, ${on}, ${aspect}`).toBeGreaterThan(0); expect(s.x, `${id} ${i} at ${hash}, ${on}, ${aspect}`).toBeLessThan(1);
      }
    }
  });
  it("stands close enough before the snap, with nobody behind the hint at the bottom", () => {
    for (const play of OFFENSE_PLAYS) for (const h of HEADINGS) for (const hash of [-6, 0, 6]) for (const aspect of [1.6, 16 / 9]) {
      const at = play.line.map(([dx, dz]) => ({ x: hash + dx * YARD, z: (40 + dz) * YARD })), rig = newRig();
      moveRig(rig, shotOf(view({ scene: "set", spot: { x: hash, z: 40 * YARD }, me: at[0]!, men: RECEIVERS.map((i) => at[i]!), deep: Math.min(...at.map((p) => p.z)) }), aspect), h, DT, true, false);
      const y = (i: number, up: number): number => { const g = toGround(h, at[i]!); return onScreen(eyeOf(rig), { x: g.e, y: up, z: g.n }, aspect, 1).y; };
      at.forEach((_, i) => expect(y(i, 0), `${play.id} ${i}`).toBeLessThan(0.892)); // the hint starts at 645 of 720
      expect(Math.max(...at.map((_, i) => y(i, 0))), play.id).toBeGreaterThan(0.72); // no empty third below the last man
    }
  });
  it("shows the same five and your own man from the other side while you wait for the snap on defense", () => {
    for (const play of OFFENSE_PLAYS) for (const h of HEADINGS) for (const hash of [-6, 6]) for (const on of [3, 50, 96]) for (const me of [{ x: 0, z: 2 }, { x: -17, z: 7 }, { x: 12, z: 13 }]) {
      const men = RECEIVERS.map((i) => ({ x: hash + play.line[i]![0] * YARD, z: (on + play.line[i]![1]) * YARD })), mine = { x: me.x, z: on * YARD + (on === 96 ? 3.2 : me.z) }, rig = newRig();
      moveRig(rig, shotOf(view({ scene: "set", attack: false, spot: { x: hash, z: on * YARD }, me: mine, men }), 16 / 9), h, DT, true, false);
      for (const p of [...men, mine]) {
        const g = toGround(h, p), s = onScreen(eyeOf(rig), { x: g.e, y: 1, z: g.n }, 1600, 900);
        expect(s.behind).toBe(false);
        expect(s.x, `${play.id} ${hash} ${on} ${me.x} ${me.z} ${p === mine}`).toBeGreaterThan(0); expect(s.x).toBeLessThan(1600); expect(s.y).toBeLessThan(900);
      }
    }
  });
  it("stays between the stands and over the turf wherever the ball goes", () => {
    for (const h of HEADINGS) for (const attack of [true, false]) for (const scene of ["set", "play", "rest", "kick"] as const) for (const x of [-24, 0, 24]) for (const z of [-8, 3, 50, 99]) {
      const rig = newRig(), at = { x, z };
      moveRig(rig, shotOf(view({ scene, attack, spot: at, me: at, ball: { ...at, y: 1 }, men: [at] }), 16 / 9), h, DT, true, false);
      lookRig(rig, 9, 9);
      const { pos } = eyeOf(rig);
      expect(Math.abs(pos.x)).toBeLessThanOrEqual(B.side + 0.2); expect(pos.z).toBeGreaterThanOrEqual(B.south); expect(pos.z).toBeLessThanOrEqual(B.north);
      expect(pos.y).toBeGreaterThanOrEqual(B.low - 0.2); expect(pos.y).toBeLessThanOrEqual(B.high);
    }
  });
  it("never jumps in a play, not even on a pass across the field", () => {
    for (const calm of [false, true]) {
      const rig = newRig();
      moveRig(rig, shotOf(view({ scene: "set" }), 16 / 9), 1, DT, true, calm);
      let was = eyeOf(rig).pos;
      for (const now of [view({ me: { x: 24, z: 80 }, ball: { x: 24, y: 2, z: 80 } }), view({ scene: "rest", ball: { x: -20, y: 0, z: 10 } })]) for (let i = 0; i < 120; i++) {
        moveRig(rig, shotOf(now, 16 / 9), 1, DT, false, calm);
        const p = eyeOf(rig).pos;
        expect(Math.hypot(p.x - was.x, p.y - was.y, p.z - was.z)).toBeLessThan(1.2);
        was = p;
      }
    }
  });
  it("looks the same way in the world when the ball changes hands", () => {
    for (const h of HEADINGS) {
      const mine = turned(h, shotOf(view({ attack: true }), 1.7).yaw), theirs = turned(h > 0 ? -1 : 1, shotOf(view({ attack: false }), 1.7).yaw);
      expect(Math.abs(wrap(mine - theirs))).toBeLessThan(1e-9);
    }
  });
  it("keeps you and the ball in the picture on defense", () => {
    for (const z of [32, 45, 70]) for (const x of [-18, 0, 18]) {
      const rig = newRig(), me = { x, z }, v = view({ attack: false, me, ball: { x: 0, y: 1, z: 25 } });
      moveRig(rig, shotOf(v, 16 / 9), 1, DT, true, false);
      for (const p of [{ x: me.x, z: me.z }, { x: 0, z: 25 }]) {
        const g = toGround(1, p), s = onScreen(eyeOf(rig), { x: g.e, y: 1, z: g.n }, 1600, 900);
        expect(s.behind).toBe(false); expect(s.x).toBeGreaterThan(0); expect(s.x).toBeLessThan(1600); expect(s.y).toBeLessThan(900);
      }
    }
  });
  it("holds still for reduced motion: no turn, zoom or shake within a play", () => {
    const rig = newRig();
    moveRig(rig, shotOf(view({ scene: "set" }), 16 / 9), 1, DT, true, true);
    const { yaw, dist, height } = rig;
    rig.shake = 1;
    for (let i = 0; i < 60; i++) moveRig(rig, shotOf(view({ attack: false, me: { x: 9, z: 60 } }), 16 / 9), 1, DT, false, true);
    expect([rig.yaw, rig.dist, rig.height, rig.shake]).toEqual([yaw, dist, height, 0]);
  });
});

it("steers the way the camera looks", () => {
  for (const h of HEADINGS) {
    const cam = turned(h, 0), fwd = steer(0, 1, cam, h), right = steer(1, 0, cam, h), both = steer(1, 1, cam, h);
    expect(fwd.mz).toBeCloseTo(1); expect(fwd.mx).toBeCloseTo(0);
    expect(right.mx).toBeCloseTo(1); expect(right.mz).toBeCloseTo(0);
    expect(Math.hypot(both.mx, both.mz)).toBeCloseTo(1);
    expect(steer(0, 1, turned(h, Math.PI), h).mz).toBeCloseTo(-1); // on defense up the screen is toward the ball
  }
});
