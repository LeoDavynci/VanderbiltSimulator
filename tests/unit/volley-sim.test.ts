import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { mulberry32 } from "../../src/props/ambientMath";
import { aimSpot, drive, fallTime, inCourt, lob, VolleySim, type Aim, type VolleyEvent } from "../../src/sim/volleySim";

const V = CONFIG.lawnGames.volley, DT = 1 / 60;
const straight: Aim = { du: 0, dv: 1, down: 0.1 };
const run = (sim: VolleySim, sec: number, each: () => void = () => {}): VolleyEvent[] => {
  const out: VolleyEvent[] = [];
  for (let t = 0; t < sec; t += DT) { each(); sim.step(DT); out.push(...sim.drain()); }
  return out;
};
/** Looks at the emptier side of the far court. */
const gap = (sim: VolleySim): Aim => {
  const open = (u: number): number => Math.min(...sim.players.filter((p) => p.side === 1).map((p) => Math.hypot(p.u - u, p.v - V.aim.short)));
  const u = open(-3) > open(3) ? -3 : 3, v = V.aim.short;
  return { du: u - sim.ball.u, dv: v - sim.ball.v, down: 1 };
};
/** A person who runs to the ball and swings when it is near, jumping for sets. */
const player = (sim: VolleySim, skill = 1): (() => void) => {
  let u = 0, v = -4, jump = 0, vj = 0;
  sim.join(u, v);
  return () => {
    const b = sim.ball, c = sim.contact(sim.human), l = sim.landing();
    if (sim.humanServes) { sim.setHuman(u, v, 0); sim.serve(0.5, straight); return; }
    if (sim.yours && l && c) {
      const du = b.u + b.vu * Math.max(0, c.left) - u, dv = b.v + b.vv * Math.max(0, c.left) - v, d = Math.hypot(du, dv), s = Math.min(d, 6 * DT * skill);
      if (d > 0.01) { u += (du / d) * s; v += (dv / d) * s; }
      if (c.touch === "spike" && c.left < 0.3 && jump === 0) vj = 6;
      if (c.left < 0.12) sim.hit(gap(sim));
    }
    if (vj !== 0 || jump > 0) { vj -= 20 * DT; jump += vj * DT; if (jump <= 0) jump = vj = 0; }
    sim.setHuman(u, Math.min(v, -0.3), jump);
  };
};

describe("ball flight", () => {
  const b = { u: 1, v: -3, h: 1, vu: 0, vv: 0, vh: 0 };
  it("lobs onto the spot it is aimed at", () => {
    const q = lob(b, -2, 5, V.ballR, 4), t = fallTime(q.h, q.vh, V.ballR)!;
    expect(q.u + q.vu * t).toBeCloseTo(-2); expect(q.v + q.vv * t).toBeCloseTo(5);
    expect(q.h + q.vh ** 2 / (2 * V.gravity)).toBeCloseTo(4);
  });
  it("clears the net on a spike and still lands on the spot", () => {
    for (const h of [2.4, 2.8, 3.4]) for (const v of [2.6, 7]) {
      const q = drive({ ...b, v: -1.4, h }, 0, v, 15), cross = 1.4 / q.vv, t = fallTime(q.h, q.vh, V.ballR)!;
      expect(q.h + q.vh * cross - 0.5 * V.gravity * cross ** 2).toBeGreaterThan(V.netH);
      expect(q.v + q.vv * t).toBeCloseTo(v, 1);
    }
  });
});

