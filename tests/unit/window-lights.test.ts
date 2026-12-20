import { MeshBuilder, NullEngine, Scene, Vector3 } from "@babylonjs/core";
import { expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { glowingBayCenters, type FacadeKey } from "../../src/world/facade";
import { windowEmitters, windowSource } from "../../src/world/windowLights";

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

it("extracts emitters only when a facade comes into range and reuses them", () => {
  const engine = new NullEngine();
  try {
    const box = MeshBuilder.CreateBox("facade", {}, new Scene(engine));
    let scans = 0;
    const data = {
      get positions() { scans++; return new Float32Array(); },
      normals: new Float32Array(), uvs: new Float32Array(), colors: new Float32Array(), indices: new Uint32Array(),
    };
    const source = windowSource(box, data);
    source(new Vector3(0, 0, CONFIG.night.windows.selectionRange + CONFIG.night.windows.faceOffset + 2));
    expect(scans).toBe(0);
    source(Vector3.Zero());
    windowSource(box, data)(Vector3.Zero()); // recreate the source on a cached chunk reload
    expect(scans).toBe(1);
  } finally { engine.dispose(); }
});
