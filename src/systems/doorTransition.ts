import { CONFIG } from "../core/config";

const T = CONFIG.entrances.transition;
const ease = (t: number): number => t * t * (3 - 2 * t);

/** Going through a door: the camera pushes in, the screen goes black, you are moved, then it clears and pulls back. */
export class DoorTransition {
  private act: (() => void) | undefined;
  private t = 0;
  private deadline = 0;
  private darkSec = 0; // stays dark at least this long after the move
  private phase: "idle" | "in" | "loading" | "out" = "idle";
  private dark = false;

  constructor(private view: { dolly: (scale: number) => void; fade: (on: boolean) => void; ready?: () => boolean }) {}

  get busy(): boolean { return this.phase !== "idle"; }

  start(act: () => void, darkSec = 0): void {
    this.act = act;
    this.darkSec = darkSec;
    this.t = 0;
    this.phase = "in";
  }

  update(dt: number): void {
    if (this.phase === "idle") return;
    // A long frame (building the interior) must not swallow the whole pull-back.
    this.t += Math.min(dt, T.maxStep);
    if (this.phase === "in") {
      this.view.dolly(1 - (1 - T.dolly) * ease(Math.min(1, this.t / T.inSec)));
      if (!this.dark && this.t >= T.inSec - T.fadeSec) this.setDark(true);
      if (this.t < T.inSec + T.holdSec) return;
      this.act?.();
      this.act = undefined;
      this.phase = "loading";
      this.t = 0;
      this.deadline = performance.now() + CONFIG.streaming.startupRenderTimeoutMs;
      return; // Draw the destination behind black before checking its materials.
    }
    if (this.phase === "loading") {
      if (this.t < this.darkSec) return;
      // A stalled request must still let the player reach connection recovery.
      if (performance.now() < this.deadline && this.view.ready?.() === false) return;
      this.phase = "out";
      this.t = 0;
      this.setDark(false);
      return;
    }
    const k = Math.min(1, this.t / T.outSec);
    this.view.dolly(T.dolly + (1 - T.dolly) * ease(k));
    if (k === 1) this.phase = "idle";
  }

  private setDark(on: boolean): void {
    this.dark = on;
    this.view.fade(on);
  }
}
