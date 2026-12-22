import { CascadedShadowGenerator, Color3, DirectionalLight, HemisphericLight, Matrix, Mesh, RenderTargetTexture, type AbstractMesh, type Camera, Scene, ShadowGenerator, StandardMaterial, Vector3 } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { isShadowCaster, isShadowReceiver } from "./shadowRules";
import { cloudLook, nightLampLevel, skyState } from "../world/sky";
import { fogAltitudeMul, hazeColor, NEUTRAL_EFFECTS, snowHaze, sunFacing, type WeatherEffects } from "../world/weatherMath";
import { SkyDome } from "../world/skyDome";
import { blueHourGlow, interiorFill, lowSunHazeMul } from "../world/atmosphere";
import type { TimeOfDay } from "./timeOfDay";

const L = CONFIG.lighting;
const F = CONFIG.shadowFx;
const CACHE_LIGHT_DOT = Math.cos(F.cacheLightAngleDeg * Math.PI / 180);

// Sun and moon by time of day, ambient fill, sky and fog color, and a shadow map that follows the player.
export class Lighting implements System {
  readonly sun: DirectionalLight;
  private ambient: HemisphericLight;
  private shadows: ShadowGenerator | null = null;
  private cascaded = false;
  private shadowCache = {
    camera: null as Camera | null, view: Matrix.Zero(), projection: Matrix.Zero(), focus: Vector3.Zero(), light: Vector3.Zero(),
    dirty: true, refreshAt: 0, moveRefreshAt: 0, settleAt: 0, gameTime: -1,
  };
  private dome: SkyDome;
  private elapsed = 0;
  private wx: WeatherEffects = NEUTRAL_EFFECTS;
  private wxDirty = true;
  private indoors = false;
  private applyIn = 0;
  private lastHour = -1;
  private lastMatCount = -1;
  private lastFogMul = 1;
  private lastCamH = -9999;
  private readonly lastFwd = new Vector3(0, 0, 1);
  private readonly sunDirScratch = new Vector3();
  private readonly sunColorScratch = new Color3();
  private readonly ambientColorScratch = new Color3();
  private readonly snapCenterScratch = new Vector3();

  /** shadowScale, cascades, shadowsOn, simpleClouds and brightness (a light multiplier, above 1 on phones) come from the quality tier and only apply at construction. */
  constructor(private scene: Scene, private time: TimeOfDay, private focus: () => Vector3, shadowScale = 1, cascades: number = F.cascadeCount, shadowsOn = true, simpleClouds = false, private brightness = 1) {
    this.ambient = new HemisphericLight("ambient", new Vector3(0, 1, 0), scene);
    this.ambient.groundColor = new Color3(...L.groundColor);
    this.sun = new DirectionalLight("sun", new Vector3(0, -1, 0), scene);
    this.sun.autoUpdateExtends = false;
    const e = L.shadowHalfExtent;
    this.sun.orthoLeft = -e; this.sun.orthoRight = e; this.sun.orthoTop = e; this.sun.orthoBottom = -e;
    this.sun.shadowMinZ = 1;
    this.sun.shadowMaxZ = L.sunDistance * 2;

    // Skip allocating the shadow map and registering chunk meshes when shadows are disabled (mobile).
    if (shadowsOn) {
      // Cascades follow the active camera; with no camera yet (or cascades off) use the single follow-player map.
      let sg: ShadowGenerator;
      if (F.cascades && scene.activeCamera) {
        const c = new CascadedShadowGenerator(Math.round(F.cascadeMapSize * shadowScale), this.sun);
        c.numCascades = Math.max(2, cascades); // Babylon needs at least 2 cascades
        c.lambda = F.cascadeLambda;
        c.shadowMaxZ = F.cascadeDistance;
        c.stabilizeCascades = true; // stops shimmer when the camera turns
        c.bias = F.cascadeBias / shadowScale; // Coarser shadow maps need more depth bias to prevent self-shadowing stripes.
        c.normalBias = F.cascadeNormalBias;
        sg = c;
        this.cascaded = true;
      } else {
        sg = new ShadowGenerator(Math.round(L.shadowMapSize * shadowScale), this.sun);
        sg.bias = L.shadowBias;
        sg.normalBias = L.normalBias;
      }
      sg.usePercentageCloserFiltering = true;
      sg.filteringQuality = ShadowGenerator.QUALITY_LOW; // The 1x1 PCF kernel keeps cast shadow edges crisp.
      sg.transparencyShadow = false;
      this.shadows = sg;
    }
    this.sun.shadowEnabled = shadowsOn; // off skips the whole shadow pass

    this.dome = new SkyDome(scene, simpleClouds);
    scene.fogMode = Scene.FOGMODE_LINEAR;
    scene.fogStart = CONFIG.fog.start;
    scene.fogEnd = CONFIG.fog.end;
    if (this.shadows) {
      scene.meshes.forEach((m) => this.register(m));
      // Merged meshes are renamed after creation, so read the name on the next frame.
      scene.onNewMeshAddedObservable.add((m) => scene.onBeforeRenderObservable.addOnce(() => { if (!m.isDisposed()) this.register(m); }));
      if (this.cascaded) scene.onBeforeCameraRenderObservable.add((camera) => this.refreshCascades(camera));
    }
    this.apply();
  }

