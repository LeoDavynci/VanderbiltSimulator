import { RawTexture, Texture, type BaseTexture, type Scene, type StandardMaterial, type UniformBuffer } from "@babylonjs/core";
import { LatePlugin, type PluginCode, type PluginUniforms } from "./latePlugin";
import { CONFIG } from "../core/config";

export interface LampPoolMap {
  data: Uint8Array;
  width: number;
  height: number;
  minX: number;
  minZ: number;
  invSpanX: number;
  invSpanZ: number;
}

/** alpha is the ground pool opacity, light the strength of lamp light on walls, roofs and trees (0 by day), feet the player's x, y, z and shadow strength. */
export interface LampPoolState { alpha: number; light: number; feet: [number, number, number, number] }

/** One map per district the player can be in (campus, Lower Broadway), so neither loses detail to the empty miles between them. */
export interface DistrictMap<M extends LampPoolMap> { map: M; tex: RawTexture }

export interface LampLightMap extends LampPoolMap { minY: number; spanY: number }

export const isLampPoolMaterial = (name: string): boolean => /^(terrainMat|paths\d*|promenadePaths|brickPaths)$/.test(name);
export const isCharacterLampMaterial = (name: string): boolean => /^(avatar|crowd)$/.test(name);
export const isLampSurfaceMaterial = (name: string): boolean => /^(roofs|roofDetail|siteDetail|westEndTowerStone|foliage|broadway(Street|Blades|Signs\d*)|facadeMat_.+)$/.test(name);

/** Linear interpolation across normalized [distance, strength] falloff stops. */
export function poolFalloffAt(t: number, stops: readonly (readonly [number, number])[]): number {
  if (t <= 0) return stops[0]?.[1] ?? 0;
  if (t >= 1) return 0;
  for (let i = 1; i < stops.length; i++) {
    const [t1, v1] = stops[i]!;
    if (t <= t1) {
      const [t0, v0] = stops[i - 1]!;
      return t1 > t0 ? v0 + ((v1 - v0) * (t - t0)) / (t1 - t0) : v1;
    }
  }
  return 0;
}

/** Bake a single-channel world-space radial falloff map for all streetlights so ground and paths never clip against flat discs. */
export function bakeLampPoolMap(
  lamps: readonly { x: number; z: number }[],
  radius: number,
  stops: readonly (readonly [number, number])[],
  maxSize = 2048,
): LampPoolMap | null {
  if (!lamps.length || radius <= 0) return null;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const l of lamps) {
    if (l.x < minX) minX = l.x;
    if (l.x > maxX) maxX = l.x;
    if (l.z < minZ) minZ = l.z;
    if (l.z > maxZ) maxZ = l.z;
  }
  minX -= radius; maxX += radius; minZ -= radius; maxZ += radius;
  const spanX = maxX - minX, spanZ = maxZ - minZ;
  const scale = Math.min(1, maxSize / Math.max(spanX, spanZ));
  const width = Math.max(2, Math.ceil(spanX * scale));
  const height = Math.max(2, Math.ceil(spanZ * scale));
  const cellX = spanX / width, cellZ = spanZ / height;
  const acc = new Float32Array(width * height);
  const invR = 1 / radius;
  for (const l of lamps) {
    const x0 = Math.max(0, Math.floor((l.x - radius - minX) / cellX));
    const x1 = Math.min(width - 1, Math.floor((l.x + radius - minX) / cellX));
    const z0 = Math.max(0, Math.floor((l.z - radius - minZ) / cellZ));
    const z1 = Math.min(height - 1, Math.floor((l.z + radius - minZ) / cellZ));
    for (let iz = z0; iz <= z1; iz++) {
      const dz = minZ + (iz + 0.5) * cellZ - l.z;
      const row = iz * width;
      for (let ix = x0; ix <= x1; ix++) {
        const dx = minX + (ix + 0.5) * cellX - l.x;
        const t = Math.hypot(dx, dz) * invR;
        if (t >= 1) continue;
        const v = poolFalloffAt(t, stops);
        const idx = row + ix;
        const cur = acc[idx]!;
        acc[idx] = cur + v * (1 - cur);
      }
    }
  }
  const data = new Uint8Array(acc.length);
  for (let i = 0; i < acc.length; i++) data[i] = Math.round(Math.min(1, acc[i]!) * 255);
  return { data, width, height, minX, minZ, invSpanX: 1 / spanX, invSpanZ: 1 / spanZ };
}

