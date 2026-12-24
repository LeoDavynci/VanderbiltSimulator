// Feeds the Hyper surface shader: the sky captured into a cube map for sky light and reflections, the sun in linear light, and the weather.
import { DirectionalLight, ReflectionProbe, RenderTargetTexture, Scene, Texture } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { loadSurfaceArrays } from "../world/surfaceArrays";
import type { SkyDome } from "../world/skyDome";
import type { HyperState } from "../world/hyperMaterial";

const H = CONFIG.hyper;
const lin = (v: number): number => Math.max(0, v) ** 2.2;

export class HyperLight implements System {
  private probe: ReflectionProbe;
  private since = Infinity;
  private hour = -1;

  constructor(private scene: Scene, private state: HyperState, dome: SkyDome, private world: () => { hour: number; wet: number; rain: number; overcast: number; snow: number; night: number; indoors: boolean; ground: (x: number, z: number) => number }) {
    const probe = this.probe = new ReflectionProbe("hyperSky", H.probe.size, scene, true, true, true);
    probe.renderList!.push(dome.mesh);
    probe.cubeTexture.onBeforeBindObservable.add(() => dome.setInProbe(true));
    probe.cubeTexture.onAfterUnbindObservable.add(() => dome.setInProbe(false));
    probe.refreshRate = RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
    probe.cubeTexture.updateSamplingMode(Texture.TRILINEAR_SAMPLINGMODE);
    scene.customRenderTargets.push(probe.cubeTexture);
    state.env = probe.cubeTexture;
    loadSurfaceArrays(scene).then((arrays) => {
      const old = state.arrays;
      state.arrays = arrays;
      old.color.dispose(); old.normal.dispose();
    }, (e: unknown) => console.warn("Surface scans did not load, keeping plain surfaces", e));
  }

  update(dt: number): void {
    const s = this.state, w = this.world(), sun = this.scene.getLightByName("sun");
    if (sun instanceof DirectionalLight) {
      const on = sun.isEnabled() ? sun.intensity * H.light.sun * (1 - 0.94 * w.overcast) * (1 + (H.light.moon - 1) * w.night) : 0;
      s.sunDir = [-sun.direction.x, -sun.direction.y, -sun.direction.z];
      s.sun = [lin(sun.diffuse.r) * on, lin(sun.diffuse.g) * on, lin(sun.diffuse.b) * on];
    }
    s.wet = w.wet; s.rain = w.rain; s.overcast = w.overcast; s.snow = w.snow; s.indoors = w.indoors ? 1 : 0;
    const eye = this.scene.activeCamera?.globalPosition;
    if (eye) s.above = Math.max(0, eye.y - w.ground(eye.x, eye.z));
    s.time = (s.time + dt) % 1000;
    // The sky changes slowly: draw its cube map again when the sun has moved, or now and then for the clouds.
    this.since += dt;
    if (this.since < H.probe.refreshSec && Math.abs(w.hour - this.hour) < H.probe.hourStep) return;
    this.since = 0;
    this.hour = w.hour;
    if (this.scene.activeCamera) this.probe.position.copyFrom(this.scene.activeCamera.globalPosition);
    this.probe.cubeTexture.resetRefreshCounter();
  }
}
