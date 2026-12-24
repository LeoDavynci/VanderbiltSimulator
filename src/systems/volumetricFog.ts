// Sun shafts for the Hyper style: marches from the eye to each pixel through a thin haze, asking the sun's shadow map at every step whether light gets there.
import { CascadedShadowGenerator, Constants, Effect, PostProcess, Texture, type Camera, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { hyperState } from "../world/hyperMaterial";

const V = CONFIG.hyper.shafts;
const f = (v: number): string => v.toFixed(5);

Effect.ShadersStore["sunShaftsFragmentShader"] = `
precision highp float;
precision highp sampler2DArrayShadow;
varying vec2 vUV;
uniform sampler2D textureSampler;
uniform sampler2D depthMap; // meters along the view, 0 for sky
uniform sampler2DArrayShadow shadowMap;
uniform mat4 light[${CONFIG.hyper.shadows.cascades}];
uniform mat4 eyeWorld;
uniform vec4 lens; // tangents of the half field of view, haze per meter, time
uniform vec3 sunDir;
uniform vec3 sun;
float lit(vec3 p) {
  for (int i = 0; i < ${CONFIG.hyper.shadows.cascades}; i++) {
    vec4 c = light[i] * vec4(p, 1.0); vec3 q = c.xyz / c.w * 0.5 + 0.5;
    if (q.x > 0.01 && q.x < 0.99 && q.y > 0.01 && q.y < 0.99 && q.z < 1.0) return texture(shadowMap, vec4(q.xy, float(i), q.z - 0.0008));
  }
  return 1.0;
}
void main() {
  vec4 col = texture2D(textureSampler, vUV);
  float z = texture2D(depthMap, vUV).r;
  vec2 ndc = vUV * 2.0 - 1.0;
  vec3 local = vec3(ndc * lens.xy, 1.0), eye = eyeWorld[3].xyz, ray = (eyeWorld * vec4(local, 0.0)).xyz;
  float stretch = length(local); ray /= stretch;
  float far = min(z <= 0.0 ? ${f(V.reach)} : z * stretch, ${f(V.reach)});
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)) + lens.w * 0.618));
  float mu = dot(ray, sunDir), g = ${f(V.forward)}, phase = 0.0795775 * (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5) + 0.012;
  float sum = 0.0, step = far / ${f(V.steps)};
  for (int i = 0; i < ${V.steps}; i++) {
    float t = (float(i) + jitter) * step; vec3 p = eye + ray * t;
    sum += lit(p) * exp(-lens.z * t);
  }
  gl_FragColor = vec4(col.rgb + sun * (sum * step * lens.z * phase), col.a);
}`;

/** Sits between the ambient occlusion and the bloom, so shafts glow too. Needs the depth the occlusion pass already draws. */
export function sunShafts(scene: Scene, camera: Camera): PostProcess {
  const lights = Array.from({ length: CONFIG.hyper.shadows.cascades }, (_, i) => `light[${i}]`);
  const fx = new PostProcess("sunShafts", "sunShafts", [...lights, "eyeWorld", "lens", "sunDir", "sun"], ["depthMap", "shadowMap"], 1, camera, Texture.BILINEAR_SAMPLINGMODE, scene.getEngine(), false, null, Constants.TEXTURETYPE_HALF_FLOAT);
  let frame = 0;
  fx.onApply = (e) => {
    const s = hyperState(), pre = scene.prePassRenderer, generator = scene.getLightByName("sun")?.getShadowGenerator(), map = generator?.getShadowMap();
    const depth = pre?.getRenderTarget().textures[pre.getIndex(Constants.PREPASS_DEPTH_TEXTURE_TYPE)];
    const ready = s && depth && map && generator instanceof CascadedShadowGenerator && !s.indoors;
    const low = s ? 1 - Math.min(1, Math.max(0, s.sunDir[1] / V.lowSun)) : 0, haze = ready ? (V.haze + V.lowHaze * low) * (1 - s.overcast) : 0;
    const tan = Math.tan(camera.fov / 2);
    e.setFloat4("lens", tan * scene.getEngine().getAspectRatio(camera), tan, haze, frame++ % 64);
    if (!s || !depth || !map || !(generator instanceof CascadedShadowGenerator)) return;
    e.setTexture("depthMap", depth);
    e.setDepthStencilTexture("shadowMap", map);
    for (let i = 0; i < CONFIG.hyper.shadows.cascades; i++) { const m = generator.getCascadeTransformMatrix(i); if (m) e.setMatrix(`light[${i}]`, m); }
    e.setMatrix("eyeWorld", camera.getWorldMatrix());
    e.setFloat3("sunDir", ...s.sunDir);
    e.setFloat3("sun", ...s.sun);
  };
  return fx;
}
