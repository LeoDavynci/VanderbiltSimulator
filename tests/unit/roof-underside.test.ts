import { describe, expect, it } from "vitest";
import { addGableRoof, emptyMesh, type GablePlan, type MeshData } from "../../src/world/buildingGeometry";
import { addHipRoof, addSeamGableRoof } from "../../src/world/buildingMassing";
import { addPyramid } from "../../src/world/buildingParts";
import { addSteeple } from "../../src/world/buildingParts3";

const plan: GablePlan = { cx: 40, cz: -20, ax: 0.6, az: 0.8, half: 9, halfAcross: 5, rectangularity: 1 };
const c = [0.4, 0.4, 0.4, 1];

/** Plan area of the faces drawn from above minus those drawn from below: zero when no gap shows through. */
function openArea({ positions: p, indices }: MeshData): number {
  let sum = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, d] = [indices[i]! * 3, indices[i + 1]! * 3, indices[i + 2]! * 3];
    sum += ((p[b]! - p[a]!) * (p[d + 2]! - p[a + 2]!) - (p[b + 2]! - p[a + 2]!) * (p[d]! - p[a]!)) / 2;
  }
  return sum;
}

describe("pitched roofs are closed from below", () => {
  const roofs: Record<string, (m: MeshData) => void> = {
    gable: (m) => addGableRoof(m, plan, 8, 3, c),
    hip: (m) => addHipRoof(m, plan, 8, 3, c),
    "glazed hip": (m) => addHipRoof(m, plan, 8, 3, c, 0, true),
    "seamed gable": (m) => addSeamGableRoof(m, plan, 8, 3, c),
    "slate gable": (m) => addSeamGableRoof(m, plan, 8, 3, c, false, false, true),
    "flat-topped gable": (m) => addSeamGableRoof(m, plan, 8, 3, c, false, false, false, 2),
    pyramid: (m) => addPyramid(m, 40, 8, -20, 2, 3, 0.4, c),
    steeple: (m) => { addSteeple(m, plan, 8); },
  };
  for (const [name, build] of Object.entries(roofs)) it(name, () => {
    const m = emptyMesh();
    build(m);
    expect(openArea(m)).toBeCloseTo(0, 6);
  });
});
