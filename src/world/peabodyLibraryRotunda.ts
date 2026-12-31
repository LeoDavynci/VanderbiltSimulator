// The octagon hall of Peabody Library above head height: capitals, beams and arches, seafoam vault, stained glass, chandeliers, window
// arches and the reading room ceiling. Added to the plan interior (shared/interiors/peabodyLibrary.ts). Draw only, nothing here collides.
import { gridPoint } from "../../shared/grid";
import { ARCADE, ARCHED, CEILING, COLUMN, HALL_CORNERS, NORTH_WALL, OPENING, PEABODY_LIBRARY_INTERIOR as PLAN, PIERS, READING, SOUTH_WALL, WALL_PIERS } from "../../shared/interiors/peabodyLibrary";
import { CONFIG } from "../core/config";
import { tri, vert, type MeshData, type V } from "./buildingGeometry";
import { addBeam, addPrism, type GridPoint3 } from "./interiorParts";
import type { PlanInteriorBuild } from "./planInterior";

const C = CONFIG.peabodyLibrary, T = C.colors;
type Color = readonly number[];
/** Local plan meters: a north, b east. P3 adds the height above the main floor. */
type Spot = readonly [number, number];
type P3 = readonly [number, number, number];

const [U, W] = PLAN.frame.uw, GRID = PLAN.grid, TAU = 2 * Math.PI;
const uw = ([a, b]: Spot): Spot => [U + a, W + b];
const grid3 = ([a, b, y]: P3): GridPoint3 => [U + a, W + b, y];
const world = ([a, b, y]: P3): V => { const [x, z] = gridPoint(GRID, U + a, W + b); return [x, y, z]; };
const heading = ([a, b, y]: P3): V => { const [x, z] = gridPoint(GRID, a, b), long = Math.hypot(x, y, z) || 1; return [x / long, y / long, z / long]; };
const mix = (p: Spot, q: Spot, t: number): Spot => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
const polar = ([a, b]: Spot, r: number, turn: number): Spot => [a + r * Math.cos(turn), b + r * Math.sin(turn)];

/** A flat convex face, turned toward `hint`. */
function face(m: MeshData, points: readonly P3[], hint: P3, color: Color): void {
  const [p, q, r] = [points[0]!, points[1]!, points[points.length - 1]!], s = [q[0] - p[0], q[1] - p[1], q[2] - p[2]] as const, t = [r[0] - p[0], r[1] - p[1], r[2] - p[2]] as const;
  const n: [number, number, number] = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]];
  if (Math.hypot(...n) < 1e-9) return;
  if (n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) n.forEach((v, i) => { n[i] = -v; });
  const normal = heading(n), ids = points.map((c) => vert(m, world(c), normal, [0, 0], color));
  for (let i = 1; i < ids.length - 1; i++) tri(m, ids[0]!, ids[i]!, ids[i + 1]!, normal);
}

/** A round moulding: [radius, height] points turned about an upright axis. The surface faces right of the way the profile runs up. */
function lathe(m: MeshData, middle: Spot, profile: readonly Spot[], sides: number, color: Color): void {
  for (let k = 1; k < profile.length; k++) {
    const [r0, y0] = profile[k - 1]!, [r1, y1] = profile[k]!, out = y1 - y0, up = r0 - r1;
    const ids = Array.from({ length: sides + 1 }, (_, i) => {
      const turn = i / sides * TAU, n = heading([out * Math.cos(turn), out * Math.sin(turn), up]);
      return [[r0, y0], [r1, y1]].map(([r, y]) => vert(m, world([...polar(middle, r!, turn), y!]), n, [0, 0], color));
    });
    for (let i = 0; i < sides; i++) {
      const turn = (i + 0.5) / sides * TAU, n = heading([out * Math.cos(turn), out * Math.sin(turn), up]), [a, b] = ids[i]!, [c, d] = ids[i + 1]!;
      if (r1 > 1e-6) tri(m, a!, b!, d!, n);
      if (r0 > 1e-6) tri(m, a!, d!, c!, n);
    }
  }
}

