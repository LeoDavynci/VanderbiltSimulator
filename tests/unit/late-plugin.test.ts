import { NullEngine, RawTexture, Scene, ShaderStore, StandardMaterial, type UniformBuffer } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import "@babylonjs/core/Shaders/default.fragment";
import { FloodlightPlugin } from "../../src/world/floodlights";
import { CarBeamPlugin } from "../../src/world/carBeams";
import { LampLightPlugin, LampPoolPlugin } from "../../src/world/lampPoolMap";
import { SnowPlugin } from "../../src/world/snowPlugin";

// Babylon keeps these internal. They are the two steps it runs for each shader: PrepareEffect hands over the code step that runs
// when the shader compiles, PrepareUniformBuffer (inside buildUniformLayout) collects the declarations.
interface Internals { _callbackPluginEventGeneric(id: number, info: object): void; buildUniformLayout(): void; _uniformBuffer: UniformBuffer }
const PREPARE_EFFECT = 128;
interface Prepared { uniforms: string[]; customCode?: (type: string, code: string) => string }

function prepare(mat: StandardMaterial): Prepared {
  const info = { uniforms: [], samplers: [], uniformBuffersNames: [], attributes: [], defines: {}, fallbacks: {}, fallbackRank: 0, customCode: undefined };
  (mat as unknown as Internals)._callbackPluginEventGeneric(PREPARE_EFFECT, info);
  return info;
}

const scene = new Scene(new NullEngine());
const map = { data: new Uint8Array(4), width: 1, height: 1, minX: 0, minZ: 0, invSpanX: 1, invSpanZ: 1 };
const tex = RawTexture.CreateRGBATexture(map.data, 1, 1, scene);
const state = { alpha: 1, light: 1, feet: [0, 0, 0, 0] as [number, number, number, number] };
const source = (): string => ShaderStore.ShadersStore["defaultPixelShader"]!;

describe("plugins that join a material already in use", () => {
  const cases: [string, string, (mat: StandardMaterial) => void][] = [
    ["lamp light", "lampLightLevel", (mat) => new LampLightPlugin(mat, [{ tex, map: { ...map, minY: 0, spanY: 1 } }], () => 0, state)],
    ["floodlights", "floodLevel", (mat) => new FloodlightPlugin(mat, tex, map, { level: 1 })],
    ["car beams", "carBeamLevel", (mat) => new CarBeamPlugin(mat, tex, { area: [0, 0, 1, 0], level: 1 })],
    ["lamp pools", "lampPoolColor", (mat) => new LampPoolPlugin(mat, [{ tex, map }], () => 0, [1, 1, 1], state)],
    ["snow", "snowCover", (mat) => new SnowPlugin(mat, { cover: 1, light: 1 }, { flatFrom: 0.4, flatTo: 0.8, patch: 0, strength: 1, lift: 0.1 })],
  ];
  it.each(cases)("%s stays out of a shader that was created before it joined", (_, value, join) => {
    const mat = new StandardMaterial("roofs", scene), inner = mat as unknown as Internals;
    inner.buildUniformLayout();
    const waiting = prepare(mat); // created, not compiled yet
    join(mat);
    expect(waiting.uniforms).not.toContain(value);
    expect(waiting.customCode!("fragment", source())).not.toContain(value);
    inner.buildUniformLayout(); // what Babylon does before the next shader of this material
    const next = prepare(mat);
    expect(next.uniforms).toContain(value);
    expect(next.customCode!("fragment", source())).toContain(value);
  });

  it("keeps every plugin's code when several join before the next shader", () => {
    const mat = new StandardMaterial("roofs", scene), inner = mat as unknown as Internals;
    inner.buildUniformLayout();
    for (const [, , join] of cases) join(mat);
    inner.buildUniformLayout();
    const code = prepare(mat).customCode!("fragment", source());
    for (const [, value] of cases) expect(code).toContain(value);
    // Street lamps and floodlights hook the same line of Babylon's shader: it must still run once.
    const line = "vec3 finalDiffuse=clamp(";
    expect(code.split(line).length).toBe(source().split(line).length);
  });
});
