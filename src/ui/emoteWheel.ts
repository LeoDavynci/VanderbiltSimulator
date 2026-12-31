import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { BROADWAY_EMOTES, EMOTE_LABELS, WHEEL_EMOTES, type Emote } from "../player/emotes";
import { el, uiRoot } from "./dom";
import { slicePath, wheelPoint, wheelSlice } from "./emoteWheelMath";

const E = CONFIG.emotes, W = E.wheel;
const DIRECTIONS = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"];
const SVG = "http://www.w3.org/2000/svg";

function svg<K extends keyof SVGElementTagNameMap>(tag: K, parent: Element, attributes: Record<string, string>): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  parent.appendChild(node);
  return node;
}

/** A ring of slices with a see-through middle: hold the key, point at one, let go. */
export class EmoteWheel implements System {
  readonly runWhenPaused = true;
  private readonly listeners = new AbortController();
  private readonly root = el("div", "u-emote-wheel", "", uiRoot());
  private readonly choices: SVGGElement[];
  private readonly name: SVGTextElement;
  private items: typeof WHEEL_EMOTES | typeof BROADWAY_EMOTES = WHEEL_EMOTES;
  private selected = -1;
  private x = 0;
  private y = 0;

  constructor(private readonly available: () => boolean, private readonly play: (emote: Emote) => void, broadway = () => false) {
    this.root.hidden = true;
    this.root.setAttribute("aria-label", "Emote wheel");
    const R = W.outer + W.margin;
    const picture = svg("svg", this.root, { viewBox: `${-R} ${-R} ${R * 2} ${R * 2}` });
    this.choices = WHEEL_EMOTES.map((emote, i) => {
      const group = svg("g", picture, { class: "u-emote-choice" });
      svg("path", group, { d: slicePath(i, WHEEL_EMOTES.length, W.inner, W.outer, W.gap) });
      const [x, y] = wheelPoint((W.inner + W.outer) / 2, (i * Math.PI * 2) / WHEEL_EMOTES.length);
      svg("text", group, { x: String(x), y: String(y - 3), class: "u-emote-name" }).textContent = EMOTE_LABELS[emote];
      svg("text", group, { x: String(x), y: String(y + 11), class: "u-emote-digit" }).textContent = String((i + 1) % 10); // the tenth is 0
      return group;
    });
    this.name = svg("text", picture, { x: "0", y: "-4", class: "u-emote-current" });
    svg("text", picture, { x: "0", y: "14", class: "u-emote-help" }).textContent = "Release G";
    const options = { capture: true, signal: this.listeners.signal };
    window.addEventListener("keydown", (event) => {
      if (event.code === E.key && this.available()) {
        event.stopImmediatePropagation();
        if (!event.repeat) {
          this.items = broadway() && !event.shiftKey ? BROADWAY_EMOTES : WHEEL_EMOTES;
          this.choices.forEach((group, i) => { group.querySelector(".u-emote-name")!.textContent = EMOTE_LABELS[this.items[i]!]; });
          this.root.hidden = false;
        }
        return;
      }
      if (this.root.hidden) return;
      if (event.code === "Escape") {
        event.stopImmediatePropagation();
        this.close();
        return;
      }
      const arrow = DIRECTIONS.indexOf(event.code);
      const digit = WHEEL_EMOTES.findIndex((_, i) => event.code === `Digit${(i + 1) % 10}`);
      const choice = arrow >= 0 ? Math.round((arrow * WHEEL_EMOTES.length) / DIRECTIONS.length) : digit;
      if (choice < 0) return;
      event.stopImmediatePropagation();
      event.preventDefault();
      this.select(choice);
    }, options);
    window.addEventListener("keyup", (event) => {
      if (event.code !== E.key || this.root.hidden) return;
      event.stopImmediatePropagation();
      const emote = this.items[this.selected];
      this.close();
      if (emote && this.available()) this.play(emote);
    }, options);
    window.addEventListener("mousemove", (event) => {
      if (this.root.hidden) return;
      event.stopImmediatePropagation();
      if (document.pointerLockElement) {
        this.x += event.movementX;
        this.y += event.movementY;
        const dist = Math.hypot(this.x, this.y);
        if (dist > E.cursorLimitPx) {
          this.x *= E.cursorLimitPx / dist;
          this.y *= E.cursorLimitPx / dist;
        }
      } else {
        const bounds = this.root.getBoundingClientRect();
        this.x = event.clientX - (bounds.left + bounds.width / 2);
        this.y = event.clientY - (bounds.top + bounds.height / 2);
      }
      this.select(wheelSlice(this.x, this.y, WHEEL_EMOTES.length, E.deadZonePx));
    }, options);
    window.addEventListener("mousedown", (event) => {
      if (!this.root.hidden) event.stopImmediatePropagation();
    }, options);
    window.addEventListener("blur", () => this.close(), options);
  }

  update(): void {
    if (!this.root.hidden && !this.available()) this.close();
  }

  dispose(): void {
    this.listeners.abort();
    this.root.remove();
  }

  private select(index: number): void {
    if (index === this.selected) return;
    this.choices[this.selected]?.classList.remove("selected");
    this.selected = index;
    this.choices[index]?.classList.add("selected");
    const emote = this.items[index];
    this.name.textContent = emote ? EMOTE_LABELS[emote] : "";
  }

  private close(): void {
    this.root.hidden = true;
    this.x = this.y = 0;
    this.select(-1);
  }
}
