import { Constants, Engine, SSAO2RenderingPipeline, Camera, Color4, ColorCurves, DefaultRenderingPipeline, Effect, ImageProcessingConfiguration, PostProcess as FxPostProcess, Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { bloomFor, exposureFor } from "../world/nightMath";
import { sunShafts } from "./volumetricFog";
import type { Style } from "./realismMath";


const NAME = "defaultPipeline";

if (!Effect.ShadersStore["speedLinesFragmentShader"]) {
  Effect.ShadersStore["speedLinesFragmentShader"] = `
    precision highp float;
    varying vec2 vUV;
    uniform sampler2D textureSampler;
    uniform float uStrength;
    uniform float uTime;
    void main(void) {
      vec4 col = texture2D(textureSampler, vUV);
      if (uStrength <= 0.001) { gl_FragColor = col; return; }
      vec2 p = vUV * 2.0 - 1.0;
      float r = length(p);
      float ang = atan(p.y, p.x);
      float ray = sin(ang * 46.0 + floor(uTime * 18.0) * 1.7) * sin(ang * 29.0 - floor(uTime * 12.0) * 2.3);
      float mask = smoothstep(0.55, 0.95, r) * smoothstep(0.45, 0.92, ray);
      gl_FragColor = mix(col, vec4(1.0, 1.0, 1.0, 1.0), mask * uStrength);
    }
  `;
}

// FXAA, mild bloom, ACES tone mapping, vignette, speed lines and a warm grade on the walker camera, which the drone also flies. Toggle with setEnabled.
export class PostProcess {
  enabled = false;
  private pipeline: DefaultRenderingPipeline | null = null;
  private speedFx: FxPostProcess | null = null;
  private speedStrength = 0;
  private speedTime = 0;
  private night = 0;

  private style: Style = "storybook";
  private shafts: FxPostProcess | null = null;
  private ao: SSAO2RenderingPipeline | null = null;

  constructor(private scene: Scene, private camera: Camera) {}

  private get profile() { return this.style === "hyper" ? CONFIG.hyper.post : this.style === "realistic" ? CONFIG.realism.post : CONFIG.postProcess; }

  setEnabled(on: boolean, style = this.style): void {
    if (this.style !== style) {
      this.setEnabled(false);
      this.style = style;
    }
    const P = this.profile;
    if (on === this.enabled) return;
    this.enabled = on;
    if (!on) {
      this.speedFx?.dispose(this.camera); this.speedFx = null;
      this.pipeline?.dispose(); this.pipeline = null;
      this.shafts?.dispose(this.camera); this.shafts = null;
      if (this.ao) {
        this.ao.dispose();
        this.ao = null;
        this.scene.disablePrePassRenderer();
      }
      return;
    }
    // One camera only: Babylon refuses to share a pipeline's post processes across cameras (they are not reusable).
    const cams = [this.camera];
    const ao = style === "hyper" ? CONFIG.hyper.ssao : CONFIG.realism.ssao, engine = this.scene.getEngine();
    if (style !== "storybook" && ao.enabled && engine instanceof Engine && engine.webGLVersion >= 2 && SSAO2RenderingPipeline.IsSupported) {
      this.ao = new SSAO2RenderingPipeline("campusAO", this.scene, ao.ratio, cams, false, style === "hyper" ? Constants.TEXTURETYPE_HALF_FLOAT : undefined); // Hyper keeps light brighter than white for the bloom
      this.ao.samples = ao.samples;
      this.ao.radius = ao.radius;
      this.ao.totalStrength = ao.totalStrength;
      this.ao.maxZ = ao.maxZ;
      if (style === "hyper") {
        this.ao.textureSamples = CONFIG.hyper.post.samples;
        this.shafts = sunShafts(this.scene, this.camera);
      }
    }
    const p = new DefaultRenderingPipeline(NAME, true, this.scene, cams); // HDR so the sun and lamps can bloom
    p.fxaaEnabled = P.fxaa;
    p.bloomEnabled = true;
    p.bloomThreshold = P.bloom.threshold;
    p.bloomWeight = P.bloom.weight;
    p.bloomKernel = P.bloom.kernel;
    p.bloomScale = P.bloom.scale;
    const ip = p.imageProcessing;
    p.imageProcessingEnabled = true;
    ip.toneMappingEnabled = P.toneMap;
    ip.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
    ip.exposure = P.exposure;
    ip.contrast = P.contrast;
    ip.vignetteEnabled = true;
    ip.vignetteWeight = P.vignette.weight;
    ip.vignetteStretch = P.vignette.stretch;
    ip.vignetteColor = new Color4(0, 0, 0, 0);
    ip.colorCurvesEnabled = P.warmGrade.enabled;
    if (P.warmGrade.enabled) {
      const c = new ColorCurves();
      c.globalHue = P.warmGrade.globalHue;
      c.globalDensity = P.warmGrade.globalDensity;
      c.globalSaturation = P.warmGrade.globalSaturation;
      ip.colorCurves = c;
    }
    this.pipeline = p;
    const fx = new FxPostProcess("speedLines", "speedLines", ["uStrength", "uTime"], null, 1.0, this.camera);
    fx.onApply = (e) => { e.setFloat("uStrength", this.speedStrength); e.setFloat("uTime", this.speedTime); };
    this.speedFx = fx;
    this.setNight(this.night);
  }

  /** Set radial edge speed-line strength (0..1) and advance time for the shimmer. */
  setSpeedLines(strength: number, dt: number): void {
    this.speedStrength = strength;
    if (strength > 0.001) this.speedTime += dt;
  }

  /** 0 by day, 1 at full night: lowers the bloom threshold, raises bloom weight and exposure. */
  setNight(amount: number): void {
    this.night = amount;
    const p = this.pipeline;
    if (!p) return;
    const b = bloomFor(amount, this.profile);
    p.bloomThreshold = b.threshold;
    p.bloomWeight = b.weight;
    p.imageProcessing.exposure = exposureFor(amount, this.profile);
  }
}