export function createLampPoolTexture(scene: Scene, map: LampPoolMap): RawTexture {
  const tex = RawTexture.CreateLuminanceTexture(map.data, map.width, map.height, scene, false, false, Texture.BILINEAR_SAMPLINGMODE);
  tex.name = "lampPoolMap";
  tex.wrapU = tex.wrapV = Texture.CLAMP_ADDRESSMODE;
  return tex;
}

/** Projects smooth streetlight ground pools onto terrain and paths by world position, and lifts characters in lamp pools or shadows, before fog. */
export class LampPoolPlugin extends LatePlugin {
  constructor(
    mat: StandardMaterial,
    private maps: readonly DistrictMap<LampPoolMap>[],
    private here: () => number,
    private color: readonly [number, number, number],
    private state: LampPoolState,
    private mode: "ground" | "character" = "ground",
  ) {
    super(mat, "LampPool", 220, {});
    this._enable(true);
  }
  getClassName(): string { return "LampPoolPlugin"; }
  protected uniforms(): PluginUniforms {
    return {
      ubo: [
        { name: "lampPoolBounds", size: 4, type: "vec4" },
        { name: "lampPoolColor", size: 4, type: "vec4" },
        { name: "lampPoolFeet", size: 4, type: "vec4" },
      ],
      fragment: "uniform vec4 lampPoolBounds; uniform vec4 lampPoolColor; uniform vec4 lampPoolFeet;",
    };
  }
  getSamplers(samplers: string[]): void { samplers.push("lampPoolTex"); }
  getActiveTextures(textures: BaseTexture[]): void { textures.push(...this.maps.map((m) => m.tex)); }
  hasTexture(texture: BaseTexture): boolean { return this.maps.some((m) => m.tex === texture); }
  bindForSubMesh(ub: UniformBuffer): void {
    const { map, tex } = this.maps[this.here()] ?? this.maps[0]!;
    ub.updateFloat4("lampPoolBounds", map.minX, map.minZ, map.invSpanX, map.invSpanZ);
    ub.updateFloat4("lampPoolColor", this.color[0], this.color[1], this.color[2], this.state.alpha);
    ub.updateFloat4("lampPoolFeet", ...this.state.feet);
    ub.setTexture("lampPoolTex", tex);
  }
  protected code(shaderType: string): PluginCode {
    if (shaderType !== "fragment") return null;
    if (this.mode === "character") {
      const C = CONFIG.night.characters;
      const maxAlpha = Math.max(0.01, CONFIG.night.poolAlpha);
      return {
        CUSTOM_FRAGMENT_DEFINITIONS: "uniform sampler2D lampPoolTex;",
        CUSTOM_FRAGMENT_BEFORE_FOG: `
          #ifdef VERTEXCOLOR
          if (lampPoolColor.a > 0.001) {
            vec2 lpUv = (vPositionW.xz - lampPoolBounds.xy) * lampPoolBounds.zw;
            float lp = (lpUv.x >= 0.0 && lpUv.x <= 1.0 && lpUv.y >= 0.0 && lpUv.y <= 1.0) ? texture2D(lampPoolTex, lpUv).r : 0.0;
            float lpNight = clamp(lampPoolColor.a / ${maxAlpha.toFixed(3)}, 0.0, 1.0);
            float lpLit = smoothstep(${C.litStart.toFixed(3)}, ${C.litFull.toFixed(3)}, lp);
            vec3 lpTint = mix(vec3(${C.shadowTint.map((v) => v.toFixed(3)).join(", ")}), vec3(${C.litTint.map((v) => v.toFixed(3)).join(", ")}), lpLit);
            float lpLevel = mix(${C.shadowBrightness.toFixed(3)}, ${C.litBrightness.toFixed(3)}, lpLit);
            color.rgb = mix(color.rgb, max(color.rgb, vColor.rgb * lpTint * lpLevel), lpNight);
          }
          #endif`,
      };
    }
    const F = CONFIG.shadowFx.feet;
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: "uniform sampler2D lampPoolTex;",
      CUSTOM_FRAGMENT_BEFORE_FOG: `
        float lpFeet = 1.0 - smoothstep(0.0, ${F.radius.toFixed(3)}, distance(vPositionW.xz, lampPoolFeet.xz));
        color.rgb *= 1.0 - lampPoolFeet.w * lpFeet * clamp(1.0 - abs(lampPoolFeet.y - vPositionW.y) / ${F.fadeHeight.toFixed(3)}, 0.0, 1.0);
        #ifndef HYPER // LampLightPlugin lights the ground there, with a real angle and distance
        if (lampPoolColor.a > 0.001) {
          vec2 lpUv = (vPositionW.xz - lampPoolBounds.xy) * lampPoolBounds.zw;
          if (lpUv.x >= 0.0 && lpUv.x <= 1.0 && lpUv.y >= 0.0 && lpUv.y <= 1.0) {
            float lp = texture2D(lampPoolTex, lpUv).r;
            float lpUp = smoothstep(0.0, 0.35, max(normalW.y, 0.0));
            color.rgb += lampPoolColor.rgb * (lp * lpUp * lampPoolColor.a);
          }
        }
        #endif`,
    };
  }
}

