import { MaterialPluginBase, RawTexture, Scene, StandardMaterial, Texture } from "@babylonjs/core";
import type { BaseTexture, UniformBuffer } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { bundleAtlasData } from "./foliageAtlas";

const F = CONFIG.foliage;
const K = CONFIG.trees.clumps;
const A = K.atlas;
const P = CONFIG.trees.proxy;
const T = CONFIG.trees;
const bundleVaryings = "varying vec3 vBundleUv; varying vec2 vProxyUv;";
const glslVec3 = (components: readonly [number, number, number]) => `vec3(${components.map(x => x.toFixed(2)).join(", ")})`;

const frac = (x: number) => x - Math.floor(x);
const hash2 = (x: number, y: number, seed: number) => frac(Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453);
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Pure: tileable value noise in 0..1, lattice of `cells` wrapped at the edges. u, v in 0..1. */
export function tileNoise(u: number, v: number, cells: number, seed: number): number {
  const x = u * cells, y = v * cells, x0 = Math.floor(x), y0 = Math.floor(y), fx = smooth(x - x0), fy = smooth(y - y0);
  const h = (i: number, j: number) => hash2(((i % cells) + cells) % cells, ((j % cells) + cells) % cells, seed);
  const a = h(x0, y0) + (h(x0 + 1, y0) - h(x0, y0)) * fx, b = h(x0, y0 + 1) + (h(x0 + 1, y0 + 1) - h(x0, y0 + 1)) * fx;
  return a + (b - a) * fy;
}

/** Pure: RGBA bytes of a leaf speckle, grey between texMin and texMax so vertex and instance colors keep the hue. */
export function leafTextureData(size: number, seed: number, lo = F.texMin, hi = F.texMax): Uint8Array {
  const d = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const u = i / size, v = j / size;
    const n = 0.5 * tileNoise(u, v, 8, seed) + 0.3 * tileNoise(u, v, 16, seed + 1) + 0.2 * tileNoise(u, v, 32, seed + 2);
    const g = Math.round(255 * (lo + (hi - lo) * Math.min(1, Math.max(0, (n - 0.2) / 0.6))));
    d.set([g, g, g, 255], (j * size + i) * 4);
  }
  return d;
}

/** Pure: distance from the camera and projected clump center in normalized screen coordinates. */
export function clumpScale(dist: number, near: number, far: number, screenX = 0, screenY = 0, edgeSizeLimit = 1): number {
  const scale = smooth(Math.min(1, Math.max(0, (dist - near) / (far - near))));
  const edge = Math.max(Math.abs(screenX), Math.abs(screenY));
  const peripheral = smooth(Math.min(1, Math.max(0, (edge - F.shrinkEdgeStart) / (F.shrinkEdgeFull - F.shrinkEdgeStart))));
  const edgeScale = Math.max(scale, Math.min(1, edgeSizeLimit));
  return scale + (edgeScale - scale) * peripheral;
}

/** Pure: horizontal sway (x, z) in meters. Mirrors the GLSL below. h is local height 0..1 on the unit tree, scale is the instance height. */
export function windOffset(h: number, phase: number, t: number, scale: number, amp = F.windAmp, start = F.windStart, full = F.windFull): [number, number] {
  const k = Math.min(1, Math.max(0, (h - start) / (full - start))), f = smooth(k) * amp * scale;
  return [f * Math.sin(t + phase), f * 0.6 * Math.sin(t * 1.3 + phase * 1.7)];
}
/** Pure: sway phase from the instance origin. */
export const windPhase = (x: number, z: number) => x * 0.37 + z * 0.53;

