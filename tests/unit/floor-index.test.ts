import { expect, it } from "vitest";
import { gridPoint } from "../../shared/grid";
import { ALUMNI_INTERIOR_PLAN as PLAN } from "../../shared/alumniInteriorPlan";
import { FloorIndex } from "../../src/props/floorIndex";
import { buildAlumniInterior } from "../../src/world/alumniInterior";
import { indoorLookup, SURFACE_NAMES } from "../../src/world/surfaces";

const square = (y: number, r: number, size = 4) => ({ positions: [0, y, 0, size, y, 0, size, y, size, 0, y, size], indices: [0, 1, 2, 0, 2, 3], colors: [0, 1, 2, 3].flatMap(() => [r, 0, 0, 1]), y: 10 });

it("finds the topmost floor in reach of the feet", () => {
  const floors = new FloorIndex([square(0, 0.1), square(0.02, 0.2, 2), square(3, 0.3)]);
  expect(floors.at(3, 10, 3, 0.2, 0.35)?.[0]).toBe(0.1);
  expect(floors.at(1, 10, 1, 0.2, 0.35)?.[0]).toBe(0.2); // a rug
  expect(floors.at(3, 13, 3, 0.2, 0.35)?.[0]).toBe(0.3); // upstairs
  expect(floors.at(3, 11.5, 3, 0.2, 0.35)).toBeNull();
  expect(floors.at(9, 10, 9, 0.2, 0.35)).toBeNull();
});

it("knows the Alumni servery is tiled and the second floor is wood", () => {
  const built = buildAlumniInterior(), name = indoorLookup();
  const floors = new FloorIndex([built, ...built.storeys!].flatMap((s) => [s.solid, s.detail]).map((m) => ({ ...m, y: 0 })));
  const at = (u: number, w: number, y: number) => { const [x, z] = gridPoint(PLAN.grid, u, w); return SURFACE_NAMES[name(...floors.at(x, y, z, 0.2, 0.35)!)]; };
  expect(at(-57, 4.3, 0)).toBe("tile");
  expect(at(-57, -13, 4.75)).toBe("planks");
});
