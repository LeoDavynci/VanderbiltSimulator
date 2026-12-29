// Squirrels in multiplayer: the build goes out with the pose, a hit flings a squirrel, and a bite makes a student hop.
import { MeshBuilder, NullEngine, Scene, StandardMaterial } from "@babylonjs/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CONFIG } from "../../src/core/config";
import { Input } from "../../src/core/input";
import { Walker } from "../../src/player/walker";

const DT = 1 / CONFIG.physics.hz;

function world() {
  vi.stubGlobal("window", new EventTarget());
  const engine = new NullEngine(), scene = new Scene(engine);
  const ground = MeshBuilder.CreateGround("ground", { width: 400, height: 400, subdivisions: 16 }, scene);
  ground.material = new StandardMaterial("surface", scene);
  ground.checkCollisions = true;
  ground.computeWorldMatrix(true);
  const walker = new Walker(scene, new Input(new EventTarget() as HTMLCanvasElement), { x: 0, y: 0.1, z: 0 });
  const run = (sec: number, each?: () => void): void => { for (let i = 0; i < Math.round(sec / DT); i++) { scene.incrementRenderId(); walker.update(DT); each?.(); } };
  run(0.5);
  return { walker, run, end: () => { scene.dispose(); engine.dispose(); } };
}

afterEach(() => vi.unstubAllGlobals());

describe("squirrels in multiplayer", () => {
  it("tells the others which squirrel we are", () => {
    const w = world();
    try {
      expect(w.walker.netState.squirrelBuild).toBeUndefined();
      w.walker.setSquirrel(5);
      expect(w.walker.netState).toMatchObject({ squirrel: true, squirrelBuild: 5, climb: false, ride: 0 });
      w.walker.setSquirrel(null);
      expect(w.walker.netState.squirrel).toBe(false);
    } finally { w.end(); }
  });

  it("flings a squirrel that gets punched, along the punch", () => {
    const w = world();
    try {
      w.walker.setSquirrel(0);
      w.run(0.5);
      const start = { ...w.walker.pose };
      expect(w.walker.hit(0, 0)).toBe(true); // a jab from the south, facing north
      let top = 0;
      w.run(1.5, () => { top = Math.max(top, w.walker.pose.y - start.y); });
      expect(top).toBeGreaterThan(0.5);
      expect(w.walker.pose.z - start.z).toBeGreaterThan(3);
      expect(w.walker.squirrel).not.toBeNull(); // still a squirrel, no knockdown
    } finally { w.end(); }
  });

  it("makes a bitten student hop without falling over", () => {
    const w = world();
    try {
      const floor = w.walker.pose.y;
      expect(w.walker.startle()).toBe(true);
      let top = 0;
      w.run(1, () => { top = Math.max(top, w.walker.pose.y - floor); });
      expect(top).toBeGreaterThan(CONFIG.squirrelActions.startleHeight * 0.6);
      expect(w.walker.down).toBe(false);
    } finally { w.end(); }
  });
});
