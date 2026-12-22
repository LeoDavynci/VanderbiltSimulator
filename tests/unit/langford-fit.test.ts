import earcut from "earcut";
import { describe, expect, it } from "vitest";
import { LANGFORD } from "../../shared/fitLangford";
import { gridPoint } from "../../shared/grid";
import { specFor } from "../../shared/buildingSpecs";
import { planBuildingEntrances, walkingDoor } from "../../src/world/buildingEntrances";
import { emptyMesh } from "../../src/world/buildingGeometry";
import { buildingWalkSurfaces } from "../../src/world/buildingWalkSurfaces";
import { addLangford } from "../../src/world/langfordExterior";
import { addGuardianSpirit } from "../../src/world/langfordBronze";

const id = "way/370611111", name = "Langford Auditorium", base = 4.63;
const spec = specFor({ id, name, area: 2500, lat: 36.1427, lon: -86.8024 });
const at = (u: number, w: number) => gridPoint(LANGFORD.grid, u, w);
const floor = buildingWalkSurfaces([{ id, name, footprint: [at(-576.4, 126.5)], height: 59.3 }],
  new Map([[id, spec]]), () => base);

describe("Langford Auditorium and Medical Research Building IV", () => {
  it("keeps both the plain glass and the MRB IV rail grid reflection-free", () => {
    const mesh = emptyMesh();
    addLangford(mesh, LANGFORD.grid, base, () => base, earcut);
    const u = mesh.glass!.uvs.filter((_, i) => i % 2 === 0);
    expect(u).toContain(1);
    expect(u).toContain(2);
    expect(u.every(x => x === 1 || x >= 2)).toBe(true);
  });

  it("aligns the recessed east doors and north steps with their landings and prompts", () => {
    expect(spec.massing).toBe(LANGFORD);
    const doors = planBuildingEntrances({ id, name, massing: spec.massing }, base, [], () => base);
    expect(doors).toHaveLength(4);
    for (const door of doors) {
      const x = door.x + 0.87 * door.nx, z = door.z + 0.87 * door.nz;
      const y = floor(x, z);
      expect(y).toBeCloseTo(door.y);
      expect(walkingDoor(doors, { x, y, z })).toBe(door);
    }
    for (const [distance, height] of [[0.9, 0.43], [1.2, 0.28], [1.55, 0.13]] as const) {
      expect(floor(...at(-576.4 + distance, 121.5))).toBeCloseTo(base + height);
    }
  });

  it("meets the apron without gaps from both approaches", () => {
    for (const [u, w] of [[-579.5, 131.57], [-579.5, 131.63], [-576.43, 129], [-576.37, 129]] as const) {
      expect(floor(...at(u, w))).toBeCloseTo(base + 0.43);
    }
  });

  it("anchors the bronze to the lawn independently of Langford's foundation", () => {
    const mesh = emptyMesh();
    addGuardianSpirit(mesh, LANGFORD.grid, () => 2);
    const detail = mesh.detail!;
    const heights = detail.positions.filter((_, i) => i % 3 === 1);
    expect(Math.max(...heights)).toBeCloseTo(4.42);
    expect(detail.normals.every(Number.isFinite)).toBe(true);
    expect(detail.indices.every(i => i >= 0 && i < detail.positions.length / 3)).toBe(true);
  });
});
