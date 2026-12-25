// The one of a kind things in Casa Rosa: two stages with a band's worth of gear, the twelve foot saguaro, the mirrored saddle, the birdcage, the
// yellow rose wall with its swing, the shop, the wardrobe museum, the restrooms and the kitchen.
import type { FloorId, Rect, Span } from "../../../shared/casaRosaPlan";
import { shade, type Rgb, type Sculpt } from "../sculptKit";
import type { V } from "../buildingGeometry";
import { bottle, channels } from "./bar";
import { banquette, bloom, framed } from "./furniture";
import { bead, range, spread, T, WHITE, type Face, type Kit } from "./kit";

const TAU = Math.PI * 2;
const ringOf = (n: number, r: number, y: number, t: number, turn = 0): [number, number, number, number][] => range(n + 1).map((i) => [Math.sin((i / n) * TAU + turn) * r, y, Math.cos((i / n) * TAU + turn) * r, t]);

export function guitar(s: Sculpt, body: Rgb, neck: Rgb = T.wood): void { // standing on its lower bout, strings toward +z
  const outline = range(14).map((i): [number, number] => { const a = (i / 14) * TAU, lower = Math.cos(a) < 0, r = lower ? 0.2 : 0.15; return [Math.sin(a) * r * (Math.abs(Math.cos(a)) < 0.35 ? 0.82 : 1), 0.24 - Math.cos(a) * -1 * (lower ? 0.2 : 0.22)]; });
  s.prism(outline.map(([x, y]): V => [x, y, -0.045]), outline.map(([x, y]): V => [x, y, 0.045]), body);
  s.ball(0, 0.29, 0.046, 0.05, 0.05, 0.006, T.ink, 10); s.box(0, 0.12, 0.05, 0.12, 0.025, 0.014, T.ink); s.box(0, 0.4, 0.035, 0.045, 0.5, 0.025, neck); s.box(0, 0.9, 0.03, 0.075, 0.15, 0.02, body);
  for (const x of [-0.014, 0, 0.014]) s.box(x, 0.13, 0.056, 0.003, 0.84, 0.002, T.frost); for (const e of [-1, 1]) for (const y of [0.93, 0.97, 1.01]) bead(s, e * 0.046, y, 0.03, 0.012, 0.012, T.gold);
}
export function mic(s: Sculpt, x: number, z: number, h = 1.5): void {
  s.lathe(x, 0, z, [[0.14, 0], [0.14, 0.02], [0.02, 0.04], [0.012, 0.05], [0.012, h]], 10, T.iron); s.limb([[x, h, z, 0.013], [x, h + 0.04, z + 0.16, 0.017], [x, h + 0.05, z + 0.21, 0.02]], 6, T.ink); s.ball(x, h + 0.055, z + 0.23, 0.032, 0.032, 0.032, T.frost, 7);
}
export function amp(kit: Kit, s: Sculpt, w: number, h: number, tone: Rgb): void {
  s.box(0, 0, 0, w, h, 0.3, tone); s.box(0, 0.05, 0.152, w - 0.1, h * 0.66, 0.01, T.ink); s.box(0, h * 0.78, 0.153, w - 0.1, h * 0.13, 0.01, T.gold); for (const i of range(5)) s.ball(-w / 2 + 0.12 + i * 0.07, h * 0.845, 0.165, 0.014, 0.014, 0.012, T.ink, 5); kit.neon(s).box(w / 2 - 0.1, h * 0.83, 0.16, 0.022, 0.022, 0.01, [1, 0.25, 0.2]);
}
export function drums(s: Sculpt, shells: Rgb = T.hot, petals: Rgb = T.rose): void {
  const shell = (x: number, y: number, z: number, r: number, h: number): void => { s.lathe(x, y, z, [[r, 0], [r, h]], 16, shells); s.lathe(x, y + h, z, [[r + 0.01, -0.02], [r + 0.01, 0.01], [0, 0.012]], 16, T.cream); s.lathe(x, y, z, [[r + 0.012, 0], [r + 0.012, 0.03]], 16, T.gold); };
  const side = (z: number): V[] => range(20).map((i) => [Math.sin((i / 20) * TAU) * 0.29, 0.31 + Math.cos((i / 20) * TAU) * 0.29, z]); s.prism(side(-0.2), side(0.22), shells); s.prism(side(0.22).map(([x, y, z]): V => [x * 0.93, 0.31 + (y - 0.31) * 0.93, z]), side(0.23).map(([x, y, z]): V => [x * 0.93, 0.31 + (y - 0.31) * 0.93, z]), T.cream);
  bloom(s, 0, 0.31, 0.235, 0.17, petals); shell(-0.2, 0.66, 0.02, 0.15, 0.17); shell(0.2, 0.66, 0.02, 0.16, 0.18); shell(-0.5, 0.45, -0.34, 0.18, 0.14); shell(0.52, 0.1, -0.3, 0.21, 0.4);
  for (const [x, z, y, r] of [[-0.72, -0.05, 0.94, 0.19], [0.68, 0.08, 1.12, 0.23], [-0.42, 0.2, 1.16, 0.2]] as const) { s.box(x, 0, z, 0.02, y, 0.02, T.frost); s.lathe(x, y, z, [[r, 0], [0.03, 0.03], [0, 0.035]], 16, T.gold); s.lathe(x, y - 0.004, z, [[0, 0], [r, 0.002]], 16, T.gold); }
  s.lathe(0, 0, -0.62, [[0.15, 0], [0.03, 0.02], [0.03, 0.44], [0.17, 0.46], [0.17, 0.52], [0, 0.53]], 12, T.ink);
}
export function can(kit: Kit, s: Sculpt, x: number, y: number, z: number, tone: Rgb): void { // a stage lamp pointing down and out
  s.limb([[x, y, z, 0.085], [x, y - 0.16, z + 0.17, 0.095]], 10, T.ink); kit.neon(s).limb([[x, y - 0.162, z + 0.172, 0.08], [x, y - 0.168, z + 0.178, 0.078]], 10, tone); s.box(x, y, z, 0.02, 0.16, 0.02, T.iron);
}

