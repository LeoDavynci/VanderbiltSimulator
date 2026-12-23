import { describe, expect, it } from "vitest";
import { BOOKSTORE, STALLS, WEST_END_2525 } from "../../shared/fitBookstore";
import { toGrid } from "../../shared/grid";
import { CONFIG } from "../../src/core/config";
import { parkedCars } from "../../src/world/parkedCars";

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

  it("leaves the arcade walk wide enough beside the columns and the doors clear", () => {
    const columns = BOOKSTORE.massing!.slabs!.filter((s) => s.tone === "shopPale" && s.y0 === 0.26 && s.h > 4);
    expect(columns.length).toBeGreaterThan(4);
    for (const c of columns) expect(-100.6 - c.w[1]).toBeGreaterThan(2.5); // columns to the shop fronts
    for (const door of [...BOOKSTORE.massing!.doors!, ...WEST_END_2525.doors!].filter((d) => d.axis === "w" && d.w < -99)) {
      for (const c of columns.filter((s) => Math.abs((s.u[0] + s.u[1]) / 2 - door.u) < door.width / 2 + 0.4)) expect(door.w - c.w[1]).toBeGreaterThan(2);
    }
  });

  it("stays off the Sigma Alpha Epsilon lot", () => {
    for (const paint of BOOKSTORE.massing!.groundPaint!) for (const [u, w] of paint.points) if (u > -550) expect(w).toBeLessThan(-60);
  });
});
