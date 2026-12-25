// The printed sheet of a bar: every board, brick, framed picture, poster and neon sign, drawn from scratch when you walk in. No image files, no
// real people and no real brands. The bottom left corner stays white: faces without a picture take their color from there.
import type { Region } from "../casaRosa/print";

export type Ctx = CanvasRenderingContext2D;
export interface Picture { w: number; h: number; draw: (g: Ctx, w: number, h: number) => void }
export interface Sheet { size: number; art: Readonly<Record<string, Region>>; paint: (g: Ctx) => void }
const GAP = 16, CORNER = 24;

/** Pictures onto one square sheet, tallest first in rows, with a margin round each so far away views do not mix neighbors. */
export function packSheet(size: number, pictures: Readonly<Record<string, Picture>>): Sheet {
  const art: Record<string, Region> = {}, rows: { x: number; y: number; h: number }[] = [];
  let y = GAP;
  for (const [name, p] of Object.entries(pictures).sort(([, a], [, b]) => b.h - a.h)) {
    let row = rows.find((r) => p.h <= r.h && r.x + p.w + GAP <= size);
    if (!row) { row = { x: GAP, y, h: p.h }; rows.push(row); y += p.h + GAP; if (y > size - CORNER) throw new Error(`the sheet is full at ${name}`); }
    art[name] = [row.x, row.y, p.w, p.h]; row.x += p.w + GAP;
  }
  return { size, art, paint: (g) => {
    g.fillStyle = "#4a3a40"; g.fillRect(0, 0, size, size);
    for (const [name, p] of Object.entries(pictures)) {
      const [x, y0, w, h] = art[name]!, c = g.canvas, m = GAP / 2;
      g.save(); g.translate(x, y0); g.beginPath(); g.rect(0, 0, w, h); g.clip(); p.draw(g, w, h); g.restore();
      g.drawImage(c, x, y0, 1, h, x - m, y0, m, h); g.drawImage(c, x + w - 1, y0, 1, h, x + w, y0, m, h); // stretch the edges into the margin
      g.drawImage(c, x - m, y0, w + 2 * m, 1, x - m, y0 - m, w + 2 * m, m); g.drawImage(c, x - m, y0 + h - 1, w + 2 * m, 1, x - m, y0 + h, w + 2 * m, m);
    }
    g.fillStyle = "#fff"; g.fillRect(0, size - CORNER, CORNER, CORNER);
  } };
}

export const SCRIPT = "'Brush Script MT', 'Segoe Script', 'Snell Roundhand', 'URW Chancery L', 'Z003', cursive", SLAB = "Rockwell, 'Roboto Slab', 'DejaVu Serif', Georgia, serif", SANS = "'Arial Narrow', 'Liberation Sans Narrow', Arial, 'Liberation Sans', sans-serif";
export function dice(seed: number): () => number { let s = seed; return () => { s = (Math.imul(s, 48271) >>> 0) % 2147483647; return s / 2147483647; }; }
export function text(g: Ctx, words: string, x: number, y: number, size: number, max: number, color: string, font: string = SLAB, weight = "bold"): void {
  g.font = `${weight} ${size}px ${font}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = color; g.fillText(words, x, y, max);
}
/** Lettering bent from glass tube: a wide glow, the colored tube, a white hot middle. */
export function neon(g: Ctx, words: string, x: number, y: number, size: number, max: number, color: string, font = SCRIPT, weight = "bold"): void {
  g.save(); g.font = `${weight} ${size}px ${font}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  g.shadowColor = color; g.shadowBlur = size * 0.34; g.strokeStyle = color; g.lineWidth = size * 0.08; for (let i = 0; i < 2; i++) g.strokeText(words, x, y, max);
  g.shadowBlur = 0; g.strokeStyle = "#fff6f2"; g.lineWidth = size * 0.027; g.strokeText(words, x, y, max); g.restore();
}
/** A line of tube along a path of points; round draws through their middles. */
export function tube(g: Ctx, pts: readonly (readonly [number, number])[], color: string, width: number, closed = false, round = false): void {
  g.save(); g.lineCap = g.lineJoin = "round"; g.beginPath(); trace(g, pts, closed, round);
  g.shadowColor = color; g.shadowBlur = width * 3.2; g.strokeStyle = color; g.lineWidth = width; g.stroke(); g.stroke(); g.shadowBlur = 0; g.strokeStyle = "#fff6f2"; g.lineWidth = width * 0.34; g.stroke(); g.restore();
}
function trace(g: Ctx, pts: readonly (readonly [number, number])[], closed: boolean, round: boolean): void {
  if (round && closed) { const n = pts.length, mid = (i: number): [number, number] => { const a = pts[i % n]!, b = pts[(i + 1) % n]!; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }; g.moveTo(...mid(n - 1)); for (let i = 0; i < n; i++) g.quadraticCurveTo(...pts[i]!, ...mid(i)); g.closePath(); return; }
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (closed) g.closePath();
}
function shape(g: Ctx, pts: readonly (readonly [number, number])[], fill: string, round = false): void { g.beginPath(); trace(g, pts, true, round); g.fillStyle = fill; g.fill(); }

