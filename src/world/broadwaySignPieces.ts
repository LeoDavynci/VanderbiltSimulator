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

// Boot Barn, 318 Broadway. The curled upper stroke floats clear of the lower bowl.
function barnMonogram(b: Brush): void {
  const { g, w, h } = b;
  const face = new Path2D(
    "M6 128 Q25 123 22 96 Q21 80 10 77 Q22 73 22 56 L22 34 Q22 21 10 16 L14 8 L110 8 " +
    "C149 8 152 48 113 66 C84 79 72 91 88 103 C62 103 66 79 82 64 L78 54 " +
    "C109 78 135 2 64 18 Q53 21 53 33 L53 93 Q53 117 15 131 Q36 144 72 130 L72 138 " +
    "L94 138 Q105 138 105 121 L105 78 C152 73 164 151 103 151 L7 151 Z",
  );
  if (b.flip) g.translate(w, 0);
  g.scale((b.flip ? -w : w) / 150, h / 160);
  g.strokeStyle = "#701029"; g.lineWidth = 7; g.stroke(face);
  g.fillStyle = b.night ? "#ff4762" : "#ffadbe"; g.fill(face);
  if (b.night) { g.shadowColor = "#ff1649"; g.shadowBlur = w * 0.07; }
  g.strokeStyle = "#eb2047"; g.lineWidth = 4; g.stroke(face);
  g.strokeStyle = b.night ? "#fff3ed" : "#ffd6df"; g.lineWidth = 1.5; g.stroke(face);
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

/** Layla's turquoise marquee with two music notes and a red cursive neon tube. */
function laylaFront(b: Brush): void {
  const { g, w, h } = b;
  b.line([[0,0],[1,0],[1,1],[0,1]], true); b.fill("#252a31", 0.36);
  b.line([[0.014,0.084],[0.986,0.084],[0.986,0.916],[0.014,0.916]], true); b.fill("#219ec3", 0.075);
  g.beginPath(); g.roundRect(w*0.045,h*0.15,w*0.91,h*0.7,h*0.07);
  b.tube(b.night ? "#df6930" : "#def2f2", 0.036);
  for (const [x,y] of [[0.102,0.293],[0.889,0.302]] as const) {
    b.line([[x,y+0.143],[x-0.012,y],[x+0.028,y+0.023],[x+0.04,y+0.166]], false);
    b.tube(b.night ? "#f75b31" : "#172129", 0.023);
    for (const dx of [0,0.04]) {
      g.beginPath(); g.ellipse(w*(x+dx-0.008),h*(y+0.15+dx/2),0.016*w,0.041*h,-0.42,0,Math.PI*2);
      b.fill("#19242a"); b.tube(b.night ? "#ff7834" : "#f4ecce", 0.01);
    }
  }
  // Shape the large loop of the L, its long tail and the descending y independently of font availability.
  g.save(); g.scale(w/1000,h/300);
  const script = new Path2D("M228 120 C143 84 254 46 296 71 C358 113 197 224 130 196 C74 167 174 130 254 174 Q345 224 414 172 M186 176 C203 139 294 17 342 62 C381 107 309 130 234 124 M436 122 C424 86 334 152 364 170 Q382 182 438 117 Q390 195 457 145 M487 113 C404 220 516 154 543 110 C519 146 478 263 426 227 C408 202 538 159 561 134 M537 159 C610 120 667 39 626 57 C583 75 508 224 610 149 M684 119 C644 89 577 173 620 170 Q641 169 687 114 Q638 197 721 131 M734 89 L712 119 M730 132 L783 95 C758 132 826 172 759 171 C708 170 729 129 765 152 Q833 192 875 162");
  if (!b.night) {
    g.save(); g.translate(4,11); g.strokeStyle="#183746"; g.lineWidth=21; g.stroke(script); g.restore();
  } else { g.shadowColor="#ff301c"; g.shadowBlur=h*0.12; }
  g.strokeStyle=b.night ? "#ff341c" : "#9f2633"; g.lineWidth=20; g.stroke(script);
  g.strokeStyle=b.night ? "#ffcf80" : "#ffd4ce"; g.lineWidth=7; g.stroke(script); g.restore();
  b.text("HONKY ★ TONK",0.73,0.735,0.148,0.375,"slab","#ffefce",{glow:"#ec4931",edge:"#173542"});
  b.bulbs([[0.015,0.045],[0.985,0.045],[0.985,0.955],[0.015,0.955],[0.015,0.045]],0.036,0.007);
}

/** Changeable letter boards on both ends. */
function laylaWing(b: Brush): void {
  b.line([[0,0],[1,0],[1,1],[0,1]],true); b.fill("#44454a",0.24);
  b.line([[0.093,0.115],[0.907,0.115],[0.907,0.885],[0.093,0.885]],true); b.fill("#f9f5ed",0.78);
  for (const y of [0.205,0.4,0.595,0.79]) {
    b.line([[0.097,y],[0.903,y]],false);
    b.g.strokeStyle="#aaa699"; b.g.lineWidth=Math.max(1,b.h*0.014); b.g.stroke();
  }
  ["WELCOME TO","NASHVILLE &","LAYLA’S"].forEach((t,i) => b.text(t,0.5,0.302+i*0.195,0.186,0.74,"tall","#17181c"));
  for (const x of [0.22,0.78]) b.text("★",x,0.695,0.108,0.09,"sans","#d03837");
  b.bulbs([[0.04,0.052],[0.96,0.052],[0.96,0.948],[0.04,0.948],[0.04,0.052]],0.083,0.016);
}

/** Small teal board hanging from the underside of the marquee. */
function laylaBlade(b: Brush): void {
  b.line([[0,0],[1,0],[1,1],[0,1]],true); b.fill("#146980",0.55);
  b.line([[0.02,0.04],[0.98,0.04],[0.98,0.96],[0.02,0.96]],true); b.tube("#b4babb",0.033);
  b.text("Layla’s",0.5,0.4,0.54,0.89,"script","#fff5e6",{glow:"#ffecc2",slant:-0.08});
  b.text("HONKY TONK",0.64,0.8,0.175,0.59,"tall","#fff5e6",{glow:"#ffefcf"});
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

/** A guitar in its own small frame: x and y of the middle of its body, `s` the height of the whole, `lean` how far the neck tips over. */
function guitar(b: Brush, x: number, y: number, s: number, lean: number, wood: string, neck: string, glow: string): void {
  const k = b.h / b.w, at = (p: number, q: number): P => [x + (p + (0.0 - q) * lean) * s * k, y + q * s];
  const body: P[] = [at(-0.11, -0.17), at(0, -0.15), at(0.11, -0.17), at(0.155, -0.08), at(0.115, 0.0), at(0.19, 0.1), at(0.15, 0.24), at(0, 0.27), at(-0.15, 0.24), at(-0.19, 0.1), at(-0.115, 0.0), at(-0.155, -0.08)];
  b.line(body, true, true); b.fill(wood, 0.6); b.tube(glow, 0.012); b.line([at(-0.026, -0.68), at(0.026, -0.68), at(0.026, 0.02), at(-0.026, 0.02)], true); b.fill(neck, 0.7); b.line([at(-0.055, -0.82), at(0.055, -0.82), at(0.045, -0.67), at(-0.045, -0.67)], true); b.fill(wood, 0.7); b.tube(glow, 0.008);
  b.line([at(-0.05, 0.02), at(0, -0.03), at(0.05, 0.02), at(0, 0.07)], true, true); b.fill("#1a100a", 1); b.line([at(-0.07, 0.15), at(0.07, 0.15)], false); b.tube("#2a1a10", 0.014); for (const d of [-0.012, 0, 0.012]) { b.line([at(d, -0.7), at(d, 0.15)], false); b.tube("#f6ecd2", 0.004); }
}
/** A cowboy boot, toe toward x = 0, in a box of its own. */
function boot(b: Brush, x0: number, y0: number, w: number, h: number, leather: string, trim: string, glow: string): void {
  const at = (p: number, q: number): P => [x0 + p * w, y0 + q * h];
  b.line([at(0.45, 0.02), at(0.72, 0.07), at(0.99, 0.0), at(0.97, 0.45), at(0.95, 0.72), at(0.97, 0.98), at(0.76, 0.98), at(0.74, 0.9), at(0.48, 0.96), at(0.1, 0.96), at(0.01, 0.89), at(0.06, 0.78), at(0.27, 0.71), at(0.43, 0.6), at(0.48, 0.42)], true); b.fill(leather, 0.55); b.tube(glow, 0.014);
  b.line([at(0.54, 0.12), at(0.72, 0.16), at(0.92, 0.1), at(0.9, 0.52), at(0.72, 0.6), at(0.56, 0.5)], true, true); b.fill(trim, 0.6); for (const k of [0.2, 0.32, 0.44]) { b.line([at(0.6, k + 0.04), at(0.66, k), at(0.73, k + 0.05), at(0.8, k), at(0.87, k + 0.04)], false, true); b.tube(leather, 0.008); }
  b.line([at(0.02, 0.92), at(0.48, 0.925), at(0.74, 0.86), at(0.96, 0.86)], false); b.tube("#2a120c", 0.014);
}

/** The Stage: a guitar in a cowboy hat on top of a brown oval, "on Broadway" on a second one hung below. */
function stage(b: Brush): void {
  guitar(b, 0.43, 0.305, 0.4, 0.44, "#f1d492", "#8b301d", "#ffb14a");
  // The upturned brim straddles the headstock, which leans toward the end of the blade.
  b.line([[0.41, 0.02], [0.54, 0.04], [0.58, 0], [0.66, 0.022], [0.75, 0.025], [0.73, 0.086], [0.84, 0.09], [0.76, 0.14], [0.56, 0.104]], true, true);
  b.fill("#ede4d1", 0.65);
  b.line([[0.54, 0.045], [0.62, 0.078], [0.735, 0.09]], false, true);
  b.tube("#30251d", 0.018);
  const oval = (cx: number, cy: number, rx: number, ry: number): P[] => Array.from({ length: 40 }, (_, i): P => [cx + rx * Math.cos((i / 40) * Math.PI * 2), cy + ry * Math.sin((i / 40) * Math.PI * 2)]);
  b.line([[0.14, 0.76], [0.86, 0.76], [0.93, 0.84], [0.84, 0.95], [0.5, 0.985], [0.16, 0.95], [0.07, 0.84]], true, true); b.fill("#3b2a1f", 0.6); b.tube("#e2b85c", 0.012); b.text("ON BROADWAY", 0.5, 0.895, 0.075, 0.7, "tall", "#f0d596", { glow: "#ffcf70" });
  b.line(oval(0.5, 0.6, 0.485, 0.225), true); b.fill("#4a3426", 0.6); b.tube("#e2b85c", 0.018); b.line(oval(0.5, 0.6, 0.45, 0.2), true); b.fill("#1f1712", 0.7); b.tube("#8d6a35", 0.007);
  b.text("THE", 0.5, 0.465, 0.055, 0.22, "west", "#f3dfa8", { glow: "#ffd98a" }); b.text("STAGE", 0.5, 0.595, 0.19, 0.8, "west", "#f7e6b4", { glow: "#ffd26a", edge: "#7a4a1c" });
  for (const y of [0.72, 0.735]) { b.line(Array.from({ length: 15 }, (_, i): P => [0.24 + i * 0.037, y + (i % 2 ? 0.006 : -0.006)]), false); b.tube("#b9b3a4", 0.006); }
}
/** Legends Corner's cream board: tall show letters running from red to gold, the second word on a ribbon. */
function legendsSign(b: Brush): void {
  b.line([[0.02, 0.1], [0.2, 0.02], [0.8, 0.02], [0.98, 0.1], [0.97, 0.94], [0.03, 0.94]], true); b.fill("#5b1a14", 0.5); b.line([[0.05, 0.14], [0.21, 0.07], [0.79, 0.07], [0.95, 0.14], [0.94, 0.89], [0.06, 0.89]], true); b.fill("#f3e4bd", 0.6); b.tube("#ff5a3c", 0.018);
  b.text("where legends pay full price", 0.5, 0.16, 0.085, 0.62, "script", "#7a2a1a"); b.text("LEGENDS", 0.5, 0.42, 0.4, 0.86, "west", "#c8281c", { glow: "#ff5a30", edge: "#f0b63a" });
  b.line([[0.18, 0.64], [0.82, 0.64], [0.88, 0.74], [0.82, 0.84], [0.18, 0.84], [0.12, 0.74]], true); b.fill("#1b1614", 0.6); b.text("CORNER", 0.5, 0.745, 0.17, 0.5, "slab", "#fff6e0", { glow: "#ffe2a8" });
}
function legendsGifts(b: Brush): void {
  b.line([[0, 0.31], [1, 0.31], [1, 1], [0, 1]], true); b.fill("#171212", 0.42);
  b.bulbs([[0.01, 0.35], [0.99, 0.35], [0.99, 0.96], [0.01, 0.96], [0.01, 0.35]], 0.018, 0.0045);
  b.text("LEGENDS", 0.31, 0.66, 0.51, 0.54, "west", "#f55427", { glow: "#fd4a23" });
  b.text("GIFTS", 0.815, 0.66, 0.51, 0.31, "west", "#f55427", { glow: "#fd4a23" });
  guitar(b, 0.62, 0.68, 0.81, 0.39, "#e99431", "#f4d299", "#ffa632");
}

function legendsBlade(b: Brush): void {
  b.line([[0.04, 0.16], [0.8, 0.16], [0.8, 0.94], [0.04, 0.94]], true);
  b.fill("#a51e12", 0.65); b.tube("#ff782d", 0.026);
  b.bulbs([[0.06, 0.18], [0.06, 0.9], [0.78, 0.9]], 0.045, 0.011);
  for (const y of [0.18, 0.2, 0.89, 0.92]) {
    b.line([[0.05, y], [0.8, y]], false); b.tube("#ffc64e", 0.015);
  }
  for (const [i, letter] of [..."LEGENDS"].entries()) {
    b.text(letter, 0.21, 0.245 + i * 0.08, 0.093, 0.24, "west", "#fff1c4", { edge: "#161417", glow: "#ffd039" });
  }
  b.text("CORNER", 0.42, 0.815, 0.082, 0.7, "west", "#fff09a", { glow: "#ffb620" });
  guitar(b, 0.63, 0.56, 0.67, 0.22, "#fff3d2", "#211d24", "#ffe8ac");
}

/** A stylized group portrait with original, anonymous figures on two levels. */
function legendsMural(b: Brush): void {
  const panel = (x: number, y: number, w: number, h: number, color: string): void => {
    b.line([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true); b.fill(color, 0.28);
  };
  panel(0, 0, 1, 1, "#193e38");
  panel(0, 0.77, 1, 0.23, "#80512e");
  b.text("LEGENDS CORNER", 0.5, 0.108, 0.16, 0.58, "slab", "#fff4db");
  const coats = ["#251f21", "#ab4434", "#25435a", "#d8c198", "#4d2d28", "#191c23", "#614656"];
  for (let i = 0; i < 14; i++) {
    const seated = i >= 7, x = 0.067 + (i % 7) * 0.14 + (seated ? 0.025 : 0);
    const y = (seated ? 0.45 : 0.26) + Math.sin(i * 2) * 0.036;
    const coat = coats[(i * 3 + Number(seated)) % coats.length]!;
    const skin = ["#e9b182", "#bb7751", "#995134", "#f0c096"][i % 4]!;
    if (seated) {
      panel(x - 0.051, y + 0.11, 0.102, 0.24, "#bc8547");
      for (const side of [-1, 1]) {
        panel(x + side * 0.041, y + 0.34, 0.008, 0.16, "#392519");
        panel(x + side * 0.017 - 0.012, y + 0.28, 0.024, 0.19, "#202328");
      }
    }
    b.line([[x - 0.063, y + 0.32], [x - 0.047, y + 0.09], [x, y + 0.052], [x + 0.048, y + 0.1], [x + 0.06, y + 0.32]], true);
    b.fill(coat, 0.34);
    b.line([[x - 0.02, y + 0.07], [x, y + 0.23], [x + 0.018, y + 0.07]], true); b.fill("#eee3cf");
    panel(x - 0.022, y - 0.05, 0.044, 0.115, "#392520");
    b.line([[x - 0.018, y - 0.028], [x + 0.019, y - 0.035], [x + 0.015, y + 0.06], [x, y + 0.093], [x - 0.016, y + 0.06]], true, true);
    b.fill(skin, 0.36);
    if (i % 3 !== 1) {
      const felt = i % 2 ? "#141619" : "#f6dfad";
      panel(x - 0.021, y - 0.078, 0.042, 0.06, felt);
      panel(x - 0.043, y - 0.025, 0.086, 0.017, felt);
    }
    if (seated && i % 3 === 2) guitar(b, x, y + 0.29, 0.31, 0.77, "#b66d2a", "#22160b", "#d09753");
  }
}
/** Nudie's: a black blade in a loop of yellow rope, letters one over another. */
function nudiesCrest(b: Brush): void {
  const bronze = "#443d39";
  b.g.beginPath(); b.g.ellipse(b.w/2,b.h/2,b.w*0.23,b.h*0.43,0,0,Math.PI*2);
  b.g.strokeStyle = bronze; b.g.lineWidth = b.h*0.13; b.g.stroke();
  for (const x of [0.1,0.9]) b.text("H",x,0.5,0.98,0.29,"tall",bronze);
}

function nudiesBlade(b: Brush): void {
  const rope: P[] = [[0.1, 0.05], [0.5, 0.015], [0.9, 0.05], [0.94, 0.4], [0.9, 0.8], [0.72, 0.9], [0.5, 0.92], [0.28, 0.9], [0.1, 0.8], [0.06, 0.4]];
  b.line([[0.02, 0.02], [0.98, 0.02], [0.98, 0.84], [0.8, 0.9], [0.98, 0.92], [0.98, 0.995], [0.02, 0.995], [0.02, 0.92], [0.2, 0.9], [0.02, 0.84]], true); b.fill("#15161a", 0.6); b.line(rope, true, true); b.tube("#f2c230", 0.03); b.line(rope, true, true); b.tube("#8a6414", 0.008);
  ["N", "U", "D", "I", "E", "S"].forEach((c, i) => b.text(c, 0.5, 0.115 + i * 0.128, 0.14, 0.6, "slab", "#f3f0e6", { glow: "#ffffff" })); b.text("HONKY TONK", 0.5, 0.957, 0.055, 0.86, "tall", "#f2c230", { glow: "#ffd24a" });
}
/** Betty Boots. The cowgirl straddles a white electric guitar above the pointed toe. */
function bettyBoots(b: Brush): void {
  const { g, w, h, night } = b;
  const blue = "#2564b2", ice = "#96dcff", gold = "#ffbf36", red = "#ff2145", white = "#e8fcff", black = "#13141c";
  // Draw in a 340 by 650 box. The tubing follows the edges of the individual painted cutouts.
  const part = (d: string, paint: string | null, light?: string, width = 3): void => {
    const path = new Path2D(d);
    g.save();
    if (paint) {
      g.fillStyle = paint; g.fill(path);
      if (night) { g.fillStyle = "rgba(0,0,0,0.77)"; g.fill(path); }
    }
    if (light) {
      g.lineWidth = width + 3; g.strokeStyle = "rgba(15,10,20,0.65)"; g.stroke(path);
      if (night) { g.shadowBlur = w * 0.032; g.shadowColor = light; }
      g.strokeStyle = light; g.lineWidth = width; g.stroke(path);
      if (night) { g.strokeStyle = "#fff8ea"; g.lineWidth = width * 0.38; g.stroke(path); }
    }
    g.restore();
  };
  g.save();
  if (b.flip) g.translate(w, 0);
  g.scale((b.flip ? -w : w) / 340, h / 650);
  part("M31 441 H328 V641 Q106 641 58 612 Q31 597 31 560 Z", black, gold, 2);
  // Scalloped cuff, rose, paired leaf inlays and the long gold seam.
  part("M142 63 Q232 -53 323 61 L318 320 Q300 380 187 351 L144 247 Z", "#f4e7c5", gold);
  part("M142 63 Q232 -53 323 61 L321 115 L301 91 Q273 95 286 74 Q286 51 267 63 Q241 51 251 83 L219 83 Q228 54 207 61 Q181 48 180 80 L144 92 Z", blue, ice);
  part("M150 76 L162 54 L174 56 L186 43 L217 38 M246 38 L275 43 L285 54 L296 53 L316 79", null, red);
  part("M285 134 C285 115 314 119 307 143 C331 154 305 178 292 162 C281 185 259 167 270 151 C248 139 270 116 285 134 Z", "#c7193e", red);
  part("M285 134 L289 148 L307 143 M270 151 L289 148 L292 162", null, "#ff6585", 2);
  for (const side of [-1, 1]) {
    g.save(); g.translate(233, 0); g.scale(side, 1);
    part("M14 213 Q53 198 43 177 L77 202 L66 205 Q86 225 48 259 L56 224 L39 214 Z", blue, ice, 2);
    part("M25 293 Q8 250 42 226 Q18 266 25 293 M38 275 Q36 255 53 249 Q56 268 38 275 M19 242 Q6 233 13 220 Q25 227 19 242", black, white, 2);
    g.restore();
  }
  // Vamp, blue toe cap, heel and contrasting sole.
  part("M190 293 Q174 372 318 320 Q356 410 316 449 L117 474 L9 450 Q14 424 49 424 Q128 418 159 298 Z", "#c08c46", gold);
  part("M232 9 Q237 192 243 453", null, gold);
  part("M10 449 Q13 417 45 424 L74 419 L71 429 L111 421 Q83 447 132 440 L154 426 L168 436 L183 430 L216 458 L125 481 Z M276 441 Q315 423 292 388 L305 395 L308 358 Q349 417 276 441", blue, ice);
  part("M53 436 l12 -5 l12 6 l-12 4 Z M90 442 l24 9 M153 443 l22 7 M185 441 l14 7 M311 379 l5 20 M309 411 l-7 12", null, red);
  part("M8 447 Q92 482 145 470 Q199 439 233 450 Q291 457 330 430 L315 480 Q293 492 234 489 L235 466 Q210 463 157 493 Q83 497 6 458 Z", black, white);
  // Far leg and red boot behind the guitar.
  const skin = "#ffca94", peach = "#ffdb98";
  part("M145 271 Q46 247 33 350 L66 357 L90 310 L162 307 Z", skin, peach);
  part("M31 348 L67 342 L37 397 L37 408 L29 407 Q2 438 4 419 L19 391 Z", "#b9284b", red);
  part("M65 296 C33 262 90 245 120 271 Q145 295 124 316 C114 346 182 356 163 391 C135 449 43 426 57 370 Q80 322 65 296 Z", "#e1e7e3", white);
  part("M33 85 L54 79 L62 117 L59 126 L111 306 L88 313 L47 128 L39 123 Z", "#262935", ice);
  part("M82 312 L117 302 L120 314 L85 324 Z M98 345 L128 337 L131 346 L101 354 Z", "#737989", white, 2);
  for (let i = 0; i < 11; i++) {
    const x = 51 + 3.9 * i, y = 147 + 14 * i;
    part(`M${x} ${y} l14 -4`, null, "#a3b3b7", 1);
  }
  // Bent near knee, skirt, pink blouse and hand draped over the headstock.
  part("M132 283 Q100 329 135 357 L165 381 L177 348 L158 337 L175 305 Z", skin, peach);
  part("M155 358 L173 341 Q190 359 205 387 L217 393 L215 400 Q238 444 218 433 L197 404 Z", "#c21e46", red);
  part("M123 224 L165 226 C168 259 211 261 167 323 L147 341 L153 300 L136 303 L112 275 Q130 251 123 224 Z", "#6294d3", "#4194ff");
  part("M156 164 Q111 155 62 140 Q51 139 39 163 L52 157 L54 167 L63 150 Q99 171 132 180 Z", skin, peach);
  part("M176 150 Q159 161 132 167 Q96 190 116 206 L125 225 L166 229 Q173 208 192 183 L198 158 Z", "#ed8db6", "#ff70a0");
  part("M170 141 L198 155 L176 176 L166 160 Z", "#449c6b", "#85ee90", 2);
  part("M132 121 Q141 149 157 158 L168 153 L177 163 L185 122 L164 105 Z", skin, peach);
  part("M124 121 Q132 87 170 101 Q197 67 200 123 L199 164 L184 156 L179 120 L165 126 L149 111 L133 128 Z", "#e6af46", gold);
  part("M142 131 l7 -2 M153 145 l6 -2", null, "#542c28", 2);
  g.restore();

  // Follow the panel's curve with upright letters on both faces.
  for (const [row, word] of ["BETTY", "BOOTS"].entries()) {
    for (const [i, letter] of [...word].entries()) {
      const x = 0.19 + i * 0.17, rise = (1 - x) ** 2;
      b.text(letter, b.flip ? 1 - x : x, 0.816 + row * 0.104 - 0.048 * rise, 0.122, 0.154, "slab", "#dc242c",
        { edge: "#ffe1bf", glow: "#ff2826", slant: (b.flip ? -1 : 1) * rise * 0.24 });
    }
  }
}
/** Nashville Gifts has a white cabinet and a wider foot with two red rules. */
function nashvilleGiftsBlade(b: Brush): void {
  const red = "#b70f36", glow = "#ff2947";
  b.line([[0.11, 0.005], [0.89, 0.005], [0.89, 0.88], [0.995, 0.88],
    [0.995, 0.995], [0.005, 0.995], [0.005, 0.88], [0.11, 0.88]], true);
  b.fill("#f5f2ed", 0.22);
  [..."NASHVILLE"].forEach((c, i) => b.text(c, 0.5, 0.06 + i * 0.095, 0.113, 0.49, "west", red, { edge: "#90132c", glow }));
  for (const y of [0.892, 0.983]) {
    b.line([[0.035, y], [0.965, y]], false);
    b.tube(red, 0.022);
  }
  b.text("GIFTS", 0.5, 0.939, 0.088, 0.87, "slab", red, { glow });
}

/** Music City Showcase, 323 Broadway. Painted fascia under the gooseneck lamps. */
function musicCityShowcase(b: Brush): void {
  const { g, w, h } = b, gold = "#f2d28b", iron = "#39313b";
  b.line([[0, 0], [1, 0], [1, 1], [0, 1]], true); b.fill("#eee0ce", 0.25);
  // Mirrored wrought iron curls and pointed collars flanking the address.
  for (const side of [-1, 1]) {
    const curl: P[] = [[0.24, 0.16], [0.246, 0.13], [0.26, 0.14], [0.257, 0.21], [0.21, 0.25],
      [0.16, 0.21], [0.094, 0.08], [0.062, 0.13], [0.063, 0.23], [0.084, 0.276],
      [0.108, 0.24], [0.107, 0.17], [0.087, 0.15], [0.077, 0.2], [0.09, 0.218], [0.09, 0.198]];
    b.line(curl.map(([x, y]): P => [0.5 + side * x, y]), false, true);
    g.strokeStyle = b.night ? "#100e10" : iron; g.lineWidth = h * 0.024; g.stroke();
    for (const [x, y] of [[0.5 + side * 0.15, 0.19], [0.5 + side * 0.206, 0.235]] as const) {
      b.line([[x, y - 0.044], [x + 0.012, y], [x, y + 0.044], [x - 0.012, y]], true); b.fill(iron, 0.92);
    }
  }
  g.beginPath(); g.ellipse(w / 2, h * 0.18, w * 0.054, h * 0.094, 0, 0, Math.PI * 2); b.fill("#b56e4c", 0.56);
  b.text("323", 0.5, 0.18, 0.125, 0.083, "slab", gold);

  // Scalloped corners and copper mouldings.
  b.line([[0.21, 0.345], [0.79, 0.345], [0.797, 0.412], [0.83, 0.41], [0.83, 0.705], [0.797, 0.7],
    [0.79, 0.775], [0.21, 0.775], [0.203, 0.7], [0.17, 0.705], [0.17, 0.41], [0.203, 0.412]], true);
  b.fill("#583844", 0.94);
  for (const y of [0.32, 0.8]) {
    for (const [dy, color] of [[0, "#9d5542"], [-0.018, "#dfa386"], [0.001, "#c38365"]] as const) {
      g.fillStyle = b.night ? "#40251d" : color;
      g.fillRect(0.168 * w, (y + dy) * h, 0.664 * w, 0.028 * h);
    }
  }
  for (const x of [0.184, 0.816]) {
    g.fillStyle = b.night ? "#734732" : "#dc9c75"; g.fillRect(x * w, 0.45 * h, 0.006 * w, 0.21 * h);
  }
  // The raised Roman capitals are finer than the slab lettering on the blade next door.
  g.textAlign = "center"; g.textBaseline = "middle";
  for (const [words, y, size, room] of [["MUSIC  CITY", 0.465, 0.245, 0.5], ["SHOWCASE", 0.662, 0.195, 0.37]] as const) {
    g.font = `bold ${size * h}px Georgia, serif`;
    g.fillStyle = "#291620"; g.fillText(words, w * 0.502, (y + 0.012) * h, room * w);
    g.fillStyle = b.night ? "#ac834a" : gold; g.fillText(words, w / 2, y * h, room * w);
  }
}

/** Boogie Bar: twin blue rails and a red marquee crossing the tall central panel. */
// Fourth and Broadway. The lower plaque extends beyond both sides of the upright.
function merchantsBlade(b: Brush): void {
  const cream = "#fff1cf", teal = "#267c74";
  b.line([[0.25, 0.008], [0.75, 0.008], [0.75, 0.81], [0.25, 0.81]], true);
  b.fill(teal, 0.4);
  b.line([[0.37, 0.023], [0.63, 0.023], [0.71, 0.05], [0.71, 0.76], [0.63, 0.788],
    [0.37, 0.788], [0.29, 0.76], [0.29, 0.05]], true);
  b.tube("#e8d7a8", 0.016);
  [..."MERCHANTS"].forEach((c, i) => b.text(c, 0.5, 0.079 + i * 0.082, 0.099, 0.37, "slab", "#161c20", { edge: "#a4aba1", glow: cream }));
  b.line([[0.012, 0.8], [0.988, 0.8], [0.988, 0.93], [0.86, 0.993], [0.14, 0.993], [0.012, 0.93]], true);
  b.fill("#176a65", 0.4);
  b.line([[0.05, 0.814], [0.95, 0.814], [0.95, 0.921], [0.83, 0.976], [0.17, 0.976], [0.05, 0.921]], true);
  b.tube("#e8d7a8", 0.016);
  b.text("RESTAURANT", 0.5, 0.86, 0.058, 0.84, "tall", cream, { glow: cream });
  b.text("&  GRILL", 0.5, 0.924, 0.059, 0.68, "tall", cream, { glow: cream });
}

function boogieBlade(b: Brush): void {
  const white = "#fff3d9", blue = "#244696", red = "#da2635";
  b.line([[0.12, 0.035], [0.5, 0.009], [0.88, 0.035], [0.88, 0.78], [0.75, 0.78],
    [0.75, 0.951], [0.5, 0.989], [0.25, 0.951], [0.25, 0.78], [0.12, 0.78]], true);
  b.fill("#121a3a", 0.7); b.tube(blue, 0.024);
  for (const x of [0.213, 0.787]) {
    b.line([[x - 0.076, 0.045], [x + 0.076, 0.045], [x + 0.076, 0.697], [x - 0.076, 0.697]], true);
    b.fill(blue, 0.83);
    [..."BOOGIE★BAR"].forEach((c, i) => b.text(c, x, 0.079 + i * 0.064, 0.06, 0.119, "tall", white, { glow: white }));
  }
  [..."HANK"].forEach((c, i) => b.text(c, 0.5, 0.113 + i * 0.157, 0.174, 0.351, "slab", white, { glow: white }));
  b.line([[0.015, 0.69], [0.985, 0.69], [0.985, 0.833], [0.015, 0.833]], true);
  b.fill("#9b1523", 0.82); b.tube(red, 0.026);
  for (const y of [0.7, 0.822]) b.bulbs([[0.034, y], [0.965, y]], 0.065, 0.012);
  b.text("WILLIAMS", 0.5, 0.762, 0.102, 0.905, "slab", white, { glow: red });
  b.text("JR", 0.5, 0.9, 0.127, 0.404, "slab", white, { glow: white });
}

/** Mellow Mushroom: the street edge curls down into a bulb arrow pointing back to the door. */
function mellowBlade(b: Brush): void {
  const yellow = "#ffda28", green = "#42ed81", red = "#ed182e", white = "#ffefd4";
  const curve: P[] = [[0.13, 0.16], [0.18, 0.27], [0.26, 0.42], [0.19, 0.54], [0.085, 0.67],
    [0.085, 0.76], [0.17, 0.84], [0.36, 0.89], [0.61, 0.915], [0.8, 0.915]];
  b.line([[0.13, 0.16], [0.13, 0.036], [0.2, 0.012], [0.91, 0.012], [0.955, 0.033], [0.955, 0.916], ...curve.slice().reverse()], true);
  b.fill("#073c41", 0.68); b.tube("#23a69b", 0.014);
  b.line(curve, false, true); b.tube(red, 0.146);
  b.line([[0.75, 0.849], [0.985, 0.915], [0.75, 0.983]], true); b.fill(red, 1); b.tube(red, 0.016);
  b.bulbs([...curve, [0.915, 0.915]], 0.065, 0.016);
  b.line([[0.04, 0.09], [0.96, 0.09], [0.96, 0.181], [0.04, 0.181]], true);
  b.fill("#131f27", 0.8); b.tube(red, 0.022);
  b.text("♫ LIVE ♫", 0.54, 0.055, 0.063, 0.72, "slab", green, { glow: green });
  b.text("MELLOW", 0.5, 0.137, 0.086, 0.86, "slab", yellow, { glow: yellow });
  [..."MUSHROOM"].forEach((c, i) => b.text(c, 0.546, 0.232 + i * 0.084, 0.101, 0.32, "slab", yellow, { glow: yellow }));
  [..."SPIRITS★PIZZA"].forEach((c, i) => b.text(c, 0.844, 0.221 + i * 0.049, 0.047, 0.16, "tall", c === "★" ? white : green, { glow: green }));
  for (const [x, y] of [[0.31, 0.225], [0.306, 0.608], [0.25, 0.737]] as const) b.text("☆", x, y, 0.069, 0.17, "sans", white, { glow: white });
}

/** Rippy's: a black blade with a red edge, a pig in a red moon, three words in white outline. */
function rippysBlade(b: Brush): void {
  const red = "#df2c30", white = "#fff6e9";
  b.line([[0.02, 0.01], [0.98, 0.01], [0.98, 0.99], [0.02, 0.99]], true);
  b.fill("#151416", 0.65); b.tube(red, 0.028);
  b.line([[0.03, 0.01], [0.97, 0.01], [0.97, 0.15], [0.5, 0.125], [0.03, 0.15]], true);
  b.fill(red, 0.75);
  b.text("Rippy's", 0.5, 0.074, 0.11, 0.9, "script", white, { glow: red });
  b.text("RIBS", 0.5, 0.224, 0.144, 0.86, "slab", white, { glow: white });
  // Crescent and red pig above the stacked white lettering.
  b.line([[0.43,0.302],[0.29,0.328],[0.24,0.39],[0.31,0.45],[0.47,0.47],[0.35,0.42],[0.34,0.35]], true);
  b.fill(white, 1);
  b.line([[0.4,0.36],[0.53,0.34],[0.65,0.35],[0.7,0.326],[0.73,0.36],[0.85,0.38],[0.84,0.405],[0.74,0.41],[0.7,0.44],[0.64,0.44],[0.62,0.42],[0.49,0.42],[0.46,0.44],[0.4,0.44]], true);
  b.fill(red, 0.9); b.tube("#ff4936", 0.014);
  b.text("BARBEQUE", 0.5, 0.53, 0.096, 0.91, "slab", white, { glow: white });
  b.text("HONKY", 0.5, 0.662, 0.15, 0.9, "slab", white, { glow: white });
  b.text("TONK", 0.5, 0.813, 0.15, 0.87, "slab", white, { glow: white });
  b.text("NASHVILLE", 0.5, 0.936, 0.07, 0.84, "tall", red, { glow: red });
}
/** Big Time Boots: a clock that is always five o'clock, held up by two boots. */
function bootClock(b: Brush): void {
  // Both sides have a clockwise dial and read left to right.
  const face = new Brush(b.g, b.w, b.h, b.night, false), k = b.w / b.h;
  const at = (angle: number, radius: number): P => [0.5 + radius * Math.sin(angle), 0.46 - k * radius * Math.cos(angle)];
  const ring = (r: number): P[] => Array.from({ length: 48 }, (_, i) => at(i * Math.PI / 24, r));
  const gold = { edge: "#392410", glow: "#fff188" };
  face.line(ring(0.308), true); face.fill("#ae2320", 0.88); face.tube("#ff3023", 0.022);
  face.line(ring(0.268), true); face.fill(b.night ? "#88453f" : "#faf2de", 1);
  ["XII","I","II","III","IV","V","VI","VII","VIII","IX","X","XI"].forEach((numeral, i) => {
    const angle = i * Math.PI / 6, [x, y] = at(angle, 0.217);
    face.text(numeral, x, y, 0.066, 0.102, "west", "#140f18", { slant: angle });
  });
  for (const [angle, radius, width] of [[-0.65, 0.223, 0.125], [2.87, 0.16, 0.2]] as const) {
    face.line([at(angle, -0.048), at(angle + width, 0.09), at(angle, radius), at(angle - width, 0.09)], true);
    face.fill("#141326", 1);
  }
  face.line(ring(0.023), true); face.fill("#161421", 1);
  // Inward-facing boots with a blue cuff, flowers and stitched leaves.
  for (const flip of [false, true]) {
    const side = new Brush(b.g, b.w, b.h, b.night, flip);
    side.line([[0.02,0.32],[0.09,0.25],[0.188,0.31],[0.16,0.56],[0.21,0.67],[0.34,0.729],
      [0.23,0.779],[0.112,0.737],[0.106,0.77],[0.046,0.77],[0.028,0.689],[0.052,0.59]], true, true);
    side.fill(b.night ? "#bbcdff" : "#d8a156", 0.69); side.tube("#548aff", 0.014);
    side.line([[0.025,0.33],[0.093,0.27],[0.178,0.319],[0.15,0.624],[0.057,0.617]], true, true);
    side.fill("#ffe8b4", 0.49);
    for (const x of [0.067, 0.137]) {
      side.text("✿", x, 0.413, 0.076, 0.064, "sans", "#bf232d");
      const dx = (x-0.102)*0.54;
      side.line([[x,0.55],[x-dx,0.5],[x,0.47],[x+dx,0.5],[x-dx,0.5]], false, true);
      side.tube("#233958", 0.007);
    }
    side.line([[0.032,0.345],[0.093,0.303],[0.166,0.34]], false, true); side.tube("#3563a5", 0.022);
  }
  [..."BIG TIME"].forEach((letter, i) => {
    const angle = (i - 3.5) * 0.202, [x, y] = at(angle, 0.383);
    face.text(letter, x, y, 0.102, 0.081, "sans", "#efc954", { ...gold, slant: angle });
  });
  face.line([[0.157,0.79],[0.843,0.79],[0.843,0.978],[0.157,0.978]], true); face.fill("#1d1411", 0.74);
  face.text("BOOTS", 0.5, 0.884, 0.176, 0.664, "slab", "#f3ca52", gold);
}
/** Boot Country's white ribbon dips behind a sky-blue boot above the entrance. */
function bootRibbon(b: Brush): void {
  const center = (x: number) => 0.465 - 0.086 * Math.cos((x - 0.24) * Math.PI * 2.7);
  const edge = (dy: number): P[] => Array.from({ length: 33 }, (_, i) => {
    const x = 0.025 + i * 0.95 / 32;
    return [x, center(x) + dy];
  });
  b.line([...edge(-0.235), ...edge(0.235).reverse()], true);
  b.fill("#fff5db", 0.72); b.tube("#bc9056", 0.023);
  for (const [word, left, span] of [["BOOT", 0.045, 0.31], ["COUNTRY", 0.461, 0.495]] as const) {
    const room = span / word.length;
    [...word].forEach((c, i) => {
      const x = left + (i + 0.5) * room;
      const slant = Math.atan((center(x + 0.01) - center(x - 0.01)) * b.h / (0.02 * b.w));
      b.text(c, x, center(x), 0.36, room, "west", "#bd2428", { slant, glow: "#e84934" });
    });
  }
  boot(b, 0.303, 0.035, 0.15, 0.91, "#86c7d8", "#875632", "#f4d9a4");
}

function bootOffer(b: Brush): void {
  const disc = (r: number): P[] => Array.from({ length: 48 }, (_, i) => [0.5 + r * Math.cos(i * Math.PI / 24), 0.5 + r * Math.sin(i * Math.PI / 24)]);
  b.line(disc(0.48), true); b.fill("#a83021", 0.55); b.tube("#f3dba2", 0.028);
  b.line(disc(0.415), true); b.tube("#dfa963", 0.012);
  b.line([[0.035, 0.4], [0.965, 0.4], [0.965, 0.6], [0.035, 0.6]], true); b.fill("#39231d", 0.7);
  b.text("BUY ONE PAIR", 0.5, 0.3, 0.115, 0.67, "tall", "#fff5dc");
  b.text("GET TWO PAIR", 0.5, 0.5, 0.155, 0.84, "slab", "#fff5dc", { glow: "#ffe2af" });
  b.text("FREE", 0.5, 0.71, 0.21, 0.55, "west", "#fff5dc", { glow: "#ffb47b" });
}

function bootBlue(b: Brush): void {
  boot(b, 0.055, 0.055, 0.89, 0.89, "#184898", "#80cfff", "#178bff");
}

function bootStanding(b: Brush): void {
  b.g.save();
  b.g.scale(1, 1 / 0.6);
  countryLeather(b);
  b.g.restore();
}

/** Red leather with cream scrollwork shared by the sidewalk boot and blade. */
function countryLeather(b: Brush): void {
  boot(b, 0.04, 0.01, 0.92, 0.58, "#b3281c", "#b3281c", "#ffe0ae");
  for (const side of [-1, 1]) {
    const x = (d: number) => 0.702 + side * d;
    b.line([[x(0.17), 0.055], [x(0.11), 0.16], [x(0.035), 0.06], [x(0), 0.125], [x(0.13), 0.225], [x(0.19), 0.16]], false, true);
    b.tube("#ffdfac", 0.035);
    b.line([[x(0.15), 0.255], [x(0.08), 0.19], [x(0.03), 0.275], [x(0), 0.36]], false, true);
    b.tube("#fff1cc", 0.025);
  }
  b.line([[0.11, 0.46], [0.25, 0.505], [0.35, 0.395], [0.49, 0.48], [0.56, 0.41]], false, true);
  b.tube("#ffdfa9", 0.035);
}

function bootCountry(b: Brush): void {
  countryLeather(b);
  b.line([[0.1, 0.62], [0.9, 0.62], [0.9, 0.99], [0.1, 0.99]], true);
  b.fill("#fff5dc", 0.72); b.tube("#3a271a", 0.024);
  b.text("BUY ONE PAIR", 0.5, 0.7, 0.075, 0.68, "tall", "#211914");
  b.text("GET TWO PAIR", 0.5, 0.79, 0.075, 0.68, "tall", "#211914");
  b.text("FREE", 0.5, 0.9, 0.108, 0.57, "west", "#b3281c", { glow: "#ff5a3c" });
}
/** Adcock's kept the old record shop's sign: a yellow name board, a red guitar behind a lit picture box, a letter board under it. The picture is a record. */
function recordShop(b: Brush): void {
  const navy = "#141728", amber = "#f2a41a", red = "#f43a29";
  function panel(x: number, y: number, w: number, h: number, color: string, lit: number) {
    b.line([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true);
    b.fill(color, lit);
  }
  // The sloping neck runs behind the name board and emerges above it.
  guitar(b, 0.235, 0.55, 0.644, 0.33, amber, "#922f20", "#ff501d");
  panel(0.548, 0.32, 0.416, 0.432, "#100e19", 0.65);
  panel(0.57, 0.336, 0.374, 0.397, "#5f2529", 0.69);
  // Simplified drum kit on the backlit concert poster.
  for (const x of [0.659, 0.851]) {
    panel(x - 0.005, 0.42, 0.01, 0.266, "#ecac75", 0.75);
    panel(x - 0.079, 0.413, 0.158, 0.009, amber, 0.7);
    panel(x - 0.07, 0.49, 0.14, 0.064, "#201725", 0.9);
  }
  b.line(Array.from({ length: 32 }, (_, i): P => {
    const a = i * Math.PI / 16;
    return [0.757 + 0.166 * Math.cos(a), 0.624 + 0.166 * b.w / b.h * Math.sin(a)];
  }), true);
  b.fill("#ecb18a", 0.87);
  b.text("GAVIN", 0.757, 0.604, 0.031, 0.225, "slab", navy);
  b.text("ADCOCK", 0.757, 0.641, 0.033, 0.265, "slab", navy);
  panel(0.105, 0.117, 0.874, 0.204, navy, 0.82);
  b.text("Adcock’s", 0.542, 0.195, 0.112, 0.738, "script", "#ce392d", { glow: red });
  b.text("★  HONKY TONK  ★", 0.542, 0.279, 0.038, 0.65, "tall", "#ffe3c1", { glow: "#ffb07c" });
  panel(0.217, 0.745, 0.758, 0.249, navy, 0.7);
  panel(0.238, 0.76, 0.716, 0.217, "#ffefda", 0.99);
  ["ADCOCKS", "GRAND OPENING", "DEC 30TH"].forEach((line, i) => {
    const y = 0.76 + i * 0.072;
    if (i) panel(0.238, y, 0.716, 0.004, "#af927c", 0.9);
    b.text(line, 0.596, y + 0.038, 0.051, 0.67, "slab", "#9a1920");
  });
}
/** The Twelve Thirty Club: a tall dark green blade with a rounded head and foot, cream letters one over another. */
function twelveThirty(b: Brush): void {
  const edge = (i: number): P[] => [[0.12 + i, 0.05 + i * 0.12], [0.3, 0.045 + i * 0.12], [0.36, 0.012 + i * 0.16], [0.64, 0.012 + i * 0.16], [0.7, 0.045 + i * 0.12], [0.88 - i, 0.05 + i * 0.12], [0.88 - i, 0.95 - i * 0.12], [0.7, 0.955 - i * 0.12], [0.64, 0.988 - i * 0.16], [0.36, 0.988 - i * 0.16], [0.3, 0.955 - i * 0.12], [0.12 + i, 0.95 - i * 0.12]];
  b.line(edge(0), true); b.fill("#17302b", 0.6); b.line(edge(0.06), true); b.tube("#e8dcb8", 0.016); b.text("the", 0.5, 0.052, 0.045, 0.4, "script", "#f2e7c6", { glow: "#ffe2a0" }); b.text("club", 0.5, 0.945, 0.045, 0.4, "script", "#f2e7c6", { glow: "#ffe2a0" });
  [..."TWELVE"].forEach((c, i) => b.text(c, 0.5, 0.115 + i * 0.066, 0.066, 0.5, "slab", "#f2e7c6", { glow: "#ffe2a0" })); [..."THIRTY"].forEach((c, i) => b.text(c, 0.5, 0.545 + i * 0.066, 0.066, 0.5, "slab", "#f2e7c6", { glow: "#ffe2a0" }));
}
/** Ole Red's cropped bloodhound over two lines of white lettering. */
function oleRed(b: Brush): void {
  const ink = "#130e15", scarlet = "#ff3327";
  b.line([[0.01,0.005],[0.99,0.005],[0.99,0.995],[0.01,0.995]], true);
  b.fill(ink, 0.5); b.tube("#b72223", 0.022);
  b.line([[0.11,0.745],[0.11,0.49],[0.22,0.45],[0.31,0.23],[0.5,0.11],[0.9,0.045],[0.9,0.745]], true);
  b.fill(scarlet, 0.94);
  const fold = (pts: P[]) => { b.line(pts, false, true); b.g.lineWidth = b.w * 0.025; b.g.strokeStyle = ink; b.g.stroke(); };
  fold([[0.2,0.55],[0.39,0.37],[0.24,0.55],[0.4,0.74]]);
  fold([[0.41,0.73],[0.32,0.55],[0.45,0.4],[0.65,0.39],[0.75,0.29]]);
  fold([[0.49,0.73],[0.43,0.54],[0.63,0.41],[0.75,0.44]]);
  fold([[0.81,0.19],[0.71,0.16],[0.54,0.23]]);
  fold([[0.88,0.29],[0.79,0.21],[0.65,0.24]]);
  fold([[0.86,0.53],[0.75,0.5],[0.59,0.61],[0.61,0.73]]);
  b.line([[0.41,0.33],[0.61,0.31],[0.74,0.26],[0.61,0.38]], true, true); b.fill(ink, 1);
  b.line([[0.68,0.68],[0.73,0.56],[0.9,0.55],[0.9,0.71]], true, true); b.fill(ink, 1);
  for (const [i, line] of ["OLE", "RED"].entries())
    b.text(line, 0.5, 0.812 + i * 0.093, 0.116, 0.84, "sans", "#ffffff", { glow: "#cceaff" });
}
/** The big red guitar that turns in front of the Hard Rock. */
function redGuitar(b: Brush): void { guitar(b, 0.5, 0.7, 0.92, 0, "#c8201c", "#e8dcc0", "#ff3a2e"); b.text("HARD ROCK", 0.5, 0.845, 0.05, 0.42, "slab", "#ffe9b0", { glow: "#ffd35a" }); }

/** Broadway Brewhouse & Mojo. The street end steps up, and only the feet of BREWHOUSE follow the arch. */
function brewBlade(b: Brush): void {
  const { g, w, h, night } = b;
  b.line([[0, 0], [1, 0], [1, 1], [0.16, 1], [0.16, 0.7], [0, 0.7]], true);
  b.fill("#141c22");
  // Fit each raised metal letter to its own box, with blue tubing tracing the edge.
  g.textAlign = "left"; g.textBaseline = "alphabetic";
  const letter = (ch: string, x: number, top: number, width: number, height: number, font: SignFont = "slab"): void => {
    g.save();
    g.font = FAMILY[font].replace("PX", "100");
    const m = g.measureText(ch);
    g.translate(x * w, top * h);
    g.scale(width * w / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight), height * h / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent));
    g.translate(m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
    g.fillStyle = night ? "#175bc9" : "#a7b9ce";
    g.shadowColor = night ? "#006cff" : "#000a12";
    if (night) g.shadowBlur = h * 0.035;
    else g.shadowOffsetY = h * 0.018;
    g.fillText(ch, 0, 0);
    g.shadowOffsetY = 0;
    g.strokeStyle = night ? "#48aeff" : "#357adb"; g.lineWidth = 3;
    g.strokeText(ch, 0, 0);
    g.shadowBlur = 0; g.strokeStyle = night ? "#e1fcff" : "#bce5ff"; g.lineWidth = 1.2;
    g.strokeText(ch, 0, 0);
    g.restore();
  };
  [..."BROADWAY"].forEach((ch, i) => letter(ch, 0.085 + i * 0.105, 0.04, 0.093, 0.108));
  [..."BREWHOUSE"].forEach((ch, i) => letter(ch, 0.073 + i * 0.095, 0.178, 0.087, 0.16 + 0.011 * (i - 4) ** 2));
  letter("&", 0.447, 0.435, 0.092, 0.165, "west");
  const start = b.x(0.43) / w - 0.178;
  [..."MOJO"].forEach((ch, i) => letter(ch, start + i * 0.092, 0.635, 0.08, ch === "J" ? 0.3 : 0.194, "west"));
}

/** Luke's corner blade. The raised guitar crosses a fan of music lines above the vertical name. */
function lukeBlade(face: Brush): void {
  // The lettering runs up the wall edge when viewed from Third Avenue.
  const b = new Brush(face.g, face.w, face.h, face.night, !face.flip);
  const cyan = "#37eaff", blue = "#145dca", red = "#ff322a", yellow = "#ffdf24", white = "#fffde2";
  const shape = (pts: P[], paint: string, tube: string, smooth = true): void => {
    b.line(pts, true, smooth); b.fill(paint, 0.67); b.tube(tube, 0.013);
  };
  b.line([[0.02, 0.15], [0.17, 0.04], [0.69, 0], [0.79, 0.02], [0.85, 0.4], [0.74, 0.49], [0.94, 0.78], [0.97, 0.95], [0.02, 0.95]], true, true);
  b.fill("#261929", 0.38);
  b.line([[0.015, 0.81], [0.95, 0.785], [0.995, 0.99], [0.035, 0.99]], true, true); b.fill("#a53530", 0.48);
  for (const y of [0.03, 0.065, 0.1, 0.135]) {
    b.line([[0.22, y + 0.055], [0.42, y - 0.02], [0.68, y]], false, true); b.tube(yellow, 0.022);
  }
  b.text("♫", 0.46, 0.085, 0.12, 0.28, "slab", red, { glow: red });
  // Outstretched legs with blue boots and red scalloped cuffs.
  shape([[0.31, 0.4], [0.66, 0.36], [0.76, 0.61], [0.62, 0.63], [0.5, 0.49], [0.35, 0.7], [0.23, 0.69]], "#f09962", white, false);
  shape([[0.225, 0.67], [0.39, 0.68], [0.3, 0.766], [0.14, 0.76]], blue, cyan, false);
  shape([[0.595, 0.61], [0.77, 0.59], [0.87, 0.778], [0.97, 0.807], [0.945, 0.854], [0.785, 0.86]], blue, cyan, false);
  shape([[0.58, 0.6], [0.78, 0.576], [0.81, 0.63], [0.735, 0.62], [0.68, 0.66]], "#dc2540", "#ff478d", false);
  b.text("✶", 0.759, 0.705, 0.074, 0.14, "slab", white, { glow: "#ff419b" });
  // Hat, shirt, then the raised neck of the guitar behind the strumming arm.
  shape([[0.13, 0.173], [0.27, 0.075], [0.345, 0.14], [0.24, 0.2]], "#ffae78", white);
  shape([[0.105, 0.19], [0, 0.18], [0.07, 0.08], [0.19, 0.05], [0.395, 0.034], [0.256, 0.104], [0.17, 0.123]], "#1239a4", cyan);
  shape([[0.11, 0.2], [0.28, 0.135], [0.44, 0.21], [0.67, 0.18], [0.7, 0.24], [0.48, 0.3], [0.5, 0.398], [0.25, 0.452], [0.34, 0.32]], "#0b54b8", cyan);
  shape([[0.56, 0.35], [0.65, 0.014], [0.726, 0.013], [0.63, 0.38]], "#582b29", cyan, false);
  shape([[0.42, 0.302], [0.59, 0.34], [0.77, 0.259], [0.69, 0.342], [0.8, 0.428], [0.63, 0.5], [0.31, 0.487], [0.31, 0.414], [0.46, 0.366]], "#8d3199", white);
  b.line([[0.684, 0.045], [0.55, 0.421]], false); b.tube(yellow);
  shape([[0.23, 0.174], [0.35, 0.143], [0.637, 0.312], [0.525, 0.34]], blue, cyan);
  b.line([[0.554, 0.31], [0.623, 0.361]], false); b.tube("#ffb04a", 0.047);
  for (const [i, letter] of [..."LUKES"].entries())
    b.text(letter, 0.125, 0.299 + i * 0.095, 0.111, 0.21, "slab", red, { glow: "#ff4316", edge: white });
  b.text("’", 0.247, 0.61, 0.081, 0.061, "slab", red, { glow: red });
  b.text("32", 0.291, 0.779, 0.179, 0.505, "slab", yellow, { glow: yellow, edge: "#1e3761" });
  b.text("BRIDGE", 0.34, 0.878, 0.072, 0.602, "west", white, { glow: cyan });
  b.text("FOOD + DRINKS", 0.5, 0.944, 0.066, 0.88, "tall", white, { glow: cyan });
}

/** Third and Broadway. The arrow and guitar change sides with the observer, the words stay legible. */
function kidBlade(b: Brush): void {
  const black = "#18141b", gold = "#ffca32", cream = "#fff4d7", red = "#e52828";
  const panel = (pts: P[], color: string, light: number, smooth = false): void => {
    b.line(pts, true, smooth); b.fill(color, light);
  };
  // Horned hat and two tiers of gold lettering.
  panel([[0.13, 0], [0.31, 0.039], [0.72, 0.039], [0.9, 0], [0.83, 0.064], [0.19, 0.064]], red, 0.8);
  panel([[0.02, 0.075], [0.25, 0.061], [0.31, 0.008], [0.65, 0.008], [0.76, 0.06], [0.98, 0.08], [0.96, 0.164], [0.02, 0.164]], black, 0.4);
  b.line([[0.28, 0.036], [0.52, 0.023], [0.73, 0.04]], false); b.tube(cream);
  b.text("KID", 0.5, 0.071, 0.066, 0.65, "west", gold, { glow: gold });
  b.text("ROCK'S", 0.5, 0.13, 0.067, 0.92, "west", gold, { glow: gold });
  panel([[0.04, 0.15], [0.69, 0.15], [0.96, 0.29], [0.8, 0.61], [0.31, 0.68], [0.035, 0.68]], black, 0.35);
  b.line([[0.59, 0.18], [1.07, 0.32], [0.76, 0.51]], false, true); b.tube(gold, 0.054);
  panel([[0.63, 0.445], [0.74, 0.535], [0.99, 0.47]], gold, 1);
  panel([[0.5, 0.17], [0.62, 0.17], [0.61, 0.56], [0.5, 0.56]], "#355db3", 0.95);
  b.bulbs([[0.55, 0.18], [0.55, 0.55]], 0.056, 0.016);
  panel([[0.28, 0.53], [0.48, 0.47], [0.56, 0.54], [0.65, 0.48], [0.97, 0.55], [0.78, 0.78], [0.38, 0.79]], red, 0.86, true);
  b.tube("#ff6751", 0.018);
  b.line([[0.32, 0.58], [0.45, 0.63], [0.56, 0.602], [0.68, 0.63], [0.89, 0.585]], false, true); b.tube(cream);
  for (const [i, letter] of [..."HONKY TONK"].entries())
    b.text(letter, 0.16, 0.188 + i * 0.051, 0.056, 0.195, "slab", cream, { glow: "#aedefa" });
  panel([[0.29, 0.252], [0.99, 0.308], [0.89, 0.34], [0.97, 0.39], [0.28, 0.335]], cream, 0.9);
  b.text("BIG", 0.59, 0.318, 0.078, 0.51, "slab", black, { slant: b.flip ? -0.26 : 0.26 });
  // Record grooves and a backlit steakhouse ribbon.
  for (const r of [0.44, 0.39, 0.34, 0.29]) {
    b.g.beginPath(); b.g.arc(b.x(0.52), 0.813 * b.h, r * b.w, 0, Math.PI * 2);
    b.fill("#37191e", 0.7); b.tube("#d65532", 0.011);
  }
  b.text("Rock", 0.45, 0.766, 0.09, 0.63, "script", cream, { glow: cream });
  b.text("& Roll", 0.56, 0.85, 0.085, 0.62, "script", cream, { glow: cream });
  panel([[0.02, 0.895], [0.99, 0.895], [0.93, 0.94], [0.99, 0.99], [0.02, 0.99], [0.08, 0.94]], gold, 1);
  b.text("STEAKHOUSE", 0.5, 0.943, 0.069, 0.86, "tall", black);
}

function centralBlade(b: Brush): void {
  b.line([[0.02, 0.27], [0.98, 0.04], [0.98, 0.55], [0.02, 0.78]], true);
  b.fill("#111328", 0.75);
  b.tube("#e44935", 0.023);
  for (const [i, word] of ["HONKY", "TONK"].entries()) {
    b.text(word, 0.5, 0.295 + i * 0.235, 0.2, 0.92, "slab", "#def4ff", { slant: b.flip ? 0.29 : -0.29, glow: "#519cff" });
  }
  b.line([[0.04, 0.81], [0.96, 0.81], [0.96, 0.99], [0.04, 0.99]], true);
  b.fill("#171419", 0.6);
  b.text("CENTRAL", 0.5, 0.9, 0.135, 0.9, "west", "#fff3d8", { glow: "#ffdaa1" });
}

function whiskeyBlade(b: Brush): void {
  const white = "#fff5df", gold = "#ffc135", black = "#171418";
  b.line([[0.19,0.1],[0.81,0.1],[0.81,0.94],[0.19,0.94]],true); b.fill(black);
  for (const x of [0.23,0.77]) b.bulbs([[x,0.14],[x,0.81]],0.115,0.016);
  b.line([[0,0.01],[1,0.01],[1,0.125],[0,0.125]],true); b.fill(black);
  b.line([[0.04,0.12],[0.96,0.12]],false); b.tube(gold,0.04);
  b.text("DIERKS BENTLEY’S",0.5,0.063,0.066,0.94,"tall",white,{ glow:white });
  [..."WHISKEY"].forEach((c,i) => b.text(c,0.5,0.184+i*0.093,0.106,0.42,"slab",white,{ glow:white }));
  b.g.beginPath(); b.g.ellipse(b.w/2,b.h*0.84,b.w*0.48,b.h*0.09,0,0,2*Math.PI);
  b.fill(black); b.tube(white,0.014);
  b.text("Row",0.5,0.835,0.147,0.81,"script",white,{ glow:white, slant:-0.09 });
  b.line([[0.15,0.926],[0.85,0.926],[0.85,1],[0.15,1]],true); b.fill(black);
  b.text("NASHVILLE",0.5,0.964,0.061,0.65,"tall",gold,{ glow:gold });
}

// Faded paint on the Fourth Avenue brickwork.
function instrumentAd(b: Brush): void {
  const blue = "#587782", rust = "#bb693d", cream = "#efd798";
  b.g.globalAlpha *= 0.82;
  b.line([[0,0],[1,0],[1,1],[0,1]],true); b.fill(blue);
  b.line([[0.03,0.02],[0.97,0.02],[0.97,0.98],[0.03,0.98]],true); b.g.strokeStyle = cream; b.g.lineWidth = 3; b.g.stroke();
  b.text("MUSICAL",0.5,0.09,0.12,0.84,"slab",cream);
  b.text("INSTRUMENTS",0.5,0.194,0.095,0.87,"slab",cream);
  b.line([[0.06,0.29],[0.6,0.29],[0.94,0.4],[0.94,0.79],[0.06,0.79]],true); b.fill(cream);
  b.line([[0.06,0.29],[0.6,0.29],[0.94,0.4],[0.94,0.47],[0.06,0.47]],true); b.fill(rust);
  b.text("TOP DOLLAR FOR",0.5,0.424,0.07,0.84,"tall","#5d3a26");
  ["USED GUITARS","BANJOS &","MANDOLINS"].forEach((line,i) => b.text(line,0.5,0.538+i*0.1,0.09,0.83,"slab",blue));
  b.text("256-2033",0.5,0.88,0.14,0.86,"tall",rust,{edge:cream});
  b.g.fillStyle = "rgba(62,38,30,0.14)";
  for (let y=0; y<b.h; y+=b.h/75) b.g.fillRect(0,y,b.w,1);
}

function casaPatio(b: Brush): void {
  const pink = "#ff73bc", white = "#ffefe0";
  for (const side of [-1,1]) {
    const wing = (dx: number, y: number): P => [0.5 + side*dx, y];
    for (let i = 0; i < 4; i++) {
      const y = 0.16+i*0.048;
      b.line([wing(0.02,y),wing(0.12,y+0.06),wing(0.39-i*0.054,y-0.12),wing(0.32-i*0.05,y+0.014),wing(0.15,y+0.12)],false,true);
      b.tube(white,0.009);
    }
    b.line([wing(-0.055,0.39),wing(-0.027,0.23),wing(0.117,0.06),wing(0.12,0.1),wing(0,0.26),wing(-0.022,0.41)],true);
    b.tube(white,0.011);
  }
  b.text("Casa Rosa",0.5,0.51,0.46,0.93,"script",pink,{ glow:pink, edge:"#67263d", slant:-0.04 });
  b.text("MIRANDA LAMBERT’S",0.5,0.86,0.22,0.84,"tall",white,{ glow:white });
}

/** Casa Rosa: a black round-topped channel over a pink return with an amber bulb chase. */
function casaBlade(b: Brush): void {
  const gold = "#ffdd52", pink = "#ff3093", ivory = "#fff8dd", charcoal = "#201c24";
  b.line([[0.41, 0.047], [0.796, 0.047], [0.898, 0.07], [0.895, 0.135], [0.869, 0.858], [0.4, 0.867]], true, true);
  b.fill("#efa92f", 0.64);
  b.line([[0.5, 0.087], [0.786, 0.079], [0.765, 0.798], [0.46, 0.798]], true);
  b.fill("#ef6599", 0.68);
  b.bulbs([[0.585, 0.074], [0.785, 0.074], [0.835, 0.093], [0.814, 0.776]], 0.069, 0.019);
  b.line([[0.138, 0.824], [0.185, 0.066], [0.242, 0.006], [0.557, 0.006], [0.628, 0.066], [0.579, 0.824]], true, true);
  b.fill(charcoal, 0.54); b.tube("#bda5a9", 0.009);
  for (const [i, letter] of [..."MIRANDA"].entries()) {
    const x = 0.393 - i * 0.007, y = 0.095 + i * 0.099;
    b.text(letter, x, y + 0.009, 0.105, 0.221, "tall", "#ac234f");
    b.text(letter, x, y, 0.105, 0.221, "tall", ivory, { glow: gold, edge: gold });
  }
  for (const [i, letter] of [..."LAMBERT"].entries())
    b.text(letter, 0.689 - i * 0.004, 0.118 + i * 0.084, 0.065, 0.137, "west", ivory, { glow: "#ffb6de", edge: charcoal });
  // Two small revolver ornaments below the surname.
  for (const [x, y, dir] of [[0.71, 0.657, -1], [0.622, 0.723, 1]] as const) {
    b.line([[x, y], [x + dir * 0.123, y], [x + dir * 0.123, y + 0.01], [x + dir * 0.076, y + 0.01],
      [x + dir * 0.066, y + 0.022], [x + dir * 0.025, y + 0.022], [x, y + 0.05], [x - dir * 0.032, y + 0.045], [x, y + 0.016]], true);
    b.fill(charcoal, 0.8); b.tube(ivory, 0.007);
  }
  // Keep the cantina script and captions left-to-right on both faces.
  b.line([[0.052, 0.784], [0.962, 0.754], [0.767, 0.972], [0.033, 0.985]], true);
  b.fill(charcoal, 0.68); b.tube(gold, 0.009);
  b.text("T E X - M E X", b.flip ? 0.714 : 0.276, 0.81, 0.032, 0.391, "sans", ivory, { glow: ivory });
  b.text("Casa Rosa", 0.5, 0.868, 0.142, 0.976, "script", "#ffd8ec", { glow: pink, edge: "#b80e59", slant: -0.287 });
  b.text("C A N T I N A", b.flip ? 0.41 : 0.582, 0.952, 0.032, 0.399, "sans", ivory, { glow: ivory });
}

/** Chief's arrow, three turquoise points and vertical strips of gold behind the letters. */
function chiefBlade(b: Brush): void {
  const outline: P[] = [[0.5, 0.012], [0.974, 0.117], [0.803, 0.138], [0.803, 0.961], [0.5, 0.985], [0.197, 0.961], [0.197, 0.138], [0.026, 0.117], [0.5, 0.012]];
  b.line(outline, true); b.fill("#12111a", 0.85); b.tube("#cb5b11", 0.072);
  b.bulbs(outline, 0.095, 0.023);
  for (const x of [0.3, 0.4, 0.5, 0.6, 0.7]) {
    const y = 0.078 + Math.abs(x - 0.5) * 0.29;
    b.line([[x, y], [x, 0.958]], false); b.tube("#a77440", 0.009);
    if (x === 0.4 || x === 0.6) continue;
    b.line([[x, y - 0.023], [x + 0.095, y + 0.018], [x, y + 0.009], [x - 0.095, y + 0.018]], true);
    b.fill("#09c9fc", 0.88); b.tube("#15b4ff", 0.011);
  }
  for (const [i, letter] of [..."CHIEFS"].entries()) {
    const y = 0.204 + i * 0.13;
    b.text(letter, 0.505, y + 0.008, 0.152, 0.55, "sans", "#09070c", { edge: "#09070c" });
    b.text(letter, 0.5, y, 0.148, 0.52, "sans", "#ffe5bf", { edge: "#22150f", glow: "#ffbb64" });
  }
  b.text("’", b.flip ? 0.32 : 0.68, 0.789, 0.081, 0.13, "sans", "#ffe5bf", { glow: "#ffbb64" });
  b.line([[0.026, 0.96], [0.13, 0.945], [0.38, 0.995], [0.5, 0.96], [0.62, 0.995], [0.87, 0.945], [0.974, 0.96]], false, true);
  b.tube("#ffc148", 0.037);
}

/** Paired changeable letter boards, cap and aviators. The launch date on the boards is temporary. */
function chiefMarquee(b: Brush): void {
  const amber = "#d86d1a", red = "#ff4039", cream = "#fff1ce";
  b.line([[0.006, 0.216], [0.994, 0.216], [0.994, 0.793], [0.006, 0.793]], true);
  b.fill("#10111b", 0.86);
  for (const side of [-1, 1]) {
    const center = 0.5 + side * 0.349;
    for (const y of [0.36, 0.505, 0.65]) {
      b.line([[center - 0.136, y], [center + 0.136, y]], false); b.tube("#34313a", 0.011);
    }
    ["THE TROUBLE BEGINS", "AT CHIEF'S", "RODNEY SCOTT'S", "WHOLE HOG ROOFTOP BBQ"].forEach((text, i) =>
      b.text(text, center, 0.299 + 0.141 * i, 0.113, 0.25, "tall", "#fafaff", { glow: "#dfebff" }));
  }
  for (const y of [0.216, 0.793]) {
    const bar: P[] = [[0.006, y], [0.994, y]];
    b.line(bar, false); b.tube(amber, 0.059); b.bulbs(bar, 0.011, 0.0024);
  }
  for (const x of [0.006, 0.293, 0.707, 0.994]) {
    const post: P[] = [[x, 0.099], [x, 0.795]];
    b.line(post, false); b.tube(amber, 0.061); b.bulbs(post, 0.011, 0.0024);
    b.line([[x, 0.008], [x + 0.008, 0.13], [x, 0.105], [x - 0.008, 0.13]], true);
    b.fill("#18c8fc", 0.94);
  }
  b.line([[0.44, 0.85], [0.44, 0.215], [0.5, -0.028], [0.56, 0.215], [0.56, 0.85], [0.5, 0.678]], true, true);
  b.fill("#f9a20c", 0.82); b.tube(red, 0.015);
  b.line([[0.447, 0.836], [0.5, 0.656], [0.553, 0.836]], false, true); b.tube(cream, 0.018);
  for (const side of [-1, 1]) {
    b.line([[0.5, 0.731], [0.5 + side * 0.016, 0.75], [0.5 + side * 0.061, 0.851],
      [0.5 + side * 0.047, 0.988], [0.5 + side * 0.017, 0.97]], true, true);
    b.fill("#0e0d18", 0.95); b.tube(red, 0.018);
  }
  for (const [i, letter] of [..."CHIEF’S"].entries()) {
    const x = [0.332, 0.394, 0.464, 0.527, 0.592, 0.631, 0.666][i]!;
    b.text(letter, x + 0.004, 0.535, 0.638, 0.062, "sans", "#100c0d", { edge: "#100c0d" });
    b.text(letter, x, 0.504, 0.61, 0.059, "sans", cream, { glow: "#ffc376", edge: "#18100c" });
  }
}

// Leaded glass motifs in the two middle rows, lit from behind.
function chiefGlass(b: Brush, rose = false): void {
  const colors = rose ? ["#822847","#fbb14e","#168e96","#525394"] : ["#194a88","#47b4ab","#de5758","#f6bc50"];
  b.line([[0,0],[1,0],[1,1],[0,1]],true); b.fill("#141821",0.88);
  for (let i=0; i<4; i++) for (let j=0; j<8; j++) {
    const x=i/4, y=j/8;
    b.line([[x+0.015,y+0.009],[x+0.235,y+0.009],[x+0.235,y+0.116],[x+0.015,y+0.116]],true);
    b.fill(colors[(i+j+Math.floor(j/3))%4]!,0.83);
  }
  for (const r of [0.47,0.34,0.21]) {
    b.line(Array.from({length:16},(_,i):P => {
      const a=i*Math.PI/8, d=i%2 ? r*0.66 : r;
      return [0.5+d*Math.sin(a),0.54+d*Math.cos(a)*0.62];
    }),true);
    b.fill(r===0.34 ? "#f4c454" : colors[0]!,0.88);
  }
}
function chiefRose(b: Brush): void { chiefGlass(b,true); }

/** AJ's: a Western outfit and acoustic guitar beneath the curved music staff. */
function acmeRooster(b: Brush, mural: boolean): void {
  const paint = (points: P[], color: string) => {
    b.line(points.map(([x,y]): P => mural ? [0.32+x*0.36,0.345+y*0.26] : [0.02+x*0.96,0.01+y*0.26]), true, true);
    b.fill(color,0.54);
    if (!mural) b.tube(color,0.024);
  };
  const ink = mural ? "#344f60" : "#e23520";
  for (let i=0; i<3; i++) paint([[0.46,0.65],[0.63,0.07+i*0.11],[0.97,0.12+i*0.18],[1,0.65],[0.81,0.23+i*0.15],[0.55,0.8]],
    mural ? ["#34556a","#668493","#263a4c"][i]! : ["#397463","#ffbb26","#14a1ab"][i]!);
  for (const x of [0.36,0.51]) paint([[x,0.71],[x+0.04,0.94],[x-0.12,0.99],[x+0.09,0.97],[x+0.04,0.7]],mural ? ink : "#ffc342");
  paint([[0.1,0.23],[0.22,0.06],[0.33,0.21],[0.35,0.48],[0.72,0.49],[0.58,0.83],[0.29,0.84],[0.13,0.56]],ink);
  paint([[0.1,0.21],[0.1,0],[0.18,0.09],[0.25,0],[0.27,0.11],[0.37,0.03],[0.31,0.2]],mural ? "#536374" : "#ff5235");
  paint([[0,0.32],[0.17,0.21],[0.15,0.33]],mural ? ink : "#ffc342");
  paint([[0.25,0.45],[0.45,0.56],[0.66,0.5],[0.44,0.8],[0.23,0.68]],mural ? "#b0beb8" : "#ff962b");
}

function acmeMural(b: Brush): void {
  const navy = "#233e52", g = b.g;
  g.fillStyle = "#dddcd3";
  g.fillRect(0,0,b.w,b.h);
  g.fillStyle = "#9e3334";
  for (let r=0;r<22;r++) for (let c=0;c<16;c++) {
    if ((r+c)%2 && (r<2 || r>19 || c<2 || c>13)) g.fillRect(c*b.w/16,r*b.h/22,b.w/16,b.h/22);
  }
  for (let i=0;i<24;i++) {
    const angle = i*Math.PI/12;
    const ray = (a: number, r: number): P => [0.5+Math.cos(a)*r,0.475+Math.sin(a)*r*0.62];
    b.line([[0.5,0.475],ray(angle,0.28),ray(angle+0.12,0.26)],true);
    b.fill("#dda744");
  }
  acmeRooster(b,true);
  b.text("ACME",0.5,0.22,0.17,0.69,"slab",navy);
  b.text("FEED & SEED",0.5,0.7,0.105,0.69,"tall",navy);
  b.line([[0.16,0.79],[0.72,0.79],[0.72,0.76],[0.87,0.84],[0.72,0.91],[0.72,0.88],[0.16,0.88],[0.21,0.84]],true);
  b.fill(navy);
  b.text("101 BROADWAY",0.48,0.84,0.044,0.48,"tall","#fff4dc");
}

function acmeBlade(b: Brush): void {
  acmeRooster(b,false);
  b.line([[0.17,0.29],[0.83,0.29],[0.83,0.98],[0.17,0.98]],true);
  b.fill("#a32523",0.65);
  b.tube("#ff4833",0.026);
  [..."ACME"].forEach((letter,i) => b.text(letter,0.5,0.39+i*0.157,0.145,0.5,"slab","#ffdc92",{glow:"#ff7f26"}));
}

function ajBlade(b: Brush): void {
  const white = "#fff7e5", gold = "#ffb51b", blue = "#279eff", red = "#ff3039";
  function panel(points: P[], color: string, neon: string, smooth=false): void {
    b.line(points,true,smooth); b.fill(color,0.72); b.tube(neon,0.013);
  }
  panel([[0.04,0.43],[0.19,0.43],[0.19,0.99],[0.04,0.99]],"#14121a","#252027");
  [..."NASHVILLE"].forEach((c,i)=>b.text(c,0.115,0.478+i*0.059,0.046,0.117,"slab",white,{glow:"#939fba"}));
  panel([[0.19,0.8],[0.955,0.8],[0.955,0.99],[0.19,0.99]],"#a40e23",red);
  b.text("GOOD TIME",0.57,0.855,0.055,0.72,"tall",gold,{edge:"#271121",glow:gold});
  b.text("BAR",0.57,0.936,0.117,0.69,"west",gold,{edge:"#382125",glow:gold});
  b.line([[0.066,0.087],[0.31,0.023],[0.97,0.01],[0.97,0.19],[0.34,0.19],[0.066,0.239]],true); b.fill("#0f1420");
  for (let i=0;i<5;i++) b.line([[0.065,0.083+i*0.038],[0.285,0.026+i*0.038],[0.965,0.01+i*0.038]],false,true), b.tube("#3cda65",0.012);
  for (const [x,y,c] of [[0.24,0.087,red],[0.35,0.067,gold],[0.82,0.047,blue]] as const) b.text("♪",x,y,0.069,0.13,"sans",c,{glow:c});
  b.text("A",0.5,0.075,0.12,0.24,"slab",white,{glow:white});
  b.text("J’s",0.735,0.117,0.11,0.38,"slab",white,{glow:white});
  panel([[0.21,0.43],[0.62,0.41],[0.56,0.676],[0.55,0.806],[0.46,0.814],[0.375,0.66]],"#10379b",blue);
  panel([[0.44,0.44],[0.62,0.44],[0.54,0.64],[0.332,0.79],[0.195,0.786],[0.36,0.61]],"#124bba",blue);
  panel([[0.064,0.28],[0.254,0.235],[0.37,0.283],[0.48,0.225],[0.63,0.23],[0.706,0.35],[0.59,0.363],[0.55,0.318],[0.61,0.43],[0.43,0.482],[0.37,0.451],[0.331,0.481],[0.199,0.444],[0.19,0.329],[0.149,0.412],[0.032,0.397]],"#c81227",red);
  b.line([[0.21,0.252],[0.365,0.293],[0.375,0.451]],false); b.tube(white);
  b.line([[0.365,0.293],[0.528,0.241]],false); b.tube(white);
  for(const x of [0.225,0.516]) b.text("✧",x,0.299,0.068,0.15,"sans",white,{glow:white});
  panel([[0.076,0.188],[0.222,0.187],[0.257,0.119],[0.376,0.128],[0.425,0.183],[0.569,0.159],[0.461,0.214],[0.219,0.227]],"#ece9de",white,true);
  panel([[0.62,0.603],[0.47,0.594],[0.49,0.663],[0.39,0.752],[0.51,0.816],[0.864,0.82],[0.962,0.757],[0.82,0.671],[0.848,0.59],[0.732,0.598]],"#dc8818",gold,true);
  panel([[0.591,0.382],[0.655,0.379],[0.72,0.718],[0.654,0.722]],"#512c19",gold);
  b.line([[0.594,0.728],[0.782,0.722]],false); b.tube("#261122",0.029);
  b.line([[0.492,0.742],[0.489,0.804],[0.857,0.792],[0.845,0.731]],false,true); b.tube(blue,0.026);
}

/** Friends in Low Places: ribbed blue wing behind a bulb-edged black blade and round g medallion. */
function friendsBlade(b: Brush): void {
  const ink = "#090b19", white = "#fff8ef", glow = "#e6eeff";
  const oval = (x: number, y: number, rx: number, ry: number): P[] =>
    Array.from({ length: 49 }, (_, i): P => [x + rx * Math.cos(i * Math.PI / 24), y + ry * Math.sin(i * Math.PI / 24)]);
  b.line([[0.53, 0.21], [0.83, 0.23], [0.98, 0.265], [0.98, 0.995], [0.48, 0.95]], true);
  b.fill("#101936");
  for (let i = 0; i < 47; i++) {
    const y = 0.224 + i * 0.0158;
    b.line([[0.55, y], [i === 0 ? 0.83 : 0.955, y + 0.032]], false);
    b.tube("#2387ff", 0.013);
  }
  const rim: P[] = [[0.655, 0.782], [0.655, 0.012], [0.36, 0.012], [0.27, 0.018],
    [0.195, 0.032], [0.15, 0.053], [0.14, 0.075], [0.205, 0.782],
    ...oval(0.43, 0.87, 0.405, 0.105).slice(0, 32).reverse(), ...oval(0.43, 0.87, 0.405, 0.105).slice(41, 48).reverse()];
  b.line(rim, true); b.fill(ink); b.bulbs(rim, 0.055, 0.014);
  [..."FRIENDS"].forEach((letter, i) => b.text(letter, 0.403 + i * 0.004, 0.087 + i * 0.106, 0.116, 0.34, "sans", white, { glow }));
  b.line(oval(0.43, 0.87, 0.28, 0.071), true); b.fill("#415073", 0.52); b.tube(glow, 0.015);
  b.text("g", 0.43, 0.852, 0.125, 0.32, "slab", white, { glow, slant: 0.11 });
  b.line(oval(0.805, 0.302, 0.114, 0.027), true); b.fill(ink); b.tube(white, 0.01);
  b.text("IN", 0.805, 0.302, 0.032, 0.14, "sans", white, { glow });
  [..."LOWPLACES"].forEach((letter, i) => {
    const y = 0.375 + i * 0.048 + (i >= 3 ? 0.016 : 0);
    b.line(oval(0.805, y, 0.101, 0.024), true); b.fill(ink, 1);
    if (letter === "O") {
      b.tube(white, 0.011);
      b.line([[0.805, y - 0.014], [0.805, y + 0.012], [0.755, y], [0.805, y + 0.012], [0.855, y]], false);
      b.tube(white, 0.013);
    } else b.text(letter, 0.805, y, 0.047, 0.18, "sans", white, { glow });
  });
}

/** The blue macaw perches on both the projecting sign and the letters above the door. */
function margParrot(b: Brush, x: number, y: number, w: number, h: number): void {
  const feather = (points: P[], color: string, light: string) => {
    b.line(points.map(([u, v]): P => [x + u * w, y + v * h]), true, true);
    b.fill(color, 0.76); b.tube(light, 0.009);
  };
  feather([[0.49, 0.4], [0.72, 0.49], [0.69, 1.13]], "#188546", "#74ff95");
  feather([[0, 0.16], [0.11, -0.02], [0.46, 0.05], [0.74, 0.26], [0.68, 0.54], [0.25, 0.42], [0.16, 0.18]], "#144bbc", "#298aff");
  feather([[0, 0.22], [0.06, 0.064], [0.38, 0.11], [0.14, 0.15], [0.17, 0.25]], "#ffe7c3", "#fff8ed");
  feather([[0.21, 0.16], [0.54, 0.2], [1.08, 0.7], [0.36, 0.42]], "#149dd3", "#4af6ff");
}

/** Oversized end capitals, two lines of gold script and a compass between RESTAURANT and BAR. */
function margEntry(b: Brush): void {
  const gold = { glow: "#ffbc31", edge: "#6c3308", slant: -0.12 };
  b.text("Jimmy", 0.38, 0.16, 0.26, 0.38, "script", "#ffcf4b", gold);
  b.text("Buffett’s", 0.54, 0.32, 0.27, 0.48, "script", "#ffcf4b", gold);
  margParrot(b, 0.72, 0.015, 0.14, 0.49);
  const green = { glow: "#28ff62", edge: "#06502d" };
  b.text("M", 0.093, 0.576, 0.41, 0.178, "west", "#63e785", green);
  b.text("ARGARITAVILL", 0.53, 0.608, 0.32, 0.704, "west", "#63e785", green);
  b.text("E", 0.934, 0.59, 0.39, 0.119, "west", "#63e785", green);
  b.text("RESTAURANT", 0.37, 0.883, 0.166, 0.52, "slab", "#e0c497");
  b.text("BAR", 0.835, 0.883, 0.166, 0.175, "slab", "#e0c497");
  b.line(Array.from({ length: 16 }, (_, i): P => {
    const a = i * Math.PI / 8, r = i % 2 ? 0.012 : 0.034;
    return [0.687 + r * Math.cos(a), 0.883 + r * b.w / b.h * Math.sin(a)];
  }), true); b.fill("#174a8d", 0.5);
}

function margBlade(b: Brush): void {
  b.line([[0.23, 0.113], [0.77, 0.075], [0.77, 0.91], [0.23, 0.91]], true); b.fill("#102451");
  b.line([[0.28, 0.126], [0.72, 0.095], [0.72, 0.89], [0.28, 0.89]], true); b.fill("#28191d");
  const gold = { glow: "#ffba21", edge: "#542a10", slant: -0.24 };
  b.text("Jimmy", 0.354, 0.071, 0.053, 0.62, "script", "#ffc649", gold);
  b.text("Buffett’s", 0.401, 0.108, 0.052, 0.75, "script", "#ffc649", gold);
  margParrot(b, 0.64, 0.005, 0.34, 0.124);
  [..."MARGARITAVILLE"].forEach((letter, i) => b.text(letter, 0.5, 0.161 + 0.052 * i, 0.066, 0.366, "west", "#56d771", { glow: "#34ff44" }));
  b.line([[0.024, 0.966], [0.038, 0.897], [0.48, 0.841], [0.96, 0.895], [0.98, 0.966], [0.51, 0.996]], true, true);
  b.fill("#843912", 0.55); b.tube("#ef8518", 0.016);
  b.line([[0.1, 0.951], [0.15, 0.908], [0.5, 0.86], [0.85, 0.908], [0.9, 0.951], [0.5, 0.926]], true, true);
  b.fill("#ffdd84", 0.84);
  b.text("NASHVILLE", 0.5, 0.957, 0.035, 0.72, "slab", "#ffe398", { glow: "#ffac31" });
}

/** Tin Roof's arrow, striped backlight, and blue-and-white dancing figure. */
function tinRoofBlade(b: Brush): void {
  const white = "#e5ffff", red = "#ff2313", blue = "#102e71";
  b.line([[0.834, 0.198], [0.98, 0.198], [0.98, 0.724], [0.834, 0.724]], true, true);
  b.fill("#8d2531", 0.41);
  [..."ALIVEMUSICJOINT"].forEach((c, i) => b.text(c, 0.916, 0.235 + i * 0.03 + (i >= 1 ? 0.009 : 0) +
    (i >= 5 ? 0.009 : 0) + (i >= 10 ? 0.009 : 0), 0.033, 0.072, "sans", white, { glow: white }));
  b.line([[0.135, 0.28], [0.84, 0.28], [0.84, 0.83], [0.52, 0.889], [0.134, 0.889]], true);
  b.fill("#144b67", 0.62);
  for (let i = 0; i < 17; i++) {
    const y = 0.336 + i * 0.028;
    b.line([[0.17, y], [0.552, y]], false); b.tube(white, 0.015);
  }
  b.line([[0.581, 0.315], [0.581, 0.716], [0.556, 0.767], [0.38, 0.832],
    [0.383, 0.763], [0.027, 0.967], [0.504, 0.982], [0.406, 0.908], [0.752, 0.841],
    [0.806, 0.814], [0.835, 0.761], [0.865, 0.315]], true);
  b.fill("#e47f26", 0.72); b.tube(white, 0.019);
  b.bulbs([[0.726, 0.352], [0.688, 0.755]], 0.122, 0.035);
  for (const x of [0.616, 0.826]) {
    b.line([[x, 0.333], [x, 0.412], [x - 0.022, 0.422], [x - 0.046, 0.731]], false); b.tube(red, 0.017);
  }
  b.line([[0.57, 0.126], [0.57, 0.059], [0.719, 0.076], [0.864, 0.014], [0.864, 0.118]], true);
  b.fill("#ffa024", 0.78); b.tube(red, 0.019);
  b.line([[0.137, 0.317], [0.137, 0.143], [0.283, 0.085], [0.87, 0.085], [0.87, 0.317]], true);
  b.fill("#f6dbad", 0.32);
  const script = { glow: red, edge: "#a4080e", slant: -0.044 };
  b.text("Tin", 0.49, 0.133, 0.165, 0.47, "script", "#f82c18", script);
  b.text("Roof", 0.506, 0.241, 0.173, 0.624, "script", "#f82c18", script);

  const dancer = (points: P[], paint = "#fff6df") => {
    b.line(points, true, true); b.fill(paint, 0.88); b.tube(blue, 0.009);
  };
  dancer([[0.286, 0.515], [0.244, 0.609], [0.14, 0.659], [0.17, 0.68], [0.319, 0.62], [0.388, 0.532]]);
  dancer([[0.368, 0.523], [0.427, 0.606], [0.385, 0.722], [0.441, 0.739], [0.487, 0.602], [0.459, 0.51]]);
  dancer([[0.205, 0.638], [0.118, 0.666], [0.148, 0.696], [0.238, 0.665], [0.174, 0.671]], blue);
  dancer([[0.383, 0.708], [0.49, 0.741], [0.434, 0.756], [0.362, 0.737]], blue);
  dancer([[0.295, 0.376], [0.16, 0.445], [0.094, 0.423], [0.059, 0.444], [0.157, 0.473], [0.307, 0.414]]);
  dancer([[0.384, 0.383], [0.521, 0.415], [0.668, 0.343], [0.705, 0.379], [0.524, 0.449], [0.397, 0.429]]);
  dancer([[0.298, 0.369], [0.412, 0.365], [0.493, 0.385], [0.463, 0.429], [0.419, 0.417],
    [0.381, 0.461], [0.499, 0.527], [0.19, 0.56], [0.306, 0.459], [0.261, 0.422], [0.201, 0.417]]);
  dancer([[0.258, 0.356], [0.246, 0.322], [0.33, 0.306], [0.398, 0.321], [0.441, 0.369], [0.339, 0.367]], blue);
  dancer([[0.263, 0.351], [0.34, 0.324], [0.38, 0.361], [0.305, 0.394]]);
  dancer([[0.271, 0.423], [0.34, 0.378], [0.413, 0.401]], blue);
  b.line([[0.287, 0.456], [0.345, 0.461], [0.391, 0.452]], false); b.tube(blue, 0.008);
}

/** Savannah's: two runs of neon letters around an open ring with a copper kettle suspended inside. */
function candyBlade(b: Brush): void {
  const { g, w, h } = b, pink = "#ff6471";
  g.beginPath();
  g.ellipse(w / 2, h / 2, w * 0.49, h * 0.49, 0, 0, Math.PI * 2);
  g.moveTo(w * 0.795, h / 2);
  g.ellipse(w / 2, h / 2, w * 0.295, h * 0.295, 0, 0, Math.PI * 2, true);
  b.fill("#edcfaa", 0.36); b.tube(pink, 0.009);

  // Keep each arc legible from either direction, including the apostrophe and word space.
  const letters = (text: string, top: boolean, color: string, glow: string) => {
    const widths = [...text].map(c => c === "’" || c === "I" || c === " " ? 0.5 : 1);
    const span = top ? 2.62 : 2.96, step = span / widths.reduce((sum, n) => sum + n, 0);
    let angle = -span / 2;
    [...text].forEach((c, i) => {
      const arc = widths[i]! * step, a = angle + arc / 2;
      angle += arc;
      if (c === " ") return;
      const x = 0.5 + 0.394 * Math.sin(a), y = 0.5 + (top ? -1 : 1) * 0.394 * Math.cos(a);
      b.text(c, b.flip ? 1 - x : x, y, top ? 0.18 : 0.16, arc * 0.35, "tall", color,
        { slant: top ? a : -a, glow, edge: "#251b20" });
    });
  };
  letters("SAVANNAH’S", true, "#238448", "#3bff63");
  letters("CANDY KITCHEN", false, "#b51d2f", "#ff202e");
  for (const x of [0.075, 0.925]) {
    b.line([[x - 0.031, 0.5], [x + 0.031, 0.5]], false); b.tube("#653529", 0.012);
  }

  b.line([[0.235, 0.429], [0.29, 0.469], [0.71, 0.469], [0.765, 0.429],
    [0.706, 0.515], [0.7, 0.663], [0.625, 0.74], [0.5, 0.756], [0.375, 0.74],
    [0.3, 0.663], [0.294, 0.515]], true, true);
  b.fill("#773e2b", 0.55); b.tube(pink, 0.012);
  b.line([[0.28, 0.491], [0.72, 0.491]], false); b.tube("#ffa879", 0.013);
  for (let i = 0; i < 5; i++) {
    const x = 0.36 + i * 0.07, base = 0.716 - Math.abs(i - 2) * 0.021;
    b.line([[x, base], [x - 0.065, base - 0.064], [x, 0.579], [x - 0.016, 0.51],
      [x + 0.06, 0.594], [x + 0.036, base - 0.022]], true, true);
    b.fill("#da5520", 0.72); b.tube("#ffc430", 0.011);
  }
}

/** Whiskey Bent: six alternating casks flank a crowned vertical sign over a stepped saloon plaque. */
function bentBlade(b: Brush): void {
  const red = "#ff1939", gold = "#ffca18", white = "#fff8dd", neon = { glow: "#eaffff", edge: "#761823" };
  const crown = Array.from({ length: 21 }, (_, i): P => {
    const angle = i * Math.PI / 20;
    return [0.5 + 0.29 * Math.cos(angle), 0.11 - 0.096 * Math.sin(angle)];
  });
  b.line([...crown, [0.21, 0.686], [0.117, 0.686], [0.082, 0.716], [0.025, 0.724], [0.025, 0.98],
    [0.975, 0.98], [0.975, 0.724], [0.918, 0.716], [0.883, 0.686], [0.79, 0.686]], true);
  b.fill("#16121d", 0.73); b.tube(red, 0.019);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = 0.5 + side * 0.344, y = 0.155 + 0.175 * i, turn = side * (i === 1 ? -0.24 : 0.24);
      const pt = (u: number, v: number): P => [x + u * Math.cos(turn) - v * Math.sin(turn),
        y + (u * Math.sin(turn) + v * Math.cos(turn)) * b.w / b.h];
      b.line([pt(-0.1,-0.17), pt(0.1,-0.17), pt(0.164,0), pt(0.1,0.17), pt(-0.1,0.17), pt(-0.164,0)], true);
      b.fill("#b46921", 0.65); b.tube(red, 0.012);
      for (const v of [-0.13, 0.13]) {
        b.line([pt(-0.109,v), pt(0.109,v)], false); b.tube("#5c3929", 0.023);
      }
      b.text("WB", x, y, 0.113, 0.22, "tall", gold, { glow: gold, slant: b.flip ? -turn : turn });
    }
    b.line([[0.5 + side * 0.399, 0.744], [0.5 + side * 0.27, 0.74], [0.5 + side * 0.16, 0.677],
      [0.5 + side * 0.084, 0.738], [0.5 + side * 0.22, 0.749], [0.5 + side * 0.326, 0.7],
      [0.5 + side * 0.388, 0.727], [0.5 + side * 0.3, 0.73]], false, true); b.tube(gold, 0.014);
  }
  [..."WHISKEY"].forEach((c, i) => b.text(c, 0.5, 0.086 + i * 0.102, 0.122, 0.3, "slab", white, neon));
  b.text("BENT", 0.5, 0.809, 0.134, 0.851, "slab", white, neon);
  b.text("Saloon", 0.5, 0.913, 0.14, 0.824, "script", white, neon);
}

/** The Second Fiddle: crossed instruments, arched red type and a suspended oval. */
function fiddleBlade(b: Brush): void {
  const black = "#171419", red = "#ff271b", white = "#ffefdd";
  b.line([[0.5,0.69],[0.97,0.72],[0.97,0.96],[0.5,1.01],[0.03,0.96],[0.03,0.72]], true, true);
  b.fill(black, 0.74);
  b.line([[0.02,0.74],[0.02,0.4],[0.07,0.38],[0.06,0.21],[0.32,0.14],[0.22,0.03],
    [0.37,0],[0.5,0.07],[0.63,0],[0.78,0.03],[0.68,0.14],[0.94,0.21],[0.93,0.38],
    [0.98,0.4],[0.98,0.74],[0.74,0.68],[0.5,0.66],[0.26,0.68]], true);
  b.fill(black, 0.78);
  for (const side of [-1, 1]) {
    const point = (x: number, y: number): P => [0.5 + side*x, y];
    b.line([point(0,0.15),point(0.14,0.105),point(0.24,0.14),point(0.21,0.2),
      point(0.34,0.18),point(0.47,0.25),point(0.32,0.38),point(0.17,0.38),
      point(0.13,0.31),point(0.16,0.26),point(0.05,0.28),point(0,0.21)], true, true);
    b.fill("#e24936", 0.7); b.tube(white, 0.012);
    b.line([point(-0.18,0.04),point(-0.15,0.035),point(0.19,0.225),point(0.14,0.244)], true);
    b.fill(black, 1); b.tube("#baceff", 0.01);
    b.line([point(0.35,0.347),point(0.23,0.298),point(0.278,0.27)], true); b.fill(black, 1);
    for (const t of [0.11,0.145]) {
      b.line([point(-t-0.032,0.13-t*0.56+0.02),point(-t+0.032,0.13-t*0.56-0.02)], false);
      b.tube(white, 0.01);
    }
  }
  const neon = { glow: "#ff1005", edge: "#ff7e57" };
  b.text("THE", 0.5, 0.365, 0.074, 0.28, "slab", red, neon);
  b.text("SECOND", 0.5, 0.465, 0.151, 0.96, "slab", red, neon);
  [..."FIDDLE"].forEach((letter, i) => {
    const dx = (i-2.5)*0.15;
    b.text(letter, 0.5+dx, 0.573+dx*dx*0.31, 0.136, 0.15, "slab", red, { ...neon, slant: dx });
  });
  b.text("MUSIC", 0.5, 0.754, 0.078, 0.44, "slab", white, { glow: white });
  b.text("HONKY TONK", 0.5, 0.837, 0.076, 0.75, "slab", red, neon);
  b.text("CITY", 0.5, 0.918, 0.078, 0.36, "slab", white, { glow: white });
}

/** The annex blade has concave corners, a narrow light border and raised ivory letters. */
function luckyAnnex(b: Brush): void {
  const dark = "#17151a", cream = "#ffefd2", gold = "#ffe4a0";
  const outline = (inset: number): P[] => {
    const edge: P[] = [];
    for (const [x, y, turn] of [[0, 0, 1], [1, 0, 2], [1, 1, 3], [0, 1, 4]] as const) {
      for (let i = 0; i <= 8; i++) {
        const a = (turn - i / 8) * Math.PI / 2, r = 0.156 + 0.35 * inset;
        edge.push([0.028 + x * 0.944 + (1 - 2*x) * inset + r * Math.cos(a),
          0.009 + y * 0.982 + ((1 - 2*y) * inset + r * Math.sin(a)) * b.w / b.h]);
      }
    }
    return edge;
  };
  b.line(outline(0), true); b.fill(dark, 0.75);
  b.line(outline(0.035), true); b.fill("#bf3026", 0.27); b.tube(cream, 0.018);
  b.text("LUCKY", 0.5, 0.088, 0.082, 0.78, "west", cream, { glow: gold, edge: dark });
  b.text("BASTARD", 0.5, 0.912, 0.078, 0.79, "west", cream, { glow: gold, edge: dark });
  [..."SALOON"].forEach((c, i) => {
    const y = 0.195 + i * 0.122;
    b.text(c, 0.46, y + 0.012, 0.148, 0.59, "slab", dark, { edge: dark });
    b.text(c, 0.51, y, 0.148, 0.59, "slab", cream, { glow: gold, edge: "#493028" });
  });
}

/** Third Avenue corner. The bracket sign steps in twice along its street edge. */
function canesBlade(b: Brush): void {
  b.line([[0.04,0.98],[0.04,0.73],[0.22,0.67],[0.22,0.24],[0.08,0.24],[0.08,0.13],[0.58,0.02],[0.96,0.02],[0.96,0.98]], true);
  b.fill("#4e0a13", 0.48); b.tube("#f3132a", 0.026);
  for (const y of [0.06,0.72]) {
    b.line([[0.85,y],[0.85,y+0.18]], false); b.tube("#fff0c2", 0.023);
  }
  [..."RAISINGCANES"].forEach((letter, i) => b.text(letter, 0.51, 0.085 + i*0.072 + (i >= 7 ? 0.043 : 0), 0.084, 0.34, "slab", "#ffffff", { glow: "#b7efff" }));
  b.text("’", 0.696, 0.883, 0.06, 0.11, "slab", "#fff", { glow: "#b7efff" });
  b.text("CHICKEN FINGERS", 0.85, 0.48, 0.036, 1.52, "tall", "#ffd233", { slant: -Math.PI/2, glow: "#ff9813" });
  [..."1996"].forEach((digit, i) => b.text(digit, 0.19, 0.766 + i*0.05, 0.041, 0.17, "slab", "#fff", { glow: "#fff5d0" }));
}

/** Broadway's small hanging placard has a scalloped dark surround and two neon outlines. */
function canesBadge(b: Brush): void {
  const edge: P[] = [[0.03,0.12],[0.24,0.12],[0.41,0.015],[0.5,0.065],[0.59,0.015],[0.76,0.12],[0.97,0.12],[0.95,0.35],[0.99,0.5],[0.95,0.65],[0.97,0.88],[0.76,0.88],[0.59,0.985],[0.5,0.935],[0.41,0.985],[0.24,0.88],[0.03,0.88],[0.05,0.65],[0.01,0.5],[0.05,0.35]];
  b.line(edge, true, true); b.fill("#21141c"); b.tube("#eb2733", 0.018);
  b.line(edge.map(([x,y]): P => [0.04 + x*0.92, 0.045 + y*0.91]), true, true); b.tube("#e8fcff", 0.019);
  b.line([[0.07,0.49],[0.19,0.27],[0.58,0.17],[0.94,0.35],[0.92,0.61],[0.72,0.74],[0.28,0.76]], true, true);
  b.fill("#c60920", 0.87); b.tube("#ff1935");
  b.text("Raising", 0.45, 0.3, 0.15, 0.4, "script", "#ffcf35", { slant: -0.1, glow: "#ffad14" });
  b.text("Cane’s", 0.5, 0.48, 0.48, 0.75, "script", "#fff", { slant: -0.12, edge: "#14121b", glow: "#bdf8ff" });
  b.text("CHICKEN FINGERS", 0.55, 0.72, 0.1, 0.53, "tall", "#ffdf38", { glow: "#ffb615" });
}

function canesMic(b: Brush): void {
  for (const side of [-1,1]) {
    for (let i=0; i<3; i++) {
      b.line([[0.5+side*0.36,0.19+i*0.14],[0.5+side*0.46,0.11+i*0.18]], false); b.tube("#f3cc65");
    }
  }
  b.line([[0.46,0.76],[0.54,0.76],[0.55,0.98],[0.45,0.98]], true); b.fill("#29282b");
  b.line([[0.14,0.47],[0.14,0.83],[0.86,0.83],[0.86,0.47]], false, true); b.tube("#78878b", 0.06);
  b.line([[0.25,0.04],[0.75,0.04],[0.79,0.72],[0.21,0.72]], true, true);
  b.fill("#24404a", 0.68); b.tube("#9fd5db", 0.046);
  for (let i=0; i<7; i++) {
    const dx = i === 0 || i === 6 ? 0.12 : 0.19, y = 0.16+i*0.074;
    b.line([[0.5-dx,y],[0.5+dx,y]], false); b.tube("#94bbc3", 0.029);
  }
  b.line([[0.5,0.06],[0.5,0.68]], false); b.tube("#d4e7df", 0.044);
}

/** 210 Broadway: a two-tone star, a hanging flag and two curved enamel name boards. */
function rivieraFlag(b: Brush): void {
  const star: P[] = [[0.5,0.02],[0.61,0.2],[0.97,0.2],[0.68,0.31],[0.79,0.49],[0.5,0.38],[0.21,0.49],[0.32,0.31],[0.03,0.2],[0.39,0.2]];
  b.line(star, true); b.fill("#af0717", 0.65);
  b.line(star.slice(3, 8), true); b.fill("#034797", 0.8);
  b.line(star, true); b.tube("#f6f4eb", 0.028);
  b.line([[0.32,0.31],[0.68,0.31]], false); b.tube("#fff5df");
  b.text("John Rich’s", 0.5, 0.256, 0.054, 0.5, "script", "#fffde8", { glow: "#ffd3b2" });

  b.line([[0.16,0.57],[0.84,0.57],[0.84,0.9],[0.16,0.9]], true); b.fill("#101623", 0.45);
  for (let i = 0; i < 13; i++) {
    const x = 0.2 + i * 0.6 / 13;
    b.line([[x,0.58],[x+0.047,0.58],[x+0.047,0.82],[x,0.82]], true);
    b.fill(i % 2 ? "#fff9ec" : "#c00c23", 0.55);
  }
  b.line([[0.2,0.58],[0.52,0.58],[0.52,0.79],[0.2,0.79]], true); b.fill("#103d80", 0.85);
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) b.text("★", 0.231 + col*0.059 + (row%2)*0.013, 0.632 + row*0.034, 0.027, 0.05, "sans", "#ffffff");
  }
  b.text("BAR & BBQ", 0.5, 0.839, 0.042, 0.62, "slab", "#fff", { glow: "#9bdaff" });
  const band = (name: string, y: number, curve: number, ink: string, glow: string): void => {
    const at = (x: number): number => y + curve * (2*x - 1)**2;
    const edge = (d: number): P[] => Array.from({ length: 17 }, (_, i) => {
      const x = 0.028 + 0.944 * i / 16;
      return [x, at(x) + d];
    });
    b.line([...edge(-0.054), ...edge(0.054).reverse()], true); b.fill("#fff9ea", 0.48);
    [...name].forEach((letter, i) => {
      const x = 0.5 + (i - 3) * 0.125;
      b.text(letter, x, at(x), 0.093, 0.122, "slab", ink, { glow, slant: Math.atan(4*curve*(2*x-1)*b.h/b.w) });
    });
  };
  band("REDNECK", 0.552, 0.055, "#b20b1f", "#ff2330");
  band("RIVIERA", 0.936, -0.046, "#0b417f", "#1788fc");
}

