// The barn's own part of the light show. The song, its parts and the soft beat are the ones of the other club (luckyClub/show.ts); what differs is
// what moves: a tractor on eight legs, a field that grows out of the floor, walls of lit bales. Pure.
import { CONFIG } from "../../core/config";
import { energyAt, partAt, pulse, type Hue } from "../luckyClub/show";

const B = CONFIG.barnClub.show, TAU = Math.PI * 2;
export const AMBER: Hue = [1, 0.62, 0.12], GREEN: Hue = [0.32, 1, 0.3], RUST: Hue = [1, 0.28, 0.1], SKY: Hue = [0.45, 0.8, 1], STRAW: Hue = [1, 0.86, 0.45];
/** Two farm colors that go together, a slow change every sixteen beats. */
const PAIRS: readonly (readonly [Hue, Hue])[] = [[AMBER, GREEN], [RUST, STRAW], [GREEN, SKY], [AMBER, RUST]];
export function farmColors(beat: number): readonly [Hue, Hue] {
  const at = beat / 16, i = Math.floor(at), k = Math.max(0, (at - i - 0.75) / 0.25), a = PAIRS[((i % 4) + 4) % 4]!, b = PAIRS[(((i + 1) % 4) + 4) % 4]!, mix = (p: Hue, q: Hue): Hue => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];
  return [mix(a[0], b[0]), mix(a[1], b[1])];
}
/** The body: height over the floor, heading and nose. It comes down to look at people in the break and rears up at the drop. */
export function beastAt(beat: number, calm = false): { y: number; turn: number; pitch: number; roll: number } {
  const slow = calm ? 0.3 : 1, e = energyAt(beat), { part, t } = partAt(beat), stoop = part === "break" ? Math.sin(Math.PI * Math.min(1, t)) : 0;
  return { y: B.beast.y - B.beast.dip * stoop + (calm ? 0.05 : 0.22) * Math.sin((beat * slow * TAU) / 8), turn: 0.5 * Math.sin((beat * slow * TAU) / 64), pitch: (calm ? 0.04 : 0.13) * Math.sin((beat * slow * TAU) / 16) + 0.16 * stoop - (part === "drop" ? 0.08 * e : 0), roll: (calm ? 0.02 : 0.07) * Math.sin((beat * slow * TAU) / 12 + 1) };
}
export interface Leg { hip: readonly [number, number, number]; knee: readonly [number, number, number]; foot: readonly [number, number, number] }
/** Leg i of eight, in the frame of the body: hip on its side, knee high, foot reaching out over the crowd. They step in pairs like a spider. */
export function legAt(i: number, beat: number, calm = false): Leg {
  const side = i % 2 ? 1 : -1, row = Math.floor(i / 2), fan = (row - 1.5) * 0.62, slow = calm ? 0.25 : 1, e = energyAt(beat), step = (row + (i % 2)) % 2, lift = (0.5 + 0.5 * Math.sin((beat * slow * TAU) / 8 + step * Math.PI)) * (0.35 + 0.65 * e), reach = B.beast.reach + (calm ? 0.1 : 0.5) * Math.sin((beat * slow * TAU) / 16 + i * 0.8), out = side * Math.cos(fan), along = Math.sin(fan) * 1.6;
  const hip: Leg["hip"] = [side * 0.62, 0.1, (row - 1.5) * 0.72], foot: Leg["foot"] = [out * reach, -2.0 + 1.1 * lift, along * reach * 0.8], knee: Leg["knee"] = [out * reach * 0.56, 1.35 + 0.7 * lift, along * reach * 0.45];
  return { hip, knee, foot };
}
/** Lamp of a bale, column c and row r of a wall: bars that jump with the song in the loud parts, a slow sunrise in the quiet one. */
export function baleAt(wall: number, c: number, r: number, rows: number, beat: number, calm = false): { level: number; warm: number } {
  const e = energyAt(beat), { part, t } = partAt(beat); if (part === "break") return { level: Math.max(0.06, 1 - Math.abs(r / rows - t) * 3), warm: 1 - r / rows };
  const high = rows * (0.2 + 0.6 * e * (0.5 + 0.5 * Math.sin(beat * (calm ? 0.4 : 1.6) + c * 1.7 + wall * 2.3)) + 0.18 * e * pulse(beat, calm)); return { level: r < high ? 0.55 + 0.45 * (r / rows) : 0.07, warm: r / rows };
}
/** The dome of the silo: shut in the quiet parts, open 0..1 when it is loud. */
export function domeAt(beat: number): number { const { part, t } = partAt(beat); if (part === "drop") return Math.min(1, t * 10); if (part === "groove") return Math.max(0, 1 - t * 6); return part === "build" ? 0.12 * t : 0; }
/** How far a stalk of corn sways, radians, for a stalk at x, b. */
export const swayAt = (x: number, b: number, beat: number, calm = false): number => (calm ? 0.02 : 0.05 + 0.05 * energyAt(beat)) * Math.sin((beat * TAU) / 8 + x * 0.7 + b * 0.5);

