// Centennial Park as a visitor and as an architect: every door and landmark can be walked to with the avatar's real size, ways through are
// wide enough, rails do not cross or leave their paving, stairs start on the ground and no walk ends in the grass.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CAFE_PATIO, EVENT_PAVILION, MONUMENTS, PARK_PATHS, PATIO_PLANTERS, PATIO_RAIL, PATIO_TABLES, inside, promenadeStrip, PROMENADES } from "../../shared/centennialPark";
import { CENTENNIAL_BUILDINGS } from "../../shared/fitCentennialBuildings";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../../src/core/config";
import { emptyMesh, type MeshData } from "../../src/world/buildingGeometry";
import { Sculpt } from "../../src/world/sculptKit";
import { buildSegIndex, clearance, type PathLike } from "../../src/props/streetProps";
import { WalkGrid, crossings, type Area } from "../../tools/validate/walkAudit";
import { buildingSite, groundAt, monumentMeshes, posts } from "../support/parkScene";

type P = [number, number];
const monuments = monumentMeshes();
const area = (x: number, z: number, r: number): Area => ({ x0: x - r, x1: x + r, z0: z - r, z1: z + r });
const R = CONFIG.student.radius, WIDE = 0.55; // WIDE: two people can pass, or one with a bag

interface Route { name: string; building?: string; at: P; size: number; from: P; to: { what: string; at: P; above?: number }[] }
const parthenon = (u: number, w: number): P => gridPoint(56.3, -700.01 + u, -666.68 + w);
const local = (grid: number, x: number, z: number) => (u: number, w: number): P => { const [a, b] = gridPoint(grid, u, w); return [x + a, z + b]; };
const pavilion = local(EVENT_PAVILION.grid, EVENT_PAVILION.x, EVENT_PAVILION.z), cafe = local(161, -1161.9, 331.2), shell = local(329, -709.7, 98.3), oval = local(90, -932.9, -159.3);
const monument = (kind: string) => { const m = MONUMENTS.find((q) => q.kind === kind)!; return { m, p: local(m.facing, m.x, m.z) }; };
const thomas = monument("thomas"), memory = monument("memoryGarden"), swift = monument("swiftBench");

