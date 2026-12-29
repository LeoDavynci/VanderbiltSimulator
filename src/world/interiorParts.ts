import type { FurnitureSeat } from "../props/furnitureSeats";
import { gridPoint } from "../../shared/grid";
import { OVER, UNDER } from "../../shared/interiorFurniture";
import type { BuildingEntrance } from "./buildingEntrances";
import { tri, vert, type MeshData, type V } from "./buildingGeometry";
import { addBox } from "./buildingParts";
import type { ElevatorCabin } from "./elevatorPart";
import type { FinishSheet } from "./finishSheet";
import type { LiveScreen } from "./liveScreen";

const RAD = Math.PI / 180;

export interface InteriorLight { x: number; y: number; z: number; range: number; intensity: number; /** Its own color, where a room is not lit in the building's one lamp color. */ color?: readonly [number, number, number] }

/** One lighting group of an interior: its meshes are lit only by its own lights when there are several groups. */
export interface InteriorLayer {
  /** Floors sharing an open stair or atrium can opt into a common visibility group. */
  renderGroup?: string;
  /** Its detail and doors are drawn only while the player is on this floor. Walls and slabs always are, they show from the stairs. */
  ownDetail?: true;
  solid: MeshData;
  detail: MeshData;
  glass: MeshData;
  glow: MeshData;
  lights: InteriorLight[];
  seats?: FurnitureSeat[];
  swingDoors?: SwingDoor[];
}

/** Meshes, lights and doors of one generated interior, in world x/z at floor height 0. */
export interface RoomDoor {
  name: string;
  x: number; y: number; z: number;
  tx: number; tz: number;
  width: number; height: number;
  leaves: { data: MeshData; side: number }[];
}

/** A room door. x and z are the middle of the doorway, t runs along its wall, n is the way the leaves swing. */
export interface SwingDoor { x: number; z: number; tx: number; tz: number; nx: number; nz: number; /** The end along t the leaf hangs from, 0 for a pair. */ hang: -1 | 0 | 1; width: number; height: number; /** Of a toilet stall. */ stall?: true }

export interface InteriorBuild extends InteriorLayer {
  roomDoors?: RoomDoor[];
  /** The leaf of the swing doors, one meter wide and high from its hinge. */
  swingLeaf?: MeshData;
  /** The same for the doors of toilet stalls. */
  stallLeaf?: MeshData;
  exits: BuildingEntrance[];
  /** Which of the building's outside doors an inside exit comes out of. Without it you return the way you came. */
  outsideFor?: (exit: BuildingEntrance, doors: readonly BuildingEntrance[]) => BuildingEntrance | undefined;
  spawn: (outside: BuildingEntrance) => { x: number; y: number; z: number; yaw: number };
  /** Extra floors, invisible walking ramps and elevator doors for multi-storey interiors. */
  storeys?: InteriorStorey[];
  /**
   * Keep every storey lit at once, each light reaching only its own storey's meshes, so every storey
   * gets the full light budget. Use for open atriums where floors see each other. Without it only the
   * walker's current storey is lit.
   */
  isolateLights?: boolean;
  /** A storey with more lamps than one surface takes (CONFIG.planInterior.surfaceLamps) lights every spot with all lamps in reach, not just the first few. */
  clusterLights?: boolean;
  walk?: MeshData;
  /** Unseen copy of the hung ceilings, which stop the player and the camera. */
  ceilings?: MeshData;
  exteriorWindows?: MeshData;
  tintedWindows?: MeshData;
  clear?: MeshData; // see-through glass
  elevators?: InteriorElevator[];
  decals?: { /** Light the walls and floors with the sheet too; "all" does the furniture as well. */ surfaceFinish?: boolean | "all"; mesh: MeshData; size: number; paint: (ctx: CanvasRenderingContext2D) => void };
  finishes?: FinishSheet; // patterns of the shared floors, ceilings and walls, lit on the solid and detail meshes
  signs?: { mesh: MeshData; size: number; paint: (ctx: CanvasRenderingContext2D) => void }; // room number plaques, on a sheet of their own
  screens?: LiveScreen[]; // lit boards that move
  shutter?: { initiallyOpen?: boolean; target: BuildingEntrance; mesh: MeshData; lift: number; seconds: number };
}

export interface InteriorStorey extends InteriorLayer { id: string; /** Height above level 1; defaults to the Alumni level of this id. */ y?: number }

