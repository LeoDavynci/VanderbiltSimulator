// Every printed surface of the food hall on one sheet: floors, brick, tile, the name and menu of every stall, neon, murals and posters. Drawn from
// scratch, no image files, no real people and no real brands. The bottom left corner stays white: faces without a picture take their color there.
import { STALLS, type Food } from "../../../shared/foodHallPlan";
import { CONFIG } from "../../core/config";
import { FAMILY } from "../broadwaySignArt";
import { paintIcon } from "./icons";

type Region = readonly [x: number, y: number, w: number, h: number];
type Ctx = CanvasRenderingContext2D;
type Painter = (g: Ctx, w: number, h: number) => void;
export const SHEET = CONFIG.foodHall.atlasSize;
const GAP = 14;

export interface Look { bg: string; ink: string; pop: string; font: keyof typeof FAMILY }
/** Colors and lettering of a stall's sign, by what it sells. */
export const LOOKS: Readonly<Record<Food, Look>> = {
  chicken: { bg: "#b3221c", ink: "#fff3d6", pop: "#ffc62e", font: "west" }, pizza: { bg: "#1f5a37", ink: "#fff4e0", pop: "#ff5a3c", font: "script" }, tacos: { bg: "#f0a51f", ink: "#3a1408", pop: "#0f7d78", font: "slab" }, burgers: { bg: "#1c1c1f", ink: "#ffd23b", pop: "#ff4a2e", font: "tall" },
  noodles: { bg: "#f3ede0", ink: "#b1261d", pop: "#1a1a1a", font: "sans" }, macaroni: { bg: "#ffc93a", ink: "#7a2a10", pop: "#ffffff", font: "script" }, barbecue: { bg: "#3a2118", ink: "#ffb347", pop: "#ff6a2a", font: "west" }, donuts: { bg: "#f58fb4", ink: "#4a1a2c", pop: "#fff6ea", font: "script" },
  biscuits: { bg: "#2c4a6e", ink: "#ffe9bd", pop: "#ffc65a", font: "slab" }, salad: { bg: "#e7f0d4", ink: "#2f6b33", pop: "#e2572c", font: "tall" }, hotdogs: { bg: "#d8301f", ink: "#ffe34a", pop: "#ffffff", font: "tall" }, pretzels: { bg: "#5a2f1a", ink: "#ffd9a0", pop: "#fff3dc", font: "slab" },
  icecream: { bg: "#bfe8e2", ink: "#c2356b", pop: "#7a3b1c", font: "script" }, coffee: { bg: "#20302c", ink: "#f2e4c8", pop: "#d99a4a", font: "slab" }, seafood: { bg: "#164a7a", ink: "#ffffff", pop: "#ff9a6b", font: "slab" }, popcorn: { bg: "#c91f2b", ink: "#fff8e6", pop: "#ffd84a", font: "west" },
  cookies: { bg: "#6b3f8a", ink: "#ffeccb", pop: "#ffb84a", font: "sans" }, lemonade: { bg: "#ffe94a", ink: "#1f6a3a", pop: "#ff5a4a", font: "script" }, cheese: { bg: "#ff9d1f", ink: "#3a1a08", pop: "#fff2c4", font: "west" }, curry: { bg: "#7a1f4a", ink: "#ffce5a", pop: "#ff8a3c", font: "slab" },
  waffles: { bg: "#fbe6b8", ink: "#8a4210", pop: "#d8301f", font: "slab" }, pies: { bg: "#8f1f2d", ink: "#ffeed2", pop: "#f2b04a", font: "script" }, soup: { bg: "#304a30", ink: "#ffe2a0", pop: "#ff7a3c", font: "tall" }, nachos: { bg: "#0f7d78", ink: "#ffe04a", pop: "#ff5a2e", font: "west" }, meatballs: { bg: "#f2ead8", ink: "#a3241c", pop: "#2d6b3a", font: "script" },
};
const MENUS: Readonly<Record<Food, readonly (readonly [string, string])[]>> = {
  chicken: [["Mild", "9"], ["Not mild", "9"], ["Legal waiver", "11"], ["Milk", "14"]], pizza: [["Slice", "6"], ["Bigger slice", "8"], ["The argument", "19"], ["Crust only", "2"]], tacos: [["One taco", "5"], ["Three tacos", "14"], ["Do the math", "free"], ["Salsa: loud", "3"]], burgers: [["Burger", "12"], ["Burger again", "12"], ["Tall one", "17"], ["Fries, honest", "5"]],
  noodles: [["Long noodle", "13"], ["Longer", "15"], ["One noodle", "4"], ["Fork, no shame", "0"]], macaroni: [["Mac", "9"], ["And cheese", "11"], ["Just and", "2"], ["Yodel", "tips"]], barbecue: [["Brisket", "16"], ["Ribs", "18"], ["Smoke", "free"], ["Mirror", "4"]], donuts: [["Glazed", "4"], ["Also glazed", "4"], ["The hole", "2"], ["A dozen, alone", "36"]],
  biscuits: [["Biscuit", "4"], ["With gravy", "7"], ["Gravy, with", "7"], ["Appeal", "9"]], salad: [["Green", "12"], ["Greener", "14"], ["Crouton", "1"], ["Dressing room", "3"]], hotdogs: [["Hot dog", "7"], ["Warm dog", "6"], ["Long story", "12"], ["Bun, single", "2"]], pretzels: [["Loose", "6"], ["Tight", "6"], ["Granny", "7"], ["Mustard", "1"]],
  icecream: [["One scoop", "5"], ["Two scoops", "8"], ["The cone", "9"], ["Napkins", "you will"]], coffee: [["Small", "4"], ["Tall is small", "4"], ["Motion to nap", "0"], ["Oat objection", "6"]], seafood: [["Shrimp", "15"], ["Jumbo shrimp", "15"], ["Prayer", "incl."], ["Hushpuppy", "5"]], popcorn: [["A to F", "6"], ["G to P", "6"], ["Confidential", "8"], ["Kernel, retired", "1"]],
  cookies: [["Tough", "4"], ["Soft one", "4"], ["Dozen", "38"], ["Milk, stern", "3"]], lemonade: [["Lemonade", "6"], ["Pink", "6"], ["Life's", "free"], ["Lid", "please"]], cheese: [["Grilled", "9"], ["Cross exam", "11"], ["Two cheeses", "10"], ["Tomato alibi", "4"]], curry: [["Mild", "12"], ["Medium", "12"], ["Regret", "12"], ["Rice, extra", "3"]],
  waffles: [["Waffle", "9"], ["Syrup", "yes"], ["More syrup", "yes"], ["Towel", "4"]], pies: [["Slice", "7"], ["3.14 slices", "21"], ["Whole pie", "38"], ["A la mode", "2"]], soup: [["Tuesday", "8"], ["Thursday", "8"], ["Cup", "6"], ["Spoon rental", "1"]], nachos: [["Nachos", "11"], ["The top ones", "19"], ["Dry ones", "4"], ["Cheese hotline", "2"]], meatballs: [["One", "4"], ["Two", "7"], ["Runaway", "14"], ["Hill", "scenic"]],
};

