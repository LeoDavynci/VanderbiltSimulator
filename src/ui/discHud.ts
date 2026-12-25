import type { EventBus } from "../core/events";
import { createSportBar, setSportText, sportButton } from "./sportBar";

const NS = "http://www.w3.org/2000/svg";

/** The disc golf and frisbee catch bar on top of the hotbar: stop, disc tilt and curve, target over power, and score. */
export function addDiscHud(events: EventBus, dock: HTMLElement): void {
  const bar = createSportBar(dock);
  sportButton(bar.left, "KeyL", "L", "Stop");
  const svg = bar.left.appendChild(document.createElementNS(NS, "svg"));
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("viewBox", "-29 -17 58 34");
  const way = svg.appendChild(document.createElementNS(NS, "path"));
  const plate = svg.appendChild(document.createElementNS(NS, "ellipse"));
  way.setAttribute("class", "u-disc-way");
  plate.setAttribute("class", "u-disc-plate");
  for (const [k, v] of [["cy", "11"], ["rx", "15"], ["ry", "3.6"]] as const) plate.setAttribute(k, v);
  const meter = bar.mid.appendChild(document.createElement("div"));
  meter.className = "u-disc-bar";
  meter.setAttribute("aria-hidden", "true");
  const fill = meter.appendChild(document.createElement("div"));
  fill.className = "u-disc-fill";
  let drawn = "";
  events.on("discView", ({ view: v }) => {
    bar.root.hidden = !v;
    if (!v) return;
    bar.root.dataset.tone = v.tone;
    bar.root.classList.toggle("live", v.power !== null);
    const look = `${v.power?.toFixed(3)} ${v.tilt.toFixed(2)}`;
    if (look !== drawn) {
      drawn = look;
      fill.style.clipPath = `inset(0 ${((1 - (v.power ?? 0)) * 100).toFixed(1)}% 0 0 round 4px)`;
      plate.setAttribute("transform", `rotate(${(v.tilt * 28).toFixed(1)} 0 11)`);
      way.setAttribute("d", `M 0 5 Q 0 -6 ${(v.tilt * 24).toFixed(1)} -14`);
    }
    setSportText(bar.title, v.title);
    setSportText(bar.score, `${v.score}`);
    setSportText(bar.meta, v.best ? `Best ${v.best}` : "Score");
    setSportText(bar.text, v.text);
  });
}
