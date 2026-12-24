// The Hyper style's surface shader. It joins every StandardMaterial and replaces Babylon's lighting with a physically based one in linear light:
// photo scanned color, normal and roughness, a GGX sun, sky light and reflections from the sky cube map, wet ground and light through leaves.
// Snow, lamp pools, wind and window glow stay separate plugins and keep working, because the result is handed back in the space they expect.
import { RegisterMaterialPlugin, StandardMaterial, VertexBuffer, type BaseTexture, type Mesh, type Scene, type UniformBuffer } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { LatePlugin, type PluginCode, type PluginUniforms } from "./latePlugin";
import type { SurfaceArrays } from "./surfaceArrays";
import { hyperLook, indoorSurface, layerOf, SURFACE_NAMES, surfaceLookup, surfaceNamed, tagVertices, type HyperLook, type SurfaceName } from "./surfaces";

const H = CONFIG.hyper, L = H.light;
const TAG = "hySurface";
const f = (v: number): string => v.toFixed(5);
const v3 = (c: readonly number[]): string => `vec3(${c.map(f).join(",")})`;

/** What every Hyper material shares. systems/hyperLight.ts writes it each frame. */
export interface HyperState { arrays: SurfaceArrays; env: BaseTexture | null; sunDir: [number, number, number]; sun: [number, number, number]; sky: number; indoors: number; wet: number; rain: number; time: number; overcast: number; wake: [number, number, number, number]; snow: number; above: number }
let state: HyperState | null = null;
export const hyperState = (): HyperState | null => state;

const N = SURFACE_NAMES.length;
const perScan = (pick: (s: (typeof H.scans)[SurfaceName]) => string): string => SURFACE_NAMES.map((n) => pick(H.scans[n])).join(",");
const scanTable = `
const vec4 hyScan[${N}] = vec4[${N}](${perScan((s) => `vec4(${f(1 / s.size)},${f(s.relief)},${f(s.rough)},${f(s.mix)})`)});
const float hyBlend[${N}] = float[${N}](${perScan((s) => (s.blend ? "1.0" : "0.0"))});`;

/** GLSL shared with the water shader. */
export const HYPER_NOISE = `
float hyHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float hyNoise(vec2 p) { vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u);
  return mix(mix(hyHash(i), hyHash(i + vec2(1, 0)), u.x), mix(hyHash(i + vec2(0, 1)), hyHash(i + vec2(1, 1)), u.x), u.y); }
float hyFbm(vec2 p) { return 0.5 * hyNoise(p) + 0.27 * hyNoise(p * 2.13 + 7.7) + 0.15 * hyNoise(p * 4.3 + 3.1) + 0.08 * hyNoise(p * 8.7 + 1.3); }
// How much of the haze lies in front of something, 0 to 1.
float hyHaze(float dist, float start, float end) {
  float clear = smoothstep(${f(H.fog.clearEnd[0])}, ${f(H.fog.clearEnd[1])}, end), from = start * mix(${f(H.fog.startMul[0])}, ${f(H.fog.startMul[1])}, clear);
  return pow(clamp((dist - from) / (end - from), 0.0, 1.0), mix(${f(H.fog.power[0])}, ${f(H.fog.power[1])}, clear));
}
// Rings of rain drops on standing water, as a slope.
vec2 hyRipple(vec2 p, float t) {
  vec2 s = vec2(0.0);
  for (int k = 0; k < 2; k++) {
    vec2 q = p * (3.0 + float(k) * 1.7) + float(k) * 5.3, c = floor(q), l = fract(q) - 0.5;
    float r = hyHash(c + float(k) * 17.0), age = fract(t * 1.1 + r), d = length(l - (vec2(hyHash(c + 3.1), hyHash(c + 7.9)) - 0.5) * 0.5);
    s += normalize(l + 1e-4) * sin(d * 46.0 - age * 26.0) * smoothstep(0.06, 0.0, abs(d - age * 0.42)) * (1.0 - age);
  }
  return s;
}`;

