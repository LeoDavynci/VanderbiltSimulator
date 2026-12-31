// The inside of the Lucky Bastard Saloon: a club that got carried away. A tunnel of light, a sunken floor under moving rings, a DJ in a giant
// boot, three bars, a bull, and a lounge for ponies. What moves is in src/systems/luckyShow.ts; this is everything that stands still.
// Layout: shared/luckyClubPlan.ts. Pure, no Babylon imports.
import { ANNEX, BARS, BULL, DEPTH, DOOR_NAME, EXITS, HALL, HALL_BACK, PIT, PLATES, RAILS, ROOF, SALOON, SALOON_WIDTH, SCREEN, STAGE, STAIRS, toWorld, TUNNEL, UNDER, UP, VIP_TOP, WALLS, WIDTH, type Bar, type Span } from "../../shared/luckyClubPlan";
import type { BuildingEntrance } from "./buildingEntrances";
import { emptyMesh, type MeshData, type V } from "./buildingGeometry";
import { bottle, channels, margarita, stool } from "./casaRosa/bar";
import { bead } from "./casaRosa/kit";
import type { PlanInteriorBuild } from "./planInterior";
import { shade, type Rgb, type Sculpt } from "./sculptKit";
import { C, luckyKit, YAW, pick, picture, range, T, WHITE, type Blocker, type Kit } from "./luckyClub/kit";
import { LUCKY_SHEET, paintRibbon } from "./luckyClub/print";

const TAU = Math.PI * 2;
const spread = (a: number, b: number, n: number): number[] => range(n).map((i) => a + ((i + 0.5) * (b - a)) / n);

function shell(kit: Kit): void {
  const { solid, detail, glow } = kit;
  for (const p of PLATES) { kit.slab(solid, p.x, p.b, [p.top - p.t, p.top], p.top ? T.woodDark : T.floor); }
  // The hall floor round the pit: spokes from the rim to the walls, with a wedge at each corner.
  { const at = (a: number, r: number): [number, number] => [PIT.x + Math.cos(a) * r, PIT.b + Math.sin(a) * r], edge = (a: number): number => Math.min(...[Math.cos(a) > 0 ? (HALL.x[1] - PIT.x) / Math.cos(a) : Math.cos(a) < 0 ? (HALL.x[0] - PIT.x) / Math.cos(a) : Infinity, Math.sin(a) > 0 ? (HALL.b[1] - PIT.b) / Math.sin(a) : Math.sin(a) < 0 ? (HALL.b[0] - PIT.b) / Math.sin(a) : Infinity]);
    const corners = [[1, 1], [0, 1], [0, 0], [1, 0]].map(([i, j]) => (Math.atan2(HALL.b[j!]! - PIT.b, HALL.x[i!]! - PIT.x) + TAU) % TAU), angles = [...range(72).map((i) => (i / 72) * TAU), ...corners].sort((p, q) => p - q), s = kit.at(0, 0, "back", 0, solid), P = ([x, b]: [number, number], y: number): V => s.local([toWorld(x, b)[0], y, toWorld(x, b)[1]]);
    angles.forEach((a, i) => { const c = angles[(i + 1) % angles.length]!, k = Math.floor((a / TAU) * 24) % 2; if (((c - a + TAU) % TAU) < 1e-6) return; s.face([P(at(a, PIT.rim), 0), P(at(a, edge(a)), 0), P(at(c, edge(c)), 0), P(at(c, PIT.rim), 0)], P(at(a, PIT.rim), -5), k ? T.floor : T.floorLight); });
    // Steps down, each with a line of light in its nose, and the ramp you really walk on
    const d = kit.at(PIT.x, PIT.b, "back"), lit = kit.lit(d), w = kit.into(kit.walk, d), run = (PIT.rim - PIT.r) / PIT.steps, rise = PIT.depth / PIT.steps, ring = (r: number, y: number, n = 72): V[] => range(n).map((i) => [Math.cos((i / n) * TAU) * r, y, Math.sin((i / n) * TAU) * r]);
    for (const k of range(PIT.steps)) { const r = PIT.rim - k * run, y = -k * rise, a = ring(r, y), low = ring(r, y - rise), inner = ring(r - run, y - rise), nose = ring(r - 0.005, y - 0.05), foot = ring(r - 0.005, y - 0.085); for (const i of range(72)) { const j = (i + 1) % 72; d.face([a[i]!, a[j]!, low[j]!, low[i]!], [a[i]![0] * 2, y, a[i]![2] * 2], T.black); if (k < PIT.steps - 1) d.face([low[i]!, low[j]!, inner[j]!, inner[i]!], [0, y - 9, 0], T.floorLight); lit.face([nose[i]!, nose[j]!, foot[j]!, foot[i]!], [a[i]![0] * 2, y, a[i]![2] * 2], k % 2 ? T.cyan : T.hot); } }
    const top = ring(PIT.rim + 0.02, 0.005, 48), bottom = ring(PIT.r - 0.12, -PIT.depth, 48); for (const i of range(48)) w.face([top[i]!, top[(i + 1) % 48]!, bottom[(i + 1) % 48]!, bottom[i]!], [0, -9, 0], WHITE); w.face(bottom, [0, -9, 0], WHITE); s.face(ring(PIT.r + 0.32, 0, 48).map(([x, , z]) => s.local(d.point([x, -PIT.depth, z]))), [0, -99, 0], T.black);
  }
  // Ceilings: lobby and bar room under the upper floor are its own underside; the hall's roof, the lounge's, and a skin of slats over the lobby
  kit.slab(solid, [0, WIDTH], [0, HALL_BACK], [ROOF, ROOF + 0.3], T.ceiling); kit.slab(solid, [0, SALOON_WIDTH], [HALL_BACK, DEPTH], [VIP_TOP, VIP_TOP + 0.3], T.ceiling);
  for (const x of spread(0.4, WIDTH - 0.4, 40)) kit.slab(detail, [x - 0.05, x + 0.05], [0.35, 3.95], [UNDER - 0.24, UNDER - 0.02], x % 1 > 0.5 ? T.wallLight : T.wall);
  for (const x of [2.2, 5.4, 10.4, 13.2, 15.4, 18]) kit.slab(glow, [x - 0.04, x + 0.04], [0.5, 3.8], [UNDER - 0.2, UNDER - 0.16], x % 2 > 1 ? T.amber : T.hot);
  // Walls round their openings, black skirting, gold trim round the ways through
  for (const w of WALLS) {
    const put = (a: number, b: number, y0: number, y1: number, tone: Rgb, mesh: MeshData = solid, fat = 0): void => { if (b - a < 1e-3 || y1 - y0 < 1e-3) return; const t: Span = [w.at - w.t / 2 - fat, w.at + w.t / 2 + fat]; if (w.dir === "x") kit.slab(mesh, [a, b], t, [y0, y1], tone); else kit.slab(mesh, t, [a, b], [y0, y1], tone); };
    const solidPart = (a: number, b: number, y0: number, y1: number): void => { put(a, b, y0, y1, w.y[0] === 0 && w.from >= HALL_BACK - 0.2 ? T.brick : T.wall); if (b - a > 1e-3 && y1 - y0 > 1e-3) { const t: Span = [w.at - w.t / 2, w.at + w.t / 2]; kit.blockers.push(w.dir === "x" ? { x: [a, b], b: t, y0, y1 } : { x: t, b: [a, b], y0, y1 }); } };
    let from = w.from;
    for (const o of w.openings ?? []) { solidPart(from, o.from, w.y[0], w.y[1]); solidPart(o.from, o.to, w.y[0] + o.head, w.y[1]); if (o.sill) solidPart(o.from, o.to, w.y[0], w.y[0] + o.sill); for (const e of [o.from, o.to]) put(e - 0.04, e + 0.04, w.y[0], w.y[0] + o.head + 0.04, T.gold, detail, 0.03); put(o.from - 0.04, o.to + 0.04, w.y[0] + o.head, w.y[0] + o.head + 0.08, T.gold, detail, 0.03); from = o.to; }
    solidPart(from, w.to, w.y[0], w.y[1]);
  }
  // Padding up the hall walls with a tube of light between every other panel
  for (const [x, b, face, len, y0] of [[HALL.x[1], 12, "left", 15.2, 0.15], [9.9, 0.32, "back", 19, UP + 0.1], [0.32, 10, "right", 19, UP + 0.1]] as const) {
    const s = kit.at(x, b, face), lit = kit.lit(s), n = Math.round(len / 1.05), high = ROOF - 0.5;
    for (const [i, p] of spread(-len / 2, len / 2, n).entries()) { const w = len / n - 0.1; for (const [k, y] of spread(y0, high, Math.round((high - y0) / 1.15)).entries()) { const h = (high - y0) / Math.round((high - y0) / 1.15) - 0.06; const q = ([[-w / 2, y - h / 2], [w / 2, y - h / 2], [w / 2, y + h / 2], [-w / 2, y + h / 2]] as const).map(([a, c]): V => [p + a, c, 0.005]), mid: V = [p, y, 0.11]; for (const e of range(4)) s.face([q[e]!, q[(e + 1) % 4]!, mid], [p, y, -5], shade((i + k) % 2 ? T.wall : T.wallLight, 0.9 + 0.1 * e)); } if (i % 3 === 1) lit.box(p + len / n / 2, y0, 0.03, 0.045, high - y0, 0.03, i % 2 ? T.hot : T.violet); }
  }
}

