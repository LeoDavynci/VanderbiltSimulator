import { expect, it } from "vitest";
import { CAMPUS_FITS_COMMONS } from "../../shared/campusFitsCommons";
import { gridPoint } from "../../shared/grid";
import { buildingWalkSurfaces } from "../../src/world/buildingWalkSurfaces";

const id = "way/370613542";
const massing = CAMPUS_FITS_COMMONS[id]!;
const spec = { id, massing, floorHeight: 4.15, wall: "brick_peabody", trim: "stone", roof: "flat" };
const ground = (x: number, z: number) => x === 0 && z === 0 ? 0 : 1.34;
const walk = buildingWalkSurfaces([{ id, height: 12.4, footprint: [[0, 0]] }], new Map([[id, spec]]), ground);
const floor = (u: number, w: number) => walk(...gridPoint(massing.grid, u, w));

it("supports the full width of East House's six open steps up to the porch", () => {
  const door = massing.doors![0]!;
  for (const offset of [-8, 0, 8]) {
    const w = door.w + offset;
    for (let i = 0; i < 6; i++) {
      expect(floor(door.u + 5.22 + i * 0.34, w)).toBeCloseTo(door.y - i * 0.16);
    }
    expect(floor(door.u + 3, w)).toBeCloseTo(door.y);
  }
});