/** The east sign and the painted wall share the two-color star. */
function rivieraEmblem(b: Brush, x: number, y: number, w: number, h: number, neon: boolean): void {
  const star: P[] = [[0,-0.5],[0.12,-0.13],[0.5,-0.13],[0.19,0.09],[0.31,0.47],[0,0.24],[-0.31,0.47],[-0.19,0.09],[-0.5,-0.13],[-0.12,-0.13]];
  const pts = star.map(([u,v]): P => [x+w*u, y+h*v]);
  b.line(pts, true); b.fill("#ba1018", neon ? 0.72 : 0.1);
  b.line(pts.slice(3,8), true); b.fill("#134e8e", neon ? 0.85 : 0.1);
  if (neon) { b.line(pts, true); b.tube("#fff6e1", 0.03); b.line([pts[3]!, pts[7]!], false); b.tube("#fff6e1", 0.02); }
}

function rivieraStar(b: Brush): void {
  b.line([[0.06,0.02],[0.94,0.02],[0.94,0.86],[0.5,0.98],[0.06,0.86]], true);
  b.fill("#fcf0de", 0.36); b.tube("#233769", 0.025);
  for (let i=0; i<6; i++) {
    const x=0.11+i*0.14;
    b.line([[x,0.17],[x+0.075,0.17],[x+0.075,0.66],[x,0.66]], true); b.fill("#ba0d1a", 0.49);
  }
  b.text("JOHN RICH’S",0.5,0.07,0.074,0.76,"slab","#172948");
  rivieraEmblem(b,0.5,0.408,0.87,0.416,true);
  for (const [y,word,ink,glow] of [[0.16,"REDNECK","#b02026","#ff3147"],[0.679,"RIVIERA","#124085","#1788fc"]] as const) {
    const arc = (x: number): number => y+(y<0.5?1:-1)*0.18*(x-0.5)**2;
    const edge = (offset: number): P[] => Array.from({length:13},(_,i) => {
      const x=0.025+i*0.95/12;
      return [x,arc(x)+offset];
    });
    b.line([...edge(-0.055),...edge(0.055).reverse()],true); b.fill("#fffced",0.52);
    [...word].forEach((letter,i) => {
      const x=0.5+(i-3)*0.128;
      b.text(letter,x,arc(x),0.095,0.123,"slab",ink,{glow,slant:Math.atan((arc(x+0.01)-arc(x-0.01))*50*b.h/b.w)});
    });
  }
  b.line([[0.02,0.72],[0.98,0.72],[0.96,0.808],[0.04,0.808]],true); b.fill("#ab0d17",0.64);
  b.text("EAT • DRINK • PARTY",0.5,0.766,0.046,0.87,"slab","#fff7d7");
  b.text("NASHVILLE",0.5,0.87,0.061,0.6,"west","#1e3c71");
}