export interface StageSpec { floor: FloorId; x: Span; b: Span; h: number; face: Face; ceiling: number; glow: Rgb; /** As in the photo of the street floor: weathered frame, plank top, black gear, crates and cases. */ rustic?: boolean }
/** A stage with a glowing lattice front, a full backline and lamps on a pipe. */
export function buildStage(kit: Kit, p: StageSpec): void {
  const w = p.x[1] - p.x[0], d = p.b[1] - p.b[0], s = kit.at(p.floor, (p.x[0] + p.x[1]) / 2, (p.b[0] + p.b[1]) / 2, p.face), Z = d / 2, X = w / 2;
  s.box(0, 0, 0, w - 0.1, p.h - 0.06, d - 0.1, T.ink); kit.sheet(s, "wood", [[X, p.h, -Z], [-X, p.h, -Z], [-X, p.h, Z], [X, p.h, Z]], [0, 1, 0], WHITE, s.mesh); s.box(0, p.h - 0.07, 0, w, 0.065, d, p.rustic ? T.weathered : T.gold); kit.block(s, [-X, X], [-Z, Z], 0, p.h);
  // Lattice over a glow, on the front and both ends.
  for (const [len, turn, off] of [[w, 0, Z], [d, Math.PI / 2, X], [d, -Math.PI / 2, X]] as const) {
    const f = s.part([0, 0, 0], turn), g = kit.neon(f), t = p.h - 0.1; g.face([[-len / 2, 0.04, off - 0.03], [len / 2, 0.04, off - 0.03], [len / 2, t, off - 0.03], [-len / 2, t, off - 0.03]], [0, 0.1, 0], p.rustic ? p.glow : shade(p.glow, 0.7));
    const n = Math.round(len / 0.12); for (const i of range(n)) for (const e of [0, 1]) { const x = -len / 2 + (i * len) / n; f.limb([[x + (e ? len / n : 0), 0.05, off, 0.008], [x + (e ? 0 : len / n), 0.05 + (t - 0.05) / 2, off, 0.008], [x + (e ? len / n : 0), t, off, 0.008]], 3, T.iron); }
    for (const x of spread([-len / 2, len / 2], Math.round(len / 1.2) + 1)) f.box(x, 0, off, p.rustic && Math.abs(Math.abs(x) - len / 2) < 0.7 ? 0.13 : 0.07, p.h, p.rustic ? 0.07 : 0.05, p.rustic ? T.weathered : T.rose);
  }
  const up = s.part([0, p.h, 0]); // everything on the boards
  if (p.rustic) { rusticGear(kit, s, up, X, Z, p); return; }
  drums(up.part([0.2, 0, -Z + 1.1]));
  amp(kit, up.part([-X + 0.75, 0, -Z + 0.45], 0.25), 0.72, 0.56, T.hot); amp(kit, up.part([-X + 0.75, 0.56, -Z + 0.45], 0.25), 0.72, 0.22, T.cream); amp(kit, up.part([X - 0.8, 0, -Z + 0.45], -0.25), 0.62, 0.92, T.teal);
  for (const [i, x, z, turn] of [[0, -X + 0.7, 0.1, 0.5], [1, X - 0.6, 0.0, -0.5], [2, X - 1.05, -0.25, -0.35]] as const) { const g = up.part([x, 0.05, z], turn); guitar(g.part([0, 0.05, 0]), [T.gold, T.hot, T.teal][i]!); g.limb([[-0.13, -0.04, 0.12, 0.012], [0, 0.32, -0.1, 0.012], [0.13, -0.04, 0.12, 0.012]], 5, T.iron); g.limb([[0, -0.04, -0.24, 0.012], [0, 0.6, -0.08, 0.012]], 5, T.iron); }
  for (const x of [-1.15, 0, 1.15]) mic(up, x, Z - 0.75, x ? 1.42 : 1.5); for (const x of [-0.95, 0.95]) { up.prism([[x - 0.28, 0, Z - 0.42], [x + 0.28, 0, Z - 0.42], [x + 0.28, 0, Z - 0.08], [x - 0.28, 0, Z - 0.08]], [[x - 0.28, 0.32, Z - 0.3], [x + 0.28, 0.32, Z - 0.3], [x + 0.28, 0.06, Z - 0.06], [x - 0.28, 0.06, Z - 0.06]], T.ink); }
  up.box(0, 0, Z - 0.5, 0.42, 0.42, 0.34, T.cream); for (const y of [0.05, 0.18, 0.31]) up.box(0, y, Z - 0.325, 0.46, 0.09, 0.02, T.wood); up.lathe(0, 0.42, Z - 0.5, [[0.1, 0], [0.12, 0.16], [0.11, 0.16], [0.09, 0.01]], 12, T.frost); for (const i of range(5)) up.box(Math.sin(i * 2) * 0.05, 0.45 + i * 0.02, Z - 0.5 + Math.cos(i * 2) * 0.05, 0.1, 0.005, 0.05, T.money, i); // the tip jar rides up front on its own crate
  // Rugs, a pipe of lamps, hung speakers.
  kit.sheet(up, "harlequin", [[1.5, 0.006, -0.9], [-1.5, 0.006, -0.9], [-1.5, 0.006, 0.6], [1.5, 0.006, 0.6]], [0, 1, 0], T.lamplit, up.mesh, [0, 0, 1, 0.5]);
  const pipe = p.ceiling - 0.55; s.limb([[-X, pipe, Z - 0.1, 0.03], [X, pipe, Z - 0.1, 0.03]], 8, T.iron); for (const [i, x] of spread([-X, X], 7).entries()) can(kit, s.part([x, pipe - 0.05, Z - 0.1], Math.PI + (i - 3) * -0.12), 0, 0, 0, [T.hot, T.violet, T.gold, T.hot, T.violet, T.teal, T.hot][i]!);
  for (const e of [-1, 1]) for (const k of range(3)) { const q = s.part([e * (X - 0.35), p.ceiling - 0.85 - k * 0.32, Z - 0.35], e * -0.2); q.taper(0, 0, 0, [0.6, 0.38], [0.6, 0.42], 0.3, T.ink); q.box(0, 0.04, 0.2, 0.52, 0.22, 0.02, T.iron); }
}

/** The corner stage downstairs: drums at the back, a pair of guitars and their black cases, two microphones, a white crate up front with the tip box on
 * it, a red and white oil drum, two big hung stacks, moving lamps on a pipe and a black curtain with the sign on it. */
