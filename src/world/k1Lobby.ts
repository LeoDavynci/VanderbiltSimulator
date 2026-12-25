// The front of K1 Speed: the rail people lean on, check-in, helmets, arcade, podium, and every printed sign of the building.
// Local hall coordinates (shared/k1Track.ts). Pure except for the painters, which draw on the one printed sheet.
import { K1_HALL, K1_LOBBY } from "../../shared/k1Track";
import { CONFIG } from "../core/config";
import type { FurnitureSeat } from "../props/furnitureSeats";
import { emptyMesh, tri, vert, type MeshData, type V } from "./buildingGeometry";
import { addBox, addCylinder, addDome, seeded } from "./buildingParts";
import { frustum, tube } from "./k1Barriers";
import type { RoomDoor } from "./interiorParts";

const K = CONFIG.k1Hall, C = K.colors, SIZE = K.sheet.size;
type G = CanvasRenderingContext2D;
type Rgba = readonly number[];
type Print = { w: number; h: number; paint: (g: G, w: number, h: number) => void };

const RED = "#d01b1b", INK = "#141416", PAPER = "#f3f3ef", GOLD = "#e8b72c";
/** One line of text squeezed to a width, middle or left aligned on x. */
function say(g: G, text: string, x: number, y: number, px: number, fill: string, max = 9999, font = "900 italic", align: CanvasTextAlign = "center"): void {
  g.font = `${font} ${px}px "Arial Black", Arial, sans-serif`; g.textAlign = align; g.textBaseline = "middle"; g.fillStyle = fill; g.fillText(text, x, y, max);
}
const fill = (g: G, c: string, x: number, y: number, w: number, h: number): void => { g.fillStyle = c; g.fillRect(x, y, w, h); };
function chequer(g: G, x: number, y: number, w: number, h: number, cell: number, a = INK, b = PAPER): void {
  for (let i = 0; i * cell < w; i++) for (let j = 0; j * cell < h; j++) fill(g, (i + j) % 2 ? a : b, x + i * cell, y + j * cell, Math.min(cell, w - i * cell), Math.min(cell, h - j * cell));
}
/** The name in plain heavy letters. */
function name(g: G, cx: number, cy: number, px: number, pale = PAPER): void {
  g.font = `900 italic ${px}px "Arial Black", Arial, sans-serif`;
  const a = g.measureText("K1").width, b = g.measureText(" SPEED").width, x = cx - (a + b) / 2;
  say(g, "K1", x, cy, px, "#ee2a24", 9999, "900 italic", "left"); say(g, " SPEED", x + a, cy, px, pale, 9999, "900 italic", "left");
}
/** A made-up open wheel racer from the side, nose left. */
function racer(g: G, x: number, y: number, s: number, body: string, trim: string): void {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = "rgba(0,0,0,.45)"; g.beginPath(); g.ellipse(0, 24, 130, 8, 0, 0, 7); g.fill();
  g.fillStyle = body; g.beginPath(); g.moveTo(-128, 12); g.quadraticCurveTo(-70, -8, -18, -14); g.lineTo(-6, -34); g.lineTo(10, -36); g.quadraticCurveTo(50, -30, 108, -12); g.lineTo(112, 14); g.lineTo(-40, 18); g.closePath(); g.fill();
  g.fillStyle = trim; g.beginPath(); g.moveTo(-100, 8); g.lineTo(80, -10); g.lineTo(108, 2); g.lineTo(-40, 12); g.closePath(); g.fill();
  fill(g, trim, -138, 12, 34, 7); fill(g, body, 96, -44, 38, 10); fill(g, INK, 108, -36, 6, 26); fill(g, INK, -30, -20, 24, 4);
  g.fillStyle = "#f4d03f"; g.beginPath(); g.arc(-13, -24, 8, 0, 7); g.fill();
  for (const wx of [-78, 78]) { g.fillStyle = "#17171a"; g.beginPath(); g.arc(wx, 4, 22, 0, 7); g.fill(); g.strokeStyle = trim; g.lineWidth = 2; g.beginPath(); g.arc(wx, 4, 16, 0, 7); g.stroke(); g.fillStyle = "#8a8d92"; g.beginPath(); g.arc(wx, 4, 9, 0, 7); g.fill(); }
  g.restore();
}
function poster(bg: string, head: string, sub: string, foot: string, art: (g: G, w: number, h: number) => void): Print["paint"] {
  return (g, w, h) => { fill(g, INK, 0, 0, w, h); fill(g, bg, 8, 8, w - 16, h - 16); art(g, w, h); say(g, head, w / 2, h * 0.13, h * 0.12, PAPER, w - 30); say(g, sub, w / 2, h * 0.24, h * 0.065, GOLD, w - 30); fill(g, INK, 8, h - 44, w - 16, 36); say(g, foot, w / 2, h - 26, 15, PAPER, w - 28, "700"); };
}
const marquee = (text: string, bg: string): Print["paint"] => (g, w, h) => { fill(g, bg, 0, 0, w, h); say(g, text, w / 2, h / 2 + 2, h * 0.52, PAPER, w - 12); };
const plate = (text: string, bg: string, ink: string): Print["paint"] => (g, w, h) => { fill(g, bg, 0, 0, w, h); say(g, text, w / 2, h / 2 + 2, h * 0.62, ink, w - 16); };

const FLAGS: readonly (readonly [string, string, string])[] = [["#159a48", "GREEN", "Go. You knew this one."], ["#f5c518", "YELLOW", "Someone spun. Point later."], ["#1d4fc4", "BLUE", "Faster kart behind. It is him again."], ["#d01b1b", "RED", "Stop. Yes, you."], ["#141416", "BLACK", "Come in and think about it."], ["#f3f3ef", "WHITE", "Last lap. Panic now."], ["", "CHEQUERED", "Finished. Lift. LIFT."]];

