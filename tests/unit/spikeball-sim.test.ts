import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { mulberry32 } from "../../src/props/ambientMath";
import { fallTime, lob, reachIn, SpikeballSim, type SpikeEvent } from "../../src/sim/spikeballSim";

const S = CONFIG.spikeball, DT = 1 / 60;
const run = (sim: SpikeballSim, sec: number, each: () => void = () => {}): SpikeEvent[] => {
  const out: SpikeEvent[] = [];
  for (let t = 0; t < sec; t += DT) { each(); sim.step(DT); out.push(...sim.drain()); }
  return out;
};
const facing = (x: number, z: number): number => Math.atan2(-x, -z);
/** A person who steps back to serve, then runs to the ball and swings when it is in reach. */
const player = (sim: SpikeballSim): (() => void) => {
  let x = 0, z = -S.postR;
  sim.join(x, z);
  return () => {
    const m = sim.meeting;
    if (sim.humanServes) {
      const zone = sim.serveZone(facing(x, z));
      sim.setHuman(x, z, 0, facing(x, z));
      if (zone) sim.serve((zone.from + zone.to) / 2, facing(x, z));
      return;
    }
    let to = sim.post(sim.human);
    if (sim.yours && m) { const r = Math.hypot(m.x, m.z) || 1; to = { x: m.x * (1 + 0.35 / r), z: m.z * (1 + 0.35 / r) }; }
    const d = Math.hypot(to.x - x, to.z - z), s = Math.min(d, S.human.run * DT);
    if (d > 0.02) { x += ((to.x - x) / d) * s; z += ((to.z - z) / d) * s; }
    if (sim.yours && sim.inReach) sim.hit(facing(x, z) + 0.6);
    const step = sim.lunge;
    if (step) { x += step.vx * DT; z += step.vz * DT; }
    sim.setHuman(x, z, 0, facing(x, z));
  };
};
/** A person standing 1.75 m or more south of the net, facing it, about to serve. */
const server = (seed = 2): { sim: SpikeballSim; yaw: number; serve: (power: number) => SpikeEvent | undefined } => {
  const sim = new SpikeballSim(mulberry32(seed)), z = -S.postR;
  sim.join(0, z); sim.setHuman(0, z, 0, 0); sim.step(DT); sim.drain();
  return {
    sim, yaw: 0,
    serve: (power) => {
      sim.serve(power, 0);
      for (let t = 0; t < 4; t += DT) { sim.step(DT); const e = sim.drain().find((x) => x.kind !== "touch"); if (e) return e; }
      return undefined;
    },
  };
};

describe("ball flight", () => {
  const b = { x: 1, z: -2, h: 1 }, to = { x: -0.5, z: 0.5, h: 0.3 };
  const at = (q: ReturnType<typeof reachIn>, t: number) => [q.x + q.vx * t, q.z + q.vz * t, q.h + q.vh * t - 0.5 * S.gravity * t * t];
  it("reaches its target in the time given", () => {
    at(reachIn(b, to, 0.7), 0.7).forEach((v, i) => expect(v).toBeCloseTo([to.x, to.z, to.h][i]!));
  });
  it("lobs onto its target over the peak asked for", () => {
    const q = lob(b, to, 2.5);
    at(q, fallTime(q.h, q.vh, to.h)!).forEach((v, i) => expect(v).toBeCloseTo([to.x, to.z, to.h][i]!));
    expect(q.h + q.vh ** 2 / (2 * S.gravity)).toBeCloseTo(2.5);
  });
});

