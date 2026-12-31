// How tipsy the player is: the camera rolls, the walk sways and the edges of the screen close in, more with every cup. Over the frame comes a colour fringe, a dark ring closing in and stronger colours, then a slow warp, a drifting colour, a double image and, with three cups left, heavy blinks at random (src/systems/tipsyMath.ts). It wears off by itself. Purely for laughs.
import { Effect, PostProcess, Texture, type Camera } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { el, uiRoot } from "../ui/dom";
import { blinkDepth, blinkGap, blinkShut, tripAt } from "./tipsyMath";

const T = CONFIG.beerPong.tipsy;

Effect.ShadersStore["tipsyTripFragmentShader"] = `
precision highp float;
varying vec2 vUV;
uniform sampler2D textureSampler;
uniform vec4 trip; // fringe, warp, hue, ghost
uniform vec2 punch; // vignette, pop
uniform float time;
vec3 look(vec2 uv) {
  vec2 d = uv - 0.5;
  return vec3(texture2D(textureSampler, uv + d * trip.x * 2.0).r, texture2D(textureSampler, uv).g, texture2D(textureSampler, uv - d * trip.x * 2.0).b);
}
void main(void) {
  vec2 uv = vUV;
  uv += trip.y * vec2(sin(uv.y * 9.0 + time * 1.3) + 0.5 * sin(uv.y * 23.0 - time * 0.7), cos(uv.x * 7.0 + time) + 0.5 * cos(uv.x * 19.0 + time * 0.9));
  vec3 c = look(uv);
  vec2 off = vec2(sin(time * 0.7), cos(time * 0.5)) * 0.025;
  c = mix(c, look(uv + off), trip.w * 0.5);
  float a = trip.z * 6.2832 * sin(time * 0.4);
  vec3 yiq = mat3(0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312) * c;
  yiq.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * yiq.yz;
  c = mat3(1.0, 1.0, 1.0, 0.956, -0.272, -1.106, 0.621, -0.647, 1.703) * yiq;
  c = mix(vec3(dot(c, vec3(0.299, 0.587, 0.114))), c, 1.0 + punch.y);
  c = (c - 0.5) * (1.0 + 0.6 * punch.y) + 0.5;
  float r = mix(0.75, 0.22, punch.x); // where the dark ring starts, from beyond the corners to near the middle
  c = clamp(c, 0.0, 1.0) * (1.0 - smoothstep(r, r + 0.35, length(vUV - 0.5)));
  gl_FragColor = vec4(c, 1.0);
}`;

export class Tipsy implements System {
  level = 0; // 0..1, as shown
  private goal = 0;
  private sober = 0; // of the goal gone every second
  private time = 0;
  private wait = Infinity; // seconds to the next blink
  private blinkT = -1; // seconds into a blink, -1 between them
  private depth = 0;
  private shut = 0;
  private fx: PostProcess | null = null;
  private readonly shade = el("div", "u-tipsy", "", uiRoot());

  /** blink: how shut our eyelids are, 0 to 1, told whenever it changes. */
  constructor(private readonly walker: { tipsy: number; camera: Camera }, private readonly calm: () => boolean, private readonly blink: (shut: number) => void) { this.shade.setAttribute("aria-hidden", "true"); this.shade.hidden = true; }

  /** This tipsy, until told otherwise. */
  set(goal: number): void { this.goal = Math.min(1, Math.max(0, goal)); this.sober = 0; }
  /** Wears off over so many seconds from now. */
  soberIn(sec: number): void { this.sober = this.goal / sec; }

  update(dt: number): void {
    if (!this.goal && !this.level) { this.lids(0); return this.trip(false); }
    this.goal = Math.max(0, this.goal - this.sober * dt);
    this.level += (this.goal - this.level) * (1 - Math.exp(-dt / T.easeSec));
    if (this.level < 0.004 && !this.goal) this.level = 0;
    this.walker.tipsy = this.level;
    this.shade.hidden = this.level === 0;
    this.shade.style.opacity = (this.level * T.shade).toFixed(3);
    this.time += dt * T.trip.rate;
    this.trip(this.level > 0 && !this.calm());
    if (this.calm()) { this.blinkT = -1; this.wait = Infinity; } else this.blinking(dt); // no blinks with reduced motion
    this.lids(blinkShut(this.blinkT, this.depth));
  }

  /** Heavy blinks at uneven gaps once tipsy enough (CONFIG.beerPong.tipsy.blink). */
  private blinking(dt: number): void {
    if (this.blinkT >= 0) {
      this.blinkT += dt;
      if (this.blinkT < T.blink.sec) return;
      this.blinkT = -1;
      this.wait = blinkGap(this.level, Math.random(), Math.random());
      return;
    }
    if (!Number.isFinite(this.wait)) this.wait = blinkGap(this.level, Math.random(), 1);
    this.wait -= dt;
    if (this.wait > 0) return;
    if (this.level < T.blink.from) { this.wait = Infinity; return; }
    this.blinkT = 0;
    this.depth = blinkDepth(this.level, Math.random());
  }

  private lids(shut: number): void {
    if (shut === this.shut) return;
    this.shut = shut;
    this.blink(shut);
  }

  /** The screen effect, made while it shows and gone the rest of the time. */
  private trip(on: boolean): void {
    if (!on) { this.fx?.dispose(this.walker.camera); this.fx = null; return; }
    if (!this.fx) {
      this.fx = new PostProcess("tipsyTrip", "tipsyTrip", ["trip", "punch", "time"], null, 1, this.walker.camera, Texture.BILINEAR_SAMPLINGMODE);
      this.fx.onApply = (e) => {
        const t = tripAt(this.level);
        e.setFloat4("trip", t.fringe, t.warp, t.hue, t.ghost);
        e.setFloat2("punch", t.vignette, t.pop);
        e.setFloat("time", this.time);
      };
    }
  }

  dispose(): void { this.trip(false); this.lids(0); this.shade.remove(); this.walker.tipsy = 0; }
}
