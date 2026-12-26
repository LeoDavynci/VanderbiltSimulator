import { CONFIG } from "../core/config";
import type { CarState } from "../vehicles/carPhysics";
import { uiRoot } from "./dom";

const SP = CONFIG.speedo, CP = CONFIG.carPhysics;

export interface SpeedoReadout { mph: number; gear: string; rpm: number; red: boolean; needle: number }

/** Pure: what the speedometer shows for a car state. Speed is over the ground, sideways slide included. rpm and needle are 0..1 of their scales. */
export function speedoReadout(s: Pick<CarState, "vLong" | "vLat" | "gear" | "rpm">, maxMph: number = SP.maxMph): SpeedoReadout {
  const mph = Math.hypot(s.vLong, s.vLat) * SP.mph;
  return {
    mph: Math.round(mph), gear: s.gear === 0 ? "R" : String(s.gear),
    rpm: Math.min(1, Math.max(0, s.rpm / SP.maxRpm)), red: s.rpm >= CP.shiftUpRpm, needle: Math.min(1, mph / maxMph),
  };
}

/** Pure: the dial angle in degrees (SVG, clockwise from +x) for 0..1 of the scale. The scale sweeps from bottom left to bottom right over the top. */
export function dialDeg(frac: number): number {
  return SP.startDeg + SP.sweepDeg * frac;
}

const C = 100; // the dial is drawn in a 200 by 200 box around (C, C)
const at = (r: number, deg: number): [number, number] => [C + r * Math.cos((deg * Math.PI) / 180), C + r * Math.sin((deg * Math.PI) / 180)];
const f = (n: number): string => n.toFixed(2);

/** Pure: an SVG arc path along radius r from one fraction of the dial to another. */
export function arcPath(r: number, from: number, to: number): string {
  const [x0, y0] = at(r, dialDeg(from)), [x1, y1] = at(r, dialDeg(to)), large = SP.sweepDeg * (to - from) > 180 ? 1 : 0;
  return `M${f(x0)} ${f(y0)}A${r} ${r} 0 ${large} 1 ${f(x1)} ${f(y1)}`;
}

/** Pure: the dial face as SVG markup: the rpm ring with its red zone, speed ticks every minorMph, numbers every labelMph. */
export function dialSvg(maxMph: number = SP.maxMph, labelMph: number = SP.labelMph): string {
  const parts: string[] = [];
  const red = CP.shiftUpRpm / SP.maxRpm;
  parts.push(`<path class="rpm-track" d="${arcPath(SP.ringR, 0, 1)}"/>`);
  parts.push(`<path class="rpm-red" d="${arcPath(SP.ringR, red, 1)}"/>`);
  parts.push(`<path class="rpm-fill" pathLength="1" stroke-dasharray="0 1" d="${arcPath(SP.ringR, 0, 1)}"/>`);
  for (let k = 0; k <= SP.maxRpm / 1000; k++) { // rpm ticks every thousand, outside the ring
    const [x0, y0] = at(SP.ringR + 5, dialDeg((k * 1000) / SP.maxRpm)), [x1, y1] = at(SP.ringR + 9, dialDeg((k * 1000) / SP.maxRpm));
    parts.push(`<line class="rpm-tick" x1="${f(x0)}" y1="${f(y0)}" x2="${f(x1)}" y2="${f(y1)}"/>`);
  }
  for (let v = 0; v <= maxMph; v += SP.minorMph) {
    const major = v % labelMph === 0, deg = dialDeg(v / maxMph);
    const [x0, y0] = at(SP.tickR, deg), [x1, y1] = at(SP.tickR - (major ? 10 : 5), deg);
    parts.push(`<line class="${major ? "tick major" : "tick"}" x1="${f(x0)}" y1="${f(y0)}" x2="${f(x1)}" y2="${f(y1)}"/>`);
    if (major) { const [lx, ly] = at(SP.tickR - 21, deg); parts.push(`<text class="num" x="${f(lx)}" y="${f(ly)}">${v}</text>`); }
  }
  parts.push(`<text class="gear" x="${C}" y="${C - 24}">1</text>`);
  parts.push(`<text class="mph" x="${C}" y="${C + 40}">0</text>`);
  parts.push(`<text class="unit" x="${C}" y="${C + 54}">MPH</text>`);
  parts.push(`<g class="needle"><line x1="${C - 10}" y1="${C}" x2="${C + SP.tickR - 4}" y2="${C}"/></g>`);
  parts.push(`<circle class="hub" cx="${C}" cy="${C}" r="6"/>`);
  return `<svg viewBox="0 0 200 200" aria-hidden="true">${parts.join("")}</svg>`;
}

/** Round speedometer at the bottom of the screen while the player drives a car: needle and ticks in mph, the gear and digital
 * speed in the middle, and an outer ring for the revs that fills toward the red zone and drops back at each upshift. */
export class Speedometer {
  private readonly root: HTMLElement;
  private needle!: SVGGElement;
  private fill!: SVGPathElement;
  private gear!: SVGTextElement;
  private mph!: SVGTextElement;
  private dial: number = SP.maxMph;
  private last = "";
  private shown = false;

  constructor(private readonly car: () => Readonly<CarState> | null, private readonly kart: () => boolean = () => false, private readonly grandPrix: () => boolean = () => false) {
    this.root = document.createElement("div");
    this.root.className = "u-speedo";
    this.root.hidden = true;
    uiRoot().appendChild(this.root);
    this.face(SP);
  }

  /** The circuit has a longer scale. A kart has a shorter one and no gears. */
  private face(dial: { maxMph: number; labelMph: number }): void {
    this.dial = dial.maxMph;
    this.last = "";
    this.root.innerHTML = dialSvg(dial.maxMph, dial.labelMph);
    this.needle = this.root.querySelector(".needle")!;
    this.fill = this.root.querySelector(".rpm-fill")!;
    this.gear = this.root.querySelector(".gear")!;
    this.mph = this.root.querySelector(".mph")!;
    this.gear.style.display = dial === CONFIG.kartRace.dial ? "none" : "";
  }

  update(): void {
    const s = this.car();
    this.root.hidden = s === null;
    if ((s !== null) !== this.shown) document.body.classList.toggle("has-speedo", (this.shown = s !== null)); // the hotbar parts around the dial while it is up
    if (!s) return;
    const dial = this.grandPrix() ? CONFIG.grandPrix.dial : this.kart() ? CONFIG.kartRace.dial : SP;
    if (dial.maxMph !== this.dial) this.face(dial);
    const r = speedoReadout(s, dial.maxMph);
    const key = `${r.mph}|${r.gear}|${r.rpm.toFixed(3)}|${r.needle.toFixed(3)}|${r.red}`;
    if (key === this.last) return; // only touch the DOM when something shows a change
    this.last = key;
    this.needle.setAttribute("transform", `rotate(${dialDeg(r.needle).toFixed(2)} ${C} ${C})`);
    this.fill.setAttribute("stroke-dasharray", `${r.rpm.toFixed(3)} 1`);
    this.gear.textContent = r.gear;
    this.mph.textContent = String(r.mph);
    this.root.classList.toggle("red", r.red);
  }
}
