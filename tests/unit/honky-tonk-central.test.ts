import { Mesh, NullEngine, Scene, Vector3, VertexData } from "@babylonjs/core";
import "@babylonjs/core/Collisions/collisionCoordinator";
import { describe, expect, it } from "vitest";
import { street } from "../../shared/broadway/frame";
import { LOTS, lotPoint } from "../../shared/broadway/lots";
import { ANNEX_LOT, ANNEX_WIDTH, BALCONY, BARS, BAYS, CEILING, CENTRAL_LOT, DEPTH, EXITS, FLIGHTS, FLOORS, HOLES, LEVEL, ROOMS, STAGES, toWorld, WALLS, WIDTH, type FloorId } from "../../shared/honkyTonkPlan";
import { CONFIG } from "../../src/core/config";
import type { MeshData } from "../../src/world/buildingGeometry";
import { buildHonkyTonk, exitFor, HONKY_TONK_DOORS } from "../../src/world/honkyTonkInterior";
import { paintDepartures, paintKick, paintTrain } from "../../src/world/honkyTonk/live";
import { ART, SHEET } from "../../src/world/honkyTonk/print";

const S = CONFIG.student, built = buildHonkyTonk(), CELL = 0.1, PAD = 2;
const central = LOTS.find((l) => l.id === CENTRAL_LOT)!, annex = LOTS.find((l) => l.id === ANNEX_LOT)!;

