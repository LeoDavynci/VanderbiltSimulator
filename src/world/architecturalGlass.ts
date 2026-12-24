import { CONFIG } from "../core/config";
import { hyperState, isHyper } from "./hyperMaterial";
import { DirectionalLight, ShaderMaterial, type Scene } from "@babylonjs/core";

// The glass is batched in world coordinates. Trace the reflected sightline
// against simplified neighbouring envelopes rather than rendering a second
// copy of the campus for each pane. The real rooms show through at normal incidence.
const vertexSource = `
precision highp float;
attribute vec3 position;
attribute vec3 normal;
attribute vec4 color;
attribute vec2 uv;
uniform mat4 worldViewProjection;
varying vec3 p;
varying vec3 n;
varying vec4 pane;
varying vec2 bay;
void main() {
    p = position;
    n = normal;
    pane = color;
    bay = uv;
    gl_Position = worldViewProjection * vec4(position, 1.);
}`;

const fragmentSource = `
precision highp float;
varying vec3 p;
varying vec3 n;
varying vec4 pane;
varying vec2 bay;
uniform vec3 eye;
uniform vec3 horizon;
uniform vec3 lightDirection;
uniform float sun;
uniform float uRealism;
uniform vec2 fogRange;
#ifdef HYPER
uniform samplerCube hySky;
vec3 lin(vec3 c) { return pow(max(c, 0.), vec3(2.2)); }
#else
vec3 lin(vec3 c) { return c; }
#endif

// Bounds in the drive's 6.7 degree grid, ordered east, elevation, north.
vec3 grid(vec3 q) {
    return vec3(dot(q.xz,vec2(.99317,-.11667)), q.y, dot(q.xz,vec2(.11667,.99317)));
}
void block(vec3 o, vec3 inverseDir, vec3 lo, vec3 hi, vec3 masonry,
           inout float nearest, inout vec3 reflected) {
    vec3 a = (lo-o)*inverseDir, b = (hi-o)*inverseDir;
    vec3 nearFace = min(a,b), farFace = max(a,b);
    float t = max(nearFace.x, max(nearFace.y,nearFace.z));
    if (t < 1. || t >= nearest || t > min(farFace.x,min(farFace.y,farFace.z))) return;
    nearest = t;
    vec3 hit = o + t/inverseDir;
    float u = (t == nearFace.x ? hit.z : hit.x);
    vec2 xy = abs(fract(vec2(u/3.6, hit.y/4.1))-.5);
    float window = (1.-smoothstep(.22,.27,xy.y)) * (1.-smoothstep(.38,.44,xy.x));
    reflected = mix(masonry,vec3(.18,.24,.28),window*.86);
    reflected *= (t == nearFace.x ? .83 : 1.);
    if (t == nearFace.y) reflected = vec3(.43,.44,.45);
}
void main() {
    vec3 sight = normalize(p-eye), norm = normalize(n);
    vec3 ray = reflect(sight,norm);
    float grazing = pow(1.-clamp(abs(dot(norm,sight)),0.,1.),mix(4., ${CONFIG.realism.glass.fresnelPower.toFixed(2)}, uRealism));
    float day = clamp(length(horizon)*.83,.14,1.);
    vec3 sky = mix(horizon, horizon*vec3(.39,.66,.98)*mix(1., ${CONFIG.realism.glass.skyStrength.toFixed(2)}, uRealism),sqrt(max(0.,ray.y)));
    vec3 reflected = mix(vec3(.24,.28,.23)*day,sky,smoothstep(-.12,.025,ray.y));
#ifdef HYPER
    // The real sky with its clouds, in linear light, over a lawn lit by it.
    vec3 above = textureLod(hySky,vec3(0.,1.,0.),6.).rgb;
    sky = textureLod(hySky,vec3(ray.x,max(ray.y,0.),ray.z),.6).rgb;
    reflected = mix(vec3(.1,.13,.06)*(above+sun),sky,smoothstep(-.1,.02,ray.y));
#endif
#ifndef SIMPLE_GLASS
    float nearest = 250.;
    vec3 o = grid(p), d = grid(ray);
    vec3 inv = 1./(d+mix(vec3(-.00001),vec3(.00001),step(vec3(0.),d)));
    vec3 brick = vec3(.52,.355,.29);
    block(o,inv,vec3(1.,3.,-518.),vec3(46.,17.,-468.),brick,nearest,reflected);
    block(o,inv,vec3(74.,3.,-507.),vec3(141.,27.,-471.),vec3(.77,.67,.55),nearest,reflected);
    block(o,inv,vec3(142.,0.,-541.),vec3(245.,18.,-487.),brick,nearest,reflected);
    block(o,inv,vec3(65.,4.,-568.),vec3(132.,22.,-540.),vec3(.61,.66,.65),nearest,reflected);
    block(o,inv,vec3(71.,4.,-617.),vec3(132.,59.,-579.),vec3(.53,.67,.74),nearest,reflected);
    block(o,inv,vec3(156.,0.,-766.),vec3(202.,50.,-610.),brick,nearest,reflected);
    block(o,inv,vec3(227.,0.,-739.),vec3(265.,42.,-585.),brick,nearest,reflected);
    block(o,inv,vec3(222.,0.,-805.),vec3(252.,53.,-742.),vec3(.57,.65,.71),nearest,reflected);
    block(o,inv,vec3(151.,0.,-905.),vec3(199.,21.,-766.),brick,nearest,reflected);
    block(o,inv,vec3(224.,0.,-910.),vec3(290.,27.,-808.),vec3(.67,.62,.57),nearest,reflected);
    block(o,inv,vec3(166.7,-2.,-205.),vec3(181.,9.,-146.),vec3(.36,.22,.18),nearest,reflected); // Divinity School wall, across from Garland's garden glass
#ifdef HYPER
    if (nearest < 250.) reflected = mix(lin(reflected)*(above*.5+sun*.6),sky,.16); // those buildings stand in the same sun
#else
    if (nearest < 250.) reflected = mix(lin(reflected*day),sky,.16);
#endif
#endif
    float glint = pow(max(dot(ray,lightDirection),0.),mix(180., ${CONFIG.realism.glass.glintPower.toFixed(2)}, uRealism)) * sun * mix(1., ${CONFIG.realism.glass.glintStrength.toFixed(2)}, uRealism);
    float calm = clamp(-bay.x,0.,.9); // opt-in quieter panes (Slab.mirror.calm)
#ifdef HYPER
    vec3 rgb = mix(lin(pane.rgb*day), reflected, (.3+.7*grazing)*(1.-calm)) + glint*8.*vec3(1.,.93,.79);
#else
    vec3 rgb = mix(pane.rgb*day, reflected, (.61+.36*grazing)*(1.-calm)) + glint*vec3(1.,.93,.79);
#endif
    // Average very thin MRB IV rails over the screen pixel. Analytic
    // coverage prevents broken and flickering edges from across Garland.
#ifdef WEBGL2
    vec2 px = max(fwidth(bay),vec2(.0001));
#else
    vec2 px = vec2(.04);
#endif
    vec2 edge = abs(fract(bay+.5)-.5);
    vec2 width = vec2(.024,.051);
    vec2 lines = clamp((.5*(width+px)-edge)/px,vec2(0.),min(width/px,vec2(1.)));
    float rail = max(lines.x,lines.y) * step(.5,bay.x);
    rgb = mix(rgb,lin(vec3(.33,.40,.46)*day),rail);
    float fog = smoothstep(fogRange.x,fogRange.y,length(p-eye));
#ifdef HYPER
    vec3 far = textureLod(hySky,normalize(vec3(sight.x,.03,sight.z)),3.).rgb;
#else
    vec3 far = horizon;
#endif
    gl_FragColor = vec4(mix(rgb,far,fog),mix(mix(pane.a,.94,grazing),1.,rail));
}`;

