// Checks every plan interior must pass, read from the same layout the renderer draws.
// Reachability is a flood fill at walking radius, joined across floors by stairs and elevators.
import { inRect, lampLight, nearPolygon, SOFFIT_RISERS, type InteriorLayout, type LayoutStair, type Uw, type UwRect } from "./interiorPlan";

export interface CheckOptions {
  /** Walker radius and height. */
  radius: number;
  height: number;
  /** Anything lower than this is stepped over. */
  step: number;
  cell: number;
  maxSlopeDeg: number;
  minStorey: number;
  slabThickness?: number;
  /** Least lamp light in a room. */
  roomLight: number;
  /** An inside exit must be this close to the outside door it comes out of. */
  maxDoorGap: number;
  /** The building's outside doors on the grid. Without them the exit match is not checked. */
  outside?: readonly Uw[];
}

interface Grid { u0: number; w0: number; nu: number; nw: number; free: Uint8Array; seen: Uint8Array }

/** Steps outside these are a miscounted or misread stair, meters. */
const TREAD_DEPTH = [0.2, 0.45] as const;
const RISER_MAX = 0.2;
/** Least width of a flight and depth of its landing, meters. */
const STAIR_WIDTH = 0.85;

/** The part of a stair's well nobody can walk through on the floor it starts from. Under the top of a second flight there may be room to pass. */
function stairFootprint(s: LayoutStair, floorY: number, height: number): UwRect[] {
  const [first, second] = s.flights;
  if (s.closed || !first || !second) return [s.well];
  const drop = SOFFIT_RISERS * (second.y1 - second.y0) / second.steps;
  const t = Math.min(1, Math.max(0, (floorY + height + drop - second.y0) / (second.y1 - second.y0)));
  const clear = second.a0 + (second.a1 - second.a0) * t, end = second.a1 > second.a0 ? s.well[second.axis][0] : s.well[second.axis][1];
  const rect = (a: number, b: number, across: readonly [number, number]): UwRect => {
    const along: [number, number] = [Math.min(a, b), Math.max(a, b)];
    return second.axis === "u" ? { u: along, w: [...across] } : { u: [...across], w: along };
  };
  return [rect(clear, end, s.well[second.axis === "u" ? "w" : "u"]), rect(first.a0, clear, first.across)];
}

