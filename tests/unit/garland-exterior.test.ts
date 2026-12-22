import { describe, expect, it } from "vitest";
import { GARLAND } from "../../shared/fitGarland";
import { EAST, GARLAND_ADDITION, RED_N, RED_S, redGroups } from "../../shared/garlandAddition";
import { addOpening, type Wall, type WindowCuts } from "../../shared/garlandKit";
import type { Slab } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { emptyMesh } from "../../src/world/buildingGeometry";
import { addSlabSide } from "../../src/world/slabSide";

const cuts = GARLAND.windowCuts ?? [];

describe("Garland exterior", () => {
  it("keeps the addition behind the garden's w 157 line", () => {
    for (const v of GARLAND_ADDITION.volumes) expect(v.w[1]).toBeLessThanOrEqual(EAST);
    for (const s of GARLAND_ADDITION.slabs) expect(Math.max(...s.w)).toBeLessThan(EAST + 0.65); // the stepped piers' stone feet reach farthest
  });

  it("cuts every window hole inside a wall and clear of the others", () => {
    for (const c of cuts) {
      const onFace = GARLAND.volumes.some((v) => {
        const onW = v.w.some((w) => Math.abs(w - c.w) < 1e-3) && c.u - c.width / 2 > v.u[0] && c.u + c.width / 2 < v.u[1];
        const onU = v.u.some((u) => Math.abs(u - c.u) < 1e-3) && c.w - c.width / 2 > v.w[0] && c.w + c.width / 2 < v.w[1];
        return (onW || onU) && c.y > (v.y0 ?? 0) && c.y + c.height < v.eave;
      });
      expect(onFace, `window at u ${c.u} w ${c.w} y ${c.y}`).toBe(true);
    }
    for (let i = 0; i < cuts.length; i++) for (let j = 0; j < i; j++) {
      const a = cuts[i]!, b = cuts[j]!, half = (a.width + b.width) / 2;
      if (Math.abs(a.y - b.y) > Math.min(a.height, b.height)) continue;
      expect(Math.hypot(a.u - b.u, a.w - b.w)).toBeGreaterThan(Math.min(half, 0.8));
    }
  });

  it("fits ten window groups in three rows on the red wing", () => {
    expect(redGroups).toHaveLength(10);
    expect(redGroups[0]!.from).toBeGreaterThan(RED_S);
    expect(redGroups[9]!.to).toBeLessThan(RED_N);
    expect(cuts.filter((c) => c.w === EAST && c.u > RED_S)).toHaveLength(18 * 3);
  });

  it("stays light", () => {
    const triangles = (GARLAND_ADDITION.slabs as Slab[]).reduce((n, s) => n + (s.only ? 2 : 12), 0);
    expect(triangles).toBeLessThan(20000);
  });

  it("lines an opening and puts the glass behind the wall face", () => {
    const slabs: Slab[] = [], holes: WindowCuts = [], wall: Wall = { axis: "w", at: 10, out: 1 };
    addOpening(slabs, holes, wall, { c: 0, y: 1, width: 1, height: 2, depth: 0.3, reveal: "garlandBlack", glass: "garlandDim" });
    expect(holes).toEqual([{ u: 0, w: 10, y: 1, width: 1, height: 2 }]);
    const glass = slabs.filter((s) => s.mirror);
    expect(glass).toHaveLength(1);
    expect(glass[0]!.w[1]).toBeCloseTo(9.73);
  });

  it("draws one outward quad for a single sided slab", () => {
    for (const side of ["+u", "-u", "+w", "-w"] as const) {
      const mesh = emptyMesh(), sign = side[0] === "+" ? 1 : -1;
      addSlabSide(mesh, 0, 0, 0, 2, 3, 4, 6.6, side, [1, 1, 1, 1], 0.4);
      expect(mesh.indices).toHaveLength(6);
      const [nx, nz] = gridPoint(6.6, side[1] === "u" ? sign : 0, side[1] === "w" ? sign : 0);
      for (let i = 0; i < 4; i++) { // every corner lies on that side: half of 4 along u, half of 2 across w
        expect(mesh.positions[i * 3]! * nx + mesh.positions[i * 3 + 2]! * nz).toBeCloseTo(side[1] === "u" ? 2 : 1);
        expect(mesh.uvs[i * 2]).toBe(-0.4);
      }
    }
  });
});
