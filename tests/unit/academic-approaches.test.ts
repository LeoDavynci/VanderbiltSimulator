import { describe, expect, it } from "vitest";
import { CAMPUS_FITS_ACADEMIC } from "../../shared/campusFitsAcademic";
import { SCARRITT } from "../../shared/fitScarritt";
import { OLD_GYM_FIT } from "../../shared/fitOldGym";
import { VAUGHN } from "../../shared/fitVaughn";
import { CONFIG } from "../../src/core/config";
import { gridPoint } from "../../shared/grid";
import { planBuildingEntrances, walkingDoor } from "../../src/world/buildingEntrances";
import { buildingWalkSurfaces } from "../../src/world/buildingWalkSurfaces";
import { entranceObstacles } from "../../src/world/buildings";

describe("academic exterior approaches", () => {
  it.each([-174.1, -133.4])("leaves the Scarritt sidewalk at u=%s open beneath the link", (u) => {
    const id = "way/558056302";
    const point = (w: number) => gridPoint(SCARRITT.grid, u, w);
    const spec = { id, wall: "stone_owen_plain", trim: "stone", roof: "gable", floorHeight: 4, massing: SCARRITT };
    const blocked = entranceObstacles([{ id, footprint: [point(582)], height: 10 }], new Map([[id, spec]]), () => 0);
    for (let w = 574; w <= 590; w += 0.5) {
      expect(blocked(...point(w), 2)).toBe(false);
      expect(blocked(...point(w), 3.9)).toBe(false);
    }
    expect(blocked(...point(582), 6)).toBe(true);
  });

  it("joins the Vaughn porch ramp to the deck at the door elevation", () => {
    const id = "way/544597162";
    const point = (u: number) => gridPoint(VAUGHN.grid, u, 307.9);
    const spec = { id, wall: "brick_benson_plain", trim: "stone", roof: "gable", floorHeight: 4, massing: VAUGHN };
    const surface = buildingWalkSurfaces([{ id, footprint: [point(-55.4)], height: 13 }], new Map([[id, spec]]), () => 0);
    const [x, z] = point(-54.4);
    const y = surface(x, z);
    const doors = planBuildingEntrances({ id, massing: VAUGHN }, 0, [], () => 0);
    expect(walkingDoor(doors, { x, y, z })?.y).toBeCloseTo(y);
    expect(surface(...point(-52.88))).toBeCloseTo(surface(...point(-52.92)));
  });

  it("climbs from the Stevenson plaza to both MRB III west doors", () => {
    const id = "way/544597154", massing = CAMPUS_FITS_ACADEMIC[id]!;
    const base = -5.049, plaza = 4.772 + 1.5 + CONFIG.massing.checkerH;
    const spec = { id, wall: "concrete_mrb", trim: "stone", roof: "flat", floorHeight: 4, massing };
    const surface = buildingWalkSurfaces([{ id, footprint: [gridPoint(massing.grid, -377, 196)], height: 42 }],
      new Map([[id, spec]]), () => base);
    const doors = planBuildingEntrances({ id, massing }, base, [], () => base);
    expect(doors).toHaveLength(2);
    for (const u of [-379, -376.3]) {
      let y = plaza;
      for (let i = 0; i <= 34; i++) {
        const [x,z] = gridPoint(massing.grid, u, 192.1 + i * 0.1);
        const next = surface(x, z);
        expect(next - y).toBeGreaterThanOrEqual(-0.001);
        expect(next - y).toBeLessThan(0.18);
        y = next;
      }
      const [x,z] = gridPoint(massing.grid, u, 195.5);
      expect(walkingDoor(doors, { x, y, z })?.y).toBeCloseTo(y);
    }
  });

  // World elevations sampled at walking height after path grading, not the raw LiDAR heights.
  it.each([
    ["way/544597163", 4.78, -373.05, 101.07, 6.41],
    ["way/544597163", 4.78, -390.45, 86.3, 6.28],
    ["way/544597163", 4.78, -390.45, 90.96, 6.25],
    ["way/544597163", 4.78, -375, 155.55, 6.29],
    ["way/544597263", 1.47, -355.9, 188.12, 1.55],
    ["way/544597263", 1.47, -355.9, 192.88, 1.55],
    ["way/544597263", 1.47, -342.1, 195.05, 1.55],
    ["way/544413713", 6.24, -306.35, 126.92, 6.2],
    ["way/544597163", 4.77, -393.05, 92.77, 6.24],
    ["way/544413713", 5.98, -306.31, 132.1, 6.47],
    ["way/544413713", 5.98, -306.30, 137.3, 6.47],
  ] as const)("keeps the Stevenson entry at %s above the graded walk (%s, %s, %s)", (id, base, u, w, y) => {
    const massing = CAMPUS_FITS_ACADEMIC[id]!;
    const doors = planBuildingEntrances({ id, massing }, base, [], () => y);
    const [x, z] = gridPoint(massing.grid, u, w);
    const door = walkingDoor(doors, { x, y, z });
    expect(door?.building).toBe(id);
    expect(Math.abs(door!.y - y)).toBeLessThan(0.2);
  });

  it("keeps the Old Gym lawn door frame and stair rails clear of the long wall", () => {
    const stair = OLD_GYM_FIT.stairs![0]!;
    const door = OLD_GYM_FIT.doors!.find(d => d.u === stair.u && d.w === stair.w)!;
    const half = Math.max(door.width / 2 + CONFIG.massing.archDoor.frame, stair.width / 2);
    expect(door.w - half / Math.SQRT2).toBeGreaterThan(OLD_GYM_FIT.volumes[0]!.w[1]);
    const run = (stair.landing! + (stair.risers! - 1) * stair.tread!) / Math.SQRT2;
    expect(OLD_GYM_FIT.walks![0]!.points[0]).toEqual([door.u + run, door.w + run]);
  });

  it.each([
    ["way/544597264", OLD_GYM_FIT, -138, -93.77],
    ["relation/7779786", CAMPUS_FITS_ACADEMIC["relation/7779786"]!, 202.25, 115.9],
  ] as const)("joins the new stair to the door on %s", (id, massing, u, w) => {
    const at = (a: number, b: number) => gridPoint(massing.grid, a, b);
    const building = { id, footprint: [at(u, w)], height: 10 };
    const spec = { id, wall: "brick_red", trim: "stone", roof: "flat", floorHeight: 3, massing };
    const surface = buildingWalkSurfaces([building], new Map([[id, spec]]), () => 0);
    const doors = planBuildingEntrances({ id, massing }, 0, [], () => 0);
    const [x, z] = at(u, w);
    const y = surface(x, z);
    const door = walkingDoor(doors, { x, y, z });
    expect(door?.building).toBe(id);
    expect(y).toBeCloseTo(door!.y);
  });
});
