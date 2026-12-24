// The Hyper look of people: skin with pores and soft light, hair with strands and a shine along them, woven and knitted cloth, eyes.
// GLSL that hyperMaterial.ts includes for the realistic bodies, and their textures.
import { Constants, RawTexture2DArray, Texture, type BaseTexture, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { KIND } from "../player/realBodyData";

const P = CONFIG.hyper.people;
/** Vertex attribute: u, v, texture layer (fur: how dense), kind of stuff (see KIND; its fraction is a shade or a height). */
export const WEAR = "hyWear";

export interface PersonTextures { color: RawTexture2DArray; normal: RawTexture2DArray; skin: RawTexture2DArray }
let shown: PersonTextures | null = null;
const SKINS = ["skinM", "skinF", "skinDM", "skinDF"];

function array(scene: Scene, name: string, size: number, layers: number, data: Uint8Array): RawTexture2DArray {
  const t = new RawTexture2DArray(data, size, size, layers, Constants.TEXTUREFORMAT_RGBA, scene, size > 1, false, size > 1 ? Texture.TRILINEAR_SAMPLINGMODE : Texture.NEAREST_SAMPLINGMODE);
  t.name = name;
  t.wrapU = t.wrapV = Texture.WRAP_ADDRESSMODE;
  t.anisotropicFilteringLevel = Math.min(8, scene.getEngine().getCaps().maxAnisotropy);
  return t;
}
/** Grey stand ins until the pictures arrive. */
export function personTextures(scene: Scene): PersonTextures {
  if (shown) return shown;
  const fill = (n: number, px: readonly number[]): Uint8Array => Uint8Array.from({ length: n * 4 }, (_, i) => px[i % 4]!);
  return (shown = { color: array(scene, "wearColor", 1, P.layers.length, fill(P.layers.length, [128, 255, 0, 255])), normal: array(scene, "wearNormal", 1, P.normalLayers, fill(P.normalLayers, [128, 128, 255, 255])), skin: array(scene, "skinColor", 1, 4, fill(4, [190, 150, 130, 255])) });
}
async function pixels(url: string, size: number): Promise<Uint8ClampedArray | null> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const image = await createImageBitmap(await r.blob()), ctx = new OffscreenCanvas(size, size).getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0, size, size);
  image.close();
  return ctx.getImageData(0, 0, size, size).data;
}
export async function loadPersonTextures(scene: Scene): Promise<void> {
  const load = async (name: string, size: number, files: readonly (string | null)[], px: readonly number[]): Promise<RawTexture2DArray> => {
    const n = size * size * 4, data = new Uint8Array(n * files.length);
    await Promise.all(files.map(async (f, i) => { const d = f && await pixels(`/assets/people/${f}.webp`, size); if (d) data.set(d, i * n); else for (let k = 0; k < n; k++) data[i * n + k] = px[k % 4]!; }));
    return array(scene, name, size, files.length, data);
  };
  const hasFolds = (n: string): boolean => n !== "plain" && n !== "brows";
  const [color, normal, skin] = await Promise.all([
    load("wearColor", P.layerSize, P.layers.map((n) => (n === "plain" ? null : `${n}_c`)), [128, 255, 0, 255]),
    load("wearNormal", P.layerSize, P.layers.slice(0, P.normalLayers).map((n) => (hasFolds(n) ? `${n}_n` : null)), [128, 128, 255, 255]),
    load("skinColor", P.skinSize, SKINS, [190, 150, 130, 255]),
  ]);
  const old = shown;
  shown = { color, normal, skin };
  for (const t of old ? Object.values(old) as BaseTexture[] : []) t.dispose();
}
export const currentPersonTextures = (): PersonTextures | null => shown;

const f = (v: number): string => v.toFixed(5), v3 = (c: readonly number[]): string => `vec3(${c.map(f).join(",")})`;
export const PERSON_VERTEX_DEF = `attribute vec4 ${WEAR};\nvarying vec4 vHyWear;\nvarying vec3 vHyRest;\nvarying vec3 vHyRestN;`;
/** Crowd vertices whose color is their own, not the person's: this much is added to their kind. */
export const OWN_COLOR = 100;
/** How dark a skin tone is, 0 to 1: which of the two skin pictures it takes after. */
export const skinDark = (c: readonly number[]): number => Math.min(0.99, Math.max(0, (0.62 - (0.3 * c[0]! + 0.59 * c[1]! + 0.11 * c[2]!)) / 0.36));
export const PERSON_VERTEX_MAIN = `vHyWear = ${WEAR}; vHyRest = position; vHyRestN = normal;
#ifdef INSTANCESCOLOR
if (vHyWear.w >= ${f(OWN_COLOR)}) { vHyWear.w -= ${f(OWN_COLOR)}; vColor.rgb = color.rgb; }
else if (vHyWear.w == ${f(KIND.skin)}) vHyWear.w += clamp((0.62 - dot(vColor.rgb, vec3(0.3, 0.59, 0.11))) / 0.36, 0.0, 0.97);
#endif`;
export const PERSON_DEFS = `
uniform highp sampler2DArray hyWearColor;
uniform highp sampler2DArray hyWearNormal;
uniform highp sampler2DArray hySkinColor;
varying vec4 vHyWear;
varying vec3 vHyRest;
varying vec3 vHyRestN;
float hyKindF = 0.0, hySkin = 0.0, hySheen = 0.0, hyHair = 0.0, hyShine = 1.0;
int hyKind = 0;
vec3 hyStrand = vec3(0.0, 1.0, 0.0);
const vec3 hySkinMean[4] = vec3[4](${P.skinMean.map(v3).join(",")});
float hyCell(vec2 p) { return hyHash(floor(p)); }`;

