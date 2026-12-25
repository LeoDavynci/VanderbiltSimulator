import { Effect, Mesh, MeshBuilder, Scene, ShaderMaterial, Vector2, Vector3, Vector4 } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { MOON_DIR, twilightGradient, type CloudLook, type Rgb, type SkyState } from "./sky";
import { HYPER_SKY } from "./hyperSky";
import { starVisibility } from "./nightMath";

const K = CONFIG.sky;
const N = CONFIG.night;
const G = CONFIG.twilight.gradient;
const C = CONFIG.clouds;
const V = C.volume;
const HS = CONFIG.hyper.sky;
const glslRgb = (rgb: Readonly<Rgb>) => `vec3(${rgb.map((v) => v.toFixed(3)).join(", ")})`;

Effect.ShadersStore["skyDomeVertexShader"] = `
precision highp float;
attribute vec3 position;
uniform mat4 worldViewProjection;
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = worldViewProjection * vec4(position, 1.0);
}`;

/** The aura farm's moon, drawn over the clouds so nothing hides it. noise: the shader's own fbm, for the grey seas. */
const bigMoonGlsl = (noise: string): string => `
  if (bigMoon.y > 0.0) {
    float away = acos(clamp(dot(d, bigMoonDir), -1.0, 1.0)) / bigMoon.x; // 1 at the rim
    vec3 on = (d - bigMoonDir) / bigMoon.x;
    vec3 face = ${glslRgb(CONFIG.auraFarm.moon.color)} * (1.0 - 0.3 * smoothstep(0.42, 0.62, ${noise}(vec2(on.x + on.z, on.y) * 1.8 + 7.0)));
    float up = smoothstep(-0.01, 0.0, d.y) * bigMoon.y;
    col += face * exp(-max(away - 1.0, 0.0) * 2.2) * 0.16 * up;
    col = mix(col, face, (1.0 - smoothstep(0.985, 1.0, away)) * up);
  }
`;