const PRINTS = {
  mural: { w: 1280, h: 336, paint: (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h * 0.55); sky.addColorStop(0, "#8fa5b8"); sky.addColorStop(1, "#d9dde0"); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    const r = seeded("k1 mural"); for (let i = 0; i < 900; i++) fill(g, ["#b3402f", "#e8e4da", "#2f4f8a", "#3a3a3f", "#c9a13b"][Math.floor(r() * 5)]!, r() * w, h * 0.18 + r() * h * 0.2, 5, 6); // the crowd
    fill(g, "#e9e9e6", 0, h * 0.38, w, 10); fill(g, "#56575b", 0, h * 0.41, w, h);
    for (let i = 0; i < 12; i++) fill(g, PAPER, 40 + i * 112, h * 0.9, 60, 8);
    ([["#1f5fbf", "#f3f3ef", 0.5, 0.55], ["#7a2a8f", "#f58ac0", 0.58, 0.72], ["#c4161c", "#f3f3ef", 0.5, 0.92], ["#e88a10", "#1f3c78", 0.62, 0.2], ["#0f8f6f", "#f5d21a", 0.6, 0.36]] as const).forEach(([a, b, y, x], i) => racer(g, w * x, h * (y + 0.06) + i * 6, 0.92 + (i % 2) * 0.12, a, b));
  } },
  backdrop: { w: 336, h: 336, paint: (g, w, h) => { chequer(g, 0, 0, w, h, 42); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) name(g, i * 42 + 21, j * 42 + 21, 8); fill(g, INK, 34, 88, 268, 62); name(g, 168, 121, 46); } },
  flags: { w: 640, h: 336, paint: (g, w, h) => {
    fill(g, "#33363c", 0, 0, w, h); fill(g, PAPER, 8, 8, w - 16, h - 16); say(g, "KNOW YOUR FLAGS", w / 2, 34, 32, INK);
    FLAGS.forEach(([c, title, line], i) => {
      const x = 24 + (i % 4) * 150, y = i < 4 ? 62 : 182; g.save(); g.translate(x + 68, y + 32); g.rotate(-0.12);
      if (c) fill(g, c, -48, -28, 96, 56); else chequer(g, -48, -28, 96, 56, 14); g.strokeStyle = "#8a8a8a"; g.strokeRect(-48, -28, 96, 56); g.restore();
      say(g, title, x + 68, y + 76, 17, INK, 140); say(g, line, x + 68, y + 96, 12, "#444", 142, "600");
    });
    say(g, "Bonus flag: a waving hand.", 546, 218, 14, INK, 150, "700"); say(g, "It means hello.", 546, 238, 14, INK, 150, "700"); fill(g, "#1c6fc4", 8, 288, w - 16, 24); say(g, "ALL FLAGS ARE REAL. NONE ARE SUGGESTIONS.", w / 2, 301, 15, PAPER, w - 40, "800");
  } },
  brand: { w: 672, h: 336, paint: (g, w, h) => { fill(g, INK, 0, 0, w, h); fill(g, RED, 0, h * 0.74, w, 22); fill(g, PAPER, 0, h * 0.82, w, 8); chequer(g, 0, 0, w, 40, 20, INK, "#3a3a3e"); name(g, w / 2, h * 0.44, 122); say(g, "NASHVILLE. INDOORS, ON PURPOSE.", w / 2, h * 0.92, 25, PAPER, w - 60, "800"); } },
  series: { w: 256, h: 336, paint: poster("#6d1414", "GRID NIGHT", "MONTHLY RACE SERIES", "12 karts. 12 excuses.", (g, w, h) => { chequer(g, 8, h * 0.62, w - 16, 40, 20); racer(g, w / 2, h * 0.56, 0.82, "#e9e9e6", "#141416"); }) },
  party: { w: 256, h: 336, paint: poster("#23262d", "BIRTHDAY", "PARTIES", "Cake is not allowed in the kart.", (g, w, h) => {
    chequer(g, 8, h * 0.32, w - 16, h * 0.55, 24, "#2f333b", "#dcdcd8"); fill(g, "#f0a6c0", 78, 180, 100, 60); fill(g, PAPER, 78, 172, 100, 16); for (let i = 0; i < 5; i++) { fill(g, RED, 90 + i * 18, 150, 5, 24); fill(g, GOLD, 89 + i * 18, 142, 7, 9); }
  }) },
  league: { w: 256, h: 336, paint: poster("#12335f", "LEAGUE", "THURSDAYS, 9 PM", "Homework is a pit stop.", (g, w, h) => { g.strokeStyle = GOLD; g.lineWidth = 10; g.beginPath(); g.arc(w / 2, h * 0.55, 56, 0, 7); g.stroke(); say(g, "1", w / 2, h * 0.56, 80, PAPER); }) },
  missing: { w: 256, h: 336, paint: (g, w, h) => {
    fill(g, "#efe9d8", 0, 0, w, h); say(g, "MISSING", w / 2, 40, 48, RED, w - 20, "900"); racer(g, w / 2, 130, 0.75, "#1d4fc4", "#f3f3ef");
    ["My apex.", "Last seen at turn 4,", "going the other way.", "Reward: one tenth."].forEach((t, i) => say(g, t, w / 2, 200 + i * 30, 21, INK, w - 24, "700"));
  } },
  deck: { w: 336, h: 336, paint: (g, w, h) => { // ribs of the roof deck, seen from below
    for (let i = 0; i < 36; i++) { const x = (i * w) / 36, p = w / 36; fill(g, "#959da6", x, 0, p, h); fill(g, "#767f88", x, 0, p * 0.3, h); fill(g, "#a9b2bb", x + p * 0.5, 0, p * 0.35, h); }
    fill(g, "rgba(60,66,70,.35)", 0, h * 0.5, w, 1.5);
  } },
  roller: { w: 256, h: 336, paint: (g, w, h) => { for (let i = 0; i < 28; i++) { const p = h / 28; fill(g, "#e3e6e7", 0, i * p, w, p); fill(g, "#b3b8bb", 0, i * p, w, 3); fill(g, "#f5f6f6", 0, i * p + 4, w, 2); } fill(g, "#7d8387", w / 2 - 14, h - 34, 28, 8); say(g, "HONK. THEN HONK AGAIN.", w / 2, h * 0.45, 17, "#8d9397", w - 30, "800"); } },
  gantry: { w: 1024, h: 128, paint: (g, w, h) => { fill(g, INK, 0, 0, w, h); chequer(g, 0, 0, 128, h, 32); chequer(g, w - 128, 0, 128, h, 32); name(g, w / 2, h / 2, 84); } },
  finish: { w: 640, h: 96, paint: (g, w, h) => { fill(g, INK, 0, 0, w, h); say(g, "WRONG WAY, CHAMP", w / 2, h / 2 + 3, 64, "#ffd000", w - 40); } },
  club: { w: 512, h: 128, paint: (g, w, h) => { fill(g, INK, 0, 0, w, h); fill(g, RED, 0, h - 14, w, 14); name(g, w / 2, h * 0.45, 72); } },
  team: { w: 640, h: 160, paint: (g, w, h) => { const c = g.createLinearGradient(0, 0, 0, h); c.addColorStop(0, "#e6b422"); c.addColorStop(1, "#c08c10"); g.fillStyle = c; g.fillRect(0, 0, w, h); fill(g, INK, 0, 0, w, 14); fill(g, INK, 0, h - 14, w, 14); say(g, "TEAM COMMODORE", w / 2, 66, 58, INK, w - 40); say(g, "UNDEFEATED AT PARKING", w / 2, 116, 26, PAPER, w - 60, "800"); } },
  checkin: { w: 640, h: 128, paint: (g, w, h) => { fill(g, RED, 0, 0, w, h); say(g, "CHECK IN HERE", w / 2, 50, 62, PAPER, w - 40); say(g, "then regret your lane choice", w / 2, 102, 25, PAPER, w - 60, "700"); } },
  counter: { w: 1024, h: 128, paint: (g, w, h) => { fill(g, "#1b1b1e", 0, 0, w, h); fill(g, RED, 0, 14, w, 12); fill(g, PAPER, 0, 30, w, 4); name(g, 200, 84, 54); say(g, "HELMET HAIR IS INCLUDED IN THE PRICE", 660, 84, 27, PAPER, 640, "800"); } },
  pit: { w: 512, h: 128, paint: (g, w, h) => { fill(g, "#0f6db5", 0, 0, w, h); say(g, "PIT LANE", w / 2, 50, 62, PAPER); say(g, "walking speed. a slow walk.", w / 2, 102, 24, PAPER, w - 40, "700"); } },
  gate: { w: 288, h: 96, paint: (g, w, h) => { fill(g, "#ffd000", 0, 0, w, h); fill(g, INK, 5, 5, w - 10, h - 10); say(g, "DRIVERS ONLY", w / 2, 36, 33, "#ffd000", w - 30); say(g, "wait for your name, not your moment", w / 2, 70, 14, PAPER, w - 30, "700"); } },
  exit: { w: 128, h: 64, paint: (g, w, h) => { fill(g, "#fff4f2", 0, 0, w, h); say(g, "EXIT", w / 2, h / 2 + 2, 42, "#e0201a", w - 12, "900"); } },
  ride: { w: 288, h: 72, paint: (g, w, h) => { fill(g, INK, 0, 0, w, h); say(g, "RIDE BACK TO CAMPUS", w / 2, 28, 24, PAPER, w - 18, "900"); say(g, "It will feel very slow.", w / 2, 54, 15, GOLD, w - 24, "700"); } },
  outside: { w: 384, h: 336, paint: (g, w, h) => { // the lot behind the glass doors
    const s = g.createLinearGradient(0, 0, 0, h * 0.6); s.addColorStop(0, "#7fb2dc"); s.addColorStop(1, "#dcebf4"); g.fillStyle = s; g.fillRect(0, 0, w, h); fill(g, "#7d9466", 0, h * 0.5, w, h); fill(g, "#6c6e72", 0, h * 0.6, w, h);
    fill(g, "#b9c0c4", 0, h * 0.4, w, h * 0.12); for (let i = 0; i < 6; i++) fill(g, PAPER, i * 70 + 10, h * 0.62, 5, 60); 
    g.fillStyle = "#3f6fae"; g.beginPath(); g.moveTo(28, 262); g.quadraticCurveTo(30, 226, 92, 218); g.lineTo(140, 186); g.lineTo(238, 186); g.quadraticCurveTo(268, 204, 286, 218); g.quadraticCurveTo(346, 224, 350, 262); g.closePath(); g.fill();
    g.fillStyle = "#b9dcef"; g.beginPath(); g.moveTo(104, 218); g.lineTo(145, 193); g.lineTo(184, 193); g.lineTo(184, 218); g.fill(); g.beginPath(); g.moveTo(192, 218); g.lineTo(192, 193); g.lineTo(235, 193); g.lineTo(268, 218); g.fill();
    for (const x of [92, 286]) { g.fillStyle = INK; g.beginPath(); g.arc(x, 262, 24, 0, 7); g.fill(); g.fillStyle = "#c8ccd0"; g.beginPath(); g.arc(x, 262, 12, 0, 7); g.fill(); } fill(g, "#ffe9a0", 30, 236, 14, 10);
  } },
  rules: { w: 512, h: 336, paint: (g, w, h) => {
    fill(g, INK, 0, 0, w, h); fill(g, RED, 0, 0, w, 56); say(g, "HOUSE RULES", w / 2, 30, 38, PAPER);
    ["1. Keep both hands in the kart. All of them.", "2. The barriers are not a braking strategy.", "3. No drifting. You were not drifting, you were lost.", "4. Closed shoes, open mind.", "5. The marshal is always right. She has the remote.", "6. Your friend was not faster. Your kart was heavier."].forEach((t, i) => say(g, t, 26, 90 + i * 39, 21, PAPER, w - 52, "700", "left"));
  } },
  vending: { w: 192, h: 336, paint: (g, w, h) => { fill(g, "#17181c", 0, 0, w, h); fill(g, "#c21a1a", 0, 0, w, 50); say(g, "VROOM JUICE", w / 2, 27, 26, PAPER, w - 12); const cans = ["#1fa3c9", "#e2b51c", "#53b04a", "#d14fa0", "#e8e8e4"]; for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) { fill(g, cans[(r + c * 2) % 5]!, 14 + c * 24, 64 + r * 42, 17, 30); fill(g, "#0b0b0d", 10, 96 + r * 42, 146, 3); } fill(g, "#33363c", 162, 70, 22, 90); fill(g, "#0b0b0d", 20, 284, 130, 36); } },
  screenA: { w: 160, h: 128, paint: (g, w, h) => { fill(g, "#2b7bd0", 0, 0, w, h * 0.5); fill(g, "#3e9c46", 0, h * 0.5, w, h); g.fillStyle = "#55575c"; g.beginPath(); g.moveTo(70, h * 0.5); g.lineTo(90, h * 0.5); g.lineTo(150, h); g.lineTo(10, h); g.fill(); racer(g, 80, 104, 0.24, "#e01b1b", "#fff"); say(g, "INSERT COIN", w / 2, 20, 17, "#ffe14a", w - 10, "900"); } },
  screenB: { w: 160, h: 128, paint: (g, w, h) => { fill(g, "#0c0a2a", 0, 0, w, h); for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) { fill(g, ["#ff4fd8", "#44e0ff", "#7dff5c"][i]!, 18 + j * 19, 30 + i * 18, 11, 9); fill(g, "#0c0a2a", 21 + j * 19, 33 + i * 18, 2, 3); fill(g, "#0c0a2a", 26 + j * 19, 33 + i * 18, 2, 3); } fill(g, "#fff", 72, 110, 16, 8); say(g, "SQUIRREL INVADERS", w / 2, 13, 14, "#ffe14a", w - 10, "900"); } },
  screenC: { w: 160, h: 128, paint: (g, w, h) => { fill(g, "#121212", 0, 0, w, h); g.strokeStyle = "#ff8c1a"; g.lineWidth = 4; g.strokeRect(16, 32, 128, 80); fill(g, "#ff8c1a", 76, 62, 10, 10); say(g, "GAME OVER", w / 2, 88, 20, "#ff4a4a", w - 40, "900"); say(g, "HI 000012", w / 2, 16, 15, PAPER, w, "900"); } },
  marqueeA: { w: 192, h: 48, paint: marquee("LAP DOG", "#b01580") }, marqueeB: { w: 192, h: 48, paint: marquee("SQUIRREL INVADERS", "#1f4fc0") }, marqueeC: { w: 192, h: 48, paint: marquee("PARALLEL PARKER II", "#c04a10") },
  one: { w: 96, h: 96, paint: plate("1", PAPER, INK) }, two: { w: 96, h: 96, paint: plate("2", PAPER, INK) }, three: { w: 96, h: 96, paint: plate("3", PAPER, INK) },
  bumping: { w: 512, h: 48, paint: plate("NO BUMPING. NO, REALLY.", "#1a1a1d", "#e8c81a") }, hands: { w: 512, h: 48, paint: plate("KEEP HANDS IN THE KART", "#1a1a1d", "#e8c81a") }, brakes: { w: 512, h: 48, paint: plate("THE OTHER PEDAL HELPS HERE", "#1a1a1d", "#e8c81a") },
  marshal: { w: 128, h: 192, paint: (g, w, h) => { fill(g, INK, 0, 0, w, h); fill(g, RED, 0, 0, w, 26); say(g, "MARSHAL", w / 2, 60, 22, PAPER, w - 10); say(g, "sees all", w / 2, 96, 20, GOLD, w - 10, "700"); say(g, "forgets none", w / 2, 122, 17, GOLD, w - 10, "700"); } },
  wet: { w: 96, h: 128, paint: (g, w, h) => { fill(g, "#ffd000", 0, 0, w, h); say(g, "CAUTION", w / 2, 26, 18, INK, w - 8, "900"); say(g, "FLOOR", w / 2, 64, 22, INK, w - 8, "900"); say(g, "IS LAVA", w / 2, 92, 20, INK, w - 8, "900"); } },
  till: { w: 128, h: 80, paint: (g, w, h) => { fill(g, "#10253f", 0, 0, w, h); fill(g, RED, 0, 0, w, 16); for (let i = 0; i < 4; i++) fill(g, i % 2 ? "#5fa8e6" : "#e6edf5", 10, 25 + i * 12, 70 + ((i * 23) % 40), 6); } },
} satisfies Record<string, Print>;
export type PrintName = keyof typeof PRINTS;
interface Region { x: number; y: number; w: number; h: number }