/** Weathered paint on the east wall near the alley. */
function rivieraMural(b: Brush): void {
  b.line([[0,0],[1,0],[1,1],[0,1]],true); b.fill("#e6e2d4",0.08);
  const blue="#164174";
  rivieraEmblem(b,0.5,0.28,0.255,0.37,false);
  for (const [x,word] of [[0.3,"WORK"],[0.7,"PLAY"]] as const) {
    b.text(word,x,0.09,0.09,0.18,"slab",blue);
    b.text("HARD",x,0.18,0.09,0.18,"slab",blue);
  }
  b.text("John Rich’s",0.215,0.337,0.12,0.305,"script",blue,{slant:-0.15});
  b.text("REDNECK",0.5,0.569,0.188,0.77,"west","#992326");
  b.text("RIVIERA",0.5,0.745,0.16,0.59,"west",blue);
  for (const dx of [-1,1]) {
    b.line([[0.5,0.89],[0.535,0.86],[0.5+dx*0.147,0.885],[0.5+dx*0.07,0.92]],true); b.fill(blue,0.12);
  }
  if (!b.night) {
    b.g.fillStyle="rgba(87,60,46,0.14)";
    for (let row=0; row<19; row++) {
      b.g.fillRect(0,row*b.h/19,b.w,1);
      for (let col=row%2;col<20;col+=2) b.g.fillRect(col*b.w/20,row*b.h/19,1,b.h/19);
    }
  }
}

