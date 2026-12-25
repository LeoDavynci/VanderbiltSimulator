// The stalls: a tiled counter with food behind glass, a menu over the back counter, a sign with a striped valance, and the thing itself on top, far too big.
import { STALL, STALLS, type Food, type Stall } from "../../../shared/foodHallPlan";
import { emptyMesh, vert, type V } from "../buildingGeometry";
import { bar, bead, range, spread } from "../casaRosa/kit";
import { mixRgb, Sculpt, shade, type Rgb } from "../sculptKit";
import { item, ON_EDGE, STANDS } from "./food";
import { F, roll, T, WHITE, type Kit } from "./kit";
import { LOOKS } from "./print";

export const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as unknown as Rgb;

/** What stands on the back counter: ovens, fryers, urns, a smoker. */
function machine(kit: Kit, s: Sculpt, food: Food): void {
  const lit = kit.neon(s), box = (x: number, w: number, h: number, d: number, tone: Rgb = T.steel): void => { s.box(x, 0.94, 0.12 + d / 2, w, h, d, tone); };
  if (food === "pizza") { s.lathe(-1.1, 0.94, 0.52, [[0.5, 0], [0.5, 0.2], [0.42, 0.42], [0.22, 0.58], [0, 0.62]], 14, T.red); s.box(-1.1, 1.04, 0.98, 0.44, 0.22, 0.12, T.iron); lit.box(-1.1, 1.07, 1.045, 0.34, 0.14, 0.01, T.hot); s.limb([[-1.1, 1.5, 0.45, 0.07], [-1.1, 2.5, 0.45, 0.07]], 8, T.steel); }
  else if (food === "barbecue") { s.limb([[-1.75, 1.2, 0.45, 0.02], [-1.72, 1.2, 0.45, 0.3], [-0.42, 1.2, 0.45, 0.3], [-0.39, 1.2, 0.45, 0.02]], 14, T.iron); s.limb([[-0.6, 1.4, 0.45, 0.06], [-0.6, 2.4, 0.45, 0.06]], 8, T.iron); lit.box(-1.1, 1.02, 0.745, 0.5, 0.06, 0.02, T.hot); s.box(-1.1, 1.32, 0.77, 0.5, 0.03, 0.04, T.oak); }
  else if (food === "popcorn") { s.box(-1.1, 0.94, 0.45, 0.8, 0.12, 0.6, T.red); s.box(-1.1, 1.72, 0.45, 0.8, 0.12, 0.6, T.red); for (const x of [-1.48, -0.72]) for (const z of [0.18, 0.72]) bar(s, x, 1.06, z, 0.03, 0.66, 0.03, T.yellow); for (const i of range(40)) bead(s, -1.44 + roll(i) * 0.68, 1.1 + roll(i, 2) * 0.22, 0.22 + roll(i, 3) * 0.48, 0.035, 0.03, T.milk); lit.box(-1.1, 1.7, 0.45, 0.6, 0.02, 0.4, T.bulb); }
  else if (food === "coffee" || food === "lemonade") { const c = food === "coffee"; box(-1.1, 0.9, 0.46, 0.5, c ? T.steel : T.yellow); for (const x of [-1.35, -1.1, -0.85]) { s.box(x, 1.1, 0.66, 0.06, 0.05, 0.14, T.iron); s.lathe(x, 0.98, 0.7, [[0.03, 0], [0.036, 0.07]], 8, T.white); } if (!c) for (const i of range(9)) bead(s, -1.4 + (i % 5) * 0.15, 1.44 + Math.floor(i / 5) * 0.09, 0.34, 0.06, 0.05, T.yellow); else s.lathe(-1.1, 1.4, 0.36, [[0.14, 0], [0.1, 0.1], [0, 0.2]], 10, T.orange); }
  else { box(-1.45, 0.7, 0.42, 0.5); for (const x of [-1.62, -1.28]) { s.box(x, 1.12, 0.63, 0.24, 0.18, 0.02, T.iron); lit.box(x, 1.31, 0.635, 0.05, 0.03, 0.015, T.neonRed); } s.lathe(-0.72, 0.94, 0.4, [[0.2, 0], [0.2, 0.3], [0.21, 0.31]], 12, T.steel); s.lathe(-0.72, 1.24, 0.4, [[0.21, 0], [0.12, 0.06], [0, 0.07]], 12, shade(T.steel, 1.1)); }
  box(0.5, 0.9, 0.3, 0.44, shade(T.steel, 0.8)); for (const x of spread([0.1, 0.9], 4)) s.lathe(x, 1.25, 0.34, [[0.07, 0], [0.09, 0.05], [0.085, 0.05]], 8, T.white);
  for (const x of spread([1.25, 2.2], 5)) s.lathe(x, 0.94, 0.35, [[0.05, 0], [0.05, 0.2], [0.02, 0.25], [0.02, 0.3]], 7, [T.chili, T.yellow, T.lettuce, T.toast, T.milk][Math.round(x * 5) % 5]!);
}

