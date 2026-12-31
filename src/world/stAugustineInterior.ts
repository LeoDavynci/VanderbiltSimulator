// St. Augustine's Chapel: one A-frame room under straight timber ribs. Pure geometry, laid out in shared/stAugustinePlan.ts.
import { gridPoint } from "../../shared/grid";
import { CHAPEL as C, halfAt, onSlope, PEWS, slopeAt, slopeLength, type Side, type Span } from "../../shared/stAugustinePlan";
import { CONFIG } from "../core/config";
import { gridSeat, type FurnitureSeat } from "../props/furnitureSeats";
import { rectMinus, ramp } from "./alumniFloors";
import type { BuildingEntrance } from "./buildingEntrances";
import { emptyMesh, type MeshData, type V } from "./buildingGeometry";
import { surface } from "./finishPart";
import { FINISH_PATTERNS, finishSheet, type PatternName } from "./finishSheet";
import { addBeam, addPrism, uwBox, uwTurnedBox, type GridPoint3, type InteriorBuild, type InteriorLight } from "./interiorParts";

const S = CONFIG.stAugustineInterior, K = S.colors, G = S.grid;
const SHEET = finishSheet(["paint", "trim", "wood", "concrete", "brick"]);
type Color = readonly number[];
type Spot = readonly [number, number];
const SIDES: readonly Side[] = [-1, 1];

const at = (u: number, w: number, y: number): V => { const [x, z] = gridPoint(G, u, w); return [x, y, z]; };
interface Print { pattern: PatternName; repeat: Spot; from: Spot }
/** Boards here are longer than the shared pattern's. */
const print = (pattern: PatternName): Print => ({ pattern, repeat: pattern === "wood" ? [7.2, 1.04] : FINISH_PATTERNS[pattern].repeat, from: [0, 0] });
/** One plank per face, `size` wide from `from`. `row` picks which of the pattern's eight boards. */
const plank = (start: number, from: number, size: number, row: number): Print => ({ pattern: "wood", repeat: [9.6, 8 * size], from: [start, from - row * size] });
const printOf = (look?: PatternName | Print): Print | undefined => (typeof look === "string" ? print(look) : look);
const rect = (a: Span, b: Span): Spot[] => [[a[0], b[0]], [a[1], b[0]], [a[1], b[1]], [a[0], b[1]]];

/** One side of a flat shape. Shapes in the cross section are [w, y], along the nave [u, y], and on the level [u, w]. */
const across = (m: MeshData, u: number, facing: Side, shape: readonly Spot[], color: Color, look?: PatternName | Print): void =>
  surface(m, SHEET, shape, (w, y) => at(u, w, y), at(facing, 0, 0), color, printOf(look));
const along = (m: MeshData, w: number, facing: Side, shape: readonly Spot[], color: Color, look?: PatternName | Print): void =>
  surface(m, SHEET, shape, (u, y) => at(u, w, y), at(0, facing, 0), color, printOf(look));
const level = (m: MeshData, y: number, u: Span, w: Span, color: Color, look: PatternName | Print, facing: Side = 1): void => {
  // Boards run the long way.
  if (w[1] - w[0] > u[1] - u[0]) surface(m, SHEET, rect(w, u), (a, b) => at(b, a, y), [0, facing, 0], color, printOf(look));
  else surface(m, SHEET, rect(u, w), (a, b) => at(a, b, y), [0, facing, 0], color, printOf(look));
};
const box = (m: MeshData, u: Span, w: Span, y: Span, color: Color): void => uwBox(m, G, u[0], u[1], w[0], w[1], y[0], y[1] - y[0], color);
/** A single board with grain along it. */
const timber = (m: MeshData, u: Span, w: Span, y: Span, color: Color): void => {
  const row = Math.abs(Math.round(u[0] * 7 + w[0] * 3)) % 8, long = w[1] - w[0] > u[1] - u[0], [run, cross] = long ? [w, u] : [u, w];
  const flat = plank(run[0], cross[0], cross[1] - cross[0], row), upright = (start: number) => plank(start, y[0], y[1] - y[0], row);
  level(m, y[1], u, w, color, flat);
  level(m, y[0], u, w, color, flat, -1);
  SIDES.forEach((s, i) => {
    across(m, u[i]!, s, rect(w, y), color, upright(w[0]));
    along(m, w[i]!, s, rect(u, y), color, upright(u[0]));
  });
};
const post = (m: MeshData, u: number, w: number, r: number, y: Span, color: Color, sides = 7): void =>
  addPrism(m, G, Array.from({ length: sides }, (_, i): Spot => [u + r * Math.cos(i / sides * 2 * Math.PI), w + r * Math.sin(i / sides * 2 * Math.PI)]), y[0], y[1], color);