function stairs(kit: Kit): void {
  for (const f of STAIRS) {
    const dir = Math.sign(f.head - f.foot), going = Math.abs(f.head - f.foot) / f.risers, rise = UP / f.risers, mid = (f.x[0] + f.x[1]) / 2, open = f.x[0]; // the open side: strings and a rail that climbs with you
    for (const i of range(f.risers)) { const a = f.foot + dir * going * i, c = a + dir * going, b: Span = [Math.min(a, c), Math.max(a, c)], y = rise * (i + 1); kit.slab(kit.detail, f.x, b, [Math.max(0, y - 0.34), y], i % 2 ? T.woodDark : T.wood); const nose = dir > 0 ? b[0] : b[1]; kit.slab(kit.glow, [f.x[0] + 0.06, f.x[1] - 0.06], [nose - 0.012, nose + 0.012], [y - 0.05, y - 0.02], i % 2 ? T.amber : T.hot); }
    const s = kit.at(mid, 0, "back", 0, kit.walk), ramp = (b0: number, y0: number, b1: number, y1: number): void => { const L = (b: number, x: number, y: number): V => { const [wx, wz] = toWorld(x, b); return s.local([wx, y, wz]); }; s.face([L(b0, f.x[0], y0), L(b0, f.x[1], y0), L(b1, f.x[1], y1), L(b1, f.x[0], y1)], L((b0 + b1) / 2, mid, -20), WHITE); };
    ramp(f.foot - dir * 0.05, 0.01, f.head, UP);
    const p = kit.at(open, 0, "back"), L = (b: number, y: number): V => { const [wx, wz] = toWorld(open, b); return p.local([wx, y, wz]); };
    p.limb([[...L(f.foot, C.rail), 0.03], [...L(f.head, UP + C.rail), 0.03]], 8, T.gold); for (const k of range(9)) { const t = (k + 0.5) / 9, b = f.foot + (f.head - f.foot) * t; p.limb([[...L(b, UP * t), 0.014], [...L(b, UP * t + C.rail), 0.014]], 5, T.gold); }
    const run = Math.abs(f.head - f.foot); for (const k of range(12)) { const t0 = k / 12, t1 = (k + 1) / 12, b0 = f.foot + dir * run * t0, b1 = f.foot + dir * run * t1; kit.block([open - 0.06, open + 0.02], [Math.min(b0, b1), Math.max(b0, b1)], [Math.max(0, UP * t0 - 0.4), UP * t1 + C.rail]); }
  }
  for (const path of RAILS) for (let i = 1; i < path.length; i++) {
    const [x0, b0] = path[i - 1]!, [x1, b1] = path[i]!, along = Math.abs(x1 - x0) > Math.abs(b1 - b0), x: Span = [Math.min(x0, x1), Math.max(x0, x1)], b: Span = [Math.min(b0, b1), Math.max(b0, b1)], fat = (v: Span, k: number): Span => (v[1] - v[0] < 0.01 ? [v[0] - k, v[0] + k] : v);
    kit.slab(kit.clear, fat(x, 0.012), fat(b, 0.012), [UP + 0.04, UP + C.rail - 0.05], WHITE); kit.slab(kit.detail, fat(x, 0.035), fat(b, 0.035), [UP + C.rail - 0.05, UP + C.rail + 0.02], T.gold); kit.slab(kit.detail, fat(x, 0.03), fat(b, 0.03), [UP, UP + 0.05], T.gold);
    const n = Math.max(1, Math.round((along ? x[1] - x[0] : b[1] - b[0]) / 1.6)); for (const k of range(n + 1)) kit.slab(kit.detail, along ? [x[0] + ((x[1] - x[0]) * k) / n - 0.02, x[0] + ((x[1] - x[0]) * k) / n + 0.02] : [x[0] - 0.02, x[0] + 0.02], along ? [b[0] - 0.02, b[0] + 0.02] : [b[0] + ((b[1] - b[0]) * k) / n - 0.02, b[0] + ((b[1] - b[0]) * k) / n + 0.02], [UP, UP + C.rail], T.gold);
    kit.block(fat(x, 0.05), fat(b, 0.05), [UP, UP + C.rail]);
  }
  kit.slab(kit.clear, [5.6, 8.2], [19.84, 19.86], [UP + 1.05, UP + 3.1], WHITE); kit.block([5.6, 8.2], [19.8, 19.9], [UP + 1, UP + 3.1]);
}

