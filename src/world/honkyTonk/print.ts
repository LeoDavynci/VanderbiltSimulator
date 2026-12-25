// Every printed surface of Honky Tonk Central on one sheet: brick, boards, tin, tile, murals, menus, posters and the neon. The joke that holds it
// together is the name: the place is run like a railway station. Drawn from scratch, no image files, no real people and no real brands. The bottom
// left corner stays white: faces without a picture take their color from there.
import { CONFIG } from "../../core/config";

export type Region = readonly [x: number, y: number, w: number, h: number];
export const SHEET = CONFIG.honkyTonk.atlasSize;
type Ctx = CanvasRenderingContext2D;
const GAP = 16; // printed margin round each picture, so far away views do not mix neighbors

/** Neon for the windows and the bars: words, color, second line. None of these can be bought anywhere. */
const NEON = {
  pickup: ["Pickup Light", "#4fb4ff", "tows its own weight"], regret: ["Old Regret", "#ff4a3a", "aged one weekend"], bootwater: ["Bootwater", "#ffb22e", "LAGER"], mule: ["Lonely Mule", "#5dff8a", "hard seltzer, harder mule"], banjo: ["Banjo Bock", "#ff7a2e", "plucked fresh"],
  gravy: ["Gravy Boat", "#ffd84a", "STOUT"], cold: ["COLD BEER", "#5ad7ff", "warm welcome"], music: ["LIVE MUSIC", "#ff4fa0", "barely contained"], howdy: ["Howdy", "#ff5b3a", ""], open: ["OPEN", "#ff3a3a", "on every side"],
} as const satisfies Record<string, readonly [string, string, string]>;
export type NeonName = keyof typeof NEON;
export const NEONS = Object.keys(NEON) as NeonName[];
const POSTER = {
  band1: ["#e9c46a", "#3a1a12", ["THE", "DELAYED TRAINS", "8 PM or thereabouts"]], band2: ["#c8402f", "#fff0d6", ["LOW BATTERY", "AND THE CHARGERS", "unplugged, not by choice"]], band3: ["#1f4e5f", "#ffe3a8", ["GRANDMA'S", "SECOND TRUCK", "farewell tour, part nine"]], band4: ["#f3ead6", "#9a2418", ["TWO CHORDS", "AND A LIE", "every night, both sets"]],
  bride: ["#ff8fb8", "#4a1230", ["BACHELORETTE", "PARKING", "sashes must be validated"]], dance: ["#2b2233", "#ffd166", ["LINE DANCE", "LESSONS", "the line starts over there"]], lostboot: ["#fff1dc", "#24121f", ["FOUND", "ELEVEN BOOTS", "all left, all size nine"]], quiet: ["#dfe7e0", "#1f3b34", ["QUIET CAR", "DISCONTINUED", "1974 to 1974"]],
  wings: ["#ffb347", "#40160a", ["HOT WINGS", "FLY STANDBY", "sauce sold separately"]], rules: ["#8b2d20", "#ffe9c7", ["NO HATS ON", "THE BULL", "it makes him vain"]], phone: ["#264653", "#f4f1de", ["CALL A RIDE", "NOT YOUR EX", "ask the bar for a charger"]], mind: ["#e8e4da", "#b3261e", ["MIND THE GAP", "BETWEEN SONGS", "clap anyway"]],
} as const satisfies Record<string, readonly [string, string, readonly [string, string, string]]>;
export type PosterName = keyof typeof POSTER;
export const POSTERS = Object.keys(POSTER) as PosterName[];
const SMALL = { boots: 380, hats: 380, kitchen: 440, luggage: 560, exit: 240, capacity: 400, wash: 340, tip: 220, windowSeat: 330, aisleSeat: 330, green: 280 } as const;
type SmallName = keyof typeof SMALL;
const smallAt = (): Record<SmallName, Region> => { let x = 16; return Object.fromEntries(Object.entries(SMALL).map(([n, w]) => { const r: Region = [x, 3760, w, n === "exit" ? 120 : 200]; x += w + GAP; return [n, r]; })) as Record<SmallName, Region>; };

export const ART = {
  brick: [16, 16, 992, 992], wood: [1040, 16, 992, 992], barn: [2064, 16, 992, 992],
  tin: [3088, 16, 480, 480], checker: [3600, 16, 480, 480], hex: [3088, 528, 480, 480], subway: [3600, 528, 480, 480],
  loco: [16, 1040, 1600, 800], map: [1648, 1040, 1600, 800], quilt: [3280, 1040, 800, 800],
  central: [16, 1872, 1400, 560], menu: [1448, 1872, 640, 900], menu2: [2120, 1872, 640, 900], moon: [2792, 1872, 1288, 640],
  track1: [16, 2464, 690, 230], track2: [726, 2464, 690, 230], track3: [16, 2726, 690, 230], ticket: [726, 2726, 690, 230],
  hay: [1448, 2796, 520, 250], steps: [2792, 2544, 900, 500], bull: [3724, 2544, 356, 500],
  ...Object.fromEntries(NEONS.map((n, i) => [n, [16 + i * 406, 3076, 390, 190] as Region])) as Record<NeonName, Region>,
  ...Object.fromEntries(POSTERS.map((n, i) => [n, [16 + i * 338, 3298, 300, 430] as Region])) as Record<PosterName, Region>,
  ...smallAt(),
} satisfies Record<string, Region>;
export type ArtName = keyof typeof ART;