Effect.ShadersStore["skyDomeFragmentShader"] = `
precision highp float;
varying vec3 vDir;
uniform vec3 horizon;
uniform vec3 zenith;
uniform vec3 sunDir;
uniform vec3 sunColor;
uniform vec2 twilight;
uniform float discPower;
uniform float haloPower;
uniform float haloStrength;
uniform float time;
uniform vec3 cloudLight;
uniform vec3 cloudShade;
uniform float cloudOpacity;
uniform float cloudScale;
uniform vec2 cloudWind;
uniform float cloudCoverage;
uniform float cloudSoft;
uniform vec2 cloudFade;
uniform vec3 cameraPosition;
uniform float starAmt;
uniform vec4 starCfg; // cell, density, brightness, twinkle speed
uniform vec3 moonDir;
uniform vec3 moonColor;
uniform vec3 moonCfg; // disc cosine, halo power, halo strength
uniform float moonAmt;
uniform vec3 bigMoonDir;
uniform vec2 bigMoon; // disc radius in radians, amount
#ifdef LINEAR_SKY
uniform float overcast;
uniform float inProbe; // 1 while the sky draws into the reflection cube, which leaves the sun disc out: the sun lights surfaces directly
${HYPER_SKY}
vec3 lin(vec3 c) { return pow(max(c, 0.0), vec3(2.2)); }
#define CLOUD_STEPS ${HS.clouds.steps}
#else
#define CLOUD_STEPS ${V.steps}
#endif
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float a = 0.5, v = 0.0;
  for (int i = 0; i < 4; i++) { v += a * vnoise(p); p = p * 2.03 + 17.0; a *= 0.5; }
  return v;
}
float cloudVolume(vec2 p, float height) {
  float n = fbm(p);
  #ifdef LINEAR_SKY
  n += (vnoise(p * 21.0 + height * 5.0) + 0.5 * vnoise(p * 47.0 - height * 9.0) - 0.75) * ${HS.clouds.detail.toFixed(3)} * (0.35 + height); // torn, wispy tops
  #endif
  float threshold = 1.0 - cloudCoverage;
  float top = clamp(0.28 + (n - threshold) * 3.5, 0.15, 1.0);
  float base = smoothstep(0.0, 0.22, height);
  return smoothstep(threshold - cloudSoft, threshold + cloudSoft, n)
    * base * (1.0 - smoothstep(top - 0.15, top, height));
}
float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
void main() {
  vec3 d = normalize(vDir);
  float h = max(d.y, 0.0);
  vec3 col = mix(horizon, zenith, pow(h, mix(0.55, ${G.heightPower.toFixed(3)}, twilight.x)));
  // Keep the exact horizon in the shared fog color while tinting the air above it by solar bearing.
  float bearing = dot(d.xz, sunDir.xz) / max(length(d.xz) * length(sunDir.xz), 0.001);
  float lowSky = smoothstep(0.0, 0.05, h) * (1.0 - smoothstep(0.05, ${G.glowHeight.toFixed(3)}, h));
  float sunward = twilight.x * lowSky * smoothstep(-0.15, 1.0, bearing);
  col = mix(col, ${glslRgb(G.sunward)}, sunward * ${G.glowStrength.toFixed(3)});
  col = mix(col, zenith, twilight.x * lowSky * smoothstep(0.0, 1.0, -bearing) * ${G.coolStrength.toFixed(3)});
  // The antisolar pink band sits above the rising blue-gray shadow.
  float opposite = twilight.y * smoothstep(0.15, 1.0, -bearing) * smoothstep(0.0, 0.04, h);
  float beltHeight = ${G.beltHeight.toFixed(3)} + max(0.0, -sunDir.y) * ${G.beltRise.toFixed(3)};
  float shadow = 1.0 - smoothstep(beltHeight * 0.4, beltHeight, h);
  float belt = 1.0 - smoothstep(0.0, ${G.beltHalfWidth.toFixed(3)}, abs(h - beltHeight));
  col = mix(col, ${glslRgb(G.shadow)}, opposite * shadow * ${G.shadowStrength.toFixed(3)});
  col = mix(col, ${glslRgb(G.belt)}, opposite * belt * ${G.beltStrength.toFixed(3)});
  float s = max(dot(d, sunDir), 0.0);
  #ifdef LINEAR_SKY
  // Rain and snow close the clear sky with the weather's own grey. After dark only the night colors are left.
  vec3 painted = lin(mix(horizon, zenith, pow(h, 0.55)));
  float grey = dot(painted, vec3(0.3, 0.59, 0.11));
  vec3 closed = max(grey, 0.0) * vec3(0.96, 1.0, 1.05) * (1.9 + 1.7 * h); // an overcast sky is grey and brightest overhead
  col = mix(hyAtmosphere(normalize(vec3(d.x, h + 0.004, d.z)), sunDir) + painted * ${HS.night.toFixed(3)} * smoothstep(0.02, -0.2, sunDir.y), closed, overcast);
  col += lin(sunColor) * smoothstep(0.99996, 0.999985, s) * ${HS.disc.toFixed(1)} * (1.0 - inProbe) * (1.0 - overcast);
  #else
  col += sunColor * (pow(s, discPower) * 3.0 + pow(s, haloPower) * haloStrength);
  #endif
  if (starAmt > 0.01 && d.y > ${N.starMinY.toFixed(3)}) {
    // Stars: one jittered point per cell of a grid over the direction, stretched flatter toward the horizon.
    vec3 g = d * starCfg.x;
    vec3 id = floor(g);
    vec3 f = fract(g) - 0.5;
    float r = hash3(id);
    if (r < starCfg.y) {
      vec3 off = (vec3(hash3(id + 1.7), hash3(id + 5.3), hash3(id + 9.1)) - 0.5) * 0.6;
      float dist = length(f - off);
      float tw = 0.65 + 0.35 * sin(time * starCfg.w + r * 80.0);
      float b = smoothstep(0.16, 0.0, dist) * tw * (0.5 + r / starCfg.y * 0.5);
      col += vec3(0.85, 0.9, 1.0) * b * starCfg.z * starAmt * smoothstep(0.03, 0.25, d.y);
    }
  }
  if (moonAmt > 0.01) {
    float m = max(dot(d, moonDir), 0.0);
    float disc = smoothstep(moonCfg.x, moonCfg.x + 0.00015, m);
    col = mix(col, moonColor * 1.6, disc * moonAmt);
    col += moonColor * pow(m, moonCfg.y) * moonCfg.z * moonAmt;
  }
  if (cloudOpacity > 0.01 && d.y > cloudFade.x) {
    float fade = cloudOpacity * smoothstep(cloudFade.x, cloudFade.y, h);
    vec2 drift = cloudWind * time;
    float warmth = twilight.x * smoothstep(-0.1, 1.0, bearing);
    vec3 light = mix(cloudLight, cloudLight.r * vec3(1.0, 0.65, 0.45), warmth * 0.38);
    vec3 shade = cloudShade * 0.80;
    #ifdef LINEAR_SKY
    // Lit by the same sun and sky as the ground, brighter toward the sun where light passes through the edges.
    float day = smoothstep(-0.12, 0.12, sunDir.y);
    vec3 sunThrough = skSunThrough(vec3(0.0, skR + 1500.0, 0.0), sunDir);
    light = mix(lin(cloudLight), sunThrough * ${HS.cloudSun.toFixed(2)} * (1.0 + 1.6 * pow(s, 12.0)), day * (1.0 - overcast));
    shade = mix(lin(cloudShade * 0.8), (col * 0.6 + 0.18 * day) * ${HS.cloudShade.toFixed(2)}, day * (1.0 - overcast));
    #endif

    // Thin high clouds still fit a single plane. The lower clouds have depth and camera parallax.
    vec2 high = d.xz / (h + 0.20) * vec2(${C.wisps.stretch.map(v => v.toFixed(2)).join(", ")});
    float wisps = smoothstep(${C.wisps.threshold[0]}, ${C.wisps.threshold[1]}, fbm(high + drift * ${C.wisps.drift} + 19.0));
    col = mix(col, light, wisps * fade * ${C.wisps.opacity});

    float rayStart = (${V.base.toFixed(1)} - cameraPosition.y) / h;
    float rayLength = ${V.thickness.toFixed(1)} / h;
    vec2 origin = (cameraPosition.xz + d.xz * rayStart) * (cloudScale / ${V.base.toFixed(1)}) + drift;
    vec2 traverse = d.xz * rayLength * (cloudScale / ${V.base.toFixed(1)});
    vec3 scatter = vec3(0.0);
    float transmission = 1.0;
    // Offset the samples per direction so the fixed march does not leave visible layers.
    float offset = 0.2 + 0.6 * hash(floor(d.xz * 512.0));
    for (int i = 0; i < CLOUD_STEPS; i++) {
      float height = (float(i) + offset) / float(CLOUD_STEPS);
      vec2 p = origin + traverse * height;
      float density = cloudVolume(p, height);
      if (density > 0.001) {
        float lightDensity = cloudVolume(p + sunDir.xz * ${V.sunStep}, height + 0.18);
        float lit = clamp(0.72 + height * 0.2 - lightDensity * 0.61, 0.0, 1.0);
        float alpha = 1.0 - exp(-density * ${V.extinction.toFixed(3)} / float(CLOUD_STEPS) / max(h, 0.40));
        scatter += transmission * alpha * mix(shade, light, lit);
        transmission *= 1.0 - alpha;
        if (transmission < 0.035) break;
      }
    }
    // Distant clouds blend into the horizon haze before individual march samples separate.
    float volumeFade = fade * smoothstep(${V.horizonFade[0]}, ${V.horizonFade[1]}, h);
    col = col * (1.0 - (1.0 - transmission) * volumeFade) + scatter * volumeFade;
    #ifndef LINEAR_SKY
    col += sunColor * pow(s, haloPower) * (1.0 - transmission) * 0.15 * volumeFade;
    #endif
  }
  #ifdef LINEAR_SKY
  col = mix(col, closed * (0.86 + 0.28 * fbm(d.xz / (h + 0.25) * 1.5 + cloudWind * time * 2.0)), overcast * 0.85); // one low lid of cloud
  #endif
${bigMoonGlsl("fbm")}  gl_FragColor = vec4(col, 1.0);
}`;

