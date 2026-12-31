import { setPondLevel } from "./lake";
// The Hyper style's water: the Village pool, Lake Watauga and the small ponds. Each is one flat sheet. The shader looks through it into a tiled basin
// (or a muddy bed that gets deeper away from the shore), lays moving caustics on the bottom, and mirrors the scene above by how flat you look at it.
import { DynamicTexture, MeshBuilder, MirrorTexture, Plane, ShaderMaterial, Texture, Vector2, Vector3, Vector4, Effect, type Mesh, type Scene } from "@babylonjs/core";
import { gridPoint } from "../../shared/grid";
import { pool, waterY } from "../../shared/villagePool";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { worldJson } from "../core/worldJson";
import { HYPER_NOISE, type HyperState } from "./hyperMaterial";
import type { PathJson } from "./paths";

const W = CONFIG.hyper.water, LAKE = CONFIG.centennialPark.lake;
const f = (v: number): string => v.toFixed(5);
const v3 = (c: readonly number[]): string => `vec3(${c.map(f).join(",")})`;

Effect.ShadersStore["hyperWaterVertexShader"] = `
precision highp float;
attribute vec3 position;
uniform mat4 world, viewProjection;
varying vec3 vWorld;
varying vec2 vLocal;
varying vec4 vClip;
void main() {
  vec4 p = world * vec4(position, 1.0);
  vWorld = p.xyz; vLocal = position.xz;
  gl_Position = vClip = viewProjection * p;
}`;

