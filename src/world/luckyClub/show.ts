// The light show as numbers: a beat clock, what part of the song it is, and where every moving thing should be. Pure, so it can be tested.
// Nothing here flashes the whole view: brightness follows slow curves, and the quickest change is once a beat, about twice a second.
import { CONFIG } from "../../core/config";

const S = CONFIG.luckyClub.show, TAU = Math.PI * 2;
export type Part = "groove" | "break" | "build" | "drop";
export type Hue = readonly [number, number, number];

export const beatsAt = (seconds: number): number => (seconds * S.bpm) / 60;
/** One song: groove, a quiet break where the rings come down, a build, then the drop. */
export function partAt(beat: number): { part: Part; /** 0..1 through it. */ t: number } {
  const at = ((beat % S.song) + S.song) % S.song;
  let from = 0;
  for (const [part, length] of S.parts) { if (at < from + length) return { part, t: (at - from) / length }; from += length; }
  return { part: "drop", t: 1 };
}
export const ENERGY: Readonly<Record<Part, number>> = { groove: 0.65, break: 0.28, build: 0.5, drop: 1 };
/** How lively it is, 0..1, easing from part to part. */
export function energyAt(beat: number): number {
  const { part, t } = partAt(beat);
  if (part === "build") return 0.28 + 0.5 * t * t;
  const before: Record<Exclude<Part, "build">, number> = { groove: ENERGY.drop, break: ENERGY.groove, drop: 0.78 }, k = Math.min(1, t * 8);
  return before[part] + (ENERGY[part] - before[part]) * k * k * (3 - 2 * k);
}
/** A soft swell on every beat, 1 on it and falling away. calm: for players who asked for less motion. */
export const pulse = (beat: number, calm = false): number => (calm ? 0.5 : Math.exp(-3 * (beat - Math.floor(beat))));

export function hue(h: number, light = 0.5): Hue { // full color round the wheel, light 0.5 is pure
  const f = (n: number): number => { const k = (n + (((h % 1) + 1) % 1) * 12) % 12; return light - Math.min(light, 1 - light) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return [f(0), f(8), f(4)];
}
/** The room's color: two that go together, turning slowly through magenta, amber and cyan. */
const PALETTE: readonly (readonly [number, number])[] = [[0.88, 0.52], [0.08, 0.9], [0.55, 0.8], [0.95, 0.12], [0.75, 0.48]];
export function colorsAt(beat: number): readonly [Hue, Hue] {
  const at = beat / S.colorBeats, i = Math.floor(at), k = Math.max(0, (at - i - 0.8) / 0.2), a = PALETTE[((i % 5) + 5) % 5]!, b = PALETTE[(((i + 1) % 5) + 5) % 5]!;
  const mix = (n: 0 | 1): Hue => { const p = hue(a[n]), q = hue(b[n]); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k]; };
  return [mix(0), mix(1)];
}

/** Ring i of n over the dance floor: height above the hall floor, tilt about two axes. */
export function ringAt(i: number, n: number, beat: number, calm = false): { y: number; tiltX: number; tiltZ: number } {
  const slow = calm ? 0.35 : 1, k = i / Math.max(1, n - 1), e = energyAt(beat), wave = Math.sin((beat * slow * TAU) / S.ringBeats + i * 0.9), low = 1 - e;
  const y = S.ringHigh - S.ringDrop * low * (0.35 + 0.65 * k) - (calm ? 0.2 : 0.75) * (0.5 + 0.5 * wave) * (0.35 + e), tilt = (calm ? 0.03 : 0.17) * (0.25 + e);
  return { y: Math.max(S.ringLow, y), tiltX: tilt * Math.sin((beat * slow * TAU) / 16 + i * 0.7), tiltZ: tilt * Math.cos((beat * slow * TAU) / 16 + i * 0.7) };
}
/** Where a moving head points: turn round the upright and lean from straight down, radians. */
export function beamAt(i: number, n: number, beat: number, calm = false): { turn: number; lean: number; level: number } {
  const slow = calm ? 0.25 : 1, e = energyAt(beat), a = (i / n) * TAU;
  return { turn: a + Math.sin((beat * slow * TAU) / 16 + i * 0.6) * 0.9, lean: 0.28 + 0.34 * (0.5 + 0.5 * Math.sin((beat * slow * TAU) / 8 + i * 0.45)), level: (0.3 + 0.7 * e) * (0.75 + 0.25 * pulse(beat, calm)) };
}
/** Laser j of a fan of n: spread and lift, radians, and how bright. They rest in the break. */
export function laserAt(j: number, n: number, beat: number, calm = false): { side: number; lift: number; level: number } {
  const slow = calm ? 0.2 : 1, e = energyAt(beat), open = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin((beat * slow * TAU) / 8));
  return { side: (j / (n - 1) - 0.5) * 1.9 * open, lift: 0.16 + 0.2 * Math.sin((beat * slow * TAU) / 16 + j * 0.12), level: Math.max(0, (e - 0.45) / 0.55) };
}
/** Fog jets: how full the plume is, 0..1. One long breath at the drop, and a small one halfway through it. */
export function fogAt(beat: number): number {
  const { part, t } = partAt(beat), breath = (from: number, long: number): number => { const k = (t - from) / long; return k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * Math.sqrt(k)); };
  return part === "drop" ? Math.max(breath(0, 0.3), 0.6 * breath(0.5, 0.22)) : 0;
}
/** How a dancer moves: lift of the feet off the floor, and whether the arms are up. */
export function dancerAt(i: number, beat: number, calm = false): { hop: number; armsUp: boolean; turn: number } {
  const { part } = partAt(beat), own = (i * 0.37) % 1, up = part === "drop" || (part === "build" && own > 0.6);
  return { hop: part === "drop" && !calm ? 0.16 * Math.abs(Math.sin(Math.PI * (beat + own * 0.12))) : 0, armsUp: up && own > 0.25, turn: 0.35 * Math.sin((beat * TAU) / 16 + i) };
}
/** Where the crowd stands: rings of people in the pit with gaps to walk through, facing the stage. Meters from the middle, x and b. */
export function dancers(count: number): { x: number; b: number; face: number }[] {
  const out: { x: number; b: number; face: number }[] = [];
  for (let i = 0; out.length < count; i++) {
    const a = i * 2.39996, r = 0.75 + 3.75 * Math.sqrt((i + 0.5) / (count * 1.25)), x = r * Math.cos(a), b = r * Math.sin(a);
    if (Math.abs(x) < 0.55 || Math.abs(b + 0.4) < 0.5) continue; // two aisles that cross, so nobody has to push
    out.push({ x, b, face: Math.atan2(1.2 - x, 6.6 - b) });
  }
  return out;
}

