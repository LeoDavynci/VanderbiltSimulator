import { type BaseTexture, Color4, Constants, type Mesh, RenderTargetTexture, type Scene, ShaderMaterial, StandardMaterial, Texture, type UniformBuffer, type Vector3 } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { AFTER_LIGHTS, isCharacterLampMaterial, isLampSurfaceMaterial } from "./lampPoolMap";
import { LatePlugin, type PluginCode, type PluginUniforms } from "./latePlugin";

const B = CONFIG.carLights.beams;
const f = (v: number): string => v.toFixed(3);
const rgb = (c: readonly number[]): string => `vec3(${c.map(f).join(", ")})`;

const isPerson = (name: string): boolean => isCharacterLampMaterial(name) || /^real(Avatar|Crowd)$/.test(name);
/** Walls, trees, street furniture and people. The road has its pools of light (systems/carLights.ts). */
export const takesBeams = (name: string): boolean => isLampSurfaceMaterial(name) || isPerson(name);

/** area: middle x and z of the map, one over its side, and the height its heights count from. level: 0 by day and indoors. */
export interface BeamState { area: [number, number, number, number]; level: number }

/** Lights a wall or a person from the map of beams, where they face the cars and stand low enough. */
export class CarBeamPlugin extends LatePlugin {
  constructor(mat: StandardMaterial, private tex: BaseTexture, private state: BeamState) {
    super(mat, "CarBeam", 217, {});
    this._enable(true);
  }
  getClassName(): string { return "CarBeamPlugin"; }
  protected uniforms(): PluginUniforms {
    return { ubo: [{ name: "carBeamArea", size: 4, type: "vec4" }, { name: "carBeamLevel", size: 4, type: "vec4" }], fragment: "uniform vec4 carBeamArea; uniform vec4 carBeamLevel;" };
  }
  getSamplers(samplers: string[]): void { samplers.push("carBeamTex"); }
  getActiveTextures(textures: BaseTexture[]): void { textures.push(this.tex); }
  hasTexture(texture: BaseTexture): boolean { return texture === this.tex; }
  bindForSubMesh(ub: UniformBuffer): void {
    ub.updateFloat4("carBeamArea", ...this.state.area);
    ub.updateFloat4("carBeamLevel", this.state.level, 0, 0, 0);
    ub.setTexture("carBeamTex", this.tex);
  }
  protected code(shaderType: string): PluginCode {
    if (shaderType !== "fragment") return null;
    const person = isPerson(this._material.name);
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: "uniform sampler2D carBeamTex;",
      // [/] matches the same line as the street lamps' and floodlights' patterns but is another key: Babylon joins code under one key.
      [`!${AFTER_LIGHTS.replace("/", "[/]")}`]: `${AFTER_LIGHTS}
        if (carBeamLevel.x > 0.001) {
          vec3 cbN = normalW;
          #ifndef HYPER
          ${person ? "cbN = normalize(cross(dFdx(vPositionW), dFdy(vPositionW))); if (dot(cbN, viewDirectionW) < 0.0) cbN = -cbN; // people's own normals all point up" : ""}
          #endif
          vec2 cbUv = (vPositionW.xz - carBeamArea.xy) * carBeamArea.z + 0.5;
          vec4 cb = cbUv.x > 0.0 && cbUv.x < 1.0 && cbUv.y > 0.0 && cbUv.y < 1.0 ? texture2D(carBeamTex, cbUv) : vec4(0.0);
          if (cb.a > 0.002) {
            float cbUp = vPositionW.y - carBeamArea.w - cb.b / cb.a;
            float cbHigh = (1.0 - smoothstep(${f(B.height[0])}, ${f(B.height[1])}, cbUp)) * smoothstep(-1.5, -0.5, cbUp);
            float cbFacing = max(0.0, ${f(person ? B.wrap : 0)} - dot(cbN.xz, cb.rg / cb.a) * ${f(person ? 1 - B.wrap : 1)});
            vec3 cbLight = ${rgb(B.color)} * (${f(B.strength)} * min(cb.a, 1.5) * carBeamLevel.x * cbHigh * cbFacing);
            #ifdef HYPER // hyperMaterial.ts tints lamp light for sodium lamps: this takes it back
            cbLight *= ${rgb(B.hyper)};
            #endif
            diffuseBase += cbLight;
          }
        }`,
    };
  }
}

