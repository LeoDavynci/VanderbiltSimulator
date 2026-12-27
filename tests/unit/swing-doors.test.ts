import { Mesh, NullEngine, Ray, Scene, Vector3, VertexData } from "@babylonjs/core";
import { afterEach, describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { SwingDoors, writeDoor } from "../../src/systems/swingDoors";
import type { Pointer } from "../../src/player/pointing";
import type { SwingDoor } from "../../src/world/interiorParts";
import { emptyMesh } from "../../src/world/buildingGeometry";
import { addBox } from "../../src/world/buildingParts";

const S = CONFIG.student, D = CONFIG.planInterior.swingDoor;
/** From eye height at (x, z) toward a point. */
const look = (x: number, z: number, tx: number, tz: number, ty = 1.2): Pointer => { const d = new Vector3(tx - x, ty - 1.65, tz - z).normalize(); return { x, y: 1.65, z, dx: d.x, dy: d.y, dz: d.z, skip: 0 }; };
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

describe("room doors", () => {
  it.each([["left hung", door(-1)], ["right hung", door(1)], ["a pair", door(0, 1.8)], ["swinging the other way", door(1, 0.95, 0, -1)], ["in a slanted wall", door(-1, 0.95, 37)]] as const)("block people until opened, then let them through both ways: %s", (_, d) => {
    for (const way of [1, -1]) for (const speed of [S.walk, S.sprint]) {
      const { system } = doors([d]), at = (m: number): [number, number] => [d.nx * m * way, d.nz * m * way], [x, z] = at(1.2);
      const shut = walk(system, at(5), at(-5), speed);
      expect(shut.end.x * d.nx * way + shut.end.z * d.nz * way).toBeGreaterThan(0);
      expect(system.open).toBe(0);
      const here = { x, y: 0, z }, on = system.pointed(look(x, z, 0, 0), here)!;
      expect(on.open).toBe(false);
      on.use();
      expect(system.update(here, [], 1)).toBe(true);
      const { end } = walk(system, at(5), at(-5), speed);
      expect(Math.hypot(end.x - at(-5)[0], end.z - at(-5)[1])).toBeLessThan(0.05); // nothing slowed or pushed them
      expect(system.open).toBe(1); // and it stays open
      system.pointed(look(x, z, 0, 0), here)!.use();
      system.update({ x: 0, y: 0, z: 0 }, [], 1);
      expect(system.open).toBe(1); // not on someone in the doorway
      expect(system.update(here, [], 1)).toBe(true); // the camera has to look again: the door may be in its way now
      expect(system.open).toBe(0);
    }
  });

  it("opens the door the dot is on, not the nearest one, and none on another floor", () => {
    const { system } = doors([door(-1), { ...door(-1), x: 1.3 }]), here = { x: 0.2, y: 0, z: 1.2 };
    system.pointed(look(0.2, 1.2, 1.3, 0), here)!.use();
    system.update(here, [], 0.1);
    const other = system.pointed(look(0.2, 1.2, 0, 0), here)!;
    expect(other.open).toBe(false);
    expect(system.pointed(look(0.2, 1.2, 1.3, 0), here)!.open).toBe(true);
    expect(system.pointed(look(0.2, 1.2, 0.2, 3), here)).toBeUndefined();
    expect(system.pointed({ ...look(0.2, 1.2, 0, 0), y: 5.65 }, { ...here, y: 4 })).toBeUndefined();
  });

  it("opens for other people who walk through it", () => {
    const { system } = doors([door(-1)]), player = { x: 5, y: 0, z: 5 };
    system.update(player, [{ x: 0, z: 0.5, walking: true }], 0.1);
    expect(system.open).toBe(1);
    system.update(player, [{ x: 0, z: 3, walking: true }], 1);
    expect(system.open).toBe(0);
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

  it("is one mesh for 200 doors, and the shut ones near stop the camera and a body", () => {
    const { system, leaves, stops } = doors(Array.from({ length: 200 }, (_, i) => ({ ...door(-1), x: i * 2 })));
    expect(leaves.thinInstanceCount).toBe(200);
    system.update({ x: 0, y: 0, z: 1.2 }, [], 0.1);
    const back = new Ray(new Vector3(0, 1.5, 1.2), new Vector3(0, 0, -1), 3);
    expect(stops.some((m) => back.intersectsMesh(m).hit)).toBe(true);
    system.pointed(look(0, 1.2, 0, 0), { x: 0, y: 0, z: 1.2 })!.use();
    system.update({ x: 0, y: 0, z: 1.2 }, [], 0.1);
    expect(stops.some((m) => back.intersectsMesh(m).hit)).toBe(false);
  });
});
