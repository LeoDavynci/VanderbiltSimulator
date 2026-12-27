import { expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { doorway, pointedAt, pointedOf, spot, type Pointer } from "../../src/player/pointing";

const seat = (x: number, z: number) => ({ x, y: 0, z }), shape = (s: { x: number; y: number; z: number }) => spot(s, ...CONFIG.pointing.seat);
/** Third person: the camera is 1.8 m behind the player at the origin, over the right shoulder. */
const from = (tx: number, ty: number, tz: number): Pointer => {
  const [x, y, z] = [0.36, 1.9, -1.8], d = [tx - x, ty - y, tz - z], n = Math.hypot(...d);
  return { x, y, z, dx: d[0]! / n, dy: d[1]! / n, dz: d[2]! / n, skip: 1.8 };
};

it("picks the chair the dot is on, not the nearest", () => {
  const near = seat(-0.6, 0.3), far = seat(0.5, 1);
  expect(pointedOf(from(0.5, 0.5, 1), [near, far], shape)?.one).toBe(far);
  expect(pointedOf(from(-0.6, 0.5, 0.3), [near, far], shape)?.one).toBe(near);
  expect(pointedOf(from(0, 1.6, 9), [near, far], shape)).toBeUndefined(); // looking over them
});

it("takes the first of two in a row, and nothing behind the player", () => {
  const first = seat(0, 0.7), second = seat(0, 1.5), behind = seat(0.2, -0.9);
  expect(pointedOf(from(0, 0.6, 1.1), [second, first, behind], shape)?.one).toBe(first);
});

it("points at a doorway anywhere across its width, from either side", () => {
  const door = doorway({ x: 0, y: 0, z: 2, nx: 0, nz: -1, width: 1, height: 2.3 });
  for (const x of [-0.45, 0, 0.45]) expect(pointedAt(from(x, 1.2, 2), door)).toBeLessThan(5);
  expect(pointedAt(from(1.4, 1.2, 2), door)).toBe(Infinity);
});
