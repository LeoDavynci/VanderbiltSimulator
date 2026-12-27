import { NullEngine, Scene } from "@babylonjs/core";
import { emptyMesh } from "../../src/world/buildingGeometry";
import { appendBuildingGeometry, type BuildingJson, type SpecJson } from "../../src/world/buildings";
import { expect, it } from "vitest";
import { massingSeats } from "../../src/world/outdoorSeats";
import { readFileSync } from "node:fs";
import { CAMPUS_FITS_CORE } from "../../shared/campusFitsCore";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../../src/core/config";
import { buildingBase } from "../../src/world/buildingBase";
import { planBuildingEntrances } from "../../src/world/buildingEntrances";
import { buildingWalkSurfaces } from "../../src/world/buildingWalkSurfaces";
import { gradeToPaths, type GradePath } from "../../src/world/pathGrading";
import { applyTerrainCuts } from "../../src/world/terrainCuts";
import { addGroundPavement, pavementLift } from "../../src/world/buildingPaving";
import { onGround } from "../../src/world/fittedPaving";
import { restOnPaving } from "../../tools/build/restOnPaving";
import { decodeChunk, TerrainHeights } from "../../src/world/terrainMath";
import { addSolid, bodyWalker } from "../support/walk";

function randSite(id = "way/1465205768") {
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

  const building = buildings.find(b => b.id === id)!;
  const massing = CAMPUS_FITS_CORE[id]!;
  const ground = (x: number, z: number) => heights.heightAt(x, z);
  const base = buildingBase(building.footprint, ground).baseY;
  const specs = JSON.parse(readFileSync("public/world/building-specs.json", "utf8")) as SpecJson[];
  const spec = specs.find(s => s.id === id)!;
  const floor = buildingWalkSurfaces([building], new Map([[id, spec]]), ground);
  const doors = planBuildingEntrances({ ...building, massing }, base, [], ground);
  return { base, massing, ground, floor, doors, building, spec };
}

const sarratt = randSite("way/1465205624");
const { base, massing, ground, floor, doors, building, spec } = randSite();

it("keeps the lower Rand doors clear of the surrounding slope", () => {
  expect(spec.massing).toEqual(restOnPaving(massing, base, ground));
  expect(doors).toHaveLength(8);
  for (const door of doors) {
    const x = door.x + door.nx * 0.9, z = door.z + door.nz * 0.9;
    expect(Math.max(floor(x, z), ground(x, z))).toBeCloseTo(door.y, 2);
  }
});

it("provides a continuous walk from the brick plaza up the stairs and down the yard ramp", () => {
  const route: [number, number][] = [];
  for (let i = 0; i <= 166; i++) route.push([-109.65, 86 + i / 10]);
  for (let i = 1; i <= 190; i++) route.push([-109.65 - i / 10, 102.6]);
  let previous = base + 2.65;
  for (const [u, w] of route) {
    const point = gridPoint(massing.grid, u, w);
    const y = floor(...point);
    expect(y, `grade at ${u}, ${w}`).toBeGreaterThanOrEqual(ground(...point));
    expect(Math.abs(y - previous), `step at ${u}, ${w}`).toBeLessThan(0.18);
    previous = y;
  }
  expect(previous - base).toBeCloseTo(3.36, 1);
});

it("leaves the Neely path open between the two Street View positions", () => {
  // The old brick court and its planter occupied the path at w=97 to 110.
  for (let w = 81; w <= 110; w += 0.25) {
    const point = gridPoint(massing.grid, -98.15, w);
    expect(floor(...point)).toBe(-Infinity);
    for (const slab of massing.slabs ?? []) {
      if (slab.turn || slab.u[0] > -98.15 || slab.u[1] < -98.15) continue;
      expect(w < slab.w[0] || w > slab.w[1]).toBe(true);
    }
  }
});

it("supports all café chairs at their own deck or plaza elevation", () => {
  const seats = massingSeats(massing, base, ground);
  expect(seats).toHaveLength(52);
  for (const seat of seats) expect(floor(seat.x, seat.z)).toBeCloseTo(seat.y);
});

