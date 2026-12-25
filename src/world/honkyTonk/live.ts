// The pictures in Honky Tonk Central that move: the departures board on the dining floor, the train that circles the well, and the neon boot in the loft.
import { CONFIG } from "../../core/config";
import { bootPath, engine } from "./print";

type Ctx = CanvasRenderingContext2D;
const R = CONFIG.honkyTonk;
const TRAINS = [["8:15", "THE DELAYED TRAINS", "2", "TUNING"], ["8:40", "LOW BATTERY", "1", "ON TIME-ISH"], ["9:05", "GRANDMA'S SECOND TRUCK", "3", "BOARDING"], ["9:30", "TWO CHORDS AND A LIE", "2", "LOST A FIDDLE"], ["10:00", "THE REASONABLE DOUBTS", "1", "DOUBTFUL"], ["10:20", "HOTEL, VIA CHICKEN", "4TH AVE", "DELAYED"], ["10:45", "ANYTHING BUT THAT SONG", "3", "REQUESTED"], ["11:10", "BACHELORETTE EXPRESS", "ALL", "LOUD"], ["11:30", "SOLO ACOUSTIC SET", "1", "CANCELLED"], ["11:55", "LAST CALL", "ALL", "FINAL"]] as const;
const FLAPS = "ABCDEFGHJKLMNPRSTUVWXYZ0123456789";

/** A split flap board. Every few seconds one line changes, its letters tumbling to the new words for a second or two first. */
export function paintDepartures(g: Ctx, seconds: number): void {
  const { size: [w, h], rows, turn } = R.departures, rowH = (h - 96) / rows, step = Math.floor(seconds / turn), since = seconds - step * turn; g.fillStyle = "#15120f"; g.fillRect(0, 0, w, h); g.fillStyle = "#c08a34"; g.fillRect(0, 0, w, 78);
  g.textBaseline = "middle"; g.textAlign = "left"; g.fillStyle = "#1d120d"; g.font = "bold 50px Rockwell, 'DejaVu Serif', Georgia, serif"; g.fillText("DEPARTURES", 24, 42, 480); g.font = "bold 26px Arial, 'Liberation Sans', sans-serif"; g.textAlign = "right"; g.fillText("all times are a mood", w - 24, 44, 420);
  const flap = (s: string, x: number, y: number, n: number, color: string, loose: boolean): void => { const cw = 24; for (let i = 0; i < n; i++) { g.fillStyle = "#26211c"; g.fillRect(x + i * cw, y, cw - 3, rowH - 12); const c = s[i] ?? " ", t = loose && c !== " " && i > since * 11 - 3 ? FLAPS[(i * 7 + Math.floor(seconds * 9) * 5) % FLAPS.length]! : c; if (t !== " ") { g.fillStyle = color; g.font = "bold 30px 'Courier New', 'DejaVu Sans Mono', monospace"; g.textAlign = "center"; g.fillText(t, x + i * cw + cw / 2 - 1.5, y + (rowH - 12) / 2 + 2); } g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(x + i * cw, y + (rowH - 12) / 2 - 1, cw - 3, 2); } };
  for (let r = 0; r < rows; r++) { const loose = step > 0 && r === (step - 1) % rows && since < 2.4, shift = Math.floor((step + rows - 1 - r) / rows), t = TRAINS[(r + shift * 3) % TRAINS.length]!, y = 92 + r * rowH; flap(t[0], 18, y, 5, "#ffd98a", loose); flap(t[1], 152, y, 22, "#fff3dc", loose); flap(t[2], 694, y, 3, "#ffd98a", loose); flap(t[3].slice(0, 10), 780, y, 10, /CANC|DELAY|LOST/.test(t[3]) ? "#ff6a4a" : "#8be08a", loose); }
}
/** One toy train on a strip of track, painted once; its strip slides along the edge of the well. */
export function paintTrain(g: Ctx): void {
  const [w, h] = R.train.size; g.fillStyle = "#1b1512"; g.fillRect(0, 0, w, h); g.fillStyle = "#b98a3a"; g.fillRect(0, h - 10, w, 4); g.fillStyle = "#5a3a22"; for (let x = 0; x < w; x += 22) g.fillRect(x, h - 6, 11, 6);
  engine(g, 1610, h - 10, 38, "#c23322", "#f0c060", "#3a3a44"); for (const [i, [name, tone]] of ([["BEER", "#d9992b"], ["MORE BEER", "#2f6f8b"], ["ICE", "#dfe7ea"], ["TOTS", "#c8602c"], ["REGRETS", "#6a3d7c"], ["CABOOSE", "#c23322"]] as const).entries()) { const x = 1330 - i * 258; g.fillStyle = tone; g.fillRect(x, 28, 232, 68); g.fillStyle = "#3a3a44"; g.fillRect(x - 4, 20, 240, 10); g.fillRect(x + 232, 86, 30, 5); for (const e of [36, 76, 156, 196]) { g.beginPath(); g.arc(x + e, h - 24, 14, 0, 7); g.fill(); } g.fillStyle = i === 2 ? "#1f4e5f" : "#fff0d6"; g.font = "bold 40px Rockwell, 'DejaVu Serif', Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(name, x + 116, 64, 210); }
}
/** A boot in tube that taps its toe. The tap is one picture, then the other, slow enough for anyone. */
export function paintKick(g: Ctx, seconds: number): void {
  const [w, h] = R.kick.size, up = Math.floor(seconds * R.kick.fps) % 2 === 1; g.fillStyle = "#140c12"; g.fillRect(0, 0, w, h); g.lineCap = g.lineJoin = "round";
  const line = (path: () => void, color: string, t: number, k = 1): void => { g.globalAlpha = k; g.shadowColor = color; g.shadowBlur = t * 3; g.strokeStyle = color; g.lineWidth = t; g.beginPath(); path(); g.stroke(); g.shadowBlur = 0; g.strokeStyle = "#fff8ee"; g.lineWidth = t * 0.36; g.beginPath(); path(); g.stroke(); g.globalAlpha = 1; };
  for (const [on, turn] of [[!up, 0], [up, -0.32]] as const) { g.save(); g.translate(150, 400); g.rotate(turn); line(() => bootPath(g, 30, 0, 230), "#ff4a8a", 11, on ? 1 : 0.13); line(() => { g.moveTo(-18, -250); g.lineTo(60, -250); g.moveTo(20, -300); g.lineTo(20, -190); }, "#ffc84a", 7, on ? 1 : 0.13); g.restore(); }
  line(() => { g.moveTo(40, 432); g.lineTo(w - 40, 432); }, "#5ad7ff", 8); if (up) for (const a of [0.2, 0.55, 0.9]) line(() => { g.moveTo(410 + Math.cos(a) * 26, 330 - Math.sin(a) * 26); g.lineTo(410 + Math.cos(a) * 66, 330 - Math.sin(a) * 66); }, "#ffc84a", 6);
  g.fillStyle = "#ffe9c7"; g.font = "bold 40px Rockwell, 'DejaVu Serif', Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("STOMP CAREFULLY", w / 2, 478, w - 60);
}
