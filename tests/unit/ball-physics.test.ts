import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { dribbleHand, newBall, shotVelocity, stepBall, type Ball, type BallEvents, type BallWorld, type Dribble, type Hoop } from "../../src/sim/ballPhysics";
import type { V3 } from "../../src/modes/snow";

const B = CONFIG.basketball.ball, H = CONFIG.basketball.hoop;
const RIM: Hoop = { x: 0, y: H.height, z: 0, yaw: 0 }; // faces +z
const court: BallWorld = { floor: () => 0, hoops: [RIM] };
const v = (x: number, y: number, z: number): V3 => ({ x, y, z });

/** Runs a ball and writes down what it touched. */
function fly(b: Ball, sec: number, world = court, hz: number = B.hz): { made: number; touched: string[] } {
  const out = { made: 0, touched: [] as string[] };
  const ev: BallEvents = { made: () => { out.made++; }, touch: (what) => out.touched.push(what) };
  for (let i = 0; i < sec * hz; i++) stepBall(b, world, 1 / hz, ev);
  return out;
}
const shoot = (from: V3, to: V3): Ball => newBall(from, shotVelocity(from, to, CONFIG.basketball.shot.loft, 30), v(-CONFIG.basketball.shot.spin, 0, 0));

describe("shots", () => {
  it("makes a shot aimed at the middle of the ring, from near and far, without touching iron", () => {
    for (const from of [v(0, 2, 2), v(1.5, 2.1, 4), v(0, 2.2, 6.75), v(-5, 2, 5)]) {
      const r = fly(shoot(from, RIM), 1.6);
      expect(r.made).toBe(1);
      expect(r.touched.filter((t) => t !== "floor")).toEqual([]);
    }
  });
  it("misses when it is aimed off the ring, and comes off the iron when it is a little off", () => {
    expect(fly(shoot(v(0, 2.1, 5), v(0, H.height, 1.2)), 1.6)).toEqual({ made: 0, touched: expect.not.arrayContaining(["ring"]) });
    const clank = fly(shoot(v(0, 2.1, 5), v(0.26, H.height, 0.05)), 1.6);
    expect(clank.made).toBe(0);
    expect(clank.touched).toContain("ring");
  });
  it("banks in off the board", () => {
    // Aim at the top of the painted square, on the ring's side of straight ahead, as a real bank shot does.
    const bank = [0.1, 0.15, 0.2, 0.25].map((side) => fly(shoot(v(1.6, 2.1, 1.7), v(side, H.height + 0.45, B.r - H.ringR - H.boardGap)), 2));
    expect(bank.some((r) => r.made === 1 && r.touched[0] === "board")).toBe(true);
  });
  it("does not count a ball thrown up through the ring from below", () => {
    expect(fly(newBall(v(0, 2, 0), v(0, 6.2, 0)), 1).made).toBe(0);
  });
});

