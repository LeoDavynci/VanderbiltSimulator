import { expect, it } from "vitest";
import { CAMPUS_FITS_ACADEMIC } from "../../shared/campusFitsAcademic";
import { emptyMesh } from "../../src/world/buildingGeometry";
import { addWallBands } from "../../src/world/wallBands";

const esb = CAMPUS_FITS_ACADEMIC["way/461630342"]!;

it("keeps each of the 11 stacks of four windows inside one chord of the brick bow", () => {
  const cuts = esb.windowCuts!.filter((c) => c.u > -604 && c.w < -176); // the Garland side only
  const stacks = new Set(cuts.map((c) => c.w));
  expect(stacks.size).toBe(11);
  for (const w of stacks) {
    const rows = cuts.filter((c) => c.w === w).sort((a, b) => a.y - b.y);
    expect(rows).toHaveLength(4);
    expect(rows[3]!.height).toBeGreaterThan(2 * rows[2]!.height);
    for (const c of rows) {
      // addWalls skips the cut if either jamb falls on or beyond a corner.
      const fits = esb.volumes.some((v) => v.solidWall === "brick" && c.y > (v.y0 ?? 0) && c.y + c.height < v.eave &&
        v.outline?.some(([u0, w0], i, ring) => {
          const [u1, w1] = ring[(i + 1) % ring.length]!;
          const du = u1 - u0, dw = w1 - w0, len = Math.hypot(du, dw);
          const across = ((c.u - u0) * dw - (c.w - w0) * du) / len;
          const along = ((c.u - u0) * du + (c.w - w0) * dw) / len;
          return Math.abs(across) < 0.001 && Math.min(along, len - along) > c.width / 2;
        }));
      expect(fits, `window at w ${w}, y ${c.y}`).toBe(true);
    }
  }
});

it("keeps every Highland window inside the wall it is cut from", () => {
  const south = esb.windowCuts!.filter((c) => c.u < -634);
  expect(south.length).toBeGreaterThan(60);
  for (const c of south) expect(esb.volumes.some((v) => c.y > (v.y0 ?? 0) && c.y + c.height < v.eave && v.outline?.some(([u0, w0], i, ring) => {
    const [u1, w1] = ring[(i + 1) % ring.length]!, du = u1 - u0, dw = w1 - w0, len = Math.hypot(du, dw);
    const along = ((c.u - u0) * du + (c.w - w0) * dw) / len;
    return Math.abs((c.u - u0) * dw - (c.w - w0) * du) / len < 0.001 && Math.min(along, len - along) > c.width / 2;
  })), `window at w ${c.w}, y ${c.y}`).toBe(true);
});

it("alternates glazing across the Wond'ry while preserving the unmodified glass defaults", () => {
  const band = esb.wallBands!.find((b) => Array.isArray(b.glass))!;
  const mesh = emptyMesh();
  const path: [number, number][] = [[0, 0], [0, 4 * band.pitch]];
  addWallBands(mesh, esb.grid, [{ ...band, path }], 0);
  const panes = mesh.glass!;
  expect(panes.indices).toHaveLength(4 * 6);
  expect(panes.colors.slice(0, 4)).not.toEqual(panes.colors.slice(16, 20));
  expect(panes.uvs[0]).toBe(-band.calm!);
  const plain = emptyMesh();
  addWallBands(plain, esb.grid, [{ ...band, path, glass: "teal", calm: undefined }], 0);
  expect(plain.glass!.indices).toHaveLength(6);
  expect(plain.glass!.uvs.every((u) => u === 0)).toBe(true);
});
