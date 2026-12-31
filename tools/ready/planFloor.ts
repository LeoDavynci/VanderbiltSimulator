// Turns one floor from tools/python/ready_floor_to_plan.py into walls and rooms in the plan format (shared/interiorPlan.ts).
// Its input is meters on the drawing sheet (x east, y north). Plan pixels are 20 per meter from the sheet's top left.
import { inRect, layoutInterior, toUw, nearPolygon, type PlanElevator, type PlanFrame, type PlanOpening, type PlanPathWall, type PlanPoint, type PlanRect, type PlanRoom, type PlanWall, type Side, type StairRun } from "../../shared/interiorPlan";
import type { FurnitureKind, PlanFurniture } from "../../shared/interiorFurniture";
import { CONFIG } from "../../src/core/config";
import { PLAN_DIMS } from "../../src/world/planInterior";

export const PX_PER_M = 20;
export const LEGACY_SHEET_HEIGHT = 8.5;
/** How far a door or window may sit from the wall line it belongs to, and how near along it, meters. */
const OFF_LINE = 0.45, REACH = 0.6;
/** A drawn leaf belongs to a doorway when its hinge is this near a jamb, its shut end this parallel to the wall, and its length this much
 * shorter or longer than the gap (lettering can hide part of one). `pair`: the same for two leaves together. Meters. */
const LEAF = { jamb: 0.27, straight: 0.95, short: 0.25, long: 0.35, pair: 0.4 };
/** Doorways this much farther from a hinge than the nearest one are the same doorway, listed twice, meters. */
const SAME_JAMB = 0.05;
/** Use codes of the spaces people pass through: lobbies, corridors, private circulation, vestibules, and outdoors balconies and canopies.
 * Their numbers get no sign. */
const PASSAGES: ReadonlySet<string> = new Set(["W05", "W06", "940", "360", "WWV", "WWB", "WWC"]);
const ELEVATOR = "W02";
/** How far the straight stand-in for a slanted doorway may be from it, meters. */
const STAND_IN = 1.2;
/** A traced wall that never gets this far from where it starts is a speck, meters. */
const SHORT_PATH = 0.05;
/** A wall this close to a doorway, meters, and this parallel to it is its own wall traced twice. Slivers under `least` meters stay. */
const DOUBLED = { off: 0.45, straight: 0.8, least: 0.1 };
/** Degrees off square that still count as a straight elevator doorway. */
const SQUARE = 2;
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
  doorLinks?: { i: number; /** The spaces it joins: north or west first. */ a?: string | null; b?: string | null; added: boolean; slanted?: true }[];
  /** Drawn swings of door leaves, angles in radians counterclockwise from east. */
  doorSwings?: { hinge: PlanPoint; radius: number; from: number; to: number }[];
  /** Diagonal and curved walls in sheet meters. Openings are counted along the wall from its first point. */
  paths?: { points: PlanPoint[]; t: number; openings: { kind: "door" | "window"; a: number; b: number }[] }[];
  /** axis "x" runs along x with at = y, "y" the other way, "d" diagonal. */
  windows: { axis: string; at?: number; a?: number; b?: number }[];
  /** From tools/ready/furniture.py: sheet meters, and degrees clockwise from the top of the sheet. */
  furniture?: { kind: FurnitureKind; at: PlanPoint; turn: number; size: number[]; count?: number; room: string }[];
  /** From tools/ready/stairs.py: the first and last step line drawn, in sheet meters. */
  flights?: { room: string; start: [PlanPoint, PlanPoint]; end: [PlanPoint, PlanPoint]; lines: number; tread: number }[];
  /** From tools/ready/elevators.py: every doorway of each elevator, in sheet meters and degrees clockwise from the top of the sheet. */
  elevators?: { room: string; doors: { at: PlanPoint; facing: number; width: number }[] }[];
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

/** lift: an elevator cuts this one itself, so the wall is only joined across it. */
type Gap = PlanOpening & { lift?: true };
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

