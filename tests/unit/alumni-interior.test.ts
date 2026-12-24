import { describe, expect, it } from "vitest";
import { ALUMNI_INTERIOR_PLAN as PLAN, type AlumniRect } from "../../shared/alumniInteriorPlan";
import { LANDMARKS } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../../src/core/config";
import { alumniBlockers, buildAlumniInterior, clipSegment, freeRuns } from "../../src/world/alumniInterior";
import { walkingDoor, type BuildingEntrance } from "../../src/world/buildingEntrances";

type P = readonly [number, number];
const A = CONFIG.alumniInterior;
const R = CONFIG.student.radius;
const zone = (id: string) => PLAN.zones.find((z) => z.id === id)!;
const portal = (id: string) => PLAN.portals.find((p) => p.id === id)!;
const center = (r: AlumniRect): P => [(r.u[0] + r.u[1]) / 2, (r.w[0] + r.w[1]) / 2];
const spawnOf = (id: string): P => [portal(id).spawnU, portal(id).spawnW];

function blockedAt(blockers: readonly AlumniRect[], [u, w]: P, r: number = R): AlumniRect | undefined {
  return blockers.find((b) => u + r > b.u[0] && u - r < b.u[1] && w + r > b.w[0] && w - r < b.w[1]);
}

/** Walk the polyline in 0.1 m steps and report the first spot the player's footprint would hit. */
function firstBlock(blockers: readonly AlumniRect[], route: readonly P[]): string | undefined {
  for (let i = 1; i < route.length; i++) {
    const [a, b] = [route[i - 1]!, route[i]!];
    const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1);
    for (let s = 0; s <= steps; s++) {
      const p: P = [a[0] + ((b[0] - a[0]) * s) / steps, a[1] + ((b[1] - a[1]) * s) / steps];
      const hit = blockedAt(blockers, p);
      if (hit) return `leg ${i} at (${p[0].toFixed(2)}, ${p[1].toFixed(2)}) hits u ${hit.u.join("..")} w ${hit.w.join("..")}`;
    }
  }
  return undefined;
}

