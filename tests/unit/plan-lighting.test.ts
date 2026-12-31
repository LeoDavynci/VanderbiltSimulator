import { NullEngine, Scene } from "@babylonjs/core";
import { afterEach, expect, it, vi } from "vitest";
import type { InteriorPlan } from "../../shared/interiorPlan";
import { CONFIG } from "../../src/core/config";
import { EventBus } from "../../src/core/events";
import { Input } from "../../src/core/input";
import { Walker } from "../../src/player/walker";
import { BuildingAccess } from "../../src/systems/buildingAccess";
import { TEST_PLAN } from "../fixtures/testInterior";

const max = CONFIG.planInterior.surfaceLamps;

afterEach(() => vi.unstubAllGlobals());

/** What lights each floor's walls, by mesh name, with `lamps` lamps on the ground floor. */
function lit(lamps: number, supported: boolean): Record<string, string[]> {
  vi.stubGlobal("window", new EventTarget());
  const engine = new NullEngine(), scene = new Scene(engine);
  Object.assign(engine.getCaps(), { texelFetch: supported, colorBufferFloat: supported, blendFloat: supported });
  Object.defineProperty(engine, "version", { value: 2 });
  const plan: InteriorPlan = { ...TEST_PLAN, arena: undefined, floors: TEST_PLAN.floors.map((f) => (f.y ? f : { ...f, lights: Array.from({ length: lamps }, (_, i) => [20 + i * 10, 80] as const) })) };
  const access = new BuildingAccess(scene, new Input(new EventTarget() as HTMLCanvasElement), new Walker(scene, new Input(new EventTarget() as HTMLCanvasElement), { x: 0, y: 0, z: 0 }), new EventBus(), () => true);
  try {
    access.visit(plan.buildingId, plan);
    const out = Object.fromEntries(scene.meshes.filter((m) => /Interior\w*Solid$/.test(m.name) && m.getTotalVertices()).map((m) => [m.name, m.lightSources.map((l) => l.getClassName())]));
    access.leave();
    expect(scene.lights).toHaveLength(0);
    return out;
  } finally {
    access.dispose();
    scene.dispose();
    engine.dispose();
  }
}

it("lights a floor with many lamps with all of them at once, and keeps single lamps elsewhere", () => {
  const few = lit(max, true), many = lit(max + 1, true), old = lit(max + 1, false);
  const ground = Object.keys(few).find((name) => few[name]!.length === max)!;
  expect(few[ground]!.every((kind) => kind === "PointLight")).toBe(true);
  expect(many[ground]).toEqual(["ClusteredLightContainer"]);
  expect(old[ground]).toHaveLength(max + 1); // no float blending: single lamps as before
  for (const name of Object.keys(few)) if (name !== ground) expect(many[name]).toEqual(few[name]);
});