export function checkInterior(layout: InteriorLayout, opts: CheckOptions): string[] {
  const problems = [...layout.problems];
  const { floors, stairs, elevators, exits } = layout;
  const { cell, radius } = opts;

  if (!exits.some((e) => floors[e.floor]!.y === 0)) problems.push("no exit on the ground floor");
  for (const f of floors) if (f.height < opts.minStorey) problems.push(`floor ${f.id}: only ${f.height.toFixed(1)} m high`);
  const holes = floors.map((_, n) => stairs.filter((s) => s.to === n).map((s) => s.well));
  for (const s of stairs) {
    const high = floors[s.to]!;
    const name = `stair ${floors[s.from]!.id} to ${high.id}`;
    const blocked = (a: Uw, b: Uw, y0: number, y1: number): boolean => {
      const count = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / cell));
      for (let i = 0; i <= count; i++) {
        const t = i / count, y = y0 + (y1 - y0) * t;
        // Within a step of the upper floor the walker is climbing onto it, not passing under it.
        if (y >= high.y - opts.step || y + opts.height <= high.y - (opts.slabThickness ?? 0)) continue;
        const at: Uw = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        if (high.slabPolygons.some((p) => nearPolygon(p, at))
          || (!holes[s.to]!.some((r) => inRect(r, at)) && high.slabs.some((r) => inRect(r, at)))) return true;
      }
      return false;
    };
    const middle = ([[u, w], [v, z]]: readonly [Uw, Uw]): Uw => [(u + v) / 2, (w + z) / 2];
    let lowHeadroom = false;
    for (const [i, run] of (s.runs ?? []).entries()) {
      lowHeadroom = blocked(middle(run.start), middle(run.end), run.y0, run.y1) || lowHeadroom;
      const next = s.runs?.[i + 1];
      if (run.landing && next) {
        const path = [middle(run.end), ...run.landing.via, middle(next.start)];
        for (let j = 1; j < path.length; j++) {
          lowHeadroom = blocked(path[j - 1]!, path[j]!, run.y1, run.y1) || lowHeadroom;
        }
      }
      const length = Math.min(...run.start.map(([u, w], i) => Math.hypot(run.end[i]![0] - u, run.end[i]![1] - w)));
      if (Math.atan2(run.y1 - run.y0, length) * 180 / Math.PI > opts.maxSlopeDeg) {
        problems.push(`stair ${floors[s.from]!.id} to ${floors[s.to]!.id}: turning flight is too steep`);
      }
    }
    for (const f of s.flights) {
      const across = (f.across[0] + f.across[1]) / 2;
      const at = (a: number): Uw => f.axis === "u" ? [a, across] : [across, a];
      lowHeadroom = blocked(at(f.a0), at(f.a1), f.y0, f.y1) || lowHeadroom;
      const slope = (Math.atan2(Math.abs(f.y1 - f.y0), Math.abs(f.a1 - f.a0)) * 180) / Math.PI;
      if (slope > opts.maxSlopeDeg) problems.push(`stair ${floors[s.from]!.id} to ${floors[s.to]!.id}: ${slope.toFixed(0)} degrees is too steep, make its rect longer`);
    }
    if (s.landing) lowHeadroom = blocked(s.path[2]!, s.path[3]!, s.landing.y, s.landing.y) || lowHeadroom;
    const flights = [
      ...(s.runs ?? []).map((r) => ({ steps: r.steps, rise: r.y1 - r.y0, length: Math.hypot(middle(r.end)[0] - middle(r.start)[0], middle(r.end)[1] - middle(r.start)[1]), width: Math.hypot(r.start[1][0] - r.start[0][0], r.start[1][1] - r.start[0][1]) })),
      ...s.flights.map((f) => ({ steps: f.steps, rise: f.y1 - f.y0, length: Math.abs(f.a1 - f.a0), width: f.across[1] - f.across[0] })),
    ];
    for (const [i, f] of flights.entries()) {
      const tread = f.length / f.steps, riser = f.rise / f.steps;
      if (tread < TREAD_DEPTH[0] || tread > TREAD_DEPTH[1] || riser > RISER_MAX) problems.push(`${name}: flight ${i + 1} has steps ${riser.toFixed(2)} m high and ${tread.toFixed(2)} m deep, count them on the drawing again`);
      if (f.width < STAIR_WIDTH) problems.push(`${name}: flight ${i + 1} is only ${f.width.toFixed(2)} m wide`);
    }
    if (s.landing && Math.min(s.landing.rect.u[1] - s.landing.rect.u[0], s.landing.rect.w[1] - s.landing.rect.w[0]) < STAIR_WIDTH) problems.push(`${name}: the landing is too shallow, make its rect longer`);
    if (lowHeadroom) problems.push(`${name}: insufficient headroom below the upper slab`);
  }

  const grids: Grid[] = floors.map((f, n) => {
    const corners = f.slabPolygons.flat();
    const u = [...f.slabs.flatMap((r) => r.u), ...corners.map((p) => p[0])];
    const w = [...f.slabs.flatMap((r) => r.w), ...corners.map((p) => p[1])];
    if (!u.length) {
      problems.push(`floor ${f.id}: no walkable slab`);
      return { u0: 0, w0: 0, nu: 0, nw: 0, free: new Uint8Array(0), seen: new Uint8Array(0) };
    }
    const u0 = Math.min(...u), w0 = Math.min(...w);
    const nu = Math.ceil((Math.max(...u) - u0) / cell), nw = Math.ceil((Math.max(...w) - w0) / cell);
    const free = new Uint8Array(nu * nw);
    const paint = (r: UwRect, value: number, pad: number): void => {
      const a0 = Math.max(0, Math.ceil((r.u[0] - pad - u0) / cell - 0.5)), a1 = Math.min(nu - 1, Math.floor((r.u[1] + pad - u0) / cell - 0.5));
      const b0 = Math.max(0, Math.ceil((r.w[0] - pad - w0) / cell - 0.5)), b1 = Math.min(nw - 1, Math.floor((r.w[1] + pad - w0) / cell - 0.5));
      for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) free[a * nw + b] = value;
    };
    for (const r of f.slabs) paint(r, 1, 0);
    for (const r of holes[n]!) paint(r, 0, 0);
    const paintPolygon = (points: readonly Uw[], value: number, pad: number): void => {
      const us = points.map((p) => p[0]), ws = points.map((p) => p[1]);
      const a0 = Math.max(0, Math.floor((Math.min(...us) - pad - u0) / cell)), a1 = Math.min(nu - 1, Math.ceil((Math.max(...us) + pad - u0) / cell));
      const b0 = Math.max(0, Math.floor((Math.min(...ws) - pad - w0) / cell)), b1 = Math.min(nw - 1, Math.ceil((Math.max(...ws) + pad - w0) / cell));
      for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) {
        if (nearPolygon(points, [u0 + (a + 0.5) * cell, w0 + (b + 0.5) * cell], pad)) free[a * nw + b] = value;
      }
    };
    const blocks = (p: { y: number; h: number }): boolean => p.y < opts.height && p.y + p.h > opts.step;
    for (const polygon of f.slabPolygons) paintPolygon(polygon, 1, 0);
    for (const p of f.pieces) if (blocks(p)) paint(p, 0, radius);
    for (const p of [...f.slanted, ...f.solids]) if (blocks(p)) paintPolygon(p.points, 0, radius);
    for (const s of stairs) if (s.from === n) for (const r of stairFootprint(s, f.y, opts.height)) paint(r, 0, 0);
    for (const e of elevators) if (e.floors.includes(n)) paintPolygon(e.shaft, 0, 0);
    return { u0, w0, nu, nw, free, seen: new Uint8Array(nu * nw) };
  });

  const index = (n: number, [u, w]: Uw): number | undefined => {
    const g = grids[n]!;
    const a = Math.floor((u - g.u0) / cell), b = Math.floor((w - g.w0) / cell);
    return a >= 0 && a < g.nu && b >= 0 && b < g.nw && g.free[a * g.nw + b] ? a * g.nw + b : undefined;
  };

  // Places that matter, and the links between floors.
  const places: { floor: number; at: Uw; what: string }[] = [];
  const links = new Map<string, [number, number][]>();
  const link = (a: [number, Uw], b: [number, Uw]): void => {
    const i = index(a[0], a[1]), j = index(b[0], b[1]);
    if (i === undefined || j === undefined) return;
    for (const [from, to] of [[[a[0], i], [b[0], j]], [[b[0], j], [a[0], i]]] as const) {
      const key = `${from[0]}:${from[1]}`;
      links.set(key, [...(links.get(key) ?? []), [to[0], to[1]]]);
    }
  };
  for (const s of stairs) {
    const name = `stair ${floors[s.from]!.id} to ${floors[s.to]!.id}`;
    const bottom = s.path[0]!, top = s.path[s.path.length - 1]!;
    places.push({ floor: s.from, at: bottom, what: `the bottom of ${name}` }, { floor: s.to, at: top, what: `the top of ${name}` });
    link([s.from, bottom], [s.to, top]);
  }
  const liftStops = new Map<string, Map<number, Uw>>();
  for (const e of elevators) {
    const stop: Uw = [e.at[0] + e.out[0] * 1.1, e.at[1] + e.out[1] * 1.1];
    if (e.width < 2 * radius) problems.push(`elevator ${e.car}: door is too narrow`);
    const served = liftStops.get(e.car) ?? new Map<number, Uw>();
    liftStops.set(e.car, served);
    for (const n of e.floors) {
      places.push({ floor: n, at: stop, what: `elevator ${e.car} on floor ${floors[n]!.id}` });
      if (served.has(n)) problems.push(`elevator ${e.car}: duplicate floor stops`);
      const origin = served.entries().next().value;
      if (origin) link(origin, [n, stop]);
      served.set(n, stop);
    }
  }
  floors.forEach((f, n) => {
    for (const r of f.rooms) {
      places.push({ floor: n, at: r.at, what: `room "${r.name}" on floor ${f.id}` });
      if (lampLight(r.at, f.lights, layout.lightRange) < opts.roomLight) problems.push(`room "${r.name}" on floor ${f.id} is unlit, put a lamp within ${layout.lightRange} m`);
    }
  });
  const inside = (e: (typeof exits)[number]): Uw => {
    const back = e.face + radius + cell;
    return [e.at[0] + e.inward[0] * back, e.at[1] + e.inward[1] * back];
  };
  for (const e of exits) {
    if (e.width < 2 * radius) problems.push(`exit "${e.name}" is too narrow`);
    places.push({ floor: e.floor, at: inside(e), what: `exit "${e.name}"` });
  }

  // Flood from the first ground exit: everything else has to connect to it.
  const start = exits.find((e) => floors[e.floor]!.y === 0) ?? exits[0];
  const first = start && index(start.floor, inside(start));
  if (start && first !== undefined) {
    grids[start.floor]!.seen[first] = 1;
    const queue: [number, number][] = [[start.floor, first]];
    const visit = (n: number, i: number): void => {
      const g = grids[n]!;
      if (!g.free[i] || g.seen[i]) return;
      g.seen[i] = 1;
      queue.push([n, i]);
    };
    for (let head = 0; head < queue.length; head++) {
      const [n, i] = queue[head]!;
      const { nu, nw } = grids[n]!;
      const b = i % nw, a = (i - b) / nw;
      if (a > 0) visit(n, i - nw);
      if (a < nu - 1) visit(n, i + nw);
      if (b > 0) visit(n, i - 1);
      if (b < nw - 1) visit(n, i + 1);
      for (const [m, j] of links.get(`${n}:${i}`) ?? []) visit(m, j);
    }
  }
  for (const p of places) {
    const i = index(p.floor, p.at);
    if (i === undefined) problems.push(`${p.what} is inside a wall, a stair well or off the floor`);
    else if (start && !grids[p.floor]!.seen[i]) problems.push(`${p.what} cannot be reached from exit "${start.name}"`);
  }
  floors.forEach((f, n) => {
    if (start && !grids[n]!.seen.includes(1)) problems.push(`floor ${f.id} cannot be reached`);
  });
  if (opts.outside) {
    const taken = new Map<number, string>();
    for (const e of exits) {
      const u = e.at[0] + e.inward[0] * e.face;
      const w = e.at[1] + e.inward[1] * e.face;
      const gaps = opts.outside.map(([du, dw]) => Math.hypot(du - u, dw - w));
      const gap = Math.min(...gaps), best = gaps.indexOf(gap);
      if (best < 0 || gap > opts.maxDoorGap) problems.push(`exit "${e.name}" has no outside door within ${opts.maxDoorGap} m`);
      else if (taken.has(best)) problems.push(`exits "${taken.get(best)}" and "${e.name}" come out of the same outside door`);
      else taken.set(best, e.name);
    }
  }
  return problems;
}
