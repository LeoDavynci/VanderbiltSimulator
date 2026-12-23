import { Matrix, Vector3, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import type { V3 } from "../modes/snow";
import type { Zone } from "../sim/shotMeter";
import { el, uiRoot } from "./dom";

/** What to draw. word: how the shot went. done: it has been let go. at: middle of the player, or null in first person. meter: null when no shot is on. */
export interface ShotView { hoop: V3 | null; points: number; fire: boolean; at: V3 | null; word: string; good: boolean; meter: { fill: number; green: Zone; done: boolean } | null }

const U = CONFIG.basketball.meterUi, NS = "http://www.w3.org/2000/svg", R = 50 - U.stroke / 2;

/** The shot meter: a ring around the player that fills while a shot is held, with the green part to let go in, and a tag on the hoop the shot will go to. */
export class ShotMeter implements System {
  private readonly root = el("div", "u-shot", "", uiRoot());
  private readonly ring = document.createElementNS(NS, "svg");
  private readonly arcs = ["back", "green", "fill"].map((name) => {
    const c = document.createElementNS(NS, "circle");
    c.setAttribute("class", name); c.setAttribute("cx", "50"); c.setAttribute("cy", "50"); c.setAttribute("r", String(R)); c.setAttribute("pathLength", "1"); c.setAttribute("stroke-width", String(U.stroke));
    this.ring.append(c);
    return c;
  });
  private readonly word = el("div", "u-shot-word", "", this.root);
  private readonly tag = el("div", "u-shot-hoop", "", this.root);

  constructor(private scene: Scene, private view: () => ShotView | null) {
    this.ring.setAttribute("viewBox", "0 0 100 100");
    this.root.prepend(this.ring);
    this.root.hidden = true;
  }

  update(): void {
    const v = this.view(), cam = this.scene.activeCamera;
    this.root.hidden = !v || !cam;
    if (!v || !cam) return;
    const w = window.innerWidth, h = window.innerHeight, seen = cam.getViewMatrix(), all = seen.multiply(cam.getProjectionMatrix()), port = cam.viewport.toGlobal(w, h);
    const put = (p: V3): Vector3 | null => { const at = new Vector3(p.x, p.y, p.z); return Vector3.TransformCoordinates(at, seen).z > 0 ? Vector3.Project(at, Matrix.IdentityReadOnly, all, port) : null; };
    const hoop = v.hoop && put({ ...v.hoop, y: v.hoop.y + U.tagUp });
    this.tag.hidden = !hoop;
    if (hoop) {
      this.tag.style.transform = `translate(-50%, -50%) translate(${hoop.x.toFixed(1)}px, ${Math.max(U.tagTopPx, hoop.y).toFixed(1)}px)`;
      this.tag.textContent = String(v.points);
      this.tag.classList.toggle("fire", v.fire);
    }
    const m = v.meter;
    this.ring.style.display = m ? "" : "none";
    this.word.hidden = !v.word;
    if (!m && !v.word) return;
    const least = Math.min(w, h) * U.minShare, mid = v.at && put(v.at), side = cam.getDirection(Vector3.RightReadOnly).scale(U.radiusM);
    const edge = v.at && put({ x: v.at.x + side.x, y: v.at.y + side.y, z: v.at.z + side.z });
    const r = mid && edge ? Math.min(Math.min(w, h) * U.maxShare, Math.max(least, Math.hypot(edge.x - mid.x, edge.y - mid.y))) : least, x = mid?.x ?? w / 2, y = mid?.y ?? h / 2;
    this.ring.style.width = this.ring.style.height = `${(r * 2).toFixed(1)}px`;
    this.ring.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(-90deg)`; // fills from the top
    this.word.textContent = v.word;
    this.word.classList.toggle("good", v.good);
    this.word.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${(y - r - U.wordPx).toFixed(1)}px)`;
    if (!m) return;
    const [, green, fill] = this.arcs as [SVGCircleElement, SVGCircleElement, SVGCircleElement];
    green.setAttribute("stroke-dasharray", `0 ${m.green.from.toFixed(3)} ${(m.green.to - m.green.from).toFixed(3)} 1`);
    fill.setAttribute("stroke-dasharray", `${m.fill.toFixed(3)} 1`);
    fill.classList.toggle("good", m.done && v.good);
    fill.classList.toggle("bad", m.done && !v.good);
  }

  dispose(): void { this.root.remove(); }
}
