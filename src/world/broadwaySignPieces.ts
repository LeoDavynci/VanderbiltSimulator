// Broadway's one-off signs, painted by hand after photos: outline, colors and lettering of each. Two passes like every sign (broadwaySignArt.ts):
// paint by day, light on black at night. Coordinates are shares of the sign's box, y down. flip mirrors the shapes but not the words.
import type { Sign, SignFont } from "../../shared/broadway/kit";
import { FAMILY } from "./broadwaySignArt";

type G = CanvasRenderingContext2D;
type P = readonly [number, number];
export type SignPiece = NonNullable<Sign["art"]>;

/** What a piece draws with: everything in shares of the box, mirrored when the sign is seen from the other side. */
class Brush {
  constructor(readonly g: G, readonly w: number, readonly h: number, readonly night: boolean, readonly flip: boolean) { g.lineJoin = "round"; g.lineCap = "round"; }
  x(x: number): number { return (this.flip ? 1 - x : x) * this.w; }
  /** A line through points, rounded at the corners when smooth. */
  line(pts: readonly P[], closed: boolean, smooth = false): void {
    const { g, h } = this, q = pts.map(([x, y]): P => [this.x(x), y * h]);
    g.beginPath();
    if (!smooth) q.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    else {
      const mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = q.length, start = closed ? mid(q[n - 1]!, q[0]!) : q[0]!;
      g.moveTo(...start);
      for (let i = closed ? 0 : 1; i < (closed ? n : n - 1); i++) g.quadraticCurveTo(...q[i]!, ...mid(q[i]!, q[(i + 1) % n]!));
      if (!closed) g.lineTo(...q[n - 1]!);
    }
    if (closed) g.closePath();
  }
  /** Fills the last line. At night paint only shows as far as the light around it reaches. */
  fill(color: string, lit = 0.16): void { const { g } = this; g.save(); if (this.night) g.globalAlpha *= lit; g.fillStyle = color; g.fill(); g.restore(); }
  /** A neon tube along the last line, width as a share of the box's smaller side. */
  tube(color: string, width = 0.016): void {
    const { g } = this, lw = Math.max(1.6, Math.min(this.w, this.h) * width);
    g.save(); g.strokeStyle = color; g.lineWidth = lw;
    if (this.night) { g.shadowColor = color; g.shadowBlur = lw * 7; g.stroke(); g.stroke(); g.shadowBlur = 0; g.strokeStyle = "rgba(255,255,255,0.8)"; g.lineWidth = lw * 0.36; }
    g.stroke(); g.restore();
  }
  /** Words centred on (x, y), at most `room` wide and `size` high. glow lights them at night; without it they stay painted. */
  text(words: string, x: number, y: number, size: number, room: number, font: SignFont, color: string, o: { glow?: string; slant?: number; edge?: string } = {}): void {
    const { g } = this, set = (px: number): number => { g.font = FAMILY[font].replace("PX", px.toFixed(1)); return Math.max(1, g.measureText(words).width); };
    let px = size * this.h; const wide = set(px); if (wide > room * this.w) { px *= (room * this.w) / wide; set(px); }
    g.save(); g.translate(this.x(x), y * this.h); if (o.slant) g.rotate(o.slant); g.textAlign = "center"; g.textBaseline = "middle";
    if (this.night) {
      if (!o.glow) { g.globalAlpha *= 0.28; g.fillStyle = color; g.fillText(words, 0, 0); g.restore(); return; }
      g.shadowColor = o.glow; g.shadowBlur = px * 0.4; g.fillStyle = o.glow; g.fillText(words, 0, 0); g.fillText(words, 0, 0);
      g.shadowBlur = 0; g.lineWidth = Math.max(0.9, px * 0.045); g.strokeStyle = "rgba(255,255,255,0.72)"; g.strokeText(words, 0, 0);
    } else {
      g.fillStyle = "rgba(0,0,0,0.55)"; g.fillText(words, px * 0.05, px * 0.07);
      if (o.edge) { g.strokeStyle = o.edge; g.lineWidth = px * 0.12; g.strokeText(words, 0, 0); }
      g.fillStyle = color; g.fillText(words, 0, 0);
    }
    g.restore();
  }
  /** Bulbs along a line, one every `pitch` of the box's width. */
  bulbs(pts: readonly P[], pitch: number, r: number): void {
    const { g } = this, q = pts.map(([x, y]): P => [this.x(x), y * this.h]);
    for (let i = 1; i < q.length; i++) {
      const [a, b] = [q[i - 1]!, q[i]!], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / (pitch * this.w)));
      for (let k = i === 1 ? 0 : 1; k <= n; k++) {
        g.save(); if (this.night) { g.shadowColor = "#ffcf73"; g.shadowBlur = r * this.w * 5; } g.fillStyle = this.night ? "#fff1c9" : "#f8e4b0";
        g.beginPath(); g.arc(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, r * this.w, 0, Math.PI * 2); g.fill(); g.restore();
      }
    }
  }
}

