import earcut from "earcut";
import { describe, expect, it } from "vitest";
import { DIVINITY } from "../../shared/fitDivinity";
import { gridPoint } from "../../shared/grid";
import { addMassing } from "../../src/world/buildingMassing";
import { separateCoplanar } from "../../src/world/coplanarFix";
import { emptyMesh, type MeshData } from "../../src/world/buildingGeometry";
import { addChapelFront, headHeight, leadPoints } from "../../src/world/chapelFront";

const front = DIVINITY.chapelFront!;

describe("Benton Chapel front", () => {
  it("keeps every lead line inside the glass", () => {
    const { window } = front;
    for (const l of window.lead) for (const [a, y] of leadPoints(l)) {
      expect(Math.abs(a)).toBeLessThanOrEqual(window.width / 2);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(window.y + y).toBeLessThanOrEqual(headHeight(a, window));
    }
  });
  it("stacks doors, amber screen and window without overlap, inside the stone portal", () => {
    const { doors, screen, window } = front, portal = DIVINITY.gabledWalls![0]!.openings[0]!;
    expect(doors.y + doors.height).toBeLessThanOrEqual(screen.y);
    expect(screen.y + screen.height).toBeLessThanOrEqual(window.y + 0.1);
    expect(screen.width).toBeLessThan(portal.width);
    expect(window.apex).toBeLessThanOrEqual(portal.back!.apex);
    expect(DIVINITY.doors!.find((d) => d.name === "chapel")!.y).toBe(portal.y);
  });
  it("draws finite geometry with little of it solid", () => {
    const m = emptyMesh();
    addChapelFront(m, 5.4, front, 0);
    expect([...m.positions, ...m.detail!.positions].every(Number.isFinite)).toBe(true);
    expect(m.indices.length / 3).toBeLessThan(40);
    expect(m.detail!.indices.length / 3).toBeLessThan(6000);
  });
  it("keeps the terrace flags on top of their joints and the slab once coplanar faces are pulled apart", () => {
    const walls = emptyMesh(), roofs = emptyMesh(), grade = 4.69, [x, z] = gridPoint(5.4, -205.4, 211.3);
    addMassing(walls, roofs, DIVINITY, 0, 4, earcut, () => grade, { groundAt: () => grade, foundation: [1, 1, 1, 1], entrances: [], window: { w: 1, h: 1, sill: 1 } });
    const near = roofs.near!;
    separateCoplanar([{ mesh: roofs, material: "roof" }, { mesh: near, material: "detail" }]);
    const top = (m: MeshData): { y: number; red: number } => { // the highest face over the spot, below head height
      let best = { y: -Infinity, red: 0 };
      for (let i = 0; i < m.indices.length; i += 3) {
        const ids = m.indices.slice(i, i + 3), p = ids.map((v) => m.positions.slice(v * 3, v * 3 + 3));
        const side = p.map((a, k) => { const b = p[(k + 1) % 3]!; return (b[0]! - a[0]!) * (z - a[2]!) - (b[2]! - a[2]!) * (x - a[0]!); });
        if (!side.every((v) => v > 0) && !side.every((v) => v < 0)) continue;
        if (p[0]![1]! > best.y && p[0]![1]! < 6.5) best = { y: p[0]![1]!, red: m.colors[ids[0]! * 4]! };
      }
      return best;
    };
    expect(top(near).red).toBeGreaterThan(0.45); // a flag, not the dark joint bed
    expect(top(near).y).toBeGreaterThan(top(roofs).y);
  });
});