/** A bar with a wall of lit bottles, a counter that glows through its front, and stools. */
export function bar<K extends string>(kit: Kit<K>, q: Bar, hot: Rgb, wood: Rgb, ceiling: number): void {
  const s = kit.at(q.x, q.b, q.face, q.y), lit = kit.lit(s), L = q.length, half = L / 2, top = 2.75;
  s.box(0, 0, 0.24, L, 0.94, 0.48, shade(wood, 0.9)); s.box(0, 0.94, 0.26, L + 0.04, 0.05, 0.54, T.gold); lit.face([[-half, 0.99, 0.015], [half, 0.99, 0.015], [half, top - 0.2, 0.015], [-half, top - 0.2, 0.015]], [0, 1, -1], shade(hot, 0.42));
  for (const [k, y] of [1.28, 1.68, 2.08].entries()) { s.box(0, y, 0.16, L, 0.025, 0.28, T.mirror); lit.box(0, y - 0.02, 0.3, L, 0.02, 0.015, hot); const n = Math.floor(L / 0.17); for (const i of range(n)) if ((i + k * 5) % 11) bottle(s, -half + 0.09 + (i * L) / n, y + 0.025, 0.1 + ((i * 7 + k) % 3) * 0.055, i + k * 100 + Math.round(q.b * 9)); }
  for (const i of range(Math.round(L / 2) + 1)) { const x = -half + (i * L) / Math.round(L / 2); s.box(x, 0, 0.26, 0.13, top, 0.42, wood); s.box(x, 0, 0.26, 0.18, 0.18, 0.47, T.gold); } s.box(0, top - 0.2, 0.26, L + 0.12, 0.24, 0.48, wood); s.box(0, top + 0.04, 0.26, L + 0.2, 0.05, 0.54, T.gold);
  const f = 2.0, r = 1.5; s.box(0, 0, (f + r) / 2, L, 1.04, f - r, shade(wood, 0.8)); s.box(0, 1.04, (f + r) / 2 + 0.05, L + 0.1, 0.07, 0.74, T.mirror); s.box(0, 1.045, f + 0.18, L + 0.1, 0.05, 0.02, T.gold); s.box(0, 0, f + 0.03, L, 0.12, 0.1, T.gold);
  for (const x of spread(-half, half, Math.round(L / 0.62))) { const w = L / Math.round(L / 0.62) - 0.07; lit.face([[x - w / 2, 0.18, f + 0.012], [x + w / 2, 0.18, f + 0.012], [x + w / 2, 0.94, f + 0.012], [x - w / 2, 0.94, f + 0.012]], [x, 0.5, -1], shade(hot, 0.5 + 0.18 * pick(x * 31))); s.box(x + w / 2 + 0.035, 0.12, f + 0.02, 0.07, 0.9, 0.05, wood); }
  s.limb([[-half, 0.2, f + 0.2, 0.025], [half, 0.2, f + 0.2, 0.025]], 8, T.gold); for (const x of spread(-half, half, Math.round(L / 1.4))) s.limb([[x, 0.2, f + 0.2, 0.014], [x, 0.2, f, 0.014]], 5, T.gold);
  kit.bump(s, [-half, half], [0, 0.52], 0, 2.6); kit.bump(s, [-half - 0.05, half + 0.05], [r - 0.05, f + 0.18], 0, 1.11);
  for (const [i, x] of spread(-half + 0.1, half - 0.1, Math.floor(L / 0.85)).entries()) { stool(s, x, f + 0.55, 0.78, i % 2 ? T.leather : T.tan); kit.seat(s, x, f + 0.55, 0.79, Math.PI); if (i % 3 === 0) margarita(s, lit, x + 0.1, 1.11, f - 0.02, i); }
  for (const x of [-L / 4, L / 4]) { s.lathe(x, 1.11, r + 0.12, [[0.07, 0], [0.04, 0.03], [0.04, 0.32], [0.09, 0.34], [0.09, 0.4], [0, 0.42]], 10, T.gold); for (const dx of [-0.09, 0, 0.09]) { s.box(x + dx, 1.38, r + 0.24, 0.022, 0.05, 0.1, T.gold); s.box(x + dx, 1.42, r + 0.28, 0.03, 0.14, 0.03, dx ? T.red : T.cream); } }
  for (const x of spread(-half, half, Math.round(L / 1.6))) { s.box(x, 2.28, 1.86, 0.012, ceiling - 2.28, 0.012, T.black); s.lathe(x, 2.0, 1.86, [[0.2, 0], [0.17, 0.12], [0.06, 0.24], [0, 0.26]], 14, T.leather); s.lathe(x, 1.985, 1.86, [[0.205, 0], [0.205, 0.03]], 14, T.gold); bead(lit, x, 1.99, 1.86, 0.055, 0.07, T.bulb); } // lamps cut like hats
}

/** A round-backed booth with a table, all buttoned leather. */
function booth(kit: Kit, x: number, b: number, face: "front" | "back" | "left" | "right", y: number, tone: Rgb): void {
  const s = kit.at(x, b, face, y), lit = kit.lit(s), w = 2.3;
  s.box(0, 0, 0.36, w, 0.42, 0.66, shade(tone, 0.7)); s.box(0, 0.42, 0.4, w, 0.08, 0.62, tone); channels(s, -w / 2, w / 2, 0.5, 0.66, 0.1, tone, 0.19, 0.07); s.box(0, 0, 0.05, w, 1.16, 0.1, shade(tone, 0.8)); s.box(0, 1.16, 0.07, w + 0.06, 0.05, 0.16, T.gold);
  for (const e of [-1, 1]) { s.box(e * (w / 2 - 0.12), 0, 0.72, 0.24, 0.5, 1.36, tone); s.box(e * (w / 2 - 0.12), 0.5, 0.72, 0.24, 0.42, 0.14, tone); s.box(e * (w / 2), 0.5, 0.7, 0.07, 0.6, 1.4, shade(tone, 0.85)); s.box(e * (w / 2), 1.1, 0.7, 0.1, 0.05, 1.44, T.gold); }
  s.lathe(0, 0, 1.15, [[0.28, 0], [0.26, 0.03], [0.05, 0.06], [0.05, 0.68], [0.42, 0.7], [0.42, 0.74], [0, 0.745]], 20, T.black); lit.lathe(0, 0.7, 1.15, [[0.425, 0], [0.425, 0.02]], 20, T.hot); bottle(s, 0.12, 0.745, 1.1, Math.round(b * 7)); bottle(s, -0.1, 0.745, 1.22, Math.round(b * 11)); bead(lit, 0, 0.82, 1.12, 0.035, 0.06, T.bulb);
  for (const dx of [-0.6, 0, 0.6]) kit.seat(s, dx, 0.42, 0.5); kit.bump(s, [-w / 2 - 0.04, w / 2 + 0.04], [0, 0.72], 0, 1.2); for (const e of [-1, 1]) kit.bump(s, e < 0 ? [-w / 2 - 0.04, -w / 2 + 0.24] : [w / 2 - 0.24, w / 2 + 0.04], [0.6, 1.42], 0, 1.1); kit.bump(s, [-0.4, 0.4], [0.76, 1.55], 0, 0.75);
}