// ---------------------------------------------------------------- little pictures: x and y of the middle, s the height
export type Icon = "boot" | "guitar" | "hat" | "record" | "mic" | "bus" | "star" | "horseshoe" | "fiddle" | "note" | "moon" | "chair" | "bottle" | "truck" | "orchid" | "sandwich";
export const ICONS: readonly Icon[] = ["boot", "guitar", "hat", "record", "mic", "bus", "star", "horseshoe", "fiddle", "note", "moon", "chair", "bottle", "truck", "orchid"];
type Pt = readonly [number, number];
export const BOOT: readonly Pt[] = [[-0.12, -0.5], [0.12, -0.45], [0.3, -0.5], [0.28, 0.1], [0.3, 0.48], [0.12, 0.48], [0.1, 0.38], [-0.1, 0.45], [-0.38, 0.45], [-0.42, 0.34], [-0.3, 0.24], [-0.12, 0.14], [-0.08, 0]];
export const GUITAR: readonly Pt[] = [[-0.12, 0.02], [0, 0.05], [0.12, 0.02], [0.16, 0.12], [0.11, 0.2], [0.2, 0.32], [0.14, 0.47], [0, 0.5], [-0.14, 0.47], [-0.2, 0.32], [-0.11, 0.2], [-0.16, 0.12]];
export function icon(g: Ctx, kind: Icon, x: number, y: number, s: number, ink: string, second: string): void {
  const at = (pts: readonly Pt[]): Pt[] => pts.map(([a, b]) => [x + a * s, y + b * s]), disc = (a: number, b: number, r: number, c: string): void => { g.beginPath(); g.arc(x + a * s, y + b * s, r * s, 0, 7); g.fillStyle = c; g.fill(); }, rect = (a: number, b: number, w: number, h: number, c: string): void => { g.fillStyle = c; g.fillRect(x + a * s, y + b * s, w * s, h * s); };
  if (kind === "boot") { shape(g, at(BOOT), ink); shape(g, at([[0, -0.38], [0.1, -0.35], [0.2, -0.38], [0.19, 0], [0.02, 0]]), second); }
  else if (kind === "guitar" || kind === "fiddle") { shape(g, at(GUITAR), ink, true); rect(-0.03, -0.46, 0.06, 0.6, second); rect(-0.06, -0.52, 0.12, 0.12, ink); disc(0, 0.2, 0.055, second); rect(-0.08, 0.36, 0.16, 0.025, second); if (kind === "fiddle") { g.save(); g.translate(x, y); g.rotate(0.6); rect(-x / s + 0.2, -y / s - 0.5, 0.02, 1, second); g.restore(); } }
  else if (kind === "hat") { shape(g, at([[-0.5, 0.14], [-0.28, 0.2], [0, 0.23], [0.28, 0.2], [0.5, 0.14], [0.36, 0.3], [0, 0.36], [-0.36, 0.3]]), ink); shape(g, at([[-0.26, 0.22], [-0.2, -0.18], [-0.08, -0.26], [0, -0.18], [0.08, -0.26], [0.2, -0.18], [0.26, 0.22]]), ink); rect(-0.245, 0.1, 0.49, 0.09, second); }
  else if (kind === "record") { disc(0, 0, 0.46, "#16130f"); for (const r of [0.38, 0.3]) { g.beginPath(); g.arc(x, y, r * s, 0, 7); g.strokeStyle = "#4a443c"; g.lineWidth = s * 0.012; g.stroke(); } disc(0, 0, 0.17, ink); disc(0, 0, 0.03, second); }
  else if (kind === "mic") { rect(-0.025, -0.2, 0.05, 0.62, ink); rect(-0.2, 0.42, 0.4, 0.05, ink); shape(g, at([[-0.13, -0.46], [0.13, -0.46], [0.13, -0.18], [0, -0.12], [-0.13, -0.18]]), second); for (const b of [-0.4, -0.33, -0.26]) rect(-0.13, b, 0.26, 0.02, ink); }
  else if (kind === "bus" || kind === "truck") { const bus = kind === "bus"; shape(g, at(bus ? [[-0.5, -0.24], [0.42, -0.24], [0.5, -0.12], [0.5, 0.22], [-0.5, 0.22]] : [[-0.5, 0], [-0.06, 0], [-0.02, -0.24], [0.2, -0.24], [0.3, 0], [0.5, 0.05], [0.5, 0.22], [-0.5, 0.22]]), ink); if (bus) for (const a of [-0.42, -0.24, -0.06, 0.12, 0.3]) rect(a, -0.15, 0.13, 0.13, second); else rect(0.02, -0.18, 0.16, 0.16, second); for (const a of [-0.28, 0.28]) { disc(a, 0.23, 0.11, "#1b1713"); disc(a, 0.23, 0.045, second); } }
  else if (kind === "star") shape(g, Array.from({ length: 10 }, (_, i): Pt => { const r = (i % 2 ? 0.2 : 0.48) * s, a = (i / 10) * Math.PI * 2; return [x + Math.sin(a) * r, y - Math.cos(a) * r]; }), ink);
  else if (kind === "horseshoe") { g.beginPath(); g.arc(x, y - 0.04 * s, 0.3 * s, 2.5, Math.PI * 2 + 0.64); g.strokeStyle = ink; g.lineWidth = s * 0.15; g.lineCap = "butt"; g.stroke(); for (let i = 0; i < 7; i++) { const a = 2.7 + i * 0.68; disc(Math.cos(a) * 0.3, -0.04 + Math.sin(a) * 0.3, 0.02, second); } }
  else if (kind === "note") { disc(-0.18, 0.3, 0.13, ink); disc(0.2, 0.22, 0.13, ink); rect(-0.09, -0.4, 0.05, 0.7, ink); rect(0.29, -0.46, 0.05, 0.68, ink); shape(g, at([[-0.09, -0.4], [0.34, -0.48], [0.34, -0.32], [-0.09, -0.24]]), ink); }
  else if (kind === "moon") { disc(0, 0, 0.4, ink); disc(0.16, -0.08, 0.34, second); }
  else if (kind === "chair") { rect(-0.2, -0.42, 0.05, 0.86, ink); rect(0.15, -0.42, 0.05, 0.86, ink); for (const b of [-0.4, -0.26, -0.12]) rect(-0.2, b, 0.4, 0.06, ink); shape(g, at([[-0.24, 0.04], [0.24, 0.04], [0.28, 0.14], [-0.28, 0.14]]), second); }
  else if (kind === "bottle") { shape(g, at([[-0.06, -0.48], [0.06, -0.48], [0.06, -0.2], [0.14, -0.08], [0.14, 0.46], [-0.14, 0.46], [-0.14, -0.08], [-0.06, -0.2]]), ink); rect(-0.13, 0.04, 0.26, 0.22, second); }
  else if (kind === "sandwich") { shape(g, at([[-0.44, -0.04], [-0.4, -0.26], [0, -0.34], [0.4, -0.26], [0.44, -0.04]]), "#d99a4a", true); shape(g, at([[-0.48, -0.02], [0.48, -0.06], [0.44, 0.08], [-0.44, 0.1]]), "#d98a86"); rect(-0.42, 0.08, 0.84, 0.05, "#f2c445"); shape(g, at([[-0.44, 0.13], [0.44, 0.13], [0.38, 0.28], [-0.38, 0.28]]), "#c98438"); }
  else { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i / 5) * Math.PI * 2; g.beginPath(); g.ellipse(x + Math.cos(a) * 0.22 * s, y + Math.sin(a) * 0.22 * s, 0.22 * s, 0.13 * s, a, 0, 7); g.fillStyle = ink; g.fill(); } disc(0, 0.05, 0.1, second); }
}

