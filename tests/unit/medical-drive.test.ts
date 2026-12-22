import { CHILDRENS_HOSPITAL } from "../../shared/fitChildrensHospital";
import { AYERS_DOORS, AYERS_VOLUMES } from "../../shared/fitAyersTower";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { specFor } from "../../shared/buildingSpecs";
import { MCTYEIRE } from "../../shared/fitMcTyeire";
import { STUDENT_WELLBEING } from "../../shared/fitStudentWellbeing";
import {
  CLINIC,
  EAST_GARAGE,
  EAST_NORTH,
  EAST_SOUTH,
  HOSPITAL,
  clinicLinks,
  eastArc,
  hospitalLinks,
  hospitalPiers,
} from "../../shared/fitMedicalDrive";
import { gridPoint, toGrid } from "../../shared/grid";
import { emptyMesh, type Pt } from "../../src/world/buildingGeometry";
import { buildingWalkSurfaces } from "../../src/world/buildingWalkSurfaces";
import { addMedicalDrive } from "../../src/world/medicalDrive";

describe("Medical Center Drive", () => {
  it("puts all seven spans across both edges of the mapped drive with room for vehicles", () => {
    const paths: { id: string; width: number; points: Pt[] }[] = JSON.parse(readFileSync("public/world/paths.json", "utf8"));
    const drive = paths.find((p) => p.id === "way/750333729")!;
    expect(drive.width).toBeCloseTo(10.8);
    expect([...hospitalLinks, ...clinicLinks]).toHaveLength(7);
    for (const [owner, links] of [
      [HOSPITAL, hospitalLinks],
      [CLINIC, clinicLinks],
    ] as const) {
      const line = drive.points.map((p) => toGrid(owner.grid, ...p));
      for (const [u, underside, width, west, east] of links) {
        for (const x of [u - width / 2, u + width / 2]) {
          const i = line.findIndex(([a], k) => a > x && k > 0 && line[k - 1]![0] <= x);
          expect(i).toBeGreaterThan(0);
          const [a, b] = line[i - 1]!,
            [c, d] = line[i]!;
          const w = b + ((d - b) * (x - a)) / (c - a);
          expect(west).toBeLessThan(w - drive.width / 2);
          expect(east).toBeGreaterThan(w + drive.width / 2);
        }
        expect(underside).toBeGreaterThan(5);
      }
    }
  });

  it("retains the open vehicle bays between piers and the glazed wall", () => {
    for (const u of hospitalPiers.slice(1)) {
      expect(HOSPITAL.volumes.some((v) => v.u[0] < u - 4 && u - 4 < v.u[1] && v.w[0] < 198 && v.w[1] > 198 && (v.y0 ?? 0) < 4.8)).toBe(
        false,
      );
    }
    const corner = eastArc(19.5);
    expect(corner[0]).toEqual([-600.6, 227.5]);
    expect(corner.at(-1)).toEqual([-581.1, 247]);
    for (const [u, w] of corner) expect(Math.hypot(u + 600.6, w - 247)).toBeCloseTo(19.5);
  });

  it("keeps glazing separate from opaque shells and checks every generated index", () => {
    for (const mass of [HOSPITAL, CLINIC, EAST_GARAGE, EAST_NORTH, EAST_SOUTH, CHILDRENS_HOSPITAL]) {
      const mesh = emptyMesh();
      addMedicalDrive(mesh, mass, -0.44, () => 0.28);
      const panes = mesh.glass!;
      expect(panes.indices.length).toBeGreaterThan(0);
      expect(panes.colors.every((x, i) => i % 4 !== 3 || (x > 0 && x < 1))).toBe(true);
      for (const layer of [mesh, mesh.detail!, panes]) {
        expect(layer.positions.every(Number.isFinite)).toBe(true);
        expect(layer.positions.length).toBe(layer.normals.length);
        expect(layer.indices.every((i) => i >= 0 && i < layer.positions.length / 3)).toBe(true);
      }
    }
  });
});

describe("Jim Ayers Tower", () => {
  const inside = (u: number, w: number, y: number) => AYERS_VOLUMES.some((v) => v.u[0] < u && u < v.u[1] && v.w[0] < w && w < v.w[1] && (v.y0 ?? 0) < y && y < v.eave);

  it("is an L with the lobby corner open above its roof", () => {
    expect(inside(-775, 230, 50)).toBe(true); // Medical Center Drive wing
    expect(inside(-775, 260, 50)).toBe(true); // 21st Avenue wing
    expect(inside(-757, 252, 50)).toBe(false);
    expect(inside(-757, 252, 9)).toBe(true); // lobby
  });

  it("keeps the drop-off in front of the lobby door clear", () => {
    const door = AYERS_DOORS.find((d) => !d.flip)!;
    for (let w = door.w + 0.6; w < 285; w += 1) expect(inside(door.u + 5, w, 8), `w ${w}`).toBe(false);
    const buildings = JSON.parse(readFileSync("public/world/buildings.json", "utf8")) as { id: string }[];
    expect(buildings.some((b) => b.id === "way/370608817")).toBe(false); // the older block on the site
  });
});

describe("McTyeire and the Center for Student Wellbeing", () => {
  it("connects all five entrances to their porches or ramps", () => {
    for (const [id, name, mass, openings, doors] of [
      ["way/261715430", "McTyeire Hall", MCTYEIRE, 260, 3],
      ["way/544597159", "Center for Student Wellbeing", STUDENT_WELLBEING, 24, 2],
    ] as const) {
      const spec = specFor({ id, name, area: 900, lat: 36.144, lon: -86.803 });
      expect(spec.massing).toBe(mass);
      expect(mass.featureWindows).toHaveLength(openings);
      expect(mass.doors).toHaveLength(doors);
      const { u, w } = mass.doors![0]!;
      const floor = buildingWalkSurfaces(
        [{ id, name, footprint: [gridPoint(mass.grid, u, w)], height: 14 }],
        new Map([[id, spec]]),
        () => 0,
      );
      for (const door of mass.doors!) {
        const alongW = door.axis === "w";
        const height = floor(...gridPoint(mass.grid, door.u + (alongW ? 0 : 0.05), door.w + (alongW ? 0.05 : 0)));
        expect(height).toBeCloseTo(door.y, 2);
      }
    }
  });
});
