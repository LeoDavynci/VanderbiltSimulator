import { readFileSync } from "node:fs";
import { NullEngine, Scene } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { specFor } from "../../shared/buildingSpecs";
import { NEELY } from "../../shared/fitNeely";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../../src/core/config";
import { buildingBase } from "../../src/world/buildingBase";
import { planBuildingEntrances, walkingDoor } from "../../src/world/buildingEntrances";
import { emptyMesh } from "../../src/world/buildingGeometry";
import { appendBuildingGeometry, type BuildingJson, type SpecJson } from "../../src/world/buildings";
import { buildingWalkSurfaces } from "../../src/world/buildingWalkSurfaces";
import { gradeToPaths, type GradePath } from "../../src/world/pathGrading";
import { applyTerrainCuts } from "../../src/world/terrainCuts";
import { decodeChunk, TerrainHeights } from "../../src/world/terrainMath";
import { addSolid, bodyWalker } from "../support/walk";

const ID = "way/261715435";
const NAME = "Neely Auditorium";

function loadNeelyContext() {
  const heights = new TerrainHeights();
  const manifest = JSON.parse(readFileSync(`public${CONFIG.terrain.manifest}`, "utf8")) as {
    chunks: { cx: number; cz: number; terrain: string }[];
  };
  for (const c of manifest.chunks) {
    if (Math.abs(c.cx) > 2 || Math.abs(c.cz) > 2) continue;
    const b = readFileSync(`public/world/${c.terrain}`);
    heights.set(c.cx, c.cz, decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)));
  }
  const paths = JSON.parse(readFileSync("public/world/paths.json", "utf8")) as GradePath[];
  gradeToPaths(heights, paths, { ...CONFIG.terrain.pathGrade, skip: () => false });
  applyTerrainCuts(heights);

  const buildings = JSON.parse(readFileSync("public/world/buildings.json", "utf8")) as BuildingJson[];
  const neely = { ...buildings.find((b) => b.id === ID)!, massing: undefined as never };
  const spec = specFor({ id: ID, name: NAME, area: 1000, lat: 36.14744, lon: -86.80292 });
  neely.massing = spec.massing as never;
  const groundAt = (x: number, z: number) => heights.heightAt(x, z);
  const { baseY } = buildingBase(neely.footprint, groundAt);
  const floorAt = buildingWalkSurfaces([neely], new Map([[ID, spec as SpecJson]]), groundAt);
  const surfaceAt = (x: number, z: number) => Math.max(groundAt(x, z), floorAt(x, z));
  return { neely, spec, groundAt, baseY, floorAt, surfaceAt };
}

function buildTerrainPatch(scene: Scene, groundAt: (x: number, z: number) => number): void {
  const positions: number[] = [];
  const indices: number[] = [];
  const uMin = -102, uMax = -32, wMin = 46, wMax = 94, step = 2;
  const nu = Math.floor((uMax - uMin) / step) + 1, nw = Math.floor((wMax - wMin) / step) + 1;
  for (let iu = 0; iu < nu; iu++) {
    for (let iw = 0; iw < nw; iw++) {
      const [x, z] = gridPoint(NEELY.grid, uMin + iu * step, wMin + iw * step);
      positions.push(x, groundAt(x, z), z);
    }
  }
  for (let iu = 0; iu < nu - 1; iu++) {
    for (let iw = 0; iw < nw - 1; iw++) {
      const a = iu * nw + iw, b = a + 1, c = a + nw, d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }
  addSolid(scene, { ...emptyMesh(), positions, indices });
}

describe("Neely Auditorium exterior and approaches", () => {
  const ctx = loadNeelyContext();

  it("keeps every exterior door threshold within 0.15 m of its finished walk surface", () => {
    expect(ctx.spec.massing).toBe(NEELY);
    const doors = planBuildingEntrances(ctx.neely, ctx.baseY, [], ctx.groundAt);
    expect(doors).toHaveLength(5);
    for (const door of doors) {
      const x = door.x + door.nx * 0.9, z = door.z + door.nz * 0.9;
      const y = ctx.surfaceAt(x, z);
      expect(Math.abs(y - door.y)).toBeLessThan(0.15);
      expect(walkingDoor(doors, { x, y, z })).toBe(door);
    }
  });

  it("walks from each connected sidewalk to all five Neely doors with collisions enabled", () => {
    const walls = emptyMesh(), roofs = emptyMesh();
    const doors = appendBuildingGeometry(walls, roofs, ctx.neely, ctx.spec as SpecJson, ctx.groundAt);
    const scene = new Scene(new NullEngine());
    addSolid(scene, walls);
    addSolid(scene, roofs);
    addSolid(scene, roofs.accent);
    buildTerrainPatch(scene, ctx.groundAt);

    const walk = bodyWalker(scene, (u, w) => gridPoint(NEELY.grid, u, w));
    const routes: [string, readonly [number, number][]][] = [
      ["west portal", [[-98.3, 65.85], [-88.0, 65.85], [-82.8, 65.85]]],
      ["north bay 1", [[-85.5, 53.9], [-73.9, 53.9], [-73.9, 54.6]]],
      ["north transverse", [[-42.37, 53.06], [-46.75, 50.6], [-46.75, 54.5]]],
      ["south transverse", [[-46.88, 90.42], [-46.75, 83.0], [-46.75, 77.2]]],
      ["east stage", [[-42.37, 53.06], [-36.6, 56.5], [-36.0, 66.75], [-38.4, 66.75]]],
    ];
    for (const [label, route] of routes) {
      const end = walk(ctx.surfaceAt(...gridPoint(NEELY.grid, ...route[0]!)), route);
      expect(end.stuck, label).toBeUndefined();
      const door = walkingDoor(doors, end);
      expect(door?.building, label).toBe(ID);
    }
  });
});
