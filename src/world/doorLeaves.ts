// Pure: the parts of a building's own door that open, cut out of the shapes it was drawn with, so the leaf that swings is that very door: its arch, panes,
// bars, pulls and paint. Everything here is in the door's own meters: along the wall, up from the sill, and out from it.
import { CONFIG } from "../core/config";
import type { BuildingEntrance } from "./buildingEntrances";
import { gothicArch } from "./buildingMasonry";
import { addSitedEntranceDoor, doorStyle } from "./buildingParts3";
import { emptyMesh } from "./buildingGeometry";

const E = CONFIG.entrances, L = CONFIG.crowd.social.door.look;
type P2 = readonly [number, number];
type P3 = [number, number, number];

/** Which stretch of a door opens. hinge: the end it hangs from, -1 for x0 and 1 for x1. */
export interface Opening { x0: number; x1: number; top: (x: number) => number; leaves: { x0: number; x1: number; hinge: -1 | 1 }[] }
/** Loose triangles, three corners each. */
export interface Soup { positions: number[]; normals: number[]; colors: number[] }
/** One leaf, measured from its hinge. panes: its glass, a thin film over the holes left for it, so what is beyond shows through. */
export interface Leaf extends Soup { x: number; hinge: -1 | 1; panes: Soup }
/** front: how far out the open doorway sits, just clear of everything drawn on the closed door. frame: what closes the gap round it. */
export interface DoorCut { front: number; outline: P2[]; leaves: Leaf[]; frame: Soup; }
/** Shapes to cut from, in world coordinates. panes: this one is glass whatever its color. */
export interface DoorSource { positions: ArrayLike<number>; normals: ArrayLike<number>; colors: ArrayLike<number>; indices: ArrayLike<number>; y: number; panes?: boolean }

/** Glass is drawn as flat paint on the closed doors and is told from metal, wood and paint by how blue it is. */
export const isGlass = ([r = 0, g = 0, b = 0]: readonly number[]): boolean => (b - r) / b > L.blue && g > r * 1.05 && b >= g;

const soup = (): Soup => ({ positions: [], normals: [], colors: [] });
const pair = (x0: number, x1: number): Opening["leaves"] => [{ x0, x1: (x0 + x1) / 2, hinge: -1 }, { x0: (x0 + x1) / 2, x1, hinge: 1 }];
const level = (h: number) => (): number => h;

const archTop = ({ width, height, arch = 0, pointed }: BuildingEntrance) => (x: number): number => { const t = Math.min(1, Math.abs(x) / (width / 2)); return height - arch + arch * (pointed ? gothicArch(t) : Math.sqrt(1 - t * t)); };

/** What opens on each type of door that src/world/buildingParts3.ts draws; transoms, sidelights and fanlights stay put. */
export function openingOf(door: BuildingEntrance): Opening {
  const { width: w, height: h } = door, half = w / 2, arch = door.arch ?? 0, spring = h - arch, B = E.buttrick;
  const across = (top: Opening["top"], two = w > L.pair): Opening => ({ x0: -half, x1: half, top, leaves: two ? pair(-half, half) : [{ x0: -half, x1: half, hinge: -1 }] });
  switch (door.buttrick) {
    case "entrance": case "court": return across(level(spring - B.bar / 2), true);
    case "side": { const x1 = -half + w * B.side.leaf; return { x0: -half, x1, top: level(h - B.side.transom), leaves: [{ x0: -half, x1, hinge: 1 }] }; }
    case "service": return across(level(h - B.service.transom), true);
    case "metal": return across(level(h - B.bar / 2), false);
    case "pair": return across(level(h), true);
  }
  if (arch) return across(door.fanlight ? level(spring - CONFIG.massing.archDoor.fanlight.margin / 2) : archTop(door));
  if (door.storefront) return across(level(h - E.storefront.transom - E.storefront.frame / 2), true);
  if (door.painted) return across(level(h), false);
  return across(level(h), door.glazed || doorStyle(door.family) !== "house" ? true : undefined);
}

