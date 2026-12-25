import { type BaseTexture, Color3, Constants, DynamicTexture, type Mesh, MeshBuilder, RawTexture, type Scene, StandardMaterial, Texture, type UniformBuffer } from "@babylonjs/core";
import { FLOOD_FIELDS, FLOOD_TOWERS } from "../../shared/floodlights";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import type { Colliders } from "../props/colliders";
import { writeMatrix } from "../props/instanceLod";
import { InstanceSet } from "../props/instanceSet";
import { aimPoint, bakeFloodMap, type FloodHead } from "./floodMap";
import { isHyper } from "./hyperMaterial";
import { AFTER_LIGHTS, isCharacterLampMaterial, isLampPoolMaterial, isLampSurfaceMaterial, type LampPoolMap } from "./lampPoolMap";
import { LatePlugin, type PluginCode, type PluginUniforms } from "./latePlugin";

// The floodlights of the sports fields: towers with real banks of lamps, and their light on whatever stands on or beside the fields.

const F = CONFIG.floodlights;
type Box = [x: number, y: number, z: number, yaw: number, sx: number, sy: number, sz: number, pitch?: number];

/** Things on and round the fields that the street lamps leave alone. */
const isFieldMaterial = (name: string): boolean => /^(floodSteel|grassMat|barkMat|windows|siteProps|streetProps|basketball|basketballHoop.*|football|avatar.*)$/.test(name);
export const takesFloodlight = (name: string): boolean => isLampPoolMaterial(name) || isLampSurfaceMaterial(name) || isCharacterLampMaterial(name) || isFieldMaterial(name);

export interface FloodState { level: number } // 0 by day, 1 with the floodlights on

/** Adds the baked floodlight to a material's own light sum, so grass, seats and people keep their colors and shading. */
export class FloodlightPlugin extends LatePlugin {
  constructor(mat: StandardMaterial, private tex: RawTexture, private map: LampPoolMap, private state: FloodState) {
    super(mat, "Floodlight", 216, {});
    this._enable(true);
  }
  getClassName(): string { return "FloodlightPlugin"; }
  protected uniforms(): PluginUniforms {
    return {
      ubo: [{ name: "floodBounds", size: 4, type: "vec4" }, { name: "floodLevel", size: 4, type: "vec4" }],
      fragment: "uniform vec4 floodBounds; uniform vec4 floodLevel;",
    };
  }
  getSamplers(samplers: string[]): void { samplers.push("floodTex"); }
  getActiveTextures(textures: BaseTexture[]): void { textures.push(this.tex); }
  hasTexture(texture: BaseTexture): boolean { return texture === this.tex; }
  bindForSubMesh(ub: UniformBuffer): void {
    ub.updateFloat4("floodBounds", this.map.minX, this.map.minZ, this.map.invSpanX, this.map.invSpanZ);
    ub.updateFloat4("floodLevel", this.state.level * F.intensity * F.peak, 0, 0, 0);
    ub.setTexture("floodTex", this.tex);
  }
  protected code(shaderType: string): PluginCode {
    if (shaderType !== "fragment") return null;
    const light = F.color.map((c) => c.toFixed(3)).join(", ");
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: "uniform sampler2D floodTex;",
      // [;] matches the same line as LampLightPlugin's pattern but is another key: Babylon joins code under one key, which would repeat the line.
      [`!${AFTER_LIGHTS.replace(";", "[;]")}`]: `${AFTER_LIGHTS}
        if (floodLevel.x > 0.001) {
          vec2 flUv = (vPositionW.xz - floodBounds.xy) * floodBounds.zw;
          if (flUv.x > 0.0 && flUv.x < 1.0 && flUv.y > 0.0 && flUv.y < 1.0) {
            vec4 fl = texture2D(floodTex, flUv);
            vec3 flDir = vec3(fl.r * 2.0 - 1.0, max(fl.a, 0.3), fl.g * 2.0 - 1.0);
            float flSpread = max(0.0, 1.0 - length(flDir)); // towers on opposite sides light both faces
            // Level ground gets the baked strength; what faces the lamps gets a little more.
            float flFacing = min(${F.maxFacing.toFixed(2)}, (max(0.0, dot(normalW, flDir)) + flSpread * (1.0 - abs(normalW.y))) / flDir.y);
            vec3 flLight = vec3(${light}) * (floodLevel.x * fl.b * flFacing);
            #ifdef HYPER // hyperMaterial.ts squares lamp light and tints it for sodium lamps: this takes both back
            flLight *= vec3(${F.hyper.tint.map((c) => c.toFixed(3)).join(", ")}) * mix(1.0, ${F.hyper.paleMul.toFixed(3)}, smoothstep(0.3, 0.7, dot(baseColor.rgb, vec3(0.3, 0.59, 0.11))));
            #else
            flLight *= mix(1.0, ${F.paleMul.toFixed(3)}, smoothstep(0.55, 0.9, min(baseColor.r, min(baseColor.g, baseColor.b))));
            #endif
            diffuseBase += flLight;
          }
        }`,
    };
  }
}

