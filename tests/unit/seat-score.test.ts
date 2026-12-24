import { expect, it } from "vitest";
import { seatScore } from "../../src/props/furnitureSeats";

it("prefers the seat the player faces over a slightly closer one behind them", () => {
  const p = { x: 0, z: 0, yaw: 0 }; // facing north (+z)
  const ahead = { x: 0, z: 0.9 }, behind = { x: 0, z: -0.6 }, left = { x: -0.5, z: 0 }, right = { x: 0.5, z: 0.1 };
  expect(seatScore(ahead, p)).toBeLessThan(seatScore(behind, p));
  expect(seatScore(right, p)).toBeLessThan(seatScore(left, p));
  expect(seatScore(right, { ...p, yaw: -Math.PI / 2 })).toBeGreaterThan(seatScore(left, { ...p, yaw: -Math.PI / 2 }));
});
