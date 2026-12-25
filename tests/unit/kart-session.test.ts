import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { k1At, k1Grid, K1_LAP_M, k1World } from "../../shared/k1Track";
import { KART_COUNTDOWN_SEC, KART_FINISH_SEC, KART_GRID_SEC, KART_HOLD_SEC, KART_JUMP_SEC, KART_LAPS, KART_LIGHTS, KART_RACE_MAX_SEC, KART_RESULTS_SEC, type KartMode, type KartState } from "../../src/net/kart";
import { KartSession } from "../../src/net/kartSession";

let session: KartSession, told: KartState[], start = 0;
beforeEach(() => {
  vi.useFakeTimers();
  told = [];
  session = new KartSession((s) => told.push(s), () => 0.5);
});
afterEach(() => { session.dispose(); vi.useRealTimers(); });

const pass = (sec: number): void => { vi.advanceTimersByTime(Math.round(sec * 1000)); };
const HOLD = (KART_HOLD_SEC[0] + KART_HOLD_SEC[1]) / 2;
const see = (id: number, p: { x: number; z: number }): void => { const w = k1World(p); session.seen(id, w.x, w.z); };
const racer = (id: number) => session.state.racers.find((r) => r.id === id)!;

/** Check in, then run the clocks up to the grid. */
function grid(ids: number[], vote?: KartMode): void {
  for (const id of ids) { session.join(id, `P${id}`); if (vote) session.vote(id, vote); }
  pass(KART_COUNTDOWN_SEC);
}
/** From the grid to lights out. */
function go(): void { pass(KART_GRID_SEC); pass(KART_LIGHTS + HOLD); start = Date.now(); }
/** A whole lap's poses, from just behind the line. */
function drive(id: number): void { for (let s = -5; s < K1_LAP_M; s += 8) see(id, k1At(s)); }
/** Finish lap after lap of `sec` seconds each, everyone in step, from lap `from` to `to`. */
function laps(plan: [id: number, sec: number][], from = 1, to = KART_LAPS): void {
  const events = plan.flatMap(([id, sec]) => Array.from({ length: to - from + 1 }, (_, i) => ({ id, sec, lap: from + i }))).sort((a, b) => a.lap * a.sec - b.lap * b.sec);
  for (const e of events) {
    pass(Math.max(0, (start + e.lap * e.sec * 1000 - Date.now()) / 1000));
    drive(e.id);
    session.lap(e.id, e.lap, e.sec);
  }
}

