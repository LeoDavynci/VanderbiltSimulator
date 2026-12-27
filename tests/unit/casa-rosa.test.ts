import { Mesh, NullEngine, Scene, Vector3, VertexData } from "@babylonjs/core";
import "@babylonjs/core/Collisions/collisionCoordinator";
import { describe, expect, it } from "vitest";
import { street } from "../../shared/broadway/frame";
import { LOTS, lotPoint } from "../../shared/broadway/lots";
import { BARS, CANDY_WIDTH, CEILING, CURVE, CURVE_LENGTH, curvePoint, DECK_BACK, DEPTH, EXITS, FLIGHTS, HOLES, LEVEL, ROOMS, toWorld, WALLS, WIDTH, type FloorId } from "../../shared/casaRosaPlan";
import { CONFIG } from "../../src/core/config";
import type { MeshData } from "../../src/world/buildingGeometry";
import { buildCasaRosa, CANDY_LOT, CASA_LOT, CASA_ROSA_DOORS, exitFor } from "../../src/world/casaRosaInterior";
import { ART, SHEET } from "../../src/world/casaRosa/print";

const S = CONFIG.student, built = buildCasaRosa(), CELL = 0.1, PAD = 2;
const casa = LOTS.find((l) => l.id === CASA_LOT)!, candy = LOTS.find((l) => l.id === CANDY_LOT)!;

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
const START: Record<FloorId, readonly [number, number]> = { 1: [12.8, 1.4], 2: [curvePoint(CURVE_LENGTH).x, CURVE.top - 0.6], 3: [16.1, 31.2] };

describe("Casa Rosa plan", () => {
  it("has its doors where the outside has them", () => {
    const at = (id: string): (typeof EXITS)[number] => EXITS.find((e) => e.id === id)!;
    const front = casa.doors[0]!, side = candy.doors.find((d) => d.name?.includes("Casa Rosa"))!, deck = candy.extra!.doors![0]!;
    expect(at("front").x - CANDY_WIDTH).toBeCloseTo(front.x, 3); expect(at("front").width).toBe(front.w); expect(at("side").x).toBeCloseTo(side.x, 3); expect(at("side").width).toBe(side.w);
    const [u, w] = lotPoint(candy, at("deck").x, DECK_BACK);
    expect(deck.u).toBeCloseTo(u, 3); expect(deck.at).toBeCloseTo(w, 3); expect(Math.abs(deck.y! - LEVEL[3])).toBeLessThan(0.3);
    const [wx, wz] = toWorld(at("front").x, 0), [ox, oz] = street(...lotPoint(casa, front.x)); expect(Math.hypot(wx - ox, wz - oz)).toBeLessThan(0.01); // and stands right over it
    expect(casa.u[0] - candy.u[0]).toBeCloseTo(CANDY_WIDTH, 3); expect(casa.depth).toBe(DEPTH); expect(CEILING[3]).toBeLessThan(Math.min(casa.height, candy.blocks![0]!.top));
  });
  it("has its street windows behind the outside ones", () => {
    const inside = (floor: FloorId): number[] => WALLS.filter((w) => w.floor === floor && w.dir === "x" && w.at < 1).flatMap((w) => (w.openings ?? []).filter((o) => o.kind === "window").map((o) => (o.from + o.to) / 2));
    const outside = [...candy.windows.filter((w) => !w.deep && w.y > 4 && w.y < 9).map((w) => w.x), ...casa.windows.filter((w) => w.y > 4.9 && w.y < 9).map((w) => w.x + CANDY_WIDTH)];
    expect(inside(2)).toHaveLength(outside.length); for (const [i, x] of inside(2).sort((a, b) => a - b).entries()) expect(x).toBeCloseTo(outside.sort((a, b) => a - b)[i]!, 1);
    const deckGlass = WALLS.find((w) => w.floor === 3 && w.at === DECK_BACK + 0.15)!.openings!.filter((o) => o.kind === "window").map((o) => (o.from + o.to) / 2);
    const outsideGlass = candy.windows.filter(w => w.deep);
    expect(deckGlass).toHaveLength(outsideGlass.length);
    deckGlass.forEach((x, i) => expect(x).toBeCloseTo(outsideGlass[i]!.x, 3));
  });
  it("keeps the terrace doorway and its sightline clear of canopies", () => {
    const door = EXITS.find(e => e.id === "deck")!;
    const umbrellas = candy.ops.filter(op => op.k === "umbrella");
    expect(umbrellas).toHaveLength(3);
    for (const u of umbrellas) expect(Math.abs(u.x - door.x) - u.r).toBeGreaterThan(door.width / 2);
  });
  it("leads every outside door to its own inside door and back", () => {
    const doors = [...CASA_ROSA_DOORS[CASA_LOT]!.map((name) => ({ building: CASA_LOT, name })), ...CASA_ROSA_DOORS[CANDY_LOT]!.map((name) => ({ building: CANDY_LOT, name }))].map((d) => ({ ...d, x: 0, y: 0, z: 0, nx: 0, nz: 1, width: 1, height: 2 }));
    expect(doors.map(exitFor).sort()).toEqual(["deck", "front", "side"]); expect(CASA_ROSA_DOORS[CANDY_LOT]).not.toContain("Savannah's Candy Kitchen");
    for (const d of doors) { const at = built.spawn(d), exit = built.exits[EXITS.findIndex((e) => e.id === exitFor(d))]!; expect(Math.hypot(at.x - exit.x, at.z - exit.z)).toBeLessThan(1.5); expect(built.outsideFor!(exit, doors)).toBe(d); }
  });
  it("puts no picture on top of another on the sheet", () => {
    const all = Object.entries(ART); for (const [i, [n, a]] of all.entries()) { expect(a[0] + a[2], n).toBeLessThanOrEqual(SHEET); expect(a[1] + a[3], n).toBeLessThanOrEqual(SHEET - 24); for (const [m, b] of all.slice(i + 1)) expect(a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3], `${n} on ${m}`).toBe(false); }
  });
});