const definitions = `
precision highp sampler2DArray;
uniform highp sampler2DArray hyColorMap;
uniform highp sampler2DArray hyNormalMap;
uniform samplerCube hyEnvMap;
#ifdef HY_TAGGED
varying float vHySurface;
#endif
${scanTable}
${HYPER_NOISE}
vec3 hyLampDir = vec3(0.0);
vec3 hyLin(vec3 c) { return pow(max(c, 0.0), vec3(2.2)); }
// The palettes were picked for a cartoon. Pull their greens and teals to the hues of real leaves and take the glow out of the rest.
vec3 hyNatural(vec3 c, float strength) {
  float l = dot(c, vec3(0.3, 0.59, 0.11)), green = smoothstep(0.0, 0.14, c.g - c.r) * step(c.b, c.g + 0.06);
  vec3 leaf = vec3(0.86, 1.0, 0.57) * l * 0.92;
  c = mix(mix(vec3(l), c, 0.8), mix(leaf, c, 0.18), green);
  return mix(c, c * c * 0.9 + c * 0.12, strength);
}
vec3 hyLawn(vec2 p) { return mix(vec3(1.06, 1.0, 0.8), vec3(0.86, 0.98, 0.9), hyFbm(p * 0.035)); } // sunny and shady patches of a lawn, shared by turf and blades
vec3 hySky(vec3 d, float lod) { return textureLod(hyEnvMap, d, lod).rgb; }
// One tile laid at random offsets and blended, so the repeat never shows.
vec4 hyTile(highp sampler2DArray map, vec2 uv, float layer, float pick, float soft, vec2 dx, vec2 dy) {
  vec4 a = textureGrad(map, vec3(uv, layer), dx, dy);
  if (soft < 0.5) return a;
  float l = pick * 8.0, i = floor(l), u = l - i;
  a = textureGrad(map, vec3(uv + sin(vec2(3.0, 7.0) * i), layer), dx, dy);
  vec4 b = textureGrad(map, vec3(uv + sin(vec2(3.0, 7.0) * (i + 1.0)), layer), dx, dy);
  return mix(a, b, smoothstep(0.2, 0.8, u - 0.1 * dot(a.rgb - b.rgb, vec3(1.0))));
}
float hyGgx(float nh, float r) { float a = r * r, a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0; return a2 / (3.14159 * d * d + 1e-6); }
float hyVis(float nl, float nv, float r) { float a = r * r; return 0.5 / max(mix(2.0 * nl * nv, nl + nv, a), 1e-4); }
// Split sum environment term, Karis' fit.
vec2 hyBrdf(float nv, float r) { vec4 q = r * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04); float a = min(q.x * q.x, exp2(-9.28 * nv)) * q.x + q.y; return vec2(-1.04, 1.04) * a + q.zw; }
`;

