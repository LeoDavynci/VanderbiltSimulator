import { expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { glowingBayCenters, type FacadeKey } from "../../src/world/facade";
import { windowEmitters } from "../../src/world/windowLights";

it("places spill in front of actual glowing panes and skips untextured trim", () => {
  const k: FacadeKey = { wall: "brick_red", trim: "stone", style: "casement" };
  const n = CONFIG.facade.tileBays;
  const mesh = {
    positions: new Float32Array([0, 0, 0, n, 0, 0, n, n, 0, 0, n, 0]),
    normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]),
    uvs: new Float32Array([0, 0, n, 0, n, n, 0, n]),
    colors: new Float32Array(),
    indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
  };
  const expected = glowingBayCenters(k);
  expect(expected.length).toBeGreaterThan(0);
  const textured = windowEmitters(mesh, k);
  expect(textured).toHaveLength(expected.length);
  for (const { position } of textured) {
    expect(expected.some(([u, v]) => Math.hypot(position.x - u, position.y - v) < 1e-5)).toBe(true);
    expect(position.z).toBeCloseTo(CONFIG.night.windows.faceOffset);
  }
  expect(windowEmitters(mesh)).toHaveLength(1);
  expect(windowEmitters({ ...mesh, uvs: new Float32Array(8) })).toEqual([]);
});
