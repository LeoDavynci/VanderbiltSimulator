import { describe, expect, it } from "vitest";
import { ALUMNI_INTERIOR_PLAN } from "../../shared/alumniInteriorPlan";
import { ALUMNI_FLOORS } from "../../shared/alumniFloorsPlan";
import { gridPoint, toGrid } from "../../shared/grid";
import { snapWalls } from "../../shared/snapWalls";
import { CONFIG } from "../../src/core/config";
import { floorWalls, rectMinus, type UwRect } from "../../src/world/alumniFloors";
import { alumniBlockers, buildAlumniInterior } from "../../src/world/alumniInterior";
import { emptyMesh } from "../../src/world/buildingGeometry";
import { buildStairs } from "../../src/world/alumniFloors";

const A = CONFIG.alumniInterior;
const R = CONFIG.student.radius;
type P = readonly [number, number];

/** Grid points reachable on foot from a start point, on a 0.1 m lattice. */
function reach(blockers: readonly UwRect[], start: P): (to: P) => boolean {
  const STEP = 0.1;
  const key = (i: number, j: number): string => `${i},${j}`;
  const free = (i: number, j: number): boolean => {
    const u = i * STEP, w = j * STEP;
    return u > -80 && u < -40 && w > -32 && w < 28 && !blockers.some((b) => u + R > b.u[0] && u - R < b.u[1] && w + R > b.w[0] && w - R < b.w[1]);
  };
  const first: [number, number] = [Math.round(start[0] / STEP), Math.round(start[1] / STEP)];
  const seen = new Set(free(...first) ? [key(...first)] : []);
  const queue = free(...first) ? [first] : [];
  while (queue.length) {
    const [i, j] = queue.pop()!;
    for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]] as const) {
      if (seen.has(key(a, b)) || !free(a, b)) continue;
      seen.add(key(a, b));
      queue.push([a, b]);
    }
  }
  return ([u, w]) => seen.has(key(Math.round(u / STEP), Math.round(w / STEP)));
}

