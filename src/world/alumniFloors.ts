import { fitBasement } from "./alumniBasement";
import { gridSeat, type FurnitureSeat } from "../props/furnitureSeats";
import { ALUMNI_FLOORS, type AlumniUpperId } from "../../shared/alumniFloorsPlan";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { emptyMesh, type MeshData, tri, vert } from "./buildingGeometry";
import { addCylinder } from "./buildingParts";
import { addElevator, type ElevatorStopMeshes } from "./elevatorPart";
import { addBeam, addPolygon, addPrism, uwAngledSpan, uwBox, uwTurnedBox, type GridPoint3, type InteriorElevator, type InteriorStorey } from "./interiorParts";

// Alumni Hall above and below level 1: floor shells from the plans, the stairs and the elevator doors.

const A = CONFIG.alumniInterior;
const L = A.levels;
export type AlumniLevel = keyof typeof L;
type Span = readonly [number, number];
export interface UwRect { u: Span; w: Span }

const color = (name: keyof typeof A.tones, shade = 1): number[] => {
  const c = A.tones[name];
  return [c[0] * shade, c[1] * shade, c[2] * shade, 1];
};

/** What is left of r after cutting the holes out of it. */
export function rectMinus(r: UwRect, holes: readonly UwRect[]): UwRect[] {
  let parts: UwRect[] = [r];
  for (const h of holes) {
    parts = parts.flatMap((p) => {
      const u0 = Math.max(p.u[0], h.u[0]), u1 = Math.min(p.u[1], h.u[1]);
      const w0 = Math.max(p.w[0], h.w[0]), w1 = Math.min(p.w[1], h.w[1]);
      if (u0 >= u1 || w0 >= w1) return [p];
      const out: UwRect[] = [
        { u: [p.u[0], u0], w: p.w }, { u: [u1, p.u[1]], w: p.w },
        { u: [u0, u1], w: [p.w[0], w0] }, { u: [u0, u1], w: [w1, p.w[1]] },
      ];
      return out.filter((q) => q.u[1] - q.u[0] > 0.02 && q.w[1] - q.w[0] > 0.02);
    });
  }
  return parts;
}

type Stair = (typeof A.stairs)[number];

const span = (a: number, b: number): Span => [Math.min(a, b), Math.max(a, b)];
/** Grid rect from a span along the stair's run axis and a span across it. */
const stairRect = (s: Pick<Stair, "axis">, along: Span, across: Span): UwRect => (s.axis === "u" ? { u: along, w: across } : { u: across, w: along });
/** The slab opening above a stair: its flights and its turning landing. */
export const stairWell = (s: Stair): UwRect => stairRect(s, span(s.entry, s.end), s.across);

/** Openings in the slab that is the floor of this level. */
export const holesAt = (level: AlumniLevel): UwRect[] =>
  A.stairs.filter((s) => (s.floors as readonly AlumniLevel[]).indexOf(level) > 0).map(stairWell);

/** Openings in plan walls of this level: anything a stair passes through. */
const wellsAt = (level: AlumniLevel): UwRect[] =>
  A.stairs.filter((s) => (s.floors as readonly AlumniLevel[]).includes(level)).map(stairWell);

/** Sloped walking surface, from the edge at (a0, y0) up to the edge at (a1, y1). */
export function ramp(m: MeshData, s: Pick<Stair, "axis">, a0: number, y0: number, a1: number, y1: number, across: Span, tint: number[] = [1, 1, 1, 1], grid: number = A.grid): void {
  const point = (a: number, c: number, y: number): [number, number, number] => {
    const [x, z] = gridPoint(grid, s.axis === "u" ? a : c, s.axis === "u" ? c : a);
    return [x, y, z];
  };
  const q = [point(a0, across[0], y0), point(a0, across[1], y0), point(a1, across[1], y1), point(a1, across[0], y1)];
  const p0 = q[0]!, p1 = q[1]!, p2 = q[2]!;
  const e = [0, 1, 2].map((i) => p1[i]! - p0[i]!), f = [0, 1, 2].map((i) => p2[i]! - p0[i]!);
  const n: [number, number, number] = [e[1]! * f[2]! - e[2]! * f[1]!, e[2]! * f[0]! - e[0]! * f[2]!, e[0]! * f[1]! - e[1]! * f[0]!];
  const len = Math.hypot(...n) * (n[1] < 0 ? -1 : 1);
  const up: [number, number, number] = [n[0] / len, n[1] / len, n[2] / len];
  const ids = q.map((p) => vert(m, p, up, [0, 0], tint));
  tri(m, ids[0]!, ids[1]!, ids[2]!, up);
  tri(m, ids[0]!, ids[2]!, ids[3]!, up);
}

/** One flight: the invisible ramp the player walks on and the stone treads under it. */
function flight(walk: MeshData, detail: MeshData, s: Pick<Stair, "axis">, a0: number, y0: number, a1: number, y1: number, across: Span): void {
  ramp(walk, s, a0, y0, a1, y1, across);
  const n = Math.ceil((y1 - y0) / A.stairRiser);
  for (let i = 0; i < n; i++) {
    const r = stairRect(s, span(a0 + ((a1 - a0) * i) / n, a0 + ((a1 - a0) * (i + 1)) / n), across);
    uwBox(detail, A.grid, r.u[0], r.u[1], r.w[0], r.w[1], y0 + ((y1 - y0) * i) / n - A.stairRiser / 2, (y1 - y0) / n + A.stairRiser / 2, color("stoneTile", i % 2 ? 0.9 : 1.02));
  }
}

type Guard = (r: UwRect, y: number, h: number) => void;

