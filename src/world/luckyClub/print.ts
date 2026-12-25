// Signs on one picture: neon words on nothing, painted boards, and a few drawings in glowing tube. The sheet is for any club; the words here are
// the ones of the Lucky Bastard Saloon.
import { CONFIG } from "../../core/config";

type Ctx = CanvasRenderingContext2D;
type Font = "west" | "script" | "slab" | "tall";
const FAMILY: Readonly<Record<Font, string>> = { west: '"Sign west", Rockwell, Georgia, serif', script: '"Sign script", "Brush Script MT", cursive', slab: '"Sign slab", Rockwell, Georgia, serif', tall: '"Sign tall", "Arial Narrow", sans-serif' };
export interface Art { size: readonly [number, number]; lines: readonly string[]; ink: string; bg?: string; font: Font; small?: readonly number[]; draw?: "longhorn" | "horseshoe" }
const LUCKY = {
  bootCheck: { size: [620, 150], lines: ["BOOT CHECK"], ink: "#ffb347", font: "west" },
  bootNote: { size: [420, 150], lines: ["we keep the left one", "so you come back"], ink: "#2a1710", bg: "#f2e2bd", font: "script" },
  tunnel: { size: [620, 160], lines: ["THIS WAY TO", "BAD DECISIONS"], ink: "#ff5fb0", font: "tall", small: [0.6, 1] },
  rules: { size: [520, 640], lines: ["HOUSE RULES", "1. No line dancing in the line", "2. Hats may enter before you do", "3. The bull is always right", "4. Fog is not a hiding place", "5. Tip your DJ. Do not tip the boot", "6. Last one out feeds the horse"], ink: "#fff1d0", bg: "#331320", font: "slab", small: [1.5, 1, 1, 1, 1, 1, 1] },
  watering: { size: [760, 150], lines: ["THE WATERING HOLE"], ink: "#5fe0ff", font: "west" }, trough: { size: [760, 150], lines: ["LAST CHANCE TROUGH"], ink: "#ff8a3c", font: "west" }, ponyBar: { size: [420, 150], lines: ["Pony Up"], ink: "#ffd35a", font: "script" },
  ponies: { size: [760, 220], lines: ["VERY IMPORTANT", "PONIES"], ink: "#ffd35a", font: "slab", small: [0.6, 1] },
  bull: { size: [560, 220], lines: ["SIR LOIN", "8 seconds or your deposit"], ink: "#ff4f4f", font: "west", small: [1, 0.5] }, bullBoard: { size: [420, 320], lines: ["LEADERBOARD", "1. SIR LOIN   9,412", "2. EVERYONE ELSE   0"], ink: "#ffd35a", bg: "#170d12", font: "tall", small: [0.9, 1, 1] },
  yee: { size: [480, 300], lines: ["YEE"], ink: "#ff4fa3", font: "slab" }, haw: { size: [480, 300], lines: ["HAW"], ink: "#5fe0ff", font: "slab" }, luck: { size: [900, 170], lines: ["LUCK NOT INCLUDED"], ink: "#ffb347", font: "tall" },
  dj: { size: [620, 110], lines: ["DJ HEEL TOE"], ink: "#fff4d8", font: "west" }, out: { size: [520, 120], lines: ["BROADWAY", "daylight, possibly"], ink: "#7dffa0", font: "tall", small: [1, 0.6] }, up: { size: [420, 120], lines: ["UP TO THE PONIES"], ink: "#ffd35a", font: "tall" },
  pokes: { size: [360, 110], lines: ["COWPOKES"], ink: "#ffcf8a", font: "slab" }, folk: { size: [360, 110], lines: ["COWFOLK"], ink: "#ff9ccd", font: "slab" }, wash: { size: [420, 160], lines: ["wash your hands", "and your lasso"], ink: "#2a1710", bg: "#f2e2bd", font: "script" },
  drinks: { size: [440, 520], lines: ["TONIGHT", "Mooscow Mule  $19", "Hay Old Fashioned  $21", "Bronco Spritz  $18", "Tap water  $4", "Tap water, disco  $11"], ink: "#fff1d0", bg: "#16202a", font: "slab", small: [1.4, 1, 1, 1, 1, 1] },
  longhorn: { size: [700, 360], lines: [], ink: "#ff8a3c", font: "slab", draw: "longhorn" }, horseshoe: { size: [320, 360], lines: [], ink: "#5fe0ff", font: "slab", draw: "horseshoe" },
} as const satisfies Record<string, Art>;
export interface SignSheet<K extends string = string> { size: number; /** Where each sign is on the sheet: x, y, width, height. */ place: Readonly<Record<K, readonly [number, number, number, number]>>; paint: (g: Ctx) => void }
/** Packs signs in rows, tallest first, and says how to paint them. */
export function signSheet<K extends string>(signs: Readonly<Record<K, Art>>, size: number): SignSheet<K> {
  const place = {} as Record<K, readonly [number, number, number, number]>; let x = 0, y = 0, tall = 0;
  for (const [k, a] of (Object.entries(signs) as [K, Art][]).sort((p, q) => q[1].size[1] - p[1].size[1])) { if (x + a.size[0] > size) { x = 0; y += tall + 8; tall = 0; } place[k] = [x, y, a.size[0], a.size[1]]; x += a.size[0] + 8; tall = Math.max(tall, a.size[1]); }
  return { size, place, paint: (g) => paintSigns(g, signs, place) };
}