function rusticGear(kit: Kit, s: Sculpt, up: Sculpt, X: number, Z: number, p: StageSpec): void {
  drums(up.part([-0.55, 0, -Z + 1.05], 0.3)); // +x is the left of the stage as the room sees it
  for (const [x, z, turn, lean] of [[X - 0.75, -Z + 0.35, -0.35, 0.1], [-X + 0.55, -Z + 0.75, 0.7, 0.12]] as const) { const c = up.part([x, 0, z], turn); c.prism([[-0.21, 0, 0.12], [0.21, 0, 0.12], [0.21, 0, -0.06], [-0.21, 0, -0.06]], [[-0.13, 0.62, 0.06 - lean], [0.13, 0.62, 0.06 - lean], [0.13, 0.62, -0.1 - lean], [-0.13, 0.62, -0.1 - lean]], T.ink); c.prism([[-0.13, 0.62, 0.06 - lean], [0.13, 0.62, 0.06 - lean], [0.13, 0.62, -0.1 - lean], [-0.13, 0.62, -0.1 - lean]], [[-0.07, 1.22, -0.02 - lean], [0.07, 1.22, -0.02 - lean], [0.07, 1.22, -0.14 - lean], [-0.07, 1.22, -0.14 - lean]], T.ink); }
  const oil = up.part([X - 0.32, 0, -Z + 0.95]); oil.lathe(0, 0, 0, [[0.27, 0], [0.28, 0.02], [0.28, 0.42]], 16, T.cream); oil.lathe(0, 0.42, 0, [[0.29, 0], [0.28, 0.03], [0.28, 0.42], [0.29, 0.44], [0, 0.445]], 16, T.salsa); kit.block(oil, [-0.28, 0.28], [-0.28, 0.28], 0, 0.9);
  for (const [i, x, z, turn] of [[0, 0.75, -0.25, -0.4], [1, -X + 1.0, -0.2, 0.5]] as const) { const g = up.part([x, 0.05, z], turn); guitar(g.part([0, 0.05, 0]), [T.ink, T.wood][i]!); g.limb([[-0.13, -0.04, 0.12, 0.012], [0, 0.32, -0.1, 0.012], [0.13, -0.04, 0.12, 0.012]], 5, T.ink); g.limb([[0, -0.04, -0.24, 0.012], [0, 0.6, -0.08, 0.012]], 5, T.ink); }
  mic(up, 0.95, Z - 1.1, 1.5); mic(up, -1.05, Z - 1.0, 1.42);
  // Slatted crate with a painted box on it, a second box by the pedals
  const crate = up.part([-0.1, 0, Z - 0.95], -0.12); crate.box(0, 0.02, 0, 0.5, 0.52, 0.4, T.ink); for (const y of [0, 0.19, 0.38]) for (const z of [-0.21, 0.21]) crate.box(0, y, z, 0.56, 0.15, 0.025, T.trim); for (const y of [0, 0.19, 0.38]) for (const x of [-0.27, 0.27]) crate.box(x, y, 0, 0.025, 0.15, 0.42, T.trim); for (const x of [-0.26, 0.26]) for (const z of [-0.2, 0.2]) crate.box(x, 0, z, 0.06, 0.56, 0.06, T.trim); crate.box(0, 0.55, 0, 0.6, 0.03, 0.46, T.trim);
  crate.box(0, 0.58, 0, 0.34, 0.26, 0.24, T.weathered); crate.box(0, 0.63, 0.122, 0.26, 0.14, 0.004, T.ink); for (const [i, x] of [-0.07, 0, 0.07].entries()) crate.box(x, 0.8, 0, 0.07, 0.07, 0.004, T.money, i - 1);
  const box = up.part([-X + 1.15, 0, Z - 0.45], 0.2); box.box(0, 0, 0, 0.34, 0.27, 0.24, T.trim); box.box(0, 0.07, 0.122, 0.26, 0.1, 0.004, T.ink); up.box(-X + 0.62, 0, Z - 0.6, 0.42, 0.06, 0.22, T.ink); for (const [i, c] of [T.salsa, T.gold, T.teal].entries()) up.box(-X + 0.49 + i * 0.13, 0.06, Z - 0.6, 0.09, 0.035, 0.15, c);
  up.limb([[-X + 0.5, 0.012, Z - 0.7, 0.011], [-X + 0.25, 0.012, -0.2, 0.011], [-0.8, 0.012, 0.1, 0.011], [-0.3, 0.012, -Z + 1.6, 0.011]], 4, T.ink);
  // Curtain in folds across the back and round the river end, from the ceiling down to head height over the boards
  const top = p.ceiling, low = 2.45; for (const i of range(38)) s.box(-X + 0.06 + (i * (2 * X - 0.1)) / 37, low, -Z + 0.07 + (i % 2) * 0.05, 0.13, top - low, 0.05, i % 2 ? T.ink : T.plum); for (const i of range(9)) s.box(-X + 0.1 + (i % 2) * 0.05, low, -Z + 0.15 + i * 0.13, 0.05, top - low, 0.13, i % 2 ? T.ink : T.plum);
  // Stacks: three deep black cabinets each, tipping down, chains to the ceiling
  for (const [e, wide, z] of [[1, 0.95, -Z + 0.75], [-1, 1.15, -Z + 1.35]] as const) for (const k of range(3)) { const q = s.part([e * (X - (e > 0 ? 0.62 : 0.5)), top - 0.62 - k * 0.5, z + k * 0.05], e * -0.35); q.taper(0, 0, 0, [wide, 0.6], [wide, 0.68], 0.47, T.ink); q.box(0, 0.05, 0.33, wide - 0.1, 0.36, 0.02, T.iron); q.box(0, 0.2, 0.345, wide - 0.2, 0.04, 0.01, T.ink); if (!k) for (const x of [-0.3, 0.3]) q.limb([[x, 0.47, 0, 0.012], [x, 0.62, 0, 0.012]], 4, T.steel); }
  const pipe = top - 0.42; s.limb([[-X, pipe, Z + 0.35, 0.03], [X, pipe, Z + 0.35, 0.03]], 8, T.iron); for (const [i, x] of spread([-X, X], 7).entries()) can(kit, s.part([x, pipe - 0.05, Z + 0.35], Math.PI + (i - 3) * -0.12), 0, 0, 0, [T.violet, T.hot, T.violet, T.violet, T.hot, T.violet, T.violet][i]!);
}

/** Twelve feet of saguaro in a tiled planter, with a round tufted sofa about it. */
export function bigCactus(kit: Kit, floor: FloorId, x: number, b: number): void {
  const s = kit.at(floor, x, b, "front"), lit = kit.neon(s), ribs = 26, foot = 0.5;
  s.lathe(0, 0, 0, [[0.95, 0], [0.95, 0.46], [0.9, 0.5], [0.82, 0.5], [0, 0.47]], 24, T.teal); for (const i of range(16)) kit.sheet(s, "talavera", ((a: number, c: number): [V, V, V, V] => { const p = (t: number, y: number): V => [Math.sin(t) * 0.955, y, Math.cos(t) * 0.955]; return [p(c, 0.05), p(a, 0.05), p(a, 0.42), p(c, 0.42)]; })((i / 16) * TAU, ((i + 1) / 16) * TAU), [Math.sin(((i + 0.5) / 16) * TAU), 0, Math.cos(((i + 0.5) / 16) * TAU)], WHITE, s.mesh, [0, 0, 0.5, 0.5]);
  const trunk = (ox: number, oz: number, y: number, h: number, r: number): void => s.lathe(ox, y, oz, [[r * 0.9, 0], [r, h * 0.2], [r * 1.02, h * 0.7], [r * 0.86, h * 0.9], [r * 0.45, h * 0.985], [0, h]], ribs, (p) => (Math.round((Math.atan2(p[0] - ox, p[2] - oz) / TAU) * ribs + ribs) % 2 ? T.cactusDeep : T.cactus), 0.84);
  trunk(0, 0, foot, 3.66, 0.34);
  for (const [e, y, h] of [[1, 1.7, 1.55], [-1, 1.25, 1.75]] as const) { s.limb([[e * 0.2, y, 0, 0.17], [e * 0.6, y + 0.03, 0, 0.185], [e * 0.84, y + 0.24, 0, 0.19]], 14, T.cactusDeep); trunk(e * 0.84, 0, y + 0.18, h, 0.2); }
  s.limb([[0, 2.3, 0.2, 0.13], [0.03, 2.33, 0.5, 0.14], [0.03, 2.5, 0.66, 0.14]], 12, T.cactusDeep); trunk(0.03, 0.66, 2.46, 0.9, 0.15);
  for (const [px, py, pz] of [[0, 4.17, 0], [0.84, 3.45, 0], [-0.84, 3.2, 0], [0.03, 3.38, 0.66]] as const) for (const i of range(5)) { const a = (i / 5) * TAU; bloomUp(s, px + Math.sin(a) * 0.13, py - 0.04, pz + Math.cos(a) * 0.13, 0.085, i % 2 ? T.hot : T.gold); }
  for (const i of range(18)) { const t = i / 17, a = t * TAU * 3.5; bead(lit, Math.sin(a) * 0.37, 0.8 + t * 3.0, Math.cos(a) * 0.37, 0.028, 0.04, i % 2 ? T.bulb : T.hot); }
  // The sofa: eight straight benches with their backs to the planter.
  for (const i of range(8)) { const a = ((i + 0.5) / 8) * TAU, side = 0.86; banquette(kit, floor, s.part([Math.sin(a) * 1.0, 0, Math.cos(a) * 1.0], a), side, T.hot, 0.95, true, false); }
  kit.block(s, [-1.3, 1.3], [-0.75, 0.75], 0, 0.48); kit.block(s, [-0.75, 0.75], [-1.3, 1.3], 0, 0.48); kit.block(s, [-1.05, 1.05], [-1.05, 1.05], 0, 0.48); kit.block(s, [-0.6, 0.6], [-0.6, 0.6], 0, 4);
}
function bloomUp(s: Sculpt, x: number, y: number, z: number, r: number, tone: Rgb): void { for (const i of range(6)) { const a = (i / 6) * TAU, b = a + 0.95; s.face([[x, y, z], [x + Math.sin(a) * r, y + r * 0.7, z + Math.cos(a) * r], [x + Math.sin((a + b) / 2) * r * 1.2, y + r, z + Math.cos((a + b) / 2) * r * 1.2], [x + Math.sin(b) * r, y + r * 0.7, z + Math.cos(b) * r]], [x, y - 1, z], shade(tone, i % 2 ? 0.85 : 1)); } }

