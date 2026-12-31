// The whole activity on a flat NullEngine field with the real Walker: halo, tee, meter, run up, kick, call and leaving.
import { MeshBuilder, NullEngine, Scene, StandardMaterial } from "@babylonjs/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CONFIG } from "../../src/core/config";
import { EventBus } from "../../src/core/events";
import { Input } from "../../src/core/input";
import { defaultSave } from "../../src/core/save";
import { inZone, kickDistance, toLocal, toWorld, yards, type KickView } from "../../src/modes/kick";
import { raceWeek } from "../../src/net/race";
import { formatPoints, scoreKick, type Kick } from "../../src/net/kickBoard";
import { Walker } from "../../src/player/walker";
import { FieldGoal } from "../../src/systems/fieldGoal";

const K = CONFIG.fieldGoal, DT = 1 / 60;

function game() {
  const keyboard = new EventTarget();
  vi.stubGlobal("window", keyboard);
  vi.stubGlobal("localStorage", { setItem: () => {} });
  const engine = new NullEngine(), scene = new Scene(engine), at = toWorld(1, { x: 0, z: -K.haloM });
  const ground = MeshBuilder.CreateGround("ground", { width: 600, height: 600, subdivisions: 24 }, scene);
  ground.position.set(at.x, 0, at.z);
  ground.material = new StandardMaterial("surface", scene);
  ground.checkCollisions = true;
  ground.computeWorldMatrix(true);
  const input = new Input(new EventTarget() as HTMLCanvasElement), walker = new Walker(scene, input, { x: at.x, y: 0.1, z: at.z });
  const events = new EventBus(), save = defaultSave(), state = { view: null as KickView | null, prompt: "", allowed: true, upright: false, told: [] as string[], posted: [] as Kick[], me: null as string | null };
  events.on("kickView", ({ view }) => { state.view = view; });
  events.on("activityPrompt", ({ text }) => { state.prompt = text; });
  events.on("fieldGoal", ({ what }) => { state.told.push(what); });
  const goal = new FieldGoal(scene, events, input, walker, { allowed: () => state.allowed, talking: () => false, upright: () => state.upright, floorAt: () => 0, me: () => state.me, post: (k) => { state.posted.push(k); }, begin: () => {} }, save);
  const key = (type: "keydown" | "keyup", code: string): void => { keyboard.dispatchEvent(Object.assign(new Event(type), { code, preventDefault: () => {} })); };
  const tap = (code: string): void => { key("keydown", code); key("keyup", code); };
  const until = (done: () => boolean, max = 15): number => { let t = 0; for (; t < max && !done(); t += DT) { scene.incrementRenderId(); walker.update(DT); goal.update(DT); } return t; };
  until(() => false, 0.5);
  const me = () => toLocal(1, walker.pose);
  return { walker, events, save, state, goal, key, tap, click: () => { input.setButton("Mouse0", true); input.setButton("Mouse0", false); }, until, me, end: () => { goal.dispose(); scene.dispose(); engine.dispose(); } };
}
/** Kick when the needle is in the zone, or well out of it. */
function kick(g: ReturnType<typeof game>, good: boolean): void {
  expect(g.until(() => !!g.state.view?.live)).toBeLessThan(4);
  g.until(() => { const v = g.state.view!; return good ? inZone(v.needle, v.zone * 0.2) : v.needle > 0.9; });
  g.tap("KeyE");
  expect(g.until(() => g.state.view!.tone !== "" && /GOOD/.test(g.state.view!.title))).toBeLessThan(10);
}

afterEach(() => vi.unstubAllGlobals());

