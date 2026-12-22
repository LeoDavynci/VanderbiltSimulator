// Finds triangles that lie in the same plane, face the same way, overlap and look different: those are what z fight.
// Pure math over plain triangles, so it can be unit tested without the game.

export type V3 = readonly [number, number, number];

export interface Tri {
  p: readonly [V3, V3, V3];
  n: V3; // unit normal
  look: string; // material and, for vertex colored meshes, color. Equal looks with equal uvs cannot be seen fighting.
  uv: readonly [readonly [number, number], readonly [number, number], readonly [number, number]];
  owner: string; // building id
}

export interface Overlap { a: Tri; b: Tri; area: number; at: V3 }

type P2 = [number, number];

const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): [number, number, number] =>
  [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export const areaOf = ({ p: [a, b, c] }: Tri): number =>
  Math.hypot(...cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]])) / 2;

const signed = (q: readonly P2[]): number => {
  let s = 0;
  for (let i = 0; i < q.length; i++) {
    const [x0, y0] = q[i]!, [x1, y1] = q[(i + 1) % q.length]!;
    s += x0 * y1 - x1 * y0;
  }
  return s / 2;
};

/** Sutherland-Hodgman: the part of polygon `subject` inside the convex polygon `clip`. */
export function clipPolygon(subject: readonly P2[], clip: readonly P2[]): P2[] {
  const turn = signed(clip) > 0 ? 1 : -1;
  let out = [...subject];
  for (let i = 0; i < clip.length && out.length; i++) {
    const [ax, ay] = clip[i]!, [bx, by] = clip[(i + 1) % clip.length]!;
    const side = ([x, y]: P2) => turn * ((bx - ax) * (y - ay) - (by - ay) * (x - ax));
    const next: P2[] = [];
    for (let j = 0; j < out.length; j++) {
      const s = out[j]!, e = out[(j + 1) % out.length]!;
      const ds = side(s), de = side(e);
      if (ds >= 0) next.push(s);
      if ((ds > 0 && de < 0) || (ds < 0 && de > 0)) {
        const t = ds / (ds - de);
        next.push([s[0] + (e[0] - s[0]) * t, s[1] + (e[1] - s[1]) * t]);
      }
    }
    out = next;
  }
  return out;
}

/** Does an edge of convex polygon b have all of a on its outer side? Then they share no area. Most neighbors in a plane only touch, and this finds out without making any garbage. */
function edgeSeparates(a: readonly P2[], b: readonly P2[]): boolean {
  const turn = (b[1]![0] - b[0]![0]) * (b[2]![1] - b[0]![1]) - (b[1]![1] - b[0]![1]) * (b[2]![0] - b[0]![0]) > 0 ? 1 : -1;
  for (let i = 0; i < b.length; i++) {
    const from = b[i]!, to = b[(i + 1) % b.length]!, dx = (to[0] - from[0]) * turn, dy = (to[1] - from[1]) * turn;
    let out = true;
    for (let j = 0; j < a.length && out; j++) out = dx * (a[j]![1] - from[1]) - dy * (a[j]![0] - from[0]) <= 0;
    if (out) return true;
  }
  return false;
}

const uvAt = (t: Tri, flat: readonly P2[], [x, y]: P2): P2 => {
  const [a, b, c] = flat as [P2, P2, P2];
  const det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
  const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / det;
  const v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / det;
  return [0, 1].map((k) => t.uv[0][k]! * (1 - u - v) + t.uv[1][k]! * u + t.uv[2][k]! * v) as P2;
};

const CELL = 2; // m
interface Item { i: number; own: boolean; flat: P2[]; x0: number; x1: number; y0: number; y1: number }

export interface Options { gap: number; minArea: number; uvTolerance: number }

