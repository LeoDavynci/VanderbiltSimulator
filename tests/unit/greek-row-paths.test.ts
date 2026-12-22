import { CHUNK_SIZE } from "../../shared/world";
import { inArea } from "../../src/world/groundCover";
import { indexSurfaces, surfaceLayout } from "../../src/world/surfaceLayout";
import type { SpecJson } from "../../src/world/buildings";
import { buildingBase } from "../../src/world/buildingBase";
import { PHI_PSI } from "../../shared/offcampus/phi-psi";
import { THETA } from "../../shared/offcampus/theta";
import { LAMBDA_CHI } from "../../shared/offcampus/lambda-chi-alpha";
import { ST_AUGUSTINE } from "../../shared/offcampus/st-augustine";
import { applyTerrainCuts } from "../../src/world/terrainCuts";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../../src/core/config";
import { greekWalkTest } from "../../src/props/greekRow";
import { gradeToPaths, sampleLine } from "../../src/world/pathGrading";
import { decodeChunk, TerrainHeights } from "../../src/world/terrainMath";
import type { PathOut } from "../../tools/build/paths";

const paths = JSON.parse(readFileSync("public/world/paths.json", "utf8")) as PathOut[];
const way = (id: number) => paths.find(p => p.id === "way/" + id)!;

it("keeps the pedestrian avenues connected to Kensington without traffic", () => {
  for (const id of [19479452, 1120485749, 722828011]) {
    expect(way(id)).toMatchObject({ kind: "sidewalk", pavers: true });
  }
  expect(way(19479452).points[0]).toEqual(way(1052161822).points.at(-1));
  expect(way(19479452).points[0]).toEqual(way(1120485749).points[0]);
  expect(way(681462530).width).toBeGreaterThan(8);
  expect(way(1052161822).width).toBeGreaterThan(3 * way(1053160443).width);
  const paved = greekWalkTest(paths);
  expect(paved(...gridPoint(58.6, -400, 3), 0)).toBe(true);
  expect(paved(...gridPoint(58.6, -400, 7), 0)).toBe(false);
});

it("keeps the hill but avoids sharp ridges at the main Greek Row junctions", () => {
  const h = new TerrainHeights();
  for (let x = -5; x <= 0; x++) for (let z = -4; z <= 0; z++) {
    const bytes = readFileSync(`public/world/chunk_${x}_${z}.terrain.bin`);
    h.set(x, z, decodeChunk(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)));
  }
  gradeToPaths(h, paths, { ...CONFIG.terrain.pathGrade, skip: () => false });
  for (const id of [681462530, 1052161822, 722828017, 1052161818]) {
    const points = sampleLine(way(id).points, 1);
    const elevations = points.map(([x,z]) => h.meshHeightAt(x,z));
    expect(Math.max(...elevations) - Math.min(...elevations)).toBeGreaterThan(1.5);
    const jumps = elevations.slice(1).map((v,i) => Math.abs(v - elevations[i]!));
    expect(Math.max(...jumps), String(id)).toBeLessThan(0.1);
  }
});

it("aligns ATO's entrance with its ramp and both crossing routes", () => {
  const entry = way(1053160445);
  expect(entry.width).toBe(2.62);
  expect(entry.points).toEqual([-18.85, -12.19, -5.30].map(w => gridPoint(58.5, -470.22, w)));
  expect(way(1053160443).points).toContainEqual(entry.points[1]);
  expect(way(1052161822).points).toContainEqual(entry.points[2]);
});

it("grades the Chi Omega and BCM lawns just below the raised walks", () => {
  const h = new TerrainHeights();
  for (let x = -4; x <= -1; x++) for (let z = -4; z <= -1; z++) {
    const bytes = readFileSync(`public/world/chunk_${x}_${z}.terrain.bin`);
    h.set(x, z, decodeChunk(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)));
  }
  gradeToPaths(h, paths, { ...CONFIG.terrain.pathGrade, skip: () => false });
  applyTerrainCuts(h);
  for (const [grid,u,w,y] of [[59.3,-439.6,120,-0.055], [58,-373.34,70,-1.845]] as const) {
    for (const side of [-1,0,1]) {
      const grass = h.meshHeightAt(...gridPoint(grid, u + side, w));
      expect(y - grass).toBeGreaterThan(0);
      expect(y - grass).toBeLessThan(0.09);
    }
  }
});

