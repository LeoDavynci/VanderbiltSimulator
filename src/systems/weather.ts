import { isHyper } from "../world/hyperMaterial";
import { Color3, Matrix, Mesh, MeshBuilder, Quaternion, type Scene, StandardMaterial, Vector3 } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { sharedTotalHours } from "../net/clock";
import { hash01, scheduleKind, stepSnowCover, stepWeights, stepWet, targetWeights, type WeatherKind, weatherEffects, type Weights } from "../world/weatherMath";
import { DETAIL_SNOW, isGroundSnowMaterial, GROUND_SNOW, LEAF_SNOW, ROOF_SNOW, SnowPlugin, type SnowLook, type SnowState } from "../world/snowPlugin";
import { wetSurfaceResponse } from "./realismMath";
import type { Lighting } from "./lighting";

const W = CONFIG.weather, R = W.rain, N = W.snow;
/** Which surfaces take snow, and how: the ground and paths, roofs, and leaves. Everything else stays bare. */
const snowLook = (name: string): SnowLook | null =>
  isGroundSnowMaterial(name) ? GROUND_SNOW : name === "roofs" ? ROOF_SNOW : name === "siteDetail" ? DETAIL_SNOW : /oliage$/.test(name) ? LEAF_SNOW : null;
const wrap = (v: number, size: number): number => ((v % size) + size) % size;

/** A cloud of falling streaks or flakes around the camera: one thin-instanced mesh, `count` of them wrapped inside a box that follows the view. */
interface Fall { mesh: Mesh; mat: StandardMaterial; buf: Float32Array; seeds: Float32Array }

// Picks weather from the schedule (or a dev override), blends it, feeds Lighting, draws rain and snow, wets the terrain and whitens it under snow.
export class Weather implements System {
  kind: WeatherKind = "clear";
  private forced: WeatherKind | null = null;
  private hours = W.startHour;
  private seed = Math.floor(Math.random() * 1e6); // a new weather sequence every session
  private w: Weights = { cloudy: 0, rain: 0, fog: 0, snow: 0 };
  private wet = 0;
  private cover = 0; // snow lying on the ground, 0..1
  private t = 0;
  private readonly pavement = new Set<StandardMaterial>();
  private materialCount = -1;
  private terrain: StandardMaterial | null = null;
  private snowState: SnowState = { cover: 0, light: 1 }; // shared with every SnowPlugin
  private snowy = new Set<string>(); // names of materials that already carry the plugin
  private seen = 0; // material count when materials were last gathered
  private rain: Fall;
  private flakes: Fall;
  private tilt: Quaternion;
  private m = new Matrix();
  private p = new Vector3();
  private scale = new Vector3(1, 1, 1);
  private q = new Quaternion();

  private maxRain: number;
  private maxFlakes: number;

  constructor(private scene: Scene, private lighting: Lighting, particleMul = 1) {
    const lean = Math.atan2(R.slant, R.fall);
    this.tilt = Quaternion.RotationAxis(Vector3.Forward(), lean); // leans toward +x like the fall drift
    this.maxRain = Math.max(0, Math.round(R.streaks * particleMul));
    this.maxFlakes = Math.max(0, Math.round(N.flakes * particleMul));
    this.rain = this.makeFall("rain", this.maxRain, R.width, R.length, new Color3(0.75, 0.8, 0.9));
    this.flakes = this.makeFall("snow", this.maxFlakes, N.size, N.size, new Color3(1, 1, 1), true);
  }

  private makeFall(name: string, count: number, width: number, height: number, color: Color3, round = false): Fall {
    const mesh = round ? // a flat hexagon, turned to face the camera in draw()
       MeshBuilder.CreateDisc(name, { radius: width / 2, tessellation: 6 }, this.scene) : MeshBuilder.CreateBox(name, { width, height, depth: width }, this.scene), mat = new StandardMaterial(`${name}Mat`, this.scene);
    mat.disableLighting = true;
    mat.emissiveColor = color;
    mat.fogEnabled = false;
    mat.backFaceCulling = false;
    mesh.material = mat;
    mesh.isPickable = false;
    mesh.alwaysSelectAsActiveMesh = true; // the instance cloud moves with the camera, never frustum cull it
    const buf = new Float32Array(count * 16), seeds = new Float32Array(count * 3); // seeds: x, y, z base in 0..1 per drop
    for (let i = 0; i < seeds.length; i++) seeds[i] = hash01(i, 99);
    mesh.thinInstanceSetBuffer("matrix", buf, 16, false);
    mesh.setEnabled(false);
    return { mesh, mat, buf, seeds };
  }

  /** How hard it is raining, 0..1. */
  get rainAmount(): number { return weatherEffects(this.w).rain; }

  /** How wet the ground is, 0..1. It dries slowly after the rain. */
  get wetness(): number { return this.wet; }

  /** How hard it is snowing, 0..1. */
  get snowAmount(): number { return weatherEffects(this.w).snow; }

  get groundSnowCover(): number { return this.cover; }

  /** Dev override. Pass null to go back to the schedule. */
  get forcedKind(): WeatherKind | null { return this.forced; }
  setWeather(k: WeatherKind | null): void { this.forced = k; }
  /** Dev override that skips the blend: weights, wetness and snow cover jump to the forced kind (screenshot runs). */
  snapWeather(k: WeatherKind): void {
    this.forced = k;
    this.w = targetWeights(k);
    const fx = weatherEffects(this.w);
    this.wet = fx.rain;
    this.cover = fx.snow;
  }