// ---------------------------------------------------------------- pictures that move
type Ctx = CanvasRenderingContext2D;
const css = ([r, g, b]: Hue, k = 1, a = 1): string => `rgba(${Math.round(r * 255 * k)},${Math.round(g * 255 * k)},${Math.round(b * 255 * k)},${a})`;
const noise = (i: number, j = 0): number => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };

/** The lit floor of the pit: squares in rings that step outward once a beat. */
export function paintFloor(g: Ctx, beat: number, calm = false): void {
  const { px, cells: n } = S.floor, c = px / n, step = Math.floor(calm ? beat / 4 : beat), [p, q] = colorsAt(beat), e = 0.55 + 0.45 * energyAt(beat);
  g.fillStyle = "#08060c"; g.fillRect(0, 0, px, px);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = i - n / 2 + 0.5, y = j - n / 2 + 0.5, ring = Math.floor(Math.hypot(x, y)), mode = Math.floor(step / 16) % 3;
    const on = mode === 0 ? (ring - step + 400) % 4 : mode === 1 ? (i + j + step) % 4 : Math.floor(Math.atan2(y, x) / 0.7854 + 8 + step) % 4, k = on === 0 ? 1 : on === 1 ? 0.5 : 0.16 + 0.12 * noise(i * 7 + step, j);
    g.fillStyle = css(on % 2 ? q : p, k * e); g.fillRect(i * c + 1.5, j * c + 1.5, c - 3, c - 3);
    if (on === 0) { g.fillStyle = `rgba(255,255,255,${0.22 * e})`; g.fillRect(i * c + c * 0.3, j * c + c * 0.3, c * 0.4, c * 0.4); }
  }
}