// Raised blackletter with gold returns. Both the canopy and the smaller doorway use the same strokes.
function postys({ g, w, h, night }: Brush): void {
  g.save();
  g.scale(w / 447, h / 100);
  const face = new Path2D(
    "M6 27 Q13 1 42 13 L52 19 L69 8 L97 21 V56 L66 72 L47 63 V91 L22 87 V65 Q13 58 4 69 Q5 50 22 49 V24 Q15 18 6 27Z M47 28 V54 L64 61 L73 54 V27 L58 21Z " +
    "M104 36 L140 22 L169 33 V71 L134 85 L104 72Z M127 34 V67 L146 74 V42Z " +
    "M235 25 L217 43 L196 34 V45 L232 55 V73 L201 85 L174 77 L190 63 L211 73 V63 L177 53 V35 L208 22Z " +
    "M248 29 V19 L270 6 V29 H283 L277 39 H270 V66 L283 71 L266 85 L245 74 V39 H235 L241 29Z " +
    "M285 32 L303 21 L316 30 V62 L331 56 V33 L347 22 L357 30 V72 Q341 75 330 84 Q355 71 376 85 Q344 84 330 96 Q298 102 313 80 L331 65 L307 77 L293 68 V39Z " +
    "M362 17 L376 9 L385 21 L369 42 L371 27Z M443 25 L425 43 L404 34 V45 L440 55 V73 L409 85 L382 77 L398 63 L419 73 V63 L385 53 V35 L416 22Z");
  g.lineJoin = "round";
  g.lineWidth = 4; g.strokeStyle = "#68351b"; g.stroke(face);
  g.fillStyle = w / h < 4.6 ? "#ffbd49" : night ? "#ff2525" : "#d6322e";
  g.fill(face, "evenodd");
  g.lineWidth = 1.8; g.strokeStyle = "#ffde7c";
  if (night) { g.shadowColor = "#ffab2d"; g.shadowBlur = 5; }
  g.stroke(face);
  g.restore();
}

