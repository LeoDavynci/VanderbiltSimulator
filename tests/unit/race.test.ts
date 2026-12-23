import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { RACE_STARTS } from "../../src/net/raceStarts";
import { addTime, dailyRoute, dailyRoutes, raceDay, raceWeek, raceSpots, standings, RACE_COUNT, RACE_BOARD_SIZE, RACE_MAX_M, RACE_MIN_M } from "../../src/net/race";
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

  it("gives three speed runs that share no building, the first unchanged", () => {
    const routes = dailyRoutes("2026-12-22", spots);
    expect(routes).toHaveLength(RACE_COUNT);
    expect(routes[0]).toEqual(dailyRoute("2026-12-22", spots));
    expect(new Set(routes.flat().map((s) => s.id)).size).toBe(RACE_COUNT * 2);
  });

  it("shows the top three, and your own place when you are not on it", () => {
    const board = [60, 61, 62, 70, 75].map((sec, i) => ({ name: `p${i}`, sec }));
    expect(standings(board, "p1").map((e) => e.rank)).toEqual([1, 2, 3]);
    expect(standings(board, "p4").at(-1)).toEqual({ name: "p4", sec: 75, rank: 5, behind: 13 });
    expect(standings(board, null)).toHaveLength(3);
    expect(standings([], "p0")).toEqual([]);
  });

  it("starts every run of the year at a campus hall or house", () => {
    const real = raceSpots(JSON.parse(readFileSync("public/world/buildings.json", "utf8")));
    const names = new Set(real.map((s) => s.name));
    expect([...RACE_STARTS].filter((n) => !names.has(n))).toEqual([]);
    for (let d = 0; d < 365; d++) {
      const routes = dailyRoutes(new Date(Date.UTC(2027, 0, 1 + d)).toISOString().slice(0, 10), real);
      expect(routes).toHaveLength(RACE_COUNT);
      for (const [from] of routes) expect(RACE_STARTS.has(from.name), from.name).toBe(true);
    }
  });

  it("turns over at Nashville midnight", () => {
    expect(raceDay(new Date("2026-12-22T05:59:00Z"))).toBe("2026-12-21");
    expect(raceDay(new Date("2026-12-22T06:01:00Z"))).toBe("2026-12-22");
  });

  it("keeps one best time per name, fastest first, capped", () => {
    let board = addTime([], "Ann", 60);
    board = addTime(board, "Ann", 90);
    expect(board).toEqual([{ name: "Ann", sec: 60 }]);
    for (let i = 0; i < RACE_BOARD_SIZE + 5; i++) board = addTime(board, `p${i}`, 70 + i);
    expect(board).toHaveLength(RACE_BOARD_SIZE);
    expect(board[0]).toEqual({ name: "Ann", sec: 60 });
  });

  it("rejects bad messages", () => {
    expect(parseRaceOut('{"t":"rtime","route":"w1>w2","sec":42}')).toEqual({ t: "rtime", route: "w1>w2", sec: 42 });
    expect(parseRaceOut('{"t":"rtime","route":"w1>w2","sec":1}')).toBeNull();
    expect(parseRaceOut('{"t":"rask","route":""}')).toBeNull();
    expect(parseServerMsg('{"t":"rboard","route":"w1>w2","board":[{"name":"Ann","sec":42}]}')).toMatchObject({ t: "rboard" });
    expect(parseServerMsg('{"t":"rboard","route":"w1>w2","board":[{"name":"Ann"}]}')).toBeNull();
    const rec = (flag: string): unknown => parseServerMsg(`{"t":"rboard","route":"w1>w2","board":[{"name":"Ann","sec":42}]${flag}}`);
    expect(rec(',"record":true')).toMatchObject({ record: true });
    expect(rec('')).not.toHaveProperty("record");
    expect(rec(',"record":"yes"')).not.toHaveProperty("record");
  });
});

it("a week runs from Monday to Sunday in Nashville", () => {
  expect(raceWeek(new Date("2026-12-23T18:00Z"))).toBe("2026-12-21");
  expect(raceWeek(new Date("2026-12-21T05:59Z"))).toBe("2026-12-14"); // still Sunday night there
  expect(raceWeek(new Date("2026-12-21T06:00Z"))).toBe("2026-12-21");
  expect(raceWeek(new Date("2027-01-01T18:00Z"))).toBe("2026-12-28");
});