describe("Alumni Hall floors, stairs and elevators", () => {
  const built = buildAlumniInterior();
  const guards = buildStairs(emptyMesh(), emptyMesh(), emptyMesh());

  it("stops both elevators on the basement to level 3 with a clear spot to step out on", () => {
    expect(built.elevators!.map((e) => `${e.car}${e.floor}`)).toEqual(["E1B", "E11", "E12", "E13", "E2B", "E21", "E22", "E23"]);
    for (const e of built.elevators!) {
      const walls = e.floor === "1" ? alumniBlockers() : floorWalls(e.floor as "B" | "2" | "3");
      const at = toGrid(A.grid, e.arrive.x, e.arrive.z) as P;
      expect(reach([...walls, ...guards], at)(at), `${e.car} floor ${e.floor} lands in a wall`).toBe(true);
    }
  }, 20_000); // under 2 s alone, but over the 5 s default when the whole suite runs in parallel

  it("connects each elevator to the stairs on every floor", () => {
    const bad: string[] = [];
    for (const e of built.elevators!) {
      const walls = e.floor === "1" ? alumniBlockers() : floorWalls(e.floor as "B" | "2" | "3");
      const from = reach(walls, toGrid(A.grid, e.arrive.x, e.arrive.z) as P);
      for (const s of A.stairs) {
        if (!(s.floors as readonly string[]).includes(e.floor)) continue;
        // Just outside the foot of the stair, in the middle of its first flight.
        const dir = Math.sign(s.entry - s.end);
        const across = "flight" in s ? s.across[1] - s.flight / 2 : (s.across[0] + s.across[1]) / 2;
        const along = s.entry + dir * ("flight" in s ? 0.3 : 0.45);
        if (!from(s.axis === "u" ? [along, across] : [across, along])) bad.push(`${e.car} floor ${e.floor} to ${s.id}`);
      }
    }
    expect(bad).toEqual([]);
  }, 20_000); // under 2 s alone, but over the 5 s default when the whole suite runs in parallel

  it("seats guests facing each table and preserves both upstairs center aisles", () => {
    const floor = built.storeys!.find(s => s.id === "2")!;
    for (const [u, w, count] of A.second.tables) {
      const atTable = floor.seats!.filter(s => {
        const [a, b] = toGrid(A.grid, s.x, s.z);
        return Math.hypot(u - a, w - b) < 1.4;
      });
      expect(atTable).toHaveLength(count);
      for (const s of atTable) {
        const [x, z] = gridPoint(A.grid, u, w);
        expect(s.y).toBe(A.levels["2"]);
        expect((x - s.x) * Math.sin(s.yaw) + (z - s.z) * Math.cos(s.yaw)).toBeGreaterThan(1);
        const [a, b] = toGrid(A.grid, s.x, s.z);
        expect(w > 14 ? Math.abs(b - 19.6) : Math.abs(a - A.second.u)).toBeGreaterThan(R + 0.23);
      }
    }
    expect(Math.max(...floor.solid.positions.filter((_, i) => i % 3 === 1))).toBeGreaterThan(A.levels["3"]);
  });

  it("fits Great Hall 202 with trimmed hearth walls, stone posts in every bay and no extra lights", () => {
    const floor = built.storeys!.find(s => s.id === "2")!, H = A.second.hall, y = A.levels["2"];
    const at = (mesh: typeof floor.detail, test: (u: number, w: number, h: number) => boolean): boolean => {
      const p = mesh.positions;
      for (let i = 0; i < p.length; i += 3) if (test(...toGrid(A.grid, p[i]!, p[i + 2]!) as [number, number], p[i + 1]! - y)) return true;
      return false;
    };
    // The notched cornice runs along both hearth walls, beside the chimney breast.
    for (const w of H.w) expect(at(floor.detail, (u, b, h) => Math.abs(b - w) < 0.1 && Math.abs(u - A.second.u) > 1.6 && Math.abs(u - A.second.u) < 2 && h > A.second.panelHeight + 0.05 && h < 3.5), `cornice at ${w}`).toBe(true);
    const fronts = ALUMNI_FLOORS["2"].bays.filter(({ a, b }) => a[0] === b[0] && a[1] > H.w[0] && a[1] < H.w[1]);
    expect(fronts).toHaveLength(6);
    for (const { a, b } of fronts) {
      for (const t of [1 / 3, 2 / 3]) {
        const w = a[1] + (b[1] - a[1]) * t;
        expect(at(floor.detail, (u, v, h) => Math.abs(u - a[0]) < 0.08 && Math.abs(v - w) > 0.05 && Math.abs(v - w) < 0.11 && Math.abs(h - A.second.head) < 0.01), `post at ${a[0]}, ${w}`).toBe(true);
      }
      const mid = (a[1] + b[1]) / 2;
      expect(floor.seats!.filter(s => s.kind === "bench" && s.height === H.ledge.height && Math.hypot(toGrid(A.grid, s.x, s.z)[0]! - a[0], toGrid(A.grid, s.x, s.z)[1]! - mid) < 1.1)).toHaveLength(1);
    }
    expect(floor.lights).toHaveLength(A.storeys.find(s => s.id === "2")!.lights.length);
  });

  it("keeps every flight shallow enough to walk", () => {
    for (const s of A.stairs) {
      for (let i = 0; i + 1 < s.floors.length; i++) {
        const rise = A.levels[s.floors[i + 1]!] - A.levels[s.floors[i]!];
        const side = Math.abs((s.turn ?? s.end) - s.entry);
        const run = "flight" in s ? 2 * side + s.across[1] - s.across[0] - 2 * s.flight : side;
        const slope = Math.atan2(rise, run) * 180 / Math.PI;
        expect(slope, `${s.id} from ${s.floors[i]}`).toBeLessThan(CONFIG.student.slopeLimitDeg + 7);
      }
    }
    expect(built.walk!.indices.length).toBeGreaterThan(0);
    expect(gridPoint(A.grid, 0, 0)).toEqual([0, 0]);
  });

  it("keeps every ceiling below the floor slab above it", () => {
    const next = { B: A.levels["1"] - A.slabPad, "2": A.levels["3"] - A.storeySlab, "3": A.levels["4"] - A.storeySlab };
    for (const s of A.storeys) if (s.id !== "4") expect(A.levels[s.id] + s.height + 0.04, s.id).toBeLessThan(next[s.id]);
    for (const z of ALUMNI_INTERIOR_PLAN.zones) expect(z.height + A.ceilingThickness, z.id).toBeLessThan(A.levels["2"] - A.storeySlab);
  });

  it("closes a corner that was traced short but leaves a doorway open", () => {
    const [a] = snapWalls([{ dir: "x", at: 0, from: 3, to: 97, t: 8 }, { dir: "y", at: 100, from: 0, to: 50, t: 3 }, { dir: "y", at: -40, from: 0, to: 50, t: 8 }], 10);
    expect([a!.from, a!.to, a!.meetFrom, a!.meetTo]).toEqual([3, 100, undefined, 3]);
  });

  it("gives every elevator stop two sliding leaves", () => {
    for (const e of built.elevators!) expect(e.cabin.leaves.map((l) => l.mesh.indices.length > 0), `${e.car} ${e.floor}`).toEqual([true, true]);
  });

  it("cuts stair openings out of slabs", () => {
    const parts = rectMinus({ u: [0, 4], w: [0, 4] }, [{ u: [1, 2], w: [1, 2] }]);
    expect(parts.reduce((sum, r) => sum + (r.u[1] - r.u[0]) * (r.w[1] - r.w[0]), 0)).toBeCloseTo(15);
  });
});
