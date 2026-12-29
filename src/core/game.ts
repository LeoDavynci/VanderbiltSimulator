import { type AbstractMesh, Engine, Scene } from "@babylonjs/core";
import { CONFIG } from "./config";
import { EventBus } from "./events";
import { effectiveCap, frameDue, refreshTime, smoothDt } from "./frameTime";

// A System is one feature (player, chunks, npc, audio...). Game calls update(dt) in registration order.
export interface System {
  update(dt: number): void;
  runWhenPaused?: boolean; // UI systems keep updating while the game is paused
  runWhilePreparing?: boolean; // the few systems that build the starting area; the rest wait until it is there
  dispose?(): void;
}

const CONTEXT_LOST_KEY = "vandy-context-lost";

/** Babylon checks every mesh it is given in every frame. Leave out the ones that cannot be drawn: disabled (spare bikes, scooters, cars) and the static ones on no camera layer (collision twins, shadow proxies). */
function drawCandidates(scene: Scene): () => { data: AbstractMesh[]; length: number } {
  const list = { data: [] as AbstractMesh[], length: 0 };
  return () => {
    list.length = 0;
    for (const m of scene.meshes) if (m.isEnabled() && (m.layerMask !== 0 || !m.isWorldMatrixFrozen)) list.data[list.length++] = m;
    list.data.length = list.length; // let go of disposed meshes
    return list;
  };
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
  /** True while mobile idle throttling is active. */
  resting = false;
  /** Effective frame cap applied to the current loop tick (0 means uncapped). */
  effectiveFpsCap: number = CONFIG.frame.capFps;
  /** While something fills the whole view (the football game), the only systems that update. Null: all of them. */
  only: ReadonlySet<System> | null = null;
  /** Goes on at full speed in a window that is not the one in use: somebody else is playing the same match. */
  awake: () => boolean = () => false;
  /** The tab is hidden or the window lost focus: draw at CONFIG.frame.idleFps so an idle game costs almost nothing. */
  idle = document.hidden;
  /** Total ms per system since last reset. Only filled while the F3 overlay is open. */
  profile: Record<string, number> | null = null;
  private lastInputAt = performance.now();

  constructor(canvas: HTMLCanvasElement, private readonly mobile = false, fast = false) {
    // shortcut: WebGL2 only, swap to WebGPUEngine with fallback in Phase 2 after the perf baseline.
    // Opaque canvas: foliage writes its leaf marker into alpha, which made copied frames (title cross fade) flash bright.
    // Phones skip MSAA and stencil and ask for the low-power GPU to save tile memory and battery. fast (the Hyper style) asks a two GPU laptop for the strong one.
    this.engine = new Engine(canvas, !mobile, { stencil: !mobile, alpha: false, powerPreference: mobile ? "low-power" : fast ? "high-performance" : "default", doNotHandleContextLost: true });
    canvas.addEventListener("webglcontextlost", () => this.recover());
    this.scene = new Scene(this.engine, { useGeometryUniqueIdsMap: true, useMaterialMeshMap: true, useClonedMeshMap: true });
    this.scene.getActiveMeshCandidates = drawCandidates(this.scene);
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

  /** The browser dropped the graphics context, as phones do to a tab in the background. Drawn textures and phone meshes exist only there, so start again; the save brings the player back to the same spot. */
  private recover(): void {
    const last = Number(sessionStorage.getItem(CONTEXT_LOST_KEY)), now = Date.now();
    sessionStorage.setItem(CONTEXT_LOST_KEY, String(now));
    if (now - last < CONFIG.contextLoss.retryAfterMs) { this.events.emit("toast", { title: "Graphics stopped", body: "Reload the page to carry on." }); return; }
    if (!document.hidden) location.reload();
    else document.addEventListener("visibilitychange", () => location.reload(), { once: true });
  }

  /** True while something opaque hides the canvas: systems keep updating, but nothing is drawn. */
  covered: () => boolean = () => false;
  /** True while the starting area is still being built behind the loading screen. */
  preparing: () => boolean = () => false;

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
    let drawn = refreshTime(), dt = 0;
    this.engine.runRenderLoop(() => {
      if (document.hidden) return; // hidden tab: skip updates and rendering completely
      const now = refreshTime();
      const resting = this.mobile && !this.idle && now - this.lastInputAt > CONFIG.frame.mobileIdleAfterSec * 1000;
      const cap = resting ? (this.fpsCap > 0 ? Math.min(this.fpsCap, CONFIG.frame.mobileIdleFps) : CONFIG.frame.mobileIdleFps) : this.fpsCap;
      this.resting = resting;
      this.effectiveFpsCap = effectiveCap(cap, this.idle && !this.awake());
      if (!frameDue(now - drawn, this.effectiveFpsCap)) return; // early for the cap: skip, the last frame stays on screen
      this.frameMs = now - drawn; drawn = now;
      dt = smoothDt(dt, this.frameMs / 1000);
      const preparing = this.preparing();
      for (const s of this.systems) {
        if (preparing && !s.runWhilePreparing) continue;
        if (this.paused && !s.runWhenPaused) continue;
        if (this.only && !this.only.has(s)) continue;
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