function lobby(kit: Kit): void {
  // Boot check: a counter, and a wall of cubbies with one boot in each
  const s = kit.at(0.32, 2.1, "right"), lit = kit.lit(s); s.box(0, 0, 1.62, 3.1, 1.02, 0.42, T.wood); s.box(0, 1.02, 1.62, 3.2, 0.06, 0.56, T.gold); lit.box(0, 0.98, 1.85, 3.1, 0.025, 0.02, T.amber); channels(s, -1.55, 1.55, 0.12, 0.84, 1.83, T.leather, 0.2, 0.04); kit.bump(s, [-1.6, 1.6], [0, 1.9], 0, 1.1);
  for (const i of range(8)) s.box(-1.5 + i * 0.43, 0.3, 0.18, 0.03, 2.35, 0.36, T.wood); for (const j of range(6)) { s.box(0, 0.3 + j * 0.47, 0.18, 3.04, 0.03, 0.36, T.wood); if (j < 5) for (const i of range(7)) if (pick(i * 7 + j) > 0.16) littleBoot(s, -1.29 + i * 0.43, 0.33 + j * 0.47, 0.22, ([T.leather, T.tan, T.black, T.cream, T.plum, T.woodDark] as const)[Math.floor(pick(i * 3 + j * 11) * 6)]!); }
  kit.sign(s, "bootCheck", 0, 2.72, 0.4, 0.52); kit.sign(s, "bootNote", 0.7, 0.32, 1.9, 0.42);
  const w = kit.at(10.3, 3.99, "front"); w.box(0, 0.75, 0.02, 1.46, 1.8, 0.05, T.gold); kit.sign(w, "rules", 0, 0.8, 0.06, 1.68); kit.sign(kit.at(14.3, 3.99, "front"), "luck", 0, 3.04, 0.04, 0.44); kit.sign(kit.at(5.9, 3.99, "front"), "horseshoe", 0, 1.0, 0.04, 1.5); kit.sign(kit.at(2.15, 3.99, "front"), "tunnel", 0, 2.98, 0.04, 0.46);
  for (const e of EXITS) { const d = kit.at(e.x, 0.32, "back"); kit.block([e.x - e.width / 2, e.x + e.width / 2], [0, 0.3], [0, e.height]); kit.sign(d, "out", 0, e.height + 0.16, 0.03, 0.42); d.box(0, 0, 0.0, e.width, e.height, 0.03, T.black); for (const k of [-1, 1]) { d.box(k * (e.width / 4), 0.06, 0.02, e.width / 2 - 0.06, e.height - 0.1, 0.03, T.wall); d.box(k * 0.12, 0.9, 0.06, 0.04, 0.5, 0.04, T.gold); kit.lit(d).box(k * (e.width / 4), 1.5, 0.04, 0.4, 0.5, 0.005, shade(T.cyan, 0.5)); } }
  // Velvet ropes that turn the line round once for no reason
  for (const path of [[[3.0, 1.0], [3.0, 2.9]], [[6.3, 1.3], [6.3, 3.0], [7.8, 3.0]]] as const) for (const [i, [x, b]] of path.entries()) { const p = kit.at(x, b, "back"); p.lathe(0, 0, 0, [[0.16, 0], [0.15, 0.03], [0.03, 0.06], [0.025, 0.9], [0.05, 0.93], [0, 0.98]], 12, T.gold); kit.block([x - 0.08, x + 0.08], [b - 0.08, b + 0.08], [0, 0.95]); const n = path[i + 1]; if (!n) continue; const q = p.local([toWorld(n[0], n[1])[0], 0, toWorld(n[0], n[1])[1]]); p.limb(range(8).map((k) => { const t = k / 7; return [q[0] * t, 0.86 - 0.28 * Math.sin(Math.PI * t), q[2] * t, 0.022]; }), 6, T.leather); kit.block([Math.min(x, n[0]) - 0.03, Math.max(x, n[0]) + 0.03], [Math.min(b, n[1]) - 0.03, Math.max(b, n[1]) + 0.03], [0.4, 0.9]); }
}
function littleBoot(s: Sculpt, x: number, y: number, z: number, tone: Rgb): void { s.taper(x, y + 0.06, z - 0.07, [0.1, 0.12], [0.13, 0.15], 0.26, tone); s.box(x, y + 0.02, z + 0.02, 0.1, 0.1, 0.27, tone); s.box(x, y, z + 0.03, 0.105, 0.025, 0.27, T.black); s.box(x, y, z - 0.09, 0.09, 0.05, 0.07, T.black); s.box(x, y + 0.32, z - 0.07, 0.135, 0.02, 0.155, T.gold); }

function tunnel(kit: Kit): void {
  const [x0, x1] = TUNNEL.x, [b0, b1] = TUNNEL.b; kit.slab(kit.detail, [x0, x1], [b0, b1], [0, 0.012], T.black); for (const x of [x0 + 0.04, x1 - 0.04]) kit.slab(kit.glow, [x - 0.02, x + 0.02], [b0 + 0.2, b1 - 0.2], [0.012, 0.03], T.hot);
  for (const b of spread(b0, b1, 30)) kit.slab(kit.detail, [x0, x1], [b - 0.03, b + 0.03], [TUNNEL.top + 0.12, TUNNEL.top + 0.3], T.wallLight);
  kit.slab(kit.detail, [x0 - 0.1, x1 + 0.1], [b0, b1], [TUNNEL.top + 0.32, TUNNEL.top + 0.36], T.black);
}

/** The boot. A person fits in the top of it, which is where the music comes from. */
function boothBoot(kit: Kit): void {
  const s = kit.at(13.3, 18.25, "front", STAGE.h), lit = kit.lit(s), red = T.leather, oval = (y: number, rx: number, rz: number, z: number, n = 28): V[] => range(n).map((i) => { const a = (i / n) * TAU; return [Math.sin(a) * rx, y, z + Math.cos(a) * rz]; });
  // Shaft: open at the top, dipping at the sides like a boot does
  const rim = (y: number, rx: number, rz: number, z: number, dip = 0): V[] => oval(y, rx, rz, z).map(([x, h, q]) => [x, h - dip * (Math.abs(x) / rx) ** 2, q]);
  const out = [rim(0.35, 0.72, 0.78, -0.12), rim(0.8, 0.74, 0.74, -0.15), rim(1.35, 0.86, 0.78, -0.17), rim(1.9, 1.02, 0.88, -0.17), rim(2.25, 1.08, 0.93, -0.17, 0.2)], inn = [rim(2.25, 1.0, 0.85, -0.17, 0.2), rim(1.2, 0.9, 0.78, -0.17)]; s.loft(out, red, true); for (const [i, p] of inn[0]!.entries()) { const j = (i + 1) % 28; s.face([p, inn[0]![j]!, inn[1]![j]!, inn[1]![i]!], [p[0] * 9, p[1], p[2] * 9], shade(red, 0.55)); s.face([out[4]![i]!, out[4]![j]!, inn[0]![j]!, p], [0, 0, 0], T.gold); }
  s.face(rim(1.5, 0.88, 0.76, -0.17), [0, -9, 0], T.black);
  // Foot, sole and heel; the toe points at the crowd
  const toe = (z: number, w: number, h: number): V[] => range(14).map((i) => { const a = (i / 13) * Math.PI; return [Math.cos(a) * w, 0.2 + Math.sin(a) ** 0.8 * h, z]; }); s.loft([toe(-0.75, 0.55, 0.9), toe(0.1, 0.7, 1.05), toe(0.65, 0.68, 0.72), toe(1.15, 0.6, 0.5), toe(1.5, 0.42, 0.38), toe(1.72, 0.12, 0.2)], red);
  s.plinth([[-0.6, -0.9], [0.6, -0.9], [0.76, 0.1], [0.72, 0.8], [0.52, 1.45], [0.15, 1.84], [-0.15, 1.84], [-0.52, 1.45], [-0.72, 0.8], [-0.76, 0.1]], 0.1, 0.13, T.black); s.taper(0, -0.02, -0.55, [1.2, 0.75], [1.28, 0.8], 0.24, T.woodDark);
  // Stitching in tube: a flame up the front, one up each side and one behind. A star, and a spur that means it
  for (const [k, tone] of [[0, T.amber], [1, T.cyan]] as const) for (const e of range(4)) lit.limb(range(13).map((i) => { const t = i / 12, a = (e * Math.PI) / 2 + (t - 0.5) * (0.95 - k * 0.32), y = 0.98 + (1.0 - k * 0.3) * (1 - Math.abs(2 * t - 1)) ** 1.7, r = 0.76 + (y - 0.8) * 0.2; return [Math.sin(a) * r * 1.05, y, -0.16 + Math.cos(a) * r * 0.95, 0.02]; }), 6, tone);
  const star = range(10).map((i): V => { const a = (i / 10) * TAU, r = i % 2 ? 0.1 : 0.24, y = 1.24 + Math.cos(a) * r; return [Math.sin(a) * r, y, 0.76 + (y - 1.24) * 0.12]; }); for (const i of range(10)) lit.face([[0, 1.24, 0.78], star[i]!, star[(i + 1) % 10]!], [0, 1.24, -5], T.hot); lit.limb([...oval(2.28, 1.05, 0.9, -0.17, 28), [0, 2.28, 0.73] as V].map((p): readonly [number, number, number, number] => [p[0], p[1] - 0.2 * (Math.abs(p[0]) / 1.05) ** 2 + 0.03, p[2], 0.02]), 6, T.cyan);
  s.box(0, 0.62, -1.02, 0.12, 0.08, 0.3, T.gold); const sp = s.part([0, 0.66, -1.3], 0); for (const i of range(8)) { const a = (i / 8) * TAU; sp.limb([[0, 0, 0, 0.03], [0, Math.sin(a) * 0.2, Math.cos(a) * 0.2, 0.008]], 5, T.gold); }
  // Decks across the front of the rim
  s.box(0, 2.24, 0.5, 1.7, 0.09, 0.56, T.black); for (const e of [-1, 1]) { s.lathe(e * 0.52, 2.33, 0.5, [[0.21, 0], [0.21, 0.03], [0.05, 0.035], [0, 0.036]], 24, T.steel); lit.lathe(e * 0.52, 2.332, 0.5, [[0.216, 0], [0.216, 0.012]], 24, T.hot); lit.lathe(e * 0.52, 2.366, 0.5, [[0.07, 0], [0, 0.001]], 14, T.amber); } s.box(0, 2.33, 0.5, 0.36, 0.05, 0.42, T.wall); for (const i of range(12)) lit.box(-0.13 + (i % 4) * 0.087, 2.38, 0.38 + Math.floor(i / 4) * 0.12, 0.03, 0.02, 0.03, ([T.cyan, T.hot, T.amber] as const)[i % 3]!);
  kit.bump(s, [-1.1, 1.1], [-1.1, 0.8], 0, 2.3); kit.bump(s, [-0.72, 0.72], [0.8, 1.6], 0, 0.9);
}

