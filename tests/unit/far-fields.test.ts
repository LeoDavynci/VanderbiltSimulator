import { describe, expect, it } from "vitest";
import { emptyMesh } from "../../src/world/buildingGeometry";
import { addFarFields, joinPlain } from "../../src/world/farFields";
import { HAWKINS_GRANDSTAND } from "../../shared/fitHawkinsField";

const plain = (n: number) => ({ positions: new Float32Array(n * 3).fill(n), normals: new Float32Array(n * 3), colors: new Float32Array(n * 4), indices: new Uint32Array([0, 1, 2]) });

describe("far fields", () => {
  it("keeps the ballpark's turf in the distance and drops the thin lines", () => {
    const mesh = emptyMesh();
    addFarFields(mesh, HAWKINS_GRANDSTAND, () => 0);
    expect(mesh.indices.length).toBeGreaterThan(3000);
    const all = emptyMesh();
    addFarFields(all, { ...HAWKINS_GRANDSTAND, pavements: [], groundPaint: HAWKINS_GRANDSTAND.groundPaint!.filter((p) => p.layer > 0) }, () => 0);
    expect(all.indices).toHaveLength(0);
  });

  it("draws nothing for ground kept as lawn", () => {
    const mesh = emptyMesh();
    addFarFields(mesh, { grid: 0, volumes: [], groundPaint: [{ points: [[0, 0], [0, 20], [20, 20], [20, 0]], tone: "hawkTurf", layer: 0, lawn: true }] }, () => 0);
    expect(mesh.indices).toHaveLength(0);
  });

  it("joins two meshes with the second one's indices shifted", () => {
    const joined = joinPlain(plain(3), plain(4));
    expect(joined.positions).toHaveLength(21);
    expect([...joined.indices]).toEqual([0, 1, 2, 3, 4, 5]);
  });
});