/** Flat facets over a run of rings, each a little mirror that catches its own light. */
function mirrored(s: Sculpt, rings: readonly (readonly V[])[], cuts: number): void {
  const mid = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], fine: V[][] = [];
  rings.forEach((r, i) => { const next = rings[i + 1]; if (next) for (const k of range(cuts)) fine.push(r.map((p, j) => mid(p, next[j]!, k / cuts))); else fine.push([...r]); });
  for (let i = 1; i < fine.length; i++) { const a = fine[i - 1]!, b = fine[i]!, n = a.length, c = mid(a[0]!, a[n >> 1]!, 0.5); for (const j of range(n)) { const k = Math.sin(i * 91.7 + j * 57.3) * 43758.5, q = k - Math.floor(k), tone: Rgb = q > 0.9 ? [1, 1, 1] : q > 0.8 ? [1, 0.6, 0.8] : q > 0.7 ? [0.75, 0.66, 1] : shade([0.72, 0.76, 0.88], 0.45 + q * 0.75); s.face([a[j]!, a[(j + 1) % n]!, b[(j + 1) % n]!, b[j]!], c, tone); } }
}
/** A saddle covered in little mirrors, hung on chains over the stage well. Nobody rides it. */
export function mirrorSaddle(kit: Kit, floor: FloorId, x: number, b: number, up: number, ceiling: number): void {
  const k = 1.5, s = kit.at(floor, x, b, "front", up).part([0, 0, 0], -0.35, k); // side on to the balcony
  // The seat: arches from the cantle at the back, dipping, then up to the swell in front. [z, half width, crown, how far the sides drop].
  const arch = ([z, half, top, drop]: readonly [number, number, number, number]): V[] => { const over = (i: number, inset: number): V => { const a = Math.PI * (i / 12); return [-Math.cos(a) * half * (1 + 0.12 * (1 - Math.sin(a))) * (1 - inset), top - inset * 0.3 - (1 - Math.sin(a)) * drop, z]; }; return [...range(13).map((i) => over(i, 0)), ...range(13).map((i) => over(12 - i, 0.16))]; };
  mirrored(s, ([[-0.42, 0.24, 0.42, 0.12], [-0.36, 0.27, 0.4, 0.3], [-0.24, 0.27, 0.22, 0.46], [0, 0.26, 0.14, 0.56], [0.2, 0.27, 0.2, 0.5], [0.32, 0.27, 0.34, 0.4], [0.4, 0.2, 0.34, 0.2]] as const).map(arch), 2);
  s.lathe(0, 0.3, 0.36, [[0.045, 0], [0.035, 0.14], [0.05, 0.17], [0.085, 0.2], [0.085, 0.22], [0, 0.24]], 10, T.gold);
  // Skirt, fender and stirrup on each side.
  for (const e of [-1, 1]) {
    const flap = (off: number, w: number, y0: number, y1: number): V[] => [[e * off, y1, -w], [e * off, y1, w], [e * (off + 0.02), (y0 + y1) / 2, w * 1.05], [e * (off + 0.03), y0, w * 0.6], [e * (off + 0.03), y0, -w * 0.6], [e * (off + 0.02), (y0 + y1) / 2, -w * 1.05]];
    const skirt = (off: number): V[] => range(14).map((i) => { const a = (i / 14) * TAU, c = Math.cos(a), d = Math.sin(a); return [e * (off + 0.03 * (1 - c)), -0.36 + c * 0.17 * (c < 0 ? 1.15 : 1), Math.sign(d) * Math.abs(d) ** 0.55 * 0.43]; });
    s.prism(skirt(0.27), skirt(0.3), T.hot); for (const i of range(14)) { const q = skirt(0.305)[i]!; bead(s, q[0] * 1.01, -0.36 + (q[1] + 0.36) * 0.88, q[2] * 0.92, 0.014, 0.014, T.gold); }
    s.prism(flap(0.312, 0.1, -0.84, -0.06), flap(0.336, 0.1, -0.84, -0.06), T.hot); mirrored(s, range(8).map((i): V[] => { const y = -0.12 - i * 0.095; return [[e * 0.34, y, -0.075], [e * 0.352, y, -0.03], [e * 0.352, y, 0.03], [e * 0.34, y, 0.075], [e * 0.335, y, 0]]; }), 1); s.ball(e * 0.35, -0.08, 0, 0.02, 0.05, 0.05, T.gold, 8);
    s.limb(range(13).map((i): [number, number, number, number] => { const a = (i / 12) * TAU; return [e * 0.35, -0.98 + Math.cos(a) * 0.13, Math.sin(a) * 0.1, 0.02]; }), 6, T.gold); s.box(e * 0.35, -1.11, 0, 0.1, 0.03, 0.17, T.gold);
    for (const i of range(9)) s.box(e * 0.33, -0.72 + (i % 2) * 0.02, -0.36 + i * 0.09, 0.008, 0.22, 0.03, i % 2 ? T.hot : T.rose);
  }
  for (const z of [0.34, -0.38]) s.limb([[0, 0.36, z, 0.009], [0, (ceiling - up) / k, 0, 0.009]], 5, T.frost);
}

