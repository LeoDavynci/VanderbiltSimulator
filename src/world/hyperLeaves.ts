// The Hyper style's leaves: photographed sprays (public/assets/leaves) on cards that stand at real angles in the crown. hyperMaterial.ts lights them.
import { Constants, RawTexture, RawTexture2DArray, StandardMaterial, Texture, type BaseTexture, type Scene, type UniformBuffer } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { LatePlugin, type PluginCode, type PluginUniforms } from "./latePlugin";
import { pixels } from "./surfaceArrays";

const F = CONFIG.hyper.foliage, S = CONFIG.hyper.trees.spray, W = CONFIG.foliage;
const f = (v: number): string => v.toFixed(5);
export type LeafKind = keyof typeof F.leaves;
export const LEAF_KINDS = Object.keys(F.leaves) as LeafKind[];

/** Pure: what a tree wears, as one number for its instance alpha: which leaf, and how full the crown is. A plain 0 to 1 means beech tinted by the instance color, which is what shrubs use. */
export const leafCode = (kind: LeafKind, full: number): number => 2 + LEAF_KINDS.indexOf(kind) + Math.min(1, Math.max(0, full)) * 0.99;

export interface LeafMaps { color: RawTexture2DArray; normal: RawTexture2DArray; cutout: RawTexture }

let maps: { scene: Scene; ready: Promise<LeafMaps> } | null = null;
/** The sprays, loaded once: color with the cutout in alpha, slopes, and one layer as a plain texture for the shadow pass. */
export function leafMaps(scene: Scene): Promise<LeafMaps> {
  if (maps?.scene === scene) return maps.ready;
  const load = async (): Promise<LeafMaps> => {
    const n = F.size, layer = n * n * 4, color = new Uint8Array(layer * LEAF_KINDS.length), normal = new Uint8Array(layer * LEAF_KINDS.length);
    await Promise.all(LEAF_KINDS.map(async (kind, i) => {
      const [c, s] = await Promise.all([pixels(`/assets/leaves/${kind}_c.webp`, n), pixels(`/assets/leaves/${kind}_n.webp`, n)]);
      color.set(c, i * layer); normal.set(s, i * layer);
      for (let p = 0; p < layer; p += 4) color[i * layer + p + 3] = s[p + 2]!;
    }));
    const array = (name: string, data: Uint8Array): RawTexture2DArray => {
      const t = new RawTexture2DArray(data, n, n, LEAF_KINDS.length, Constants.TEXTUREFORMAT_RGBA, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE);
      t.name = name; t.wrapU = t.wrapV = Texture.CLAMP_ADDRESSMODE; t.anisotropicFilteringLevel = 4;
      return t;
    };
    const cutout = RawTexture.CreateRGBATexture(color.slice(0, layer), n, n, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE);
    cutout.hasAlpha = true;
    return { color: array("leafColor", color), normal: array("leafNormal", normal), cutout };
  };
  maps = { scene, ready: load() };
  return maps.ready;
}

