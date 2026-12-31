import { describe, expect, it } from "vitest";
import { ROTHSCHILD_FITS } from "../../shared/rothschildFit";
import { gridPoint, toGrid } from "../../shared/grid";
import { CONFIG } from "../../src/core/config";
import { planBuildingEntrances, walkingDoor } from "../../src/world/buildingEntrances";
import { signedArea } from "../../src/world/buildingGeometry";
import { buildingWalkSurfaces } from "../../src/world/buildingWalkSurfaces";
import { buildRothschildInterior } from "../../src/world/rothschildInterior";
import { Mesh, NullEngine, Scene, Vector3 } from "@babylonjs/core";
import { addSolid } from "../support/walk";

const { buildingId: id, elevation } = CONFIG.rothschildInterior;
const rawDoors = planBuildingEntrances({ id, massing: ROTHSCHILD_FITS[id] }, 0, [], () => 0);
// Independent reference stations in plan pixels. Match the real geometry, even if the
// game collects passage recesses after facade doors or a passage is turned 90 degrees.
const stations = [
  [786, 382],
  [649, 594],
  [800, 594],
  [523, 528],
  [570, 588],
  [864, 528],
  [913, 588],
] as const;
const doors = stations.map(([sx, sy]) =>
  rawDoors.find((d) => {
    const [u, w] = toGrid(58.9, d.x, d.z);
    return Math.hypot(u + 382.65 - (sx - 170) * 0.101, w + 115.6 - (sy - 25) * 0.103) < 0.25;
  })!,
);

describe("Rothschild public rooms", () => {
  it("keeps the approach level under the arch and puts the Great Room door on the left", () => {
    const spec = { id, wall: "brick_rothschild", trim: "limestone", roof: "flat", floorHeight: 4.2, massing: ROTHSCHILD_FITS[id]! };
    const floor = buildingWalkSurfaces([{ id, footprint: [[0, 0]], height: 19.6 }], new Map([[id, spec]]), () => 0);
    const door = doors[0]!;
    const start = CONFIG.rothschildInterior.courtStart;
    for (const [sx, sy] of [[808, 510], [808, 435], [808, 433], [808, 382], [797, 382]] as const) {
      const [x, z] = gridPoint(58.9, -382.65 + (sx - 170) * 0.101, -115.6 + (sy - 25) * 0.103);
      expect(floor(x, z)).toBeCloseTo(door.y);
      if (sx === 797) expect(walkingDoor(rawDoors, { x, z, y: door.y })).toBe(door);
      else expect((x - start.x) * Math.cos(start.yaw) - (z - start.z) * Math.sin(start.yaw)).toBeCloseTo(0);
    }
  });

  it("returns to the corresponding court or passage door from every wing", () => {
    expect(rawDoors).toHaveLength(7);
    expect(doors.every(Boolean)).toBe(true);
    const seen = new Set();
    for (const [index, door] of doors.entries()) {
      const room = buildRothschildInterior(door);
      expect(room.exits.length).toBe([1, 4, 4, 2, 4, 2, 4][index]);
      const exit = room.exits.find((e) => room.outsideFor!(e, doors) === door)!;
      seen.add(room.outsideFor!(exit, doors));
      const spawn = room.spawn(door);
      expect(spawn.y).toBe(elevation);
      expect(Math.sin(spawn.yaw)).toBeCloseTo(exit.nx);
      expect(Math.cos(spawn.yaw)).toBeCloseTo(exit.nz);
      expect(walkingDoor(room.exits, { x: exit.x + exit.nx, y: elevation, z: exit.z + exit.nz })).toBe(exit);
      expect(room.seats!.every((p) => Math.hypot(p.x - spawn.x, p.z - spawn.z) > 0.6)).toBe(true);
    }
    expect(seen.size).toBe(7);
  });
  it("covers the hall and servery once, leaving narrow grout lines", () => {
    const { positions, indices } = buildRothschildInterior(doors[1]!).detail;
    let hall = 0, servery = 0;
    for (let i = 0; i < indices.length; i += 3) {
      const corners = [indices[i]! * 3, indices[i + 1]! * 3, indices[i + 2]! * 3];
      if (!corners.every((k) => positions[k + 1] === 0.004 && positions[k]! <= 12)) continue;
      const area = Math.abs(signedArea(corners.map((k) => [positions[k]!, positions[k + 2]!])));
      if (corners.every((k) => positions[k]! <= -12)) servery += area;
      else hall += area;
    }
    for (const coverage of [hall / (24 * 10.5), servery / (11 * 10.5)]) {
      expect(coverage).toBeGreaterThan(0.95);
      expect(coverage).toBeLessThan(1);
    }
  });

  it("keeps geometry, lighting and seats within room budgets", () => {
    for (const i of [0, 1, 5]) {
      const room = buildRothschildInterior(doors[i]!);
      let triangles = 0;
      for (const m of [room.solid, room.glass, room.glow, room.detail]) {
        const n = m.positions.length / 3;
        expect(m.colors.length).toBe(4 * n);
        expect(m.normals.length).toBe(3 * n);
        expect(m.positions.every(Number.isFinite)).toBe(true);
        expect(m.indices.every((j) => j >= 0 && j < n)).toBe(true);
        triangles += m.indices.length / 3;
      }
      expect(triangles).toBeLessThan(150000);
      expect(room.lights.length).toBeLessThanOrEqual(9);
      expect(room.seats!.length).toBeGreaterThanOrEqual(10);
    }
  });
});

it("walks from the seven arrivals into the public rooms with player collisions", () => {
  const routes = [
    [
      [3, -0.35],
      [-2, -0.35],
      [-4.9, 0],
    ],
    [
      [-8.55, -4.16],
      [-5.7, -4.16],
      [-5.7, 0],
    ],
    [
      [8.55, -4.16],
      [5.7, -4.16],
      [5.7, 0],
    ],
    [
      [-4.9, 0],
      [-4.9, 1],
      [0, 1],
    ],
    [
      [-18, 0],
      [-10, 0],
    ],
    [
      [0, 1],
      [5, 1],
      [5, 0],
      [11, 0],
    ],
    [
      [15.1, 0],
      [13.8, 0.53],
      [11, 0.53],
      [0, 0],
      [-19, 0],
    ],
  ] as const;
  const engine = new NullEngine();
  const { height, radius, gravity } = CONFIG.student;
  try {
    for (const [i, route] of routes.entries()) {
      const scene = new Scene(engine);
      const d = doors[i]!,
        room = buildRothschildInterior(d);
      for (const data of [room.solid, room.glass]) {
        addSolid(scene, data);
      }
      const body = new Mesh("walker", scene);
      body.ellipsoid = new Vector3(radius, height / 2, radius);
      const spawn = room.spawn(d);
      body.position.set(spawn.x, height / 2 + 0.02, spawn.z);
      body.computeWorldMatrix(true);
      for (const [x, w] of route) {
        let steps = 0;
        while (steps++ < 500) {
          const delta = new Vector3(x - body.position.x, 0, -w - body.position.z);
          if (delta.length() < 0.13) break;
          delta.normalize().scaleInPlace(0.09);
          delta.y = -gravity / 900;
          body.moveWithCollisions(delta);
          body.computeWorldMatrix(true);
        }
        expect(steps, `door ${i} to ${x},${w} at ${body.position}`).toBeLessThan(500);
        expect(body.position.y).toBeCloseTo(height / 2, 1);
      }
      scene.dispose();
    }
  } finally {
    engine.dispose();
  }
});
