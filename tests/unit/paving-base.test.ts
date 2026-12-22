import { expect, it } from "vitest";
import { terrainSurfaceAt } from "../../src/world/buildingFacadeGrade";
import { emptyMesh } from "../../src/world/buildingGeometry";
import { addPavingBase } from "../../src/world/buildingPaving";

it("closes raised tile edges down to sloped terrain across grid diagonals", () => {
  const mesh = emptyMesh();
  const ground = (x: number, z: number) => x * z * 0.05;
  const lift = 0.168;
  addPavingBase(mesh, [[0, 0], [7, 1], [6, 6], [0, 5]], lift, ground);
  expect(mesh.indices.length).toBeGreaterThan(4 * 6);
  for (let i = 0; i < mesh.positions.length; i += 6) {
    const [x,y,z] = mesh.positions.slice(i, i + 3);
    expect(y).toBeCloseTo(terrainSurfaceAt(ground, x!, z!), 6);
    expect(mesh.positions[i+4]).toBeCloseTo(y! + lift, 6);
  }
});
