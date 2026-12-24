import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Massing } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { INTERIOR_PLANS } from "../../shared/interiors";
import { CONFIG } from "../../src/core/config";
import { tableSeat, type FurnitureSeat } from "../../src/props/furnitureSeats";
import { laptopSpot, onLid, screenView, type LaptopSpot } from "../../src/props/laptops";
import { taken } from "../../src/props/roomPeopleMath";
import { buildAlumniInterior } from "../../src/world/alumniInterior";
import type { BuildingEntrance } from "../../src/world/buildingEntrances";
import type { MeshData } from "../../src/world/buildingGeometry";
import { buildEbiInterior } from "../../src/world/ebiInterior";
import type { InteriorBuild } from "../../src/world/interiorParts";
import { buildKissamInterior } from "../../src/world/kissamInterior";
import { massingSeats } from "../../src/world/outdoorSeats";
import { buildPlanInterior } from "../../src/world/planInterior";
import { buildRothschildInterior } from "../../src/world/rothschildInterior";
import { buildResidence } from "../../src/world/warrenInterior";

const L = CONFIG.laptop;
const seat = (over: Partial<FurnitureSeat> = {}): FurnitureSeat => ({ x: 3, y: 1, z: -2, yaw: 0.7, height: 0.47, kind: "chair", ...over });
/** x to the right and z ahead in the laptop's frame, as a place in the world. */
const world = (s: LaptopSpot, x: number, z: number): [number, number] => [s.x + x * Math.cos(s.yaw) + z * Math.sin(s.yaw), s.z - x * Math.sin(s.yaw) + z * Math.cos(s.yaw)];

/** Finds every height at which the meshes cross a vertical line. Triangles are filed by square meter: a building has a million of them. */
function plumbLine(meshes: readonly MeshData[]): (x: number, z: number) => number[] {
  const cells = new Map<string, number[][]>();
  for (const { positions: p, indices } of meshes) for (let i = 0; i < indices.length; i += 3) {
    const t = [0, 1, 2].flatMap((k) => { const at = indices[i + k]! * 3; return [p[at]!, p[at + 1]!, p[at + 2]!]; });
    const [x0, x1] = [Math.min(t[0]!, t[3]!, t[6]!), Math.max(t[0]!, t[3]!, t[6]!)], [z0, z1] = [Math.min(t[2]!, t[5]!, t[8]!), Math.max(t[2]!, t[5]!, t[8]!)];
    if (x1 - x0 > 8 || z1 - z0 > 8) continue; // floors and walls, no table is that big
    for (let x = Math.floor(x0); x <= x1; x++) for (let z = Math.floor(z0); z <= z1; z++) {
      const key = `${x},${z}`, cell = cells.get(key);
      if (cell) cell.push(t); else cells.set(key, [t]);
    }
  }
  return (x, z) => (cells.get(`${Math.floor(x)},${Math.floor(z)}`) ?? []).flatMap(([ax, ay, az, bx, by, bz, cx, cy, cz]) => {
    const ux = bx! - ax!, uz = bz! - az!, vx = cx! - ax!, vz = cz! - az!, det = ux * vz - vx * uz;
    if (Math.abs(det) < 1e-9) return [];
    const u = ((x - ax!) * vz - vx * (z - az!)) / det, v = (ux * (z - az!) - (x - ax!) * uz) / det;
    return u >= 0 && v >= 0 && u + v <= 1 ? [ay! + u * (by! - ay!) + v * (cy! - ay!)] : [];
  });
}

