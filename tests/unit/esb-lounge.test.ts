import { describe, expect, it } from "vitest";
import { ESB_INTERIOR } from "../../shared/interiors/esb";
import { baffles } from "../../shared/interiors/esbLounge";

describe("Wond'ry lounge 200", () => {
  const parts = baffles(752, 1262);

  it("hangs straight baffles and light tubes that never run into each other", () => {
    for (const { rect: [x0, x1, y0, y1] } of parts) expect(y1 - y0).toBeGreaterThan(10 * (x1 - x0));
    const hits = parts.flatMap((p, i) => parts.slice(i + 1).filter((q) => p.rect[0] < q.rect[1] && q.rect[0] < p.rect[1] && p.rect[2] < q.rect[3] && q.rect[2] < p.rect[3]));
    expect(hits).toEqual([]);
  });

  it("lights them with glow alone, about 2.6 m apart", () => {
    const tubes = parts.filter((p) => p.surface === "glow").map((p) => (p.rect[0] + p.rect[1]) / 2);
    expect(tubes.length).toBeGreaterThan(8);
    for (const [i, x] of tubes.slice(1).entries()) expect((x - tubes[i]!) / 20).toBeCloseTo(2.58, 2);
  });

  it("replaces every drawn wall it means to, should the level be generated again", () => {
    const walls = ESB_INTERIOR.floors.find((f) => f.id === "2")!.walls;
    const solid = (dir: "x" | "y", at: number, along: number): boolean => walls.some((w) => w.dir === dir && w.style !== "glass" && Math.abs(w.at - at) < 6 && Math.min(w.from, w.to) < along && Math.max(w.from, w.to) > along);
    for (const x of [850, 950, 1010, 1100, 1160]) expect(solid("x", 133.6, x), `front at ${x}`).toBe(false);
    for (const x of [970, 1030]) expect(solid("x", 120.8, x), `behind the front at ${x}`).toBe(false);
    for (const y of [160, 220, 260]) expect(solid("y", 748, y), `west partition at ${y}`).toBe(false);
  });
});
