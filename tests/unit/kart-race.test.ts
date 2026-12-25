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
const barks: string[] = [];
vi.mock("../../src/npc/barks", () => ({
  Barks: class {
    onShown: (text: string, head: { x: number; y: number; z: number }, npc: number) => void = () => {};
    sayText(_npc: number, text: string) { barks.push(text); this.onShown(text, { x: 0, y: 0, z: 0 }, 0); return true; }
    update() {}
    dispose() {}
  },
}));
const views: (KartView | null)[] = [];
let lastTop: { name: string; sec: number }[] = [];
const parties: Array<{ title: string; subtitle: string; tone: "personal" | "record" }> = [];
vi.mock("../../src/ui/kartHud", () => ({
  KartHud: class {
    show(v: KartView | null) { views.push(v); }
    celebrate(title: string, subtitle: string, tone: "personal" | "record") { parties.push({ title, subtitle, tone }); }
    dispose() {}
  },
  modeName: (m: string) => m,
  paintBoard: () => {},
  paintRecords: (_g: CanvasRenderingContext2D, top: { name: string; sec: number }[]) => { lastTop = top; },
}));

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

  barks.length = 0;
  go(K1_LOBBY.desk.x, K1_LOBBY.desk.z);
  step(); step();
  expect(prompt).toContain("Check in");
  expect(barks.length).toBeGreaterThanOrEqual(1);
  expect(barks[0]).toContain("Welcome to K1 Speed");
  tap("KeyE"); step(); step();
  tap("Digit2"); step();
  expect(race.state).toMatchObject({ phase: "countdown", next: [{ vote: "grid" }] });
  run(26);
  expect(race.state!.phase).toBe("grid");
  expect(walker.kart).toBe(1);
  expect(walker.kartPower).toBe(0);
  parties.length = 0;
  keyboard.dispatchEvent(Object.assign(new Event("keydown"), { code: "KeyW", preventDefault() {} }));
  run(6.2);
  expect(race.state!.phase).toBe("lights");
  expect(walker.kartPower).toBe(0);
  expect(views.at(-1)!.lamps).toBeGreaterThan(0);
  let guard = 0;
  while (race.state!.phase === "lights" && guard++ < 400) { step(); if (race.state!.phase === "lights") expect(walker.kartPower).toBe(0); }
  keyboard.dispatchEvent(Object.assign(new Event("keyup"), { code: "KeyW", preventDefault() {} }));
  expect(race.state!.phase).toBe("race");
  expect(walker.kartPower).toBe(1);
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
  expect(parties.some((p) => p.tone === "record" && p.title === "NEW ALL-TIME RECORD!")).toBe(true);
  expect(walker.kart).toBeNull();
  expect(walker.pose.z).toBeCloseTo(k1World(K1_LOBBY.spawn).z, 1);
  expect(race.state!.phase).toBe("results");

  // Again: leave during the grid, then drive one lap and leave with L: the lap is still saved.
  go(K1_LOBBY.desk.x, K1_LOBBY.desk.z); step(); tap("KeyE"); step();
  run(16 + 26);
  expect(race.state!.phase).toBe("grid");
  expect(walker.kart).not.toBeNull();
  tap("KeyL"); step();
  expect(walker.kart).toBeNull();
  expect(race.state!.phase).toBe("results");

  lastTop = [];
  run(20);
  go(K1_LOBBY.desk.x, K1_LOBBY.desk.z); step(); tap("KeyE"); step();
  run(26 + 6.2);
  let g2 = 0;
  while (race.state!.phase === "lights" && g2++ < 400) step();
  let s2 = -2.2;
  while (race.state!.racers[0]?.laps === 0 && g2++ < 4000) {
    s2 += 12 * 0.05;
    const p = k1At(s2); go(p.x, p.z);
    step();
  }
  expect(race.state!.racers[0]!.laps).toBe(1);
  tap("KeyL"); run(3);
  expect(walker.kart).toBeNull();
  race.paintTop({} as CanvasRenderingContext2D);
  expect(lastTop).toHaveLength(1);
  expect(lastTop[0]!.name).toBe("Me");
  expect(lastTop[0]!.sec).toBeCloseTo(K1_LAP_M / 12, 0);

  // Again: retire with L, then leave the hall from a kart.
  run(20);
  go(K1_LOBBY.desk.x, K1_LOBBY.desk.z); step(); tap("KeyE"); step();
  run(26 + 15);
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

it("online: celebrates a personal best and upgrades to all-time record", () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date", "performance"] });
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("document", { body: { classList: { add() {}, remove() {} } } });
  const scene = new Scene(new NullEngine()), input = new Input(new EventTarget() as HTMLCanvasElement), events = new EventBus();
  const walker = new Walker(scene, input, { x: 0, y: 0, z: 0 });
  const net = {
    online: true, id: 7, name: "Me", playerOf: () => undefined, sendKart: () => {},
    onKart: (_s: import("../../src/net/kart").KartState | null) => {},
    onKartTop: (_b: readonly { name: string; sec: number }[], _r: boolean) => {},
  };
  const race = new KartRace(scene, events, input, walker, net, { inside: () => true, playing: () => true });
  parties.length = 0;
  const base = { slot: 0, laps: 1, last: 28, total: 28, penalty: 0, done: false, out: false, id: 7, name: "Me" };
  net.onKartTop([{ name: "Fast", sec: 25 }], false);
  net.onKart({ phase: "grid", mode: "grid", left: 6, next: [], racers: [{ ...base, laps: 0, last: null, best: null, total: 0 }] });
  race.update(0.05);
  net.onKart({ phase: "race", mode: "grid", left: null, next: [], racers: [{ ...base, best: 28 }] });
  race.update(0.05);
  expect(parties.at(-1)).toMatchObject({ title: "NEW PERSONAL BEST!", tone: "personal" });
  net.onKart({ phase: "race", mode: "grid", left: null, next: [], racers: [{ ...base, laps: 2, last: 29, best: 28 }] });
  race.update(0.05);
  expect(parties).toHaveLength(1);
  net.onKartTop([{ name: "Me", sec: 24.5 }], true);
  expect(parties.at(-1)).toMatchObject({ title: "NEW ALL-TIME RECORD!", tone: "record" });
  race.dispose();
  vi.useRealTimers();
});
