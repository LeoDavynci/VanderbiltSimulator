// Every printed surface of Casa Rosa on one sheet: brick, boards, tile, wallpaper, murals, posters and the neon. Drawn from scratch, no image files,
// no real people and no real brands. The bottom left corner stays white: faces without a picture take their color from there.
import { CONFIG } from "../../core/config";

export type Region = readonly [x: number, y: number, w: number, h: number];
export const SHEET = CONFIG.casaRosa.atlasSize;
type Ctx = CanvasRenderingContext2D;

const GAP = 16; // printed margin round each picture, so far away views do not mix neighbors
const POSTERS = ["bingo", "boot", "school", "race", "warning", "saddle"] as const;
const PAPEL = 5;

export const ART = {
  brick: [16, 16, 992, 992], wood: [1040, 16, 992, 992], roses: [2064, 16, 992, 992],
  talavera: [3088, 16, 480, 480], harlequin: [3600, 16, 480, 480], damask: [3088, 528, 480, 480], tin: [3600, 528, 480, 480],
  desert: [16, 1040, 2016, 1000], garden: [2064, 1040, 1000, 1000], skull: [3096, 1040, 984, 1000],
  menu: [16, 2072, 700, 1000], honky: [748, 2072, 900, 480], rosa: [748, 2584, 1300, 420], live: [1680, 2072, 700, 480], margarita: [2412, 2072, 1100, 400],
  tequila: [3544, 2072, 536, 536], nest: [2080, 2584, 700, 420], disco: [2812, 2504, 700, 480], cocina: [3544, 2640, 536, 300], tienda: [16, 3104, 700, 300],
  vaqueros: [748, 3036, 420, 200], vaqueras: [1200, 3036, 420, 200], bano: [1652, 3036, 380, 200], exit: [2064, 3036, 260, 120], serenade: [2356, 3036, 480, 300], capacity: [2868, 3016, 420, 260],
  boots: [3320, 3016, 380, 260], comedor: [748, 3268, 800, 240], hat: [3732, 2972, 340, 300], tee: [3732, 3304, 340, 380], shelf: [16, 3436, 700, 260], agave: [2064, 3368, 480, 300],
  ...Object.fromEntries(POSTERS.map((p, i) => [p, [748 + i * 212, 3540, 196, 280] as Region])) as Record<(typeof POSTERS)[number], Region>,
  ...Object.fromEntries(Array.from({ length: PAPEL }, (_, i) => [`papel${i}`, [2580 + i * 220, 3368, 204, 270] as Region])) as Record<`papel${number}`, Region>,
} satisfies Record<string, Region>;
export type ArtName = keyof typeof ART;
export const papel = (i: number): ArtName => `papel${((i % PAPEL) + PAPEL) % PAPEL}` as ArtName;

const SCRIPT = "'Brush Script MT', 'Segoe Script', 'Snell Roundhand', 'URW Chancery L', 'Z003', cursive", SLAB = "Rockwell, 'Roboto Slab', 'DejaVu Serif', Georgia, serif", SANS = "'Arial Narrow', 'Liberation Sans Narrow', Arial, 'Liberation Sans', sans-serif";
const PINK = "#ff4fa3", HOT = "#ff1f8a", CREAM = "#fff1dc", TEAL = "#1f9e98", GOLD = "#ffc845", INK = "#24121f", LEAF = "#3f8f55";

function dice(seed: number): () => number { let s = seed; return () => { s = (Math.imul(s, 48271) >>> 0) % 2147483647; return s / 2147483647; }; }

/** Text squeezed to a width, centered. */
function text(g: Ctx, words: string, x: number, y: number, size: number, max: number, color: string, font: string = SLAB, weight = "bold"): void {
  g.font = `${weight} ${size}px ${font}`;
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = color;
  g.fillText(words, x, y, max);
}

/** Lettering bent from glass tube: a wide glow, the colored tube, a white hot middle. */
function neon(g: Ctx, words: string, x: number, y: number, size: number, max: number, color: string, font = SCRIPT, weight = "bold"): void {
  g.save();
  g.font = `${weight} ${size}px ${font}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  g.shadowColor = color; g.shadowBlur = size * 0.32; g.strokeStyle = color; g.lineWidth = size * 0.075;
  for (let i = 0; i < 2; i++) g.strokeText(words, x, y, max);
  g.shadowBlur = 0; g.strokeStyle = "#fff4fa"; g.lineWidth = size * 0.026; g.strokeText(words, x, y, max);
  g.restore();
}
/** Marquee letters: a pink face, a bright edge, and a bulb every few centimeters along it. */
function bulbs(g: Ctx, words: string, x: number, y: number, size: number, max: number): void {
  g.save(); g.font = `900 ${size}px 'Arial Black', 'Liberation Sans', ${SANS}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineCap = "round";
  g.shadowColor = "#ff4fb4"; g.shadowBlur = size * 0.3; g.fillStyle = "#d6308f"; g.fillText(words, x, y, max); g.shadowBlur = 0; g.strokeStyle = "#ff9ad6"; g.lineWidth = size * 0.05; g.strokeText(words, x, y, max);
  g.strokeStyle = "#fff2fb"; g.lineWidth = size * 0.055; g.setLineDash([0.1, size * 0.13]); g.strokeText(words, x, y, max); g.restore();
}
/** A line of tube. */
function tube(g: Ctx, path: () => void, color: string, width: number): void {
  g.save(); g.lineCap = g.lineJoin = "round"; g.shadowColor = color; g.shadowBlur = width * 3.4; g.strokeStyle = color; g.lineWidth = width;
  for (let i = 0; i < 2; i++) { g.beginPath(); path(); g.stroke(); }
  g.shadowBlur = 0; g.strokeStyle = "#fff4fa"; g.lineWidth = width * 0.36; g.beginPath(); path(); g.stroke(); g.restore();
}

