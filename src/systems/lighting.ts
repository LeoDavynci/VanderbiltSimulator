import { Frustum, CascadedShadowGenerator, type TransformNode, Color3, DirectionalLight, HemisphericLight, Mesh, RenderTargetTexture, type AbstractMesh, Scene, ShadowGenerator, StandardMaterial, Vector3 } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { isShadowCaster, isShadowReceiver } from "./shadowRules";
import type { CascadeConfig } from "./realismMath";
import { cloudLook, nightLampLevel, skyState } from "../world/sky";
import { fogAltitudeMul, hazeColor, NEUTRAL_EFFECTS, snowHaze, sunFacing, type WeatherEffects } from "../world/weatherMath";
import { SkyDome } from "../world/skyDome";
import { isHyper } from "../world/hyperMaterial";
import { blueHourGlow, interiorFill, lowSunHazeMul } from "../world/atmosphere";
import type { TimeOfDay } from "./timeOfDay";

const L = CONFIG.lighting;
const F = CONFIG.shadowFx;
const LIGHT_STEP_DOT = Math.cos(F.lightStepDeg * Math.PI / 180);

// Sun and moon by time of day, ambient fill, sky and fog color, and a shadow map that is drawn rarely and reused.
export class Lighting implements System {
  readonly sun: DirectionalLight;
  private ambient: HemisphericLight;
  private shadows: ShadowGenerator | null = null;
  realistic = false;
  private avatar: readonly Mesh[] = [];
  private ride: TransformNode | null = null;
  private rideMeshes: AbstractMesh[] = [];
  private shadowCache = { center: new Vector3(), dirty: true, settled: false, at: -Infinity };
  readonly dome: SkyDome;
  private elapsed = 0;
  private wx: WeatherEffects = NEUTRAL_EFFECTS;
  private wxDirty = true;
  private indoors = false; private windowless = false;
  private applyIn = 0;
  private lastHour = -1;
  private lastMatCount = -1;
  private lastFogMul = 1;
  private lastCamH = -9999;
  private readonly lastFwd = new Vector3(0, 0, 1);
  private readonly lightDir = new Vector3(0, -1, 0); // where the light should point now; the sun follows in steps, with the shadow map
  private readonly sunColorScratch = new Color3();
  private readonly ambientColorScratch = new Color3();

  /** shadowScale, shadowsOn, simpleClouds and brightness (a light multiplier, above 1 on phones) come from the quality tier and only apply at construction. */
  constructor(private scene: Scene, private time: TimeOfDay, private focus: () => Vector3, private groundAt: (x: number, z: number) => number, shadowScale = 1, shadowsOn = true, simpleClouds = false, private brightness = 1, private cascades: CascadeConfig | null = null) {
    this.ambient = new HemisphericLight("ambient", new Vector3(0, 1, 0), scene);
    this.ambient.groundColor = new Color3(...L.groundColor);
    this.sun = new DirectionalLight("sun", new Vector3(0, -1, 0), scene);
    this.sun.autoUpdateExtends = false;
    this.sun.shadowMinZ = 1;
    this.sun.shadowMaxZ = L.sunDistance * 2;

    // Skip allocating the shadow map and registering chunk meshes when shadows are disabled (mobile).
    if (shadowsOn) {
      const sg = cascades && CascadedShadowGenerator.IsSupported
        ? new CascadedShadowGenerator(Math.round(cascades.mapSize * shadowScale), this.sun)
        : new ShadowGenerator(Math.round(L.shadowMapSize * shadowScale), this.sun);
      sg.bias = L.shadowBias / shadowScale; // coarser shadow maps need more depth bias to prevent self-shadowing stripes
      sg.normalBias = L.normalBias / shadowScale;
      sg.usePercentageCloserFiltering = true;
      sg.filteringQuality = ShadowGenerator.QUALITY_LOW; // The 1x1 PCF kernel keeps cast shadow edges crisp.
      if (cascades && sg instanceof CascadedShadowGenerator) {
        sg.numCascades = cascades.cascades;
        sg.lambda = cascades.lambda;
        sg.shadowMaxZ = cascades.maxZ;
        sg.stabilizeCascades = true;
        // Babylon otherwise submits every streamed shadow proxy to every layer.
        const visible: AbstractMesh[] = [];
        sg.getShadowMap()!.getCustomRenderList = (layer, list) => {
          const matrix = sg.getCascadeTransformMatrix(layer);
          if (!list || !matrix) return null;
          const planes = Frustum.GetPlanes(matrix);
          visible.length = 0;
          for (const mesh of list) if (mesh.alwaysSelectAsActiveMesh || mesh.isInFrustum(planes)) visible.push(mesh); // moving thin instances have no bounds of their own
          return visible;
        };
        sg.filteringQuality = cascades.filteringQuality;
        sg.bias = cascades.bias / shadowScale;
        sg.normalBias = cascades.normalBias / shadowScale;
        if ("soft" in cascades) { // the farther the caster, the softer the edge
          sg.useContactHardeningShadow = true;
          sg.contactHardeningLightSizeUVRatio = cascades.soft.lightSize;
          sg.penumbraDarkness = 1;
        }
      }
      sg.transparencyShadow = false;
      sg.getShadowMap()!.refreshRate = RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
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
    }
    this.apply();
  }

