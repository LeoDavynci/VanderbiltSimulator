import type { WallBand } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { detailOf, emptyMesh, type MeshData, type V } from "./buildingGeometry";
import { face } from "./buildingMasonry";

const B = CONFIG.massing.wallBands;

/** Rows of glazing along a run of walls. Outside is on the left of each path, see Massing.wallBands. */
export function addWallBands(roofs: MeshData, grid: number, bands: readonly WallBand[], baseY: number): void {
  const detail = detailOf(roofs), glass = roofs.glass ??= emptyMesh();
  for (const band of bands) {
    const frame = B.frame[band.frame], { calm, glass: tint, lean, grade = 0 } = band;
    const glassUV = calm ? (): [number, number] => [-calm, 0] : undefined;
    const last = band.closed ? band.path.length : band.path.length - 1;
    for (let i = 0; i < last; i++) {
      const [u0, w0] = band.path[i]!, [u1, w1] = band.path[(i + 1) % band.path.length]!;
      const len = Math.hypot(u1 - u0, w1 - w0);
      if (len < B.minRun) continue;
      const du = (u1 - u0) / len, dw = (w1 - w0) / len;
      const [nx, nz] = gridPoint(grid, dw, -du);
      const at = (s: number, level: number, proud: number): V => {
        const y = level + s * grade, out = lean ? proud - Math.max(0, y - lean.foot) * lean.rate : proud;
        const [x, z] = gridPoint(grid, u0 + du * s + dw * out, w0 + dw * s - du * out);
        return [x, baseY + y, z];
      };
      const pane = (mesh: MeshData, a: number, b: number, low: number, high: number, out: number, color: readonly number[]): void => {
        const tilt = lean && low >= lean.foot ? lean.rate : 0, unit = Math.hypot(1, tilt);
        face(mesh, [at(a, low, out), at(b, low, out), at(b, high, out), at(a, high, out)], [nx / unit, tilt / unit, nz / unit], color, mesh === glass ? glassUV : undefined);
      };
      const count = band.bays ? Math.floor((len + B.minRun) / band.bays.every) : 1;
      const every = band.bays ? len / Math.max(1, count) : len;
      const width = band.bays ? Math.min(band.bays.width, every - 0.2) : len;
      const runs = Array.from({ length: count }, (_, k) => every * (k + 0.5)).flatMap((mid) =>
        (band.bays?.at ?? [0]).map((off): [number, number] => [mid + off - width / 2, mid + off + width / 2]));
      band.y.forEach((y, row) => {
        for (const [a, b] of runs) {
          const top = y + band.h, m = (band.bar ?? B.mullion) / 2, r = (band.bar ?? B.rail) / 2;
          if (band.surround) { const t = band.surround; pane(detail, a - t.side, b + t.side, y - t.sill, top + t.head, B.proud * 0.7, CONFIG.massing.tones[t.tone]); }
          pane(detail, a, b, y, top, B.proud, band.ribs ? B.ribs.sheet : B.back);
          const lights = Math.max(1, Math.round((b - a) / band.pitch));
          if (band.open || band.ribs) { /* the back shows */ }
          else if (Array.isArray(tint)) {
            const step = (b - a) / lights;
            for (let k = 0; k < lights; k++) pane(glass, a + k * step, a + (k + 1) * step, y, top, B.proud * 2, B.glass[tint[(k + row * 2 + i) % tint.length]!]);
          } else pane(glass, a, b, y, top, B.proud * 2, B.glass[tint]);
          if (band.panels) for (let k = 0; k < lights; k += band.panels) {
            const from = a + (b - a) * k / lights;
            pane(detail, from, from + (b - a) / lights, y, top, B.proud * 2.4, band.accents ? B.accents[(row + k) % B.accents.length]! : B.panel);
          }
          if (band.plain) continue;
          // Bars are flat strips in front of the glass. A box for each one cost six times as much and looked the same from the street.
          for (let k = 0; k <= lights; k++) {
            const s = a + (b - a) * k / lights;
            pane(detail, s - m, s + m, y, top, B.proud * 3, band.ribs ? B.ribs.line : frame);
          }
          if (band.ribs) continue;
          for (const h of [0, ...(band.rails ?? []), band.h]) pane(detail, a - m, b + m, y + h - r, y + h + r, B.proud * 3.2, frame);
        }
      });
    }
  }
}
