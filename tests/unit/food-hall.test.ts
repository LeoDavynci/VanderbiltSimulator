import { Mesh, NullEngine, Scene, Vector3, VertexData } from "@babylonjs/core";
import "@babylonjs/core/Collisions/collisionCoordinator";
import { describe, expect, it } from "vitest";
import { onFrame } from "../../shared/broadway/frame";
import { LOTS, lotPoint } from "../../shared/broadway/lots";
import { AISLES, BARS, CEILING, EXITS, FLIGHTS, fromWorld, HALL, HALL_DOOR, HALL_LOT, HOLES, LEVEL, LONG_TABLE, LONG_TABLES, PASSAGE, ROOMS, SEATS, STALL, STALLS, toWorld, WALLS, type FloorId } from "../../shared/foodHallPlan";
import { CONFIG } from "../../src/core/config";
import type { MeshData } from "../../src/world/buildingGeometry";
import { buildFoodHall } from "../../src/world/foodHallInterior";
import { ART, LOOKS, PAINTED, SHEET } from "../../src/world/foodHall/print";

const S = CONFIG.student, built = buildFoodHall(), lot = LOTS.find((l) => l.id === HALL_LOT)!, CELL = 0.1, X = 80, B = 74, B0 = 20;
/** The outside doors of the hall, in plan coordinates and in the world. */
const outside = [
  ...lot.flank!.doors!.filter((d) => d.name === HALL_DOOR).map((d) => ({ x: 0, b: d.x, w: d.w, h: d.h })), ...lot.extra!.doors!.filter((d) => d.name === HALL_DOOR).map((d) => { const [x, z] = onFrame(lot.frame, d.u, d.at), [px, b] = fromWorld(x, z); return { x: px, b, w: d.w, h: d.h }; }),
];
const doors = outside.map((d) => { const [x, z] = toWorld(d.x, d.b); return { building: HALL_LOT, name: HALL_DOOR, x, y: 0, z, nx: 0, nz: 1, width: d.w, height: d.h }; });

const inWay = (floors: readonly FloorId[]) => { const base = LEVEL[floors[0]!]; return built.blockers.filter((q) => q.y0 < base + S.height && q.y1 > base + S.stepHeight); };
/** Every spot a body of this radius gets to on a level. The passage and the hall share one. */
function flood(level: 1 | 2, start: readonly [number, number], radius: number, overHoles = false): (x: number, b: number, within: number) => boolean {
  const walls = inWay([level]), holes = level === 1 || overHoles ? [] : HOLES, nx = Math.round(X / CELL), nb = Math.round((B - B0) / CELL), seen = new Uint8Array(nx * nb), stack: [number, number][] = [[Math.round((start[0] + 1) / CELL), Math.round((start[1] - B0) / CELL)]];
  const shut = new Uint8Array(nx * nb), mark = (x0: number, x1: number, b0: number, b1: number): void => { for (let i = Math.max(0, Math.ceil((x0 + 1) / CELL)); i <= Math.min(nx - 1, Math.floor((x1 + 1) / CELL)); i++) for (let j = Math.max(0, Math.ceil((b0 - B0) / CELL)); j <= Math.min(nb - 1, Math.floor((b1 - B0) / CELL)); j++) shut[i * nb + j] = 1; };
  for (const q of walls) mark(q.x[0] - radius, q.x[1] + radius, q.b[0] - radius, q.b[1] + radius); for (const h of holes) mark(h.x[0], h.x[1], h.b[0], h.b[1]);
  while (stack.length) { const [i, j] = stack.pop()!; if (i < 0 || j < 0 || i >= nx || j >= nb || seen[i * nb + j] || shut[i * nb + j]) continue; seen[i * nb + j] = 1; stack.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); }
  return (x, b, within) => { const n = Math.ceil(within / CELL), ci = Math.round((x + 1) / CELL), cj = Math.round((b - B0) / CELL); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (Math.hypot(i, j) * CELL <= within && seen[(ci + i) * nb + cj + j]) return true; return false; };
}