/** The hall floor fills the top left of the sheet. Prints are packed on shelves, tallest first: narrow ones in the strip right of it, wide ones under it. The bottom left corner stays white for everything plain. */
export const SHEET_FLOOR_H = Math.ceil(2 * K1_HALL.halfZ * K.sheet.pxPerM) + 4;
const FLOOR_W = Math.ceil(2 * K1_HALL.halfX * K.sheet.pxPerM) + 4;
export const PRINT_AT: Readonly<Record<PrintName, Region>> = (() => {
  const gap = 6, out = {} as Record<PrintName, Region>, all = (Object.entries(PRINTS) as [PrintName, Print][]).sort((a, b) => b[1].h - a[1].h), strip = SIZE - FLOOR_W - 2 * gap;
  const pack = (prints: typeof all, left: number, top: number): void => {
    let x = left, y = top, shelf = 0;
    for (const [key, p] of prints) {
      if (x + p.w > SIZE) { x = left; y += shelf + gap; shelf = 0; }
      out[key] = { x, y, w: p.w, h: p.h }; x += p.w + gap; shelf = Math.max(shelf, p.h);
    }
  };
  pack(all.filter(([, p]) => p.w <= strip), FLOOR_W + gap, 0);
  pack(all.filter(([, p]) => p.w > strip), 32, SHEET_FLOOR_H + gap);
  return out;
})();
export function paintPrints(g: G): void {
  g.setTransform(1, 0, 0, 1, 0, 0); fill(g, "#ffffff", 0, 0, SIZE, SIZE);
  for (const [key, p] of Object.entries(PRINTS) as [PrintName, Print][]) {
    const r = PRINT_AT[key]; g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip(); g.translate(r.x, r.y); p.paint(g, r.w, r.h); g.restore();
  }
}

