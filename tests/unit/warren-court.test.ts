import { NullEngine, Scene } from "@babylonjs/core";
import { courtDoors } from "../../src/systems/courtDoors";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { addCourtWall } from "../../src/world/warrenFacade";
import { CONFIG } from "../../src/core/config";
import { gridPoint, toGrid } from "../../shared/grid";
import {
  COURT_LINK,
  COURT_BENCHES,
  COURT_WALKS,
  inWarrenCourt,
  COURT_TABLES,
  ELLISTON_ENTRY,
  DELBRUCK_ENTRY,
  RICE_ENTRY,
  SMITH_LINK,
  EAST_HALL_ENTRY,
  linkCenter,
  linkGrade,
} from "../../shared/warrenCourtFit";
import { KISSAM, MOORE, WARREN, WARREN_ARCH_DOOR } from "../../shared/warrenMooreFit";
import { planBuildingEntrances, walkingDoor } from "../../src/world/buildingEntrances";
import { emptyMesh } from "../../src/world/buildingGeometry";
import { buildingWalkSurfaces } from "../../src/world/buildingWalkSurfaces";
import type { BuildingJson, SpecJson } from "../../src/world/buildings";
import { massingSeats } from "../../src/world/outdoorSeats";
import { plantedBenches, plantedTrees } from "../../src/props/treeClearings";
import { nearestOnPolyline } from "../../src/world/pathsStyle";
import { fittedTerracePaths, type PathJson } from "../../src/world/paths";
import { pointInRing } from "../../src/world/buildingParts";
import { addWarrenGarden } from "../../src/world/warrenGarden";
import { addWarrenCourt } from "../../src/world/warrenCourt";
import { buildingBase } from "../../src/world/buildingBase";
import { gameTerrain } from "../../tools/gameTerrain";
import { restOnPaving } from "../../tools/build/restOnPaving";

const id = "way/782304968";
const specs = JSON.parse(readFileSync("public/world/building-specs.json", "utf8")) as SpecJson[];
const byId = new Map(specs.map((s) => [s.id, s]));
const buildings = JSON.parse(readFileSync("public/world/buildings.json", "utf8")) as BuildingJson[];
const ground = () => 0;
const top = buildingWalkSurfaces(
  buildings.filter((b) => b.id === id),
  byId,
  ground,
);
const position = (u: number, w: number) => gridPoint(WARREN.grid, u, w);