/** Every spot a body of this radius gets to on a floor from a start, on a grid that reaches past the outside walls. */
function flood(floor: FloorId, start: readonly [number, number], radius: number, overHoles = false): (x: number, b: number, within: number) => boolean {
  const base = LEVEL[floor], walls = built.blockers.filter((q) => q.y0 < base + S.height && q.y1 > base + S.stepHeight), holes = overHoles ? [] : HOLES.filter((h) => h.floor === floor).map((h) => h.rect);
  const nx = Math.round((WIDTH + 2 * PAD) / CELL), nb = Math.round((DEPTH + 2 * PAD) / CELL), seen = new Uint8Array(nx * nb), stack: [number, number][] = [[Math.round((start[0] + PAD) / CELL), Math.round((start[1] + PAD) / CELL)]];
  while (stack.length) {
    const [i, j] = stack.pop()!; if (i < 0 || j < 0 || i >= nx || j >= nb || seen[i * nb + j]) continue;
    const x = i * CELL - PAD, b = j * CELL - PAD;
    if (walls.some((q) => x > q.x[0] - radius && x < q.x[1] + radius && b > q.b[0] - radius && b < q.b[1] + radius) || holes.some((h) => x > h.x[0] && x < h.x[1] && b > h.b[0] && b < h.b[1])) continue;
    seen[i * nb + j] = 1; stack.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  return (x, b, within) => { const n = Math.ceil(within / CELL), ci = Math.round((x + PAD) / CELL), cj = Math.round((b + PAD) / CELL); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (Math.hypot(i, j) * CELL <= within && ci + i >= 0 && ci + i < nx && cj + j >= 0 && cj + j < nb && seen[(ci + i) * nb + cj + j]) return true; return false; };
}
const START: Record<FloorId, readonly [number, number]> = { 1: [13, 1.4], 2: [18.4, 33.7], 3: [18.2, 24.4] };

describe("Honky Tonk Central plan", () => {
  it("has its doors where the outside has them", () => {
    const at = (id: string): (typeof EXITS)[number] => EXITS.find((e) => e.id === id)!, front = central.doors[0]!, side = annex.doors[0]!;
    expect(at("front").x - ANNEX_WIDTH).toBeCloseTo(front.x, 3); expect(at("front").width).toBe(front.w); expect(at("front").height).toBe(front.h); expect(at("side").x).toBeCloseTo(side.x, 3); expect(at("side").width).toBe(side.w); expect(at("side").height).toBe(side.h);
    for (const [id, lot, x] of [["front", central, front.x], ["side", annex, side.x]] as const) { const [wx, wz] = toWorld(at(id).x, 0), [ox, oz] = street(...lotPoint(lot, x)); expect(Math.hypot(wx - ox, wz - oz), id).toBeLessThan(0.01); } // and stands right over it
    expect(central.u[1] - central.u[0] + annex.u[1] - annex.u[0]).toBeCloseTo(WIDTH, 3); expect(central.depth).toBe(DEPTH); expect(CEILING[3]).toBeLessThan(Math.min(central.height, annex.height));
  });
  it("has its windows and balconies behind the outside ones on every floor", () => {
    const inside = (floor: FloorId, front: boolean): number[][] => WALLS.filter((w) => w.floor === floor && (front ? w.dir === "x" && w.at < 1 : w.dir === "b" && w.at > WIDTH - 1)).flatMap((w) => (w.openings ?? []).flatMap((o) => (o.kind === "window" || o.kind === "balcony" ? [o] : o.transom ? [{ ...o, sill: o.transom[0], head: o.transom[1] }] : [])).map((o) => [(o.from + o.to) / 2, o.to - o.from, (o.sill ?? 0) + LEVEL[floor], o.head + LEVEL[floor]])).sort((a, b) => a[0]! - b[0]!);
    const band = (y: number): FloorId => (y < 4 ? 1 : y < 8.5 ? 2 : 3), outside = (floor: FloorId, front: boolean): number[][] => (front ? [...annex.windows.map((w) => [w.x, w.w, w.y, w.y + w.h]), ...central.windows.map((w) => [w.x + ANNEX_WIDTH, w.w, w.y, w.y + w.h])] : central.flank!.windows.map((w) => [w.x, w.w, w.y, w.y + w.h])).filter((w) => band(w[2]!) === floor).sort((a, b) => a[0]! - b[0]!);
    for (const floor of FLOORS) for (const front of [true, false]) { const a = inside(floor, front), b = outside(floor, front); expect(a.length, `floor ${floor}`).toBe(b.length); for (const [i, w] of a.entries()) for (const k of [0, 1, 2, 3]) expect(Math.abs(w[k]! - b[i]![k]!), `floor ${floor} ${front ? "front" : "4th"} window ${i}`).toBeLessThan(0.2); }
    const ledges = central.ops.filter((o) => o.k === "box" && o.out > 0.8 && o.y > 4.5 && o.y < 9 && o.h > 0.1); expect(ledges.map((o) => [(o as { x: number }).x + ANNEX_WIDTH, (o as { y: number }).y])).toEqual(BALCONY.floors.flatMap((f) => BAYS.map((x) => [x, f === 2 ? 4.75 : 8.9]))); for (const f of BALCONY.floors) expect(Math.abs(LEVEL[f] - (f === 2 ? 4.87 : 9.02))).toBeLessThan(0.1);
  });
  it("leads both outside doors to their own inside door and back", () => {
    const doors = [CENTRAL_LOT, ANNEX_LOT].flatMap((building) => HONKY_TONK_DOORS[building]!.map((name) => ({ building, name, x: 0, y: 0, z: 0, nx: 0, nz: 1, width: 1, height: 2 }))); expect(doors.map(exitFor)).toEqual(["front", "side"]);
    for (const d of doors) { const at = built.spawn(d), exit = built.exits[EXITS.findIndex((e) => e.id === exitFor(d))]!; expect(Math.hypot(at.x - exit.x, at.z - exit.z)).toBeLessThan(1.5); expect(built.outsideFor!(exit, doors)).toBe(d); }
  });
  it("puts no picture on top of another on the sheet, or over its white corner", () => {
    const all = Object.entries(ART); for (const [i, [n, a]] of all.entries()) { expect(a[0] + a[2], n).toBeLessThanOrEqual(SHEET); expect(a[1] + a[3], n).toBeLessThanOrEqual(SHEET - 32); for (const [m, b] of all.slice(i + 1)) expect(a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3], `${n} on ${m}`).toBe(false); }
  });
  it("draws its moving pictures at any time", () => {
    const g = new Proxy({} as CanvasRenderingContext2D, { get: (_, k) => (k === "canvas" ? {} : () => undefined), set: () => true }); for (const t of [0, 5.9, 6.1, 61, 4000]) { paintDepartures(g, t); paintKick(g, t); } paintTrain(g);
  });
});

