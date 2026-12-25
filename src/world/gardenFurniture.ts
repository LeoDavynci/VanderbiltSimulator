// Rails, benches, signs, tables and small metalwork of the Garland rock garden (opt-in Massing.gardenKit). Pure, no Babylon imports.
// What a player can bump into goes in the main mesh, fine parts in its draw-only detail layer.
import type { Massing } from "../../shared/buildingSpecs";
import type { GardenItem, GardenSpot, RailPoint } from "../../shared/gardenKit";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { gridSeat, type FurnitureSeat } from "../props/furnitureSeats";
import { terrainSurfaceAt } from "./buildingFacadeGrade";
import { detailOf, tri, vert, type MeshData, type V } from "./buildingGeometry";
import { pavementLift } from "./buildingPaving";
import { pointInRing, seeded } from "./buildingParts";
import { addWorldBeam } from "./interiorParts";

const G = CONFIG.gardenFurniture, C = G.colors;
const RAD = Math.PI / 180;
type Rgba = readonly number[];
type P2 = readonly [number, number];
type Item<K extends GardenItem["kind"]> = Extract<GardenItem, { kind: K }>;
type Ground = (u: number, w: number) => number;

const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const shade = (c: Rgba, k: number): number[] => c.map((v, i) => (i < 3 ? Math.min(1, v * k) : v));

/** Flat convex polygon facing n. */
function poly(m: MeshData, points: readonly V[], n: V, color: Rgba): void {
  const ids = points.map((p) => vert(m, p, n, [0, 0], color));
  for (let i = 2; i < ids.length; i++) tri(m, ids[0]!, ids[i - 1]!, ids[i]!, n);
}

/** Turned shape on an upright axis: flat faces between [radius, height] rings, open ends. flute < 1 pulls every other corner in. */
export function addLathe(m: MeshData, [x, y, z]: V, profile: readonly P2[], sides: number, color: Rgba, flute = 1, phase = 0): void {
  const at = (i: number, [r, h]: P2): V => {
    const a = ((i + phase) / sides) * Math.PI * 2, k = i % 2 ? r * flute : r;
    return [x + Math.sin(a) * k, y + h, z + Math.cos(a) * k];
  };
  for (let j = 1; j < profile.length; j++) {
    const low = profile[j - 1]!, high = profile[j]!;
    for (let i = 0; i < sides; i++) {
      const q = [at(i, low), at(i + 1 === sides ? 0 : i + 1, low), at(i + 1 === sides ? 0 : i + 1, high), at(i, high)];
      const mid = ((i + 0.5 + phase) / sides) * Math.PI * 2;
      let n = cross(sub(q[2]!, q[0]!), sub(q[3]!, q[1]!));
      if (Math.hypot(...n) < 1e-9) continue;
      n = unit(n);
      // Outward, or up or down on a level ring.
      const flat = Math.abs(high[1] - low[1]) < 1e-6;
      const out = flat ? (high[0] < low[0] ? n[1] : -n[1]) : n[0] * Math.sin(mid) + n[2] * Math.cos(mid);
      if (out < 0) n = [-n[0], -n[1], -n[2]];
      poly(m, low[0] < 1e-6 ? [q[0]!, q[2]!, q[3]!] : high[0] < 1e-6 ? [q[0]!, q[1]!, q[2]!] : q, n, color);
    }
  }
}

/** Pipe swept along a line, mitred at the bends and capped. */
export function addPipe(m: MeshData, line: readonly V[], radius: number, sides: number, color: Rgba): void {
  const rings = line.map((p, i) => {
    const before = unit(sub(p, line[Math.max(0, i - 1)]!)), after = unit(sub(line[Math.min(line.length - 1, i + 1)]!, p));
    const dir = i === 0 ? after : i === line.length - 1 ? before : unit([before[0] + after[0], before[1] + after[1], before[2] + after[2]]);
    const stretch = i === 0 || i === line.length - 1 ? 1 : 1 / Math.max(0.5, before[0] * dir[0] + before[1] * dir[1] + before[2] * dir[2]);
    const side = unit(cross([0, 1, 0], dir)), up = cross(dir, side);
    return Array.from({ length: sides }, (_, k): V => {
      const a = ((k + 0.5) / sides) * Math.PI * 2, s = Math.cos(a) * radius * stretch, t = Math.sin(a) * radius;
      return [p[0] + side[0] * s + up[0] * t, p[1] + side[1] * s + up[1] * t, p[2] + side[2] * s + up[2] * t];
    });
  });
  for (let i = 1; i < rings.length; i++) for (let k = 0; k < sides; k++) {
    const a = rings[i - 1]!, b = rings[i]!, l = (k + 1) % sides;
    const mid: V = [(a[k]![0] + a[l]![0]) / 2, (a[k]![1] + a[l]![1]) / 2, (a[k]![2] + a[l]![2]) / 2];
    poly(m, [a[k]!, a[l]!, b[l]!, b[k]!], unit(sub(mid, line[i - 1]!)), color);
  }
  const last = line.length - 1;
  poly(m, rings[0]!, unit(sub(line[0]!, line[1]!)), color);
  poly(m, rings[last]!, unit(sub(line[last]!, line[last - 1]!)), color);
}