const beam = (m: MeshData, a: GridPoint3, b: GridPoint3, width: number, depth: number, color: Color): void => addBeam(m, G, a, b, width, depth, color);

/** A roof slope, seen and solid from inside only. `inside` lifts it off the boards. */
function slope(m: MeshData, ridge: number, side: Side, u: Span, t: Span, color: Color, pattern?: PatternName, inside = 0): void {
  const l = slopeLength(ridge), [x, z] = gridPoint(G, 0, -side * ridge / l);
  surface(m, SHEET, rect(u, t), (a, b) => at(a, ...onSlope(ridge, side, b, inside)), [x, -C.half / l, z], color, pattern && print(pattern));
}
const slopePoint = (u: number, side: Side, t: number, inside: number, ridge: number = C.nave.ridge): GridPoint3 => [u, ...onSlope(ridge, side, t, inside)];

function shell(solid: MeshData, detail: MeshData, windows: MeshData): void {
  const { nave, front, knee, opening: O, skylight: L, eastWindow: E } = C, a = C.axis, r = nave.ridge;
  const wide: Span = [a - C.half, a + C.half];
  level(solid, 0, [front.u[0], nave.u[1]], wide, K.concrete, "concrete");
  level(solid, 0, O.u, [O.back, wide[0]], K.concrete, "concrete");

  for (const side of SIDES) {
    const hole = side < 0 ? { u: O.u, w: [slopeAt(r, O.head), slopeLength(r)] as Span } : { u: L.u, w: L.t };
    for (const p of rectMinus({ u: [...nave.u], w: [0, slopeAt(r, knee.height)] }, [{ u: [...hole.u], w: [...hole.w] }])) slope(solid, r, side, p.u, p.w, K.roofWood, "wood");
    slope(solid, front.ridge, side, front.u, [0, slopeAt(front.ridge, knee.height)], K.cream);
    // Brick knee wall under a wooden sill, cut where the side door comes in.
    const runs: Span[] = side < 0 ? [[front.u[0], O.u[0]], [O.u[1], nave.u[1]]] : [[front.u[0], nave.u[1]]];
    const face = a + side * knee.half, out = a + side * C.half, lip = a + side * (knee.half - knee.lip);
    for (const u of runs) {
      along(solid, face, side < 0 ? 1 : -1, rect(u, [0, knee.height]), K.brick, "brick");
      timber(solid, u, [Math.min(lip, out), Math.max(lip, out)], [knee.height, knee.sill], K.sillWood);
    }
    if (side < 0) O.u.forEach((u, i) => across(solid, u, i ? -1 : 1, rect([out - 0.1, face], [0, knee.height]), K.brick, "brick"));
  }

  // Way in from the parish hall: plaster cheeks, a level head and the door at the back.
  const roofW = (y: number): number => a - halfAt(r, y), [from, to] = O.u, D = C.door, proud = 0.012;
  across(solid, from + proud, 1, [[O.back, 0], [roofW(0), 0], [roofW(O.head), O.head], [O.back, O.head]], K.cream);
  across(solid, to - proud, -1, [[O.back, 0], [roofW(0), 0], [roofW(O.head), O.head], [O.back, O.head]], K.cream);
  surface(solid, SHEET, rect(O.u, [O.back, roofW(O.head)]), (u, w) => at(u, w, O.head), [0, -1, 0], K.cream);
  along(solid, O.back, 1, rect(O.u, [0, O.head]), K.cream);
  const leaf: Span = [D.u - D.width / 2, D.u + D.width / 2], w0 = O.back;
  box(detail, leaf, [w0, w0 + 0.04], [0.01, D.height], K.ivory);
  for (const u of leaf) box(detail, [u - 0.05, u + 0.05], [w0, w0 + 0.09], [0, D.height + 0.08], K.plaster);
  box(detail, leaf, [w0, w0 + 0.09], [D.height, D.height + 0.08], K.plaster);
  along(windows, w0 + 0.055, 1, rect([leaf[0] + 0.17, leaf[1] - 0.17], [0.95, D.height - 0.17]), K.lamp);
  box(detail, [leaf[1] - 0.13, leaf[1] - 0.08], [w0 + 0.04, w0 + 0.11], [0.98, 1.03], K.iron);
  const head = slopeAt(r, O.head);
  for (const u of O.u) beam(detail, slopePoint(u, -1, head - 0.04, 0), slopePoint(u, -1, slopeAt(r, knee.sill), 0), 0.07, 0.09, K.sillWood);
  beam(detail, slopePoint(from - 0.05, -1, head, 0), slopePoint(to + 0.05, -1, head, 0), 0.09, 0.09, K.sillWood);

  // Altar gable, with a window in the upper right half.
  const g = nave.u[1], sash = a + E.inset, sashTop = r * (1 - E.inset / C.half), y = E.bottom, h = halfAt(r, y);
  across(solid, g, -1, [[wide[0], 0], [wide[1], 0], [a + h, y], [a - h, y]], K.plaster);
  across(solid, g, -1, [[a - h, y], [sash, y], [sash, sashTop], [a, r]], K.plaster);
  across(windows, g, -1, [[sash, y], [a + h, y], [sash, sashTop]], K.lamp);
  box(detail, [g - 0.06, g], [sash - 0.05, sash + 0.05], [y, sashTop - 0.1], K.plaster);
  for (const bar of [y, E.bar]) box(detail, [g - 0.06, g], [sash, a + halfAt(r, bar)], [bar - 0.04, bar + 0.04], K.plaster);
  for (const side of SIDES) box(detail, [g - 0.03, g], side < 0 ? [a - knee.half, a - 0.3] : [a + 0.3, a + knee.half], [C.platform.top, C.platform.top + 0.14], K.ivory);

  // Where the lower front bay meets the nave, and its glass wall.
  for (const side of SIDES) across(solid, nave.u[0], 1, [[a + side * C.half, 0], [a, r], [a, front.ridge]], K.cream);
  const f = front.u[0], low = 0.12, fh = halfAt(front.ridge, low);
  box(solid, [f - 0.1, f + 0.08], wide, [0, low], K.plaster);
  across(windows, f, 1, [[a - fh, low], [a + fh, low], [a, front.ridge]], K.lamp);
  for (const i of [-3, -2, -1, 0, 1, 2, 3]) {
    const w = i * 1.17;
    box(detail, [f, f + 0.07], [a + w - 0.035, a + w + 0.035], [low, front.ridge * (1 - Math.abs(w) / C.half)], K.plaster);
  }
  for (const bar of [2.52, 4.94]) box(detail, [f, f + 0.07], [a - halfAt(front.ridge, bar), a + halfAt(front.ridge, bar)], [bar - 0.035, bar + 0.035], K.plaster);

  // Skylight: panes set back in a wooden well, with a fin between every two and fine leading over them.
  const [t0, t1] = L.t, [u0, u1] = L.u, step = (t1 - t0) / C.skylight.panes;
  slope(windows, r, 1, L.u, L.t, K.lamp, undefined, -L.depth);
  L.u.forEach((u, i) => across(detail, u, i ? -1 : 1, [onSlope(r, 1, t0), onSlope(r, 1, t1), onSlope(r, 1, t1, -L.depth), onSlope(r, 1, t0, -L.depth)], K.ribWood));
  for (let i = 0; i <= L.panes; i++) beam(detail, slopePoint(u0, 1, t0 + i * step, -L.depth / 2), slopePoint(u1, 1, t0 + i * step, -L.depth / 2), L.depth, 0.06, K.ribWood);
  for (const k of [1, 2, 3]) { const u = u0 + (u1 - u0) * k / 4; beam(detail, slopePoint(u, 1, t0, -L.depth + 0.02), slopePoint(u, 1, t1, -L.depth + 0.02), 0.012, 0.012, K.leadMetal); }
  for (let i = 0; i < L.panes; i++) beam(detail, slopePoint(u0, 1, t0 + (i + 0.5) * step, -L.depth + 0.02), slopePoint(u1, 1, t0 + (i + 0.5) * step, -L.depth + 0.02), 0.012, 0.012, K.leadMetal);
  for (const u of L.u) beam(detail, slopePoint(u, 1, t0 - 0.05, 0.01), slopePoint(u, 1, t1 + 0.05, 0.01), 0.09, 0.05, K.sillWood);
}

