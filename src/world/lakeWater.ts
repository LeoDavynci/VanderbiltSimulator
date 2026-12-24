import { Color3, DirectionalLight, Mesh, type Scene, ShaderMaterial, StandardMaterial, VertexData } from "@babylonjs/core";
import { TERRAIN_SPACING as CELL } from "../../shared/world";
import { CONFIG } from "../core/config";
import { isLite } from "../core/gpuMemory";
import type { System } from "../core/game";
import { buildSegIndex, clearance } from "../props/streetProps";
import { areaMesh, featherMesh } from "./groundCover";
import { lakeField, shoreDistance, type WaterArea } from "./lake";
import type { MeshData, Pt } from "./pathsGeometry";

const L = CONFIG.centennialPark.lake;
type HeightAt = (x: number, z: number) => number;

// The surface is flat. Moving ripples only bend its normal, and it mirrors a made-up skyline (sky over a dark band of trees) instead of drawing the park twice.
const vertexSource = `
precision highp float;
attribute vec3 position;
attribute float shore;
uniform mat4 worldViewProjection;
varying vec3 p;
varying float d;
void main() { p = position; d = shore; gl_Position = worldViewProjection * vec4(position, 1.); }`;

const fragmentSource = `
precision highp float;
varying vec3 p;
varying float d;
uniform vec3 eye;
uniform vec3 horizon;
uniform vec3 lightDirection;
uniform float sun;
uniform float time;
uniform vec2 fogRange;
uniform vec3 deep;
uniform vec3 shallow;

float hash(vec2 q) { q = fract(q * vec2(.1031, .1130)); q += dot(q, q.yx + 33.33); return fract((q.x + q.y) * q.x * 7.13); }
// Value noise: its height, then its slope along x and z.
vec3 noise(vec2 q) {
  vec2 i = floor(q), f = fract(q), u = f*f*(3.-2.*f), du = 6.*f*(1.-f);
  float a = hash(i), b = hash(i+vec2(1.,0.)), c = hash(i+vec2(0.,1.)), e = hash(i+vec2(1.,1.)), k = a-b-c+e;
  return vec3(a + (b-a)*u.x + (c-a)*u.y + k*u.x*u.y, du*(vec2(b-a, c-a) + k*u.yx));
}
void main() {
  vec3 toEye = eye - p;
  float far = length(toEye);
  vec3 sight = -toEye / far;
  vec2 q = p.xz;
  vec3 swell = noise(q*.55 + time*vec2(.32,.2)), chop = noise(q*1.7 + time*vec2(-.5,.62));
  vec2 slope = swell.yz*.055 + chop.yz*.05;
#ifndef LITE
  slope += noise(q*vec2(4.6,5.3) + time*vec2(.95,-.8)).yz * .035 / (1. + far*.05);
#endif
  float gust = noise(q*.045 + time*vec2(.05,.03)).x; // patches of wind: smooth here, ruffled there
  slope *= (.35 + 1.1*gust) / (1. + far*.012);
  vec3 n = normalize(vec3(-slope.x, 1., -slope.y));
  vec3 ray = reflect(sight, n);
  ray.y = abs(ray.y);
  float day = clamp(length(horizon)*.83, .14, 1.);
  vec3 sky = mix(horizon, horizon*vec3(.39,.66,.98), sqrt(ray.y));
  float bearing = atan(ray.x, ray.z);
  float crowns = .045 + .06*noise(vec2(bearing*7., 3.)).x + .035*noise(vec2(bearing*23., 9.)).x;
  vec3 mirrored = mix(vec3(.13,.18,.09)*day, sky, smoothstep(crowns-.03, crowns+.04, ray.y));
  float fresnel = .05 + .95*pow(1. - clamp(dot(n, -sight), 0., 1.), 4.);
  vec3 body = mix(shallow, deep, smoothstep(0., 7., d)) * day * (.86 + .5*(swell.x*.6 + chop.x*.4 - .3));
  float glint = pow(max(dot(ray, lightDirection), 0.), 220.) * sun;
  vec3 rgb = mix(body, mirrored, fresnel) + glint*vec3(1.,.93,.79);
  float lap = (1. - smoothstep(.05, .5, d + .25*sin(time*1.1 + chop.x*7.))) * .22; // a pale line lapping at the bank
  rgb = mix(rgb, vec3(.78,.8,.74)*day, lap);
  float alpha = max(mix(.5, .97, smoothstep(0., 2.6, d)), fresnel);
  gl_FragColor = vec4(mix(rgb, horizon, smoothstep(fogRange.x, fogRange.y, far)), alpha);
}`;

function waterMaterial(scene: Scene): { mat: ShaderMaterial; setTime: (t: number) => void } {
  const mat = new ShaderMaterial("lakeWater", scene, { vertexSource, fragmentSource }, {
    attributes: ["position", "shore"],
    uniforms: ["worldViewProjection", "eye", "horizon", "lightDirection", "sun", "time", "fogRange", "deep", "shallow"],
    defines: isLite(scene) ? ["#define LITE"] : [],
    needAlphaBlending: true,
  });
  let time = 0;
  mat.backFaceCulling = false;
  mat.zOffset = -1; // the bed is painted with the paths' own offset
  mat.zOffsetUnits = -2 * CONFIG.paths.zOffsetUnits;
  mat.setColor3("deep", new Color3(...L.deep)).setColor3("shallow", new Color3(...L.shallow));
  mat.onBindObservable.add(() => {
    const effect = mat.getEffect(), camera = scene.activeCamera, light = scene.getLightByName("sun");
    if (!camera) return;
    effect.setVector3("eye", camera.globalPosition);
    effect.setColor3("horizon", scene.fogColor);
    effect.setFloat2("fogRange", scene.fogStart, scene.fogEnd);
    effect.setFloat("time", time);
    if (light instanceof DirectionalLight) {
      effect.setFloat3("lightDirection", -light.direction.x, -light.direction.y, -light.direction.z);
      effect.setFloat("sun", light.intensity);
    }
  });
  return { mat, setTime: (t) => { time = t; } };
}