/** Walks each route with building collisions on and checks that it ends on the finished floor. */
function walkRoutes({ massing, ground, floor, building, spec }: ReturnType<typeof randSite>, routes: readonly [number, number][][]): void {
  const walls = emptyMesh(), roofs = emptyMesh();
  appendBuildingGeometry(walls, roofs, building, spec, ground);
  const engine = new NullEngine();
  const scene = new Scene(engine);
  try {
    addSolid(scene, walls);
    addSolid(scene, roofs);
    const paving = emptyMesh(); // flat paving is drawn by the ground layer, src/world/fittedPaving.ts
    for (const p of (massing.pavements ?? []).filter(onGround)) addGroundPavement(paving, p.points.map(([u, w]) => gridPoint(massing.grid, u, w)), pavementLift(p), [1, 1, 1, 1], ground);
    addSolid(scene, paving);
    const walk = bodyWalker(scene, (u, w) => gridPoint(massing.grid, u, w));
    for (const route of routes) {
      const [x, z] = gridPoint(massing.grid, ...route[0]!), end = walk(Math.max(ground(x, z), floor(x, z)), route);
      expect(end.stuck, `from ${route[0]}`).toBeUndefined();
      expect(end.y).toBeCloseTo(floor(end.x, end.z), 1);
    }
  } finally {
    scene.dispose();
    engine.dispose();
  }
}

it("traverses the boardwalk, patio ramp and both lower stairways with building collisions enabled", () => {
    const routes: [number, number][][] = [
      [[-109.65, 86], [-109.65, 102.6], [-129, 102.6]],
      // Through the gap between the planters, along the glass to the lobby doors.
      [[-131.4, 103.5], [-131.4, 109.5], [-139.4, 110.9]],
      // Up the east stair, round the corner of the wing and down the walkway ramp to the path.
      [[-97, 114.8], [-102.6, 114.8], [-102.8, 118.3], [-100.7, 118.6], [-100.7, 130.8], [-97.6, 130.8]],
      [[-97.5, 114.8], [-104, 113.5], [-108, 110]],
      [[-136.6, 201.7], [-136.6, 195.65]],
      // Down the post office ramp, round the end of its wall and along the building to the door.
      [[-153.8, 192.7], [-152.1, 191.4], [-150.2, 192.5], [-141, 197.6], [-139.2, 197.9], [-139.2, 197.2], [-142.5, 194.6], [-136.7, 194.6]],
      [[-101.5, 189.2], [-110.4, 189.2]],
      // From the dining terrace past the glazing, up to the north entrance, then along the side to the south corner.
      [[-104, 113], [-103, 118], [-103.8, 130], [-104.2, 138.6], [-107.9, 139], [-103, 139], [-98.8, 139.5], [-98.4, 158], [-98.2, 175], [-98.2, 187]],
      // Up the corner steps from the junction, then the porch and the side door.
      [[-98, 133.4], [-98, 139]], [[-98.2, 133.4], [-101.8, 134.2]],
      [[-98, 163.8], [-102.2, 163.8]], [[-98.4, 181.7], [-102, 181.7]],
      [[-113, 86], [-119.8, 86], [-119.9, 88.3], [-119.2, 91], [-119.9, 93.5], [-121.2, 96]],
    ];
  walkRoutes({ base, massing, ground, floor, doors, building, spec }, routes);
});

it("walks every Sarratt entrance: up the court from the drive, the north bay, the yard and the drive door", () => {
  walkRoutes(sarratt, [
    [[-205, 127], [-198, 127], [-190, 127], [-185, 128.2]],
    [[-193, 121], [-185.5, 117], [-180.5, 112.5], [-176.2, 112.4]],
    [[-192.5, 113], [-188, 113], [-183.3, 100.6], [-183.3, 106], [-176.2, 111]],
    [[-188, 112.5], [-188.5, 102.5], [-184, 100.2], [-182.6, 98.4], [-176.3, 97.2]],
    [[-146, 79.5], [-142, 92], [-152.5, 103.5], [-152.6, 106.4]],
    [[-160, 80], [-163.4, 88.7]],
    [[-180.5, 156.5], [-180.2, 150.6]],
  ]);
  expect(sarratt.spec.massing).toEqual(sarratt.massing);
});
