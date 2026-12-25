import { describe, expect, it } from "vitest";
import { FLOOD_FIELDS, FLOOD_TOWERS } from "../../shared/floodlights";
import { aimPoint, bakeFloodMap, outsideBy } from "../../src/world/floodMap";
import { takesFloodlight } from "../../src/world/floodlights";

const square = [[0, 0], [40, 0], [40, 40], [0, 40]] as const;

describe("sports floodlights", () => {
  it("has a tower for every field, and none that faces a field that does not exist", () => {
    const lit = new Set(FLOOD_TOWERS.flatMap((t) => t.lights));
    expect([...lit].sort()).toEqual(FLOOD_FIELDS.map((f) => f.name).sort());
  });

  it("keeps the 98 lamps of Hawkins Field, and every tower off the ground it lights", () => {
    const lamps = FLOOD_TOWERS.filter((t) => t.lights.includes("hawkins")).flatMap((t) => t.rows).reduce((a, b) => a + b, 0);
    expect(lamps).toBe(98);
    for (const t of FLOOD_TOWERS) for (const f of FLOOD_FIELDS) {
      if (f.name !== "tennis") expect(outsideBy(f.outline, t.x, t.z), `${f.name} ${t.x},${t.z}`).toBeGreaterThan(0); // tennis poles also stand between its courts
    }
  });

  it("measures how far a point is outside a field and aims inside it", () => {
    expect(outsideBy(square, 20, 20)).toBe(0);
    expect(outsideBy(square, 50, 20)).toBeCloseTo(10);
    const [x, z] = aimPoint(square, -10, 20, 0.5);
    expect(x).toBeCloseTo(10);
    expect(z).toBeCloseTo(20);
  });

  it("lights the whole field, fades past its edge and stops", () => {
    const heads = [-5, 45].map((x) => ({ x, z: 20, height: 20, field: "a", aim: aimPoint(square, x, 20) }));
    const map = bakeFloodMap([{ name: "a", outline: square, level: 1, spill: 10 }], heads);
    const at = (x: number, z: number): number => map.data[(Math.floor((z - map.minZ) * map.invSpanZ * map.height) * map.width + Math.floor((x - map.minX) * map.invSpanX * map.width)) * 4 + 2]!;
    for (const [x, z] of [[20, 20], [1, 1], [39, 39], [20, 1]] as const) expect(at(x, z), `${x},${z}`).toBeGreaterThan(100);
    expect(at(-5, 20)).toBeLessThan(at(1, 20));
    expect(at(-5, 20)).toBeGreaterThan(0);
    expect(at(-9.5, -9.5)).toBe(0);
  });

  it("lights grass, stands and people but not the glowing lenses", () => {
    for (const name of ["grassMat", "floodSteel", "basketball"]) expect(takesFloodlight(name), name).toBe(true);
    expect(takesFloodlight("floodLens")).toBe(false);
  });
});
