import { describe, expect, it } from "vitest";
import { mulberry32 } from "../../src/props/ambientMath";
import { Colliders } from "../../src/props/colliders";

const tree = { x: 0, z: 0, r: 0.3, y0: 0, h: 10 };

describe("Colliders", () => {
  it("pushes a mover out to the sum of radii", () => {
    const c = new Colliders(); c.add(tree);
    const p = c.resolve(0.2, 0, 0.35, 0);
    expect(p.x).toBeCloseTo(0.65); expect(p.z).toBeCloseTo(0);
  });
  it("leaves a clear mover alone", () => {
    const c = new Colliders(); c.add(tree);
    expect(c.resolve(3, 3, 0.35, 0)).toEqual({ x: 3, z: 3 });
  });
  it("steps over low things when the feet are above them", () => {
    const c = new Colliders(); c.add({ x: 0, z: 0, r: 0.5, y0: 0, h: 0.4 });
    expect(c.resolve(0.1, 0, 0.35, 0.6)).toEqual({ x: 0.1, z: 0 });
    expect(c.resolve(0.1, 0, 0.35, 0).x).toBeGreaterThan(0.8);
  });
  it("sees colliders across cell borders and dynamic ones", () => {
    const c = new Colliders(); c.add({ x: 15.9, z: 0, r: 0.3, y0: 0, h: 5 });
    expect(c.resolve(16.2, 0, 0.35, 0).x).toBeGreaterThan(16.5);
    const d = new Colliders(); d.addDynamic((v) => v({ x: 50, z: 50, r: 0.3, y0: 0, h: 2 }));
    expect(d.resolve(50.1, 50, 0.35, 0).x).toBeCloseTo(50.65);
  });
  it("handles a mover exactly at the center", () => {
    const c = new Colliders(); c.add(tree);
    const p = c.resolve(0, 0, 0.35, 0);
    expect(Math.hypot(p.x, p.z)).toBeGreaterThan(0.6);
  });
  it("says a spot is clear exactly when resolve would not move us", () => {
    const c = new Colliders(), rand = mulberry32(7);
    for (let i = 0; i < 200; i++) c.add({ x: rand() * 60 - 30, z: rand() * 60 - 30, r: rand(), y0: 0, h: rand() * 2 });
    c.add({ x: 0, z: 0, r: 1, y0: 0, h: 2 });
    const back = c.hideAt(0, 0);
    for (let i = 0; i < 2000; i++) {
      const x = rand() * 70 - 35, z = rand() * 70 - 35, y = rand() * 2, p = c.resolve(x, z, 0.35, y, false);
      expect(c.clear(x, z, 0.35, y)).toBe(p.x === x && p.z === z);
    }
    back();
    expect(c.clear(0, 0, 0.35, 0)).toBe(false);
  });
  it("stops a player nobody can push with things that are always solid, and lets people through", () => {
    const c = new Colliders();
    c.addDynamic((visit) => visit({ x: 0, z: 0, r: 0.3, y0: 0, h: 1.8 }));
    c.addDynamic((visit) => visit({ x: 10, z: 0, r: 0.3, y0: 0, h: 2.3 }), true);
    expect(c.resolve(0.2, 0, 0.3, 0, false)).toEqual({ x: 0.2, z: 0 });
    expect(c.resolve(0.2, 0, 0.3, 0).x).toBeCloseTo(0.6);
    expect(c.resolve(10.2, 0, 0.3, 0, false).x).toBeCloseTo(10.6);
  });
});