const POSTERS: readonly (readonly [string, string, readonly [string, string, string]])[] = [
  ["#f2b13c", "#3a1a12", ["TRAY RACES", "FRIDAYS", "bring your own tray"]], ["#1f5a6e", "#ffe9c4", ["LOST:", "ONE FORK", "answers to Linda"]], ["#b3221c", "#fff0d8", ["TWO-STEP", "TO THE TRASH", "six steps, really"]],
  ["#efe6cf", "#23395b", ["PLEASE BUS", "YOUR TABLE", "the bus is a metaphor"]], ["#2d2a33", "#8fd0ff", ["OPEN MIC", "CLOSED MOUTHS", "while chewing"]], ["#4f7a3a", "#fff6da", ["VEGETABLES", "THEY ARE HERE", "somewhere"]],
];
const HUGE = 880, NAMES = STALLS.map((_, i) => i);
const SIZES: Record<string, readonly [number, number]> = {
  concrete: [HUGE, HUGE], wood: [HUGE, HUGE], brick: [HUGE, HUGE], green: [700, 700], subway: [400, 400], checks: [400, 400],
  ...Object.fromEntries(NAMES.flatMap((i) => [[`sign${i}`, [780, 140]], [`menu${i}`, [640, 150]]])),
  assembly: [1500, 210], pass: [1000, 170], shelf: [1000, 170], greetings: [1400, 520], map: [560, 520], skydeck: [620, 300], elevator: [300, 360], toLane: [620, 110], toFifth: [620, 110], toUp: [620, 110], toRest: [520, 110], stairs: [620, 110], trays: [420, 220], exit: [260, 120], BUCKAROOS: [360, 100], BUCKARETTES: [360, 100], hours: [420, 300], bone: [900, 110],
  ...Object.fromEntries(POSTERS.map((_, i) => [`poster${i}`, [210, 300]])),
};
export type ArtName = string;
/** Where each picture is: tallest first, in rows. */
export const ART: Readonly<Record<ArtName, Region>> = (() => {
  const out: Record<string, Region> = {}, rows: { x: number; y: number; h: number }[] = []; let foot = GAP;
  for (const [name, [w, h]] of Object.entries(SIZES).sort((a, b) => b[1][1] - a[1][1])) {
    let r = rows.find((q) => q.h >= h && q.x + w + GAP <= SHEET && q.h < h * 1.6);
    if (!r) { r = { x: GAP, y: foot, h }; rows.push(r); foot += h + GAP; }
    out[name] = [r.x, r.y, w, h]; r.x += w + GAP;
  }
  return out;
})();

