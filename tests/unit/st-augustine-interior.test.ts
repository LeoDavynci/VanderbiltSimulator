import { NullEngine, Scene } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { gridPoint, toGrid } from "../../shared/grid";
import { ST_AUGUSTINE } from "../../shared/offcampus/st-augustine";
import { CHAPEL, halfAt, PEWS } from "../../shared/stAugustinePlan";
import { CONFIG } from "../../src/core/config";
import { interiorForDoor } from "../../src/systems/buildingAccess";
import { planBuildingEntrances } from "../../src/world/buildingEntrances";
import { buildStAugustineInterior } from "../../src/world/stAugustineInterior";
import { addSolid, bodyWalker, type Spot } from "../support/walk";

const S = CONFIG.stAugustineInterior;
const built = buildStAugustineInterior();
const scene = new Scene(new NullEngine());
for (const data of [built.solid, built.walk, built.exteriorWindows]) addSolid(scene, data);
const go = bodyWalker(scene, (u, w) => gridPoint(S.grid, u, w), 1200);
const end = (feet: number, route: readonly Spot[]) => { const p = go(feet, route), [u, w] = toGrid(S.grid, p.x, p.z); return { ...p, u, w }; };
const inDoor: Spot = [CHAPEL.door.u, CHAPEL.opening.back + S.spawnStep], aisle: Spot = [CHAPEL.door.u, CHAPEL.axis];

describe("St. Augustine's Chapel interior", () => {
  it("lets you walk from the door to the altar, to the front bay and back out", () => {
    const up = end(0, [inDoor, aisle, [-263, 21], [-259.4, 21]]);
    expect(up.stuck).toBeUndefined();
    expect(up.y).toBeCloseTo(CHAPEL.platform.top, 1);
    const out = end(CHAPEL.platform.top, [[-259.4, 21], [-263, 21], aisle, [-278.6, 21], [-278.6, 22.5], [-278.6, 21], aisle, inDoor]);
    expect(out.stuck).toBeUndefined();
    expect(out.y).toBeCloseTo(0, 1);
  });

  it("stops the player at the roof, the knee walls and the glass", () => {
    // Open floor in front of the pews, the altar platform and the front bay, pushed outward on both sides.
    for (const [feet, u, ridge] of [[0, -262.5, CHAPEL.nave.ridge], [CHAPEL.platform.top, -260.6, CHAPEL.nave.ridge], [0, -278.6, CHAPEL.front.ridge]] as const) for (const side of [-1, 1]) {
      const p = end(feet, [[u, 21], [u, 21 + side * 8]]);
      expect(p.stuck).toBeDefined();
      expect(Math.abs(p.w - 21), `u ${u} side ${side}`).toBeLessThan(Math.min(CHAPEL.knee.half, halfAt(ridge, 1)));
      expect(p.y).toBeGreaterThan(feet - 0.1);
    }
    expect(end(0, [[-278.6, 22], [-290, 22]]).u).toBeGreaterThan(CHAPEL.front.u[0]);
    expect(end(0, [inDoor, [CHAPEL.door.u, 10]]).w).toBeGreaterThan(CHAPEL.opening.back);
  });

  it("opens from both outside doors onto the floor, clear of the furniture", () => {
    const doors = planBuildingEntrances({ id: S.buildingId, massing: ST_AUGUSTINE.massing }, 0, [], () => 0);
    expect(doors).toHaveLength(2);
    for (const door of doors) {
      expect(interiorForDoor(door)?.name).toBe("stAugustineInterior");
      const p = built.spawn(door), [u, w] = toGrid(S.grid, p.x, p.z), exit = built.exits[0]!;
      expect(p.y).toBe(S.elevation);
      expect([Math.sin(p.yaw), Math.cos(p.yaw)]).toEqual([expect.closeTo(exit.nx), expect.closeTo(exit.nz)]);
      const stood = end(0, [[u, w]]);
      expect(stood.y).toBeCloseTo(0, 1);
      expect(Math.hypot(stood.x - p.x, stood.z - p.z)).toBeLessThan(0.05);
    }
  });

  it("keeps the pews inside the walls and out of the cross aisle", () => {
    expect(PEWS).toHaveLength(22);
    for (const { u, side, w } of PEWS) {
      expect(Math.max(...w.map((q) => Math.abs(q - CHAPEL.axis)))).toBeLessThan(halfAt(CHAPEL.nave.ridge, CHAPEL.pews.back));
      if (side < 0) expect(u + CHAPEL.pews.u[1] <= -269.9 || u + CHAPEL.pews.u[0] >= -267.4).toBe(true);
    }
  });

  it("stays within the detail limits", () => {
    const meshes = [built.solid, built.detail, built.glow, built.glass, built.exteriorWindows!, built.walk!].filter((m) => m.indices.length), limits = CONFIG.planInterior.limits;
    for (const m of meshes) {
      const n = m.positions.length / 3;
      expect([m.normals.length / 3, m.uvs.length / 2, m.colors.length / 4]).toEqual([n, n, n]);
      expect(m.positions.every(Number.isFinite)).toBe(true);
    }
    const triangles = meshes.reduce((sum, m) => sum + m.indices.length / 3, 0);
    expect(triangles, `${triangles} triangles`).toBeLessThan(limits.triangles);
    expect(meshes.length).toBeLessThan(limits.meshes);
    expect(built.lights.length).toBeLessThanOrEqual(Math.min(10, limits.lamps));
  });
});
