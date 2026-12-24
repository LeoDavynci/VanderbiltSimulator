// Puddle reflections and sun shafts for the Hyper style, in one pass over the finished frame. Shafts: marches from the eye to each pixel through a thin haze, asking the sun's shadow map at every step whether light gets there.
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
uniform float skyLight;
uniform mat4 worldEye;
uniform samplerCube skyMap;
float lit(vec3 p) {
  for (int i = 0; i < ${CONFIG.hyper.shadows.cascades}; i++) {
    vec4 c = light[i] * vec4(p, 1.0); vec3 q = c.xyz / c.w * 0.5 + 0.5;
    if (q.x > 0.01 && q.x < 0.99 && q.y > 0.01 && q.y < 0.99 && q.z > 0.0 && q.z < 1.0) return texture(shadowMap, vec4(q.xy, float(i), q.z - 0.0008));
  }
  return 1.0;
}
// What stands behind a puddle: walk the mirrored ray through the frame until it passes behind something drawn there.
vec4 mirrored(vec3 p, vec3 ray) {
  vec3 a = (worldEye * vec4(p, 1.0)).xyz, d = (worldEye * vec4(ray, 0.0)).xyz;
  float t = 0.15, last = 0.0;
  for (int i = 0; i < ${V.mirrorSteps}; i++) {
    vec3 q = a + d * t; vec2 uv = q.xy / (q.z * lens.xy) * 0.5 + 0.5;
    if (q.z < 0.1 || uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);
    float there = texture2D(depthMap, uv).r;
    if (there > 0.0 && q.z > there && q.z - there < max(1.5, t * 0.25)) {
      for (int k = 0; k < 5; k++) { float m = (last + t) * 0.5; q = a + d * m; uv = q.xy / (q.z * lens.xy) * 0.5 + 0.5; if (q.z > texture2D(depthMap, uv).r) t = m; else last = m; }
      vec2 edge = smoothstep(vec2(0.0), vec2(0.12), uv) * smoothstep(vec2(0.0), vec2(0.12), 1.0 - uv);
      return vec4(texture2D(textureSampler, uv).rgb, edge.x * edge.y);
    }
    last = t; t *= ${f(V.mirrorGrow)};
  }
  return vec4(0.0);
}
void main() {
  vec4 col = texture2D(textureSampler, vUV);
  float z = texture2D(depthMap, vUV).r;
  vec2 ndc = vUV * 2.0 - 1.0;
  vec3 local = vec3(ndc * lens.xy, 1.0), eye = eyeWorld[3].xyz, ray = (eyeWorld * vec4(local, 0.0)).xyz;
  float stretch = length(local); ray /= stretch;
  float far = min(z <= 0.0 ? ${f(V.reach)} : z * stretch, ${f(V.reach)});
  float wet = clamp((1.0 - col.a) * 2.0, 0.0, 1.0); // the ground shader writes how much its puddles mirror into alpha
  if (wet > 0.004 && z > 0.0) {
    vec3 up = reflect(ray, vec3(0.0, 1.0, 0.0)); vec4 seen = mirrored(eye + ray * z * stretch, up);
    col.rgb += (seen.rgb - textureLod(skyMap, up, 1.0).rgb * skyLight) * seen.a * wet;
  }
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)) + lens.w * 0.618));
  float mu = dot(ray, sunDir), g = ${f(V.forward)}, phase = 0.0795775 * (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5) + 0.012;
  float sum = 0.0, step = far / ${f(V.steps)};
  for (int i = 0; i < ${V.steps}; i++) {
    float t = (float(i) + jitter) * step; vec3 p = eye + ray * t;
    sum += lit(p) * exp(-lens.z * t);
  }
  gl_FragColor = vec4(col.rgb + sun * (sum * step * lens.z * phase), 1.0);
}`;

/** Sits between the ambient occlusion and the bloom, so shafts glow too. Needs the depth the occlusion pass already draws. */
export function sunShafts(scene: Scene, camera: Camera): PostProcess {
  const fx = new PostProcess("sunShafts", "sunShafts", ["light", "eyeWorld", "lens", "sunDir", "sun", "skyLight", "worldEye"], ["depthMap", "shadowMap", "skyMap"], 1, camera, Texture.BILINEAR_SAMPLINGMODE, scene.getEngine(), false, null, Constants.TEXTURETYPE_HALF_FLOAT);
  const n = CONFIG.hyper.shadows.cascades, lights = new Float32Array(n * 16);
  let frame = 0;
  fx.onApply = (e) => {
    const s = hyperState(), pre = scene.prePassRenderer, generator = scene.getLightByName("sun")?.getShadowGenerator(), map = generator?.getShadowMap();
    const depth = pre?.getRenderTarget().textures[pre.getIndex(Constants.PREPASS_DEPTH_TEXTURE_TYPE)];
    const ready = s && depth && map && generator instanceof CascadedShadowGenerator && !s.indoors;
    const low = s ? 1 - Math.min(1, Math.max(0, s.sunDir[1] / V.lowSun)) : 0, haze = ready ? (V.haze + V.lowHaze * low) * (1 - s.overcast) * Math.exp(-s.above / V.mistHeight) : 0; // the mist hugs the ground
    const tan = Math.tan(camera.fov / 2);
    e.setFloat4("lens", tan * scene.getEngine().getAspectRatio(camera), tan, haze, frame++ % 64);
    if (!s || !depth || !map || !(generator instanceof CascadedShadowGenerator)) return;
    e.setTexture("depthMap", depth);
    e.setDepthStencilTexture("shadowMap", map);
    for (let i = 0; i < n; i++) generator.getCascadeTransformMatrix(i)?.copyToArray(lights, i * 16);
    e.setMatrices("light", lights);
    e.setMatrix("eyeWorld", camera.getWorldMatrix());
    e.setMatrix("worldEye", camera.getViewMatrix());
    e.setFloat("skyLight", s.indoors ? 0 : s.sky);
    e.setTexture("skyMap", s.env);
    e.setFloat3("sunDir", ...s.sunDir);
    e.setFloat3("sun", ...s.sun);
  };
  return fx;
}