/** Catmull-Rom curve through the points, a sample about every `step` meters. */
export function smoothLine(points: readonly P2[], step: number): P2[] {
  const out: P2[] = [];
  const at = (i: number): P2 => points[Math.max(0, Math.min(points.length - 1, i))]!;
  for (let i = 0; i + 1 < points.length; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const f = (j: 0 | 1): number => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
      out.push([f(0), f(1)]);
    }
  }
  return [...out, points[points.length - 1]!];
}

interface RailLine { line: { u: number; w: number; foot: number; along: number }[]; posts: { u: number; w: number; foot: number; turn: number }[] }

/** Where a rail runs: its foot line and the posts, evenly spaced with one at each end. */
export function railLine(rail: { points: readonly RailPoint[]; flight?: true; spacing?: number }, ground: Ground, baseY = 0): RailLine {
  const R = G.rail;
  const plan: P2[] = rail.flight ? rail.points.map(([u, w]): P2 => [u, w]) : smoothLine(rail.points.map(([u, w]): P2 => [u, w]), R.step);
  let along = 0;
  const raw = plan.map(([u, w], i) => {
    if (i) along += Math.hypot(u - plan[i - 1]![0], w - plan[i - 1]![1]);
    const fixed = rail.flight ? rail.points[i]![2] : undefined;
    return { u, w, along, foot: fixed === undefined ? ground(u, w) : baseY + fixed };
  });
  const line = rail.flight ? raw : raw.map((p) => {
    // The window shrinks toward the ends so the average stays centred on the point.
    const reach = Math.min(R.smooth, p.along, along - p.along);
    const near = raw.filter((q) => Math.abs(q.along - p.along) <= reach + 1e-6);
    return { ...p, foot: near.reduce((sum, q) => sum + q.foot, 0) / near.length };
  });
  const count = Math.max(1, Math.round(along / (rail.spacing ?? R.spacing)));
  const posts = Array.from({ length: count + 1 }, (_, i) => {
    const d = Math.min(along - R.post / 2, Math.max(R.post / 2, (along * i) / count));
    const k = Math.max(1, line.findIndex((p) => p.along >= d));
    const a = line[k - 1]!, b = line[k]!, t = (d - a.along) / (b.along - a.along);
    return { u: a.u + (b.u - a.u) * t, w: a.w + (b.w - a.w) * t, foot: a.foot + (b.foot - a.foot) * t, turn: Math.atan2(b.w - a.w, b.u - a.u) / RAD };
  });
  return { line, posts };
}

/** Height of what one stands on at (u, w): raised paving, else draped paving, else the terrain. */
export function gardenGround(mass: Massing, baseY: number, groundAt: (x: number, z: number) => number): Ground {
  return (u, w) => {
    const [x, z] = gridPoint(mass.grid, u, w);
    let high = terrainSurfaceAt(groundAt, x, z);
    const terrain = high;
    for (const p of mass.pavements ?? []) {
      if (pointInRing(u, w, p.points)) high = Math.max(high, (p.y === undefined ? terrain : baseY + p.y) + pavementLift(p));
    }
    for (const s of mass.slabs ?? []) {
      if (s.facadeGrade && s.y0 !== undefined && u >= s.u[0] && u <= s.u[1] && w >= s.w[0] && w <= s.w[1]) high = Math.max(high, baseY + s.y0 + s.h);
    }
    return high;
  };
}

