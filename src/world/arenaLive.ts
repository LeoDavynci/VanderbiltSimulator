// The parts of an arena that move: LED ribbons, which only slide along a painted strip, and the video boards and clocks, which are redrawn a few times a second.
import { CONFIG } from "../core/config";
import { BRIGHT, INK, label, vee, WHITE, type Region } from "./arenaPrint";
import type { MeshData } from "./buildingGeometry";
import type { LiveScreen } from "./liveScreen";

type Ctx = CanvasRenderingContext2D;
const L = CONFIG.arena.live;

const RIBBONS = {
  ribbonUpper: ["V", "VANDERBILT", "ANCHOR DOWN", "V", "VANDERBILT", "GO DORES", "V", "VANDERBILT", "ANCHOR DOWN"],
  ribbonLower: ["V", "WELCOME TO MEMORIAL GYMNASIUM", "V", "HOME OF THE VANDERBILT COMMODORES"],
  ribbonLobby: ["V", "FIRST GAME AT MEMORIAL?", "V", "WALK THE LOBBY, THEN FIND YOUR SECTION"],
} as const;
const ROW = 104, STRIP = 92;

export interface LiveSheet { width: number; height: number; art: Readonly<Record<string, Region>> }
export const RIBBON_SHEET: LiveSheet = {
  width: 4096, height: ROW * Object.keys(RIBBONS).length,
  art: Object.fromEntries(Object.keys(RIBBONS).map((name, i) => [name, [0, i * ROW + 6, 4096, STRIP] as const])),
};
export const BOARD_SHEET: LiveSheet = {
  width: 1024, height: 552,
  art: { screen: [0, 0, 640, 384], score: [652, 0, 360, 384], countdown: [0, 396, 850, 144], clock: [862, 396, 150, 150] },
};

/** Minutes and seconds left on a clock that starts at `from` seconds and starts over at zero. */
export function clockText(from: number, seconds: number): string {
  const left = from - (Math.floor(seconds) % from);
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
}

function paintRibbons(g: Ctx): void {
  Object.values(RIBBONS).forEach((items, row) => {
    const w = RIBBON_SHEET.width, top = row * ROW, y = top + 6, wash = g.createLinearGradient(0, 0, w, 0);
    for (let i = 0; i <= 8; i++) wash.addColorStop(i / 8, i % 2 ? "#5665d6" : "#1a1f4e");
    g.fillStyle = wash; g.fillRect(0, top, w, ROW);
    const weights = items.map((t) => (t === "V" ? 3 : t.length + 3)), total = weights.reduce((a, b) => a + b, 0);
    let run = 0;
    items.forEach((t, i) => {
      const wide = (w * weights[i]!) / total;
      if (t === "V") vee(g, run + wide / 2, y + STRIP / 2, STRIP * 0.68, BRIGHT);
      else label(g, t, run + wide / 2, y + STRIP / 2 + 4, STRIP * 0.72, wide - 40, i % 3 === 1 ? WHITE : BRIGHT);
      run += wide;
    });
  });
}

