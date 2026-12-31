import { expect, it } from "vitest";
import { street, toStreet } from "../../shared/broadway/frame";
import { STRIP, stripCorrection, stripOutline } from "../../shared/broadway/playArea";
import { STOPS } from "../../shared/broadway/street";
import { tourAt, tourExit, tourPeriod, tours } from "../../src/props/broadwayTours";
import { westFit } from "../../src/world/broadwayWestFit";
import { riverFit } from "../../src/world/broadwayRiverFit";

it("stops movement at the west, side and river boundaries without moving campus players", () => {
  expect(stripCorrection(0, 0)).toBeNull();
  for (let u = -610; u <= -400; u++) for (const w of [-13, 0, 13])
    expect(stripCorrection(...street(u, w))).toBeNull();
  for (const p of stripOutline) expect(stripCorrection(...p)).toBeNull();
  for (const [u, w, x, z] of [[-450, 65, STRIP.west, 65], [42, -124, 42, STRIP.north],
    [-81, 130, -81, STRIP.south], [357, 0, 325.5, 0], [330, -40, 306.5, -40]] as const) {
    const point = stripCorrection(...street(u, w))!;
    expect(stripCorrection(...point)).toBeNull();
    const [a, b] = toStreet(...point);
    expect(a).toBeCloseTo(x);
    expect(b).toBeCloseTo(z);
  }
});

it("keeps the shuttle, tour seats and sidewalk exits accessible throughout each route", () => {
  for (const s of STOPS) expect(stripCorrection(s.arrive.x, s.arrive.z)).toBeNull();
  for (const tour of tours) for (let i = 0; i < tourPeriod; i++) {
    const p = tourAt(tour, i);
    expect(stripCorrection(p.x, p.z)).toBeNull();
    expect(stripCorrection(...tourExit(p))).toBeNull();
  }
});

it("builds both ends of Broadway on sloping ground with finite, indexed geometry", () => {
  for (const fit of [riverFit, westFit]) {
    const m = fit((x, z) => -30 - toStreet(x, z)[0] * 0.03);
    expect(m.indices.length).toBeGreaterThan(0);
    expect(m.indices.every(i => i >= 0 && i * 3 < m.positions.length)).toBe(true);
    expect(m.positions.every(Number.isFinite)).toBe(true);
    expect(m.normals.every(Number.isFinite)).toBe(true);
  }
});