/** Robert's: a dark board whose street edge follows a leaning guitar, blue neon round it, eight lines in five colors. */
function roberts(b: Brush): void {
  const edge: P[] = [[0.13, 0.012], [0.03, 0.06], [0.02, 0.17], [0.11, 0.41], [0.045, 0.47], [0.05, 0.62], [0.1, 0.76], [0.2, 0.81], [0.205, 0.93], [0.26, 0.985], [0.985, 0.985], [0.985, 0.03]];
  b.line(edge, true); b.fill("#17131f", 0.5);
  b.line([[0.13, 0.012], [0.985, 0.03], [0.985, 0.265], [0.155, 0.24], [0.05, 0.1]], true); b.fill("#8f93bd", 0.3);
  b.line(edge.slice(0, 11), false); b.tube("#2f8dff", 0.02);
  b.text("Robert's", 0.585, 0.135, 0.21, 0.78, "script", "#2a4fd0", { glow: "#3f7bff", slant: -0.05, edge: "#d9e2ff" });
  b.text("WESTERN", 0.62, 0.35, 0.105, 0.7, "slab", "#c9772c", {}); b.text("WORLD", 0.62, 0.448, 0.105, 0.56, "slab", "#c9772c", {});
  b.text("HOME", 0.62, 0.562, 0.095, 0.42, "slab", "#d9443c", { glow: "#ff5a4a" }); b.text("of", 0.92, 0.565, 0.075, 0.1, "script", "#e8a08a", {});
  b.text("STEEL GUITARS", 0.68, 0.643, 0.052, 0.5, "tall", "#e23a30", { glow: "#ff3a2e" }); b.text("& FRIED BOLOGNA", 0.68, 0.7, 0.052, 0.54, "tall", "#e23a30", { glow: "#ff3a2e" });
  b.text("Honky Tonk Heaven", 0.68, 0.768, 0.06, 0.6, "west", "#dd8a2f", { glow: "#ff9a35" });
  b.text("Honky Tonk", 0.7, 0.848, 0.075, 0.54, "west", "#f1f0f6", { glow: "#cfd8ff" }); b.text("GRILL", 0.7, 0.928, 0.07, 0.34, "west", "#f1f0f6", { glow: "#cfd8ff" });
  // the burger
  b.line([[0.29, 0.875], [0.295, 0.835], [0.355, 0.815], [0.415, 0.835], [0.42, 0.875]], true, true); b.fill("#d98a35", 0.8); b.line([[0.285, 0.885], [0.425, 0.885]], false); b.tube("#7fc24a", 0.016); b.line([[0.29, 0.905], [0.42, 0.905]], false); b.tube("#ffa53a", 0.02);
  // the guitar, leaning out over the street
  const body: P[] = [[0.135, 0.44], [0.24, 0.41], [0.32, 0.45], [0.34, 0.53], [0.41, 0.6], [0.44, 0.7], [0.36, 0.77], [0.22, 0.775], [0.12, 0.72], [0.1, 0.62], [0.13, 0.54], [0.1, 0.48]];
  b.line(body, true, true); b.fill("#d69a36", 0.62);
  b.line([[0.13, 0.66], [0.25, 0.625], [0.42, 0.62], [0.425, 0.7], [0.35, 0.765], [0.22, 0.77], [0.13, 0.72]], true, true); b.fill("#c72b1e", 0.85);
  b.line(body, true, true); b.tube("#ffc23a", 0.017);
  b.line([[0.045, 0.085], [0.085, 0.075], [0.285, 0.6], [0.245, 0.61]], true); b.fill("#6b4a22", 0.5); b.line([[0.035, 0.07], [0.1, 0.065], [0.115, 0.13], [0.06, 0.145]], true); b.fill("#b57a2c", 0.7); b.tube("#ffc23a", 0.012);
  for (const d of [-0.012, 0, 0.012]) { b.line([[0.075 + d, 0.1], [0.27 + d, 0.62]], false); b.tube("#fff0c0", 0.007); }
  b.line([[0.2, 0.5], [0.225, 0.485], [0.255, 0.5], [0.245, 0.53], [0.215, 0.535]], true, true); b.fill("#2b1a10", 1);
  b.text("Twang", 0.285, 0.705, 0.055, 0.2, "script", "#ffe1c4", { glow: "#ffd9b0", slant: b.flip ? 0.18 : -0.18 });
}