// A two-column vertical sign with a crescent moon and skull above the lettering.
function goodnightBlade(b: Brush): void {
  const gold = "#ffbf17", white = "#fff9dc", black = "#15151c";
  b.line([[.03,.06],[.81,.015],[.98,.07],[.82,.29],[.82,.98],[.5,.995],[.5,.95],[.16,.95],[.16,.29]], true);
  b.fill(black, .75); b.tube(gold, .022);
  b.text("Jelly Roll’s", .49, .082, .083, .91, "script", white, { glow: gold, slant: -.09 });
  b.line([[.37,.14],[.02,.19],[.16,.31],[.42,.3],[.18,.25],[.24,.18]], true, true);
  b.fill(gold, .9); b.tube(gold);
  b.line([[.24,.145],[.69,.129],[.82,.19],[.65,.255],[.61,.307],[.39,.30],[.33,.253],[.21,.212]], true, true);
  b.fill(white, .96);
  for (const x of [.392, .616]) {
    b.line([[x-.104,.186],[x+.09,.202],[x+.076,.24],[x-.085,.229]], true, true);
    b.fill(black, 1);
  }
  b.line([[.5,.225],[.55,.252],[.45,.252]], true); b.fill(black, 1);
  for (const x of [.44,.5,.56]) { b.line([[x,.273],[x,.304]], false); b.tube(black,.012); }
  for (const [word, x, color] of [["GOODNIGHT", .326, gold], ["NASHVILLE", .656, white]] as const) {
    [...word].forEach((letter, i) => b.text(letter, x, .345 + i*.072 + (x > .5 ? .04 : 0), .082, .31, "west", color, { glow: color }));
  }
}

