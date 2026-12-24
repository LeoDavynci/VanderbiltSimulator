// The Hyper style's sky in linear light: sunlight scattered through a round atmosphere (Rayleigh, haze and ozone), so noon blue, sunset orange and
// dusk purple all come from the same numbers. skyDome.ts draws it and the reflections and fog read it back from the sky cube map.
import { CONFIG } from "../core/config";

const A = CONFIG.hyper.sky;
const f = (v: number): string => v.toExponential(4);
const v3 = (c: readonly number[]): string => `vec3(${c.map(f).join(",")})`;

export const HYPER_SKY = `
const float skR = 6371e3, skTop = 6451e3;
float skExit(vec3 p, vec3 d) { float b = dot(p, d), c = dot(p, p) - skTop * skTop; return -b + sqrt(max(b * b - c, 0.0)); }
// Air, haze and ozone density at a point.
vec3 skDensity(vec3 p) { float h = max(length(p) - skR, 0.0); return vec3(exp(-h / 8000.0), exp(-h / 1200.0), max(0.0, 1.0 - abs(h - 25e3) / 15e3)); }
vec3 skExtinct(vec3 depth) { return exp(-(${v3(A.rayleigh)} * depth.x + vec3(${f(A.mie * 1.1)}) * depth.y + ${v3(A.ozone)} * depth.z)); }
vec3 skSunThrough(vec3 p, vec3 sun) {
  float b = dot(p, sun);
  if (b < 0.0 && dot(p, p) - b * b < skR * skR * 0.99995) return vec3(0.0); // behind the earth
  float s = skExit(p, sun) / 8.0; vec3 depth = vec3(0.0);
  for (int j = 0; j < 8; j++) depth += skDensity(p + sun * s * (float(j) + 0.5)) * s;
  return skExtinct(depth);
}
vec3 hyAtmosphere(vec3 d, vec3 sun) {
  vec3 o = vec3(0.0, skR + 200.0, 0.0), depth = vec3(0.0), ray = vec3(0.0), mie = vec3(0.0), many = vec3(0.0);
  float far = skExit(o, d), mu = dot(d, sun), prev = 0.0;
  for (int i = 0; i < 20; i++) {
    float t = pow(float(i + 1) / 20.0, 2.0) * far, s = t - prev;
    vec3 p = o + d * (prev + s * 0.5), n = skDensity(p) * s;
    depth += n * 0.5;
    vec3 through = skExtinct(depth) , lit = through * skSunThrough(p, sun);
    depth += n * 0.5;
    ray += lit * n.x; mie += lit * n.y;
    // Light that bounced around the air first: even in all directions, and what keeps the dusk sky from going black.
    many += through * n.x * exp(-4.0 * max(0.0, 0.12 - sun.y)) * smoothstep(-0.16, 0.12, sun.y);
    prev = t;
  }
  float g = ${f(A.mieG)};
  float pr = 0.0596831 * (1.0 + mu * mu), pm = 0.1193662 * (1.0 - g * g) * (1.0 + mu * mu) / ((2.0 + g * g) * pow(1.0 + g * g - 2.0 * g * mu, 1.5));
  return ${f(A.sun)} * (${v3(A.rayleigh)} * (ray * pr + many * ${f(A.manyBounce)}) + ${f(A.mie)} * mie * pm);
}`;
