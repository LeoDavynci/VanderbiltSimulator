import { describe, expect, it } from "vitest";
import { BOOKSTORE, STALLS, WEST_END_2525 } from "../../shared/fitBookstore";
import { gridPoint, toGrid } from "../../shared/grid";
import { CONFIG } from "../../src/core/config";
import { onShopLot } from "../../src/props/shopLot";
import { parkedCars } from "../../src/world/shopLotCars";

const P = CONFIG.parkedCars;

describe("bookstore block", () => {
  const cars = parkedCars().map((car) => ({ ...car, g: toGrid(P.grid, car.x, car.z) }));

  it("parks the same cars every time, each in a marked bay, with bays left free", () => {
    expect(parkedCars()).toEqual(parkedCars());
    expect(cars.length).toBeGreaterThan(20);
    expect(cars.length).toBeLessThan(STALLS.length);
    for (const { g: [u, w] } of cars) expect(Math.min(...STALLS.map((s) => Math.hypot(s.u - u, s.w - w)))).toBeLessThan(P.jitter);
  });

  it("keeps cars out of each other", () => {
    cars.forEach((a, i) => cars.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(2.2)));
  });

  it("keeps the walk under the canopy clear: no columns, nothing at body height", () => {
    for (const massing of [BOOKSTORE.massing!, WEST_END_2525]) for (const s of massing.slabs!) {
      if (s.y0 === undefined || s.w[1] < -104.8 || s.w[0] > -101 || s.u[1] < -589 || s.u[0] > -521) continue;
      const crosses = s.w[1] > -104.8 && s.w[0] < -101 && s.y0 < 2.2 && s.y0 + s.h > 0.7;
      expect(crosses, JSON.stringify(s)).toBe(false);
    }
  });

  it("knows its own lot and walk, where no street bench may stand", () => {
    for (const [u, w] of [[-556, -107], [-540, -103], [-650, -95]] as const) expect(onShopLot(...gridPoint(P.grid, u, w))).toBe(true);
    for (const [u, w] of [[-560, -127], [-507, -95]] as const) expect(onShopLot(...gridPoint(P.grid, u, w))).toBe(false);
  });

  it("stays off the Sigma Alpha Epsilon lot", () => {
    for (const paint of BOOKSTORE.massing!.groundPaint!) for (const [u, w] of paint.points) if (u > -550) expect(w).toBeLessThan(-60);
  });
});
