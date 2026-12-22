import { CONFIG } from "../core/config";
import { el, uiBox } from "./dom";
import { isTouchDevice } from "./touch";

const V = CONFIG.ui.titleVideo;

// Title screen background: a looping video of the campus rendered offline at full detail (tools/title-video), so the world is not drawn behind the menu.
export class Backdrop {
  private readonly root = uiBox("u-tour");
  private readonly video = el("video", "u-tour-video", "", this.root);
  private readonly caption = el("div", "u-tour-cap", "", this.root);
  private readonly still = isTouchDevice() || window.matchMedia("(prefers-reduced-motion: reduce)").matches; // the first frame only

  constructor() {
    const v = this.video;
    v.muted = v.loop = v.playsInline = true; // muted is what lets it start without a click
    v.ontimeupdate = () => { this.caption.textContent = V.shots[Math.floor(v.currentTime / V.shotSec) % V.shots.length]!.name.toUpperCase(); };
  }

  /** Fetch the video and set it going. Called once the world is downloaded, so 12 MB of video does not slow that down. */
  startVideo(): void {
    if (this.still) return;
    this.video.src = V.src;
    if (this.active) this.show();
  }

  get active(): boolean { return !this.root.hidden; }

  show(): void {
    this.root.hidden = false;
    if (this.video.src) void this.video.play().catch(() => {}); // refused (battery saver): the first frame stays up
  }

  hide(): void {
    this.root.hidden = true;
    this.video.pause();
  }
}
