import type { EventBus } from "../core/events";
import { el, uiRoot } from "./dom";

const NS = "http://www.w3.org/2000/svg", R = 150, HALF = 45; // the sector: a quarter circle standing on its point, radius in drawing units, half angle in degrees
const at = (deg: number, r: number): string => { const a = (deg * Math.PI) / 180; return `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`; };
const slice = (half: number): string => `M 0 0 L ${at(-half, R)} A ${R} ${R} 0 0 1 ${at(half, R)} Z`;

/** The field goal meter: a needle sweeping a quarter circle with the good zone in the middle, the distance or the call, and the keys. */
export function addKickHud(events: EventBus): void {
  const root = el("div", "u-kick", "", uiRoot());
  const svg = root.appendChild(document.createElementNS(NS, "svg"));
  const w = Math.sin((HALF * Math.PI) / 180) * R + 4;
  svg.setAttribute("viewBox", `${-w} ${-R - 4} ${2 * w} ${R + 8}`);
  svg.setAttribute("preserveAspectRatio", "none"); // stretched wide by the CSS, needle and zone alike
  svg.setAttribute("aria-hidden", "true");
  const shape = (cls: string, d: string): SVGPathElement => {
    const p = svg.appendChild(document.createElementNS(NS, "path"));
    p.setAttribute("class", cls); p.setAttribute("d", d);
    return p;
  };
  shape("u-kick-fan", slice(HALF));
  const zone = shape("u-kick-zone", ""), needle = ["u-kick-needle edge", "u-kick-needle"].map((cls) => shape(cls, `M 0 0 L 0 ${-R}`));
  const title = el("div", "u-kick-title", "", root);
  title.setAttribute("role", "status");
  const text = el("div", "u-kick-text", "", root), row = el("div", "u-kick-row", "", root);
  const [kick] = ([["KeyE", "E", "Kick"], ["KeyL", "L", "Stop"]] as const).map(([code, key, label]) => {
    const b = el("button", "u-btn", "", row);
    el("kbd", "", key, b);
    b.append(label);
    b.onpointerdown = (e) => e.stopPropagation();
    b.onclick = () => {
      window.dispatchEvent(new KeyboardEvent("keydown", { code }));
      window.dispatchEvent(new KeyboardEvent("keyup", { code }));
      b.blur();
    };
    return b;
  });
  root.hidden = true;
  let drawn = -1;
  events.on("kickView", ({ view: v }) => {
    root.hidden = !v;
    if (!v) return;
    root.dataset.tone = v.tone;
    root.classList.toggle("live", v.live);
    svg.toggleAttribute("hidden", !v.meter); // walking: leaves the middle of the screen to the tee up prompt
    kick!.hidden = !v.live;
    if (v.zone !== drawn) { drawn = v.zone; zone.setAttribute("d", slice(HALF * v.zone)); }
    for (const n of needle) n.setAttribute("transform", `rotate(${(HALF * v.needle).toFixed(2)})`);
    if (title.textContent !== v.title) title.textContent = v.title;
    if (text.textContent !== v.text) text.textContent = v.text;
  });
}
