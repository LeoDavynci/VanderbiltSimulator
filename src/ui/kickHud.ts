import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import { formatPoints } from "../net/kickBoard";
import { el, uiRoot } from "./dom";

const NS = "http://www.w3.org/2000/svg", R = 150, HALF = 45; // the sector: a quarter circle standing on its point, radius in drawing units, half angle in degrees
const at = (deg: number, r: number): string => { const a = (deg * Math.PI) / 180; return `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`; };
const slice = (from: number, to: number): string => `M 0 0 L ${at(from, R)} A ${R} ${R} 0 0 1 ${at(to, R)} Z`;
const F = CONFIG.fieldGoal, RINGS = ["red", "orange", "yellow", "green"] as const, PARTY = 36; // pieces of confetti

/** The field goal meter, a needle sweeping a quarter circle with the colored zone in the middle, and under it a bar on top of the hotbar like the disc golf one: the keys, the distance or the call, and the score. */
export function addKickHud(events: EventBus, dock: HTMLElement, calm: () => boolean): void {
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
  shape("u-kick-fan", slice(-HALF, HALF));
  const rings = RINGS.map((r) => shape(`u-kick-ring ${r}`, ""));
  shape("u-kick-ring perfect", slice(-HALF * F.perfect.half, HALF * F.perfect.half)); // the same width from anywhere
  const needle = ["u-kick-needle edge", "u-kick-needle"].map((cls) => shape(cls, `M 0 0 L 0 ${-R}`));
  const bar = el("div", "u-panel u-disc u-kick-bar", "", dock), left = el("div", "u-disc-side", "", bar), mid = el("div", "u-disc-mid", "", bar), title = el("div", "u-disc-title", "", mid), hint = el("div", "u-disc-text", "", mid);
  title.setAttribute("role", "status");
  const right = el("div", "u-disc-side right", "", bar), tally = el("div", "u-disc-score", "", right), score = el("b", "", "", tally), best = el("span", "", "", tally), text = el("div", "u-disc-text", "", right);
  const [, kick] = ([["KeyL", "L", "Stop"], ["KeyE", "E", "Kick"]] as const).map(([code, key, label]) => {
    const b = el("button", "u-btn", "", left);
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
  root.hidden = bar.hidden = true;
  let drawn = -1;
  events.on("kickView", ({ view: v }) => {
    root.hidden = !v?.meter; // walking: only the bar, with the tee up prompt over it
    bar.hidden = !v;
    if (!v) return;
    bar.dataset.tone = v.tone;
    root.classList.toggle("live", v.live);
    kick!.disabled = !v.live && !v.pick;
    const does = v.meter ? "Kick" : "Pick", label = kick!.lastChild!;
    if (label.textContent !== does) label.textContent = does;
    if (v.zone !== drawn) { // each color is a pair of slices either side of the next one in, so they never stack up
      drawn = v.zone;
      RINGS.forEach((r, i) => {
        const out = HALF * v.zone * F.rings[r].share, next = RINGS[i + 1], inner = next ? HALF * v.zone * F.rings[next].share : HALF * F.perfect.half;
        rings[i]!.setAttribute("d", `${slice(-out, -inner)} ${slice(inner, out)}`);
      });
    }
    for (const n of needle) n.setAttribute("transform", `rotate(${(HALF * v.needle).toFixed(2)})`);
    for (const [node, words] of [[title, v.title], [hint, v.hint], [score, formatPoints(v.score)], [best, v.best ? `Best ${formatPoints(v.best)}` : "Score"], [text, v.text]] as const) if (node.textContent !== words) node.textContent = words;
  });
  events.on("fieldGoal", ({ what }) => { if (what === "perfect") celebrate(calm()); });
}

/** Dead center: a big stamp and, unless motion is reduced, confetti. */
function celebrate(calm: boolean): void {
  const party = el("div", calm ? "u-kick-party calm" : "u-kick-party", "", uiRoot());
  party.setAttribute("aria-hidden", "true"); // the call is read out from the title
  el("b", "", "PERFECT!", party);
  if (!calm) for (let i = 0; i < PARTY; i++) {
    const a = Math.random() * Math.PI * 2, r = 12 + Math.random() * 30, s = el("i", "", "", party).style;
    s.setProperty("--x", `${(Math.cos(a) * r).toFixed(1)}vw`);
    s.setProperty("--y", `${(Math.sin(a) * r * 0.6 - 8).toFixed(1)}vh`);
    s.setProperty("--spin", `${Math.round(Math.random() * 900 - 450)}deg`);
    s.setProperty("--hue", String(Math.floor(Math.random() * 6) * 55));
  }
  setTimeout(() => party.remove(), 2200);
}
