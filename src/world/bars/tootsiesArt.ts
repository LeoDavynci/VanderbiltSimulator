// What is printed inside Tootsies: orchid paint, dark boards, walls of framed things, neon and house rules. Every word is made up.
import { CONFIG } from "../../core/config";
import { beadboard, board, bricks, dice, exitSign, framedPrint, icon, neonSign, packSheet, pictureWall, planks, rugPrint, SANS, scribbles, SCRIPT, text, tin, tube, type Ctx, type Picture } from "./print";

const CAPTIONS = ["LEFT BOOT", "BEST HAT, 1961", "WORST HAT, 1962", "THE BUS (DEAD)", "OWES US $4", "STILL SINGING", "NO REQUESTS", "LOUD, FLAT, LOVED", "RESERVED FOR NOBODY", "HE FOUND THE KEY", "SHE WROTE IT HERE", "IT WAS LIKE THAT", "TUNED ONCE", "FIRST ENCORE", "LAST CALL, 3 AM", "NOT FOR SALE", "SOLD", "THE GOOD CHAIR", "BORROWED", "RETURNED, 1974"];
const SCRAWLS = ["Bobby was here", "so was Darlene", "play it again", "don't", "call your mother", "tip the drummer", "Ruth + Earl", "I wrote a song!", "it was bad", "honky tonk 4ever", "2 beers left", "we met here", "we met here too", "y'all", "bus leaves at 4", "bus left"];
const flower = (g: Ctx, x: number, y: number, r: number, color: string, w: number): void => {
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i / 5) * Math.PI * 2, c = [Math.cos(a), Math.sin(a)] as const, wide = i === 0 || i === 2 || i === 3 ? 0.3 : 0.42; tube(g, [[x, y], [x + c[0] * r * 0.55 - c[1] * r * wide, y + c[1] * r * 0.55 + c[0] * r * wide], [x + c[0] * r, y + c[1] * r], [x + c[0] * r * 0.55 + c[1] * r * wide, y + c[1] * r * 0.55 - c[0] * r * wide]], color, w, true, true); }
  tube(g, [[x - r * 0.12, y + r * 0.02], [x, y + r * 0.26], [x + r * 0.12, y + r * 0.02]], "#ffd34d", w, true, true);
};
const single = (w: number, h: number, seed: number, words: readonly string[]): Picture => ({ w, h, draw: (g) => { g.fillStyle = "#1b1512"; g.fillRect(0, 0, w, h); framedPrint(g, 0, 0, w, h, dice(seed), words); } });

