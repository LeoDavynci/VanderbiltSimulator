import { describe, expect, it } from "vitest";
import { gridPoint } from "../../shared/grid";
import { ALUMNI_INTERIOR_PLAN as PLAN } from "../../shared/alumniInteriorPlan";
import { CONFIG } from "../../src/core/config";
import { cupName, DRINKS, hatchGap, makerBlend, NO_ORDER, staffOnly, stepOrder, wayOut, WRONG_NAMES } from "../../src/props/cafeOrderMath";
import { buildAlumniInterior } from "../../src/world/alumniInterior";
import { walkingDoor } from "../../src/world/buildingEntrances";

describe("cafe order", () => {
  it("goes menu, making, ready, then back to idle on pickup", () => {
    let s = stepOrder(NO_ORDER, { kind: "open" }, 6);
    expect(s.phase).toBe("menu");
    s = stepOrder(s, { kind: "pick", drink: 2 }, 6);
    expect(s).toEqual({ phase: "making", drink: 2, t: 0 });
    s = stepOrder(s, { kind: "tick", dt: 5 }, 6);
    expect(s.phase).toBe("making");
    s = stepOrder(s, { kind: "tick", dt: 1.5 }, 6);
    expect(s).toEqual({ phase: "ready", drink: 2, t: 0 });
    expect(stepOrder(s, { kind: "pickup" }, 6)).toEqual(NO_ORDER);
  });

  it("ignores actions that do not fit the phase", () => {
    expect(stepOrder(NO_ORDER, { kind: "pickup" }, 6)).toBe(NO_ORDER);
    expect(stepOrder(NO_ORDER, { kind: "pick", drink: 0 }, 6)).toBe(NO_ORDER);
    const menu = stepOrder(NO_ORDER, { kind: "open" }, 6);
    expect(stepOrder(menu, { kind: "pick", drink: DRINKS.length }, 6)).toBe(menu);
    expect(stepOrder(menu, { kind: "cancel" }, 6)).toEqual(NO_ORDER);
    const making = stepOrder(menu, { kind: "pick", drink: 0 }, 6);
    expect(stepOrder(making, { kind: "open" }, 6)).toBe(making);
    expect(stepOrder(making, { kind: "cancel" }, 6)).toBe(making);
  });

  it("walks the barista out, holds at the machine, and walks back", () => {
    expect(makerBlend(0.5, 6, 1)).toEqual({ k: 0.5, walking: true });
    expect(makerBlend(3, 6, 1)).toEqual({ k: 1, walking: false });
    expect(makerBlend(5.5, 6, 1)).toEqual({ k: 0.5, walking: true });
    expect(makerBlend(6, 6, 1)).toEqual({ k: 0, walking: false });
    expect(makerBlend(0.5, 1, 3).k).toBe(1); // the walk never takes more than half the wait
  });

  it("gets the name right only sometimes", () => {
    expect(cupName("Sam", 0.1, 0.25)).toBe("Sam");
    expect(WRONG_NAMES).toContain(cupName("Sam", 0.6, 0.25));
    expect(WRONG_NAMES).toContain(cupName(null, 0.1, 0.25));
    expect(WRONG_NAMES).toContain(cupName("Sam", 0.9999, 0.25));
  });

  it("keeps customers out of the staff area and leads anyone in it out of the door", () => {
    const { staff, corner, outside, pickup, line, till, machine, window, pushSpeed } = CONFIG.alumniInterior.cafeOrder;
    for (const [u, w] of [pickup, ...line, outside]) expect(staffOnly(staff, u!, w!)).toBe(false);
    for (const [u, w] of [till.at, machine.at, window.at, corner]) {
      expect(staffOnly(staff, u!, w!)).toBe(true);
      let [x, y] = [u!, w!], steps = 0;
      for (; y > outside[1]! + 0.4 && steps < 400; steps++) {
        const to = wayOut(corner, outside, x, y), d = Math.hypot(to[0]! - x, to[1]! - y) || 1, step = pushSpeed / 60;
        x += ((to[0]! - x) / d) * step; y += ((to[1]! - y) / d) * step;
        if (x > staff[0]!.u[1]! && y > 3.6 && y < 3.8) expect(Math.abs(x - corner[0]!)).toBeLessThan(0.3); // through the doorway, not the wall
      }
      expect(steps / 60).toBeLessThan(CONFIG.alumniInterior.cafeOrder.giveUp);
    }
  });

  it("takes orders in front of the hatch and leaves opening it to the staff side, never both", () => {
    const A = CONFIG.alumniInterior, hatch = PLAN.passes.find((p) => p.u[1] - p.u[0] > 1)!, { target } = buildAlumniInterior().shutter!;
    let orders = 0, works = 0;
    for (let u = hatch.u[0] - 1; u < hatch.u[1] + 1; u += 0.1) for (let w = hatch.w[0] - 2; w < hatch.w[1] + 2; w += 0.05) {
      const [x, z] = gridPoint(PLAN.grid, u, w);
      const order = hatchGap(hatch, u, w) < A.cafeOrder.reach, work = !!walkingDoor([target], { x, y: A.elevation, z }, A.cafe.hatchReach);
      expect(order && work).toBe(false);
      if (order) { orders++; expect(w).toBeLessThanOrEqual(hatch.w[0]); }
      if (work) { works++; expect(w).toBeGreaterThanOrEqual(hatch.w[1] - 1e-9); }
    }
    expect(orders).toBeGreaterThan(0);
    expect(works).toBeGreaterThan(0);
  });
});