  /** Streamed chunk meshes announce themselves by name. Casters leave the shadow map when they dispose. */
  private register(m: AbstractMesh): void {
    const sg = this.shadows;
    if (!sg) return;
    if (isShadowCaster(m.name)) {
      sg.addShadowCaster(m as Mesh);
      this.shadowCache.dirty = true;
      m.onDisposeObservable.addOnce(() => {
        sg.removeShadowCaster(m as Mesh);
        this.shadowCache.dirty = true;
      });
    }
    if (isShadowReceiver(m.name)) m.receiveShadows = true;
  }

  private refreshCascades(camera: Camera): void {
    if (this.indoors || !this.sun.shadowEnabled || !this.scene.shadowsEnabled || !this.shadows) return;
    const map = this.shadows.getShadowMap();
    if (!map) return;
    const cache = this.shadowCache;
    if (map.refreshRate !== RenderTargetTexture.REFRESHRATE_RENDER_ONCE) {
      map.refreshRate = RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
      cache.dirty = true;
    }
    const now = performance.now() / 1000;
    const view = camera.getViewMatrix(), projection = camera.getProjectionMatrix(), focus = this.focus();
    const moved = camera !== cache.camera || !view.equalsWithEpsilon(cache.view, F.cacheMotionEpsilon)
      || !projection.equals(cache.projection) || !focus.equalsWithEpsilon(cache.focus, F.cacheMotionEpsilon);
    // Tree and prop instances may refill on the next tick after the camera stops.
    if (moved) cache.settleAt = this.elapsed + CONFIG.props.refillSec;
    const settling = this.elapsed < cache.settleAt && this.elapsed !== cache.gameTime;
    const lightMoved = Vector3.Dot(this.sun.direction, cache.light) < CACHE_LIGHT_DOT;
    if (!cache.dirty && !lightMoved) {
      if ((moved || settling) && now < cache.moveRefreshAt) return;
      if (!moved && !settling && now < cache.refreshAt) return;
    }

    cache.camera = camera;
    cache.view.copyFrom(view);
    cache.projection.copyFrom(projection);
    cache.focus.copyFrom(focus);
    cache.light.copyFrom(this.sun.direction);
    cache.gameTime = this.elapsed;
    cache.refreshAt = now + F.cacheSec;
    cache.moveRefreshAt = now + F.minRefreshSec;
    cache.dirty = false;
    map.resetRefreshCounter();
  }

  /** Toggle between outdoor sky/sun/fog and isolated interior fill lighting. */
  setIndoors(on: boolean): void {
    if (this.indoors === on) return;
    this.indoors = on;
    this.sun.setEnabled(!on);
    if (on) {
      const i = CONFIG.ebiInterior;
      this.scene.fogMode = Scene.FOGMODE_NONE;
      this.scene.clearColor.set(i.backdropColor[0], i.backdropColor[1], i.backdropColor[2], 1);
      this.applyInterior();
      this.ambient.groundColor.set(i.groundColor[0], i.groundColor[1], i.groundColor[2]);
    } else {
      this.shadowCache.dirty = true;
      this.scene.fogMode = Scene.FOGMODE_LINEAR;
      this.ambient.groundColor.set(L.groundColor[0], L.groundColor[1], L.groundColor[2]);
      this.applyIn = 0;
      this.apply();
    }
  }

  /** Indoor fill follows the sky outside: the windows let daylight in and go dark at night. */
  private applyInterior(): void {
    const i = CONFIG.ebiInterior, s = skyState(this.time.hour), f = interiorFill(s.elevationDeg, s.ambientColor, i.ambientIntensity, i.ambientColor);
    this.ambient.intensity = f.intensity * this.brightness;
    this.ambient.diffuse.set(f.color[0], f.color[1], f.color[2]);
    this.lastHour = this.time.hour;
  }

  /** Weather multipliers from the Weather system; they take effect on the next apply. */
  setWeather(w: WeatherEffects): void {
    if (w.sunMul !== this.wx.sunMul || w.ambientMul !== this.wx.ambientMul || w.fogGrey !== this.wx.fogGrey || w.fogDistMul !== this.wx.fogDistMul || w.cloud !== this.wx.cloud || w.snow !== this.wx.snow) {
      this.wxDirty = true;
    }
    this.wx = w;
  }

  /** Pulls the fog in so a shorter render distance never shows the edge of the streamed world. 1 is the full distance. */
  fogMul = 1;