/** Heights along a beam: its underside, and its top on the moulded side. */
interface Span { low: (t: number) => number; high: (t: number) => number; at: (t: number, d: number) => Spot; stations: number }
const B = C.beam, HALF = B.width / 2;
/** Cross section of a beam, from the top of its plain side round the recessed panel underneath to the cornice: meters across it, then height. */
const section = (back: number): { d: number; y: (low: number, high: number) => number }[] => [
  { d: -HALF, y: () => back }, { d: -HALF, y: (low) => low },
  { d: B.stile - HALF, y: (low) => low }, { d: B.stile - HALF, y: (low) => low + B.recess }, { d: HALF - B.stile, y: (low) => low + B.recess }, { d: HALF - B.stile, y: (low) => low },
  { d: HALF, y: (low) => low },
  ...B.cornice.map(([out, share]) => ({ d: HALF + out, y: (low: number, high: number) => low + (high - low) * share })),
];
const REACH = HALF + B.cornice[B.cornice.length - 1]![0]; // how far the cornice stands in from the middle of the beam

function drawSpan(m: MeshData, s: Span, back: number): void {
  const profile = section(back), length = Math.hypot(...([0, 1] as const).map((i) => s.at(1, 0)[i] - s.at(0, 0)[i]));
  const inward = ((): Spot => { const p = s.at(0.5, 0), q = s.at(0.5, 1); return [q[0] - p[0], q[1] - p[1]]; })();
  const point = (t: number, k: number): P3 => { const { d, y } = profile[k]!; return [...s.at(t, d), y(s.low(t), s.high(t))]; };
  for (let i = 0; i < s.stations; i++) {
    const t0 = i / s.stations, t1 = (i + 1) / s.stations, t = (t0 + t1) / 2;
    for (let k = 1; k < profile.length; k++) {
      const p = profile[k - 1]!, q = profile[k]!, out = q.y(s.low(t), s.high(t)) - p.y(s.low(t), s.high(t)), down = q.d - p.d;
      face(m, [point(t0, k - 1), point(t1, k - 1), point(t1, k), point(t0, k)], [inward[0] * out, inward[1] * out, -down], T.cream);
    }
  }
  // Beams that stop at a wall or a pier show their ends.
  for (const [t, way] of [[0, -1], [1, 1]] as const)
    face(m, [[...s.at(t, -HALF), s.low(t)], [...s.at(t, HALF), s.low(t)], [...s.at(t, HALF), s.high(t)], [...s.at(t, -HALF), s.high(t)]], [inward[1] * way, -inward[0] * way, 0], T.cream);
  // Egg and dart under the cornice, and two small discs in the panel.
  const eggs = Math.floor((length - 2 * B.width) / B.egg.pitch), y = (t: number): number => s.low(t) + (s.high(t) - s.low(t)) * B.egg.at;
  for (let i = 0; i < eggs; i++) {
    const t = 0.5 + (i - (eggs - 1) / 2) * B.egg.pitch / length, dt = B.egg.size[0] / 2 / length, d = HALF + B.egg.out;
    addBeam(m, GRID, grid3([...s.at(t - dt, d), y(t - dt)]), grid3([...s.at(t + dt, d), y(t + dt)]), B.egg.size[1], B.egg.size[2], T.cream);
  }
  for (const t of [0.5 - B.disc.apart / length, 0.5 + B.disc.apart / length]) {
    const top = s.low(t) + B.recess + 0.01, bottom = s.low(t) + 0.004, [r0, r1] = B.disc.radius;
    lathe(m, s.at(t, 0), [[r0, top], [r0, bottom], [r1, bottom], [r1, top]], C.disc, T.cream);
  }
}