export const dice = (seed: number): (() => number) => { let s = seed; return () => { s = (Math.imul(s, 48271) >>> 0) % 2147483647; return s / 2147483647; }; };
/** A line of text squeezed to a width, centered. */
export function words(g: Ctx, line: string, x: number, y: number, size: number, room: number, color: string, font: keyof typeof FAMILY = "tall", align: CanvasTextAlign = "center"): void {
  g.font = FAMILY[font].replace("PX", size.toFixed(1)); g.textAlign = align; g.textBaseline = "middle"; g.fillStyle = color; g.fillText(line, x, y, room);
}
/** Outlined letters like the hall's own sign: a colored face, a white line round it, and a glow. */
function outlined(g: Ctx, line: string, x: number, y: number, size: number, room: number, face: string, edge: string, font: keyof typeof FAMILY = "tall"): void {
  g.save(); g.font = FAMILY[font].replace("PX", size.toFixed(1)); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  g.shadowColor = face; g.shadowBlur = size * 0.22; g.lineWidth = size * 0.11; g.strokeStyle = edge; g.strokeText(line, x, y, room); g.shadowBlur = 0; g.fillStyle = face; g.fillText(line, x, y, room);
  g.lineWidth = size * 0.022; g.strokeStyle = edge; g.save(); g.translate(x, y); g.scale(0.985, 0.8); g.strokeText(line, 0, 0, room); g.restore(); g.restore();
}
/** Light enough to read on a black board. */
const bright = (hex: string): boolean => [1, 3, 5].reduce((n, i, k) => n + parseInt(hex.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][k]!, 0) > 125;
const plate = (g: Ctx, w: number, h: number, bg: string, edge: string, line = 6): void => { g.fillStyle = edge; g.fillRect(0, 0, w, h); g.fillStyle = bg; g.fillRect(line, line, w - 2 * line, h - 2 * line); };
/** A way sign: an arrow and where it goes. */
const way = (line: string, arrow: string, bg = "#26211e", ink = "#ffffff"): Painter => (g, w, h) => {
  plate(g, w, h, bg, "#0f0d0c", 5); g.save(); g.translate(h * 0.62, h / 2); g.rotate({ up: -Math.PI / 2, down: Math.PI / 2, left: Math.PI, right: 0 }[arrow] ?? 0); g.fillStyle = "#ffcc2e"; const r = h * 0.27;
  g.beginPath(); g.moveTo(r, 0); g.lineTo(0, -r); g.lineTo(0, -r * 0.4); g.lineTo(-r, -r * 0.4); g.lineTo(-r, r * 0.4); g.lineTo(0, r * 0.4); g.lineTo(0, r); g.fill(); g.restore();
  words(g, line, h * 1.12, h * 0.54, h * 0.54, w - h * 1.3, ink, "tall", "left");
};