/** Every overlapping pair closer than `gap` meters along the shared normal. */
export function findOverlaps(tris: readonly Tri[], { gap, minArea, uvTolerance }: Options): Overlap[] {
  const groups = new Map<number, number[]>(); // number keys: this runs for every triangle of a chunk, and text keys cost more than the math
  const keyOf = (n: V3, bin: number) => ((Math.round(n[0] * 200) + 200) * 401 + Math.round(n[1] * 200) + 200) * 401 + Math.round(n[2] * 200) + 200 + bin * 401 ** 3;
  const binSize = gap * 2; // a pair within gap is in the same bin or the next one
  const bins = tris.map((t) => Math.floor(dot(t.n, t.p[0]) / binSize));
  tris.forEach((t, i) => {
    if (areaOf(t) < minArea) return; // too small to share that much area with anything, and most faces are
    const key = keyOf(t.n, bins[i]!);
    let g = groups.get(key);
    if (!g) groups.set(key, (g = []));
    g.push(i);
  });
  const found: Overlap[] = [];
  for (const group of groups.values()) {
    const bin = bins[group[0]!]!;
    const n = tris[group[0]!]!.n;
    const above = groups.get(keyOf(n, bin + 1)) ?? [];
    if (group.length + above.length < 2) continue;
    // In-plane axes shared by the whole group.
    const seed: V3 = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const tRaw = cross(seed, n), len = Math.hypot(...tRaw);
    const t: V3 = [tRaw[0] / len, tRaw[1] / len, tRaw[2] / len];
    const s = cross(n, t);
    // Grid in the plane, so a face is only compared with its neighbors.
    const cells = new Map<number, Item[]>();
    const cellOf = (x: number, y: number) => Math.floor(x / CELL) * 1e6 + Math.floor(y / CELL);
    for (const [list, own] of [[group, true], [above, false]] as const) for (const i of list) {
      const flat = tris[i]!.p.map((p): P2 => [dot(p, t), dot(p, s)]);
      const [p, q, r] = flat as [P2, P2, P2];
      const item = { i, own, flat, x0: Math.min(p[0], q[0], r[0]), x1: Math.max(p[0], q[0], r[0]), y0: Math.min(p[1], q[1], r[1]), y1: Math.max(p[1], q[1], r[1]) };
      for (let cx = Math.floor(item.x0 / CELL); cx <= Math.floor(item.x1 / CELL); cx++) {
        for (let cy = Math.floor(item.y0 / CELL); cy <= Math.floor(item.y1 / CELL); cy++) {
          const key = cx * 1e6 + cy;
          let cell = cells.get(key);
          if (!cell) cells.set(key, (cell = []));
          cell.push(item);
        }
      }
    }
    for (const [where, items] of cells) {
      if (items.length < 2) continue;
      items.sort((a, b) => a.x0 - b.x0);
      for (let i = 0; i < items.length; i++) {
        const A = items[i]!;
        for (let j = i + 1; j < items.length && items[j]!.x0 < A.x1; j++) {
          const B = items[j]!;
          if ((!A.own && !B.own) || B.y0 >= A.y1 || B.y1 <= A.y0) continue;
          // A pair can share several cells: count it in the one holding the low corner of their common box.
          if (cellOf(Math.max(A.x0, B.x0), Math.max(A.y0, B.y0)) !== where) continue;
        if (edgeSeparates(A.flat, B.flat) || edgeSeparates(B.flat, A.flat)) continue;
        const a = tris[A.i]!, b = tris[B.i]!;
        if (dot(a.n, b.n) < 0.9999) continue;
        const d = dot(a.n, a.p[0]);
        if (b.p.some((p) => Math.abs(dot(a.n, p) - d) > gap)) continue;
        const poly = clipPolygon(A.flat, B.flat);
        if (poly.length < 3) continue;
        const area = Math.abs(signed(poly));
        if (area < minArea) continue;
        const mid: P2 = [poly.reduce((q, p) => q + p[0], 0) / poly.length, poly.reduce((q, p) => q + p[1], 0) / poly.length];
        if (a.look === b.look) {
          const ua = uvAt(a, A.flat, mid), ub = uvAt(b, B.flat, mid);
          if ([0, 1].every((k) => { const diff = Math.abs(ua[k]! - ub[k]!) % 1; return Math.min(diff, 1 - diff) <= uvTolerance; })) continue;
        }
        const at: V3 = [0, 1, 2].map((k) => t[k]! * mid[0] + s[k]! * mid[1] + n[k]! * d) as [number, number, number];
        found.push({ a, b, area, at });
        }
      }
    }
  }
  return found;
}
