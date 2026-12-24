// Checks every plan interior must pass, read from the same layout the renderer draws.
// Reachability is a flood fill at walking radius, joined across floors by stairs and elevators.
import { inRect, type InteriorLayout, type Uw, type UwRect } from "./interiorPlan";

export interface CheckOptions {
  /** Walker radius and height. */
  radius: number;
  height: number;
  /** Anything lower than this is stepped over. */
  step: number;
  cell: number;
  maxSlopeDeg: number;
  minStorey: number;
  /** An inside exit must be this close to the outside door it comes out of. */
  maxDoorGap: number;
  /** The building's outside doors on the grid. Without them the exit match is not checked. */
  outside?: readonly Uw[];
}

interface Grid { u0: number; w0: number; nu: number; nw: number; free: Uint8Array; seen: Uint8Array }

export function checkInterior(layout: InteriorLayout, opts: CheckOptions): string[] {
  const problems = [...layout.problems];
  const { floors, stairs, elevators, exits } = layout;
  const { cell, radius } = opts;

  if (!exits.some((e) => floors[e.floor]!.y === 0)) problems.push("no exit on the ground floor");
  for (const f of floors) if (f.height < opts.minStorey) problems.push(`floor ${f.id}: only ${f.height.toFixed(1)} m high`);
  for (const s of stairs) {
    for (const run of s.runs ?? []) {
      const length = Math.min(...run.start.map(([u, w], i) => Math.hypot(run.end[i]![0] - u, run.end[i]![1] - w)));
      if (Math.atan2(run.y1 - run.y0, length) * 180 / Math.PI > opts.maxSlopeDeg) {
        problems.push(`stair ${floors[s.from]!.id} to ${floors[s.to]!.id}: turning flight is too steep`);
      }
    }
    for (const f of s.flights) {
      const slope = (Math.atan2(Math.abs(f.y1 - f.y0), Math.abs(f.a1 - f.a0)) * 180) / Math.PI;
      if (slope > opts.maxSlopeDeg) problems.push(`stair ${floors[s.from]!.id} to ${floors[s.to]!.id}: ${slope.toFixed(0)} degrees is too steep, make its rect longer`);
    }
  }

  const grids: Grid[] = floors.map((f, n) => {
    const corners = f.slabPolygons.flat();
    const u = [...f.slabs.flatMap((r) => r.u), ...corners.map((p) => p[0])];
    const w = [...f.slabs.flatMap((r) => r.w), ...corners.map((p) => p[1])];
    const u0 = Math.min(...u), w0 = Math.min(...w);
    const nu = Math.ceil((Math.max(...u) - u0) / cell), nw = Math.ceil((Math.max(...w) - w0) / cell);
    const free = new Uint8Array(nu * nw);
    const paint = (r: UwRect, value: number, pad: number): void => {
      const a0 = Math.max(0, Math.ceil((r.u[0] - pad - u0) / cell - 0.5)), a1 = Math.min(nu - 1, Math.floor((r.u[1] + pad - u0) / cell - 0.5));
      const b0 = Math.max(0, Math.ceil((r.w[0] - pad - w0) / cell - 0.5)), b1 = Math.min(nw - 1, Math.floor((r.w[1] + pad - w0) / cell - 0.5));
      for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) free[a * nw + b] = value;
    };
    for (const r of f.slabs) paint(r, 1, 0);
    for (const polygon of f.slabPolygons) {
      for (let a = 0; a < nu; a++) {
        const u = u0 + (a + 0.5) * cell;
        for (let b = 0; b < nw; b++) {
          const w = w0 + (b + 0.5) * cell;
          let inside = false;
          for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
            const [au, aw] = polygon[i]!, [bu, bw] = polygon[j]!;
            if ((aw > w) !== (bw > w) && u < au + (bu - au) * (w - aw) / (bw - aw)) inside = !inside;
          }
          if (inside) free[a * nw + b] = 1;
        }
      }
    }
    for (const p of f.pieces) if (p.y < opts.height && p.y + p.h > opts.step) paint(p, 0, radius);
    for (const s of stairs) if (s.from === n || s.to === n) paint(s.well, 0, 0);
    for (const e of elevators) if (e.floors.includes(n)) paint(e.shaft, 0, 0);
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
  for (const e of elevators) {
    const stop: Uw = [e.at[0] + e.out[0] * 0.6, e.at[1] + e.out[1] * 0.6];
    for (const n of e.floors) {
      places.push({ floor: n, at: stop, what: `elevator ${e.car} on floor ${floors[n]!.id}` });
      if (n !== e.floors[0]) link([e.floors[0]!, stop], [n, stop]);
    }
  }
  floors.forEach((f, n) => {
    for (const r of f.rooms) places.push({ floor: n, at: r.at, what: `room "${r.name}" on floor ${f.id}` });
  });
  const inside = (e: (typeof exits)[number]): Uw => {
    const back = e.face + radius + cell;
    return [e.at[0] + e.inward[0] * back, e.at[1] + e.inward[1] * back];
  };
  for (const e of exits) places.push({ floor: e.floor, at: inside(e), what: `exit "${e.name}"` });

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
  for (const s of stairs) {
    if (s.runs) continue; // rises through an opening the upper slabs already leave
    const mid: Uw = [(s.well.u[0] + s.well.u[1]) / 2, (s.well.w[0] + s.well.w[1]) / 2];
    if (!floors[s.to]!.slabs.some((r) => inRect(r, mid))) problems.push(`stair ${floors[s.from]!.id} to ${floors[s.to]!.id}: its rect is outside floor ${floors[s.to]!.id}`);
  }

  if (opts.outside) {
    const taken = new Map<number, string>();
    for (const e of exits) {
      const gaps = opts.outside.map((d) => Math.hypot(d[0] - e.at[0], d[1] - e.at[1]));
      const best = gaps.indexOf(Math.min(...gaps));
      if (best < 0 || gaps[best]! > opts.maxDoorGap) problems.push(`exit "${e.name}" has no outside door within ${opts.maxDoorGap} m`);
      else if (taken.has(best)) problems.push(`exits "${taken.get(best)}" and "${e.name}" come out of the same outside door`);
      else taken.set(best, e.name);
    }
  }
  return problems;
}
