import { MaterialPluginBase, RawTexture, Texture, type BaseTexture, type Scene, type StandardMaterial, type UniformBuffer } from "@babylonjs/core";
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

export interface LampPoolState { alpha: number }

export const isLampPoolMaterial = (name: string): boolean => /^(terrainMat|paths\d*|promenadePaths|brickPaths)$/.test(name);
export const isCharacterLampMaterial = (name: string): boolean => /^(avatar|crowd)$/.test(name);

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
export class LampPoolPlugin extends MaterialPluginBase {
  constructor(
    mat: StandardMaterial,
    private tex: RawTexture,
    private map: LampPoolMap,
    private color: readonly [number, number, number],
    private state: LampPoolState,
    private mode: "ground" | "character" = "ground",
  ) {
    super(mat, "LampPool", 220, {});
    this._enable(true);
  }
  getClassName(): string { return "LampPoolPlugin"; }
  getUniforms(): { ubo: { name: string; size: number; type: string }[]; fragment: string } {
    return {
      ubo: [
        { name: "lampPoolBounds", size: 4, type: "vec4" },
        { name: "lampPoolColor", size: 4, type: "vec4" },
      ],
      fragment: "uniform vec4 lampPoolBounds; uniform vec4 lampPoolColor;",
    };
  }
  getSamplers(samplers: string[]): void { samplers.push("lampPoolTex"); }
  getActiveTextures(textures: BaseTexture[]): void { textures.push(this.tex); }
  hasTexture(texture: BaseTexture): boolean { return texture === this.tex; }
  bindForSubMesh(ub: UniformBuffer): void {
    ub.updateFloat4("lampPoolBounds", this.map.minX, this.map.minZ, this.map.invSpanX, this.map.invSpanZ);
    ub.updateFloat4("lampPoolColor", this.color[0], this.color[1], this.color[2], this.state.alpha);
    ub.setTexture("lampPoolTex", this.tex);
  }
  getCustomCode(shaderType: string): { [point: string]: string } | null {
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
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: "uniform sampler2D lampPoolTex;",
      CUSTOM_FRAGMENT_BEFORE_FOG: `
        if (lampPoolColor.a > 0.001) {
          vec2 lpUv = (vPositionW.xz - lampPoolBounds.xy) * lampPoolBounds.zw;
          if (lpUv.x >= 0.0 && lpUv.x <= 1.0 && lpUv.y >= 0.0 && lpUv.y <= 1.0) {
            float lp = texture2D(lampPoolTex, lpUv).r;
            float lpUp = smoothstep(0.0, 0.35, max(normalW.y, 0.0));
            color.rgb += lampPoolColor.rgb * (lp * lpUp * lampPoolColor.a);
          }
        }`,
    };
  }
}