// ---------------------------------------------------------------- surfaces
const hsl = (h: number, s: number, l: number): string => `hsl(${h},${s}%,${l}%)`;
export const planks = (n: number, [h, s, l]: readonly [number, number, number], spread = 7, wear = 0.2, seed = 5): Picture => ({ w: 768, h: 768, draw: (g, w, hh) => {
  const r = dice(seed), bw = w / n;
  for (let i = 0; i < n; i++) { let y = -r() * hh * 0.6; while (y < hh) { const len = hh * (0.4 + r() * 0.5); g.fillStyle = hsl(h + r() * 6 - 3, s, l + (r() - 0.5) * spread * 2); g.fillRect(i * bw, y, bw, len); for (let k = 0; k < 9; k++) { g.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.1})`; g.fillRect(i * bw + r() * bw, y, 1.5, len); } g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(i * bw, y, bw, 2.5); y += len; } g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(i * bw, 0, 2.5, hh); }
  for (let i = 0; i < 90 * wear * 5; i++) { g.fillStyle = r() > 0.5 ? `rgba(255,235,205,${0.03 + r() * 0.06})` : `rgba(0,0,0,${0.05 + r() * 0.12})`; g.beginPath(); g.ellipse(r() * w, r() * hh, 4 + r() * 46, 2 + r() * 14, r() * 3, 0, 7); g.fill(); }
} });
export const bricks = ([h, s, l]: readonly [number, number, number], mortar: string, wash = 0): Picture => ({ w: 768, h: 768, draw: (g, w, hh) => {
  const r = dice(11), rows = 28, cols = 10, bh = hh / rows, bw = w / cols; g.fillStyle = mortar; g.fillRect(0, 0, w, hh);
  for (let j = 0; j < rows; j++) for (let i = -1; i < cols; i++) { const k = dice(1 + ((i + cols) % cols) * 31 + j * 977); k(); g.fillStyle = hsl(h + k() * 10 - 5, s, l + k() * 14 - 7); const x = (i + (j % 2) / 2) * bw; g.fillRect(x + 2.5, j * bh + 2.5, bw - 5, bh - 5); }
  for (let i = 0; i < wash; i++) { g.fillStyle = `rgba(240,228,214,${0.04 + r() * 0.1})`; g.beginPath(); g.ellipse(80 + r() * (w - 160), 60 + r() * (hh - 120), 20 + r() * 80, 12 + r() * 48, 0, 0, 7); g.fill(); }
} });
/** Grooved boards painted once a decade, with what people have scratched into them. */
export const beadboard = (paint: string, groove: string, scratch: string, words: readonly string[]): Picture => ({ w: 896, h: 448, draw: (g, w, h) => {
  const r = dice(21); g.fillStyle = paint; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 56) { g.fillStyle = groove; g.fillRect(x, 0, 4, h); g.fillStyle = "rgba(255,255,255,.09)"; g.fillRect(x + 4, 0, 3, h); }
  for (const [i, q] of words.entries()) { g.save(); g.translate(90 + (i % 5) * 178, 70 + Math.floor(i / 5) * 105 + r() * 26); g.rotate(r() * 0.4 - 0.2); g.globalAlpha = 0.65; text(g, q, 0, 0, 26 + r() * 12, 170, scratch, SCRIPT, "normal"); g.restore(); }
} });
export const tin = (light: string, dark: string): Picture => ({ w: 448, h: 448, draw: (g, w, h) => { g.fillStyle = light; g.fillRect(0, 0, w, h); g.strokeStyle = dark; for (const [q, lw] of [[6, 8], [34, 4], [52, 3]] as const) { g.lineWidth = lw; g.strokeRect(q, q, w - 2 * q, h - 2 * q); } g.lineWidth = 6; for (const r of [130, 92, 40]) { g.beginPath(); g.arc(w / 2, h / 2, r, 0, 7); g.stroke(); } for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.beginPath(); g.ellipse(w / 2 + Math.cos(a) * 66, h / 2 + Math.sin(a) * 66, 24, 11, a, 0, 7); g.stroke(); } } });

const PAPERS = ["#d9cbb0", "#c4ad88", "#b0a596", "#cfc6bb", "#a08c72", "#8f8f92", "#7d5a86", "#4f7478", "#b98a3c", "#a8564a"] as const, FRAMES = ["#1b1512", "#3a2416", "#6b4a24", "#8a6a2f", "#241b2b", "#c7a24a"] as const, INKS = ["#3d2a1f", "#5a2f22", "#2d3a44", "#4a3558", "#6b4a2a", "#7a2620"] as const;
/** One framed picture: a sepia print of a thing, a line under it, and somebody's name across it in marker. */
export function framedPrint(g: Ctx, x: number, y: number, w: number, h: number, r: () => number, words: readonly string[], kinds: readonly Icon[] = ICONS): void {
  const pick = <T,>(l: readonly T[]): T => l[Math.floor(r() * l.length)]!, e = Math.max(5, Math.min(w, h) * 0.05), paper = pick(PAPERS), ink = pick(INKS);
  g.fillStyle = "rgba(0,0,0,.45)"; g.fillRect(x + 5, y + 6, w, h); g.fillStyle = pick(FRAMES); g.fillRect(x, y, w, h); g.fillStyle = pick(["#e6dfd0", "#d8cdb8", "#e6dfd0", "#2a2226", "#c9b48c", "#4a2f58"]); g.fillRect(x + e, y + e, w - 2 * e, h - 2 * e); const m = e * (1.4 + r()), px = x + e + m, py = y + e + m, pw = w - 2 * (e + m), ph = h - 2 * (e + m);
  const sky = g.createLinearGradient(0, py, 0, py + ph); sky.addColorStop(0, paper); sky.addColorStop(1, r() > 0.5 ? "#6f5d4a" : "#4d4650"); g.fillStyle = sky; g.fillRect(px, py, pw, ph); g.save(); g.beginPath(); g.rect(px, py, pw, ph); g.clip();
  const s = Math.min(pw, ph) * 0.72; if (r() > 0.2) { g.fillStyle = "rgba(60,40,25,.35)"; g.fillRect(px, py + ph * 0.8, pw, ph * 0.2); } icon(g, pick(kinds), px + pw / 2, py + ph * 0.45, s, ink, paper);
  if (r() > 0.35 && pw > 60) { const ty = py + ph - Math.min(ph * 0.11, 16); text(g, pick(words), px + pw / 2, ty, Math.min(ph * 0.12, 21), pw * 0.94, "#2a1d15", SANS); }
  if (r() > 0.4) { g.strokeStyle = pick(["#1f2f6b", "#17130f", "#6b1f5a"]); g.lineWidth = Math.max(1.4, s * 0.014); g.beginPath(); let sx = px + pw * 0.14, sy = py + ph * (0.55 + r() * 0.15); g.moveTo(sx, sy); for (let i = 0; i < 9; i++) { const nx = sx + pw * 0.08, ny = sy - (r() - 0.4) * ph * 0.07; g.quadraticCurveTo(sx + pw * 0.02, sy - ph * (r() * 0.16), nx, ny); sx = nx; sy = ny; } g.stroke(); }
  g.restore(); g.fillStyle = "rgba(255,255,255,.1)"; g.beginPath(); g.moveTo(x + e, y + e); g.lineTo(x + w * 0.45, y + e); g.lineTo(x + e, y + h * 0.6); g.fill();
}
/** A wall nobody can see any more: frames edge to edge in rows, repeating sideways and upward without a seam. */
export const pictureWall = (back: string, seed: number, words: readonly string[], kinds: readonly Icon[] = ICONS, rows: readonly number[] = [0.27, 0.21, 0.29, 0.23]): Picture => ({ w: 1024, h: 1024, draw: (g, w, h) => {
  const r = dice(seed); g.fillStyle = back; g.fillRect(0, 0, w, h); let y = 0;
  for (const share of rows) { const rh = share * h; let x = 0; while (x < w - 1) { let fw = rh * ([0.72, 0.8, 1.05, 1.32, 0.9][Math.floor(r() * 5)]!); if (w - x - fw < rh * 0.6) fw = w - x; const fh = rh * (0.86 + r() * 0.1), gap = 5 + r() * 5; if (r() > 0.62) { const up = 0.42 + r() * 0.2; framedPrint(g, x + gap, y + (rh - fh) / 2, fw - 2 * gap, fh * up - gap, r, words, kinds); framedPrint(g, x + gap, y + (rh - fh) / 2 + fh * up + gap, fw - 2 * gap, fh * (1 - up) - gap, r, words, kinds); } else framedPrint(g, x + gap, y + (rh - fh) / 2, fw - 2 * gap, fh, r, words, kinds); x += fw; } y += rh; }
} });
/** Lines of marker on a dark ceiling. */
export const scribbles = (back: string, inks: readonly string[], words: readonly string[]): Picture => ({ w: 768, h: 768, draw: (g, w, h) => {
  const r = dice(77); g.fillStyle = back; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 128) { g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(x, 0, 5, h); }
  for (let i = 0; i < 64; i++) { g.save(); g.translate(70 + r() * (w - 140), 24 + (i / 64) * (h - 48)); g.rotate((r() - 0.5) * 0.9); g.globalAlpha = 0.4 + r() * 0.45; text(g, words[i % words.length]!, 0, 0, 20 + r() * 26, 190, inks[i % inks.length]!, SCRIPT, "normal"); g.restore(); }
} });

// ---------------------------------------------------------------- signs
export interface SignLine { t: string; size?: number; color?: string; font?: string }
/** A painted board with lines of lettering and perhaps a picture beside them. */
export const board = (w: number, h: number, bg: string, edge: string, lines: readonly SignLine[], ink: string, pic?: { kind: Icon; ink: string; second: string }): Picture => ({ w, h, draw: (g) => {
  const m = Math.min(w, h); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = edge; g.lineWidth = Math.max(4, m * 0.022); g.strokeRect(m * 0.035, m * 0.035, w - m * 0.07, h - m * 0.07); const left = pic ? h * 0.78 : 0; if (pic) icon(g, pic.kind, h * 0.46, h / 2, h * 0.68, pic.ink, pic.second);
  const sum = lines.reduce((n, l) => n + (l.size ?? 1), 0); let y = h * 0.09; for (const l of lines) { const lh = ((l.size ?? 1) / sum) * h * 0.82; text(g, l.t, left + (w - left) / 2, y + lh * 0.54, lh * 0.8, (w - left) * 0.82, l.color ?? ink, l.font ?? SLAB); y += lh; }
} });
/** Neon lettering on black, with a border tube. */
export const neonSign = (w: number, h: number, lines: readonly SignLine[], color: string, border?: string, pic?: (g: Ctx, w: number, h: number) => void): Picture => ({ w, h, draw: (g) => {
  g.fillStyle = "#120c12"; g.fillRect(0, 0, w, h); if (border) tube(g, [[h * 0.07, h * 0.07], [w - h * 0.07, h * 0.07], [w - h * 0.07, h * 0.93], [h * 0.07, h * 0.93]], border, h * 0.025, true); pic?.(g, w, h);
  const sum = lines.reduce((n, l) => n + (l.size ?? 1), 0); let y = h * 0.13; for (const l of lines) { const lh = ((l.size ?? 1) / sum) * h * 0.74; neon(g, l.t, w / 2, y + lh * 0.52, lh * 0.74, w * 0.84, l.color ?? color, l.font ?? SCRIPT); y += lh; }
} });
/** The exit light every bar has to have. */
export const exitSign: Picture = { w: 260, h: 116, draw: (g, w, h) => { g.fillStyle = "#1b0d0d"; g.fillRect(0, 0, w, h); neon(g, "EXIT", w / 2, h * 0.54, h * 0.72, w * 0.84, "#ff4538", SANS); } };
export const rugPrint = (a: string, b: string, c: string): Picture => ({ w: 512, h: 320, draw: (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); for (const [q, k] of [[14, b], [34, c], [46, a]] as const) { g.fillStyle = k; g.fillRect(q, q, w - 2 * q, h - 2 * q); } for (let i = 0; i < 5; i++) for (const [s, k] of [[62, b], [40, c], [18, a]] as const) { const x = 86 + i * 85, y = h / 2; g.fillStyle = k; g.beginPath(); g.moveTo(x, y - s * 1.4); g.lineTo(x + s * 0.7, y); g.lineTo(x, y + s * 1.4); g.lineTo(x - s * 0.7, y); g.fill(); } } });