Effect.ShadersStore["hyperWaterFragmentShader"] = `
precision highp float;
varying vec3 vWorld;
varying vec2 vLocal;
varying vec4 vClip;
uniform vec3 eye;
uniform vec4 sunDir; // w: overcast
uniform vec3 sun;
uniform vec4 size; // half width, half length, depth, 1 for a tiled pool
uniform vec2 turn; // sine and cosine of the sheet's heading
uniform vec4 state; // time, rain, sky light, mirror strength
uniform vec4 wake; // swimmer x, z, strength, stroke phase
uniform vec2 fogRange;
uniform sampler2D mirror;
uniform sampler2D shore; // how far from the bank, 0.5 on it
uniform samplerCube env;
${HYPER_NOISE}
vec2 toLocal(vec2 d) { return vec2(d.x * turn.y - d.y * turn.x, d.x * turn.x + d.y * turn.y); }
vec3 sky(vec3 d, float lod) { return textureLod(env, d, lod).rgb; }
// Slopes of a few crossing noise swells.
vec2 swell(vec2 p, float t) {
  vec2 s = vec2(0.0); float a = 1.0;
  for (int i = 0; i < 4; i++) {
    float fi = float(i); vec2 q = p * a + vec2(t * (0.35 + 0.1 * fi), -t * (0.27 + 0.07 * fi)) + fi * 13.7;
    float h = hyNoise(q);
    s += vec2(hyNoise(q + vec2(0.12, 0.0)) - h, hyNoise(q + vec2(0.0, 0.12)) - h) / 0.12 / (1.0 + fi * 0.6);
    p = mat2(0.8, 0.6, -0.6, 0.8) * p; a *= 1.9;
  }
  return s;
}
// Bright lines where the swells focus the sun on the bottom.
float caustic(vec2 uv, float time) {
  vec2 p = mod(uv * 6.28318, 6.28318) - 250.0, i = p; float c = 1.0;
  for (int n = 0; n < 5; n++) {
    float t = time * (1.0 - 3.5 / float(n + 1));
    i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + t) / 0.005), p.y / (cos(i.y + t) / 0.005)));
  }
  c = 1.17 - pow(c / 5.0, 1.4);
  return pow(abs(c), 8.0);
}
void main() {
  float bank = 1.0, deep = size.z;
  if (size.w < 0.5) {
    vec2 uv = vLocal / (size.xy * 2.0) + 0.5;
    float b = texture2D(shore, uv).r;
    bank = smoothstep(0.47, 0.53, b);
    if (bank < 0.01) discard;
    deep = size.z * smoothstep(0.45, 1.0, b) + 0.06;
  }
  vec3 V = normalize(eye - vWorld), L = normalize(sunDir.xyz);
  float dist = length(eye - vWorld), t = state.x, calm = size.w > 0.5 ? ${f(W.poolWave)} : ${f(W.lakeWave)};
  vec2 s = swell(vWorld.xz * (size.w > 0.5 ? 1.5 : 0.8), t * (size.w > 0.5 ? 0.9 : 1.2)) * calm / (1.0 + dist * 0.012);
  s += hyRipple(vWorld.xz, t) * 0.12 * state.y * smoothstep(60.0, 10.0, dist);
  vec2 off = vWorld.xz - wake.xy; float ring = length(off);
  s += normalize(off + 1e-4) * sin(ring * 9.0 - wake.w * 2.0) * wake.z * 0.22 * exp(-ring * 0.55) * smoothstep(0.1, 0.6, ring);
  vec3 N = normalize(vec3(-s.x, 1.0, -s.y));
  float nv = max(dot(N, V), 0.02), F = 0.02 + 0.98 * pow(1.0 - nv, 5.0);

  // Through the surface: follow the bent ray to the basin's floor or walls.
  vec3 R = refract(-V, N, 0.7519), l = vec3(toLocal(R.xz), R.y).xzy;
  vec3 sunIn = sun * (1.0 - 0.9 * sunDir.w), up = sky(vec3(0.0, 1.0, 0.0), 5.5) * state.z;
  float reach = deep / max(-R.y, 0.05); vec3 bed; vec2 tile; float lit = 1.0;
  vec3 hit = vec3(vLocal.x, 0.0, vLocal.y) + l * reach;
  if (size.w > 0.5) {
    vec2 wall = (sign(l.xz) * size.xy - vLocal) / (l.xz + sign(l.xz) * 1e-5);
    float side = min(wall.x, wall.y);
    tile = hit.xz;
    if (side < reach) { reach = side; hit = vec3(vLocal.x, 0.0, vLocal.y) + l * reach; tile = wall.x < wall.y ? hit.zy : hit.xy; lit = 0.7; }
    vec2 g = abs(fract(tile / ${f(W.tile)}) - 0.5), px = fwidth(vLocal) / ${f(W.tile)} * 1.5 + 0.02;
    float grout = max(smoothstep(0.47 - px.x, 0.47 + px.x, g.x), smoothstep(0.47 - px.y, 0.47 + px.y, g.y));
    bed = mix(${v3(W.tileColor)} * (0.86 + 0.28 * hyHash(floor(tile / ${f(W.tile)}))), ${v3(W.grout)}, grout * 0.7);
    if (hit.y > -0.22) bed = ${v3(W.band)}; // the dark band of tile along the waterline
  } else {
    tile = vWorld.xz + R.xz * reach;
    bed = ${v3(W.mud)} * (0.6 + 0.8 * hyFbm(tile * 0.7));
  }
  vec3 bent = refract(-L, vec3(0.0, 1.0, 0.0), 0.7519);
  vec2 under = (vWorld.xz + R.xz * reach) + bent.xz / max(-bent.y, 0.2) * hit.y; // where this ray of sun came through the surface
  float glow = min(caustic(under * 0.5, t * 0.55) + 0.6 * caustic(under * 0.37 + 3.3, t * 0.42), 3.5);
  float focus = smoothstep(0.02, 0.5, -hit.y);
  vec3 soak = size.w > 0.5 ? ${v3(W.poolSoak)} : ${v3(W.lakeSoak)}, path = exp(-soak * (reach - hit.y / max(L.y, 0.25)));
  vec3 below = bed * lit * (sunIn * max(L.y, 0.0) * mix(1.0, 0.55 + 0.75 * glow, focus) + up) * path;
  below += (size.w > 0.5 ? ${v3(W.poolScatter)} : ${v3(W.lakeScatter)}) * (sunIn * max(L.y, 0.0) * 0.35 + up) * (1.0 - path); // light turned back by the water itself

  // Off the surface: the mirrored scene, pushed around by the swells, or just the sky when no mirror is drawn for this sheet.
  vec3 M = reflect(-V, N); M.y = abs(M.y);
  vec2 screen = vClip.xy / vClip.w * 0.5 + 0.5;
  vec3 above = mix(sky(M, 0.8), texture2D(mirror, clamp(vec2(screen.x, screen.y) + s * vec2(0.35, 0.5) / (1.0 + dist * 0.05), 0.002, 0.998)).rgb, state.w);
  vec3 H = normalize(L + V); float nh = max(dot(N, H), 0.0), a2 = 0.00035 + dist * 0.00001, d = nh * nh * (a2 - 1.0) + 1.0;
  vec3 col = mix(below, above, F) + sunIn * min(a2 / (3.14159 * d * d), 220.0) * F * 0.25;
  float fog = 1.0 - hyHaze(dist, fogRange.x, fogRange.y);
  col = mix(sky(normalize(vec3(-V.x, 0.03, -V.z)), 3.0), col, fog);
  gl_FragColor = vec4(col, bank);
}`;