  /** In a multiplayer room the weather follows the shared wall clock with the fixed seed, the same for everyone; a forced weather (an admin's) wins over the schedule. */
  synced = false;

  /** The ground is kept clear while it snows on: the lines of a football game are on it. */
  swept: () => boolean = () => false;

  update(dt: number): void {
    this.t += dt;
    this.hours += (dt * 24) / (CONFIG.time.dayLengthMinutes * 60);
    this.kind = this.forced ?? (this.synced ? scheduleKind(sharedTotalHours(Date.now(), CONFIG.net.dayMinutes), W.seed) : scheduleKind(this.hours, this.seed));
    this.w = stepWeights(this.w, targetWeights(this.kind), dt);
    const fx = weatherEffects(this.w);
    this.wet = stepWet(this.wet, fx.rain, dt);
    this.cover = stepSnowCover(this.cover, fx.snow, dt);
    this.lighting.setWeather(fx);
    this.dampTerrain();
    this.draw(this.rain, fx.rain, this.maxRain, R.boxXZ, R.boxY, R.fall, R.slant, R.alpha, this.tilt);
    this.draw(this.flakes, fx.snow, this.maxFlakes, N.boxXZ, N.boxY, N.fall, N.drift, N.alpha, Quaternion.Identity(), true);
  }

  private dampTerrain(): void {
    this.terrain ??= this.scene.getMaterialByName("terrainMat") as StandardMaterial | null; // streams in after this system is created
    const realistic = this.lighting.realistic;
    if (realistic && this.materialCount !== this.scene.materials.length) {
      this.materialCount = this.scene.materials.length;
      this.pavement.clear();
      for (const m of this.scene.materials) {
        if (/^(paths|brickPaths|promenadePaths|aggregatePaths)$/.test(m.name) && m instanceof StandardMaterial) this.pavement.add(m);
      }
    }
    const { diffuse, specular, power } = wetSurfaceResponse(this.wet, realistic);
    if (isHyper(this.scene)) { this.coverSnow(); return; } // the Hyper shader soaks and shines every surface itself
    this.terrain?.diffuseColor.setAll(diffuse);
    this.terrain?.specularColor.setAll(specular * CONFIG.realism.textures.grassSheen);
    if (this.terrain) this.terrain.specularPower = power;
    for (const m of this.pavement) {
      m.diffuseColor.setAll(realistic ? diffuse : 1);
      m.specularColor.setAll(specular);
      m.specularPower = power;
    }
    this.coverSnow();
  }

  private coverSnow(): void {
    this.snowState.cover = this.swept() ? 0 : this.cover;
    this.snowState.light = 0.3 + 0.7 * Math.min(1, this.lighting.sun.intensity / 0.6); // snow reads bright by day, grey at night
    if (this.cover > 0.001 && this.scene.materials.length !== this.seen) { // attach SnowPlugin lazily once snow appears, cutting shader cost on clear days
      this.seen = this.scene.materials.length;
      for (const m of this.scene.materials) {
        const look = snowLook(m.name);
        if (look && !this.snowy.has(m.name) && m instanceof StandardMaterial) { this.snowy.add(m.name); new SnowPlugin(m, this.snowState, look); }
      }
    }
  }

  private draw(f: Fall, amount: number, max: number, boxXZ: number, boxY: number, fall: number, drift: number, alpha: number, tilt: Quaternion, flutter = false): void {
    const n = Math.round(max * amount);
    f.mesh.setEnabled(n > 0);
    if (n === 0) return;
    f.mat.alpha = alpha * Math.min(1, amount * 1.5);
    const cam = this.scene.activeCamera?.globalPosition;
    if (!cam) return;
    const bx = boxXZ * 2;
    const fwd = this.scene.activeCamera?.getForwardRay(1).direction, yaw = fwd ? Math.atan2(fwd.x, fwd.z) : 0;
    for (let i = 0; i < n; i++) {
      const sx = f.seeds[i * 3]!, sy = f.seeds[i * 3 + 1]!, sz = f.seeds[i * 3 + 2]!;
      // Snow flutters: each flake falls at its own speed, wanders side to side, has its own size, and shrinks away right at the lens.
      const speed = flutter ? 0.6 + 0.8 * sz : 1, wander = flutter ? N.wander : 0;
      const x = cam.x + wrap(sx * bx + drift * this.t - cam.x, bx) - boxXZ + wander * Math.sin(this.t * (0.6 + sy) + i);
      const z0 = cam.z + wrap(sz * bx - cam.z, bx) - boxXZ + wander * Math.cos(this.t * (0.5 + sx) + i * 1.7);
      const y = cam.y - 4 + wrap(sy * boxY - fall * speed * this.t - cam.y, boxY);
      let size = 1;
      if (flutter) {
        const d = Math.hypot(x - cam.x, y - cam.y, z0 - cam.z);
        size = (0.5 + 1.1 * sx * sz) * Math.min(1, Math.max(0, (d - N.nearFade[0]) / (N.nearFade[1] - N.nearFade[0])));
      }
      if (flutter) Quaternion.RotationYawPitchRollToRef(yaw, 0, (sx + sz) * 6.28 + this.t * (sy - 0.5), this.q); // face the camera, each spinning at its own pace
      Matrix.ComposeToRef(this.scale.setAll(size), flutter ? this.q : tilt, this.p.set(x, y, z0), this.m);
      this.m.copyToArray(f.buf, i * 16);
    }
    f.mesh.thinInstanceCount = n;
    f.mesh.thinInstanceBufferUpdated("matrix");
  }
}