describe("Warren courtyard", () => {
  it("keeps running bond at a fixed scale around a corner and on the street facade", () => {
    const wall = emptyMesh(),
      roof = emptyMesh();
    const side = (u: number, w: number, endU: number, endW: number, du: number, dw: number) => {
      const [nx, nz] = position(du, dw);
      return addCourtWall(wall, roof, WARREN.grid, -10, "warren", position(u, w), position(endU, endW), [nx, 0, nz], -9, 16.1);
    };
    expect(side(180.2, -46.5, 190.8, -46.5, 0, -1)).toBe(true);
    const { width, height } = CONFIG.warrenCourtyard.brick;
    expect(wall.uvs[2]! - wall.uvs[0]!).toBeCloseTo(10.6 / width);
    expect(wall.uvs[5]! - wall.uvs[1]!).toBeCloseTo(25.1 / height);
    const offset = wall.uvs.length;
    expect(side(180.2, -46.5, 180.2, -40.8, -1, 0)).toBe(true);
    expect(wall.uvs[offset + 1]).toBeCloseTo(wall.uvs[1]!);
    expect(wall.uvs[offset + 2]! - wall.uvs[offset]!).toBeCloseTo(5.7 / width);
    // Three rows of two central and two flanking sashes, each with a reflecting sheet per half.
    expect(roof.glass!.indices).toHaveLength(3 * 4 * 2 * 6);
    const street = wall.uvs.length;
    expect(typeof side(139.7, -31.7, 222.4, -31.7, 0, 1)).toBe("function");
    expect(wall.uvs[street + 2]! - wall.uvs[street]!).toBeCloseTo(82.7 / width);
    expect(wall.uvs[street + 1]).toBeCloseTo(wall.uvs[1]!);
    expect(roof.detail!.positions.every(Number.isFinite)).toBe(true);
  });

  it("offers the two different entrances across the sloped Warren arch", () => {
    const lobby = "way/1050096510";
    const doors = [
      ...planBuildingEntrances({ id, massing: WARREN }, -12.11, [], ground),
      ...planBuildingEntrances({ id: lobby, massing: KISSAM }, -8.74, [], ground),
    ];
    const pair = doors.filter((d) => Math.abs(toGrid(WARREN.grid, d.x, d.z)[0] - WARREN_ARCH_DOOR.u) < 0.01);
    expect(pair).toHaveLength(2);
    const [a, b] = pair;
    expect(a!.nx * b!.nx + a!.nz * b!.nz).toBeCloseTo(-1);
    expect(a!.y).toBeCloseTo(b!.y);
    for (const d of pair) {
      const x = d.x + 1.1 * d.nx,
        z = d.z + 1.1 * d.nz;
      const y = top(x, z) - 12.11;
      expect(y).toBeCloseTo(d.y);
      expect(walkingDoor(doors, { x, y, z })).toBe(d);
      expect(d.building).toBe(toGrid(WARREN.grid, x, z)[1] > -49.35 ? id : lobby);
    }
  });

  it("glazes the peaked hall to the ridge but keeps the patio opening free", () => {
    const mesh = emptyMesh(),
      d = EAST_HALL_ENTRY;
    addWarrenCourt(mesh, KISSAM.grid, 0, "kissam");
    for (const layer of [mesh.glass!, mesh.windows!]) {
      const ys = layer.positions.filter((_, i) => i % 3 === 1);
      expect(Math.max(...ys)).toBeCloseTo(17.27);
      for (let i = 0; i < layer.indices.length; i += 3) {
        const pts = layer.indices.slice(i, i + 3).map((index) => {
          const [u, w] = toGrid(KISSAM.grid, layer.positions[index * 3]!, layer.positions[index * 3 + 2]!);
          return { u, w, y: layer.positions[index * 3 + 1]! };
        });
        if (pts.every((p) => p.u < d.u || p.y >= d.y + d.height)) continue;
        expect(pts.every((p) => p.w < d.w - d.width / 2) || pts.every((p) => p.w > d.w + d.width / 2)).toBe(true);
      }
    }
  });

  it("ships the fitted site data used by the mesh and entrance builders", () => {
    expect(byId.get(id)?.massing).toEqual(WARREN);
    expect(byId.get("way/1050096509")?.massing).toEqual(MOORE);
    const terrain = gameTerrain(), heightAt = (x: number, z: number): number => terrain.heightAt(x, z) || 0;
    const { baseY } = buildingBase(buildings.find((b) => b.id === "way/1050096510")!.footprint, heightAt);
    expect(byId.get("way/1050096510")?.massing).toEqual(restOnPaving(KISSAM, baseY, heightAt));
  });

  it("places both Elliston approaches on a walkable surface within the correct door prompt", () => {
    const doors = planBuildingEntrances({ id, massing: WARREN }, 0, [], ground);
    for (const w of [ELLISTON_ENTRY.w, -89.62]) {
      const [x, z] = position(ELLISTON_ENTRY.u - 0.85, w);
      const y = top(x, z);
      const door = walkingDoor(doors, { x, y, z });
      expect(door?.building).toBe(id);
      expect(Math.abs(y - door!.y)).toBeLessThan(0.1);
      expect([door!.x, door!.z]).toEqual(position(ELLISTON_ENTRY.u, w));
    }
  });

  it("reaches the courtyard and covered-walk entrances at the height of their landings", () => {
    for (const [building, massing, entries, base] of [
      [id, WARREN, [DELBRUCK_ENTRY, ELLISTON_ENTRY], -12.11],
      ["way/1050096509", MOORE, [RICE_ENTRY, SMITH_LINK], -10.13],
      ["way/1050096510", KISSAM, [EAST_HALL_ENTRY], -8.74],
    ] as const) {
      const doors = planBuildingEntrances({ id: building, massing }, base, [], ground);
      for (const entry of entries) {
        const sign = entry.flip ? -1 : 1;
        const [x, z] = position(entry.u + (entry.axis === "w" ? 0 : sign), entry.w + (entry.axis === "w" ? sign : 0));
        const walk = buildingWalkSurfaces(
          buildings.filter((b) => b.id === building),
          byId,
          ground,
        );
        const y = entry === SMITH_LINK ? top(x, z) - 12.11 : walk(x, z) + base;
        const target = walkingDoor(doors, { x, y, z });
        expect(target?.building).toBe(building);
        expect([target!.x, target!.z]).toEqual(position(entry.u, entry.w));
        expect(Math.abs(y - target!.y)).toBeLessThan(0.08);
      }
    }
  });
  it("opens just the approached glass-walk doors from both sides, then closes them", () => {
    const engine = new NullEngine(),
      scene = new Scene(engine);
    try {
      const gallery = courtDoors(scene, ELLISTON_ENTRY.y);
      const leaves = scene.meshes.filter((m) => m.name === "courtGlazedDoor");
      expect(leaves).toHaveLength(4);
      const closed = leaves.map((m) => m.rotation.y);
      for (const [i, bay] of COURT_LINK.portals.entries()) {
        for (const side of [-1, 1]) {
          const u = linkCenter(bay);
          const [x, z] = position(u, COURT_LINK.w[1] + side * 1.8);
          gallery.update({ x, y: linkGrade(u), z }, 1);
          for (const [j, leaf] of leaves.entries()) {
            expect(Math.abs(leaf.rotation.y - closed[j]!)).toBeCloseTo(Math.floor(j / 2) === i ? Math.PI / 2 : 0, 5);
          }
          gallery.update({ x, y: 800, z }, 1);
          expect(leaves.map((m) => m.rotation.y)).toEqual(closed);
        }
      }
      gallery.dispose();
      expect(scene.meshes).toHaveLength(0);
    } finally {
      scene.dispose();
      engine.dispose();
    }
  });

  it("keeps the gallery floor continuous between the two glass portals", () => {
    const mesh = emptyMesh();
    addWarrenCourt(mesh, WARREN.grid, 0, "warren");
    const panes = mesh.glass!;
    const [ux, uz] = position(1, 0);
    const [wx, wz] = position(0, 1);
    const [lo, hi] = COURT_LINK.u;
    for (let u = lo; u <= hi; u += 0.2) expect(top(...position(u, -89.5))).toBeCloseTo(linkGrade(u), 5);
    for (const u of [178.56, 186.93]) {
      // A transom is fine, a floor-height pane across the entrance is not.
      for (let i = 0; i < panes.indices.length; i += 3) {
        const points = panes.indices.slice(i, i + 3).map((n) => {
          const x = panes.positions[3 * n]!,
            z = panes.positions[3 * n + 2]!;
          return { u: x * ux + z * uz, w: x * wx + z * wz, y: panes.positions[3 * n + 1]! };
        });
        if (!points.every((p) => Math.abs(p.w - COURT_LINK.w[1]) < 0.01)) continue;
        if (points.every((p) => p.u < u - 0.5) || points.every((p) => p.u > u + 0.5)) continue;
        expect(Math.min(...points.map((p) => p.y)) - linkGrade(u)).toBeGreaterThan(2);
      }
    }
  });

  it("follows both glass doors and connects the two bench pairs to the walks", () => {
    const mapped = JSON.parse(readFileSync("public/world/paths.json", "utf8")) as PathJson[];
    const paths = mapped.flatMap(fittedTerracePaths);
    const walks = paths.filter((p) => p.id in COURT_WALKS);
    const pads = paths.filter((p) => p.id.startsWith("court/pad"));
    expect(walks.length).toBe(Object.keys(COURT_WALKS).length);
    for (const bay of COURT_LINK.portals) {
      const door = position(linkCenter(bay), COURT_LINK.w[1]);
      expect(walks.some((p) => nearestOnPolyline(door, p.points).dist < 0.03)).toBe(true);
    }
    const benches = plantedBenches().filter((b) => b.court);
    expect(benches).toHaveLength(4);
    expect(pads).toHaveLength(COURT_BENCHES.length);
    const clearance = (x: number, z: number) => Math.min(...walks.map((w) => nearestOnPolyline([x, z], w.points).dist - w.width / 2));
    for (const b of benches) {
      expect(pads.some((p) => pointInRing(b.x, b.z, p.points))).toBe(true);
      expect(clearance(b.x, b.z)).toBeGreaterThan(0.48);
      expect(clearance(b.x + Math.sin(b.yaw), b.z + Math.cos(b.yaw))).toBeLessThan(0);
    }
    for (const t of plantedTrees().filter((t) => inWarrenCourt(t.x, t.z))) expect(clearance(t.x, t.z)).toBeGreaterThan(0.55);
  });

  it("drapes the planted beds over the slope and leaves the central lawn clear", () => {
    const mesh = emptyMesh();
    const slope = (x: number, z: number) => 0.06 * x - 0.035 * z;
    addWarrenGarden(mesh, WARREN.grid, slope);
    expect(mesh.indices.length).toBeGreaterThan(0);
    expect(mesh.indices.length / 3).toBeLessThan(40000);
    expect(mesh.colors.length).toBe((mesh.positions.length / 3) * 4);
    expect(mesh.positions.every(Number.isFinite)).toBe(true);
    const [cx, cz] = position(193, -63);
    let low = Infinity,
      lawn = Infinity;
    for (let i = 0; i < mesh.positions.length; i += 3) {
      const x = mesh.positions[i]!,
        y = mesh.positions[i + 1]!,
        z = mesh.positions[i + 2]!;
      low = Math.min(low, y - slope(x, z));
      lawn = Math.min(lawn, Math.hypot(x - cx, z - cz));
    }
    expect(low).toBeGreaterThan(-0.18);
    expect(lawn).toBeGreaterThan(2.5);
  });

  it("keeps every café chair on the terrace that serves it", () => {
    const seats = massingSeats(WARREN, 0, ground);
    expect(seats.length).toBeGreaterThan(4 * COURT_TABLES.length);
    for (const chair of seats.slice(0, 4 * COURT_TABLES.length)) expect(top(chair.x, chair.z)).toBeCloseTo(chair.y, 4);
  });
});
