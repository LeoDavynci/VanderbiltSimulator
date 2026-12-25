// The parking floor under Fifth + Broadway: a hundred bays in four rows, columns with their numbers, strip lights, a ramp behind gates and two
// stair lobbies. Layout: shared/garagePlan.ts. Pure, no Babylon imports.
import { BAY_SIZE, BAYS, COLUMN, COLUMNS, EXITS, MOUTH, GARAGE_LOT, GARAGE_DOORS, RAMP, ROWS, SIZE, taken, toWorld, WALLS } from "../../shared/garagePlan";
import { BROADWAY } from "../../shared/broadway/frame";
import { CONFIG } from "../core/config";
import type { BuildingEntrance } from "./buildingEntrances";
import { emptyMesh, tri, vert, type MeshData, type V } from "./buildingGeometry";
import type { InteriorLight } from "./interiorParts";
import type { PlanInteriorBuild } from "./planInterior";
import { mixRgb, Sculpt, shade, type Rgb } from "./sculptKit";
import { addCar } from "./vehicleMeshes";

const G = CONFIG.garage, T = G.tones, YAW = (BROADWAY.grid * Math.PI) / 180;
type Face = "back" | "front" | "left" | "right";
const AHEAD: Readonly<Record<Face, readonly [number, number]>> = { back: [0, 1], front: [0, -1], left: [-1, 0], right: [1, 0] };
const pick = (i: number, j: number): number => { const v = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return v - Math.floor(v); };

// ---------------------------------------------------------------- the printed sheet: every sign of the floor on one picture
type Art = { size: readonly [number, number]; bg: string; ink: string; lines: readonly string[]; edge?: string; arrow?: 1 | -1; font?: string };
const SIGNS: Readonly<Record<string, Art>> = {
  clearance: { size: [900, 110], bg: "#f2c21b", ink: "#17181a", lines: ["CLEARANCE 8'2\"   (yes, the roof rack counts)"] },
  toBroadway: { size: [620, 170], bg: "#0f5f4c", ink: "#ffffff", lines: ["STAIRS TO BROADWAY", "boots, bars, regrets"], arrow: 1 }, toLane: { size: [620, 170], bg: "#7b2d6b", ink: "#ffffff", lines: ["STAIRS TO THE BRICK LANE", "food hall, more stairs"], arrow: 1 },
  exit: { size: [300, 120], bg: "#a5161a", ink: "#ffffff", lines: ["EXIT"] }, level: { size: [500, 500], bg: "#e9e6de", ink: "#c9471f", lines: ["P1", "you are here, probably"] },
  remember: { size: [640, 420], bg: "#1c4c8c", ink: "#ffffff", lines: ["REMEMBER", "WHERE YOU PARKED", "take a photo of this sign", "you will lose the photo"] },
  pay: { size: [260, 420], bg: "#1f2a33", ink: "#ffd35a", lines: ["PAY", "HERE", "$42", "coins are adorable"] }, full: { size: [620, 150], bg: "#141414", ink: "#ff5a3c", lines: ["P2   FULL   P3   FULLER"] },
  slow: { size: [320, 320], bg: "#f2c21b", ink: "#17181a", lines: ["5", "MPH", "even you"] }, ramp: { size: [620, 150], bg: "#a5161a", ink: "#ffffff", lines: ["RAMP CLOSED TO FEET"] },
  van: { size: [360, 240], bg: "#f4f0e4", ink: "#2a1a12", lines: ["BAND LOAD-IN", "please do not", "sit on the amp"] }, tow: { size: [420, 240], bg: "#ffffff", ink: "#a5161a", lines: ["TOW ZONE", "we have a truck", "and a grudge"] }, toStreet: { size: [900, 150], bg: "#0f5f4c", ink: "#ffffff", lines: ["WAY OUT TO BROADWAY"] }, street: { size: [940, 470], bg: "#a9cbe0", ink: "#a9cbe0", lines: [] }, wheel: { size: [200, 200], bg: "#1c4c8c", ink: "#ffffff", lines: ["♿"] },
};
const SHEET = 2048, TAG = 96;
const PLACE: Record<string, readonly [number, number, number, number]> = {};
{ let x = 0, y = 0, tall = 0; for (const [k, a] of Object.entries(SIGNS)) { if (x + a.size[0] > SHEET) { x = 0; y += tall + 8; tall = 0; } PLACE[k] = [x, y, ...a.size]; x += a.size[0] + 8; tall = Math.max(tall, a.size[1]); }
  y += tall + 8; x = 0; for (const c of COLUMNS) { if (x + TAG * 2 > SHEET) { x = 0; y += TAG + 8; } PLACE[c.tag] = [x, y, TAG * 2, TAG]; x += TAG * 2 + 8; } }