interface Sheet { mesh: Mesh; mat: ShaderMaterial; y: number; r: number }
type HeightAt = (x: number, z: number) => number;

/** Pure: a level for a pond the map only outlines: most of its bed lies under it, the banks stay above. */
export function pondLevel(heights: number[]): number {
  const s = [...heights].sort((a, b) => a - b);
  return s.length ? s[Math.floor((s.length - 1) * W.levelShare)]! + W.levelLift : 0;
}

export class HyperWater implements System {
  private sheets: Sheet[] = [];
  private mirror: MirrorTexture;
  private blank: DynamicTexture;

  constructor(private scene: Scene, private state: HyperState, private heightAt: HeightAt) {
    const m = this.mirror = new MirrorTexture("hyperMirror", W.mirrorSize, scene, true, undefined, Texture.BILINEAR_SAMPLINGMODE);
    m.renderList = [];
    m.ignoreCameraViewport = true;
    // Everything the eye can see and that is not water itself. Shadow proxies have no layer.
    m.renderListPredicate = (mesh) => mesh.isEnabled() && mesh.isVisible && mesh.layerMask !== 0 && !mesh.name.startsWith("hyperWater");
    this.blank = new DynamicTexture("shoreBlank", 4, scene, false);
    this.blank.update();
    const [px, pz] = gridPoint(pool.grid, pool.north + (pool.left + pool.right) / 2, pool.east + (pool.back + pool.front) / 2);
    this.add("Pool", px, pz, waterY + W.poolLift, pool.grid * Math.PI / 180, (pool.front - pool.back) / 2, (pool.right - pool.left) / 2, W.poolDepth, null);
    void this.loadPonds();
  }

