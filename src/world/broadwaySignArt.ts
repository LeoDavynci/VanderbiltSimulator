// Paints one Broadway sign on a canvas: a board or a shape (guitar, boot, bird, pig, arrow, oval), its lettering and its neon. Called twice per
// sign, once in paint for the day texture and once in light on black for the night one. Plain lettering, no logos.
import type { Sign, SignFont } from "../../shared/broadway/kit";
import { paintPiece } from "./broadwaySignPieces";

type G = CanvasRenderingContext2D;
export const FAMILY: Readonly<Record<SignFont, string>> = {
  west: '400 PXpx "Sign west", Rockwell, Georgia, serif', script: '400 PXpx "Sign script", "Brush Script MT", cursive', slab: '400 PXpx "Sign slab", Rockwell, Georgia, serif',
  tall: '700 PXpx "Sign tall", Impact, sans-serif', sans: '900 PXpx Barlow, "Arial Black", Impact, sans-serif',
};
/** The sign lettering, loaded before the first sign is painted. Without it the fallbacks above are used. */
export async function loadSignFonts(): Promise<void> {
  if (typeof FontFace === "undefined") return;
  await Promise.allSettled((["west", "script", "slab", "tall"] as const).map(async (f) => { document.fonts.add(await new FontFace(`Sign ${f}`, `url("/fonts/sign-${f}.woff2")`).load()); }));
  await document.fonts.load('900 20px "Barlow"').catch(() => undefined);
}

/** Outline of a shape in a unit box, x and y from 0 to 1, y down. */
function trace(g: G, shape: Sign["shape"], w: number, h: number): void {
  const P = (x: number, y: number): [number, number] => [x * w, y * h];
  g.beginPath();
  switch (shape) {
    case "oval": g.ellipse(w / 2, h / 2, w * 0.49, h * 0.49, 0, 0, Math.PI * 2); break;
    case "guitar": { // neck up, body down
      const n = 0.075;
      g.moveTo(...P(0.5 - n * 1.7, 0.01)); g.lineTo(...P(0.5 + n * 1.7, 0.01)); g.lineTo(...P(0.5 + n * 1.5, 0.1)); g.lineTo(...P(0.5 + n, 0.12)); g.lineTo(...P(0.5 + n, 0.36));
      g.bezierCurveTo(...P(0.92, 0.34), ...P(0.98, 0.5), ...P(0.8, 0.58)); g.bezierCurveTo(...P(0.78, 0.62), ...P(1.0, 0.66), ...P(0.98, 0.82)); g.bezierCurveTo(...P(0.96, 1.0), ...P(0.62, 0.99), ...P(0.5, 0.99));
      g.bezierCurveTo(...P(0.38, 0.99), ...P(0.04, 1.0), ...P(0.02, 0.82)); g.bezierCurveTo(...P(0, 0.66), ...P(0.22, 0.62), ...P(0.2, 0.58)); g.bezierCurveTo(...P(0.02, 0.5), ...P(0.08, 0.34), ...P(0.5 - n, 0.36));
      g.lineTo(...P(0.5 - n, 0.12)); g.lineTo(...P(0.5 - n * 1.5, 0.1)); break;
    }
    case "boot":
      g.moveTo(...P(0.16, 0.05)); g.quadraticCurveTo(...P(0.4, 0.13), ...P(0.68, 0.03)); g.lineTo(...P(0.66, 0.5)); g.bezierCurveTo(...P(0.68, 0.66), ...P(0.98, 0.7), ...P(0.98, 0.88)); g.lineTo(...P(0.97, 0.95)); g.lineTo(...P(0.42, 0.95));
      g.lineTo(...P(0.36, 0.88)); g.lineTo(...P(0.34, 0.98)); g.lineTo(...P(0.1, 0.98)); g.lineTo(...P(0.09, 0.8)); g.bezierCurveTo(...P(0.05, 0.6), ...P(0.2, 0.4), ...P(0.16, 0.05)); break;
    case "arrow": g.moveTo(...P(0.04, 0.02)); g.lineTo(...P(0.96, 0.02)); g.lineTo(...P(0.96, 0.84)); g.lineTo(...P(0.5, 0.99)); g.lineTo(...P(0.04, 0.84)); break;
    case "pig":
      g.moveTo(...P(0.06, 0.42)); g.bezierCurveTo(...P(0.05, 0.22), ...P(0.3, 0.16), ...P(0.62, 0.2)); g.lineTo(...P(0.72, 0.1)); g.lineTo(...P(0.8, 0.22)); g.bezierCurveTo(...P(0.92, 0.26), ...P(0.98, 0.34), ...P(0.98, 0.42)); g.lineTo(...P(0.99, 0.52));
      g.lineTo(...P(0.88, 0.55)); g.bezierCurveTo(...P(0.86, 0.68), ...P(0.8, 0.74), ...P(0.78, 0.76)); g.lineTo(...P(0.78, 0.96)); g.lineTo(...P(0.66, 0.96)); g.lineTo(...P(0.64, 0.8)); g.lineTo(...P(0.34, 0.8)); g.lineTo(...P(0.32, 0.96)); g.lineTo(...P(0.2, 0.96)); g.lineTo(...P(0.18, 0.76)); g.bezierCurveTo(...P(0.08, 0.7), ...P(0.05, 0.55), ...P(0.06, 0.42)); break;
    case "bird":
      g.moveTo(...P(0.3, 0.12)); g.bezierCurveTo(...P(0.45, 0.0), ...P(0.8, 0.02), ...P(0.82, 0.18)); g.lineTo(...P(0.98, 0.26)); g.quadraticCurveTo(...P(0.94, 0.36), ...P(0.8, 0.32)); g.bezierCurveTo(...P(0.94, 0.5), ...P(0.9, 0.7), ...P(0.66, 0.78)); g.lineTo(...P(0.54, 0.99)); g.lineTo(...P(0.34, 0.97)); g.lineTo(...P(0.4, 0.78)); g.bezierCurveTo(...P(0.04, 0.7), ...P(0.06, 0.3), ...P(0.3, 0.12)); break;
    case "pick": g.moveTo(...P(0.5, 0.99)); g.bezierCurveTo(...P(0.3, 0.9), ...P(-0.06, 0.42), ...P(0.04, 0.16)); g.bezierCurveTo(...P(0.12, 0.0), ...P(0.88, 0.0), ...P(0.96, 0.16)); g.bezierCurveTo(...P(1.06, 0.42), ...P(0.7, 0.9), ...P(0.5, 0.99)); break;
    case "record": g.arc(w / 2, h / 2, Math.min(w, h) * 0.49, 0, Math.PI * 2); break;
    default: { const r = Math.min(w, h) * (shape === "marquee" ? 0.02 : 0.07); g.roundRect(w * 0.01, h * 0.01, w * 0.98, h * 0.98, r); }
  }
  g.closePath();
}