describe("a game between computer players", () => {
  it("has rallies, points both ways and winners, by the rules", () => {
    let points = 0, nets = 0, wins = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const sim = new SpikeballSim(mulberry32(seed)), by = [0, 0];
      let turn = 0, count = 0, last = -1, only = -1, faulted = false;
      for (let t = 0; t < 400; t += DT) {
        sim.step(DT);
        expect(Number.isFinite(sim.ball.h) && sim.ball.h > 0).toBe(true);
        for (const p of sim.players) expect(Math.hypot(p.x, p.z)).toBeGreaterThan(S.netR);
        for (const e of sim.drain()) {
          if (e.kind === "touch") {
            const team = sim.players[e.who]!.team;
            if (e.touch === "serve") { turn = team; count = 0; last = -1; only = sim.receiver; expect(sim.players[only]!.team).not.toBe(team); continue; }
            if (only >= 0) expect(e.who).toBe(only); // only the one opposite takes the serve
            only = -1;
            expect(team).toBe(turn);
            expect(e.who).not.toBe(last); // never twice in a row
            last = e.who;
            expect(++count).toBeLessThanOrEqual(3);
          } else if (e.kind === "net") { turn ^= 1; count = 0; last = -1; nets++; }
          else if (e.kind === "fault") { expect(faulted).toBe(false); faulted = true; }
          else if (e.kind === "point") { points++; by[e.team]!++; if (e.why === "faults") expect(faulted).toBe(true); faulted = false; }
          else {
            wins++;
            const hi = e.score[e.team], lo = e.score[e.team ? 0 : 1];
            expect(hi).toBeGreaterThanOrEqual(S.points);
            expect(hi - lo).toBeGreaterThanOrEqual(2);
          }
        }
      }
      expect(Math.min(...by)).toBeGreaterThan(0);
    }
    expect(wins).toBeGreaterThan(3);
    expect(nets / points).toBeGreaterThan(2);
    expect(nets / points).toBeLessThan(9);
  });
  it("knows each hit ahead, and meets the ball where it said", () => {
    const sim = new SpikeballSim(mulberry32(7)), tick = player(sim);
    let hits = 0, mine = 0, last = -1;
    for (let t = 0; t < 200; t += DT) {
      tick();
      const before = sim.players.map((p) => p.stroke);
      sim.step(DT);
      for (const e of sim.drain()) {
        if (e.kind === "point" || e.kind === "fault") last = -1;
        if (e.kind !== "touch") continue;
        const q = sim.players[e.who]!.stroke!;
        expect(before[e.who]).toBe(q);
        expect(Math.hypot(sim.ball.x - q.x, sim.ball.z - q.z, sim.ball.h - q.h)).toBeLessThan(0.2);
        expect(e.who).not.toBe(last);
        last = e.who; hits++; if (e.who === sim.human && e.touch !== "serve") mine++;
      }
    }
    expect(hits).toBeGreaterThan(100);
    expect(mine).toBeGreaterThan(10);
  });
});

describe("a person in the game", () => {
  it("takes the closest place, starts from nothing and serves first", () => {
    const sim = new SpikeballSim(mulberry32(5));
    run(sim, 60);
    const near = sim.players[3]!, i = sim.join(near.x, near.z);
    expect(i).toBe(3); expect(sim.human).toBe(3);
    expect(sim.score).toEqual([0, 0]); expect(sim.humanServes).toBe(true);
    sim.leave();
    expect(sim.human).toBe(-1);
  });
  it("lands the serve on the net with the powers in the green, and misses with a tap or all of it", () => {
    const zone = server().sim.serveZone(0)!;
    expect(zone.to).toBeGreaterThan(zone.from);
    for (const p of [zone.from, (zone.from + zone.to) / 2, zone.to]) expect(server().serve(p)?.kind).toBe("net");
    for (const p of [0, 1]) expect(server().serve(p)?.kind).toBe("fault");
  });
  it("loses the point on two bad serves", () => {
    const { sim, serve } = server();
    expect(serve(0)?.kind).toBe("fault");
    for (let t = 0; t < 15 && !sim.humanServes; t += DT) sim.step(DT);
    expect(sim.secondServe).toBe(true);
    expect(serve(0)).toMatchObject({ kind: "point", why: "faults" });
    expect(sim.score[0] + sim.score[1]).toBe(1);
  });
  it("is not left holding the ball for ever", () => {
    const { sim } = server();
    run(sim, S.serve.waitSec + 0.1);
    expect(sim.phase).not.toBe("serve");
  });
  it("wins far more points by playing than by standing still", () => {
    let played = 0, playedAll = 0, idle = 0, idleAll = 0;
    for (let seed = 1; seed <= 5; seed++) {
      const sim = new SpikeballSim(mulberry32(seed)), tick = player(sim), team = sim.players[sim.human]!.team;
      for (const e of run(sim, 240, tick)) if (e.kind === "point") { playedAll++; if (e.team === team) played++; }
      const lazy = new SpikeballSim(mulberry32(seed)), i = lazy.join(0, -S.postR), side = lazy.players[i]!.team;
      for (const e of run(lazy, 240)) if (e.kind === "point") { idleAll++; if (e.team === side) idle++; }
    }
    expect(played / playedAll).toBeGreaterThan(idle / idleAll + 0.15);
  });
});