const PAINT: Record<string, Painter> = {
  // Polished concrete with saw cuts and the ghosts of many spills
  concrete(g, w, h) {
    const rnd = dice(41); g.fillStyle = "#cbc7c0"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) { const r = 12 + rnd() * 90, x = rnd() * w, y = rnd() * h; g.fillStyle = rnd() > 0.5 ? "rgba(255,252,245,.022)" : "rgba(80,72,64,.022)"; for (const dx of [0, w, -w]) for (const dy of [0, h, -h]) { g.beginPath(); g.ellipse(x + dx, y + dy, r, r * 0.6, 1, 0, 7); g.fill(); } }
    for (let i = 0; i < 5000; i++) { g.fillStyle = rnd() > 0.6 ? "rgba(255,255,255,.22)" : "rgba(70,64,58,.2)"; g.fillRect(rnd() * w, rnd() * h, 1.6, 1.6); }
    g.fillStyle = "rgba(60,54,48,.55)"; g.fillRect(0, 0, 2, h); g.fillRect(0, 0, w, 2); g.fillRect(w / 2, 0, 1.6, h); g.fillRect(0, h / 2, w, 1.6);
  },
  wood(g, w, h) {
    const rnd = dice(19), rows = 18, bh = h / rows;
    for (let j = 0; j < rows; j++) for (let x = -rnd() * 300; x < w;) { const len = 240 + rnd() * 300, k = 0.86 + rnd() * 0.26; g.fillStyle = `rgb(${(186 * k) | 0},${(132 * k) | 0},${(84 * k) | 0})`; g.fillRect(x, j * bh, len, bh); g.strokeStyle = "rgba(84,46,20,.2)"; g.lineWidth = 1.3; for (let q = 0; q < 5; q++) { const y = j * bh + rnd() * bh; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + len * 0.3, y + rnd() * 7 - 3, x + len * 0.6, y + rnd() * 7 - 3, x + len, y); g.stroke(); } g.fillStyle = "rgba(60,30,14,.7)"; g.fillRect(x + len - 2, j * bh, 2, bh); x += len; }
    g.fillStyle = "rgba(60,30,14,.6)"; for (let j = 0; j <= rows; j++) g.fillRect(0, j * bh - 1, w, 2);
  },
  // The grey violet brick of the building's piers
  brick(g, w, h) {
    const rnd = dice(71), rows = 36, cols = 12, bh = h / rows, bw = w / cols; g.fillStyle = "#6f6862"; g.fillRect(0, 0, w, h);
    for (let j = 0; j < rows; j++) for (let i = -1; i < cols; i++) { const k = 0.8 + rnd() * 0.42, c = rnd() > 0.8 ? [122, 92, 80] : [112, 98, 96]; g.fillStyle = `rgb(${c.map((v) => (v * k) | 0).join(",")})`; for (const dx of i < 0 ? [0, w] : [0]) g.fillRect((i + (j % 2) / 2) * bw + dx + 2, j * bh + 2, bw - 4, bh - 4); }
  },
  // A wall of leaves
  green(g, w, h) {
    const rnd = dice(33); g.fillStyle = "#1c3a1e"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { const x = rnd() * w, y = rnd() * h, r = 7 + rnd() * 20, k = rnd(), a = rnd() * 6; g.fillStyle = k > 0.96 ? "#e2574c" : k > 0.72 ? "#7fae4a" : k > 0.36 ? "#4a8a3c" : "#2f6a30"; for (const dx of [0, w, -w]) for (const dy of [0, h, -h]) if (x + dx > -30 && x + dx < w + 30 && y + dy > -30 && y + dy < h + 30) { g.beginPath(); g.ellipse(x + dx, y + dy, r, r * 0.45, a, 0, 7); g.fill(); } }
  },
  subway(g, w, h) { const rows = 12, cols = 6, bh = h / rows, bw = w / cols, rnd = dice(5); g.fillStyle = "#b9b4ab"; g.fillRect(0, 0, w, h); for (let j = 0; j < rows; j++) for (let i = -1; i < cols; i++) { const v = 238 + rnd() * 16; g.fillStyle = `rgb(${v | 0},${v | 0},${(v - 5) | 0})`; for (const dx of i < 0 ? [0, w] : [0]) g.fillRect((i + (j % 2) / 2) * bw + dx + 1.5, j * bh + 1.5, bw - 3, bh - 3); } },
  checks(g, w, h) { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.fillStyle = (i + j) % 2 ? "#26262a" : "#f0ece2"; g.fillRect((i * w) / 8, (j * h) / 8, w / 8, h / 8); } },
  assembly(g, w, h) { plate(g, w, h, "#2b2420", "#15110f", 8); outlined(g, "ASSEMBLY", w * 0.33, h * 0.52, h * 0.86, w * 0.58, "#3f7fe8", "#dfeaff"); outlined(g, "REQUIRED", w * 0.81, h * 0.38, h * 0.5, w * 0.32, "#3f7fe8", "#dfeaff"); words(g, "tray, fork, courage", w * 0.81, h * 0.77, h * 0.2, w * 0.3, "#ffcf6a", "script"); },
  pass(g, w, h) { plate(g, w, h, "#1d1714", "#0b0908", 6); outlined(g, "THE HALL PASS", w / 2, h * 0.54, h * 0.66, w * 0.88, "#ff8a3c", "#fff0d8", "west"); },
  shelf(g, w, h) { plate(g, w, h, "#151b26", "#080b10", 6); outlined(g, "TOP SHELF HELP", w / 2, h * 0.54, h * 0.62, w * 0.88, "#5fb4ff", "#eef7ff", "slab"); },
  greetings(g, w, h) {
    g.fillStyle = "#f4c25a"; g.fillRect(0, 0, w, h); g.fillStyle = "#e8713a"; for (let i = 0; i < 24; i += 2) { g.beginPath(); g.moveTo(w / 2, h * 1.1); g.arc(w / 2, h * 1.1, w, Math.PI + (i * Math.PI) / 24, Math.PI + ((i + 1) * Math.PI) / 24); g.fill(); }
    words(g, "Greetings from", w * 0.3, h * 0.17, h * 0.15, w * 0.5, "#3a1a12", "script"); outlined(g, "LUNCH", w / 2, h * 0.52, h * 0.5, w * 0.84, "#b3221c", "#fff3da", "west"); words(g, "population: you, and the line behind you", w / 2, h * 0.88, h * 0.09, w * 0.84, "#3a1a12", "tall");
    for (const [f, x, y] of [["pizza", 0.07, 0.8], ["donuts", 0.62, 0.15], ["tacos", 0.93, 0.8], ["burgers", 0.9, 0.17]] as const) paintIcon(g, f, w * x, h * y, h * 0.12);
  },
  map(g, w, h) {
    plate(g, w, h, "#f5efe0", "#2b2420", 8); words(g, "YOU ARE HERE", w / 2, h * 0.1, h * 0.09, w * 0.8, "#b3221c", "slab"); g.strokeStyle = "#2b2420"; g.lineWidth = 4; g.strokeRect(w * 0.1, h * 0.2, w * 0.56, h * 0.5); g.strokeRect(w * 0.66, h * 0.27, w * 0.24, h * 0.08);
    g.fillStyle = "#e5a93a"; g.fillRect(w * 0.13, h * 0.62, w * 0.44, h * 0.06); g.fillRect(w * 0.13, h * 0.22, w * 0.3, h * 0.05); g.fillStyle = "#3f7fe8"; g.fillRect(w * 0.54, h * 0.37, w * 0.08, h * 0.17); g.fillStyle = "#b3221c"; g.beginPath(); g.arc(w * 0.15, h * 0.33, 11, 0, 7); g.fill();
    for (const [i, l] of ["yellow: food", "blue: noise", "red: you, hungry", "the rest: chairs, taken"].entries()) words(g, l, w * 0.12, h * (0.76 + i * 0.055), h * 0.05, w * 0.8, "#2b2420", "tall", "left");
  },
  skydeck(g, w, h) { plate(g, w, h, "#14202e", "#0a0f16", 7); outlined(g, "SKYDECK", w / 2, h * 0.34, h * 0.4, w * 0.84, "#ffb347", "#fff2dc"); words(g, "closed while they", w / 2, h * 0.68, h * 0.13, w * 0.8, "#d9e6f2", "tall"); words(g, "finish the sky", w / 2, h * 0.84, h * 0.13, w * 0.8, "#d9e6f2", "tall"); },
  elevator(g, w, h) { plate(g, w, h, "#fbf6e8", "#c9402c", 8); words(g, "ELEVATOR", w / 2, h * 0.16, h * 0.13, w * 0.82, "#c9402c", "slab"); for (const [i, l] of ["is also", "waiting for", "its order"].entries()) words(g, l, w / 2, h * (0.4 + i * 0.16), h * 0.14, w * 0.82, "#23201e", "tall"); words(g, "number 4,012", w / 2, h * 0.9, h * 0.07, w * 0.8, "#6a625a", "tall"); },
  toLane: way("BRICK LANE", "up"), toFifth: way("5TH AVENUE", "up"), toUp: way("MORE FOOD, UP THERE", "up", "#7a2a18"), toRest: way("RESTROOMS", "left", "#1f4a5a"), stairs: way("STAIRS: EARN THE FRIES", "up", "#2d5a34"),
  trays(g, w, h) { plate(g, w, h, "#2d5a34", "#f3ead4", 7); words(g, "TRAYS GO HOME HERE", w / 2, h * 0.36, h * 0.26, w * 0.84, "#fff6e0", "tall"); words(g, "they have families", w / 2, h * 0.7, h * 0.2, w * 0.8, "#ffd66b", "script"); },
  exit(g, w, h) { g.fillStyle = "#0c1a10"; g.fillRect(0, 0, w, h); g.shadowColor = "#35ff7a"; g.shadowBlur = 18; words(g, "EXIT", w / 2, h * 0.55, h * 0.7, w * 0.86, "#5dff94", "sans"); g.shadowBlur = 0; },
  BUCKAROOS(g, w, h) { plate(g, w, h, "#23395b", "#f3ead4", 5); words(g, "BUCKAROOS", w / 2, h * 0.55, h * 0.56, w * 0.84, "#fff6e0", "west"); }, BUCKARETTES(g, w, h) { plate(g, w, h, "#7a1f3a", "#f3ead4", 5); words(g, "BUCKARETTES", w / 2, h * 0.55, h * 0.56, w * 0.86, "#fff6e0", "west"); },
  hours(g, w, h) { plate(g, w, h, "#1d1a18", "#caa14a", 6); words(g, "HOURS", w / 2, h * 0.17, h * 0.16, w * 0.8, "#caa14a", "slab"); for (const [i, l] of ["Mon to Sun: hungry", "Holidays: hungrier", "Last call: loud", "First call: also loud"].entries()) words(g, l, w / 2, h * (0.38 + i * 0.15), h * 0.11, w * 0.84, "#f3ead4", "tall"); },
  bone(g, w, h) { plate(g, w, h, "#b3221c", "#fff0d6", 5); words(g, "CONDIMENTS: AN HONOR SYSTEM WE REGRET", w / 2, h * 0.55, h * 0.46, w * 0.92, "#fff0d6", "tall"); },
};
STALLS.forEach((s, i) => {
  const { bg, ink, pop, font } = LOOKS[s.food];
  PAINT[`sign${i}`] = (g, w, h) => {
    plate(g, w, h, bg, pop, 7); for (const x of [h * 0.56, w - h * 0.56]) { g.fillStyle = pop; g.beginPath(); g.arc(x, h / 2, h * 0.35, 0, 7); g.fill(); g.fillStyle = bg; g.beginPath(); g.arc(x, h / 2, h * 0.31, 0, 7); g.fill(); paintIcon(g, s.food, x, h / 2, h * 0.23); }
    words(g, s.name, w / 2, h * 0.4, h * (font === "script" ? 0.6 : 0.54), w - h * 2.2, ink, font); words(g, s.line, w / 2, h * 0.8, h * 0.18, w - h * 2.4, pop, "tall");
  };
  PAINT[`menu${i}`] = (g, w, h) => {
    plate(g, w, h, "#1b1a1a", "#0d0c0c", 4); g.fillStyle = bg; g.fillRect(4, 4, h * 0.98, h - 8); paintIcon(g, s.food, h * 0.5, h * 0.5, h * 0.32);
    MENUS[s.food].forEach(([what, cost], k) => { const col = k % 2, row = k >> 1, x = h * 1.1 + col * (w - h * 1.1) * 0.5, y = h * (0.3 + row * 0.42), wide = (w - h * 1.2) * 0.47; words(g, what, x, y, h * 0.2, wide * 0.72, "#f7efdc", "tall", "left"); words(g, cost, x + wide, y, h * 0.2, wide * 0.3, bright(pop) ? pop : "#ffd23b", "tall", "right"); g.fillStyle = "rgba(255,255,255,.14)"; g.fillRect(x, y + h * 0.15, wide, 2); });
  };
});
POSTERS.forEach(([bg, ink, [a, b, c]], i) => { PAINT[`poster${i}`] = (g, w, h) => { plate(g, w, h, bg, ink, 6); words(g, a, w / 2, h * 0.17, h * 0.12, w * 0.84, ink, "slab"); words(g, b, w / 2, h * 0.3, h * 0.12, w * 0.84, ink, "slab"); words(g, c, w / 2, h * 0.9, h * 0.075, w * 0.84, ink, "tall"); paintIcon(g, (["pizza", "noodles", "burgers", "coffee", "donuts", "salad"] as const)[i]!, w / 2, h * 0.6, h * 0.17); }; });

export function paintFoodHall(g: Ctx): void {
  g.fillStyle = "#5a544e"; g.fillRect(0, 0, SHEET, SHEET);
  for (const [name, [x, y, w, h]] of Object.entries(ART)) {
    g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); PAINT[name]!(g, w, h); g.restore();
    const c = g.canvas, m = GAP / 2 - 1; // stretch the edges into the margin, so far away views do not mix neighbors
    g.drawImage(c, x, y, 1, h, x - m, y, m, h); g.drawImage(c, x + w - 1, y, 1, h, x + w, y, m, h); g.drawImage(c, x - m, y, w + 2 * m, 1, x - m, y - m, w + 2 * m, m); g.drawImage(c, x - m, y + h - 1, w + 2 * m, 1, x - m, y + h, w + 2 * m, m);
  }
  g.fillStyle = "#fff"; g.fillRect(0, SHEET - 24, 24, 24);
}
export const PAINTED = Object.keys(PAINT);