/** A flat sign standing at (x, y, z), its middle, looking along `yaw`. `tip` leans the face back. */
export function sign(m: MeshData, print: PrintName | "whole", x: number, y: number, z: number, yaw: number, w: number, h: number, c: Rgba = C.print, tip = 0): void {
  const f: V = [Math.sin(yaw) * Math.cos(tip), Math.sin(tip), Math.cos(yaw) * Math.cos(tip)], right = [-Math.cos(yaw), Math.sin(yaw)] as const;
  const up: V = [-Math.sin(yaw) * Math.sin(tip), Math.cos(tip), -Math.cos(yaw) * Math.sin(tip)], r = print === "whole" ? { x: 0, y: 0, w: SIZE, h: SIZE } : PRINT_AT[print], in_ = print === "whole" ? 0 : 1.5;
  const ids = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => vert(m, [x + right[0] * a * w / 2 + up[0] * b * h / 2, y + up[1] * b * h / 2, z + right[1] * a * w / 2 + up[2] * b * h / 2], f,
    [(r.x + (a > 0 ? r.w - in_ : in_)) / SIZE, 1 - (r.y + (b > 0 ? in_ : r.h - in_)) / SIZE], c));
  tri(m, ids[0]!, ids[1]!, ids[2]!, f); tri(m, ids[0]!, ids[2]!, ids[3]!, f);
}

