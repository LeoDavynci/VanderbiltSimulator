import { expect, it } from "vitest";
import { CROSS, curbsAt, street, toStreet } from "../../shared/broadway/frame";
import { CONFIG } from "../../src/core/config";
import { tourAt, tourExit, tourPeriod, tourPoint, tourSeats, tourTrafficRoad } from "../../src/props/broadwayTours";

for (const kind of ["bus", "tavern"] as const) {
  it(kind + " stays on the road, with a continuous loop and sidewalk exits", () => {
    let step = 0, edge = Infinity, clearance = Infinity, corner = Infinity;
    for (let i = 0; i < tourPeriod * 10; i++) {
      const p = tourAt(kind, i / 10), next = tourAt(kind, (i + 1) / 10);
      step = Math.max(step, Math.hypot(next.x - p.x, next.z - p.z));
      const [n, s] = curbsAt(p.u);
      edge = Math.min(edge, p.w - n, s - p.w);
      const [u, w] = toStreet(...tourExit(p)), [a, b] = curbsAt(u);
      clearance = Math.min(clearance, Math.max(a - w, w - b));
      for (const c of CROSS) corner = Math.min(corner, Math.abs(u - c.u) - c.half);
    }
    expect(step).toBeLessThan(0.5);
    expect(edge).toBeGreaterThan(1.3);
    expect(clearance).toBeGreaterThan(1);
    expect(corner).toBeGreaterThan(2);
  });

  it(kind + " stops near the shuttle with accessible curbside seats", () => {
    const t = tourPeriod - (kind === "bus" ? 0 : CONFIG.broadway.tours.stagger) + 1;
    const p = tourAt(kind, t), q = tourAt(kind, t + 4);
    expect(p.stopped).toBe(true);
    expect(p.x).toBe(q.x);
    expect(p.z).toBe(q.z);
    const [x, z] = tourExit(p);
    expect(tourSeats(kind).filter((s) => {
      const [a, b] = tourPoint(p, s.x, s.z);
      return Math.hypot(a - x, b - z) < CONFIG.broadway.tours.reach;
    }).length).toBeGreaterThanOrEqual(2);
  });
}

it("reserves curb lanes only on the Broadway strip", () => {
  const main = { width: 21, points: [street(-125, 1), street(0, 1)], lanes: [3, 3] as const };
  const cross = { ...main, points: [street(0, 1), street(0, 35)] };
  expect(tourTrafficRoad(main).lanes).toEqual([2, 2]);
  expect(tourTrafficRoad(cross)).toBe(cross);
  expect(main.width).toBe(21);
});