const surface = `
#ifdef HY_LEAF
#define HY_ROUND true
#else
#define HY_ROUND false
#endif
float hyRough = hyLook.x, hyMetal = hyLook.y, hyAo = 1.0, hyPuddle = 0.0, hyTurf = 0.0, hyMirror = 0.0, hySunVis = 1.0, hyIsSun = 0.0, hyIsSky = 0.0;
vec3 hyRoomLight = vec3(0.0);
#if !defined(HY_LEAF) && !defined(HY_BLADE)
if (dot(normalW, viewDirectionW) < 0.0) normalW = -normalW;
#endif
#if defined(HY_LEAF) && defined(HY_CARDS)
vec3 hyLeafN = normalW;
bool hyIsLeaf = vHyLeaf.z > 0.5;
if (hyIsLeaf) {
  // The card's own frame, then the slope of the single leaf on it. The crown's round normal keeps the tree in one piece.
  vec3 hyPx = dFdx(vPositionW), hyPy = dFdy(vPositionW); vec2 hyUx = dFdx(vHyLeaf.xy), hyUy = dFdy(vHyLeaf.xy);
  float hyTurn = sign(hyUx.x * hyUy.y - hyUx.y * hyUy.x);
  vec3 hyCt = normalize((hyPx * hyUy.y - hyPy * hyUx.y) * hyTurn + 1e-9), hyCb = normalize((hyPx * hyUy.x - hyPy * hyUx.x) * hyTurn + 1e-9); // hyCb points up the twig: the photo's rows run down
  hyLeafN = cross(hyCt, hyCb);
  if (dot(hyLeafN, normalW) < 0.0) hyLeafN = -hyLeafN;
  hyLeafN = normalize(hyLeafN + (hyCt * hySlope.x + hyCb * hySlope.y) * ${f(H.foliage.normal)});
  normalW = normalize(mix(normalize(normalW), hyLeafN, 0.5));
  baseColor.rgb = mix(vec3(dot(hySpray.rgb, vec3(0.3, 0.59, 0.11))), hySpray.rgb, 0.86) * vHyLeafTint;
  hyAo = mix(0.22, 1.0, clamp(vHyLeaf.w * 1.25, 0.0, 1.0)); // deep in the crown little sky is left
}
#endif
vec3 hyFace = normalW;
#ifdef HY_BLADE
baseColor.rgb = hyNatural(baseColor.rgb, 0.5) * hyLawn(vPositionW.xz);
#endif
#ifdef HY_SCAN
#ifdef HY_LEAF
if (vColor.a >= 0.99) // only the wood
#endif
{
  float hyLayer = hyLook.z;
  #ifdef HY_TAGGED
  hyLayer = floor(vHySurface + 0.5);
  #endif
  int hyI = int(hyLayer);
  if (hyI == ${layerOf("grass")}) baseColor.rgb = hyNatural(baseColor.rgb, 0.5);
  vec4 hyS = hyScan[hyI];
  vec3 hyT = vec3(1.0, 0.0, 0.0), hyB = vec3(0.0, 0.0, 1.0);
  #ifndef HY_GROUND
  if (abs(hyFace.y) < 0.97) {
    // Walls and roof slopes: courses run level. Curved walls take the nearest world axis, or the pattern would shear.
    vec3 hyC = vec3(hyFace.z, 0.0, -hyFace.x);
    hyT = HY_ROUND || length(fwidth(vNormalW)) > 0.02 * length(fwidth(vPositionW)) ? (abs(hyFace.x) > abs(hyFace.z) ? vec3(0.0, 0.0, -sign(hyFace.x)) : vec3(sign(hyFace.z), 0.0, 0.0)) : normalize(hyC);
    hyB = normalize(cross(hyFace, hyT));
    if (hyB.y < 0.0) hyB = -hyB;
  }
  #endif
  vec2 hyUv = vec2(dot(vPositionW, hyT), -dot(vPositionW, hyB)) * hyS.x;
  vec2 hyDx = dFdx(hyUv), hyDy = dFdy(hyUv);
  float hyPick = hyNoise(hyUv * 0.45 + 13.0);
  vec4 hyC4 = hyTile(hyColorMap, hyUv, hyLayer, hyPick, hyBlend[hyI], hyDx, hyDy);
  vec4 hyN4 = hyTile(hyNormalMap, hyUv, hyLayer, hyPick, hyBlend[hyI], hyDx, hyDy);
  #ifdef HY_LEAF
  // A trunk is round: fade between the two sideways projections where they meet.
  vec3 hyT2 = abs(hyFace.x) > abs(hyFace.z) ? vec3(sign(hyFace.z), 0.0, 0.0) : vec3(0.0, 0.0, -sign(hyFace.x));
  vec2 hyUv2 = vec2(dot(vPositionW, hyT2), -vPositionW.y) * hyS.x;
  hyUv = vec2(hyUv.x, -vPositionW.y * hyS.x);
  float hyMeet = 0.5 * smoothstep(0.55, 1.0, min(abs(hyFace.x), abs(hyFace.z)) / max(max(abs(hyFace.x), abs(hyFace.z)), 1e-4));
  hyC4 = mix(texture(hyColorMap, vec3(hyUv, hyLayer)), texture(hyColorMap, vec3(hyUv2, hyLayer)), hyMeet);
  hyN4 = mix(texture(hyNormalMap, vec3(hyUv, hyLayer)), texture(hyNormalMap, vec3(hyUv2, hyLayer)), hyMeet);
  #endif
  float hyWall = 1.0;
  #ifdef HY_MASKED
  // facade.ts left a mark in alpha: 1 bare wall, 0.8 trim, 0.6 glass.
  hyWall = smoothstep(0.86, 0.96, hyMark);
  float hyPane = 1.0 - smoothstep(0.65, 0.75, hyMark);
  #endif
  vec3 hyDetail = hyC4.rgb * hyC4.rgb * 4.0; // over the scan's average, linear
  hyDetail = mix(vec3(dot(hyDetail, vec3(0.3333))), hyDetail, hyS.w);
  if (hyI == ${layerOf("carpet")}) hyDetail = mix(vec3(1.0), hyDetail, 0.3); // the scan is a dirty one
  // Large soft patches of wear and dirt.
  float hyMacro = 0.84 + 0.32 * hyFbm(hyUv * 0.21 + 3.7);
  #ifdef HY_TINT
  baseColor.rgb = mix(baseColor.rgb, hyTint.rgb * vColorOr1, hyWall);
  #endif
  baseColor.rgb = mix(vec3(dot(baseColor.rgb, vec3(0.3, 0.59, 0.11))), baseColor.rgb, hyI == ${layerOf("brick")} ? 0.72 : 0.84); // paint box colors, a shade calmer
  baseColor.rgb *= pow(mix(vec3(1.0), hyDetail * hyMacro, hyWall), vec3(0.4545));
  vec2 hyXy = (hyN4.xy * 2.0 - 1.0) * hyS.y * hyWall;
  hyRough = clamp(hyN4.z + hyS.z, 0.04, 1.0);
  hyAo = mix(1.0, hyN4.w, 0.85 * hyWall);
  #ifdef HY_MASKED
  hyRough = mix(mix(0.62, hyRough, hyWall), 0.06, hyPane);
  #endif
  #ifdef HY_LEAF
  baseColor.rgb *= 1.35; // bark is grey brown, not black
  #endif
  if (hyI == ${layerOf("metal")}) hyMetal = max(hyMetal, 0.55);
  #ifdef HY_GROUND
  float hyFlat = smoothstep(0.985, 0.998, hyFace.y);
  if (hyI == ${layerOf("grass")}) {
    // Real lawns are mown grass over bare soil, never one green.
    float hyBare = smoothstep(0.62, 0.8, hyFbm(vPositionW.xz * 0.09 + 41.0)) * 0.55;
    vec4 hySoil = hyTile(hyColorMap, hyUv * 1.1, ${f(layerOf("soil"))}, hyPick, 1.0, hyDx, hyDy);
    baseColor.rgb = mix(baseColor.rgb, ${v3([0.46, 0.38, 0.27])} * hySoil.rgb * 2.0, hyBare);
    baseColor.rgb *= hyLawn(vPositionW.xz);
    hyFlat *= 0.25;
    hyTurf = 1.0 - hyBare;
  }
  // Rain soaks porous ground, then stands in the low spots.
  hyPuddle = hyEnvLevel.z * hyFlat * smoothstep(0.5, 0.62, hyFbm(vPositionW.xz * 0.23 + 9.0) + 0.12 * (0.5 - hyC4.a));
  hyXy = mix(hyXy, hyRipple(vPositionW.xz, hyEnvLevel.w) * 0.22 * hyLook.w, hyPuddle);
  #endif
  normalW = normalize(hyFace + hyT * hyXy.x + hyB * hyXy.y);
}
#endif
{
  float hyWet = hyEnvLevel.z * (0.35 + 0.65 * max(hyFace.y, 0.0));
  #if defined(HY_PERSON) || defined(HY_LEAF) || defined(HY_BLADE)
  hyWet *= 0.4;
  #endif
  baseColor.rgb *= 1.0 - 0.42 * hyWet * smoothstep(0.3, 0.7, hyRough);
  hyRough = mix(mix(hyRough, hyRough * 0.4, hyWet), 0.03, hyPuddle);
  baseColor.rgb *= 1.0 - 0.45 * hyPuddle; // you see the soaked bottom, dimly
}
`;