export interface LobbyMeshes { solid: MeshData; detail: MeshData; labels: MeshData; walk: MeshData; high: MeshData; board: MeshData; top: MeshData }
const N = 0, E = Math.PI / 2, S = Math.PI, W = -Math.PI / 2;

/** One straight run of the spectator rail: grey panels, steel posts and a tube on top. Bodies and the camera stop at it; above it only bodies do. */
function rail(m: LobbyMeshes, a: readonly [number, number], b: readonly [number, number]): void {
  const R = K.rail, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz), cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2, n = Math.round(l / R.post), white: Rgba = [1, 1, 1, 1];
  addBox(m.walk, cx, -0.1, cz, R.thickness, R.height + 0.1, l, yaw, white);
  addBox(m.high, cx, R.height, cz, R.thickness, K.roof.girderY - R.height, l, yaw, white);
  for (let i = 0; i <= n; i++) {
    const x = a[0] + (dx * i) / n, z = a[1] + (dz * i) / n;
    addCylinder(m.detail, x, 0, z, 0.03, R.height - 0.03, 8, C.steel); addBox(m.detail, x, 0, z, 0.16, 0.012, 0.16, yaw, C.steelDark);
    if (i === n) continue;
    const px = x + dx / n / 2, pz = z + dz / n / 2, w = l / n - 0.1;
    addBox(m.detail, px, 0.1, pz, 0.025, 0.8, w, yaw, C.panel);
    for (const y of [0.09, 0.88]) addBox(m.detail, px, y, pz, 0.04, 0.03, w, yaw, C.steel);
  }
  tube(m.detail, [a[0], R.height - 0.03, a[1]], [b[0], R.height - 0.03, b[1]], 0.038, 10, C.steel);
}

const HELMETS: readonly Rgba[] = [[0.85, 0.1, 0.1, 1], [0.92, 0.92, 0.9, 1], [0.95, 0.72, 0.08, 1], [0.1, 0.3, 0.8, 1], [0.12, 0.12, 0.14, 1], [0.1, 0.55, 0.3, 1]];
function helmet(m: MeshData, x: number, y: number, z: number, yaw: number, c: Rgba): void {
  frustum(m, x, y, z, 0.1, 0.13, 0.08, 10, c); frustum(m, x, y + 0.08, z, 0.13, 0.13, 0.06, 10, c); addDome(m, x, y + 0.14, z, 0.13, 0.12, c, 10, 3);
  addBox(m, x + Math.sin(yaw) * 0.075, y + 0.085, z + Math.cos(yaw) * 0.075, 0.19, 0.075, 0.13, yaw, C.black);
}

function bench(m: LobbyMeshes, seats: FurnitureSeat[], x: number, z: number, yaw: number): void {
  const ax = Math.cos(yaw), az = -Math.sin(yaw), H = 0.45;
  addBox(m.solid, x, H - 0.07, z, 2, 0.07, 0.42, yaw, C.red);
  for (const s of [-0.8, 0.8]) { addBox(m.detail, x + ax * s, 0, z + az * s, 0.06, H - 0.07, 0.36, yaw, C.steelDark); addBox(m.detail, x + ax * s, 0, z + az * s, 0.1, 0.02, 0.42, yaw, C.steelDark); }
  for (const s of [-0.5, 0.5]) seats.push({ x: x + ax * s, y: 0, z: z + az * s, yaw, height: H, kind: "bench" });
}