/** The red boot over the sign, toe to the street, with an inlay of stitching. */
function robertsBoot(b: Brush): void {
  const boot: P[] = [[0.44, 0.02], [0.72, 0.06], [0.985, 0.015], [0.975, 0.4], [0.95, 0.7], [0.965, 0.985], [0.76, 0.985], [0.74, 0.9], [0.5, 0.96], [0.12, 0.965], [0.02, 0.9], [0.05, 0.8], [0.25, 0.73], [0.42, 0.62], [0.47, 0.42]];
  b.line(boot, true); b.fill("#a3191a", 0.42);
  b.line([[0.5, 0.1], [0.72, 0.13], [0.92, 0.095], [0.915, 0.42], [0.89, 0.6], [0.55, 0.58], [0.535, 0.4]], true); b.fill("#d5a572", 0.5);
  for (const k of [0, 1, 2]) { const y = 0.17 + k * 0.13; b.line([[0.56, y + 0.05], [0.64, y], [0.72, y + 0.07], [0.8, y], [0.88, y + 0.05]], false, true); b.tube(k % 2 ? "#ff9a35" : "#c8321f", 0.012); }
  b.line([[0.56, 0.68], [0.36, 0.76], [0.16, 0.83]], false, true); b.tube("#ffb347", 0.01); b.line([[0.04, 0.92], [0.5, 0.925], [0.74, 0.86], [0.95, 0.86]], false); b.fill("#3a1410", 1); b.tube("#5a1a14", 0.02);
  b.line(boot, true); b.tube("#ff2c22", 0.02);
}

/** Layla's marquee front: a lit white letter board, the name in red script across it, bulbs all round. */
function laylaFront(b: Brush): void {
  b.line([[0, 0], [1, 0], [1, 1], [0, 1]], true); b.fill("#1d2430", 0.4); b.line([[0.025, 0.09], [0.975, 0.09], [0.975, 0.91], [0.025, 0.91]], true); b.fill(b.night ? "#d9b8ff" : "#eef3f6", 0.62);
  for (const y of [0.2, 0.34, 0.48, 0.62, 0.76]) { b.line([[0.03, y], [0.97, y]], false); b.fill("#fff"); b.g.save(); b.g.globalAlpha *= 0.55; b.g.strokeStyle = "#58a9c4"; b.g.lineWidth = Math.max(1, b.h * 0.022); b.g.stroke(); b.g.restore(); }
  b.text("Layla's", 0.44, 0.36, 0.56, 0.62, "script", "#c8371f", { glow: "#ff5a30", slant: -0.06, edge: "#5b1410" }); b.line([[0.64, 0.46], [0.78, 0.42], [0.92, 0.26]], false, true); b.tube(b.night ? "#ff5a30" : "#c8371f", 0.045);
  b.text("NASHVILLE HILLBILLY MUSIC", 0.5, 0.79, 0.17, 0.8, "tall", "#8d1d1a", { glow: "#ff6a4a" });
  b.bulbs([[0.012, 0.045], [0.988, 0.045], [0.988, 0.955], [0.012, 0.955], [0.012, 0.045]], 0.027, 0.0068);
}
/** Its slanted ends: a letter board somebody climbs up to change. */
function laylaWing(b: Brush): void {
  b.line([[0, 0], [1, 0], [1, 1], [0, 1]], true); b.fill("#1d2430", 0.4); b.line([[0.07, 0.09], [0.93, 0.09], [0.93, 0.91], [0.07, 0.91]], true); b.fill(b.night ? "#c9a4ff" : "#f1f0ea", 0.8);
  for (const y of [0.29, 0.5, 0.71]) { b.line([[0.07, y], [0.93, y]], false); b.g.save(); b.g.globalAlpha *= 0.4; b.g.strokeStyle = "#6a6f78"; b.g.lineWidth = Math.max(1, b.h * 0.012); b.g.stroke(); b.g.restore(); }
  ["NO COVER", "TIP JAR IS", "NOT DECOR", "21 & UP"].forEach((t, i) => b.text(t, 0.5, 0.2 + i * 0.205, 0.17, 0.8, "tall", "#17181c", {}));
  b.bulbs([[0.03, 0.045], [0.97, 0.045], [0.97, 0.955], [0.03, 0.955], [0.03, 0.045]], 0.078, 0.02);
}
/** The small board that swings under the marquee. */
function laylaBlade(b: Brush): void {
  b.line([[0, 0], [1, 0], [1, 1], [0, 1]], true); b.fill("#0d2f38", 0.5); b.line([[0.09, 0.1], [0.91, 0.1], [0.91, 0.9], [0.09, 0.9]], true); b.fill(b.night ? "#8fe6ff" : "#e9f3f3", 0.55);
  b.line([[0.09, 0.36], [0.91, 0.36], [0.91, 0.5], [0.09, 0.5]], true); b.fill("#1b95a8", 0.8); b.text("Layla's", 0.5, 0.3, 0.32, 0.74, "script", "#c8371f", { glow: "#ff5a30", edge: "#fff4e0" }); b.text("HONKY TONK", 0.5, 0.66, 0.15, 0.72, "tall", "#8d1d1a", { glow: "#ff6a4a" }); b.text("est. loudly", 0.5, 0.8, 0.1, 0.6, "tall", "#1b4a55");
  b.bulbs([[0.035, 0.045], [0.965, 0.045], [0.965, 0.955], [0.035, 0.955], [0.035, 0.045]], 0.075, 0.018);
}