/** Pure: the lake's level sheet on the terrain's own grid, one cell past the shore so the banks cut its edge. shore: meters out from the bank. */
export function lakeSheet(): MeshData & { shore: number[] } {
  const out = { positions: [] as number[], indices: [] as number[], shore: [] as number[] }, f = lakeField();
  if (!f) return out;
  const at = new Map<number, number>(), vertex = (k: number): number => {
    if (!at.has(k)) {
      at.set(k, out.shore.length);
      out.positions.push((f.i0 + k % f.cols) * CELL, L.level, (f.j0 + Math.floor(k / f.cols)) * CELL);
      out.shore.push(f.out[k]!);
    }
    return at.get(k)!;
  };
  for (let j = 0; j < f.rows - 1; j++) for (let i = 0; i < f.cols - 1; i++) {
    const a = j * f.cols + i, corners = [a, a + 1, a + f.cols, a + f.cols + 1];
    if (!corners.some((k) => f.out[k]! > -CELL)) continue;
    const [p, q, r, s] = corners.map(vertex) as [number, number, number, number];
    out.indices.push(p, q, r, q, s, r);
  }
  return out;
}

function toMesh(name: string, data: MeshData, scene: Scene): Mesh {
  const mesh = new Mesh(name, scene), vd = new VertexData();
  vd.positions = data.positions; vd.indices = data.indices;
  vd.applyToMesh(mesh);
  mesh.isPickable = false;
  mesh.freezeWorldMatrix();
  return mesh;
}

/** Lake Watauga, the spring creek and the small ponds, with muddy banks. Three draw calls. */
export function loadWater(scene: Scene, paths: readonly WaterArea[], heightAt: HeightAt, onMap: (x: number, z: number) => boolean): System {
  const { mat, setTime } = waterMaterial(scene);
  const areas = paths.filter((p) => p.kind === "water" && p.points.some(([x, z]) => onMap(x, z)));
  const rings = (a: WaterArea): Pt[][] => [a.points, ...a.holes ?? []].map((r) => r.map(([x, z]): Pt => [x, z]));
  const ponds: MeshData & { shore: number[] } = { positions: [], indices: [], shore: [] };
  const bank = { positions: [] as number[], indices: [] as number[], colors: [] as number[] };
  const walks = buildSegIndex(paths.filter((p) => !p.area && p.kind !== "lawn").map((p) => ({ points: p.points, half: p.width / 2 })));
  const join = (to: MeshData, from: MeshData): void => {
    const base = to.positions.length / 3;
    for (const v of from.positions) to.positions.push(v);
    for (const i of from.indices) to.indices.push(base + i);
  };
  for (const area of areas) {
    if (area.id !== L.id) { // these lie on sloping ground and follow it
      const m = areaMesh(rings(area), L.pondLift, CELL, heightAt);
      for (let i = 0; i < m.positions.length; i += 3) ponds.shore.push(shoreDistance(area, m.positions[i]!, m.positions[i + 2]!) * L.creekDepth);
      join(ponds, m);
    }
    const mud = featherMesh(rings(area), L.mud.lift, L.mud.width * (area.id === L.id ? 1 : L.mud.creek), CELL / 2, [...L.mud.color, L.mud.alpha], () => [...L.mud.color, 0], heightAt);
    for (let i = 0; i < mud.positions.length; i += 3) if (clearance(walks, mud.positions[i]!, mud.positions[i + 2]!) < 0.1) mud.colors[(i / 3) * 4 + 3] = 0; // not over a walk
    join(bank, mud);
    for (const c of mud.colors) bank.colors.push(c);
  }
  for (const [name, data] of [["lake_water", lakeSheet()], ["pond_water", ponds]] as const) {
    if (!data.indices.length) continue;
    const mesh = toMesh(name, data, scene);
    mesh.setVerticesData("shore", data.shore, false, 1);
    mesh.material = mat;
  }
  if (bank.indices.length) {
    const mesh = toMesh("lake_bank", bank, scene), mud = new StandardMaterial("lakeBank", scene);
    mesh.setVerticesData("normal", bank.positions.map((_, i) => (i % 3 === 1 ? 1 : 0)));
    mesh.setVerticesData("color", bank.colors);
    mesh.hasVertexAlpha = true;
    mesh.receiveShadows = true;
    mud.specularColor = Color3.Black();
    mud.backFaceCulling = false;
    mud.zOffset = -1; mud.zOffsetUnits = -CONFIG.paths.zOffsetUnits;
    mesh.material = mud;
    mesh.alphaIndex = 0; // under the water
  }
  let clock = 0;
  return { update: (dt) => { clock += dt; setTime(clock); } };
}