/** The octagon `d` meters inside the line through its columns. */
function octagon(d: number): Spot[] {
  const n = HALL_CORNERS.length, normals = HALL_CORNERS.map(([a, b], i): Spot => {
    const [p, q] = HALL_CORNERS[(i + 1) % n]!, long = Math.hypot(p - a, q - b), m: Spot = [(q - b) / long, -(p - a) / long];
    return a * m[0] + b * m[1] > 0 ? [-m[0], -m[1]] : m;
  });
  return HALL_CORNERS.map(([a, b], i): Spot => {
    const p = normals[(i + n - 1) % n]!, q = normals[i]!, by = d / (1 + p[0] * q[0] + p[1] * q[1]);
    return [a + (p[0] + q[0]) * by, b + (p[1] + q[1]) * by];
  });
}

const H = C.heights;
/** One side of the octagon: a flat beam, or an arch between two columns. */
function hallSide(i: number): Span {
  const [p, q] = [HALL_CORNERS[i]!, HALL_CORNERS[(i + 1) % HALL_CORNERS.length]!], length = Math.hypot(p[0] - q[0], p[1] - q[1]);
  const arched = i % 2 === 1, half = length / 2 - C.arch.foot, radius = (half * half + C.arch.rise ** 2) / (2 * C.arch.rise);
  const lift = (t: number): number => { const s = Math.abs(t - 0.5) * length; return arched && s < half ? Math.sqrt(radius * radius - s * s) - radius + C.arch.rise : 0; };
  const rings = new Map<number, Spot[]>();
  const at = (t: number, d: number): Spot => {
    if (!rings.has(d)) rings.set(d, octagon(d));
    const ring = rings.get(d)!;
    return mix(ring[i]!, ring[(i + 1) % ring.length]!, t);
  };
  return { low: (t) => H.beam + lift(t), high: (t) => H.cornice + lift(t) / C.arch.rise * (H.crown - H.cornice), at, stations: arched ? C.arch.segments : 1 };
}
/** A level beam between two points, its cornice on the left hand side of the way from p to q. */
const straight = (p: Spot, q: Spot, high: number): Span => {
  const long = Math.hypot(q[0] - p[0], q[1] - p[1]), n: Spot = [-(q[1] - p[1]) / long, (q[0] - p[0]) / long];
  return { low: () => H.beam, high: () => high, stations: 1, at: (t, d) => { const [a, b] = mix(p, q, t); return [a + n[0] * d, b + n[1] * d]; } };
};

/** Outer edge of the vault in a direction from the middle of the hall: how far away, and how high. */
function vaultEdge(turn: number, sides: readonly Span[]): Spot {
  const da = Math.cos(turn), db = Math.sin(turn);
  for (const s of sides) {
    const p = s.at(0, REACH), q = s.at(1, REACH), [ea, eb] = [q[0] - p[0], q[1] - p[1]], cross = da * eb - db * ea;
    const t = (p[0] * db - p[1] * da) / -(ea * db - eb * da), r = (p[0] * eb - p[1] * ea) / cross;
    if (r > 0 && t > -1e-6 && t < 1 + 1e-6) return [r, s.high(Math.min(1, Math.max(0, t)))];
  }
  throw new Error("The vault has a gap");
}

