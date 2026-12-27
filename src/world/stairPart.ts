// Draws the stairs of a plan interior: steps with marked edges, a smooth underside, side boards, landings and handrails.
import { SOFFIT_RISERS, type GuardFinish, type LandingEdge, type LayoutStair, type StairRunner, type Uw } from "../../shared/interiorPlan";
import { CONFIG } from "../core/config";
import { ramp } from "./alumniFloors";
import type { MeshData } from "./buildingGeometry";
import { addBeam, addPolygon, addPrism, addSurface, type GridPoint3 } from "./interiorParts";

const P = CONFIG.planInterior, S = P.stair;
type Tint = readonly number[];
export interface StairColors { stair: Tint; rail: Tint; wall: Tint; ceiling: Tint }
interface StairMeshes { solid: MeshData; detail: MeshData; walk: MeshData; grid: number; colors: StairColors;
  guard: (a: GridPoint3, b: GridPoint3, style: GuardFinish, drop?: number) => void }
/** One flight, whatever its shape: the edges it starts and ends at, side by side. */
interface Flight { start: readonly [Uw, Uw]; end: readonly [Uw, Uw]; y0: number; y1: number; steps: number }

const mix = (a: Uw, b: Uw, t: number): Uw => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const mean = (points: readonly Uw[]): Uw => [points.reduce((sum, p) => sum + p[0], 0) / points.length, points.reduce((sum, p) => sum + p[1], 0) / points.length];
/** Unit direction square to a line, toward a point. */
const away = (a: Uw, b: Uw, to: Uw): Uw => {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Uw = [(a[1] - b[1]) / length, (b[0] - a[0]) / length];
  return (to[0] - a[0]) * n[0] + (to[1] - a[1]) * n[1] < 0 ? [-n[0], -n[1]] : n;
};
const lift = ([u, w]: Uw, y: number): GridPoint3 => [u, w, y];

/** The strip on a step edge has to stand out from the step: darker on a pale stair, paler on a dark one. */
function markOf(stair: Tint): number[] {
  const pale = (stair[0]! + stair[1]! + stair[2]!) / 3 > 0.25;
  return [0, 1, 2].map((c) => pale ? stair[c]! * S.markDark : stair[c]! + S.markLight).concat(1);
}

/** Steps with a full riser each. The slope people walk on runs through the middle of the steps, so the first riser stands half a step in
 * and the last step is level with where the flight arrives. */
function drawSteps(m: StairMeshes, f: Flight, runner?: StairRunner): void {
  const { detail, grid, colors } = m, rise = (f.y1 - f.y0) / f.steps, mark = markOf(colors.stair);
  const a = mix(...f.start, 0.5), b = mix(...f.end, 0.5), length = Math.hypot(b[0] - a[0], b[1] - a[1]), lip = S.overhang / length;
  const band = (t0: number, t1: number, inset = 0): Uw[] => {
    const line = (t: number): [Uw, Uw] => {
      const a = mix(f.start[0], f.end[0], t), b = mix(f.start[1], f.end[1], t);
      return [mix(a, b, inset), mix(a, b, 1 - inset)];
    };
    const [a, b] = line(t0), [c, d] = line(t1);
    return [a, b, d, c];
  };
  for (let i = 0; i < f.steps; i++) {
    const front = (i + 0.5) / f.steps, back = Math.min(1, (i + 1.5) / f.steps), top = f.y0 + (i + 1) * rise;
    addPrism(detail, grid, band(front, back), top - rise, top, colors.stair);
    if (runner) {
      // Tread and riser covering between the ends of the step.
      const shape = band(front - lip, back - (back < 1 ? lip : 0), runner.inset);
      addPrism(detail, grid, shape, top - rise + runner.thickness, top, runner.riser);
      addPrism(detail, grid, shape, top, top + runner.thickness, runner.color);
    } else addPrism(detail, grid, band(front - lip, front + S.strip / length), top - S.stripHeight, top + 0.004, mark);
  }
}

/** The board along one side of a flight, which hides the saw edge of the steps. */
function drawBoard(m: StairMeshes, f: Flight, side: 0 | 1, color: Tint): void {
  const rise = (f.y1 - f.y0) / f.steps, above = rise / 2 + S.boardAbove, below = rise * SOFFIT_RISERS + 0.01;
  const inset = S.board / Math.hypot(f.start[1][0] - f.start[0][0], f.start[1][1] - f.start[0][1]);
  const across = side ? 1 - inset : inset;
  const outer = [f.start[side], f.end[side]] as const, inner = [mix(f.start[0], f.start[1], across), mix(f.end[0], f.end[1], across)] as const;
  const face = ([a, b]: readonly [Uw, Uw]): GridPoint3[] => [lift(a, f.y0 - below), lift(b, f.y1 - below), lift(b, f.y1 + above), lift(a, f.y0 + above)];
  const [o, i] = [face(outer), face(inner)];
  for (const quad of [o, i, [o[2]!, o[3]!, i[3]!, i[2]!], [o[0]!, o[1]!, i[1]!, i[0]!], [o[0]!, o[3]!, i[3]!, i[0]!], [o[1]!, o[2]!, i[2]!, i[1]!]]) addPolygon(m.detail, m.grid, quad, color);
}