class WindPlugin extends MaterialPluginBase {
  time = 0;
  constructor(mat: StandardMaterial, private bundleMap: RawTexture, private nearShrink: boolean, private simpleFoliage: boolean) {
    super(mat, "TreeWind", 200, { SIMPLE_FOLIAGE: simpleFoliage });
    this._enable(true);
  }
  getClassName() { return "WindPlugin"; }
  prepareDefines(defines: Record<string, boolean>) { defines["SIMPLE_FOLIAGE"] = this.simpleFoliage; }
  getUniforms() { return { ubo: [{ name: "windTime", size: 1, type: "float" }, { name: "nearShrink", size: 1, type: "float" }], vertex: "uniform float windTime; uniform float nearShrink;" }; }
  getSamplers(samplers: string[]) { samplers.push("bundleMap"); }
  getActiveTextures(textures: BaseTexture[]) { textures.push(this.bundleMap); }
  hasTexture(texture: BaseTexture) { return texture === this.bundleMap; }
  dispose(forceDisposeTextures?: boolean) { if (forceDisposeTextures) this.bundleMap.dispose(); }
  bindForSubMesh(ub: UniformBuffer) {
    ub.updateFloat("windTime", this.time);
    ub.updateFloat("nearShrink", this.nearShrink ? 1 : 0);
    ub.setTexture("bundleMap", this.bundleMap);
  }
  getCustomCode(shaderType: string): { [point: string]: string } | null {
    if (shaderType === "fragment") {
      // Bark keeps the screen-door fade. The atlas defines the leaf silhouettes.
      return {
        CUSTOM_FRAGMENT_DEFINITIONS: `${bundleVaryings}
          uniform sampler2D bundleMap;
          const float bayer4[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);`,
        CUSTOM_FRAGMENT_MAIN_BEGIN: `
          float bundleTone = 1.0;
          if (vBundleUv.z > 0.5) {
            vec2 tileUv = (vBundleUv.xy * ${(A.tileSize - 1).toFixed(1)} + 0.5) / ${A.tileSize.toFixed(1)};
            vec2 atlasUv = vec2((tileUv.x + vBundleUv.z - 1.0) / ${A.variants.toFixed(1)}, tileUv.y);
            vec4 bundle = texture2D(bundleMap, atlasUv);
            if (bundle.a < ${A.alphaCut.toFixed(2)}) discard;
            bundleTone = bundle.r;
          }
          if (vColor.a >= 0.99) {
            #ifndef SIMPLE_FOLIAGE
            float camDist = length(vPositionW - vEyePosition.xyz);
            float keep = clamp((camDist - ${F.fadeNear.toFixed(2)}) / ${(F.fadeFar - F.fadeNear).toFixed(2)}, 0.0, 1.0);
            ivec2 fc = ivec2(gl_FragCoord.xy) & 3;
            if (keep < (bayer4[fc.y * 4 + fc.x] + 0.5) / 16.0) discard;
            #endif
          }`,
        CUSTOM_FRAGMENT_UPDATE_DIFFUSE: `
          if (vBundleUv.z > 0.5) {
            baseColor.rgb *= bundleTone;
          } else if (vColor.a < 0.99) {
            #ifndef SIMPLE_FOLIAGE
            if (vColor.a > ${((F.staticLeafAlpha + F.proxyLeafAlpha) / 2).toFixed(4)}) {
              if (!gl_FrontFacing) discard;
              float facing = dot(normalW, viewDirectionW);
              float fringe = 1.0 - smoothstep(${P.fringeFacing[0].toFixed(2)}, ${P.fringeFacing[1].toFixed(2)}, facing);
              if (fringe > 0.0) {
                vec2 maskUv = vProxyUv * vec2(${(P.fringeTilesPerMeter / A.variants).toFixed(5)}, ${P.fringeTilesPerMeter.toFixed(3)});
                float leafMask = texture2D(bundleMap, maskUv).a;
                // Stagger a second sample so the transparent gutters never form a continuous seam.
                vec2 stagger = vec2(${(0.5 / A.variants).toFixed(3)}, 0.5);
                leafMask = max(leafMask, texture2D(bundleMap, maskUv + stagger).a);
                if (mix(1.0, leafMask, fringe) < ${P.fringeCut.toFixed(2)}) discard;
              }
            }
            #endif
            // Fine material variation along the solid canopy, independent of the scene light.
            vec3 cell = floor(vPositionW * ${P.grainCellsPerMeter.toFixed(2)});
            vec3 grain = fract(cell * 0.1031);
            grain += dot(grain, grain.yzx + 33.33);
            float fleck = fract((grain.x + grain.y) * grain.z);
            baseColor.rgb *= mix(${P.grainShade[0].toFixed(2)}, ${P.grainShade[1].toFixed(2)}, fleck);
          }`,
        CUSTOM_FRAGMENT_BEFORE_FOG: `
          if (vColor.a < 0.99) {
            float incident = dot(diffuseBase, vec3(0.2126, 0.7152, 0.0722));
            float sunlit = smoothstep(${K.lightingBlend[0].toFixed(2)}, ${K.lightingBlend[1].toFixed(2)}, incident);
            color.rgb *= mix(${glslVec3(K.shadeFilter)}, ${glslVec3(K.sunFilter)}, sunlit);
          }`,
      };
    }
    if (shaderType !== "vertex") return null;
    return {
      // For billboard clumps, alpha stores the radius and UV stores the offset in radii.
      CUSTOM_VERTEX_DEFINITIONS: bundleVaryings,
      CUSTOM_VERTEX_UPDATE_WORLDPOS: `
        vBundleUv = vec3(0.0);
        vProxyUv = vec2(0.0);
        float wh = positionUpdated.y;
        if (color.a < ${F.staticLeafAlpha.toFixed(2)}) {
          float cardU = (fract(uv.x) - ${A.uvTilePadding.toFixed(2)}) / ${(1 - 2 * A.uvTilePadding).toFixed(2)};
          vec2 cardUv = vec2(cardU, uv.y);
          vec2 bo = (cardUv - 0.5) * 2.0;
          vec3 bc = worldPos.xyz - (finalWorld * vec4(bo * color.a, 0.0, 0.0)).xyz;
          float dist = length((view * vec4(bc, 1.0)).xyz);
          float treeRadius = length(finalWorld[0].xyz);
          float radius = color.a * treeRadius;
          float scale = smoothstep(${F.shrinkNear.toFixed(2)}, ${F.shrinkFar.toFixed(2)}, dist);
          scale = mix(1.0, scale, nearShrink); // a uniform, since materials with the same defines share one compiled shader
          if (scale < 1.0) {
            vec4 clipCenter = viewProjection * vec4(bc, 1.0);
            float clipDepth = max(clipCenter.w, 0.001);
            vec2 screen = abs(clipCenter.xy) / clipDepth;
            float edge = max(screen.x, screen.y);
            float verticalProjection = length(vec3(viewProjection[0][1], viewProjection[1][1], viewProjection[2][1]));
            float edgeCap = min(1.0, ${F.shrinkEdgeRadius.toFixed(2)} * clipDepth / (radius * verticalProjection));
            scale = mix(scale, max(scale, edgeCap), smoothstep(${F.shrinkEdgeStart.toFixed(2)}, ${F.shrinkEdgeFull.toFixed(2)}, edge));
          }
          float bs = radius * scale;
          #ifdef INSTANCESCOLOR
          // Thin crowns: instance alpha is the share of clumps a tree keeps. Big clumps deep in the crown go first and small outer ones
          // stay, mixed with a hash of each clump's cell in the unit tree so the thinning comes in patches.
          vec3 clumpMid = positionUpdated - vec3(bo * color.a, 0.0);
          float patchy = fract(sin(dot(floor(clumpMid * ${T.leafCell.toFixed(2)}), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
          float bigness = clamp((color.a - ${K.sizeRange[0].toFixed(3)}) / ${(K.sizeRange[1] * (1 + K.barkFillBoost) - K.sizeRange[0]).toFixed(3)}, 0.0, 1.0);
          float depthIn = 1.0 - clamp(length(vec3(clumpMid.x / ${T.thinInner.radius.toFixed(2)}, (clumpMid.y - ${T.thinFar.centerY.toFixed(3)}) / ${T.thinInner.halfHeight.toFixed(2)}, clumpMid.z / ${T.thinInner.radius.toFixed(2)})), 0.0, 1.0);
          bs *= step(mix(patchy, 0.5 * bigness + 0.5 * depthIn, ${T.innerWeight.toFixed(2)}), instanceColor.a);
          #endif
          vec3 rightW = vec3(view[0][0], view[1][0], view[2][0]);
          vec3 upW = vec3(view[0][1], view[1][1], view[2][1]);
          vec3 frontW = -vec3(view[0][2], view[1][2], view[2][2]);
          vBundleUv = vec3(cardUv, floor(uv.x) + 1.0);
          float depth = sqrt(max(0.0, 1.0 - dot(bo, bo)));
          worldPos.xyz = bc + (rightW * bo.x + upW * bo.y + frontW * depth * ${K.leafRelief.toFixed(2)}) * bs;
          wh -= bo.y * color.a;

        }
        #ifdef INSTANCESCOLOR
        else if (color.a < 0.99 && instanceColor.a < 0.999) {
          // Far solid crowns of thin trees shrink toward the crown middle.
          vec3 crownMid = vec3(0.0, ${T.thinFar.centerY.toFixed(3)}, 0.0);
          worldPos = finalWorld * vec4(crownMid + (positionUpdated - crownMid) * mix(${T.thinFar.minScale.toFixed(3)}, 1.0, instanceColor.a), 1.0);
        }
        #endif
        float wk = clamp((wh - ${F.windStart.toFixed(3)}) / ${(F.windFull - F.windStart).toFixed(3)}, 0.0, 1.0);
        float wf = wk * wk * (3.0 - 2.0 * wk) * ${F.windAmp.toFixed(4)} * length(finalWorld[1].xyz);
        float wp = finalWorld[3].x * 0.37 + finalWorld[3].z * 0.53;
        worldPos.x += wf * sin(windTime + wp);
        worldPos.z += wf * 0.6 * sin(windTime * 1.3 + wp * 1.7);
        if (color.a > ${((F.staticLeafAlpha + F.proxyLeafAlpha) / 2).toFixed(4)} && color.a < 0.99) {
          // Anchor the facing-plane mask to each tree so the textured rim stays coherent.
          vec3 root = finalWorld[3].xyz;
          vProxyUv = (view * vec4(worldPos.xyz - root, 0.0)).xy + root.xz;
        }`,
      // Babylon drops vertex alpha on opaque meshes. Forward the marker without enabling blending.
      CUSTOM_VERTEX_MAIN_END: `vColor.a = color.a;`,
    };
  }
}

/** Tree material: leaf speckle texture plus wind sway. Advance with setTime. Shadow casters do not sway (the shadow pass uses its own shader). */
export function createFoliageMaterial(scene: Scene, name: string, nearShrink = true, simpleFoliage = false): { mat: StandardMaterial; setTime: (t: number) => void } {
  const mat = new StandardMaterial(name, scene);
  mat.specularColor.set(0, 0, 0);
  mat.backFaceCulling = false; // leaf cards are flat and seen from both sides
  const tex = RawTexture.CreateRGBATexture(leafTextureData(F.texSize, F.texSeed), F.texSize, F.texSize, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE);
  tex.uScale = tex.vScale = F.uvScale;
  mat.diffuseTexture = tex;
  const bundleMap = RawTexture.CreateRGBATexture(bundleAtlasData(), A.tileSize * A.variants, A.tileSize, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE);
  bundleMap.name = "foliageBundles";
  bundleMap.wrapU = bundleMap.wrapV = Texture.WRAP_ADDRESSMODE;
  bundleMap.gammaSpace = false;
  const plugin = new WindPlugin(mat, bundleMap, nearShrink, simpleFoliage);
  return { mat, setTime: (t) => { plugin.time = t * F.windSpeed; } };
}