/** Runs before the surface code: color, normal and roughness of what this vertex is made of. */
export const PERSON_SURFACE = `
{
  hyKind = int(floor(vHyWear.w + 0.02)); hyKindF = clamp(vHyWear.w - float(hyKind), 0.0, 1.0);
  vec2 uv = vHyWear.xy;
  vec3 dp1 = dFdx(vPositionW), dp2 = dFdy(vPositionW); vec2 du1 = dFdx(uv), du2 = dFdy(uv);
  vec3 pT = cross(dp2, normalW) * du1.x + cross(normalW, dp1) * du2.x, pB = cross(dp2, normalW) * du1.y + cross(normalW, dp1) * du2.y;
  float pS = inversesqrt(max(max(dot(pT, pT), dot(pB, pB)), 1e-20));
  pT *= pS; pB *= pS;
  float px = length(fwidth(vHyRest)); // meters of body per pixel
  vec2 weave = vec2(abs(vHyRestN.x) > abs(vHyRestN.z) ? vHyRest.z : vHyRest.x, vHyRest.y);
  vec3 col = baseColor.rgb; vec2 bump = vec2(0.0);
  if (hyKind == ${KIND.skin}) {
    hySkin = 1.0;
    int g = int(vHyWear.z + 0.5);
    vec3 a = texture(hySkinColor, vec3(uv, float(g))).rgb, b = texture(hySkinColor, vec3(uv, float(g + 2))).rgb;
    vec3 da = hyLin(a) / hySkinMean[g], db = hyLin(b) / hySkinMean[g + 2];
    vec3 d = mix(da, db, hyKindF * 0.8);
    float lum = dot(d, vec3(0.3, 0.59, 0.11));
    d = mix(vec3(lum), d, 0.85);
    d = mix(vec3(1.0), d, ${f(P.skinDetail)});
    col = pow(max(hyLin(col) * mix(${v3(P.skinTone[0]!)}, ${v3(P.skinTone[1]!)}, hyKindF) * clamp(d, 0.05, 1.8), 0.0), vec3(0.4545));
    // Pores and fine lines, up close only.
    float near = 1.0 - smoothstep(0.0004, 0.0011, px);
    if (near > 0.0) { vec2 q = uv * ${f(P.pores[0]!)}; float e = 0.35; float h0 = hyNoise(q) + 0.5 * hyNoise(q * 2.3); bump += near * ${f(P.pores[1]!)} * vec2(hyNoise(q + vec2(e, 0)) + 0.5 * hyNoise((q + vec2(e, 0)) * 2.3) - h0, hyNoise(q + vec2(0, e)) + 0.5 * hyNoise((q + vec2(0, e)) * 2.3) - h0); }
    hyRough = ${f(P.skinRough)} + 0.12 * (hyNoise(uv * 60.0) - 0.5);
  } else if (hyKind == ${KIND.hair}) {
    vec4 t = texture(hyWearColor, vec3(uv, vHyWear.z));
    if (hyKindF > 0.3) { // locs: twisted ropes
      float tw = sin((uv.x * 2.0 + vHyRest.y * 90.0) * 6.2831) * 0.5 + 0.5;
      t = vec4(0.32 + 0.3 * tw + 0.12 * hyNoise(vec2(uv.x * 30.0, vHyRest.y * 900.0)), 1.0, 0.0, 1.0); bump = vec2(0.0, (tw - 0.5) * 0.9);
    }
    float cut = t.g - 0.22 - 0.3 * hyHash(gl_FragCoord.xy);
    if (cut < 0.0) discard;
    // Strands of our own, since the pictures are too coarse for a close look.
    vec2 sq = uv * vec2(${f(P.strands[0]!)}, ${f(P.strands[1]!)}); float bend = hyNoise(uv * vec2(14.0, 5.0)) * 5.0;
    float st = hyNoise(vec2(sq.x + bend, sq.y)) * 0.6 + hyNoise(vec2(sq.x * 0.31 + bend * 0.31, sq.y + 9.0)) * 0.4;
    st = mix(st, 0.5, smoothstep(0.0009, 0.004, px));
    if (hyKindF < 0.3) { t.r = clamp(t.r * (1.0 + ${f(P.strands[2]!)} * (st - 0.5) * 2.0), 0.08, 0.95); bump += vec2((st - 0.5) * 1.1, 0.0); }
    col = pow(max(hyLin(col) * pow(t.r * 2.0, 1.2) * ${f(P.hairGain)} + 0.0015, 0.0), vec3(0.4545));
    hyHair = 1.0; hyRough = 0.5; hyAo = clamp(0.35 + t.r, 0.4, 1.0); hyStrand = normalize(pB + pT * 0.12 * (hyNoise(uv * vec2(90.0, 6.0)) - 0.5));
  } else if (hyKind == ${KIND.fur}) {
    // One strand per cell, each with its own length; shells above a strand's tip are cut away.
    float h = hyKindF / 0.9; vec2 q = uv * ${f(P.fur.strands)}; float r = hyCell(q);
    vec2 c = fract(q) - 0.5; float thick = 1.0 - dot(c, c) * 2.2 * h;
    float far = smoothstep(0.0006, 0.0018, px); // from afar it is an even coat
    float keep = mix(min(r * 1.25, thick), 0.62, far) * smoothstep(0.0, 0.55, vHyWear.z + 0.18 * (hyNoise(uv * 160.0) - 0.5));
    if (keep < h * 0.75 + 0.12) discard;
    col = pow(hyLin(col) * (0.45 + 0.75 * h * (0.6 + 0.6 * r)), vec3(0.4545));
    hyHair = 0.5; hyRough = 0.72; hyStrand = normalize(normalW + 0.4 * pB); hyAo = 0.55 + 0.45 * h;
  } else if (hyKind == ${KIND.eye}) {
    vec2 d = uv * 2.0 - 1.0; float r = length(d);
    // The iris lies under the clear dome, so it shifts a little with the view.
    vec3 vt = viewDirectionW; vec2 shift = vec2(dot(vt, pT), dot(vt, pB)) * 0.05 * smoothstep(0.55, 0.2, r); d += shift; float ri = length(d);
    float an = atan(d.y, d.x), fib = 0.55 + 0.9 * hyNoise(vec2(an * 14.0, ri * 9.0)) * hyNoise(vec2(an * 37.0, 3.0));
    float iris = smoothstep(0.475, 0.445, ri), pupil = smoothstep(0.185, 0.165, ri), ring = smoothstep(0.36, 0.46, ri);
    float vein = smoothstep(0.72, 0.9, hyNoise(d * vec2(9.0, 26.0) + 3.0)) * smoothstep(0.55, 0.9, r);
    vec3 white = mix(vec3(0.66, 0.63, 0.6), vec3(0.62, 0.36, 0.32), 0.25 * vein + 0.35 * smoothstep(0.75, 1.0, r));
    vec3 ic = hyLin(col) * 1.9 * fib * mix(1.0, 0.25, ring) + 0.012;
    col = pow(mix(white, mix(ic, vec3(0.004), pupil), iris), vec3(0.4545));
    hyRough = 0.05; hyAo = 0.8 - 0.35 * smoothstep(0.1, 0.5, uv.y - 0.5); hySkin = 0.3;
  } else if (hyKind == ${KIND.lens}) { col = vec3(0.14); hyRough = 0.06; hyShine = 2.0; }
  else if (hyKind == ${KIND.wet}) { hyRough = 0.16; hyAo = 0.62; hySkin = 0.6; }
  else if (hyKind == ${KIND.plastic}) { hyRough = hyKindF > 0.3 ? 0.28 : 0.3; hyMetal = hyKindF > 0.3 ? 0.9 : 0.0; }
  else {
    // Cloth: the scan's folds, then the weave itself when close.
    int l = int(vHyWear.z + 0.5);
    vec4 t = texture(hyWearColor, vec3(uv, float(l)));
    col = pow(${f(P.cloth)} * hyLin(col) * pow(t.r * 2.0, hyKind == ${KIND.denim} ? 0.9 : 1.2) * mix(0.55, 1.0, t.g), vec3(0.4545));
    hyAo = 0.25 + 0.75 * t.g;
    if (l < ${P.normalLayers}) { vec2 n = texture(hyWearNormal, vec3(uv, float(l))).xy * 2.0 - 1.0; bump += n * ${f(P.folds)}; }
    float thread = hyKind == ${KIND.knit} ? ${f(P.weave.knit)} : hyKind == ${KIND.canvas} ? ${f(P.weave.canvas)} : hyKind == ${KIND.denim} ? ${f(P.weave.denim)} : ${f(P.weave.jersey)};
    float near = 1.0 - smoothstep(thread * 0.25, thread * 0.8, px);
    vec2 q = weave / thread * 6.2831; float w = 0.0; vec2 s = vec2(0.0);
    if (hyKind == ${KIND.denim}) { float a = q.x + q.y; w = sin(a); s = vec2(cos(a)) * 0.35; }
    else if (hyKind == ${KIND.knit}) { float a = q.x, z = q.y + abs(sin(a * 0.5)) * 2.6; w = 0.6 * abs(sin(a * 0.5)) + 0.4 * sin(z); s = vec2(cos(a * 0.5) * sign(sin(a * 0.5)) * 0.8, cos(z) * 0.35); }
    else if (hyKind == ${KIND.canvas}) { w = sin(q.x) * sin(q.y); s = vec2(cos(q.x) * sin(q.y), sin(q.x) * cos(q.y)) * 0.35; }
    else if (hyKind != ${KIND.leather}) { w = sin(q.x) * 0.5 + 0.25 * sin(q.y * 1.4); s = vec2(cos(q.x), 0.4 * cos(q.y * 1.4)) * 0.25; }
    if (hyKind != ${KIND.leather}) col *= 1.0 + near * 0.11 * w;
    bump += s * near * 0.5;
    float fuzz = hyNoise(weave * 900.0) - 0.5; col *= 1.0 + 0.08 * fuzz * (1.0 - smoothstep(0.0008, 0.003, px));
    if (hyKind == ${KIND.fleece}) bump += vec2(hyFbm(weave * 110.0) - 0.5, hyFbm(weave * 110.0 + 7.0) - 0.5) * 0.5;
    // Soft creases of their own where the scan brings none.
    if (hyKind != ${KIND.leather} && hyKind != ${KIND.knit}) {
      // Drapes: long soft folds, slanting off the shoulders and hanging lower down.
      vec2 q = vec2(vHyRest.x + vHyRest.z * 0.8 + vHyRest.y * 0.4 * clamp(vHyRest.x * 7.0, -1.0, 1.0), vHyRest.y * 0.3 - vHyRest.z * 0.2) * 9.0; const vec2 e = vec2(0.2, 0.0);
      float r0 = hyNoise(q) + 0.45 * hyNoise(q * 2.1 + 3.0);
      bump -= vec2(hyNoise(q + e) + 0.45 * hyNoise((q + e) * 2.1 + 3.0) - r0, hyNoise(q + e.yx) + 0.45 * hyNoise((q + e.yx) * 2.1 + 3.0) - r0) / e.x * ${f(P.creases)} * (hyKind == ${KIND.denim} ? 0.4 : 1.0);
    }
    if (hyKind != ${KIND.leather}) bump += (l == 0 ? 1.0 : 0.6) * vec2(hyNoise(vHyRest.xy * 21.0 + vHyRest.z * 17.0) - 0.5, hyNoise(vHyRest.yx * vec2(13.0, 24.0) + 5.0) - 0.5) * 0.28;
    hyRough = hyKind == ${KIND.leather} ? 0.5 : hyKind == ${KIND.canvas} ? 0.72 : 0.86; hySheen = hyKind == ${KIND.leather} ? 0.0 : hyKind == ${KIND.canvas} ? 0.4 : 1.0;
  }
  baseColor.rgb = col;
  normalW = normalize(normalW + pT * bump.x + pB * bump.y);
}`;