/** Local frame of an item: x to the right of someone looking at its front, y up, z out of its front. */
function frameOf(grid: number, { u, w, facing }: GardenSpot, y: number) {
  const [cx, cz] = gridPoint(grid, u, w);
  const [fx, fz] = gridPoint(grid, Math.cos(facing * RAD), Math.sin(facing * RAD));
  const [rx, rz] = gridPoint(grid, Math.sin(facing * RAD), -Math.cos(facing * RAD));
  const dir = (x: number, h: number, z: number): V => [rx * x + fx * z, h, rz * x + fz * z];
  const at = (x: number, h: number, z: number): V => { const d = dir(x, h, z); return [cx + d[0], y + h, cz + d[2]]; };
  const bar = (m: MeshData, a: V, b: V, width: number, depth: number, color: Rgba): void => addWorldBeam(m, at(...a), at(...b), width, depth, color);
  const box = (m: MeshData, x: P2, h: P2, z: P2, color: Rgba): void => {
    const corner = (i: number, j: number, k: number): V => at(x[i]!, h[j]!, z[k]!);
    for (const s of [0, 1]) {
      const n = s ? 1 : -1;
      poly(m, [corner(s, 0, 0), corner(s, 0, 1), corner(s, 1, 1), corner(s, 1, 0)], dir(n, 0, 0), color);
      poly(m, [corner(0, 0, s), corner(1, 0, s), corner(1, 1, s), corner(0, 1, s)], dir(0, 0, n), color);
      if (s) poly(m, [corner(0, s, 0), corner(1, s, 0), corner(1, s, 1), corner(0, s, 1)], [0, n, 0], color);
    }
  };
  return { at, dir, bar, box };
}

function addRail(m: MeshData, grid: number, rail: Item<"rail">, baseY: number, ground: Ground): void {
  const R = G.rail, detail = detailOf(m);
  const { line, posts } = railLine(rail, ground, baseY);
  const lifted = (h: number): V[] => line.map((p) => { const [x, z] = gridPoint(grid, p.u, p.w); return [x, p.foot + h, z]; });
  addPipe(m, lifted(R.height), R.radius, R.sides, C.iron);
  if (rail.curb) addPipe(detail, lifted(R.curbHeight), R.curb / 2 * Math.SQRT2, 4, C.iron);
  for (const post of posts) {
    const f = frameOf(grid, { u: post.u, w: post.w, facing: post.turn }, post.foot), h = R.post / 2, p = R.plate / 2;
    f.box(m, [-h, h], [-R.sink, R.height], [-h, h], C.iron);
    if (!rail.flight) f.box(detail, [-p, p], [-R.sink, R.plateH], [-p, p], C.iron);
  }
}

/** Panel tilted back from the viewer: maps a point on its face (x right, y up the face, lift off it) to the world. */
function panelOf(f: ReturnType<typeof frameOf>, height: number, tilt: number) {
  const s = Math.sin(tilt * RAD), c = Math.cos(tilt * RAD);
  const at = (x: number, y: number, lift: number): V => f.at(x, height + y * s + lift * c, -y * c + lift * s);
  const n = f.dir(0, c, s);
  const face = (m: MeshData, points: readonly P2[], lift: number, color: Rgba): void => poly(m, points.map(([x, y]) => at(x, y, lift)), n, color);
  const rect = (m: MeshData, x0: number, y0: number, x1: number, y1: number, lift: number, color: Rgba): void => face(m, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], lift, color);
  const board = (m: MeshData, w: number, h: number, thick: number, color: Rgba): void => {
    const ring: P2[] = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
    face(m, ring, 0, color);
    poly(m, ring.map(([x, y]) => at(x, y, -thick)), [-n[0], -n[1], -n[2]], color);
    ring.forEach(([x0, y0], i) => {
      const [x1, y1] = ring[(i + 1) % 4]!, mid = at((x0 + x1) / 2, (y0 + y1) / 2, 0);
      poly(m, [at(x0, y0, 0), at(x1, y1, 0), at(x1, y1, -thick), at(x0, y0, -thick)], unit(sub(mid, at(0, 0, 0))), color);
    });
  };
  return { face, rect, board };
}

function addLabel(m: MeshData, grid: number, item: Item<"label">, y: number): void {
  const L = G.label, detail = detailOf(m), f = frameOf(grid, item, y), s = L.stake / 2;
  f.box(detail, [-s, s], [-0.1, L.height], [-s, s], C.iron);
  const p = panelOf(f, L.height, L.tilt), [w, h] = L.plate;
  p.board(detail, w, h, L.thick, C.plate);
  const random = seeded(`label${item.seed}`);
  for (const row of [0.16, -0.12]) { // name and origin, too small to read
    const half = w * (0.24 + random() * 0.14);
    p.rect(detail, -half, row * h - L.line / 2, half, row * h + L.line / 2, G.detailLift, C.line);
  }
}