// Mobile variant: replaces the 10-step volumetric raymarch with a single flat cloud layer to cut fragment ALU cost.
Effect.ShadersStore["skyDomeSimpleFragmentShader"] = `
precision mediump float;
varying vec3 vDir;
uniform vec3 horizon;
uniform vec3 zenith;
uniform vec3 sunDir;
uniform vec3 sunColor;
uniform vec2 twilight;
uniform float discPower;
uniform float haloPower;
uniform float haloStrength;
uniform float time;
uniform vec3 cloudLight;
uniform vec3 cloudShade;
uniform float cloudOpacity;
uniform float cloudScale;
uniform vec2 cloudWind;
uniform float cloudCoverage;
uniform float cloudSoft;
uniform vec2 cloudFade;
uniform float starAmt;
uniform vec4 starCfg;
uniform vec3 moonDir;
uniform vec3 moonColor;
uniform vec3 moonCfg;
uniform float moonAmt;
uniform vec3 bigMoonDir;
uniform vec2 bigMoon; // disc radius in radians, amount
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm2(vec2 p) {
  return 0.66 * vnoise(p) + 0.34 * vnoise(p * 2.07 + 17.0);
}
float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
void main() {
  vec3 d = normalize(vDir);
  float h = max(d.y, 0.0);
  vec3 col = mix(horizon, zenith, pow(h, mix(0.55, ${G.heightPower.toFixed(3)}, twilight.x)));
  float bearing = dot(d.xz, sunDir.xz) / max(length(d.xz) * length(sunDir.xz), 0.001);
  float lowSky = smoothstep(0.0, 0.05, h) * (1.0 - smoothstep(0.05, ${G.glowHeight.toFixed(3)}, h));
  float sunward = twilight.x * lowSky * smoothstep(-0.15, 1.0, bearing);
  col = mix(col, ${glslRgb(G.sunward)}, sunward * ${G.glowStrength.toFixed(3)});
  col = mix(col, zenith, twilight.x * lowSky * smoothstep(0.0, 1.0, -bearing) * ${G.coolStrength.toFixed(3)});
  float opposite = twilight.y * smoothstep(0.15, 1.0, -bearing) * smoothstep(0.0, 0.04, h);
  float beltHeight = ${G.beltHeight.toFixed(3)} + max(0.0, -sunDir.y) * ${G.beltRise.toFixed(3)};
  float shadow = 1.0 - smoothstep(beltHeight * 0.4, beltHeight, h);
  float belt = 1.0 - smoothstep(0.0, ${G.beltHalfWidth.toFixed(3)}, abs(h - beltHeight));
  col = mix(col, ${glslRgb(G.shadow)}, opposite * shadow * ${G.shadowStrength.toFixed(3)});
  col = mix(col, ${glslRgb(G.belt)}, opposite * belt * ${G.beltStrength.toFixed(3)});
  float s = max(dot(d, sunDir), 0.0);
  col += sunColor * (pow(s, discPower) * 3.0 + pow(s, haloPower) * haloStrength);
  if (starAmt > 0.01 && d.y > ${N.starMinY.toFixed(3)}) {
    vec3 g = d * starCfg.x;
    vec3 id = floor(g);
    vec3 f = fract(g) - 0.5;
    float r = hash3(id);
    if (r < starCfg.y) {
      vec3 off = (vec3(hash3(id + 1.7), hash3(id + 5.3), hash3(id + 9.1)) - 0.5) * 0.6;
      float tw = 0.65 + 0.35 * sin(time * starCfg.w + r * 80.0);
      float b = smoothstep(0.16, 0.0, length(f - off)) * tw * (0.5 + r / starCfg.y * 0.5);
      col += vec3(0.85, 0.9, 1.0) * b * starCfg.z * starAmt * smoothstep(0.03, 0.25, d.y);
    }
  }
  if (moonAmt > 0.01) {
    float m = max(dot(d, moonDir), 0.0);
    col = mix(col, moonColor * 1.6, smoothstep(moonCfg.x, moonCfg.x + 0.00015, m) * moonAmt);
    col += moonColor * pow(m, moonCfg.y) * moonCfg.z * moonAmt;
  }
  if (cloudOpacity > 0.01 && d.y > cloudFade.x) {
    float fade = cloudOpacity * smoothstep(cloudFade.x, cloudFade.y, h);
    vec2 uv = d.xz / (h + 0.20) * cloudScale + cloudWind * time;
    float n = fbm2(uv);
    float threshold = 1.0 - cloudCoverage;
    float alpha = smoothstep(threshold - cloudSoft * 2.0, threshold + cloudSoft * 2.0, n) * fade;
    float warmth = twilight.x * smoothstep(-0.1, 1.0, bearing);
    vec3 light = mix(cloudLight, cloudLight.r * vec3(1.0, 0.65, 0.45), warmth * 0.38);
    vec3 cCol = mix(cloudShade, light, clamp(0.45 + 0.55 * smoothstep(threshold, threshold + 0.25, n), 0.0, 1.0));
    col = mix(col, cCol, alpha);
  }
${bigMoonGlsl("fbm2")}  gl_FragColor = vec4(col, 1.0);
}`;