function hall(kit: Kit): void {
  const st = kit.at((STAGE.x[0] + STAGE.x[1]) / 2, STAGE.b[0], "front"), wide = STAGE.x[1] - STAGE.x[0], lit = kit.lit(st); kit.slab(kit.solid, STAGE.x, STAGE.b, [0, STAGE.h], T.black); kit.blockers.push({ x: STAGE.x, b: STAGE.b, y0: 0, y1: STAGE.h });
  for (const x of spread(-wide / 2, wide / 2, 20)) { lit.face([[x - 0.17, 0.12, 0.012], [x + 0.17, 0.12, 0.012], [x + 0.17, STAGE.h - 0.12, 0.012], [x - 0.17, STAGE.h - 0.12, 0.012]], [x, 0.4, -4], shade(x * 7 % 2 > 0 ? T.hot : T.violet, 0.55)); } st.box(0, STAGE.h - 0.05, 0.02, wide + 0.06, 0.06, 0.08, T.gold); kit.sign(st, "dj", 0, 0.2, 0.03, 0.46);
  for (const i of range(3)) { kit.slab(kit.solid, [STAGE.x[0] - 0.9 + i * 0.3, STAGE.x[0]], [17.3, 18.6], [0, 0.28 * (i + 1)], T.woodDark); kit.slab(kit.glow, [STAGE.x[0] - 0.9 + i * 0.3 - 0.01, STAGE.x[0] - 0.9 + i * 0.3 + 0.01], [17.35, 18.55], [0.28 * (i + 1) - 0.06, 0.28 * (i + 1) - 0.03], T.amber); }
  { const r = kit.at(STAGE.x[0] - 0.45, 17.95, "back", 0, kit.walk), L = (x: number, b: number, y: number): V => { const [wx, wz] = toWorld(x, b); return r.local([wx, y, wz]); }; r.face([L(STAGE.x[0] - 1.45, 17.3, 0.01), L(STAGE.x[0] - 1.45, 18.6, 0.01), L(STAGE.x[0], 18.6, STAGE.h), L(STAGE.x[0], 17.3, STAGE.h)], L(STAGE.x[0], 18, -9), WHITE); }
  // Speakers on hay bales, each stack in a hat
  for (const x of [10.15, 16.5]) { const s = kit.at(x, 18.7, "front", STAGE.h); s.box(0, 0, 0, 1.25, 0.5, 0.75, T.hay); for (const e of [-0.35, 0.35]) s.box(e, -0.005, 0, 0.04, 0.515, 0.77, T.red); for (const k of range(28)) s.box(-0.6 + pick(k + x) * 1.2, 0.04 + pick(k * 3 + x) * 0.42, 0.38, 0.1 + pick(k) * 0.1, 0.012, 0.02, shade(T.hay, 0.75 + 0.5 * pick(k + 5)), 0.3 - pick(k) * 0.6);
    for (const [j, h] of [0.98, 0.98, 0.7].entries()) { const y = 0.5 + j * 1.0; s.box(0, y, 0, 1.0, h, 0.7, T.black); for (const [cy, r] of j < 2 ? ([[0.5, 0.36]] as const) : ([[0.36, 0.2]] as const)) { const c = s.part([0, y + cy, 0.352], 0); for (const [r0, r1, tone] of [[r, r * 0.88, T.steel], [r * 0.86, r * 0.3, T.wall], [r * 0.3, 0.001, T.mirror]] as const) for (const i of range(20)) { const a = (i / 20) * TAU, a2 = ((i + 1) / 20) * TAU, z = r0 === r ? 0.012 : 0.004; c.face([[Math.sin(a) * r0, Math.cos(a) * r0, z], [Math.sin(a2) * r0, Math.cos(a2) * r0, z], [Math.sin(a2) * r1, Math.cos(a2) * r1, z], [Math.sin(a) * r1, Math.cos(a) * r1, z]], [0, 0, -3], tone); } } }
    hat(s.part([0, 3.22, 0], 0.2), 1, x > 12 ? T.cream : T.tan); kit.bump(s, [-0.64, 0.64], [-0.4, 0.4], 0, 3.2); }
  boothBoot(kit);
  // The frame of the big screen
  { const f = kit.at((SCREEN.x[0] + SCREEN.x[1]) / 2, SCREEN.b, "front"), w = SCREEN.x[1] - SCREEN.x[0], [y0, y1] = SCREEN.y; for (const [x, y, a, b] of [[0, y0 - 0.12, w + 0.24, 0.12], [0, y1, w + 0.24, 0.12], [-w / 2 - 0.06, y0, 0.12, y1 - y0], [w / 2 + 0.06, y0, 0.12, y1 - y0]] as const) f.box(x, y, 0.03, a, b, 0.14, T.gold); for (const i of range(26)) bead(kit.lit(f), -w / 2 + (i * w) / 25, y1 + 0.06, 0.13, 0.05, 0.05, T.bulb); }
  // A ring of truss for the moving heads, and the winch the ball hangs from
  { const s = kit.at(PIT.x, PIT.b, "back"), y = C.show.beams.y + 0.35, ring = (r: number, h: number): readonly [number, number, number, number][] => range(49).map((i) => { const a = (i / 48) * TAU; return [Math.cos(a) * r, h, Math.sin(a) * r, 0.035]; }); s.limb(ring(C.show.beams.r + 0.16, y), 6, T.steel); s.limb(ring(C.show.beams.r - 0.16, y), 6, T.steel); s.limb(ring(C.show.beams.r, y + 0.3), 6, T.steel); for (const i of range(48)) { const a = (i / 48) * TAU, c = ((i + 0.5) / 48) * TAU, R = C.show.beams.r; s.limb([[Math.cos(a) * (R + (i % 2 ? 0.16 : -0.16)), y, Math.sin(a) * (R + (i % 2 ? 0.16 : -0.16)), 0.015], [Math.cos(c) * R, y + 0.3, Math.sin(c) * R, 0.015]], 4, T.steel); }
    for (const i of range(8)) { const a = (i / 8) * TAU, R = C.show.beams.r; s.box(Math.cos(a) * R, y + 0.3, Math.sin(a) * R, 0.03, ROOF - y - 0.3, 0.03, T.steel); } s.lathe(0, ROOF - 0.45, 0, [[0.35, 0], [0.35, 0.3], [0.2, 0.45]], 16, T.black); for (const i of range(C.show.beams.count)) { const a = (i / C.show.beams.count) * TAU, R = C.show.beams.r; s.lathe(Math.cos(a) * R, y - 0.36, Math.sin(a) * R, [[0, 0], [0.11, 0], [0.13, 0.22], [0.05, 0.34]], 10, T.black); } }
  // Neon over the balconies, and the words that go with the music on either side
  kit.sign(kit.at(11.4, 0.32, "back", UP), "longhorn", 0, 3.1, 0.16, 2.9); kit.sign(kit.at(HALL.x[1], 10.4, "left"), "haw", 1.4, 6.4, 0.16, 2.6); kit.sign(kit.at(0.32, 11.6, "right", UP), "yee", 0, 3.0, 0.16, 2.8); kit.sign(kit.at(HALL.x[1], 14.7, "left"), "up", 0, 2.5, 0.16, 0.5); kit.sign(kit.at(6.35, 19.7, "front"), "trough", 0, 3.24, 0.03, 0.36);
  kit.sign(kit.at(3.95, 9.8, "right"), "watering", 0, 2.86, 0.3, 0.56); kit.sign(kit.at(3.9, 15.2, "right"), "drinks", 0, 1.0, 0.04, 1.35);
  // Standing tables round the edge
  for (const [x, b] of [[7.0, 5.0], [17.4, 5.1], [6.6, 18.3]] as const) { highTop(kit, x, b, 0); }
}
export function hat(s: Sculpt, size: number, tone: Rgb): void {
  const brim = (r: number, y: number): V[] => range(28).map((i) => { const a = (i / 28) * TAU, x = Math.sin(a), z = Math.cos(a); return [x * r * 0.92 * size, (y + 0.24 * x * x * (r / 0.75)) * size, z * r * 1.12 * size]; }), n = 28, a = brim(0.36, 0), b = brim(0.75, 0.02);
  for (const i of range(n)) { const j = (i + 1) % n; s.face([a[i]!, a[j]!, b[j]!, b[i]!], [0, -9, 0], tone); s.face([a[i]!, a[j]!, b[j]!, b[i]!], [0, 9, 0], shade(tone, 0.7)); }
  const crown = (r: number, y: number, dent = 0): V[] => range(n).map((i) => { const t = (i / n) * TAU, x = Math.sin(t), z = Math.cos(t); return [x * r * 0.86 * size, (y - dent * (1 - x * x)) * size, z * r * 1.1 * size]; }); s.loft([crown(0.38, 0.0), crown(0.375, 0.13), crown(0.35, 0.34), crown(0.29, 0.5, 0.05), crown(0.12, 0.5, 0.12)], tone); s.loft([crown(0.392, 0.03), crown(0.387, 0.12)], T.black, true);
}
export function highTop<K extends string>(kit: Kit<K>, x: number, b: number, y: number): void {
  const s = kit.at(x, b, "back", y), lit = kit.lit(s); s.lathe(0, 0, 0, [[0.26, 0], [0.24, 0.03], [0.04, 0.06], [0.04, 1.02], [0.36, 1.05], [0.36, 1.09], [0, 1.095]], 18, T.black); lit.lathe(0, 1.055, 0, [[0.364, 0], [0.364, 0.02]], 18, T.cyan); bottle(s, 0.1, 1.095, 0.05, Math.round(x * 9)); margarita(s, lit, -0.12, 1.095, -0.05, Math.round(b)); kit.block([x - 0.3, x + 0.3], [b - 0.3, b + 0.3], [y, y + 1.09]);
}

