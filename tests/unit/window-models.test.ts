import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { WindowFace } from "../../src/world/buildingCollegiate";
import { entranceObstacles, generateBuildingChunk } from "../../src/world/buildingChunkGeometry";
import { emptyMesh, type MeshData } from "../../src/world/buildingGeometry";
import type { BuildingJson, SpecJson } from "../../src/world/buildings";
import { addLight, addModeledWindow, addTallLight, windowLook, type WallFrame } from "../../src/world/windowModels";
import { CONFIG } from "../../src/core/config";

const W = CONFIG.windowModels, A = W.atlas, rows = Object.keys(A.glazing), SHADES = A.shades.length, COLUMNS = A.rooms.length * SHADES;
const base = { x: 3, z: -4, y: 1, nx: 0.6, nz: 0.8, width: 1.3, height: 2.05 };
const cases: Record<string, WindowFace> = {
  "one column sash": { ...base, columns: 1, profile: "sash" },
  "two columns": { ...base, columns: 2 },
  "three columns": { ...base, columns: 3, width: 2.4, height: 2.6 },
  arch: { ...base, columns: 2, arch: 0.6, height: 2.6 },
  "lancets with diamond lights": { ...base, profile: "tracery", arch: 1.4, lancets: true, diamondLights: true, columns: 3, width: 3, height: 4 },
  "deep oriel": { ...base, profile: "oriel", depth: 0.6, columns: 3, width: 2.2, height: 2.4 },
  "tall stack": { ...base, columns: 3, width: 5, height: 8 },
  "wide grid": { ...base, profile: "sash", columns: 2, width: 4, height: 3.4 },
  "iron trim": { ...base, columns: 2, stone: CONFIG.massing.tones.iron },
};

/** Every triangle must face along its vertex normal (the front is clockwise, so the cross product points against it). */
function facing(mesh: MeshData): void {
  expect(mesh.indices.length % 3).toBe(0);
  for (const value of [...mesh.positions, ...mesh.normals, ...mesh.uvs, ...mesh.colors]) expect(Number.isFinite(value)).toBe(true);
  const p = (i: number, k: number): number => mesh.positions[i * 3 + k]!;
  for (let t = 0; t < mesh.indices.length; t += 3) {
    const [a, b, c] = [mesh.indices[t]!, mesh.indices[t + 1]!, mesh.indices[t + 2]!];
    const u = [0, 1, 2].map((k) => p(b, k) - p(a, k)), v = [0, 1, 2].map((k) => p(c, k) - p(a, k));
    const cross = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    expect(cross[0]! * mesh.normals[a * 3]! + cross[1]! * mesh.normals[a * 3 + 1]! + cross[2]! * mesh.normals[a * 3 + 2]!).toBeLessThanOrEqual(1e-9);
  }
}

describe("windowLook", () => {
  it("is deterministic and lights about litFraction of the windows", () => {
    expect(windowLook([1.5, 7, -3])).toEqual(windowLook([1.5, 7, -3]));
    let lit = 0;
    const n = 4000;
    for (let i = 0; i < n; i++) if (windowLook([i * 1.7 % 91, 3 + (i % 7) * 4, Math.floor(i / 91) * 2.3]).lit) lit++;
    expect(Math.abs(lit / n - W.litFraction)).toBeLessThan(0.05);
  });
});

describe("addLight", () => {
  it("keeps its uvs inside its own atlas cell", () => {
    const look = windowLook([4, 5, 6]), mesh = emptyMesh();
    const f: WallFrame = { normal: [0, 0, 1], pt: (a, u, o) => [a, u, o] };
    addLight(mesh, f, [[0, 0], [1, 0], [1, 2], [0, 2]], 0, "sash", look);
    const n = COLUMNS, column = look.room * SHADES + look.shade, row = rows.indexOf("sash");
    for (let i = 0; i < mesh.windows!.uvs.length; i += 2) {
      const [u, v] = [mesh.windows!.uvs[i]!, mesh.windows!.uvs[i + 1]!];
      expect(u).toBeGreaterThan(column / n);
      expect(u).toBeLessThan((column + 1) / n);
      expect(v).toBeGreaterThan(1 - (row + 1) / rows.length);
      expect(v).toBeLessThan(1 - row / rows.length);
    }
  });
});