/** Block capitals as strokes in a 1 x 1 box, only the letters the sign needs. */
const LETTERS: Record<string, readonly (readonly P2[])[]> = {
  A: [[[0, 0], [0.5, 1], [1, 0]], [[0.2, 0.36], [0.8, 0.36]]],
  C: [[[1, 0.85], [0.75, 1], [0.25, 1], [0, 0.75], [0, 0.25], [0.25, 0], [0.75, 0], [1, 0.15]]],
  D: [[[0, 0], [0, 1], [0.6, 1], [1, 0.7], [1, 0.3], [0.6, 0], [0, 0]]],
  E: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.52], [0.8, 0.52]]],
  G: [[[1, 0.85], [0.75, 1], [0.25, 1], [0, 0.75], [0, 0.25], [0.25, 0], [0.75, 0], [1, 0.2], [1, 0.48], [0.55, 0.48]]],
  K: [[[0, 0], [0, 1]], [[1, 1], [0, 0.4]], [[0.32, 0.6], [1, 0]]],
  N: [[[0, 0], [0, 1], [1, 0], [1, 1]]],
  O: [[[0.25, 0], [0, 0.25], [0, 0.75], [0.25, 1], [0.75, 1], [1, 0.75], [1, 0.25], [0.75, 0], [0.25, 0]]],
  R: [[[0, 0], [0, 1], [0.75, 1], [1, 0.82], [1, 0.62], [0.75, 0.45], [0, 0.45]], [[0.5, 0.45], [1, 0]]],
};

/** The strokes of a line of capitals as flat quads, `height` tall, starting at (x, y). */
export function letterQuads(text: string, x: number, y: number, height: number, stroke: number): P2[][] {
  const wide = height * 0.66, pitch = wide + stroke * 2.1, out: P2[][] = [];
  [...text].forEach((letter, i) => {
    for (const line of LETTERS[letter] ?? []) for (let k = 1; k < line.length; k++) {
      const at = ([a, b]: P2): P2 => [x + i * pitch + a * wide, y + b * height];
      const p = at(line[k - 1]!), q = at(line[k]!), l = Math.hypot(q[0] - p[0], q[1] - p[1]), h = stroke / 2;
      const dx = ((q[0] - p[0]) / l) * h, dy = ((q[1] - p[1]) / l) * h; // half a stroke along, so corners close
      out.push([[p[0] - dx - dy, p[1] - dy + dx], [p[0] - dx + dy, p[1] - dy - dx], [q[0] + dx + dy, q[1] + dy - dx], [q[0] + dx - dy, q[1] + dy + dx]]);
    }
  });
  return out;
}

function addLectern(m: MeshData, grid: number, item: Item<"lectern">, y: number): void {
  const L = G.lectern, f = frameOf(grid, item, y), half = L.post / 2;
  const detail = detailOf(m), [w, h] = L.panel;
  f.box(m, [-half, half], [-0.2, L.height - 0.06], [-half, half], C.frame);
  const p = panelOf(f, L.height, L.tilt);
  p.board(detail, w, h, L.thick, C.frame); // with its face, since lying snow lifts the main mesh a little
  // Face, bottom left (0, 0) to top right (1, 1) inside the frame.
  const iw = w - 2 * L.frame, ih = h - 2 * L.frame;
  const X = (a: number): number => (a - 0.5) * iw, Y = (b: number): number => (b - 0.5) * ih;
  const rect = (a0: number, b0: number, a1: number, b1: number, layer: number, color: Rgba): void => p.rect(detail, X(a0), Y(b0), X(a1), Y(b1), L.layers[layer]!, color);
  rect(0, 0, 1, 1, 0, C.sheet);
  rect(0.05, 0.93, 0.3, 0.945, 1, C.ink); // header text in the white band along the top
  rect(0.5, 0.91, 0.95, 0.93, 1, C.ink);
  // Picture of rocks: a field of flat facets in greys, cut from a jittered lattice.
  const cols = 7, rows = 4, x0 = 0.38, x1 = 1, y0 = 0.06, y1 = 0.84, random = seeded("rock garden sign");
  const grain = Array.from({ length: (cols + 1) * (rows + 1) }, (_, i): P2 => {
    const c = i % (cols + 1), r = Math.floor(i / (cols + 1));
    const jx = c && c < cols ? (random() - 0.5) * 0.8 : 0, jy = r && r < rows ? (random() - 0.5) * 0.8 : 0;
    return [X(x0 + ((c + jx) / cols) * (x1 - x0)), Y(y0 + ((r + jy) / rows) * (y1 - y0))];
  });
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * (cols + 1) + c, q = [grain[i]!, grain[i + 1]!, grain[i + cols + 2]!, grain[i + cols + 1]!];
    for (const t of [[0, 1, 2], [0, 2, 3]]) {
      const k = random();
      p.face(detail, t.map((v) => q[v]!), L.layers[1], C.rockDark.map((v, j) => v + (C.rockLight[j]! - v) * k));
    }
  }
  // Dark hexagon with the title and pale body lines.
  p.face(detail, ([[0.03, 0.2], [0.1, 0.12], [0.44, 0.12], [0.58, 0.48], [0.44, 0.84], [0.03, 0.84]] as const).map(([a, b]): P2 => [X(a), Y(b)]), L.layers[2], C.hexagon);
  for (const [text, row] of [["ROCK", 0.72], ["GARDEN", 0.585]] as const) {
    for (const quad of letterQuads(text, X(0.065), Y(row), L.letter, L.stroke)) p.face(detail, quad, L.layers[3], C.title);
  }
  for (const [i, end] of [0.5, 0.52, 0.47, 0.34, 0.48, 0.45, 0.46, 0.3].entries()) rect(0.065, 0.51 - i * 0.045, end * 0.92, 0.522 - i * 0.045, 3, C.line);
  // Scan block: a square of random cells, deliberately not a working code.
  const cells = 9, s = 0.115, sy = (s * iw) / ih;
  rect(0.6, 0.1, 0.6 + s, 0.1 + sy, 2, C.sheet);
  for (let a = 0; a < cells; a++) for (let b = 0; b < cells; b++) if (random() < 0.45) {
    rect(0.605 + (a / cells) * (s - 0.01), 0.108 + (b / cells) * (sy - 0.016), 0.605 + ((a + 1) / cells) * (s - 0.01), 0.108 + ((b + 1) / cells) * (sy - 0.016), 3, C.hexagon);
  }
}