/** Every car's beams seen from above, drawn from the same instances as the pools on the road but longer and wider. rg: which way the light goes, b: height of the road, a: strength, the first three times the strength so that beams add up. */
const vertexSource = `
precision highp float;
attribute vec3 position;
#include<instancesDeclaration>
uniform vec4 area;
varying vec2 vAt; varying vec2 vRay; varying float vUp;
void main(void) {
#ifdef INSTANCES
  vec3 p = world3.xyz + world0.xyz * position.x * ${f(B.wide)} + world2.xyz * position.z * ${f(B.reach)};
  vAt = position.xz;
  vRay = p.xz - world3.xz + world2.xz / max(0.001, length(world2.xz));
  vUp = p.y - area.w;
  gl_Position = vec4((p.xz - area.xy) * area.z * 2.0, 0.0, world3.w);
  if (world3.w < 0.5) gl_Position = vec4(2.0, 2.0, 0.0, 1.0); // a car whose beams are left out
#else
  gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
#endif
}`;
const fragmentSource = `
precision highp float;
varying vec2 vAt; varying vec2 vRay; varying float vUp;
void main(void) {
  float across = vAt.x / mix(${f(B.spread[0])}, ${f(B.spread[1])}, vAt.y);
  float a = exp(-across * across) * pow(max(0.0, 1.0 - vAt.y), ${f(B.fade)}) * smoothstep(0.5, 0.4, abs(vAt.x));
  gl_FragColor = vec4(normalize(vRay) * a, vUp * a, a);
}`;

/** The light of all headlights on walls and people: one small map round the camera, drawn once a frame after dark and read by their shaders. Costs one draw call however many cars there are. */
export class CarBeams {
  private readonly map: RenderTargetTexture;
  private readonly mat: ShaderMaterial;
  private readonly state: BeamState = { area: [0, 0, 1 / B.span, 0], level: 0 };

  constructor(private readonly scene: Scene, private readonly outdoors: () => boolean) {
    this.map = new RenderTargetTexture("carBeams", B.size, scene, { generateMipMaps: false, generateDepthBuffer: false, type: Constants.TEXTURETYPE_HALF_FLOAT, samplingMode: Texture.BILINEAR_SAMPLINGMODE });
    this.map.clearColor = new Color4(0, 0, 0, 0);
    this.map.wrapU = this.map.wrapV = Texture.CLAMP_ADDRESSMODE;
    this.map.noPrePassRenderer = true;
    this.mat = new ShaderMaterial("carBeams", scene, { vertexSource, fragmentSource }, { attributes: ["position"], uniforms: ["area"], needAlphaBlending: true });
    this.mat.alphaMode = Constants.ALPHA_ONEONE_ONEONE;
    this.mat.backFaceCulling = false;
    this.mat.disableDepthWrite = true;
    const attached = new Set<StandardMaterial>(), attach = (mat: unknown): void => {
      if (!(mat instanceof StandardMaterial) || attached.has(mat) || mat.disableLighting || !takesBeams(mat.name)) return;
      attached.add(mat);
      new CarBeamPlugin(mat, this.map, this.state);
    };
    scene.materials.forEach(attach);
    scene.onNewMaterialAddedObservable.add(attach);
  }

  /** pools: the instances to draw, one a car. Nothing is drawn by day (night 0) or indoors. */
  show(pools: Mesh, eye: Vector3, night: number): void {
    const list = this.scene.customRenderTargets, drawn = list.indexOf(this.map), on = night > 0 && this.outdoors() && pools.isEnabled();
    this.state.level = on ? night : 0;
    if (on !== drawn >= 0) { if (on) list.push(this.map); else list.splice(drawn, 1); }
    if (!on) return;
    if (!this.map.renderList?.length) { this.map.renderList = [pools]; this.map.setMaterialForRendering(pools, this.mat); }
    const texel = B.span / B.size, area = this.state.area; // whole texels, or the light would shimmer as the camera moves
    area[0] = Math.round(eye.x / texel) * texel; area[1] = Math.round(eye.z / texel) * texel; area[3] = eye.y;
    this.mat.setArray4("area", area);
  }
}