/** A gradient sky with a sun disc and halo. It follows the camera, never shows fog, and is drawn behind everything. */
export class SkyDome {
  private mat: ShaderMaterial;
  readonly mesh: Mesh;
  private readonly cloudLightV = new Vector3();
  private readonly cloudShadeV = new Vector3();
  private readonly horizonV = new Vector3();
  private readonly zenithV = new Vector3();
  private readonly sunDirV = new Vector3();
  private readonly sunColorV = new Vector3();
  private readonly twilightV = new Vector2();
  private readonly bigMoonV = new Vector2(1, 0);
  private stars = 0;

  constructor(scene: Scene, simpleClouds = false) {
    this.mesh = MeshBuilder.CreateSphere("skyDome", { diameter: K.domeRadius * 2, segments: simpleClouds ? 12 : 16, sideOrientation: Mesh.BACKSIDE }, scene);
    this.mesh.infiniteDistance = true;
    this.mesh.isPickable = false;
    this.mesh.alwaysSelectAsActiveMesh = true;
    this.mat = new ShaderMaterial("skyDome", scene, { vertex: "skyDome", fragment: simpleClouds ? "skyDomeSimple" : "skyDome" }, {
      defines: (scene.metadata as { hyper?: boolean } | null)?.hyper ? ["#define LINEAR_SKY"] : [],
      attributes: ["position"],
      uniforms: ["worldViewProjection", ...(simpleClouds ? [] : ["cameraPosition"]), "horizon", "zenith", "sunDir", "sunColor", "twilight", "discPower", "haloPower", "haloStrength", "time", "cloudLight", "cloudShade", "cloudOpacity", "cloudScale", "cloudWind", "cloudCoverage", "cloudSoft", "cloudFade", "starAmt", "starCfg", "moonDir", "moonColor", "moonCfg", "moonAmt", "bigMoonDir", "bigMoon", "overcast", "inProbe"],
    });
    this.mat.backFaceCulling = false;
    this.mat.fogEnabled = false;
    this.mat.setFloat("discPower", K.sunDiscPower);
    this.mat.setFloat("haloPower", K.sunHaloPower);
    this.mat.setFloat("haloStrength", K.sunHaloStrength);
    this.mat.setFloat("cloudScale", C.scale);
    this.mat.setVector2("cloudWind", new Vector2(...C.wind));
    this.mat.setFloat("cloudSoft", C.softness);
    this.mat.setVector2("cloudFade", new Vector2(...C.horizonFade));
    this.mat.setVector4("starCfg", new Vector4(N.starCell, N.starDensity, N.starBright, N.starTwinkle));
    this.mat.setVector3("moonColor", new Vector3(...N.moonColor));
    this.mat.setVector3("moonDir", new Vector3(...MOON_DIR));
    this.mat.setVector3("moonCfg", new Vector3(N.moonSize, N.moonHalo, N.moonHaloStrength));
    this.mat.setFloat("starAmt", 0);
    this.mat.setFloat("moonAmt", 0);
    this.mat.setVector3("bigMoonDir", new Vector3(0, -1, 0));
    this.mat.setVector2("bigMoon", this.bigMoonV);
    this.mesh.material = this.mat;
  }