/** A straight bar whose underside runs from height y0 to y1 along the stair, `across` wide and `thick` tall. */
function slopedBar(m: MeshData, s: Pick<Stair, "axis">, a0: number, y0: number, a1: number, y1: number, across: Span, thick: number, tint: number[]): void {
  const point = (a: number, c: number, y: number): [number, number, number] => {
    const [x, z] = gridPoint(A.grid, s.axis === "u" ? a : c, s.axis === "u" ? c : a);
    return [x, y, z];
  };
  const ends = ([[a0, y0], [a1, y1]] as const).map(([a, y]) =>
    [point(a, across[0], y), point(a, across[1], y), point(a, across[1], y + thick), point(a, across[0], y + thick)]);
  const [p, q] = [ends[0]!, ends[1]!];
  const all = [...p, ...q];
  const centre = [0, 1, 2].map((i) => all.reduce((sum, v) => sum + v[i]!, 0) / all.length);
  const faces = [p, q, ...[0, 1, 2, 3].map((i) => [p[i]!, p[(i + 1) % 4]!, q[(i + 1) % 4]!, q[i]!])];
  for (const f of faces) {
    const e = [0, 1, 2].map((i) => f[1]![i]! - f[0]![i]!), g = [0, 1, 2].map((i) => f[2]![i]! - f[0]![i]!);
    const n = [e[1]! * g[2]! - e[2]! * g[1]!, e[2]! * g[0]! - e[0]! * g[2]!, e[0]! * g[1]! - e[1]! * g[0]!];
    const outward = n.reduce((sum, v, i) => sum + v * (f[0]![i]! - centre[i]!), 0) < 0 ? -1 : 1;
    const len = Math.hypot(...n) * outward;
    const normal: [number, number, number] = [n[0]! / len, n[1]! / len, n[2]! / len];
    const ids = f.map((v) => vert(m, v, normal, [0, 0], tint));
    tri(m, ids[0]!, ids[1]!, ids[2]!, normal);
    tri(m, ids[0]!, ids[2]!, ids[3]!, normal);
  }
}

/** Railing climbing with a flight: one straight handrail on upright posts, along its inner edge. */
function slopeRail(solid: MeshData, detail: MeshData, guards: UwRect[], s: Pick<Stair, "axis">, a0: number, y0: number, a1: number, y1: number, edge: Span): void {
  guards.push(stairRect(s, span(a0, a1), edge));
  slopedBar(solid, s, a0, y0 + A.halfWall - 0.07, a1, y1 + A.halfWall - 0.07, edge, 0.07, color("oakTrim"));
  slopedBar(solid, s, a0, y0 + 0.14, a1, y1 + 0.14, edge, 0.034, color("steel", 0.65));
  const n = Math.max(1, Math.round(Math.abs(a1 - a0) * 2 / A.postSpacing));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, at = a0 + (a1 - a0) * t;
    const center = (edge[0] + edge[1]) / 2;
    const post = i === 0 || i === n - 1;
    const radius = post ? 0.024 : 0.009;
    const r = stairRect(s, [at - radius, at + radius], [center - radius, center + radius]);
    uwBox(post ? solid : detail, A.grid, r.u[0], r.u[1], r.w[0], r.w[1], y0 + (y1 - y0) * t - A.stairRiser / 2, A.halfWall + A.stairRiser / 2 - 0.07, post ? color("iron") : color("steel", 0.76));
  }
}

/** Three flights around an open well: up the high side of the width, across the far end, back on the low side. */
function uStair(walk: MeshData, detail: MeshData, solid: MeshData, guard: Guard, guards: UwRect[], s: Extract<Stair, { flight: number }>): void {
  const floors = s.floors as readonly AlumniLevel[];
  const first: Span = [s.across[1] - s.flight, s.across[1]], last: Span = [s.across[0], s.across[0] + s.flight];
  const side = Math.abs(s.turn - s.entry), back = first[0] - last[1];
  const cross = { axis: s.axis === "u" ? "w" : "u" } as const;
  const inward = Math.sign(s.entry - s.turn) * 0.08;
  for (let i = 0; i + 1 < floors.length; i++) {
    const lo = L[floors[i]!], hi = L[floors[i + 1]!];
    const climb = ((hi - lo) * side) / (2 * side + back);
    flight(walk, detail, s, s.entry, lo, s.turn, lo + climb, first);
    flight(walk, detail, cross, first[0], lo + climb, last[1], hi - climb, span(s.turn, s.end));
    flight(walk, detail, s, s.turn, hi - climb, s.entry, hi, last);
    slopeRail(solid, detail, guards, s, s.entry, lo, s.turn, lo + climb, [first[0], first[0] + 0.08]);
    slopeRail(solid, detail, guards, cross, first[0], lo + climb, last[1], hi - climb, span(s.turn, s.turn + inward));
    slopeRail(solid, detail, guards, s, s.turn, hi - climb, s.entry, hi, [last[1] - 0.08, last[1]]);
    for (const [across, y] of [[first, lo + climb], [last, hi - climb]] as const) {
      const r = stairRect(s, span(s.turn, s.end), across);
      uwBox(solid, A.grid, r.u[0], r.u[1], r.w[0], r.w[1], y - 0.15, 0.15, color("stoneTile", 0.95));
    }
  }
  // Half walls round the openings on the three sides nobody enters from, and across the top of the unused flight.
  const away = Math.sign(s.end - s.entry);
  for (const level of floors.slice(1)) {
    for (const c of [s.across[0] - 0.04, s.across[1] + 0.04]) guard(stairRect(s, span(s.entry, s.end), [c - 0.04, c + 0.04]), L[level], A.halfWall);
    guard(stairRect(s, span(s.end, s.end + away * 0.08), s.across), L[level], A.halfWall);
  }
  guard(stairRect(s, span(s.entry - 0.04, s.entry + 0.04), first), L[floors[floors.length - 1]!], A.halfWall);
  // And across the well between the up and down flights, on every landing.
  for (const level of floors.slice(1)) guard(stairRect(s, span(s.entry - 0.04, s.entry + 0.04), [last[1], first[0]]), L[level], A.halfWall);
}