const SCRIPT = "'Brush Script MT', 'Segoe Script', 'Snell Roundhand', 'URW Chancery L', 'Z003', cursive", SLAB = "Rockwell, 'Roboto Slab', 'DejaVu Serif', Georgia, serif", SANS = "'Arial Narrow', 'Liberation Sans Narrow', Arial, 'Liberation Sans', sans-serif";
const CREAM = "#fff0d6", INK = "#1d120d", RED = "#c23322", GOLD = "#ffc845";
function dice(seed: number): () => number { let s = seed; return () => { s = (Math.imul(s, 48271) >>> 0) % 2147483647; return s / 2147483647; }; }

/** Text squeezed to a width, centered. */
function text(g: Ctx, words: string, x: number, y: number, size: number, max: number, color: string, font: string = SLAB, weight = "bold", align: CanvasTextAlign = "center"): void {
  g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = "middle"; g.fillStyle = color; g.fillText(words, x, y, max);
}
/** Lettering bent from glass tube: a wide glow, the colored tube, a white hot middle. */
function neon(g: Ctx, words: string, x: number, y: number, size: number, max: number, color: string, font = SCRIPT): void {
  g.save(); g.font = `bold ${size}px ${font}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.shadowColor = color; g.shadowBlur = size * 0.32; g.strokeStyle = color; g.lineWidth = size * 0.075;
  for (let i = 0; i < 2; i++) g.strokeText(words, x, y, max);
  g.shadowBlur = 0; g.strokeStyle = "#fffaf0"; g.lineWidth = size * 0.026; g.strokeText(words, x, y, max); g.restore();
}
/** A line of tube. */
function tube(g: Ctx, path: () => void, color: string, width: number): void {
  g.save(); g.lineCap = g.lineJoin = "round"; g.shadowColor = color; g.shadowBlur = width * 3.4; g.strokeStyle = color; g.lineWidth = width;
  for (let i = 0; i < 2; i++) { g.beginPath(); path(); g.stroke(); }
  g.shadowBlur = 0; g.strokeStyle = "#fffaf0"; g.lineWidth = width * 0.36; g.beginPath(); path(); g.stroke(); g.restore();
}
function board(g: Ctx, w: number, h: number, bg: string, edge: string, t: number): void { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = edge; g.lineWidth = t; g.strokeRect(t, t, w - 2 * t, h - 2 * t); }

/** A steam engine seen from the side, wheels on y, nose toward x + s * 4. With a cowcatcher that has never caught a cow. */
export function engine(g: Ctx, x: number, y: number, s: number, body: string, trim: string, dark = "#1a1a1e"): void {
  const f = (a: number, b: number, w: number, h: number, c: string): void => { g.fillStyle = c; g.fillRect(x + a * s, y - b * s - h * s, w * s, h * s); };
  f(0, 0.5, 1.2, 1.75, body); f(-0.12, 2.25, 1.45, 0.16, dark); f(0.2, 1.35, 0.7, 0.6, "#ffd98a"); f(1.2, 0.72, 2.3, 0.95, dark); f(3.5, 0.66, 0.16, 1.06, trim); for (const a of [1.55, 2.2, 2.85]) f(a, 0.72, 0.07, 0.95, trim); f(0, 0.42, 3.7, 0.16, body);
  g.fillStyle = dark; g.beginPath(); g.moveTo(x + 2.95 * s, y - 1.66 * s); g.lineTo(x + 2.8 * s, y - 2.5 * s); g.lineTo(x + 3.45 * s, y - 2.5 * s); g.lineTo(x + 3.28 * s, y - 1.66 * s); g.fill(); f(2.74, 2.48, 0.78, 0.12, trim); f(1.7, 1.66, 0.34, 0.3, trim); f(2.3, 1.66, 0.26, 0.22, trim);
  g.fillStyle = trim; g.beginPath(); g.moveTo(x + 3.66 * s, y - 0.55 * s); g.lineTo(x + 4.3 * s, y - 0.05 * s); g.lineTo(x + 3.66 * s, y - 0.05 * s); g.fill(); g.fillStyle = "#ffe9a8"; g.beginPath(); g.arc(x + 3.62 * s, y - 1.9 * s, 0.17 * s, 0, 7); g.fill();
  for (const [a, r] of [[0.55, 0.46], [1.55, 0.46], [2.5, 0.3], [3.2, 0.3]] as const) { g.fillStyle = dark; g.beginPath(); g.arc(x + a * s, y - r * s, r * s, 0, 7); g.fill(); g.strokeStyle = trim; g.lineWidth = 0.07 * s; g.beginPath(); g.arc(x + a * s, y - r * s, r * s * 0.86, 0, 7); g.stroke(); for (let k = 0; k < 4; k++) { const t = (k * Math.PI) / 4; g.beginPath(); g.moveTo(x + a * s - Math.cos(t) * r * s * 0.8, y - r * s - Math.sin(t) * r * s * 0.8); g.lineTo(x + a * s + Math.cos(t) * r * s * 0.8, y - r * s + Math.sin(t) * r * s * 0.8); g.lineWidth = 0.03 * s; g.stroke(); } }
  g.strokeStyle = trim; g.lineWidth = 0.09 * s; g.beginPath(); g.moveTo(x + 0.55 * s, y - 0.32 * s); g.lineTo(x + 1.55 * s, y - 0.32 * s); g.stroke();
}
function guitarShape(g: Ctx, x: number, y: number, s: number, color: string, turn = 0): void {
  g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = color; g.beginPath(); g.ellipse(0, s * 0.3, s * 0.34, s * 0.3, 0, 0, 7); g.ellipse(0, -s * 0.12, s * 0.25, s * 0.22, 0, 0, 7); g.fill(); g.fillStyle = "#2a150c"; g.beginPath(); g.arc(0, s * 0.02, s * 0.1, 0, 7); g.fill(); g.fillRect(-s * 0.035, -s * 1.1, s * 0.07, s * 1.05); g.fillRect(-s * 0.07, -s * 1.28, s * 0.14, s * 0.2); g.fillRect(-s * 0.13, s * 0.33, s * 0.26, s * 0.05); g.restore();
}
/** A cowboy boot, toe to the right, standing on y. */
export function bootPath(g: Ctx, x: number, y: number, s: number): void {
  g.moveTo(x - 0.3 * s, y - 1.5 * s); g.quadraticCurveTo(x - 0.05 * s, y - 1.34 * s, x + 0.22 * s, y - 1.5 * s); g.lineTo(x + 0.2 * s, y - 0.62 * s); g.quadraticCurveTo(x + 0.5 * s, y - 0.46 * s, x + 0.86 * s, y - 0.3 * s); g.quadraticCurveTo(x + 1.02 * s, y - 0.16 * s, x + 0.96 * s, y - 0.06 * s); g.lineTo(x + 0.12 * s, y - 0.06 * s); g.lineTo(x + 0.02 * s, y - 0.2 * s); g.lineTo(x - 0.04 * s, y); g.lineTo(x - 0.3 * s, y); g.quadraticCurveTo(x - 0.4 * s, y - 0.5 * s, x - 0.3 * s, y - 1.5 * s);
}

const PAINT: Partial<Record<ArtName, (g: Ctx, w: number, h: number) => void>> = {
  hay(g, w, h) { const rnd = dice(61); g.fillStyle = "#8a6a34"; g.fillRect(0, 0, w, h); g.lineCap = "round"; for (let i = 0; i < 2600; i++) { const x = rnd() * w, y = rnd() * h, a = (rnd() - 0.5) * 1.3, l = 10 + rnd() * 26, k = 0.6 + rnd() * 0.55; g.strokeStyle = `rgb(${(204 * k) | 0},${(164 * k) | 0},${(86 * k) | 0})`; g.lineWidth = 1 + rnd() * 1.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } g.fillStyle = "rgba(60,38,14,.35)"; g.fillRect(0, h - 14, w, 14); g.strokeStyle = "#4a2a16"; g.lineWidth = 7; for (const k of [0.26, 0.74]) { g.beginPath(); g.moveTo(w * k, 0); g.lineTo(w * k, h); g.stroke(); } },
  brick(g, w, h) {
    const rnd = dice(41), rows = 42, bh = h / rows, bw = w / 14; g.fillStyle = "#5c4a42"; g.fillRect(0, 0, w, h);
    for (let j = 0; j < rows; j++) for (let i = -1; i < 14; i++) { const k = 0.78 + rnd() * 0.36, d = rnd() > 0.93 ? 0.55 : 1, x = (i + (j % 2) / 2) * bw; g.fillStyle = `rgb(${(168 * k * d) | 0},${(74 * k * d) | 0},${(54 * k * d) | 0})`; g.fillRect(x + 2, j * bh + 2, bw - 4, bh - 4); g.fillStyle = "rgba(255,220,190,.07)"; g.fillRect(x + 2, j * bh + 2, bw - 4, 3); }
    // the right edge repeats the left, so the wall runs on without a seam
    for (let j = 1; j < rows; j += 2) g.drawImage(g.canvas, ART.brick[0], ART.brick[1] + j * bh, bw / 2, bh, w - bw / 2, j * bh, bw / 2, bh);
  },
  wood(g, w, h) {
    const rnd = dice(7), rows = 14, bh = h / rows; for (let j = 0; j < rows; j++) for (let x = -rnd() * 300; x < w;) { const len = 280 + rnd() * 380, k = 0.72 + rnd() * 0.42; g.fillStyle = `rgb(${(128 * k) | 0},${(82 * k) | 0},${(50 * k) | 0})`; g.fillRect(x, j * bh, len, bh); g.strokeStyle = "rgba(35,16,6,.24)"; g.lineWidth = 1.4; for (let q = 0; q < 6; q++) { const y = j * bh + rnd() * bh; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + len * 0.3, y + rnd() * 8 - 4, x + len * 0.6, y + rnd() * 8 - 4, x + len, y); g.stroke(); } if (rnd() > 0.6) { g.fillStyle = "rgba(30,14,6,.35)"; g.beginPath(); g.ellipse(x + len * rnd(), j * bh + bh * rnd(), 26 * rnd() + 6, 7, 0, 0, 7); g.fill(); } g.fillStyle = "rgba(20,8,4,.8)"; g.fillRect(x + len - 2, j * bh, 3, bh); x += len; }
    g.fillStyle = "rgba(20,8,4,.75)"; for (let j = 0; j <= rows; j++) g.fillRect(0, j * bh - 1, w, 3);
  },
  barn(g, w, h) { // old boards standing up, no two the same gray
    const rnd = dice(19), n = 11, bw = w / n; for (let i = 0; i < n; i++) { const k = 0.66 + rnd() * 0.5, warm = rnd(); g.fillStyle = `rgb(${((132 + warm * 26) * k) | 0},${((108 + warm * 4) * k) | 0},${(86 * k) | 0})`; g.fillRect(i * bw, 0, bw, h); g.strokeStyle = "rgba(30,20,12,.3)"; g.lineWidth = 1.5; for (let q = 0; q < 9; q++) { const x = i * bw + rnd() * bw; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + rnd() * 12 - 6, h * 0.3, x + rnd() * 12 - 6, h * 0.7, x, h); g.stroke(); } for (let q = 0; q < 2; q++) { g.fillStyle = "rgba(24,14,8,.5)"; g.beginPath(); g.ellipse(i * bw + bw * (0.25 + rnd() * 0.5), h * rnd(), 8, 13, 0, 0, 7); g.fill(); } g.fillStyle = "rgba(14,8,4,.85)"; g.fillRect(i * bw - 2, 0, 4, h); for (const y of [0.08, 0.5, 0.92]) { g.fillStyle = "#3a3230"; for (const e of [0.25, 0.75]) { g.beginPath(); g.arc((i + e) * bw, y * h, 3.4, 0, 7); g.fill(); } } }
  },
  tin(g, w) { const n = 4, t = w / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i * t, y = j * t; g.fillStyle = "#b9b2a4"; g.fillRect(x, y, t, t); g.strokeStyle = "#8d8576"; g.lineWidth = 5; g.strokeRect(x + 8, y + 8, t - 16, t - 16); g.strokeStyle = "#e2dccd"; g.lineWidth = 3; g.strokeRect(x + 12, y + 12, t - 24, t - 24); g.beginPath(); g.arc(x + t / 2, y + t / 2, t * 0.26, 0, 7); g.stroke(); g.fillStyle = "#d3ccbc"; for (let a = 0; a < 8; a++) { g.save(); g.translate(x + t / 2, y + t / 2); g.rotate((a * Math.PI) / 4); g.beginPath(); g.ellipse(0, -t * 0.15, 6, t * 0.1, 0, 0, 7); g.fill(); g.restore(); } } },
  checker(g, w) { const n = 6, t = w / n, rnd = dice(3); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = 0.92 + rnd() * 0.1, v = (i + j) % 2 ? [186, 44, 34] : [236, 228, 210]; g.fillStyle = `rgb(${v.map((q) => (q * k) | 0).join(",")})`; g.fillRect(i * t, j * t, t, t); g.strokeStyle = "rgba(40,20,14,.5)"; g.lineWidth = 1.5; g.strokeRect(i * t, j * t, t, t); } },
  hex(g, w, h) { g.fillStyle = "#6f6a62"; g.fillRect(0, 0, w, h); const nx = 12, ny = 14, sx = w / nx, sy = h / ny; for (let j = -1; j <= ny; j++) for (let i = -1; i <= nx; i++) { const x = (i + (j & 1) * 0.5 + 0.5) * sx, y = (j + 0.5) * sy; g.fillStyle = (i * 2 + (j & 1) + j * 3 + 60) % 6 === 0 ? "#2b2624" : "#e6ddcb"; g.beginPath(); for (let a = 0; a < 6; a++) g.lineTo(x + Math.sin((a * Math.PI) / 3) * sx * 0.53, y + Math.cos((a * Math.PI) / 3) * sy * 0.62); g.fill(); } },
  subway(g, w, h) { const rows = 12, bh = h / rows, bw = w / 6, rnd = dice(5); g.fillStyle = "#8f8a80"; g.fillRect(0, 0, w, h); for (let j = 0; j < rows; j++) for (let i = -1; i < 6; i++) { const k = 0.94 + rnd() * 0.08; g.fillStyle = `rgb(${(238 * k) | 0},${(234 * k) | 0},${(222 * k) | 0})`; g.fillRect((i + (j % 2) / 2) * bw + 1.5, j * bh + 1.5, bw - 3, bh - 3); g.fillStyle = "rgba(255,255,255,.5)"; g.fillRect((i + (j % 2) / 2) * bw + 5, j * bh + 4, bw - 12, 3); } },
  loco(g, w, h) { // the 5:15 to Last Call comes round the bend with a guitar where the bell should be
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, "#1c2c4c"); sky.addColorStop(0.5, "#c2503a"); sky.addColorStop(0.75, "#f2a34c"); g.fillStyle = sky; g.fillRect(0, 0, w, h); g.fillStyle = "#ffe2a0"; g.beginPath(); g.arc(w * 0.24, h * 0.55, 120, 0, 7); g.fill();
    for (const [y, c, a] of [[0.6, "#7a3040", 60], [0.68, "#542339", 44], [0.77, "#35182c", 26]] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 20) g.lineTo(x, h * y + Math.sin(x * 0.006 + a) * a + Math.sin(x * 0.019) * a * 0.3); g.lineTo(w, h); g.fill(); }
    g.fillStyle = "#1f0f16"; g.fillRect(0, h * 0.88, w, h * 0.12); g.fillStyle = "#6b4a34"; for (let x = 0; x < w; x += 46) g.fillRect(x, h * 0.895, 26, 30); g.fillStyle = "#c9c1b2"; g.fillRect(0, h * 0.885, w, 8);
    for (let i = 0; i < 9; i++) { const t = i / 8; g.fillStyle = `rgba(255,${232 - i * 8},${214 - i * 10},${0.72 - t * 0.45})`; g.beginPath(); g.arc(1120 - t * 760 + Math.sin(i * 2) * 26, h * 0.27 - t * 110 - Math.abs(Math.sin(i)) * 30, 42 + t * 78, 0, 7); g.fill(); }
    engine(g, 640, h * 0.885, 158, "#b3261e", "#e6b04a"); for (const [i, c] of (["#2f5d62", "#d08a2e"] as const).entries()) { const x = 60 + i * 285; g.fillStyle = c; g.fillRect(x, h * 0.52, 262, 220); g.fillStyle = "#1a1a1e"; g.fillRect(x - 8, h * 0.49, 278, 24); g.fillStyle = "#ffdf96"; for (let k = 0; k < 4; k++) g.fillRect(x + 18 + k * 60, h * 0.565, 44, 84); for (const e of [50, 212]) { g.fillStyle = "#1a1a1e"; g.beginPath(); g.arc(x + e, h * 0.845, 34, 0, 7); g.fill(); g.strokeStyle = "#e6b04a"; g.lineWidth = 7; g.beginPath(); g.arc(x + e, h * 0.845, 27, 0, 7); g.stroke(); } text(g, i ? "REGRETS" : "GUITARS", x + 131, h * 0.735, 38, 230, CREAM); }
    guitarShape(g, 960, h * 0.33, 92, "#f0b04a", 1.2); text(g, "ALL ABOARD, MIND YOUR BOOTS", w / 2, 78, 92, w * 0.86, CREAM); text(g, "the 5:15 to Last Call, stopping at every bar", w / 2, 150, 42, w * 0.7, GOLD, SCRIPT);
  },
  map(g, w, h) { // the whole street as a transit map
    board(g, w, h, "#f4ecd8", INK, 14); text(g, "THE BROADWAY LINE", w / 2, 84, 84, w * 0.8, INK); text(g, "please stand clear of the closing time", w / 2, 146, 34, w * 0.6, "#7a4a30", SANS, "600");
    const line = (c: string, p: readonly (readonly [number, number])[]): void => { g.strokeStyle = c; g.lineWidth = 26; g.lineJoin = g.lineCap = "round"; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
    line("#2f6f9f", [[110, 650], [420, 650], [620, 450], [1480, 450]]); line(RED, [[110, 330], [560, 330], [680, 450], [1000, 450], [1180, 630], [1490, 630]]); line("#d9992b", [[820, 230], [820, 700]]);
    const stop = (x: number, y: number, name: string, dy: number, big = false): void => { g.fillStyle = "#fff"; g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.arc(x, y, big ? 27 : 17, 0, 7); g.fill(); g.stroke(); text(g, name, x, y + dy, big ? 40 : 27, 230, INK, SANS); };
    stop(150, 330, "First Beer", -42); stop(330, 330, "Second Beer", 46); stop(510, 330, "Hat Shop", -42); stop(150, 650, "Hotel", 46); stop(390, 650, "Water (request stop)", 46); stop(690, 450, "Boots", 50); stop(820, 450, "CENTRAL", -56, true); stop(960, 450, "Chicken", 48); stop(1120, 450, "More Boots", -42); stop(1290, 450, "Karaoke", -42); stop(1450, 450, "River", -42); stop(1210, 630, "Third Beer?", 46); stop(1450, 630, "Tomorrow", 46); stop(820, 250, "Track 3", -36); stop(820, 680, "The Bull", 42);
  },
  quilt(g, w) { const n = 4, t = w / n, c = ["#b3361f", "#e2b04a", "#2f5d62", "#f1e4c8", "#7a3b56", "#4a6b3a"]; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i * t, y = j * t, k = (i * 3 + j * 5) % 6; g.fillStyle = c[3]!; g.fillRect(x, y, t, t); g.fillStyle = c[k === 3 ? 0 : k]!; for (let q = 0; q < 4; q++) { g.save(); g.translate(x + t / 2, y + t / 2); g.rotate((q * Math.PI) / 2); g.beginPath(); g.moveTo(0, 0); g.lineTo(t * 0.46, -t * 0.46); g.lineTo(t * 0.46, 0); g.fill(); g.fillStyle = c[(k + 2) % 6 === 3 ? 1 : (k + 2) % 6]!; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -t * 0.46); g.lineTo(t * 0.23, -t * 0.23); g.fill(); g.restore(); g.fillStyle = c[k === 3 ? 0 : k]!; } g.strokeStyle = "#5a2a1a"; g.lineWidth = 8; g.strokeRect(x, y, t, t); } },
  central(g, w, h) {
    board(g, w, h, "#150b08", "#6b2a1a", 12); neon(g, "HONKY TONK", w * 0.5, h * 0.26, 150, w * 0.78, "#ff4a2e", SLAB); neon(g, "CENTRAL", w * 0.5, h * 0.58, 230, w * 0.86, "#ffb02e", SLAB);
    tube(g, () => { g.moveTo(90, h * 0.84); g.lineTo(w - 90, h * 0.84); g.moveTo(90, h * 0.9); g.lineTo(w - 90, h * 0.9); }, "#4fb4ff", 9); for (let x = 130; x < w - 90; x += 74) tube(g, () => { g.moveTo(x, h * 0.815); g.lineTo(x, h * 0.925); }, "#4fb4ff", 6);
  },
  menu(g, w, h) {
    board(g, w, h, "#20262a", "#c98d3c", 12); text(g, "DEPARTURES FROM SOBRIETY", w / 2, 62, 44, w - 70, GOLD); const rows = [["Pickup Light", "6"], ["Banjo Bock", "7"], ["Gravy Boat Stout", "8"], ["Bootwater Lager", "7"], ["Water, tap", "0"], ["Water, sad", "5"], ["Lonely Mule", "11"], ["The Baggage Claim", "14"], ["The Emergency Brake", "14"], ["The Conductor's Cut", "15"], ["Espresso Martini", "no"], ["A bucket of something", "28"]] as const;
    rows.forEach(([a, b], i) => { const y = 130 + i * 54; text(g, a, 44, y, 34, w - 170, i % 2 ? "#ffe9c7" : "#ffffff", SANS, "600", "left"); g.fillStyle = "#6d6a60"; for (let x = w - 190; x < w - 110; x += 14) g.fillRect(x, y + 10, 4, 4); text(g, b, w - 44, y, 36, 90, GOLD, SLAB, "bold", "right"); }); text(g, "prices subject to the band", w / 2, h - 70, 32, w - 80, "#ff8f6a", SCRIPT); text(g, "last call is a train, not a suggestion", w / 2, h - 34, 24, w - 80, "#cfc8b8", SANS, "500");
  },
  menu2(g, w, h) {
    board(g, w, h, "#f3e2bd", "#8b2d20", 14); text(g, "DINING CAR", w / 2, 74, 74, w - 80, "#8b2d20"); text(g, "food at the speed of a freight train", w / 2, 128, 28, w - 90, "#5a3a22", SANS, "600"); const rows = [["Fried pickles", "with more pickles"], ["Hot wings", "conductor recommended"], ["Pulled pork", "pushed, on request"], ["Nachos, one track", "or double track"], ["Burger", "medium, whatever you say"], ["Tots", "you will not share them"], ["Pie", "ask what kind, we also wonder"]] as const;
    rows.forEach(([a, b], i) => { const y = 196 + i * 88; text(g, a, w / 2, y, 46, w - 90, INK); text(g, b, w / 2, y + 36, 24, w - 90, "#8b2d20", SANS, "600"); }); text(g, "tickets, please", w / 2, h - 46, 40, w - 90, "#8b2d20", SCRIPT);
  },
  moon(g, w, h) { // painted on the loft's long wall
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, "#0f1633"); sky.addColorStop(1, "#6a3d7c"); g.fillStyle = sky; g.fillRect(0, 0, w, h); const rnd = dice(23); g.fillStyle = "#fff6d8"; for (let i = 0; i < 120; i++) { const r = rnd() * 2.4 + 0.6; g.beginPath(); g.arc(rnd() * w, rnd() * h * 0.7, r, 0, 7); g.fill(); } g.fillStyle = "#ffe9b0"; g.beginPath(); g.arc(w * 0.74, h * 0.32, 92, 0, 7); g.fill(); g.fillStyle = "#f3d28c"; for (const [a, b, r] of [[-30, -20, 18], [28, 14, 24], [-8, 44, 12]] as const) { g.beginPath(); g.arc(w * 0.74 + a, h * 0.32 + b, r, 0, 7); g.fill(); }
    g.fillStyle = "#1b1230"; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 16) g.lineTo(x, h * 0.78 + Math.sin(x * 0.007) * 26); g.lineTo(w, h); g.fill(); g.fillStyle = "#5e1f1c"; g.beginPath(); g.moveTo(190, h * 0.84); g.lineTo(190, h * 0.52); g.lineTo(250, h * 0.38); g.lineTo(350, h * 0.3); g.lineTo(450, h * 0.38); g.lineTo(510, h * 0.52); g.lineTo(510, h * 0.84); g.fill(); g.strokeStyle = "#f1e4c8"; g.lineWidth = 7; g.strokeRect(300, h * 0.62, 100, h * 0.22); g.beginPath(); g.moveTo(300, h * 0.62); g.lineTo(400, h * 0.84); g.moveTo(400, h * 0.62); g.lineTo(300, h * 0.84); g.stroke(); g.fillStyle = "#ffd98a"; g.fillRect(326, h * 0.42, 48, 48);
    g.strokeStyle = "#0b0818"; g.lineWidth = 9; g.beginPath(); g.moveTo(560, h * 0.86); g.lineTo(w, h * 0.86); g.stroke(); engine(g, 760, h * 0.86, 62, "#2b1c44", "#8d74b8"); text(g, "THE LOFT AT THE END OF THE LINE", w * 0.5, h * 0.94, 46, w * 0.8, "#ffe9b0"); text(g, "everybody off", w * 0.5, 54, 56, w * 0.6, "#ffb7d2", SCRIPT);
  },
  track1(g, w, h) { track(g, w, h, "1", "MAIN LINE", "stage, dance floor, one bull", "#c23322"); }, track2(g, w, h) { track(g, w, h, "2", "THE DINING CAR", "booths, balcony, you can hear people", "#1f6f8b"); }, track3(g, w, h) { track(g, w, h, "3", "END OF THE LINE", "loft, games, poor decisions", "#7a3b9a"); },
  ticket(g, w, h) { board(g, w, h, "#7d2216", GOLD, 9); text(g, "TICKETS", w / 2, h * 0.36, 104, w - 70, CREAM); text(g, "no cover, one way only, no refunds on the night", w / 2, h * 0.74, 34, w - 60, GOLD, SANS, "600"); },
  steps(g, w, h) { // painted on the loft's floor: how to line dance in eight moves
    g.fillStyle = "#6b4730"; g.fillRect(0, 0, w, h); const rnd = dice(77); g.strokeStyle = "rgba(30,14,6,.35)"; for (let i = 0; i < 60; i++) { const y = rnd() * h; g.lineWidth = 1 + rnd() * 2; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + rnd() * 6 - 3); g.stroke(); } g.strokeStyle = "#ffd98a"; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
    const words = ["LEFT", "RIGHT", "KICK", "SORRY", "SPIN", "OTHER SPIN", "CLAP", "WHERE AM I"]; words.forEach((t, i) => { const x = 126 + (i % 4) * 214, y = i < 4 ? 170 : 360; for (const e of [-1, 1]) { g.save(); g.translate(x + e * 34, y - (e > 0 ? 22 : 0)); g.rotate(e * 0.16 + (i % 3) * 0.2); g.fillStyle = i % 2 ? "#f3e6c8" : "#ff9a4a"; g.beginPath(); g.ellipse(0, -14, 19, 36, 0, 0, 7); g.fill(); g.fillRect(-13, 28, 26, 22); g.restore(); } text(g, `${i + 1}. ${t}`, x, y + 86, 34, 190, "#fff3d8", SANS); });
  },
  bull(g, w, h) { board(g, w, h, "#ffd35a", "#5a1a10", 10); text(g, "MEET", w / 2, 60, 46, w - 60, "#5a1a10"); text(g, "KEVIN", w / 2, 122, 92, w - 50, "#c23322"); g.fillStyle = "#5a2a18"; g.beginPath(); g.ellipse(w / 2, 252, 66, 58, 0, 0, 7); g.fill(); g.strokeStyle = "#f3ead6"; g.lineWidth = 17; g.lineCap = "round"; for (const e of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 + e * 52, 216); g.quadraticCurveTo(w / 2 + e * 116, 212, w / 2 + e * 114, 156); g.stroke(); } g.fillStyle = "#e6b89a"; g.beginPath(); g.ellipse(w / 2, 284, 42, 28, 0, 0, 7); g.fill(); g.fillStyle = "#1d120d"; for (const e of [-1, 1]) { g.beginPath(); g.arc(w / 2 + e * 24, 236, 8, 0, 7); g.arc(w / 2 + e * 15, 284, 6, 0, 7); g.fill(); } text(g, "he is a machine", w / 2, 350, 30, w - 60, INK, SANS); text(g, "and still has bad days", w / 2, 384, 30, w - 60, INK, SANS); text(g, "RECORD: 2.4 SECONDS", w / 2, 444, 34, w - 50, "#c23322"); },
  boots(g, w, h) { board(g, w, h, "#7d2216", GOLD, 9); text(g, "BOOTS", w / 2, h * 0.38, 92, w - 60, CREAM); text(g, "a restroom", w / 2, h * 0.76, 30, w - 60, GOLD, SANS, "600"); }, hats(g, w, h) { board(g, w, h, "#1f4e5f", GOLD, 9); text(g, "HATS", w / 2, h * 0.38, 92, w - 60, CREAM); text(g, "the same restroom, different door", w / 2, h * 0.76, 28, w - 50, GOLD, SANS, "600"); },
  kitchen(g, w, h) { board(g, w, h, "#f3e2bd", "#8b2d20", 9); text(g, "KITCHEN", w / 2, h * 0.36, 82, w - 60, "#8b2d20"); text(g, "runs on time, about half the time", w / 2, h * 0.75, 28, w - 50, INK, SANS, "600"); },
  luggage(g, w, h) { board(g, w, h, "#33302c", GOLD, 9); text(g, "LOST LUGGAGE", w / 2, h * 0.36, 82, w - 60, GOLD); text(g, "shirts, hats, dignity (sold out)", w / 2, h * 0.75, 32, w - 50, CREAM, SANS, "600"); },
  exit(g, w, h) { board(g, w, h, "#1d0d0d", "#3a2a2a", 6); text(g, "EXIT", w / 2, h * 0.54, 84, w - 40, "#ff5140", SANS); },
  capacity(g, w, h) { board(g, w, h, "#f4efe6", "#8c7c6c", 5); text(g, "MAXIMUM OCCUPANCY 840", w / 2, h * 0.26, 34, w - 50, INK, SANS); text(g, "OF WHOM SINGING ALONG: 840", w / 2, h * 0.5, 30, w - 50, RED, SANS); text(g, "Kevin counts as two.", w / 2, h * 0.76, 24, w - 50, INK, SANS, "500"); },
  wash(g, w, h) { board(g, w, h, "#1f4e5f", CREAM, 7); text(g, "BAND MUST WASH HANDS", w / 2, h * 0.36, 40, w - 44, CREAM); text(g, "drummers, feet too", w / 2, h * 0.68, 30, w - 44, GOLD, SANS, "600"); },
  tip(g, w, h) { board(g, w, h, "#f3e2bd", RED, 7); text(g, "TIPS", w / 2, h * 0.36, 76, w - 40, RED); text(g, "THAT SONG: $100", w / 2, h * 0.68, 26, w - 36, INK, SANS); text(g, "not that song: $200", w / 2, h * 0.84, 22, w - 36, INK, SANS); },
  windowSeat(g, w, h) { board(g, w, h, "#1f6f8b", CREAM, 8); text(g, "WINDOW", w / 2, h * 0.38, 68, w - 50, CREAM); text(g, "restroom, no window", w / 2, h * 0.76, 26, w - 46, GOLD, SANS, "600"); }, aisleSeat(g, w, h) { board(g, w, h, "#8b2d20", CREAM, 8); text(g, "AISLE", w / 2, h * 0.38, 68, w - 50, CREAM); text(g, "restroom, no aisle", w / 2, h * 0.76, 26, w - 46, GOLD, SANS, "600"); },
  green(g, w, h) { board(g, w, h, "#2f5d3a", CREAM, 7); text(g, "GREEN ROOM", w / 2, h * 0.36, 48, w - 40, CREAM); text(g, "band only, which is", w / 2, h * 0.66, 22, w - 40, GOLD, SANS, "600"); text(g, "everybody in this town", w / 2, h * 0.8, 22, w - 40, GOLD, SANS, "600"); },
};
function track(g: Ctx, w: number, h: number, n: string, name: string, line: string, tone: string): void {
  g.fillStyle = "#f4ecd8"; g.fillRect(0, 0, w, h); g.strokeStyle = INK; g.lineWidth = 9; g.strokeRect(9, 9, w - 18, h - 18); g.fillStyle = tone; g.beginPath(); g.arc(120, h / 2, 82, 0, 7); g.fill(); text(g, n, 120, h / 2 + 6, 130, 130, "#fff"); text(g, "TRACK " + n, 232, h * 0.26, 38, 300, tone, SANS, "bold", "left"); text(g, name, 232, h * 0.52, 66, w - 262, INK, SLAB, "bold", "left"); text(g, line, 232, h * 0.8, 30, w - 262, "#5a4030", SANS, "600", "left");
}
for (const n of NEONS) PAINT[n] = (g, w, h) => {
  const [a, c, b] = NEON[n]; g.fillStyle = "#140c0a"; g.fillRect(0, 0, w, h); const caps = a === a.toUpperCase(), y = b ? h * 0.42 : h * 0.52;
  if (n === "howdy") tube(g, () => { g.ellipse(w / 2, h / 2, w * 0.45, h * 0.41, 0, 0, 7); }, "#ffc84a", 6); else tube(g, () => { g.roundRect(14, 14, w - 28, h - 28, 26); }, n === "regret" || n === "open" ? "#4fb4ff" : "#ff5a3a", 5);
  neon(g, a, w / 2, y, caps ? 74 : 86, w * 0.8, c, caps ? SLAB : SCRIPT); if (b) text(g, b, w / 2, h * 0.76, 24, w * 0.74, "#ffe9c7", SANS, "600");
};
for (const n of POSTERS) PAINT[n] = (g, w, h) => {
  const [bg, ink, [a, b, c]] = POSTER[n], i = POSTERS.indexOf(n); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = ink; g.globalAlpha = 0.12; for (let k = 0; k < 14; k++) { g.beginPath(); g.moveTo(w / 2, h * 0.55); const t = (k / 14) * Math.PI * 2; g.lineTo(w / 2 + Math.cos(t) * 420, h * 0.55 + Math.sin(t) * 420); g.lineTo(w / 2 + Math.cos(t + 0.22) * 420, h * 0.55 + Math.sin(t + 0.22) * 420); g.fill(); } g.globalAlpha = 1; g.strokeStyle = ink; g.lineWidth = 6; g.strokeRect(11, 11, w - 22, h - 22);
  text(g, a, w / 2, 56, 42, w - 44, ink); text(g, b, w / 2, 106, 46, w - 40, ink); text(g, c, w / 2, h - 38, 22, w - 40, ink, SANS, "600");
  if (n === "lostboot" || n === "dance" || n === "bride") { g.fillStyle = ink; g.beginPath(); bootPath(g, w * 0.4, 360, 128); g.fill(); } else if (n === "quiet" || n === "mind" || n === "band1") engine(g, 36, 330, 54, ink, bg, ink); else if (n === "wings") { g.fillStyle = ink; for (const e of [-1, 1]) for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(w / 2 + e * (36 + k * 22), 246 - k * 14, 22, 62 - k * 9, e * 0.5, 0, 7); g.fill(); } } else guitarShape(g, w / 2, 268, 96, ink, i % 2 ? 0.5 : -0.4);
};

export function paintHonkyTonk(g: Ctx): void {
  g.fillStyle = "#4a352a"; g.fillRect(0, 0, SHEET, SHEET); // solid between the pictures too, since a face far away blends them
  for (const [name, [x, y, w, h]] of Object.entries(ART) as [ArtName, Region][]) {
    g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); PAINT[name]?.(g, w, h); g.restore();
    const c = g.canvas, m = GAP / 2; // stretch the edges into the margin
    g.drawImage(c, x, y, 1, h, x - m, y, m, h); g.drawImage(c, x + w - 1, y, 1, h, x + w, y, m, h); g.drawImage(c, x - m, y, w + 2 * m, 1, x - m, y - m, w + 2 * m, m); g.drawImage(c, x - m, y + h - 1, w + 2 * m, 1, x - m, y + h, w + 2 * m, m);
  }
  g.fillStyle = "#fff"; g.fillRect(0, SHEET - 24, 24, 24);
}