export interface InteriorElevator extends BuildingEntrance {
  cabin: ElevatorCabin;
  yaw: number;
  car: string;
  floor: string;
  arrive: { x: number; y: number; z: number; yaw: number };
}

/** A point on a building grid with a height: [u, w, y]. */
export type GridPoint3 = readonly [number, number, number];

function toWorld(grid: number, p: GridPoint3): V {
  const [x, z] = gridPoint(grid, p[0], p[1]);
  return [x, p[2], z];
}

function sub(a: V, b: V): V { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function cross(a: V, b: V): V { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function unit(a: V): V {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}

/** Flat polygon through grid points, drawn from both sides (sloped ceilings, gable fills). */
export function addPolygon(m: MeshData, grid: number, pts: readonly GridPoint3[], color: readonly number[]): void {
  if (pts.length < 3) return;
  const w = pts.map((p) => toWorld(grid, p));
  let n: V = [0, 0, 0];
  for (let i = 0; i < w.length; i++) {
    const a = w[i]!, b = w[(i + 1) % w.length]!;
    n = [n[0] + (a[1] - b[1]) * (a[2] + b[2]), n[1] + (a[2] - b[2]) * (a[0] + b[0]), n[2] + (a[0] - b[0]) * (a[1] + b[1])];
  }
  n = unit(n);
  for (const side of [n, [-n[0], -n[1], -n[2]] as V]) {
    const ids = w.map((p) => vert(m, p, side, [0, 0], color));
    for (let i = 1; i < ids.length - 1; i++) tri(m, ids[0]!, ids[i]!, ids[i + 1]!, side);
  }
}

/** A quad that collides from the side it faces only. With both sides in one place, someone can be pushed through. */
export function addSurface(m: MeshData, grid: number, quad: readonly GridPoint3[], facing: readonly [number, number, number]): void {
  const n: [number, number, number] = [...facing];
  const ids = quad.map(([u, w, y]) => {
    const [x, z] = gridPoint(grid, u, w);
    return vert(m, [x, y, z], n, [0, 0], [1, 1, 1, 1]);
  });
  tri(m, ids[0]!, ids[1]!, ids[2]!, n);
  tri(m, ids[0]!, ids[2]!, ids[3]!, n);
}

/** Upright prism over a convex grid polygon from y0 to y1 (tier steps, curved counters). `unseen` faces are left out. */
export function addPrism(m: MeshData, grid: number, poly: readonly (readonly [number, number])[], y0: number, y1: number, color: readonly number[], unseen: readonly number[] = []): void {
  if (poly.length < 3 || y1 - y0 < 1e-4) return;
  const base = poly.map(([u, w]) => toWorld(grid, [u, w, 0]));
  const up: V = [0, 1, 0], down: V = [0, -1, 0];
  for (const [y, way, face] of [[y1, up, OVER], [y0, down, UNDER]] as const) {
    if (unseen.includes(face)) continue;
    const flat = base.map((p) => vert(m, [p[0], y, p[2]], way, [0, 0], color));
    for (let i = 1; i < flat.length - 1; i++) tri(m, flat[0]!, flat[i]!, flat[i + 1]!, way);
  }
  let cx = 0, cz = 0;
  for (const p of base) { cx += p[0] / base.length; cz += p[2] / base.length; }
  for (let i = 0; i < base.length; i++) {
    if (unseen.includes(i)) continue;
    const a = base[i]!, b = base[(i + 1) % base.length]!;
    let n = unit([b[2] - a[2], 0, -(b[0] - a[0])]);
    const mx = (a[0] + b[0]) / 2 - cx, mz = (a[2] + b[2]) / 2 - cz;
    if (n[0] * mx + n[2] * mz < 0) n = [-n[0], 0, -n[2]];
    const q = [vert(m, [a[0], y0, a[2]], n, [0, 0], color), vert(m, [b[0], y0, b[2]], n, [0, 0], color),
      vert(m, [b[0], y1, b[2]], n, [0, 0], color), vert(m, [a[0], y1, a[2]], n, [0, 0], color)];
    tri(m, q[0]!, q[1]!, q[2]!, n);
    tri(m, q[0]!, q[2]!, q[3]!, n);
  }
}

/** Square-section beam between two grid points (rafters, sloped handrails, truss webs). */
export function addBeam(m: MeshData, grid: number, a: GridPoint3, b: GridPoint3, width: number, depth: number, color: readonly number[]): void {
  addWorldBeam(m, toWorld(grid, a), toWorld(grid, b), width, depth, color);
}

export function addWorldBeam(m: MeshData, p0: V, p1: V, width: number, depth: number, color: readonly number[]): void {
  const d = sub(p1, p0);
  if (Math.hypot(d[0], d[1], d[2]) < 1e-4) return;
  const dir = unit(d);
  const ref: V = Math.abs(dir[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
  const side = unit(cross(dir, ref));
  const up = unit(cross(side, dir));
  const hw = width / 2, hd = depth / 2;
  const corner = (p: V, s: number, t: number): V => [p[0] + side[0] * s * hw + up[0] * t * hd, p[1] + side[1] * s * hw + up[1] * t * hd, p[2] + side[2] * s * hw + up[2] * t * hd];
  const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
  for (let i = 0; i < 4; i++) {
    const [s0, t0] = ring[i]!, [s1, t1] = ring[(i + 1) % 4]!;
    const n = unit([side[0] * (s0 + s1) + up[0] * (t0 + t1), side[1] * (s0 + s1) + up[1] * (t0 + t1), side[2] * (s0 + s1) + up[2] * (t0 + t1)]);
    const q = [vert(m, corner(p0, s0, t0), n, [0, 0], color), vert(m, corner(p1, s0, t0), n, [0, 0], color),
      vert(m, corner(p1, s1, t1), n, [0, 0], color), vert(m, corner(p0, s1, t1), n, [0, 0], color)];
    tri(m, q[0]!, q[1]!, q[2]!, n);
    tri(m, q[0]!, q[2]!, q[3]!, n);
  }
  for (const [p, sgn] of [[p0, -1], [p1, 1]] as const) {
    const n: V = [dir[0] * sgn, dir[1] * sgn, dir[2] * sgn];
    const q = ring.map(([s, t]) => vert(m, corner(p, s, t), n, [0, 0], color));
    tri(m, q[0]!, q[1]!, q[2]!, n);
    tri(m, q[0]!, q[2]!, q[3]!, n);
  }
}

/** Clip a convex (u, w) polygon to the half-plane a*u + b*w <= c. */
export function clipHalfPlane(poly: readonly (readonly [number, number])[], a: number, b: number, c: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!, q = poly[(i + 1) % poly.length]!;
    const fp = a * p[0] + b * p[1] - c, fq = a * q[0] + b * q[1] - c;
    if (fp <= 0) out.push([p[0], p[1]]);
    if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) {
      const t = fp / (fp - fq);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  }
  return out;
}

/** Axis-aligned box on a building grid, given by its u and w spans. */
export function uwBox(
  m: MeshData,
  grid: number,
  u0: number,
  u1: number,
  w0: number,
  w1: number,
  y0: number,
  sy: number,
  color: readonly number[],
): void {
  const du = Math.max(0.02, Math.abs(u1 - u0));
  const dw = Math.max(0.02, Math.abs(w1 - w0));
  const [cx, cz] = gridPoint(grid, (u0 + u1) * 0.5, (w0 + w1) * 0.5);
  addBox(m, cx, y0, cz, dw, sy, du, grid * RAD, color);
}

/** Thin vertical slab from grid point a to grid point b. */
export function uwAngledSpan(
  m: MeshData,
  grid: number,
  a: readonly [number, number],
  b: readonly [number, number],
  thickness: number,
  y0: number,
  sy: number,
  color: readonly number[],
): void {
  const [x0, z0] = gridPoint(grid, a[0], a[1]);
  const [x1, z1] = gridPoint(grid, b[0], b[1]);
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  if (len < 0.05) return;
  // Run half a thickness past both ends so angled walls meet without a notch.
  addBox(m, (x0 + x1) * 0.5, y0, (z0 + z1) * 0.5, thickness, sy, len + thickness, Math.atan2(dx, dz), color);
}

/** Box centered on a grid point and turned by extra degrees relative to the grid. */
export function uwTurnedBox(
  m: MeshData,
  grid: number,
  u: number,
  w: number,
  du: number,
  dw: number,
  turn: number,
  y0: number,
  sy: number,
  color: readonly number[],
): void {
  const [cx, cz] = gridPoint(grid, u, w);
  addBox(m, cx, y0, cz, dw, sy, du, (grid + turn) * RAD, color);
}