describe("laptops", () => {
  it("puts one on a steady share of the seats at tables, and keeps those free of students", () => {
    const seats = Array.from({ length: 2000 }, (_, i) => tableSeat(seat({ x: i * 0.79, z: i * 0.31 }), 0.5, 0.76));
    const with_ = seats.filter((s) => s.laptop);
    expect(with_.length / seats.length).toBeCloseTo(L.share, 1);
    expect(with_.some(taken)).toBe(false);
    expect(tableSeat(seat({ x: 0.79 }), 0.5, 0.76)).toEqual(tableSeat(seat({ x: 0.79 }), 0.5, 0.76));
    expect(laptopSpot(seat())).toBeNull();
  });

  it("stands ahead of the seat, and the zoom ends square on the screen from the sitter's side", () => {
    const at = tableSeat(seat(), 0.5, 0.76, 1), spot = laptopSpot(at)!;
    expect(Math.hypot(spot.x - at.x, spot.z - at.z)).toBeCloseTo(0.5);
    expect((spot.x - at.x) * Math.sin(at.yaw) + (spot.z - at.z) * Math.cos(at.yaw)).toBeCloseTo(0.5);
    expect(spot.y).toBeCloseTo(1.76);
    for (const aspect of [16 / 9, 4 / 3, 9 / 16]) {
      const { eye, target } = screenView(spot, aspect), dist = Math.hypot(eye.x - target.x, eye.y - target.y, eye.z - target.z);
      const half = Math.tan((L.fovDeg * Math.PI) / 360) * dist;
      expect(L.screen[1] / 2 / half).toBeLessThanOrEqual(L.fillH + 1e-9);
      expect(L.screen[0] / 2 / (half * aspect)).toBeLessThanOrEqual(L.fillW + 1e-9);
      expect((eye.x - target.x) * Math.sin(at.yaw) + (eye.z - target.z) * Math.cos(at.yaw)).toBeLessThan(0); // back toward the seat
      expect(eye.y).toBeGreaterThan(target.y);
    }
  });

  const door: BuildingEntrance = { building: "", x: 0, y: 0, z: 0, nx: 0, nz: 1, width: 1, height: 2 };
  const rooms: [string, () => InteriorBuild, number][] = [
    ["Alumni", buildAlumniInterior, 5], ["Kissam", () => buildKissamInterior(), 15], ["Rothschild", () => buildRothschildInterior(door), 10],
    ["EBI", () => buildEbiInterior(), 5], ["Warren", () => buildResidence(CONFIG.residence.warren), 20], ["Moore", () => buildResidence(CONFIG.residence.moore), 20],
    ["Featheringill", () => buildPlanInterior(INTERIOR_PLANS.find((p) => p.slug === "featheringill-hall")!), 5],
  ];
  it.each(rooms)("rest on a clear tabletop in %s", (name, build, least) => {
    const built = build(), parts = [built, ...(built.storeys ?? [])];
    const heightsAt = plumbLine(parts.flatMap((p) => [p.solid, p.detail])); // some rooms hand over the seats of every floor together
    let count = 0;
    for (const part of parts) for (const s of part.seats ?? []) {
      const spot = laptopSpot(s);
      if (!spot) continue;
      count++;
      const lidBack = onLid(L.lid[1], -L.lid[2]).z;
      for (const [x, z] of [[-0.165, -0.11], [0.165, -0.11], [-0.165, 0.11], [0.165, 0.11], [0, 0]] as const) {
        const top = heightsAt(...world(spot, x, z)).filter((h) => h > spot.y - 0.2 && h < spot.y + 0.25);
        expect(Math.max(...top), `${name} ${JSON.stringify(s)} at ${x},${z}`).toBeGreaterThan(spot.y - 0.012);
        expect(Math.max(...top), `${name} ${JSON.stringify(s)} at ${x},${z}`).toBeLessThan(spot.y + 0.004);
      }
      for (const x of [-0.16, 0, 0.16]) { // nothing stands where the lid leans back
        const top = heightsAt(...world(spot, x, lidBack)).filter((h) => h > spot.y + 0.02 && h < spot.y + 0.22);
        expect(top, `${name} lid of ${JSON.stringify(s)}`).toEqual([]);
      }
    }
    expect(count).toBeGreaterThanOrEqual(least);
  });

  it("stand on patios all over campus", () => {
    const specs = JSON.parse(readFileSync("public/world/building-specs.json", "utf8")) as { id: string; massing?: Massing }[];
    const by = specs.flatMap((b) => { const n = b.massing ? massingSeats(b.massing, 0, () => 0).filter((s) => s.laptop).length : 0; return n ? [b.id] : []; });
    expect(by.length).toBeGreaterThan(10);
  });

  it("stay inside the rim of the round patio tables", () => {
    const tables = Array.from({ length: 60 }, (_, i) => ({ u: i * 4, w: i, y: 0, tone: "iron" as const, ...(i % 2 ? { cafe: true as const } : {}) }));
    const spots = massingSeats({ grid: 0, volumes: [], patioTables: tables }, 10, () => 10).flatMap((s) => laptopSpot(s) ?? []);
    expect(spots.length).toBeGreaterThan(10);
    for (const s of spots) {
      const away = (t: (typeof tables)[number]): number => { const [x, z] = gridPoint(0, t.u, t.w); return Math.hypot(s.x - x, s.z - z); };
      const table = tables.reduce((a, b) => (away(b) < away(a) ? b : a)), [tx, tz] = gridPoint(0, table.u, table.w);
      const r = "cafe" in table ? CONFIG.massing.cafe.radius : CONFIG.massing.patioTable.radius;
      for (const x of [-0.17, 0.17]) for (const z of [-0.115, 0.115]) {
        const [px, pz] = world(s, x, z);
        expect(Math.hypot(px - tx, pz - tz)).toBeLessThan(r + 0.01);
      }
    }
  });
});