describe("food hall plan", () => {
  it("has its three doors where the outside has them, and each leads back out of its own", () => {
    expect(outside).toHaveLength(3); const [u, w] = lotPoint(lot, 0, 30), [x, z] = toWorld(0, 30), [ox, oz] = onFrame(lot.frame, u, w); expect(Math.hypot(x - ox, z - oz)).toBeLessThan(0.01);
    for (const [i, id] of (["lane", "laneBack", "fifth"] as const).entries()) { const e = EXITS.find((q) => q.id === id)!, o = outside[i]!; expect(Math.abs(e.b - o.b), id).toBeLessThan(0.05); expect(Math.abs(e.x - o.x), id).toBeLessThan(0.6); expect(e.width).toBe(o.w); }
    for (const [i, d] of doors.entries()) { const at = built.spawn(d), exit = built.exits[i]!; expect(Math.hypot(at.x - exit.x, at.z - exit.z)).toBeCloseTo(CONFIG.foodHall.spawnStep, 2); expect(built.outsideFor!(exit, doors)).toBe(d); }
  });
  it("stays under the real roof and inside the real walls", () => {
    expect(CEILING[2]).toBeLessThan(lot.height); expect(HALL.x[0]).toBeGreaterThanOrEqual(0); expect(PASSAGE.x[1]).toBeLessThan(lot.blocks![0]!.x[1]); for (const w of WALLS) { const back = w.dir === "x" ? w.at : w.to; expect(back).toBeLessThan(lot.depth); }
  });
  it("has more than a dozen stalls, every one different, side by side and never overlapping", () => {
    expect(STALLS.length).toBeGreaterThanOrEqual(24); expect(new Set(STALLS.map((s) => s.name)).size).toBe(STALLS.length); expect(new Set(STALLS.map((s) => s.food)).size).toBe(STALLS.length); expect(Object.keys(LOOKS)).toHaveLength(STALLS.length);
    for (const [i, a] of STALLS.entries()) for (const c of STALLS.slice(i + 1)) if (a.floor === c.floor && a.b === c.b) expect(Math.abs(a.x - c.x)).toBeGreaterThanOrEqual(STALL.width - 1e-6);
    for (const bar of BARS) for (const s of STALLS) if (s.floor === bar.floor && s.b === bar.b) expect(Math.abs(s.x - bar.x)).toBeGreaterThan((STALL.width + bar.length) / 2);
  });
  it("prints every picture once and on the sheet", () => {
    expect(Object.keys(ART).sort()).toEqual([...PAINTED].sort()); const all = Object.entries(ART); for (const [i, [n, a]] of all.entries()) { expect(a[0] + a[2], n).toBeLessThanOrEqual(SHEET); expect(a[1] + a[3], n).toBeLessThanOrEqual(SHEET - 24); for (const [m, c] of all.slice(i + 1)) expect(a[0] < c[0] + c[2] && c[0] < a[0] + a[2] && a[1] < c[1] + c[3] && c[1] < a[1] + a[3], `${n} and ${m}`).toBe(false); }
  });
});

describe("walking round the food hall", () => {
  const start = { 1: [2, 30], 2: [7, 37] } as const;
  for (const level of [1, 2] as const) it(`reaches everything on level ${level}`, () => {
    const near = flood(level, start[level], S.radius); expect(ROOMS.filter((r) => LEVEL[r.floor] === LEVEL[level] && r.name !== "Stage" && !near(r.x, r.b, 0.45)).map((r) => r.name)).toEqual([]);
    for (const b of BARS.filter((q) => q.floor === level)) expect(near(b.x, b.b + (b.face === "back" ? 3.7 : -3.7), 0.6), b.name).toBe(true);
    if (level === 1) for (const e of EXITS) expect(near(e.x + (e.face === "right" ? 1 : -1), e.b, 0.3), e.id).toBe(true);
  });
  for (const level of [1, 2] as const) it(`has no gap in the outside walls of level ${level}`, () => {
    const got = flood(level, start[level], 0.05, true); for (let x = 0; x < 50; x += 0.5) expect(got(x, 21.2, 0.1), `front ${x}`).toBe(false); for (let b = 22; b < 64; b += 0.5) expect(got(-0.6, b, 0.1), `lane ${b}`).toBe(false); expect(got(60, 40, 0.3)).toBe(false); expect(got(20, 68, 0.3)).toBe(false); expect(got(78.4, 30, 0.2)).toBe(false);
  });
  for (const a of AISLES) it(`keeps ${a.width} m clear: ${a.name}`, () => {
    const walls = inWay([a.floor]), len = Math.hypot(a.to[0] - a.from[0], a.to[1] - a.from[1]), d = [(a.to[0] - a.from[0]) / len, (a.to[1] - a.from[1]) / len] as const, holes = LEVEL[a.floor] > 0 ? HOLES : [];
    const free = (x: number, b: number): boolean => !walls.some((q) => x > q.x[0] && x < q.x[1] && b > q.b[0] && b < q.b[1]) && !holes.some((q) => x > q.x[0] && x < q.x[1] && b > q.b[0] && b < q.b[1]);
    let least = Infinity, where = 0; for (let t = 0; t <= len; t += 0.1) { const x = a.from[0] + d[0] * t, b = a.from[1] + d[1] * t; if (!free(x, b)) { least = 0; where = t; break; } let w = 0; for (const e of [-1, 1]) { let k = 0; while (k < 8 && free(x - d[1] * e * (k + 0.05), b + d[0] * e * (k + 0.05))) k += 0.05; w += k; } if (w < least) { least = w; where = t; } }
    expect(least, `narrowest ${least.toFixed(2)} m, ${where.toFixed(1)} m along`).toBeGreaterThanOrEqual(a.width);
  });
  it("builds furniture to the size of people", () => {
    expect(STALL.counter).toBeGreaterThan(0.9); expect(STALL.counter).toBeLessThan(1.1); for (const s of [...built.seats!, ...built.storeys!.flatMap((q) => q.seats ?? [])]) { expect(s.height === 0.74 || (s.height > 0.4 && s.height < 0.6) || s.height > 0.5).toBe(true); }
    const rows = [...new Set(LONG_TABLES.map((t) => t[1]))]; for (const [i, b] of rows.slice(1).entries()) expect(b - rows[i]! - LONG_TABLE.width - 2 * (LONG_TABLE.gap + LONG_TABLE.bench)).toBeGreaterThan(1.5); // two people pass between the benches
    for (const f of FLIGHTS) { const rise = LEVEL[2] / f.risers, tread = Math.abs(f.head - f.foot) / f.risers; expect(rise).toBeLessThan(0.18); expect(tread).toBeGreaterThan(0.28); expect(f.across[1] - f.across[0]).toBeGreaterThanOrEqual(1.8); expect(2 * rise + tread).toBeGreaterThan(0.6); expect(2 * rise + tread).toBeLessThan(0.68); }
    expect(LEVEL[2] / SEATS.tiers).toBeLessThan(0.55);
  });
  it("stays inside its budgets", () => {
    const layers = [built, ...built.storeys!], tris = (m?: MeshData): number => (m?.indices.length ?? 0) / 3, meshes = [...layers.flatMap((l) => [l.solid, l.detail, l.glow, l.glass]), built.decals!.mesh, built.clear, built.backdrop, ...built.screens!.map((s) => s.mesh)].filter((m) => tris(m) > 0);
    expect(meshes.length).toBeLessThan(30); expect(meshes.reduce((n, m) => n + tris(m), 0)).toBeLessThan(300000); for (const l of layers) expect(l.lights.length).toBeLessThanOrEqual(9); for (const m of [...meshes, built.walk!]) expect(m!.positions.every(Number.isFinite)).toBe(true);
  });
});