type Scene = (g: Ctx, w: number, h: number, t: number) => void;
/** Gold rays turning behind a V that breathes. */
const rays: Scene = (g, w, h, t) => {
  const glow = g.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w / 2);
  glow.addColorStop(0, "#c8641c"); glow.addColorStop(0.55, "#6b2411"); glow.addColorStop(1, "#1d0a08");
  g.fillStyle = glow; g.fillRect(0, 0, w, h);
  g.fillStyle = "rgba(255,196,96,0.16)";
  for (let i = 0; i < 12; i++) {
    const a = t * 0.35 + (i * Math.PI) / 6;
    g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + Math.cos(a) * w, h / 2 + Math.sin(a) * w); g.lineTo(w / 2 + Math.cos(a + 0.24) * w, h / 2 + Math.sin(a + 0.24) * w); g.fill();
  }
  vee(g, w / 2, h / 2 + 6, h * (0.68 + 0.05 * Math.sin(t * 4)), "#17120d", "#ffd27a", 18);
};
/** Words punched in one at a time over running stripes. */
const chant = (words: readonly string[], back: string, stripe: string, ink: string): Scene => (g, w, h, t) => {
  g.fillStyle = back; g.fillRect(0, 0, w, h);
  g.fillStyle = stripe;
  for (let x = -h - 90 + ((t * 120) % 180); x < w; x += 180) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 70, h); g.lineTo(x + 70 + h, 0); g.lineTo(x + h, 0); g.fill(); }
  const beat = t * 1.6, word = words[Math.floor(beat) % words.length]!, pop = 1 + 0.35 * Math.max(0, 1 - (beat % 1) * 5);
  label(g, word, w / 2, h / 2 + 8, 150 * pop, w - 40, ink);
};
/** A noise meter that never quite gets there. */
const noise: Scene = (g, w, h, t) => {
  g.fillStyle = INK; g.fillRect(0, 0, w, h);
  label(g, "NOISE METER", w / 2, 56, 72, w - 60, BRIGHT);
  const level = 0.5 + 0.28 * Math.sin(t * 1.3) + 0.12 * Math.sin(t * 7.1), bars = 20;
  for (let i = 0; i < bars; i++) {
    const on = i / bars < level;
    g.fillStyle = i > 15 ? (on ? "#ff4a2e" : "#33130e") : i > 10 ? (on ? "#ffc53d" : "#33290e") : on ? "#46d36b" : "#0f2c17";
    g.fillRect(30 + (i * (w - 60)) / bars, h - 90 - 40 - i * 6, (w - 60) / bars - 6, 60 + i * 6);
  }
  label(g, level > 0.72 ? "NOW WE ARE TALKING" : level > 0.45 ? "LIBRARY AT FINALS" : "IS THIS THING ON?", w / 2, h - 34, 44, w - 60, WHITE);
};
const SHOW: readonly Scene[] = [rays, chant(["ANCHOR", "DOWN"], "#14151b", "#2b2412", BRIGHT), noise, chant(["GO", "DORES", "GO", "VU"], "#b48a37", "#c9a04b", INK)];

function paintBoards(g: Ctx, t: number): void {
  const box = (name: string, color: string): Region => { const r = BOARD_SHEET.art[name]!; g.fillStyle = color; g.fillRect(...r); return r; };
  const time = clockText(L.tipoff, t);
  {
    const [x, y, w, h] = box("screen", INK), at = t % (SHOW.length * L.sceneSec), now = Math.floor(at / L.sceneSec), into = at - now * L.sceneSec;
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.translate(x, y);
    SHOW[now]!(g, w, h, t);
    if (into < 0.5) { // the last scene slides off
      g.beginPath(); g.rect((w * into) / 0.5, 0, w, h); g.clip();
      SHOW[(now + SHOW.length - 1) % SHOW.length]!(g, w, h, t);
    }
    g.restore();
  }
  {
    const [x, y, w, h] = box("score", "#0a0b10");
    label(g, "HOME", x + 92, y + 48, 48, 150, BRIGHT); label(g, "GUEST", x + w - 92, y + 48, 48, 150, WHITE);
    label(g, "0", x + 92, y + 136, 110, 140, WHITE); label(g, "0", x + w - 92, y + 136, 110, 140, WHITE);
    label(g, time, x + w / 2, y + 240, 92, w - 60, "#ffcf5c");
    vee(g, x + w / 2, y + h - 62, 74, null, BRIGHT, 6);
  }
  {
    const [x, y, , h] = box("countdown", "#33479c");
    label(g, "COUNTDOWN", x + 312, y + 44, 58, 400, BRIGHT); label(g, "TO TIP-OFF", x + 312, y + 102, 58, 400, BRIGHT);
    label(g, time, x + 682, y + h / 2 + 6, 116, 290, WHITE); vee(g, x + 72, y + h / 2, h * 0.5, BRIGHT);
  }
  {
    const [x, y, w] = box("clock", "#080808");
    label(g, time, x + w / 2, y + 42, 48, w - 20, "#ffb21c");
    label(g, String(L.shotClock - (Math.floor(t) % L.shotClock)), x + w / 2, y + 105, 72, w - 20, "#ff2d16");
  }
}

export const liveScreens = (ribbons: MeshData, boards: MeshData): LiveScreen[] => [
  { id: "Ribbons", mesh: ribbons, width: RIBBON_SHEET.width, height: RIBBON_SHEET.height, paint: paintRibbons, scroll: L.ribbonSpeed },
  { id: "Boards", mesh: boards, width: BOARD_SHEET.width, height: BOARD_SHEET.height, paint: paintBoards, fps: L.fps },
].filter((s) => s.mesh.positions.length > 0);