/** The door by itself, without whatever else its building has on it. */
function plainDoor(door: BuildingEntrance): DoorSource {
  const m = emptyMesh();
  addSitedEntranceDoor(m, door, door.family);
  return { ...m, y: 0 };
}

/** The door of a building as the street sees it. */
export function streetDoor(door: BuildingEntrance): DoorCut { return cutDoor(door, openingOf(door), [door.drawn ? { ...door.drawn, y: 0 } : plainDoor(door)]); }

/** Notes on a door what its building has drawn over it, panes and panels a fit added by hand, so they open with it. starts: where in each layer the building begins. */
export function noteDrawn(doors: readonly BuildingEntrance[], layers: readonly DoorSource[], starts: readonly number[]): void {
  for (const door of doors) {
    if (door.visual === false) continue;
    const opening = openingOf(door), own = nearby(door, opening, plainDoor(door)), key = (t: Near): string => t.p.map((q) => q.map((v) => v.toFixed(3)).join()).join(), known = new Set(own.map(key));
    // A doorstep or a stretch of wall reaches past the leaves and stays where it is.
    const added = layers.flatMap((s, i) => nearby(door, opening, s, starts[i])).filter((t) => t.p.every((q) => q[0] > opening.x0 - L.overM && q[0] < opening.x1 + L.overM && q[1] < opening.top((opening.x0 + opening.x1) / 2) + L.overM) && !known.has(key(t)));
    if (!added.length) continue;
    const near = [...own, ...added];
    const { x, y, z, nx, nz } = door, drawn = (door.drawn = { positions: [] as number[], normals: [] as number[], colors: [] as number[], indices: [] as number[] });
    for (const t of near) for (const [a, h, d] of t.p) {
      drawn.indices.push(drawn.positions.length / 3);
      drawn.positions.push(x - nz * a + nx * d, y + h, z + nx * a + nz * d); drawn.normals.push(-nz * t.n[0] + nx * t.n[2], t.n[1], nx * t.n[0] + nz * t.n[2]); drawn.colors.push(...t.c);
    }
  }
}

/** The way out of a room moved to the door that is drawn there, which may stand a step behind the spot that asks for E. Null for a gap with no door in it. */
export function exitAsDrawn(door: BuildingEntrance, sources: readonly DoorSource[]): BuildingEntrance | null {
  const half = door.width / 2, near = sources.flatMap((s) => nearby(door, { x0: -half, x1: half, top: level(door.height), leaves: [] }, s, 0, L.behindM));
  const seen = [-0.5, 0.5].flatMap((x) => [0.3, 0.5, 0.7].flatMap((y) => frontAt(near, x * half, y * door.height, true)?.d ?? [])).sort((a, b) => a - b), d = seen[seen.length >> 1] ?? 0;
  if (seen.length < 4) return null;
  return d > -L.reach / 2 ? door : { ...door, x: door.x + door.nx * d, z: door.z + door.nz * d };
}

/** What opens of the way out of a room, read off how it is drawn: one leaf when something spans the middle, hung on the side away from its pull. */
export function exitOpening(door: BuildingEntrance, sources: readonly DoorSource[]): Opening {
  const half = door.width / 2, one = (hinge: -1 | 1): Opening => ({ x0: -half, x1: half, top: door.arch ? archTop(door) : level(door.height), leaves: [{ x0: -half, x1: half, hinge }] }), two: Opening = { ...one(1), leaves: pair(-half, half) };
  if (door.width > L.always) return two;
  const near = sources.flatMap((s) => nearby(door, two, s)), wide = (at: number): boolean => { const p = (frontAt(near, 0.001, door.height * at) ?? frontAt(near, 0.001, door.height * at, true))?.p; return !!p && Math.min(...p.map((q) => q[0])) < -0.25 && Math.max(...p.map((q) => q[0])) > 0.25; };
  if (door.width > L.narrow && !wide(0.3) && !wide(0.6)) return two; // a seam down the middle
  let pull = 0, far = 0.02;
  for (const { p } of near) {
    const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), at = (Math.min(...xs) + Math.max(...xs)) / 2, d = Math.max(...p.map((q) => q[2]));
    if (d > far && Math.max(...xs) - Math.min(...xs) < 0.12 && Math.max(...ys) - Math.min(...ys) < 1 && Math.min(...ys) > 0.4 && Math.max(...ys) < 1.7 && Math.abs(at) > half * 0.4) { far = d; pull = at; }
  }
  return one(pull < 0 ? 1 : -1);
}