function timbers(detail: MeshData): void {
  const { ribs, nave: { ridge: r }, vents } = C;
  for (const u of ribs.u) for (const side of SIDES) {
    const rib = (t: number): GridPoint3 => slopePoint(u, side, t, ribs.depth / 2);
    beam(detail, rib(-0.12), rib(slopeAt(r, ribs.foot)), ribs.width, ribs.depth, K.ribWood);
    beam(detail, rib(slopeAt(r, ribs.shoe[1])), rib(slopeAt(r, ribs.shoe[0])), ribs.width + 0.03, ribs.depth + 0.03, K.iron);
  }
  const [long, high] = vents.size;
  for (const u of vents.u) {
    slope(detail, r, -1, [u - long / 2, u + long / 2], [vents.t - high / 2, vents.t + high / 2], K.iron, undefined, 0.015);
    slope(detail, r, -1, [u - long / 2 + 0.03, u + long / 2 - 0.03], [vents.t - high / 2 + 0.03, vents.t + high / 2 - 0.03], K.black, undefined, 0.03);
  }
  slope(detail, r, -1, [-258.35, -257.8], [7.9, 9.1], K.iron, undefined, 0.015); // return air grille beside the altar
  // Speakers on the rib over the steps, turned to the pews.
  for (const side of SIDES) {
    beam(detail, slopePoint(-261.5, side, 6.55, 0.38), slopePoint(-261.5, side, 7.8, 0.38), 0.34, 0.3, K.darkWood);
    beam(detail, slopePoint(-261.68, side, 6.62, 0.38), slopePoint(-261.68, side, 7.73, 0.38), 0.04, 0.25, K.grilleFabric);
  }
}