  /** Hyper: on while the reflection cube draws the sky. */
  setInProbe(on: boolean): void { this.mat.setFloat("inProbe", on ? 1 : 0); }

  /** A huge moon in place of the usual one: its direction, radius in radians and how much it shows, 0 for not at all. */
  setBigMoon(dir: Vector3, radius: number, amount: number): void {
    this.bigMoonV.set(radius, amount);
    this.mat.setVector3("bigMoonDir", dir);
    this.mat.setVector2("bigMoon", this.bigMoonV);
    this.mat.setFloat("moonAmt", this.stars * (1 - amount));
  }

  setTime(seconds: number): void { this.mat.setFloat("time", seconds); }

  setClouds(c: CloudLook, overcast: number): void {
    this.mat.setFloat("cloudCoverage", C.coverage + (C.overcastCoverage - C.coverage) * overcast);
    this.cloudLightV.set(c.light[0], c.light[1], c.light[2]);
    this.cloudShadeV.set(c.shade[0], c.shade[1], c.shade[2]);
    this.mat.setVector3("cloudLight", this.cloudLightV);
    this.mat.setVector3("cloudShade", this.cloudShadeV);
    this.mat.setFloat("cloudOpacity", c.opacity);
  }

  /** cover: how much rain, fog or snow has closed the sky, 0..1. Only the Hyper sky reads it. */
  set(horizon: Rgb, zenith: Rgb, sky: SkyState, cloud: number, cover = 0): void {
    this.horizonV.set(horizon[0], horizon[1], horizon[2]);
    this.zenithV.set(zenith[0], zenith[1], zenith[2]);
    this.sunDirV.set(sky.toSun[0], sky.toSun[1], sky.toSun[2]);
    const glow = sky.sunGlow * (1 - cloud);
    this.sunColorV.set(sky.sunDiscColor[0] * glow, sky.sunDiscColor[1] * glow, sky.sunDiscColor[2] * glow);
    this.mat.setVector3("horizon", this.horizonV);
    this.mat.setVector3("zenith", this.zenithV);
    this.mat.setVector3("sunDir", this.sunDirV);
    this.mat.setVector3("sunColor", this.sunColorV);
    const twilight = twilightGradient(sky.elevationDeg);
    this.twilightV.set(twilight.glow * (1 - cloud), twilight.belt * (1 - cloud));
    this.mat.setVector2("twilight", this.twilightV);
    const stars = starVisibility(zenith) * (1 - cloud);
    this.mat.setFloat("starAmt", stars);
    this.stars = stars;
    this.mat.setFloat("moonAmt", stars * (1 - this.bigMoonV.y));
    this.mat.setFloat("overcast", Math.max(cloud, cover));
  }
}
