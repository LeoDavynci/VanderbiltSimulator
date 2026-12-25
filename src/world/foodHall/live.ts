// The pictures in the food hall that move: the big screen behind the stage, the order board over the tables, and the turning meatball.
import { STALLS } from "../../../shared/foodHallPlan";
import { CONFIG } from "../../core/config";
import { paintIcon } from "./icons";
import { dice, words } from "./print";

type Ctx = CanvasRenderingContext2D;
const F = CONFIG.foodHall, HUES = ["#ff5a3c", "#ffb52e", "#3f7fe8", "#1fa58c", "#e0528f"] as const;
const SLIDES: readonly (readonly [string, string, string])[] = [
  ["TONIGHT", "THE UNPAID TABS", "8 pm, or whenever the fries come out"], ["TRIVIA", "NAME THAT GRAVY", "winner gets more gravy"], ["LINE DANCING", "IN THE ACTUAL LINE", "stall four, bring boots"], ["LOST CHILD", "FOUND: AGE 41", "he is at the nachos and will not leave"], ["KARAOKE", "MOUTH FULL EDITION", "judges are napkins"],
];
/** Slides with a soft row of bars dancing under them. Nothing flashes. */
export function paintStageScreen(g: Ctx, seconds: number): void {
  const [w, h] = F.screen.size, n = Math.floor(seconds / F.screen.slideSec), t = (seconds / F.screen.slideSec) % 1, [a, b, c] = SLIDES[n % SLIDES.length]!, hue = HUES[n % HUES.length]!, food = STALLS[(n * 7) % STALLS.length]!;
  const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, "#12131c"); bg.addColorStop(1, "#2a1c2e"); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.16; g.fillStyle = hue; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(w * 0.5, h * 1.2); const q = -Math.PI + (i + Math.sin(seconds * 0.25) * 0.8) * 0.38; g.arc(w * 0.5, h * 1.2, w, q, q + 0.17); g.fill(); } g.globalAlpha = 1;
  for (let i = 0; i < 40; i++) { const v = 0.35 + 0.3 * Math.sin(seconds * 2.1 + i * 0.7) + 0.28 * Math.sin(seconds * 3.3 + i * 1.9); g.fillStyle = HUES[(i + n) % HUES.length]!; g.globalAlpha = 0.75; g.fillRect((i * w) / 40 + 3, h - Math.max(0.06, v) * h * 0.24, w / 40 - 6, h * 0.3); } g.globalAlpha = 1;
  const ease = Math.min(1, t * 9), dx = (1 - ease) * w * 0.12; g.globalAlpha = ease; words(g, a, w * 0.42 - dx, h * 0.2, h * 0.12, w * 0.7, hue, "tall"); words(g, b, w * 0.42 - dx, h * 0.42, h * 0.2, w * 0.74, "#fff6e6", "west"); words(g, c, w * 0.42 - dx, h * 0.6, h * 0.075, w * 0.74, "#ffd98a", "tall");
  paintIcon(g, food.food, w * 0.87, h * 0.34 + Math.sin(seconds * 1.6) * 8, h * 0.15); words(g, food.name, w * 0.87, h * 0.58, h * 0.052, w * 0.22, "#ffffff", "tall"); g.globalAlpha = 1;
  g.fillStyle = "rgba(0,0,0,.16)"; for (let y = 0; y < h; y += 5) g.fillRect(0, y, w, 1.5);
}
export function paintOrders(g: Ctx): void {
  const [w, h] = F.board.size, rnd = dice(77); g.fillStyle = "#140f0c"; g.fillRect(0, 0, w, h); let x = 20;
  const jokes = ["FORK FOUND, OWNER SHY", "86: EVERYTHING BUT HOPE", "ORDER 4,012: STILL NO", "PLEASE STOP FEEDING THE BAND"]; for (let i = 0; x < w - 200 && i < 12; i++) { const line = i % 2 ? jokes[(i >> 1) % jokes.length]! : `NOW SERVING ${10 + Math.floor(rnd() * 89)}`; words(g, line, x, h * 0.54, h * 0.62, w, i % 2 ? "#ffcf5a" : "#ff7a3c", "tall", "left"); x += g.measureText(line).width + 34; words(g, "*", x, h * 0.62, h * 0.6, 40, "#7fd0ff", "tall", "left"); x += 50; }
  g.fillStyle = "rgba(0,0,0,.35)"; for (let y = 0; y < h; y += 5) g.fillRect(0, y, w, 1.6); for (let k = 0; k < w; k += 5) g.fillRect(k, 0, 1.6, h);
}
/** Mirror tiles in gravy colors. */
export function paintMeatball(g: Ctx): void {
  const [w, h] = F.fork.sizes, n = 32, m = 18, rnd = dice(9); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = rnd(); g.fillStyle = k > 0.93 ? "#fff2d8" : k > 0.82 ? "#ffb35a" : k > 0.72 ? "#d8412a" : `hsl(${18 + k * 16},${44 + k * 20}%,${20 + k * 30 + (0.5 - Math.abs(j / m - 0.5)) * 12}%)`; g.fillRect((i * w) / n, (j * h) / m, w / n, h / m); }
  g.fillStyle = "#2a140c"; for (let i = 0; i <= n; i++) g.fillRect((i * w) / n - 0.7, 0, 1.4, h); for (let j = 0; j <= m; j++) g.fillRect(0, (j * h) / m - 0.7, w, 1.4);
}