function sanctuary(solid: MeshData, detail: MeshData, walk: MeshData, seats: FurnitureSeat[]): void {
  const { platform: P, reredos: R, cross: X, knee } = C, a = C.axis, w: Span = [a - knee.half, a + knee.half], top = P.top;
  const tread = (P.u[1] - P.u[0]) / (P.risers - 1), rise = top / P.risers;
  level(solid, top, [P.u[1], C.nave.u[1]], w, K.maplePlank, "wood");
  for (let i = 0; i < P.risers; i++) {
    const u = P.u[0] + i * tread, y = rise * (i + 1);
    across(detail, u, -1, rect(w, [y - rise, y]), K.maplePlank, "wood");
    if (i < P.risers - 1) level(detail, y, [u, u + tread], w, K.maplePlank, "wood");
    box(detail, [u - 0.02, u], w, [y - 0.03, y], K.maplePlank);
  }
  ramp(walk, { axis: "u" }, P.u[0], 0, P.u[1], top, [...w], undefined, G);

  // Freestanding panel behind the altar, with the cross on it.
  const half = R.width / 2, u = R.u;
  box(solid, [u, u + R.thickness], [a - half, a + half], [top, top + R.top], K.sage);
  box(detail, [u - 0.03, u + R.thickness + 0.03], [a - half - 0.03, a + half + 0.03], [top, top + R.base], K.plaster);
  box(detail, [u - 0.05, u], [a - 0.045, a + 0.045], [X.y - X.height / 2, X.y + X.height / 2], K.darkWood);
  box(detail, [u - 0.06, u], [a - X.width / 2, a + X.width / 2], [X.y + 0.05, X.y + 0.14], K.darkWood);

  for (const side of SIDES) {
    // Slipcovered chair, turned a little toward the middle.
    const turn = side * 25, c = Math.cos(turn * Math.PI / 180), s = Math.sin(turn * Math.PI / 180), cu = -258.1, cw = a + side * 2.5;
    uwTurnedBox(solid, G, cu, cw, 0.5, 0.48, turn, top, 0.46, K.linenFabric);
    uwTurnedBox(solid, G, cu + c * 0.2, cw + s * 0.2, 0.12, 0.46, turn, top + 0.46, 0.5, K.linenFabric);
    for (const h of [0.36, 0.46]) uwTurnedBox(detail, G, cu - c * 0.005, cw - s * 0.005, 0.52, 0.5, turn, top + h, 0.012, K.seamFabric);
    seats.push(gridSeat(G, cu - c * 0.03, cw - s * 0.03, top, -c, -s, 0.46));
  }
  table(solid, detail, [-260.3, -259.4], [23.35, 23.8], top, 0.72, K.darkWood);
}

