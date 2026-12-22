import { CONFIG } from "../core/config";
import { el, uiRoot } from "./dom";
import { isTouchDevice } from "./touch";

const V = CONFIG.ui.titleVideo;

// Title screen background: a looping video of the campus rendered offline at full detail (tools/title-video), so the world is not drawn behind the menu.
export class Backdrop {
  private readonly root = el("div", "u-tour", "", uiRoot());
  private readonly video = el("video", "u-tour-video", "", this.root);
  private readonly caption = el("div", "u-tour-cap", "", this.root);
  private readonly stillOnly = isTouchDevice();

  constructor() {
    const v = this.video;
    this.root.hidden = true;
    v.muted = v.loop = v.playsInline = true; // muted is what lets it start without a click
    if (this.stillOnly || window.matchMedia("(prefers-reduced-motion: reduce)").matches) v.poster = V.poster;
    if (this.stillOnly) {
      v.preload = "none"; // skip the 15 MB title video on phones so world assets load faster
      return;
    }
    v.preload = "auto";
    v.src = V.src;
    v.ontimeupdate = () => { this.caption.textContent = V.shots[Math.floor(v.currentTime / V.shotSec) % V.shots.length]!.name.toUpperCase(); };
  }

  get active(): boolean { return !this.root.hidden; }

  show(): void {
    this.root.hidden = false;
    if (this.stillOnly || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return; // the still poster
    void this.video.play().catch(() => {}); // refused (battery saver): the background stays black
  }

  hide(): void {
    this.root.hidden = true;
    this.video.pause();
  }
}
