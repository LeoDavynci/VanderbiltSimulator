// Every printed surface of an arena on one sheet: the court floor, banners, flags and section pennants. Screens that move are in arenaLive.ts. Drawn from scratch, no image files.
import { VEE_OUTLINE } from "../../shared/veeMark";

export type Region = readonly [x: number, y: number, w: number, h: number];
export const PRINT_SIZE = 4096;
/** Half the painted floor, meters: it fills the full width of the sheet. */
export const COURT_PRINT = { x: 22.1, y: 14.3 } as const;
const PX = PRINT_SIZE / (COURT_PRINT.x * 2);
const COURT_H = Math.ceil(COURT_PRINT.y * 2 * PX);

export const INK = "#15161a", GOLD = "#cfae70", BRIGHT = "#e6c77f", WHITE = "#f4f1ea";
const SANS = "'Arial Narrow', 'Liberation Sans Narrow', Arial, 'Liberation Sans', sans-serif";

/** Vanderbilt's own banners, as the 2026 photos show them. */
const GOLD_BANNERS: readonly (readonly [string, string])[] = [
  ["SEC TOURNAMENT CHAMPIONS", "1993 1995 2002 2004 2007 2009"], ["NIT CHAMPIONS", "1984"], ["NCAA TOURNAMENT", "1986 1987 1989 1998 2000 2003"],
  ["NCAA TOURNAMENT", "2006 2007 2010 2011 2012 2013"], ["NCAA TOURNAMENT", "2014 2024 2025"], ["NCAA SWEET 16", "1990 1991 1994 1995 1997 2004"],
  ["NCAA SWEET 16", "2005 2008 2009"], ["NCAA ELITE EIGHT", "1992 1996 2001 2002"], ["NCAA FINAL FOUR", "1993"],
];
const BLACK_BANNERS: readonly (readonly [string, string])[] = [
  ["SEC CHAMPIONS", "1965 1974 1993"], ["SEC TOURNAMENT CHAMPIONS", "1951 2012"], ["NIT CHAMPIONS", "1990"], ["NCAA TOURNAMENT", "1974 1989 1991 1997 2008 2010"],
  ["NCAA SWEET 16", "1974 1988 1993 2004 2007"], ["NCAA ELITE EIGHT", "1965"],
];
export const GOLD_COUNT = GOLD_BANNERS.length, BLACK_COUNT = BLACK_BANNERS.length;
const SECTIONS = ["", "2", "3"].flatMap((tier) => [..."ABCDEFGHIJKL"].map((s) => tier + s));

export const ART: Readonly<Record<string, Region>> = (() => {
  const art: Record<string, Region> = { court: [0, 0, PRINT_SIZE, COURT_H] };
  let y = COURT_H + 12;
  GOLD_BANNERS.forEach((_, i) => { art[`gold${i}`] = [i * 266, y, 258, 400]; });
  BLACK_BANNERS.forEach((_, i) => { art[`black${i}`] = [(GOLD_COUNT + i) * 266, y, 258, 400]; });
  y += 412;
  art.headV = [984, y, 800, 150];
  art.headC = [984, y + 162, 800, 150];
  art.vee = [2108, y, 437, 312];
  art.table = [2557, y, 640, 150];
  art.menu = [2719, y + 162, 478, 150];
  art.flagGold = [3209, y, 240, 150];
  art.flagBlack = [3209, y + 162, 240, 150];
  art.star = [3461, y, 312, 312];
  y += 324;
  SECTIONS.forEach((s, i) => { art[`section${s}`] = [i * 113, y, 105, 100]; });
  y += 112;
  art.flag = [0, y, 308, 496];
  return art;
})();

type Ctx = CanvasRenderingContext2D;

