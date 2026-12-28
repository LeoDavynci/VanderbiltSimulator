import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { el, uiRoot } from "./dom";
import { isTouchDevice } from "./touch";

export interface WebMarker { x: number; y: number; kind: "zip" | "swing" | "hit"; best: boolean }

// The dot in the middle of the screen, which E goes by (src/player/pointing.ts), is there whenever the player is up and about.
// Web aiming while pointer-locked (or on touch) and the swing toy is usable: a center dot, a bracketed scan window, and markers on
// whatever the web can reach inside it. A circle boosts toward the point, a diamond swings from it.
// An X marks the person a click would punch, shown even with the swing toy off.
export class Crosshair implements System {
  private readonly root = el("div", "u-aim", "", uiRoot());
  private readonly dot = el("div", "u-cross", "", this.root);
  private readonly win = el("div", "u-scan", "", this.root);
  private readonly pool: HTMLElement[] = [];
  private readonly touch = isTouchDevice();

  constructor(private aim: () => "off" | "miss" | "hit", private markers: () => readonly WebMarker[], private meteor: () => boolean = () => false, private sport: () => boolean = () => false, private onFoot: () => boolean = () => false) {
    const K = CONFIG.funMode.swing.scan;
    this.win.style.width = `${K.winW * 100}%`;
    this.win.style.height = `${K.winH * 100}%`;
    this.root.hidden = true;
  }

  update(): void {
    const locked = !!document.pointerLockElement || this.touch, a = locked ? this.aim() : "off", list = locked ? this.markers() : [];
    const meteor = locked && this.meteor(), sport = locked && (this.sport() || this.onFoot());
    this.root.hidden = !meteor && !sport && a === "off" && list.length === 0;
    if (this.root.hidden) return;
    this.dot.hidden = !meteor && !sport && a === "off";
    this.dot.classList.toggle("meteor", meteor);
    this.win.hidden = meteor || a === "off";
    this.dot.classList.toggle("hit", a === "hit");
    while (this.pool.length < list.length) this.pool.push(el("div", "u-mk", "", this.root));
    this.pool.forEach((m, i) => {
      const w = list[i];
      m.hidden = !w;
      if (!w) return;
      m.className = `u-mk ${w.kind}${w.best ? " best" : ""}`;
      m.style.left = `${w.x * 100}%`;
      m.style.top = `${w.y * 100}%`;
    });
  }
}