const ROUTES: Route[] = [
  { name: "Parthenon", building: "way/130913355", at: parthenon(38, 0), size: 26, from: parthenon(56, 0), to: [
    { what: "the terrace up the south stair", at: parthenon(39.8, 8.85) }, { what: "the terrace up the north stair", at: parthenon(39.8, -8.85) },
    { what: "the great doors", at: parthenon(25, 0) }, { what: "the museum entrance", at: parthenon(49.6, 0) }, { what: "the south colonnade", at: parthenon(20, 12.3) }] },
  { name: "Event Pavilion", building: EVENT_PAVILION.id, at: pavilion(0, 0), size: 27, from: [-1057.6, 354.4], to: [
    { what: "the middle of the hall", at: pavilion(0, 1) }, { what: "the far end", at: pavilion(16, 0) }, { what: "the arrival side", at: pavilion(-4.4, -11) }] },
  { name: "Croquet Cafe", building: "way/490448840", at: [-1163, 330], size: 24, from: [-1146, 332.5], to: [
    { what: "the counter door", at: cafe(1.3, -5.9) }, { what: "the patio door", at: cafe(-2.6, 5.95) },
    ...PATIO_TABLES.map(([x, z], i) => ({ what: `table ${i + 1}`, at: [x + 1.55, z] as P }))] },
  { name: "Bandshell", building: "way/469868216", at: shell(-1, 0), size: 20, from: shell(14, 0), to: [{ what: "center stage", at: shell(1, 0), above: 0.6 }, { what: "the dressing room door", at: shell(-10.8, 2.4) }] },
  { name: "Picnic pavilion", building: "way/633664647", at: oval(0, 0), size: 18, from: oval(16, 0), to: [{ what: "the middle", at: oval(2.5, 0) }, { what: "the far tables", at: oval(-9.5, 0) }] },
  { name: "Gazebo", building: "way/633663546", at: [-839.5, 361.2], size: 9, from: [-839.5, 366], to: [{ what: "the middle", at: [-839.5, 361.2] }] },
  { name: "Performing Arts Studios", building: "way/544658963", at: [-922, -72], size: 30, from: [-905.5, -61.1], to: [{ what: "the main doors", at: [-925.6, -62.7] }, { what: "the south doors", at: [-919.8, -94.8] }] },
  { name: "Art Center", building: "way/544658964", at: [-897, 516], size: 16, from: [-894, 508], to: [{ what: "the doors", at: [-897.2, 517.9] }] },
  { name: "Art Center store", building: "way/544658965", at: [-921, 526], size: 9, from: [-920, 521.5], to: [{ what: "the door", at: [-921.2, 525.5] }] },
  { name: "Police Station", building: "way/490448839", at: [-1240, 236], size: 18, from: [-1246, 223.6], to: [{ what: "the door", at: [-1239.5, 237.3] }] },
  { name: "Pump house", building: "way/780393147", at: [-876, 362], size: 7, from: [-873, 357], to: [{ what: "the door", at: [-875.6, 361.7] }] },
  { name: "Bandshell store", building: "way/633809107", at: [-727, 129], size: 9, from: [-723, 134], to: [{ what: "the door", at: [-726.5, 129.9] }] },
  { name: "Thomas terrace", at: [thomas.m.x, thomas.m.z], size: 13, from: thomas.p(10, 0), to: [0, 90, 180, 270].map((turn) => ({ what: `the statue from ${turn}`, at: gridPointAt(thomas.m, turn, 2), above: 0.3 })) },
  { name: "Memory Garden", at: [memory.m.x, memory.m.z], size: 14, from: [-1044.8, 14.2], to: [{ what: "the lantern pillar", at: memory.p(4.3, -0.4) }, { what: "the round bay", at: memory.p(-1.2, 4.2) }, { what: "the small bay", at: memory.p(1.4, -3.7) }] },
  { name: "Taylor Swift Bench", at: [swift.m.x, swift.m.z], size: 7, from: [-1059.7, 286.8], to: [{ what: "the seat", at: swift.p(0.85, 0) }] },
];
function gridPointAt(m: { x: number; z: number; facing: number }, turn: number, d: number): P { const [x, z] = gridPoint(m.facing + turn, d, 0); return [m.x + x, m.z + z]; }

describe.each(ROUTES)("walking to the $name", ({ building, at, size, from, to }) => {
  const box = area(at[0], at[1], size), grid = new WalkGrid(box, [...(building ? buildingSite(building).meshes : []), ...monuments], groundAt, posts(box));
  it.each([["the avatar", R], ["two abreast", WIDE]] as const)("has room for %s", (_who, radius) => {
    const reached = grid.reach(from, radius);
    expect(reached.size, "stands at the start").toBeGreaterThan(0);
    const missed = to.filter(({ at: p, above }) => { const y = grid.at(reached, p, radius); return y === null || (above !== undefined && y < groundAt(at[0], at[1]) + above - 0.15); }).map((t) => t.what);
    expect(missed).toEqual([]);
  });
});

describe("the walk audit itself", () => {
  const wall = (gap: number): MeshData => { const m = emptyMesh(), s = new Sculpt(m, [0, 0, 0]); for (const e of [-1, 1]) s.box(e * (gap / 2 + 3), 0, 0, 6, 3, 0.2, [1, 1, 1]); return m; };
  const crosses = (m: MeshData): boolean => { const g = new WalkGrid(area(0, 0, 5), [m], () => 0); return g.at(g.reach([0, -3], R), [0, 3]) !== null; };
  it("squeezes through a gap wider than the avatar and no other", () => {
    expect(crosses(wall(1.1))).toBe(true);
    expect(crosses(wall(0.6))).toBe(false);
  });
  it("climbs a step it can take and stops at one it cannot, or a low beam", () => {
    const step = (h: number): MeshData => { const m = emptyMesh(); new Sculpt(m, [0, 0, 0]).box(0, 0, 3, 10, h, 4, [1, 1, 1]); return m; };
    expect(crosses(step(0.3))).toBe(true);
    expect(crosses(step(0.6))).toBe(false);
    const beam = emptyMesh(); new Sculpt(beam, [0, 0, 0]).box(0, 1.4, 0, 10, 0.3, 0.3, [1, 1, 1]);
    expect(crosses(beam)).toBe(false);
  });
});

