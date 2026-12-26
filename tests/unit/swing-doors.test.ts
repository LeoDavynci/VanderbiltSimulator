import { Mesh, NullEngine, Ray, Scene, Vector3, VertexData } from "@babylonjs/core";
import { afterEach, describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { SwingDoors, writeDoor } from "../../src/systems/swingDoors";
import type { SwingDoor } from "../../src/world/interiorParts";
import { emptyMesh } from "../../src/world/buildingGeometry";
import { addBox } from "../../src/world/buildingParts";

const S = CONFIG.student, D = CONFIG.planInterior.swingDoor;
/** A doorway at the origin in a wall that runs along `turn` degrees from +x, leaves swinging to the wall's left. */
const door = (hang: SwingDoor["hang"], width = 0.95, turn = 0, side = 1): SwingDoor => {
  const a = turn * Math.PI / 180, [tx, tz] = [Math.cos(a), Math.sin(a)];
  return { x: 0, z: 0, tx, tz, nx: -tz * side, nz: tx * side, hang, width, height: 2.3 };
};
const leaf = (): VertexData => {
  const box = emptyMesh(), data = new VertexData();
  addBox(box, 0.5, 0, 0, 1, 1, CONFIG.planInterior.leafDepth, 0, [1, 1, 1, 1]);
  data.positions = box.positions;
  data.indices = box.indices;
  return data;
};

let scene: Scene;
function doors(list: SwingDoor[]): { system: SwingDoors; leaves: Mesh; stops: Mesh[] } {
  scene = new Scene(new NullEngine());
  const make = (name: string): Mesh => { const m = new Mesh(name, scene); leaf().applyToMesh(m); return m; };
  const leaves = make("leaves"), stops = Array.from({ length: D.stops }, (_, i) => { const m = make(`stop${i}`); m.checkCollisions = true; return m; });
  return { system: new SwingDoors([{ mesh: leaves, y: 0, doors: list }], stops), leaves, stops };
}
afterEach(() => { scene?.getEngine().dispose(); });

/** Walks in a straight line at a speed and reports how far open the door was each time, and where the walk ended. */
function walk(system: SwingDoors, from: [number, number], to: [number, number], speed: number): { seen: { far: number; open: number }[]; end: Vector3 } {
  const body = new Mesh("body", scene), dt = 1 / 60, seen: { far: number; open: number }[] = [];
  body.ellipsoid = new Vector3(S.radius, S.height / 2, S.radius);
  body.position.set(from[0], S.height / 2 + 0.1, from[1]);
  const way = new Vector3(to[0] - from[0], 0, to[1] - from[1]), steps = Math.ceil(way.length() / speed / dt);
  for (let i = 0; i < steps; i++) {
    body.moveWithCollisions(way.scale(1 / steps));
    body.computeWorldMatrix(true);
    system.update({ x: body.position.x, y: 0, z: body.position.z }, [], dt);
    seen.push({ far: Math.hypot(body.position.x, body.position.z), open: system.open });
  }
  return { seen, end: body.position };
}

describe("doors that open by themselves", () => {
  it.each([["left hung", door(-1)], ["right hung", door(1)], ["a pair", door(0, 1.8)], ["swinging the other way", door(1, 0.95, 0, -1)], ["in a slanted wall", door(-1, 0.95, 37)]] as const)("lets people through both ways, walking and sprinting: %s", (_, d) => {
    for (const way of [1, -1]) for (const speed of [S.walk, S.sprint]) {
      const { system } = doors([d]), at = (m: number): [number, number] => [d.nx * m * way, d.nz * m * way];
      const { seen, end } = walk(system, at(5), at(-5), speed);
      expect(Math.hypot(end.x - at(-5)[0], end.z - at(-5)[1])).toBeLessThan(0.05); // nothing slowed or pushed them
      expect(seen.filter((s) => s.far < 0.6).every((s) => s.open === 1), `${way} at ${speed} m/s`).toBe(true);
      expect(seen[0]!.open).toBe(0);
      for (let i = 0; i < 60; i++) system.update({ x: at(-5)[0], y: 0, z: at(-5)[1] }, [], 1 / 60);
      expect(system.open).toBe(0);
    }
  });

  it("stays shut for someone walking past in the corridor, on another floor, or standing about", () => {
    const { system } = doors([door(-1)]);
    expect(walk(system, [-5, 0.9], [5, 0.9], S.walk).seen.some((s) => s.open)).toBe(false);
    system.update({ x: 0, y: 4, z: 0 }, [], 0.1);
    expect(system.open).toBe(0);
  });

  it("opens for other people who walk through it", () => {
    const { system } = doors([door(-1)]), player = { x: 5, y: 0, z: 5 };
    system.update(player, [{ x: 0, z: 0.5, walking: true }], 0.1);
    expect(system.open).toBe(1);
  });

  it("hangs shut leaves in the gap and swings them to the side drawn", () => {
    for (const d of [door(-1), door(1), door(0, 1.8), door(1, 0.95, 120, -1)]) {
      const m = new Float32Array(32), count = writeDoor(m, 0, d, 0), ends = (o: number): number[][] => { writeDoor(m, 0, d, o); return Array.from({ length: count }, (_, i) => [m[i * 16 + 12]! + m[i * 16]!, m[i * 16 + 14]! + m[i * 16 + 2]!]); };
      expect(count).toBe(d.hang ? 1 : 2);
      for (const [x, z] of ends(0)) {
        expect(Math.abs(x! * d.nx + z! * d.nz)).toBeLessThan(1e-6);
        expect(Math.abs(x! * d.tx + z! * d.tz)).toBeLessThan(d.width / 2);
      }
      for (const [x, z] of ends(1)) {
        expect(x! * d.nx + z! * d.nz).toBeCloseTo(d.width / count - 2 * D.gapM);
        const along = x! * d.tx + z! * d.tz;
        if (d.hang) expect(Math.sign(along)).toBe(d.hang);
      }
    }
  });

  it("is one mesh for 200 doors, and shut ones stop the camera but not a body", () => {
    const { system, leaves, stops } = doors(Array.from({ length: 200 }, (_, i) => ({ ...door(-1), x: i * 2 })));
    expect(leaves.thinInstanceCount).toBe(200);
    system.update({ x: 0, y: 0, z: 1.2 }, [], 0.1);
    const back = new Ray(new Vector3(0, 1.5, 1.2), new Vector3(0, 0, -1), 3);
    expect(stops.some((m) => back.intersectsMesh(m).hit)).toBe(true);
    system.update({ x: 0, y: 0, z: 0.2 }, [], 0.1);
    expect(stops.some((m) => back.intersectsMesh(m).hit)).toBe(false);
    expect(stops.every((m) => m.collisionGroup === 0)).toBe(true);
  });
});