/** Where the lettering goes, as shares of the box. */
const ROOM: Partial<Record<NonNullable<Sign["shape"]>, readonly [number, number, number, number]>> = { guitar: [0.1, 0.42, 0.9, 0.95], boot: [0.2, 0.16, 0.66, 0.62], pig: [0.14, 0.3, 0.86, 0.74], bird: [0.2, 0.3, 0.84, 0.7], arrow: [0.1, 0.05, 0.9, 0.84], oval: [0.12, 0.2, 0.88, 0.8], pick: [0.16, 0.12, 0.84, 0.62], bigG: [0.3, 0.05, 0.97, 0.96] };

/** The lettering of line i: the sign's own choice, else handwriting for script boards and names in small letters, narrow type for small print. */
export function fontOf(sign: Sign, i: number): SignFont {
  const line = sign.lines[i] ?? "";
  return sign.fonts?.[i] ?? (i > 0 && /[a-z]/.test(line) && !sign.font ? "tall" : sign.font ?? (sign.shape === "script" || /^[A-Z][a-z]/.test(line) ? "script" : "sans"));
}

function lettering(g: G, sign: Sign, w: number, h: number, color: (line: number) => string, glow: string | null): void {
  const [x0, y0, x1, y1] = ROOM[sign.shape ?? "board"] ?? [0.05, 0.07, 0.95, 0.93], bw = (x1 - x0) * w, bh = (y1 - y0) * h;
  g.textAlign = "center"; g.textBaseline = "middle";
  const put = (text: string, x: number, y: number, px: number, room: number, i: number, font: SignFont): void => {
    const set = (size: number): number => { g.font = FAMILY[font].replace("PX", size.toFixed(1)); return Math.max(1, g.measureText(text).width); };
    let size = px, wide = set(size);
    if (room / wide < 0.8) { size *= room / wide / 0.8; wide = set(size); } // squeeze a line a little, then make it smaller rather than thin
    g.save(); g.translate(x, y); g.scale(Math.min(1, room / wide), 1);
    if (glow) { g.shadowColor = sign.inks?.[i] ?? glow; g.shadowBlur = size * 0.35; }
    else if (size > 9) { g.fillStyle = "rgba(0,0,0,0.5)"; g.fillText(text, size * 0.045, size * 0.06); } // letters stand off the board
    g.fillStyle = color(i); g.fillText(text, 0, 0);
    if (glow) { g.fillText(text, 0, 0); if (font === "script" || sign.neon! >= 1) { g.shadowBlur = 0; g.lineWidth = Math.max(0.8, size * 0.03); g.strokeStyle = "rgba(255,255,255,0.75)"; g.strokeText(text, 0, 0); } }
    g.restore();
  };
  const GAP = 0.55; // between two words, as a share of a letter
  if (sign.stacked) { // one letter over another, words side by side when there are two
    const cols = sign.lines.length, cw = bw / cols;
    sign.lines.forEach((line, c) => { const words = line.trim().split(/\s+/), chars = [...words.join("")], step = bh / (chars.length + GAP * (words.length - 1)), gaps = words.flatMap((q, k) => [...q].map(() => k * GAP)); chars.forEach((ch, i) => put(ch, x0 * w + cw * (c + 0.5), y0 * h + step * (i + gaps[i]! + 0.52), Math.min(step * 0.94, cw * 1.05), cw * 0.88, c, sign.font ?? "sans")); });
    return;
  }
  const weight = sign.lines.map((l, i) => sign.sizes?.[i] ?? (i > 0 && /[a-z]/.test(l) ? 0.55 : 1)), sum = weight.reduce((a, b) => a + b, 0);
  let y = y0 * h;
  sign.lines.forEach((line, i) => { const lh = (bh * weight[i]!) / sum; put(line, (x0 + (x1 - x0) / 2) * w, y + lh * 0.53, lh * (sign.shape === "letters" ? 1.05 : 0.88), bw, i, fontOf(sign, i)); y += lh; });
}

