import earcut from "earcut";
import { describe, expect, it } from "vitest";
import { ESKIND, eskindDoor, readingRoom } from "../../shared/fitEskindBiomedicalLibrary";
import { toGrid } from "../../shared/grid";
import { emptyMesh } from "../../src/world/buildingGeometry";
import { addEskind } from "../../src/world/eskindExterior";

describe("Eskind Biomedical Library", () => {
  const m = emptyMesh();
  addEskind(m, ESKIND.grid, 0, () => 0, earcut);
  const glass = m.glass!;

  it("retains three four-pane projecting bays in front of the bowed glazing", () => {
    const front: number[] = [];
    for (let i = 0; i < glass.positions.length; i += 12) {
      const [u, w] = toGrid(ESKIND.grid, glass.positions[i]!, glass.positions[i + 2]!);
      if (Math.abs(u + 536.56) < 0.01) front.push(w);
    }
    expect(front).toHaveLength(12);
    expect(front[0]).toBeCloseTo(69.31);
    expect(front[4]).toBeCloseTo(82.25);
    expect(front[8]).toBeCloseTo(95.19);
    expect(readingRoom[0]![0]).toBeLessThan(readingRoom.at(-1)![0] - 4);
    expect(ESKIND.volumes.some(v => v.outline?.includes(readingRoom[12]!))).toBe(true);
  });

  it("uses transparent faces with finite attributes and a separate actual lobby threshold", () => {
    for (const layer of [m, m.detail!, glass]) {
      expect(layer.positions.length).toBe(layer.normals.length);
      expect(layer.colors.length / 4).toBe(layer.positions.length / 3);
      expect(layer.positions.every(Number.isFinite)).toBe(true);
      expect(layer.indices.every(i => i >= 0 && i < layer.positions.length / 3)).toBe(true);
    }
    expect(glass.uvs.every((v, i) => i % 2 === 1 || v === 1)).toBe(true); // clear glass throughout
    expect(glass.colors.every((c, i) => i % 4 !== 3 || (c > 0 && c < 1))).toBe(true);
    const door = ESKIND.doors![0]!;
    expect(door).toMatchObject({ ...eskindDoor, visual: false });
    expect(ESKIND.volumes.some(v => (v.y0 ?? 0) < door.height &&
      door.u > v.u[0] && door.u < v.u[1] && door.w >= v.w[0] && door.w <= v.w[1])).toBe(false);
  });
});
