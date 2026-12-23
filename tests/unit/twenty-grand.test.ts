// The block round 21st and Grand as a student and as an architect: every shop can be walked into from the sidewalk with the avatar's real
// size, rails do not cross, nobody steps out of a door into a car, stalls stay on the asphalt and leave room to drive, and names are current.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { inside } from "../../shared/centennialPark";
import { gridPoint } from "../../shared/grid";
import { CORNER_GRID, CORNER_PATHS, CORNER_RETIRED_PATHS, LOTS, STALL, cornerPlaces, cornerTrees, inCornerClearing, parkedCars } from "../../shared/midtownCorner";
import { MIDTOWN_STRIP } from "../../shared/offcampus/midtown-strip";
import { TWENTY_GRAND } from "../../shared/offcampus/twenty-grand";
import { CONFIG } from "../../src/core/config";
import { WalkGrid, crossings, type Area, type Post } from "../../tools/validate/walkAudit";
import { buildingSite, groundAt, near } from "../support/parkScene";

type P = [number, number];
const R = CONFIG.student.radius, K = CONFIG.midtown.parked, IDS = [...Object.keys(TWENTY_GRAND), ...Object.keys(MIDTOWN_STRIP)], TOWERS = ["way/558056308", "way/558056309"];
const area = (x: number, z: number, r: number): Area => ({ x0: x - r, x1: x + r, z0: z - r, z1: z + r });
const cars = parkedCars(K.share, K.variants.length);
const bumpers: Post[] = cars.flatMap(({ x, z, yaw }) => [-1, 1].map((e) => ({ x: x + Math.sin(yaw) * K.colliderAt * e, z: z + Math.cos(yaw) * K.colliderAt * e, r: K.colliderR, y0: groundAt(x, z), h: K.height })));
const on = (grid: number) => (u: number, w: number): P => gridPoint(grid, u, w);
const sq = on(7.4), tg = on(6.9), ur = on(6.4), co = on(6.6);

interface Route { name: string; buildings: string[]; at: P; size: number; from: P; to: { what: string; at: P; above?: number }[] }
const ROUTES: Route[] = [
  { name: "Vanderbilt Square", buildings: ["way/558056296", "way/558056295"], at: sq(-66, 354), size: 19, from: sq(-58, 344), to: [
    { what: "Chipotle", at: sq(-53.45, 361.3) }, { what: "the south shop", at: sq(-63.4, 361.3) }, { what: "Subway", at: sq(-68, 345.4) }, { what: "Dunkin'", at: sq(-75.3, 345.4) }, { what: "the head of the stair", at: sq(-77.6, 361.4), above: 3.6 }] },
  { name: "308 21st", buildings: ["way/558056307"], at: co(-33, 345), size: 23, from: co(-40.4, 326.8), to: [{ what: "the 21st door", at: co(-28.2, 327.2) }, { what: "the Grand door", at: co(-39.7, 342.5) }, { what: "the back door", at: co(-35.7, 358.5) }] },
  { name: "Twenty & Grand", buildings: ["way/592153803"], at: tg(-7, 412), size: 15, from: tg(-7.5, 422.3), to: [{ what: "the porch", at: tg(-7.5, 402.2) }, { what: "the south lot", at: tg(-14, 405.6) }, { what: "the north lot", at: tg(0, 405.6) }] },
  { name: "The Upper Room", buildings: ["way/766475989"], at: ur(-24, 500), size: 34, from: ur(-43.2, 528.6), to: [{ what: "the chapel door", at: ur(-33.2, 528) }, { what: "the court door", at: ur(-9.7, 482.1) }, { what: "the west door", at: ur(-24.8, 468.2) }] },
  { name: "Helen's", buildings: ["way/558056299"], at: co(-186, 372), size: 14, from: co(-197, 374.3), to: [{ what: "the door", at: co(-192, 374.3) }] },
];
describe.each(ROUTES)("walking to $name", ({ buildings, at, size, from, to }) => {
  const box = area(at[0], at[1], size), grid = new WalkGrid(box, buildings.flatMap((id) => buildingSite(id).meshes), groundAt, bumpers.filter((p) => p.x > box.x0 && p.x < box.x1 && p.z > box.z0 && p.z < box.z1));
  it.each([["the avatar", R], ["two abreast", 0.55]] as const)("has room for %s", (_who, radius) => {
    const reached = grid.reach(from, radius);
    expect(reached.size, "stands at the start").toBeGreaterThan(0);
    expect(to.filter(({ at: p, above }) => { const y = grid.at(reached, p, radius); return y === null || (above !== undefined && y < groundAt(...p) + above - 0.6); }).map((t) => t.what)).toEqual([]);
  });
});