function rose(g: Ctx, x: number, y: number, r: number, color: string, deep: string, leaves = true): void {
  if (leaves) for (const a of [0.5, 2.6, 4.4]) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = LEAF; g.beginPath(); g.ellipse(r * 1.15, 0, r * 0.55, r * 0.26, 0, 0, 7); g.fill(); g.strokeStyle = "#2b6b3e"; g.lineWidth = r * 0.05; g.beginPath(); g.moveTo(r * 0.7, 0); g.lineTo(r * 1.6, 0); g.stroke(); g.restore(); }
  for (const [ring, n, size] of [[0.62, 6, 0.5], [0.36, 5, 0.42]] as const) for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + ring * 5;
    g.fillStyle = i % 2 ? color : deep; g.beginPath(); g.arc(x + Math.cos(a) * r * ring, y + Math.sin(a) * r * ring, r * size, 0, 7); g.fill();
    g.strokeStyle = deep; g.lineWidth = r * 0.05; g.stroke();
  }
  g.fillStyle = color; g.beginPath(); g.arc(x, y, r * 0.36, 0, 7); g.fill();
  g.strokeStyle = deep; g.lineWidth = r * 0.07; g.beginPath();
  for (let t = 0; t < 12; t += 0.3) g.lineTo(x + Math.cos(t) * r * 0.03 * t, y + Math.sin(t) * r * 0.03 * t);
  g.stroke();
}

function saguaro(g: Ctx, x: number, foot: number, h: number, color: string, rib: string): void {
  const w = h * 0.17;
  const arm = (side: number, from: number, up: number): void => { g.beginPath(); g.moveTo(x, foot - from); g.lineTo(x + side * w * 1.5, foot - from); g.quadraticCurveTo(x + side * w * 1.9, foot - from, x + side * w * 1.9, foot - from - w * 0.6); g.lineTo(x + side * w * 1.9, foot - from - up); g.stroke(); };
  g.save(); g.lineCap = "round"; g.lineJoin = "round";
  for (const [c, k] of [[color, 1], [rib, 0.12]] as const) {
    g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); g.moveTo(x, foot); g.lineTo(x, foot - h + w / 2); g.stroke();
    g.lineWidth = w * 0.7 * k; arm(-1, h * 0.36, h * 0.24); arm(1, h * 0.48, h * 0.3);
  }
  g.fillStyle = PINK; for (const [dx, dy] of [[0, h], [-w * 1.9, h * 0.62], [w * 1.9, h * 0.8]] as const) { g.beginPath(); g.arc(x + dx, foot - dy, w * 0.26, 0, 7); g.fill(); }
  g.restore();
}

type Painter = (g: Ctx, w: number, h: number) => void;
const board = (g: Ctx, w: number, h: number, bg: string, edge: string, line = 10): void => { g.fillStyle = edge; g.fillRect(0, 0, w, h); g.fillStyle = bg; g.fillRect(line, line, w - 2 * line, h - 2 * line); };