export function architecturalGlass(scene: Scene, simple = false): ShaderMaterial {
  const mat = new ShaderMaterial("architecturalGlass", scene, { vertexSource, fragmentSource }, {
    attributes: ["position", "normal", "color", "uv"],
    uniforms: ["worldViewProjection", "eye", "horizon", "lightDirection", "sun", "fogRange", "uRealism"],
    samplers: ["hySky"],
    defines: [...(simple ? ["#define SIMPLE_GLASS"] : []), ...(isHyper(scene) ? ["#define HYPER"] : [])],
    needAlphaBlending: true,
  });
  mat.backFaceCulling = false;
  mat.onBindObservable.add(() => {
    const effect = mat.getEffect(), camera = scene.activeCamera;
    if (!camera) return;
    const env = hyperState()?.env;
    if (env) effect.setTexture("hySky", env);
    effect.setFloat("uRealism", scene.metadata?.liveRealistic ? 1 : 0);
    effect.setVector3("eye", camera.globalPosition);
    effect.setColor3("horizon", scene.fogColor);
    effect.setFloat2("fogRange", scene.fogStart, scene.fogEnd);
    const sun = scene.getLightByName("sun");
    if (sun instanceof DirectionalLight) {
      effect.setFloat3("lightDirection", -sun.direction.x, -sun.direction.y, -sun.direction.z);
      effect.setFloat("sun", sun.intensity);
    }
  });
  return mat;
}
