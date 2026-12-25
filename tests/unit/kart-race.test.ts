// The race system through a whole race on our own, with the kart and the screen stubbed out.
import { NullEngine, Scene } from "@babylonjs/core";
import { expect, it, vi } from "vitest";
import { K1_HALL, K1_LAP_M, K1_LAPS, K1_LOBBY, k1At, k1World } from "../../shared/k1Track";
import { EventBus } from "../../src/core/events";
import { Input } from "../../src/core/input";
import { Walker } from "../../src/player/walker";
import { KartRace } from "../../src/systems/kartRace";
import type { KartView } from "../../src/ui/kartHud";

vi.mock("../../src/systems/kartView", () => ({ KartView: class { wear() {} update() {} dispose() {} } }));
vi.mock("../../src/world/kartMesh", () => ({ buildKart: () => ({ root: { position: { set() {} }, rotation: {}, setEnabled() {} }, dispose() {} }) }));
const views: (KartView | null)[] = [];
vi.mock("../../src/ui/kartHud", () => ({ KartHud: class { show(v: KartView | null) { views.push(v); } dispose() {} }, modeName: (m: string) => m, paintBoard: () => {} }));

it("solo: check in, vote, race twelve laps, back to the lobby", () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date", "performance"] });
  const keyboard = new EventTarget();
  vi.stubGlobal("window", keyboard);
  vi.stubGlobal("document", { body: { classList: { add() {}, remove() {} } } });
  const tap = (code: string) => { for (const t of ["keydown", "keyup"]) keyboard.dispatchEvent(Object.assign(new Event(t), { code, preventDefault() {} })); };
  const scene = new Scene(new NullEngine()), input = new Input(new EventTarget() as HTMLCanvasElement), events = new EventBus();
  const walker = new Walker(scene, input, { x: 0, y: 0, z: 0 });
  let inside = true, prompt = "";
  events.on("activityPrompt", (p) => { prompt = p.text; });
  const race = new KartRace(scene, events, input, walker, { online: false, id: 0, name: "Me", playerOf: () => undefined, sendKart: () => {}, onKartTop: () => {}, onKart: () => {} }, { inside: () => inside, playing: () => true });
  const step = (ms = 50) => { vi.advanceTimersByTime(ms); race.update(ms / 1000); };
  const run = (sec: number) => { for (let i = 0; i < sec * 20; i++) step(); };
  const go = (x: number, z: number) => { const w = k1World({ x, z }); walker.placeAt(w.x, K1_HALL.y, w.z, 0); };

  go(K1_LOBBY.desk.x, K1_LOBBY.desk.z);
  step(); step();
  expect(prompt).toContain("Check in");
  tap("KeyE"); step(); step();
  tap("Digit2"); step();
  expect(race.state).toMatchObject({ phase: "countdown", next: [{ vote: "grid" }] });
  run(26);
  expect(race.state!.phase).toBe("grid");
  expect(walker.kart).toBe(1);
  expect(walker.kartPower).toBe(0);
  run(6.2);
  expect(race.state!.phase).toBe("lights");
  expect(walker.kartPower).toBe(1);
  expect(views.at(-1)!.lamps).toBeGreaterThan(0);
  let guard = 0;
  while (race.state!.phase === "lights" && guard++ < 400) step();
  let s = -2.2;
  while (walker.kart !== null && guard++ < 20000) {
    s += 11 * 0.05;
    if (race.state!.racers[0] && !race.state!.racers[0].done) { const p = k1At(s); go(p.x, p.z); }
    step();
  }
  const me = race.state!.racers[0]!;
  expect(me.laps).toBe(K1_LAPS);
  expect(me.done).toBe(true);
  expect(me.best).toBeCloseTo(K1_LAP_M / 11, 0);
  expect(walker.kart).toBeNull();
  expect(walker.pose.z).toBeCloseTo(k1World(K1_LOBBY.spawn).z, 1);
  expect(race.state!.phase).toBe("results");

  // Again: retire with L, then leave the hall from a kart.
  go(K1_LOBBY.desk.x, K1_LOBBY.desk.z); step(); tap("KeyE"); step();
  run(16 + 26 + 15);
  expect(walker.kart).not.toBeNull();
  run(6);
  tap("KeyK"); step(); expect(walker.kartPower).toBe(0);
  run(3); expect(walker.kartPower).toBe(1);
  tap("KeyL"); run(3);
  expect(walker.kart).toBeNull();
  run(20);
  go(K1_LOBBY.desk.x, K1_LOBBY.desk.z); step(); tap("KeyE"); step();
  run(26);
  expect(walker.kart).not.toBeNull();
  inside = false; events.emit("indoorsChanged", { indoors: false });
  expect(walker.kart).toBeNull();
  expect(race.state).toBeNull();
  vi.useRealTimers();
});
