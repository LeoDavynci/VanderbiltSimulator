import { MeshBuilder, NullEngine, Scene } from "@babylonjs/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CONFIG } from "../../src/core/config";
import { Input } from "../../src/core/input";
import { FixedStep, lerpAngle, stepCount } from "../../src/player/fixedStep";
import { Walker } from "../../src/player/walker";

afterEach(() => vi.unstubAllGlobals());

describe("stepCount", () => {
  it("turns frame time into whole steps and carries the rest", () => {
    const h = 1 / 120;
    expect(stepCount(0, 1 / 30, h, 6)).toMatchObject({ steps: 4 });
    expect(stepCount(0, 1 / 60, h, 6)).toMatchObject({ steps: 2 });
    const a = stepCount(0, 1 / 144, h, 6);
    expect(a.steps).toBe(0);
    expect(stepCount(a.acc, 1 / 144, h, 6).steps).toBe(1);
  });

  it("drops time past maxSteps instead of piling it up", () => {
    const r = stepCount(0, 0.1, 1 / 120, 6);
    expect(r.steps).toBe(6);
    expect(r.acc).toBe(0);
  });

  it("runs the same number of steps over a second at any frame rate", () => {
    for (const fps of [30, 60, 75, 144, 240]) {
      const c = new FixedStep(120, 6);
      let n = 0;
      for (let i = 0; i < fps; i++) n += c.advance(1 / fps);
      expect(n).toBe(120);
    }
  });

  it("blends angles the short way round", () => {
    expect(lerpAngle(3, -3, 0.5)).toBeCloseTo(Math.PI, 5);
    expect(lerpAngle(0, 1, 0.25)).toBeCloseTo(0.25, 9);
  });
});

/** A flat floor, a walker on it and a keyboard; run(fps, sec) steps the game at that frame rate. */
function world() {
  const keyboard = new EventTarget();
  vi.stubGlobal("window", keyboard);
  const engine = new NullEngine();
  const scene = new Scene(engine);
  const ground = MeshBuilder.CreateGround("ground", { width: 400, height: 400, subdivisions: 16 }, scene);
  ground.checkCollisions = true;
  ground.computeWorldMatrix(true);
  const walker = new Walker(scene, new Input(new EventTarget() as HTMLCanvasElement), { x: 0, y: 0.05, z: 0 });
  const key = (code: string, down: boolean) => keyboard.dispatchEvent(Object.assign(new Event(down ? "keydown" : "keyup"), { code }));
  const run = (fps: number, sec: number) => {
    for (let i = 0; i < Math.round(sec * fps); i++) { scene.incrementRenderId(); walker.update(1 / fps); }
  };
  return { walker, key, run, dispose: () => { scene.dispose(); engine.dispose(); } };
}

describe("walker at different frame rates", () => {
  const trace = (fps: number) => {
    const w = world();
    try {
      w.run(fps, 1); // settle on the floor
      w.key("KeyW", true);
      w.key("ShiftLeft", true);
      w.run(fps, 0.5);
      w.key("Space", true);
      w.run(fps, 1 / 3); // durations are whole frames at 30, 60 and 144 fps
      const air = w.walker.pose;
      w.key("Space", false);
      w.run(fps, 2 / 3);
      return { air, end: w.walker.pose };
    } finally { w.dispose(); }
  };

  it("walks, sprints and jumps to the same spot at 30, 60 and 144 fps", () => {
    const ref = trace(60);
    expect(ref.end.z).toBeGreaterThan(5); // it really moved
    expect(ref.air.y).toBeGreaterThan(0.3); // and really jumped
    for (const fps of [30, 144]) {
      const t = trace(fps);
      expect(Math.abs(t.end.z - ref.end.z)).toBeLessThan(0.01);
      expect(Math.abs(t.end.y - ref.end.y)).toBeLessThan(0.01);
      expect(Math.abs(t.air.y - ref.air.y)).toBeLessThan(0.01);
    }
  });

  it("drives a car to the same spot at 30, 60 and 144 fps", () => {
    const drive = (fps: number) => {
      const w = world();
      try {
        w.run(fps, 0.5);
        w.walker.mount(CONFIG.car);
        w.key("KeyW", true);
        w.run(fps, 2);
        w.key("KeyD", true);
        w.run(fps, 1);
        return w.walker.pose;
      } finally { w.dispose(); }
    };
    const ref = drive(60);
    expect(Math.hypot(ref.x, ref.z)).toBeGreaterThan(5);
    for (const fps of [30, 144]) {
      const t = drive(fps);
      expect(Math.hypot(t.x - ref.x, t.z - ref.z)).toBeLessThan(0.01);
      expect(Math.abs(lerpAngle(t.yaw, ref.yaw, 1) - t.yaw)).toBeLessThan(0.001); // shortest signed difference
    }
  });

  it("follows a teleport from outside at once", () => {
    const w = world();
    try {
      w.run(60, 0.5);
      w.walker.rescue(50, 0, 50);
      w.run(60, 1 / 60);
      expect(w.walker.pose.x).toBeCloseTo(50, 3);
      expect(w.walker.pose.z).toBeCloseTo(50, 3);
    } finally { w.dispose(); }
  });
});