describe("aiming", () => {
  it("goes where the player looks, shorter when they look down", () => {
    expect(aimSpot({ u: 0, v: -1 }, { du: 0, dv: 1, down: 0 }, 0)).toEqual({ u: 0, v: V.aim.deep });
    expect(aimSpot({ u: 0, v: -1 }, { du: 0, dv: 1, down: 1 }, 0).v).toBeCloseTo(V.aim.short);
    expect(aimSpot({ u: 0, v: 1 }, { du: -0.3, dv: -1, down: 0 }, 1).u).toBeLessThan(-1);
  });
  it("helps a near miss inside the line, lets a wild one go, and never aims backward", () => {
    expect(aimSpot({ u: 2, v: -1 }, { du: 0.4, dv: 1, down: 0 }, 0).u).toBeCloseTo(V.width / 2 - 0.35);
    expect(Math.abs(aimSpot({ u: 2, v: -1 }, { du: 1, dv: 1, down: 0 }, 0).u)).toBeGreaterThan(V.width / 2);
    expect(aimSpot({ u: 1, v: -1 }, { du: 0, dv: -1, down: 0 }, 0)).toEqual({ u: 1, v: V.aim.deep });
  });
});

describe("a match between computer players", () => {
  it("has rallies, points both ways and a winner, by the rules", () => {
    let wins = 0, points = 0, touches = 0;
    for (let seed = 1; seed <= 5; seed++) {
      const sim = new VolleySim(mulberry32(seed));
      let side = -1, count = 0, last = -1;
      const by = [0, 0];
      for (const e of run(sim, 600)) {
        if (e.kind === "touch") {
          const s = sim.players[e.who]!.side;
          if (e.touch === "serve") { side = -1; count = 0; last = -1; continue; }
          expect(e.who).not.toBe(last); // never twice in a row
          count = s === side ? count + 1 : 1; side = s; last = e.who; touches++;
          expect(count).toBeLessThanOrEqual(3);
        } else if (e.kind === "point") { points++; by[e.side]!++; }
        else if (e.kind === "win") {
          wins++;
          const [a, b] = e.score, hi = Math.max(a, b), lo = Math.min(a, b);
          expect(hi >= V.points && (hi - lo >= 2 || hi === V.cap)).toBe(true);
          expect(e.score[e.side]).toBe(hi);
        }
      }
      expect(Math.min(...by)).toBeGreaterThan(3);
    }
    expect(wins).toBeGreaterThan(3);
    expect(touches / points).toBeGreaterThan(3); // real rallies
    expect(touches / points).toBeLessThan(25); // that end
  });
  it("keeps everyone on their own side and on the grass", () => {
    const sim = new VolleySim(mulberry32(3));
    run(sim, 120, () => {
      for (const p of sim.players) {
        expect(p.v * (p.side ? 1 : -1)).toBeGreaterThan(0);
        expect(p.jump).toBeGreaterThanOrEqual(0);
        expect(Math.abs(p.v)).toBeLessThan(14);
      }
      expect(Number.isFinite(sim.ball.h) && sim.ball.h > 0).toBe(true);
    });
  });
});

describe("where the ball is met", () => {
  it("is where the hands are: ahead of the feet, at the height for the touch, with everyone facing it", () => {
    const sim = new VolleySim(mulberry32(4)), seen = { bump: 0, set: 0, spike: 0, serve: 0 };
    let good = 0, all = 0;
    for (const e of run(sim, 600)) if (e.kind === "touch") seen[e.touch]++;
    run(sim, 600, () => {
      for (const p of sim.players) if (p.touchT < DT / 2) {
        const want = V.stand[p.touch];
        all++;
        if (Math.hypot(p.met.ahead - want.ahead, p.met.side - want.side) < 0.3) good++;
        if (p.touch !== "bump") expect(p.met.up).toBeGreaterThan(1.6);
        expect(p.met.up).toBeLessThan(2.3);
      }
    });
    expect(good / all).toBeGreaterThan(0.8);
    for (const n of Object.values(seen)) expect(n).toBeGreaterThan(10);
  });
  it("throws the ball up for a serve instead of hitting it out of the hands", () => {
    const sim = new VolleySim(mulberry32(4));
    sim.join(0, -8.4);
    const from = sim.ball.h;
    sim.serve(0.5, straight);
    expect(sim.phase).toBe("serve"); expect(sim.tossLeft).toBeCloseTo(V.serve.tossSec);
    let was = from;
    while (sim.phase === "serve") { was = sim.ball.h; sim.step(DT); }
    expect(was).toBeCloseTo(V.serve.met.up, 1);
  });
  it("lets the ball come down to the arms after an early swing", () => {
    const sim = new VolleySim(mulberry32(4)), i = sim.join(0, -4);
    Object.assign(sim, { phase: "rally", touchSide: 1, touches: 1, last: 4 });
    Object.assign(sim.ball, { u: 0, v: -3.6, h: 2.4, vu: 0, vv: 0, vh: -4 });
    sim.hit(straight); sim.step(DT);
    expect(sim.players[i]!.touchT).toBe(Infinity); // not yet
    expect(sim.swinging!.left).toBeGreaterThan(0.1);
    run(sim, V.swingSec);
    expect(sim.players[i]!.touch).toBe("bump"); expect(sim.players[i]!.met.up).toBeLessThan(1.4);
  });
});