/** A birdcage big enough for a small table and a large secret, hung over a round booth. */
export function birdcage(kit: Kit, floor: FloorId, x: number, b: number, ceiling: number): void {
  const s = kit.at(floor, x, b, "front"), lit = kit.neon(s), y0 = 2.05, h = 0.9, r = 0.72;
  for (const [y, rr, t] of [[y0, r, 0.03], [y0 + 0.3, r, 0.014], [y0 + h, r, 0.026], [y0 + h + 0.34, r * 0.74, 0.014]] as const) s.limb(ringOf(24, rr, y, t), 6, T.gold);
  for (const i of range(28)) { const a = (i / 28) * TAU, c = Math.sin(a), d = Math.cos(a); s.limb([[c * r, y0, d * r, 0.009], [c * r, y0 + h, d * r, 0.009], [c * r * 0.74, y0 + h + 0.34, d * r * 0.74, 0.009], [c * r * 0.3, y0 + h + 0.56, d * r * 0.3, 0.009], [0, y0 + h + 0.64, 0, 0.009]], 4, T.gold); }
  s.lathe(0, y0 - 0.05, 0, [[r + 0.04, 0], [r + 0.04, 0.05], [0, 0.055]], 24, T.gold); s.ball(0, y0 + h + 0.7, 0, 0.07, 0.07, 0.07, T.gold, 10); s.box(0, y0 + h + 0.72, 0, 0.03, ceiling - y0 - h - 0.72, 0.03, T.gold);
  s.limb([[-0.22, y0 + 0.62, 0, 0.012], [0.22, y0 + 0.62, 0, 0.012]], 6, T.wood); for (const e of [-1, 1]) s.limb([[e * 0.22, y0 + 0.62, 0, 0.006], [0, y0 + h + 0.6, 0, 0.006]], 4, T.gold);
  // One blue bird, in charge.
  s.ball(0.02, y0 + 0.74, 0, 0.075, 0.09, 0.12, T.bird, 10); s.ball(0.02, y0 + 0.86, 0.07, 0.055, 0.055, 0.058, T.bird, 9); s.taper(0.02, y0 + 0.85, 0.14, [0.02, 0.03], [0.004, 0.004], 0.012, T.gold); s.limb([[0.02, y0 + 0.72, -0.08, 0.035], [0.02, y0 + 0.62, -0.27, 0.012]], 6, T.birdDeep); s.ball(0.02, y0 + 0.72, 0.06, 0.05, 0.055, 0.07, T.gold, 8);
  for (const i of range(9)) { const a = (i / 9) * TAU; bloom(s.part([Math.sin(a) * (r + 0.03), y0 + 0.02, Math.cos(a) * (r + 0.03)], a), 0, 0, 0, 0.1, i % 2 ? T.rose : T.cream); } bead(lit, 0, y0 + 0.14, 0, 0.07, 0.09, T.moon);
  // Round booth under it, open toward the door.
  for (const i of range(7)) { const a = Math.PI + ((i - 3) / 9) * TAU; banquette(kit, floor, s.part([Math.sin(a) * 1.75, 0, Math.cos(a) * 1.75], a + Math.PI), 1.18, T.velvet, 1.15); }
  s.lathe(0, 0, 0, [[0.3, 0], [0.3, 0.02], [0.06, 0.06], [0.05, 0.7], [0.55, 0.72], [0.55, 0.76], [0, 0.765]], 20, T.gold); s.lathe(0, 0.768, 0, [[0.52, 0], [0, 0.002]], 20, T.marble); kit.block(s, [-0.45, 0.45], [-0.45, 0.45], 0, 0.76); bead(lit, 0, 0.84, 0, 0.03, 0.05, T.bulb); s.lathe(0, 0.77, 0, [[0.05, 0], [0.055, 0.1], [0.05, 0.1]], 8, T.frost);
}

/** A wall of yellow roses with a swing in front of it. */
export function roseWall(kit: Kit, floor: FloorId, x: number, b: number, face: Face, w: number, h: number, ceiling: number): void {
  const s = kit.at(floor, x, b, face); s.box(0, 0, 0.03, w + 0.2, h + 0.1, 0.06, T.leafDeep);
  const nx = Math.round(w / 0.235), ny = Math.round(h / 0.215); for (const j of range(ny)) for (const i of range(nx)) { const k = Math.sin(i * 12.9 + j * 78.2) * 43758.5, q = k - Math.floor(k), px = -w / 2 + ((i + 0.5 + (j % 2) * 0.4 - 0.2) * w) / nx, py = ((j + 0.5) * h) / ny; bloom(s, px, py, 0.05 + q * 0.03, 0.115 + q * 0.03, q > 0.93 ? T.hot : q > 0.8 ? T.cream : shade(T.yellowRose, 0.9 + q * 0.15)); }
  for (const e of [-1, 1]) { s.box(e * (w / 2 + 0.1), 0, 0.08, 0.12, h + 0.12, 0.16, T.gold); s.limb([[e * 0.72, 0.52, 1.0, 0.018], [e * 0.72, ceiling, 1.0, 0.018]], 6, T.gold); for (const i of range(9)) bloom(s.part([e * 0.72, 0.8 + i * 0.24, 1.0], i), 0, 0, 0.02, 0.07, i % 2 ? T.rose : T.cream); } s.box(0, h + 0.05, 0.08, w + 0.32, 0.12, 0.16, T.gold);
  s.box(0, 0.44, 1.0, 1.56, 0.06, 0.46, T.rose); channels(s.part([0, 0, 0]), -0.76, 0.76, 0.5, 0.05, 1.18, T.hot, 0.15, 0.03); s.box(0, 0.5, 1.0, 1.5, 0.05, 0.42, T.hot); for (const x2 of [-0.36, 0.36]) kit.seat(floor, s, x2, 1.0, 0.55, "bench", 0); kit.block(s, [-w / 2 - 0.1, w / 2 + 0.1], [0, 0.18], 0, h);
  s.box(0, h + 0.3, 0.05, 2.75, 1.0, 0.06, T.ink); kit.card(s, "margarita", 0, h + 0.33, 0.085, 2.64, 0.96);
}