function bulbs(g: G, w: number, h: number, lit: boolean): void {
  const pitch = Math.max(9, Math.min(w, h) * 0.085), r = pitch * 0.24, inset = pitch * 0.55;
  const spot = (x: number, y: number): void => { if (lit) { g.shadowColor = "#ffd98a"; g.shadowBlur = r * 3; } g.fillStyle = lit ? "#fff0c4" : "#f6e2ae"; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.shadowBlur = 0; };
  for (let x = inset; x <= w - inset + 1; x += (w - 2 * inset) / Math.round((w - 2 * inset) / pitch)) { spot(x, inset); spot(x, h - inset); }
  for (let y = inset; y <= h - inset + 1; y += (h - 2 * inset) / Math.round((h - 2 * inset) / pitch)) { spot(inset, y); spot(w - inset, y); }
}

/** Neon outline of a guitar beside the words, and the strings on one that is a guitar. */
function extras(g: G, sign: Sign, w: number, h: number, color: string, lw: number): void {
  g.strokeStyle = color; g.lineWidth = lw; g.lineJoin = "round";
  if (sign.shape === "bigG") { g.save(); g.translate(w * 0.015, h * 0.12); trace(g, "guitar", w * 0.31, h * 0.84); const wood = g.createLinearGradient(0, 0, 0, h * 0.84); wood.addColorStop(0.3, "#f0b23a"); wood.addColorStop(1, "#c8321f"); g.fillStyle = wood; g.fill(); g.strokeStyle = "#ffd76a"; g.stroke(); g.restore(); g.strokeStyle = color; }
  if (sign.shape === "guitar") { for (const x of [0.475, 0.5, 0.525]) { g.beginPath(); g.moveTo(w * x, h * 0.03); g.lineTo(w * x, h * 0.4); g.lineWidth = lw * 0.4; g.stroke(); } }
  if (sign.shape === "boot") { g.lineWidth = lw * 0.7; g.beginPath(); g.moveTo(w * 0.24, h * 0.66); g.quadraticCurveTo(w * 0.42, h * 0.74, w * 0.6, h * 0.64); g.stroke(); }
  if (sign.shape === "pig" || sign.shape === "bird") { g.beginPath(); g.arc(w * (sign.shape === "pig" ? 0.82 : 0.62), h * (sign.shape === "pig" ? 0.34 : 0.17), Math.max(2, w * 0.018), 0, Math.PI * 2); g.fillStyle = color; g.fill(); }
}