function vault(m: MeshData, sides: readonly Span[]): (r: number, turn: number) => number {
  const { inner, segments, rings } = C.vault;
  const height = (r: number, turn: number): number => {
    const [edge, low] = vaultEdge(turn, sides), s = Math.min(1, Math.max(0, (edge - r) / (edge - inner)));
    return low + (H.ring - low) * Math.sin(s * Math.PI / 2);
  };
  // The corners of the octagon are lines of the grid, or the vault would cut across them.
  const corners = octagon(REACH).map(([a, b]) => (Math.atan2(b, a) + TAU) % TAU).sort((a, b) => a - b);
  const turns = corners.flatMap((from, i) => { const to = corners[i + 1] ?? corners[0]! + TAU; return Array.from({ length: segments }, (_, k) => from + (to - from) * k / segments); });
  const point = (k: number, turn: number): P3 => { const [edge] = vaultEdge(turn, sides), r = edge + (inner - edge) * k / rings; return [...polar([0, 0], r, turn), height(r, turn)]; };
  for (const [i, from] of turns.entries()) {
    const to = turns[i + 1] ?? turns[0]! + TAU;
    for (let k = 0; k < rings; k++) face(m, [point(k, from), point(k, to), point(k + 1, to), point(k + 1, from)], [0, 0, -1], T.seafoam);
  }
  return height;
}

/** Bell, abacus, two rows of curled leaves and four corner scrolls: a Corinthian capital in under 600 triangles. */
function capital(m: MeshData, middle: Spot, r: number): void {
  const y = COLUMN.height, K = C.capital, tall = H.beam - y;
  lathe(m, middle, K.bell.map(([out, up]): Spot => [r + out, y + up * tall]), K.sides, T.cream);
  const h: number = K.abacus, cut: number = K.chamfer;
  addPrism(m, GRID, ([[h, h - cut], [h - cut, h], [cut - h, h], [-h, h - cut], [-h, cut - h], [cut - h, -h], [h - cut, -h], [h, cut - h]] as const)
    .map(([a, b]) => uw([middle[0] + a, middle[1] + b])), H.beam - K.slab, H.beam, T.cream);
  for (const [row, base] of K.rows.entries()) for (let i = 0; i < K.leaves; i++) {
    const turn = (i + row / 2) / K.leaves * TAU, side = turn + Math.PI / 2;
    const edge = ([out, up, wide]: readonly [number, number, number]): [P3, P3] => {
      const p = polar(middle, r + out + row * K.rowOut, turn);
      return [[...polar(p, -wide / 2, side), y + base + up], [...polar(p, wide / 2, side), y + base + up]];
    };
    for (let k = 1; k < K.leaf.length; k++) {
      const [a, b] = edge(K.leaf[k - 1]!), [c, d] = edge(K.leaf[k]!), out: P3 = [Math.cos(turn), Math.sin(turn), k === K.leaf.length - 1 ? 1 : -0.2];
      face(m, [a, b, d, c], out, T.cream);
      face(m, [a, b, d, c], [-out[0], -out[1], -out[2]], T.creamShade);
    }
  }
  for (let i = 0; i < 4; i++) {
    const turn = (i + 0.5) / 4 * TAU, side = turn + Math.PI / 2, p = polar(middle, r + K.scroll.out, turn), top = H.beam - K.slab - K.scroll.radius;
    scroll(m, polar(p, -K.scroll.wide / 2, side), polar(p, K.scroll.wide / 2, side), top, K.scroll.radius);
  }
}

/** A level roll with a boss on both ends. */
function scroll(m: MeshData, from: Spot, to: Spot, y: number, radius: number): void {
  const n = C.capital.scroll.sides, long = Math.hypot(to[0] - from[0], to[1] - from[1]), along: Spot = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
  const rim = (p: Spot, i: number): P3 => { const turn = i / n * TAU, c = Math.cos(turn) * radius; return [p[0] - along[1] * c, p[1] + along[0] * c, y + Math.sin(turn) * radius]; };
  for (let i = 0; i < n; i++) {
    const turn = (i + 0.5) / n * TAU, c = Math.cos(turn);
    face(m, [rim(from, i), rim(from, i + 1), rim(to, i + 1), rim(to, i)], [-along[1] * c, along[0] * c, Math.sin(turn)], T.cream);
  }
  for (const [p, s] of [[from, -1], [to, 1]] as const) face(m, Array.from({ length: n }, (_, i) => rim(p, i)), [along[0] * s, along[1] * s, 0], T.creamShade);
}