function table(solid: MeshData, detail: MeshData, u: Span, w: Span, y: number, h: number, color: Color): void {
  box(solid, u, w, [y + h - 0.04, y + h], color);
  for (const p of [u[0] + 0.03, u[1] - 0.03]) for (const q of [w[0] + 0.03, w[1] - 0.03]) box(detail, [p - 0.025, p + 0.025], [q - 0.025, q + 0.025], [y, y + h - 0.04], color);
}

function pews(detail: MeshData, walk: MeshData, seats: FurnitureSeat[]): void {
  const P = C.pews;
  PEWS.forEach(({ u, side, w }, row) => {
    const [rear, front] = [u + P.u[0], u + P.u[1]], back: Span = [rear + 0.09, rear + 0.135];
    timber(detail, [rear + 0.14, front], w, [P.seat - 0.05, P.seat], K.pewWood);
    timber(detail, back, w, [0.53, P.back - 0.02], K.pewWood);
    const legs = [w[0] + 0.32, w[1] - 0.32];
    for (const q of legs) {
      post(detail, rear + 0.05, q, 0.05, [0, P.back + 0.03], K.logWood);
      post(detail, front - 0.07, q, 0.05, [0, P.seat - 0.05], K.logWood);
      beam(detail, [rear + 0.05, q, 0.33], [front - 0.07, q, 0.33], 0.05, 0.05, K.logWood);
    }
    beam(detail, [front - 0.07, legs[0]!, 0.14], [front - 0.07, legs[1]!, 0.14], 0.05, 0.05, K.logWood);
    if (row % 6 === 0) box(detail, [rear + 0.16, front - 0.02], side > 0 ? [w[0] + 0.15, w[0] + 1.35] : [w[1] - 1.35, w[1] - 0.15], [P.seat, P.seat + 0.05], K.purpleCushion);
    box(walk, [rear, front], w, [0, P.seat], K.pewWood);
    box(walk, [rear, back[1]], w, [P.seat, P.back], K.pewWood);
    for (const share of [1 / 6, 1 / 2, 5 / 6]) seats.push(gridSeat(G, u + 0.05, w[0] + P.length * share, 0, 1, 0, P.seat, "bench"));
  });
}