describe("contact", () => {
  it("bounces off the front of the ring and off the board", () => {
    const ring = newBall(v(0, H.height, 1), v(0, 0.4, -8));
    expect(fly(ring, 0.4).touched[0]).toBe("ring");
    expect(ring.v.z).toBeGreaterThan(0);
    const board = newBall(v(0.6, H.height + 0.4, 2), v(0, 0.6, -8));
    expect(fly(board, 0.4).touched[0]).toBe("board");
    expect(board.v.z).toBeGreaterThan(0);
  });
  it("never passes through the board, the ring or the pole however fast it goes and however slow the frames are", () => {
    for (const speed of [15, 40, 90]) for (const hz of [30, 60, 240]) {
      const board = newBall(v(0.6, H.height + 0.4, 1.5), v(0, 0, -speed));
      expect(fly(board, 0.15, court, hz).touched).toContain("board");
      expect(board.p.z).toBeGreaterThan(-H.ringR - H.boardGap);
      const ring = newBall(v(0, H.height, 1.5), v(0, 0, -speed)); // level with the iron: it cannot get in
      expect(fly(ring, 0.15, court, hz).touched).toContain("ring");
      expect(ring.p.z).toBeGreaterThan(H.ringR);
      const pole = newBall(v(0, 1.5, 1), v(0, 0, -speed));
      expect(fly(pole, 0.2, court, hz).touched).toContain("pole");
      expect(pole.p.z).toBeGreaterThan(-H.overhang);
    }
  });
  it("bounces back to about the height a real ball does, less each time, and comes to rest on the floor", () => {
    const b = newBall(v(5, 1.8 + B.r, 5));
    let top = 0, down = false;
    for (let i = 0; i < B.hz * 1.2; i++) { stepBall(b, court, 1 / B.hz); if (b.v.y > 0) down = true; if (down) top = Math.max(top, b.p.y - B.r); }
    expect(top).toBeGreaterThan(1.0);
    expect(top).toBeLessThan(1.4);
    fly(b, 15);
    expect(b.p.y).toBeCloseTo(B.r, 2);
    expect(Math.hypot(b.v.x, b.v.y, b.v.z)).toBeLessThan(0.06);
  });
  it("rolls down a slope and stays on top of it", () => {
    const b = newBall(v(0, B.r + 0.02, 0));
    fly(b, 2, { floor: (x) => -0.1 * x, hoops: [] });
    expect(b.p.x).toBeGreaterThan(0.5);
    expect(b.p.y).toBeGreaterThan(-0.1 * b.p.x);
  });
  it("comes out of a wall that solid() reports", () => {
    const wall: BallWorld = { floor: () => 0, hoops: [], solid: (p, r) => (p.x + r > 2 ? { x: -1, y: 0, z: 0, depth: p.x + r - 2 } : null) };
    const b = newBall(v(0, 1, 0), v(20, 2, 0));
    expect(fly(b, 0.3, wall).touched).toContain("wall");
    expect(b.p.x).toBeLessThan(2);
    expect(b.v.x).toBeLessThan(0);
  });
});

it("lands a shot in the same place whatever the frame rate", () => {
  const at = [60, 120, 240, 480].map((hz) => { const b = shoot(v(0, 2.1, 5), v(0, H.height, 3)); fly(b, 0.8, court, hz); return b.p; });
  for (const p of at) { expect(p.y).toBeCloseTo(at[3]!.y, 1); expect(p.z).toBeCloseTo(at[3]!.z, 1); }
});

describe("dribbling", () => {
  const D = CONFIG.basketball.dribble;
  const run = (hz: number, floor = (_x: number) => 0, move = 0): { bounces: number; tops: number[]; b: Ball; x: number } => {
    const b = newBall(v(0, 0.9, 0)), d: Dribble = { top: 0.9 }, tops: number[] = [];
    let bounces = 0, x = 0, top = 0;
    const world: BallWorld = { floor, hoops: [] };
    for (let i = 0; i < 6 * hz; i++) {
      x += move / hz;
      dribbleHand(b, d, floor(x) + D.handH, floor(b.p.x), { x, z: 0 }, { x: move, z: 0 }, 1 / hz);
      stepBall(b, world, 1 / hz, { touch: () => { bounces++; tops.push(top); top = 0; } });
      top = Math.max(top, b.p.y - floor(b.p.x));
    }
    return { bounces, tops: tops.slice(2), b, x };
  };
  it("keeps a steady beat, every bounce back up to the hand and no higher than the chest", () => {
    for (const hz of [120, 240]) {
      const r = run(hz);
      expect(r.bounces / 6).toBeGreaterThan(1.2);
      expect(r.bounces / 6).toBeLessThan(2.6);
      expect(Math.min(...r.tops)).toBeGreaterThan(D.handH - 0.03);
      expect(Math.max(...r.tops)).toBeLessThan(1.05);
    }
  });
  it("goes along with a runner, and up and down a slope", () => {
    const r = run(240, (x) => 0.1 * x, 5);
    expect(Math.abs(r.b.p.x - r.x)).toBeLessThan(0.3);
    expect(Math.min(...r.tops)).toBeGreaterThan(D.handH - 0.15);
    expect(run(240, (x) => -0.1 * x, 5).bounces).toBeGreaterThan(6);
  });
});