/** Stair flights, landings and guards: the two main stairs wind round three sides, the tower stairs are straight. */
export function buildStairs(walk: MeshData, detail: MeshData, solid: MeshData): UwRect[] {
  const guards: UwRect[] = [];
  const guard: Guard = (r, y, h) => {
    guards.push(r);
    // Open railing: a cap and slim posts, close enough that nobody slips between them.
    const alongU = r.u[1] - r.u[0] > r.w[1] - r.w[0];
    const [from, to] = alongU ? r.u : r.w;
    uwBox(solid, A.grid, r.u[0], r.u[1], r.w[0], r.w[1], y + h - 0.07, 0.07, color("bronze"));
    const n = Math.max(1, Math.round((to - from) / A.postSpacing));
    for (let i = 0; i < n; i++) {
      const at = from + ((to - from) * (i + 0.5)) / n;
      const post: Span = [at - 0.02, at + 0.02];
      const [u, w] = alongU ? [post, r.w] : [r.u, post];
      uwBox(solid, A.grid, u[0], u[1], w[0], w[1], y, h - 0.07, color("iron"));
    }
  };
  // S2: wire screen around the center of the open well, inside the handrails.
  const stair = A.stairs.find(s => s.id === "S2");
  if (stair && "flight" in stair) {
    const a = stair.across[0] + stair.flight + 0.1, b = stair.across[1] - stair.flight - 0.1;
    for (const side of [a, b]) for (let i = 0; i <= 19; i++) {
      const w = stair.turn + 0.11 + i * 0.12;
      uwBox(detail, A.grid, side - 0.01, side + 0.01, w - 0.01, w + 0.01, L.B, L["3"] - L.B, color("steel", 0.58));
    }
    for (let row = 0; row < 29; row++) for (let col = 0; col < 5; col++) {
      const u = stair.across[0] + 0.71 * (col - row % 2 / 2);
      const low = Math.max(u, stair.across[0]), high = Math.min(u + 0.7, stair.across[1]);
      if (high - low > 0.02) uwBox(detail, A.grid, low, high, stair.end - 0.08, stair.end, L.B + row * 0.45, 0.439, color("stoneWall", 0.68 + 0.15 * Math.sin(row + col * 41)));
    }
  }
  for (const s of A.stairs) {
    if ("flight" in s) uStair(walk, detail, solid, guard, guards, s);
    else flight(walk, detail, s, s.entry, L[s.floors[0]!], s.end, L[s.floors[1]!], s.across);
  }
  return guards;
}

const boundsOf = (rects: readonly UwRect[]): UwRect => ({
  u: [Math.min(...rects.map((r) => r.u[0])), Math.max(...rects.map((r) => r.u[1]))],
  w: [Math.min(...rects.map((r) => r.w[0])), Math.max(...rects.map((r) => r.w[1]))],
});

/** Everything on a floor that stops the player: walls, windows and shut doors, with the stair wells cut out. */
export function floorWalls(level: AlumniUpperId): UwRect[] {
  const p = ALUMNI_FLOORS[level];
  const wells = wellsAt(level);
  return [...p.walls, ...p.windows, ...p.doors].flatMap((r) => rectMinus(r, wells));
}

/** Tiered seat rows of lecture room 201, curved around the podium. */
function lectureRows(detail: MeshData, y: number, seats: FurnitureSeat[]): void {
  const { u, w, radii, sweep, pitch } = A.lecture;
  for (const r of radii) {
    const n = Math.floor((r * 2 * sweep) / pitch);
    for (let i = 0; i <= n; i++) {
      const a = -sweep + (2 * sweep * i) / n;
      const su = u + Math.sin(a) * r, sw = w - Math.cos(a) * r;
      seats.push(gridSeat(A.grid, su, sw, y, 0, 1, CONFIG.furniture.streetBenchHeight));
      uwBox(detail, A.grid, su - 0.25, su + 0.25, sw - 0.25, sw + 0.25, y + 0.4, 0.08, color("officeChair"));
      uwBox(detail, A.grid, su - 0.25, su + 0.25, sw - 0.3, sw - 0.22, y + 0.48, 0.4, color("officeChair"));
    }
  }
}

/** Whether a bay or wall at this w belongs to Great Hall 202 on level 2. */
const inHall = (w: number): boolean => w > A.second.hall.w[0] && w < A.second.hall.w[1];

