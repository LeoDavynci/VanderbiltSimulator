import { readFileSync } from "node:fs";
import { NullEngine, Scene } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { EVENT_PAVILION, MONUMENTS, PARK_PATHS, RETIRED_PATHS, inParkClearing, parkBenches, parkPlaces, parkTrees, promenadePlanters } from "../../shared/centennialPark";
import { buildSegIndex, clearance, type PathLike } from "../../src/props/streetProps";
import { parkPlanting } from "../../src/props/parkPlanting";
import { addCentennialBuilding } from "../../src/world/centennialBuildings";
import { emptyMesh, type MeshData } from "../../src/world/buildingGeometry";
import { monumentParts } from "../../src/world/centennialMonuments";
import { flowerLevels } from "../../src/world/streetProps";
import { Sculpt } from "../../src/world/sculptKit";

const paths = JSON.parse(readFileSync("public/world/paths.json", "utf8")) as (PathLike & { id: string })[];
const buildings = JSON.parse(readFileSync("public/world/buildings.json", "utf8")) as { id: string; name?: string; height: number }[];
const edges = (kinds: string[]) => buildSegIndex(paths.filter((p) => !p.area && kinds.includes(p.kind)).map((p) => ({ points: p.points, half: p.width / 2 })));
const roads = edges(["road"]), walks = edges(["sidewalk", "steps"]);
const sound = (m: MeshData): boolean => [m.positions, m.normals, m.colors].every((a) => a.every(Number.isFinite)) && m.positions.length === m.normals.length && m.indices.every((i) => i < m.positions.length / 3);
const parts = MONUMENTS.map((item) => ({ item, ...monumentParts(item, () => 0) }));

describe("Centennial Park landmarks", () => {
  it("has the landmarks the user asked for, by name", () => {
    const names = parkPlaces().map((p) => p.name);
    for (const name of ["Taylor Swift Bench", "Dolly Parton Bench", "Sunken Garden", "James Robertson Monument", "Tennessee Woman Suffrage Monument", "Gunboat Tennessee Monument", "Children's Memory Garden"]) expect(names).toContain(name);
    expect(new Set(parkPlaces().map((p) => p.id)).size).toBe(parkPlaces().length);
  });

  it("builds sound geometry for every one", () => {
    for (const { item, solid, fine } of parts) {
      expect(sound(solid) && sound(fine), item.name).toBe(true);
      if (item.kind !== "lakeJet") expect(solid.indices.length + fine.indices.length, item.name).toBeGreaterThan(0);
    }
  });

  it("stays inside its triangle budget", () => {
    expect(parts.reduce((n, p) => n + (p.solid.indices.length + p.fine.indices.length) / 3, 0)).toBeLessThan(60_000);
  });

  it("keeps every monument, bench, tree and planter off the drives and walks", () => {
    const hits: string[] = [];
    for (const { item, solid: { positions: p } } of parts) for (let i = 0; i < p.length; i += 3)
      if (p[i + 1]! > 0.15 && (clearance(roads, p[i]!, p[i + 2]!) < 0 || clearance(walks, p[i]!, p[i + 2]!) < 0)) { hits.push(item.name); break; }
    for (const { x, z } of [...parkBenches(), ...parkTrees()]) if (clearance(roads, x, z) < 0.2 || clearance(walks, x, z) < 0.1) hits.push(`${x.toFixed(1)},${z.toFixed(1)}`);
    for (const { ring } of promenadePlanters()) if (ring.some(([x, z]) => clearance(walks, x, z) < -0.2)) hits.push("planter");
    expect(hits).toEqual([]);
  });

  it("clears the surveyed trees off the new sites but not off the rest of the park", () => {
    for (const { x, z } of [EVENT_PAVILION, ...MONUMENTS.filter((m) => m.kind === "swiftBench" || m.kind === "suffrage")]) expect(inParkClearing(x, z)).toBe(true);
    expect(inParkClearing(-866, 29)).toBe(false); // Great Lawn
    expect(inParkClearing(0, 0)).toBe(false); // campus
  });

  it("keeps the flowers cheap enough for a whole garden in view", () => {
    const engine = new NullEngine(), [near] = flowerLevels(new Scene(engine)), blooming = parkPlanting().filter((p) => p.bloom).reduce((n, p) => n + (p.mass ? 2 : 1), 0);
    expect((near!.getTotalIndices() / 3) * blooming).toBeLessThan(750_000);
    engine.dispose();
  });

  it("plants the beds the same way every time", () => {
    expect(parkPlanting()).toEqual(parkPlanting());
    expect(parkPlanting().length).toBeLessThan(2500);
  });
});

describe("Centennial Park buildings and paths", () => {
  it("draws the six hand-modelled buildings", () => {
    for (const kind of ["parthenon", "bandshell", "eventPavilion", "picnicPavilion", "croquetCafe", "gazebo"] as const) {
      const m = emptyMesh();
      addCentennialBuilding(m, 50, { kind, u: 0, w: 0 }, 0, () => 0);
      expect(sound(m) && sound(m.detail!), kind).toBe(true);
    }
  });

  it("drops what is gone and keeps the small buildings small", () => {
    const byId = new Map(buildings.map((b) => [b.id, b]));
    expect(byId.has("way/490448785")).toBe(false); // demolished event shelter
    expect(byId.has("way/628221725")).toBe(false); // the ship monument is not a house
    expect(byId.get(EVENT_PAVILION.id)?.name).toBe(EVENT_PAVILION.name);
    for (const id of ["way/490448840", "way/633809107", "way/633663546", "way/780393147"]) expect(byId.get(id)!.height).toBeLessThan(5);
  });

  it("ships the new paths and none of the retired ones", () => {
    const ids = new Set(paths.map((p) => p.id));
    expect(PARK_PATHS.filter((p) => !ids.has(p.id))).toEqual([]);
    expect([...RETIRED_PATHS].filter((id) => ids.has(id))).toEqual([]);
  });
});

describe("Sculpt", () => {
  it("turns, scales and moves a piece the way addBox does", () => {
    const [x, y, z] = new Sculpt(emptyMesh(), [10, 5, 20], Math.PI / 2, 2).point([0, 1, 3]);
    expect([x, y, z].map((v) => +v.toFixed(6))).toEqual([16, 7, 20]); // +z looks east after a quarter turn
  });

  it("faces every side of a block outward", () => {
    const m = emptyMesh();
    new Sculpt(m, [0, 0, 0]).box(0, 0, 0, 2, 2, 2, [1, 1, 1]);
    for (let i = 0; i < m.positions.length; i += 3) expect(m.positions[i]! * m.normals[i]! + (m.positions[i + 1]! - 1) * m.normals[i + 1]! + m.positions[i + 2]! * m.normals[i + 2]!).toBeCloseTo(1);
    expect(m.indices.length / 3).toBe(12);
  });
});