describe("a person in the match", () => {
  it("takes the closest spot on their side, serves first and starts from nothing", () => {
    const sim = new VolleySim(mulberry32(5));
    run(sim, 60);
    const i = sim.join(2, 5);
    expect(sim.players[i]!.side).toBe(1); expect(sim.human).toBe(i);
    expect(sim.score).toEqual([0, 0]); expect(sim.humanServes).toBe(true);
    sim.leave();
    expect(sim.human).toBe(-1);
  });
  it("serves in with a middling press, short with a tap, long with all of it", () => {
    const land = (power: number) => { const sim = new VolleySim(mulberry32(2)); sim.join(0, -8.4); sim.serve(power, straight); run(sim, V.serve.tossSec + 0.02); return sim.landing()!; };
    expect(land(0.5).in).toBe(true); expect(land(1).in).toBe(false); expect(land(0).v).toBeLessThan(1);
  });
  it("is not left holding the ball for ever", () => {
    const sim = new VolleySim(mulberry32(2));
    sim.join(0, -8.4);
    run(sim, V.serve.waitSec + V.serve.tossSec + 0.1);
    expect(sim.phase).not.toBe("serve");
  });
  it("gets plenty of balls, can win with good play, and loses standing still", () => {
    let mine = 0, theirs = 0, calls = 0, spikes = 0, idle = 0, idleLost = 0;
    for (let seed = 1; seed <= 5; seed++) {
      const sim = new VolleySim(mulberry32(seed));
      for (const e of run(sim, 240, player(sim))) {
        if (e.kind === "point") e.side === 0 ? mine++ : theirs++;
        if (e.kind === "call") calls++;
        if (e.kind === "touch" && e.touch === "spike" && e.who === sim.human) spikes++;
      }
      const lazy = new VolleySim(mulberry32(seed));
      lazy.join(0, -4);
      for (const e of run(lazy, 240)) if (e.kind === "point") e.side === 0 ? idle++ : idleLost++;
    }
    expect(calls / (mine + theirs)).toBeGreaterThan(0.8);
    expect(spikes).toBeGreaterThan(20);
    expect(mine).toBeGreaterThan(theirs * 1.2);
    expect(idleLost).toBeGreaterThan(idle * 1.5);
  });
  it("cannot touch it twice in a row, or from out of reach", () => {
    const sim = new VolleySim(mulberry32(9)), i = sim.join(0, -5);
    sim.serve(0.5, straight);
    while (sim.phase === "serve") sim.step(DT);
    const n = sim.rally;
    sim.hit(straight); sim.step(0.1);
    expect(sim.rally).toBe(n); // their own serve
    expect(sim.players[i]!.touch).toBe("serve");
  });
  it("counts the lines as in", () => { expect(inCourt(V.width / 2, V.length / 2)).toBe(true); expect(inCourt(V.width / 2 + 0.3, 0)).toBe(false); });
});
