import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { specFor, type Massing } from "../../shared/buildingSpecs";
import { REVIEWED_FITS } from "../../shared/reviewedFits";
import { WINDOW_TYPES } from "../../shared/windowTypes";
import { missingReferenceAngles } from "../../tools/validate/building";
import { captureWindowSnapshot, compareWindowGeometry, compareWindowSnapshots, fitKind,
  matchingWindowTypes, resolveBuilding, run as report, windowCatalog } from "../../tools/validate/windowReport";
import { geometryFingerprints, type Area } from "../../tools/validate/windowSnapshotGeometry";

const id = "way/1";
const building = { id, name: "Test Building", footprint: [[0, 0], [0, 12], [12, 12], [12, 0]] as [number, number][], height: 9 };
const massing: Massing = { grid: 0, volumes: [{ u: [0, 12], w: [0, 12], eave: 9, roof: "flat" }],
  featureWindows: [{ ...WINDOW_TYPES.ironSlim, u: 12, w: 3, y: 4 }],
  doors: [{ u: 12, w: 3, y: 0, width: 2, height: 2.5 }, { u: 12, w: 9, y: 0, width: 2, height: 2.5 }] };
const spec = { ...specFor({ id, name: building.name, area: 144, lat: 36.143, lon: -86.805 }), wall: "var_mid_red", massing };