/** Soft round glow, drawn over each lit bank. */
function haloMaterial(scene: Scene): StandardMaterial {
  const size = 64, tex = new DynamicTexture("floodHalo", size, scene, true), ctx = tex.getContext() as CanvasRenderingContext2D;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [at, v] of F.halo.stops) { const c = Math.round(v * 255); g.addColorStop(at, `rgb(${c},${c},${Math.min(255, Math.round(c * 1.06))})`); }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  tex.update();
  const mat = new StandardMaterial("floodHalo", scene);
  mat.disableLighting = true;
  mat.fogEnabled = false; // fog would show the corners of the square
  mat.emissiveTexture = tex;
  mat.metadata = { glow: F.glow, nightOnly: true };
  mat.alphaMode = Constants.ALPHA_ADD;
  mat.alpha = 0.999; // blended
  mat.disableDepthWrite = true;
  mat.backFaceCulling = false;
  return mat;
}

export function loadFloodlights(scene: Scene, heightAt: (x: number, z: number) => number, colliders: Colliders, outdoors: () => boolean, surfaceLights: boolean): { system: System; sets: InstanceSet[] } {
  const masts: Box[] = [], arms: Box[] = [], lamps: Box[] = [], halos: Box[] = [], heads: FloodHead[] = [];
  const L = F.lamp;
  for (const t of FLOOD_TOWERS) {
    const foot = heightAt(t.x, t.z), top = t.topY ?? foot + t.top!, bank = (t.rows.length - 1) * L.rowGap;
    const r = top - foot > F.mast.tallFrom ? F.mast.tallR : F.mast.r;
    masts.push([t.x, foot - F.mast.sink, t.z, 0, r, top - foot + F.mast.sink, r]);
    colliders.add({ x: t.x, z: t.z, r, y0: foot, h: top - foot });
    t.lights.forEach((name) => {
      const { outline } = FLOOD_FIELDS.find((f) => f.name === name)!, aim = aimPoint(outline, t.x, t.z);
      const drop = top - bank / 2 - heightAt(...aim), dx = aim[0] - t.x, dz = aim[1] - t.z;
      const yaw = Math.atan2(dx, dz), sin = Math.sin(yaw), cos = Math.cos(yaw), pitch = -Math.atan2(drop, Math.hypot(dx, dz));
      heads.push({ x: t.x, z: t.z, height: drop, field: name, aim });
      t.rows.forEach((count, row) => {
        const y = top - row * L.rowGap;
        arms.push([t.x + sin * r, y, t.z + cos * r, yaw, (count - 1) * L.gap + L.size[0], L.arm, L.arm]);
        for (let i = 0; i < count; i++) {
          const side = (i - (count - 1) / 2) * L.gap, out = r + L.out;
          lamps.push([t.x + cos * side + sin * out, y + L.lift, t.z - sin * side + cos * out, yaw + side * L.fan, ...L.size, pitch]);
        }
      });
      const out = r + L.out + F.halo.ahead;
      halos.push([t.x + sin * out, top - bank / 2, t.z + cos * out, yaw, F.halo.size + bank, F.halo.size + bank, 1]);
    });
  }

  const steel = new StandardMaterial("floodSteel", scene);
  steel.specularColor = Color3.Black();
  const lens = new StandardMaterial("floodLens", scene);
  lens.specularColor = Color3.Black();
  lens.metadata = { glow: F.glow, nightOnly: true }; // Lighting raises the emissive after dark
  const set = (mesh: Mesh, mat: StandardMaterial, boxes: readonly Box[], color: readonly number[], billboardLast = false): InstanceSet => {
    const matrices = new Float32Array(boxes.length * 16), colors = new Float32Array(boxes.length * 4);
    boxes.forEach((b, i) => { writeMatrix(matrices, i, ...b); colors.set([...color, 1], i * 4); });
    mesh.material = mat;
    // cosHalf -1: never dropped for being behind the camera, since a mast's foot can be out of view while its lamps are not.
    return new InstanceSet(scene, [mesh], matrices, colors, { farDist: [F.far], nearRadius: F.far, cosHalf: -1, refillSec: CONFIG.props.refillSec, billboardLast });
  };
  const mast = MeshBuilder.CreateCylinder("floodMast", { height: 1, diameterTop: 1.3, diameterBottom: 2, tessellation: 8 }, scene);
  mast.position.y = 0.5;
  mast.bakeCurrentTransformIntoVertices();
  const glass = MeshBuilder.CreatePlane("floodGlass", { width: 0.88, height: 0.84 }, scene);
  glass.rotation.y = Math.PI; // a plane faces -z, the lamps face +z
  glass.position.z = 0.52;
  glass.bakeCurrentTransformIntoVertices();
  const sets = [
    set(mast, steel, masts, F.steel),
    set(MeshBuilder.CreateBox("floodArm", { size: 1 }, scene), steel, arms, F.steel),
    set(MeshBuilder.CreateBox("floodLamp", { size: 1 }, scene), steel, lamps, F.housing),
    set(glass, lens, lamps, F.lens),
    set(MeshBuilder.CreatePlane("floodHalo", { size: 1 }, scene), haloMaterial(scene), halos, [1, 1, 1], true),
  ];

  const state: FloodState = { level: 0 };
  let detach = (): void => {};
  if (surfaceLights) {
    const map = bakeFloodMap(FLOOD_FIELDS, heads);
    const tex = RawTexture.CreateRGBATexture(map.data, map.width, map.height, scene, false, false, Texture.BILINEAR_SAMPLINGMODE);
    tex.name = "floodMap";
    tex.wrapU = tex.wrapV = Texture.CLAMP_ADDRESSMODE;
    const attached = new Set<StandardMaterial>();
    const attach = (mat: unknown): void => {
      if (!(mat instanceof StandardMaterial) || attached.has(mat) || mat.disableLighting || !(isHyper(scene) || takesFloodlight(mat.name))) return; // Hyper lights everything, as with the street lamps
      attached.add(mat);
      new FloodlightPlugin(mat, tex, map, state);
    };
    scene.materials.forEach(attach);
    const observer = scene.onNewMaterialAddedObservable.add(attach);
    detach = () => { scene.onNewMaterialAddedObservable.remove(observer); tex.dispose(); };
  }
  const halo = sets[4]!.levels[0]!;
  return {
    sets,
    system: {
      update: (dt) => {
        sets.forEach((s) => s.update(dt));
        const level = lens.emissiveColor.r / F.glow[0];
        halo.setEnabled(level > 0);
        state.level = outdoors() ? Math.min(1, level) : 0;
      },
      dispose: () => { sets.forEach((s) => s.dispose()); detach(); },
    },
  };
}