function bootleggersBanner(b: Brush): void {
  const { g, w, h } = b;
  g.fillStyle = "#efdfd2"; g.fillRect(0, 0, w, h);
  for (const [x, tilt, color] of [[.15, -.36, "#dd623a"], [.28, -.12, "#efa936"], [.41, .33, "#d57456"]] as const) {
    g.save(); g.translate(w*x, h*.54); g.rotate(tilt);
    g.fillStyle = "#a69585"; g.fillRect(-w*.062, -h*.46, w*.124, h*.92);
    g.fillStyle = "#fff6dc"; g.fillRect(-w*.067, -h*.42, w*.134, h*.84);
    g.fillStyle = color; g.fillRect(-w*.067, h*.17, w*.134, h*.25);
    g.beginPath(); g.arc(0, -h*.14, h*.09, 0, Math.PI*2); g.fill();
    g.restore();
  }
  b.text("KEEP IT TASTY,", .76, .4, .19, .41, "tall", "#a55027");
  b.text("NASHVILLE.", .76, .6, .19, .39, "tall", "#a55027");
}

function bootleggersBlade(b: Brush): void {
  const gold = "#ffae15", blue = "#12bdff";
  b.line([[.04,.02],[.91,.02],[.94,.96],[.06,.99]], true);
  b.fill("#14121a", .85);
  [..."BOOTLEGGERS"].forEach((c, i) => b.text(c, .26, .075 + .084*i, .096, .34, "tall", blue, { glow: blue }));
  // Copper coil feeding the bottle.
  const coil: P[] = Array.from({ length: 65 }, (_, i) =>
    [.66 + .19 * Math.sin(i * Math.PI / 8), .07 + i * .0077 - .039 * Math.cos(i * Math.PI / 8)]);
  b.line(coil, false); b.tube(gold, .033);
  b.line([[.58,.53],[.72,.53],[.72,.61],[.88,.68],[.88,.94],[.45,.94],[.45,.68],[.58,.61]], true);
  b.fill("#a82812", .63); b.tube("#ffe7a8", .026);
  b.line([[.49,.89],[.55,.77],[.62,.84],[.66,.7],[.82,.85],[.77,.92]], true);
  b.fill(gold, .95); b.tube("#ff7910");
  b.text("INN", .66, .91, .09, .46, "west", "#fff5cc", { glow: gold });
}

