import { describe, expect, it } from "vitest";
import { grassCell } from "../../src/props/grassField";

const cfg = { cell: 12, spacing: 1, keep: 0.7, seed: 5 };
describe("grassCell", () => {
  it("is deterministic and stays inside its cell", () => {
    const a = grassCell(2, -1, cfg, () => true), b = grassCell(2, -1, cfg, () => true);
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(60);
    for (const p of a) { expect(p.x).toBeGreaterThanOrEqual(24); expect(p.x).toBeLessThan(36); expect(p.z).toBeGreaterThanOrEqual(-12); expect(p.z).toBeLessThan(0); }
  });
  it("skips blocked ground", () => {
    expect(grassCell(0, 0, cfg, () => false)).toHaveLength(0);
    expect(grassCell(0, 0, cfg, (x) => x < 6).every((p) => p.x < 6)).toBe(true);
  });
});

describe("grassCell minGap", () => {
  const gapCfg = { ...cfg, keep: 1, minGap: 0.6 };
  const near = (a: { x: number; z: number }[], d: number) => { let c = 0; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (Math.hypot(a[i]!.x - a[j]!.x, a[i]!.z - a[j]!.z) < d) c++; return c; };
  it("leaves no pair of tufts closer than the gap, across cell borders too", () => {
    const pts = [0, 1].flatMap((cx) => [0, 1].flatMap((cz) => grassCell(cx, cz, gapCfg, () => true)));
    expect(near(pts, 0.6 * gapCfg.spacing * 0.999)).toBe(0);
    expect(near(grassCell(0, 0, { ...gapCfg, minGap: 0 }, () => true), 0.6)).toBeGreaterThan(0); // the plain jittered grid does clump
  });
  it("keeps most tufts", () => {
    expect(grassCell(0, 0, gapCfg, () => true).length).toBeGreaterThan(gapCfg.cell * gapCfg.cell / gapCfg.spacing ** 2 * 0.6);
  });
});
