import { Mesh, NullEngine, Scene } from "@babylonjs/core";
import { expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { AmbientLife } from "../../src/systems/ambientLife";

it("keeps rabbits scarce and alternates daytime falcons and nighttime owls", () => {
  const engine = new NullEngine();
  const scene = new Scene(engine);
  let hour = 12;
  const life = new AmbientLife(scene, [], () => 0, () => ({ x: 0, z: 0 }), () => hour);
  try {
    const a = CONFIG.ambient;
    const advance = (seconds: number) => {
      for (let i = 0; i < seconds * 10; i++) life.update(0.1);
    };
    advance(a.huntFirst + 1);
    expect((scene.getMeshByName("rabbit") as Mesh).thinInstanceCount).toBe(a.rabbitCount);
    expect(a.rabbitCount).toBeLessThan(a.squirrelCount);
    expect(scene.getMeshByName("falcon")?.isVisible).toBe(true);
    expect(scene.getMeshByName("owl")?.isVisible).toBe(false);
    hour = 0;
    advance(a.huntDuration);
    expect(scene.getMeshByName("falcon")?.isVisible).toBe(false);
    advance(a.huntInterval - a.huntDuration);
    expect(scene.getMeshByName("owl")?.isVisible).toBe(true);
    expect(scene.getMeshByName("falcon")?.isVisible).toBe(false);
  } finally {
    life.dispose();
    engine.dispose();
  }
});

it("draws every ambient squirrel in one mesh per build and moves their limbs and bodies", () => {
  const engine = new NullEngine(), scene = new Scene(engine), a = CONFIG.ambient;
  const life = new AmbientLife(scene, [], () => 2, () => ({ x: 0, z: 0 }), () => 12);
  try {
    for (let i = 0; i < 200; i++) life.update(0.05);
    const hosts = scene.meshes.filter((m) => m.name.startsWith("ambientSquirrel")) as Mesh[];
    expect(hosts.length).toBe(a.squirrelBuilds.length);
    expect(hosts.reduce((n, m) => n + m.thinInstanceCount, 0)).toBe(a.squirrelCount);
    const spots = hosts.flatMap((m) => m.thinInstanceGetWorldMatrices().map((w) => w.getTranslation())).filter((p) => p.y > -100);
    expect(spots.length).toBeGreaterThan(0);
    for (const p of spots) expect(p.y).toBeCloseTo(2); // hops are in the pose, the body stands on the ground
  } finally {
    life.dispose();
    engine.dispose();
  }
});

it("hides animals on Broadway, keeps leaves, and restores wildlife on the return trip", () => {
  const engine = new NullEngine(), scene = new Scene(engine);
  const p = { x: 0, z: 0 };
  const life = new AmbientLife(scene, [], () => 0, () => p, () => 12);
  try {
    const animals = scene.meshes.filter(m => m.name.startsWith("ambientSquirrel") || ["ambientBird", "owl", "falcon", "rabbit"].includes(m.name));
    expect(animals.length).toBe(CONFIG.ambient.squirrelBuilds.length + 4);
    for (const x of [2300, 0, 2300, 0]) {
      p.x = x;
      life.update(0.1);
      for (const m of animals) expect(m.isEnabled(), m.name).toBe(x === 0);
      expect(scene.getMeshByName("ambientLeaf")?.isEnabled()).toBe(true);
      if (x) expect(life.feedable({ ...p, y: 0 })).toBe(-1);
    }
  } finally { life.dispose(); engine.dispose(); }
});