/** Great Hall 202 from the YouVisit panorama: plaster ceiling, wainscot, hearths, bay windows, ledges and sconces. */
function greatHall(solid: MeshData, detail: MeshData, glow: MeshData, seats: FurnitureSeat[], y: number, ceiling: number): void {
  const { u, chandeliers, fireplaces, panelHeight, head, hall } = A.second;
  const oak = color("oakTrim"), stone = color("limestone"), cream = color("plaster"), bronze = color("bronze"), dark = color("firebox"), candle = [...A.glow.candle, 1];
  const box = (m: MeshData, a: number, b: number, du: number, dw: number, base: number, h: number, c: number[]): void =>
    uwBox(m, A.grid, a - du / 2, a + du / 2, b - dw / 2, b + dw / 2, y + base, h, c);
  const beam = (a: GridPoint3, b: GridPoint3, width: number, depth: number, c: number[]): void =>
    addBeam(detail, A.grid, [a[0], a[1], y + a[2]], [b[0], b[1], y + b[2]], width, depth, c);
  const disc = (m: MeshData, a: number, b: number, h: number, r: number, c: number[]): void =>
    addPolygon(m, A.grid, Array.from({ length: 12 }, (_, i): GridPoint3 => [a + r * Math.cos(i * Math.PI / 6), b + r * Math.sin(i * Math.PI / 6), y + h]), c);
  const [w0, w1] = hall.w, midW = (w0 + w1) / 2;

  const C = hall.ceiling, half = C.square / 2;
  const rib = (a: Span, b: Span): void => uwAngledSpan(detail, A.grid, a, b, C.rib.width, y + ceiling - C.rib.drop, C.rib.drop, cream);
  function cluster(a: number, b: number): void {
    for (const s of [-1, 1]) for (const alongU of [true, false]) {
      const at = (along: number, across: number): Span => alongU ? [a + s * along, b + across] : [a + across, b + s * along];
      rib([a, b], at(C.arm, 0));
      for (const side of [-1, 1]) {
        rib(at(C.arm, 0), at(half, side * C.fork));
        rib(at(half, side * C.fork), at(half, side * half));
      }
    }
    const [x, z] = gridPoint(A.grid, a, b);
    addCylinder(detail, x, y + ceiling - C.boss.drop, z, C.boss.radius, C.boss.drop, 12, cream);
    disc(detail, a, b, ceiling - C.boss.drop, C.boss.radius, cream);
    disc(detail, a, b, ceiling - C.boss.drop - 0.004, C.boss.hole, color("stoneWall"));
  }
  for (const w of C.middle) cluster(u, w);
  for (const w of C.sides) for (const s of [-1, 1]) cluster(u + s * C.square, w);
  // The spokes of a star end where the neighbouring clusters fork.
  for (const w of chandeliers) for (const s of [-1, 1]) for (const side of [-1, 1]) {
    rib([u, w], [u + s * half, w + side * C.fork]);
    rib([u, w], [u + side * C.fork, w + s * half]);
  }
  for (const s of [-1, 1]) {
    for (const step of C.beam.steps) box(detail, u + s * C.beam.out, midW, step.width, w1 - w0, ceiling - step.drop, step.drop, cream);
    const strip = hall.halfWidth - C.beam.out, at = u + s * (C.beam.out + strip / 2);
    for (let w = C.middle[0]! - half; w < w1; w += C.square) box(detail, at, w, strip, C.batten.width, ceiling - C.batten.drop, C.batten.drop, cream);
    for (const w of C.middle) {
      disc(detail, at, w, ceiling - C.downlight.drop, C.downlight.rim, stone);
      disc(glow, at, w, ceiling - C.downlight.drop - 0.006, C.downlight.radius, candle);
    }
  }

  const W = hall.wainscot;
  for (const r of ALUMNI_FLOORS["2"].walls) {
    if (!r.panel || r.u[1] < u - hall.halfWidth - 1 || r.w[1] < w0 - 1) continue; // the lecture room has panelling too
    const alongU = r.u[1] - r.u[0] > r.w[1] - r.w[0];
    const [from, to] = alongU ? r.u : r.w, length = to - from;
    const face = alongU ? (r.w[0] < midW ? r.w[1] : r.w[0]) : r.u[0] < u ? r.u[1] : r.u[0];
    const trim = (at: number, long: number, depth: number, base: number, h: number): void =>
      alongU ? box(detail, at, face, long, depth, base, h, oak) : box(detail, face, at, depth, long, base, h, oak);
    for (const h of W.rails) trim((from + to) / 2, length, W.railDepth, h, W.rail);
    trim((from + to) / 2, length, W.cornice, panelHeight - W.rail, W.rail);
    // Every third stile runs on through the frieze.
    const n = Math.round(length / W.stile), teeth = Math.round(length / W.notch), top = W.rails[W.rails.length - 1]!;
    for (let i = 0; i <= n; i++) trim(from + length * i / n, W.stileWidth, W.stileDepth, 0, i % W.frieze && i < n ? top : panelHeight);
    for (let i = 0; i < teeth; i++) trim(from + length * (i + 0.5) / teeth, W.tooth, W.cornice, panelHeight, W.toothHeight);
  }

  const H = hall.hearth, F = H.firebox, B = H.brick;
  for (const w of fireplaces) {
    const sign = w < 0 ? 1 : -1, front = w + sign * H.depth / 2;
    const out = (a: number, du: number, depth: number, base: number, h: number, c: number[]): void => box(detail, a, front + sign * depth / 2, du, depth, base, h, c);
    box(solid, u, w, H.width, H.depth, 0, ceiling, stone);
    out(u, F.width, F.out, F.base, F.height, dark);
    const wide = F.width / B.columns, joint = front + sign * F.out;
    for (let i = 0; i < B.columns; i++) for (let h = F.base; h + wide < F.base + F.height; h += B.course) {
      const a = u - F.width / 2 + i * wide;
      beam([a, joint, h + (i % 2 ? wide : 0)], [a + wide, joint, h + (i % 2 ? 0 : wide)], B.joint, B.joint, color("stoneTile", 0.42));
    }
    for (const [i, m] of H.mantel.entries()) out(u, m.width, m.out, m.base, m.height, color("limestone", i ? 1.12 : 1.04));
    for (const s of [-1, 1]) for (const step of H.corbels.steps) out(u + s * H.corbels.out, H.corbels.width, step.out, step.base, step.height, color("limestone", 1.04));
    const edge = (s: number, i: 0 | 1): GridPoint3 => [u + s * H.hood.width[i]! / 2, front + sign * H.hood.out[i]!, y + (i ? H.hood.top : H.hood.base)];
    const back = (s: number, i: 0 | 1): GridPoint3 => [edge(s, i)[0], front, edge(s, i)[2]];
    addPolygon(detail, A.grid, [edge(-1, 0), edge(1, 0), edge(1, 1), edge(-1, 1)], color("limestone", 1.05));
    for (const s of [-1, 1]) addPolygon(detail, A.grid, [edge(s, 0), back(s, 0), back(s, 1), edge(s, 1)], color("limestone", 0.94));
  }

  const G = hall.window;
  const fronts: Span[][] = [];
  for (const { a, b } of ALUMNI_FLOORS["2"].bays) {
    if (!inHall(a[1])) continue;
    const front = a[0] === b[0], length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (front) fronts.push([a, b]);
    const along = (t: number): Span => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const lights = front ? G.lights : 1, post = G.post / length / 2;
    for (let i = 0; i <= lights; i++) {
      const t = Math.min(Math.max(i / lights, post), 1 - post); // end posts stay behind the plaster
      uwAngledSpan(detail, A.grid, along(t - post), along(t + post), G.stone, y + A.second.sill, head - A.second.sill, stone);
    }
    for (const h of G.bands) uwAngledSpan(detail, A.grid, a, b, G.stone, y + h, G.band, stone);
    // Leading, on the room side of the glass.
    const n: Span = [-(b[1] - a[1]) / length, (b[0] - a[0]) / length], way = Math.sign(n[0] * (u - a[0])) * G.leadOut;
    const lead = (t: number, h: number): GridPoint3 => [along(t)[0] + n[0] * way, along(t)[1] + n[1] * way, h];
    const columns = lights * G.leadColumns, iron = color("iron");
    for (let i = 1; i < columns; i++) if (i % G.leadColumns) beam(lead(i / columns, A.second.sill), lead(i / columns, head), G.lead, G.lead, iron);
    for (let h = A.second.sill + G.leadRow; h < head; h += G.leadRow) beam(lead(0, h), lead(1, h), G.lead, G.lead, iron);
  }

  const { arch, ledge, sconce } = hall;
  for (const r of ALUMNI_FLOORS["2"].lintels) {
    if (!r.bay || !inHall(r.w[0])) continue;
    const mid = (r.w[0] + r.w[1]) / 2, wall = (r.u[0] + r.u[1]) / 2, width = r.w[1] - r.w[0];
    const into = Math.sign(u - wall), face = into > 0 ? r.u[1] : r.u[0];
    // Stepped plaster fills down to the curve, and a sloped band along it hides the steps.
    const curve = (i: number): GridPoint3 => [wall, r.w[0] + width * i / arch.steps, arch.spring + (arch.crown - arch.spring) * (1 - (2 * i / arch.steps - 1) ** 2) + arch.depth / 2];
    for (let i = 0; i < arch.steps; i++) {
      const a = curve(i), b = curve(i + 1), base = (a[2] + b[2]) / 2;
      box(solid, wall, (a[1] + b[1]) / 2, r.u[1] - r.u[0], b[1] - a[1], base, head - base, cream);
      beam(a, b, arch.width, arch.depth, color("plaster", 0.97));
    }

    const [a, b] = fronts.find(([p, q]) => Math.sign(u - p![0]) === into && p![1] > r.w[0] && q![1] < r.w[1])! as [Span, Span];
    const shelf = (m: MeshData, edge: number, base: number, top: number, c: number[]): void =>
      addPrism(m, A.grid, [[edge, r.w[0]], [wall, r.w[0]], a, b, [wall, r.w[1]], [edge, r.w[1]]], y + base, y + top, c);
    shelf(solid, face, 0, ledge.height - ledge.top, color("oakPanel"));
    shelf(solid, face + into * ledge.lip, ledge.height - ledge.top, ledge.height, color("oakPanel", 1.2));
    box(detail, face, mid, ledge.lip, width, 0, ledge.plinth, oak);
    seats.push(gridSeat(A.grid, face - into * ledge.seatIn, mid, y, into, 0, ledge.height, "bench"));
    const V = ledge.grille, cell = V.width / V.cells, top = V.base + V.height, bar = face + into * V.bar;
    for (const s of [-1, 1]) {
      const left = mid + s * V.out - V.width / 2, right = left + V.width;
      box(detail, face, mid + s * V.out, V.bar, V.width, V.base, V.height, dark);
      const strip = (p: number, h: number, q: number, k: number): void => beam([bar, p, h], [bar, q, k], V.bar, V.bar, bronze);
      for (const h of [V.base, top]) strip(left, h, right, h);
      for (const p of [left, right]) strip(p, V.base, p, top);
      for (let i = 0; i < V.cells; i++) for (let h = V.base; h + cell < top + 0.001; h += cell) {
        strip(left + i * cell, h, left + (i + 1) * cell, h + cell);
        strip(left + i * cell, h + cell, left + (i + 1) * cell, h);
      }
    }

    for (const s of [-1, 1]) {
      const w = mid + s * sconce.out, base = sconce.center - sconce.height / 2, [x, z] = gridPoint(A.grid, face, w);
      addCylinder(glow, x, y + base, z, sconce.radius, sconce.height, 12, candle); // the back half is in the wall
      box(detail, face + into * sconce.radius, w, sconce.strap, sconce.strap, base - sconce.cap, sconce.height + sconce.cap * 2, bronze);
      for (const h of [base - sconce.cap, base + sconce.height]) box(detail, face + into * sconce.radius / 2, w, sconce.radius + sconce.cap, sconce.radius * 2 + sconce.cap, h, sconce.cap, bronze);
    }
  }
}