/** Looking down into the garage: ramp, kerbs, strip lights running away, somebody's brake lights. */
function garageMouth(b: Brush): void {
  const vx = 0.52, vy = 0.5, at = (x: number, y: number, t: number): P => [x + (vx - x) * t, y + (vy - y) * t], quad = (pts: readonly P[], c: string, lit = 0.6): void => { b.line(pts, true); b.fill(c, lit); };
  quad([[0, 0], [1, 0], [1, 1], [0, 1]], "#1a1b1e", 0.6);
  for (let k = 7; k >= 0; k--) { const t0 = 1 - 0.82 ** k, t1 = 1 - 0.82 ** (k + 1), d = 1 - k * 0.085, g = (v: number): string => `rgb(${Math.round(v * d)},${Math.round(v * d)},${Math.round((v + 3) * d)})`;
    quad([at(0, 1, t0), at(1, 1, t0), at(1, 1, t1), at(0, 1, t1)], g(k % 2 ? 104 : 112)); quad([at(0, 0, t0), at(1, 0, t0), at(1, 0, t1), at(0, 0, t1)], g(74)); quad([at(0, 0, t0), at(0, 1, t0), at(0, 1, t1), at(0, 0, t1)], g(128)); quad([at(1, 0, t0), at(1, 1, t0), at(1, 1, t1), at(1, 0, t1)], g(116));
    quad([at(0, 0.82, t0), at(0, 1, t0), at(0, 1, t1), at(0, 0.82, t1)], k % 2 ? "#e9b81c" : "#1b1b1d"); quad([at(1, 0.82, t0), at(1, 1, t0), at(1, 1, t1), at(1, 0.82, t1)], k % 2 ? "#1b1b1d" : "#e9b81c"); }
  for (const x of [0.3, 0.72]) for (let k = 0; k < 6; k++) { const t0 = 1 - 0.8 ** (k + 0.15), t1 = 1 - 0.8 ** (k + 0.75); b.line([at(x, 0.02, t0), at(x, 0.02, t1)], false); b.tube("#eaf6ff", 0.02 * 0.8 ** k + 0.003); }
  quad([at(0.485, 1, 0.08), at(0.515, 1, 0.08), at(0.515, 1, 0.82), at(0.485, 1, 0.82)], "#e6dfc8", 0.7);
  quad([[0.6, 0.55], [0.7, 0.55], [0.71, 0.66], [0.59, 0.66]], "#35506e"); quad([[0.61, 0.5], [0.69, 0.5], [0.7, 0.55], [0.6, 0.55]], "#1d2a35"); for (const x of [0.605, 0.695]) { b.line([[x - 0.008, 0.595], [x + 0.008, 0.595]], false); b.tube("#ff3626", 0.018); }
  b.text("SLOW", 0.3, 0.9, 0.1, 0.22, "sans", "#efe8d2"); b.text("SLOWER", 0.36, 0.76, 0.055, 0.14, "sans", "#efe8d2");
}

const PIECES: Readonly<Record<SignPiece, (b: Brush) => void>> = { roberts, robertsBoot, laylaFront, laylaWing, laylaBlade, garageMouth };
export function paintPiece(g: G, art: SignPiece, w: number, h: number, night: boolean, flip: boolean): void { g.save(); PIECES[art](new Brush(g, w, h, night, flip)); g.restore(); }
