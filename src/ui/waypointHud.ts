import { Matrix, Vector3, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Waypoints } from "../systems/waypoint";
import { el, uiRoot } from "./dom";
import { edgeMark, formatDistance } from "./waypointMath";

const W = CONFIG.ui.waypoint;

/** HUD side of the waypoint: its distance next to the beacon when it is on screen, and an arrow clamped to the screen edge with the distance when it is not. */
export class WaypointHud implements System {
  readonly runWhenPaused = true;
  private readonly root = el("div", "u-hud u-wp", "", uiRoot());
  private readonly pin = el("div", "u-wp-pin", "", this.root);
  private readonly pinText = el("span", "", "", this.pin);
  private readonly edge = el("div", "u-wp-edge", "", this.root);
  private readonly arrow = el("i", "u-wp-arrow", "", this.edge);
  private readonly edgeText = el("span", "", "", this.edge);
  private readonly at = new Vector3();
  private open = true;
  private avoid: DOMRect | null = null; // the minimap, which the edge arrow must not sit on
  private readonly onResize = (): void => { this.avoid = null; };

  constructor(private readonly scene: Scene, private readonly waypoints: Waypoints, private readonly groundAt: (x: number, z: number) => number, private readonly player: () => { x: number; z: number }, private readonly visible: () => boolean, events: EventBus) {
    this.pin.hidden = this.edge.hidden = true;
    events.on("screenChanged", ({ screen }) => { this.open = screen === "none"; }); // the full map draws its own marker
    window.addEventListener("resize", this.onResize, { passive: true });
  }

  update(): void {
    const w = this.waypoints.current, cam = this.scene.activeCamera, engine = this.scene.getEngine();
    if (!w || !cam || !this.open || !this.visible()) { this.pin.hidden = this.edge.hidden = true; return; }
    const p = this.player(), dist = Math.hypot(w.x - p.x, w.z - p.z), text = formatDistance(dist);
    const width = engine.getRenderWidth(), height = engine.getRenderHeight();
    this.at.set(w.x, this.groundAt(w.x, w.z) + W.labelHeightM, w.z);
    const view = cam.getViewMatrix(), proj = cam.getProjectionMatrix();
    const behind = Vector3.TransformCoordinates(this.at, view).z <= 0; // camera space looks down +z
    const s = Vector3.Project(this.at, Matrix.IdentityReadOnly, view.multiply(proj), cam.viewport.toGlobal(width, height));
    const cssW = window.innerWidth, cssH = window.innerHeight, k = cssW / width; // render pixels to css pixels (the canvas may be rendered below its css size)
    const m = edgeMark(s.x * k, s.y * (cssH / height), behind, cssW, cssH, { left: W.edgeMarginPx, top: W.edgeMarginPx, right: W.edgeMarginPx, bottom: W.edgeBottomPx });
    this.pin.hidden = !m.onScreen;
    this.edge.hidden = m.onScreen;
    if (!m.onScreen) {
      this.avoid ??= document.querySelector(".u-mini-box")?.getBoundingClientRect() ?? null;
      const a = this.avoid;
      if (a && m.x < a.right + 30 && m.y < a.bottom + 10) m.y = a.bottom + 30; // slide down below the minimap and its place name
    }
    const target = m.onScreen ? this.pin : this.edge;
    target.style.transform = `translate(${m.x.toFixed(1)}px, ${m.y.toFixed(1)}px)`;
    const label = m.onScreen ? this.pinText : this.edgeText;
    if (label.textContent !== text) label.textContent = text;
    if (!m.onScreen) this.arrow.style.transform = `rotate(${m.angle.toFixed(3)}rad)`;
  }

  dispose(): void { window.removeEventListener("resize", this.onResize); this.root.remove(); }
}