const lighting = `
#if defined(LIGHT0)
{
  vec3 N = normalW, V = viewDirectionW, Ld = hySunDir.xyz;
  vec3 hyAlbedo = hyLin(baseColor.rgb * diffuseColor);
  hyAlbedo /= 1.0 + 0.75 * hyAlbedo; // nothing outdoors is pure white, fresh concrete is about half
  float nv = max(abs(dot(N, V)), 1e-3), nl = dot(N, Ld), rough = clamp(hyRough, 0.03, 1.0);
  // Normals that change within a pixel would sparkle, so they widen the highlight instead.
  vec3 hyVar = fwidth(N); rough = min(1.0, sqrt(rough * rough + min(0.18, dot(hyVar, hyVar) * 0.5)));
  vec3 F0 = mix(vec3(0.04), hyAlbedo, hyMetal);
  vec3 hyDiff = hyAlbedo * (1.0 - hyMetal);
  vec3 hyHalf = normalize(Ld + V);
  float nh = max(dot(N, hyHalf), 0.0), vh = max(dot(V, hyHalf), 0.0), lit = max(nl, 0.0);
  vec3 F = F0 + (1.0 - F0) * pow(1.0 - vh, 5.0);
  vec3 hySunIn = hySun.rgb * hySunVis;
  vec3 hyOut = vec3(0.0);
  #if defined(HY_LEAF) || defined(HY_BLADE)
  // Thin leaves: light from behind comes through warmer and greener.
  float hyLeafy = 1.0;
  #ifdef HY_LEAF
  hyLeafy = step(vColor.a, 0.99);
  #endif
  hySunIn = hySun.rgb * mix(${f(H.leaves.shade)} * hyLeafy * hyAo, 1.0, hySunVis); // a crown is never solid: some light always filters down
  #if defined(HY_LEAF) && defined(HY_CARDS)
  if (hyIsLeaf) {
    // A leaf shows either the face the sun shines on, or the light that comes through from behind: warmer, greener and brighter than what it reflects.
    float hyFlat2 = abs(dot(hyLeafN, Ld)), hySame = smoothstep(-0.12, 0.12, dot(hyLeafN, Ld) * dot(hyLeafN, V));
    vec3 hyPass = pow(hyAlbedo, vec3(0.8)) * ${v3(H.leaves.through)};
    hyOut += hySunIn * mix(hyPass, hyDiff, hySame) * mix(hyFlat2, 0.5, 0.35);
    hyOut += hySunIn * hyPass * pow(max(dot(-V, Ld), 0.0), 5.0) * ${f(H.leaves.glare)} * (0.3 + 0.7 * hySunVis);
  } else {
  #endif
  float hyWrap = mix(lit, clamp((nl + 0.45) / 1.45, 0.0, 1.0), hyLeafy);
  float hyBack = pow(max(dot(V, -normalize(Ld + N * 0.35)), 0.0), 3.0) * 1.5 + 0.35 * max(-nl, 0.0);
  hyOut += hyDiff * hySunIn * hyWrap;
  hyOut += hyLeafy * hySunIn * hyBack * pow(hyAlbedo, vec3(0.8)) * vec3(1.15, 1.25, 0.42);
  #if defined(HY_LEAF) && defined(HY_CARDS)
  }
  #endif
  #elif defined(HY_PERSON)
  // Skin and cloth: a soft edge between light and shade, redder where it falls off, and a rim when backlit.
  vec3 hyWrap3 = clamp((vec3(nl) + vec3(0.36, 0.2, 0.14)) / vec3(1.36, 1.2, 1.14), 0.0, 1.0);
  hyOut += hyDiff * hySunIn * hyWrap3;
  hyOut += hySunIn * (0.1 + hyAlbedo) * pow(1.0 - nv, 4.0) * smoothstep(-0.1, 0.9, dot(-V, Ld)) * 0.8;
  #else
  hyOut += hyDiff * hySunIn * lit;
  #endif
  hyOut += hySunIn * F * hyGgx(nh, max(rough, 0.05)) * hyVis(lit, nv, rough) * lit;
  // Sky light: diffuse from the blurred cube map, with the lit ground filling in from below.
  vec3 hyUp = hySky(vec3(0.0, 1.0, 0.0), 6.0);
  vec3 hyGround = mix(${v3(L.ground)}, vec3(0.75), hySun.w) * (hySun.rgb * max(Ld.y, 0.0) * ${f(L.groundLit)} + hyUp);
  vec3 hyAmb = mix(hyGround, hySky(normalize(N + vec3(0.0, 0.35, 0.0)), 5.5), smoothstep(-0.9, 0.55, N.y)) * hyEnvLevel.x;
  #if defined(HY_LEAF)
  hyAmb = mix(hyAmb, hyUp * hyEnvLevel.x, 0.35) * 1.6; // the crown's sprays also light each other
  #endif
  vec3 R = reflect(-V, N);
  float hyLod = 7.0 * sqrt(rough) * min(1.0, 0.35 + rough);
  vec3 hyRefl = mix(hyGround, hySky(vec3(R.x, max(R.y, 0.0), R.z), hyLod), smoothstep(-0.18 - rough * 0.4, 0.06 + rough * 0.3, R.y)) * hyEnvLevel.x;
  vec2 hyAB = hyBrdf(nv, rough);
  float hyOpen = mix(${f(L.leak)}, 1.0, max(hySunVis, max(hyPuddle * 0.7, hySunDir.w * 0.8))); // shaded spots also see less sky in their reflections
  #if defined(HY_LEAF) || defined(HY_BLADE)
  hyOpen *= 0.35;
  #elif defined(HY_GROUND)
  hyOpen *= mix(1.0, 0.3, hyTurf);
  #endif
  vec3 hyLamp = pow(diffuseBase, vec3(1.9)) * vec3(1.0, 1.1, 1.7); // sodium light, a little whiter than the cartoon's
  #ifdef HY_ROOM
  hyRoomLight = mix(hyRoomLight, vec3(0.62, 0.59, 0.54), max(-N.y, 0.0)); // floors and walls light the ceiling
  #endif
  vec3 hyRoomSum = hyLin(hyRoomLight + diffuseBase + emissiveColor) * ${f(L.room)}; // rooms were lit by eye, so the sum keeps their brightness and the scans add the rest
  hyOut += hyDiff * mix(hyAmb, hyRoomSum, hyEnvLevel.y) * hyAo;
  hyMirror = hyPuddle * (F0.x * hyAB.x + hyAB.y) * hyOpen;
  hyOut += mix(hyRefl, hyRoomSum * 0.6, hyEnvLevel.y) * (F0 * hyAB.x + hyAB.y) * min(1.0, hyAo + 0.2) * hyOpen;
  // Lamps and headlights arrive in diffuseBase from the other plugins.
  hyLamp *= 1.0 - hyEnvLevel.y;
  hyOut += hyAlbedo * hyLamp * ${f(L.lamps)};
  #ifdef HY_ROOM
  hyMirror = smoothstep(0.97, 0.995, hyFace.y) * pow(1.0 - min(rough, 1.0), 2.0) * (F0.x * hyAB.x + hyAB.y) * ${f(L.polish)}; // waxed boards and tiles
  #endif
  if (hyLampDir.y != 0.0) {
    vec3 hyLh = normalize(hyLampDir + V); float hyLr = max(rough, 0.12); // a globe is a wide light, so its glint is never a pinprick
    hyOut += hyLamp * ${f(L.lamps)} * F0 * hyGgx(max(dot(N, hyLh), 0.0), hyLr) * (0.25 + pow(1.0 - nv, 4.0) * 6.0) * hyOpen;
  }
  #ifdef EMISSIVEASILLUMINATION
  hyOut += hyLin(emissiveColor) * ${f(L.glow)};
  #else
  hyOut += hyLin(emissiveColor * baseColor.rgb) * ${f(L.glow)};
  #endif
  color.rgb = pow(max(hyOut, 0.0), vec3(0.4545));
}
#endif`;