/** A scroll bracket that carries the end of a beam on a wall. `out` is the way the wall faces. */
function bracket(m: MeshData, at: Spot, out: Spot, top: number): void {
  const side: Spot = [-out[1], out[0]];
  for (const [low, high, half, deep] of C.bracket.steps) {
    const p = (s: number, d: number): Spot => uw([at[0] + side[0] * s + out[0] * d, at[1] + side[1] * s + out[1] * d]);
    addPrism(m, GRID, [p(-half, 0), p(half, 0), p(half, deep), p(-half, deep)], top - high, top - low, T.cream);
  }
  const { reach, drop, radius, wide } = C.bracket.scroll;
  for (const s of [-1, 1]) {
    const p = (d: number): Spot => [at[0] + side[0] * (s * wide + d) + out[0] * reach, at[1] + side[1] * (s * wide + d) + out[1] * reach];
    scroll(m, p(-radius * 0.6), p(radius * 0.6), top - drop, radius);
  }
}

/** Fills the top corners of a square window opening round its arch, with the dark sash bars of the round head. `at` gives the point `s` along the wall and `deep` meters into it. */
function archedHead(m: MeshData, at: (s: number, deep: number) => Spot, middle: number, { depth, width, head }: { depth: number; width: number; head: number }, color: Color): void {
  const R = width / 2, spring = head - R, n = C.window.segments, front = -C.window.proud, back = depth / 2 - depth / 8 - C.window.sash;
  const arc = (i: number, r = R): Spot => [middle + r * Math.cos(i / n * Math.PI), spring + r * Math.sin(i / n * Math.PI)];
  const p = ([s, y]: Spot, deep: number): P3 => [...at(s, deep), y];
  const [f0, f1] = [at(middle, 1), at(middle, 0)], room: P3 = [f1[0] - f0[0], f1[1] - f0[1], 0];
  for (let i = 0; i < n; i++) {
    const a = arc(i), b = arc(i + 1), half = (i + 0.5) / n * Math.PI, [c0, c1] = [at(-Math.cos(half), 0), at(0, 0)];
    face(m, [p(a, front), p(b, front), p([b[0], head], front), p([a[0], head], front)], room, color);
    face(m, [p(a, front), p(b, front), p(b, back), p(a, back)], [c0[0] - c1[0], c0[1] - c1[1], -Math.sin(half)], color);
    addBeam(m, GRID, grid3(p(arc(i, R - C.window.frame / 2), back)), grid3(p(arc(i + 1, R - C.window.frame / 2), back)), C.window.frame, C.window.frame, T.dark);
    if (i % 2 === 0) addBeam(m, GRID, grid3(p(arc(i, R * C.window.inner), back)), grid3(p(arc(i + 2, R * C.window.inner), back)), C.window.bar, C.window.bar, T.dark);
  }
  for (const i of [n / 4, n / 2, 3 * n / 4]) addBeam(m, GRID, grid3(p(arc(i, R * C.window.inner), back)), grid3(p(arc(i), back)), C.window.bar, C.window.bar, T.dark);
}

function chandelier(detail: MeshData, glow: MeshData, at: Spot, ceiling: number): void {
  const L = C.chandelier, y = L.height, up = (profile: readonly Spot[], by: number = y): Spot[] => profile.map(([r, h]) => [r, by + h]);
  // Octagonal plate on the vault, then canopy, chain and body.
  addPrism(detail, GRID, Array.from({ length: 8 }, (_, i) => uw(polar(at, L.plate, (i + 0.5) / 8 * TAU))), ceiling - 0.06, ceiling + 0.05, T.seafoamRib);
  lathe(detail, at, up([[0, -0.13], [0.07, -0.11], [0.11, -0.06]], ceiling), L.sides, T.brass);
  addBeam(detail, GRID, grid3([...at, y + L.stem]), grid3([...at, ceiling - 0.1]), 0.02, 0.02, T.brass);
  lathe(detail, at, up(L.body), L.sides, T.brass);
  for (let i = 0; i < L.arms; i++) {
    const p = polar(at, L.reach, i / L.arms * TAU);
    addBeam(detail, GRID, grid3([...at, y + L.arm]), grid3([...p, y + L.arm]), 0.025, 0.025, T.brass);
    lathe(detail, p, up(L.cup), L.sides, T.brass);
    lathe(glow, p, up(L.shade), L.sides, T.lamp);
  }
}

