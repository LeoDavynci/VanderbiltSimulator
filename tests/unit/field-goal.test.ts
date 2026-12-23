// The whole activity on a flat NullEngine field with the real Walker: halo, tee, meter, run up, kick, call and leaving.
import { MeshBuilder, NullEngine, Scene, StandardMaterial } from "@babylonjs/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CONFIG } from "../../src/core/config";
import { EventBus } from "../../src/core/events";
import { Input } from "../../src/core/input";
import { defaultSave } from "../../src/core/save";
import { inZone, kickDistance, toLocal, toWorld, yards, type KickView } from "../../src/modes/kick";
import { Walker } from "../../src/player/walker";
import { FieldGoal } from "../../src/systems/fieldGoal";

const K = CONFIG.fieldGoal, DT = 1 / 60;

function game() {
  const keyboard = new EventTarget();
  vi.stubGlobal("window", keyboard);
  vi.stubGlobal("localStorage", { setItem: () => {} });
  const engine = new NullEngine(), scene = new Scene(engine), at = toWorld(1, { x: 0, z: -K.haloM });
  const ground = MeshBuilder.CreateGround("ground", { width: 600, height: 600 }, scene);
  ground.position.set(at.x, 0, at.z);
  ground.material = new StandardMaterial("surface", scene);
  ground.checkCollisions = true;
  ground.computeWorldMatrix(true);
  const input = new Input(new EventTarget() as HTMLCanvasElement), walker = new Walker(scene, input, { x: at.x, y: 0.1, z: at.z });
  const events = new EventBus(), save = defaultSave(), state = { view: null as KickView | null, prompt: "", allowed: true, told: [] as string[] };
  events.on("kickView", ({ view }) => { state.view = view; });
  events.on("activityPrompt", ({ text }) => { state.prompt = text; });
  events.on("fieldGoal", ({ what }) => { state.told.push(what); });
  const goal = new FieldGoal(scene, events, input, walker, { allowed: () => state.allowed, talking: () => false, floorAt: () => 0 }, save);
  const key = (type: "keydown" | "keyup", code: string): void => { keyboard.dispatchEvent(Object.assign(new Event(type), { code, preventDefault: () => {} })); };
  const tap = (code: string): void => { key("keydown", code); key("keyup", code); };
  const until = (done: () => boolean, max = 15): number => { let t = 0; for (; t < max && !done(); t += DT) { scene.incrementRenderId(); walker.update(DT); goal.update(DT); } return t; };
  until(() => false, 0.5);
  const me = () => toLocal(1, walker.pose);
  return { walker, events, save, state, goal, key, tap, until, me, end: () => { goal.dispose(); scene.dispose(); engine.dispose(); } };
}
/** Kick when the needle is in the zone, or well out of it. */
function kick(g: ReturnType<typeof game>, good: boolean): void {
  expect(g.until(() => !!g.state.view?.live)).toBeLessThan(4);
  g.until(() => { const v = g.state.view!; return good ? inZone(v.needle, v.zone * 0.6) : v.needle > 0.9; });
  g.tap("KeyE");
  expect(g.until(() => g.state.view!.tone !== "" && /GOOD/.test(g.state.view!.title))).toBeLessThan(10);
}

afterEach(() => vi.unstubAllGlobals());

describe("field goal activity", () => {
  it("starts on E in the halo, scores by the needle, and keeps the streak and the longest", () => {
    const g = game();
    try {
      expect(g.goal.halo(1)).not.toBeNull();
      expect(g.state.prompt).toContain("Kick");
      g.tap("KeyE"); g.until(() => false, 0.1);
      expect(g.goal.halo(1)).toBeNull();
      const from = g.me();
      kick(g, true);
      expect(g.state.view).toMatchObject({ tone: "good", meter: false });
      expect(g.state.view!.text).toContain("Streak 1");
      const yd = g.save.longestKickYd!;
      expect(yd).toBe(yards(kickDistance({ x: from.x, z: from.z + K.teeAhead })));
      expect(g.state.told).toEqual(["kick", "good"]);
      expect(g.walker.drive).toBeNull();
      g.tap("KeyE"); // the same kick again from where the run up ended
      kick(g, true);
      expect(g.state.view!.text).toContain("Streak 2");
      expect(g.save.longestKickYd).toBe(yd);
      g.tap("KeyE");
      kick(g, false);
      expect(g.state.view).toMatchObject({ tone: "bad" });
      expect(g.state.view!.text).toContain("Streak 0");
    } finally { g.end(); }
  });

  it("lets the player walk back for a longer kick, and walking off the tee cancels it", () => {
    const g = game();
    try {
      g.tap("KeyE");
      g.until(() => !!g.state.view?.live);
      const zone = g.state.view!.zone, near = g.me();
      g.key("keydown", "KeyS"); g.until(() => false, 5); g.key("keyup", "KeyS"); g.until(() => false, 0.3);
      const far = g.me();
      expect(Math.hypot(far.x - near.x, far.z - near.z)).toBeGreaterThan(5);
      expect(g.state.view!.live).toBe(false);
      if (kickDistance(far) > kickDistance(near)) expect(g.state.view!.zone).toBeLessThan(zone);
    } finally { g.end(); }
  });

  it("ends on L, on another game and when the player gets on something, and gives the legs back", () => {
    const g = game();
    try {
      const enders = [() => g.tap("KeyL"), () => g.events.emit("modeStarted", { kind: "race" }), () => { g.state.allowed = false; }];
      for (const end of enders) {
        g.tap("KeyE"); g.until(() => false, 0.2);
        expect(g.state.view).not.toBeNull();
        expect(g.walker.drive).not.toBeNull();
        end(); g.until(() => false, 0.1);
        expect(g.state.view).toBeNull();
        expect(g.walker.drive).toBeNull();
        expect(g.walker.gaze).toBeNull();
      }
    } finally { g.end(); }
  });
});