function furniture(solid: MeshData, detail: MeshData, walk: MeshData, seats: FurnitureSeat[]): void {
  // Left of the steps: side table with a runner, candles and flowers, an armchair, and kneelers.
  const u: Span = [-264.1, -262.75], w: Span = [17.5, 17.95], h = 0.8;
  box(solid, u, w, [h - 0.05, h], K.darkWood);
  for (const p of [u[0] + 0.2, u[1] - 0.25]) box(solid, [p, p + 0.05], [w[0] + 0.03, w[1] - 0.03], [0, h - 0.05], K.darkWood);
  box(detail, [u[0] + 0.22, u[1] - 0.22], [w[0] + 0.07, w[1] - 0.07], [0.2, 0.23], K.darkWood);
  box(detail, [u[0] + 0.22, u[1] - 0.22], [w[1] - 0.06, w[1] - 0.04], [h - 0.17, h - 0.05], K.darkWood);
  const runner: Span = [w[0] + 0.06, w[1] - 0.06];
  box(detail, [u[0] - 0.02, u[1] + 0.02], runner, [h, h + 0.015], K.linenFabric);
  box(detail, [u[0] - 0.02, u[0]], runner, [h - 0.5, h], K.linenFabric);
  box(detail, [u[1], u[1] + 0.02], runner, [h - 0.42, h], K.linenFabric);
  const mid = (u[0] + u[1]) / 2, mw = (w[0] + w[1]) / 2;
  for (const s of SIDES) post(detail, mid + s * 0.42, mw, 0.04, [h + 0.015, h + 0.14], K.ivory);
  post(detail, mid, mw, 0.045, [h + 0.015, h + 0.1], K.leaf);
  for (let i = 0; i < 9; i++) {
    const turn = i * 2.4, r = 0.035 + 0.008 * i;
    uwTurnedBox(detail, G, mid + r * Math.cos(turn), mw + r * Math.sin(turn), 0.06, 0.06, i * 37, h + 0.24 - 0.014 * i, 0.055, i % 3 === 2 ? K.leaf : K.pink);
  }

  const cu = -264.48, cw = 17.95;
  box(solid, [cu - 0.25, cu + 0.25], [cw - 0.22, cw + 0.25], [0.38, 0.46], K.redCushion);
  for (const p of [cu - 0.24, cu + 0.24]) {
    box(detail, [p - 0.02, p + 0.02], [cw - 0.25, cw - 0.21], [0, 0.95], K.darkWood);
    box(detail, [p - 0.02, p + 0.02], [cw + 0.2, cw + 0.24], [0, 0.66], K.darkWood);
    box(detail, [p - 0.025, p + 0.025], [cw - 0.22, cw + 0.25], [0.65, 0.68], K.darkWood);
  }
  for (const y of [0.55, 0.9]) box(detail, [cu - 0.24, cu + 0.24], [cw - 0.245, cw - 0.215], [y, y + 0.06], K.darkWood);
  for (const p of [-0.12, 0, 0.12]) box(detail, [cu + p - 0.015, cu + p + 0.015], [cw - 0.24, cw - 0.22], [0.6, 0.92], K.darkWood);
  seats.push(gridSeat(G, cu, cw + 0.03, 0, 0, 1, 0.46));
  box(solid, [-262.68, -262.36], [17.44, 17.86], [0, 0.16], K.greenCushion);
  box(detail, [-262.68, -262.36], [17.44, 17.86], [0.17, 0.3], K.greenCushion);
  for (const p of [17.52, 17.65, 17.78]) box(detail, [-262.62, -262.42], [p - 0.025, p + 0.025], [0.3, 0.312], K.gold);

  // Right of the steps: upright piano, its bench, a music stand and a small cabinet.
  const piano: Span = [-264.75, -263.25];
  box(solid, piano, [24.14, 24.46], [0, 1.18], K.black);
  box(solid, piano, [23.86, 24.14], [0.6, 0.72], K.black);
  for (const p of piano) box(detail, [Math.max(p - 0.06, piano[0]), Math.min(p + 0.06, piano[1])], [23.86, 24.14], [0, 0.78], K.black);
  box(detail, [piano[0] + 0.07, piano[1] - 0.07], [23.88, 24.03], [0.72, 0.735], K.ivory);
  for (let i = 0; i < 36; i++) if (![2, 6].includes(i % 7)) box(detail, [piano[0] + 0.1 + i * 0.0365, piano[0] + 0.12 + i * 0.0365], [23.94, 24.03], [0.735, 0.75], K.black);
  box(detail, [piano[0] - 0.02, piano[1] + 0.02], [24.12, 24.48], [1.18, 1.21], K.black);
  box(detail, [piano[0] + 0.4, piano[1] - 0.4], [24.1, 24.13], [0.82, 1.08], K.iron);
  const bu = (piano[0] + piano[1]) / 2;
  box(solid, [bu - 0.38, bu + 0.38], [23.1, 23.45], [0.38, 0.49], K.black);
  for (const p of [bu - 0.33, bu + 0.33]) for (const q of [23.14, 23.41]) box(detail, [p - 0.025, p + 0.025], [q - 0.025, q + 0.025], [0, 0.38], K.black);
  seats.push(gridSeat(G, bu, 23.28, 0, 0, 1, 0.49));
  post(detail, -262.95, 23.55, 0.015, [0, 1.1], K.iron);
  for (const turn of [0, 120, 240]) uwTurnedBox(detail, G, -262.95 + 0.12 * Math.cos(turn * Math.PI / 180), 23.55 + 0.12 * Math.sin(turn * Math.PI / 180), 0.24, 0.03, turn, 0, 0.03, K.iron);
  beam(detail, [-262.95, 23.45, 1.04], [-262.95, 23.62, 1.3], 0.48, 0.02, K.black);
  timber(solid, [-263.0, -262.5], [24.05, 24.45], [0, 0.72], K.darkWood);
  for (const y of [0.24, 0.48]) box(detail, [-262.97, -262.53], [24.035, 24.05], [y - 0.008, y + 0.008], K.black);

  // Podium where the side aisle meets the pews, and the tree stump lectern in the front bay.
  timber(solid, [-269.95, -269.6], [19.3, 19.7], [0, 1.02], K.podiumWood);
  box(detail, [-270.02, -269.53], [19.23, 19.77], [1.02, 1.07], K.podiumWood);
  post(solid, -279.4, C.axis, 0.15, [0, 1], K.logWood, 9);
  box(detail, [-279.62, -279.18], [C.axis - 0.3, C.axis + 0.3], [1, 1.06], K.logWood);
  box(detail, [-279.5, -279.3], [C.axis - 0.14, C.axis + 0.14], [1.06, 1.1], K.black);
  // Unseen fill, so nobody steps in under a table top.
  for (const [a, b, y] of [[u, w, h], [[cu - 0.25, cu + 0.25], [cw - 0.25, cw + 0.25], 0.95], [piano, [23.86, 24.46], 0.72], [[bu - 0.38, bu + 0.38], [23.1, 23.45], 0.49], [[-260.3, -259.4], [23.35, 23.8], 1.35]] as const)
    box(walk, a, b, [0, y], K.darkWood);
}

