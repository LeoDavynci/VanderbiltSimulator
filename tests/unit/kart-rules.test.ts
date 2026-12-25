import { describe, expect, it } from "vitest";
import { K1_LAP_M } from "../../shared/k1Track";
import { alongDelta, blueFlag, formatLap, gapSec, lapStep, liveOrder, raceDist, startTrack, type LapTrack } from "../../src/modes/kartRules";
import type { KartRacer } from "../../src/net/kart";

const L = K1_LAP_M, wrap = (s: number): number => ((s % L) + L) % L;
/** Drive from `from` to `to` meters in small steps at 10 m/s, returning the lap crossings (ms). */
function drive(track: LapTrack, from: number, to: number): { track: LapTrack; crossed: number[] } {
  const crossed: number[] = [], n = Math.ceil(Math.abs(to - from));
  for (let i = 1; i <= n; i++) {
    const r = lapStep(track, wrap(from + ((to - from) * i) / n), track.t + (Math.abs(to - from) / n) * 100);
    track = r.track;
    if (r.crossed !== null) crossed.push(r.crossed);
  }
  return { track, crossed };
}

describe("lap tracker", () => {
  const grid = L - 5;

  it("does not finish a lap by starting behind the line, then times each full one", () => {
    const a = drive(startTrack(grid, 0), grid, L + 10);
    expect(a.crossed).toEqual([]);
    const b = drive(a.track, L + 10, 3 * L + 10);
    expect(b.crossed).toHaveLength(2);
    expect(b.crossed[0]).toBeCloseTo((L + 5) * 100, 0); // 100 ms a meter from the grid to the line a lap on
    expect(b.crossed[1]! - b.crossed[0]!).toBeCloseTo(L * 100, 0);
  });

  it("interpolates the moment over the line within a frame", () => {
    const r = lapStep({ s: L - 1, t: 1000, passed: 3, back: 0 }, 3, 1400);
    expect(r.crossed).toBeCloseTo(1100);
    expect(r.track.passed).toBe(1);
  });

  it("never counts driving backwards, nor turning round over the line afterwards", () => {
    const back = drive(startTrack(grid, 0), grid, grid - 2 * L);
    expect(back.crossed).toEqual([]);
    expect(back.track.passed).toBe(0);
    expect(back.track.back).toBeCloseTo(2 * L, 0);
    expect(drive(back.track, grid, grid + 10).crossed).toEqual([]);
  });

  it("counts one lap for a kart jittering on the line", () => {
    let { track, crossed } = drive(startTrack(grid, 0), grid, 2 * L - 0.2);
    for (let i = 0; i < 6; i++) {
      const r = drive(track, i % 2 ? L + 0.3 : L - 0.2, i % 2 ? L - 0.2 : L + 0.3);
      track = r.track; crossed = [...crossed, ...r.crossed];
    }
    expect(crossed).toHaveLength(1);
  });

  it("forgets the wrong way once it is made up", () => {
    const a = drive(startTrack(50, 0), 50, 30);
    expect(a.track.back).toBeCloseTo(20);
    expect(drive(a.track, 30, 70).track.back).toBe(0);
  });
});

const racer = (id: number, over: Partial<KartRacer> = {}): KartRacer => ({ id, name: `r${id}`, slot: id - 1, laps: 0, last: null, best: null, total: 0, penalty: 0, done: false, out: false, ...over });

describe("order", () => {
  it("starts the grid behind the line and carries distance over it", () => {
    let d = raceDist(undefined, L - 4, 0);
    expect(d).toBeCloseTo(-4);
    d = raceDist(d, 3, 0);
    expect(d).toBeCloseTo(3);
    expect(raceDist(L - 1, 2, 0)).toBeCloseTo(L + 2); // over the line before the lap count arrives
    expect(raceDist(undefined, 100, 4)).toBeCloseTo(4 * L + 100);
    expect(raceDist(100, 100, 4)).toBeCloseTo(4 * L + 100); // the count moved on without us
  });

  it("puts finishers first, then by distance, the retired last", () => {
    const racers = [racer(1), racer(2), racer(3, { done: true, laps: 12, total: 320 }), racer(4, { out: true })];
    expect(liveOrder(racers, "grid", new Map([[1, 50], [2, 80], [4, 900]])).map((r) => r.id)).toEqual([3, 2, 1, 4]);
  });

  it("ranks a trial by best lap", () => {
    expect(liveOrder([racer(1, { best: 30 }), racer(2, { best: 27 }), racer(3)], "trial", new Map()).map((r) => r.id)).toEqual([2, 1, 3]);
  });

  it("turns meters into seconds, with a floor for a stopped kart", () => {
    expect(gapSec(20, 10, 5)).toBe(2);
    expect(gapSec(20, 0, 5)).toBe(4);
    expect(gapSec(-3, 10, 5)).toBe(0);
  });

  it("shows the blue flag only for a lapper close behind", () => {
    expect(blueFlag(100, [100 + L - 6], 10)).toBe(true);
    expect(blueFlag(100, [100 + 2 * L - 6], 10)).toBe(true);
    expect(blueFlag(100, [94], 10)).toBe(false); // same lap
    expect(blueFlag(100, [106], 10)).toBe(false); // simply ahead
    expect(blueFlag(100, [100 + L - 30], 10)).toBe(false); // not close yet
    expect(blueFlag(100, [100 + L + 3], 10)).toBe(false); // already past us
  });

  it("formats lap and race times", () => {
    expect(formatLap(26.5119)).toBe("26.512");
    expect(formatLap(301.25)).toBe("5:01.250");
    expect(formatLap(60)).toBe("1:00.000");
  });

  it("measures the short way round", () => {
    expect(alongDelta(L - 1, 1)).toBeCloseTo(2);
    expect(alongDelta(1, L - 1)).toBeCloseTo(-2);
  });
});