/** An outfit with nobody in it, on a tailor's stand. kind picks the cut. */
export function outfit(s: Sculpt, k: number): void {
  const tone = [T.hot, T.cream, T.teal, T.gold, T.bird, T.rose][k % 6]!, fringe = [T.gold, T.rose, T.cream, T.hot, T.crystal, T.plum][k % 6]!;
  s.lathe(0, 0, 0, [[0.2, 0], [0.2, 0.02], [0.03, 0.05], [0.02, 0.7]], 12, T.gold); s.stack([[0.98, 0.15, 0.105], [1.1, 0.125, 0.09], [1.26, 0.165, 0.115], [1.4, 0.175, 0.11], [1.48, 0.1, 0.075], [1.53, 0.045, 0.045]], 14, tone); s.ball(0, 1.56, 0, 0.035, 0.035, 0.035, T.gold, 8);
  const long = k % 3 === 0; s.lathe(0, long ? 0.12 : 0.55, 0, [[long ? 0.4 : 0.33, 0], [long ? 0.28 : 0.27, 0.22], [0.15, long ? 0.88 : 0.45]], 22, (p) => (Math.round(Math.atan2(p[0], p[2]) * 3.5) % 2 ? tone : shade(tone, 0.82)), 0.93);
  for (const e of [-1, 1]) { s.limb([[e * 0.16, 1.4, 0, 0.055], [e * 0.25, 1.22, 0.02, 0.05], [e * 0.27, 1.0, 0.06, 0.045]], 8, tone); for (const i of range(9)) s.box(e * (0.2 + i * 0.008), 1.28 - i * 0.034, -0.05, 0.012, 0.2, 0.01, fringe); }
  for (const i of range(20)) { const a = (i / 20) * TAU; s.box(Math.sin(a) * 0.17, 1.12, Math.cos(a) * 0.12, 0.014, 0.17, 0.008, fringe, a); } s.box(0, 0.98, 0, 0.32, 0.05, 0.23, T.gold);
}
export function cowboyBoot(s: Sculpt, tone: Rgb, trim: Rgb): void {
  s.stack([[0, 0.05, 0.13, 0, 0.045], [0.05, 0.05, 0.13, 0, 0.045], [0.09, 0.045, 0.1, 0, 0.02], [0.14, 0.042, 0.06, 0, -0.025], [0.24, 0.05, 0.062, 0, -0.03], [0.36, 0.062, 0.07, 0, -0.03]], 8, tone); s.box(0, -0.045, -0.05, 0.07, 0.05, 0.07, trim); s.box(0, -0.012, 0.06, 0.09, 0.015, 0.22, trim); s.lathe(0, 0.33, -0.03, [[0.069, 0], [0.071, 0.035]], 10, trim); s.box(0.05, 0.18, -0.03, 0.012, 0.09, 0.05, trim);
}
export function cowboyHat(s: Sculpt, tone: Rgb, band: Rgb): void { s.stack([[0, 0.2, 0.17], [0.012, 0.2, 0.17], [0.014, 0.1, 0.085]], 12, tone); s.stack([[0.01, 0.1, 0.085], [0.08, 0.092, 0.078], [0.13, 0.075, 0.062], [0.115, 0.03, 0.05]], 10, tone); s.lathe(0, 0.014, 0, [[0.104, 0], [0.101, 0.022]], 10, band); for (const e of [-1, 1]) s.ball(e * 0.185, 0.03, 0, 0.03, 0.03, 0.11, tone, 5); }

/** The wardrobe museum: outfits in glass cases, boots in rows, a wall of guitars. */
export function museum(kit: Kit, floor: FloorId, r: Rect): void {
  const lit = kit.bright, mid = (r.x[0] + r.x[1]) / 2;
  for (const [i, b] of [12.6, 14.6, 16.6, 18.6].entries()) { // cases down the left wall
    const s = kit.at(floor, r.x[0] + 0.62, b, "right"); s.box(0, 0, 0, 1.3, 0.22, 1.0, T.plum); s.box(0, 0.22, 0, 1.24, 0.02, 0.94, T.velvet); outfit(s.part([0, 0.24, 0], 0.2), i); for (const [x, z] of [[-0.62, -0.47], [0.62, -0.47], [-0.62, 0.47], [0.62, 0.47]] as const) s.box(x, 0.22, z, 0.035, 2.0, 0.035, T.gold); s.box(0, 2.2, 0, 1.3, 0.08, 1.0, T.gold);
    kit.into(lit, s).box(0, 2.18, 0, 1.1, 0.02, 0.1, T.bulb); const g = kit.into(kit.clear, s); g.face([[-0.6, 0.24, 0.47], [0.6, 0.24, 0.47], [0.6, 2.18, 0.47], [-0.6, 2.18, 0.47]], [0, 1, 0], WHITE); kit.block(s, [-0.65, 0.65], [-0.6, 0.5], 0, 2.25);
  }
  const wall = kit.at(floor, 7.55, r.b[1], "front"); // guitars either side of the way through
  for (const [i, x] of [-0.62, -0.2, 0.22, 0.62].entries()) guitar(wall.part([x, 1.25, 0.1]), [T.hot, T.gold, T.teal, T.cream][i]!); const w2 = kit.at(floor, 1.6, r.b[1], "front"); for (const [i, x] of [-0.85, -0.42, 0, 0.42, 0.85].entries()) guitar(w2.part([x, 1.25, 0.1]), [T.cream, T.hot, T.bird, T.gold, T.rose][i]!);
  for (const [i, y] of [0.25, 0.8, 1.35, 1.9].entries()) { const s = kit.at(floor, r.x[1], 16.2, "left"); s.box(0, y - 0.05, 0.2, 2.6, 0.035, 0.36, T.wood); for (const [k, x] of spread([-1.25, 1.25], 6).entries()) for (const e of [-0.065, 0.065]) cowboyBoot(s.part([x + e, y + 0.045, 0.2], 0.12), [T.hot, T.cream, T.teal, T.wood, T.gold, T.rose, T.bird][(k + i * 2) % 7]!, [T.gold, T.rose, T.cream][(k + i) % 3]!); if (i === 0) { kit.block(s, [-1.3, 1.3], [0, 0.4], 0, 2.2); for (const e of [-1.3, 1.3]) s.box(e, 0, 0.2, 0.05, 2.35, 0.38, T.rose); } }
  const big = kit.at(floor, mid + 0.4, 12.5, "front"); big.lathe(0, 0, 0, [[0.85, 0], [0.85, 0.2], [0.8, 0.24], [0, 0.245]], 24, T.gold); cowboyBoot(big.part([-0.1, 0.52, -0.1], 0.9, 5.2), T.hot, T.gold); kit.block(big, [-0.6, 0.6], [-0.6, 0.6], 0, 2.4); // for photos. It fits nobody
  for (const e of [-1, 1]) bloom(big.part([-0.1 + e * 0.02, 1.6, -0.1], 0.9 + (e * Math.PI) / 2), 0.15, 0, 0.26, 0.17, T.yellowRose);
  for (const e of [-1, 1]) { const seat = kit.at(floor, mid + e * 1.5, 17.6, e < 0 ? "right" : "left"); seat.box(0, 0, 0, 1.5, 0.36, 0.5, T.plum); channels(seat, -0.75, 0.75, 0.05, 0.3, 0.25, T.hot); seat.box(0, 0.36, 0, 1.54, 0.1, 0.54, T.hot); kit.block(seat, [-0.75, 0.75], [-0.27, 0.27], 0, 0.46); for (const q of [-0.36, 0.36]) kit.seat(floor, seat, q, 0, 0.47, "bench"); }
  // A plinth in the middle with the one hat that started it all.
  const p = kit.at(floor, mid, 15.4, "front"); p.box(0, 0, 0, 0.7, 0.9, 0.7, T.rose); p.box(0, 0.9, 0, 0.78, 0.05, 0.78, T.gold); cowboyHat(p.part([0, 0.98, 0], 0.4, 1.3), T.cream, T.hot); for (const [x, z] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]] as const) p.box(x, 0.95, z, 0.02, 0.55, 0.02, T.gold); p.box(0, 1.5, 0, 0.74, 0.03, 0.74, T.gold); kit.block(p, [-0.38, 0.38], [-0.38, 0.38], 0, 1.5);
}