// Photos 5673, 5675 and 5677. The lecture rows belong to the opposite wing.
// Keep a clear central aisle between the two banks of movable tables.
function secondFloorFittings(solid: MeshData, detail: MeshData, glow: MeshData, seats: FurnitureSeat[], y: number, ceiling: number): void {
  const { u, chandeliers, hall, tables, vault } = A.second;
  const oak = color("oakTrim"), walnut = color("oakPanel", 0.7), metal = color("iron", 0.75);
  const lamp = [...A.glow.panel, 1], cream = color("plaster");
  const box = (m: MeshData, a: number, b: number, du: number, dw: number, base: number, h: number, c: number[]): void =>
    uwBox(m, A.grid, a - du / 2, a + du / 2, b - dw / 2, b + dw / 2, y + base, h, c);
  const beam = (a: GridPoint3, b: GridPoint3, width: number, depth: number, c: number[]) =>
    addBeam(detail, A.grid, [a[0], a[1], y + a[2]], [b[0], b[1], y + b[2]], width, depth, c);

  function banquet(a: number, b: number, count: number): void {
    const [x, z] = gridPoint(A.grid, a, b);
    const r = A.second.tableRadius;
    addCylinder(solid, x, y + 0.715, z, r, 0.045, 24, color("stoneBorder"));
    for (const i of [-1, 1]) for (const j of [-1, 1]) box(solid, a + i * 0.41, b + j * 0.41, 0.045, 0.045, 0, 0.715, metal);
    // Low contrast grey laminate, with a narrow exposed edge.
    for (let i = 0; i < 24; i++) {
      const point = (k: number, radius: number): GridPoint3 => [a + radius * Math.cos(k * Math.PI / 12), b + radius * Math.sin(k * Math.PI / 12), y + 0.762];
      const tint = 0.92 + Math.sin(i * 71 + a) * 0.022;
      addPolygon(detail, A.grid, [point(i, r), point(i + 1, r), point(i + 1, 0.46), point(i, 0.46)], color("stoneWall", tint));
      addPolygon(detail, A.grid, [point(i, 0.46), point(i + 1, 0.46), point(i, 0)], color("stoneWall", 1.845 - tint));
    }
    for (let i = 0; i < count; i++) {
      const turn = 360 * i / count, rad = turn * Math.PI / 180, ca = Math.cos(rad), sa = Math.sin(rad);
      const at = (out: number, side: number): Span => [a + out * ca - side * sa, b + out * sa + side * ca];
      const h = CONFIG.furniture.chairHeight, distance = r + 0.29;
      const seat = at(distance, 0);
      seats.push(gridSeat(A.grid, ...seat, y, -ca, -sa, h));
      uwTurnedBox(detail, A.grid, ...seat, 0.43, 0.47, turn, y + h - 0.066, 0.066, color("fabric", 1.38));
      uwTurnedBox(detail, A.grid, ...at(distance + 0.23, 0), 0.039, 0.48, turn, y + 0.66, 0.19, walnut);
      for (const side of [-0.19, 0.19]) {
        beam([...at(distance - 0.2, side), 0], [...at(distance - 0.17, side), h], 0.036, 0.036, metal);
        beam([...at(distance + 0.16, side), 0], [...at(distance + 0.23, side), 0.8], 0.036, 0.036, metal);
      }
    }
  }
  for (const [a, b, n] of tables) banquet(a, b, n);
  for (const [a, b] of A.second.buffets) {
    box(solid, a, b, 0.77, 2.38, 0.72, 0.052, color("ceilingTile"));
    for (const i of [-1, 1]) for (const j of [-1, 1]) box(solid, a + i * 0.31, b + j * 1.08, 0.045, 0.045, 0, 0.72, metal);
  }

  function pendant(a: number, b: number, height: number, drop: number, drum: boolean): void {
    const h = height - drop, n = drum ? 12 : hall.chandelier.lamps, sides = drum ? n : hall.chandelier.sides;
    beam([a, b, height], [a, b, h + 0.47], 0.044, 0.044, metal);
    const rim = (t: number, z: number): GridPoint3 => [a + 0.68 * Math.cos(2 * Math.PI * t), b + 0.68 * Math.sin(2 * Math.PI * t), z];
    for (let i = 0; i < 4; i++) beam([a, b, h + 0.52], rim(i / 4, h), 0.043, 0.043, metal);
    for (let i = 0; i < sides; i++) beam(rim(i / sides, h), rim((i + 1) / sides, h), 0.046, 0.064, metal);
    for (let i = 0; i < n; i++) {
      const [lu, lw] = rim(i / n, h);
      const [x, z] = gridPoint(A.grid, lu, lw);
      addCylinder(glow, x, y + h - 0.18, z, drum ? 0.109 : 0.08, 0.34, 8, drum ? lamp : [...A.glow.candle, 1]);
      addCylinder(detail, x, y + h + 0.16, z, 0.105, 0.06, 8, metal);
    }
  }

  greatHall(solid, detail, glow, seats, y, ceiling);
  for (const w of chandeliers) pendant(u, w, ceiling, 1.08, false);
  for (const side of [-1, 1]) for (let i = 0; i < 20; i++) {
    const w = -9.7 + i * 0.96;
    uwAngledSpan(detail, A.grid, [u, w], [u + side * 4.32, w + 0.83], 0.024, y, 0.005, color("herringboneDark"));
  }

  // The plaster reflects light into the coffers. The thin facing stays below the slab.
  box(glow, u, -0.65, 8.72, 19.13, ceiling - 0.012, 0.01, color("plaster", 0.69));
  // Tall divided lights in the recessed bays of room 206.
  for (const { a, b } of ALUMNI_FLOORS["2"].bays) {
    if (a[1] <= 14) continue;
    const along = (t: number): Span => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    for (const h of [1.27, 2.12, 3.13, 3.88]) uwAngledSpan(detail, A.grid, a, b, 0.135, y + h, 0.06, oak);
    for (const t of [0.01, 0.255, 0.5, 0.745, 0.99]) uwAngledSpan(detail, A.grid, along(t - 0.01), along(t + 0.01), 0.13, y + 1.25, 2.7, oak);
  }
  // The third floor ends before room 206. Close the raised roof at both gables.
  const [lo, hi] = vault.u, [left, right] = vault.w, ridge = (left + right) / 2;
  const peak = ceiling + vault.rise;
  for (const side of [left, right]) {
    box(detail, (lo + hi) / 2, side, hi - lo, 0.19, ceiling - 0.23, 0.24, oak);
    addPolygon(solid, A.grid, [[lo, side, y + ceiling], [hi, side, y + ceiling], [hi, ridge, y + peak], [lo, ridge, y + peak]], walnut);
    for (let i = 1; i <= 10; i++) {
      const t = i / 10;
      box(detail, (lo + hi) / 2, side + (ridge - side) * t, hi - lo, 0.093, ceiling + t * vault.rise - 0.103, 0.12, oak);
    }
    for (let i = 0; i <= 6; i++) {
      const a = lo + 0.14 + i * (hi - lo - 0.28) / 6;
      beam([a, side, ceiling - 0.16], [a, ridge, peak - 0.16], 0.23, 0.26, oak);
      box(detail, a, side, 0.24, 0.24, ceiling - 0.8, 0.67, oak);
      beam([a, side, ceiling - 0.74], [a, side + (ridge - side) * 0.145, ceiling], 0.19, 0.19, oak);
      box(glow, a, side + (ridge - side) * 0.54, 0.18, 0.29, ceiling + vault.rise * 0.54 - 0.315, 0.04, lamp);
    }
  }
  for (const r of ALUMNI_FLOORS["2"].walls) {
    if (r.w[0] < left - 0.3 || r.u[1] < lo || r.u[0] > hi) continue;
    const du = r.u[1] - r.u[0], dw = r.w[1] - r.w[0];
    box(detail, (r.u[0] + r.u[1]) / 2, (r.w[0] + r.w[1]) / 2, du + 0.036, dw + 0.036, 0, 0.14, oak);
    box(detail, (r.u[0] + r.u[1]) / 2, (r.w[0] + r.w[1]) / 2, du + 0.046, dw + 0.046, 2.93, 0.073, oak);
  }
  for (const a of [lo, hi]) addPolygon(solid, A.grid, [[a, left, y + ceiling], [a, right, y + ceiling], [a, ridge, y + peak]], cream);
  for (const a of vault.lights) pendant(a, ridge, peak, 1.61, true);
  for (let i = 0; i < 52; i++) {
    const width = (right - left) / 52;
    box(detail, (hi + lo) / 2, left + width * (i + 0.5), hi - lo, width - 0.008, 0, 0.007, color("tableWood", 1.08 + 0.07 * Math.sin(i * 83)));
  }
  box(solid, lo + 0.11, ridge, 0.23, 5.3, 0, ceiling, cream);
  box(detail, lo + 0.25, ridge, 0.15, 4.78, 1.08, 2.87, color("firebox"));
  for (const sign of [-1, 1]) {
    box(detail, lo + 0.35, ridge + 2.29 * sign, 0.09, 0.075, 1.08, 2.87, oak);
    box(detail, lo + 0.35, ridge + 2.02 * sign, 0.09, 0.05, 1.08, 2.87, metal);
  }
  box(solid, lo + 0.47, ridge, 0.55, 4.45, 0, 0.49, oak);
  for (let i = 0; i < 5; i++) box(detail, lo + 0.75, ridge - 1.72 + i * 0.86, 0.025, 0.76, 0.09, 0.31, walnut);
  for (const r of ALUMNI_FLOORS["2"].windows) {
    if (r.w[0] < right - 0.2) continue;
    const a = (r.u[0] + r.u[1]) / 2, length = r.u[1] - r.u[0];
    box(detail, a, right - 0.06, length, 0.09, 0, A.second.sill, oak);
    box(detail, a, right - 0.09, length + 0.08, 0.16, A.second.sill - 0.05, 0.08, cream);
    box(detail, a, right - 0.05, length, 0.08, 3.06, 0.055, walnut);
    for (const edge of r.u) box(detail, edge, right - 0.05, 0.08, 0.09, A.second.sill, A.second.head - A.second.sill, walnut);
  }
}

