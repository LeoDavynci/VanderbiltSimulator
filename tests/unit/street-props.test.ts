import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { buildSegIndex, capList, clearance, makeGroundTest, placeStreetProps, pointInPolygon, rand01, ringPoints, type PathLike, type Pt } from "../../src/props/streetProps";

const square: Pt[] = [[0, 0], [20, 0], [20, 20], [0, 20]];
const walk: PathLike = { kind: "sidewalk", width: 2, points: [[-30, -4], [50, -4]] };
const plaza: PathLike = { kind: "plaza", width: 0, area: true, points: [[40, 10], [60, 10], [60, 30], [40, 30]] };
const cfg = { ...CONFIG.streetProps, hedgeKeep: 1, flowerKeep: 0 };

describe("streetProps", () => {
  it("rand01 is deterministic and in range", () => {
    expect(rand01(5, 9)).toBe(rand01(5, 9));
    expect(rand01(5, 9)).not.toBe(rand01(5, 10));
    for (let i = 0; i < 50; i++) { const v = rand01(1, i); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(1); }
  });
  it("pointInPolygon", () => {
    expect(pointInPolygon(10, 10, square)).toBe(true);
    expect(pointInPolygon(25, 10, square)).toBe(false);
  });
  it("ringPoints spaces points and pushes outward for either winding", () => {
    const ccw = ringPoints(square, 5, 1), cw = ringPoints([...square].reverse(), 5, 1);
    expect(ccw.length).toBe(16);
    for (const p of [...ccw, ...cw]) expect(pointInPolygon(p.x, p.z, square)).toBe(false);
  });
  it("clearance subtracts half width", () => {
    const idx = buildSegIndex([{ points: [[0, 0], [10, 0]], half: 1 }]);
    expect(clearance(idx, 5, 3)).toBeCloseTo(2);
  });
  it("capList keeps at most max, deterministically", () => {
    const l = Array.from({ length: 10 }, (_, i) => i);
    expect(capList(l, 4)).toEqual(capList(l, 4));
    expect(capList(l, 4).length).toBe(4);
    expect(capList(l, 20).length).toBe(10);
  });
  it("placement is deterministic and excludes buildings and paths", () => {
    const a = placeStreetProps([square], [walk, plaza], cfg), b = placeStreetProps([square], [walk, plaza], cfg);
    expect(a).toEqual(b);
    expect(a.hedges.length).toBeGreaterThan(0);
    for (const p of [...a.hedges, ...a.bins, ...a.racks, ...a.bollards]) expect(pointInPolygon(p.x, p.z, square)).toBe(false);
    for (const p of a.hedges) expect(Math.abs(p.z + 4)).toBeGreaterThanOrEqual(1 + cfg.pathMargin); // off the sidewalk strip
    for (const p of a.hedges) expect(p.z).toBeLessThan(0 + 1e-6 + 20 + cfg.hedgeGap + 1); // sanity, near the building
    expect(a.bollards.length).toBeGreaterThan(0);
  });
  it("hedges far from any sidewalk are skipped, spacing is respected", () => {
    expect(placeStreetProps([square], [], cfg).hedges.length).toBe(0);
    const h = placeStreetProps([square], [walk], cfg).hedges;
    expect(h.every((p) => p.z < cfg.hedgeReach + 4)).toBe(true); // far walls are out of reach of the sidewalk
    const xs = h.filter((p) => p.z < 0).map((p) => p.x).sort((p, q) => p - q);
    for (let i = 1; i < xs.length; i++) expect(xs[i]! - xs[i - 1]!).toBeGreaterThanOrEqual(cfg.hedgeSpacing - 1e-6);
  });
  it("respects the total cap", () => {
    const r = placeStreetProps([square], [walk, plaza], { ...cfg, maxInstances: 5 });
    expect(r.hedges.length + r.flowers.length + r.bins.length + r.racks.length + r.bollards.length).toBeLessThanOrEqual(5);
  });
});

it("tests the full footprint across positive and negative chunk boundaries", () => {
  const footprint: Pt[] = [[-130, -4], [132, -4], [132, 4], [-130, 4]];
  const { inBuilding } = makeGroundTest([footprint], [], 0);
  for (const x of [-129, -128, 0, 128, 131]) expect(inBuilding(x, 0)).toBe(true);
  expect(inBuilding(-131, 0)).toBe(false);
  expect(inBuilding(0, 5)).toBe(false);
});