function addBench(m: MeshData, grid: number, item: Item<"bench">, y: number): void {
  const B = G.bench, detail = detailOf(m), f = frameOf(grid, item, y), random = seeded(`bench${item.seed}`);
  const hx = item.length / 2, hz = B.depth / 2, t = B.slatThick, low = 0.02;
  // Solid core, its ends set back behind the steel frame.
  f.box(m, [-hx + B.recess, hx - B.recess], [-0.1, B.height - t], [-hz + t, hz - t], C.gap); // stays below the slats
  const wood = (): number[] => shade(C.wood, 1 + (random() - 0.5) * 2 * B.tint);
  const across = (B.depth + B.slatGap) / B.topSlats, tall = (B.height - t - low + B.slatGap) / B.sideSlats;
  for (let i = 0; i < B.topSlats; i++) f.box(detail, [-hx, hx], [B.height - t, B.height], [-hz + i * across, -hz + (i + 1) * across - B.slatGap], wood());
  for (const side of [-1, 1]) for (let i = 0; i < B.sideSlats; i++) {
    const z: P2 = side < 0 ? [-hz, -hz + t] : [hz - t, hz];
    f.box(detail, [-hx, hx], [low + i * tall, low + (i + 1) * tall - B.slatGap], z, wood());
  }
  for (const side of [-1, 1]) { // black steel frame in each open end
    const x = side * (hx - B.frame / 2 - 0.01), i = hz - t - B.frame / 2;
    f.bar(detail, [x, 0, -i], [x, B.height - t, -i], B.frame, B.frame, C.iron);
    f.bar(detail, [x, 0, i], [x, B.height - t, i], B.frame, B.frame, C.iron);
    for (const h of [low + B.frame / 2, B.height - t - B.frame / 2]) f.bar(detail, [x, h, -i], [x, h, i], B.frame, B.frame, C.iron);
    const end = side * (hx - B.recess + G.detailLift);
    poly(detail, [f.at(end, low, -i), f.at(end, low, i), f.at(end, B.height - t, i), f.at(end, B.height - t, -i)], f.dir(side, 0, 0), C.iron);
  }
}

function addBollard(m: MeshData, grid: number, item: Item<"bollard">, y: number): void {
  const B = G.bollard, detail = detailOf(m), f = frameOf(grid, item, y), h = B.size / 2, cap = item.height - B.cap;
  f.box(m, [-h, h], [-0.15, cap - B.slot], [-h, h], C.bollard);
  f.box(m, [-h, h], [cap, item.height], [-h, h], shade(C.bollard, 1.12));
  f.box(detail, [-h + 0.02, h - 0.02], [cap - B.slot, cap], [-h + 0.02, h - 0.02], C.iron);
  // Light slot in the front face.
  const z = h + G.detailLift, top = cap - 0.13;
  poly(detail, [f.at(-0.05, top, z), f.at(0.05, top, z), f.at(0.05, top + 0.018, z), f.at(-0.05, top + 0.018, z)], f.dir(0, 0, 1), C.iron);
}

function addBandedPost(m: MeshData, grid: number, item: Item<"bandedPost">, y: number): void {
  const B = G.bandedPost, [x, z] = gridPoint(grid, item.u, item.w), o: V = [x, y, z], r = B.radius, h = B.height;
  addLathe(m, o, [[r, -0.1], [r, h - r * 0.5], [r * 0.7, h], [0, h]], B.sides, C.iron);
  for (const at of B.bands) addLathe(detailOf(m), o, [[r + G.detailLift, at], [r + G.detailLift, at + B.band]], B.sides, C.gold);
}