describe("park architecture", () => {
  it("gives every building a door you can see, or leaves it open to walk into without a prompt", () => {
    for (const id of [...Object.keys(CENTENNIAL_BUILDINGS), "way/130913355"]) {
      const { doors } = buildingSite(id);
      expect(doors.some((d) => d.visual !== false || d.openAir), id).toBe(true);
      expect(doors.filter((d) => d.visual === false && !d.openAir), `${id}: an unseen door still prompts`).toEqual([]);
      for (const d of doors) {
        expect(d.width, id).toBeGreaterThan(2 * R + 0.2);
        expect(d.height, id).toBeGreaterThan(CONFIG.student.height + 0.2);
        const out = groundAt(d.x + d.nx, d.z + d.nz) - d.y;
        expect(out, `${id}: door is buried`).toBeLessThan(0.15);
      }
      // Nobody steps out of a door into a post, a planter or a wall.
      for (const d of doors.filter((q) => !q.openAir)) {
        const box = area(d.x, d.z, 5), grid = new WalkGrid(box, [...buildingSite(id).meshes, ...monuments], groundAt, posts(box));
        const out = (k: number): P => [d.x + d.nx * k, d.z + d.nz * k], reached = grid.reachFrom(out(1), d.y, R);
        for (const k of [0.6, 1.5, 2.2]) expect(grid.at(reached, out(k), 0.13), `${id} ${d.name}: blocked ${k} m outside the door`).not.toBeNull();
      }
    }
  });

  it("never crosses one rail or fence with another", () => {
    const fences = Object.values(CENTENNIAL_BUILDINGS).flatMap(({ massing: m }) => (m?.fences ?? []).map((f) => f.points.map(([u, w]) => gridPoint(m!.grid, u, w))));
    expect(crossings([PATIO_RAIL, ...fences])).toEqual([]);
    expect(crossings([[[0, 0], [2, 2]], [[0, 2], [2, 0]]])).toHaveLength(1); // the check itself sees an X
  });

  it("keeps the patio rail and furniture on the patio with room between the tables", () => {
    for (const [x, z] of [...PATIO_RAIL, ...PATIO_TABLES, ...PATIO_PLANTERS]) expect(inside(x, z, CAFE_PATIO), `${x},${z}`).toBe(true);
    PATIO_TABLES.forEach((a, i) => PATIO_TABLES.slice(i + 1).forEach((b) => expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(2 * 1.15 + 2 * R)));
  });

  it("ends every walk at another walk, a drive, paving or something to see", () => {
    const paths = (JSON.parse(readFileSync("public/world/paths.json", "utf8")) as (PathLike & { id: string })[]);
    const plazas = [...paths.filter((p) => p.area && p.kind !== "lawn").map((p) => p.points), ...PROMENADES.flatMap((p) => [promenadeStrip(p, -1), promenadeStrip(p, 1)])];
    const loose = PARK_PATHS.filter((p) => !p.area).flatMap((p) => {
      const others = buildSegIndex(paths.filter((q) => !q.area && q.id !== p.id).map((q) => ({ points: q.points, half: q.width / 2 })));
      return [p.points[0]!, p.points.at(-1)!].filter(([x, z]) => clearance(others, x, z) > p.width / 2 + 0.3 && !plazas.some((ring) => inside(x, z, ring as P[]))
        && !MONUMENTS.some((m) => Math.hypot(m.x - x, m.z - z) < 8) && !DOORS.some((d) => Math.hypot(d.x - x, d.z - z) < 7)).map(([x, z]) => `${p.id} at ${x},${z}`);
    });
    expect(loose).toEqual([]);
  });
});
const DOORS = [...Object.keys(CENTENNIAL_BUILDINGS), "way/130913355"].flatMap((id) => buildingSite(id).doors);