/** A shallow glass bowl on a short stem. */
function bowlLamp(detail: MeshData, glow: MeshData, at: Spot, ceiling: number): void {
  addBeam(detail, GRID, grid3([...at, ceiling]), grid3([...at, ceiling - 0.22]), 0.03, 0.03, T.brass);
  lathe(glow, at, C.bowl.glass.map(([r, h]): Spot => [r, ceiling + h]), C.chandelier.sides, T.lamp);
  lathe(detail, at, C.bowl.rim.map(([r, h]): Spot => [r, ceiling + h]), C.chandelier.sides, T.brass);
}

/** The flat round panel of amber and red glass in the gallery ceiling. */
function stainedGlass(detail: MeshData, glow: MeshData, y: number): void {
  const G = C.glass, n = G.segments, wedge = (r0: number, r1: number, i: number, color: Color): void => {
    const a0 = (i + G.lead) / n * TAU, a1 = (i + 1 - G.lead) / n * TAU;
    face(glow, [polar([0, 0], r0, a0), polar([0, 0], r1, a0), polar([0, 0], r1, a1), polar([0, 0], r0, a1)].map((p): P3 => [...p, y - 0.015]), [0, 0, -1], color);
  };
  face(detail, Array.from({ length: n }, (_, i): P3 => [...polar([0, 0], G.radius, i / n * TAU), y - 0.005]), [0, 0, -1], T.dark);
  for (const { from, to, tones } of G.rings) for (let i = 0; i < n; i++) wedge(from, to, i, G.tones[tones[i % tones.length]!]!);
  face(glow, Array.from({ length: n }, (_, i): P3 => [...polar([0, 0], G.rose, i / n * TAU), y - 0.015]), [0, 0, -1], G.tones[0]!);
  lathe(detail, [0, 0], G.frame.map(([r, h]): Spot => [r, y + h]), 2 * n, T.cream);
}

/** Stepped plaster moulding where a wall meets a ceiling, on the left hand side of the way from p to q. */
function crown(m: MeshData, p: Spot, q: Spot, ceiling: number): void {
  const long = Math.hypot(q[0] - p[0], q[1] - p[1]), n: Spot = [-(q[1] - p[1]) / long, (q[0] - p[0]) / long];
  const line = ([d, h]: Spot): [P3, P3] => [[p[0] + n[0] * d, p[1] + n[1] * d, ceiling + h], [q[0] + n[0] * d, q[1] + n[1] * d, ceiling + h]];
  for (let k = 1; k < C.crown.length; k++) {
    const [a, b] = line(C.crown[k - 1]!), [c, d] = line(C.crown[k]!), out = C.crown[k]![1] - C.crown[k - 1]![1], down = C.crown[k]![0] - C.crown[k - 1]![0];
    face(m, [a, b, d, c], [n[0] * out, n[1] * out, -down], T.cream);
  }
}