/** A retired open wheel racer on a plinth, nose to local +z before turning. */
function showCar(m: LobbyMeshes, x: number, z: number, yaw: number): void {
  const s = Math.sin(yaw), c = Math.cos(yaw), P = 0.22, at = (lx: number, ly: number, lz: number): V => [x + lx * c + lz * s, P + ly, z - lx * s + lz * c], d = m.detail;
  const box = (lx: number, ly: number, lz: number, sx: number, sy: number, sz: number, col: Rgba): void => { const p = at(lx, ly, lz); addBox(d, p[0], p[1], p[2], sx, sy, sz, yaw, col); };
  addBox(m.solid, x, 0, z, 2.7, P, 5.4, yaw, C.black); addBox(d, x, P, z, 2.6, 0.012, 5.3, yaw, C.panel); addBox(d, x, 0.08, z, 2.74, 0.05, 5.44, yaw, C.red);
  addBox(m.walk, x, 0, z, 2.2, 1.1, 5, yaw, [1, 1, 1, 1]);
  tube(d, at(0, 0.42, 0.6), at(0, 0.26, 2.35), 0.3, 12, C.red, 0.09); tube(d, at(0, 0.42, 0.6), at(0, 0.44, -1.5), 0.3, 12, C.red, 0.22); // nose, tub, tail
  tube(d, at(0, 0.62, -0.35), at(0, 0.5, -1.7), 0.26, 10, C.white, 0.12); // engine cover
  for (const q of [-1, 1]) { box(q * 0.52, 0.12, -0.45, 0.5, 0.34, 1.5, C.red); box(q * 0.52, 0.2, 0.32, 0.42, 0.2, 0.06, C.black); box(q * 0.52, 0.46, -0.45, 0.4, 0.012, 1.4, C.white); }
  box(0, 0.08, -0.2, 1.3, 0.03, 3, C.black); box(0, 0.62, 0.25, 0.42, 0.06, 0.7, C.black); // floor and cockpit
  const h = at(0, 0.62, 0.1); helmet(d, h[0], h[1], h[2], yaw, C.white);
  box(0, 0.1, 2.35, 1.7, 0.035, 0.36, C.white); box(0, 0.16, 2.2, 1.6, 0.025, 0.2, C.red); box(0, 0.86, -2.05, 1.05, 0.05, 0.36, C.white); box(0, 0.7, -2, 1.05, 0.03, 0.24, C.red);
  for (const q of [-1, 1]) { box(q * 0.86, 0.06, 2.3, 0.03, 0.22, 0.5, C.red); box(q * 0.53, 0.5, -2.05, 0.03, 0.46, 0.5, C.red); }
  for (const [lz, r, w, o] of [[1.55, 0.31, 0.3, 0.78], [-1.55, 0.33, 0.4, 0.8]] as const) for (const q of [-1, 1]) {
    tube(d, at(q * (o - w / 2), r, lz), at(q * (o + w / 2), r, lz), r, 18, C.rubber); tube(d, at(q * (o + w / 2 - 0.05), r, lz), at(q * (o + w / 2 + 0.008), r, lz), r * 0.55, 12, C.gold); tube(d, at(q * 0.2, 0.36, lz), at(q * o, r, lz), 0.02, 6, C.steelDark); tube(d, at(q * 0.2, 0.26, lz + 0.18), at(q * o, r - 0.08, lz), 0.02, 6, C.steelDark);
  }
}