/** Turns, sizes and thins the cards, sways the tree, and reads the photograph. */
class LeafPlugin extends LatePlugin {
  time = 0;
  constructor(mat: StandardMaterial, private maps: LeafMaps) { super(mat, "HyperLeaves", 200, {}); this._enable(true); }
  getClassName(): string { return "LeafPlugin"; }
  protected uniforms(): PluginUniforms { return { ubo: [{ name: "windTime", size: 1, type: "float" }], vertex: "uniform float windTime;" }; }
  getAttributes(attributes: string[]): void { attributes.push("hyLeafAt", "hyLeafTo", "uv"); }
  getSamplers(samplers: string[]): void { samplers.push("hyLeafColor", "hyLeafNormal"); }
  getActiveTextures(textures: BaseTexture[]): void { textures.push(this.maps.color, this.maps.normal); }
  hasTexture(t: BaseTexture): boolean { return t === this.maps.color || t === this.maps.normal; }
  bindForSubMesh(ub: UniformBuffer): void {
    ub.updateFloat("windTime", this.time);
    ub.setTexture("hyLeafColor", this.maps.color);
    ub.setTexture("hyLeafNormal", this.maps.normal);
  }
  protected code(shaderType: string): PluginCode {
    const varyings = "varying vec4 vHyLeaf; varying vec3 vHyLeafTint;"; // atlas place, layer plus one (0 on wood), openness to the sky
    if (shaderType === "vertex") return {
      CUSTOM_VERTEX_DEFINITIONS: `${varyings}\nattribute vec4 hyLeafAt; attribute vec4 hyLeafTo;\n#ifndef UV1\nattribute vec2 uv;\n#endif`, // where the spray hangs and its rank, the way to this corner and the openness
      CUSTOM_VERTEX_UPDATE_WORLDPOS: `
        vHyLeaf = vec4(0.0); vHyLeafTint = vec3(1.0);
        float wide = length(finalWorld[0].xyz), tall = length(finalWorld[1].xyz), wh = positionUpdated.y;
        #ifdef INSTANCESCOLOR
        if (hyLeafTo.w > 0.0) {
          float code = instanceColor.a, layer = 2.0, full = code;
          vHyLeafTint = instanceColor.rgb / vec3(${W.shrubGreen.map(f).join(",")});
          if (code > 1.0) { layer = floor(code) - 2.0; full = fract(code) / 0.99; vHyLeafTint = instanceColor.rgb; }
          vec3 at = (finalWorld * vec4(hyLeafAt.xyz, 1.0)).xyz;
          float dist = length((view * vec4(at, 1.0)).xyz);
          // Leaves are the same size on a big tree, it just has more of them.
          float size = ${f(S.half)} * pow(wide / ${f(S.at)}, ${f(S.power)}) * smoothstep(${f(S.clear[0])}, ${f(S.clear[1])}, dist);
          size *= step(hyLeafAt.w, full * clamp(0.25 + wide / ${f(S.at)}, 0.0, 1.0));
          vec3 to = mat3(finalWorld[0].xyz / wide, finalWorld[1].xyz / tall, finalWorld[2].xyz / length(finalWorld[2].xyz)) * hyLeafTo.xyz;
          float gust = windTime * 1.7 + hyLeafAt.w * 40.0 + dot(at.xz, vec2(0.6, 0.4));
          to += vec3(sin(gust), sin(gust * 1.31 + 2.0) * 0.8, sin(gust * 0.87 + 4.0)) * ${f(S.flutter)};
          worldPos.xyz = at + to * size;
          wh = hyLeafAt.y;
          vHyLeaf = vec4(uv, layer + 1.0, hyLeafTo.w);
        }
        #endif
        float wk = clamp((wh - ${f(W.windStart)}) / ${f(W.windFull - W.windStart)}, 0.0, 1.0);
        float wf = wk * wk * (3.0 - 2.0 * wk) * ${f(W.windAmp)} * tall, wp = finalWorld[3].x * 0.37 + finalWorld[3].z * 0.53;
        worldPos.x += wf * sin(windTime + wp);
        worldPos.z += wf * 0.6 * sin(windTime * 1.3 + wp * 1.7);`,
      CUSTOM_VERTEX_MAIN_END: "vColor.a = color.a;", // Babylon drops vertex alpha on opaque meshes
    };
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: `precision highp sampler2DArray; uniform highp sampler2DArray hyLeafColor; uniform highp sampler2DArray hyLeafNormal; ${varyings}`,
      CUSTOM_FRAGMENT_MAIN_BEGIN: `
        vec4 hySpray = vec4(1.0); vec2 hySlope = vec2(0.0);
        if (vHyLeaf.z > 0.5) {
          vec3 hyAt = vec3(vHyLeaf.xy, floor(vHyLeaf.z - 0.5));
          hySpray = texture(hyLeafColor, hyAt);
          // Smaller copies of the photo fade out: keep the crown as full as it is up close.
          hySpray.a *= 1.0 + 0.28 * max(0.0, 0.5 * log2(dot(dFdx(vHyLeaf.xy), dFdx(vHyLeaf.xy)) * ${f(F.size * F.size)}));
          hySpray.a *= smoothstep(0.03, 0.2, abs(dot(normalize(cross(dFdx(vPositionW), dFdy(vPositionW))), normalize(vPositionW - vEyePosition.xyz)))); // a card seen from its edge is only a smear
          if (hySpray.a < 0.45) discard;
          hySlope = texture(hyLeafNormal, hyAt).xy * 2.0 - 1.0;
        }`,
    };
  }
}

/** The material of Hyper trees and shrubs. Advance with setTime. */
export function leafMaterial(scene: Scene, name: "foliage" | "shrubFoliage", leaves: LeafMaps): { mat: StandardMaterial; setTime: (t: number) => void } {
  const mat = new StandardMaterial(name, scene), plugin = new LeafPlugin(mat, leaves);
  mat.specularColor.set(0, 0, 0);
  mat.backFaceCulling = false;
  return { mat, setTime: (t) => { plugin.time = t * W.windSpeed; } };
}

/** What the shadow pass draws the sprays with. It has its own shader, so it sees the cards as they were built. */
export function leafShadowMaterial(scene: Scene, leaves: LeafMaps): StandardMaterial {
  const mat = new StandardMaterial("leafShadow", scene);
  mat.diffuseTexture = leaves.cutout;
  mat.backFaceCulling = false;
  mat.transparencyMode = StandardMaterial.MATERIAL_ALPHATEST;
  return mat;
}
