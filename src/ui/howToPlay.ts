import { el } from "./dom";
import { icon } from "./hotbarIcons";
import { splitKeys, stepAfter, type GuideFigure, type GuideStep } from "./howToPlayData";

// The HOW TO PLAY card: header with CLOSE, an illustration panel, a headline with short text, step dots and BACK / NEXT.
// It draws guideSteps() from howToPlayData.ts and owns only the step index. Menus decides when it opens and closes.

export interface GuideHandlers { onClose(): void }
export interface GuideView { root: HTMLElement; go(delta: -1 | 1): void }

const NS = "http://www.w3.org/2000/svg";

const svgEl = (tag: string, attrs: Record<string, string>, parent: Element): SVGElement => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  parent.appendChild(n);
  return n;
};

/** A mouse with a scroll wheel and a left right arrow under it. */
function mouseArt(parent: HTMLElement, button?: "left"): void {
  const svg = svgEl("svg", { viewBox: "0 0 48 64", class: "u-gmouse", fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" }, parent);
  svgEl("rect", { x: "9", y: "3", width: "30", height: "42", rx: "15" }, svg);
  svgEl("path", { d: "M24 3v15M9 18h30" }, svg);
  if (button === "left") { svgEl("path", { d: "M24 3v15H9V18C9 10.3 15.7 3 24 3z", fill: "currentColor", stroke: "none", class: "u-gmouse-hit" }, svg); return; } // the held button, filled
  svgEl("path", { d: "M24 8v6", "stroke-width": "3.2" }, svg);
  svgEl("path", { d: "M8 56h32M13 51l-5 5 5 5M35 51l5 5-5 5" }, svg);
}

function keycap(parent: HTMLElement, label: string, extra = ""): HTMLElement {
  return el("kbd", `u-gkey ${label.length > 1 ? "wide" : ""} ${extra}`.replace(/\s+/g, " ").trim(), label, parent);
}

function figure(parent: HTMLElement, f: GuideFigure): void {
  const box = el("div", `u-gfig u-gfig-${f.kind}`, "", parent);
  if (f.kind === "keys") {
    const row = el("div", f.layout === "wasd" ? "u-gkeys wasd" : "u-gkeys", "", box);
    for (const k of f.keys) keycap(row, k, f.layout === "wasd" ? `k-${k.toLowerCase()}` : "");
  } else if (f.kind === "photo") {
    const img = el("img", "u-gphoto", "", box) as HTMLImageElement;
    img.src = f.src;
    img.alt = f.caption;
  } else if (f.kind === "mouse") mouseArt(box, f.button);
  else if (f.kind === "slot") {
    const slot = el("div", "u-gslot", "", box);
    el("span", "u-gslot-n", f.number, slot);
    slot.appendChild(icon(f.mode));
  } else if (f.kind === "marker") el("div", `u-gmk ${f.shape}`, "", el("div", "u-gmk-wrap", "", box));
  else {
    const chip = el("div", "u-gslot map", "", box);
    chip.appendChild(icon("map"));
  }
  if (f.kind !== "photo") el("div", "u-gcap", f.caption, box);
}

function fillLine(p: HTMLElement, line: string): void {
  for (const part of splitKeys(line)) {
    if ("key" in part) keycap(p, part.key, "inline");
    else p.append(part.text);
  }
}

export function buildGuide(steps: readonly GuideStep[], h: GuideHandlers, heading = "HOW TO PLAY"): GuideView {
  let index = 0;
  const card = el("div", "u-panel u-guide");
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-label", heading.toLowerCase());
  const head = el("div", "u-ghead", "", card);
  const title = el("div", "u-glbl", "", head);
  el("i", "u-gdot", "", title);
  title.append(heading);
  const close = el("button", "u-btn u-gclose", "CLOSE", head);
  close.onclick = h.onClose;
  const art = el("div", "u-gart", "", card);
  const copy = el("div", "u-gcopy", "", card);
  const foot = el("div", "u-gfoot", "", card);
  const dots = el("div", "u-gdots", "", foot);
  const dotEls = steps.map((s) => { const d = el("i", "u-gstepdot", "", dots); d.title = s.title; return d; });
  const nav = el("div", "u-gnav", "", foot);
  const back = el("button", "u-btn u-gback", "BACK", nav);
  const next = el("button", "u-btn u-gnext primary", "NEXT", nav);
  const count = el("div", "u-gcount", "", dots);

  const render = (): void => {
    const s = steps[index]!;
    art.replaceChildren();
    copy.replaceChildren();
    for (const f of s.figures) figure(art, f);
    el("h2", "u-gtitle", s.title, copy);
    for (const line of s.body) fillLine(el("p", "u-gtext", "", copy), line);
    dotEls.forEach((d, i) => { d.classList.toggle("on", i === index); d.classList.toggle("seen", i < index); });
    count.textContent = `${index + 1} / ${steps.length}`;
    back.disabled = index === 0;
    next.textContent = index === steps.length - 1 ? "DONE" : "NEXT";
    for (const n of [art, copy]) { n.classList.remove("swap"); void n.offsetWidth; n.classList.add("swap"); } // restart the fade in
  };
  const go = (delta: -1 | 1): void => {
    const to = stepAfter(index, delta, steps.length);
    if (delta === 1 && to === index) { h.onClose(); return; } // NEXT on the last step is DONE
    if (to !== index) { index = to; render(); }
  };
  back.onclick = () => go(-1);
  next.onclick = () => go(1);
  render();
  queueMicrotask(() => { if (next.isConnected) next.focus(); });
  return { root: card, go };
}
