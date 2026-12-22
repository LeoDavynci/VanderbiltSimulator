import { expect, it } from "vitest";
import { CAMPUS_FITS_COMMONS } from "../../shared/campusFitsCommons";
import { gridPoint } from "../../shared/grid";
import { buildingWalkSurfaces } from "../../src/world/buildingWalkSurfaces";

for (const [id, massing] of Object.entries(CAMPUS_FITS_COMMONS)) {
  it(`supports each Commons threshold at its own door elevation (${id})`, () => {
    if (!massing) throw new Error(`Missing Commons geometry for ${id}`);
    const spec = { id, massing, floorHeight: 4.15, wall: "brick_peabody", trim: "stone", roof: "flat" };
    const walk = buildingWalkSurfaces([{ id, height: 20, footprint: [[0, 0]] }], new Map([[id, spec]]), () => 0);
    expect(massing.doors?.length).toBeGreaterThan(0);
    for (const door of massing.doors!) {
      const depth = door.flip ? -0.2 : 0.2;
      for (const side of [-0.4, 0, 0.4]) {
        const u = door.u + (door.axis === "w" ? side : depth);
        const w = door.w + (door.axis === "w" ? depth : side);
        expect(walk(...gridPoint(massing.grid, u, w))).toBeCloseTo(door.y);
      }
    }
  });
}
