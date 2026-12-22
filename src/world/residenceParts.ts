import { gridPoint, toGrid } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { emptyMesh, type MeshData } from "./buildingGeometry";
import { addBox, addCylinder } from "./buildingParts";
import { uwBox, type InteriorStorey, type RoomDoor, type InteriorElevator } from "./interiorParts";
import { addElevator } from "./elevatorPart";
import type { residencePrint } from "./residencePrint";
import { gridSeat } from "../props/furnitureSeats";

export const R = CONFIG.residence;
export const P = CONFIG.planInterior;
export const ivory = [0.96, 0.95, 0.92, 1],
  steel = [0.62, 0.65, 0.67, 1],
  iron = [0.18, 0.18, 0.19, 1];
export const lamp = [1, 0.96, 0.84, 1];
export type RGB = readonly number[];
export interface Residence {
  building: string;
  print: ReturnType<typeof residencePrint>;
  walk: MeshData;
  clear: MeshData;
  doors: RoomDoor[];
  elevators: InteriorElevator[];
}

// Each wing has its own right-handed plan view, with the long hall on u and court on +w.
export function wingParts(build: Residence, layer: InteriorStorey, grid: number, u: number, w: number, level: number) {
  const { solid, detail, glow } = layer,
    y = layer.y!;
  const accent = R.accent[level === 2 ? 1 : level === 3 ? 2 : 0]!;
  const world = (a: number, b: number) => gridPoint(grid, u + a, w + b);
  const box = (mesh: MeshData, a: number, b: number, c: number, d: number, h: number, t: number, color: RGB) => {
    if (Math.abs(a - b) < 0.001 || Math.abs(c - d) < 0.001 || t <= 0) return;
    uwBox(mesh, grid, u + a, u + b, w + c, w + d, y + h, t, color);
  };
  const disk = (mesh: MeshData, a: number, b: number, h: number, r: number, t: number, color: RGB) => {
    const [x, z] = world(a, b);
    addCylinder(mesh, x, y + h, z, r, t, 12, color);
  };
  const sign = (a: number, b: number, h: number, nu: number, nw: number, width: number, height: number, label: string) =>
    build.print.sign(grid, u + a, w + b, y + h, nu, nw, width, height, label);
  function wall(a: number, b: number, c: number, d: number, finish: RGB = R.paper, height: number = R.ceiling) {
    const start = solid.positions.length / 3;
    box(solid, a, b, c, d, 0, height, finish);
    // Tile the vertical paint faces only. Keep jamb edges and caps clean.
    for (let i = start; i < solid.positions.length / 3; i++) {
      if (Math.abs(solid.normals[i * 3 + 1]!) > 0.9) continue;
      const [x, z] = toGrid(grid, solid.positions[i * 3]!, solid.positions[i * 3 + 2]!);
      const t = Math.abs(b - a) > Math.abs(d - c) ? (x - u - a) / (b - a) : (z - w - c) / (d - c);
      const h = (solid.positions[i * 3 + 1]! - y) / height;
      const uv = build.print.wallUV(Math.max(0, Math.min(1, t)), h);
      solid.uvs[2 * i] = uv[0];
      solid.uvs[2 * i + 1] = uv[1];
      const shade = h < 0.5 ? 0.84 : 1.045;
      for (let k = 0; k < 3; k++) solid.colors[i * 4 + k] = solid.colors[i * 4 + k]! * shade;
    }
    if (Math.abs(a - b) < 0.001 || Math.abs(c - d) < 0.001) return;
    box(detail, a - 0.014, b + 0.014, c - 0.014, d + 0.014, 0, 0.105, R.trim);
    box(detail, a - 0.009, b + 0.009, c - 0.009, d + 0.009, 0.105, 0.014, [0.53, 0.34, 0.18, 1]);
  }
  function light(a: number, b: number, h: number, range: number = R.lampRange, intensity: number = R.lampPower) {
    const [x, z] = world(a, b);
    layer.lights.push({ x, z, y: R.elevation + y + h, range, intensity });
  }
  function board(a: number, b: number, nu: number, nw: number, sticky = false, width = 2.25) {
    const dx = (Math.abs(nw) * width) / 2 + 0.03,
      dz = (Math.abs(nu) * width) / 2 + 0.03;
    box(detail, a - dx, a + dx, b - dz, b + dz, 0.94, 1.25, sticky ? R.trim : steel);
    sign(a + nu * 0.034, b + nw * 0.034, 0.967, nu, nw, width, 1.195, sticky ? "notes" : "board");
  }
  function screen(a: number, b: number, at: number, alongU: boolean, top: number) {
    const panel = (mesh: MeshData, l: number, r: number, h: number, rise: number, depth: number, color: RGB) => {
      if (alongU) box(mesh, l, r, at - depth, at + depth, h, rise, color);
      else box(mesh, at - depth, at + depth, l, r, h, rise, color);
    };
    panel(build.clear, a, b, 0, top, 0.012, [0.72, 0.83, 0.9, 1]);
    for (const h of [0, 0.62, top - 0.09]) panel(detail, a, b, h, 0.08, 0.048, ivory);
    const count = Math.max(1, Math.round((b - a) / 1.1));
    for (let j = 0; j <= count; j++) {
      const x = a + ((b - a) * j) / count;
      panel(detail, x - 0.033, x + 0.033, 0, top, 0.051, ivory);
    }
  }
  function finishFloor(a: number, b: number, c: number, d: number, wood = false) {
    build.print.floor(grid, u + a, u + b, w + c, w + d, y, wood);
  }
  // Through a wall with its long dimension along U or W. Positive normal faces the corridor.
  function door(
    a: number,
    b: number,
    alongU: boolean,
    normal: number,
    name: string,
    width: number = R.doorWidth,
    mirror = false,
    white = false,
    glazed = false,
  ) {
    const height = P.doorHeight;
    const trim = (l: number, r: number, h: number, t: number, depth: number, color: RGB) => {
      if (alongU) box(detail, a + l, a + r, b - depth, b + depth, h, t, color);
      else box(detail, a - depth, a + depth, b + l, b + r, h, t, color);
    };
    for (const s of [-1, 1]) trim((s * width) / 2, s * (width / 2 + 0.083), 0, height, 0.096, ivory);
    trim(-width / 2 - 0.083, width / 2 + 0.083, height, 0.085, 0.096, ivory);
    if (!glazed && !/^[AB]\d/.test(name)) {
      const offset = (width / 2 + 0.23) * (alongU ? normal : -normal);
      sign(
        a + (alongU ? offset : 0.081 * normal),
        b + (alongU ? 0.081 * normal : offset),
        1.47,
        alongU ? 0 : normal,
        alongU ? normal : 0,
        0.26,
        0.098,
        name,
      );
    }
    const [x, z] = world(a, b),
      [tx, tz] = gridPoint(grid, alongU ? 1 : 0, alongU ? 0 : 1);
    const span = glazed ? width / 2 : width;
    const leaves = (glazed ? [1, -1] : [mirror ? -1 : 1]).map((side) => {
      const data = emptyMesh();
      const slab = (p: number, h: number, off: number, dx: number, dy: number, dz: number, col: RGB) =>
        addBox(data, p * side, h, off, dx, dy, dz, 0, col);
      const mid = span / 2;
      if (glazed) {
        for (const p of [0.042, span - 0.042]) slab(p, 0, 0, 0.084, height, P.leafDepth, ivory);
        for (const h of [0, 1, height - 0.09]) slab(mid, h, 0, span, 0.09, P.leafDepth, ivory);
        // Narrow mullions and a push bar. A clear opening between rails lets the common room show through.
        slab(mid, 0.9, 0, span, 0.048, 0.14, steel);
        slab(mid, 0.084, 0, span, 0.145, P.leafDepth, ivory);
        slab(span - 0.107, 0.87, 0, 0.036, 0.34, 0.18, steel);
        slab(mid, 1.24, 0, 0.159, 0.13, 0.016, [0.06, 0.18, 0.4, 1]);
        slab(mid, 1.36, 0, 0.16, 0.102, 0.017, [0.94, 0.75, 0.08, 1]);
        slab(mid, 1.39, 0, 0.14, 0.028, 0.021, iron);
        slab(mid, 0.985, 0, span - 0.12, 0.037, 0.075, steel);
      } else {
        slab(mid, 0, 0, span, height, P.leafDepth, white ? ivory : R.maple);
        // The leaf's local Z axis points opposite grid W along a U wall.
        if (!white) build.print.leaf(data, mid * side, span, height, name, alongU ? -normal : normal);
        if (/^[AB]\d/.test(name)) {
          slab(mid, 1.47, (alongU ? -normal : normal) * 0.034, 0.214, 0.112, 0.019, steel);
          if (mirror) {
            slab(mid, 1.67, -0.032, 0.184, 0.108, 0.012, [0.45, 0.69, 0.72, 1]);
            slab(mid, 1.67, -0.04, 0.184, 0.031, 0.009, [0.24, 0.41, 0.23, 1]);
          }
        }
        slab(mid, 0, 0, span, 0.064, 0.06, steel);
        for (const s of [-1, 1]) {
          slab(span - 0.11, 0.9, s * 0.035, 0.073, 0.23, 0.035, iron);
          slab(span - 0.11, 0.95, s * 0.06, 0.049, 0.05, 0.08, steel);
          slab(span - 0.17, 0.95, s * 0.1, 0.174, 0.036, 0.03, steel);
        }
        if (mirror) {
          slab(mid, 0.35, 0.04, 0.49, 1.44, 0.028, ivory);
          slab(mid, 0.37, 0.06, 0.45, 1.4, 0.014, [0.54, 0.62, 0.67, 1]);
        }
      }
      return { data, side };
    });
    build.doors.push({ x, y: y + R.elevation, z, tx, tz, width, height, name, leaves });
  }
  function lift(a: number, b: number, side: number, car: string) {
    const g = grid + 90 * side,
      [x, z] = world(a, b),
      [uu, ww] = toGrid(g, x, z);
    const [nx, nz] = gridPoint(grid, 0, -side),
      width = 1.32;
    const leaves = addElevator({ ...layer, walk: build.walk }, g, uu, ww, y, width);
    build.elevators.push({
      x,
      z,
      nx,
      nz,
      y: R.elevation + y,
      building: build.building,
      car,
      floor: String(level),
      width,
      height: CONFIG.elevator.doorHeight,
      yaw: (g * Math.PI) / 180,
      leaves,
      arrive: { x: x + nx, y: R.elevation + y, z: z + nz, yaw: Math.atan2(nx, nz) },
    });
    sign(a + 1, b - side * 0.082, 1.5, 0, -side, 0.32, 0.12, "Floor " + level);
  }
  // High and low basins and a bottle filler, mounted against a wall parallel to U.
  function fountain(a: number, b: number, side: number) {
    for (const s of [-1, 1]) {
      const h = s === -1 ? 0.84 : 1.01,
        x = a + s * 0.29;
      box(solid, x - 0.28, x + 0.28, b, b + side * 0.45, 0.27, h - 0.27, steel);
      box(detail, x - 0.23, x + 0.23, b + side * 0.05, b + side * 0.4, h, 0.018, iron);
      box(detail, x - 0.21, x + 0.21, b + side * 0.07, b + side * 0.38, h + 0.016, 0.014, steel);
      disk(detail, x + 0.16, b + side * 0.31, h, 0.035, 0.085, steel);
      disk(detail, x, b + side * 0.16, h + 0.03, 0.045, 0.01, iron);
      box(detail, x - 0.135, x + 0.135, b + side * 0.46, b + side * 0.48, h - 0.13, 0.069, iron);
    }
    box(detail, a - 0.55, a - 0.03, b, b + side * 0.08, 0.84, 0.65, steel);
    box(detail, a - 0.55, a - 0.03, b, b + side * 0.22, 1.45, 0.12, iron);
    box(glow, a - 0.37, a - 0.21, b + side * 0.2, b + side * 0.23, 1.48, 0.05, [0.15, 0.7, 1, 1]);
  }
  function bath(a: number, b: number) {
    const x = (a + b) / 2;
    box(detail, a, b, -6, -1.12, 0.008, 0.01, steel);
    // Small non-slip floor tiles, with a matching ceramic surround in the shower.
    const grout = [0.76, 0.77, 0.74, 1];
    for (let u = a + 0.3; u < b; u += 0.3) box(detail, u, u + 0.007, -5.94, -1.18, 0.018, 0.002, grout);
    for (let z = -5.7; z < -1.18; z += 0.3) box(detail, a + 0.07, b - 0.07, z, z + 0.007, 0.018, 0.002, grout);
    box(detail, a + 0.07, b - 0.07, -5.93, -5.91, 0.02, 2.23, ivory);
    for (let u = a + 0.3; u < b; u += 0.3) box(detail, u, u + 0.006, -5.91, -5.905, 0.02, 2.22, grout);
    for (let h = 0.22; h < 2.24; h += 0.2) box(detail, a + 0.07, b - 0.07, -5.91, -5.905, h, 0.008, grout);
    // Mixer, spray head, support rail and a narrow shelf.
    const spray = b - 0.72;
    box(detail, spray - 0.021, spray + 0.021, -5.91, -5.85, 0.98, 1.12, steel);
    box(detail, spray - 0.021, spray + 0.021, -5.9, -5.62, 2.07, 0.04, steel);
    disk(detail, spray, -5.62, 2.02, 0.102, 0.06, steel);
    disk(detail, spray, -5.62, 2.013, 0.083, 0.01, iron);
    box(detail, spray - 0.08, spray + 0.08, -5.91, -5.81, 0.94, 0.16, steel);
    box(detail, spray - 0.024, spray + 0.13, -5.82, -5.76, 1, 0.035, iron);
    box(detail, x - 0.6, x + 0.62, -5.84, -5.79, 0.83, 0.045, steel);
    for (const j of [-0.58, 0.6]) box(detail, x + j - 0.02, x + j + 0.02, -5.91, -5.8, 0.83, 0.045, steel);
    box(detail, x - 0.43, x + 0.43, -5.91, -5.72, 1.31, 0.034, ivory);
    for (const j of [-1, 1]) {
      disk(detail, x + j * 0.29, -5.81, 1.343, 0.041, j > 0 ? 0.18 : 0.15, j > 0 ? accent : ivory);
      disk(detail, x + j * 0.29, -5.81, j > 0 ? 1.523 : 1.493, 0.029, 0.025, iron);
    }
    // Shower rail and pleated curtain at the back.
    box(detail, a + 0.08, b - 0.08, -4.89, -4.86, 2.17, 0.032, steel);
    for (let i = 0; i < 16; i++)
      box(detail, a + 0.1 + i * 0.09, a + 0.2 + i * 0.09, -4.91, -4.85 + (i % 2) * 0.05, 0.12, 2.05, i % 2 ? ivory : R.paper);
    disk(detail, b - 0.67, -5.25, 0.015, 0.075, 0.012, iron);
    box(solid, a + 0.07, a + 0.64, -3.5, -2.45, 0.59, 0.29, ivory);
    box(detail, a + 0.15, a + 0.55, -3.32, -2.64, 0.88, 0.018, steel);
    box(detail, a + 0.08, a + 0.12, -3.45, -2.54, 1.04, 0.99, [0.55, 0.63, 0.68, 1]);
    box(glow, a + 0.09, a + 0.17, -3.51, -2.48, 2.09, 0.067, lamp);
    disk(detail, a + 0.37, -2.98, 0.898, 0.035, 0.006, iron);
    box(detail, a + 0.07, a + 0.21, -4.25, -3.88, 1.18, 0.43, steel);
    box(detail, a + 0.21, a + 0.22, -4.21, -3.92, 1.21, 0.055, iron);
    box(detail, a + 0.2, a + 0.235, -4.17, -3.96, 1.11, 0.135, ivory);
    box(detail, a + 0.2, a + 0.25, -3.03, -2.96, 0.88, 0.18, steel);
    box(detail, a + 0.2, a + 0.36, -3.03, -2.96, 1.03, 0.04, steel);
    box(detail, a + 0.08, a + 0.18, -2.39, -2.25, 1.16, 0.24, iron);
    box(detail, b - 0.12, b - 0.08, -4.2, -2.68, 0.83, 0.045, steel);
    box(solid, b - 0.3, b - 0.07, -3.96, -3.52, 0.23, 0.58, ivory);
    disk(solid, b - 0.52, -3.74, 0.02, 0.23, 0.42, ivory);
    disk(detail, b - 0.52, -3.74, 0.44, 0.14, 0.01, steel);
    layer.seats!.push(gridSeat(grid, u + b - 0.52, w - 3.74, y, -1, 0, 0.44, "toilet"));
    box(glow, x - 0.6, x + 0.6, -3.5, -3.34, R.ceiling - 0.04, 0.04, lamp);
  }
  return {
    build,
    layer,
    grid,
    u,
    w,
    level,
    y,
    accent,
    world,
    box,
    disk,
    sign,
    wall,
    light,
    board,
    screen,
    finishFloor,
    door,
    lift,
    fountain,
    bath,
  };
}
export type Wing = ReturnType<typeof wingParts>;
