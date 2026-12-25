// The stage at the end of the well with its band's things, the big screen and the hall's own sign over it, the fork and its meatball, and the stair
// to the Skydeck, which is not open.
import { CEILING, LEVEL, STAGE } from "../../../shared/foodHallPlan";
import { emptyMesh, tri, vert, type MeshData, type V } from "../buildingGeometry";
import { bar, range, spread } from "../casaRosa/kit";
import type { LiveScreen } from "../liveScreen";
import { shade, type Rgb, type Sculpt } from "../sculptKit";
import { F, T, type Kit } from "./kit";
import { paintMeatball, paintOrders, paintStageScreen } from "./live";

const MID = (STAGE.b[0] + STAGE.b[1]) / 2, WIDE = STAGE.b[1] - STAGE.b[0], DEEP = STAGE.x[1] - STAGE.x[0];

function drums(s: Sculpt): void {
  s.box(0, 0, 0, 2.4, 0.3, 2, T.night); const p = s.part([0, 0.3, 0]); p.limb([[0, 0.3, 0.15, 0.29], [0, 0.3, 0.55, 0.29]], 18, T.orange); p.limb([[0, 0.3, 0.55, 0.3], [0, 0.3, 0.57, 0.3]], 18, T.cream); p.limb([[0, 0.3, 0.571, 0.09], [0, 0.3, 0.575, 0.09]], 12, T.red);
  for (const [x, y, z, r] of [[-0.24, 0.66, 0.3, 0.14], [0.2, 0.68, 0.3, 0.13], [-0.52, 0.48, -0.1, 0.17], [0.56, 0.3, -0.1, 0.2]] as const) { p.lathe(x, y, z, [[r, 0], [r, 0.18], [0, 0.181]], 14, T.orange); p.lathe(x, y + 0.17, z, [[r + 0.01, 0], [r + 0.01, 0.02], [0, 0.021]], 14, T.cream); if (y < 0.6) bar(p, x, 0, z, 0.03, y, 0.03, T.steel); }
  for (const [x, z, y] of [[-0.72, 0.42, 1.12], [0.74, 0.36, 1.2], [-0.82, -0.06, 0.86]] as const) { bar(p, x, 0, z, 0.025, y, 0.025, T.steel); p.lathe(x, y, z, [[0.24, 0], [0.05, 0.025], [0, 0.045]], 14, T.mustard); } p.lathe(0, 0, -0.55, [[0.14, 0], [0.03, 0.04], [0.03, 0.42], [0.17, 0.44], [0.17, 0.52], [0, 0.53]], 10, T.iron);
}
function guitar(s: Sculpt, tone: Rgb): void {
  for (const e of [-0.12, 0.12]) s.limb([[e, 0, 0.16, 0.012], [e, 0.36, 0, 0.012], [e, 0.7, -0.05, 0.012]], 4, T.iron); const p = s.part([0, 0.2, 0.04]); p.limb([[0, 0.0, -0.03, 0.03], [0, 0.12, -0.03, 0.17], [0, 0.28, -0.03, 0.11], [0, 0.4, -0.03, 0.14], [0, 0.48, -0.03, 0.04]], 10, tone, 0.35); p.box(0, 0.42, 0.01, 0.05, 0.6, 0.025, T.walnut); p.box(0, 1.0, 0.01, 0.09, 0.16, 0.025, T.night);
}
function band(kit: Kit): void {
  const s = kit.at(1, STAGE.x[1] - DEEP / 2, MID, "left", STAGE.h), lit = kit.neon(s); drums(s.part([0, 0, -2.0]));
  for (const [x, z] of [[-2.6, 2.3], [0, 2.7], [2.6, 2.3]] as const) { s.lathe(x, 0, z, [[0.16, 0], [0.16, 0.02], [0.02, 0.04]], 12, T.iron); bar(s, x, 0.02, z, 0.022, 1.45, 0.022, T.steel); s.limb([[x, 1.46, z, 0.012], [x, 1.52, z + 0.1, 0.012]], 5, T.steel); s.ball(x, 1.55, z + 0.13, 0.03, 0.04, 0.03, T.iron, 7); s.box(x, 0, z + 0.62, 0.62, 0.2, 0.4, T.night); }
  for (const [x, tone] of [[-3.4, T.red], [3.4, T.teal], [2.1, T.mustard]] as const) guitar(s.part([x, 0, 0.6], x > 0 ? -0.3 : 0.3), tone);
  for (const x of [-3.6, 3.7]) { s.box(x, 0, -1.2, 0.9, 0.85, 0.42, T.night); s.box(x, 0.1, -0.985, 0.78, 0.6, 0.015, T.soffit); for (const e of [-0.24, 0, 0.24]) lit.box(x + e, 0.77, -0.98, 0.03, 0.03, 0.02, T.hot); }
  const k = s.part([-2.2, 0, -0.4], 0.35); k.box(0, 0.82, 0, 1.3, 0.1, 0.34, T.night); for (const e of range(16)) k.box(-0.56 + e * 0.075, 0.92, 0.05, 0.068, 0.012, 0.2, T.white); for (const e of range(11)) k.box(-0.52 + e * 0.105, 0.932, -0.01, 0.036, 0.016, 0.1, T.night); for (const e of [-1, 1]) k.limb([[e * 0.5, 0, 0.2, 0.018], [-e * 0.3, 0.82, -0.1, 0.018]], 5, T.steel);
  for (const e of [-1, 1]) { const p = s.part([e * 5.35, 0, 2.2]); for (const i of range(4)) { p.box(0, 0.1 + i * 0.86, 0, 0.95, 0.84, 0.8, T.night); p.box(0, 0.16 + i * 0.86, 0.405, 0.84, 0.72, 0.012, T.soffit); } }
}

