// The east end of Kissam seen from the residence court. The lower panels
// stop at the patio entrance. The two upper lights follow the roof pitch.
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { type MeshData, type V, tri, vert } from "./buildingGeometry";
import { face } from "./buildingMasonry";
import { addBeam, uwBox } from "./interiorParts";

const T = CONFIG.warrenCourtyard.trim;
type Color = readonly number[];
export function addEastHallGlazing(detail: MeshData, lamps: MeshData, glass: MeshData, grid: number, base: number) {
  const [nx, nz] = gridPoint(grid, 1, 0);
  const normal: V = [nx, 0, nz];
  const point = (u: number, w: number, y: number): V => {
    const [x, z] = gridPoint(grid, u, w);
    return [x, base + y, z];
  };
  const block = (u: number, w: number, y: number, du: number, dw: number, h: number, c: Color) =>
    uwBox(detail, grid, u - du / 2, u + du / 2, w - dw / 2, w + dw / 2, base + y, h, c);
  const panel = (layer: MeshData, u: number, w: number, y: number, width: number, h: number, c: Color, right = h) =>
    face(layer, [point(u, w, y), point(u, w + width, y), point(u, w + width, y + right), point(u, w, y + h)], normal, c);
  const frame: Color = [0.809, 0.806, 0.746, 1],
    bulb = CONFIG.warrenCourtyard.bulb;
  const ridge = -62.3;
  const height = (w: number) => 17.27 - (3.22 * Math.abs(w - ridge)) / 6.7;
  // A floor beam, furnishings, hanging tube lights and a separate reflective
  // surface sit behind the aluminum grid. Narrower panes wrap the entry.
  function row(u: number, start: number, end: number, y: number, top: number, n: number, tint: Color, peak = false) {
    const pitch = (end - start) / n;
    const head = (w: number) => (peak ? height(w) : top);
    for (let j = 0; j <= n; j++) {
      const w = start + j * pitch,
        h = head(w) - y;
      block(u + 0.295, w, y, 0.127, j === 0 || j === n ? 0.127 : 0.072, h, frame);
      if (j === n) break;
      const right = head(w + pitch) - y;
      const k = 1 - 0.055 * ((j * 5) % 4);
      const wash = (x: number, z: number, f: number) =>
        vert(lamps, point(u + 0.143, x, z), normal, [0, 0], [tint[0]! * k * f, tint[1]! * k * f, tint[2]! * k * f, 1]);
      const i = wash(w, y, peak ? 1.09 : 0.62);
      wash(w + pitch, y, peak ? 1 : 0.75);
      wash(w + pitch, y + right, peak ? 0.57 : 1.28);
      wash(w, y + h, peak ? 0.51 : 1.16);
      tri(lamps, i, i + 1, i + 2, normal);
      tri(lamps, i, i + 2, i + 3, normal);
      if (peak) {
        for (let i = 0; i < 3; i++) panel(lamps, u + 0.168, w, y + 0.83 + i * 0.87, pitch, 0.07, [0.416, 0.271, 0.155, 1]);
      } else {
        const x = w + pitch * 0.39;
        panel(detail, u + 0.168, x, y + h * 0.65, 0.021, h * 0.35, T.bronze);
        panel(lamps, u + 0.175, x - 0.036, y + h * 0.62, 0.101, h * 0.16, bulb);
        panel(lamps, u + 0.184, w, y, pitch, 0.18, [0.383, 0.228, 0.131, 1]);
        if (j % 3 !== 1) {
          for (const offset of [0.18, 0.64]) panel(detail, u + 0.186, w + pitch * offset, y, 0.056, 0.61, T.dark);
          panel(lamps, u + 0.187, w + 0.164, y + 0.13, pitch * 0.36, 0.571, [0.39, 0.205, 0.108, 1]);
          panel(detail, u + 0.192, w + 0.063, y + 0.6, pitch * 0.76, 0.063, T.dark);
        }
      }
      panel(glass, u + 0.221, w, y, pitch, h, [0.282, 0.398, 0.525, peak ? 0.29 : 0.139], right);
    }
    block(u + 0.29, (start + end) / 2, y, 0.119, end - start, 0.092, frame);
    if (!peak) {
      block(u + 0.268, (start + end) / 2, top - 0.159, 0.127, end - start, 0.158, T.shade);
      block(u + 0.307, (start + end) / 2, top - 0.088, 0.131, end - start, 0.093, frame);
    }
    block(u + 0.29, (start + end) / 2, y + (top - y) * 0.56, 0.106, end - start, 0.059, frame);
  }
  const u = 173.1;
  row(u, -68.84, -62.25, 1.04, 3.7, 4, [1.04, 0.757, 0.165, 1]);
  row(u, -68.84, -60.15, 3.7, 7.25, 5, [0.922, 0.64, 0.185, 1]);
  row(u, -68.84, -60.15, 7.25, 10.9, 5, [1, 0.697, 0.184, 1]);
  row(u, -68.84, -55.76, 10.9, 14.05, 8, [0.787, 0.492, 0.266, 1], true);
  block(u + 0.245, -57.98, 10.72, 0.412, 4.69, 0.215, T.light);
  for (const side of [-1, 1]) {
    const edge = ridge + side * 7.25;
    const rake = (out: number, lift: number, width: number, h: number, color: Color) =>
      addBeam(detail, grid, [u + out, edge, base + height(edge) + lift], [u + out, ridge, base + height(ridge) + lift], width, h, color);
    rake(0.57, 0.056, 1.32, 0.255, T.bronze);
    rake(1.19, 0.135, 0.179, 0.358, T.dark);
    rake(1.21, 0.345, 0.21, 0.062, T.iron);
    for (let i = 1; i <= 7; i++) {
      const w = ridge + side * i * 0.967;
      block(u + 0.677, w, height(w) - 0.272, 1.026, 0.135, 0.213, T.bronze);
    }
  }
  // Recessed dining wing and the opaque service leaf beside the terrace.
  row(168.9, -78.98, -72.08, 2.08, 5.78, 5, [1.093, 0.752, 0.406, 1]);
  row(168.9, -82, -77.96, 8.075, 11.53, 3, [0.997, 0.775, 0.307, 1]);
  block(169.06, -79.98, 7.91, 0.353, 4.253, 0.168, T.light);
  block(169.06, -75.6, 7.648, 0.32, 13.2, 0.201, T.face);
  block(169.06, -76.538, 1.788, 0.32, 11.32, 0.21, T.face);
  block(169.11, -75.53, 1.89, 0.47, 7.22, 0.196, T.light);
  block(169.06, -75.53, 5.78, 0.36, 7.19, 0.18, T.face);
  block(168.965, -70.54, 1.02, 0.146, 1.68, 2.566, T.dark);
  block(169.048, -70.54, 1.02, 0.054, 1.475, 2.437, [0.315, 0.126, 0.119, 1]);
  block(169.121, -70.03, 2.02, 0.13, 0.253, 0.051, T.face);
}
