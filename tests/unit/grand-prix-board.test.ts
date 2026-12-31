import { describe, expect, it, vi } from "vitest";
import { CONFIG } from "../../src/core/config";
import { defaultSave } from "../../src/core/save";
import { grandPrixCourse as circuit } from "../../src/modes/grandPrixCourse";
import { circuitLap, courseAt, drivePrix, gridPosition } from "../../src/modes/grandPrixDrive";
import { grandPrixCounts, seenGrandPrix, type GrandPrixLap } from "../../src/net/grandPrix";
import { parseGrandPrixOut, parseServerMsg } from "../../src/net/protocol";
import { RACE_BOARD_SIZE, RACE_MAX_SEC } from "../../src/net/race";
import { GrandPrixBoard } from "../../src/systems/grandPrixBoard";

const grid: GrandPrixLap = { startMs: 1000, next: 0, atLine: false };
const rules = CONFIG.grandPrix.relay;

// Visit the route as a relay sees it, with only a few updates per second.
function drive(speed: number, fraction = 1) {
  let lap: GrandPrixLap | null = grid, meters = 0, next = 0;
  for (let i = 0; i < circuit.length * fraction && lap; i++) {
    const a = circuit[i]!, b = circuit[(i + 1) % circuit.length]!;
    if (meters >= next) {
      lap = seenGrandPrix(lap, a, grid.startMs + 1000 * meters / speed);
      next += speed / 3;
    }
    meters += Math.hypot(b.x - a.x, b.z - a.z);
  }
  return { lap, sec: meters / speed, now: grid.startMs + 1000 * meters / speed };
}

describe("Campus Grand Prix timing", () => {
  it("counts a complete lap at relay cadence and rejects a clock that disagrees", () => {
    const { lap, sec, now } = drive(CONFIG.grandPrix.maxSpeed);
    expect(lap?.next).toBe(rules.gates);
    expect(grandPrixCounts(lap!, sec, now)).toBe(true);
    expect(grandPrixCounts(lap!, sec, now + 1000 * (rules.slackSec + 1))).toBe(false);
  });

  it("counts a lap with a recovery even when poses come in only three times a second", () => {
    let car = gridPosition(), lap: GrandPrixLap | null = grid, ticks = 0;
    const hz = 60;
    while (lap && car.m < circuitLap.length && ticks < hz * 180) {
      if (ticks === hz * 20) car = gridPosition(car);
      const at = courseAt(car.m, car.side);
      if (ticks % (hz / 3) === 0) lap = seenGrandPrix(lap, at, grid.startMs + 1000 * ticks / hz);
      car = drivePrix(car, { throttle: true, brake: false, steer: at.turn }, 1 / hz);
      ticks++;
    }
    expect(car.m).toBe(circuitLap.length);
    expect(grandPrixCounts(lap!, ticks / hz, grid.startMs + 1000 * ticks / hz)).toBe(true);
  });

  it("requires the grid, the same car, ordered gates, a plausible speed and the line", () => {
    const halfway = circuit[Math.floor(circuit.length / 2)]!;
    expect(seenGrandPrix(grid, halfway, grid.startMs)).toBeNull();
    const { lap, now, sec } = drive(CONFIG.grandPrix.maxSpeed, 0.5);
    expect(seenGrandPrix(lap!, null, now)).toBeNull();
    const shortcut = seenGrandPrix(lap!, circuit[0]!, now + 1000 * sec);
    expect(grandPrixCounts(shortcut!, sec * 2, now + 1000 * sec)).toBe(false);
    expect(drive(rules.maxAvgMps * 2).lap).toBeNull();
    const full = drive(CONFIG.grandPrix.maxSpeed);
    const away = seenGrandPrix(full.lap!, halfway, full.now);
    expect(grandPrixCounts(away!, full.sec, full.now)).toBe(false);
  });

  it("only parses valid times and board rows", () => {
    for (const t of ["gpask", "gpstart", "gpcancel"]) expect(parseGrandPrixOut(JSON.stringify({ t }))).toEqual({ t });
    const time = { t: "gptime", sec: 80.03 };
    expect(parseGrandPrixOut(JSON.stringify(time))).toEqual(time);
    for (const sec of [0, -1, "75", null, RACE_MAX_SEC + 1]) {
      expect(parseGrandPrixOut(JSON.stringify({ t: "gptime", sec }))).toBeNull();
      expect(parseServerMsg(JSON.stringify({ t: "gpboard", board: [{ name: "Ace", sec }] }))).toBeNull();
    }
    const row = { name: "Ace", sec: 78 };
    const msg = (board: unknown) => parseServerMsg(JSON.stringify({ t: "gpboard", board }));
    expect(msg([{ ...row, name: "<Ace>" }])).toEqual({ t: "gpboard", board: [row] });
    expect(msg([null])).toBeNull();
    expect(msg(Array(RACE_BOARD_SIZE + 1).fill(row))).toBeNull();
  });
});

describe("Grand Prix leaderboard", () => {
  const room = () => ({ online: true, name: "Ace", onGrandPrixBoard: vi.fn(), grandPrix: vi.fn() });

  it("posts once per completed lap, never on cancellation, and falls back to personal times after disconnect", () => {
    const net = room(), store = vi.fn(), board = new GrandPrixBoard(net, defaultSave(), store);
    board.refresh();
    expect(net.grandPrix).toHaveBeenCalledWith({ t: "gpask" });
    board.start();
    board.cancel();
    board.finish(60);
    expect(store).not.toHaveBeenCalled();
    expect(net.grandPrix).toHaveBeenLastCalledWith({ t: "gpcancel" });
    board.start();
    board.finish(81);
    board.finish(70);
    expect(store).toHaveBeenCalledTimes(1);
    expect(net.grandPrix).toHaveBeenLastCalledWith({ t: "gptime", sec: 81 });
    expect(board.online).toBe(false);
    const shared = [{ name: "Moe", sec: 72 }, { name: "Ace", sec: 81 }];
    net.onGrandPrixBoard(shared);
    expect(board.online).toBe(true);
    expect(board.board).toEqual(shared);
    expect(board.me).toBe("Ace");
    expect(board.best).toBe(81);
    net.onGrandPrixBoard(null);
    expect(board.board).toEqual([{ name: "You", sec: 81 }]);
  });

  it("keeps the fastest laps on this device across visits and ignores damaged data", () => {
    const net = { ...room(), online: false }, save = defaultSave();
    save.grandPrixLaps = [83, -2, NaN, 80];
    const board = new GrandPrixBoard(net, save, () => {});
    expect(board.best).toBe(80);
    expect(board.board).toHaveLength(2);
    for (let i = 0; i < RACE_BOARD_SIZE; i++) { board.start(); board.finish(79 + i); }
    const next = new GrandPrixBoard(net, save);
    expect(next.board).toHaveLength(RACE_BOARD_SIZE);
    expect(next.best).toBe(79);
    expect(next.board).toEqual(board.board);
  });
});
