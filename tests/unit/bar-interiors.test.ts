// The bars you can walk into besides Casa Rosa: doors and windows line up with the outside, every room can be reached, the walls are closed, the
// stairs can be climbed with the player's own physics, and it all stays inside the budget of a room.
import { Mesh, NullEngine, Scene, Vector3, VertexData } from "@babylonjs/core";
import "@babylonjs/core/Collisions/collisionCoordinator";
import { describe, expect, it } from "vitest";
import type { BarPlan, FloorId } from "../../shared/barPlan";
import { planToWorld } from "../../shared/barPlan";
import { street } from "../../shared/broadway/frame";
import { LOTS, lotPoint } from "../../shared/broadway/lots";
import { CONFIG } from "../../src/core/config";
import type { Sheet } from "../../src/world/bars/print";
import { TOOTSIES_SHEET } from "../../src/world/bars/tootsiesArt";
import type { MeshData } from "../../src/world/buildingGeometry";
import type { BuildingEntrance } from "../../src/world/buildingEntrances";
import type { Kit } from "../../src/world/casaRosa/kit";
import type { PlanInteriorBuild } from "../../src/world/planInterior";
import { ROBERTS } from "../../shared/robertsPlan";
import { ROBERTS_SHEET } from "../../src/world/bars/robertsArt";
import { buildRoberts, ROBERTS_DOORS } from "../../src/world/robertsInterior";
import { buildTootsies, TOOTSIES, TOOTSIES_DOORS } from "../../src/world/tootsiesInterior";

const S = CONFIG.student, CELL = 0.1, PAD = 2;
interface Bar { name: string; plan: BarPlan; built: PlanInteriorBuild & { blockers: Kit["blockers"] }; doors: readonly string[]; sheet: Sheet; /** Where to start on each floor. */ start: Partial<Record<FloorId, readonly [number, number]>>; /** Which street windows of the lot belong to which floor. */ windows: (y: number) => FloorId | null }
const BARS: Bar[] = [
  { name: "Tootsies", plan: TOOTSIES, built: buildTootsies(), doors: TOOTSIES_DOORS, sheet: TOOTSIES_SHEET, start: { 1: [3.75, 1.4], 2: [7.3, 10.9], 3: [7.3, 31.2] }, windows: (y) => (y > 4 ? 2 : null) },
  { name: "Robert's", plan: ROBERTS, built: buildRoberts(), doors: ROBERTS_DOORS, sheet: ROBERTS_SHEET, start: { 1: [5.55, 1.4], 2: [5.5, 30.2] }, windows: (y) => (y > 5 ? 2 : y < 1 ? 1 : null) },
];