function bootleggersWord(b: Brush): void {
  const ink = "#1e100c";
  [..."BOOTLEGGERS"].forEach((c, i) => {
    const t = (i - 5) / 5;
    b.text(c, .5 + t * .45, .32 + .18*t*t, .62, .098, "west", ink, { slant: .15*t });
  });
  b.line([[.02,.88],[.23,.61],[.5,.55],[.77,.61],[.98,.88]], false, true);
  b.tube(ink, .085);
}

function bootleggersPoster(b: Brush): void {
  b.line([[0,.02],[.97,0],[1,.39],[.94,.43],[1,.44],[.98,.98],[.02,1],[0,.62],[.08,.59],[0,.58]], true);
  b.fill("#edc38f", .43);
  b.text("WANTED", .5, .1, .18, .94, "west", "#32180d");
  b.text("FOR BOOTLEGGING", .5, .2, .065, .87, "slab", "#32180d");
  b.line([[.16,.26],[.84,.26],[.84,.79],[.16,.79]], true); b.tube("#603722", .02);
}

function bootleggersLights(b: Brush): void {
  const cable: P[] = [[0,.04],[.28,.65],[.53,.25],[.77,.81],[1,.06]];
  b.line(cable, false); b.tube("#342315", .045); b.bulbs(cable, .084, .012);
}