interface Near { p: P3[]; n: P3; c: number[]; panes: boolean }
/** The triangles that reach into an opening, in the door's own meters. */
function nearby(door: Pick<BuildingEntrance, "x" | "y" | "z" | "nx" | "nz">, opening: Opening, s: DoorSource, start = 0, deep: number = L.reach): Near[] {
  const { x, y, z, nx, nz } = door, found: Near[] = [], high = Math.max(opening.top(opening.x0), opening.top((opening.x0 + opening.x1) / 2));
  const reach = Math.max(-opening.x0, opening.x1) + deep, along = (px: number, pz: number): number => (pz - z) * nx - (px - x) * nz, out = (px: number, pz: number): number => (px - x) * nx + (pz - z) * nz;
  for (let i = start; i < s.indices.length; i += 3) {
    const at = s.indices[i]! * 3, b = s.indices[i + 1]! * 3, c = s.indices[i + 2]! * 3, q = s.positions;
    if (Math.max(q[at]!, q[b]!, q[c]!) < x - reach || Math.min(q[at]!, q[b]!, q[c]!) > x + reach || Math.max(q[at + 2]!, q[b + 2]!, q[c + 2]!) < z - reach || Math.min(q[at + 2]!, q[b + 2]!, q[c + 2]!) > z + reach) continue;
    const p = [at, b, c].map((k): P3 => [along(s.positions[k]!, s.positions[k + 2]!), s.positions[k + 1]! + s.y - y, out(s.positions[k]!, s.positions[k + 2]!)]);
    if (p.every((q) => q[0] <= opening.x0) || p.every((q) => q[0] >= opening.x1) || p.every((q) => q[1] >= high) || p.every((q) => q[1] <= 0.01) || p.some((q) => q[2] < -deep || q[2] > L.reach)) continue;
    const n: P3 = [s.normals[at + 2]! * nx - s.normals[at]! * nz, s.normals[at + 1]!, s.normals[at]! * nx + s.normals[at + 2]! * nz];
    if (n[2] < -0.5 && !s.panes) continue; // its back, inside the wall
    if (p.every((q) => q[1] < L.sillM)) continue; // the sill stays
    const k = (at / 3) * 4;
    found.push({ p, n, c: [s.colors[k] ?? 1, s.colors[k + 1] ?? 1, s.colors[k + 2] ?? 1, 1], panes: s.panes === true || isGlass([s.colors[k] ?? 1, s.colors[k + 1] ?? 1, s.colors[k + 2] ?? 1]) });
  }
  return found;
}

