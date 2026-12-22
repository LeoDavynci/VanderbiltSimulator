import { afterEach, describe, expect, it, vi } from "vitest";
import { EventBus } from "../../src/core/events";
import type { Input } from "../../src/core/input";
import { DailyRace, type RaceBuilding } from "../../src/systems/dailyRace";

const house = (id: string, x: number): RaceBuilding => ({ id, name: id, x, z: 0, footprint: [[x - 5, -5], [x + 5, -5], [x + 5, 5], [x - 5, 5]] });

describe("daily race run", () => {
  afterEach(() => vi.restoreAllMocks());

  it("times from leaving the start to reaching the finish, and voids a ride", () => {
    let now = 0, onFoot = true, press = true;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    const posted: number[] = [], pos = { x: 0, z: 0 }, spots = [house("a", 0), house("b", 300)];
    let status = "";
    const events = new EventBus();
    events.on("modeStatus", ({ text }) => { status = text; });
    const race = new DailyRace(events, { pressed: () => press } as unknown as Input, {
      buildings: () => spots, pos: () => pos, onFoot: () => onFoot, online: () => true, ask: () => {}, post: (_, sec) => posted.push(sec),
    });
    race.update(); press = false;
    const [from, to] = /(Leave |start: )a/.test(status) ? spots as [RaceBuilding, RaceBuilding] : [spots[1]!, spots[0]!];
    const step = (x: number, sec = 10): void => { now += sec * 1000; pos.x = x; race.update(); };
    const dir = Math.sign(to.x - from.x);
    pos.x = from.x; race.update();
    step(from.x + 20 * dir); // clock starts
    onFoot = false; step(from.x + 60 * dir); // void
    onFoot = true; step(to.x, 100);
    expect(posted).toEqual([]);
    step(from.x, 100);
    step(from.x + 20 * dir);
    step(from.x + 100 * dir);
    step(to.x, 40);
    expect(posted).toEqual([50]);
  });
});
