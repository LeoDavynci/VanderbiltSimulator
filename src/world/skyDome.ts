import { Effect, Mesh, MeshBuilder, Scene, ShaderMaterial, Vector2, Vector3, Vector4 } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { MOON_DIR, twilightGradient, type CloudLook, type Rgb, type SkyState } from "./sky";
import { starVisibility } from "./nightMath";

const K = CONFIG.sky;
const N = CONFIG.night;
const G = CONFIG.twilight.gradient;
const C = CONFIG.clouds;
const V = C.volume;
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
  col += sunColor * (pow(s, discPower) * 3.0 + pow(s, haloPower) * haloStrength);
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
    for (int i = 0; i < ${V.steps}; i++) {
      float height = (float(i) + offset) / ${V.steps.toFixed(1)};
      vec2 p = origin + traverse * height;
      float density = cloudVolume(p, height);
      if (density > 0.001) {
        float lightDensity = cloudVolume(p + sunDir.xz * ${V.sunStep}, height + 0.18);
        float lit = clamp(0.72 + height * 0.2 - lightDensity * 0.61, 0.0, 1.0);
        float alpha = 1.0 - exp(-density * ${(V.extinction / V.steps).toFixed(3)} / max(h, 0.40));
        scatter += transmission * alpha * mix(cloudShade * 0.80, light, lit);
        transmission *= 1.0 - alpha;
        if (transmission < 0.035) break;
      }
    }
    // Distant clouds blend into the horizon haze before individual march samples separate.
    float volumeFade = fade * smoothstep(${V.horizonFade[0]}, ${V.horizonFade[1]}, h);
    col = col * (1.0 - (1.0 - transmission) * volumeFade) + scatter * volumeFade;
    col += sunColor * pow(s, haloPower) * (1.0 - transmission) * 0.15 * volumeFade;
  }
  gl_FragColor = vec4(col, 1.0);
}`;

/** A gradient sky with a sun disc and halo. It follows the camera, never shows fog, and is drawn behind everything. */
export class SkyDome {
  private mat: ShaderMaterial;
  readonly mesh: Mesh;

  constructor(scene: Scene) {
    this.mesh = MeshBuilder.CreateSphere("skyDome", { diameter: K.domeRadius * 2, segments: 16, sideOrientation: Mesh.BACKSIDE }, scene);
    this.mesh.infiniteDistance = true;
    this.mesh.isPickable = false;
    this.mesh.alwaysSelectAsActiveMesh = true;
    this.mat = new ShaderMaterial("skyDome", scene, "skyDome", {
      attributes: ["position"],
      uniforms: ["worldViewProjection", "cameraPosition", "horizon", "zenith", "sunDir", "sunColor", "twilight", "discPower", "haloPower", "haloStrength", "time", "cloudLight", "cloudShade", "cloudOpacity", "cloudScale", "cloudWind", "cloudCoverage", "cloudSoft", "cloudFade", "starAmt", "starCfg", "moonDir", "moonColor", "moonCfg", "moonAmt"],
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
    this.mesh.material = this.mat;
  }

  setTime(seconds: number): void { this.mat.setFloat("time", seconds); }

  setClouds(c: CloudLook, overcast: number): void {
    this.mat.setFloat("cloudCoverage", C.coverage + (C.overcastCoverage - C.coverage) * overcast);
    this.mat.setVector3("cloudLight", new Vector3(...c.light));
    this.mat.setVector3("cloudShade", new Vector3(...c.shade));
    this.mat.setFloat("cloudOpacity", c.opacity);
  }

  set(horizon: Rgb, zenith: Rgb, sky: SkyState, cloud: number): void {
    this.mat.setVector3("horizon", new Vector3(...horizon));
    this.mat.setVector3("zenith", new Vector3(...zenith));
    this.mat.setVector3("sunDir", new Vector3(...sky.toSun));
    this.mat.setVector3("sunColor", new Vector3(...sky.sunDiscColor).scaleInPlace(sky.sunGlow * (1 - cloud)));
    const twilight = twilightGradient(sky.elevationDeg);
    this.mat.setVector2("twilight", new Vector2(twilight.glow * (1 - cloud), twilight.belt * (1 - cloud)));
    const stars = starVisibility(zenith) * (1 - cloud);
    this.mat.setFloat("starAmt", stars);
    this.mat.setFloat("moonAmt", stars);
  }
}
