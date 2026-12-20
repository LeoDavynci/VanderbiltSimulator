import { Engine, Scene } from "@babylonjs/core";
import { CONFIG } from "./config";
import { EventBus } from "./events";
import { effectiveCap, paceFrame, smoothDt } from "./frameTime";

// A System is one feature (player, chunks, npc, audio...). Game calls update(dt) in registration order.
export interface System {
  update(dt: number): void;
  runWhenPaused?: boolean; // UI systems keep updating while the game is paused
  dispose?(): void;
}

export class Game {
  readonly engine: Engine;
  readonly scene: Scene;
  readonly events = new EventBus();
  private systems: System[] = [];
  paused = false;
  /** Frame rate cap, 0 for none. Frames that come early are skipped. */
  fpsCap: number = CONFIG.frame.capFps;
  /** Real milliseconds between the last two drawn frames (the game itself gets a smoothed step). */
  frameMs = 0;
  /** The tab is hidden or the window lost focus: draw at CONFIG.frame.idleFps so an idle game costs almost nothing. */
  idle = document.hidden;
  /** Total ms per system since last reset. Only filled while the F3 overlay is open. */
  profile: Record<string, number> | null = null;
  private lastInputAt = performance.now();

  constructor(canvas: HTMLCanvasElement, private readonly mobile = false) {
    // shortcut: WebGL2 only, swap to WebGPUEngine with fallback in Phase 2 after the perf baseline.
    // Opaque canvas: foliage writes its leaf marker into alpha, which made copied frames (title cross fade) flash bright.
    // Phones skip MSAA and stencil and ask for the low-power GPU to save tile memory and battery.
    this.engine = new Engine(canvas, !mobile, { stencil: !mobile, alpha: false, powerPreference: mobile ? "low-power" : "default" });
    this.scene = new Scene(this.engine);
    if (import.meta.env.DEV) (window as unknown as { scene: Scene }).scene = this.scene; // console debugging on localhost only
    this.scene.skipPointerMovePicking = true; // nothing reacts to hover, and looking around would raycast on every mouse move
    this.scene.skipPointerDownPicking = true;
    this.scene.skipPointerUpPicking = true;
    if (mobile) {
      const wake = (): void => { this.lastInputAt = performance.now(); };
      for (const evt of ["pointerdown", "pointermove", "touchstart", "touchmove", "keydown", "wheel"] as const) {
        window.addEventListener(evt, wake, { passive: true });
      }
    }
    window.addEventListener("resize", () => this.engine.resize());
    window.addEventListener("blur", () => { this.idle = true; });
    window.addEventListener("focus", () => { this.idle = document.hidden; });
    document.addEventListener("visibilitychange", () => { this.idle = document.hidden; });
    this.events.on("pauseChanged", ({ paused }) => { this.paused = paused; });
  }

  /** True while something opaque hides the canvas: systems keep updating, but nothing is drawn. */
  covered: () => boolean = () => false;

  add<T extends System>(system: T): T {
    this.systems.push(system);
    return system;
  }

  /** Keep rendering the spawn view while Babylon prepares the materials and textures it can use there. */
  async warmUp(areaReady: () => boolean): Promise<void> {
    await new Promise<void>((resolve) => {
      let deadline: number | undefined;
      const observer = this.scene.onAfterRenderObservable.add(() => {
        if (!areaReady()) return;
        const now = performance.now();
        deadline ??= now + CONFIG.streaming.startupRenderTimeoutMs;
        let ready = this.scene.getWaitingItemsCount() === 0 && (this.scene.activeCamera?.isReady(true) ?? false);
        for (const mesh of this.scene.meshes) {
          // Inactive thin-instance hosts have no instances and must not compile as ordinary meshes.
          if (mesh.isVisible && mesh.isEnabled() && !mesh.isReady(true)) ready = false;
        }
        if (!ready && now < deadline) return;
        this.scene.onAfterRenderObservable.remove(observer);
        if (!ready) console.warn("Some startup materials are still unavailable. Continuing with the loaded world.");
        resolve();
      });
    });
  }

  start(): void {
    let slot = performance.now(), drawn = slot, dt = 0;
    this.engine.runRenderLoop(() => {
      if (document.hidden) return; // hidden tab: skip updates and rendering completely
      const now = performance.now();
      const resting = this.mobile && !this.idle && now - this.lastInputAt > CONFIG.frame.mobileIdleAfterSec * 1000;
      const cap = resting ? (this.fpsCap > 0 ? Math.min(this.fpsCap, CONFIG.frame.mobileIdleFps) : CONFIG.frame.mobileIdleFps) : this.fpsCap;
      const next = paceFrame(now, slot, effectiveCap(cap, this.idle));
      if (next === null) return; // early for the cap: skip, the last frame stays on screen
      slot = next;
      this.frameMs = now - drawn; drawn = now;
      dt = smoothDt(dt, this.frameMs / 1000);
      for (const s of this.systems) {
        if (this.paused && !s.runWhenPaused) continue;
        const profile = this.profile; // F3 may close or reset the overlay during update.
        if (!profile) { s.update(dt); continue; }
        const t0 = performance.now();
        s.update(dt);
        // shortcut: class names are minified in production builds, add a name field if profiling those matters.
        const name = s.constructor.name === "Object" ? "other systems" : s.constructor.name;
        profile[name] = (profile[name] ?? 0) + performance.now() - t0;
      }
      if (!this.covered()) this.scene.render();
    });
  }
}