for (const { name, plan, built, doors, sheet, start, windows } of BARS) describe(name, () => {
  const lot = LOTS.find((l) => l.id === plan.lot)!, toWorld = planToWorld(plan);
  /** Every spot a body of this radius gets to on a floor from its start, on a grid that reaches past the outside walls. */
  const flood = (floor: FloorId, radius: number, overHoles = false): ((x: number, b: number, within: number) => boolean) => {
    const base = plan.level[floor], walls = built.blockers.filter((q) => q.y0 < base + S.height && q.y1 > base + S.stepHeight), holes = overHoles ? [] : plan.holes.filter((h) => h.floor === floor).map((h) => h.rect), from = start[floor]!;
    const nx = Math.round((plan.width + 2 * PAD) / CELL), nb = Math.round((plan.depth + 2 * PAD) / CELL), seen = new Uint8Array(nx * nb), todo: [number, number][] = [[Math.round((from[0] + PAD) / CELL), Math.round((from[1] + PAD) / CELL)]];
    while (todo.length) {
      const [i, j] = todo.pop()!; if (i < 0 || j < 0 || i >= nx || j >= nb || seen[i * nb + j]) continue;
      const x = i * CELL - PAD, b = j * CELL - PAD;
      if (walls.some((q) => x > q.x[0] - radius && x < q.x[1] + radius && b > q.b[0] - radius && b < q.b[1] + radius) || holes.some((h) => x > h.x[0] && x < h.x[1] && b > h.b[0] && b < h.b[1])) continue;
      seen[i * nb + j] = 1; todo.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
    }
    return (x, b, within) => { const n = Math.ceil(within / CELL), ci = Math.round((x + PAD) / CELL), cj = Math.round((b + PAD) / CELL); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (Math.hypot(i, j) * CELL <= within && ci + i >= 0 && ci + i < nx && cj + j >= 0 && cj + j < nb && seen[(ci + i) * nb + cj + j]) return true; return false; };
  };

  it("stands over its lot with its street doors where the outside has them", () => {
    expect(plan.width).toBeCloseTo(Math.abs(lot.u[1] - lot.u[0]), 3); expect(plan.depth).toBe(lot.depth);
    for (const d of lot.doors) { const e = plan.exits.find((q) => q.floor === 1 && Math.abs(q.x - d.x) < 0.05)!; expect(e, `door at ${d.x}`).toBeTruthy(); expect(e.width).toBeCloseTo(d.w, 3); const [wx, wz] = toWorld(e.x, 0), [ox, oz] = street(...lotPoint(lot, d.x)); expect(Math.hypot(wx - ox, wz - oz)).toBeLessThan(0.02); }
    expect(plan.exits.filter((e) => e.floor === 1)).toHaveLength(lot.doors.length); expect(plan.ceiling[2]).toBeLessThan(Math.max(lot.height, ...(lot.blocks ?? []).map((b) => b.top)));
  });
  it("has its street windows behind the outside ones", () => {
    for (const floor of plan.floors) {
      const want = lot.windows.filter((w) => !w.deep && windows(w.y) === floor), got = plan.walls.filter((w) => w.floor === floor && w.dir === "x" && w.at < 1).flatMap((w) => (w.openings ?? []).filter((o) => o.kind === "window"));
      expect(got).toHaveLength(want.length);
      for (const w of want) { const o = got.find((q) => Math.abs((q.from + q.to) / 2 - w.x) < 0.1)!; expect(o, `window at ${w.x}`).toBeTruthy(); expect(plan.level[floor] + o.sill!).toBeGreaterThan(w.y - 0.25); expect(plan.level[floor] + o.head).toBeLessThan(w.y + w.h + 0.25); }
    }
  });
  it("leads every outside door to its own inside door and back", () => {
    const out = lot.doors.map((d): BuildingEntrance => { const [x, z] = street(...lotPoint(lot, d.x)); return { building: lot.id, name: d.name ?? lot.name, x, y: 0, z, nx: 0, nz: 1, width: d.w, height: d.h }; });
    for (const d of out) expect(doors).toContain(d.name);
    for (const [i, d] of out.entries()) { const e = built.exits[plan.exits.findIndex((q) => Math.abs(q.x - lot.doors[i]!.x) < 0.05)]!, at = built.spawn(d); expect(Math.hypot(at.x - e.x, at.z - e.z)).toBeCloseTo(CONFIG.barInteriors.spawnStep, 2); expect(built.outsideFor!(e, out)).toBe(d); }
  });
  for (const floor of plan.floors) {
    it(`lets you walk to every room on floor ${floor}`, () => { const near = flood(floor, S.radius); expect(plan.rooms.filter((r) => r.floor === floor && !near(r.x, r.b, 0.5)).map((r) => r.name)).toEqual([]); });
    it(`has no gap in the outside walls of floor ${floor}`, () => { const got = flood(floor, 0.05, true); for (let x = -1.5; x < plan.width + 1.5; x += 0.5) for (const b of [-1, plan.depth + 1]) expect(got(x, b, 0.1), `${x}, ${b}`).toBe(false); for (let b = -1; b < plan.depth + 1; b += 0.5) for (const x of [-1, plan.width + 1]) expect(got(x, b, 0.1), `${x}, ${b}`).toBe(false); });
  }
  it("puts no picture on top of another on the sheet", () => {
    const all = Object.entries(sheet.art); for (const [i, [n, a]] of all.entries()) { expect(a[0] + a[2], n).toBeLessThanOrEqual(sheet.size); expect(a[1] + a[3], n).toBeLessThanOrEqual(sheet.size - 24); for (const [m, b] of all.slice(i + 1)) expect(a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3], `${n} on ${m}`).toBe(false); }
  });
  it("stays inside its budgets", () => {
    const layers = [built, ...built.storeys!], tris = (m?: MeshData): number => (m?.indices.length ?? 0) / 3, meshes = [...layers.flatMap((l) => [l.solid, l.detail, l.glow, l.glass]), built.decals!.mesh, built.clear, built.backdrop].filter((m) => tris(m) > 0);
    expect(meshes.length).toBeLessThan(30); expect(meshes.reduce((n, m) => n + tris(m), 0)).toBeLessThan(260000); for (const l of layers) { expect(l.lights.length).toBeLessThanOrEqual(9); expect(tris(l.solid)).toBeLessThan(5000); }
    for (const m of [...meshes, built.walk!]) expect(m!.positions.every(Number.isFinite)).toBe(true);
  });
  describe("stairs", () => {
    const scene = new Scene(new NullEngine());
    for (const data of [built.walk!, built.solid, ...built.storeys!.map((s) => s.solid)]) { const mesh = new Mesh("m", scene), v = new VertexData(); v.positions = data.positions; v.indices = data.indices; v.applyToMesh(mesh); mesh.checkCollisions = true; mesh.computeWorldMatrix(true); }
    const body = new Mesh("body", scene); body.ellipsoid = new Vector3(S.radius, S.height / 2, S.radius);
    /** Walks a line of plan points with gravity and reports how high the feet end up. */
    const walk = (y: number, route: readonly (readonly [number, number])[]): number => {
      const [sx, sz] = toWorld(...route[0]!); body.position.set(sx, y + S.height / 2 + 0.05, sz); body.computeWorldMatrix(true); let vy = 0;
      for (const [i, p] of route.entries()) { const [x, z] = toWorld(...p); let left = 900; while (Math.hypot(x - body.position.x, z - body.position.z) > 0.15) { if (!left--) throw new Error(`stuck before point ${i}, feet at ${(body.position.y - S.height / 2).toFixed(2)}`); const dx = x - body.position.x, dz = z - body.position.z, d = Math.hypot(dx, dz), before = body.position.y; vy -= S.gravity / 60; body.moveWithCollisions(new Vector3((dx / d) * (2.2 / 60), vy / 60, (dz / d) * (2.2 / 60))); if (body.position.y - before > vy / 60 + 1e-4) vy = 0; body.computeWorldMatrix(true); } }
      return body.position.y - S.height / 2;
    };
    for (const f of plan.flights) it(`climbs the ${f.id} stair and comes back down`, () => {
      const m = (f.x[0] + f.x[1]) / 2, route: [number, number][] = [[m, f.foot - 0.8], [m, f.foot], [m, f.head], [m, f.head + 0.7]]; expect(f.x[1] - f.x[0]).toBeGreaterThanOrEqual(1.2);
      expect(walk(f.from, route)).toBeCloseTo(f.to, 0); expect(walk(f.to, [...route].reverse())).toBeCloseTo(f.from, 0);
    });
  });
});

it("aligns the Tootsies terrace with the enclosed third floor", () => {
  const lot = LOTS.find(l => l.id === TOOTSIES.lot)!;
  const deck = lot.ops.find(op => op.k === "deck")!;
  const upperFloor = TOOTSIES.plates.find(plate => plate.floor === 3)!;
  expect(deck.to).toBeCloseTo(upperFloor.rect.b[0]);
  expect(lot.frontDepth).toBeCloseTo(deck.to);
  expect(lot.blocks![0]!.back[0]).toBeCloseTo(deck.to);
  expect(deck.y).toBeCloseTo(TOOTSIES.level[3]!);
});
