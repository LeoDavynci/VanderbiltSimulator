// Turns one floor from tools/python/ready_floor_to_plan.py into walls and rooms in the plan format (shared/interiorPlan.ts).
// Its input is meters on the drawing sheet (x east, y north). Plan pixels are 20 per meter from the sheet's top left.
import { inRect, layoutInterior, toUw, nearPolygon, type PlanFrame, type PlanOpening, type PlanPathWall, type PlanPoint, type PlanRect, type PlanRoom, type PlanWall, type StairRun } from "../../shared/interiorPlan";
import type { FurnitureKind, PlanFurniture } from "../../shared/interiorFurniture";
import { CONFIG } from "../../src/core/config";
import { PLAN_DIMS } from "../../src/world/planInterior";

export const PX_PER_M = 20;
export const LEGACY_SHEET_HEIGHT = 8.5;
/** How far a door or window may sit from the wall line it belongs to, and how near along it, meters. */
const OFF_LINE = 0.45, REACH = 0.6;
/** Wall pieces this close across are the same wall. */
const SAME_LINE = 0.1;
const SF_TO_M2 = 0.09290304;
const PIXEL_ROUNDING = 10;

interface ReadyRoom {
  id: string;
  use: string;
  inside?: PlanPoint;
  /** Bounds of the matched region, [west, south, east, north] in sheet meters. */
  bbox?: readonly [west: number, south: number, east: number, north: number];
  sf?: number;
  areaErr?: number;
}

export interface ReadyPlan {
  metersPerSheetUnit: number;
  /** Sheet height in sheet units, when the drawing is not 11 x 8.5 (ESB is 36 x 24). */
  sheetHeight?: number;
  rasterPixelsPerSheetUnit?: number;
  /** [x1, y1, x2, y2, thickness, paired] */
  walls: number[][];
  /** ["h" | "v", at, from, to] */
  doorLines: [string, number, number, number][];
  /** slanted: the opening is in `paths`, and the door line only approximates it. */
  doorLinks?: { i: number; added: boolean; slanted?: true }[];
  /** Diagonal and curved walls in sheet meters. Openings are counted along the wall from its first point. */
  paths?: { points: PlanPoint[]; t: number; openings: { kind: "door" | "window"; a: number; b: number }[] }[];
  /** axis "x" runs along x with at = y, "y" the other way, "d" diagonal. */
  windows: { axis: string; at?: number; a?: number; b?: number }[];
  /** From tools/ready/furniture.py: sheet meters, and degrees clockwise from the top of the sheet. */
  furniture?: { kind: FurnitureKind; at: PlanPoint; turn: number; size: number[]; count?: number; room: string }[];
  /** From tools/ready/stairs.py: the first and last step line drawn, in sheet meters. */
  flights?: { room: string; start: [PlanPoint, PlanPoint]; end: [PlanPoint, PlanPoint]; lines: number; tread: number }[];
  rooms: ReadyRoom[];
  /** [x1, y1, x2, y2, layer] room and void edges in sheet meters. */
  boundaries?: number[][];
  hallDoors?: { code: string; kind: string; at: [number, number] }[];
  communityRooms?: { code: string }[];
}

export interface ReadyFloor {
  slabs: PlanRect[];
  walls: PlanWall[];
  paths: PlanPathWall[];
  rooms: PlanRoom[];
  furniture?: PlanFurniture[];
  /** What the plan format could not take. */
  skipped: { angledWalls: number; angledWindows: number; looseDoors: number; looseWindows: number; inferredDoors: number };
}

interface Gap { kind: PlanOpening["kind"]; a: number; b: number }
/** A straight wall in sheet meters; dir "x" runs east to west at y = at. */
interface Line { dir: "x" | "y"; at: number; lo: number; hi: number; t: number; gaps: Gap[] }

