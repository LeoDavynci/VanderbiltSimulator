import { expect, it } from "vitest";
import { inspectBuilding, isInteriorReference, missingReferenceAngles } from "../../tools/validate/building";

it("checks wall angles and ignores archived photographs", () => {
  const missing = missingReferenceAngles(["data/reference/site/ge-u0.png", "data/reference/site/old/ge-w1.png"]);
  expect(missing).not.toContain("ge-u0");
  expect(missing).toEqual(expect.arrayContaining(["ge-u1", "ge-w0", "ge-w1"]));
});

it("distinguishes interior evidence from an exterior plan image", () => {
  expect(isInteriorReference("data/reference/site/plan.png")).toBe(false);
  expect(isInteriorReference("data/reference/site/interior/plan.png")).toBe(true);
  expect(isInteriorReference("data/reference/site/floor-plan-level2.png")).toBe(true);
});

it("includes a handwritten interior from the building access registry", () => {
  const building = inspectBuilding("Kirkland Hall");
  expect(building.interiors).toEqual([{ type: "handwritten", source: "src/systems/buildingAccess.ts" }]);
  expect(building.sourceConfigs).toContain("src/systems/buildingAccess.ts");
});