function readingRoom(detail: MeshData, glow: MeshData): void {
  const R = C.reading, windows = ARCHED.west.at, pitch = windows[1]! - windows[0]!, top = CEILING.reading, east = READING.east - HALF;
  for (const [i, a] of windows.entries()) {
    // Every other bay glows, the ones between are plain, and each has a hung strip light.
    const lit = i % 2 === 1, half = (pitch - R.beam[0]) / 2;
    if (lit) face(glow, [[a - half, READING.west + R.edge, top - 0.012], [a + half, READING.west + R.edge, top - 0.012], [a + half, east - R.edge, top - 0.012], [a - half, east - R.edge, top - 0.012]], [0, 0, -1], T.skylight);
    addBeam(glow, GRID, grid3([a, R.strip[0], R.strip[2]]), grid3([a, R.strip[1], R.strip[2]]), 0.09, 0.05, T.tube);
    addBeam(detail, GRID, grid3([a, R.strip[0] - 0.05, R.strip[2] + 0.05]), grid3([a, R.strip[1] + 0.05, R.strip[2] + 0.05]), 0.16, 0.05, T.steel);
    for (const b of [R.strip[0] + 0.5, R.strip[1] - 0.5]) addBeam(detail, GRID, grid3([a, b, R.strip[2] + 0.05]), grid3([a, b, top]), 0.012, 0.012, T.steel);
  }
  for (let i = 0; i <= windows.length; i++) {
    const a = windows[0]! + (i - 0.5) * pitch, y = top - R.beam[1] / 2;
    addBeam(detail, GRID, grid3([a, READING.west, y]), grid3([a, east, y]), R.beam[0], R.beam[1], T.cream);
    addBeam(detail, GRID, grid3([a, READING.west, top - 0.04]), grid3([a, east, top - 0.04]), R.beam[0] + 0.16, 0.08, T.cream);
    bracket(detail, [a, READING.west], [0, 1], top - R.beam[1]);
    if (a < SOUTH_WALL || a > NORTH_WALL) bracket(detail, [a, READING.east], [0, -1], top - R.beam[1]);
  }
  const { north, south, west } = READING, wall = READING.east;
  for (const [p, q] of [
    [[south, west], [north, west]], [[south, wall], [south, west]], [[SOUTH_WALL, wall], [south, wall]], [[north, wall], [NORTH_WALL, wall]], [[north, west], [north, wall]],
  ] as const) crown(detail, p, q, top);
}