export function vee(g: Ctx, cx: number, cy: number, height: number, fill: string | null, line?: string, width = 0): void {
  const w = height * 1.4;
  g.beginPath();
  VEE_OUTLINE.forEach(([x, y], i) => (i ? g.lineTo : g.moveTo).call(g, cx + (x - 0.5) * w, cy + (y - 0.5) * height));
  g.closePath();
  g.lineJoin = "miter";
  if (line) { g.strokeStyle = line; g.lineWidth = width; g.stroke(); }
  if (fill) { g.fillStyle = fill; g.fill(); }
}

/** Text squeezed to fit a width, centred. */
export function label(g: Ctx, text: string, x: number, y: number, size: number, max: number, color: string, weight = "bold"): void {
  g.font = `${weight} ${size}px ${SANS}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.fillText(text, x, y, max);
}

/** The painted floor, read from the north stand: canvas left is the east end, canvas top the south side. */
function court(g: Ctx): void {
  const X = (x: number): number => (COURT_PRINT.x - x) * PX, Y = (y: number): number => (COURT_PRINT.y - y) * PX;
  const box = (x0: number, x1: number, y0: number, y1: number, color: string): void => { g.fillStyle = color; g.fillRect(X(x1), Y(y1), (x1 - x0) * PX, (y1 - y0) * PX); };
  const { x: W, y: H } = COURT_PRINT;
  box(-W, W, -H, H, "#d9b27c");
  box(-16.7, 16.7, -10, 10, INK);
  const planks = (x0: number, x1: number, y0: number, y1: number, base: readonly [number, number, number], spread: number): void => {
    const wide = 0.115;
    for (let y = y0, r = 0; y < y1 - 1e-6; y += wide, r++) {
      for (let x = x0 - ((r * 0.83) % 2.1), c = 0; x < x1; x += 2.1, c++) {
        const k = 1 + spread * ((Math.sin(r * 12.9898 + c * 78.233) * 43758.5453) % 1);
        g.fillStyle = `rgb(${base.map((v) => Math.min(255, Math.round(v * k))).join(",")})`;
        const a = Math.max(x, x0), b = Math.min(x + 2.1, x1), top = Math.min(y + wide, y1);
        g.fillRect(X(b), Y(top), (b - a) * PX + 0.5, (top - y) * PX + 0.5);
      }
    }
  };
  planks(-W, W, -H, -10, [214, 172, 116], 0.09);
  planks(-W, W, 10, H, [214, 172, 116], 0.09);
  planks(-W, -16.7, -10, 10, [214, 172, 116], 0.09);
  planks(16.7, W, -10, 10, [214, 172, 116], 0.09);
  const L = 14.325, S = 7.62, line = 0.05;
  planks(-L, L, -S, S, [232, 209, 172], 0.035);

  const stroke = (color: string, width: number, draw: () => void): void => { g.beginPath(); draw(); g.strokeStyle = color; g.lineWidth = width * PX; g.stroke(); };
  for (const e of [1, -1]) {
    // Inside the three point line the boards keep their darker natural stain.
    const hoop = L - 1.6, R = 6.75, side = 6.6, meet = Math.sqrt(R * R - side * side);
    const arc = (): void => {
      g.moveTo(X(e * L), Y(side));
      g.lineTo(X(e * (hoop - meet)), Y(side));
      const from = Math.atan2(-side, e * meet), to = Math.atan2(side, e * meet);
      g.arc(X(e * hoop), Y(0), R * PX, from, to, e < 0);
      g.lineTo(X(e * L), Y(-side));
    };
    g.save();
    g.beginPath(); arc(); g.closePath(); g.clip();
    planks(e > 0 ? hoop - R - 0.1 : -L, e > 0 ? L : -hoop + R + 0.1, -side, side, [214, 176, 122], 0.09);
    g.restore();
    stroke(INK, line, arc);
    const free = L - 5.79;
    stroke(INK, line, () => { g.moveTo(X(e * L), Y(1.83)); g.lineTo(X(e * free), Y(1.83)); g.lineTo(X(e * free), Y(-1.83)); g.lineTo(X(e * L), Y(-1.83)); });
    stroke(INK, line, () => g.arc(X(e * free), Y(0), 1.83 * PX, 0, Math.PI * 2));
    stroke(INK, line, () => { const a = e > 0 ? -Math.PI / 2 : Math.PI / 2; g.arc(X(e * hoop), Y(0), 1.22 * PX, a, a + Math.PI); });
    for (const y of [1.83, -1.83]) for (const x of [2.13, 3.0, 3.95, 4.88]) {
      const s = Math.sign(y);
      box(Math.min(e * (L - x), e * (L - x - 0.06)), Math.max(e * (L - x), e * (L - x - 0.06)), Math.min(y, y + s * 0.2), Math.max(y, y + s * 0.2), INK);
    }
  }
  stroke(INK, line, () => { g.moveTo(X(0), Y(S)); g.lineTo(X(0), Y(-S)); });
  vee(g, X(0), Y(0), 6.6 * PX, INK, WHITE, 0.6 * PX);
  stroke("rgba(120,120,130,0.7)", 0.04, () => g.arc(X(0), Y(0), 1.83 * PX, 0, Math.PI * 2));
  stroke("rgba(120,120,130,0.7)", 0.04, () => { g.moveTo(X(0), Y(2.6)); g.lineTo(X(0), Y(-2.6)); });
  // Coaching box ticks on the bench side.
  for (const x of [-7.8, 7.8]) box(x - 0.03, x + 0.03, -S - 0.9, -S, INK);

  const word = (text: string, y: number, width: number): void => {
    g.save();
    g.translate(X(0), Y(y));
    g.font = `900 100px 'Arial Black', Arial, 'Liberation Sans', sans-serif`;
    g.textAlign = "center"; g.textBaseline = "alphabetic";
    const m = g.measureText(text), cap = m.actualBoundingBoxAscent;
    const sx = (width * PX) / m.width, sy = (1.75 * PX) / cap;
    g.scale(sx, sy);
    g.fillStyle = WHITE;
    g.fillText(text, 0, cap / 2);
    g.restore();
  };
  word("COMMODORES", -8.81, 19);
  word("VANDERBILT", 8.81, 16.5);
  for (const [x, y] of [[-6.4, -5.9], [6.4, 5.9]] as const) {
    label(g, "Ingram Court at", X(x) - 0.9 * PX, Y(y) - 0.27 * PX, 0.5 * PX, 3.4 * PX, INK, "normal");
    label(g, "Memorial Gymnasium", X(x), Y(y) + 0.25 * PX, 0.5 * PX, 5.2 * PX, INK);
  }
}

function banner(g: Ctx, [x, y, w, h]: Region, [title, years]: readonly [string, string], gold: boolean): void {
  const ink = gold ? INK : BRIGHT;
  g.fillStyle = gold ? INK : GOLD; g.fillRect(x, y, w, h);
  g.fillStyle = gold ? GOLD : INK; g.fillRect(x + 8, y + 8, w - 16, h - 16);
  if (gold) vee(g, x + w / 2, y + 58, 64, INK);
  else { star(g, x + w / 2, y + 62, 52, "none", GOLD); vee(g, x + w / 2, y + 64, 30, WHITE); }
  const words = title.split(" ");
  const lines = words.length < 3 ? words : [words.slice(0, -1).join(" "), words[words.length - 1]!];
  lines.forEach((t, i) => label(g, t, x + w / 2, y + 134 + i * 38, 38, w - 36, ink));
  const list = years.split(" ");
  const size = list.length === 1 ? 70 : 42;
  for (let i = 0; i < list.length; i += 2) {
    const pair = list.slice(i, i + 2);
    pair.forEach((t, k) => label(g, t, x + w / 2 + (pair.length === 1 ? 0 : (k - 0.5) * 108), y + 236 + (i / 2) * 50, size, 200, gold ? WHITE : WHITE));
  }
}

function star(g: Ctx, cx: number, cy: number, r: number, fill: string, line: string): void {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2, k = i % 2 ? r * 0.42 : r;
    (i ? g.lineTo : g.moveTo).call(g, cx + Math.cos(a) * k, cy + Math.sin(a) * k);
  }
  g.closePath();
  if (fill !== "none") { g.fillStyle = fill; g.fill(); }
  g.strokeStyle = line; g.lineWidth = r * 0.12; g.stroke();
}

export function paintArena(g: Ctx): void {
  const at = (name: string): Region => ART[name]!;
  const fill = (name: string, color: string): Region => { const r = at(name); g.fillStyle = color; g.fillRect(...r); return r; };
  court(g);
  GOLD_BANNERS.forEach((b, i) => banner(g, at(`gold${i}`), b, true));
  BLACK_BANNERS.forEach((b, i) => banner(g, at(`black${i}`), b, false));

  { // The flag, hung upright: stripes run down, with its stars at the reader's upper left.
    const [x, y, w, h] = at("flag");
    for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? "#efece6" : "#a02334"; g.fillRect(x + (i * w) / 13, y, Math.min(w / 13 + 1, w - (i * w) / 13), h); }
    g.fillStyle = "#26305c"; g.fillRect(x, y, (w * 7) / 13, h * 0.4);
    g.fillStyle = "#efece6";
    for (let r = 0; r < 9; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) {
      g.beginPath(); g.arc(x + ((w * 7) / 13) * ((r + 1) / 10), y + (h * 0.4 * (2 * c + (r % 2 ? 2 : 1))) / 12, 5, 0, Math.PI * 2); g.fill();
    }
  }
  for (const [name, text] of [["headV", "VANDERBILT"], ["headC", "COMMODORES"]] as const) {
    const [x, y, w, h] = fill(name, "#0d1020");
    label(g, text, x + w / 2, y + h / 2 + 6, 118, w - 120, "#f3f4ff");
  }
  { const [x, y, w, h] = at("vee"); g.clearRect(x, y, w, h); vee(g, x + w / 2, y + h / 2, h - 24, null, GOLD, 13); }
  { const [x, y, w, h] = fill("table", "#0b0c12"); label(g, "ANCHOR DOWN", x + w / 2, y + h / 2 + 4, 84, w - 220, WHITE); for (const s of [-1, 1]) vee(g, x + w / 2 + s * (w / 2 - 62), y + h / 2, 60, BRIGHT); }
  {
    const [x, y, w, h] = fill("menu", "#14161a");
    label(g, "CONCESSIONS", x + w / 2, y + 30, 40, w - 40, BRIGHT);
    ["POPCORN", "PRETZEL", "SODA", "REGRET"].forEach((t, i) => label(g, t, x + (i % 2 ? 0.74 : 0.26) * w, y + 78 + Math.floor(i / 2) * 42, 30, 190, WHITE, "normal"));
    g.fillStyle = GOLD; g.fillRect(x + w / 2 - 1, y + 58, 2, h - 70);
  }
  for (const [name, bg, fg] of [["flagGold", GOLD, INK], ["flagBlack", INK, GOLD]] as const) { const [x, y, w, h] = fill(name, bg); vee(g, x + w / 2, y + h / 2, h * 0.62, fg); }
  { const [x, y, w, h] = at("star"); g.clearRect(x, y, w, h); star(g, x + w / 2, y + h / 2 + 8, w * 0.44, "#0d0f16", BRIGHT); vee(g, x + w / 2, y + h / 2 + 10, 84, WHITE); }

  for (const s of SECTIONS) {
    const [x, y, w, h] = at(`section${s}`);
    g.clearRect(x, y, w, h);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w / 2, y + h); g.closePath();
    g.fillStyle = GOLD; g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
    label(g, s, x + w / 2, y + 32, 48, w - 40, INK);
  }
}
