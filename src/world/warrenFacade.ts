import type { Massing } from "../../shared/buildingSpecs";
import { gridPoint, toGrid } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { rand01 } from "../props/streetProps";
import { detailOf, emptyMesh, tri, vert, type MeshData, type Pt, type V } from "./buildingGeometry";
import type { FittedWall } from "./buildingFacadeGrade";
import { face } from "./buildingMasonry";
import { addBeam, uwBox } from "./interiorParts";

const C = CONFIG.warrenCourtyard,
  T = C.trim;
type Color = readonly number[];
type College = NonNullable<Massing["warrenCourt"]>;

// The building grid runs along the two wings. Work in horizontal distance along
// the face, elevation above the building datum, and depth out from the brick.
// The garden has surveyed bays. The other elevations use the same brick
// and frames at the automatically sited window stations.
export function addCourtWall(
  brick: MeshData,
  roof: MeshData,
  grid: number,
  base: number,
  building: College,
  a: Pt,
  b: Pt,
  normal: V,
  bottom: number,
  top: number,
): FittedWall {
  const [du, dw] = toGrid(grid, normal[0], normal[2]);
  const alongW = Math.abs(du) > 0.99;
  const [u, w] = toGrid(grid, ...a),
    [u1, w1] = toGrid(grid, ...b);
  const x0 = alongW ? w : u,
    x1 = alongW ? w1 : u1,
    lo = Math.min(x0, x1),
    hi = Math.max(x0, x1);
  const plane = alongW ? u : w,
    dir = Math.sign(alongW ? du : dw);
  const atPlane = (p: number) => Math.abs(plane - p) < 0.01;
  const elliston = building === "warren" && alongW && dir < 0 && atPlane(202.2);
  const delbruck = building === "warren" && !alongW && dir < 0 && atPlane(-46.5) && lo > 179;
  const north = building === "warren" && !alongW && dir < 0 && atPlane(-43.7) && lo < 145;
  const east = building === "warren" && alongW && dir < 0 && atPlane(205.05);
  const gallery = building === "warren" && !alongW && dir > 0 && (atPlane(-92.7) || atPlane(-92.9) || atPlane(-91.9));
  const smith =
    building === "moore" && ((alongW && dir > 0 && atPlane(174.8)) || (!alongW && dir > 0 && lo >= 148 && (atPlane(-93) || atPlane(-91.9))));
  const hall = building === "kissam" && alongW && dir > 0 && (atPlane(173.1) || atPlane(168.9) || atPlane(168.8));
  const jamb =
    building === "warren" &&
    ((alongW && lo > -46.6 && lo < -46.4 && (atPlane(180.2) || atPlane(190.8))) ||
      (!alongW && lo > 202.1 && lo < 202.3 && (atPlane(-74.4) || atPlane(-84.9))));
  const wing = building === "kissam" && ((!alongW && dir > 0 && atPlane(-55.6) && lo > 151) || (alongW && dir > 0 && atPlane(162.1)));
  const automatic = !(elliston || delbruck || north || east || gallery || smith || hall || jamb || wing);
  const detail = detailOf(roof),
    lights = (roof.lamps ??= emptyMesh()),
    glass = (roof.glass ??= emptyMesh());
  const eave = top - base;
  const coords = (x: number, d: number): [number, number] => (alongW ? [plane + dir * d, x] : [x, plane + dir * d]);
  const pt = (x: number, h: number, d: number): V => {
    const [px, pz] = gridPoint(grid, ...coords(x, d));
    return [px, base + h, pz];
  };
  const tile = (corners: Pt[], d = 0) => {
    const vertices = corners.map(([x, h]) => vert(brick, pt(x, h, d), normal, [x / C.brick.width, (base + h) / C.brick.height]));
    for (let j = 2; j < vertices.length; j++) tri(brick, vertices[0]!, vertices[j - 1]!, vertices[j]!, normal);
  };
  tile([
    [lo, bottom - base],
    [hi, bottom - base],
    [hi, eave],
    [lo, eave],
  ]);
  const block = (x: number, h: number, width: number, height: number, d: number, depth: number, color: Color, layer = detail) => {
    const [cu, cw] = coords(x, d);
    const su = (alongW ? depth : width) / 2,
      sw = (alongW ? width : depth) / 2;
    uwBox(layer, grid, cu - su, cu + su, cw - sw, cw + sw, base + h, height, color);
  };
  const sheet = (layer: MeshData, x: number, h: number, width: number, height: number, d: number, color: Color) => {
    face(
      layer,
      [pt(x - width / 2, h, d), pt(x + width / 2, h, d), pt(x + width / 2, h + height, d), pt(x - width / 2, h + height, d)],
      normal,
      color,
    );
  };
  const beam = (x: number, y: number, x2: number, y2: number, d: number, size: number, depth: number, color: Color) =>
    addBeam(detail, grid, [...coords(x, d), base + y], [...coords(x2, d), base + y2], depth, size, color);
  const mid = (lo + hi) / 2;
  if (jamb || hall || wing) return true;
  if (automatic)
    return (opening) => {
      const [cu, cw] = toGrid(grid, opening.x, opening.z);
      const x = alongW ? cw : cu;
      const width = Math.min(1.28, opening.width - 0.22, 2 * Math.min(x - lo, hi - x) - 0.35);
      const height = Math.min(2.36, opening.height - 0.23);
      if (width > 0.46 && height > 0.65) sash(x, opening.y - base + 0.12, width, height);
    };

  function sash(x: number, y: number, width: number, height: number, carved = false) {
    const id = Math.round((x + 200) * 101 + y * 170 + plane * 17);
    const random = (n: number) => rand01(id, n);
    const warm = random(3) < 0.194,
      palette = warm ? T.lit : T.glass;
    const tint = palette[Math.floor(random(5) * palette.length)]!;
    const rim = carved ? 0.137 : 0.071,
      bar = 0.074;
    // Inner glazing, a dark recessed liner, two bronze sashes and the top
    // shadow under the lintel. Curtains and shades vary by room, never by frame.
    sheet(detail, x, y - 0.056, width + 0.13, height + 0.105, 0.014, T.dark);
    const layer = warm ? lights : detail;
    const color = (k: number) => [tint[0] * k, tint[1] * k, tint[2] * k, 1];
    const pane = (dy: number, h: number, shade: number) => {
      const i = vert(layer, pt(x - width / 2, y + dy, 0.033), normal, [0, 0], color(shade * 0.69));
      vert(layer, pt(x + width / 2, y + dy, 0.033), normal, [0, 0], color(shade * 0.76));
      vert(layer, pt(x + width / 2, y + dy + h, 0.033), normal, [0, 0], color(shade * 1.13));
      vert(layer, pt(x - width / 2, y + dy + h, 0.033), normal, [0, 0], color(shade));
      tri(layer, i, i + 1, i + 2, normal);
      tri(layer, i, i + 2, i + 3, normal);
    };
    pane(0, height * 0.5, 0.84);
    pane(height * 0.5, height * 0.5, 1);
    const blind = random(4);
    if (blind < 0.5) {
      const drop = height * (0.1 + blind * 1.28);
      const fabric = warm ? [0.84, 0.635, 0.4, 1] : [0.515, 0.512, 0.46, 1];
      sheet(layer, x, y + height - drop, width, drop, 0.042, fabric);
      sheet(detail, x, y + height - drop, width, 0.027, 0.047, T.shade);
    } else if (blind < 0.71) {
      for (const side of [-1, 1]) sheet(layer, x + side * width * 0.41, y, width * 0.16, height, 0.046, color(1.21));
    }
    if (warm) sheet(lights, x - 0.05, y + 0.79 * height, width * 0.53, 0.063, 0.048, [1.5, 1.46, 1.2, 1]);
    sheet(glass, x, y, width, height, 0.058, [0.35, 0.455, 0.52, warm ? 0.11 : 0.28]);
    for (const side of [-1, 1]) {
      if (automatic) sheet(detail, x + side * width * 0.5, y, bar, height, 0.085, T.bronze);
      else block(x + side * width * 0.5, y, bar, height, 0.07, 0.095, T.bronze);
      if (carved) {
        block(x + side * (width / 2 + 0.118), y - 0.1, 0.162, height + 0.24, 0.083, 0.152, T.face);
        for (let i = 0; i < 4; i++) block(x + side * (width / 2 + 0.228), y + 0.16 + 0.58 * i, 0.09, 0.262, 0.061, 0.112, T.face);
      }
    }
    // Batch the flat rails as quads on long runs. Keep depth on the sill and hood.
    if (automatic) {
      for (const f of [0, 0.49, 1]) sheet(detail, x, y + height * f - 0.036, width + bar, 0.079, 0.094, T.dark);
      block(x, y + height + 0.024, width + 0.26, 0.125, 0.108, 0.225, T.light);
      block(x, y - 0.115, width + 0.29, 0.115, 0.123, 0.249, T.face);
      return;
    }
    for (const f of [0, 0.49, 1]) block(x, y + height * f - 0.036, width + bar, 0.079, 0.081, 0.082, T.dark);
    block(x, y + height - 0.028, width + 0.188, 0.097, 0.086, 0.155, T.shade);
    block(x, y + height + 0.024, width + 0.26, rim + 0.056, 0.117, 0.235, T.light);
    block(x, y - 0.184, width + 0.22, 0.095, 0.055, 0.115, T.shade);
    block(x, y - 0.115, width + 0.29, 0.115, 0.123, 0.249, carved ? T.light : T.face);
  }

  // The paired stone windows form vertical stacks. Inclined shoulders, inset
  // panels and alternating jamb stones pick up light from either side.
  function pair(x: number, levels: number[], span: number) {
    const pitch = span * 0.25;
    levels.forEach((y, i) => {
      const h = 2.47;
      for (const side of [-1, 1]) sash(x + side * pitch, y, span * 0.5 - 0.38, h, true);
      block(x, y - 0.11, 0.172, h + 0.28, 0.138, 0.194, T.light);
      if (i > 0) {
        const low = levels[i - 1]! + h + 0.2;
        block(x, low, span + 0.05, y - low - 0.07, 0.059, 0.119, T.face);
        for (const s of [-1, 1]) {
          block(x + s * pitch, low + 0.085, pitch * 1.65, y - low - 0.3, 0.126, 0.035, T.shade);
          block(x + s * pitch, low + 0.138, pitch * 1.65 - 0.11, y - low - 0.405, 0.15, 0.034, T.face);
        }
      }
    });
    const cap = levels.at(-1)! + 2.66;
    block(x, cap, span + 0.38, 0.14, 0.131, 0.266, T.light);
    block(x, cap + 0.14, span + 0.21, 0.073, 0.084, 0.18, T.face);
  }

  function pediment(cx: number, y: number, half: number, rise: number, lights: number, dormer = false) {
    const d = 0.142;
    tile(
      [
        [cx - half, y],
        [cx + half, y],
        [cx, y + rise],
      ],
      d,
    );
    for (const s of [-1, 1]) {
      beam(cx + s * half, y, cx, y + rise, d + 0.025, 0.16, 0.28, T.face);
      block(cx + s * (half - 0.08), y - 0.33, 0.245, 0.52, d + 0.04, 0.32, T.light);
    }
    // The smaller cross gables return into the pitched roof. Close the
    // cheeks up to the valley so the stone rake has depth in side views.
    if (lights < 3) {
      for (const s of [-1, 1]) {
        const [dx, dz] = gridPoint(grid, alongW ? 0 : s, alongW ? s : 0);
        const len = Math.hypot(rise, half);
        face(
          detail,
          [pt(cx + s * half, y, d), pt(cx, y + rise, d), pt(cx, y + rise, -rise * 1.18)],
          [(dx * rise) / len, half / len, (dz * rise) / len],
          T.iron,
        );
      }
    }
    if (dormer) {
      sash(cx, y + 0.18, 1.09, 1.872, true);
      return;
    }
    const width = lights * 1.06;
    const h = lights === 3 ? 1.88 : 1.46;
    block(cx, y + 0.266, width + 0.33, h + 0.31, d + 0.055, 0.126, T.face);
    for (let i = 0; i < lights; i++) {
      const x = cx + (i - (lights - 1) / 2) * 1.06;
      sheet(detail, x, y + 0.42, 0.93, h, d + 0.13, T.dark);
      for (let j = 0; j < 12; j++) sheet(detail, x, y + 0.44 + (j * h) / 12, 0.93, 0.034, d + 0.142, T.iron);
    }
    block(cx, y + 0.22, width + 0.55, 0.15, d + 0.11, 0.25, T.light);
  }
  const run = (xs: number[], ys: number[]) => {
    for (const x of xs)
      for (const y of ys) if (x > lo + 0.68 && x < hi - 0.68 && y + 2.52 < eave && y > bottom - base + 0.16) sash(x, y, 1.13, 2.36);
  };
  if (elliston || delbruck) {
    const levels = elliston ? [12.82, 16.96, 21.08] : [12.88, 16.96, 21.04];
    pair(mid, levels, 3.32);
    run([mid - 3.48, mid + 3.48], levels);
    pediment(mid, eave, (hi - lo) / 2 + 0.29, 5.09, 3);
    block(mid, levels[0]! - 1.2, 3.49, 1.04, 0.062, 0.13, T.face);
    return true;
  }
  const rows = [east ? 3.08 : 4.82, 8.5, 12.68, 16.87, 21.06];
  if (north || east) {
    const peaks = north ? [172.95, 198.36] : [-63.64];
    const plain = north
      ? [142, 145.42, 162.97, 166.38, 169.53, 176.61, 194.12, 202.12]
      : [-104, -100.7, -97.4, -94.1, -90.8, -87.47, -70.13, -67.11, -60.18, -56.79, -53.25, -49.86, -46.59];
    run(plain, rows);
    run([north ? 178.9 : -73.05], rows.slice(1));
    for (const x of peaks) {
      run([x], rows.slice(0, 3));
      pair(x, rows.slice(3), 3.15);
      pediment(x, eave - 0.07, 3.12, 2.81, 2);
    }
    for (const x of north ? [161.82, 179.89, 191.25, 204.32] : [-85.47, -58.3, -44.61]) {
      block(x, 2.08, 0.144, eave - 2.08, 0.141, 0.153, T.dark);
      for (const y of rows) block(x, y + 0.22, 0.21, 0.06, 0.15, 0.21, T.bronze);
    }
  } else if (smith || gallery) {
    const levels = smith ? [6.81, 10.83, 14.88, 19.02] : rows.slice(1);
    const n = Math.max(1, Math.round((hi - lo) / 3.38));
    const xs = Array.from({ length: n }, (_, i) => lo + ((hi - lo) * (i + 0.5)) / n);
    if (n >= 3 && eave > 20) {
      const x = xs.splice(Math.floor(n / 2), 1)[0]!;
      pair(x, levels.slice(-2), 3.15);
      run([x], levels.slice(0, -2));
      if (smith && atPlane(-93)) pediment(x, eave - 0.12, 3.13, 3.58, 1, true);
      if (gallery && atPlane(-92.7)) pediment(x, eave, 3.21, 2.79, 2);
    }
    run(xs, levels);
  }
  if (smith && atPlane(-91.9) && lo > 172) {
    for (const y of [14.88, 19.02]) {
      for (const side of [-1, 1]) block(mid + side * 0.739, y - 0.13, 0.176, 2.686, 0.093, 0.17, T.face);
    }
    block(mid, 17.4, 1.65, 1.42, 0.076, 0.164, T.face);
  }
  block(mid, eave - 0.19, hi - lo, 0.175, 0.085, 0.181, T.dark);
  block(mid, eave - 0.05, hi - lo, 0.082, 0.13, 0.275, T.bronze);
  return true;
}