describe("Casa Rosa rooms", () => {
  for (const floor of [1, 2, 3] as const) {
    it(`lets you walk to every room on floor ${floor}`, () => {
      const near = flood(floor, START[floor], S.radius);
      expect(ROOMS.filter((r) => r.floor === floor && !near(r.x, r.b, 0.5)).map((r) => r.name)).toEqual([]);
      if (floor === 1) expect(flood(1, [7.7, 1.4], S.radius)(12.8, 1.4, 0.3), "side door to the bar").toBe(true);
      for (const b of BARS.filter((q) => q.floor === floor)) { const out = 3.0, [x, d] = b.face === "left" ? [b.x - out, b.b] : [b.x, b.b - out]; expect(near(x, d, 0.5), b.name).toBe(true); }
    });
    it(`has no gap in the outside walls of floor ${floor}`, () => {
      const got = flood(floor, START[floor], 0.05, true); for (let x = -1.5; x < WIDTH + 1.5; x += 0.5) for (const b of [-1, DEPTH + 1]) expect(got(x, b, 0.1), `${x}, ${b}`).toBe(false); for (let b = -1; b < DEPTH + 1; b += 0.5) for (const x of [-1, WIDTH + 1]) expect(got(x, b, 0.1), `${x}, ${b}`).toBe(false);
      if (floor === 3) expect(got(4, 5, 0.3)).toBe(false); if (floor === 1) expect(got(3, 15, 0.3)).toBe(false); // the open deck, and the candy shop
    });
  }
  it("stays inside its budgets", () => {
    const layers = [built, ...built.storeys!], tris = (m?: MeshData): number => (m?.indices.length ?? 0) / 3;
    const meshes = [...layers.flatMap((l) => [l.solid, l.detail, l.glow, l.glass]), built.decals!.mesh, built.clear, built.backdrop, ...built.screens!.map((s) => s.mesh)].filter((m) => tris(m) > 0);
    expect(meshes.length).toBeLessThan(40); expect(meshes.reduce((n, m) => n + tris(m), 0)).toBeLessThan(250000); for (const l of layers) { expect(l.lights.length).toBeLessThanOrEqual(9); expect(tris(l.solid)).toBeLessThan(4000); }
    for (const m of [...meshes, built.walk!]) expect(m!.positions.every(Number.isFinite)).toBe(true);
  });
});

describe("Casa Rosa stairs", () => {
  const scene = new Scene(new NullEngine());
  for (const data of [built.walk!, built.solid, ...built.storeys!.map((s) => s.solid)]) { const mesh = new Mesh("m", scene), v = new VertexData(); v.positions = data.positions; v.indices = data.indices; v.applyToMesh(mesh); mesh.checkCollisions = true; mesh.computeWorldMatrix(true); }
  const body = new Mesh("body", scene); body.ellipsoid = new Vector3(S.radius, S.height / 2, S.radius);
  /** Walks a line of plan points with gravity and reports how high the feet end up. */
  function walk(y: number, route: readonly (readonly [number, number])[]): number {
    const [sx, sz] = toWorld(...route[0]!); body.position.set(sx, y + S.height / 2 + 0.05, sz); body.computeWorldMatrix(true); let vy = 0;
    for (const [i, p] of route.entries()) { const [x, z] = toWorld(...p); let left = 900; while (Math.hypot(x - body.position.x, z - body.position.z) > 0.15) { if (!left--) throw new Error(`stuck before point ${i}, feet at ${(body.position.y - S.height / 2).toFixed(2)}`); const dx = x - body.position.x, dz = z - body.position.z, d = Math.hypot(dx, dz); vy -= S.gravity / 60; const before = body.position.y; body.moveWithCollisions(new Vector3((dx / d) * 2.2 / 60, vy / 60, (dz / d) * 2.2 / 60)); if (body.position.y - before > vy / 60 + 1e-4) vy = 0; body.computeWorldMatrix(true); } }
    return body.position.y - S.height / 2;
  }
  const curve = [-0.9, ...Array.from({ length: 12 }, (_, i) => (i * CURVE_LENGTH) / 11)].map((s): [number, number] => (s < 0 ? [CURVE.center[0] + 0.9, CURVE.center[1] + CURVE.radius] : [curvePoint(s).x, curvePoint(s).b]));
  const routes = { curved: { from: LEVEL[1], to: LEVEL[2], width: CURVE.half * 2, route: [...curve, [curvePoint(CURVE_LENGTH).x, CURVE.top - 0.8]] as [number, number][] }, ...Object.fromEntries(FLIGHTS.map((f) => [f.id, { from: f.from, to: f.to, width: f.x[1] - f.x[0], route: [[(f.x[0] + f.x[1]) / 2, f.foot - 0.8], [(f.x[0] + f.x[1]) / 2, f.foot], [(f.x[0] + f.x[1]) / 2, f.head], [(f.x[0] + f.x[1]) / 2, f.head + 0.7]] as [number, number][] }])) };
  for (const [name, r] of Object.entries(routes)) it(`climbs the ${name} stair and comes back down`, () => {
    expect(r.width).toBeGreaterThanOrEqual(1.2); expect(walk(r.from, r.route)).toBeCloseTo(r.to, 0); expect(walk(r.to, [...r.route].reverse())).toBeCloseTo(r.from, 0);
  });
});