  private apply(): void {
    const s = skyState(this.time.hour);
    this.sunDirScratch.set(-s.toLight[0], -s.toLight[1], -s.toLight[2]);
    this.sun.direction.copyFrom(this.sunDirScratch);
    const wx = this.wx;
    this.sun.intensity = s.sunIntensity * wx.sunMul * this.brightness;
    this.sunColorScratch.set(s.sunColor[0], s.sunColor[1], s.sunColor[2]);
    this.sun.diffuse = this.sunColorScratch;
    this.sun.specular.set(0, 0, 0);
    this.ambient.intensity = s.ambient * wx.ambientMul * this.brightness;
    this.ambientColorScratch.set(s.ambientColor[0], s.ambientColor[1], s.ambientColor[2]);
    this.ambient.diffuse = this.ambientColorScratch;
    // Fog matches the dome horizon so far buildings fade into the sky; looking toward the sun it lifts and warms.
    const horizon = snowHaze(hazeColor(s.sky, s.sunColor, 0, wx.fogGrey), wx.snow);
    const zenith = snowHaze(hazeColor(s.zenith, s.sunColor, 0, wx.fogGrey * 0.7), wx.snow * 0.6);
    const fwd = this.scene.activeCamera?.getForwardRay(1).direction;
    if (fwd) this.lastFwd.copyFrom(fwd);
    const facing = fwd ? sunFacing([fwd.x, fwd.y, fwd.z], s.toSun, s.elevationDeg) : 0;
    const fog = snowHaze(hazeColor(s.sky, s.sunColor, facing, wx.fogGrey), wx.snow);
    this.scene.clearColor.set(horizon[0], horizon[1], horizon[2], 1);
    this.scene.fogColor.set(fog[0], fog[1], fog[2]);
    const cam = this.scene.activeCamera, height = cam ? cam.globalPosition.y - this.focus().y : 0;
    const lift = fogAltitudeMul(height, CONFIG.fog.end); // from a drone or aerial view the world edge is farther away, so the fog lifts
    const haze = lowSunHazeMul(s.elevationDeg); // aerial perspective: a low sun hazes the distance sooner
    this.scene.fogStart = CONFIG.fog.start * wx.fogDistMul * haze * lift * lift * this.fogMul; // start lifts twice as fast, so the near field is clear from above
    this.scene.fogEnd = CONFIG.fog.end * wx.fogDistMul * haze * lift * this.fogMul;
    // Windows and lamp heads glow once the sun is low. Materials with metadata.glow opt in; there are only a handful.
    const night = 1 - Math.min(1, Math.max(0, (s.elevationDeg + 3) / 9));
    for (const m of this.scene.materials) {
      const meta = m.metadata as { glow?: readonly number[]; glowTextureLevel?: number; nightOnly?: boolean } | null;
      const g = meta?.glow;
      if (!g) continue;
      const level = (meta?.nightOnly ? nightLampLevel(s.elevationDeg, CONFIG.exteriorLamps.fadeDegrees) : night) * blueHourGlow(s.elevationDeg);
      const sm = m as StandardMaterial;
      // A glow texture is black except the lit windows, so fade its level. A flat emissive color would light the whole wall.
      if (sm.emissiveTexture) sm.emissiveTexture.level = level * (meta.glowTextureLevel ?? 1);
      else sm.emissiveColor.set(g[0]! * level, g[1]! * level, g[2]! * level);
    }
    const cl = cloudLook(s, CONFIG.clouds.nightOpacity, CONFIG.clouds.sunsetTint);
    // Overcast expands the cloud cover and softens its color.
    const dull = (c: [number, number, number], k: number): [number, number, number] => hazeColor(c, c, 0, wx.cloud * k);
    this.dome.setClouds({ light: dull(cl.light, 0.7), shade: dull(cl.shade, 0.5), opacity: Math.min(1, cl.opacity * (1 + wx.cloud * 0.5)) }, wx.cloud);
    this.dome.set(horizon, zenith, s, wx.cloud);
    this.lastHour = this.time.hour;
    this.lastMatCount = this.scene.materials.length;
    this.lastFogMul = this.fogMul;
    this.lastCamH = height;
    this.wxDirty = false;
    this.applyIn = L.applyIntervalSec;
  }

  update(dt: number): void {
    // The shadow volume rides along with the player, snapped to a coarse grid so shadows do not crawl.
    const f = this.focus();
    if (this.indoors) { if (this.time.hour !== this.lastHour) this.applyInterior(); return; }
    this.dome.setTime((this.elapsed += dt) % 100000); // wrapped so float precision holds in long sessions
    if (!this.cascaded) {
      const snap = (L.shadowHalfExtent * 2) / L.shadowMapSize * 8;
      this.snapCenterScratch.set(Math.round(f.x / snap) * snap, f.y, Math.round(f.z / snap) * snap);
      this.sun.direction.scaleToRef(L.sunDistance, this.sunDirScratch);
      this.sun.position.copyFrom(this.snapCenterScratch).subtractInPlace(this.sunDirScratch);
    }
    this.applyIn -= dt;
    const cam = this.scene.activeCamera;
    const fwd = cam?.getForwardRay(1).direction;
    const turned = fwd ? Vector3.Dot(fwd, this.lastFwd) < L.applyTurnDot : false;
    const camH = cam ? cam.globalPosition.y - f.y : 0;
    const dirty = this.wxDirty || this.time.hour !== this.lastHour || this.scene.materials.length !== this.lastMatCount
      || this.fogMul !== this.lastFogMul || Math.abs(camH - this.lastCamH) > 2 || turned;
    if (dirty || this.applyIn <= 0) this.apply();
  }
}