function barRoom(kit: Kit): void {
  kit.sign(kit.at(0.35, 26.4, "right"), "trough", 0, 2.86, 0.3, 0.52);
  // The ring: fat red and cream cushions round a crash mat. The bull is in the show.
  const s = kit.at(BULL.x, BULL.b, "front"), n = 16, r = BULL.r; s.lathe(0, 0, 0, [[r - 0.3, 0], [r - 0.3, 0.1], [0, 0.12]], 32, shade(T.amber, 0.7)); for (const i of range(n)) { const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU - 0.02, ring = (a: number): V[] => range(10).map((k) => { const c = (k / 10) * TAU, q = r - 0.22 + Math.cos(c) * 0.22; return [Math.sin(a) * q, 0.26 + Math.sin(c) * 0.24, Math.cos(a) * q]; }); s.loft([ring(a0), ring((a0 + a1) / 2), ring(a1)], i % 2 ? T.red : T.cream); }
  s.lathe(0, 0.1, 0, [[0.5, 0], [0.45, 0.12], [0.16, 0.2], [0.14, 0.62], [0, 0.64]], 16, T.steel); for (const i of range(8)) { const a = (i / 8) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a), k = 0.78; kit.bump(s, [x * (r - 0.22) - k / 2, x * (r - 0.22) + k / 2], [z * (r - 0.22) - k / 2, z * (r - 0.22) + k / 2], 0, 0.5); } kit.bump(s, [-0.55, 0.55], [-0.95, 0.95], 0.4, 1.7); { const [x, z] = toWorld(BULL.x, BULL.b); kit.seats.push({ x, y: 0, z, yaw: YAW.front, height: C.show.ride.seat, kind: "chair", playerOnly: true, ride: { name: "Sir Loin", prompt: "Ride Sir Loin", reach: C.show.ride.reach, mountHeight: C.show.ride.mountHeight } }); }
  kit.sign(kit.at(SALOON_WIDTH - 0.3, 32.9, "left"), "bull", 0, 1.9, 0.12, 1.1); kit.sign(kit.at(0.3, 33.2, "right"), "bullBoard", 0, 1.1, 0.12, 1.25);
  kit.sign(kit.at(1.9, 35.32, "front"), "pokes", 0, 2.36, 0.03, 0.36); kit.sign(kit.at(6.7, 35.32, "front"), "folk", 0, 2.36, 0.03, 0.36);
  for (const x0 of [0.3, 4.45] as const) { const c = kit.at(x0 + 1.95, DEPTH - 0.3, "front"); kit.slab(kit.detail, [x0, x0 + 3.95], [35.5, DEPTH - 0.3], [0, 0.012], T.steel); for (const k of [-1.1, 0.1]) { c.box(k - 0.55, 0, 0.6, 0.05, 2.0, 1.2, T.leather); c.box(k + 0.55, 0, 0.6, 0.05, 2.0, 1.2, T.leather); c.lathe(k, 0, 0.55, [[0.16, 0], [0.15, 0.25], [0.21, 0.38], [0.21, 0.42], [0, 0.42]], 14, T.white); c.box(k, 0.4, 0.2, 0.42, 0.42, 0.2, T.white); } kit.bump(c, [-1.7, 0.7], [0, 0.85], 0, 2);
    c.box(1.45, 0.72, 0.35, 0.95, 0.16, 0.5, T.steel); kit.lit(c).box(1.45, 1.2, 0.03, 0.95, 0.9, 0.02, shade(T.cyan, 0.45)); kit.bump(c, [0.95, 1.9], [0, 0.6], 0, 0.9); kit.sign(c, "wash", 1.45, 2.2, 0.04, 0.3); }
  const R = SALOON_WIDTH - 0.3; panelled(kit.at(R, 33.1, "left"), 4.4, 3.1, T.wood, T.leather); panelled(kit.at(0.3, 32.9, "right"), 4.8, 3.1, T.wood, T.leather); wheel(kit, BULL.x, BULL.b, 3.0, UNDER, 1.0); wheel(kit, 4.6, 23.4, 2.7, UNDER, 0.7);
  for (const [i, b] of spread(20.4, 35.2, 26).entries()) for (const x of [2.9, 5.9]) { const s = kit.at(x, b, "back"); bead(kit.lit(s), 0, 3.42 - 0.06 * (i % 3), 0, 0.035, 0.045, ([T.bulb, T.hot, T.cyan] as const)[i % 3]!); s.box(0, 3.46 - 0.06 * (i % 3), 0, 0.008, 0.14, 0.008, T.black); } // bulbs along the beams
  highTop(kit, 5.6, 21.4, 0); kit.slab(kit.glow, [8.36, 8.4], [23, 35], [3.3, 3.36], T.hot); kit.slab(kit.glow, [0.3, 0.34], [20.2, 35], [3.3, 3.36], T.amber);
}

