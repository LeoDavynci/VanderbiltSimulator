import { describe, expect, it } from "vitest";
import { buildRouteGraph, findRoute, fixOnRoute, polylineLength, shouldReroute, snapToGraph, trimRoute, type Pt, type RouteWay } from "../../src/systems/routeMath";
import { facingYaw } from "../../src/ui/mapMath";

const KINDS = { road: 1.15, sidewalk: 1, steps: 1.3 };
const way = (kind: string, ...points: Pt[]): RouteWay => ({ kind, points });

// A square block: A(0,0) B(100,0) C(100,100) D(0,100) with a longer detour from A to C through E(0,-200), and a direct diagonal sidewalk.
describe("route graph", () => {
  it("takes the shorter of two ways", () => {
    const ways = [way("sidewalk", [0, 0], [100, 0], [100, 100]), way("sidewalk", [0, 0], [0, 100], [100, 100])];
    const g = buildRouteGraph(ways, KINDS, 3);
    const r = findRoute(g, [0, 0], [100, 100], 20);
    expect(r.routed).toBe(true);
    expect(r.length).toBeCloseTo(200, 3);
    const long = buildRouteGraph([way("sidewalk", [0, 0], [0, -200], [100, -200], [100, 100]), way("sidewalk", [0, 0], [100, 0], [100, 100])], KINDS, 3);
    expect(findRoute(long, [0, 0], [100, 100], 20).length).toBeCloseTo(200, 3); // the short side wins over the long detour
  });

  it("prefers a longer sidewalk to a road only when the cost multiplier says so", () => {
    const ways = [way("road", [0, 0], [100, 0]), way("sidewalk", [0, 0], [0, 10], [100, 10], [100, 0])];
    const g = buildRouteGraph(ways, KINDS, 3);
    expect(findRoute(g, [0, 0], [100, 0], 5).length).toBeCloseTo(100, 3); // 100 * 1.15 = 115 beats 120
    const heavy = buildRouteGraph(ways, { road: 2, sidewalk: 1 }, 3);
    expect(findRoute(heavy, [0, 0], [100, 0], 5).length).toBeCloseTo(120, 3);
  });

  it("falls back to a straight segment when the goal is not connected", () => {
    const g = buildRouteGraph([way("sidewalk", [0, 0], [50, 0]), way("sidewalk", [200, 0], [250, 0])], KINDS, 3);
    const r = findRoute(g, [0, 0], [250, 0], 20);
    expect(r.routed).toBe(false);
    expect(r.points).toEqual([[0, 0], [250, 0]]);
  });

  it("falls back to a straight segment when no way is near an end", () => {
    const g = buildRouteGraph([way("sidewalk", [0, 0], [50, 0])], KINDS, 3);
    expect(findRoute(g, [0, 0], [0, 500], 20).routed).toBe(false);
    expect(findRoute(buildRouteGraph([], KINDS, 3), [0, 0], [5, 5], 20).routed).toBe(false);
  });

  it("snaps both ends onto the middle of a piece", () => {
    const g = buildRouteGraph([way("sidewalk", [0, 0], [100, 0])], KINDS, 3);
    const s = snapToGraph(g, 30, 8, 20)!;
    expect(s.x).toBeCloseTo(30); expect(s.z).toBeCloseTo(0); expect(s.d).toBeCloseTo(8);
    expect(snapToGraph(g, 30, 50, 20)).toBeNull();
    const r = findRoute(g, [20, 5], [80, -4], 20);
    expect(r.routed).toBe(true);
    expect(r.points[0]).toEqual([20, 5]);
    expect(r.points[r.points.length - 1]).toEqual([80, -4]);
    expect(r.length).toBeCloseTo(5 + 60 + 4, 3);
  });

  it("joins a dead end to the middle of a crossing way, and ignores unlisted kinds and areas", () => {
    const ways = [way("road", [0, 0], [200, 0]), way("sidewalk", [100, 2], [100, 60]), way("sidewalk", [100, 60], [160, 60])];
    const g = buildRouteGraph(ways, KINDS, 4);
    const r = findRoute(g, [160, 60], [200, 0], 10);
    expect(r.routed).toBe(true);
    expect(r.length).toBeLessThan(60 + 58 + 100 + 6);
    const skip = buildRouteGraph([way("lawn", [0, 0], [50, 0]), { kind: "sidewalk", area: true, points: [[0, 0], [50, 0]] }], KINDS, 4);
    expect(skip.xs.length).toBe(0);
  });

  it("routes between two points on the same piece", () => {
    const g = buildRouteGraph([way("sidewalk", [0, 0], [100, 0])], KINDS, 3);
    const r = findRoute(g, [10, 0], [40, 0], 5);
    expect(r.routed).toBe(true);
    expect(r.length).toBeCloseTo(30, 3);
  });

  it("finds its way over a large grid", () => {
    const ways: RouteWay[] = [];
    for (let i = 0; i <= 120; i++) { ways.push(way("sidewalk", [i * 10, 0], [i * 10, 1200])); ways.push(way("sidewalk", [0, i * 10], [1200, i * 10])); }
    const g = buildRouteGraph(ways, KINDS, 3);
    const r = findRoute(g, [3, 3], [1195, 1190], 20);
    expect(r.routed).toBe(true);
    expect(r.length).toBeGreaterThan(2380); expect(r.length).toBeLessThan(2400); // the Manhattan distance, give or take the snaps
  });
});

describe("route following", () => {
  const line: Pt[] = [[0, 0], [100, 0], [100, 100]];
  it("trims the travelled part and reports how far off the line the player is", () => {
    const fix = fixOnRoute(line, 60, 5);
    expect(fix.index).toBe(0); expect(fix.x).toBeCloseTo(60); expect(fix.z).toBeCloseTo(0); expect(fix.off).toBeCloseTo(5);
    const rest = trimRoute(line, fix);
    expect(rest[0]).toEqual([60, 0]);
    expect(rest.slice(1)).toEqual([[100, 0], [100, 100]]);
    expect(polylineLength(rest)).toBeCloseTo(140);
    expect(trimRoute(line, fixOnRoute(line, 100, 60))[0]).toEqual([100, 60]);
  });
  it("re-routes only when far off the line and not too often", () => {
    expect(shouldReroute(5, 10, 18, 2.5)).toBe(false); // on the line
    expect(shouldReroute(40, 1, 18, 2.5)).toBe(false); // far off but just re-routed
    expect(shouldReroute(40, 3, 18, 2.5)).toBe(true);
  });
});

describe("facing yaw", () => {
  it("follows the helicopter, then the ride, then the avatar, never the camera", () => {
    expect(facingYaw({ heli: 1.2, ride: 0.4, avatar: 0.1 })).toBe(1.2);
    expect(facingYaw({ heli: null, ride: 0.4, avatar: 0.1 })).toBe(0.4);
    expect(facingYaw({ heli: null, ride: null, avatar: 0.1 })).toBe(0.1);
    expect(facingYaw({ heli: 0, ride: null, avatar: 2 })).toBe(0); // a heading of exactly north still counts
  });
});