describe("Alumni Hall level 1 interior", () => {
  it("has the public rooms, sealed offices and stays under the 50k triangle interior budget", () => {
    expect(PLAN.zones.map((z) => z.id).sort()).toEqual(["bistro", "grad", "hallEast", "hallWest", "lounge"]);
    expect(PLAN.walls.length).toBeLessThan(120); // straight lines, not traced pixels
    expect(PLAN.closedDoors.length).toBeGreaterThanOrEqual(12);
    expect(PLAN.portals).toHaveLength(7);
    // The lounge is the 1,791 SF room on the plan; the fitted floor should be within 10 percent.
    const lounge = zone("lounge");
    const area = (lounge.u[1] - lounge.u[0]) * (lounge.w[1] - lounge.w[0]);
    expect(area / (1791 * 0.0929)).toBeGreaterThan(0.9);
    expect(area / (1791 * 0.0929)).toBeLessThan(1.1);

    const built = buildAlumniInterior();
    const tris = [built.solid, built.detail, built.glass, built.glow, built.clear!, built.shutter!.mesh, built.decals!.mesh]
      .reduce((count, mesh) => count + mesh.indices.length / 3, 0);
    expect(tris).toBeGreaterThan(5000);
    expect(tris).toBeLessThan(50000);
    expect(built.lights.length).toBeLessThanOrEqual(10);
  });

  it("fits inside the exterior shell from the building spec", () => {
    const massing = LANDMARKS["Alumni Hall"]!.massing!;
    const u = massing.volumes.flatMap((v) => v.u), w = massing.volumes.flatMap((v) => v.w);
    for (const z of PLAN.zones) {
      expect(z.u[0]).toBeGreaterThan(Math.min(...u) - 0.5);
      expect(z.u[1]).toBeLessThan(Math.max(...u) + 0.5);
      expect(z.w[0]).toBeGreaterThan(Math.min(...w) - 0.5);
      expect(z.w[1]).toBeLessThan(Math.max(...w) + 0.5);
    }
  });

  it("can walk from every arrival to every public room", () => {
    const blockers = alumniBlockers();
    const isl = PLAN.features.boothIsland;
    const southAisle = isl.u[0] - 0.9, northAisle = isl.u[1] + 0.9;
    const [loungeA, loungeB, westAisle, eastAisle] = [
      PLAN.openDoors[0]!, PLAN.openDoors[1]!, ...PLAN.openDoors.filter((d) => d.u[0] < isl.u[0] && Math.abs((d.w[0] + d.w[1]) / 2) < 12),
    ].map(center) as [P, P, P, P];
    const gradDoor = center(PLAN.openDoors.find((d) => d.u[0] < isl.u[0] && d.w[0] > 14)!);
    const west = zone("hallWest"), east = zone("hallEast"), lounge = zone("lounge"), grad = zone("grad");
    const routes: Record<string, P[]> = {
      "bistro between chair rows and out beside the display": [
        [center(isl)[0], isl.w[1] + 0.4], [center(isl)[0], isl.w[0] + 2.14],
        [isl.u[1] + 0.9, isl.w[0] + 2.14], [northAisle, isl.w[1] + 0.4],
      ],
      "west lawn door to lounge": [spawnOf("lawnWest"), [loungeA[0], west.w[0] + 1.5], loungeA, [loungeA[0], lounge.w[1] - 1.2]],
      "lounge second door": [[loungeB[0], lounge.w[1] - 1.2], loungeB, [loungeB[0], west.w[0] + 1.5]],
      "lounge west door to center": [spawnOf("loungeWest"), [spawnOf("loungeWest")[0], lounge.w[1] - 1.2]],
      "west hall along the bistro aisle to the east hall": [
        spawnOf("lawnWest"), [westAisle[0], westAisle[1] - 1], westAisle, [southAisle, westAisle[1] + 1], [southAisle, eastAisle[1] - 1], eastAisle, [eastAisle[0], east.w[0] + 1.0],
      ],
      "center lawn door into the aisle": [spawnOf("lawnCenter"), [southAisle, spawnOf("lawnCenter")[1]]],
      "Kirkland door around the booths": [spawnOf("kirkland"), [northAisle, isl.w[1] + 0.4], [southAisle, isl.w[1] + 0.4]],
      "east hall into the graduate school": [spawnOf("lawnEast"), [gradDoor[0], east.w[1] - 1.0], gradDoor, [gradDoor[0], grad.w[0] + 1.0]],
    };
    for (const [name, route] of Object.entries(routes)) expect(firstBlock(blockers, route), name).toBeUndefined();
  });

  it("encloses the glass-side cafe corner and keeps the viewing window glazed", () => {
    const { boothIsland: island } = PLAN.features;
    const blockers = alumniBlockers();
    expect(blockedAt(blockers, [island.u[0] + 0.06, island.w[0] + 1.35], 0.02)).toBeDefined();
    expect(blockedAt(blockers, [island.u[1] - 0.26, island.w[0] + 0.21], 0.02)).toBeDefined();
    const window = PLAN.passes.find(r => r.w[1] - r.w[0] > 1)!;
    const [x, z] = gridPoint(PLAN.grid, ...center(window));
    const clear = buildAlumniInterior().clear!.positions;
    expect(clear.some((v, i) => i % 3 === 0 && Math.hypot(v - x, clear[i + 2]! - z) < 1.26)).toBe(true);
  });

  it("works the serving hatch only from right behind the staff counter and lifts it clear of the counter", () => {
    const { target, lift, mesh, initiallyOpen } = buildAlumniInterior().shutter!;
    expect(initiallyOpen).toBe(true);
    const pass = PLAN.passes.find(r => r.u[1] - r.u[0] > 1)!;
    const [u, w] = center(pass);
    const near = (offset: number, y = Number(A.elevation)) => {
      const [x, z] = gridPoint(PLAN.grid, u, w + offset);
      return walkingDoor([target], { x, y, z }, A.cafe.hatchReach);
    };
    // The counter behind the hatch holds a player about 1.1 m off it.
    const atCounter = PLAN.features.servery.w[0] + 0.58 + CONFIG.student.radius - w;
    expect(near(atCounter)).toBe(target);
    expect(near(atCounter + 0.4)).toBeUndefined();
    expect(near(-1)).toBeUndefined();
    expect(near(-0.1)).toBeUndefined();
    expect(near(atCounter, A.elevation + A.levels["2"])).toBeUndefined();
    const heights = mesh.positions.filter((_, i) => i % 3 === 1);
    expect(Math.min(...heights)).toBeCloseTo(pass.sill);
    expect(Math.max(...heights)).toBeCloseTo(pass.head);
    expect(Math.min(...heights) + lift).toBeCloseTo(pass.head);
  });

  it("drops the player inside the door nearest the one used outside and lets them leave", () => {
    const massing = LANDMARKS["Alumni Hall"]!.massing!;
    const built = buildAlumniInterior();
    const outside = [...(massing.doors ?? []), ...(massing.archDoors ?? [])];
    expect(outside.length).toBe(7);
    const expected = ["lawnCenter", "lawnWest", "lawnEast", "loungeWest", "terrace", "gradEast", "kirkland"];
    outside.forEach((d, i) => {
      const [x, z] = gridPoint(PLAN.grid, d.u, d.w);
      const door: BuildingEntrance = { building: A.buildingId, x, z, y: 2.2, nx: 0, nz: 1, width: 1.5, height: 2.7 };
      const arrival = built.spawn(door);
      const want = portal(expected[i]!);
      const [sx, sz] = gridPoint(PLAN.grid, want.spawnU, want.spawnW);
      expect(Math.hypot(arrival.x - sx, arrival.z - sz), `door ${i}`).toBeLessThan(1e-6);
      expect(arrival.y).toBe(A.elevation);
    });
    for (const [i, p] of PLAN.portals.entries()) {
      const s = p.flip ? -1 : 1;
      const [iu, iw] = p.axis === "u" ? [p.at[0] + s * 0.6, p.at[1]] : [p.at[0], p.at[1] + s * 0.6];
      const [x, z] = gridPoint(PLAN.grid, iu, iw);
      expect(walkingDoor(built.exits, { x, y: A.elevation, z }), p.id).toBe(built.exits[i]);
    }
  });

  it("comes out of a different outside door for each inside exit", () => {
    const massing = LANDMARKS["Alumni Hall"]!.massing!;
    const built = buildAlumniInterior();
    const doors = [...(massing.doors ?? []), ...(massing.archDoors ?? [])].map((d): BuildingEntrance => {
      const [x, z] = gridPoint(PLAN.grid, d.u, d.w);
      return { building: A.buildingId, x, z, y: d.y, nx: 0, nz: 1, width: 1.5, height: 2.7 };
    });
    const out = built.exits.map((e) => built.outsideFor!(e, doors)!);
    expect(new Set(out).size).toBe(PLAN.portals.length);
    // And going back in by that door lands beside the exit just used.
    out.forEach((d, i) => {
      const [x, z] = gridPoint(PLAN.grid, PLAN.portals[i]!.spawnU, PLAN.portals[i]!.spawnW);
      expect(Math.hypot(built.spawn(d).x - x, built.spawn(d).z - z), PLAN.portals[i]!.id).toBeLessThan(1e-6);
    });
  });

  it("clips and splits spans for the ceiling ribs and wall paneling", () => {
    const r: AlumniRect = { u: [0, 4], w: [0, 2] };
    expect(clipSegment([-1, -1], [5, 5], r)).toEqual([[0, 0], [2, 2]]);
    expect(clipSegment([5, 0], [6, 1], r)).toBeUndefined();
    expect(freeRuns(0, 10, [[2, 3], [2.5, 4], [9.9, 11]])).toEqual([[0, 2], [4, 9.9]]);
  });
});
