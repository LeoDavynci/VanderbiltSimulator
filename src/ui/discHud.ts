import type { EventBus } from "../core/events";
import { el, uiRoot } from "./dom";

const NS = "http://www.w3.org/2000/svg";

/** The disc golf panel: what to throw at and how far it is, the power, the lean of the disc with the way it will curve, the score and a stop button. */
export function addDiscHud(events: EventBus): void {
  const root = el("div", "u-panel u-disc", "", uiRoot()), title = el("div", "u-disc-title", "", root), row = el("div", "u-disc-throw", "", root);
  title.setAttribute("role", "status");
  row.setAttribute("aria-hidden", "true");
  const svg = row.appendChild(document.createElementNS(NS, "svg"));
  svg.setAttribute("viewBox", "-29 -17 58 34");
  const way = svg.appendChild(document.createElementNS(NS, "path")), plate = svg.appendChild(document.createElementNS(NS, "ellipse"));
  way.setAttribute("class", "u-disc-way");
  plate.setAttribute("class", "u-disc-plate");
  for (const [k, v] of [["cy", "11"], ["rx", "15"], ["ry", "3.6"]] as const) plate.setAttribute(k, v);
  const fill = el("div", "u-disc-fill", "", el("div", "u-disc-bar", "", row)), text = el("div", "u-disc-text", "", root), stop = el("button", "u-btn", "", root);
  el("kbd", "", "L", stop);
  stop.append("Stop");
  stop.onpointerdown = (e) => e.stopPropagation();
  stop.onclick = () => {
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyL" }));
    window.dispatchEvent(new KeyboardEvent("keyup", { code: "KeyL" }));
    stop.blur();
  };
  root.hidden = true;
  let drawn = "";
  events.on("discView", ({ view: v }) => {
    root.hidden = !v;
    if (!v) return;
    root.dataset.tone = v.tone;
    root.classList.toggle("live", v.power !== null);
    const look = `${v.power?.toFixed(3)} ${v.tilt.toFixed(2)}`;
    if (look !== drawn) {
      drawn = look;
      fill.style.clipPath = `inset(0 ${((1 - (v.power ?? 0)) * 100).toFixed(1)}% 0 0 round 4px)`;
      plate.setAttribute("transform", `rotate(${(v.tilt * 28).toFixed(1)} 0 11)`);
      way.setAttribute("d", `M 0 5 Q 0 -6 ${(v.tilt * 24).toFixed(1)} -14`);
    }
    if (title.textContent !== v.title) title.textContent = v.title;
    if (text.textContent !== v.text) text.textContent = v.text;
  });
}