describe("field goal activity", () => {
  it("starts on E in the halo, scores by the needle, and keeps the points and the longest", () => {
    const g = game();
    try {
      expect(g.goal.halo(1)).not.toBeNull();
      expect(g.state.prompt).toContain("Kick");
      g.tap("KeyE"); g.until(() => false, 0.1);
      expect(g.goal.halo(1)).toBeNull();
      const from = g.me();
      kick(g, true);
      expect(g.state.view!.meter).toBe(false);
      expect(["green", "perfect"]).toContain(g.state.view!.tone);
      const first = scoreKick(g.state.posted[0]!, 0);
      expect(g.state.view!.title).toContain(`+${formatPoints(first.pts)}`);
      expect(g.save.kickWeek).toEqual({ week: raceWeek(new Date()), pts: first.pts });
      expect(g.goal.board).toEqual([{ name: "You", pts: first.pts }]);
      const yd = g.save.longestKickYd!;
      expect(yd).toBe(yards(kickDistance({ x: from.x, z: from.z + K.teeAhead })));
      expect(g.state.told).toEqual(["kick", g.state.view!.tone === "perfect" ? "perfect" : "good"]);
      expect(g.walker.drive).toBeNull();
      g.tap("KeyE"); // the same kick again from where the run up ended
      kick(g, true);
      expect(g.save.kickWeek!.pts).toBe(first.pts + scoreKick(g.state.posted[1]!, first.greens).pts);
      expect(g.state.view!.text).toContain("in a row");
      expect(g.save.longestKickYd).toBe(yd);
      g.tap("KeyE");
      kick(g, false);
      expect(g.state.view).toMatchObject({ tone: "bad" });
      expect(g.state.view!.text).not.toContain("in a row");
      expect(g.state.posted).toHaveLength(3); // the room hears about misses too
      g.state.me = "Ann"; g.goal.receive([{ name: "Bo", pts: 900 }, { name: "Ann", pts: 40 }], { name: "Bo", pts: 900 });
      expect(g.goal.board).toHaveLength(2);
      const score = g.save.bestKickScore!, toasts: { title: string; body: string }[] = [];
      expect(score).toBe(g.save.kickWeek!.pts);
      g.events.on("toast", (t) => { toasts.push(t); });
      g.tap("KeyL"); g.until(() => false, 0.1);
      expect(toasts).toHaveLength(1);
      expect(toasts[0]!.body).toContain(`Final score: ${formatPoints(score)}`);
      expect(toasts[0]!.body).toContain("Top score ever: Bo, 900");
    } finally { g.end(); }
  });

  it("keeps the week's best visit when a later one is worse, and starts over in a new week", () => {
    const g = game();
    try {
      const week = raceWeek(new Date());
      g.save.kickWeek = { week, pts: 99999 };
      g.tap("KeyE"); kick(g, true);
      expect(g.goal.board).toEqual([{ name: "You", pts: 99999 }]);
      g.save.kickWeek = { week: "2020-01-06", pts: 99999 };
      expect(g.goal.board).toEqual([]);
      g.tap("KeyE"); kick(g, true);
      expect(g.save.kickWeek).toEqual({ week, pts: g.state.view!.score });
    } finally { g.end(); }
  });

  it("tees up and kicks on a click, which swings no webs until the game is over", () => {
    const g = game();
    try {
      g.tap("KeyE");
      expect(g.until(() => !!g.state.view?.live)).toBeLessThan(4);
      expect(g.walker.mouseSwingBlocked).toBe(true);
      g.click(); g.until(() => false, 0.1);
      expect(g.state.view!.live).toBe(false);
      expect(g.until(() => g.state.posted.length === 1)).toBeLessThan(10);
      g.until(() => false, 0.2); g.click();
      expect(g.until(() => !!g.state.view?.live)).toBeLessThan(4);
      g.tap("KeyL"); g.until(() => false, 0.1);
      expect(g.walker.mouseSwingBlocked).toBe(false);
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
      expect(g.state.view!.pick).toBe(true); // the Pick button works from the new spot
      g.tap("KeyE"); expect(g.until(() => !!g.state.view?.live)).toBeLessThan(4);
      expect(g.state.view!.pick).toBe(false);
    } finally { g.end(); }
  });

  it("widens the zone on an upright phone, and a kick there goes in and is posted as one", () => {
    const g = game();
    try {
      g.tap("KeyE");
      g.until(() => !!g.state.view?.live);
      const zone = g.state.view!.zone;
      g.state.upright = true; g.until(() => false, 0.05);
      expect(g.state.view!.zone).toBeCloseTo(zone * 1.2, 5);
      g.until(() => { const n = Math.abs(g.state.view!.needle); return n > zone * 1.05 && n < zone * 1.13; }, 30);
      g.tap("KeyE"); g.until(() => false, 0.05);
      g.state.upright = false; // turned while the ball is in the air
      g.until(() => g.state.posted.length === 1);
      expect(g.state.posted[0]!.upright).toBe(true);
      expect(g.state.view!.title).toContain("GOOD");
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
