import { afterEach, describe, expect, it, vi } from "vitest";
import { CONFIG } from "../../src/core/config";
import { EventBus } from "../../src/core/events";
import type { Input } from "../../src/core/input";
import { DailyRace, type RaceBuilding } from "../../src/systems/dailyRace";

const house = (id: string, x: number): RaceBuilding => ({ id, name: id, x, z: 0, footprint: [[x - 5, -5], [x + 5, -5], [x + 5, 5], [x - 5, 5]] });

function setup() {
  let now = 0, key = "";
  vi.spyOn(performance, "now").mockImplementation(() => now);
  const state = { onFoot: true, pos: { x: 100, z: 100 }, posted: [] as number[], guide: null as unknown, prompt: "", time: "" };
  const events = new EventBus();
  events.on("racePrompt", ({ text }) => { state.prompt = text; });
  events.on("raceTimer", ({ time }) => { state.time = time; });
  const race = new DailyRace(events, { pressed: (k: string) => k === key } as unknown as Input, {
    buildings: () => [house("a", 0), house("b", 300)], spot: (x, z) => ({ x, z }), pos: () => state.pos,
    allowed: () => state.onFoot, online: () => true, me: () => "Me", guide: (g) => { state.guide = g; }, warp: (to) => { state.pos = { x: to.x, z: to.z }; },
    ask: () => {}, post: (_, sec) => state.posted.push(sec),
  });
  const step = (x: number, sec = 10, press = ""): void => { now += sec * 1000; key = press; state.pos = { x, z: 0 }; race.update(); };
  race.update(); // plans the day's route
  const { from, to } = race.view!.races[0]!;
  return { state, events, race, step, from, to, dir: Math.sign(to.x - from.x) };
}

describe("daily race run", () => {
  afterEach(() => vi.restoreAllMocks());

  it("puts both rings outside their buildings and starts on E only inside the ring", () => {
    const { state, race, step, from, to, dir } = setup();
    expect(Math.abs(to.x - from.x)).toBeLessThan(300 - 2 * (5 + CONFIG.race.ringM));
    step(from.x + 30 * dir, 10, "KeyE");
    expect(race.running).toBe(false);
    step(from.x);
    expect(state.prompt).toContain(to.name);
    step(from.x, 1, "KeyE");
    expect(race.running).toBe(true);
    expect(state.guide).toMatchObject({ x: to.x });
    step(from.x + 100 * dir, 40);
    step(to.x, 40);
    expect(state.posted).toEqual([80]);
    expect(state.guide).toBeNull();
    expect(state.time).toBe("");
  });

  it("voids a ride, cancels on L and on leaving for the title, and K goes back to the start", () => {
    const { state, events, race, step, from, dir } = setup();
    const start = (): void => { step(from.x, 100); step(from.x, 1, "KeyE"); expect(race.running).toBe(true); };
    start();
    state.onFoot = false; step(from.x + 20 * dir);
    expect(race.running).toBe(false);
    state.onFoot = true;
    start(); step(from.x + 20 * dir, 10, "KeyL");
    expect(race.running).toBe(false);
    start(); events.emit("screenChanged", { screen: "title" });
    expect(race.running).toBe(false);
    start(); step(from.x + 50 * dir, 20, "KeyK");
    expect(race.running).toBe(false);
    expect(state.pos.x).toBe(from.x);
    expect(state.posted).toEqual([]);
  });
});