const rowTone = (row: string): string => ({ A: "#c9471f", C: "#1c6fb5", D: "#2f7d3c" })[row] ?? "#444";

export function paintGarage(g: CanvasRenderingContext2D): void {
  g.textAlign = "center"; g.textBaseline = "middle";
  const words = (text: string, x: number, y: number, px: number, room: number): void => { g.font = `900 ${px}px Barlow, "Arial Black", sans-serif`; const w = g.measureText(text).width; g.save(); g.translate(x, y); g.scale(Math.min(1, room / Math.max(1, w)), 1); g.fillText(text, 0, 0); g.restore(); };
  for (const [k, a] of Object.entries(SIGNS)) {
    const [x, y, w, h] = PLACE[k]!, small = a.lines.map((l, i) => (i > 0 && /[a-z]/.test(l) ? 0.5 : 1)), sum = small.reduce((p, q) => p + q, 0), left = a.arrow ? h * 0.8 : 0;
    g.fillStyle = a.bg; g.fillRect(x, y, w, h); g.strokeStyle = a.ink; g.lineWidth = Math.max(3, h * 0.02); g.strokeRect(x + h * 0.04, y + h * 0.04, w - h * 0.08, h * 0.92); g.fillStyle = a.ink;
    let at = y + h * 0.1; a.lines.forEach((l, i) => { const lh = (h * 0.8 * small[i]!) / sum; words(l, x + left + (w - left) / 2, at + lh * 0.54, lh * 0.82, (w - left) * 0.88); at += lh; });
    if (a.arrow) { g.beginPath(); const c = x + h * 0.5, m = y + h / 2, r = h * 0.28; g.moveTo(c, m - r); g.lineTo(c + r, m); g.lineTo(c + r * 0.4, m); g.lineTo(c + r * 0.4, m + r); g.lineTo(c - r * 0.4, m + r); g.lineTo(c - r * 0.4, m); g.lineTo(c - r, m); g.fill(); }
  }
  street(g, PLACE["street"]!);
  for (const c of COLUMNS) { const [x, y, w, h] = PLACE[c.tag]!; g.fillStyle = rowTone(c.tag[0]!); g.fillRect(x, y, w, h); g.fillStyle = "#fff"; words(c.tag, x + w / 2, y + h * 0.54, h * 0.86, w * 0.9); }
}

/** What you see at the end of the drive: the far side of Broadway, a little overexposed. */
function street(g: CanvasRenderingContext2D, [x, y, w, h]: readonly [number, number, number, number]): void {
  const rect = (a: number, b: number, c: number, d: number, tone: string): void => { g.fillStyle = tone; g.fillRect(x + a * w, y + b * h, c * w, d * h); };
  for (const [i, tone] of ["#cfe4ef", "#dcebf2", "#e9f2f4"].entries()) rect(0, i * 0.1, 1, 0.12, tone);
  for (const [a, top, c, tone, trim] of [[0, 0.1, 0.24, "#b8664e", "#e9d8b8"], [0.24, 0.2, 0.2, "#d9c49c", "#8c3b2c"], [0.44, 0.06, 0.26, "#a9523f", "#efe2c6"], [0.7, 0.24, 0.14, "#8f9aa3", "#f3efe4"], [0.84, 0.14, 0.16, "#c07a58", "#f0e2c4"]] as const) {
    rect(a, top, c, 0.66 - top, tone); rect(a, top, c, 0.025, trim); rect(a, 0.47, c, 0.03, trim); rect(a + 0.02, 0.52, c - 0.04, 0.14, "#4b5560");
    for (let k = 0; k < 3; k++) rect(a + c * (0.14 + k * 0.28), top + 0.09, c * 0.16, 0.15, "#5d6b78");
  }
  rect(0, 0.66, 1, 0.07, "#d6d0c2"); rect(0, 0.73, 1, 0.19, "#6b7076"); for (let k = 0; k < 7; k++) rect(0.03 + k * 0.15, 0.82, 0.08, 0.012, "#f1d65a"); rect(0, 0.92, 1, 0.08, "#cfc9ba");
}