it("keeps both sides of the Lambda Chi bend clear along every rail span", () => {
  const paved = greekWalkTest(paths);
  for (const { massing } of [THETA, LAMBDA_CHI]) {
    for (const rail of massing.groundRails) {
      const line = rail.map(([u,w]) => gridPoint(massing.grid, u, w));
      for (const [x,z] of sampleLine(line, 0.2)) {
        expect(paved(x,z,0.04)).toBe(false);
        expect(paved(x,z,0.25)).toBe(true);
      }
    }
  }
});

it("keeps the chapel deck and ramp landings off the promenade", () => {
  const paved = greekWalkTest(paths);
  const {grid, slabs} = ST_AUGUSTINE.massing;
  for (const slab of slabs.filter(s => s.facadeGrade)) {
    for (const u of slab.u) for (const w of slab.w) {
      expect(paved(...gridPoint(grid,u,w), 0)).toBe(false);
    }
  }
});

it("keeps the chapel front steps clear and connects both approaches to the promenade", () => {
  const {grid, stairs, walks} = ST_AUGUSTINE.massing;
  const stair = stairs.find(s => s.w === 7.25)!;
  const paved = greekWalkTest(paths);
  for (const w of [stair.w, 1.82]) {
    const walk = walks.find(p => p.points[0]![1] === w)!;
    const u = walk.points[0]![0];
    for (const edge of [-0.5, 0.5]) {
      expect(paved(...gridPoint(grid, u, w + edge * walk.width), 0)).toBe(true);
    }
  }
  const h = new TerrainHeights();
  for (let x = -3; x <= -1; x++) for (let z = -3; z <= -1; z++) {
    const bytes = readFileSync(`public/world/chunk_${x}_${z}.terrain.bin`);
    h.set(x, z, decodeChunk(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)));
  }
  gradeToPaths(h, paths, { ...CONFIG.terrain.pathGrade, skip: () => false });
  applyTerrainCuts(h);
  const buildings = JSON.parse(readFileSync("public/world/buildings.json", "utf8")) as
    { id: string; footprint: [number, number][] }[];
  const chapel = buildings.find(b => b.id === "way/544597198")!;
  const { baseY: base } = buildingBase(chapel.footprint, (x,z) => h.heightAt(x,z));
  const landing = stair.landing ?? CONFIG.landmarkParts2.stair.landing;
  for (let step = 0; step < stair.risers; step++) {
    const u = stair.u - landing - step * stair.tread;
    const top = base + stair.y0 + stair.rise * (1 - step / stair.risers);
    for (let i = 0; i <= 12; i++) {
      const w = stair.w + (i / 12 - 0.5) * stair.width;
      for (const x of [u, u + (step ? stair.tread : landing)]) {
        expect(h.meshHeightAt(...gridPoint(grid, x, w))).toBeLessThan(top - 0.03);
      }
    }
  }
});

it("continues the promenade across the full Phi Psi stair foot without paving the beds", () => {
  const paved = greekWalkTest(paths);
  for (const u of [-330.6, -329, -327.4]) {
    for (let w = -7.48; w < -3; w += 0.1) {
      expect(paved(...gridPoint(58.9, u, w), 0)).toBe(true);
    }
  }
  expect(paved(...gridPoint(58.9, -324, -8), 0)).toBe(false);
});

it("keeps painted paving off the Greek Row brick paths", () => {
  const specs = JSON.parse(readFileSync("public/world/building-specs.json", "utf8")) as SpecJson[];
  const paved = greekWalkTest(paths);
  for (const { id, recipe, massing } of specs) {
    if (!recipe?.startsWith("greek-") || !massing) continue;
    for (const patch of massing.groundPaint ?? []) {
      if (!patch.paved) continue;
      for (const [i, [u, w]] of patch.points.entries()) {
        const [a, b] = patch.points[(i + 1) % patch.points.length]!;
        const steps = Math.ceil(Math.hypot(a - u, b - w) / 0.25);
        for (let j = 0; j < steps; j++) {
          const pt = gridPoint(massing.grid, u + (a - u) * j / steps, w + (b - w) * j / steps);
          expect(paved(...pt, 0), id).toBe(false);
        }
      }
    }
  }
});