function upstairs(kit: Kit): void {
  for (const b of [6.3, 9.6, 12.9, 16.2]) booth(kit, 0.32, b, "right", UP, b % 2 > 1 ? T.leather : T.plum); for (const x of [2.4, 7.0, 10.2, 13.4]) highTop(kit, x, 3.0, UP); for (const x of [8.4, 11.6, 15.0]) booth(kit, x, 0.32, "back", UP, T.plum);
  kit.slab(kit.detail, [0.3, WIDTH - 0.3], [0.3, 4.1], [UP, UP + 0.012], T.carpet); kit.slab(kit.detail, [0.3, 5.3], [4.1, 19.7], [UP, UP + 0.012], T.carpet); kit.slab(kit.detail, [0.3, 6.8], [20, DEPTH - 0.3], [UP, UP + 0.012], shade(T.plum, 0.8));
  // The lounge: a golden pony on a round of light, booths along the back, a sign that explains nothing
  const back = kit.at(4.3, DEPTH - 0.3, "front", UP); kit.sign(back, "ponies", 0, 1.95, 0.05, 1.2); for (const x of [1.9, 6.6]) booth(kit, x, DEPTH - 0.32, "front", UP, T.leather); kit.sign(kit.at(0.35, 26, "right", UP), "ponyBar", 0, 2.84, 0.3, 0.44);
  pony(kit, 5.4, 33.4); lounge(kit); for (const b of [21.4, 31.4]) booth(kit, 0.32, b, "right", UP, T.plum);
  for (const b of spread(20.4, DEPTH - 0.6, 12)) { kit.slab(kit.detail, [0.3, 8.4], [b - 0.06, b + 0.06], [VIP_TOP - 0.2, VIP_TOP], T.woodDark); kit.slab(kit.glow, [1, 7.7], [b - 0.02, b + 0.02], [VIP_TOP - 0.22, VIP_TOP - 0.2], T.amber); }
}
/** A cartwheel full of bulbs, hung flat. */
export function wheel<K extends string>(kit: Kit<K>, x: number, b: number, y: number, top: number, r: number): void {
  const s = kit.at(x, b, "back", y), lit = kit.lit(s); s.lathe(0, 0, 0, [[r - 0.07, 0], [r + 0.05, 0], [r + 0.05, 0.12], [r - 0.07, 0.12], [r - 0.07, 0]], 28, T.wood); s.lathe(0, -0.03, 0, [[0, 0], [0.14, 0], [0.14, 0.18], [0, 0.18]], 14, T.woodDark);
  for (const i of range(10)) { const a = (i / 10) * TAU; s.limb([[Math.sin(a) * 0.1, 0.06, Math.cos(a) * 0.1, 0.028], [Math.sin(a) * r, 0.06, Math.cos(a) * r, 0.028]], 6, T.wood); s.lathe(Math.sin(a) * r, 0.12, Math.cos(a) * r, [[0.045, 0], [0.045, 0.03], [0.02, 0.05], [0.02, 0.1]], 8, T.gold); bead(lit, Math.sin(a) * r, 0.29, Math.cos(a) * r, 0.05, 0.08, T.bulb); } for (const i of range(3)) { const a = (i / 3) * TAU; s.limb([[Math.sin(a) * r, 0.1, Math.cos(a) * r, 0.01], [0, Math.min(0.9, top - y), 0, 0.01]], 5, T.black); } s.box(0, Math.min(0.88, top - y - 0.02), 0, 0.02, Math.max(0.02, top - y - 0.88), 0.02, T.black);
}
/** Boards to the chair rail, buttoned panels over it, on a wall from a to b along the piece. */
function panelled(s: Sculpt, len: number, high: number, wood: Rgb, pad: Rgb): void {
  const n = Math.round(len / 0.9), w = len / n; s.box(0, 0, 0.02, len, 0.16, 0.05, T.black); for (const x of spread(-len / 2, len / 2, n)) { s.box(x, 0.16, 0.012, w - 0.05, 0.84, 0.03, wood); s.box(x, 0.28, 0.03, w - 0.24, 0.6, 0.012, shade(wood, 1.18)); for (const [k, y] of spread(1.1, high, Math.round((high - 1.1) / 0.9)).entries()) { const h = (high - 1.1) / Math.round((high - 1.1) / 0.9) / 2 - 0.015, c = [[-w / 2 + 0.02, -h], [w / 2 - 0.02, -h], [w / 2 - 0.02, h], [-w / 2 + 0.02, h]].map(([a, d]): V => [x + a!, y + d!, 0.006]); for (const e of range(4)) s.face([c[e]!, c[(e + 1) % 4]!, [x, y, 0.07]], [x, y, -5], shade(pad, 0.85 + 0.09 * ((e + k) % 4))); } } s.box(0, 1.0, 0.03, len, 0.07, 0.07, T.gold);
}
function lounge(kit: Kit): void {
  const R = SALOON_WIDTH - 0.3, start = 30.5, end = DEPTH - 0.5;
  panelled(kit.at(R, (start + end) / 2, "left", UP), end - start, 2.9, T.woodDark, T.plum);
  panelled(kit.at(4.35, DEPTH - 0.3, "front", UP), 8, 1.7, T.woodDark, T.plum);
  kit.sign(kit.at(R, 33.6, "left", UP), "longhorn", 0, 1.35, 0.1, 1.35);
  wheel(kit, 3.9, 23.6, UP + 2.35, VIP_TOP - 0.2, 0.85); wheel(kit, 3.9, 30.0, UP + 2.35, VIP_TOP - 0.2, 0.85); for (const [x, b] of [[4.9, 27.0], [4.9, 29.9]] as const) { const s = kit.at(x, b, "back", UP), lit = kit.lit(s); s.lathe(0, 0, 0, [[0.55, 0], [0.62, 0.08], [0.62, 0.36], [0.56, 0.44], [0, 0.47]], 24, T.leather); lit.lathe(0, 0.03, 0, [[0.6, 0], [0.615, 0.03]], 24, T.amber); kit.bump(s, [-0.5, 0.5], [-0.5, 0.5], 0, 0.45); }
}
function pony(kit: Kit, x: number, b: number): void {
  const s = kit.at(x, b, "front", UP), lit = kit.lit(s), g = T.gold; s.lathe(0, 0, 0, [[0.95, 0], [0.92, 0.16], [0, 0.17]], 32, T.black); lit.lathe(0, 0.1, 0, [[0.945, 0], [0.94, 0.03]], 32, T.hot);
  const o = (z: number, y: number, rx: number, ry: number): V[] => range(12).map((i) => { const a = (i / 12) * TAU; return [Math.sin(a) * rx, y + Math.cos(a) * ry, z]; }); s.loft([o(-0.62, 1.12, 0.1, 0.12), o(-0.5, 1.12, 0.22, 0.26), o(-0.1, 1.08, 0.23, 0.25), o(0.35, 1.12, 0.24, 0.3), o(0.52, 1.2, 0.14, 0.2)], g); s.limb([[0, 1.25, 0.38, 0.17], [0, 1.55, 0.58, 0.12], [0, 1.78, 0.68, 0.1]], 10, g); s.limb([[0, 1.82, 0.62, 0.11], [0, 1.72, 0.86, 0.075], [0, 1.64, 0.98, 0.06]], 10, g); for (const e of [-0.05, 0.05]) s.limb([[e, 1.88, 0.62, 0.03], [e, 2.02, 0.6, 0.006]], 6, g);
  for (const [lx, lz, kz, fz] of [[-0.13, 0.36, 0.62, 0.42], [0.13, 0.36, 0.52, 0.72], [-0.13, -0.42, -0.62, -0.5], [0.13, -0.42, -0.48, -0.72]] as const) s.limb([[lx, 1.0, lz, 0.085], [lx, 0.66, kz, 0.05], [lx, 0.3, fz, 0.04], [lx, 0.2, fz, 0.05]], 8, g); s.limb([[0, 1.2, -0.6, 0.06], [0, 1.1, -0.82, 0.07], [0, 0.75, -0.9, 0.02]], 8, T.cream); for (const i of range(7)) s.limb([[0, 1.4 + i * 0.075, 0.38 + i * 0.035, 0.04], [0.09, 1.3 + i * 0.075, 0.3 + i * 0.035, 0.012]], 5, T.cream);
  s.box(0, 1.33, -0.02, 0.36, 0.06, 0.42, T.leather); s.limb([[0, 0.17, 0.02, 0.03], [0, 3.2, 0.02, 0.03]], 10, T.mirror); hat(s.part([0, 1.92, 0.62], 0), 0.34, T.red); kit.bump(s, [-0.9, 0.9], [-0.9, 0.9], 0, 0.9);
}

