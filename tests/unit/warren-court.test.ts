import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { gridPoint } from "../../shared/grid";
import { COURT_LINK, COURT_TABLES, ELLISTON_ENTRY, linkGrade } from "../../shared/warrenCourtFit";
import { KISSAM, MOORE, WARREN } from "../../shared/warrenMooreFit";
import { planBuildingEntrances, walkingDoor } from "../../src/world/buildingEntrances";
import { emptyMesh } from "../../src/world/buildingGeometry";
import { buildingWalkSurfaces } from "../../src/world/buildingWalkSurfaces";
import type { BuildingJson, SpecJson } from "../../src/world/buildings";
import { massingSeats } from "../../src/world/outdoorSeats";
import { addWarrenCourt } from "../../src/world/warrenCourt";

const id = "way/782304968";
const specs = JSON.parse(readFileSync("public/world/building-specs.json", "utf8")) as SpecJson[];
const byId = new Map(specs.map((s) => [s.id, s]));
const buildings = JSON.parse(readFileSync("public/world/buildings.json", "utf8")) as BuildingJson[];
const ground = () => 0;
const top = buildingWalkSurfaces(
  buildings.filter((b) => b.id === id),
  byId,
  ground,
);
const position = (u: number, w: number) => gridPoint(WARREN.grid, u, w);

describe("Warren courtyard", () => {
  it("ships the fitted site data used by the mesh and entrance builders", () => {
    expect(byId.get(id)?.massing).toEqual(WARREN);
    expect(byId.get("way/1050096509")?.massing).toEqual(MOORE);
    expect(byId.get("way/1050096510")?.massing).toEqual(KISSAM);
  });

  it("places both Elliston approaches on a walkable surface within the correct door prompt", () => {
    const doors = planBuildingEntrances({ id, massing: WARREN }, 0, [], ground);
    for (const w of [ELLISTON_ENTRY.w, -89.62]) {
      const [x, z] = position(ELLISTON_ENTRY.u - 0.85, w);
      const y = top(x, z);
      const door = walkingDoor(doors, { x, y, z });
      expect(door?.building).toBe(id);
      expect(Math.abs(y - door!.y)).toBeLessThan(0.1);
      expect([door!.x, door!.z]).toEqual(position(ELLISTON_ENTRY.u, w));
    }
  });

  it("keeps the gallery floor continuous between the two glass portals", () => {
    const mesh = emptyMesh();
    addWarrenCourt(mesh, WARREN.grid, 0, "warren");
    const panes = mesh.glass!;
    const [ux, uz] = position(1, 0);
    const [wx, wz] = position(0, 1);
    const [lo, hi] = COURT_LINK.u;
    for (let u = lo; u <= hi; u += 0.2) expect(top(...position(u, -89.5))).toBeCloseTo(linkGrade(u), 5);
    for (const u of [178.56, 186.93]) {
      // A transom is fine, a floor-height pane across the entrance is not.
      for (let i = 0; i < panes.indices.length; i += 3) {
        const points = panes.indices.slice(i, i + 3).map((n) => {
          const x = panes.positions[3 * n]!,
            z = panes.positions[3 * n + 2]!;
          return { u: x * ux + z * uz, w: x * wx + z * wz, y: panes.positions[3 * n + 1]! };
        });
        if (!points.every((p) => Math.abs(p.w - COURT_LINK.w[1]) < 0.01)) continue;
        if (points.every((p) => p.u < u - 0.5) || points.every((p) => p.u > u + 0.5)) continue;
        expect(Math.min(...points.map((p) => p.y)) - linkGrade(u)).toBeGreaterThan(2);
      }
    }
  });

  it("keeps every café chair on the terrace that serves it", () => {
    const seats = massingSeats(WARREN, 0, ground);
    expect(seats.length).toBeGreaterThan(4 * COURT_TABLES.length);
    for (const chair of seats.slice(0, 4 * COURT_TABLES.length)) expect(top(chair.x, chair.z)).toBeCloseTo(chair.y, 4);
  });
});