describe("kart session", () => {
  it("reports each lap that counts, and not the ones it refuses", () => {
    const seen: [number, string, number][] = [];
    session.onLap = (...lap) => { seen.push(lap); };
    grid([1], "trial"); go();
    pass(26); drive(1); session.lap(1, 1, 26); session.lap(1, 2, 26);
    expect(seen).toEqual([[1, "P1", 26]]);
  });

  it("imports no engine, so the relay can run it", () => {
    expect(readFileSync("src/net/kartSession.ts", "utf8")).not.toMatch(/@babylonjs/);
  });

  it("runs a grid race of three through every phase", () => {
    expect(session.state.phase).toBe("open");
    expect(session.idle).toBe(true);
    session.join(1, "A"); session.join(2, "B"); session.join(3, "C");
    expect(session.state).toMatchObject({ phase: "countdown", left: KART_COUNTDOWN_SEC });
    session.vote(2, "trial"); session.vote(1, "grid"); session.vote(3, "grid");
    pass(KART_COUNTDOWN_SEC);
    expect(session.state).toMatchObject({ phase: "grid", mode: "grid", left: KART_GRID_SEC, next: [] });
    expect(session.state.racers.map((r) => [r.id, r.slot])).toEqual([[1, 0], [2, 1], [3, 2]]);
    pass(KART_GRID_SEC);
    expect(session.state).toMatchObject({ phase: "lights", left: null });
    pass(KART_LIGHTS + HOLD - 0.01);
    expect(session.state.phase).toBe("lights");
    pass(0.01);
    start = Date.now();
    expect(session.state).toMatchObject({ phase: "race", left: null });
    laps([[2, 26], [1, 27], [3, 28]], 1, KART_LAPS - 1);
    laps([[2, 26]], KART_LAPS, KART_LAPS);
    expect(racer(2)).toMatchObject({ done: true, laps: KART_LAPS, best: 26, last: 26, total: 26 * KART_LAPS });
    expect(session.state.left).toBe(KART_FINISH_SEC);
    laps([[1, 27], [3, 28]], KART_LAPS, KART_LAPS);
    expect(session.state).toMatchObject({ phase: "results", left: KART_RESULTS_SEC });
    expect(session.state.racers.map((r) => r.id)).toEqual([2, 1, 3]);
    pass(KART_RESULTS_SEC);
    expect(session.state).toMatchObject({ phase: "open", racers: [], left: null });
    expect(told.at(-1)!.phase).toBe("open");
  });

  it("finishes like Formula 1: a lapped kart is done at the end of its lap", () => {
    grid([1, 2]); go();
    laps([[1, 20], [2, 40]]); // the winner is home at 240 s, just as the other ends lap 6
    const end = told.find((t) => t.phase === "results")!;
    expect(end.racers.map((r) => [r.id, r.laps, r.done])).toEqual([[1, KART_LAPS, true], [2, 6, true]]);
  });

  it("gives the others a while after the winner, then ends", () => {
    grid([1, 2]); go();
    laps([[1, 20]]);
    pass(KART_FINISH_SEC - 0.1);
    expect(session.state.phase).toBe("race");
    pass(0.1);
    expect(session.state.phase).toBe("results");
  });

  it("calls off a race nobody finishes", () => {
    grid([1]); go();
    pass(KART_RACE_MAX_SEC);
    expect(session.state.phase).toBe("results");
  });

  it("breaks a tie for the grid race, and no votes too", () => {
    session.join(1, "A"); session.join(2, "B"); session.vote(1, "trial"); session.vote(2, "grid");
    pass(KART_COUNTDOWN_SEC);
    expect(session.state.mode).toBe("grid");
  });

  it("takes twelve and keeps the rest for the next race", () => {
    grid(Array.from({ length: 14 }, (_, i) => i + 1));
    expect(session.state.racers).toHaveLength(12);
    expect(session.state.next.map((e) => e.id)).toEqual([13, 14]);
  });

  it("penalizes a jump start, but not a kart it never saw in its box", () => {
    session.join(1, "A"); session.join(2, "B"); session.join(3, "C");
    pass(KART_COUNTDOWN_SEC);
    see(1, k1Grid(0)); see(2, k1Grid(1)); see(3, { x: 30, z: -30 });
    see(2, k1At(1));
    go();
    expect(session.state.racers.map((r) => r.penalty)).toEqual([0, KART_JUMP_SEC, 0]);
  });

  it("ranks a trial by the best lap, not counting a jumped first lap", () => {
    session.join(1, "A"); session.join(2, "B"); session.vote(1, "trial");
    pass(KART_COUNTDOWN_SEC);
    see(1, k1Grid(0)); see(1, k1At(1));
    go();
    expect(racer(1).penalty).toBe(0);
    laps([[1, 20], [2, 27]], 1, 1);
    expect([racer(1).best, racer(2).best]).toEqual([null, 27]);
    laps([[1, 28]], 2, 2);
    expect(racer(1).best).toBeNull(); // 20 + 28 does not fit the clock at 56
    session.lap(1, 2, 36);
    expect(racer(1).best).toBe(36);
    laps([[2, 27]], 2, KART_LAPS);
    expect(session.state.phase).toBe("race"); // a trial gives everyone every lap
    pass(KART_FINISH_SEC);
    expect(session.state.racers.map((r) => r.id)).toEqual([2, 1]);
  });

  it("lines the next grid up by best lap, those without one behind in check in order", () => {
    grid([1, 2]); go();
    laps([[2, 26], [1, 27]]);
    pass(KART_RESULTS_SEC);
    grid([3, 4, 1, 2]);
    expect(session.state.racers.map((r) => r.id)).toEqual([2, 1, 3, 4]);
  });

  it("forgets the time of someone who left, since ids are reused", () => {
    grid([1, 2]); go();
    laps([[2, 26], [1, 27]]);
    session.drop(2);
    pass(KART_RESULTS_SEC);
    grid([2, 1]);
    expect(session.state.racers.map((r) => r.id)).toEqual([1, 2]);
  });

  it("carries on when someone drops mid race, and ends when all are out", () => {
    grid([1, 2, 3]); go();
    session.join(4, "D");
    session.drop(2);
    expect(racer(2).out).toBe(true);
    session.quit(1);
    expect(session.state.phase).toBe("race");
    session.drop(3);
    expect(session.state.phase).toBe("results");
    expect(session.state.next.map((e) => e.id)).toEqual([4]);
  });

  it("refuses impossible laps", () => {
    grid([1]); go();
    pass(26);
    session.lap(1, 1, 26);
    expect(racer(1).laps).toBe(0); // no poses at all
    see(1, k1At(-3)); see(1, k1At(2)); // over the line right after the start
    session.lap(1, 1, 26);
    for (let s = 0; s < K1_LAP_M / 2; s += 8) see(1, k1At(s));
    for (let s = K1_LAP_M / 2; s > 0; s -= 8) see(1, k1At(s)); // and back
    session.lap(1, 1, 26);
    expect(racer(1).laps).toBe(0);
    drive(1);
    session.lap(1, 2, 26); // the wrong lap
    session.lap(1, 1, 10); // too quick
    session.lap(1, 1, 40); // longer than the race so far
    session.lap(1, 1, Number.NaN);
    session.lap(9, 1, 26);
    expect(racer(1).laps).toBe(0);
    session.lap(1, 1, 26);
    expect(racer(1).laps).toBe(1);
    pass(26);
    session.lap(1, 2, 26); // the poses of the last lap do not count twice
    expect(racer(1).laps).toBe(1);
  });

  it("finds a kart again after a gap in its poses", () => {
    grid([1]); go();
    for (const s of [5, K1_LAP_M * 0.4, K1_LAP_M * 0.8]) see(1, k1At(s));
    pass(26);
    session.lap(1, 1, 26);
    expect(racer(1).laps).toBe(1);
  });

  it("fills a second race while the first runs", () => {
    grid([1]); go();
    session.join(2, "B"); session.vote(2, "trial");
    session.join(1, "A"); // still racing
    expect(session.state.next.map((e) => e.id)).toEqual([2]);
    laps([[1, 20]]);
    expect(session.state.phase).toBe("results");
    session.join(1, "A");
    pass(KART_RESULTS_SEC);
    expect(session.state).toMatchObject({ phase: "countdown", racers: [] });
    expect(session.state.next.map((e) => e.id)).toEqual([2, 1]);
  });

  it("goes back to open when nobody is left waiting", () => {
    session.join(1, "A");
    session.leave(1);
    expect(session.state.phase).toBe("open");
    session.join(1, "A");
    session.drop(1);
    expect(session.idle).toBe(true);
    pass(KART_COUNTDOWN_SEC);
    expect(session.state.phase).toBe("open");
  });

  it("lets one player race alone, as offline", () => {
    grid([0], "trial"); go();
    laps([[0, 26]]);
    expect(session.state).toMatchObject({ phase: "results", mode: "trial" });
    expect(racer(0)).toMatchObject({ done: true, best: 26 });
  });
});