/**
 * Bake the light of every lamp into one RGBA map: direction to the lamps (x, z), combined strength, and globe height.
 * The direction is a weighted mean, so it is shorter than 1 where lamps face each other. The shader spreads that part over every side.
 */
export function bakeLampLightMap(lamps: readonly { x: number; y: number; z: number }[], range: number, maxSize: number): LampLightMap | null {
  const base = bakeLampPoolMap(lamps, range, [[0, 1], [1, 0]], maxSize);
  if (!base) return null;
  const { width, height, minX, minZ } = base;
  const cellX = 1 / (base.invSpanX * width), cellZ = 1 / (base.invSpanZ * height);
  let minY = Infinity, maxY = -Infinity;
  for (const l of lamps) { minY = Math.min(minY, l.y); maxY = Math.max(maxY, l.y); }
  const spanY = Math.max(1, maxY - minY);
  const sum = new Float32Array(width * height * 4); // weighted direction x, z, globe height, weight
  for (const l of lamps) {
    const x0 = Math.max(0, Math.floor((l.x - range - minX) / cellX)), x1 = Math.min(width - 1, Math.floor((l.x + range - minX) / cellX));
    const z0 = Math.max(0, Math.floor((l.z - range - minZ) / cellZ)), z1 = Math.min(height - 1, Math.floor((l.z + range - minZ) / cellZ));
    for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) {
      const dx = l.x - (minX + (ix + 0.5) * cellX), dz = l.z - (minZ + (iz + 0.5) * cellZ), d = Math.hypot(dx, dz);
      if (d >= range) continue;
      const w = 1 - d / range, i = (iz * width + ix) * 4, inv = d > 1e-4 ? w / d : 0;
      sum[i]! += dx * inv; sum[i + 1]! += dz * inv; sum[i + 2]! += ((l.y - minY) / spanY) * w; sum[i + 3]! += w;
    }
  }
  const data = new Uint8Array(sum.length);
  for (let i = 0; i < sum.length; i += 4) {
    const w = sum[i + 3]! || 1;
    data[i] = Math.round((sum[i]! / w * 0.5 + 0.5) * 255);
    data[i + 1] = Math.round((sum[i + 1]! / w * 0.5 + 0.5) * 255);
    data[i + 2] = base.data[i / 4]!;
    data[i + 3] = Math.round((sum[i + 2]! / w) * 255);
  }
  return { ...base, data, minY, spanY };
}