const PAINT: Partial<Record<ArtName, Painter>> = {
  // Old party wall: red brick with whitewash worn half off it.
  brick(g, w, h) {
    const rnd = dice(71), rows = 44, cols = 14, bh = h / rows, bw = w / cols;
    g.fillStyle = "#a99c93"; g.fillRect(0, 0, w, h);
    for (let j = 0; j < rows; j++) for (let i = -1; i < cols; i++) {
      const x = (i + (j % 2) / 2) * bw, worn = Math.sin(i * 1.3 + j * 0.21) + Math.sin(j * 0.33 - i * 0.5) + rnd() * 1.3 - 0.4, k = 0.82 + rnd() * 0.3;
      const c = worn > 0.7 ? [150 * k, 74 * k, 58 * k] : worn > 0.2 ? [186 * k, 132 * k, 116 * k] : [225 * k, 208 * k, 198 * k];
      g.fillStyle = `rgb(${c.map((v) => Math.min(255, v) | 0).join(",")})`;
      for (const dx of i < 0 ? [0, w] : [0]) g.fillRect(x + dx + 2, j * bh + 2, bw - 4, bh - 4);
    }
    for (let i = 0; i < 2600; i++) { g.fillStyle = rnd() > 0.5 ? "rgba(255,245,238,.13)" : "rgba(50,20,20,.12)"; g.fillRect(rnd() * w, rnd() * h, 3 + rnd() * 26, 2 + rnd() * 5); }
  },
  wood(g, w, h) {
    const rnd = dice(19), rows = 24, bh = h / rows;
    for (let j = 0; j < rows; j++) for (let x = -rnd() * 400; x < w;) {
      const len = 260 + rnd() * 380, k = 0.72 + rnd() * 0.42;
      g.fillStyle = `rgb(${(124 * k) | 0},${(74 * k) | 0},${(52 * k) | 0})`; g.fillRect(x, j * bh, len, bh);
      g.strokeStyle = "rgba(40,18,10,.22)"; g.lineWidth = 1.4;
      for (let q = 0; q < 6; q++) { const y = j * bh + rnd() * bh; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + len * 0.3, y + rnd() * 8 - 4, x + len * 0.6, y + rnd() * 8 - 4, x + len, y); g.stroke(); }
      g.fillStyle = "rgba(25,10,8,.8)"; g.fillRect(x + len - 2, j * bh, 3, bh); x += len;
    }
    g.fillStyle = "rgba(25,10,8,.75)"; for (let j = 0; j <= rows; j++) g.fillRect(0, j * bh - 1, w, 3);
  },
  // Wallpaper: roses and little saguaros on blush.
  roses(g, w, h) {
    g.fillStyle = "#f6b8c9"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#f3a9bf"; for (let i = 0; i < 8; i += 2) g.fillRect((i * w) / 8, 0, w / 8, h);
    const n = 4, s = w / n;
    for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) {
      const x = (i + 0.5) * s, y = (j + 0.5 + (i & 1) * 0.5) * s;
      if ((i + 2 * j) % 2 === 0) rose(g, x, y, s * 0.2, "#e8356f", "#a81648"); else { saguaro(g, x, y + s * 0.26, s * 0.52, "#4f9a6a", "#38764f"); }
      rose(g, x + s * 0.5, y + s * 0.5, s * 0.075, "#ffd66b", "#d99a1e", false);
    }
  },
  // Painted tile, four different faces that meet in a bigger star.
  talavera(g, w) {
    const t = w / 4;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const cx = (i + 0.5) * t, cy = (j + 0.5) * t, odd = (i + j) % 2;
      g.fillStyle = odd ? "#fbeee6" : "#f7dfe0"; g.fillRect(i * t, j * t, t, t);
      g.fillStyle = odd ? "#e23f83" : "#1c7f93";
      for (let a = 0; a < 4; a++) { g.save(); g.translate(cx, cy); g.rotate((a * Math.PI) / 2); g.beginPath(); g.ellipse(0, -t * 0.27, t * 0.1, t * 0.17, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-t / 2, -t / 2); g.arc(-t / 2, -t / 2, t * 0.24, 0, Math.PI / 2); g.fill(); g.restore(); }
      g.strokeStyle = odd ? "#1c7f93" : "#e23f83"; g.lineWidth = t * 0.035; g.beginPath(); g.arc(cx, cy, t * 0.44, 0, 7); g.stroke();
      g.save(); g.translate(cx, cy); g.rotate(Math.PI / 4); g.fillStyle = "#f2a52b"; g.fillRect(-t * 0.1, -t * 0.1, t * 0.2, t * 0.2); g.restore();
      g.strokeStyle = "#c9b3ab"; g.lineWidth = 3; g.strokeRect(i * t, j * t, t, t);
    }
  },
  harlequin(g, w, h) {
    const n = 4, sx = w / n, sy = h / n, tones = ["#e79ab4", "#7c2b52", "#f3c9d2", "#b34f79"];
    for (let j = -1; j < n * 2 + 1; j++) for (let i = -1; i <= n; i++) {
      const cx = (i + (j % 2 ? 0.5 : 0)) * sx, cy = (j * sy) / 2, k = (((i * 2 + (j % 2 ? 1 : 0)) % 4) + 4 + j * 2) % 4;
      g.fillStyle = tones[(k + 4) % 4]!; g.beginPath(); g.moveTo(cx, cy - sy / 2); g.lineTo(cx + sx / 2, cy); g.lineTo(cx, cy + sy / 2); g.lineTo(cx - sx / 2, cy); g.closePath(); g.fill();
      g.strokeStyle = "#e9d8d2"; g.lineWidth = 4; g.stroke();
    }
  },
  // Flocked velvet paper: pointed ovals meeting at their tips, a flower in each.
  damask(g, w, h) {
    g.fillStyle = "#143a7c"; g.fillRect(0, 0, w, h); const sx = w / 2, sy = h / 2;
    for (let j = -1; j <= 4; j++) for (let i = -1; i <= 2; i++) {
      const x = (i + (j % 2 ? 1 : 0.5)) * sx, y = (j * sy) / 2 + sy / 4;
      const ogee = (k: number): void => { g.beginPath(); g.moveTo(x, y - (sy / 2) * k); g.bezierCurveTo(x + sx * 0.1 * k, y - sy * 0.26 * k, x + sx * 0.5 * k, y - sy * 0.2 * k, x + (sx / 2) * k, y); g.bezierCurveTo(x + sx * 0.5 * k, y + sy * 0.2 * k, x + sx * 0.1 * k, y + sy * 0.26 * k, x, y + (sy / 2) * k); g.bezierCurveTo(x - sx * 0.1 * k, y + sy * 0.26 * k, x - sx * 0.5 * k, y + sy * 0.2 * k, x - (sx / 2) * k, y); g.bezierCurveTo(x - sx * 0.5 * k, y - sy * 0.2 * k, x - sx * 0.1 * k, y - sy * 0.26 * k, x, y - (sy / 2) * k); };
      g.strokeStyle = "#2c62ad"; g.lineWidth = 10; ogee(0.96); g.stroke(); g.strokeStyle = "#1c4a90"; g.lineWidth = 5; ogee(0.78); g.stroke();
      g.fillStyle = "#2f66b4";
      for (const [turn, len] of [[0, 0.3], [0.75, 0.22], [-0.75, 0.22], [1.6, 0.2], [-1.6, 0.2], [Math.PI, 0.27], [2.4, 0.18], [-2.4, 0.18]] as const) { g.save(); g.translate(x, y); g.rotate(turn); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-sy * 0.09, -sy * len * 0.5, -sy * 0.05, -sy * len, 0, -sy * len); g.bezierCurveTo(sy * 0.05, -sy * len, sy * 0.09, -sy * len * 0.5, 0, 0); g.fill(); g.restore(); }
      g.fillStyle = "#143a7c"; g.beginPath(); g.arc(x, y, sy * 0.045, 0, 7); g.fill(); g.fillStyle = "#d9b45c"; g.beginPath(); g.arc(x, y, sy * 0.024, 0, 7); g.fill();
    }
  },
  tin(g, w, h) {
    const n = 3, s = w / n; g.fillStyle = "#f2b7c8"; g.fillRect(0, 0, w, h);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i * s, y = j * s;
      for (const [k, c] of [[0.02, "#d98aa4"], [0.06, "#ffd9e3"], [0.13, "#e39db3"], [0.17, "#f8c9d6"]] as const) { g.fillStyle = c; g.fillRect(x + s * k, y + s * k, s * (1 - 2 * k), s * (1 - 2 * k)); }
      for (let a = 0; a < 8; a++) { g.save(); g.translate(x + s / 2, y + s / 2); g.rotate((a * Math.PI) / 4); g.fillStyle = "#e08fab"; g.beginPath(); g.ellipse(0, -s * 0.17, s * 0.055, s * 0.12, 0, 0, 7); g.fill(); g.restore(); }
      g.fillStyle = "#fff0f4"; g.beginPath(); g.arc(x + s / 2, y + s / 2, s * 0.06, 0, 7); g.fill(); }
  },
  // The big mural: sundown over a desert that is mostly roses.
  desert(g, w, h) {
    const rnd = dice(5), sky = g.createLinearGradient(0, 0, 0, h * 0.72);
    for (const [k, c] of [[0, "#2b1256"], [0.32, "#8a1f73"], [0.62, "#ff4f7d"], [0.85, "#ff9b54"], [1, "#ffd36b"]] as const) sky.addColorStop(k, c);
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = "#fff3d8"; for (let i = 0; i < 130; i++) { const r = 1 + rnd() * 3; g.globalAlpha = 0.35 + rnd() * 0.65; g.fillRect(rnd() * w, rnd() * h * 0.34, r, r); } g.globalAlpha = 1;
    for (let i = 5; i >= 0; i--) { g.fillStyle = ["#fff0a8", "#ffd766", "#ffb257", "#ff8d5c", "#ff6d6b", "#f4517b"][i]!; g.globalAlpha = i ? 0.55 : 1; g.beginPath(); g.arc(w * 0.5, h * 0.62, h * (0.2 + i * 0.05), Math.PI, 0); g.fill(); } g.globalAlpha = 1;
    const mesa = (x: number, y: number, mw: number, mh: number, c: string): void => { g.fillStyle = c; g.beginPath(); g.moveTo(x - mw * 0.66, y); g.lineTo(x - mw * 0.44, y - mh); g.lineTo(x + mw * 0.42, y - mh); g.lineTo(x + mw * 0.66, y); g.fill(); g.fillStyle = "rgba(255,190,140,.35)"; g.fillRect(x - mw * 0.45, y - mh, mw * 0.88, mh * 0.12); };
    mesa(w * 0.15, h * 0.64, 340, 230, "#8c2a5b"); mesa(w * 0.31, h * 0.64, 190, 140, "#a43a5f"); mesa(w * 0.86, h * 0.64, 400, 260, "#7c2456"); mesa(w * 0.7, h * 0.64, 170, 120, "#a9405f");
    const ground = g.createLinearGradient(0, h * 0.62, 0, h); ground.addColorStop(0, "#e06a52"); ground.addColorStop(1, "#7a1f4d"); g.fillStyle = ground; g.fillRect(0, h * 0.62, w, h * 0.38);
    g.strokeStyle = "rgba(255,205,140,.4)"; g.lineWidth = 6; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(0, h * (0.68 + i * 0.06)); g.bezierCurveTo(w * 0.3, h * (0.65 + i * 0.06), w * 0.6, h * (0.73 + i * 0.06), w, h * (0.67 + i * 0.06)); g.stroke(); }
    for (const [x, y, s] of [[0.08, 0.93, 560], [0.24, 0.8, 270], [0.64, 0.78, 230], [0.78, 0.86, 380], [0.94, 0.95, 620]] as const) saguaro(g, w * x, h * y, s, "#1f6b4f", "#174d3c");
    // An armadillo with a better hat than yours.
    g.save(); g.translate(w * 0.47, h * 0.84); g.fillStyle = "#c9a79b"; g.beginPath(); g.ellipse(0, 0, 130, 74, 0, Math.PI, 0); g.fill(); g.strokeStyle = "#8d6a66"; g.lineWidth = 7; for (let i = -3; i < 4; i++) { g.beginPath(); g.ellipse(i * 30, 0, 14, 70, 0, Math.PI, 0); g.stroke(); }
    g.fillStyle = "#d9b8aa"; g.beginPath(); g.ellipse(150, -16, 52, 24, 0.35, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(158, -26, 5, 0, 7); g.fill();
    g.fillStyle = HOT; g.beginPath(); g.ellipse(134, -46, 62, 13, 0.1, 0, 7); g.fill(); g.beginPath(); g.moveTo(104, -48); g.lineTo(118, -100); g.lineTo(150, -100); g.lineTo(162, -46); g.fill(); g.fillStyle = GOLD; g.fillRect(104, -62, 58, 9); g.fillStyle = "#a88078"; for (const x of [-80, -30, 50, 95]) g.fillRect(x, -4, 24, 22); g.restore();
    for (let i = 0; i < 26; i++) rose(g, (i + 0.5) * (w / 26), h - 26 - rnd() * 60, 34 + rnd() * 26, i % 3 ? "#ff3f86" : "#ffd24d", i % 3 ? "#b3124f" : "#c98612");
  },
  garden(g, w, h) {
    const rnd = dice(33); g.fillStyle = "#2a0f2b"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) { const c = [["#ff4f8f", "#b3124f"], ["#ffcf4a", "#c98612"], ["#ff8fb4", "#d63f74"], ["#fff0e2", "#e0a7a7"]][i % 4]!; rose(g, rnd() * w, rnd() * h, 60 + rnd() * 70, c[0]!, c[1]!); }
    g.fillStyle = "rgba(42,15,43,.82)"; g.fillRect(w * 0.1, h * 0.34, w * 0.8, h * 0.32); g.strokeStyle = GOLD; g.lineWidth = 8; g.strokeRect(w * 0.115, h * 0.355, w * 0.77, h * 0.29);
    text(g, "LIFE IS SHORT.", w / 2, h * 0.44, 92, w * 0.7, CREAM); text(g, "ORDER THE QUESO.", w / 2, h * 0.56, 92, w * 0.7, GOLD);
  },
  // A longhorn skull in a wreath.
  skull(g, w, h) {
    g.fillStyle = "#0f5e66"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 4; for (let i = 0; i < 44; i++) { const a = (i / 44) * Math.PI * 2; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + Math.cos(a) * w, h / 2 + Math.sin(a) * w); g.stroke(); }
    const cx = w / 2, cy = h * 0.46; g.fillStyle = "#ead9b8";
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 95, cy - 120); g.bezierCurveTo(cx + s * 250, cy - 60, cx + s * 400, cy - 120, cx + s * 420, cy - 300); g.bezierCurveTo(cx + s * 370, cy - 180, cx + s * 240, cy - 160, cx + s * 100, cy - 190); g.fill(); }
    g.fillStyle = CREAM; g.beginPath(); g.moveTo(cx - 130, cy - 190); g.quadraticCurveTo(cx, cy - 250, cx + 130, cy - 190); g.quadraticCurveTo(cx + 170, cy - 40, cx + 84, cy + 90); g.lineTo(cx + 66, cy + 260); g.quadraticCurveTo(cx, cy + 310, cx - 66, cy + 260); g.lineTo(cx - 84, cy + 90); g.quadraticCurveTo(cx - 170, cy - 40, cx - 130, cy - 190); g.fill();
    g.fillStyle = INK; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 84, cy - 40, 34, 46, s * 0.4, 0, 7); g.fill(); g.beginPath(); g.ellipse(cx + s * 24, cy + 220, 13, 34, s * 0.2, 0, 7); g.fill(); }
    for (let i = 0; i < 11; i++) { const a = Math.PI * (0.08 + (0.84 * i) / 10); rose(g, cx + Math.cos(a) * 330, cy + 120 + Math.sin(a) * 250, 62, i % 2 ? "#ff4f8f" : "#ffcf4a", i % 2 ? "#b3124f" : "#c98612"); }
    for (const x of [-70, 0, 70]) rose(g, cx + x, cy - 220 - (x ? 0 : 24), 52, "#ff4f8f", "#b3124f");
  },
  menu(g, w, h) {
    board(g, w, h, "#2a1426", "#e2a23a", 14); text(g, "EL MENÚ", w / 2, 82, 92, w - 90, PINK, SLAB);
    const rows = [["Tacos (3)", "19"], ["Taco (1)", "18"], ["Chips", "free*"], ["Queso", "yes"], ["Nachos, structural", "24"], ["Quesadilla the size of a saddle", "26"], ["Margarita, frozen", "17"], ["Margarita, on the rocks", "17"], ["Margarita, emotional", "21"], ["Cactus water", "14"], ["Water water", "ask nicely"], ["Song request", "20"], ["THAT song", "100"]] as const;
    rows.forEach(([a, b], i) => { const y = 168 + i * 54; g.font = `600 37px ${SANS}`; g.textBaseline = "middle"; g.fillStyle = CREAM; g.textAlign = "left"; g.fillText(a, 56, y, 460); g.fillStyle = GOLD; g.textAlign = "right"; g.fillText(b, w - 56, y); });
    text(g, "* salsa is $14. Guac costs extra. So does everything.", w / 2, 890, 25, w - 80, "#e6b6c9", SANS, "500"); text(g, "A party of 8 or more is a problem. A sash counts as a guest.", w / 2, 926, 25, w - 80, "#e6b6c9", SANS, "500"); text(g, "The kitchen closes when the kitchen feels like it.", w / 2, 962, 25, w - 80, "#e6b6c9", SANS, "500");
  },
  honky(g, w, h) { board(g, w, h, "#1b2f9e", "#e9e2d2", 26); g.fillStyle = "#12206f"; for (let i = 0; i < 26; i++) g.fillRect(30 + i * 34, 30, 12, h - 60); g.strokeStyle = "#ff5a8d"; g.lineWidth = 9; for (const k of [0.12, 0.88]) for (const q of [0.12, 0.88]) for (const e of [-1, 1]) { g.beginPath(); g.moveTo(w * k - 34, h * q - 24 * e); g.lineTo(w * k + 34, h * q + 24 * e); g.stroke(); } text(g, "HONKY", w / 2, h * 0.34, 190, w - 130, "#ff5a8d"); text(g, "TONK", w / 2, h * 0.7, 190, w - 130, "#ff5a8d"); },
  rosa(g, w, h) { board(g, w, h, "#1c0a1a", "#5d2146", 12); neon(g, "Casa Rosa", w * 0.5, h * 0.47, 250, w * 0.8, HOT); tube(g, () => { g.moveTo(w * 0.16, h * 0.86); g.quadraticCurveTo(w * 0.5, h * 0.76, w * 0.84, h * 0.86); }, TEAL, 11); for (const x of [0.07, 0.93]) tube(g, () => { g.arc(w * x, h * 0.48, 36, 0, 7); g.moveTo(w * x + 18, h * 0.48); g.arc(w * x, h * 0.48, 18, 0, 5); g.moveTo(w * x, h * 0.57); g.lineTo(w * x, h * 0.8); }, "#ffcf4a", 9); },
  live(g, w, h) { // two rows of fat letters set with bulbs and one word in tube, on the black of the curtain
    g.fillStyle = "#0d060f"; g.fillRect(0, 0, w, h); bulbs(g, "MIRANDA'S", w / 2, h * 0.2, 128, w * 0.9); bulbs(g, "CASA ROSA", w / 2, h * 0.5, 128, w * 0.9); g.save(); g.translate(w * 0.54, h * 0.82); g.rotate(-0.07); neon(g, "Live!", 0, 0, 150, w * 0.6, "#ff5a6e"); g.restore();
  },
  margarita(g, w, h) { board(g, w, h, "#180918", "#4a1c3c", 10); neon(g, "stop and smell", w * 0.42, h * 0.32, 120, w * 0.7, "#ffd24d"); neon(g, "the margaritas", w * 0.42, h * 0.68, 120, w * 0.7, "#ff4fa3"); tube(g, () => { g.moveTo(w * 0.83, h * 0.24); g.lineTo(w * 0.96, h * 0.24); g.quadraticCurveTo(w * 0.95, h * 0.46, w * 0.895, h * 0.52); g.quadraticCurveTo(w * 0.84, h * 0.46, w * 0.83, h * 0.24); g.moveTo(w * 0.895, h * 0.52); g.lineTo(w * 0.895, h * 0.8); g.moveTo(w * 0.86, h * 0.8); g.lineTo(w * 0.93, h * 0.8); }, "#3fe0c0", 10); },
  tequila(g, w, h) { board(g, w, h, "#180918", "#4a1c3c", 10); neon(g, "TACOS", w / 2, h * 0.22, 118, w * 0.8, "#ffb13d", SLAB); neon(g, "TEQUILA", w / 2, h * 0.5, 118, w * 0.8, "#ff4fa3", SLAB); neon(g, "TROUBLE", w / 2, h * 0.78, 118, w * 0.8, "#3fd6e0", SLAB); },
  nest(g, w, h) { board(g, w, h, "#081634", "#c79a4a", 10); neon(g, "The Nest", w / 2, h * 0.42, 190, w * 0.84, "#58b6ff"); text(g, "please do not text your ex from the birdcage", w / 2, h * 0.82, 30, w * 0.84, "#cfe4ff", SANS, "600"); },
  disco(g, w, h) { board(g, w, h, "#120820", "#4a1c6c", 10); neon(g, "Salón", w * 0.5, h * 0.3, 150, w * 0.7, "#b36bff"); neon(g, "DISCO", w * 0.5, h * 0.7, 170, w * 0.84, "#ff4fa3", SLAB); },
  cocina(g, w, h) { board(g, w, h, TEAL, CREAM, 10); text(g, "LA COCINA", w / 2, h * 0.42, 92, w - 70, CREAM); text(g, "hot behind you", w / 2, h * 0.74, 44, w - 90, GOLD, SCRIPT); },
  tienda(g, w, h) { board(g, w, h, HOT, CREAM, 10); text(g, "LA TIENDA", w / 2, h * 0.4, 124, w - 70, CREAM); text(g, "you will not wear this hat on Monday", w / 2, h * 0.76, 36, w - 80, "#ffe3a1", SANS, "600"); },
  vaqueros(g, w, h) { board(g, w, h, "#3a2015", GOLD, 8); text(g, "VAQUEROS", w / 2, h * 0.5, 74, w - 60, CREAM); }, vaqueras(g, w, h) { board(g, w, h, "#7c1748", GOLD, 8); text(g, "VAQUERAS", w / 2, h * 0.5, 74, w - 60, CREAM); },
  bano(g, w, h) { board(g, w, h, TEAL, GOLD, 8); text(g, "BAÑO", w / 2, h * 0.4, 84, w - 60, CREAM); text(g, "one bachelorette at a time", w / 2, h * 0.76, 26, w - 50, CREAM, SANS, "600"); },
  exit(g, w, h) { board(g, w, h, "#1d0d0d", "#3a2a2a", 6); text(g, "EXIT", w / 2, h * 0.52, 84, w - 40, "#ff5140", SANS); },
  serenade(g, w, h) { board(g, w, h, CREAM, HOT, 12); text(g, "PLEASE WAIT", w / 2, h * 0.32, 62, w - 60, "#7c1748"); text(g, "TO BE", w / 2, h * 0.52, 34, w - 60, "#7c1748"); text(g, "SERENADED", w / 2, h * 0.72, 66, w - 60, HOT); },
  capacity(g, w, h) { board(g, w, h, "#f4efe6", "#8c7c6c", 5); text(g, "MAXIMUM OCCUPANCY 299", w / 2, h * 0.28, 34, w - 50, INK, SANS); text(g, "MAXIMUM SASHES 12", w / 2, h * 0.5, 34, w - 50, HOT, SANS); text(g, "Woo-ing is limited to one (1) per song.", w / 2, h * 0.74, 21, w - 50, INK, SANS, "500"); },
  boots(g, w, h) { board(g, w, h, "#7c1748", GOLD, 8); text(g, "EMPLOYEES MUST", w / 2, h * 0.32, 42, w - 50, CREAM); text(g, "WASH BOOTS", w / 2, h * 0.62, 54, w - 50, GOLD); },
  comedor(g, w, h) { board(g, w, h, "#1c0a1a", "#5d2146", 10); neon(g, "El Comedor", w / 2, h * 0.5, 160, w * 0.84, "#ffb13d"); },
  hat(g, w, h) { g.clearRect(0, 0, w, h); g.fillStyle = "#ff77b0"; g.beginPath(); g.ellipse(w / 2, h * 0.68, w * 0.46, h * 0.13, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(w * 0.27, h * 0.66); g.quadraticCurveTo(w * 0.28, h * 0.2, w * 0.42, h * 0.24); g.quadraticCurveTo(w * 0.5, h * 0.32, w * 0.58, h * 0.24); g.quadraticCurveTo(w * 0.72, h * 0.2, w * 0.73, h * 0.66); g.fill(); g.fillStyle = "#fff4fa"; g.fillRect(w * 0.27, h * 0.54, w * 0.46, h * 0.08); },
  tee(g, w, h) { g.clearRect(0, 0, w, h); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(w * 0.3, h * 0.06); g.quadraticCurveTo(w * 0.5, h * 0.16, w * 0.7, h * 0.06); g.lineTo(w * 0.97, h * 0.2); g.lineTo(w * 0.86, h * 0.4); g.lineTo(w * 0.76, h * 0.35); g.lineTo(w * 0.76, h * 0.96); g.lineTo(w * 0.24, h * 0.96); g.lineTo(w * 0.24, h * 0.35); g.lineTo(w * 0.14, h * 0.4); g.lineTo(w * 0.03, h * 0.2); g.fill(); rose(g, w * 0.5, h * 0.44, 44, HOT, "#9c0f4e"); text(g, "I SURVIVED", w / 2, h * 0.68, 34, w * 0.46, INK); text(g, "THE STAIRS", w / 2, h * 0.78, 34, w * 0.46, INK); },
  shelf(g, w, h) { board(g, w, h, "#f4d9b4", "#7c1748", 8); text(g, "HOT SAUCE LIBRARY", w / 2, h * 0.34, 64, w - 70, "#7c1748"); text(g, "mild / warm / call your mother / no refunds", w / 2, h * 0.68, 34, w - 70, INK, SANS, "600"); },
  agave(g, w, h) { board(g, w, h, "#0f5e66", GOLD, 8); g.strokeStyle = "#7fd6a4"; g.lineWidth = 14; g.lineCap = "round"; for (let i = 0; i < 11; i++) { const a = Math.PI * (0.06 + (0.88 * i) / 10); g.beginPath(); g.moveTo(w / 2, h * 0.78); g.quadraticCurveTo(w / 2 + Math.cos(a) * 60, h * 0.78 - Math.sin(a) * 60, w / 2 + Math.cos(a) * 170, h * 0.78 - Math.sin(a) * 190); g.stroke(); } text(g, "AGAVE MARIA", w / 2, h * 0.88, 40, w - 60, CREAM); },
};
const POSTER: Record<(typeof POSTERS)[number], readonly [string, string, readonly [string, string, string]]> = {
  bingo: ["#ffd24d", "#7c1748", ["BOOT SCOOT", "BINGO", "every Tuesday, bring a left foot"]], boot: ["#fff1dc", "#24121f", ["LOST", "ONE (1) BOOT", "answers to Dolores"]],
  school: ["#1f9e98", "#fff1dc", ["TEQUILA", "SCHOOL", "no homework, some regret"]], race: ["#ff77b0", "#24121f", ["ARMADILLO", "RACES", "Thursdays, or whenever they wake up"]],
  warning: ["#7c1748", "#ffd24d", ["DO NOT FEED", "THE BANJO", "it only encourages him"]], saddle: ["#24121f", "#ffb0cf", ["DO NOT RIDE", "THE SADDLE", "this means you, bachelor party"]],
};
for (const name of POSTERS) PAINT[name] = (g, w, h) => {
  const [bg, ink, [a, b, c]] = POSTER[name]; g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(9, 9, w - 18, h - 18);
  text(g, a, w / 2, 48, 30, w - 40, ink); text(g, b, w / 2, 88, 36, w - 36, ink); text(g, c, w / 2, h - 26, 15, w - 30, ink, SANS, "600"); if (name === "race" || name === "boot") saguaro(g, w / 2, 238, 118, ink, bg); else rose(g, w / 2, 172, 44, name === "school" ? "#ffd24d" : HOT, name === "school" ? "#c98612" : "#9c0f4e");
};
/** Cut paper banners: holes in the shape of flowers, hearts and suns, and a scalloped hem. */
for (let i = 0; i < PAPEL; i++) PAINT[papel(i)] = (g, w, h) => {
  g.clearRect(0, 0, w, h); g.fillStyle = ["#ff3f94", "#ffc02e", "#19b5a5", "#b45cff", "#ff7436"][i]!; g.fillRect(0, 0, w, h * 0.88);
  for (let k = 0; k < 6; k++) { g.beginPath(); g.arc((k + 0.5) * (w / 6), h * 0.88, w / 12, 0, Math.PI); g.fill(); }
  g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000";
  const hole = (x: number, y: number, r: number): void => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const n = 5 + (i % 3); for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 - Math.PI / 2; g.beginPath(); g.ellipse(w / 2 + Math.cos(a) * 42, h * 0.46 + Math.sin(a) * 42, 23, 12, a, 0, 7); g.fill(); } hole(w / 2, h * 0.46, 13);
  for (const x of [30, w - 30]) for (const y of [38, h * 0.46, h * 0.78]) { g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillRect(-10, -10, 20, 20); g.restore(); }
  for (let k = 0; k < 7; k++) { hole((k + 0.5) * (w / 7), 14, 5); hole((k + 0.5) * (w / 7), h * 0.84, 6); } hole(w / 2, h * 0.14 + 8, 10); hole(w / 2, h * 0.77, 10); g.globalCompositeOperation = "source-over";
};