function addGrate(m: MeshData, grid: number, item: Item<"grate">, ground: Ground): void {
  const K = G.grate, detail = detailOf(m), f = frameOf(grid, item, ground(item.u, item.w)), [w, d] = item.size;
  const [plate, hole] = item.rust ? [C.rust, C.rustHole] : [C.drain, C.drainHole];
  // Lies on the slope: each corner sits at the ground under it.
  const c = Math.cos(item.facing * RAD), s = Math.sin(item.facing * RAD), centre = ground(item.u, item.w);
  const lift = (x: number, z: number): number => ground(item.u + z * c + x * s, item.w + z * s - x * c) - centre;
  const [a, b, e] = [lift(-w / 2, -d / 2), lift(w / 2, -d / 2), lift(-w / 2, d / 2)];
  const at = (x: number, z: number, h: number): V => f.at(x, h + a + ((b - a) * (x + w / 2)) / w + ((e - a) * (z + d / 2)) / d, z);
  const n = unit(cross(sub(at(0, 1, 0), at(0, 0, 0)), sub(at(1, 0, 0), at(0, 0, 0))));
  const up: V = n[1] < 0 ? [-n[0], -n[1], -n[2]] : n;
  const quad = (x0: number, z0: number, x1: number, z1: number, h: number, color: Rgba): void => poly(detail, [at(x0, z0, h), at(x1, z0, h), at(x1, z1, h), at(x0, z1, h)], up, color);
  quad(-w / 2, -d / 2, w / 2, d / 2, K.height, plate);
  const ring: P2[] = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
  ring.forEach(([x0, z0], i) => {
    const [x1, z1] = ring[(i + 1) % 4]!;
    poly(detail, [at(x0, z0, -0.1), at(x1, z1, -0.1), at(x1, z1, K.height), at(x0, z0, K.height)], f.dir(x0 + x1, 0, z0 + z1), shade(plate, 0.8));
  });
  const pitch = item.rust ? K.pitch : K.pitch / 2.4, hw = item.rust ? K.hole / 2 : K.hole / 5, rim = item.rust ? K.frame : K.frame / 2;
  const nx = Math.floor((w - 2 * rim) / pitch), nz = item.rust ? Math.floor((d - 2 * rim) / pitch) : 1;
  const long = item.rust ? hw : d / 2 - rim; // the drain has slots, the big plate square holes
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = (i - (nx - 1) / 2) * pitch, z = (j - (nz - 1) / 2) * pitch;
    quad(x - hw, z - long, x + hw, z + long, K.height + G.detailLift, hole);
  }
}

function addTable(m: MeshData, grid: number, item: Item<"table">, y: number): void {
  const T = G.table, color = item.tone === "cafe" ? C.cafe : C.dark, detail = detailOf(m);
  const [x, z] = gridPoint(grid, item.u, item.w), o: V = [x, y, z];
  addLathe(m, o, [[T.stem[0], 0.05], [T.stem[1], T.height - T.top]], 8, color);
  addLathe(m, o, [[0, T.height - T.top], [T.radius, T.height - T.top], [T.radius, T.height], [0, T.height]], T.sides, color);
  for (let i = 0; i < 4; i++) { // four flat feet
    const f = frameOf(grid, { ...item, facing: 45 + i * 90 }, y);
    f.bar(detail, [0, 0.07, 0.02], [0, 0.02, T.foot], 0.05, 0.03, color);
  }
}