export function createLampLightTexture(scene: Scene, map: LampLightMap): RawTexture {
  const tex = RawTexture.CreateRGBATexture(map.data, map.width, map.height, scene, false, false, Texture.BILINEAR_SAMPLINGMODE);
  tex.name = "lampLightMap";
  tex.wrapU = tex.wrapV = Texture.CLAMP_ADDRESSMODE;
  return tex;
}

/** The Babylon shader line right after its light loop. Lamp light joins diffuseBase there, so it shades like any other light. */
export const AFTER_LIGHTS = "aggShadow=aggShadow/numLights;";

/** Lights walls, roofs and trees from the baked map of all streetlights. */
export class LampLightPlugin extends LatePlugin {
  constructor(mat: StandardMaterial, private maps: readonly DistrictMap<LampLightMap>[], private here: () => number, private state: LampPoolState) {
    super(mat, "LampLight", 215, {});
    this._enable(true);
  }
  getClassName(): string { return "LampLightPlugin"; }
  protected uniforms(): PluginUniforms {
    return {
      ubo: [{ name: "lampLightBounds", size: 4, type: "vec4" }, { name: "lampLightLevel", size: 4, type: "vec4" }],
      fragment: "uniform vec4 lampLightBounds; uniform vec4 lampLightLevel;",
    };
  }
  getSamplers(samplers: string[]): void { samplers.push("lampLightTex"); }
  getActiveTextures(textures: BaseTexture[]): void { textures.push(...this.maps.map((m) => m.tex)); }
  hasTexture(texture: BaseTexture): boolean { return this.maps.some((m) => m.tex === texture); }
  bindForSubMesh(ub: UniformBuffer): void {
    const { map, tex } = this.maps[this.here()] ?? this.maps[0]!;
    ub.updateFloat4("lampLightBounds", map.minX, map.minZ, map.invSpanX, map.invSpanZ);
    ub.updateFloat4("lampLightLevel", map.minY, map.spanY, this.state.light, 0);
    ub.setTexture("lampLightTex", tex);
  }
  protected code(shaderType: string): PluginCode {
    if (shaderType !== "fragment") return null;
    const { range, intensity, color } = CONFIG.lamps.local;
    const R = range.toFixed(2);
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: "uniform sampler2D lampLightTex;",
      // Same falloff as a Babylon point light: linear to zero at the range, times the surface angle.
      [`!${AFTER_LIGHTS}`]: `${AFTER_LIGHTS}
        if (lampLightLevel.z > 0.001) {
          vec2 llUv = (vPositionW.xz - lampLightBounds.xy) * lampLightBounds.zw;
          if (llUv.x >= 0.0 && llUv.x <= 1.0 && llUv.y >= 0.0 && llUv.y <= 1.0) {
            vec4 ll = texture2D(lampLightTex, llUv);
            float llAcross = (1.0 - ll.b) * ${R};
            float llUp = lampLightLevel.x + ll.a * lampLightLevel.y - vPositionW.y;
            vec2 llDir = ll.rg * 2.0 - 1.0;
            float llDist = max(0.01, length(vec2(llAcross, llUp)));
            float llFall = max(0.0, 1.0 - llDist / ${R});
            float llSpread = 0.5 * max(0.0, 1.0 - length(llDir)); // lamps on opposite sides light both faces
            float llFacing = (max(0.0, dot(normalW, vec3(llDir.x * llAcross, llUp, llDir.y * llAcross))) + llSpread * llAcross) / llDist;
            #ifdef HYPER
            hyLampDir = normalize(vec3(llDir.x * llAcross, llUp, llDir.y * llAcross)); // for the glint in hyperMaterial.ts
            #endif
            diffuseBase += vec3(${color.map((c) => c.toFixed(3)).join(", ")}) * (${intensity.toFixed(3)} * lampLightLevel.z * llFall * llFacing);
          }
        }`,
    };
  }
}