export function buildStall(kit: Kit, stall: Stall, n: number): void {
  const s = kit.at(stall.floor, stall.x, stall.b, stall.face), lit = kit.neon(s), look = LOOKS[stall.food], main = rgb(look.bg), pop = rgb(look.pop), W = STALL.width, half = W / 2, D = STALL.depth, tall = stall.floor === 2, head = 2.62;
  // Shell: side walls, tiled back, floor mat
  for (const e of [-1, 1]) { s.box(e * (half - 0.05), 0, 1.4, 0.1, head, 2.8, mixRgb(main, T.night, 0.35)); s.box(e * (half - 0.05), head, 1.75, 0.1, 0.86, 3.5, main); }
  kit.tiled(s, "subway", [-half + 0.1, half - 0.1], [0, 1.62], 0.03, F.repeat.subway, mixRgb(pop, WHITE, 0.55)); s.box(0, 1.62, 0.04, W - 0.2, 1.86, 0.06, mixRgb(main, T.night, 0.2));
  kit.card(s, `menu${n}`, 0, 1.66, 0.085, 4.0, 0.94);
  // Back counter and what cooks on it
  s.box(0, 0, 0.42, W - 0.2, 0.9, 0.72, shade(T.steel, 0.72)); s.box(0, 0.9, 0.44, W - 0.2, 0.04, 0.78, T.steel); for (const x of spread([-half + 0.2, half - 0.2], 5)) { s.box(x, 0.14, 0.785, 0.78, 0.66, 0.02, T.steel); s.box(x, 0.68, 0.81, 0.4, 0.025, 0.03, T.iron); } machine(kit, s, stall.food);
  // Counter
  const z0 = D - STALL.serving, h = STALL.counter, zc = D - STALL.serving / 2; s.box(0, 0, zc - 0.03, W - 0.1, h - 0.05, STALL.serving - 0.08, mixRgb(main, T.night, 0.25)); kit.tiled(s, "subway", [-half + 0.05, half - 0.05], [0.12, h - 0.06], D - 0.06, F.repeat.subway, mixRgb(main, WHITE, 0.22)); s.box(0, 0, D - 0.05, W - 0.1, 0.12, 0.03, T.iron);
  s.box(0, h - 0.05, zc, W, 0.055, STALL.serving + 0.06, n % 3 ? T.oak : T.marble); lit.box(0, h - 0.075, D - 0.02, W - 0.2, 0.02, 0.02, T.bulb);
  // Glass, and lunch behind it
  const g0 = -half + 0.3, g1 = 0.75; kit.into(kit.floors[stall.floor].glass, s).face([[g0, h, D - 0.16], [g1, h, D - 0.16], [g1, h + 0.42, D - 0.3], [g0, h + 0.42, D - 0.3]], [0, h, 0], WHITE); s.box((g0 + g1) / 2, h + 0.42, D - 0.42, g1 - g0, 0.02, 0.28, T.steel); for (const x of [g0, g1]) for (const z of [D - 0.3, D - 0.54]) bar(s, x, h, z, 0.022, 0.42, 0.022, T.steel); lit.box((g0 + g1) / 2, h + 0.4, D - 0.42, g1 - g0 - 0.1, 0.018, 0.05, T.bulb);
  for (const i of range(7)) for (const k of range(2)) { const x = g0 + 0.2 + i * 0.37, z = z0 + 0.13 + k * 0.23; if (STANDS.has(stall.food) || (i + k) % 5 !== 4) item(s.part([x, h + 0.02 + (1 - k) * 0.06, z], 0.4 * (roll(i, n + k) - 0.5), 1.02), stall.food); if (!k) s.box(x, h, z, 0.34, 0.065, 0.2, T.tray); }
  // Pay here
  s.box(1.5, h, zc - 0.05, 0.3, 0.02, 0.24, T.iron); s.prism([[1.36, h + 0.02, zc - 0.1], [1.64, h + 0.02, zc - 0.1], [1.64, h + 0.02, zc - 0.07], [1.36, h + 0.02, zc - 0.07]], [[1.36, h + 0.24, zc - 0.02], [1.64, h + 0.24, zc - 0.02], [1.64, h + 0.24, zc + 0.01], [1.36, h + 0.24, zc + 0.01]], T.iron); lit.face([[1.38, h + 0.04, zc - 0.115], [1.62, h + 0.04, zc - 0.115], [1.62, h + 0.22, zc - 0.04], [1.38, h + 0.22, zc - 0.04]], [1.5, h, zc + 1], [0.7, 0.86, 1]);
  s.lathe(2.05, h, zc, [[0.06, 0], [0.065, 0.16], [0.06, 0.17]], 10, T.glass); for (const i of range(4)) s.box(2.04 + 0.02 * (i % 2), h + 0.02 + i * 0.03, zc, 0.07, 0.01, 0.04, [0.45, 0.62, 0.42], i); for (const [i, x] of [1.1, 1.2].entries()) s.lathe(x, h, zc + 0.08, [[0.025, 0], [0.025, 0.13], [0.008, 0.18]], 7, i ? T.yellow : T.red);
  // The sign, its striped valance, lamps under it, and the big one on top
  s.box(0, head, D - 0.34, W, 0.92, 0.3, main); kit.card(s, `sign${n}`, 0, head + 0.03, D - 0.185, W - 0.14, 0.86); s.box(0, head + 0.92, D - 0.34, W + 0.04, 0.05, 0.36, T.bronze); s.box(0, head, 1.6, W - 0.2, 0.06, 2.6, mixRgb(main, T.night, 0.55));
  const cuts = 14, cw = W / cuts; for (const i of range(cuts)) { const x = -half + (i + 0.5) * cw, foot = range(5).map((k): V => [x + (Math.cos((k / 4) * Math.PI) * cw) / 2, head - 0.2 - Math.sin((k / 4) * Math.PI) * 0.09, D - 0.08]); for (const e of [-1, 1]) s.face([[x - cw / 2, head + 0.02, D - 0.17], [x + cw / 2, head + 0.02, D - 0.17], ...foot], [x, head - 0.1, D - 0.1 - e], i % 2 ? T.white : main); }
  for (const x of [-1.6, 0, 1.6]) { s.lathe(x, head - 0.24, zc - 0.2, [[0.13, 0], [0.05, 0.12], [0.02, 0.24]], 10, T.iron); bead(lit, x, head - 0.235, zc - 0.2, 0.06, 0.05, T.bulb); }
  const big = tall ? 7 : 5.2, base = s.part([0, head + 0.97, D - 0.36], 0, big); s.box(0, head + 0.97, D - 0.36, 1.0, 0.05, 0.34, T.iron);
  if (ON_EDGE.has(stall.food)) onEdge(base, stall.food); else item(base.part([0, 0.008, 0]), stall.food);
  kit.block(s, [-half, half], [0, D], 0, head + 0.9);
}
/** The big one standing on its edge with its top to the aisle: modelled lying down, then turned a quarter. */
function onEdge(s: Sculpt, food: Food): void {
  const flat = emptyMesh(), at = s.part([0, 0.11, 0]), o = at.point([0, 0, 0]); item(new Sculpt(flat, [0, 0, 0]), food);
  const first = s.mesh.positions.length / 3, turned = (a: readonly number[], i: number): V => [a[i]!, -a[i + 2]!, a[i + 1]!];
  for (let i = 0; i < flat.positions.length; i += 3) {
    const [x, y, z] = turned(flat.positions, i), p = at.point([x, y, z - 0.02]), q = at.point(turned(flat.normals, i)), n: V = [(q[0] - o[0]) / at.size, (q[1] - o[1]) / at.size, (q[2] - o[2]) / at.size], c = (i / 3) * 4;
    vert(s.mesh, p, n, [0, 0], flat.colors.slice(c, c + 4));
  }
  for (const k of flat.indices) s.mesh.indices.push(first + k);
}

export function buildStalls(kit: Kit): void { STALLS.forEach((s, i) => buildStall(kit, s, i)); }