/** Opens every other wall that runs along a doorway close in front of or behind it. The drawing has one wall there, traced twice. */
function clearDoorways(walls: readonly PlanWall[], paths: readonly PlanPathWall[]): { walls: PlanWall[]; paths: PlanPathWall[] } {
  const start = (w: PlanWall | PlanPathWall): number => ("dir" in w ? w.from : 0);
  const course = (w: PlanWall | PlanPathWall): readonly PlanPoint[] => (!("dir" in w) ? w.points : w.dir === "x" ? [[w.from, w.at], [w.to, w.at]] : [[w.at, w.from], [w.at, w.to]]);
  const doorways = [...walls, ...paths].flatMap((wall) => (wall.openings ?? []).filter((o) => o.kind === "door" || o.kind === "shut")
    .map((o) => ({ wall, a: pointAlong(course(wall), o.a - start(wall)), b: pointAlong(course(wall), o.b - start(wall)) })));
  const cleared = <W extends PlanWall | PlanPathWall>(wall: W): W => {
    const cuts: [number, number][] = [];
    let past = start(wall);
    course(wall).forEach((q, i, points) => {
      const p = points[i - 1] ?? q, length = Math.hypot(q[0] - p[0], q[1] - p[1]), way = [(q[0] - p[0]) / length, (q[1] - p[1]) / length] as const;
      if (!length) return;
      for (const { wall: own, a, b } of doorways) {
        const width = Math.hypot(b[0] - a[0], b[1] - a[1]), to = [(b[0] - a[0]) / width, (b[1] - a[1]) / width] as const;
        const beside = way[0] * to[0] + way[1] * to[1], away = to[0] * way[1] - to[1] * way[0];
        if (own === wall || Math.abs(beside) < DOUBLED.straight) continue;
        const along = (p[0] - a[0]) * to[0] + (p[1] - a[1]) * to[1], off = to[0] * (p[1] - a[1]) - to[1] * (p[0] - a[0]), reach = DOUBLED.off * PX_PER_M;
        const between = [[-along / beside, (width - along) / beside], Math.abs(away) > 1e-9 ? [(-reach - off) / away, (reach - off) / away] : Math.abs(off) <= reach ? [0, length] : [0, 0]];
        const from = Math.max(0, ...between.map((r) => Math.min(...r))), until = Math.min(length, ...between.map((r) => Math.max(...r)));
        if (until > from) cuts.push([past + from, past + until]);
      }
      past += length;
    });
    const openings = [...(wall.openings ?? [])].sort((p, q) => p.a - q.a), added: PlanOpening[] = [];
    let done = -Infinity;
    for (const [from, until] of cuts.sort((p, q) => p[0] - q[0])) {
      let a = Math.max(from, done);
      for (const o of [...openings.filter((o) => o.b > a && o.a < until), { a: until, b: until }]) {
        const last = added[added.length - 1];
        if (last && o.a > a && a - last.b < 0.01) last.b = o.a;
        else if (o.a > a) added.push({ kind: "door", a, b: o.a });
        a = Math.max(a, o.b);
      }
      done = Math.max(done, until);
    }
    const round = (v: number): number => Math.round(v * PIXEL_ROUNDING) / PIXEL_ROUNDING;
    const kept = added.map((o) => ({ ...o, a: round(o.a), b: round(o.b) })).filter((o) => o.b - o.a >= DOUBLED.least * PX_PER_M);
    return kept.length ? { ...wall, openings: [...openings, ...kept].sort((p, q) => p.a - q.a) } : wall;
  };
  return { walls: walls.map(cleared), paths: paths.map(cleared) };
}

/** The side of the sheet nearest to a direction in sheet meters. */
const sheetSide = (x: number, y: number): Side => (Math.abs(x) > Math.abs(y) ? (x > 0 ? "right" : "left") : y > 0 ? "top" : "bottom");

type Swing = NonNullable<ReadyPlan["doorSwings"]>[number];
type Doorway = readonly [a: PlanPoint, b: PlanPoint];
interface Leaf { swing: Swing; hinge: "a" | "b"; /** From its jamb, meters. */ off: number; side: number }

