import { expect, it } from "vitest";
import { planBuildingEntrances, type EntranceWall } from "../../src/world/buildingEntrances";

const box = (x0: number, x1: number, z0: number, z1: number): EntranceWall => ({ ring: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], foot: -1, top: 12 });

it("does not put the only door inside a closed court", () => {
  // Four wings around a 10 m court. The outside falls away, so the level court used to score best.
  const wings = [box(0, 30, 0, 10), box(0, 30, 20, 30), box(0, 10, 10, 20), box(20, 30, 10, 20)];
  const inCourt = (x: number, z: number) => x > 9 && x < 21 && z > 9 && z < 21;
  const ground = (x: number, z: number) => inCourt(x, z) ? 0 : 0.35 * Math.max(0, -x, x - 30, -z, z - 30) * -1;
  const [door] = planBuildingEntrances({ id: "court" }, 0, wings, ground);
  expect(door).toBeDefined();
  expect(inCourt(door!.x + door!.nx, door!.z + door!.nz)).toBe(false);
});