  /** How far rain, fog or snow has closed the sky, 0..1. The Hyper style hides the sun behind it. */
  get overcast(): number { const w = this.wx; return Math.min(1, Math.max(w.fogGrey, w.snow, w.cloud) * 1.3); }

  get cascaded(): boolean { return this.shadows instanceof CascadedShadowGenerator; }

  // Track the local objects by identity. Remote players use identical mesh names.
  setCasters(avatar: readonly Mesh[], ride: TransformNode | null): void {
    const sg = this.shadows;
    if (!sg || !this.cascaded) return;
    if (avatar !== this.avatar) {
      for (const m of this.avatar) sg.removeShadowCaster(m, false);
      this.avatar = avatar;
      for (const m of avatar) sg.addShadowCaster(m, false);
    }
    if (ride !== this.ride) {
      for (const m of this.rideMeshes) sg.removeShadowCaster(m, false);
      this.ride = ride;
      this.rideMeshes = ride?.getChildMeshes() ?? [];
      for (const m of this.rideMeshes) sg.addShadowCaster(m, false);
    }
  }

  /** Something that casts a shadow has moved: draw the still shadow map once more. */
  shadowsMoved(): void { this.shadowCache.dirty = true; }

  /** While only these cast (they move, so they are drawn every frame), the casters of the world wait. Null puts them back. The Hyper style's own maps stay as they are. */
  only(casters: (() => AbstractMesh[]) | null): void {
    const map = this.shadows?.getShadowMap();
    if (!map || this.cascaded) return;
    if (casters && !this.few) this.resting = map.renderList ?? [];
    if (!casters && this.few) map.renderList = this.resting.filter((m) => !m.isDisposed());
    this.few = casters;
    this.shadowCache.dirty = true;
  }
  private few: (() => AbstractMesh[]) | null = null;
  private resting: AbstractMesh[] = [];

  /** Streamed chunk meshes announce themselves by name. Casters leave the shadow map when they dispose. */
  private register(m: AbstractMesh): void {
    const sg = this.shadows;
    if (!sg) return;
    const hyper = isHyper(this.scene);
    if (isShadowCaster(m.name, hyper)) {
      if (this.few) this.resting.push(m); else sg.addShadowCaster(m as Mesh);
      this.shadowCache.dirty = true;
      m.onDisposeObservable.addOnce(() => {
        sg.removeShadowCaster(m as Mesh);
        this.shadowCache.dirty = true;
      });
    }
    if (isShadowReceiver(m.name, hyper)) m.receiveShadows = true;
  }

  /** Redraws the shadow map only when it no longer fits. The light may not move in between, or it would slide off its own map. */
  private refreshShadows(): void {
    const map = this.shadows?.getShadowMap();
    if (!map) return;
    const c = this.shadowCache, now = performance.now() / 1000, eye = this.scene.activeCamera?.globalPosition ?? this.focus();
    if (this.cascaded) {
      if (now - c.at >= (this.cascades?.refreshSec ?? 0)) {
        c.at = now;
        this.sun.direction.copyFrom(this.lightDir);
        map.resetRefreshCounter();
      }
      return;
    }
    if (this.few) {
      const at = this.scene.activeCamera ? this.scene.activeCamera.globalPosition.add(this.scene.activeCamera.getForwardRay(F.fewAheadM).direction.scale(F.fewAheadM)) : eye, e = F.fewHalfExtent;
      map.renderList = this.few();
      this.sun.orthoLeft = this.sun.orthoBottom = -e;
      this.sun.orthoRight = this.sun.orthoTop = e;
      this.sun.direction.copyFrom(this.lightDir);
      this.sun.position.set(at.x, this.focus().y, at.z).subtractInPlace(this.lightDir.scale(L.sunDistance));
      map.resetRefreshCounter();
      c.dirty = true;
      return;
    }
    const ground = this.groundAt(eye.x, eye.z);
    const stale = c.dirty || Math.hypot(eye.x - c.center.x, eye.z - c.center.z) > F.recenterM || Vector3.Dot(this.lightDir, this.sun.direction) < LIGHT_STEP_DOT;
    if (now - c.at < (stale ? F.minRefreshSec : c.settled ? F.cacheSec : F.settleSec)) return;
    c.center.set(eye.x, ground, eye.z);
    c.at = now;
    c.settled = !stale;
    c.dirty = false;
    const e = L.shadowHalfExtent + Math.min(F.maxWidenM, Math.max(0, eye.y - ground - F.recenterM));
    this.sun.orthoLeft = this.sun.orthoBottom = -e;
    this.sun.orthoRight = this.sun.orthoTop = e;
    if (stale) this.sun.direction.copyFrom(this.lightDir);
    this.sun.position.copyFrom(c.center).subtractInPlace(this.sun.direction.scale(L.sunDistance));
    map.resetRefreshCounter();
  }