function bootleggersNeon(b: Brush): void {
  for (const [x,y,c,word] of [[.24,.24,"#0cdfff","LIVE"],[.77,.24,"#ffb519","MUSIC"],[.24,.8,"#ff5134","INN"],[.77,.8,"#ffeca6","207"]] as const) {
    b.line([[x-.2,y-.16],[x+.2,y-.16],[x+.2,y+.16],[x-.2,y+.16]], true, true);
    b.tube(c,.02);
    b.text(word,x,y,.16,.34,"tall",c,{glow:c});
  }
}

// Perforated copper by day, blue backlighting through the same holes at night.
function athleticMural({ g, w, h }: Brush): void {
  g.scale(w,h);
  g.fillStyle = "#122338";
  g.fillRect(0,0,1,1);
  // A pair of bent running tracks leaves the center clear for the store mark.
  for (let i=0; i<2; i++) {
    g.save();
    if (i) { g.translate(1,1); g.scale(-1,-1); }
    ["#f04b29","#ffad22","#ffdc7f","#30b9b1","#3663aa"].forEach((color,j) => {
      g.fillStyle = color;
      const y = j*.17;
      g.beginPath();
      g.moveTo(0,y);
      g.bezierCurveTo(.21,y,.12,y+.72,.35,y+.72);
      g.lineTo(.35,y+.86);
      g.bezierCurveTo(.12,y+.86,.21,y+.14,0,y+.14);
      g.fill();
    });
    g.restore();
  }
  g.fillStyle = "#fff";
  g.beginPath();
  g.moveTo(.397,.31);
  g.bezierCurveTo(.37,.59,.413,.61,.465,.53);
  g.lineTo(.651,.272);
  g.lineTo(.45,.694);
  g.bezierCurveTo(.366,.865,.334,.627,.397,.31);
  g.fill();
}

function appleMark({ g, w, h }: Brush): void {
  g.scale(w, h);
  g.fillStyle = "#fff";
  g.beginPath();
  g.moveTo(.49,.23);
  g.bezierCurveTo(.49,.11,.58,.03,.74,.01);
  g.bezierCurveTo(.73,.13,.64,.23,.49,.23);
  g.moveTo(.5,.29);
  g.bezierCurveTo(.62,.27,.78,.14,.94,.35);
  g.bezierCurveTo(.77,.44,.78,.62,.98,.7);
  g.bezierCurveTo(.77,1.16,.71,.92,.5,.94);
  g.bezierCurveTo(.32,.94,.28,1.1,.1,.8);
  g.bezierCurveTo(-.12,.42,.12,.11,.5,.29);
  g.fill();
}

function musicMuseum({ g, w, h }: Brush): void {
  ["#f58231","#ffc338","#fff","#449eff","#52e2c5"].forEach((color,i) => {
    const x = (.1 + .2*i)*w;
    g.fillStyle = "#ddd";
    g.fillRect(x-.009*w,.04*h,.018*w,.62*h);
    g.fillStyle = color;
    g.fillRect(x-.076*w,[.44,.21,.32,.52,.19][i]!*h,.152*w,.09*h);
  });
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.font = "bold "+h*.123+"px sans-serif";
  g.fillText("NATIONAL MUSEUM OF", w/2,h*.8,w*.94);
  g.fillText("AFRICAN AMERICAN MUSIC", w/2,h*.95,w*.94);
}

function rymanScreen(b: Brush): void {
  const { g, w, h, night } = b;
  g.fillStyle = night ? "#073ffc" : "#99624e";
  g.fillRect(0, 0, w, h);
  g.fillStyle = night ? "#5295ff" : "#573e38";
  for (let i = 1; i < 104; i++) for (let j = 1; j < 41; j++) {
    if (night) g.globalAlpha = .62 + .36 * Math.cos(i * .09 + j * .06);
    g.fillRect(i*w/104, j*h/41, w/184, h/76);
  }
  g.globalAlpha = 1;
  b.text("RYMAN AUDITORIUM", .72, .91, .103, .5, "sans", "#211814", { glow: "#d3edff" });
}

const PIECES: Readonly<Record<SignPiece, (b: Brush) => void>> = { athleticMural, appleMark, musicMuseum, rymanScreen, bootleggersBanner, bootleggersBlade, bootleggersWord, bootleggersPoster, bootleggersLights, bootleggersNeon, goodnightBlade, postys, brewBlade, margEntry, margBlade, friendsBlade, acmeMural, acmeBlade, ajBlade, chiefGlass, chiefRose, chiefBlade, chiefMarquee, casaPatio, casaBlade, whiskeyBlade, instrumentAd, lukeBlade, kidBlade, centralBlade, roberts, robertsBoot, barnMonogram, laylaFront, laylaWing, laylaBlade, garageMouth, stage, legendsGifts, legendsBlade, legendsSign, legendsMural, nudiesBlade, nudiesCrest, bettyBoots, rippysBlade, mellowBlade, boogieBlade, merchantsBlade, nashvilleGiftsBlade, musicCityShowcase, tinRoofBlade, candyBlade, bentBlade, fiddleBlade, bootClock, luckyAnnex, bootCountry, bootRibbon, bootOffer, bootBlue, bootStanding, canesBlade, canesBadge, canesMic, rivieraFlag, rivieraStar, rivieraMural, redGuitar, recordShop, twelveThirty, oleRed };
export function paintPiece(g: G, art: SignPiece, w: number, h: number, night: boolean, flip: boolean): void { g.save(); PIECES[art](new Brush(g, w, h, night, flip)); g.restore(); }
