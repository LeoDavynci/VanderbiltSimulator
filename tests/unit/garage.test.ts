// The parking floor under Fifth + Broadway: everything inside the walls, ways out on open floor, and an aisle you can walk from end to end.
import { describe, expect, it } from "vitest";
import { BAY_SIZE, BAYS, COLUMN, COLUMNS, EXITS, GARAGE_DOORS, GARAGE_LOT, RAMP, SIZE, taken, toWorld, WALLS } from "../../shared/garagePlan";
import { BROADWAY_FITS } from "../../shared/broadway/compile";
import { CONFIG } from "../../src/core/config";
import { buildGarageInterior } from "../../src/world/garageInterior";

const built = buildGarageInterior();
type Box = { x: readonly [number, number]; b: readonly [number, number] };
const cars: Box[] = BAYS.filter(taken).map((q) => ({ x: [q.x - 2.25, q.x + 2.25], b: [q.b - 0.92, q.b + 0.92] })), posts: Box[] = COLUMNS.map((c) => ({ x: [c.x - COLUMN / 2, c.x + COLUMN / 2], b: [c.b - COLUMN / 2, c.b + COLUMN / 2] }));
const solid: Box[] = [...WALLS, ...cars, ...posts, { x: RAMP.x, b: RAMP.b }], R = 0.45;
const free = (x: number, b: number): boolean => x > R && x < SIZE.x - R && b > R && b < SIZE.b - R && !solid.some((q) => x > q.x[0] - R && x < q.x[1] + R && b > q.b[0] - R && b < q.b[1] + R);

describe("the garage under Fifth + Broadway", () => {
  it("has about a hundred bays, most of them taken, all inside the walls", () => {
    expect(BAYS.length).toBeGreaterThan(90); expect(cars.length / BAYS.length).toBeGreaterThan(0.5); expect(cars.length / BAYS.length).toBeLessThan(0.75);
    for (const q of BAYS) { expect(q.x - BAY_SIZE[0] / 2).toBeGreaterThan(0); expect(q.x + BAY_SIZE[0] / 2).toBeLessThan(SIZE.x); expect(q.b + BAY_SIZE[1] / 2).toBeLessThan(SIZE.b); }
    for (const c of cars) for (const p of posts) expect(c.x[0] < p.x[1] - 0.25 && c.x[1] > p.x[0] + 0.25 && c.b[0] < p.b[1] - 0.02 && c.b[1] > p.b[0] + 0.02, "a column in a car").toBe(false);
  });
  it("can be walked from each door to every open bay and the other door", () => {
    const step = 0.4, key = (i: number, j: number): number => i * 1000 + j, start = EXITS[0]!, seen = new Set<number>(), todo: [number, number][] = [[Math.round(start.x / step), Math.round((start.b + 1.2) / step)]];
    while (todo.length) { const [i, j] = todo.pop()!; if (seen.has(key(i, j)) || !free(i * step, j * step)) continue; seen.add(key(i, j)); todo.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); }
    const reached = (x: number, b: number): boolean => [-1, 0, 1].some((p) => [-1, 0, 1].some((q) => seen.has(key(Math.round(x / step) + p, Math.round(b / step) + q))));
    expect(seen.size).toBeGreaterThan(5000);
    const lane = EXITS[1]!; expect(reached(lane.x - 1.2, lane.b)).toBe(true);
    for (const q of BAYS) if (!taken(q)) expect(reached(q.x - q.nose * 1.5, q.b), `${q.row}${q.n}`).toBe(true);
  });
  it("leads back out of the door you came in by, and has both of them outside", () => {
    const names = BROADWAY_FITS[GARAGE_LOT]!.massing!.doors!.map((d) => d.name);
    for (const e of built.exits) {
      expect(names).toContain(e.name); const at = built.spawn(e); expect(Math.hypot(at.x - e.x, at.z - e.z)).toBeCloseTo(EXITS.find((q) => GARAGE_DOORS[q.id] === e.name)!.step ?? CONFIG.garage.spawnStep, 3); expect(Math.hypot(e.nx, e.nz)).toBeCloseTo(1, 3);
    }
    expect(built.exits.map((e) => e.name).sort()).toEqual(Object.values(GARAGE_DOORS).sort());
    const [x, z] = toWorld(EXITS[0]!.x, EXITS[0]!.b); expect(built.exits[0]!.x).toBeCloseTo(x, 3); expect(built.exits[0]!.z).toBeCloseTo(z, 3);
  });
  it("stays inside the budget of a room", () => {
    const tri = [built.solid, built.detail, built.glow, built.walk!, built.decals!.mesh].reduce((n, m) => n + m.indices.length / 3, 0);
    expect(tri).toBeLessThan(180_000); expect(built.lights.length).toBeLessThanOrEqual(10);
  });
});