export const TOOTSIES_SHEET = packSheet(CONFIG.barInteriors.sheet, {
  boards: planks(8, [24, 34, 23]), stage: planks(7, [26, 40, 34], 6, 0.35, 9), brick: bricks([12, 34, 33], "#3a2f2c", 26),
  photos: pictureWall("#2c1838", 3, CAPTIONS), photos2: pictureWall("#23142d", 8, CAPTIONS, undefined, [0.22, 0.3, 0.25, 0.23]),
  bead: beadboard("#8a5fae", "#5b3a78", "#f2e6ff", SCRAWLS.slice(0, 15)), scribbles: scribbles("#1d1226", ["#d9b8f5", "#f4ead8", "#ff9ccd", "#9fd0ff"], SCRAWLS), tin: tin("#7b5a9a", "#4e3568"),
  checks: { w: 448, h: 448, draw: (g, w, h) => { const c = w / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? "#e9ddec" : "#3a2347"; g.fillRect(i * c, j * c, c, c); } g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.strokeRect(i * c, -5, 0.1, h + 10); g.strokeRect(-5, i * c, w + 10, 0.1); } } },
  carpet: { w: 448, h: 448, draw: (g, w, h) => { g.fillStyle = "#3b1c4a"; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) icon(g, "orchid", (i + (j % 2) / 2) * 112 + 40, j * 112 + 56, 74, (i + j) % 2 ? "#8f5fb8" : "#b98ad8", "#e6b84a"); } },
  rug: rugPrint("#5a1f3f", "#d8a63c", "#20405a"), exit: exitSign,
  // neon
  tootsies: neonSign(1100, 380, [{ t: "Tootsies", size: 1.5 }, { t: "ORCHID LOUNGE", size: 0.6, color: "#ff7ad0", font: SANS }], "#b46bff", "#ff7ad0"),
  backroom: neonSign(900, 340, [{ t: "The Back Room" , size: 1.2 }, { t: "same band, less elbow", size: 0.55, color: "#ffd34d" }], "#ff6fb8", "#7d5cff"),
  upstairs: neonSign(900, 340, [{ t: "UPSTAIRS", size: 1.1, font: SANS }, { t: "closer to heaven, farther from the restroom", size: 0.5, color: "#8fd0ff" }], "#ffb347", "#b46bff"),
  orchid: { w: 900, h: 900, draw: (g, w, h) => { g.fillStyle = "#120a18"; g.fillRect(0, 0, w, h); flower(g, w / 2, h * 0.42, 330, "#c07bff", 13); flower(g, w / 2, h * 0.42, 190, "#ff7ad0", 9); tube(g, [[w / 2, h * 0.62], [w * 0.47, h * 0.78], [w * 0.52, h * 0.93]], "#5fe08a", 11, false); tube(g, [[w * 0.49, h * 0.82], [w * 0.32, h * 0.76], [w * 0.24, h * 0.86], [w * 0.4, h * 0.9]], "#5fe08a", 9, true, true); } },
  orchidRoom: neonSign(1000, 300, [{ t: "Orchid Room" }], "#ff7ad0", "#b46bff"), live: neonSign(560, 400, [{ t: "LIVE", font: SANS }, { t: "MUSIC", font: SANS }, { t: "all day, sorry neighbors", size: 0.45, color: "#ffd34d" }], "#ff5a48", "#4aa3ff"),
  cold: neonSign(460, 300, [{ t: "COLD", font: SANS }, { t: "BEER", font: SANS }], "#5fc8ff", "#ff5a48"), arrow: neonSign(560, 260, [{ t: "MORE STAIRS", font: SANS }], "#ffd34d", undefined, (g, w, h) => tube(g, [[w * 0.12, h * 0.86], [w * 0.88, h * 0.86], [w * 0.8, h * 0.78], [w * 0.88, h * 0.86], [w * 0.8, h * 0.94]], "#ff7ad0", 7)),
  // paint and paper
  rules: board(620, 900, "#f1e3c4", "#4a235f", [{ t: "HOUSE RULES", size: 1.3 }, { t: "1. TIP THE BAND", size: 0.8 }, { t: "2. TIP THE BAND AGAIN", size: 0.8 }, { t: "3. NO SINGING LOUDER", size: 0.7 }, { t: "THAN THE SINGER", size: 0.7 }, { t: "4. THE WALL IS FULL", size: 0.8 }, { t: "5. SO ARE YOU, EARL", size: 0.8 }], "#3a1b4a"),
  prices: board(760, 900, "#1d1a20", "#a77bd0", [{ t: "TODAY", size: 1.1, color: "#e6b84a" }, { t: "COLD BEER ....... 7", size: 0.8, font: SANS }, { t: "COLDER BEER ..... 8", size: 0.8, font: SANS }, { t: "BEER FOR THE BAND 6", size: 0.8, font: SANS }, { t: "WATER ....... GOOD IDEA", size: 0.8, font: SANS }, { t: "REQUESTS .... 20", size: 0.8, font: SANS }, { t: "THAT ONE SONG ... 100", size: 0.8, font: SANS, color: "#ff9ccd" }], "#f2ecdf"),
  famous: board(1100, 220, "#5a3578", "#e6b84a", [{ t: "WALL OF THE ALMOST FAMOUS" }], "#f7ecff"), alley: board(640, 420, "#e8dcc0", "#7a2620", [{ t: "ALLEY DOOR", size: 1.1 }, { t: "37 STEPS TO THE BIG STAGE", size: 0.7 }, { t: "NOBODY HAS EVER COUNTED BACK", size: 0.6 }], "#4a1b16"),
  orchids: board(420, 180, "#d9c2ee", "#4a235f", [{ t: "ORCHIDS" }], "#4a235f", { kind: "orchid", ink: "#8a5fae", second: "#e6b84a" }), onions: board(420, 180, "#e8d9a8", "#4a3a16", [{ t: "ONIONS" }], "#4a3a16", { kind: "boot", ink: "#6b4a24", second: "#c79a4a" }), anybody: board(420, 180, "#d9c2ee", "#4a235f", [{ t: "ANYBODY" }], "#4a235f"),
  talent: board(520, 200, "#e6b84a", "#3a1b4a", [{ t: "TALENT", size: 1.2 }, { t: "(alleged)", size: 0.7, font: SCRIPT }], "#3a1b4a", { kind: "star", ink: "#b3261c", second: "#fff" }), capacity: board(420, 260, "#f4efe4", "#b3261c", [{ t: "CAPACITY 299", size: 1.1 }, { t: "KNEES NOT INCLUDED", size: 0.7 }], "#b3261c"),
  deck: board(620, 240, "#2f6b4a", "#e6b84a", [{ t: "ROOF DECK", size: 1.2 }, { t: "MIND THE UMBRELLAS", size: 0.7 }], "#f4efe4"), deckShut: board(620, 300, "#8d2c22", "#f4efe4", [{ t: "ROOF DECK", size: 1 }, { t: "CLOSED FOR A SPILL", size: 0.8 }, { t: "WE FOUND THE HAT", size: 0.6 }], "#f8ead0"),
  boots: board(420, 260, "#5a3578", "#e6b84a", [{ t: "WASH YOUR HANDS", size: 1 }, { t: "THE GUITAR IS SHARED", size: 0.75 }], "#f7ecff"),
  guitarPrint: single(520, 700, 31, ["TUNED ONCE"]), hatPrint: single(700, 520, 44, ["BEST HAT, 1961"]), bootPrint: single(520, 640, 57, ["LEFT BOOT"]), busPrint: single(820, 520, 73, ["THE BUS (DEAD)"]), oval: single(420, 520, 91, ["STILL SINGING"]),
  strip: { w: 180, h: 560, draw: (g, w, h) => { g.fillStyle = "#f4f0ea"; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { g.fillStyle = "#2c2433"; g.fillRect(14, 14 + i * 134, w - 28, 122); icon(g, (["hat", "boot", "moon", "orchid"] as const)[i]!, w / 2, 75 + i * 134, 92, ["#c9a06a", "#a5552e", "#e6d08a", "#c07bff"][i]!, "#f4efe4"); } } },
  tube: { w: 512, h: 64, draw: (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); text(g, "PLEASE SING OUTSIDE", w / 2, h / 2, 40, w * 0.9, "#7a2620", SANS); } },
});