function pendants(detail: MeshData, glow: MeshData): InteriorLight[] {
  const P = C.pendants, a = C.axis;
  const spots = [
    ...P.side.flatMap((u) => SIDES.map((s) => ({ u, w: a + s * P.sideW, y: P.sideY, ridge: C.nave.ridge }))),
    ...P.nave.map((u) => ({ u, w: a, y: P.naveY, ridge: C.nave.ridge })),
    { u: P.front, w: a, y: P.frontY, ridge: C.front.ridge },
  ];
  return spots.map(({ u, w, y, ridge }) => {
    const top = y + P.height, [x, , z] = at(u, w, 0);
    post(glow, u, w, P.radius, [y, top], K.lamp, 12);
    for (const edge of [y - 0.01, top - 0.01]) post(detail, u, w, P.radius + 0.012, [edge, edge + 0.025], K.iron, 12);
    beam(detail, [u, w, top], [u, w, ridge * (1 - Math.abs(w - a) / C.half)], 0.018, 0.018, K.iron);
    return { x, y: S.elevation + y - 0.15, z, range: S.lightRange, intensity: S.lightIntensity };
  });
}

export function buildStAugustineInterior(): InteriorBuild {
  const solid = emptyMesh(), detail = emptyMesh(), glow = emptyMesh(), glass = emptyMesh(), exteriorWindows = emptyMesh(), walk = emptyMesh();
  const seats: FurnitureSeat[] = [];
  shell(solid, detail, exteriorWindows);
  timbers(detail);
  sanctuary(solid, detail, walk, seats);
  pews(detail, walk, seats);
  furniture(solid, detail, walk, seats);
  const lights = pendants(detail, glow), [fx, , fz] = at(S.fill.u, C.axis, 0);
  lights.push({ x: fx, y: S.elevation + S.fill.y, z: fz, range: S.fill.range, intensity: S.fill.intensity, color: S.fill.color });
  // An unseen floor under everything, so a fall lands on something.
  ramp(walk, { axis: "u" }, C.front.u[0] - 40, -0.5, C.nave.u[1] + 40, -0.5, [C.axis - 40, C.axis + 40], undefined, G);

  const [x, , z] = at(C.door.u, C.opening.back, 0), [nx, nz] = gridPoint(G, 0, 1);
  const exit: BuildingEntrance = { building: S.buildingId, name: "Exit", x, y: S.elevation, z, nx, nz, width: C.door.width, height: C.door.height };
  return {
    solid, detail, glow, glass, exteriorWindows, walk, seats, lights, clusterLights: true, finishes: SHEET, exits: [exit],
    spawn: () => ({ x: x + nx * S.spawnStep, y: S.elevation, z: z + nz * S.spawnStep, yaw: Math.atan2(nx, nz) }),
  };
}