export class HyperPlugin extends LatePlugin {
  look: HyperLook;
  tint: readonly number[] | null = null;
  masked = false;
  constructor(mat: StandardMaterial, private shared: HyperState) {
    super(mat, "Hyper", 100, { HYPER: false, HY_SCAN: false, HY_TAGGED: false, HY_GROUND: false, HY_LEAF: false, HY_CARDS: false, HY_BLADE: false, HY_PERSON: false, HY_ROOM: false, HY_TINT: false, HY_MASKED: false });
    this.look = hyperLook(mat.name);
    this._enable(true);
  }
  getClassName(): string { return "HyperPlugin"; }
  /** A painted wall: its own color, and whether the texture's alpha marks windows and trim. */
  paintedWall(tint: readonly number[], masked: boolean): void { this.tint = tint; this.masked = masked; this.markAllDefinesAsDirty(); }
  prepareDefines(d: Record<string, unknown>): void {
    const { kind, scan } = this.look;
    d["HYPER"] = true;
    d["HY_SCAN"] = scan !== null;
    d["HY_TAGGED"] = scan === "tagged";
    d["HY_GROUND"] = kind === "ground";
    d["HY_LEAF"] = kind === "leaf";
    d["HY_CARDS"] = /^(foliage|shrubFoliage)$/.test(this._material.name);
    d["HY_BLADE"] = kind === "blade";
    d["HY_PERSON"] = kind === "person";
    d["HY_ROOM"] = kind === "room";
    d["HY_TINT"] = this.tint !== null;
    d["HY_MASKED"] = this.masked;
  }
  protected uniforms(): PluginUniforms {
    const names = ["hyLook", "hyTint", "hySunDir", "hySun", "hyEnvLevel"];
    return { ubo: names.map((name) => ({ name, size: 4, type: "vec4" })), fragment: names.map((n) => `uniform vec4 ${n};`).join(" ") };
  }
  getAttributes(attributes: string[]): void { if (this.look.scan === "tagged") attributes.push(TAG); }
  getSamplers(samplers: string[]): void { samplers.push("hyColorMap", "hyNormalMap", "hyEnvMap"); }
  getActiveTextures(textures: BaseTexture[]): void { textures.push(this.shared.arrays.color, this.shared.arrays.normal); if (this.shared.env) textures.push(this.shared.env); }
  hasTexture(t: BaseTexture): boolean { return t === this.shared.arrays.color || t === this.shared.arrays.normal || t === this.shared.env; }
  isReadyForSubMesh(): boolean { return this.shared.env !== null; }
  bindForSubMesh(ub: UniformBuffer): void {
    const s = this.shared, k = this.look, t = this.tint ?? [1, 1, 1];
    ub.updateFloat4("hyLook", k.rough, k.metal, k.scan && k.scan !== "tagged" ? layerOf(k.scan) : 0, s.rain);
    ub.updateFloat4("hyTint", t[0]!, t[1]!, t[2]!, 1);
    ub.updateFloat4("hySunDir", ...s.sunDir, s.overcast);
    ub.updateFloat4("hySun", ...s.sun, s.snow);
    ub.updateFloat4("hyEnvLevel", s.sky, s.indoors, s.wet, s.time);
    ub.setTexture("hyColorMap", s.arrays.color);
    ub.setTexture("hyNormalMap", s.arrays.normal);
    if (s.env) ub.setTexture("hyEnvMap", s.env);
  }
  protected code(shaderType: string): PluginCode {
    // The base constructor asks for this before `look` is set, so read the name again.
    if (shaderType === "vertex") return hyperLook(this._material.name).scan === "tagged" ? { CUSTOM_VERTEX_DEFINITIONS: `attribute float ${TAG};\nvarying float vHySurface;`, CUSTOM_VERTEX_MAIN_END: `vHySurface = ${TAG};` } : null;
    if (shaderType !== "fragment") return null;
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: definitions,
      CUSTOM_FRAGMENT_UPDATE_ALPHA: "float hyMark = baseColor.a;",
      CUSTOM_FRAGMENT_BEFORE_LIGHTS: `
        #if defined(VERTEXCOLOR) || defined(INSTANCESCOLOR) && defined(INSTANCES)
        vec3 vColorOr1 = vColor.rgb;
        #else
        vec3 vColorOr1 = vec3(1.0);
        #endif
        ${surface}`,
      // Babylon repeats its light code per light. Take the sun's shadow and the sky's fill out of the sum: both are done again below.
      "!vec4 diffuse(\\d+)=light\\d+\\.vLightDiffuse;": `$0
        hyIsSun = 0.0; hyIsSky = 0.0;
        #ifdef DIRLIGHT$1
        hyIsSun = 1.0;
        #endif
        #ifdef HEMILIGHT$1
        hyIsSky = 1.0;
        #endif`,
      "!diffuseBase\\+=info\\.diffuse\\*shadow;": "if (hyIsSun > 0.5) hySunVis = shadow; else if (hyIsSky > 0.5) hyRoomLight = info.diffuse; else diffuseBase += info.diffuse * shadow;",
      CUSTOM_FRAGMENT_BEFORE_FRAGCOLOR: `
        #if defined(HY_GROUND) || defined(HY_ROOM)
        color.a = 1.0 - 0.5 * hyMirror; // volumetricFog.ts reflects the scene in the puddles
        #elif defined(HY_LEAF) || defined(HY_BLADE)
        color.a = 1.0;
        #endif`,
      CUSTOM_FRAGMENT_BEFORE_FOG: lighting,
      // Distance fades into the sky that is really behind it, not into one flat color.
      "!color\\.rgb=mix\\(vFogColor,color\\.rgb,fog\\);": `
        fog = 1.0 - hyHaze(length(vFogDistance), vFogInfos.y, vFogInfos.z);
        color.rgb = pow(mix(hySky(normalize(vec3(-viewDirectionW.x, 0.03, -viewDirectionW.z)), 3.0), hyLin(color.rgb), fog), vec3(0.4545));`,
    };
  }
}