export function addLobby(m: LobbyMeshes): FurnitureSeat[] {
  const { solid, detail, labels, walk } = m, [x0, x1] = K1_LOBBY.x, [z0, z1] = K1_LOBBY.z, wallX = x1 + 1, wallZ = z0 - 1, seats: FurnitureSeat[] = [], dim: Rgba = [0.94, 0.94, 0.94, 1], D = K1_LOBBY.desk;
  // The rail, from the south wall round the corner to the east wall, with a swinging drivers' gate opening at x = 34..36.
  rail(m, [x0, wallZ], [x0, z1]); rail(m, [x0, z1], [34, z1]); rail(m, [36, z1], [wallX, z1]);
  sign(solid, "gate", 32.5, 0.55, z1 - 0.075, S, 1.8, 0.6);
  for (const x of [34, 36]) { addCylinder(detail, x, 0, z1 - 0.02, 0.05, 1.2, 10, C.yellow); addCylinder(detail, x, 1.2, z1 - 0.02, 0.055, 0.04, 10, C.black); }

  // The lower walls: black, a red line, a white one.
  for (const [cx, cz, sx, sz] of [[(x0 + wallX) / 2, wallZ + 0.02, wallX - x0, 0.04], [wallX - 0.02, (wallZ + z1) / 2, 0.04, z1 - wallZ]] as const) {
    addBox(detail, cx, 0, cz, sx, 1.1, sz, 0, [0.12, 0.12, 0.13, 1]); addBox(detail, cx, 1.1, cz, sx + 0.01, 0.12, sz + 0.01, 0, C.red); addBox(detail, cx, 1.25, cz, sx + 0.01, 0.04, sz + 0.01, 0, C.steelDark);
  }

  // The way out: glass double doors in a steel frame, the lot outside.
  const door = K1_LOBBY.door, dw = 2.4, dh = 2.5;
  addBox(solid, door.x, 0, (wallZ + door.z) / 2 - 0.03, dw + 0.36, dh + 0.7, door.z - wallZ - 0.06, 0, C.black);
  for (const s of [-1, 1]) {
    addBox(detail, door.x + s * (dw / 2 + 0.05), 0, door.z, 0.1, dh, 0.12, 0, C.steel);
    addBox(detail, door.x + s * 0.045, 0, door.z, 0.07, dh, 0.08, 0, C.steel); addBox(detail, door.x + s * 0.13, 0.85, door.z + 0.07, 0.035, 0.5, 0.035, 0, C.steelDark); addBox(detail, door.x + s * dw / 4, 0, door.z, dw / 2, 0.22, 0.07, 0, C.steel);
  }
  addBox(detail, door.x, dh, door.z, dw + 0.2, 0.1, 0.12, 0, C.steel); sign(labels, "outside", door.x, dh / 2 + 0.05, door.z - 0.01, N, dw, dh - 0.1, [0.92, 0.92, 0.92, 1]);
  sign(labels, "ride", door.x, dh + 0.4, door.z - 0.02, N, 1.9, 0.475, dim);

  // Check-in: the counter just east of where you stand, three tills, the brand wall and a timing board behind it.
  const cx = D.x + 1.45, top = 1.06;
  addBox(solid, cx, 0, D.z, 0.75, top, 6.4, 0, C.black); addBox(detail, cx - 0.04, top, D.z, 0.95, 0.05, 6.6, 0, C.white); addBox(detail, cx - 0.36, 0.02, D.z, 0.06, 0.08, 6.4, 0, C.steel);
  sign(solid, "counter", cx - 0.385, 0.62, D.z, W, 6.4, 0.8);
  for (const dz of [-2.2, 0, 2.2]) {
    addBox(detail, cx + 0.05, top + 0.05, D.z + dz, 0.2, 0.02, 0.26, 0, C.steelDark); addBox(detail, cx + 0.05, top + 0.07, D.z + dz, 0.04, 0.14, 0.06, 0, C.steelDark);
    addBox(detail, cx + 0.05, top + 0.2, D.z + dz, 0.05, 0.36, 0.56, 0, C.black); sign(labels, "till", cx + 0.08, top + 0.38, D.z + dz, E, 0.52, 0.32, dim); sign(labels, "club", cx + 0.02, top + 0.38, D.z + dz, W, 0.5, 0.13, dim);
    addBox(detail, cx - 0.24, top + 0.05, D.z + dz + 0.6, 0.14, 0.05, 0.2, 0, C.steelDark);
  }
  addBox(detail, cx - 0.1, top + 0.05, D.z - 1.1, 0.3, 0.16, 0.42, 0, C.white); for (let i = 0; i < 4; i++) addBox(detail, cx - 0.1, top + 0.21, D.z - 1.24 + i * 0.09, 0.24, 0.05, 0.05, 0.1 * i, C.black); // hair nets
  addBox(walk, (cx + wallX) / 2, 0, D.z - 3.25, wallX - cx, 1.4, 0.1, 0, [1, 1, 1, 1]); addBox(walk, (cx + wallX) / 2, 0, D.z + 3.25, wallX - cx, 1.4, 0.1, 0, [1, 1, 1, 1]); // staff only
  for (const s of [-3.25, 3.25]) { addBox(detail, (cx + wallX) / 2 + 0.2, 0, D.z + s, wallX - cx - 0.4, 1, 0.05, 0, C.panel); addBox(detail, (cx + wallX) / 2 + 0.2, 1, D.z + s, wallX - cx - 0.4, 0.05, 0.08, 0, C.steel); }
  addBox(detail, wallX - 0.05, 1.53, D.z - 1.6, 0.06, 2.5, 5, 0, C.steelDark); sign(solid, "brand", wallX - 0.085, 2.78, D.z - 1.6, W, 4.9, 2.45);
  addBox(detail, wallX - 0.22, 0, D.z, 0.42, 0.9, 6, 0, C.black); addBox(detail, wallX - 0.22, 0.9, D.z, 0.46, 0.04, 6.1, 0, C.white);
  screenPanel(m, wallX - 0.12, 2.85, D.z + 2.75, W, 3.3, false);
  for (const s of [-1.2, 1.2]) tube(detail, [cx - 0.35, 3.2, D.z + s], [cx - 0.35, K.roof.girderY + 0.4, D.z + s], 0.012, 6, C.steelDark);
  addBox(detail, cx - 0.35, 2.62, D.z, 0.08, 0.64, 3.1, 0, C.black); sign(labels, "checkin", cx - 0.395, 2.94, D.z, W, 3, 0.6, dim); sign(labels, "checkin", cx - 0.305, 2.94, D.z, E, 3, 0.6, dim);

  // Helmets on steel shelves along the east wall, north of the counter.
  const hz = -18.6, hl = 5, hues = seeded("k1 helmets");
  addBox(walk, wallX - 0.25, 0, hz, 0.5, 2, hl, 0, [1, 1, 1, 1]); addBox(detail, wallX - 0.05, 0.1, hz, 0.03, 2, hl, 0, C.steelDark);
  for (const y of [0.18, 0.66, 1.14, 1.62]) { addBox(detail, wallX - 0.24, y, hz, 0.42, 0.03, hl, 0, C.steel); for (let i = 0; i < 12; i++) if (hues() > 0.12) helmet(detail, wallX - 0.26, y + 0.03, hz - hl / 2 + 0.22 + (i * (hl - 0.44)) / 11, W + (hues() - 0.5) * 0.5, HELMETS[Math.floor(hues() * HELMETS.length)]!); }
  for (const s of [-0.5, 0, 0.5]) for (const o of [0.05, 0.43]) addBox(detail, wallX - o, 0, hz + s * hl, 0.04, 2.1, 0.04, 0, C.steelDark);
  sign(solid, "missing", wallX - 0.03, 3.1, hz - 1.4, W, 1.2, 1.57); sign(solid, "league", wallX - 0.03, 3.1, hz + 0.4, W, 1.2, 1.57);

  // The south wall, west to east: podium and its backdrop, the flag chart, arcade, vending, then the door and the house rules.
  sign(solid, "flags", 17.5, 2.3, wallZ + 0.06, N, 3.6, 1.89);
  const px = 24.4, pz = wallZ + 0.62;
  addBox(detail, px, 0.35, wallZ + 0.08, 4.8, 3.9, 0.06, 0, C.black); sign(solid, "backdrop", px, 2.3, wallZ + 0.125, N, 4.7, 3.8);
  for (const [dx, h, print, col] of [[0, 0.62, "one", C.red], [-1.15, 0.42, "two", C.white], [1.15, 0.28, "three", C.white]] as const) {
    addBox(solid, px + dx, 0, pz, 1.12, h, 1, 0, col); addBox(detail, px + dx, h, pz, 1.12, 0.012, 1, 0, C.steelDark); const s = Math.min(0.44, h - 0.04); sign(solid, print, px + dx, h / 2, pz + 0.505, N, s, s);
  }
  ([[28.7, "A"], [29.75, "B"], [30.8, "C"]] as const).forEach(([ax, k], i) => {
    const az = wallZ + 0.5, col = [[0.55, 0.1, 0.45, 1], [0.12, 0.25, 0.65, 1], [0.7, 0.3, 0.08, 1]][i]!;
    addBox(walk, ax, 0, az, 0.82, 1.9, 0.9, 0, [1, 1, 1, 1]); addBox(detail, ax, 0, az, 0.74, 0.9, 0.84, 0, C.black); addBox(detail, ax, 0.9, az - 0.22, 0.74, 1.0, 0.4, 0, C.black);
    for (const s of [-0.39, 0.39]) { addBox(detail, ax + s, 0, az, 0.04, 0.95, 0.88, 0, col); addBox(detail, ax + s, 0.95, az - 0.13, 0.04, 1, 0.62, 0, col); }
    addBox(detail, ax, 0.9, az + 0.22, 0.74, 0.06, 0.42, 0, col); addBox(detail, ax, 1.66, az - 0.02, 0.74, 0.26, 0.4, 0, C.black);
    sign(labels, `screen${k}`, ax, 1.3, az + 0.05, N, 0.68, 0.54, dim, 0.18); sign(labels, `marquee${k}`, ax, 1.79, az + 0.185, N, 0.72, 0.2);
    addCylinder(detail, ax - 0.18, 0.96, az + 0.24, 0.012, 0.09, 6, C.steel); addDome(detail, ax - 0.18, 1.05, az + 0.24, 0.028, 0.028, C.red, 8, 2); for (let b = 0; b < 3; b++) addCylinder(detail, ax + 0.06 + b * 0.09, 0.96, az + 0.24, 0.025, 0.015, 8, HELMETS[b]!);
  });
  addBox(solid, 32.6, 0, wallZ + 0.42, 1, 1.95, 0.8, 0, C.black); sign(labels, "vending", 32.6, 0.99, wallZ + 0.825, N, 0.98, 1.86, dim);
  sign(solid, "rules", 40.1, 2.5, wallZ + 0.06, N, 3.2, 2.1); sign(labels, "exit", door.x + 2.1, 2.65, wallZ + 0.07, N, 0.5, 0.25);

  // Things to stand round: the show car, benches at the rail, two high tables, a tire that won something.
  showCar(m, 24.4, -27.4, 1.25);
  for (const x of [19, 23.5, 28, 38.8]) bench(m, seats, x, z1 - 1.5, N);
  for (const z of [-32, -28.5, -19.5]) bench(m, seats, x0 + 1.5, z, W);
  for (const [tx, tz] of [[31.8, -20.6], [32.4, -29.6]] as const) {
    addCylinder(solid, tx, 1.02, tz, 0.4, 0.04, 16, C.black); addCylinder(solid, tx, 0, tz, 0.045, 1.02, 8, C.steel); addCylinder(detail, tx, 0, tz, 0.28, 0.03, 14, C.steelDark);
    for (const [ox, oz, col] of [[0.12, 0.1, C.red], [-0.15, 0.04, C.white], [0.02, -0.18, C.red]] as const) frustum(detail, tx + ox, 1.06, tz + oz, 0.026, 0.036, 0.11, 8, col);
  }
  const ty = 41.3, tz = -34.6; addBox(solid, ty, 0, tz, 0.9, 0.75, 0.9, 0, C.black); tube(detail, [ty, 1.1, tz - 0.17], [ty, 1.1, tz + 0.17], 0.34, 20, C.rubber); tube(detail, [ty, 1.1, tz - 0.18], [ty, 1.1, tz + 0.18], 0.19, 14, C.gold); sign(solid, "club", ty, 0.4, tz + 0.455, N, 0.8, 0.2);

  // The boards people at the rail look up at, hung out over the bare floor and never over the karts' line of sight.
  screenPanel({ ...m, board: m.top }, 16.6, 4, -11.4, (Math.PI * 3) / 4, 5); // the all time board, straight ahead of the way in
  screenPanel(m, 7.6, 4, -28, E, 5); screenPanel(m, 34.5, 3.95, -9.2, S, 4.8);
  return seats;
}

