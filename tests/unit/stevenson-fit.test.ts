import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CAMPUS_FITS_ACADEMIC } from "../../shared/campusFitsAcademic";
import { STV_CHEM_VOLUMES, STV_PAVEMENTS, STV_SPIRAL } from "../../shared/fitStevenson";
import { toGrid } from "../../shared/grid";
import { CONFIG } from "../../src/core/config";
import { domeReach } from "../../src/world/ascensionStatue";
import { pointInRing } from "../../src/world/buildingParts";
import { spiralSteps } from "../../src/world/spiralStair";

const complex = CAMPUS_FITS_ACADEMIC["way/544597163"]!;
const inside = (points: readonly [number, number][], u: number, w: number) => pointInRing(u, w, points.map(([a, b]) => [a, b]));

describe("Stevenson Center fit from the walkthrough videos", () => {
  it("extends the library spiral half a turn and opens onto the paved underpass walk", () => {
    const { from, sweep, top, foot, u, w, inner, outer } = STV_SPIRAL;
    const steps = spiralSteps(top, foot, from, sweep);
    expect(sweep).toBe(-289 - 180);
    expect(steps[0]!.y).toBe(top);
    const rise = steps[0]!.y - steps[1]!.y;
    expect(rise).toBeLessThan(CONFIG.student.stepHeight);
    expect(steps.at(-1)!.y - foot).toBeCloseTo(rise);
    const clearance = (top - foot) * 360 / Math.abs(sweep) - 2 * CONFIG.spiralStair.tread - rise;
    expect(clearance).toBeGreaterThan(CONFIG.student.height);

    const angle = (from + sweep) * Math.PI / 180;
    const exitU = u + Math.cos(angle) * (inner + outer) / 2, exitW = w + Math.sin(angle) * (inner + outer) / 2;
    expect(exitW).toBeGreaterThan(w);
    const path = STV_PAVEMENTS.filter(p => p.tone === "paving" && p.y === undefined);
    for (let east = exitW; east < 181; east += 0.2) {
      expect(path.some(p => inside(p.points, exitU, east)), `exit at w=${east}`).toBe(true);
    }
  });

  it("stands the statue on the stair drum", () => {
    const A = CONFIG.ascensionStatue;
    expect([A.grid, A.u, A.w]).toEqual([complex.grid, STV_SPIRAL.u, STV_SPIRAL.w]);
    const drum = Math.max(...STV_CHEM_VOLUMES.filter((v) => v.outline && Math.abs((v.u[0] + v.u[1]) / 2 - A.u) < 0.01 && Math.abs((v.w[0] + v.w[1]) / 2 - A.w) < 0.01).map((v) => v.eave));
    expect(A.y).toBeCloseTo(4.78 + drum, 2); // 4.78 is the base of the complex
  });

  it("keeps all eight library chairs behind the north glass, including slab overhang", () => {
    const glass = complex.slabs!.find(s => s.mirror && s.only === "-u" && s.u[0] === -338)!;
    const chairs = complex.slabs!.filter(s => s.tone === "recYellow" && s.y0! < 0);
    const backs = chairs.filter(s => s.w[1] - s.w[0] > 0.5 && s.h > 0.4);
    expect(backs).toHaveLength(8);
    for (const s of chairs) {
      expect(s.u[0] - CONFIG.massing.slabOver).toBeGreaterThan(glass.u[0]);
      expect(s.w[0] - CONFIG.massing.slabOver).toBeGreaterThan(glass.w[0]);
      expect(s.w[1] + CONFIG.massing.slabOver).toBeLessThan(glass.w[1]);
      expect(s.y0!).toBeGreaterThanOrEqual(glass.y0!);
      expect(s.y0! + s.h + CONFIG.massing.slabOver).toBeLessThan(glass.y0! + glass.h);
    }
  });

  it("opens an arch of the dome toward the bridge and rests its legs on the ring", () => {
    expect(domeReach(0.25)).toBeCloseTo(1 - CONFIG.ascensionStatue.dome.arch);
    expect(domeReach(0.75)).toBeCloseTo(1 - CONFIG.ascensionStatue.dome.arch);
    expect(domeReach(0)).toBe(1);
  });

  it("paves one walk from Chemistry round to the west end of Mathematics", () => {
    const walk = STV_PAVEMENTS.filter((p) => p.tone === "paving");
    const route: [number, number][] = [[-380, 156], [-351, 156], [-324, 156], [-324, 154], [-324, 152], [-324, 140], [-324, 120], [-323.5, 100], [-323.3, 80]];
    for (const [u, w] of route) expect(walk.some((p) => inside(p.points, u, w)), `${u}, ${w}`).toBe(true);
  });

  it("keeps planted trees off that walk", () => {
    for (const [grid, u, w] of CONFIG.trees.planted) {
      if (grid !== 5.5) continue;
      expect(u > -325.4 && u < -322.4 && w > 114 && w < 154, `${u}, ${w}`).toBe(false);
    }
  });

  it("names the two Chemistry entrances", () => {
    const names = complex.doors!.map((d) => d.name);
    expect(names.filter((n) => n === "Stevenson Center Lecture Hall")).toHaveLength(2);
    expect(names).toContain("Chemistry Building");
  });

  it("leaves open lawn where the demolished south tower stood", () => {
    expect(complex.volumes.filter((v) => v.u[1] < -396.5 && v.w[1] < 106.5)).toEqual([]);
    expect((complex.slabs ?? []).filter((s) => s.u[1] < -396.5 && s.w[1] < 106.5)).toEqual([]);
    expect(complex.dome).toBeUndefined();
    const buildings = JSON.parse(readFileSync("public/world/buildings.json", "utf8")) as { id: string; footprint: [number, number][] }[];
    const corners = buildings.find((b) => b.id === "way/544597163")!.footprint.map(([x, z]) => toGrid(5.5, x, z));
    expect(corners.filter(([u, w]) => u < -397 && w < 107)).toEqual([]); // the map outline goes with it
  });
});

describe("Stevenson covered walk", () => {
  it("is wide enough for the student from the mouth to the door at its end", () => {
    const mass = complex;
    const blocked = (u: number, w: number, y: number): boolean => mass.volumes.some((v) => !v.outline && v.u[0] < u && u < v.u[1] && v.w[0] < w && w < v.w[1] && (v.y0 ?? -9) < y && y < v.eave)
      || (mass.slabs ?? []).some((s) => !s.turn && s.u[0] < u && u < s.u[1] && s.w[0] < w && w < s.w[1] && (s.y0 ?? 0) < y && y < (s.y0 ?? 0) + s.h);
    for (let w = 88; w <= 136; w += 0.25) {
      let free = 0, widest = 0;
      for (let u = -392.2; u <= -389.4; u += 0.05) { free = blocked(u, w, 2.4) ? 0 : free + 0.05; widest = Math.max(widest, free); }
      expect(widest, `w ${w}`).toBeGreaterThan(2 * CONFIG.student.radius + 0.4);
    }
    expect(mass.doors!.some((d) => d.u === -389.5 && d.w === 136)).toBe(true);
  });
});