describe("the stairs of the food hall", () => {
  const scene = new Scene(new NullEngine());
  for (const data of [built.walk!, built.solid, ...built.storeys!.map((s) => s.solid)]) { const mesh = new Mesh("m", scene), v = new VertexData(); v.positions = data.positions; v.indices = data.indices; v.applyToMesh(mesh); mesh.checkCollisions = true; mesh.computeWorldMatrix(true); }
  const body = new Mesh("body", scene); body.ellipsoid = new Vector3(S.radius, S.height / 2, S.radius);
  /** Walks a line of plan points with gravity and reports how high the feet end up. */
  function walk(y: number, route: readonly (readonly [number, number])[]): number {
    const [sx, sz] = toWorld(...route[0]!); body.position.set(sx, y + S.height / 2 + 0.05, sz); body.computeWorldMatrix(true); let vy = 0;
    for (const [i, p] of route.entries()) { const [x, z] = toWorld(...p); let left = 2600; while (Math.hypot(x - body.position.x, z - body.position.z) > 0.15) { if (!left--) throw new Error(`stuck before point ${i}, feet at ${(body.position.y - S.height / 2).toFixed(2)}`); const dx = x - body.position.x, dz = z - body.position.z, d = Math.hypot(dx, dz); vy -= S.gravity / 60; const before = body.position.y; body.moveWithCollisions(new Vector3((dx / d) * 2.2 / 60, vy / 60, (dz / d) * 2.2 / 60)); if (body.position.y - before > vy / 60 + 1e-4) vy = 0; body.computeWorldMatrix(true); } }
    return body.position.y - S.height / 2;
  }
  for (const f of FLIGHTS) it(`climbs the ${f.id} stair and comes back down`, () => {
    const mid = (f.across[0] + f.across[1]) / 2, dir = Math.sign(f.head - f.foot), p = (a: number): [number, number] => (f.axis === "x" ? [a, mid] : [mid, a]), route = [p(f.foot - dir * 0.8), p(f.head + dir * 0.9)];
    expect(walk(0, route)).toBeCloseTo(LEVEL[2], 0); expect(walk(LEVEL[2], [...route].reverse())).toBeCloseTo(0, 0);
  });
  it("gets up on the stage and down the passage", () => { expect(walk(0, [[41.8, 33.6], [41.8, 37], [42, 41]])).toBeGreaterThan(0.75); expect(walk(0, [[2, 30.4], [48, 30.6], [76, 30.8]])).toBeCloseTo(0, 0); });
});