export function buildGarageInterior(): PlanInteriorBuild {
  const solid = emptyMesh(), detail = emptyMesh(), glass = emptyMesh(), glow = emptyMesh(), walk = emptyMesh(), print = emptyMesh(), [ox, oz] = toWorld(0, 0);
  const on = (m: MeshData): Sculpt => new Sculpt(m, [ox, 0, oz], YAW), S = on(solid), D = on(detail), L = on(glow), W = on(walk);
  /** A block between plan coordinates. */
  const block = (s: Sculpt, x0: number, x1: number, b0: number, b1: number, y0: number, y1: number, c: Rgb): void => s.box(-(b0 + b1) / 2, y0, (x0 + x1) / 2, b1 - b0, y1 - y0, x1 - x0, c);
  const flat = (s: Sculpt, pts: readonly (readonly [number, number])[], y: number, c: Rgb): void => s.face(pts.map(([x, b]): V => [-b, y, x]), [-pts[0]![1], y - 9, pts[0]![0]], c);
  /** A sign: foot at y, looking along `face`. */
  const card = (art: string, x: number, b: number, y: number, face: Face, h: number): void => {
    const [px, py, pw, ph] = PLACE[art]!, w = (h * pw) / ph, [nx, nb] = AHEAD[face], right: readonly [number, number] = [-nb, nx], [x0, z0] = toWorld(0, 0), [x1, z1] = toWorld(nx, nb), n: V = [x1 - x0, 0, z1 - z0];
    const at = (r: number, up: number): V => { const [wx, wz] = toWorld(x + right[0] * r, b + right[1] * r); return [wx, y + up, wz]; }, u = [px / SHEET, (px + pw) / SHEET] as const, v = [1 - (py + ph) / SHEET, 1 - py / SHEET] as const;
    const ids = ([[-w / 2, 0, 0, 0], [w / 2, 0, 1, 0], [w / 2, h, 1, 1], [-w / 2, h, 0, 1]] as const).map(([r, up, i, j]) => vert(print, at(r, up), n, [u[i], v[j]], [1, 1, 1, 1]));
    tri(print, ids[0]!, ids[1]!, ids[2]!, n); tri(print, ids[0]!, ids[2]!, ids[3]!, n);
  };

  // Floor in poured fields with a little difference between them, ceiling, walls with a painted band
  for (let i = 0; i < 7; i++) for (let j = 0; j < 12; j++) { const x = i * 6, b = (j * SIZE.b) / 12, k = 0.94 + 0.12 * pick(i, j); block(S, x, x + 6, b, b + SIZE.b / 12, -0.2, 0, shade(T.floor, k)); }
  block(S, 0, SIZE.x, 0, SIZE.b, SIZE.ceiling, SIZE.ceiling + 0.3, T.ceiling);
  // The drive in from Broadway
  block(S, MOUTH.x[0], MOUTH.x[1], MOUTH.b[0], 0, -0.2, 0, shade(T.floor, 0.96)); block(S, MOUTH.x[0], MOUTH.x[1], MOUTH.b[0], 0, SIZE.ceiling, SIZE.ceiling + 0.3, T.ceiling);
  card("street", 8.7, -5.97, 0, "back", SIZE.ceiling); card("toStreet", 8.7, 0.27, SIZE.beam + 0.02, "back", 0.52); block(D, MOUTH.x[0], MOUTH.x[1], 0, 0.24, SIZE.beam, SIZE.ceiling, T.stripe);
  for (const x of [MOUTH.x[0] + 0.12, MOUTH.x[1] - 0.12]) for (let k = 0; k < 5; k++) block(D, x - 0.12, x + 0.12, 0, 0.24, k * 0.5, k * 0.5 + 0.5, k % 2 ? T.stripe : T.dark);
  for (const x of [7.4, 10]) block(L, x - 0.06, x + 0.06, -5.4, -0.6, SIZE.ceiling - 0.05, SIZE.ceiling, T.tube);
  for (const { x, b } of WALLS) { block(S, x[0], x[1], b[0], b[1], 0, SIZE.ceiling, T.wall); block(D, x[0] - 0.012, x[1] + 0.012, b[0] - 0.012, b[1] + 0.012, 0, 0.9, T.band); block(D, x[0] - 0.014, x[1] + 0.014, b[0] - 0.014, b[1] + 0.014, 0.9, 1.02, T.stripe); }
  for (let b = 9; b < SIZE.b; b += 8.25) block(S, 0, SIZE.x, b - 0.25, b + 0.25, SIZE.beam, SIZE.ceiling, shade(T.ceiling, 0.92)); // beams at the posted clearance
  // Pipes: the red sprinkler main with its branches, gray conduit, a duct that somebody has dented
  for (const [x, r, c] of [[9.8, 0.07, T.red], [13, 0.045, T.steel], [24, 0.07, T.red], [27.4, 0.04, T.steel]] as const) D.limb([[-0.4, SIZE.beam - 0.12, x, r], [-(SIZE.b - 0.4), SIZE.beam - 0.12, x, r]], 8, c);
  for (let b = 5; b < SIZE.b; b += 5.5) for (const x of [9.8, 24]) { D.limb([[-b, SIZE.beam - 0.12, x - 4, 0.03], [-b, SIZE.beam - 0.12, x + 4, 0.03]], 6, T.red); D.lathe(-b, SIZE.beam - 0.24, x + 3, [[0.05, 0], [0.012, 0.03], [0.012, 0.1]], 6, T.steel); }
  D.limb([[-3, 2.82, 31.5, 0.26], [-60, 2.82, 31.5, 0.26]], 10, T.duct); for (let b = 4; b < 60; b += 3) D.limb([[-b, 2.82, 31.5, 0.275], [-b - 0.08, 2.82, 31.5, 0.275]], 10, shade(T.duct, 0.8));

  // Columns with a painted foot and their number on all four sides
  for (const c of COLUMNS) {
    const h = COLUMN / 2, hue = c.tag[0] === "A" ? T.orange : c.tag[0] === "C" ? T.blue : T.green;
    block(S, c.x - h, c.x + h, c.b - h, c.b + h, 0, SIZE.ceiling, T.column); block(D, c.x - h - 0.012, c.x + h + 0.012, c.b - h - 0.012, c.b + h + 0.012, 0, 1.15, hue); block(D, c.x - h - 0.016, c.x + h + 0.016, c.b - h - 0.016, c.b + h + 0.016, 1.15, 1.24, T.white);
    for (const f of ["back", "front", "left", "right"] as const) card(c.tag, c.x + AHEAD[f][0] * (h + 0.02), c.b + AHEAD[f][1] * (h + 0.02), 1.5, f, 0.27);
  }

  // Bays: lines, wheel stops, oil, blue ones for wheelchairs. Then the cars.
  const lay = (x0: number, x1: number, b0: number, b1: number, c: Rgb): void => flat(D, [[x0, b0], [x1, b0], [x1, b1], [x0, b1]], 0.012, c);
  for (const r of ROWS) for (let b = r.from; b <= r.to + 0.01; b += BAY_SIZE[1]) lay(r.x[0], r.x[1], b - 0.05, b + 0.05, T.line);
  lay(17.05, 17.15, ROWS[1]!.from, ROWS[1]!.to, T.line);
  BAYS.forEach((q, i) => {
    const head = q.x + q.nose * (BAY_SIZE[0] / 2 - 0.55); block(D, head - 0.09, head + 0.09, q.b - 0.85, q.b + 0.85, 0, 0.13, shade(T.column, 0.9));
    if (q.accessible) { lay(q.x - 2.5, q.x + 2.5, q.b - 1.2, q.b + 1.2, T.blue); lay(q.x - 0.5, q.x + 0.5, q.b - 0.5, q.b + 0.5, T.white); }
    if (pick(i, 3) > 0.62) flat(D, Array.from({ length: 9 }, (_, k): [number, number] => { const a = (k / 9) * Math.PI * 2, s = 0.25 + 0.3 * pick(i, k); return [q.x + Math.cos(a) * s, q.b + Math.sin(a) * s]; }), 0.009, shade(T.floor, 0.72));
    if (!taken(q)) return;
    const kind = (["sedan", "suv", "pickup", "sedan", "suv", "sedan", "van"] as const)[Math.floor(pick(i, 7) * 7)]!, paint = CONFIG.traffic.colors[Math.floor(pick(i, 9) * CONFIG.traffic.colors.length)]!, [x, z] = toWorld(q.x + 0.1 * (pick(i, 1) - 0.5), q.b + 0.24 * (pick(i, 2) - 0.5)), backed = pick(i, 5) > 0.84;
    addCar(detail, kind, paint, x, 0.02, z, YAW + ((q.nose > 0) === backed ? Math.PI : 0) + 0.03 * (pick(i, 4) - 0.5));
    block(W, q.x - 2.25, q.x + 2.25, q.b - 0.92, q.b + 0.92, 0, 1.45, T.white);
  });
  // Arrows down one aisle and up the other, and the crossings by the stairs
  const arrow = (x: number, b: number, way: 1 | -1): void => { lay(x - 0.13, x + 0.13, Math.min(b, b + way * 1.7), Math.max(b, b + way * 1.7), T.line); flat(D, [[x - 0.5, b + way * 1.6], [x + 0.5, b + way * 1.6], [x, b + way * 2.6]], 0.012, T.line); };
  for (let b = 12; b < 74; b += 10) { arrow(7.2, b, 1); arrow(10.2, b + 4, -1); arrow(24, b, 1); arrow(27, b + 4, -1); }
  for (const [x0, b0, n] of [[23.2, 3.6, 5]] as const) for (let i = 0; i < n; i++) lay(x0 + i * 1.0, x0 + 0.5 + i * 1.0, b0, b0 + 2.6, T.line);
  for (let i = 0; i < 6; i++) lay(34.7, 37.2, 18.4 + i * 0.9, 18.85 + i * 0.9, T.line);

  // Strip lights over the aisles and the walkway: a tray and a tube that never quite stops humming
  for (const x of [8.7, 25.5, 14.5, 20, 38]) for (let b = 4.6; b < SIZE.b; b += x === 14.5 || x === 20 ? 16.5 : 5.5) { if (x === 38 && b > 28) break; block(D, x - 0.16, x + 0.16, b - 0.75, b + 0.75, SIZE.beam + 0.03, SIZE.beam + 0.1, T.white); block(L, x - 0.09, x + 0.09, b - 0.7, b + 0.7, SIZE.beam - 0.03, SIZE.beam + 0.03, T.tube); }

  // The ramp up to Broadway, seen through its gates: a sloping slab, daylight at the top, striped arms and a booth
  const { x: rx, b: rb } = RAMP;
  S.prism([[-rb[0], -0.2, rx[0]], [-rb[0], -0.2, rx[1]], [-rb[1], -0.2, rx[1]], [-rb[1], -0.2, rx[0]]], [[-rb[0], 0.02, rx[0]], [-rb[0], 0.02, rx[1]], [-rb[1], 2.4, rx[1]], [-rb[1], 2.4, rx[0]]], shade(T.floor, 0.9));
  for (let i = 0; i < 24; i++) { const t = (i + 0.5) / 24, b = rb[0] + (rb[1] - rb[0]) * t; D.box(-b, 0.04 + 2.38 * t, (rx[0] + rx[1]) / 2, 0.12, 0.02, rx[1] - rx[0] - 0.6, shade(T.floor, 0.74)); }
  block(L, rx[0], rx[1], rb[1] - 0.2, rb[1], 2.2, SIZE.ceiling, T.daylight);
  for (const x of [rx[0] + 0.25, rx[1] - 0.25]) { block(D, x - 0.2, x + 0.2, rb[0] - 0.9, rb[0] - 0.5, 0, 1.1, T.orange); block(D, x - 0.2, x + 0.2, rb[0] - 0.9, rb[0] - 0.5, 1.1, 1.16, T.steel); }
  for (let i = 0; i < 9; i++) block(D, rx[0] + 0.5 + i * 0.56, rx[0] + 1.06 + i * 0.56, rb[0] - 0.75, rb[0] - 0.66, 0.98, 1.08, i % 2 ? T.white : T.red);
  block(W, rx[0], rx[1], rb[0] - 0.8, rb[0] - 0.6, 0, 2.4, T.white);

  // Stair lobbies, pay stations, bollards, the band's gear, a cart from a store that is nowhere near
  const door = (x: number, b: number, face: "back" | "left", w: number, h: number): void => {
    const out = AHEAD[face], along = face === "back";
    const slab = (s: Sculpt, a0: number, a1: number, y0: number, y1: number, d0: number, d1: number, c: Rgb): void => (along ? block(s, x + a0, x + a1, Math.min(b + out[1] * d0, b + out[1] * d1), Math.max(b + out[1] * d0, b + out[1] * d1), y0, y1, c) : block(s, Math.min(x + out[0] * d0, x + out[0] * d1), Math.max(x + out[0] * d0, x + out[0] * d1), b + a0, b + a1, y0, y1, c));
    slab(D, -w / 2 - 0.1, w / 2 + 0.1, 0, h + 0.1, -0.05, 0.05, T.steel); slab(D, -w / 2, -0.02, 0.05, h, 0.05, 0.075, T.glass); slab(D, 0.02, w / 2, 0.05, h, 0.05, 0.075, T.glass); for (const e of [-0.12, 0.12]) slab(D, e - 0.02, e + 0.02, 0.9, 1.35, 0.075, 0.13, T.white);
  };
  for (const e of EXITS) if (!e.walkIn) door(e.x, e.b - (e.face === "back" ? 0.05 : 0), e.face, e.width, e.height);
  card("toBroadway", 25.5, 2.93, 2.42, "back", 0.55); card("exit", 22.6, 2.93, 2.45, "back", 0.42); card("toLane", 38.42, 20.6, 2.42, "left", 0.52); card("exit", 38.42, 24, 2.45, "left", 0.36);
  for (const [x, b, face] of [[23.2, 3.1, "back"], [28.2, 3.1, "back"]] as const) { block(D, x - 0.36, x + 0.36, b - 0.18, b + 0.24, 0, 1.75, T.dark); card("pay", x, b + 0.26, 0.55, face, 1.12); block(W, x - 0.4, x + 0.4, b - 0.2, b + 0.3, 0, 1.8, T.white); }
  for (const [x, b] of [[22.6, 6.2], [28.4, 6.2], [34.6, 18], [34.6, 23.4]] as const) { D.lathe(-b, 0, x, [[0.11, 0], [0.11, 1.0], [0.05, 1.06], [0, 1.06]], 10, T.yellow); block(W, x - 0.14, x + 0.14, b - 0.14, b + 0.14, 0, 1, T.white); }
  for (const x of [8.7, 25.5]) { block(D, x - 3, x + 3, 6.55, 6.66, 2.16, 2.5, T.yellow); card("clearance", x, 6.67, 2.18, "back", 0.3); card("clearance", x, 6.54, 2.18, "front", 0.3); for (const e of [-2.8, 2.8]) D.limb([[-6.6, 2.5, x + e, 0.012], [-6.6, 3.1, x + e, 0.012]], 4, T.steel); }
  card("level", 14.5, 0.03, 0.75, "back", 1.8); card("remember", 3.4, 0.03, 0.8, "back", 1.55); card("tow", 0.03, 3.6, 1.15, "right", 0.95); card("slow", 0.03, 79, 1.1, "right", 1.05); card("remember", 30, 81.97, 0.8, "front", 1.6); card("full", 14.5, 81.97, 1.4, "front", 0.7); card("level", 41.97, 8, 0.75, "left", 1.8); card("ramp", (rx[0] + rx[1]) / 2, rb[0] - 0.02, 2.55, "front", 0.45); block(D, rx[0], rx[1], rb[0], rb[0] + 0.1, 2.5, SIZE.ceiling, T.dark);
  // Band load-in by the lane stairs
  for (const [x, b, w, h, d, c] of [[40.6, 11.2, 0.75, 1.1, 0.5, T.dark], [40.6, 12.1, 0.75, 0.75, 0.5, T.dark], [40.7, 12.1, 0.55, 0.5, 0.45, T.red], [39.8, 10.9, 0.5, 1.45, 0.4, T.dark], [40.8, 13.4, 1.0, 0.6, 1.1, shade(T.dark, 1.6)]] as const) { const y = c === T.red ? 0.75 : 0; block(D, x - w / 2, x + w / 2, b - d / 2, b + d / 2, y, y + h, c); block(D, x - w / 2 + 0.05, x + w / 2 - 0.05, b - d / 2 - 0.015, b - d / 2, y + 0.08, y + h * 0.75, shade(T.steel, 0.55)); block(W, x - w / 2, x + w / 2, b - d / 2, b + d / 2, 0, 1.2, T.white); }
  D.lathe(-14.6, 0.32, 40.4, [[0, 0], [0.3, 0], [0.31, 0.03], [0.31, 0.38], [0.3, 0.41], [0, 0.41]], 18, T.orange); card("van", 41.97, 12.2, 1.45, "left", 0.8);
  // A shopping cart, and cones round a spill of unknown origin
  { const c = D.part([-77.5, 0, 36], 0.7); for (const y of [0.35, 0.62, 0.9]) c.limb([[-0.3, y, -0.45, 0.012], [0.3, y, -0.45, 0.012], [0.34, y, 0.45, 0.012], [-0.34, y, 0.45, 0.012], [-0.3, y, -0.45, 0.012]], 4, T.steel); for (const [a, b] of [[-0.3, -0.45], [0.3, -0.45], [0.34, 0.45], [-0.34, 0.45]] as const) { c.limb([[a, 0.1, b, 0.014], [a, 0.92, b, 0.014]], 4, T.steel); c.lathe(a, 0, b, [[0.05, 0], [0.05, 0.1], [0, 0.1]], 8, T.dark); } c.limb([[-0.33, 1.0, 0.5, 0.02], [0.33, 1.0, 0.5, 0.02]], 6, T.red); block(W, 35.5, 36.5, 77, 78, 0, 1, T.white); }
  flat(D, Array.from({ length: 14 }, (_, k): [number, number] => { const a = (k / 14) * Math.PI * 2, s = 0.7 + 0.35 * pick(k, 11); return [31 + Math.cos(a) * s, 78.6 + Math.sin(a) * s * 0.7]; }), 0.014, mixRgb(T.green, T.floor, 0.35));
  for (const [x, b] of [[29.9, 78], [32.2, 78.2], [31, 79.6]] as const) { D.box(-b, 0, x, 0.36, 0.03, 0.36, T.orange); D.lathe(-b, 0.03, x, [[0.13, 0], [0.085, 0.22], [0.075, 0.27], [0.03, 0.52], [0, 0.53]], 10, T.orange); D.lathe(-b, 0.25, x, [[0.088, 0], [0.068, 0.11]], 10, T.white); }

  const lights: InteriorLight[] = G.lights.map(([x, b, intensity]) => { const [wx, wz] = toWorld(x, b); return { x: wx, y: 2.3, z: wz, range: G.lightRange, intensity }; });
  const exits = EXITS.map((e): BuildingEntrance => { const [x, z] = toWorld(e.x, e.b), [x2, z2] = toWorld(e.x + AHEAD[e.face][0], e.b + AHEAD[e.face][1]); return { building: GARAGE_LOT, name: GARAGE_DOORS[e.id], x, y: G.elevation, z, nx: x2 - x, nz: z2 - z, width: e.width, height: e.height, ...(e.walkIn ? { walkIn: true as const } : {}) }; });
  const inside = (d: Pick<BuildingEntrance, "name">): BuildingEntrance => exits.find((e) => e.name === d.name) ?? exits[0]!;
  return {
    solid, detail, glass, glow, walk, lights, exits, decals: { mesh: print, size: SHEET, paint: paintGarage },
    outsideFor: (exit, doors) => doors.find((d) => d.name === exit.name),
    spawn: (outside) => { const e = inside(outside), step = EXITS.find((q) => GARAGE_DOORS[q.id] === e.name)?.step ?? G.spawnStep; return { x: e.x + e.nx * step, y: e.y, z: e.z + e.nz * step, yaw: Math.atan2(e.nx, e.nz) }; },
  };
}