export function paintCasaRosa(g: Ctx): void {
  // Opaque between the pictures too: a face far away blends them, and must not get holes. Only cut paper and shirts stand on nothing.
  g.fillStyle = "#6b4a58"; g.fillRect(0, 0, SHEET, SHEET);
  for (const [name, [x, y, w, h]] of Object.entries(ART)) if (/^papel|^tee$|^hat$/.test(name)) g.clearRect(x - GAP / 2, y - GAP / 2, w + GAP, h + GAP);
  for (const [name, [x, y, w, h]] of Object.entries(ART) as [ArtName, Region][]) {
    g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); PAINT[name]?.(g, w, h); g.restore();
    // Stretch the edges into the margin.
    if (/^papel|^tee$|^hat$/.test(name)) continue;
    const c = g.canvas, m = GAP / 2;
    g.drawImage(c, x, y, 1, h, x - m, y, m, h); g.drawImage(c, x + w - 1, y, 1, h, x + w, y, m, h);
    g.drawImage(c, x - m, y, w + 2 * m, 1, x - m, y - m, w + 2 * m, m); g.drawImage(c, x - m, y + h - 1, w + 2 * m, 1, x - m, y + h, w + 2 * m, m);
  }
  g.fillStyle = "#fff"; g.fillRect(0, SHEET - 24, 24, 24);
}
