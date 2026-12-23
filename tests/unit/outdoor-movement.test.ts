import { MeshBuilder, NullEngine, Scene, StandardMaterial } from "@babylonjs/core";
import { afterEach, expect, it, vi } from "vitest";
import { CONFIG } from "../../src/core/config";
import { Input } from "../../src/core/input";
import { Walker } from "../../src/player/walker";
import { Colliders, type Circle } from "../../src/props/colliders";
import { Crowd } from "../../src/systems/crowd";

afterEach(() => vi.unstubAllGlobals());

it.each([60, 144])("accelerates off a patio and lands at %i fps", (fps) => {
  const keyboard = new EventTarget();
  vi.stubGlobal("window", keyboard);
  const engine = new NullEngine();
  const scene = new Scene(engine);
  try {
    const patio = MeshBuilder.CreateBox("patio", { width: 4, height: 2, depth: 2 }, scene);
    const ground = MeshBuilder.CreateGround("ground", { width: 20, height: 20 }, scene);
    patio.material = ground.material = new StandardMaterial("surface", scene);
    patio.checkCollisions = ground.checkCollisions = true;
    ground.position.y = -1;
    ground.computeWorldMatrix(true);
    patio.computeWorldMatrix(true);
    const input = new Input(new EventTarget() as HTMLCanvasElement);
    const walker = new Walker(scene, input, { x: 0, y: 1.1, z: 0 });
    const dt = 1 / fps;
    const update = () => {
      scene.incrementRenderId();
      walker.update(dt);
    };
    for (let i = 0; i < fps; i++) update();
    expect(walker.pose.y).toBeCloseTo(1, 1);
    keyboard.dispatchEvent(Object.assign(new Event("keydown"), { code: "KeyW" }));
    for (let i = 0; i < 2 * fps && walker.pose.z <= 1 + CONFIG.student.radius; i++) update();
    expect(walker.pose.z).toBeGreaterThan(1 + CONFIG.student.radius);
    const y = walker.pose.y;
    for (let i = 0; i < Math.round(fps / 4); i++) update();
    expect(y - walker.pose.y).toBeGreaterThan(0.5);
    for (let i = 0; i < fps; i++) update();
    expect(walker.pose.y).toBeCloseTo(-1, 1);
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

it("roams without path data and keeps moving NPCs out of blocked terrain", () => {
  const engine = new NullEngine();
  const scene = new Scene(engine);
  try {
    const colliders = new Colliders();
    const prop = { x: -40, z: 0, r: 5, y0: 0, h: 2 };
    colliders.add(prop);
    const crowd = new Crowd(scene, () => 0, () => ({ x: 0, z: 0 }), colliders,
      (x, z) => Math.hypot(x, z) < 85, (x) => x >= 0);
    const positions = () => {
      const result: Circle[] = [];
      crowd.colliderSource((c) => result.push({ ...c })); // the crowd moves its circles
      return result;
    };
    for (let i = 0; i < 3; i++) crowd.update(0.1); // a slot that misses every spawn attempt retries next frame
    const start = positions();
    expect(start).toHaveLength(CONFIG.crowd.count);
    for (let i = 0; i < 300; i++) {
      crowd.update(0.1);
      for (const c of positions()) {
        expect(c.x + c.r).toBeLessThan(0);
        expect(Math.hypot(c.x, c.z)).toBeLessThan(85);
        expect(Math.hypot(c.x - prop.x, c.z - prop.z)).toBeGreaterThanOrEqual(c.r + prop.r);
      }
    }
    expect(positions().filter((c, i) => Math.hypot(c.x - start[i]!.x, c.z - start[i]!.z) > 5).length)
      .toBeGreaterThan(CONFIG.crowd.count / 2);
  } finally {
    scene.dispose();
    engine.dispose();
  }
}, 30_000); // the crowd is 280 people, which takes a while to step on a busy machine

it("cannot be knocked down or pushed by people and cars while shielded", () => {
  vi.stubGlobal("window", new EventTarget());
  const engine = new NullEngine();
  const scene = new Scene(engine);
  try {
    const walker = new Walker(scene, new Input(new EventTarget() as HTMLCanvasElement), { x: 0, y: 1, z: 0 });
    const colliders = new Colliders();
    colliders.addDynamic((visit) => visit({ x: 0.1, z: 0, r: 0.5, y0: 0, h: 2 }));
    walker.colliders = colliders;
    walker.shielded = () => true;
    expect(walker.hit(0, 0)).toBe(false);
    expect(walker.startle()).toBe(false);
    const step = () => { for (let i = 0; i < 6; i++) { scene.incrementRenderId(); walker.update(1 / 60); } };
    step();
    expect(walker.pose.x).toBeCloseTo(0, 3);
    walker.shielded = () => false;
    step();
    expect(walker.pose.x).toBeLessThan(-0.1);
    expect(walker.hit(0, 0)).toBe(true);
  } finally {
    scene.dispose();
    engine.dispose();
  }
});