function addChair(m: MeshData, grid: number, item: Item<"chair">, y: number): void {
  const K = G.chair, detail = detailOf(m), f = frameOf(grid, item, y), color = item.tone === "cafe" ? C.cafeChair : item.tone === "lawn" ? C.lawnChair : C.silver;
  const hx = K.width / 2 - K.tube / 2, front = K.depth / 2, back = -K.depth / 2, t = K.tube;
  const lean = (h: number): number => back - (K.lean * (h - K.seat)) / (K.back - K.seat);
  f.box(m, [-hx + t, hx - t], [K.seat - 0.03, K.seat - 0.012], [back + t, front - t], shade(color, 0.55)); // shadow under the slats, also what one bumps into
  for (const side of [-1, 1]) {
    const x = side * hx, foot = side * (hx + 0.01);
    f.bar(detail, [foot, 0, front + K.splay], [x, K.arm - 0.03, front - 0.05], t, t, color);
    f.bar(detail, [foot, 0, back - K.splay], [x, K.seat, back], t, t, color);
    f.bar(detail, [x, K.seat, back], [x, K.back, lean(K.back)], t, t, color);
    f.bar(detail, [x, K.seat - 0.02, back], [x, K.seat - 0.02, front], t, t, color);
    f.bar(detail, [x, K.arm - 0.02, front - 0.06], [x, K.arm, lean(K.arm)], t * 1.5, t * 0.8, color); // arm
  }
  for (let i = 0; i < K.seatSlats; i++) {
    const z = back + ((i + 0.5) / K.seatSlats) * K.depth;
    f.bar(detail, [-hx, K.seat, z], [hx, K.seat, z], K.slat, 0.012, color);
  }
  for (let i = 0; i < K.backSlats; i++) {
    const h = K.seat + 0.05 + ((i + 0.5) / K.backSlats) * (K.back - K.seat - 0.05);
    f.bar(detail, [-hx, h, lean(h)], [hx, h, lean(h)], 0.012, K.slat * 0.72, color);
  }
}

function addBistroTable(m: MeshData, grid: number, item: Item<"bistroTable">, y: number): void {
  const T = G.bistroTable, detail = detailOf(m), f = frameOf(grid, item, y), color = C[item.tone], [x, z] = gridPoint(grid, item.u, item.w), under = T.height - T.top;
  addLathe(m, [x, y, z], [[0, under], [T.radius, under], [T.radius, T.height], [0, T.height]], T.sides, color);
  for (const side of [-1, 1]) { // two leg frames that cross under the top
    const h = side * T.half, foot = side * T.foot;
    for (const lean of [-1, 1]) f.bar(detail, [h * 0.8, 0, lean * foot], [h * 0.8, under, -lean * foot * 0.72], T.tube, T.tube, color);
    f.bar(detail, [-T.half * 0.8, 0.02, foot], [T.half * 0.8, 0.02, foot], T.tube, T.tube, color);
  }
}

function addFoldingChair(m: MeshData, grid: number, item: Item<"foldingChair">, y: number): void {
  const K = G.foldingChair, detail = detailOf(m), f = frameOf(grid, item, y), color = C[item.tone], hx = K.width / 2, hz = K.depth / 2, t = K.tube;
  f.box(m, [-hx + t, hx - t], [K.seat - 0.03, K.seat - 0.012], [-hz + t, hz - t], shade(color, 0.6)); // shade under the slats, also what one bumps into
  for (const side of [-1, 1]) {
    const x = side * hx;
    f.bar(detail, [x, 0, hz + K.splay], [x, K.seat, -hz], t, t, color); // front foot up to the back of the seat
    f.bar(detail, [x, K.seat, -hz], [x, K.back, -hz - K.lean], t, t, color);
    f.bar(detail, [x * 0.86, 0, -hz - K.splay], [x * 0.86, K.seat, hz * 0.8], t, t, color);
  }
  for (const z of [hz + K.splay * 0.7, -hz - K.splay * 0.7]) f.bar(detail, [-hx, 0.06, z], [hx, 0.06, z], t * 0.8, t * 0.8, color);
  for (let i = 0; i < K.slats; i++) {
    const z = -hz + ((i + 0.5) / K.slats) * K.depth;
    f.bar(detail, [-hx, K.seat, z], [hx, K.seat, z], K.slat, 0.012, color);
  }
  for (const h of K.rests) {
    const z = -hz - (K.lean * (h - K.seat)) / (K.back - K.seat);
    f.bar(detail, [-hx, h, z], [hx, h, z], 0.012, K.rest, color);
  }
}

function addTub(m: MeshData, grid: number, item: Item<"tub">, y: number): void {
  const K = G.tub, detail = detailOf(m), f = frameOf(grid, item, y);
  const [x, z] = gridPoint(grid, item.u, item.w);
  addLathe(m, [x, y, z], [[0, K.seat - 0.02], [K.radius * 0.72, K.seat - 0.02], [K.radius * 0.72, K.seat], [0, K.seat]], 10, C.silver);
  const rim: V[] = [];
  for (let i = 0; i < K.rods; i++) { // rods fan up from the seat to a rim that drops toward the front
    const a = (0.5 + ((i / (K.rods - 1)) * 2 - 1) * 0.72) * Math.PI * -1, behind = -Math.sin(a);
    const top: V = [Math.cos(a) * K.radius, K.seat + 0.12 + (K.back - K.seat - 0.12) * (0.5 + behind / 2), Math.sin(a) * K.radius];
    rim.push(top);
    f.bar(detail, [Math.cos(a) * K.radius * 0.7, K.seat, Math.sin(a) * K.radius * 0.7], top, K.rod, K.rod, C.silver);
  }
  for (let i = 1; i < rim.length; i++) f.bar(detail, rim[i - 1]!, rim[i]!, K.rod * 1.7, K.rod * 1.7, C.silver);
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
    f.bar(detail, [sx * K.radius * 0.45, K.seat, sz * K.radius * 0.45], [sx * K.radius * 0.72, 0, sz * K.radius * 0.72], K.rod * 1.4, K.rod * 1.4, C.silver);
  }
}

