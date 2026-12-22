import type { WallBand } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { detailOf, emptyMesh, type MeshData, type V } from "./buildingGeometry";
import { face } from "./buildingMasonry";
import { addBox } from "./buildingParts";
import { addBeam } from "./interiorParts";

const B = CONFIG.massing.wallBands;
const RAD = Math.PI / 180;

/** Rows of glazing along a run of walls. Outside is on the left of each path, see Massing.wallBands. */
export function addWallBands(roofs: MeshData, grid: number, bands: readonly WallBand[], baseY: number): void {
  const detail = detailOf(roofs), glass = roofs.glass ??= emptyMesh();
  for (const band of bands) {
    const tint = B.glass[band.glass], frame = B.frame[band.frame];
    const last = band.closed ? band.path.length : band.path.length - 1;
    for (let i = 0; i < last; i++) {
      const [u0, w0] = band.path[i]!, [u1, w1] = band.path[(i + 1) % band.path.length]!;
      const len = Math.hypot(u1 - u0, w1 - w0);
      if (len < B.minRun) continue;
      const du = (u1 - u0) / len, dw = (w1 - w0) / len;
      const [nx, nz] = gridPoint(grid, dw, -du);
      const at = (s: number, y: number, out: number): V => {
        const [x, z] = gridPoint(grid, u0 + du * s + dw * out, w0 + dw * s - du * out);
        return [x, baseY + y, z];
      };
      const pane = (mesh: MeshData, a: number, b: number, low: number, high: number, out: number, color: readonly number[]): void =>
        face(mesh, [at(a, low, out), at(b, low, out), at(b, high, out), at(a, high, out)], [nx, 0, nz], color);
      const count = band.bays ? Math.floor((len + B.minRun) / band.bays.every) : 1;
      const every = band.bays ? len / Math.max(1, count) : len;
      const width = band.bays ? Math.min(band.bays.width, every - 0.2) : len;
      const runs = Array.from({ length: count }, (_, k) => every * (k + 0.5)).flatMap((mid) =>
        (band.bays?.at ?? [0]).map((off): [number, number] => [mid + off - width / 2, mid + off + width / 2]));
      for (const y of band.y) for (const [a, b] of runs) {
        const top = y + band.h;
        pane(detail, a, b, y, top, B.proud, B.back);
        pane(glass, a, b, y, top, B.proud * 2, tint);
        const lights = Math.max(1, Math.round((b - a) / band.pitch));
        for (let k = 0; k <= lights; k++) {
          const s = a + (b - a) * k / lights;
          if (band.panels && k < lights && k % band.panels === 0) pane(detail, s, s + (b - a) / lights, y, top, B.proud * 2.4, B.panel);
          const [x, base, z] = at(s, y, B.proud * 2);
          addBox(detail, x, base, z, B.mullion, band.h, B.mullion, grid * RAD + Math.atan2(dw, du), frame);
        }
        for (const h of [0, ...(band.rails ?? []), band.h]) {
          const p = (s: number): [number, number, number] =>
            [u0 + du * s + dw * B.proud * 2, w0 + dw * s - du * B.proud * 2, baseY + y + h];
          addBeam(detail, grid, p(a), p(b), B.rail, B.mullion, frame);
        }
      }
    }
  }
}