type Ctx = CanvasRenderingContext2D;
const css = ([r, g, b]: Hue, k = 1, a = 1): string => `rgba(${Math.round(r * 255 * k)},${Math.round(g * 255 * k)},${Math.round(b * 255 * k)},${a})`;
/** The floor: a field from the air. Furrows run to the stage, tire tracks cross them, and crops come up in rings from under the beast. */
export function paintField(g: Ctx, beat: number, calm = false): void {
  const [w, h] = B.floor.size, k = calm ? 0.25 : 1, [p, q] = farmColors(beat), e = energyAt(beat), rows = 18, long = 30; g.fillStyle = "#120b06"; g.fillRect(0, 0, w, h);
  const cw = w / rows, ch = h / long, step = Math.floor(calm ? beat / 4 : beat);
  for (let i = 0; i < rows; i++) for (let j = 0; j < long; j++) { const d = Math.hypot((i - rows / 2 + 0.5) * 1.05, (j - long / 2 + 0.5) * 0.92), wave = (Math.floor(d) - step + 600) % 5, v = wave === 0 ? 1 : wave === 1 ? 0.55 : 0.16; g.fillStyle = css((i + Math.floor(d)) % 2 ? p : q, v * (0.5 + 0.5 * e)); const s = 0.3 + 0.55 * v; g.beginPath(); g.ellipse((i + 0.5) * cw, (j + 0.5) * ch, (cw * s) / 2, (ch * s) / 2, 0, 0, TAU); g.fill(); }
  g.fillStyle = "rgba(10,6,3,.72)"; for (const x of [0.3, 0.7]) for (let j = 0; j < 40; j++) { const y = ((j / 40 + beat * 0.012 * k) % 1) * h; g.save(); g.translate((x + 0.03 * Math.sin(y / 90)) * w, y); for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.beginPath(); g.moveTo(2, 0); g.lineTo(w * 0.045, -h * 0.013); g.lineTo(w * 0.045, -h * 0.004); g.lineTo(2, h * 0.009); g.fill(); g.restore(); } g.restore(); }
}
/** The strip of screens up the silo: a gauge that is always nearly in the red. */
export function paintGauge(g: Ctx, beat: number, calm = false): void {
  const [w, h] = B.gauge.size, e = energyAt(beat), { part } = partAt(beat), [p, q] = farmColors(beat), n = 26; g.fillStyle = "#0b0a08"; g.fillRect(0, 0, w, h); const full = n * Math.min(1, 0.18 + 0.7 * e + 0.12 * pulse(beat, calm));
  for (let i = 0; i < n; i++) { const y = h - ((i + 1) * h) / n; g.fillStyle = i < full ? css(i > n * 0.8 ? RUST : i % 2 ? p : q, 0.95) : "#1d1a14"; g.fillRect(w * 0.02, y + 3, w * 0.96, h / n - 6); }
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; const word = part === "break" ? "SHHH, IT IS GRAZING" : part === "build" ? "CHECK YOUR OIL" : part === "drop" ? "PLOW" : "IDLE", px = h * (part === "drop" ? 0.34 : 0.14), y = h * 0.5; for (const x of [0.25, 0.75]) { g.font = `900 ${px}px "Sign slab", Rockwell, Georgia, serif`; g.lineWidth = px * 0.16; g.strokeStyle = "#0b0a08"; g.strokeText(word, x * w, y, w * 0.44); g.fillStyle = "#fff0c8"; g.fillText(word, x * w, y, w * 0.44); }
}
/** Where the crowd stands, meters from under the beast: loose rows across the field, with the middle furrow left open. */
export function farmhands(count: number, half: readonly [number, number]): { x: number; b: number; face: number }[] {
  const out: { x: number; b: number; face: number }[] = []; for (let i = 0; out.length < count && i < count * 6; i++) { const x = (((i * 0.61803) % 1) * 2 - 1) * (half[0] - 0.4), b = (((i * 0.75488) % 1) * 2 - 1) * (half[1] - 0.4); if (Math.abs(x) < 0.6 || out.some((d) => Math.hypot(d.x - x, d.b - b) < 0.72)) continue; out.push({ x, b, face: Math.atan2(-x * 0.5, 14 - b) }); } return out;
}