export function buildStage(kit: Kit): void {
  const s = kit.at(1, STAGE.x[1] - DEEP / 2, MID, "left"), lit = kit.neon(s), solid = kit.into(kit.floors[1].solid, s), h = STAGE.h, front = DEEP / 2;
  solid.box(0, 0, 0, WIDE, h - 0.04, DEEP, T.night); kit.laid({ x: STAGE.x, b: STAGE.b }, h, "wood", F.repeat.wood, [0.8, 0.7, 0.62], solid.mesh); s.box(0, h - 0.08, front + 0.01, WIDE, 0.09, 0.06, T.mustard); for (const x of spread([-WIDE / 2, WIDE / 2], 20)) lit.lathe(x, 0.32, front + 0.02, [[0.001, 0], [0.05, 0.05], [0.001, 0.1]], 8, T.bulb); for (const x of spread([-WIDE / 2, WIDE / 2], 10)) s.box(x, 0.12, front + 0.005, 1.1, 0.62, 0.02, T.red);
  kit.blockers.push({ x: STAGE.x, b: STAGE.b, y0: 0, y1: h });
  const st = STAGE.steps, w = st.x[1] - st.x[0], steps = kit.at(1, (st.x[0] + st.x[1]) / 2, st.b[1], "front", 0, kit.floors[1].solid), run = (st.b[1] - st.b[0]) / 4; for (const i of range(4)) { steps.box(0, 0, run * (i + 0.5), w, (h * (4 - i)) / 5, run, i % 2 ? T.oak : T.tread); kit.blockers.push({ x: st.x, b: [st.b[1] - run * (i + 1), st.b[1] - run * i], y0: 0, y1: (h * (4 - i)) / 5 }); }
  band(kit);
  // Frame of the screen, the sign over it, a truss of lamps
  const back = kit.at(1, STAGE.x[1] - 0.02, MID, "left"), bl = kit.neon(back); back.box(0, 1.5, 0.08, 11.5, 5.9, 0.16, T.iron); for (const e of [-1, 1]) back.box(e * 5.9, 0.9, 0.1, 0.22, 10.2, 0.22, T.bronze); back.box(0, 8.0, 0.12, 10.9, 1.62, 0.16, T.iron); kit.card(back, "assembly", 0, 8.08, 0.21, 10.6, 1.48); bl.box(0, 7.72, 0.14, 11.6, 0.05, 0.08, T.neonBlue);
  const t = kit.at(2, STAGE.x[0] + 1.6, MID, "left"), y = 4.6; for (const [a, b] of [[0, 0], [0.36, 0], [0, 0.36], [0.36, 0.36]] as const) t.limb([[-5.8, y + a, b, 0.03], [5.8, y + a, b, 0.03]], 5, T.steel); for (const i of range(24)) { const x = -5.8 + i * 0.483; t.limb([[x, y + (i % 2 ? 0.36 : 0), 0, 0.012], [x + 0.483, y + (i % 2 ? 0 : 0.36), 0, 0.012]], 4, T.steel); } for (const e of [-5.6, 5.6]) t.box(e, y + 0.36, 0.18, 0.03, CEILING[2] - LEVEL[2] - y - 0.36, 0.03, T.iron);
  const tl = kit.neon(t); for (const [i, x] of spread([-5.6, 5.6], 9).entries()) { t.limb([[x, y - 0.12, 0.18, 0.09], [x, y - 0.42, 0.02, 0.13]], 9, T.iron); tl.limb([[x, y - 0.425, 0.018, 0.11], [x, y - 0.435, 0.012, 0.11]], 9, [T.hot, T.neonBlue, T.neonRed][i % 3]!); }
}