function addBin(m: MeshData, grid: number, item: Item<"bin">, y: number): void {
  const B = G.bin, [x, z] = gridPoint(grid, item.u, item.w), o: V = [x, y, z], detail = detailOf(m), r = B.radius;
  addLathe(m, o, [[r * 0.86, 0], [r * 0.95, B.height * 0.8], [r * 0.8, B.height * 0.82], [r * 0.8, B.height - 0.05], [r, B.height - 0.05], [r, B.height], [r * 0.55, B.height], [r * 0.5, B.height - 0.12], [0, B.height - 0.12]], 12, C.bin);
  for (let i = 0; i < B.slats; i++) {
    const f = frameOf(grid, { ...item, facing: (i / B.slats) * 360 }, y);
    f.bar(detail, [0, 0.02, r * 0.92], [0, B.height - 0.03, r * 0.99], 0.045, 0.012, shade(C.bin, 1.5));
  }
}

function addWallLight(m: MeshData, grid: number, item: Item<"wallLight">, y: number): void {
  const [w, h, d] = G.wallLight[item.tone], f = frameOf(grid, item, y + item.y), detail = detailOf(m);
  const color = item.tone === "white" ? C.white : C.iron, x = w / 2;
  f.box(detail, [-x * 0.6, x * 0.6], [-h * 0.3, h * 0.3], [-0.1, d * 0.3], shade(color, 0.85)); // back box, set into the wall
  f.box(detail, [-x, x], [0, h / 2], [d * 0.25, d], color);
  f.box(detail, [-x * 0.8, x * 0.8], [-h / 2, 0], [d * 0.3, d * 0.92], shade(color, 0.9));
  if (item.tone === "white") for (let i = -2; i <= 2; i++) f.bar(detail, [i * x * 0.4, h * 0.1, d + 0.003], [i * x * 0.4, h * 0.42, d + 0.003], 0.012, 0.006, shade(color, 0.6));
}

/** Draw every garden item, each standing on the paving or ground under it. */
export function addGardenKit(m: MeshData, mass: Massing, baseY: number, groundAt: (x: number, z: number) => number): void {
  const ground = gardenGround(mass, baseY, groundAt), grid = mass.grid;
  for (const item of mass.gardenKit ?? []) {
    if (item.kind === "rail") { addRail(m, grid, item, baseY, ground); continue; }
    const y = ground(item.u, item.w);
    switch (item.kind) {
      case "label": addLabel(m, grid, item, y); break;
      case "lectern": addLectern(m, grid, item, y); break;
      case "bench": addBench(m, grid, item, y); break;
      case "bollard": addBollard(m, grid, item, y); break;
      case "bandedPost": addBandedPost(m, grid, item, y); break;
      case "grate": addGrate(m, grid, item, ground); break;
      case "table": addTable(m, grid, item, y); break;
      case "bistroTable": addBistroTable(m, grid, item, y); break;
      case "chair": addChair(m, grid, item, y); break;
      case "foldingChair": addFoldingChair(m, grid, item, y); break;
      case "tub": addTub(m, grid, item, y); break;
      case "bin": addBin(m, grid, item, y); break;
      case "wallLight": addWallLight(m, grid, item, y); break;
    }
  }
}

/** Seats on the garden's chairs and benches, two to a bench. */
export function gardenSeats(mass: Massing, baseY: number, groundAt: (x: number, z: number) => number): FurnitureSeat[] {
  if (!mass.gardenKit) return [];
  const ground = gardenGround(mass, baseY, groundAt);
  return mass.gardenKit.flatMap((item) => {
    if (item.kind !== "bench" && item.kind !== "chair" && item.kind !== "foldingChair" && item.kind !== "tub") return [];
    const y = ground(item.u, item.w), du = Math.cos(item.facing * RAD), dw = Math.sin(item.facing * RAD);
    if (item.kind !== "bench") return [gridSeat(mass.grid, item.u, item.w, y, du, dw, G[item.kind].seat)];
    return [-1, 1].map((side) => gridSeat(mass.grid, item.u - (dw * side * item.length) / 4, item.w + (du * side * item.length) / 4, y, du, dw, G.bench.height, "bench"));
  });
}
