import { LANGFORD_DOORS } from "../../shared/fitLangford";
import { gridPoint } from "../../shared/grid";
import type { HeightAt } from "./buildingBase";
import { detailOf, emptyMesh, type Earcut, type MeshData, type V } from "./buildingGeometry";
import { face } from "./buildingMasonry";
import { addBox, addCylinder, addDome } from "./buildingParts";
import { addGuardianSpirit } from "./langfordBronze";

type Color = readonly number[];
type Side = "east" | "north" | "south" | "west";
const stone = [0.88, 0.828, 0.756, 1], seam = [0.49, 0.46, 0.43, 1];
const metal = [0.66, 0.69, 0.71, 1], frame = [0.31, 0.34, 0.37, 1];
const dark = [0.106, 0.119, 0.137, 1], granite = [0.32, 0.277, 0.27, 1];
const mint = [0.55, 0.86, 0.82, 0.58], window = [0.42, 0.64, 0.72, 0.39];
const warm = [0.99, 0.88, 0.65, 1];

// The auditorium and MRB IV share a footprint but have different skins.
// Work in the same grid as the lidar fit. Offsets run outward from each
// backing wall. The only colliders added here are the recessed lobby piers.
export function addLangford(roofs: MeshData, grid: number, baseY: number, groundAt: HeightAt, _earcut: Earcut): void {
  const detail = detailOf(roofs), glass = roofs.glass ??= emptyMesh();
  const yaw = grid * Math.PI / 180;

  function point(u: number, w: number, h: number): V {
    const [x, z] = gridPoint(grid, u, w);
    return [x, baseY + h, z];
  }
  function box(target: MeshData, u0: number, u1: number, w0: number, w1: number, y0: number, y1: number, color: Color) {
    const [x, y, z] = point((u0 + u1) / 2, (w0 + w1) / 2, y0);
    addBox(target, x, y, z, w1 - w0, y1 - y0, u1 - u0, yaw, color);
  }
  function wall(side: Side, line: number) {
    const eastWest = side === "east" || side === "west";
    const sign = side === "east" || side === "north" ? 1 : -1;
    const [nx, nz] = gridPoint(grid, eastWest ? 0 : sign, eastWest ? sign : 0);
    const at = (a: number, h: number, d: number) =>
      eastWest ? point(a, line + sign * d, h) : point(line + sign * d, a, h);
    function panel(a: number, b: number, y: number, top: number, d: number, tint: Color, rows = 0) {
      const mesh = tint[3]! < 1 ? glass : detail;
      const corners = [at(a, y, d), at(b, y, d), at(b, top, d), at(a, top, d)];
      // Give the subpixel rails a continuous UV grid. Other panels use (0,0).
      const [x0,,z0] = corners[0]!;
      face(mesh, corners, [nx, 0, nz], tint, rows ? ([x,h,z]) =>
        [1 + Math.hypot(x-x0,z-z0)/(b-a), rows*(h-y-baseY)/(top-y)] : undefined);
    }
    function rib(a: number, b: number, y: number, top: number, start: number, end: number, tint: Color, solid = false) {
      const mesh = solid ? roofs : detail;
      const lo = line + Math.min(sign * start, sign * end), hi = line + Math.max(sign * start, sign * end);
      if (eastWest) box(mesh, a, b, lo, hi, y, top, tint);
      else box(mesh, lo, hi, a, b, y, top, tint);
    }
    return { panel, rib };
  }
  type Wall = ReturnType<typeof wall>;

  // Horizontal rails divide the uninterrupted silvery lab glazing. The
  // spandrel and vision courses behind it read differently through the glass.
  function labs({ panel }: Wall, a: number, b: number, y: number, top: number) {
    const n = Math.round((b - a) / 1.55), rows = Math.round((top - y) / 0.88);
    const pitch = (top - y) / rows;
    for (let i = 0; i < rows; i++) {
      const h = y + i * pitch;
      const value = 0.32 + 0.12 * i / rows - (i % 5 === 0 ? 0.14 : 0);
      panel(a, b, h, h + pitch, 0.018, [value, value + 0.105, value + 0.141, 1]);
    }
    for (let j = 0; j < n; j++) {
      const start = a + (b - a) * j / n, end = a + (b - a) * (j + 1) / n;
      const tint = 0.035 * Math.sin(j * 7.17);
      panel(start, end, y, top, 0.095, [0.55 + tint, 0.74 + tint, 0.82 + tint, 0.61], rows);
    }
    panel(a, b, top - 0.13, top, 0.095, metal);
  }

  function grille({ panel, rib }: Wall, a: number, b: number, y: number, top: number) {
    panel(a, b, y, top, 0.02, dark);
    for (let h = y + 0.08; h < top; h += 0.15) panel(a, b, h, h + 0.048, 0.045, frame);
    const n = Math.max(1, Math.round((b - a) / 6));
    for (let i = 0; i <= n; i++) {
      const c = a + (b - a) * i / n;
      rib(c - 0.21, c + 0.21, y, top, 0.01, 0.145, metal);
    }
  }

  // The lift and stair slab of the research tower is pale precast: joints on every floor and narrow window columns near its corners.
  function precast({ panel }: Wall, a: number, b: number, y: number, top: number, columns: readonly number[]) {
    panel(a, b, y, top, 0.05, stone);
    for (let h = top - 4.05; h > y; h -= 4.05) {
      panel(a, b, h, h + 0.05, 0.065, seam);
      for (const c of columns) {
        panel(c - 0.72, c + 0.72, h + 1.05, h + 3.05, 0.07, dark);
        panel(c - 0.72, c + 0.72, h + 1.05, h + 3.05, 0.1, window);
      }
    }
  }

  const towerEast = wall("east", 124.3), towerNorth = wall("north", -579.5);
  grille(towerEast, -604.5, -579.5, 14.87, 18.46);
  grille(towerNorth, 69, 124.3, 14.87, 18.46);
  labs(towerEast, -604.5, -579.5, 18.46, 54.1);
  labs(towerEast, -617, -604.5, 16.1, 65.1);
  labs(towerNorth, 61.6, 124.3, 18.46, 54.1);
  precast(wall("north", -604.5), 67.9, 124.3, 54.1, 65.1, []);
  labs(wall("west", 61.6), -604.5, -579.5, 3.8, 54.1);
  precast(wall("west", 67.9), -617, -604.5, 9.5, 65.1, [-615.2]);
  precast(wall("south", -617), 67.9, 94, 9.5, 65.1, [70, 73.4]);
  precast(wall("south", -617), 94, 124.3, 9.5, 65.1, [118.8, 122.2]);
  labs(towerNorth, 61.6, 69, 0.3, 18.46);
  towerNorth.rib(124.27, 124.376, 18.46, 54.13, -0.04, 0.078, metal);
  towerNorth.rib(61.52, 61.644, 0.3, 54.13, -0.04, 0.078, metal);
  towerNorth.rib(61.52, 124.38, 54.1, 54.78, -0.31, 0.08, metal);
  towerEast.rib(-604.5, -579.82, 54.1, 54.78, -0.31, 0.08, metal);
  // Pale elevator spine in the east reflection, with a mint strip alongside.
  towerEast.rib(-610.1, -604.7, 16.1, 65.24, 0.1, 0.47, stone);
  towerEast.panel(-612.6, -610.1, 16.1, 65.1, 0.11, [0.58, 0.77, 0.73, 1]);
  for (let h = 16.9; h < 65; h += 0.88) {
    towerEast.panel(-612.6, -610.1, h, h + 0.034, 0.134, frame);
    towerEast.panel(-610.1, -604.7, h, h + 0.029, 0.48, seam);
  }
  // Mechanical plant. Keep the actual pair of fan rows from the roof fit.
  grille(wall("south", -625.2), 94.4, 114.6, 62.2, 73);
  grille(wall("north", -610), 94.4, 114.6, 66, 73);
  grille(wall("north", -592), 75.3, 82.7, 55, 61.4);

  // Seven horizontal lights of frosted green glass wrap just the northeast
  // corner. The remainder of the long return is satin metal with thin joints.
  function podium({ panel, rib }: Wall, a: number, b: number, metalAt: number, glassAt: number) {
    const low = 8.3, top = 14.96;
    panel(a, b, 4.05, 16.1, 0.018, stone);
    panel(a, b, 5.43, 6.89, 0.045, granite);
    const bays = Math.round((b - a) / 6.08);
    for (let i = 1; i < bays; i++) {
      const c = b - (b - a) * i / bays;
      rib(c - 0.48, c + 0.48, 5.425, 6.895, 0.033, 0.104, stone);
    }
    for (let i = 1; i < bays * 2; i++) {
      const c = b - (b - a) * i / (bays * 2);
      panel(c, c + 0.019, 4.05, 16.1, 0.026, seam);
    }
    panel(metalAt, glassAt, low, top, 0.04, metal);
    panel(glassAt, b, low, top, 0.04, [0.47, 0.71, 0.68, 1]);

    for (let h = 0; h <= 7; h++) {
      const y = low + h * (top - low) / 7;
      panel(metalAt, glassAt, y - 0.012, y + 0.012, 0.065, frame);
      if (h === 0 || h === 7) rib(glassAt, b, y - 0.048, y + 0.048, 0.045, 0.14, frame);
    }
    const panes = Math.round((b - glassAt) / 3.1);
    for (let j = 0; j < panes; j++) {
      const c = glassAt + (b - glassAt) * j / panes;
      panel(c, glassAt + (b - glassAt) * (j + 1) / panes, low, top, 0.117, mint, 7);
    }
  }
  podium(wall("east", 126.5), -617, -575.4, -605, -599.65);
  podium(wall("north", -575.4), 69, 126.5, 80.1, 113.1);
  const lobby = wall("east", 125.45), passage = wall("north", -576.4);

  function pier({ rib, panel }: Wall, a: number, b: number, bottom: number, depth: number) {
    rib(a, b, bottom, 4.05, 0, depth, stone, true);
    for (const h of [0.42, 1.37, 3.57]) panel(a, b, h, h + 0.028, depth + 0.012, seam);
  }
  for (const [a, b] of [[-617, -611.9], [-607.35, -606.35], [-601.25, -600.25],
    [-595.15, -594.15], [-590.09, -586.06], [-582.91, -581.76], [-576.98, -575.4]] as const) {
    pier(lobby, a, b, a > -577 ? -0.22 : 0.425, 1.05);
  }
  pier(passage, 124.22, 125.45, -0.22, 1);
  pier(passage, 115.1, 118.78, -0.22, 1);
  for (const [a, b] of [[69, 88.3], [89.7, 100.5], [106, 108]] as const) {
    pier(passage, a, b, -0.22, 1);
  }
  grille(passage, 88.3, 89.7, 0.5, 4.02);
  grille(passage, 113.9, 115.1, 0.14, 4.02);

  function lobbyBank({ panel, rib }: Wall, a: number, b: number, bottom: number) {
    panel(a, b, bottom, 4.02, 0.02, [0.27, 0.28, 0.237, 1]);
    panel(a, b, bottom + 0.38, bottom + 0.88, 0.034, [0.43, 0.287, 0.207, 1]);
    panel(a, b, bottom, 4.02, 0.053, window);
    rib(a, b, 3.45, 3.51, 0, 0.089, frame);
    for (const c of [a, b]) rib(c - 0.032, c + 0.032, bottom, 4.02, 0, 0.09, frame);
  }
  for (const [a, b] of [[-611.9, -607.35], [-606.35, -601.25], [-600.25, -595.15],
    [-594.15, -590.09], [-586.06, -582.91], [-581.76, -576.98]] as const) lobbyBank(lobby, a, b, 0.43);
  lobbyBank(passage, 118.78, 124.22, 0.43);
  lobbyBank(passage, 100.5, 106, 0.38);
  lobbyBank(passage, 108, 113.9, 0.22);
  for (const door of LANGFORD_DOORS) {
    const east = door.axis === "w";
    const center = east ? door.u : door.w, half = door.width / 2;
    const { rib, panel } = east ? lobby : passage;
    const top = door.height + door.y;
    panel(center - half, center + half, door.y, top, 0.075, [0.19, 0.23, 0.225, 1]);
    panel(center - half, center + half, door.y, top, 0.105, window);
    for (const pos of [center - half, center, center + half]) rib(pos - 0.05, pos + 0.05, door.y, top, 0.08, 0.15, metal);
    for (const h of [door.y, top - 0.09]) rib(center - half, center + half, h, h + 0.09, 0.07, 0.15, metal);
    for (const x of [center - 0.19, center + 0.19]) {
      rib(x - 0.022, x + 0.022, 1.23, 1.86, 0.19, 0.227, metal);
      for (const h of [1.23, 1.82]) rib(x - 0.02, x + 0.02, h, h + 0.04, 0.103, 0.2, metal);
    }
  }
  // Cantilevered glass awning with a slim silver fascia, translucent upstand,
  // point fixings, recessed lights and transverse glazing bars.
  const start = -612, end = -575.43;
  box(detail, start, end, 128.88, 129.04, 4.06, 4.39, metal);
  box(detail, end - 0.12, end, 126.49, 129.04, 4.06, 4.39, metal);
  face(glass, [point(start, 126.5, 4.32), point(end, 126.5, 4.32), point(end, 129, 4.32), point(start, 129, 4.32)], [0, 1, 0], mint);
  wall("east", 128.99).panel(start, end, 4.39, 4.56, 0, mint);
  for (let i = 0; i <= 24; i++) {
    const u = start + i * (end - start) / 24;
    box(detail, u - 0.037, u + 0.037, 126.46, 129, 4.115, 4.31, metal);
    box(detail, u - 0.037, u + 0.037, 128.94, 129.015, 4.39, 4.47, frame);
    if (i % 2 === 1) box(detail, u - 0.092, u + 0.092, 125.81, 125.99, 4.024, 4.054, warm);
  }
  for (let i = 0; i < 6; i++) {
    const [x, z] = gridPoint(grid, -575.99, 127.05 + i * 0.84);
    addCylinder(detail, x, baseY + 0.3, z, 0.062, 0.89, 10, metal);
    addCylinder(detail, x, baseY + 1.11, z, 0.065, 0.03, 10, frame);
  }
  // Flagstaff behind the raised planter, visible in IMG_5715 at 44 s.
  const pole = -602.3;
  const [px, py, pz] = point(pole, 135.76, 0.95);
  addCylinder(detail, px, py, pz, 0.09, 11.6, 14, metal);
  addDome(detail, px, py + 11.6, pz, 0.135, 0.18, metal);
  const cloth = (t: number, r: number, offset = 0) => point(pole - t * 3.42,
    135.76 + 0.2 * Math.sin(9.3 * t) * t + offset, 12.28 - r * 1.8 - t * 0.55 + 0.09 * Math.sin(6 * t) * t);
  const [nx, nz] = gridPoint(grid, 0, 1);
  const red = [0.72, 0.105, 0.16, 1], ivory = [0.985, 0.964, 0.93, 1], blue = [0.14, 0.21, 0.34, 1];
  for (let j = 0; j < 15; j++) for (let i = 0; i < 13; i++) {
    const a = j / 15, b = (j + 1) / 15, c = i / 13, d = (i + 1) / 13;
    const stripe = i < 7 && j < 6 ? blue : i % 2 === 0 ? red : ivory;
    const corners = [cloth(a, c), cloth(b, c), cloth(b, d), cloth(a, d)];
    for (const sign of [1, -1]) face(detail, corners, [nx * sign, 0, nz * sign], stripe);
  }
  for (let row = 0; row < 9; row++) for (let col = 0; col < 6 - row % 2; col++) {
    const t = (col + 0.5 + (row % 2) / 2) / 15, r = (row + 0.5) * 7 / (9 * 13);
    for (const sign of [1, -1]) {
      const offset = 0.008 * sign;
      face(detail, [cloth(t - 0.009, r, offset), cloth(t, r - 0.018, offset),
        cloth(t + 0.009, r, offset), cloth(t, r + 0.018, offset)], [nx * sign, 0, nz * sign], ivory);
    }
  }
  addGuardianSpirit(roofs, grid, groundAt);
}
