import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { distToLine, inPoly, type Pt } from "../../src/props/crowdScenes";
import { VENUES, VOLLEY_RINGS } from "../../src/props/lawnVenues";
import { inTreeClearing, plantedTrees } from "../../src/props/treeClearings";
import { christmasBoughs, treeColliders, treeReach } from "../../src/world/christmasTree";

const C = CONFIG.christmasTree, G = CONFIG.lawnGames;
const load = <T>(f: string): T => JSON.parse(readFileSync(`public/world/${f}`, "utf8")) as T;
const from = (x: number, z: number): number => Math.hypot(x - C.x, z - C.z);

describe("the Christmas tree", () => {
  it("stands on open grass, off the walks, buildings and other trees", () => {
    for (const p of load<{ kind: string; width: number; area?: boolean; points: Pt[] }[]>("paths.json").filter((q) => q.kind !== "lawn")) {
      if (p.area) expect(inPoly(C.x, C.z, p.points), p.kind).toBe(false);
      expect(distToLine(C.x, C.z, p.points), p.kind).toBeGreaterThan(C.radius + p.width / 2);
    }
    for (const b of load<{ footprint: Pt[] }[]>("buildings.json")) expect(distToLine(C.x, C.z, b.footprint, true)).toBeGreaterThan(C.radius);
    const trees = load<{ trees: { x: number; z: number; crownRadius: number }[] }>("trees.json").trees.filter((t) => !inTreeClearing(t.x, t.z));
    for (const t of [...trees, ...plantedTrees()]) expect(from(t.x, t.z)).toBeGreaterThan(C.radius + t.crownRadius);
  });
  it("leaves the games, the disc golf targets and the places players start alone", () => {
    for (const v of [...VENUES, ...VOLLEY_RINGS.map((r) => r.venue)]) {
      expect(from(v.court[0], v.court[1])).toBeGreaterThan(G.clear.court + C.radius);
      if (v.football) expect(from(v.football[0], v.football[1])).toBeGreaterThan(G.clear.football + C.radius);
    }
    const golf = CONFIG.discGolf.spawn.field;
    expect(inPoly(C.x, C.z, golf)).toBe(false);
    expect(distToLine(C.x, C.z, golf, true)).toBeGreaterThan(C.radius + 5.7); // the open grass every target needs
    for (const [x, z] of CONFIG.startSpots.anchors) expect(from(x, z)).toBeGreaterThan(C.radius + 2 * CONFIG.startSpots.jitter);
  });
  it("is a cone of boughs off the ground, with bulbs of every color all the way up", () => {
    const { positions, normals, colors, bulbs } = christmasBoughs();
    expect([...positions, ...normals, ...colors].every(Number.isFinite)).toBe(true);
    expect(positions.length / 9).toBeLessThan(50_000); // triangles
    for (let i = 0; i < positions.length; i += 3) {
      expect(positions[i + 1]).toBeGreaterThan(0.3);
      expect(Math.hypot(positions[i]!, positions[i + 2]!)).toBeLessThan(C.radius * 1.2);
    }
    expect(bulbs.length).toBeLessThan(6000);
    for (let y = C.skirt; y < C.height - 2; y += 2) expect(new Set(bulbs.filter((b) => b.at[1] >= y && b.at[1] < y + 2).map((b) => b.color)).size).toBeGreaterThan(3);
  });
  it("stops people at the foot and lets a drone near the top", () => {
    const stack = treeColliders(10);
    expect(stack[0]!.r).toBeGreaterThan(5);
    expect(stack.at(-1)!.y0 + stack.at(-1)!.h).toBeCloseTo(10 + C.height);
    stack.forEach((c, i) => { if (i) { expect(c.r).toBeLessThan(stack[i - 1]!.r); expect(c.h).toBeGreaterThan(stack[i - 1]!.h); } });
    expect(treeReach(C.height)).toBe(0);
  });
});
