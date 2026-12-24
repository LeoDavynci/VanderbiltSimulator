import "./ui.css";
import { CONFIG } from "../core/config";
import { keyLabel } from "../core/input";
import { el, uiRoot } from "./dom";
import { icon } from "./hotbarIcons";
import { SLOTS, slotNumber, type ModeId, type HotbarId } from "./hotbarMath";

const H = CONFIG.hotbar;
const LEFT_SLOTS = 4; // while the speedometer is up the bar splits after this many slots: 1 to 4 on its left, the rest and the map chip on its right

// The mode bar at the bottom center: seven numbered slots and a map chip. It only draws; ModeSwitch decides what a press does.
// While a car is driven the speedometer sits at the bottom center, so the bar parts around it (body.has-speedo, set by the Speedometer, see ui.css).
export class Hotbar {
  private readonly root = el("div", "u-hud u-hotbar-root", "", uiRoot());
  readonly dock = el("div", "u-hotbar", "", this.root); // as wide as the bar, so a panel put in it lines up with it
  private readonly slots = new Map<HotbarId, HTMLElement>();
  private readonly caption: HTMLElement;
  private readonly warning: HTMLElement;
  private active: HotbarId | ModeId | null = null;

  constructor(meteor?: () => void, onSelect?: (id: ModeId) => void, onMap?: () => void) {
    this.root.style.setProperty("--split-sec", `${H.splitSec}s`);
    const dock = this.dock;
    this.warning = el("div", "u-hotbar-warn", "", dock);
    this.warning.setAttribute("role", "status");
    this.caption = el("div", "u-hotbar-cap", "", dock); // the mode name floats above the bar and fades out after each pick
    const bar = el("div", "u-hotbar-bar", "", dock);
    bar.onpointerdown = (e) => e.stopPropagation(); // taps on hotbar buttons must not drag the touch look zone
    const left = el("div", "u-hotbar-side left", "", bar);
    el("div", "u-hotbar-gap", "", bar); // empty gap that widens to the speedometer's width while it is up
    const right = el("div", "u-hotbar-side right", "", bar);
    SLOTS.forEach((slot, i) => {
      const b = el("button", "u-slot", "", i < LEFT_SLOTS ? left : right);
      b.type = "button";
      b.dataset.mode = slot.id;
      b.title = `${slot.name} (${slotNumber(slot)})`;
      b.setAttribute("aria-label", b.title);
      el("span", "u-slot-n", slotNumber(slot), b);
      b.appendChild(icon(slot.id));
      b.onclick = () => { onSelect?.(slot.id); b.blur(); };
      this.slots.set(slot.id, b);
    });
    if (meteor) {
      const button = el("button", "u-slot u-meteor-slot", "", right);
      button.type = "button";
      button.hidden = true;
      button.title = "Meteor (8)";
      button.setAttribute("aria-label", button.title);
      el("span", "u-slot-n", "8", button);
      button.appendChild(icon("meteor"));
      button.onclick = () => { meteor(); button.blur(); };
      this.slots.set("meteor", button);
    }
    const map = el("button", "u-slot u-map", "", right);
    map.type = "button";
    map.title = "Map (M)";
    map.setAttribute("aria-label", map.title);
    el("span", "u-slot-n", keyLabel("KeyM"), map);
    map.appendChild(icon("map"));
    map.onclick = () => { onMap?.(); map.blur(); };
    this.set("walk");
  }

  /** Light up one slot and name it above the bar; the name fades out slowly and returns on the next pick. */
  set(mode: HotbarId | ModeId): void {
    if (mode === this.active) return;
    const first = this.active === null;
    this.active = mode;
    for (const [id, node] of this.slots) node.classList.toggle("on", id === mode);
    this.slots.get("meteor")?.setAttribute("aria-pressed", String(mode === "meteor"));
    this.caption.textContent = mode === "meteor" ? "METEOR" : (SLOTS.find((s) => s.id === mode)?.name ?? mode).toUpperCase();
    if (first) return; // the opening state shows no caption
    this.caption.style.animationDuration = `${H.captionSec}s`;
    this.caption.classList.remove("show");
    void this.caption.offsetWidth; // restart the animation
    this.caption.classList.add("show");
  }

  /** Dim a slot that cannot be used right now (no road for the car, indoors). */
  setDim(mode: HotbarId, dim: boolean): void { this.slots.get(mode)?.classList.toggle("dim", dim); }

  /** A press that was refused: shake the slot. */
  nope(mode: HotbarId | ModeId): void {
    const node = this.slots.get(mode as HotbarId);
    if (!node) return;
    node.classList.remove("nope");
    void node.offsetWidth; // restart the animation
    node.classList.add("nope");
  }

  /** A message just above the bar for a refused press: it fades in, holds for a couple of seconds and fades out, and the next one replaces it. */
  warn(text: string): void {
    this.warning.textContent = text;
    this.warning.style.animationDuration = `${H.warnSec}s`;
    this.warning.classList.remove("show");
    void this.warning.offsetWidth; // restart the animation
    this.warning.classList.add("show");
  }

  setMeteorVisible(on: boolean): void {
    const slot = this.slots.get("meteor");
    if (slot) slot.hidden = !on;
  }

  setVisible(on: boolean): void { this.root.hidden = !on; }

  dispose(): void { this.root.remove(); }
}
