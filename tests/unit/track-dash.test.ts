import { describe, expect, it } from "vitest";
import { BREAK_S, LAP_M, TRACK, TRACK_WIDTH, curvedStart, laneLap, laneLine, laneRun, laneS, lapStep, onTrack, trackAt, trackFromWorld, trackPoint, trackWorld } from "../../shared/track";
import { DASHES, dashCounts, nearStart, startPoint, startS, startWorld } from "../../src/net/dashBoard";
import { parseDashOut, parseServerMsg } from "../../src/net/protocol";
import { dashSpot, dashTime, toGo } from "../../src/systems/trackDash";

describe("the track", () => {
  it("reads back every point round the lap, in every lane", () => {
    for (let s = 0; s < LAP_M; s += 3.7) for (const off of [0, 1, TRACK_WIDTH]) {
      const at = trackAt(...trackPoint(s, off));
      expect(lapStep(s, at.s)).toBeCloseTo(0, 6);
      expect(at.off).toBeCloseTo(off, 6);
    }
  });
  it("has no jumps, so a lap measures 400 m", () => {
    let prev = trackPoint(0, 0);
    for (let s = 0.5; s <= LAP_M; s += 0.5) { const p = trackPoint(s, 0); expect(Math.hypot(p[0] - prev[0], p[1] - prev[1])).toBeLessThan(0.55); prev = p; }
  });
  const LANES = Array.from({ length: TRACK.lanes }, (_, i) => i + 1);
  /** Meters along a lane's measurement line from a place round the lap to another, added up from short steps. */
  const walked = (lane: number, from: number, to: number): number => {
    let sum = 0;
    for (let i = 0; i < 4000; i++) { const a = trackPoint(from + ((to - from) * i) / 4000, laneLine(lane)), b = trackPoint(from + ((to - from) * (i + 1)) / 4000, laneLine(lane)); sum += Math.hypot(b[0] - a[0], b[1] - a[1]); }
    return sum;
  };
  it("measures 400 m in lane 1, more in the others by the standard rule", () => {
    expect(walked(1, 0, LAP_M)).toBeCloseTo(LAP_M, 2);
    for (const lane of LANES.slice(1)) expect(laneLap(lane) - LAP_M).toBeCloseTo(2 * Math.PI * ((lane - 1) * TRACK.lane - 0.1), 6);
    for (const lane of LANES) for (const s of [-20, 0, 50, 150, 250, 399, 650]) expect(laneS(lane, laneRun(lane, s))).toBeCloseTo(s, 6);
  });
  it("runs every dash its exact distance from the mark of every lane", () => {
    for (const lane of LANES) {
      expect(TRACK.n - startPoint(100, lane)[0]).toBeCloseTo(100, 6);
      for (const d of [200, 400] as const) {
        expect(walked(lane, startS(d, lane), LAP_M)).toBeCloseTo(d, 2);
        expect(toGo(d, lane, startS(d, lane))).toBeCloseTo(d, 6);
      }
      // the 800: one bend in the lane, the shortest way across the back straight to lane 1, then lane 1
      const bend = walked(lane, startS(800, lane), BREAK_S), a = trackPoint(BREAK_S, laneLine(lane)), b = trackPoint(LAP_M / 2, laneLine(1));
      expect(bend + Math.hypot(b[0] - a[0], b[1] - a[1]) + 600).toBeCloseTo(800, 2);
    }
  });
  it("curves the starts of races that are not run in lanes", () => {
    const end = curvedStart(0).at(-1)!; // the outside runner stands about 4.4 m on from the line, as on the photos
    expect(trackPoint(...end)[0] - TRACK.n).toBeGreaterThan(4);
    expect(trackPoint(...end)[0] - TRACK.n).toBeLessThan(4.7);
    expect(curvedStart(9.34)[0]![0]).toBeCloseTo(-9.34, 1);
  });
  it("starts every dash on the track, known to the relay in every lane", () => {
    for (const d of DASHES) for (const lane of LANES) {
      const at = startWorld(d, lane, -0.3);
      expect(onTrack(trackFromWorld(at.x, at.z).off)).toBe(true);
      expect(nearStart(at, d)).toBe(true);
    }
    expect(nearStart(dashSpot(200), 400)).toBe(false);
  });
});

describe("dash records", () => {
  const finish = trackWorld(0, 4);
  it("counts only a time that could have been run, that took that long, by someone at the line", () => {
    expect(dashCounts(100, 12.1, 12.3, finish)).toBe(true);
    expect(dashCounts(100, 5, 5, finish)).toBe(false);
    expect(dashCounts(100, 12.1, 40, finish)).toBe(false);
    expect(dashCounts(100, 12.1, 12.1, dashSpot(200))).toBe(false);
    expect(dashCounts(100, 12.1, 12.1, null)).toBe(false);
  });
  it("refuses bad messages and reads the board", () => {
    expect(parseDashOut(JSON.stringify({ t: "tdtime", dist: 300, sec: 40 }))).toBeNull();
    expect(parseDashOut(JSON.stringify({ t: "tdtime", dist: 100, sec: -1 }))).toBeNull();
    const board = [{ name: "A", sec: 12 }, null, null, null];
    expect(parseServerMsg(JSON.stringify({ t: "tdboard", board, record: 100 }))).toEqual({ t: "tdboard", board, record: 100 });
  });
  it("writes times to hundredths", () => { expect(dashTime(12.125)).toMatch(/^12\.1\d s$/); expect(dashTime(65.5)).toBe("1:05.50"); });
});