/** The shop at the back of the street floor. */
export function shop(kit: Kit, floor: FloorId): void {
  const wall = kit.at(floor, 16.85, 29.4, "left"); // hats and shirts down the long wall
  for (const [j, y] of [1.95, 2.35].entries()) { wall.box(0, y - 0.03, 0.2, 5.2, 0.03, 0.4, T.wood); for (const [i, x] of spread([-2.6, 2.6], 11).entries()) cowboyHat(wall.part([x, y, 0.2], 0.2), [T.hot, T.cream, T.rose, T.teal, T.gold, T.ink][(i + j) % 6]!, [T.gold, T.hot][i % 2]!); }
  wall.limb([[-2.6, 1.62, 0.32, 0.016], [2.6, 1.62, 0.32, 0.016]], 6, T.gold); for (const [i, x] of spread([-2.6, 2.6], 26).entries()) { const t = wall.part([x, 0.86, 0.32], Math.PI / 2 - 0.35); kit.banner(t, "tee", 0, 0, 0, 0.62, 0.7, [T.cream, T.rose, T.hot, T.frost, T.gold][i % 5]!, t.mesh); }
  wall.box(0, 0, 0.25, 5.2, 0.5, 0.45, T.rose); for (const [i, x] of spread([-2.5, 2.5], 12).entries()) for (const e of [-0.07, 0.07]) cowboyBoot(wall.part([x + e, 0.55, 0.28], 0.1), [T.hot, T.wood, T.cream, T.teal][i % 4]!, T.gold); kit.block(wall, [-2.6, 2.6], [0, 0.5], 0, 2.2);
  wall.box(0, 2.72, 0.05, 1.78, 0.8, 0.06, T.ink); kit.card(wall, "tienda", 0, 2.76, 0.085, 1.7, 0.73);
  const till = kit.at(floor, 14.5, 32.0, "front"); till.box(0, 0, 0, 1.3, 0.95, 0.5, T.hot); channels(till, -0.65, 0.65, 0.1, 0.8, 0.25, T.hot); till.box(0, 0.95, 0, 1.4, 0.05, 0.62, T.marble); till.box(-0.3, 1.0, 0, 0.32, 0.2, 0.3, T.gold); for (const i of range(9)) bottle(till, 0.05 + (i % 5) * 0.1, 1.0, -0.12 + Math.floor(i / 5) * 0.14, i + 40); kit.block(till, [-0.7, 0.7], [-0.3, 0.32], 0, 1.0);
  const sauce = kit.at(floor, 14.75, 32.7, "front"); for (const [j, y] of [1.5, 1.85, 2.2].entries()) { sauce.box(0, y - 0.03, 0.1, 1.9, 0.03, 0.2, T.wood); for (const [i, x] of spread([-0.95, 0.95], 17).entries()) bottle(sauce.part([x, y, 0.1], 0, 0.8), 0, 0, 0, i * 3 + j * 50 + 2); } framed(kit, sauce, "shelf", 0, 2.72, 1.7, 0.63);
}

/** Restroom: a tiled room with stalls on one side and sinks under a lit mirror on the other. */
/** Stalls along one wall of a room: its low x side, or the other when they face left. */
export function restroom(kit: Kit, floor: FloorId, r: Rect, stalls: number, tone: Rgb, face: "left" | "right" = "right"): void {
  const s = kit.at(floor, r.x[face === "right" ? 0 : 1], (r.b[0] + r.b[1]) / 2, face), len = r.b[1] - r.b[0], w = Math.min(1.0, len / stalls), start = -(stalls * w) / 2;
  for (const i of range(stalls)) { const x = start + (i + 0.5) * w; s.lathe(x, 0, 0.45, [[0.13, 0], [0.11, 0.1], [0.19, 0.36], [0.2, 0.41], [0.12, 0.42], [0.08, 0.2]], 14, T.porcelain); s.box(x, 0.36, 0.14, 0.4, 0.42, 0.2, T.porcelain); kit.seat(floor, s, x, 0.45, 0.42, "toilet", 0, true); kit.block(s, [x - 0.2, x + 0.2], [0, 0.62], 0, 0.42); }
  for (const i of range(stalls + 1)) { const x = start + i * w; s.box(x, 0.15, 0.7, 0.04, 1.9, 1.4, tone); kit.block(s, [x - 0.03, x + 0.03], [0, 1.4], 0, 2.05); } s.box(0, 2.05, 1.38, stalls * w, 0.06, 0.05, T.gold);
  for (const i of range(stalls)) { const door = s.part([start + i * w + 0.04, 0, 1.4], -0.9 - (i % 2) * 0.35); door.box(0.42, 0.2, 0, 0.8, 1.75, 0.03, shade(tone, 1.15)); door.ball(0.72, 1.05, 0.03, 0.025, 0.025, 0.025, T.gold, 6); } // left ajar, so you can walk in
}
export function sinks(kit: Kit, floor: FloorId, x: number, b: number, face: Face, len: number, art: Parameters<Kit["card"]>[1]): void {
  const s = kit.at(floor, x, b, face), lit = kit.neon(s); s.box(0, 0.78, 0.26, len, 0.08, 0.52, T.marble); s.box(0, 0.2, 0.22, len - 0.1, 0.58, 0.4, T.rose); for (const x2 of spread([-len / 2, len / 2], Math.max(1, Math.round(len / 0.9)))) { s.lathe(x2, 0.86, 0.28, [[0.1, 0], [0.19, 0.09], [0.18, 0.09], [0.06, 0.01]], 14, T.teal); s.limb([[x2, 0.86, 0.06, 0.018], [x2, 1.1, 0.08, 0.018], [x2, 1.1, 0.2, 0.014]], 6, T.gold); s.stack([[1.24, 0.24, 0.012, x2, 0.03], [1.6, 0.34, 0.014, x2, 0.03], [1.96, 0.24, 0.012, x2, 0.03]], 16, T.mirror); for (const i of range(10)) { const a = (i / 10) * TAU; bead(lit, x2 + Math.sin(a) * 0.4, 1.6 + Math.cos(a) * 0.46, 0.05, 0.034, 0.034, T.bulb); } }
  kit.block(s, [-len / 2, len / 2], [0, 0.52], 0, 0.86); framed(kit, s, art, 0, 2.3, 0.7, 0.42);
}

