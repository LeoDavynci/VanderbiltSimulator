import type { PanelWall } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { detailOf, emptyMesh, type MeshData, type V } from "./buildingGeometry";
import { face } from "./buildingMasonry";

const B = CONFIG.massing.panelWalls;

/** Flat faces have one normal each: turn the plane of three points toward the outside. */
function facing([a, b, c]: readonly V[], out: V): V {
  const p = [b![0] - a![0], b![1] - a![1], b![2] - a![2]] as const, q = [c![0] - a![0], c![1] - a![1], c![2] - a![2]] as const;
  const n: V = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  const s = (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? -1 : 1) / Math.hypot(...n);
  return [n[0] * s, n[1] * s, n[2] * s];
}

/** Precast wall panels whose windows lie at the bottom of a faceted funnel. Outside is on the left of the path, see Massing.panelWalls. */
export function addPanelWalls(roofs: MeshData, grid: number, walls: readonly PanelWall[], baseY: number): void {
  const wall = detailOf(roofs), glass = roofs.glass ??= emptyMesh();
  for (const { path: [[u0, w0], [u1, w1]], foot, top, sills, first, pitch, count, window: [width, height], depth, blind = [] } of walls) {
    const len = Math.hypot(u1 - u0, w1 - w0), du = (u1 - u0) / len, dw = (w1 - w0) / len;
    const [nx, nz] = gridPoint(grid, dw, -du), out: V = [nx, 0, nz];
    const at = (s: number, y: number, back = 0): V => {
      const [x, z] = gridPoint(grid, u0 + du * s - dw * back, w0 + dw * s + du * back);
      return [x, baseY + y, z];
    };
    const flat = (points: readonly V[], color: readonly number[]): void => {
      for (let i = 1; i + 1 < points.length; i++) { const part = [points[0]!, points[i]!, points[i + 1]!]; face(wall, part, facing(part, out), color); }
    };
    const line = (a: number, b: number, y0: number, y1: number): void => face(wall, [at(a, y0, -B.proud), at(b, y0, -B.proud), at(b, y1, -B.proud), at(a, y1, -B.proud)], out, B.joint);
    const half = width / 2, low = pitch / 2 - B.rib / 2, high = half + B.head; // half widths of the funnel mouth at its foot and at its head
    let from = foot;
    sills.forEach((sill, row) => {
      const y0 = sill - B.drop, y1 = sill + height + B.head;
      flat([at(0, from), at(len, from), at(len, y0), at(0, y0)], B.face);
      if (row) line(0, len, (from + y0) / 2 - B.line / 2, (from + y0) / 2 + B.line / 2);
      from = y1;
      for (let k = 0; k <= count; k++) { // the ribs between the funnels, and the wall ends
        const c = first + k * pitch, a = k ? c - pitch : 0;
        flat([at(k ? a + low : 0, y0), at(k < count ? c - low : len, y0), at(k < count ? c - high : len, y1), at(k ? a + high : 0, y1)], B.face);
      }
      for (let k = 0; k < count; k++) {
        const c = first + k * pitch, y = sill + height;
        const pane = [at(c - half, sill, depth), at(c + half, sill, depth), at(c + half, y, depth), at(c - half, y, depth)] as const;
        if (blind.includes(k)) face(wall, pane, out, B.blind);
        else { face(wall, pane, out, B.back); face(glass, pane.map((_, i) => at(c + (i === 0 || i === 3 ? -half : half), i < 2 ? sill : y, depth - B.proud)), out, B.glass[(k * 5 + row * 3) % B.glass.length]!, () => [-B.calm, 0]); }
        flat([pane[0], pane[1], at(c + low, y0), at(c - low, y0)], B.face);
        flat([pane[3], pane[0], at(c - low, y0), at(c - high, y1)], B.face);
        flat([pane[2], pane[1], at(c + low, y0), at(c + high, y1)], B.face);
        flat([pane[3], pane[2], at(c + high, y1), at(c - high, y1)], B.face);
      }
    });
    flat([at(0, from), at(len, from), at(len, top), at(0, top)], B.face);
    for (let k = 0; k <= count; k++) { const s = first + (k - 0.5) * pitch; line(s - B.line / 2, s + B.line / 2, foot, top); }
  }
}
