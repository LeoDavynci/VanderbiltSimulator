import type { EventBus } from "../core/events";
import { el } from "./dom";

const NS = "http://www.w3.org/2000/svg";

/** The disc golf bar on top of the hotbar: stop, the lean of the disc with the way it will curve, the target over the power, and the score. */
export function addDiscHud(events: EventBus, dock: HTMLElement): void {
  const root = el("div", "u-panel u-disc", "", dock), left = el("div", "u-disc-side", "", root), stop = el("button", "u-btn", "", left), mid = el("div", "u-disc-mid", "", root), title = el("div", "u-disc-title", "", mid);
  title.setAttribute("role", "status");
  const svg = left.appendChild(document.createElementNS(NS, "svg"));
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("viewBox", "-29 -17 58 34");
  const way = svg.appendChild(document.createElementNS(NS, "path")), plate = svg.appendChild(document.createElementNS(NS, "ellipse"));
  way.setAttribute("class", "u-disc-way");
  plate.setAttribute("class", "u-disc-plate");
  for (const [k, v] of [["cy", "11"], ["rx", "15"], ["ry", "3.6"]] as const) plate.setAttribute(k, v);
  const bar = el("div", "u-disc-bar", "", mid), fill = el("div", "u-disc-fill", "", bar);
  bar.setAttribute("aria-hidden", "true");
  const right = el("div", "u-disc-side right", "", root), tally = el("div", "u-disc-score", "", right), score = el("b", "", "", tally), best = el("span", "", "", tally), text = el("div", "u-disc-text", "", right);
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
    for (const [node, words] of [[title, v.title], [score, `${v.score}`], [best, v.best ? `Best ${v.best}` : "Score"], [text, v.text]] as const) if (node.textContent !== words) node.textContent = words;
  });
}
