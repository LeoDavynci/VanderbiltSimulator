import { afterEach, describe, expect, it, vi } from "vitest";
import { CONFIG } from "../../src/core/config";
import { EventBus } from "../../src/core/events";
import type { Input } from "../../src/core/input";
import { defaultSave } from "../../src/core/save";
import { DailyRace, type RaceBuilding } from "../../src/systems/dailyRace";

const house = (id: string, x: number): RaceBuilding => ({ id, name: id, x, z: 0, footprint: [[x - 5, -5], [x + 5, -5], [x + 5, 5], [x - 5, 5]] });

function setup(save = defaultSave()) {
  let now = 0, key = "";
  vi.stubGlobal("localStorage", { setItem: (_: string, v: string) => { state.saved = v; } });
  vi.spyOn(performance, "now").mockImplementation(() => now);
  const state = { onFoot: true, pos: { x: 100, z: 100 }, posted: [] as number[], guide: null as unknown, prompt: "", time: "", saved: "", records: [] as string[] };
  const events = new EventBus();
  events.on("racePrompt", ({ text }) => { state.prompt = text; });
  events.on("raceTimer", ({ time }) => { state.time = time; });
  const race = new DailyRace(events, { pressed: (k: string) => k === key } as unknown as Input, {
    buildings: () => [house("a", 0), house("b", 300)], spot: (x, z) => ({ x, z }), pos: () => state.pos,
    allowed: () => state.onFoot, online: () => true, me: () => "Me", guide: (g) => { state.guide = g; }, warp: (to) => { state.pos = { x: to.x, z: to.z }; },
    ask: () => {}, post: (_, sec) => state.posted.push(sec), record: (t) => state.records.push(t),
  }, save);
  const step = (x: number, sec = 10, press = ""): void => { now += sec * 1000; key = press; state.pos = { x, z: 0 }; race.update(); };
  race.update(); // plans the day's route
  const { from, to } = race.view!.races[0]!;
  return { state, events, race, step, save, from, to, dir: Math.sign(to.x - from.x) };
}

describe("daily race run", () => {
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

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

  it("marks a finished run done, saves it, and a reload starts with it done", () => {
    const { state, race, step, save, from, to, dir } = setup();
    expect(race.view!.races[0]!.done).toBe(false);
    step(from.x, 100); step(from.x, 1, "KeyE"); step(to.x, 40);
    expect(race.view!.races[0]!.done).toBe(true);
    expect(save.racesDone?.routes).toEqual([race.view!.races[0]!.route]);
    expect(JSON.parse(state.saved).racesDone).toEqual(save.racesDone);
    const again = setup(JSON.parse(state.saved));
    expect(again.race.view!.races[0]!.done).toBe(true);
    expect(again.race.view!.races[1]?.done ?? false).toBe(false);
    const old = setup({ ...defaultSave(), racesDone: { day: "2000-01-01", routes: [race.view!.races[0]!.route] } });
    expect(old.race.view!.races[0]!.done).toBe(false);
    void dir;
  });

  it("does not mark a cancelled run done", () => {
    const { race, step, from, dir } = setup();
    step(from.x, 100); step(from.x, 1, "KeyE"); step(from.x + 20 * dir, 10, "KeyL");
    expect(race.view!.races[0]!.done).toBe(false);
  });

  it("announces a record only for one of today's routes", () => {
    const { state, race } = setup();
    const { route } = race.view!.races[0]!;
    race.receive(route, [{ name: "Ann", sec: 41.3 }], true);
    expect(state.records).toEqual(["Ann set a new record for Speed run 1 with a time of 0:41.3"]);
    race.receive(route, [{ name: "Ann", sec: 41.3 }]);
    race.receive("x>y", [{ name: "Bob", sec: 30 }], true);
    expect(state.records).toHaveLength(1);
  });
});