/** Joins the wall pieces around an opening into one wall that carries it. False when no wall is near. */
function place(lines: Line[], dir: Line["dir"], at: number, gap: Gap): boolean {
  const near = lines.filter((l) => l.dir === dir && Math.abs(l.at - at) <= OFF_LINE && gap.a - REACH <= l.hi && gap.b + REACH >= l.lo);
  if (!near.length) return false;
  const best = near.reduce((p, q) => (Math.abs(q.at - at) < Math.abs(p.at - at) ? q : p));
  const same = near.filter((l) => Math.abs(l.at - best.at) <= SAME_LINE);
  const gaps = same.flatMap((l) => l.gaps);
  if (gaps.some((g) => gap.a < g.b - 0.02 && gap.b > g.a + 0.02)) return true; // already open here
  const joined: Line = {
    dir, at: best.at, t: Math.max(...same.map((l) => l.t)), gaps: [...gaps, gap],
    lo: Math.min(gap.a, ...same.map((l) => l.lo)), hi: Math.max(gap.b, ...same.map((l) => l.hi)),
  };
  for (const l of same) lines.splice(lines.indexOf(l), 1);
  lines.push(joined);
  return true;
}

function pointAlong(points: readonly PlanPoint[], distance: number): PlanPoint {
  let left = distance;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1]!, [bx, by] = points[i]!, length = Math.hypot(bx - ax, by - ay);
    if (left <= length && length) return [ax + (bx - ax) * left / length, ay + (by - ay) * left / length];
    left -= length;
  }
  return points[points.length - 1]!;
}

/** Searches the closed CAD space containing the original point, with a bounding box as a leak check. */
function roomPoint(
  room: ReadyRoom, plan: ReadyPlan, toPixels: (point: PlanPoint) => PlanPoint, walkable: (point: PlanPoint) => boolean,
): PlanPoint {
  const seed = room.inside!;
  const original = toPixels(seed);
  const { bbox, sf, areaErr } = room;
  if (!bbox || !plan.boundaries?.length || walkable(original)) return original;
  const [west, south, east, north] = bbox;
  const step = plan.metersPerSheetUnit / (plan.rasterPixelsPerSheetUnit ?? 200);
  if (!Number.isFinite(step) || step <= 0 || ![...bbox, ...seed].every(Number.isFinite)
    || seed[0] < west || seed[0] > east || seed[1] < south || seed[1] > north) return original;
  // The area match supplies an upper bound, including the rounding of the recorded relative error.
  const maxArea = sf !== undefined && sf > 0 && areaErr !== undefined && areaErr >= 0 && areaErr < 0.9999
    ? sf * SF_TO_M2 / (1 - areaErr - 0.0001) : Infinity;
  return searchRoom(seed, bbox, plan.boundaries, step, maxArea, toPixels, walkable)
    ?? searchRoom(seed, bbox, plan.boundaries, step / 2, maxArea, toPixels, walkable) ?? original;
}