describe("Honky Tonk Central rooms", () => {
  for (const floor of FLOORS) {
    it(`lets you walk to every room on floor ${floor}`, () => {
      const near = flood(floor, START[floor], S.radius); expect(ROOMS.filter((r) => r.floor === floor && !near(r.x, r.b, 0.5)).map((r) => r.name)).toEqual([]); if (floor === 1) expect(near(3.75, 1.4, 0.3), "one door to the other").toBe(true);
      for (const f of FLIGHTS) { const x = (f.x[0] + f.x[1]) / 2, d = Math.sign(f.head - f.foot) * 0.6; if (f.floor === floor) expect(near(x, f.foot - d, 0.4), `foot of ${f.id}`).toBe(true); if (f.to === LEVEL[floor]) expect(near(x, f.head + d, 0.4), `head of ${f.id}`).toBe(true); }
      for (const b of BARS.filter((q) => q.floor === floor)) { const out = 3.05, [x, d] = b.face === "right" ? [b.x + out, b.b] : [b.x, b.b - out]; expect(near(x, d, 0.5), b.name).toBe(true); }
      for (const s of STAGES.filter((q) => q.floor === floor)) expect(near(s.face === "left" ? s.x[0] - 0.7 : (s.x[0] + s.x[1]) / 2, s.face === "left" ? (s.b[0] + s.b[1]) / 2 : s.b[0] - 0.7, 0.5), "in front of the band").toBe(true);
    });
    it(`has no gap in the outside walls of floor ${floor}`, () => {
      const got = flood(floor, START[floor], 0.05, true); for (let x = -1.5; x < WIDTH + 1.5; x += 0.5) for (const b of [-1.2, DEPTH + 1]) expect(got(x, b, 0.1), `${x}, ${b}`).toBe(false); for (let b = -1.5; b < DEPTH + 1; b += 0.5) for (const x of [-1, WIDTH + 1]) expect(got(x, b, 0.1), `${x}, ${b}`).toBe(false); expect(got(3, 31, 0.3)).toBe(false); // the yard behind the narrow building
    });
  }
  it("gives every floor a crowd's worth of seats that are not inside anything solid", () => {
    for (const [i, l] of [built, ...built.storeys!].entries()) expect(l.seats!.length, `floor ${i + 1}`).toBeGreaterThan(55);
  });
  it("stays inside its budgets", () => {
    const layers = [built, ...built.storeys!], tris = (m?: MeshData): number => (m?.indices.length ?? 0) / 3, meshes = [...layers.flatMap((l) => [l.solid, l.detail, l.glow, l.glass]), built.decals!.mesh, built.clear, built.backdrop, ...built.screens!.map((s) => s.mesh)].filter((m) => tris(m) > 0);
    expect(meshes.length).toBeLessThan(40); expect(meshes.reduce((n, m) => n + tris(m), 0)).toBeLessThan(420000); for (const l of layers) { expect(l.lights.length).toBeLessThanOrEqual(9); expect(tris(l.solid)).toBeLessThan(5000); } for (const m of [...meshes, built.walk!]) expect(m!.positions.every(Number.isFinite)).toBe(true);
  });
});

describe("Honky Tonk Central stairs", () => {
  const scene = new Scene(new NullEngine());
  for (const data of [built.walk!, built.solid, ...built.storeys!.map((s) => s.solid)]) { const mesh = new Mesh("m", scene), v = new VertexData(); v.positions = data.positions; v.indices = data.indices; v.applyToMesh(mesh); mesh.checkCollisions = true; mesh.computeWorldMatrix(true); }
  const body = new Mesh("body", scene); body.ellipsoid = new Vector3(S.radius, S.height / 2, S.radius);
  /** Walks a line of plan points with gravity and reports how high the feet end up. */
  function walk(y: number, route: readonly (readonly [number, number])[]): number {
    const [sx, sz] = toWorld(...route[0]!); body.position.set(sx, y + S.height / 2 + 0.05, sz); body.computeWorldMatrix(true); let vy = 0;
    for (const [i, p] of route.entries()) { const [x, z] = toWorld(...p); let left = 900; while (Math.hypot(x - body.position.x, z - body.position.z) > 0.15) { if (!left--) throw new Error(`stuck before point ${i}, feet at ${(body.position.y - S.height / 2).toFixed(2)}`); const dx = x - body.position.x, dz = z - body.position.z, d = Math.hypot(dx, dz); vy -= S.gravity / 60; const before = body.position.y; body.moveWithCollisions(new Vector3((dx / d) * 2.2 / 60, vy / 60, (dz / d) * 2.2 / 60)); if (body.position.y - before > vy / 60 + 1e-4) vy = 0; body.computeWorldMatrix(true); } }
    return body.position.y - S.height / 2;
  }
  for (const f of FLIGHTS) it(`climbs the ${f.id} stair and comes back down`, () => {
    const x = (f.x[0] + f.x[1]) / 2, d = Math.sign(f.head - f.foot), route: [number, number][] = [[x, f.foot - d * 0.7], [x, f.foot], [x, f.head], [x, f.head + d * 0.7]]; expect(f.x[1] - f.x[0]).toBeGreaterThanOrEqual(1.2); expect(walk(f.from, route)).toBeCloseTo(f.to, 0); expect(walk(f.to, [...route].reverse())).toBeCloseTo(f.from, 0);
  });
  it("lets you step out on both balconies of the upper floors and keeps you there", () => {
    for (const f of BALCONY.floors) for (const x of BAYS) expect(Math.abs(walk(LEVEL[f], [[x, 1.8], [x, 0.6], [x, -0.35]]) - LEVEL[f]), `${f} ${x}`).toBeLessThan(0.15);
    expect(() => walk(LEVEL[2], [[BAYS[0], 0.6], [BAYS[0], -2.5]])).toThrow(/stuck/);
  });
});
