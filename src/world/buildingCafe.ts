import type { Massing, Pavement } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { addFlatRoof, detailOf, type Earcut, type MeshData, type RoofSlope } from "./buildingGeometry";
import { addBox, addCylinder } from "./buildingParts";
import { addBeam, addPolygon, type GridPoint3 } from "./interiorParts";
import { clipPolygonToChunk, type Pt } from "./pathsGeometry";

const M = CONFIG.massing;
const C = M.cafe;
const iron = M.tones.iron;
type Court = Extract<Pavement, { foundation: true }>;
type Table = NonNullable<Massing["patioTables"]>[number];

// Clip the finish to the actual seat wall and recess. Only the continuous foundation
// participates in walking, so small joints never catch the player or affect the grade.
export function addCourtFinish(m: MeshData, grid: number, court: Court, top: number, earcut: Earcut, slope?: RoofSlope): void {
  if (!court.finish) return;
  const detail = detailOf(m), start = detail.uvs.length;
  const pattern = C[court.finish];
  const { size, gap } = pattern;
  // Concrete pavers use the same staggered layout as brick.
  const base = court.finish === "runningBond" && court.tone === "paving" ? C.jointed.base : pattern.base;
  const du = court.finish === "runningBond" ? C.runningBond.length : size;
  const dw = court.finish === "boards" ? C.boards.length : size;
  const u0 = Math.min(...court.points.map(p => p[0])), w0 = Math.min(...court.points.map(p => p[1]));
  const local = court.points.map(([u, w]): Pt => [(u - u0) / du, (w - w0) / dw]);
  const nu = Math.ceil(Math.max(...local.map(p => p[0])));
  const nw = Math.ceil(Math.max(...local.map(p => p[1])));
  const { band, repeat } = C.checkerBands;
  for (let j = 0; j < nw; j++) {
    const shift = court.finish === "runningBond" ? (j % 2) / 2 : 0;
    const row = shift ? local.map(([u, w]): Pt => [u - shift, w]) : local;
    for (let i = shift ? -1 : 0; i < nu; i++) {
      const cell = clipPolygonToChunk(row, i, j, 1);
      if (cell.length < 3) continue;
      const ring = cell.map(([u, w]) => gridPoint(grid,
        u0 + (u + shift) * du + (i + 0.5 - u) * gap, w0 + w * dw + (j + 0.5 - w) * gap));
      const accent = court.finish === "checkerBands" && (i + j) % 2 === 0 &&
        (i % repeat < band || j % repeat < band);
      const tint = 1 + ((i * 7 + j * 13) % 5 - 2) * C.tileVariation;
      const tone = accent ? M.tones.limestone : base;
      addFlatRoof(detail, ring, [], top + M.checkerH, tone.map((v, k) => k < 3 ? v * tint : v), earcut, slope);
    }
  }
  // The shared detail material reserves the white corner for untextured geometry.
  detail.uvs.fill(0, start);
}

// One pedestal with four cantilevered seats. Keep the fine metalwork and the
// two-sided canvas in the building's existing draw-only detail mesh.
export function addCafeTable(m: MeshData, grid: number, seat: Table, y: number): void {
  const [x, z] = gridPoint(grid, seat.u, seat.w);
  const detail = detailOf(m), frame = seat.arms ? C.bronze : M.tones[seat.tone];
  const { height, seatHeight, backHeight } = M.patioTable;
  const mesh = seat.arms ? C.weave : seat.cafe ? frame : C.mesh;
  const at = (angle: number, r: number, h: number, side = 0): GridPoint3 => [
    seat.u + Math.cos(angle) * r - Math.sin(angle) * side,
    seat.w + Math.sin(angle) * r + Math.cos(angle) * side, y + h,
  ];
  const bar = (a: GridPoint3, b: GridPoint3, width: number = C.tube) => addBeam(detail, grid, a, b, width, width, frame);
  addCylinder(m, x, y, z, C.pedestal, height, 8, frame);
  if (seat.square) {
    addBox(m, x, y + height, z, C.radius * 2, C.top, C.radius * 2, grid * Math.PI / 180, frame);
  } else {
    addCylinder(m, x, y + height, z, C.radius, C.top, 20, frame);
    addCylinder(detail, x, y + height + C.top, z, C.radius - C.tube, M.checkerH, 20, mesh);
  }
  for (let k = 0; k < 4; k += seat.square ? 2 : 1) {
    const a = k * Math.PI / 2, yaw = grid * Math.PI / 180 + a;
    const r = C.seatOffset, back = r + C.seatDepth / 2;
    const [sx, sz] = gridPoint(grid, seat.u + r * Math.cos(a), seat.w + r * Math.sin(a));
    addBox(m, sx, y + seatHeight, sz, C.seatWidth, C.tube, C.seatDepth, yaw, mesh);
    for (const side of [-1, 1]) {
      const edge = side * C.seatWidth / 2;
      if (seat.arms) {
        const rail = seatHeight + backHeight * 0.59;
        const front = at(a, r - 0.15, rail, edge);
        bar(front, at(a, r - 0.07, seatHeight, edge));
        bar(front, at(a, back + C.backLean * 0.59, rail, edge));
      }
      const ankle = at(a, r, C.foot, edge);
      bar(at(a, 0, C.foot), ankle);
      bar(ankle, at(a, r, seatHeight, edge));
      bar(at(a, r - C.seatDepth / 2, seatHeight, edge), at(a, back, seatHeight, edge));
      bar(at(a, back, seatHeight, edge), at(a, back + C.backLean, seatHeight + backHeight, edge));
    }
    const point = (t: number, side: number) => at(a, back + t * C.backLean,
      seatHeight + C.backGap + t * (backHeight - C.backGap), side * C.seatWidth / 2);
    for (let i = 0; i < C.slats; i++) {
      const low = i / C.slats, high = (i + 1 - C.openFraction) / C.slats;
      addPolygon(detail, grid, [point(low, -1), point(low, 1), point(high, 1), point(high, -1)], mesh);
    }
    bar(point(1, -1), point(1, 1));
  }
  if (!seat.shade) return;
  const peak = C.edge + C.rise;
  const cloth = seat.shade === "teal" ? C.teal : C.green;
  addCylinder(m, x, y + height, z, C.pole, peak - height + C.ventRise, 8, iron);
  for (let i = 0; i < C.panels; i++) {
    const step = Math.PI * 2 / C.panels, a = i * step, b = (i + 1) * step;
    const outer = (angle: number) => at(angle, C.shadeRadius, C.edge);
    const inner = (angle: number) => at(angle, C.vent, peak);
    addPolygon(detail, grid, [outer(a), outer(b), inner(b), inner(a)], cloth);
    addPolygon(detail, grid, [inner(a), inner(b), at(a, 0, peak + C.ventRise)], cloth);
    bar(at(a, C.shadeRadius, C.edge - C.pole), at(a, 0, peak + C.ventRise - C.pole), C.pole);
  }
}
