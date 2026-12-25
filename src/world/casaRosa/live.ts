// The three pictures in Casa Rosa that move: the ticker over the stage, the mirror ball and the lit dance floor.
import { CONFIG } from "../../core/config";

type Ctx = CanvasRenderingContext2D;
const R = CONFIG.casaRosa, HUES = ["#ff2f8c", "#8f3dff", "#ff6fb0", "#4a5dff", "#ff9ccb", "#d92bd0"] as const;
const LINE = "TONIGHT: THE TUMBLEWEED TRUSTEES  *  NO COVER, PLENTY OF CHARGE  *  TIP THE BAND, THE TRUCK NEEDS A TRANSMISSION  *  ";

export function paintTicker(g: Ctx): void {
  const [w, h] = R.ticker.size; g.fillStyle = "#12060f"; g.fillRect(0, 0, w, h); g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = "#ff8a3c"; g.font = `bold ${Math.round(h * 0.6)}px 'Courier New', 'DejaVu Sans Mono', monospace`; g.fillText(LINE, 0, h * 0.54, w);
  g.fillStyle = "rgba(0,0,0,.42)"; for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 2); for (let x = 0; x < w; x += 6) g.fillRect(x, 0, 2, h);
}
const noise = (i: number): number => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
export function paintBall(g: Ctx): void {
  const [w, h] = R.ball.size, n = 34, m = 24;
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = noise(i * 31 + j * 7), up = j / m; g.fillStyle = k > 0.93 ? "#ffffff" : k > 0.84 ? "#ff9ccd" : k > 0.75 ? "#b79bff" : `hsl(${280 + k * 50},${14 + k * 22}%,${26 + k * 38 + (0.5 - Math.abs(up - 0.4)) * 26}%)`; g.fillRect((i * w) / n, (j * h) / m, w / n, h / m); }
  g.fillStyle = "#241a30"; for (let i = 0; i <= n; i++) g.fillRect((i * w) / n - 1, 0, 1.6, h); for (let j = 0; j <= m; j++) g.fillRect(0, (j * h) / m - 1, w, 1.6);
}
export function paintDanceFloor(g: Ctx, seconds: number): void {
  const { px, cells: n, fps } = R.danceFloor, beat = Math.floor(seconds * fps), c = px / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const ring = Math.floor(Math.hypot(i - n / 2 + 0.5, j - n / 2 + 0.5)); g.fillStyle = "#1a0a1c"; g.fillRect(i * c, j * c, c, c); g.globalAlpha = 0.62 + 0.38 * noise(i * 13 + j * 57 + beat); g.fillStyle = HUES[(ring + beat + (i + j) % 2) % HUES.length]!; g.fillRect(i * c + 1.5, j * c + 1.5, c - 3, c - 3); g.globalAlpha = 1; }
}