/** Basement and levels 2 to 4, one mesh set per floor so collisions only test nearby geometry. */
export function buildStoreys(): InteriorStorey[] {
  return A.storeys.map(({ id, height, floor, lights }) => {
    const level = L[id];
    // Walls run up to the slab above, so no slot opens between storeys.
    const next = ({ B: "1", "2": "3", "3": "4", "4": undefined } as const)[id];
    const top = next ? L[next] - level - (next === "1" ? A.slabPad : A.storeySlab) : height;
    const plan = ALUMNI_FLOORS[id];
    const solid = emptyMesh(), detail = emptyMesh(), glow = emptyMesh(), glass = emptyMesh();
    const box = (m: MeshData, r: UwRect, y: number, h: number, c: number[]): void => uwBox(m, A.grid, r.u[0], r.u[1], r.w[0], r.w[1], y, h, c);
    const all = boundsOf([...plan.walls, ...plan.bays.map(({ a, b }): UwRect => ({ u: [Math.min(a[0], b[0]), Math.max(a[0], b[0])], w: [Math.min(a[1], b[1]), Math.max(a[1], b[1])] }))]);
    for (const r of rectMinus(all, holesAt(id))) box(solid, r, level - A.storeySlab, A.storeySlab, color(floor));
    const above = A.stairs.filter((s) => { const f = s.floors as readonly AlumniLevel[]; const i = f.indexOf(id); return i >= 0 && i + 1 < f.length; }).map(stairWell);
    if (id === "2") above.push(A.second.vault);
    for (const r of rectMinus(all, above)) box(solid, r, level + height, 0.04, color("ceilingTile"));

    const wells = wellsAt(id);
    for (const wall of plan.walls) {
      const base = wall.panel ? Math.min(A.second.panelHeight, height) : 0;
      for (const r of rectMinus(wall, wells)) {
        if (base) box(solid, r, level, base, color("oakPanel"));
        box(solid, r, level + base, top - base, color("plaster"));
      }
    }
    const tall = id === "2" ? A.second : A.window;
    const highWindows = id === "B";
    const sill = highWindows ? A.basement.windowSill : tall.sill;
    const head = highWindows ? A.basement.windowHead : Math.min(tall.head, height - 0.2);
    const pane = [...CONFIG.ebiInterior.glassDiffuse, 1];
    const thin = (s: Span): Span => [(s[0] + s[1]) / 2 - 0.03, (s[0] + s[1]) / 2 + 0.03];
    for (const r of plan.windows) {
      const alongU = r.u[1] - r.u[0] > r.w[1] - r.w[0];
      box(solid, r, level, sill, color("plaster"));
      box(solid, r, level + head, top - head, color("plaster"));
      box(glass, alongU ? { u: r.u, w: thin(r.w) } : { u: thin(r.u), w: r.w }, level + sill, head - sill, pane);
      box(solid, alongU ? { u: thin(r.u), w: r.w } : { u: r.u, w: thin(r.w) }, level + sill, head - sill, color("limestone"));
    }
    for (const { a, b } of plan.bays) {
      uwAngledSpan(solid, A.grid, a, b, 0.2, level, sill, color(id === "B" ? "plaster" : "oakPanel"));
      uwAngledSpan(solid, A.grid, a, b, 0.2, level + head, top - head, color("plaster"));
      uwAngledSpan(glass, A.grid, a, b, 0.06, level + sill, head - sill, pane);
      const posts = id === "2" && inHall(a[1]) ? [0, 1] : [0, 0.5, 1]; // Great Hall 202 has its own stone posts
      for (const t of posts) uwAngledSpan(solid, A.grid, [a[0] + (b[0] - a[0]) * t * 0.98, a[1] + (b[1] - a[1]) * t * 0.98], [a[0] + (b[0] - a[0]) * (t * 0.98 + 0.02), a[1] + (b[1] - a[1]) * (t * 0.98 + 0.02)], 0.1, level + sill, head - sill, color("limestone"));
    }
    for (const r of plan.doors) {
      // Steel doors are the elevators, drawn by their own component.
      if (!r.steel) box(solid, r, level, A.window.doorHead, id === "B" ? color("steel", 0.68) : color("oakPanel", 1.08));
      box(solid, r, level + A.window.doorHead, top - A.window.doorHead, color("plaster"));
    }
    for (const r of plan.lintels) {
      const from = r.bay ? head : A.window.doorHead; // a bay opens as high as its windows
      box(solid, r, level + from, top - from, color("plaster"));
    }

    const seats: FurnitureSeat[] = [];
    if (id === "B") fitBasement(solid, detail, glow, seats, height);
    if (id === "2") {
      lectureRows(detail, level, seats);
      secondFloorFittings(solid, detail, glow, seats, level, height);
    }
    const points = lights.map(([u, w]) => {
      const [x, z] = gridPoint(A.grid, u!, w!);
      if (id === "B" ? w > 9 || u < -68 : id !== "2" || w < -11 || (w > 9 && w < 14)) box(glow, { u: [u! - 0.3, u! + 0.3], w: [w! - 0.3, w! + 0.3] }, level + height - 0.03, 0.02, [...A.glow.panel, 1]);
      return { x, y: A.elevation + level + height - 0.5, z, range: A.storeyLight.range, intensity: A.storeyLight.intensity };
    });
    return { id, solid, detail, glow, glass, lights: points, seats };
  });
}

/** Elevator stops on every floor the cars reach: the shared component plus where E works and where you step out. */
export function buildElevators(meshes: Record<string, ElevatorStopMeshes>): InteriorElevator[] {
  return A.elevators.flatMap((car) => A.elevatorFloors.map((floor) => {
    const [x, z] = gridPoint(A.grid, car.u, car.w);
    const [nx, nz] = gridPoint(A.grid, car.normal[0], car.normal[1]);
    const y = L[floor];
    // The door plane sits in the wall, a little behind the point the player stands at.
    const cabin = addElevator(meshes[floor]!, A.grid, car.u - car.normal[0] * 0.08, car.w, y, A.elevatorWidth);
    return {
      building: A.buildingId, name: `Elevator (floor ${floor})`, car: car.id, floor, cabin, yaw: (A.grid * Math.PI) / 180,
      x, y: A.elevation + y, z, nx, nz, width: A.elevatorWidth, height: 2.3,
      arrive: { x: x + nx * car.step, y: A.elevation + y, z: z + nz * car.step, yaw: Math.atan2(nx, nz) },
    };
  }));
}