function drawSoffit(m: StairMeshes, f: Flight, drop: number): void {
  addPolygon(m.detail, m.grid, [lift(f.start[0], f.y0 - drop), lift(f.start[1], f.y0 - drop), lift(f.end[1], f.y1 - drop), lift(f.end[0], f.y1 - drop)], m.colors.ceiling);
}

/** A handrail held off a wall, `inward` being the unit direction away from it. */
function wallRail(m: StairMeshes, a: GridPoint3, b: GridPoint3, inward: Uw): void {
  const off = (p: GridPoint3, by: number, rise: number): GridPoint3 => [p[0] + inward[0] * by, p[1] + inward[1] * by, p[2] + rise];
  addBeam(m.detail, m.grid, off(a, S.gripGap, S.gripHeight), off(b, S.gripGap, S.gripHeight), S.grip, S.grip, m.colors.rail);
  const count = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / S.bracketPitch));
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count, p: GridPoint3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    addBeam(m.detail, m.grid, off(p, 0, S.gripHeight - S.grip), off(p, S.gripGap, S.gripHeight - S.grip), S.grip / 3, S.grip / 3, m.colors.rail);
  }
}

/** Walls under the lowest flights, so nobody walks into the underside of a stair. Seen where the side is open, felt everywhere. */
function closeUnder(m: StairMeshes, s: LayoutStair, floorY: number): void {
  const axis = s.flights[0]!.axis, across = s.well[axis === "u" ? "w" : "u"];
  const point = (a: number, c: number, y: number): GridPoint3 => (axis === "u" ? [a, c, y] : [c, a, y]);
  const wall = (c: number, a0: number, y0: number, a1: number, y1: number, drop: number, seen: boolean): void => {
    addPolygon(m.walk, m.grid, [point(a0, c, floorY), point(a1, c, floorY), point(a1, c, y1), point(a0, c, y0)], [1, 1, 1, 1]);
    if (!seen) return;
    const inside = c + (c === across[0] ? 0.02 : -0.02), foot = (y: number): number => Math.max(floorY, y - drop);
    addPolygon(m.detail, m.grid, [point(a0, inside, floorY), point(a1, inside, floorY), point(a1, inside, foot(y1)), point(a0, inside, foot(y0))], m.colors.wall);
  };
  const first = s.flights[0]!, drop = SOFFIT_RISERS * (first.y1 - first.y0) / first.steps, plain = !s.openSteel;
  const end = s.landing ? (first.a1 > first.a0 ? s.well[axis][1] : s.well[axis][0]) : first.a1;
  for (const f of s.flights) for (const side of s.landing ? [f.across[0] === across[0] ? 0 : 1] : [0, 1]) {
    wall(across[side]!, f.a0, f.y0, f.a1, f.y1, drop, plain && f.open[side]!);
  }
  if (s.landing) for (const [n, c] of [[0, across[0]], [2, across[1]]] as const) wall(c, first.a1, first.y1, end, first.y1, drop, plain && s.landing.edges[n]!.open);
  const back = [point(end, across[0], floorY), point(end, across[1], floorY)] as const;
  addPolygon(m.walk, m.grid, [...back, point(end, across[1], first.y1), point(end, across[0], first.y1)], [1, 1, 1, 1]);
  if (plain && s.landing?.edges[1]!.open) addPolygon(m.detail, m.grid, [...back, point(end, across[1], first.y1 - drop), point(end, across[0], first.y1 - drop)], m.colors.wall);
}

/** The same for one side of a plain flight at any angle, as far as it is too low to walk under. Heights are of its underside above the floor. */
function shutUnder(m: StairMeshes, a: Uw, b: Uw, low: number, high: number, floorY: number, seen: boolean): void {
  const height = CONFIG.student.height;
  if (low >= height) return;
  const t = Math.min(1, (height - low) / (high - low)), end = mix(a, b, t), top = low + (high - low) * t;
  const face = [lift(a, floorY), lift(end, floorY), lift(end, floorY + top), lift(a, floorY + Math.max(0, low))];
  addPolygon(m.walk, m.grid, face, [1, 1, 1, 1]);
  if (seen) addPolygon(m.detail, m.grid, face, m.colors.wall);
}