function tube(g: Ctx, color: string, width: number): void { g.lineCap = g.lineJoin = "round"; g.shadowColor = color; g.shadowBlur = width * 2.2; g.strokeStyle = color; g.lineWidth = width; g.stroke(); g.stroke(); g.shadowBlur = 0; g.strokeStyle = "rgba(255,255,255,.88)"; g.lineWidth = width * 0.36; g.stroke(); }
function longhorn(g: Ctx, x: number, y: number, w: number, h: number, ink: string): void {
  const at = (p: number, q: number): [number, number] => [x + p * w, y + q * h];
  g.beginPath(); g.moveTo(...at(0.4, 0.42)); g.bezierCurveTo(...at(0.25, 0.5), ...at(0.1, 0.45), ...at(0.06, 0.12)); g.bezierCurveTo(...at(0.13, 0.3), ...at(0.28, 0.3), ...at(0.42, 0.28)); g.lineTo(...at(0.58, 0.28)); g.bezierCurveTo(...at(0.72, 0.3), ...at(0.87, 0.3), ...at(0.94, 0.12)); g.bezierCurveTo(...at(0.9, 0.45), ...at(0.75, 0.5), ...at(0.6, 0.42)); tube(g, ink, w * 0.012);
  g.beginPath(); g.moveTo(...at(0.41, 0.42)); g.lineTo(...at(0.45, 0.78)); g.quadraticCurveTo(...at(0.5, 0.94), ...at(0.55, 0.78)); g.lineTo(...at(0.59, 0.42)); tube(g, ink, w * 0.012); for (const e of [0.455, 0.545]) { g.beginPath(); g.arc(...at(e, 0.5), w * 0.012, 0, Math.PI * 2); tube(g, "#ffd35a", w * 0.008); }
}
function paintSigns<K extends string>(g: Ctx, signs: Readonly<Record<K, Art>>, place: Readonly<Record<K, readonly [number, number, number, number]>>): void {
  g.textAlign = "center"; g.textBaseline = "middle";
  for (const [k, a] of Object.entries(signs) as [K, Art][]) {
    const [x, y, w, h] = place[k], share = a.lines.map((_, i) => a.small?.[i] ?? 1), sum = share.reduce((p, q) => p + q, 0); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    if (a.bg) { g.fillStyle = a.bg; g.fillRect(x, y, w, h); g.strokeStyle = a.ink; g.lineWidth = 5; g.strokeRect(x + 10, y + 10, w - 20, h - 20); }
    if (a.draw === "longhorn") longhorn(g, x, y, w, h, a.ink);
    if (a.draw === "horseshoe") { g.beginPath(); g.arc(x + w / 2, y + h * 0.45, w * 0.33, Math.PI * 0.72, Math.PI * 2.28); tube(g, a.ink, 13); }
    let at = y + h * 0.1; a.lines.forEach((line, i) => {
      const lh = (h * 0.8 * share[i]!) / sum, px = lh * 0.74; let size = px; g.font = `${size}px ${FAMILY[a.font]}`; const room = w * 0.88, wide = g.measureText(line).width; if (wide > room) { size *= room / wide; g.font = `${size}px ${FAMILY[a.font]}`; }
      if (!a.bg) { g.shadowColor = a.ink; g.shadowBlur = size * 0.2; } g.fillStyle = a.ink; g.fillText(line, x + w / 2, at + lh * 0.52); if (!a.bg) { g.shadowBlur = 0; if (size < 120) { g.fillStyle = "rgba(255,255,255,.55)"; g.fillText(line, x + w / 2, at + lh * 0.52); at += lh; return; } g.lineWidth = Math.max(1, size * 0.028); g.strokeStyle = "rgba(255,255,255,.8)"; g.strokeText(line, x + w / 2, at + lh * 0.52); }
      at += lh; });
    g.restore();
  }
}
export const LUCKY_SHEET = signSheet(LUCKY, CONFIG.luckyClub.sheet);
export type Sign = keyof typeof LUCKY;
const RIBBON = "TONIGHT: DJ HEEL TOE   *   PLEASE HYDRATE YOUR HORSE   *   THE FLOOR IS LAVA, THE LAVA IS LEDS   *   LOST: ONE LEFT BOOT, SEE BOOT CHECK   *   NO REFUNDS ON DIGNITY   *   ";
/** A line of moving words for the edge of a balcony. */
export const ribbonOf = (words: string, ink: string, glow: string) => (g: Ctx): void => {
  const [w, h] = CONFIG.luckyClub.ribbon.size; g.fillStyle = "#12050f"; g.fillRect(0, 0, w, h); g.textAlign = "left"; g.textBaseline = "middle"; g.font = `${h * 0.74}px ${FAMILY.tall}`; g.fillStyle = ink; g.shadowColor = glow; g.shadowBlur = 8; g.fillText(words, 0, h * 0.54, w); g.shadowBlur = 0;
  g.fillStyle = "rgba(0,0,0,.3)"; for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1, h);
};
export const paintRibbon = ribbonOf(RIBBON, "#ffd9ee", "#ff4fa3");
