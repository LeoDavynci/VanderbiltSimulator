import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import type { Massing } from "../../shared/buildingSpecs";

type P = readonly [number, number];
/** Where two pieces cross, as fractions along each. */
function crossing(p: P, q: P, r: P, s: P): [number, number] | undefined {
  const d = (q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0]);
  if (Math.abs(d) < 1e-9) return;
  const t = ((r[0] - p[0]) * (s[1] - r[1]) - (r[1] - p[1]) * (s[0] - r[0])) / d;
  const u = ((r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0])) / d;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [t, u] : undefined;
}

it("has no two fences of a building crossing each other in an X", () => {
  const specs = JSON.parse(readFileSync("public/world/building-specs.json", "utf8")) as { id: string; name?: string; massing?: Massing }[];
  const found: string[] = [];
  let pieces = 0;
  for (const { id, name, massing } of specs) {
    const fences = (massing?.fences ?? []).flatMap((f) => f.points.slice(1).map((b, i) => {
      const y = Array.isArray(f.y) ? f.y[i] ?? f.y.at(-1) : f.y;
      return { a: f.points[i]!, b, y, top: y === undefined ? undefined : y + f.height };
    }));
    pieces += fences.length;
    fences.forEach((f, i) => fences.slice(i + 1).forEach((g) => {
      const at = crossing(f.a, f.b, g.a, g.b);
      if (!at) return;
      const past = Math.min(...([[at[0], f], [at[1], g]] as const).map(([t, e]) => Math.min(t, 1 - t) * Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1])));
      if (past < 0.1) return; // a corner or a T joint
      if (f.y !== undefined && g.y !== undefined && (f.y > g.top! || g.y > f.top!)) return; // a deck rail above a garden fence
      found.push(`${name ?? id}: ${f.a} to ${f.b} and ${g.a} to ${g.b}`);
    }));
  }
  expect(pieces).toBeGreaterThan(500);
  expect(found).toEqual([]);
});