describe("building inspection", () => {
  it("prefers an exact slug or id and rejects ambiguous partial names", () => {
    const entries = [{ id: "way/1", names: ["West Hall"] }, { id: "way/2", names: ["West Hall Annex"] }];
    expect(resolveBuilding(entries, "west-hall").id).toBe("way/1");
    expect(resolveBuilding(entries, "way/2").id).toBe("way/2");
    expect(() => resolveBuilding(entries, "west")).toThrow("Ambiguous");
  });

  it("matches reusable shapes at different positions and sizes", () => {
    const window = { ...WINDOW_TYPES.pairedSash, u: 42, w: -2, y: 3, width: 2.5 };
    expect(matchingWindowTypes(window)).toContain("pairedSash");
    expect(matchingWindowTypes({ ...window, columns: 5 })).not.toContain("pairedSash");
  });

  it("checks standard reference names regardless of extension or directory", () => {
    const missing = missingReferenceAngles(["web/ge-ne.JPG", "sv-west.webp", "street-view-sw.jpg"]);
    expect(missing).toContain("ge-top");
    expect(missing).toContain("ge-sw");
    expect(missing).not.toContain("ge-ne");
    expect(missing).not.toContain("sv-west");
  });

  it("captures generated mesh metrics and compares snapshots", () => {
    const id = "way/1";
    const data = { buildings: [{ id, footprint: [[0, 0], [0, 10], [10, 10], [10, 0]] as [number, number][], height: 9 }], specs: [] };
    const before = captureWindowSnapshot(id, data, undefined, { heightAt: () => 0 });
    expect(before.metrics.farTriangles).toBeGreaterThan(0);
    const after = { ...before, metrics: { ...before.metrics, nearTriangles: before.metrics.nearTriangles + 42 } };
    expect(compareWindowSnapshots(before, after).nearTriangles).toBe(42);
    expect(() => compareWindowSnapshots(before, { ...after, id: "way/2" })).toThrow("same building");
  });

  it("flags same-cost mesh changes outside the area and accepts changes contained in it", () => {
    const data = { buildings: [building], specs: [spec] };
    const changed = { ...spec, massing: { ...massing, volumes: [{ ...massing.volumes[0]!, roofColor: "slate" as const }] } };
    const check = (area: Area) => compareWindowGeometry(
      captureWindowSnapshot(id, data, undefined, { heightAt: () => 0 }, area),
      captureWindowSnapshot(id, { ...data, specs: [changed] }, undefined, { heightAt: () => 0 }, area));
    const outside = check([-1, -2, -1, 13, 3, 13]);
    expect(outside.delta.nearTriangles).toBe(0);
    expect(outside.changedOutsideArea).toContain("roofs");
    expect(check([-1, 8, -1, 13, 10, 13]).changedOutsideArea).toEqual([]);
  });

  it("reads packed normals and unpacked shadow normals with the correct strides", () => {
    const triangle = { positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), indices: new Uint32Array([0, 1, 2]) };
    const packed = new Int8Array([0, 0, 127, 0, 0, 0, 127, 0, 0, 0, 127, 0]);
    const shell = new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]);
    const fingerprints = () => geometryFingerprints([
      ["roofs", { ...triangle, normals: packed }], ["distant shell", { ...triangle, normals: shell }],
    ]);
    const before = fingerprints();
    packed[11] = 1;
    expect(fingerprints()).toEqual(before);
    packed[10] = 126;
    shell[8] = 0.99;
    const after = fingerprints();
    expect(after.roofs).not.toBe(before.roofs);
    expect(after["distant shell"]).not.toBe(before["distant shell"]);
  });

  it("includes reviewed LiDAR fits and identifies authored fits blocked by a painted style", () => {
    const reviewed = { ...spec, id: Object.keys(REVIEWED_FITS)[0]!, name: "Reviewed", lidarMassing: true as const };
    const automatic = { ...spec, lidarMassing: true as const };
    const waiting = { ...spec, id: "way/2", name: "Waiting", wall: "brick_commons" };
    const catalog = windowCatalog([reviewed, automatic, waiting]);
    expect(fitKind(reviewed.id, { ...reviewed, lidarMassing: undefined })).toBe("authored fit");
    expect(catalog.ready).toEqual([{ id: reviewed.id, name: reviewed.name, fit: "reviewed LiDAR fit" }]);
    expect(catalog.missingPaintedTypes).toContainEqual({
      style: "commons", count: 1, buildings: [{ id: waiting.id, name: waiting.name }],
    });
    const type = catalog.typeCosts.pairedSash!;
    expect(type.total).toBe(type.trim + type.panes + type.reflection);
    expect(type.panes).toBeGreaterThan(0);
  });

  it("writes actual snapshots and compares them with the current generated specs", () => {
    const dir = mkdtempSync(join(tmpdir(), "window-inspection-"));
    const home = process.cwd(), lines: string[] = [], log = vi.spyOn(console, "log").mockImplementation((line: string) => { lines.push(line); });
    const run = (...args: string[]): string => { lines.length = 0; report(args); return lines.join("\n"); };
    const write = (name: string, value: unknown) => writeFileSync(join(dir, "public", "world", name), JSON.stringify(value));
    try {
      mkdirSync(join(dir, "public", "world"), { recursive: true });
      process.chdir(dir);
      write("terrain.json", { chunks: [] });
      write("paths.json", []);
      write("buildings.json", [building]);
      write("building-specs.json", [spec]);
      const before = run("--snapshot", "Test Building", "--area=-1,-2,-1,13,3,13");
      writeFileSync(join(dir, "before.json"), before);
      expect(JSON.parse(before).modeledWindows).toBe(false);
      expect(JSON.parse(run("--compare", "before.json")).warnings).toEqual([]);
      write("building-specs.json", [{ ...spec, massing: { ...massing, modeledWindows: true,
        volumes: [{ ...massing.volumes[0], solidWall: "white" }], featureWindows: [], doors: massing.doors?.slice(1) } }]);
      const comparison = JSON.parse(run("--compare", "before.json"));
      expect(comparison.missingWindows).toContainEqual(expect.objectContaining({ x: 3, z: 12 }));
      expect(comparison.missingDoors).toHaveLength(1);
      expect(comparison.changedOutsideArea.length).toBeGreaterThan(0);
      writeFileSync(join(dir, "after.json"), run("--snapshot", id, "--area=-1,-2,-1,13,3,13"));
      expect(JSON.parse(run("--compare", "before.json", "after.json"))).toEqual(comparison);
      expect(run()).toContain("Premade types (shared/windowTypes.ts)");
      expect(run("Test Building")).toContain("Triangles, old windows -> new");
      expect(JSON.parse(run("Test Building", "--json")).cost.before.modeledWindows).toBe(false);
    } finally {
      log.mockRestore();
      process.chdir(home);
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