describe("addTallLight", () => {
  it("hangs one shade from the top across its stacked lights", () => {
    const f: WallFrame = { normal: [0, 0, 1], pt: (a, u, o) => [a, u, o] };
    for (let x = 0; x < 200; x++) {
      const mesh = emptyMesh();
      addTallLight(mesh, f, x, x + 1, 0, 9, 3, 0, "sash", windowLook([x, 0, 0]));
      const shades = [0, 1, 2].map((k) => Math.floor(mesh.windows!.uvs[k * 8]! * COLUMNS) % SHADES);
      for (const k of [0, 1]) if (shades[k + 1]) expect(shades[k]).toBe(SHADES - 1);
    }
  });
});

describe("addModeledWindow", () => {
  for (const [name, w] of Object.entries(cases)) it(`builds ${name} facing outward with finite numbers`, () => {
    const mesh = emptyMesh();
    addModeledWindow(mesh, w);
    expect(mesh.indices.length).toBeGreaterThan(0);
    expect(mesh.windows!.indices.length).toBeGreaterThan(0);
    for (const layer of [mesh, mesh.windows!, mesh.glass].filter((m): m is MeshData => !!m)) facing(layer);
  });
});

describe("a building with modeledWindows", () => {
  it.each([["EBI", "relation/10625821"], ["Warren", "way/782304968"], ["Moore", "way/1050096509"]])("%s has no textured window walls and both lit and dark windows, none touching another", (_, id) => {
    const specs = JSON.parse(readFileSync("public/world/building-specs.json", "utf8")) as SpecJson[];
    const buildings = JSON.parse(readFileSync("public/world/buildings.json", "utf8")) as BuildingJson[];
    const map = new Map(specs.map((s) => [s.id, s]));
    const ground = (): number => 0, gen = generateBuildingChunk(buildings.filter((b) => b.id === id), map, ground, entranceObstacles(buildings, map, ground));
    let step = gen.next();
    while (!step.done) step = gen.next();
    const built = step.value;
    expect(built.walls.map((wall) => wall.id)).not.toContain("brick_ebi/stone");
    const uvs = built.windows!.uvs, columns = new Set<number>();
    for (let i = 0; i < uvs.length; i += 2) columns.add(Math.floor(uvs[i]! * COLUMNS));
    expect(columns.size).toBe(COLUMNS); // every shade position, in lit and dark rooms

    const { positions: P, indices } = built.windows!, panes: { x: number; z: number; tx: number; tz: number; half: number; low: number; high: number }[] = [];
    for (let t = 0; t + 3 < indices.length; t += 3) {
      const i = indices[t]!;
      if (indices[t + 3] !== i || indices[t - 3] === i || indices[t + 6] === i) continue; // rectangles only, a pointed light is a longer fan
      const [x0, y0, z0, x1, y1, z1] = P.slice(i * 3, i * 3 + 6) as unknown as number[], width = Math.hypot(x1! - x0!, z1! - z0!);
      if (Math.abs(y1! - y0!) > 1e-4) continue; // a diamond
      panes.push({ x: (x0! + x1!) / 2, z: (z0! + z1!) / 2, tx: (x1! - x0!) / width, tz: (z1! - z0!) / width, half: width / 2, low: y0!, high: P[i * 3 + 7]! });
    }
    expect(panes.length).toBeGreaterThan(500);
    const stacked = panes.flatMap((a, i) => panes.slice(i + 1).filter((b) => {
      const dx = b.x - a.x, dz = b.z - a.z;
      return a.tx * b.tx + a.tz * b.tz > 0.99 && Math.abs(dx * a.tz - dz * a.tx) < 0.12 && Math.abs(dx * a.tx + dz * a.tz) < a.half + b.half + 0.05
        && Math.min(a.high, b.high) - Math.max(a.low, b.low) > 0.05;
    }).map((b) => [a, b]));
    expect(stacked).toEqual([]);
  });
});