  private async loadPonds(): Promise<void> {
    let paths: PathJson[];
    try { paths = await worldJson<PathJson[]>("paths.json"); } catch { return; } // no map, no ponds
    for (const p of paths) if (p.kind === "water") {
      const xs = p.points.map((q) => q[0]), zs = p.points.map((q) => q[1]), pad = W.shoreBlur * 2;
      const x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, z0 = Math.min(...zs) - pad, z1 = Math.max(...zs) + pad;
      const hw = (x1 - x0) / 2, hl = (z1 - z0) / 2, scale = Math.min(W.shoreSize / Math.max(hw, hl) / 2, 24), w = Math.ceil(hw * 2 * scale), h = Math.ceil(hl * 2 * scale);
      const tex = new DynamicTexture(`shore_${p.id}`, { width: w, height: h }, this.scene, true), ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
      const outline = new Path2D();
      for (const ring of [p.points, ...(p.holes ?? [])]) { ring.forEach(([x, z], i) => outline[i ? "lineTo" : "moveTo"]((x - x0) * scale, (z1 - z) * scale)); outline.closePath(); }
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, w, h);
      ctx.filter = `blur(${Math.min(W.shoreBlur, hw * 0.2) * scale}px)`; ctx.fillStyle = "#fff"; ctx.fill(outline, "evenodd");
      tex.update();
      const bed: number[] = [];
      const ink = ctx.getImageData(0, 0, w, h).data, step = Math.max(1, Math.floor(Math.max(w, h) / 80));
      for (let j = 0; j < h; j += step) for (let i = 0; i < w; i += step) if (ink[(j * w + i) * 4]! > 200) bed.push(this.heightAt(x0 + i / scale, z1 - j / scale));
      if (!bed.length) for (const [x, z] of p.points) bed.push(this.heightAt(x, z)); // smaller than the blur
      const level = p.id === LAKE.id ? LAKE.level : pondLevel(bed);
      setPondLevel(p.id, level);
      this.add(p.id, (x0 + x1) / 2, (z0 + z1) / 2, level, 0, hw, hl, Math.min(W.lakeDepth, hw * 0.25), tex);
    }
  }

  private add(id: string, x: number, z: number, y: number, turn: number, hw: number, hl: number, depth: number, shore: DynamicTexture | null): void {
    const mesh = MeshBuilder.CreateGround(`hyperWater_${id}`, { width: hw * 2, height: hl * 2 }, this.scene);
    mesh.position.set(x, y, z);
    mesh.rotation.y = turn;
    mesh.isPickable = false;
    const mat = new ShaderMaterial("hyperWater", this.scene, { vertex: "hyperWater", fragment: "hyperWater" }, {
      attributes: ["position"], needAlphaBlending: shore !== null, samplers: ["mirror", "shore", "env"],
      uniforms: ["world", "viewProjection", "eye", "sunDir", "sun", "size", "turn", "state", "wake", "fogRange"],
    });
    mat.setVector4("size", new Vector4(hw, hl, depth, shore ? 0 : 1));
    mat.setVector2("turn", new Vector2(Math.sin(turn), Math.cos(turn)));
    mat.setTexture("shore", shore ?? this.blank);
    mat.setTexture("mirror", this.mirror);
    mat.backFaceCulling = false;
    mesh.material = mat;
    mesh.setEnabled(false);
    this.sheets.push({ mesh, mat, y, r: Math.hypot(hw, hl) });
  }

  update(): void {
    const { scene, state: s } = this, cam = scene.activeCamera;
    if (!cam || !s.env) return;
    const eye = cam.globalPosition;
    let best: Sheet | null = null, near: number = W.mirrorRange;
    for (const w of this.sheets) {
      const d = Math.hypot(eye.x - w.mesh.position.x, eye.z - w.mesh.position.z) - w.r;
      const on = !s.indoors && d < scene.fogEnd;
      if (w.mesh.isEnabled() !== on) w.mesh.setEnabled(on);
      if (on && d < near && eye.y > w.y && cam.isInFrustum(w.mesh)) { near = d; best = w; }
    }
    // One mirror, for the nearest sheet in view.
    const drawn = scene.customRenderTargets.indexOf(this.mirror);
    if (best) this.mirror.mirrorPlane = new Plane(0, -1, 0, best.y);
    if (best && drawn < 0) scene.customRenderTargets.push(this.mirror);
    else if (!best && drawn >= 0) scene.customRenderTargets.splice(drawn, 1);
    for (const w of this.sheets) if (w.mesh.isEnabled()) {
      const m = w.mat;
      m.setVector3("eye", eye);
      m.setVector4("sunDir", new Vector4(...s.sunDir, s.overcast));
      m.setVector3("sun", new Vector3(...s.sun));
      m.setVector4("state", new Vector4(s.time, s.rain, s.sky, w === best ? 1 : 0));
      m.setVector4("wake", new Vector4(...s.wake));
      m.setVector2("fogRange", new Vector2(scene.fogStart, scene.fogEnd));
      m.setTexture("env", s.env);
    }
  }
}