/** Added to the light sum: shine along hair strands, the glow of cloth fibers at the edge, light through skin. */
export const PERSON_LIGHT = `
  hyAmb *= mix(vec3(1.0), vec3(1.16, 0.98, 0.92), hySkin); // light that went through the skin comes back red
  if (hyHair > 0.0) {
    float th = dot(hyStrand, hyHalf), sn = sqrt(max(0.0, 1.0 - th * th)), th2 = dot(normalize(hyStrand + N * 0.16), hyHalf), sn2 = sqrt(max(0.0, 1.0 - th2 * th2));
    float vis = clamp(nl * 0.7 + 0.35, 0.0, 1.0) * hyHair;
    hyOut += hySunIn * vis * (vec3(${f(P.hairShine[0]!)}) * pow(sn, 160.0) + hyAlbedo * ${f(P.hairShine[1]!)} * pow(sn2, 34.0));
    float ts = sqrt(max(0.0, 1.0 - pow(dot(hyStrand, V), 2.0)));
    hyOut += hyAmb * (hyAlbedo * 0.35 + 0.012) * pow(ts, 6.0) * hyHair;
  }
  if (hySheen > 0.0) hyOut += (hySunIn * lit * 0.35 + hyAmb) * (0.25 * hyAlbedo + 0.012) * pow(1.0 - nv, 3.0) * hySheen * ${f(P.sheen)};`;