/** A facet of curtain wall: panes in cool blues by day, some of them lit at night. */
function curtain(g: G, sign: Sign, w: number, h: number, night: boolean): void {
  const cols = 5, rows = 9, cw = w / cols, rh = h / rows, r = (i: number, j: number): number => { const v = Math.sin(i * 12.9 + j * 78.2) * 43758.5; return v - Math.floor(v); };
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const k = r(i, j), band = j % 3 === 2; // every third row is the floor between two storeys
    if (night) { g.fillStyle = band ? "#0b1420" : k > 0.42 ? `rgba(255,${200 + Math.round(30 * k)},${130 + Math.round(40 * k)},${0.35 + 0.5 * k})` : "#142436"; }
    else g.fillStyle = band ? "#31475a" : `rgb(${30 + Math.round(26 * k)},${62 + Math.round(34 * k)},${96 + Math.round(42 * k)})`;
    g.fillRect(i * cw, j * rh, cw + 1, rh + 1);
    if (!night && !band && k > 0.55) { g.fillStyle = "rgba(190,215,235,0.16)"; g.beginPath(); g.moveTo(i * cw, j * rh); g.lineTo(i * cw + cw * 0.7, j * rh); g.lineTo(i * cw, j * rh + rh * 0.9); g.fill(); }
  }
  g.strokeStyle = night ? "rgba(120,140,160,0.25)" : sign.ink; g.lineWidth = Math.max(1.5, w * 0.012);
  g.beginPath(); for (let i = 0; i <= cols; i++) { g.moveTo(i * cw, 0); g.lineTo(i * cw, h); } g.stroke();
  g.globalAlpha = 0.55; g.beginPath(); for (let j = 0; j <= rows; j++) { g.moveTo(0, j * rh); g.lineTo(w, j * rh); } g.stroke(); g.globalAlpha = 1;
}

export function paintSign(g: G, sign: Sign, w: number, h: number, night: boolean): void {
  const clear = sign.bg === "transparent", tube = sign.tube, power = sign.neon ?? 0, lw = Math.max(2, Math.min(w, h) * 0.028);
  if (sign.art) return paintPiece(g, sign.art, w, h, night, !!sign.flip);
  if (sign.shape === "curtain") return curtain(g, sign, w, h, night);
  g.save();
  if (!night) {
    if (!clear) { trace(g, sign.shape, w, h); g.fillStyle = sign.bg; g.fill(); g.save(); g.clip(); const sheen = g.createLinearGradient(0, 0, 0, h); sheen.addColorStop(0, "rgba(255,255,255,0.13)"); sheen.addColorStop(0.5, "rgba(255,255,255,0)"); sheen.addColorStop(1, "rgba(0,0,0,0.18)"); g.fillStyle = sheen; g.fillRect(0, 0, w, h); g.restore(); }
    if (!clear) { trace(g, sign.shape, w, h); g.strokeStyle = tube ?? sign.ink; g.globalAlpha = tube ? 0.9 : 0.5; g.lineWidth = lw; g.save(); g.clip(); g.lineWidth = lw * 2.4; g.stroke(); g.restore(); g.globalAlpha = 1; }
    extras(g, sign, w, h, tube ?? sign.ink, lw);
    lettering(g, sign, w, h, (i) => sign.inks?.[i] ?? sign.ink, null);
    if (sign.bulbs) bulbs(g, w, h, false);
  } else if (power > 0) {
    g.globalAlpha = Math.min(1, power);
    if (!clear) { trace(g, sign.shape, w, h); g.fillStyle = sign.bg; g.globalAlpha = 0.22 * Math.min(1, power); g.fill(); g.globalAlpha = Math.min(1, power); }
    if (tube && !clear) { g.save(); trace(g, sign.shape, w, h); g.clip(); trace(g, sign.shape, w, h); g.shadowColor = tube; g.shadowBlur = lw * 5; g.strokeStyle = tube; g.lineWidth = lw * 2.6; g.stroke(); g.stroke(); g.strokeStyle = "rgba(255,255,255,0.65)"; g.lineWidth = lw * 0.8; g.shadowBlur = 0; g.stroke(); g.restore(); }
    if (tube) extras(g, sign, w, h, tube, lw);
    lettering(g, sign, w, h, (i) => sign.inks?.[i] ?? (tube && i === 1 && !sign.stacked ? tube : sign.ink), tube ?? sign.ink);
    if (sign.bulbs) bulbs(g, w, h, true);
  }
  g.restore();
}