it("connects both Phi Psi west ramps to the brick promenade via the same landing", () => {
  const { grid, ramps, walks } = PHI_PSI.massing;
  const approach = walks.find(w => w.points[0]![0] < -365)!;
  expect(greekWalkTest(paths)(...gridPoint(grid, ...approach.points[0]!), 0)).toBe(true);
  const landing = approach.points.at(-1)!;
  const turn = walks.find(w => w.points.at(-1)![1] === landing[1] && w !== approach)!;
  const branch = turn.points.at(-1)!;
  expect(branch[0]).toBeGreaterThan(approach.points[0]![0]);
  expect(branch[0]).toBeLessThan(landing[0]);
  for (const [u, w] of [landing, turn.points[0]!]) {
    expect(ramps.some(r => r.u[0] === u && Math.abs((r.w[0] + r.w[1]) / 2 - w) < 0.001)).toBe(true);
  }
});

it("keeps a single brick surface from each Pi Phi bike rack to the promenade", () => {
  const bay = paths.find(p => p.id === "greek/pi-phi-bikes")!;
  const chunks = indexSurfaces([way(1052161823), bay], []);
  const [cx, cz] = gridPoint(59.3, -370, -29).map(v => Math.floor(v / CHUNK_SIZE)) as [number, number];
  const { result } = surfaceLayout(chunks.get(cx + "," + cz)!, cx, cz);
  for (let i = 0; i < 8; i++) {
    for (let u = -372; u < -367.4; u += 0.2) {
      const [x, z] = gridPoint(59.3, u, -33.1 + i * 1.22);
      expect(result.filter(a => inArea(x, z, a)).map(a => a.kind)).toEqual(["pavers"]);
    }
  }
});

it("keeps the terrain below fitted Greek Row treads and paved ramps across their width", () => {
  const h = new TerrainHeights();
  for (let x = -5; x <= 0; x++) for (let z = -4; z <= 0; z++) {
    const bytes = readFileSync(`public/world/chunk_${x}_${z}.terrain.bin`);
    h.set(x, z, decodeChunk(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)));
  }
  gradeToPaths(h, paths, { ...CONFIG.terrain.pathGrade, skip: () => false });
  applyTerrainCuts(h);
  const buildings = JSON.parse(readFileSync("public/world/buildings.json", "utf8")) as
    { id: string; footprint: [number, number][] }[];
  const specs = JSON.parse(readFileSync("public/world/building-specs.json", "utf8")) as SpecJson[];
  const defaults = CONFIG.landmarkParts2.stair;
  let flights = 0;
  for (const { id, recipe, massing } of specs) {
    if (!recipe?.startsWith("greek-") || !massing) continue;
    const { grid, stairs = [], ramps = [] } = massing;
    const { footprint } = buildings.find(b => b.id === id)!;
    const { baseY } = buildingBase(footprint, (x,z) => h.heightAt(x,z));
    const clearance = (u: number, w: number, y: number) =>
      baseY + y - h.meshHeightAt(...gridPoint(grid, u, w));
    for (const s of stairs) {
      if (!s.risers || s.rise === undefined || s.y0 === undefined || s.turn) continue;
      flights++;
      let min = Infinity;
      for (let step = 0; step < s.risers; step++) {
        const tread = s.tread ?? defaults.tread, landing = s.landing ?? defaults.landing;
        const start = step ? landing + (step - 1) * tread : 0;
        const y = s.y0 + s.rise * (1 - step / s.risers);
        for (let i = 0; i <= 12; i++) for (let j = 0; j <= 3; j++) {
          const d = (start + (step ? tread : landing) * j / 3) * (s.flip ? -1 : 1);
          const side = (i / 12 - 0.5) * s.width;
          min = Math.min(min, s.axis === "w" ? clearance(s.u + side, s.w + d, y)
            : clearance(s.u + d, s.w + side, y));
        }
      }
      expect(min, `${id} stair at ${s.u}, ${s.w}`).toBeGreaterThan(0.02);
    }
    for (const r of ramps) {
      if (!r.foundation || r.turn || r.tone === "mulch") continue;
      let min = Infinity;
      for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) {
        const u = r.u[0] + (r.u[1] - r.u[0]) * i / 10;
        const w = r.w[0] + (r.w[1] - r.w[0]) * j / 10;
        const y = r.y[0] + (r.y[1] - r.y[0]) * (r.axis === "w" ? j : i) / 10;
        min = Math.min(min, clearance(u, w, y));
      }
      expect(min, `${id} ramp at ${r.u}, ${r.w}`).toBeGreaterThan(0);
    }
  }
  expect(flights).toBeGreaterThanOrEqual(40);
});