/** Cuts the leaves of a door out of what is drawn within reach of its opening. */
export function cutDoor(door: Pick<BuildingEntrance, "x" | "y" | "z" | "nx" | "nz">, opening: Opening, sources: readonly DoorSource[]): DoorCut {
  const edge = (x0: number, x1: number): P2[] => Array.from({ length: L.samples + 1 }, (_, i) => { const at = x1 + ((x0 - x1) * i) / L.samples; return [at, opening.top(at)] as const; });
  const near = sources.flatMap((s) => nearby(door, opening, s));
  const cut = opening.leaves.map((leaf) => {
    const shape: P2[] = [[leaf.x0, 0], [leaf.x1, 0], ...edge(leaf.x0, leaf.x1)];
    return { leaf, shape, tris: near.flatMap((t) => { const p = clip(t.p, shape); return p.length < 3 ? [] : [{ ...t, p }]; }) };
  });
  const front = Math.max(0, ...cut.flatMap((c) => c.tris.flatMap((t) => t.p.map((q) => q[2])))) + 0.01;
  let edgeColor: number[] = [...E.storefront.metal];
  const leaves = cut.map(({ leaf, shape, tris }): Leaf => {
    const hx = leaf.hinge < 0 ? leaf.x0 : leaf.x1, made: Leaf = { ...soup(), x: hx, hinge: leaf.hinge, panes: soup() };
    const mid = (leaf.x0 + leaf.x1) / 2, skin = frontAt(tris, hx - leaf.hinge * L.probe, opening.top(hx) / 2), color = skin?.c ?? edgeColor, T = L.thick;
    // Its face is the lowest thing seen on it, a pane set back in a deep frame included.
    const face = Math.min(...[skin, ...[0.3, 0.5, 0.7].map((h) => frontAt(tris, mid, opening.top(mid) * h, true))].flatMap((q) => (q ? [q.d] : [])), Infinity), base = Number.isFinite(face) ? face : 0;
    edgeColor = color;
    // Its glass, lying flat, and the holes that leaves in the slab and in whatever is drawn behind it.
    const faces = tris.filter((t) => t.panes && Math.abs(t.n[2]) > 0.5), front = faces.filter((t) => t.n[2] > 0), glass = (front.length ? front : faces).map((t) => ({ ...t, hole: ahead(t.p) }));
    const holed = (p: readonly P3[], d: number): P3[][] => glass.reduce<P3[][]>((left, g) => (g.p[0]![2] > d ? left.flatMap((q) => without(q, g.hole)) : left), [[...p]]);
    // The slab, then what is on its face, and the same again on its back.
    const slab = shape.map(([px, py]): P2 => [px, py]);
    for (const q of holed(slab.map(([px, py]): P3 => [px, py, 0]), -Infinity)) for (const side of [1, -1]) poly(made, q.map(([px, py]): P3 => [px - hx, py, side > 0 ? T - 0.006 : 0.006]), [0, 0, side], color);
    rim(made, slab.map(([px, py]): P2 => [px - hx, py]), 0, T, color);
    for (const [p, q] of outer(glass.map((g) => g.hole))) rim(made, [[p[0] - hx, p[1]], [q[0] - hx, q[1]]], 0.006, T - 0.006, color, true);
    for (const g of glass) for (const side of [1, -1]) poly(made.panes, g.hole.map(([px, py]): P3 => [px - hx, py, T / 2 + side * 0.002]), [0, 0, side], g.c, L.film.alpha);
    for (const t of tris) {
      if (t.panes || t.p.every((q) => q[2] < base - 0.002)) continue; // glass is done, and the rest is hidden by the leaf itself
      const proud = (d: number): number => (d - base <= L.proud ? d - base : L.proud + (d - base - L.proud) / 4); // a deep frame would make a leaf as thick as a wall
      for (const p of t.n[2] > 0.5 ? holed(t.p, t.p[0]![2]) : [t.p]) {
        poly(made, p.map(([px, py, d]): P3 => [px - hx, py, T + proud(d)]), t.n, t.c);
        poly(made, p.map(([px, py, d]): P3 => [px - hx, py, -proud(d)]), [t.n[0], t.n[1], -t.n[2]], t.c);
      }
    }
    return made;
  });
  const outline: P2[] = [[opening.x0, 0], [opening.x1, 0], ...edge(opening.x0, opening.x1)], frame = soup();
  rim(frame, outline, 0, front, edgeColor);
  return { front, outline, leaves, frame };
}

/** The frontmost thing at a point of the door. */
function frontAt(tris: readonly Near[], x: number, y: number, glass = false): { d: number; c: number[]; p: readonly P3[] } | null {
  let best: { d: number; c: number[]; p: readonly P3[] } | null = null;
  for (const { p, n, c, panes } of tris) {
    if (panes ? !glass : n[2] < 0.5) continue;
    const turns = p.map((a, i) => { const b = p[(i + 1) % p.length]!; return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); });
    if (!turns.every((t) => t >= -1e-9) && !turns.every((t) => t <= 1e-9)) continue;
    const d = p[0]![2];
    if (!best || d > best.d) best = { d, c, p };
  }
  return best;
}