/** The stair to the roof, roped off at the foot. */
export function skydeck(kit: Kit): void {
  const s = kit.at(2, 32, 22, "back"), n = 24, rise = 0.175, run = 0.32, z = 1.15; // local x runs toward 5th Avenue
  for (const i of range(n)) { s.box(i * run + run / 2, i * rise, z, run, rise, 1.9, i % 2 ? T.oak : T.tread); s.box(i * run + run / 2, 0, z, run, i * rise, 1.8, T.night); } const x1 = n * run, top = n * rise; s.box(x1 + 1, 0, z, 2, top, 1.9, T.night); s.box(x1 + 1, top - 0.02, z, 2, 0.04, 1.9, T.oak);
  s.box(x1 + 2.05, top, z, 0.12, 2.9, 2.1, T.bronze); const lit = kit.neon(s); lit.box(x1 + 1.98, top + 0.05, z, 0.03, 2.35, 1.4, [0.62, 0.82, 1]); s.box(x1 + 1.96, top + 0.05, z, 0.05, 2.35, 0.07, T.iron); s.limb([[0, 1.0, z + 0.98, 0.03], [x1, top + 1.0, z + 0.98, 0.03], [x1 + 2, top + 1.0, z + 0.98, 0.03]], 6, T.oak); for (const i of range(9)) bar(s, i * run * 3, i * rise * 3, z + 0.98, 0.035, 1.0, 0.035, T.bronze);
  for (const e of [-0.85, 0.85]) { s.lathe(-0.45, 0, z + e, [[0.17, 0], [0.17, 0.03], [0.03, 0.05], [0.03, 0.92], [0.05, 0.95], [0, 1.0]], 12, T.mustard); } s.limb(range(9).map((i) => [-0.45, 0.88 - Math.sin((i / 8) * Math.PI) * 0.22, z - 0.85 + (i / 8) * 1.7, 0.028] as const), 6, T.red);
  const sign = kit.at(2, 31.35, 23.2, "left"); sign.box(0, 1.2, 0, 1.36, 0.68, 0.05, T.iron); kit.card(sign, "skydeck", 0, 1.22, 0.03, 1.3, 0.63); for (const e of [-0.5, 0.5]) sign.box(e, 0, 0, 0.04, 1.2, 0.04, T.iron); kit.block(s, [-0.7, x1 + 2.1], [0, z + 1], 0, 5);
}