/** The leaves that could hang in the doorway from a to b: a swing that starts at a jamb and runs along the wall when shut. */
function leavesAt(swings: readonly Swing[], [a, b]: Doorway): Leaf[] {
  const width = Math.hypot(b[0] - a[0], b[1] - a[1]), way = [(b[0] - a[0]) / width, (b[1] - a[1]) / width] as const;
  const along = (x: number, y: number): number => x * way[0] + y * way[1], across = (x: number, y: number): number => y * way[0] - x * way[1];
  return swings.flatMap((swing) => ([["a", a, 1], ["b", b, -1]] as const).flatMap(([hinge, jamb, sign]) => {
    const { hinge: [x, y], from, to } = swing;
    const past = Math.abs(along(x - jamb[0], y - jamb[1])), off = Math.abs(across(x - jamb[0], y - jamb[1]));
    if (past > LEAF.jamb || off > OFF_LINE) return [];
    return [[from, to], [to, from]].filter(([shut]) => along(Math.cos(shut!), Math.sin(shut!)) * sign > LEAF.straight)
      .map(([, open]) => ({ swing, hinge, off: past + off, side: Math.sign(across(Math.cos(open!), Math.sin(open!))) }));
  }));
}

/** The leaf drawn in each doorway. A swing at the corner of a room fits the doorways on both walls: it belongs to the one it is nearest to. */
function drawnLeaves(plan: ReadyPlan, doorways: readonly Doorway[]) {
  const swings = plan.doorSwings ?? [], nearest = new Map<Swing, { off: number; at: Doorway }>();
  for (const at of doorways) for (const { swing, off } of leavesAt(swings, at)) if (off < (nearest.get(swing)?.off ?? Infinity)) nearest.set(swing, { off, at });
  const leaf = ([a, b]: Doorway): Pick<PlanOpening, "hinge" | "into"> => {
    const width = Math.hypot(b[0] - a[0], b[1] - a[1]), leaves = leavesAt(swings, [a, b]).filter((l) => l.off <= (nearest.get(l.swing)?.off ?? Infinity) + SAME_JAMB);
    const fits = [
      ...leaves.filter((l) => l.swing.radius > width - LEAF.short && l.swing.radius < width + LEAF.long)
        .map((l) => ({ hinge: l.hinge as "a" | "b" | "both", side: l.side, miss: l.off + Math.abs(l.swing.radius - width) })),
      ...leaves.flatMap((p) => leaves.filter((q) => p.hinge === "a" && q.hinge === "b" && Math.abs(p.swing.radius + q.swing.radius - width) < LEAF.pair)
        .map((q) => ({ hinge: "both" as const, side: p.side, miss: (p.off + q.off) / 2 + Math.abs(p.swing.radius + q.swing.radius - width) }))),
    ].sort((p, q) => p.miss - q.miss);
    const best = fits[0];
    return best ? { hinge: best.hinge, into: sheetSide(-best.side * (b[1] - a[1]), best.side * (b[0] - a[0])) } : {};
  };
  /** The doorway with both leaves of the drawn pair in it. Lettering or a column can hide half of one, so that only one leaf's width was measured. */
  const whole = ([a, b]: Doorway): Doorway => {
    const { hinge } = leaf([a, b]);
    if (hinge !== "a" && hinge !== "b") return [a, b];
    const [jamb, free] = hinge === "a" ? [a, b] : [b, a], width = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const way = [(free[0] - jamb[0]) / width, (free[1] - jamb[1]) / width] as const;
    for (const swing of swings) {
      const { hinge: [x, y], radius, from, to } = swing;
      const past = (x - free[0]) * way[0] + (y - free[1]) * way[1], off = Math.abs((y - free[1]) * way[0] - (x - free[0]) * way[1]);
      const facing = [from, to].some((shut) => Math.cos(shut) * way[0] + Math.sin(shut) * way[1] < -LEAF.straight);
      const [p, q] = nearest.get(swing)?.at ?? [a, b]; // the other half can be listed as a doorway too, a door round the corner is another one
      const across = Math.abs((q[0] - p[0]) * way[1] - (q[1] - p[1]) * way[0]) > Math.abs((q[0] - p[0]) * way[0] + (q[1] - p[1]) * way[1]);
      if (across || !facing || off > OFF_LINE || Math.abs(past - radius) > LEAF.jamb || Math.abs(radius - width) > LEAF.jamb) continue;
      const far: PlanPoint = [free[0] + way[0] * past, free[1] + way[1] * past];
      return hinge === "a" ? [a, far] : [far, b];
    }
    return [a, b];
  };
  return { leaf, whole };
}