function searchRoom(
  seed: PlanPoint, [west, south, east, north]: NonNullable<ReadyRoom["bbox"]>, boundaries: number[][], step: number,
  maxArea: number, toPixels: (point: PlanPoint) => PlanPoint, walkable: (point: PlanPoint) => boolean,
): PlanPoint | undefined {
  if (step <= 1 / (PX_PER_M * PIXEL_ROUNDING)) return;
  const x0 = Math.floor(west / step) - 2, y0 = Math.floor(south / step) - 2;
  const cols = Math.ceil(east / step) - x0 + 3, rows = Math.ceil(north / step) - y0 + 3;
  const cells = new Uint8Array(cols * rows);
  const mark = (x: number, y: number): void => {
    if (x >= 0 && x < cols && y >= 0 && y < rows) cells[y * cols + x] = 1;
  };
  for (const [ax, ay, bx, by] of boundaries) {
    if (ax === undefined || ay === undefined || bx === undefined || by === undefined
      || ![ax, ay, bx, by].every(Number.isFinite)) continue;
    if (Math.max(ax, bx) < (x0 - 1) * step || Math.min(ax, bx) > (x0 + cols) * step
      || Math.max(ay, by) < (y0 - 1) * step || Math.min(ay, by) > (y0 + rows) * step) continue;
    // Paint every cell the edge can touch: half a cell diagonal plus half the sample spacing.
    const count = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 4 / step));
    for (let i = 0; i <= count; i++) {
      const x = (ax + (bx - ax) * i / count) / step - x0;
      const y = (ay + (by - ay) * i / count) / step - y0;
      for (const col of [Math.floor(x), Math.ceil(x)]) {
        for (const row of [Math.floor(y), Math.ceil(y)]) {
          if (Math.hypot(col - x, row - y) <= Math.SQRT1_2 + 1 / 8) mark(col, row);
        }
      }
    }
  }

  const start = (Math.round(seed[1] / step) - y0) * cols + Math.round(seed[0] / step) - x0;
  if (cells[start]) return;
  const queue = [start];
  cells[start] = 1;
  let best: PlanPoint | undefined, bestDistance = Infinity;
  for (let i = 0; i < queue.length; i++) {
    const index = queue[i]!, col = index % cols, row = (index - col) / cols;
    if (col === 0 || col === cols - 1 || row === 0 || row === rows - 1 || queue.length * step * step > maxArea) return;
    for (const next of [index - 1, index + 1, index - cols, index + cols]) {
      if (cells[next]) continue;
      cells[next] = 1;
      queue.push(next);
    }
    const x = (col + x0) * step, y = (row + y0) * step;
    if (x < west || x > east || y < south || y > north) continue;
    const distance = Math.hypot(x - seed[0], y - seed[1]);
    if (distance >= bestDistance) continue;
    const point = toPixels([x, y]);
    if (!walkable(point)) continue;
    best = point;
    bestDistance = distance;
  }
  return best;
}

/** The pieces the drawing shows. A chair keeps its usual size: its outline on paper includes arms and wheels. */
export function readyFurniture(plan: ReadyPlan): PlanFurniture[] {
  const height = (plan.sheetHeight ?? LEGACY_SHEET_HEIGHT) * plan.metersPerSheetUnit;
  return (plan.furniture ?? []).map(({ kind, at: [x, y], turn, size, count }): PlanFurniture => ({
    kind, at: [Math.round(x * PX_PER_M), Math.round((height - y) * PX_PER_M)], turn: Math.round(turn), ...(kind === "chair" ? {} : { size: [size[0], size[1]] }), ...(count === undefined ? {} : { count }),
  }));
}

/** The flights the drawing shows, ready for the `runs` of a turning stair. Which end is up is not known. A run starts half a step
 * before its first riser and ends half a step after its last. */
export function readyFlights(plan: ReadyPlan): (Pick<StairRun<PlanPoint>, "start" | "end" | "steps"> & { room: string })[] {
  const height = (plan.sheetHeight ?? LEGACY_SHEET_HEIGHT) * plan.metersPerSheetUnit;
  const pixel = ([x, y]: PlanPoint): PlanPoint => [Math.round(x * PX_PER_M * 10) / 10, Math.round((height - y) * PX_PER_M * 10) / 10];
  return (plan.flights ?? []).map(({ room, start, end, lines }) => {
    const beyond = (from: PlanPoint, to: PlanPoint): PlanPoint => pixel([0, 1].map((i) => to[i]! + (to[i]! - from[i]!) / (lines - 1) / 2) as unknown as PlanPoint);
    return { room, start: [beyond(end[0], start[0]), beyond(end[1], start[1])], end: [beyond(start[0], end[0]), beyond(start[1], end[1])], steps: lines };
  });
}