/** A cowboy boot in a box of its own, toe to the left. */
function boot(g: Ctx, x: number, y: number, s: number): void {
  const at = (p: number, q: number): [number, number] => [x + p * s, y + q * s];
  g.beginPath(); g.moveTo(...at(-0.05, -0.5)); for (const [p, q] of [[0.17, -0.45], [0.4, -0.5], [0.37, 0.1], [0.38, 0.5], [0.2, 0.5], [0.19, 0.42], [-0.02, 0.48], [-0.38, 0.48], [-0.5, 0.42], [-0.44, 0.3], [-0.24, 0.2], [-0.06, 0.08]] as const) g.lineTo(...at(p, q)); g.closePath();
}
/** The big screen behind the booth. Four scenes, one per part of the song, always sliding and never blinking. */
export function paintWall(g: Ctx, beat: number, calm = false): void {
  const [w, h] = S.wall.size, { part, t } = partAt(beat), [p, q] = colorsAt(beat), e = energyAt(beat), k = calm ? 0.3 : 1, hit = pulse(beat, calm), cx = w / 2, cy = h * 0.5;
  const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, css(p, 0.1 + 0.12 * e)); sky.addColorStop(0.62, css(q, 0.2 + 0.2 * e)); sky.addColorStop(1, "#050308"); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.lineJoin = "round"; g.textAlign = "center"; g.textBaseline = "middle";
  if (part === "break") { // moon over the desert, one lonely horse
    g.fillStyle = css([1, 0.86, 0.62], 0.95); g.beginPath(); g.arc(cx, h * (0.62 - 0.22 * t), h * 0.2, 0, TAU); g.fill();
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + 0.4 * (0.5 + 0.5 * Math.sin(beat * 0.6 * k + i))})`; g.fillRect(noise(i) * w, noise(i, 2) * h * 0.55, 2.5, 2.5); }
    g.fillStyle = "#0b0610"; g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= 16; i++) g.lineTo((i / 16) * w, h * (0.72 + 0.05 * Math.sin(i * 1.3) - (i % 5 === 2 ? 0.14 : 0))); g.lineTo(w, h); g.fill();
    for (const [x, s] of [[0.14, 1], [0.84, 1.3], [0.7, 0.7]] as const) { g.fillRect(x * w - 6 * s, h * 0.6 - 30 * s, 12 * s, 90 * s); g.fillRect(x * w - 24 * s, h * 0.6, 24 * s, 9 * s); g.fillRect(x * w - 24 * s, h * 0.6 - 18 * s, 8 * s, 26 * s); g.fillRect(x * w, h * 0.6 + 12 * s, 22 * s, 8 * s); g.fillRect(x * w + 15 * s, h * 0.6 - 10 * s, 8 * s, 28 * s); }
  } else {
    const n = 9; for (let i = 0; i < n; i++) { // a tunnel of horseshoes coming at you
      const z = ((i + beat * 0.25 * k) % n) / n, r = h * 0.95 * z * z, a = 0.15 + 0.85 * z; if (r < 4) continue;
      g.strokeStyle = css(i % 2 ? p : q, 1, a); g.lineWidth = 3 + 26 * z * z; g.beginPath(); g.arc(cx, cy, r, Math.PI * 0.72, Math.PI * 2.28); g.stroke();
    }
    const bars = 24; for (let i = 0; i < bars; i++) { const v = (0.12 + 0.5 * e * (0.5 + 0.5 * Math.sin(beat * 1.7 * k + i * 1.1)) * (0.5 + 0.5 * noise(i, 5)) + 0.16 * hit * e) * h * 0.5; g.fillStyle = css(i % 2 ? q : p, 1, 0.85); g.fillRect((i + 0.12) * (w / bars), h - v, (w / bars) * 0.76, v); }
    if (part === "drop") { g.save(); g.translate(cx, cy); g.rotate(0.12 * Math.sin((beat * k * TAU) / 8)); g.scale(1 + 0.05 * hit, 1 + 0.05 * hit); boot(g, 0, 0, h * 0.62); g.fillStyle = "#12060f"; g.fill(); g.lineWidth = 12; g.strokeStyle = css(p, 1); g.stroke(); g.lineWidth = 4; g.strokeStyle = "rgba(255,255,255,.85)"; g.stroke(); g.restore(); }
    const word = part === "groove" ? ["GIDDY", "UP", "AND", "DOWN"][Math.floor(beat / 4) % 4]! : part === "build" ? (t < 0.5 ? "HOLD YOUR" : "HORSES") : ["YEE", "HAW"][Math.floor(beat / 4) % 2]!;
    const px = h * (part === "build" ? 0.2 + 0.08 * t : 0.27), y = part === "drop" ? h * 0.17 : cy; g.font = `900 ${px.toFixed(0)}px "Sign slab", Rockwell, Georgia, serif`; g.lineWidth = px * 0.12; g.strokeStyle = "#12060f"; g.strokeText(word, cx, y, w * 0.9); g.fillStyle = "#fff4d8"; g.fillText(word, cx, y, w * 0.9);
  }
  g.fillStyle = "rgba(0,0,0,.24)"; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1); for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1, h); // the gaps between the lamps
}
/** The walls of the tunnel: sheets of light folding in the middle, after the entrance of a big club in Las Vegas. */
export function paintTunnel(g: Ctx, beat: number, calm = false): void {
  const [w, h] = S.tunnel.size, [p, q] = colorsAt(beat), k = calm ? 0.25 : 1; g.fillStyle = "#07040c"; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 16; i++) { g.strokeStyle = css(i % 2 ? p : q, 0.8, 0.5); g.lineWidth = 2.5 + 3 * noise(i); g.beginPath(); for (let s = 0; s <= 48; s++) { const u = s / 48, x = u * w, y = h * (0.5 + 0.42 * Math.sin(u * TAU * (1 + (i % 3)) + beat * 0.35 * k + i * 0.5) * Math.cos(beat * 0.12 * k + i * 0.8)); if (s) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
  g.globalCompositeOperation = "source-over";
}