/** Room numbers for the doorways, by index into doorLines. A door carries the number of the room deeper in the building, on the side
 * you come from. Between two equally far from the hallways that is the one with no other door, then the longer number (212C off 212), else
 * there is no sign. Spaces the converter could not name count too. */
function doorSigns(plan: ReadyPlan, approved: ReadonlySet<number>): Map<number, NonNullable<PlanOpening["sign"]>> {
  const use = new Map(plan.rooms.map((r) => [r.id, r.use]));
  const passage = (id: string): boolean => id === "HALL" || PASSAGES.has(use.get(id) ?? "");
  const links = (plan.doorLinks ?? []).map((l) => ({ ...l, a: l.a ?? "", b: l.b ?? "" })).filter((l) => l.a !== l.b && use.get(l.a) !== ELEVATOR && use.get(l.b) !== ELEVATOR && (!l.added || approved.has(l.i)));
  const ways = (id: string): number => links.filter((l) => l.a === id || l.b === id).length;
  const depth = new Map(links.flatMap((l) => [l.a, l.b]).filter(passage).map((id) => [id, 0]));
  for (const [id, far] of depth) for (const l of links) { // the map grows while it is walked
    const next = l.a === id ? l.b : l.b === id ? l.a : "";
    if (next && !depth.has(next)) depth.set(next, far + 1);
  }
  const out = new Map<number, NonNullable<PlanOpening["sign"]>>();
  for (const { i, a, b } of links) {
    const p = depth.get(a) ?? Infinity, q = depth.get(b) ?? Infinity;
    const alone = [a, b].filter((id) => use.has(id) && ways(id) === 1);
    const inner = p !== q && a && b ? (p > q ? a : b) : alone.length === 1 ? alone[0]! : b && a.startsWith(b) ? a : a && b.startsWith(a) ? b : "";
    if (!use.has(inner) || passage(inner)) continue;
    // Space a is north of a level door line and west of an upright one.
    const north = plan.doorLines[i]![0] === "h";
    out.set(i, { text: inner, on: inner === a ? (north ? "bottom" : "right") : north ? "top" : "left" });
  }
  return out;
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

export type ReadyElevator = Pick<PlanElevator, "at" | "faces" | "turn"> & { room: string; width: number };

/** The elevator doorways the drawing shows, one entry for each side a car opens on. tools/ready/matchElevators.ts joins the floors. */
export function readyElevators(plan: ReadyPlan): ReadyElevator[] {
  const height = (plan.sheetHeight ?? LEGACY_SHEET_HEIGHT) * plan.metersPerSheetUnit;
  return (plan.elevators ?? []).flatMap(({ room, doors }) => doors.map(({ at: [x, y], facing, width }): ReadyElevator => {
    const side = Math.round(facing / 90), turn = Math.round((facing - side * 90) * 10) / 10;
    return {
      room, at: [Math.round(x * PX_PER_M * 10) / 10, Math.round((height - y) * PX_PER_M * 10) / 10],
      faces: (["top", "right", "bottom", "left"] as const)[side % 4]!, ...(Math.abs(turn) > SQUARE ? { turn } : {}), width,
    };
  }));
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
  const signs = doorSigns(plan, approvedDoors);
  const door = (a: PlanPoint, b: PlanPoint, index: number | undefined): Omit<Gap, "a" | "b"> => {
    const sign = index === undefined ? undefined : signs.get(index);
    return { ...(isShut([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]) ? { kind: "shut" as const } : { kind: "door" as const, ...leaves.leaf([a, b]) }), ...(sign ? { sign } : {}) };
  };
  const onPath = new Set(plan.doorLinks?.filter((link) => link.slanted).map((link) => link.i));
  const inferred = new Set(plan.doorLinks?.filter((link) => link.added).map((link) => link.i));
  const straight = ([axis, at, a, b]: ReadyPlan["doorLines"][number]): Doorway => (axis === "h" ? [[a, at], [b, at]] : [[at, b], [at, a]]);
  const leaves = drawnLeaves(plan, [
    ...plan.doorLines.filter((_, i) => !onPath.has(i) && (!inferred.has(i) || approvedDoors.has(i))).map(straight),
    ...(plan.paths ?? []).flatMap((p) => p.openings.map((o): Doorway => [pointAlong(p.points, o.a), pointAlong(p.points, o.b)])),
  ]);
  const lifts = (plan.elevators ?? []).flatMap((e) => e.doors);
  for (const { at: [x, y], facing, width } of lifts) {
    const upright = Math.round(facing / 90) % 2 === 1, [across, along] = upright ? [x, y] : [y, x];
    if (Math.abs(facing - Math.round(facing / 90) * 90) <= SQUARE) place(lines, upright ? "y" : "x", across, { kind: "open", a: along - width / 2, b: along + width / 2, lift: true });
  }
  for (const [index, line] of plan.doorLines.entries()) {
    if (onPath.has(index)) continue;
    if (inferred.has(index) && !approvedDoors.has(index)) {
      skipped.inferredDoors++;
      continue;
    }
    const [axis, at] = line, ends = leaves.whole(straight(line));
    const reach = ends.map((p) => p[axis === "h" ? 0 : 1]);
    if (!place(lines, axis === "h" ? "x" : "y", at, { ...door(...ends, index), a: Math.min(...reach), b: Math.max(...reach) })) skipped.looseDoors++;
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
  const straightWalls = lines.map((l): PlanWall => {
    const flat = l.dir === "x";
    const openings = l.gaps.filter((g) => !g.lift).map((g) => (flat ? { ...g, a: px(g.a), b: px(g.b) } : { ...g, a: py(g.b), b: py(g.a) }))
      .sort((p, q) => p.a - q.a);
    return {
      dir: l.dir, at: flat ? py(l.at) : px(l.at), from: flat ? px(l.lo) : py(l.hi), to: flat ? px(l.hi) : py(l.lo), t: px(l.t),
      ...(openings.length ? { openings } : {}),
    };
  });

  /** The straight door line that stands in for a slanted doorway, for its room numbers. */
  const standIn = ([x, y]: PlanPoint): number | undefined => {
    const far = (i: number): number => { const [axis, at, a, b] = plan.doorLines[i]!, m = (a + b) / 2; return Math.hypot(x - (axis === "h" ? m : at), y - (axis === "h" ? at : m)); };
    const near = [...onPath].sort((p, q) => far(p) - far(q))[0];
    return near !== undefined && far(near) < STAND_IN ? near : undefined;
  };
  const slantedWalls = (plan.paths ?? []).filter(({ points: [first, ...rest] }) => rest.some((q) => Math.hypot(q[0] - first![0], q[1] - first![1]) > SHORT_PATH)).map((p): PlanPathWall => {
    const openings = p.openings.flatMap((o) => {
      const a = pointAlong(p.points, o.a), b = pointAlong(p.points, o.b), middle: PlanPoint = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (lifts.some((l) => Math.hypot(l.at[0] - middle[0], l.at[1] - middle[1]) < REACH)) return [];
      return [{ ...(o.kind === "door" ? door(a, b, standIn(middle)) : { kind: o.kind }), a: px(o.a), b: px(o.b) }];
    });
    return { points: p.points.map(([x, y]): PlanPoint => [px(x), py(y)]), t: px(p.t), ...(openings.length ? { openings } : {}) };
  });

  const { walls, paths } = clearDoorways(straightWalls, slantedWalls);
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