/** What is left of a polygon inside a convex outline that runs counterclockwise in (along, up). */
const clip = (p: readonly P3[], shape: readonly P2[]): P3[] => shape.reduce<P3[]>((left, a, i) => beside(left, a, shape[(i + 1) % shape.length]!), [...p]);

/** What is left of a polygon on the left of the line from a to b. */
function beside(p: readonly P3[], [ax, ay]: P2, [bx, by]: P2): P3[] {
  if (Math.hypot(bx - ax, by - ay) < 1e-6) return [...p];
  const side = (q: P3): number => (bx - ax) * (q[1] - ay) - (by - ay) * (q[0] - ax), left: P3[] = [];
  p.forEach((q, k) => {
    const r = p[(k + 1) % p.length]!, sq = side(q), sr = side(r);
    if (sq >= -1e-9) left.push(q);
    if ((sq > 1e-9 && sr < -1e-9) || (sq < -1e-9 && sr > 1e-9)) { const t = sq / (sq - sr); left.push([q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t, q[2] + (r[2] - q[2]) * t]); }
  });
  return left;
}

const area = (p: readonly (readonly number[])[]): number => p.reduce((sum, a, i) => { const b = p[(i + 1) % p.length]!; return sum + (a[0]! * b[1]! - b[0]! * a[1]!) / 2; }, 0);
/** A polygon as the viewer sees it, counterclockwise. */
const ahead = (p: readonly P3[]): P2[] => { const q = p.map(([px, py]): P2 => [px, py]); return area(q) < 0 ? q.reverse() : q; };

/** A polygon with a convex hole taken out of it, in convex pieces. */
function without(p: P3[], hole: readonly P2[]): P3[][] {
  const pieces: P3[][] = [];
  let left = p;
  if (Math.abs(area(clip(p, hole))) < 1e-6) return [p];
  hole.forEach((a, i) => {
    const b = hole[(i + 1) % hole.length]!, out = beside(left, b, a);
    if (Math.abs(area(out)) > 1e-6) pieces.push(out);
    left = beside(left, a, b);
  });
  return pieces;
}

/** The edges round a set of polygons, without those two of them share. */
function outer(polygons: readonly P2[][]): [P2, P2][] {
  const key = (q: P2): string => `${q[0].toFixed(3)},${q[1].toFixed(3)}`, edges = new Map<string, [P2, P2]>();
  for (const p of polygons) p.forEach((a, i) => { const b = p[(i + 1) % p.length]!; if (!edges.delete(`${key(b)}|${key(a)}`)) edges.set(`${key(a)}|${key(b)}`, [a, b]); });
  return [...edges.values()];
}

function poly(into: Soup, p: readonly P3[], n: P3, c: readonly number[], alpha = 1): void {
  for (let i = 1; i < p.length - 1; i++) {
    const [a, b, d] = [p[0]!, p[i]!, p[i + 1]!], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]] as const;
    const faces = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2] >= 0; // wound so the side the normal is on is the one drawn
    for (const q of faces ? [a, b, d] : [a, d, b]) { into.positions.push(...q); into.normals.push(...n); into.colors.push(c[0]!, c[1]!, c[2]!, alpha); }
  }
}

/** The sides of an outline that stands between two depths. hole: a single edge of one, seen from within. */
function rim(into: Soup, shape: readonly P2[], d0: number, d1: number, c: readonly number[], hole = false): void {
  (hole ? shape.slice(0, 1) : shape).forEach(([ax, ay], i) => {
    const [bx, by] = shape[(i + 1) % shape.length]!, m = Math.hypot(bx - ax, by - ay), out = hole ? -1 : 1;
    if (m > 1e-6) poly(into, [[ax, ay, d0], [bx, by, d0], [bx, by, d1], [ax, ay, d1]], [((by - ay) / m) * out, ((ax - bx) / m) * out, 0], c);
  });
}