const quad = (m: MeshData, s: Sculpt, q: readonly [V, V, V, V], u: number): void => { const o = s.point([0, 0, 0]), t = s.point([0, 0, 1]), n: V = [t[0] - o[0], 0, t[2] - o[2]], ids = q.map((p, i) => vert(m, s.point(p), n, [i === 0 || i === 3 ? 0 : u, i < 2 ? 0 : 1], [1, 1, 1, 1])); tri(m, ids[0]!, ids[1]!, ids[2]!, n); tri(m, ids[0]!, ids[2]!, ids[3]!, n); };
export function screens(kit: Kit): LiveScreen[] {
  const main = emptyMesh(), s = kit.at(1, STAGE.x[1] - 0.02, MID, "left"); quad(main, s, [[5.6, 1.62, 0.175], [-5.6, 1.62, 0.175], [-5.6, 7.22, 0.175], [5.6, 7.22, 0.175]], 1);
  const board = emptyMesh(); for (const [b, face] of [[34, "back"], [50, "front"]] as const) { const e = kit.at(1, 27.6, b, face), y = CEILING[1] - 0.06; e.box(0, y - 0.04, 0.1, 13.9, 0.44, 0.08, T.iron); quad(board, e, [[6.9, y, 0.145], [-6.9, y, 0.145], [-6.9, y + 0.36, 0.145], [6.9, y + 0.36, 0.145]], 2); }
  return [{ id: "StageScreen", mesh: main, width: F.screen.size[0], height: F.screen.size[1], fps: F.screen.fps, paint: paintStageScreen }, { id: "Orders", mesh: board, width: F.board.size[0], height: F.board.size[1], scroll: F.board.scroll, paint: paintOrders }, meatball(kit)];
}
/** A fork as tall as a truck, hung over the tables, and the mirror meatball it caught. */
function meatball(kit: Kit): LiveScreen {
  const R = F.fork.radius, y = 3.0, s = kit.at(2, 28, 42, "back", y), top = CEILING[2] - LEVEL[2] - y, m = emptyMesh(); s.box(0, 3.9, 0, 0.04, top - 3.9, 0.04, T.iron);
  s.limb([[0, 3.95, 0, 0.13], [0, 3.6, 0, 0.17], [0, 2.4, 0, 0.09], [0, 2.0, 0, 0.12]], 10, T.steel); s.limb([[0, 2.1, 0, 0.1], [0, 1.8, 0, 0.34], [0, 1.45, 0, 0.42], [0, 1.3, 0, 0.4]], 12, T.steel, 0.3); for (const x of [-0.33, -0.11, 0.11, 0.33]) s.limb([[x, 1.4, 0, 0.07], [x, 0.4, 0, 0.055], [x, -0.95 - 0.1, 0, 0.015]], 6, T.steel);
  const N = 24, M = 14, id = range(M + 1).map((j) => range(N + 1).map((i) => { const a = (i / N) * Math.PI * 2, t = (j / M) * Math.PI, k = R * (1 + 0.03 * Math.sin(a * 3 + j)), n: V = [Math.sin(t) * Math.sin(a), -Math.cos(t), Math.sin(t) * Math.cos(a)]; return vert(m, s.point([n[0] * k, n[1] * k, n[2] * k]), n, [(i / N) * 2, j / M], [1, 1, 1, 1]); }));
  const mid = s.point([0, 0, 0]), out = (v: number): V => [m.positions[v * 3]! - mid[0], m.positions[v * 3 + 1]! - mid[1], m.positions[v * 3 + 2]! - mid[2]]; for (const j of range(M)) for (const i of range(N)) { const [a, b, c, d] = [id[j]![i]!, id[j]![i + 1]!, id[j + 1]![i + 1]!, id[j + 1]![i]!], n = out(j ? b : c); if (j) tri(m, a, b, c, n); if (j < M - 1) tri(m, a, c, d, n); }
  for (const i of range(7)) { const a = i * 0.9; s.limb([[Math.sin(a) * R * 0.98, R * 0.35, Math.cos(a) * R * 0.98, 0.05], [Math.sin(a) * R * 1.04, -0.1 - (i % 3) * 0.2, Math.cos(a) * R * 1.04, 0.075], [Math.sin(a) * R * 0.98, -0.3 - (i % 3) * 0.24, Math.cos(a) * R * 0.98, 0.03]], 6, T.chili); } s.lathe(0, R * 0.32, 0, [[R * 0.99, 0], [R * 0.72, R * 0.42], [R * 0.3, R * 0.7]], 18, shade(T.chili, 1.1));
  return { id: "Meatball", mesh: m, width: F.fork.sizes[0], height: F.fork.sizes[1], scroll: F.fork.scroll, paint: paintMeatball };
}