export interface LuckyClubBuild extends PlanInteriorBuild { blockers: Blocker[] }
export function buildLuckyClub(): LuckyClubBuild {
  const kit = luckyKit(); shell(kit); stairs(kit); lobby(kit); tunnel(kit); hall(kit); barRoom(kit); upstairs(kit); for (const b of BARS) bar(kit, b, b.id === "hall" ? T.cyan : b.id === "room" ? T.amber : T.hot, b.id === "pony" ? T.plum : b.id === "room" ? T.wood : T.black, b.y ? 3.3 : UNDER);
  // The balcony's edge carries a line of moving words
  const ribbon = emptyMesh(), lip: Span = [UP - 0.36, UP + 0.02], path = [[5.42, 19.68], [5.42, 4.22], [18.1, 4.22]] as const; let along = 0;
  for (const i of [0, 1] as const) { const [x0, b0] = path[i], [x1, b1] = path[i + 1]!, len = Math.hypot(x1 - x0, b1 - b0), n: V = (([a, c], [d, e]) => [a - d, 0, c - e] as V)(toWorld(i ? 0 : 1, i ? 1 : 0), toWorld(0, 0)), P = (x: number, b: number, y: number): V => { const [wx, wz] = toWorld(x, b); return [wx, y, wz]; }, u: Span = [along / C.ribbon.meters, (along + len) / C.ribbon.meters]; along += len; picture(ribbon, [P(x0, b0, lip[0]), P(x1, b1, lip[0]), P(x1, b1, lip[1]), P(x0, b0, lip[1])], n, [-u[0], -u[1]]); }
  for (const [x, b, up, range, intensity, color] of C.lights) { const [wx, wz] = toWorld(x, b); kit.lights.push({ x: wx, y: C.elevation + up, z: wz, range, intensity, color }); }
  const exits = EXITS.map((e): BuildingEntrance => { const [x, z] = toWorld(e.x, e.b), [x2, z2] = toWorld(e.x, e.b + 1); return { building: e.lot, name: "Back out to Broadway", x, y: C.elevation, z, nx: x2 - x, nz: z2 - z, width: e.width, height: e.height }; });
  const inside = (lot: string): BuildingEntrance => exits.find((e) => e.building === lot) ?? exits[0]!;
  return {
    solid: kit.solid, detail: kit.detail, glass: kit.glass, glow: kit.glow, clear: kit.clear, walk: kit.walk, lights: kit.lights, seats: kit.seats, exits, blockers: kit.blockers,
    decals: { mesh: kit.signs, size: LUCKY_SHEET.size, paint: LUCKY_SHEET.paint }, screens: [{ id: "Ribbon", mesh: ribbon, width: C.ribbon.size[0], height: C.ribbon.size[1], scroll: C.ribbon.scroll, paint: paintRibbon }],
    outsideFor: (exit, doors) => doors.find((d) => d.building === exit.building),
    spawn: (outside) => { const e = inside(outside.building); return { x: e.x + e.nx * C.spawnStep, y: e.y, z: e.z + e.nz * C.spawnStep, yaw: Math.atan2(e.nx, e.nz) }; },
  };
}
export const buildLuckyClubInterior = (): PlanInteriorBuild => buildLuckyClub();
export const LUCKY_LOTS = [SALOON, ANNEX] as const, LUCKY_DOOR = DOOR_NAME;
