import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { carAt } from "../../src/vehicles/carPhysics";
import { kartContact, kartGlance, kartLead } from "../../src/vehicles/kartContact";

const C = CONFIG.kart.contact;
const me = (x: number, z: number, vx = 0, vz = 0) => ({ x, z, yaw: 0, vx, vz });
const other = (x: number, z: number, speed = 0) => ({ x, z, yaw: 0, speed });

describe("karts touching", () => {
  it("brings a kart we hear of late up to where it is now", () => {
    // Round a bend of radius 8 m at 9 m/s, last heard of 0.18 s ago.
    const R = 8, v = 9, late = 0.18, a = (v / R) * late, m = kartLead(0, v / R, v, late);
    expect(Math.hypot(m.dx - R * (1 - Math.cos(a)), m.dz - R * Math.sin(a))).toBeLessThan(0.02);
    expect(Math.hypot(...Object.values(kartLead(1, 0, 0, late)))).toBe(0);
  });

  it("does nothing apart from each other", () => {
    expect(kartContact(me(0, 0, 0, 10), [other(3, 0)])).toBeNull();
    expect(kartContact(me(0, 0), [])).toBeNull();
  });

  it("nudges us sideways off a kart we lean on", () => {
    const b = kartContact(me(0, 0, 0.5, 10), [other(-1, 0, 10)])!;
    expect(b.dx).toBeCloseTo((2 * C.radius - 1) * C.share, 6);
    expect(b.dz).toBeCloseTo(0, 6);
    expect(b.dvx).toBe(0); // already moving apart
  });

  it("slows us when we run into one from behind, and pushes us on when one runs into us", () => {
    const rear = kartContact(me(0, 0, 0, 12), [other(0, 1.8, 8)])!;
    expect(rear.dvz).toBeLessThan(-1.5);
    expect(rear.dvz).toBeGreaterThanOrEqual(-4);
    const front = kartContact(me(0, 1.8, 0, 8), [other(0, 0, 12)])!;
    expect(front.dvz).toBeCloseTo(-rear.dvz, 6);
    expect(front.dz).toBeGreaterThan(0);
  });

  it("never launches, however hard the hit or many the karts", () => {
    const b = kartContact(me(0, 0, 0, 18), [other(0, 1.5, 0), other(0.2, 1.5, 0), { x: 0, z: 1.2, yaw: Math.PI, speed: 18 }])!;
    expect(Math.hypot(b.dvx, b.dvz)).toBeLessThanOrEqual(C.maxKick + 1e-9);
    expect(Math.hypot(b.dx, b.dz)).toBeLessThanOrEqual(2 * C.radius * C.share + 1e-9);
  });

  it("cannot be driven through", () => {
    let z = 0, v = 15;
    for (let t = 0; t < 2; t += 1 / 120) {
      v += 5 / 120; // foot down all the way
      const b = kartContact(me(0, z, 0, v), [other(0, 5)]);
      if (b) { v += b.dvz; z += b.dz; }
      z += v / 120;
    }
    expect(z).toBeLessThan(5 - 1.5);
  });
});

describe("karts on a barrier", () => {
  // A wall running north to south on our right: no motion east gets through.
  const hit = (heading: number, speed: number) => {
    const s = carAt(heading, speed, CONFIG.kartPhysics), vx = Math.sin(heading) * speed, vz = Math.cos(heading) * speed;
    return kartGlance(s, vx, vz, Math.min(0, vx), vz);
  };

  it("glances off a shallow hit with most of its speed, turned along the wall", () => {
    const { s } = hit(0.35, 12);
    expect(s.heading).toBeLessThan(0.35);
    expect(s.heading).toBeGreaterThan(0);
    expect(Math.hypot(s.vLong, s.vLat)).toBeGreaterThan(12 * 0.85);
    expect(Math.sin(s.heading) * s.vLong + Math.cos(s.heading) * s.vLat).toBeLessThan(0); // now moving a little away
  });

  it("bounces back a little from a square hit without spinning round", () => {
    const { s, hit: into } = hit(Math.PI / 2, 8);
    expect(s.heading).toBe(Math.PI / 2);
    expect(s.vLong).toBeCloseTo(-8 * CONFIG.kart.wallBounce, 6);
    expect(into).toBeCloseTo(8, 6);
  });

  it("leaves a kart that was not stopped alone", () => {
    const s = carAt(0, 10, CONFIG.kartPhysics);
    expect(kartGlance(s, 0, 10, 0, 10).s).toBe(s);
  });
});
