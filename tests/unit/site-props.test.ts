import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { inPlayZone } from "../../shared/playZone";
import { groundUse } from "../../src/props/placement";
import { bedPlants, inArea, type GroundArea } from "../../src/world/groundCover";
import { fittedTerracePaths, type PathJson } from "../../src/world/paths";
import { along, rackHoops } from "../../src/world/siteProps";
import type { SiteProps } from "../../src/world/sitePropsData";
import { thin } from "../../tools/build/thin";

const read = <T>(file: string): T => JSON.parse(readFileSync(`public/world/${file}`, "utf8")) as T;

describe("street furniture", () => {
  const { props, fences } = read<SiteProps>("props.json");
  it("stands nothing in a building, road or water", () => {
    const use = groundUse({ buildings: read("buildings.json"), fits: read("building-specs.json"), ways: read<PathJson[]>("paths.json").flatMap(fittedTerracePaths) });
    expect(props.filter((p) => ["building", "road", "water", "wall"].includes(use(p.x, p.z) ?? "")).map((p) => `${p.kind} ${p.x}, ${p.z}`)).toEqual([]);
  });
  it("has the real racks and stays in the play zone", () => {
    expect(props.filter((p) => p.kind === "rack").length).toBeGreaterThan(110);
    expect(props.filter((p) => !inPlayZone(p.x, p.z))).toEqual([]);
    expect(fences.every((f) => f.points.length > 1)).toBe(true);
  });
  it("sets hoops in a row round the middle of the rack", () => {
    const row = rackHoops({ kind: "rack", x: 10, z: 5, yaw: Math.PI / 2, n: 3 });
    expect(row.map((p) => +p.x.toFixed(3))).toEqual([10, 10, 10]);
    expect(row[0]!.z - row[1]!.z).toBeCloseTo(row[1]!.z - row[2]!.z);
    expect(row[1]!.z).toBeCloseTo(5);
  });
  it("walks a fence from end to end", () => {
    const p = along([[0, 0], [4, 0], [4, 3]], 1);
    expect(p.length).toBe(8);
    expect([p[0]!.x, p.at(-1)!.x, p.at(-1)!.z]).toEqual([0, 4, 3]);
  });
});

describe("planted beds", () => {
  it("spaces shrubs of open beds on their own", () => {
    const rings = [[[0, 0], [20, 0], [20, 20], [0, 20]]] as GroundArea["rings"], bed: GroundArea = { kind: "mulch", rings, planted: true, open: true };
    expect(bedPlants([bed], 2, 1)).toEqual([]);
    const plants = bedPlants([bed], 2, 1, true);
    expect(plants.length).toBeGreaterThan(80);
    expect(plants.every((p) => inArea(p.x, p.z, bed))).toBe(true);
  });
  it("covers the mapped beds of the whole campus", () => expect(read<GroundArea[]>("ground.json").filter((a) => a.open).length).toBeGreaterThan(1300));
  it("thins an outline without moving its corners", () => expect(thin([[0, 0], [5, 0.01], [10, 0], [10, 10]], 0.1)).toEqual([[0, 0], [10, 0], [10, 10]]));
});
