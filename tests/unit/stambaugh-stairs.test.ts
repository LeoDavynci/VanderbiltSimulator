import { expect, it } from "vitest";
import { CAMPUS_FITS_COMMONS } from "../../shared/campusFitsCommons";
import { gridPoint } from "../../shared/grid";
import { buildingWalkSurfaces } from "../../src/world/buildingWalkSurfaces";

const id = "way/544597173";
const massing = CAMPUS_FITS_COMMONS[id]!;
const at = (u: number, w: number) => gridPoint(massing.grid, u, w);
const spec = { id, wall: "brick_peabody", trim: "stone", roof: "flat", floorHeight: 3.53, massing };

it.each([
  { side: "east", route: [[-808.9, 613], [-808.9, 620], [-811.5, 620], [-811.5, 613.45], [-815.05, 613.45]], rise: 2.92 },
  { side: "west", route: [[-831.42, 559.6], [-831.42, 554.2], [-834.3, 554.2], [-834.3, 559.4]], rise: 2.6 },
  { side: "Hank Ingram", route: [[-808.9, 620], [-808.9, 623.3]], rise: 0.32 },
])("keeps the $side stair route walkable through each landing", ({ route, rise }) => {
  const surface = buildingWalkSurfaces([{ id, footprint: [at(-820, 585)], height: 18 }], new Map([[id, spec]]), () => 0);
  const start = surface(...at(route[0]![0]!, route[0]![1]!));
  let last = start;
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1]!, b = route[i]!;
    for (let j = 1; j <= 100; j++) {
      const y = surface(...at(a[0]! + (b[0]! - a[0]!) * j / 100, a[1]! + (b[1]! - a[1]!) * j / 100));
      expect(y - last).toBeGreaterThanOrEqual(-1e-6);
      expect(y - last).toBeLessThan(0.18);
      last = y;
    }
  }
  expect(last - start).toBeCloseTo(rise);
});