export const hyperPlugin = (mat: StandardMaterial): HyperPlugin | null => mat.pluginManager?.getPlugin<HyperPlugin>("Hyper") ?? null;

/** Every StandardMaterial made from here on gets the Hyper shader. Call before the world builds its materials. */
export function installHyper(arrays: SurfaceArrays): HyperState {
  const shared: HyperState = { arrays, env: null, sunDir: [0, 1, 0], sun: [0, 0, 0], sky: L.sky, indoors: 0, wet: 0, rain: 0, time: 0, overcast: 0, wake: [0, 0, 0, 0], snow: 0, above: 0 };
  state = shared;
  RegisterMaterialPlugin("Hyper", (mat) => (mat instanceof StandardMaterial ? new HyperPlugin(mat, shared) : null));
  return shared;
}

const PALETTES = {
  campus: () => surfaceLookup([CONFIG.paths.colors, CONFIG.pathStyle, CONFIG.ground, CONFIG.massing, CONFIG.facade]),
  indoors: () => surfaceLookup([...Object.entries(CONFIG).filter(([k]) => k.endsWith("Interior")).map(([, v]) => v), CONFIG.residence, CONFIG.arena], indoorSurface),
  park: () => surfaceLookup([CONFIG.centennialPark.colors], (name) => (surfaceNamed(name) === "metal" ? "metal" : "stone")), // carved monuments: shaded tones must not turn into brick
};
const lookups: Partial<Record<keyof typeof PALETTES, ReturnType<typeof surfaceLookup>>> = {};
/** Hyper only: tell the shader what each vertex of a merged mesh is made of, read from its color. */
export function tagSurface(mesh: Mesh, colors: ArrayLike<number> | undefined, palette: keyof typeof PALETTES = "campus"): void {
  if (!state || !colors?.length) return;
  mesh.setVerticesBuffer(new VertexBuffer(mesh.getEngine(), tagVertices(colors, lookups[palette] ??= PALETTES[palette]()), TAG, false, false, 1));
}
export const isHyper = (scene: Scene): boolean => (scene.metadata as { hyper?: boolean } | null)?.hyper === true;