/** Adds the upper part of the hall to the built plan and returns it. */
export function addPeabodyRotunda(build: PlanInteriorBuild): PlanInteriorBuild {
  const { detail, glow } = build, gallery = build.storeys?.find((s) => s.id === "2");
  if (!gallery) throw new Error("Peabody Library needs its gallery floor");
  const top = CEILING.hall, slab = CONFIG.planInterior.slab, sides = HALL_CORNERS.map((_, i) => hallSide(i));

  for (const c of [...HALL_CORNERS, ...ARCADE]) capital(detail, c, COLUMN.shaft / 2);
  for (const c of [...PIERS, ...WALL_PIERS]) capital(detail, c, COLUMN.pier / 2);
  for (const s of sides) drawSpan(detail, s, gallery.y! - slab);
  // The four corners between the arches and the square round the hall.
  const [a, b0, b1] = [HALL_CORNERS[2]![0], READING.east, HALL_CORNERS[0]![1]];
  for (const i of [1, 3, 5, 7]) {
    const p = HALL_CORNERS[i]!, q = HALL_CORNERS[(i + 1) % 8]!;
    face(detail, [p, [Math.sign(p[0] + q[0]) * a, p[1] + q[1] > 0 ? b1 : b0], q].map((c): P3 => [...(c as Spot), top]), [0, 0, -1], T.plaster);
  }
  // Beams from the hall to the outer columns, piers and walls.
  const [north, south] = ARCADE as readonly [Spot, Spot], [pierNE, pierNW, pierSE, pierSW] = PIERS as readonly [Spot, Spot, Spot, Spot];
  for (const [p, q] of [
    [[NORTH_WALL, b0], north], [north, HALL_CORNERS[4]!], [HALL_CORNERS[5]!, south], [south, [SOUTH_WALL, b0]],
    [north, pierNW], [pierSW, south], [pierSE, pierSW], [[SOUTH_WALL, pierSE[1]], pierSE], [pierSW, [SOUTH_WALL, pierSW[1]]],
  ] as const) drawSpan(detail, straight(p, q, top), top);
  drawSpan(detail, straight(pierNW, pierNE, H.stairBeam), H.stairBeam);
  for (const b of [pierSE[1], pierSW[1]]) bracket(detail, [SOUTH_WALL, b], [1, 0], H.beam);
  const east = ARCHED.east.face;
  for (const [p, q] of [
    [[SOUTH_WALL, b0], [SOUTH_WALL, east]], [[SOUTH_WALL, east], [-1.7, east]], [[1.7, east], [5.7, east]], [[5.7, east], [5.7, 4.04]], [[5.7, 4.04], [NORTH_WALL, 4.04]],
    [[NORTH_WALL, 4.04], [NORTH_WALL, 1.95]], [[NORTH_WALL, -1.95], [NORTH_WALL, b0]],
  ] as const) crown(detail, q, p, top);

  const height = vault(detail, sides), rib = octagon(C.vault.rib), offCentre = (p: Spot): P3 => [...p, height(Math.hypot(...p), Math.atan2(p[1], p[0])) - 0.012];
  for (const [i, p] of rib.entries()) for (let k = 0; k < C.vault.ribParts; k++)
    addBeam(detail, GRID, grid3(offCentre(mix(p, rib[(i + 1) % 8]!, k / C.vault.ribParts))), grid3(offCentre(mix(p, rib[(i + 1) % 8]!, (k + 1) / C.vault.ribParts))), 0.09, 0.03, T.seafoamRib);
  lathe(detail, [0, 0], C.vault.moulding.map(([r, h]): Spot => [r, H.ring + h]), OPENING.sides * 2, T.cream);
  // Crossed bars with a boss in every panel of the round railing.
  for (let i = 0; i < OPENING.sides; i++) {
    const p = polar([0, 0], OPENING.radius, i / OPENING.sides * TAU), q = polar([0, 0], OPENING.radius, (i + 1) / OPENING.sides * TAU), [low, high] = C.railing.map((h) => gallery.y! + h) as [number, number];
    addBeam(gallery.detail, GRID, grid3([...p, low]), grid3([...q, high]), 0.02, 0.02, T.iron);
    addBeam(gallery.detail, GRID, grid3([...p, high]), grid3([...q, low]), 0.02, 0.02, T.iron);
    const m = mix(p, q, 0.5), y = (low + high) / 2;
    addBeam(gallery.detail, GRID, grid3([...mix(m, [0, 0], -0.01), y]), grid3([...mix(m, [0, 0], 0.01), y]), 0.09, 0.09, T.iron);
  }

  for (const at of C.chandelier.at) chandelier(detail, glow, at, height(Math.hypot(...at), Math.atan2(at[1], at[0])));
  for (const at of C.bowl.at) bowlLamp(detail, glow, at, top);

  const upper = gallery.y! + PLAN.storey - slab;
  stainedGlass(gallery.detail, gallery.glow, upper);
  for (let i = 0; i < 3; i++) lathe(gallery.glow, polar([0, 0], C.glass.lampRing, (i + 0.25) / 3 * TAU), [[0, upper - 0.09], [0.14, upper - 0.07], [0.18, upper - 0.01]], C.disc, T.lamp);

  readingRoom(detail, glow);
  const w = ARCHED;
  for (const s of w.west.at) archedHead(detail, (p, d) => [p, w.west.face - d], s, w.west, T.green);
  for (const s of w.south.at) archedHead(detail, (p, d) => [w.south.face - d, p], s, w.south, T.green);
  for (const s of w.north.at) archedHead(detail, (p, d) => [w.north.face + d, p], s, w.north, T.green);
  for (const s of w.east.at) archedHead(detail, (p, d) => [p, w.east.face + d], s, w.east, T.ochre);
  return build;
}
