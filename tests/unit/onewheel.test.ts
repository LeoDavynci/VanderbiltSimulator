import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { hasRoom } from "../../src/net/seat";
import type { Road } from "../../src/props/roadMath";
import { roadTest } from "../../src/props/roadSurface";
import { inPoly } from "../../src/props/crowdScenes";

const read = <T>(file: string): T => JSON.parse(readFileSync(`public/world/${file}`, "utf8")) as T;
const paths = read<(Road & { kind: string })[]>("paths.json");
const kind = (k: string) => paths.filter((p) => p.kind === k);

describe("onewheels around campus", () => {
  const buildings = read<{ footprint: [number, number][] }[]>("buildings.json"), road = roadTest(kind("road")), walk = roadTest(kind("sidewalk")), steps = roadTest(kind("steps"));
  const spots = CONFIG.rides.onewheels;

  it("stand beside a walk, never in a building, in water, on steps or on a road", () => {
    expect(spots.length).toBeGreaterThan(10);
    for (const { x, z } of spots) {
      const at = `${x}, ${z}`;
      expect(buildings.some((b) => inPoly(x, z, b.footprint)), `building at ${at}`).toBe(false);
      expect(kind("water").some((w) => inPoly(x, z, w.points)), `water at ${at}`).toBe(false);
      expect(road(x, z, 1), `road at ${at}`).toBe(false);
      expect(steps(x, z, 1), `steps at ${at}`).toBe(false);
      expect(walk(x, z, 1), `no walk at ${at}`).toBe(true);
    }
  });

  it("take no passenger", () => expect(hasRoom(4, 0)).toBe(false));
});