describe("the upstairs shops", () => {
  it.each([["the avatar", R], ["two abreast", 0.55]] as const)("have room for %s from the stair to both doors", (_who, radius) => {
    const grid = new WalkGrid(area(...sq(-65, 361), 18), buildingSite("way/558056296").meshes, groundAt), base = buildingSite("way/558056296").doors.find((d) => d.name === "PayMore Electronics")!.y;
    const reached = grid.reachFrom(sq(-77.6, 361.4), base + 0.1, radius, 0.05); // no way down, so the walk stays upstairs
    for (const p of [sq(-53.45, 361.3), sq(-59.35, 361.3)]) expect(grid.at(reached, p, radius)).toBeCloseTo(base, 0);
  });
});

describe("the buildings", () => {
  it("each have a door you can see, above the ground and clear in front", () => {
    for (const id of [...IDS, ...TOWERS]) {
      const { doors, meshes } = buildingSite(id);
      expect(doors.filter((d) => d.visual !== false).length, id).toBeGreaterThan(0);
      for (const d of doors) {
        const name = `${id} ${d.name}`, out = (k: number): P => [d.x + d.nx * k, d.z + d.nz * k];
        const reach = CONFIG.entrances.siting.approach;
        expect(near(...out(reach), d.y + d.height / 2, d.building), `${name}: another building in front`).toBe(false);
        expect(d.width, name).toBeGreaterThan(2 * R + 0.2);
        expect(groundAt(...out(1)) - d.y, `${name}: buried`).toBeLessThan(0.2);
        const box = area(d.x, d.z, 5), grid = new WalkGrid(box, meshes, groundAt, bumpers), reached = grid.reachFrom(out(1), d.y, R);
        for (const k of [0.6, 1.4]) expect(grid.at(reached, out(k), 0.13), `${name}: blocked ${k} m outside`).not.toBeNull();
      }
    }
  });

  it("keep doors clear of the windows beside them and signs in front of their boards", () => {
    const frame = CONFIG.entrances.storefront;
    for (const id of IDS) {
      const m = (TWENTY_GRAND[id] ?? MIDTOWN_STRIP[id])!.massing!;
      for (const d of m.doors ?? []) for (const w of m.featureWindows ?? []) {
        if ((d.axis ?? "u") !== (w.axis ?? "u") || !!d.flip !== !!w.flip) continue;
        const across = d.axis === "w" ? Math.abs(d.w - w.w) : Math.abs(d.u - w.u), apart = d.axis === "w" ? Math.abs(d.u - w.u) : Math.abs(d.w - w.w);
        if (across > 0.3 || w.y > d.y + d.height + 0.2 || w.y + w.height < d.y) continue;
        const drawn = d.width + 2 * frame.frame + (d.storefront === true ? 2 * frame.sidelight : 0);
        expect(apart, `${id} ${d.name}: window over the door`).toBeGreaterThan((drawn + w.width) / 2 - 0.02);
      }
      // A sign inside a slab, or behind one, cannot be read.
      for (const s of m.signs ?? []) for (const b of m.slabs ?? []) {
        if (b.onGround || b.turn || !["w", "u"].includes(s.axis ?? "u")) continue;
        const [at, along, face, side] = s.axis === "w" ? [s.w, s.u, b.w, b.u] : [s.u, s.w, b.u, b.w], y = s.y0 + s.height / 2, out = s.flip ? face[0] < at - 0.001 && face[1] > at - 0.6 : face[1] > at + 0.001 && face[0] < at + 0.6;
        expect(out && along > side[0] && along < side[1] && y > (b.y0 ?? 0) && y < (b.y0 ?? 0) + b.h, `${id} sign ${s.text} is behind a board`).toBe(false);
      }
    }
  });

  it("never cross one rail or fence with another", () => {
    const fences = [...Object.values(TWENTY_GRAND), ...Object.values(MIDTOWN_STRIP)].flatMap(({ massing: m }) => (m?.fences ?? []).map((f) => ({ y: typeof f.y === "number" ? f.y : 0, line: f.points.map(([u, w]) => gridPoint(m!.grid, u, w)) })));
    for (const y of new Set(fences.map((f) => f.y))) expect(crossings(fences.filter((f) => f.y === y).map((f) => f.line))).toEqual([]);
  });

  it("name the shops that are there now", () => {
    const signs = [...Object.values(TWENTY_GRAND), ...Object.values(MIDTOWN_STRIP)].flatMap(({ massing }) => (massing?.signs ?? []).map((s) => s.text.replace("\n", " ")));
    for (const text of ["CHIPOTLE", "SARABHA'S CREAMERY", "PayMore", "SUBWAY", "DUNKIN'", "STARBUCKS COFFEE", "PANERA BREAD", "SAN ANTONIO TACO CO.", "BEN & JERRY'S", "AVAILABLE", "THE UPPER ROOM"]) expect(signs, text).toContain(text);
    expect(new Set(cornerPlaces().map((p) => p.id)).size).toBe(cornerPlaces().length);
  });
});

