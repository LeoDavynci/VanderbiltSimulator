import { expect, it } from "vitest";
import { encodeNormals } from "../../src/world/proceduralNormals";

it("encodes flat faces and wrapped slopes with unit normals", () => {
  const h = new Float32Array(9), data = new Uint8ClampedArray(36);
  encodeNormals(h, 3, data);
  expect([...data.slice(0, 4)]).toEqual([128, 128, 255, 255]);
  h[0] = 1;
  encodeNormals(h, 3, data);
  expect(data[4]).toBeGreaterThan(128);
  expect(data[8]).toBeLessThan(128);
  expect(data[13]).toBeLessThan(128);
  expect(data[25]).toBeGreaterThan(128);
  for (let i = 0; i < data.length; i += 4) {
    expect(Math.hypot(...Array.from(data.slice(i, i + 3), v => v / 127.5 - 1))).toBeCloseTo(1, 2);
  }
});
