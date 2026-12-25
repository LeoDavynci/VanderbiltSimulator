import "./ui.css";
import { CONFIG } from "../core/config";
import { keyLabel } from "../core/input";
import { el, uiRoot } from "./dom";
import { isTouchDevice } from "./touch";
import type { RideModel } from "../player/rideFit";
import { icon } from "./hotbarIcons";
import { isTyped, RIDE_TYPES, SLOTS, slotNumber, slotOf, typeOf, type ModeId, type HotbarId, type TypedSlot } from "./hotbarMath";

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
  private active = "";
  private readonly picker: HTMLElement; // the types of bike or scooter, over the slot they belong to
  private readonly pickRow: HTMLElement;
  private readonly pickName: HTMLElement;
  private readonly pickAbout: HTMLElement;
  private picked: { slot: TypedSlot; model: RideModel } | null = null;
  private readonly shown = new Map<TypedSlot, RideModel>(); // the type each slot's icon shows
  private readonly outside = (e: Event): void => {
    const t = e.target as Node, slot = this.picked && this.slots.get(this.picked.slot);
    if (!this.picker.contains(t) && !slot?.contains(t)) this.closePicker();
  };

  constructor(meteor?: () => void, onSelect?: (id: ModeId) => void, onMap?: () => void, private onPick?: (model: RideModel) => void) {
    this.root.style.setProperty("--split-sec", `${H.splitSec}s`);
    const dock = this.dock;
    this.warning = el("div", "u-hotbar-warn", "", dock);
    this.warning.setAttribute("role", "status");
    this.caption = el("div", "u-hotbar-cap", "", dock); // the mode name floats above the bar and fades out after each pick
    this.picker = el("div", "u-panel u-ridepick", "", dock);
    this.picker.hidden = true;
    this.picker.setAttribute("role", "group");
    this.picker.onpointerdown = (e) => e.stopPropagation();
    this.pickRow = el("div", "u-ridepick-row", "", this.picker);
    const words = el("div", "u-ridepick-words", "", this.picker);
    words.setAttribute("role", "status");
    this.pickName = el("b", "", "", words);
    this.pickAbout = el("span", "", "", words);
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
      const id = slot.id;
      if (isTyped(id)) b.setAttribute("aria-haspopup", "true");
      b.onclick = () => { if (this.picked?.slot === id) this.closePicker(); else onSelect?.(id); b.blur(); };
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

  /** Light up one slot and name it above the bar, by its type on a bike or scooter; the name fades out slowly and returns on the next pick. */
  set(mode: HotbarId | ModeId, model: RideModel | null = null): void {
    const key = `${mode} ${model ?? ""}`;
    if (key === this.active) return;
    const first = this.active === "", slot = mode === "meteor" ? mode : slotOf(mode);
    this.active = key;
    for (const [id, node] of this.slots) node.classList.toggle("on", id === slot);
    this.slots.get("meteor")?.setAttribute("aria-pressed", String(mode === "meteor"));
    this.caption.textContent = (mode === "meteor" ? "Meteor" : model ? typeOf(model).name : SLOTS.find((s) => s.id === slot)!.name).toUpperCase();
    if (first) return; // the opening state shows no caption
    this.caption.style.animationDuration = `${H.captionSec}s`;
    this.caption.classList.remove("show");
    void this.caption.offsetWidth; // restart the animation
    this.caption.classList.add("show");
  }

  /** The type a slot stands for: its icon and its name. */
  setType(slot: TypedSlot, model: RideModel): void {
    if (this.shown.get(slot) === model) return;
    this.shown.set(slot, model);
    const b = this.slots.get(slot)!, name = typeOf(model).name;
    b.querySelector("svg")!.replaceWith(icon(model));
    b.title = `${name} (${slotNumber(SLOTS.find((s) => s.id === slot)!)}), ${isTouchDevice() ? "tap again" : "hold"} for types`;
    b.setAttribute("aria-label", b.title);
  }

  /** What the open picker has lit, or null while it is shut. */
  get picking(): { slot: TypedSlot; model: RideModel } | null { return this.picked; }

  openPicker(slot: TypedSlot, model: RideModel): void {
    this.closePicker();
    this.picker.setAttribute("aria-label", slot === "bike" ? "Type of bike" : "Type of scooter");
    this.pickRow.replaceChildren();
    for (const t of RIDE_TYPES[slot]) {
      const b = el("button", "u-slot", "", this.pickRow);
      b.type = "button";
      b.dataset.model = t.model;
      b.title = `${t.name}: ${t.about}`;
      b.setAttribute("aria-label", b.title);
      b.appendChild(icon(t.model));
      b.onpointerenter = () => this.light(t.model);
      b.onclick = () => { this.closePicker(); this.onPick?.(t.model); };
    }
    this.picked = { slot, model };
    this.light(model);
    this.picker.hidden = false;
    this.dock.classList.add("picking");
    // Over its slot, but never past the edge of the screen.
    const dock = this.dock.getBoundingClientRect(), at = this.slots.get(slot)!.getBoundingClientRect(), half = this.picker.offsetWidth / 2, edge = H.pickEdgePx;
    const x = Math.max(edge + half, Math.min(window.innerWidth - edge - half, at.left + at.width / 2));
    this.picker.style.left = `${x - dock.left}px`;
    window.addEventListener("pointerdown", this.outside, true);
  }

  /** Light one of the types in the open picker and say what it is good at. */
  light(model: RideModel): void {
    if (!this.picked) return;
    this.picked = { ...this.picked, model };
    for (const b of this.pickRow.children) b.classList.toggle("on", (b as HTMLElement).dataset.model === model);
    const t = typeOf(model);
    this.pickName.textContent = t.name;
    this.pickAbout.textContent = t.about;
  }

  closePicker(): void {
    if (!this.picked) return;
    this.picked = null;
    this.picker.hidden = true;
    this.dock.classList.remove("picking");
    window.removeEventListener("pointerdown", this.outside, true);
  }

  /** Dim a slot that cannot be used right now (no road for the car, indoors). */
  setDim(mode: HotbarId, dim: boolean): void { this.slots.get(mode)?.classList.toggle("dim", dim); }

  /** A press that was refused: shake the slot. */
  nope(mode: HotbarId | ModeId): void {
    const node = this.slots.get(mode === "meteor" ? mode : slotOf(mode));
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

  setVisible(on: boolean): void { this.root.hidden = !on; if (!on) this.closePicker(); }

  dispose(): void { this.closePicker(); this.root.remove(); }
}
