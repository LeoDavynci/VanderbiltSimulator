import { NullEngine, Scene } from "@babylonjs/core";
import { afterEach, expect, it, vi } from "vitest";
import { CONFIG } from "../../src/core/config";
import { EventBus, type GameEvents } from "../../src/core/events";
import { Input } from "../../src/core/input";
import { Walker } from "../../src/player/walker";
import { BuildingAccess } from "../../src/systems/buildingAccess";
import { TEST_PLAN } from "../fixtures/testInterior";

const dt = 1 / CONFIG.physics.hz;

afterEach(() => vi.unstubAllGlobals());

it.each([
  { building: CONFIG.kirklandInterior.buildingId, plan: undefined, floors: ["1", "2", "3", "4"] },
  { building: TEST_PLAN.buildingId, plan: TEST_PLAN, floors: ["B", "1", "2"] },
])("boards, rides through every floor, and walks out in $building", ({ building, plan, floors }) => {
  const keyboard = new EventTarget();
  vi.stubGlobal("window", keyboard);
  // The test house prints a sign, and the null engine has nothing to draw it on.
  vi.stubGlobal("OffscreenCanvas", class { getContext() { return new Proxy({}, { get: () => () => undefined, set: () => true }); } });
  const key = (type: "keydown" | "keyup", code: string) =>
    keyboard.dispatchEvent(Object.assign(new Event(type), { code, preventDefault() {} }));
  const tap = (code: string) => { key("keydown", code); key("keyup", code); };
  const engine = new NullEngine(), scene = new Scene(engine);
  const input = new Input(new EventTarget() as HTMLCanvasElement), events = new EventBus();
  const walker = new Walker(scene, input, { x: 0, y: 0, z: 0 });
  const access = new BuildingAccess(scene, input, walker, events, () => true);
  const panel: GameEvents["elevatorMenu"][] = [];
  events.on("elevatorMenu", (value) => panel.push(value));
  const run = (sec: number) => {
    for (let i = 0; i < Math.ceil(sec / dt); i++) {
      scene.incrementRenderId();
      walker.update(dt);
      access.update(dt);
    }
  };

  try {
    const room = access.visit(building, plan)!;
    const from = room.elevators.find((e) => e.floor === floors[0])!;
    const to = room.elevators.find((e) => e.car === from.car && e.floor === floors.at(-1))!;
    const depth = (stop: typeof from) => (stop.cabin.x - walker.pose.x) * stop.nx + (stop.cabin.z - walker.pose.z) * stop.nz;
    const start = from.arrive;
    walker.placeAt(start.x, start.y, start.z, start.yaw + Math.PI);

    key("keydown", "KeyW"); run(0.6); key("keyup", "KeyW");
    expect(depth(from)).toBeLessThan(0);
    tap("KeyE"); run(CONFIG.elevator.slideSec + 0.1);
    expect(panel).toEqual([]);
    key("keydown", "KeyW"); run(0.7); key("keyup", "KeyW");
    expect(depth(from)).toBeGreaterThan(CONFIG.student.radius);
    expect(panel.at(-1)).toEqual({ floors, current: from.floor, destination: undefined });

    events.emit("elevatorSelect", { floor: to.floor });
    run(CONFIG.elevator.slideSec / 2);
    expect(walker.pose.y).toBeCloseTo(from.y, 1);
    expect(panel.at(-1)).toMatchObject({ current: from.floor, destination: to.floor });
    const fromBarrier = scene.meshes.find((m) => m.name.endsWith(`${from.car}${from.floor}Barrier`))!;
    expect(fromBarrier.checkCollisions).toBe(true);

    run(CONFIG.elevator.slideSec + CONFIG.elevator.floorSec * floors.length);
    expect(panel.filter((state) => state.floors.length).slice(1).map((state) => state.current)).toEqual(floors);
    expect(walker.pose.y).toBeCloseTo(to.y, 1);
    expect(depth(to)).toBeGreaterThan(CONFIG.student.radius);
    key("keydown", "KeyS"); run(1.25); key("keyup", "KeyS");
    expect(depth(to)).toBeLessThan(0);
    expect(panel.at(-1)).toEqual({ floors: [] });
    run(CONFIG.elevator.slideSec + 0.1);
    expect(scene.meshes.find((m) => m.name.endsWith(`${to.car}${to.floor}Barrier`))!.checkCollisions).toBe(true);
  } finally {
    access.dispose();
    scene.dispose();
    engine.dispose();
  }
});