/** The kitchen behind the pass: a griddle, a tortilla press, too many peppers. */
export function kitchen(kit: Kit, floor: FloorId, r: Rect): void {
  const back = kit.at(floor, (r.x[0] + r.x[1]) / 2, r.b[1], "front"), w = r.x[1] - r.x[0] - 0.2, lit = kit.neon(back); back.box(0, 0, 0.35, w, 0.9, 0.7, T.steel); back.box(0, 0.9, 0.35, w, 0.03, 0.72, T.ink); back.prism([[-w / 2, 1.95, 0], [w / 2, 1.95, 0], [w / 2, 1.95, 0.8], [-w / 2, 1.95, 0.8]], [[-w / 2, 2.5, 0], [w / 2, 2.5, 0], [w / 2, 2.5, 0.35], [-w / 2, 2.5, 0.35]], T.steel); lit.box(0, 1.94, 0.45, w * 0.7, 0.01, 0.1, T.bulb);
  for (const [i, x] of spread([-w / 2, w / 2], 4).entries()) { back.lathe(x, 0.93, 0.4, [[0.16, 0], [0.17, 0.16 + (i % 2) * 0.12], [0.15, 0.16 + (i % 2) * 0.12], [0, 0.05]], 14, i % 2 ? T.teal : T.steel); lit.lathe(x, 0.915, 0.4, [[0.18, 0], [0.18, 0.012]], 12, [1, 0.45, 0.15]); } kit.block(back, [-w / 2, w / 2], [0, 0.72], 0, 0.95);
  for (const [i, x] of spread([-w / 2 + 0.2, w / 2 - 0.2], 7).entries()) { back.limb([[x, 1.93, 0.72, 0.008], [x, 1.8, 0.72, 0.008]], 4, T.iron); back.lathe(x, 1.5, 0.72, [[0.03, 0], [0.1 - (i % 3) * 0.02, 0.01], [0.11 - (i % 3) * 0.02, 0.05]], 10, i % 2 ? T.copper : T.steel); back.box(x, 1.55, 0.72, 0.025, 0.27, 0.012, T.iron); }
  for (const [i, q] of [29.7, 30.5, 31.3].entries()) { const rope = kit.at(floor, r.x[0], q, "right"); for (const k of range(16)) { const a = k * 2.4; rope.limb([[Math.sin(a) * 0.03, 2.35 - k * 0.055, 0.08 + Math.cos(a) * 0.03, 0.018], [Math.sin(a) * 0.09, 2.24 - k * 0.055, 0.1 + Math.cos(a) * 0.07, 0.004]], 4, (k + i) % 4 ? T.salsa : T.chip); } } // strings of dried peppers
  const island = kit.at(floor, (r.x[0] + r.x[1]) / 2 + 0.75, (r.b[0] + r.b[1]) / 2 + 0.15, "right"); island.box(0, 0.82, 0, 1.0, 0.06, 0.8, T.wood); for (const [x, z] of [[-0.45, -0.35], [0.45, -0.35], [-0.45, 0.35], [0.45, 0.35]] as const) island.box(x, 0, z, 0.06, 0.82, 0.06, T.steel); island.lathe(-0.2, 0.88, 0, [[0.16, 0], [0.16, 0.03], [0, 0.03]], 14, T.iron); for (const k of range(9)) island.lathe(0.22, 0.88 + k * 0.012, 0.1, [[0.12, 0], [0.12, 0.009], [0, 0.01]], 12, k % 2 ? T.chip : T.cream); for (const k of range(6)) island.ball(-0.32 + k * 0.05, 0.92, -0.24 + (k % 2) * 0.05, 0.035, 0.035, 0.035, k % 3 ? T.lime : T.salsa, 6); kit.block(island, [-0.5, 0.5], [-0.4, 0.4], 0, 0.9);
  const pass = kit.at(floor, 1.7, r.b[0], "back"); pass.box(0, 0, 0.3, 2.3, 1.0, 0.5, T.steel); for (const [i, x] of spread([-1, 1], 4).entries()) { pass.lathe(x, 1.0, 0.25, [[0.09, 0], [0.14, 0.015], [0, 0.012]], 12, T.cream); pass.box(x, 1.015, 0.25, 0.13, 0.05, 0.08, i % 2 ? T.chip : T.salsa); } kit.block(pass, [-1.15, 1.15], [0, 0.55], 0, 1.0);
}

/** Pool, on pink felt. */
export function poolTable(kit: Kit, floor: FloorId, x: number, b: number): void {
  const s = kit.at(floor, x, b, "right"), L = 2.5, W = 1.4;
  s.box(0, 0.62, 0, L, 0.16, W, T.wood); s.box(0, 0.78, 0, L - 0.2, 0.02, W - 0.2, T.hot); for (const e of [-1, 1]) { s.box(0, 0.78, (e * (W - 0.12)) / 2, L, 0.07, 0.13, T.wood); s.box((e * (L - 0.12)) / 2, 0.78, 0, 0.13, 0.07, W, T.wood); for (const px of [-1, 0, 1]) s.lathe((px * (L - 0.2)) / 2, 0.852, (e * (W - 0.2)) / 2, [[0.062, 0], [0, 0.002]], 10, T.ink); for (const z of [-1, 1]) s.lathe(e * (L / 2 - 0.25), 0, z * (W / 2 - 0.22), [[0.09, 0], [0.06, 0.1], [0.12, 0.45], [0.1, 0.62]], 10, T.gold); }
  const tones = [T.gold, T.teal, T.salsa, T.violet, T.lime, T.ink, T.bird]; for (const [i, [bx, bz]] of ([[0.5, 0], [0.56, 0.035], [0.56, -0.035], [0.62, 0.07], [0.62, 0], [0.62, -0.07], [-0.2, 0.3], [-0.7, -0.05], [0.1, -0.4]] as const).entries()) s.ball(bx, 0.83, bz, 0.032, 0.032, 0.032, i === 7 ? T.cream : tones[i % tones.length]!, 7);
  s.limb([[-0.8, 0.87, -0.1, 0.01], [-1.75, 0.98, -0.35, 0.016]], 5, T.wood); kit.block(s, [-L / 2, L / 2], [-W / 2, W / 2], 0, 0.86);
}
/** Yee-haw in quarters: a jukebox for the rear hall. */
export function jukebox(kit: Kit, floor: FloorId, x: number, b: number, face: Face): void {
  const s = kit.at(floor, x, b, face), lit = kit.neon(s), arch = (z: number, r: number, y: number): V[] => [[-r, 0.05, z], ...range(11).map((i): V => [-Math.cos((i / 10) * Math.PI) * r, y + Math.sin((i / 10) * Math.PI) * r, z]), [r, 0.05, z]];
  s.prism(arch(0.05, 0.45, 1.0), arch(0.55, 0.45, 1.0), T.wood); lit.limb(range(13).map((i): [number, number, number, number] => (i === 0 ? [-0.39, 0.15, 0.57, 0.03] : i === 12 ? [0.39, 0.15, 0.57, 0.03] : [-Math.cos(((i - 1) / 10) * Math.PI) * 0.39, 1.0 + Math.sin(((i - 1) / 10) * Math.PI) * 0.39, 0.57, 0.03])), 8, T.hot); lit.limb(range(11).map((i): [number, number, number, number] => [-Math.cos((i / 10) * Math.PI) * 0.3, 1.0 + Math.sin((i / 10) * Math.PI) * 0.3, 0.57, 0.02]), 7, T.gold);
  s.box(0, 0.72, 0.56, 0.62, 0.26, 0.03, T.cream); for (const i of range(6)) s.box(-0.2 + (i % 2) * 0.4, 0.75 + Math.floor(i / 2) * 0.07, 0.578, 0.3, 0.04, 0.006, i % 2 ? T.hot : T.teal); s.lathe(0, 1.0, 0.45, [[0.24, 0], [0.24, 0.012], [0, 0.014]], 16, T.ink); channels(s, -0.32, 0.32, 0.14, 0.5, 0.55, T.gold, 0.08, 0.025); kit.block(s, [-0.46, 0.46], [0, 0.6], 0, 1.4);
}