/** Room points keep clear of the furniture. With `hallways`, only corridors and community rooms are walked: other room doors stay shut. */
export function readyFloor(plan: ReadyPlan, hallways = false, approvedDoors: ReadonlySet<number> = new Set(), furniture?: PlanFurniture[]): ReadyFloor {
  const skipped = { angledWalls: 0, angledWindows: 0, looseDoors: 0, looseWindows: 0, inferredDoors: 0 };
  const lines: Line[] = [];
  for (const [x1 = 0, y1 = 0, x2 = 0, y2 = 0, t = 0] of plan.walls) {
    const flat = Math.abs(y1 - y2) < 0.01, upright = Math.abs(x1 - x2) < 0.01;
    if (flat === upright) {
      if (!plan.paths) skipped.angledWalls++; // otherwise the converter lists it in paths
    }
    else if (flat) lines.push({ dir: "x", at: y1, lo: Math.min(x1, x2), hi: Math.max(x1, x2), t, gaps: [] });
    else lines.push({ dir: "y", at: x1, lo: Math.min(y1, y2), hi: Math.max(y1, y2), t, gaps: [] });
  }

  const community = new Set((plan.communityRooms ?? []).map((r) => r.code));
  const shutDoors = (plan.hallDoors ?? []).filter((d) => d.kind === "room" && !community.has(d.code));
  const isShut = ([x, y]: PlanPoint): boolean => hallways && shutDoors.some((d) => Math.hypot(d.at[0] - x, d.at[1] - y) <= REACH);
  const onPath = new Set(plan.doorLinks?.filter((link) => link.slanted).map((link) => link.i));
  const inferred = new Set(plan.doorLinks?.filter((link) => link.added).map((link) => link.i));
  for (const [index, [axis, at, a, b]] of plan.doorLines.entries()) {
    if (onPath.has(index)) continue;
    if (inferred.has(index) && !approvedDoors.has(index)) {
      skipped.inferredDoors++;
      continue;
    }
    const mid: [number, number] = axis === "h" ? [(a + b) / 2, at] : [at, (a + b) / 2];
    const shut = isShut(mid);
    if (!place(lines, axis === "h" ? "x" : "y", at, { kind: shut ? "shut" : "door", a, b })) skipped.looseDoors++;
  }
  for (const w of plan.windows) {
    if (w.axis === "d") {
      if (!plan.paths) skipped.angledWindows++;
    }
    else if (!place(lines, w.axis === "x" ? "x" : "y", w.at!, { kind: "window", a: w.a!, b: w.b! })) skipped.looseWindows++;
  }

  const height = (plan.sheetHeight ?? LEGACY_SHEET_HEIGHT) * plan.metersPerSheetUnit;
  const px = (x: number): number => Math.round(x * PX_PER_M * PIXEL_ROUNDING) / PIXEL_ROUNDING;
  const py = (y: number): number => px(height - y);
  const walls = lines.map((l): PlanWall => {
    const flat = l.dir === "x";
    const openings = l.gaps.map((g) => (flat ? { kind: g.kind, a: px(g.a), b: px(g.b) } : { kind: g.kind, a: py(g.b), b: py(g.a) }))
      .sort((p, q) => p.a - q.a);
    return {
      dir: l.dir, at: flat ? py(l.at) : px(l.at), from: flat ? px(l.lo) : py(l.hi), to: flat ? px(l.hi) : py(l.lo), t: px(l.t),
      ...(openings.length ? { openings } : {}),
    };
  });

  const paths = (plan.paths ?? []).map((p): PlanPathWall => ({
    points: p.points.map(([x, y]): PlanPoint => [px(x), py(y)]), t: px(p.t),
    ...(p.openings.length ? { openings: p.openings.map((o) => ({ kind: o.kind === "door" && isShut(pointAlong(p.points, (o.a + o.b) / 2)) ? "shut" : o.kind, a: px(o.a), b: px(o.b) })) } : {}),
  }));

  const corners = paths.flatMap((p) => p.points);
  const xs = [...walls.flatMap((w) => (w.dir === "x" ? [w.from, w.to] : [w.at])), ...corners.map((p) => p[0])];
  const ys = [...walls.flatMap((w) => (w.dir === "y" ? [w.from, w.to] : [w.at])), ...corners.map((p) => p[1])];
  const slabs: PlanRect[] = walls.length ? [[Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]] : [];
  const toPixels = ([x, y]: PlanPoint): PlanPoint => [px(x), py(y)];
  // Stairs and lifts are added to the plan by hand, so their rooms are not places to walk to.
  const sourceRooms = plan.rooms.filter((r) => r.inside && !r.use.startsWith("W0") && (!hallways || r.use === "940" || community.has(r.id)));
  let locate = (r: ReadyRoom): PlanPoint => toPixels(r.inside!);
  if (plan.boundaries?.length && sourceRooms.some((r) => r.bbox)) {
    const frame: PlanFrame = { px: [0, 0], uw: [0, 0], pxPerM: PX_PER_M, top: "+u" };
    const { check } = CONFIG.planInterior;
    const { height: walkerHeight, radius } = CONFIG.student;
    const floor = layoutInterior({
      slug: "ready", buildingId: "ready", elevation: 0, grid: 0, frame, storey: check.minStorey,
      floors: [{ id: "1", y: 0, walls, paths, slabs, furniture }],
    }, PLAN_DIMS).floors[0]!;
    const blocks = (p: { y: number; h: number }): boolean => p.y < walkerHeight && p.y + p.h > check.stepHeight;
    const solids = floor.pieces.filter(blocks), slanted = [...floor.slanted, ...floor.solids].filter(blocks);
    // Registration can shift the check cell center by half a cell in either axis.
    const walkable = (point: PlanPoint): boolean => {
      const at = toUw(frame, point), halfCell = check.cell / 2;
      return floor.slabs.some((s) => inRect(s, at, -halfCell)) && !solids.some((p) => inRect(p, at, radius + halfCell))
        && !slanted.some((p) => nearPolygon(p.points, at, radius + halfCell));
    };
    // Past desks and beds, but not through walls, to the nearest place to stand.
    const inWall = (point: PlanPoint): boolean => {
      const at = toUw(frame, point);
      return floor.pieces.some((p) => blocks(p) && inRect(p, at, check.cell / 2)) || floor.slanted.some((p) => blocks(p) && nearPolygon(p.points, at, check.cell / 2));
    };
    const besideFurniture = (from: PlanPoint, [west, south, east, north]: NonNullable<ReadyRoom["bbox"]>): PlanPoint => {
      const step = check.cell * PX_PER_M, queue: PlanPoint[] = [from], seen = new Set([from.join()]);
      const [left, top] = toPixels([west, north]), [right, bottom] = toPixels([east, south]);
      for (const point of queue) {
        if (walkable(point)) return point;
        for (const [dx, dy] of [[step, 0], [-step, 0], [0, step], [0, -step]] as const) {
          const next: PlanPoint = [Math.round((point[0] + dx) * PIXEL_ROUNDING) / PIXEL_ROUNDING, Math.round((point[1] + dy) * PIXEL_ROUNDING) / PIXEL_ROUNDING];
          if (next[0] < left || next[0] > right || next[1] < top || next[1] > bottom || seen.has(next.join()) || inWall(next)) continue;
          seen.add(next.join());
          queue.push(next);
        }
      }
      return from;
    };
    locate = (r) => {
      const point = roomPoint(r, plan, toPixels, walkable);
      return furniture && r.bbox && !walkable(point) ? besideFurniture(point, r.bbox) : point;
    };
  }
  const rooms = sourceRooms.map((r): PlanRoom => ({ name: r.id, at: locate(r) }));
  return { slabs, walls, paths, rooms, ...(furniture ? { furniture } : {}), skipped };
}
