// A character's name and speech bubble as page text over the 3D view. The scene is drawn at reduced resolution and upscaled,
// which blurs any text painted inside it, so these are HTML placed where the character's head lands on screen.
import { Matrix, Ray, Vector3, type AbstractMesh, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { el, uiRoot } from "./dom";

const N = CONFIG.net;
const blocksView = (m: AbstractMesh): boolean => m.isEnabled() && (m.name.endsWith("pick") || m.name.endsWith("_pick_terrain"));

export class SpeakerLabel {
  private readonly root = el("div", "u-speaker", "", uiRoot());
  private readonly bubble: HTMLDivElement;
  private readonly at = new Vector3();
  private sightIn = 0;
  private seen = true;

  /** name may hold a newline for two lines. */
  constructor(name: string, tone: "plain" | "gold" = "plain") {
    this.bubble = el("div", `u-speaker-bubble ${tone}`, "", this.root);
    el("div", "u-speaker-name", name, this.root);
    this.root.hidden = true;
    this.hush();
  }

  say(text: string, alpha: number): void {
    if (this.bubble.textContent !== text) this.bubble.textContent = text;
    this.bubble.hidden = false;
    this.bubble.style.opacity = alpha.toFixed(2);
  }

  hush(): void { this.bubble.hidden = true; }
  /** Name and all, until the next place(). */
  hide(): void { this.root.hidden = true; }

  /** Puts the bottom of the name at a spot in the world. Fades with distance and hides behind buildings and hills. */
  place(scene: Scene, x: number, y: number, z: number, dt: number): void {
    const cam = scene.activeCamera;
    if (!cam) { this.root.hidden = true; return; }
    this.at.set(x, y, z);
    const view = cam.getViewMatrix(), d = Vector3.Distance(cam.globalPosition, this.at);
    const fade = Math.min(1, Math.max(0, (N.tagFadeEnd - d) / (N.tagFadeEnd - N.tagFadeStart)));
    if (fade <= 0 || Vector3.TransformCoordinates(this.at, view).z <= 0) { this.root.hidden = true; return; } // camera space looks down +z
    if ((this.sightIn -= dt) <= 0) { // a few looks a second are enough, and rays are not free
      this.sightIn = CONFIG.ui.speakerSightSec;
      this.seen = !scene.pickWithRay(new Ray(cam.globalPosition, this.at.subtract(cam.globalPosition).normalize(), d), blocksView, true)?.hit;
    }
    this.root.hidden = !this.seen;
    const s = Vector3.Project(this.at, Matrix.IdentityReadOnly, view.multiply(cam.getProjectionMatrix()), cam.viewport.toGlobal(window.innerWidth, window.innerHeight));
    this.root.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) translate(-50%, -100%)`;
    this.root.style.opacity = fade.toFixed(2);
  }

  dispose(): void { this.root.remove(); }
}