/** The swinging yellow safety gate between the two posts at x = 34 and x = 36, opening north toward the track. */
export function buildGateDoor(): RoomDoor {
  const z1 = K1_LOBBY.z[1], width = 1.9, height = 1.16, data = emptyMesh();
  addBox(data, -width / 2, 0.04, 0, width, 1.08, 0.05, 0, C.yellow);
  for (const y of [0.02, 1.12]) addBox(data, -width / 2, y, 0, width + 0.04, 0.04, 0.07, 0, C.black);
  addBox(data, -width + 0.14, 0.56, -0.045, 0.18, 0.05, 0.04, 0, C.black);
  addBox(data, -width + 0.14, 0.56, 0.045, 0.18, 0.05, 0.04, 0, C.black);
  return { x: K1_HALL.x + 35, y: K1_HALL.y, z: K1_HALL.z + z1 - 0.02, tx: 1, tz: 0, width, height, name: "drivers gate", leaves: [{ data, side: -1 }] };
}

/** One timing board in a black frame: every one shows the same picture. */
export function screenPanel(m: Pick<LobbyMeshes, "solid" | "detail" | "board">, x: number, y: number, z: number, yaw: number, w: number, hung = true): void {
  const h = (w * K.screens.height) / K.screens.width, s = Math.sin(yaw), c = Math.cos(yaw), hang = K.roof.girderY + 0.4;
  addBox(m.detail, x - s * 0.05, y - h / 2 - 0.06, z - c * 0.05, w + 0.14, h + 0.12, 0.08, yaw, C.black);
  if (hung) sign(m.solid, "club", x - s * 0.095, y, z - c * 0.095, yaw + Math.PI, w - 0.2, (w - 0.2) / 4);
  if (hung) for (const k of [-0.35, 0.35]) tube(m.detail, [x - s * 0.05 + c * w * k, y + h / 2, z - c * 0.05 - s * w * k], [x - s * 0.05 + c * w * k, hang, z - c * 0.05 - s * w * k], 0.02, 6, C.steelDark);
  sign(m.board, "whole", x, y, z, yaw, w, h);
}
