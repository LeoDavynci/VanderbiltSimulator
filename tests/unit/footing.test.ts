import { describe, expect, it } from "vitest";
import { Footing, StepAside } from "../../src/world/footing";

/** A box from lo to hi, twelve triangles. */
function box(lo: number[], hi: number[]): { pos: number[]; idx: number[] } {
  const pos: number[] = [];
  for (let k = 0; k < 8; k++) pos.push((k & 1 ? hi : lo)[0]!, (k & 2 ? hi : lo)[1]!, (k & 4 ? hi : lo)[2]!);
  return { pos, idx: [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]].flatMap(([a, b, c, d]) => [a!, b!, c!, a!, c!, d!]) };
}
function world(...boxes: [number[], number[]][]): Footing {
  const f = new Footing(() => 0);
  boxes.forEach(([lo, hi], k) => { const b = box(lo, hi); f.add(k, b.pos, b.idx); });
  for (let k = 0; k < 500; k++) f.fill(0, 0, 1, 5);
  return f;
}

describe("footing", () => {
  it("knows nothing until a mesh is in, and changes nothing then", () => {
    const f = new Footing(() => 0);
    expect(f.floor(1, 1, 0.3)).toBe(0.3);
    expect(f.blocked(1, 1, 0)).toBe(false);
  });
  it("stops people at a thin wall, also across a tile border and below zero", () => {
    const f = world([[-30, 0, 5], [30, 3, 5.1]]);
    for (const x of [-20, -0.1, 0.1, 15.9, 16.1]) { expect(f.blocked(x, 5.05, 0)).toBe(true); expect(f.blocked(x, 4.7, 0)).toBe(false); }
  });
  it("puts people on a patio, not in it, and lets the inside block nobody up there", () => {
    const f = world([[2, 0, 2], [10, 0.9, 10]]);
    expect(f.floor(6, 6, 0)).toBeCloseTo(0.9);
    expect(f.blocked(6, 6, 0.9)).toBe(false);
    expect(f.blocked(6, 6, 0)).toBe(true);
    expect(f.floor(0, 0, 0)).toBe(0);
  });
  it("lifts onto a low slab, and leaves people under a canopy or a high deck on the ground", () => {
    const f = world([[2, 0, 2], [4, 0.15, 4]], [[-6, 2.5, -6], [-2, 2.8, -2]]);
    expect(f.floor(3, 3, 0)).toBeCloseTo(0.15);
    expect(f.floor(-4, -4, 0)).toBe(0);
    expect(f.blocked(-4, -4, 0)).toBe(false);
  });
  it("does not climb a building to stand on its roof", () => {
    const f = world([[2, 0, 2], [10, 7, 10]]);
    expect(f.floor(6, 6, 0)).toBe(0);
    expect(f.blocked(2, 6, 0)).toBe(true);
  });
  it("never puts anyone on a railing", () => {
    const f = world([[-5, 0, 5], [5, 1, 5.12]]);
    for (let z = 4.7; z < 5.5; z += 0.05) { expect(f.floor(0, z, 0)).toBe(0); }
    expect(f.blocked(0, 5.06, 0)).toBe(true);
  });
  it("forgets a mesh that is gone", () => {
    const f = world([[2, 0, 2], [3, 3, 3]]);
    f.keep(() => false);
    expect(f.blocked(2.5, 2.5, 0)).toBe(false);
  });
  it("walks someone on a drawn line around a pillar and back onto the line", () => {
    const f = world([[-0.5, 0, 4], [0.5, 3, 5]]), side = new StepAside(f, () => 0), who = {};
    let most = 0, at = { x: 0, z: 0 };
    for (let z = 0; z < 12; z += 0.03) { at = side.at(who, 0.1, z, 1 / 60); expect(f.blocked(at.x, at.z, 0)).toBe(false); most = Math.max(most, Math.hypot(at.x - 0.1, at.z - z)); }
    expect(most).toBeGreaterThan(0.3); expect(at.x).toBeCloseTo(0.1, 1);
  });
});