export function drawStair(m: StairMeshes, s: LayoutStair, floorY: number): void {
  const { walk, solid, grid, colors, guard } = m;
  const tint = (c: Tint): GuardFinish["cap"] => [c[0]!, c[1]!, c[2]!, 1];
  const plainGuard: GuardFinish = { cap: tint(colors.rail), post: tint(colors.rail), band: tint(colors.stair) };
  const railLanding = (edges: readonly LandingEdge[], y: number, middle: Uw): void => {
    for (const e of edges) {
      if (e.open) guard(lift(e.from, y), lift(e.to, y), plainGuard);
      else if (s.handrails) wallRail(m, lift(e.from, y), lift(e.to, y), away(e.from, e.to, middle));
    }
  };
  for (const run of s.runs ?? []) {
    const { start, end, y0, y1, steps, landing } = run;
    const rise = (y1 - y0) / steps, drop = s.cheek ?? 0, depth = rise * SOFFIT_RISERS + drop;
    const face = (by: number): GridPoint3[] => [lift(start[0], y0 - by), lift(start[1], y0 - by), lift(end[1], y1 - by), lift(end[0], y1 - by)];
    // The ramp starts a step early, inside the landing: feet can slip through a seam where two edges only touch.
    const foot = (side: 0 | 1): GridPoint3 => lift(mix(start[side], end[side], -1 / steps), y0 - rise);
    addSurface(walk, grid, [foot(0), foot(1), lift(end[1], y1), lift(end[0], y1)], [0, 1, 0]);
    addSurface(walk, grid, face(depth), [0, -1, 0]);
    drawSteps(m, run, s.runner);
    drawSoffit(m, run, depth);
    for (const side of [0, 1] as const) {
      const a = lift(start[side], y0), b = lift(end[side], y1);
      if (s.openSteel || run.open[side]) guard(a, b, s.openSteel ?? plainGuard, drop);
      else if (s.handrails) wallRail(m, a, b, away(start[side], end[side], start[1 - side]!));
      if (drop) addPolygon(m.detail, grid, [lift(start[side], y0), lift(end[side], y1), lift(end[side], y1 - drop - rise / 2), lift(start[side], y0 - drop - rise / 2)], colors.stair);
      else drawBoard(m, run, side, s.openSteel?.band ?? colors.stair);
    }
    if (!s.openSteel && !s.stacked) for (const side of [0, 1] as const) shutUnder(m, start[side], end[side], y0 - floorY - depth, y1 - floorY - depth, floorY, run.open[side]);
    if (landing) {
      if (s.runner) addPrism(m.detail, grid, landing.outline, y1, y1 + s.runner.thickness, s.runner.color);
      addPrism(solid, grid, landing.outline, y1 - P.slab / 2, y1, colors.stair);
      addPrism(solid, grid, landing.outline, y1 - Math.max(depth, P.slab), y1 - P.slab / 2, colors.ceiling);
      railLanding(run.edges, y1, mean(landing.outline));
    }
  }

  for (const f of s.flights) {
    ramp(walk, { axis: f.axis }, f.a0, f.y0, f.a1, f.y1, f.across, [...colors.stair], grid);
    const point = (a: number, c: number): Uw => (f.axis === "u" ? [a, c] : [c, a]);
    const flight: Flight = { ...f, start: [point(f.a0, f.across[0]), point(f.a0, f.across[1])], end: [point(f.a1, f.across[0]), point(f.a1, f.across[1])] };
    drawSteps(m, flight, s.runner);
    if (!(s.closed && f === s.flights[0] && !s.openSteel)) drawSoffit(m, flight, SOFFIT_RISERS * (f.y1 - f.y0) / f.steps);
    for (const side of [0, 1] as const) {
      const a = lift(flight.start[side], f.y0), b = lift(flight.end[side], f.y1);
      drawBoard(m, flight, side, s.openSteel?.band ?? colors.stair);
      if (s.openSteel || f.open[side]) guard(a, b, s.openSteel ?? plainGuard);
      else if (s.handrails) wallRail(m, a, b, away(flight.start[side], flight.end[side], flight.start[1 - side]!));
    }
  }
  if (s.landing) {
    const { rect, y, edges } = s.landing, first = s.flights[0]!, drop = SOFFIT_RISERS * (first.y1 - first.y0) / first.steps;
    const outline: Uw[] = [[rect.u[0], rect.w[0]], [rect.u[1], rect.w[0]], [rect.u[1], rect.w[1]], [rect.u[0], rect.w[1]]];
    addPrism(solid, grid, outline, y - P.slab / 2, y, colors.stair);
    addPrism(solid, grid, outline, y - Math.max(drop, P.slab), y - P.slab / 2, colors.ceiling);
    // An open steel stair brings its own rails for the landing (`guards`).
    if (!s.openSteel) railLanding(edges, y, mean(outline));
  }
  if (s.closed) closeUnder(m, s, floorY);
}