describe("the parking lots", () => {
  const buildings = JSON.parse(readFileSync("public/world/buildings.json", "utf8")) as { id: string; footprint: P[] }[];
  const toLot = (x: number, z: number): P => { const t = (CORNER_GRID * Math.PI) / 180, s = Math.sin(t), c = Math.cos(t); return [x * s + z * c, x * c - z * s]; };
  it("keep every stall on the asphalt and leave a lane to drive", () => {
    for (const lot of LOTS) for (const row of lot.rows) {
      const along = row.nose[1] === "u", end = row.from + row.count * STALL.pitch, corners = [row.from + 0.1, end - 0.1].flatMap((s) => row.deep.map((d): P => along ? [d, s] : [s, d]));
      for (const [u, w] of corners) expect(inside(u, w, lot.ring), `${lot.id} ${row.nose} ${u},${w}`).toBe(true);
      const back = row.nose[0] === "+" ? row.deep[0] : row.deep[1], out = row.nose[0] === "+" ? -1 : 1; // the lane behind the parked car
      for (let s = row.from + STALL.pitch / 2; s < end; s += STALL.pitch) for (const d of [1, 3]) { const p: P = along ? [back + out * d, s] : [s, back + out * d]; expect(inside(...p, lot.ring), `${lot.id}: no lane at ${p}`).toBe(true); }
    }
  });
  it("park no car in a wall, in another car or across a driveway", () => {
    expect(cars.length).toBeGreaterThan(80);
    cars.forEach((c, i) => {
      for (const q of cars.slice(i + 1)) expect(Math.hypot(c.x - q.x, c.z - q.z)).toBeGreaterThan(2.4);
      for (const e of [-2.2, 0, 2.2]) for (const b of buildings) expect(inside(c.x + Math.sin(c.yaw) * e, c.z + Math.cos(c.yaw) * e, b.footprint), `${c.lot} car in ${b.id}`).toBe(false);
    });
  });
  it("has driveways that reach the asphalt, and no tree standing on it", () => {
    for (const p of CORNER_PATHS) { const [x, z] = p.points[1]!; expect(LOTS.some((l) => inside(...toLot(x, z), l.ring)), p.id).toBe(true); }
    for (const t of cornerTrees()) expect(cars.every((c) => Math.hypot(c.x - t.x, c.z - t.z) > 1.8)).toBe(true);
    expect(inCornerClearing(...gridPoint(CORNER_GRID, -60, 340))).toBe(true);
    const ids = new Set((JSON.parse(readFileSync("public/world/paths.json", "utf8")) as { id: string }[]).map((p) => p.id));
    expect([...CORNER_RETIRED_PATHS].filter((id) => ids.has(id))).toEqual([]);
  });
});
