import { describe, expect, it } from "vitest";
import { addTime, dailyRoute, raceDay, RACE_BOARD_SIZE, RACE_MAX_M, RACE_MIN_M } from "../../src/net/race";
import { parseRaceOut, parseServerMsg } from "../../src/net/protocol";

const spots = Array.from({ length: 30 }, (_, i) => ({ id: `b${i}`, x: i * 70, z: 0 }));

describe("daily race", () => {
  it("picks the same pair for a day in any order, a sensible distance apart, and varies by day", () => {
    const seen = new Set<string>();
    for (let d = 1; d <= 20; d++) {
      const day = `2026-12-${d}`;
      const [a, b] = dailyRoute(day, spots)!;
      expect(dailyRoute(day, [...spots].reverse())).toEqual([a, b]);
      const dist = Math.hypot(a.x - b.x, a.z - b.z);
      expect(dist).toBeGreaterThanOrEqual(RACE_MIN_M);
      expect(dist).toBeLessThanOrEqual(RACE_MAX_M);
      seen.add(`${a.id}>${b.id}`);
    }
    expect(seen.size).toBeGreaterThan(5);
    expect(dailyRoute("x", spots.slice(0, 2))).toBeNull();
  });

  it("turns over at Nashville midnight", () => {
    expect(raceDay(new Date("2026-12-22T05:59:00Z"))).toBe("2026-12-21");
    expect(raceDay(new Date("2026-12-22T06:01:00Z"))).toBe("2026-12-22");
  });

  it("keeps one best time per name, fastest first, capped", () => {
    let board = addTime([], "Ann", 60);
    board = addTime(board, "Ann", 90);
    expect(board).toEqual([{ name: "Ann", sec: 60 }]);
    for (let i = 0; i < 10; i++) board = addTime(board, `p${i}`, 70 + i);
    expect(board).toHaveLength(RACE_BOARD_SIZE);
    expect(board[0]).toEqual({ name: "Ann", sec: 60 });
  });

  it("rejects bad messages", () => {
    expect(parseRaceOut('{"t":"rtime","route":"w1>w2","sec":42}')).toEqual({ t: "rtime", route: "w1>w2", sec: 42 });
    expect(parseRaceOut('{"t":"rtime","route":"w1>w2","sec":1}')).toBeNull();
    expect(parseRaceOut('{"t":"rask","route":""}')).toBeNull();
    expect(parseServerMsg('{"t":"rboard","route":"w1>w2","board":[{"name":"Ann","sec":42}]}')).toMatchObject({ t: "rboard" });
    expect(parseServerMsg('{"t":"rboard","route":"w1>w2","board":[{"name":"Ann"}]}')).toBeNull();
  });
});