  /** Toggle between outdoor sky/sun/fog and isolated interior fill lighting. */
  /** windowless: a hall under its own lamps, as bright at midnight as at noon. */
  setIndoors(on: boolean, windowless = false): void {
    if (this.indoors === on) return;
    this.windowless = windowless;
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
    const i = CONFIG.ebiInterior, s = skyState(this.windowless ? 12 : this.time.skyHour), f = interiorFill(s.elevationDeg, s.ambientColor, i.ambientIntensity, i.ambientColor);
    this.ambient.intensity = f.intensity * this.brightness;
    this.ambient.diffuse.set(f.color[0], f.color[1], f.color[2]);
    this.lastHour = this.time.skyHour;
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
    const s = skyState(this.time.skyHour);
    this.lightDir.set(-s.toLight[0], -s.toLight[1], -s.toLight[2]);
    if (!this.shadows) this.sun.direction.copyFrom(this.lightDir);
    const wx = this.wx;
    this.sun.intensity = s.sunIntensity * wx.sunMul * this.brightness;
    this.sunColorScratch.set(s.sunColor[0], s.sunColor[1], s.sunColor[2]);
    this.sun.diffuse = this.sunColorScratch;
    const look = CONFIG.realism.lighting;
    this.sunColorScratch.scaleToRef(this.realistic ? look.sunSpecular : 0, this.sun.specular);
    if (this.realistic) this.sun.intensity *= look.sunMul;
    this.ambient.intensity = s.ambient * wx.ambientMul * this.brightness * (this.realistic ? look.ambientMul : 1);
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
    // With the far city drawn there is no world edge to hide, so the haze sits far out whatever the render distance.
    const far = (this.scene.metadata as { skyline?: boolean } | null)?.skyline ? CONFIG.skyline.fog : null;
    const range = far ?? CONFIG.fog, mul = far ? 1 : this.fogMul;
    this.scene.fogStart = range.start * (this.realistic ? look.fogStartMul : 1) * wx.fogDistMul * haze * lift * lift * mul; // start lifts twice as fast, so the near field is clear from above
    this.scene.fogEnd = range.end * wx.fogDistMul * haze * lift * mul;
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
    this.dome.set(horizon, zenith, s, wx.cloud, this.overcast);
    this.lastHour = this.time.skyHour;
    this.lastMatCount = this.scene.materials.length;
    this.lastFogMul = this.fogMul;
    this.lastCamH = height;
    this.wxDirty = false;
    this.applyIn = L.applyIntervalSec;
  }

  update(dt: number): void {
    const f = this.focus();
    if (this.indoors) { if (this.time.skyHour !== this.lastHour) this.applyInterior(); return; }
    this.dome.setTime((this.elapsed += dt) % 100000); // wrapped so float precision holds in long sessions
    this.refreshShadows();
    this.applyIn -= dt;
    const cam = this.scene.activeCamera;
    const fwd = cam?.getForwardRay(1).direction;
    const turned = fwd ? Vector3.Dot(fwd, this.lastFwd) < L.applyTurnDot : false;
    const camH = cam ? cam.globalPosition.y - f.y : 0;
    const dirty = this.wxDirty || this.time.skyHour !== this.lastHour || this.scene.materials.length !== this.lastMatCount
      || this.fogMul !== this.lastFogMul || Math.abs(camH - this.lastCamH) > 2 || turned;
    if (dirty || this.applyIn <= 0) this.apply();
  }
}
