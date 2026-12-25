import { CONFIG } from "../core/config";

// Finds a place where the player's body fits and can walk away from, against the triangles that stop it. Pure: no engine imports, so it is
// unit tested. The body is an upright ellipsoid, the shape Babylon collides with. Units are meters, +y up.
export interface Vec { x: number; y: number; z: number }
/** Half width and half height of the body, and how far its middle sits above the feet. */
export interface Body { r: number; h: number; mid: number }

const F = CONFIG.unstick;
const key = (i: number, j: number): number => i * 100003 + j;

const near = { x: 0, y: 0, z: 0 }; // the answer of the last closest call, reused so a physics step makes no garbage

/** The point of the triangle abc closest to the origin, into near (Ericson, Real-Time Collision Detection 5.1.5). Returns its squared distance. */
function closest(ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number): number {
  const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
  const at = (s: number, t: number): number => {
    near.x = ax + ux * s + vx * t; near.y = ay + uy * s + vy * t; near.z = az + uz * s + vz * t;
    return near.x * near.x + near.y * near.y + near.z * near.z;
  };
  const d1 = -(ux * ax + uy * ay + uz * az), d2 = -(vx * ax + vy * ay + vz * az);
  if (d1 <= 0 && d2 <= 0) return at(0, 0);
  const d3 = -(ux * bx + uy * by + uz * bz), d4 = -(vx * bx + vy * by + vz * bz);
  if (d3 >= 0 && d4 <= d3) return at(1, 0);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return at(d1 / (d1 - d3), 0);
  const d5 = -(ux * cx + uy * cy + uz * cz), d6 = -(vx * cx + vy * cy + vz * cz);
  if (d6 >= 0 && d5 <= d6) return at(0, 1);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return at(0, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); return at(1 - w, w); }
  const k = 1 / (va + vb + vc);
  return at(vb * k, vc * k);
}

/** World triangles, nine numbers each, filed by the ground cell they cover. */
export class SolidTris {
  private readonly cells = new Map<number, number[]>();

  constructor(private readonly t: ArrayLike<number>) {
    for (let o = 0; o + 8 < t.length; o += 9) {
      const x0 = Math.floor(Math.min(t[o]!, t[o + 3]!, t[o + 6]!) / F.cellM), x1 = Math.floor(Math.max(t[o]!, t[o + 3]!, t[o + 6]!) / F.cellM);
      const z0 = Math.floor(Math.min(t[o + 2]!, t[o + 5]!, t[o + 8]!) / F.cellM), z1 = Math.floor(Math.max(t[o + 2]!, t[o + 5]!, t[o + 8]!) / F.cellM);
      for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
        const list = this.cells.get(key(i, j));
        if (list) list.push(o); else this.cells.set(key(i, j), [o]);
      }
    }
  }

  /**
   * How deep a body with its feet at p reaches into something solid, as a share of its size: 0 is clear, 1 is through its middle.
   * away, when given, gets the shortest way out of the deepest contact.
   */
  depth(p: Vec, b: Body, away?: Vec): number {
    const t = this.t, cy = p.y + b.mid;
    let best = 1;
    for (let i = Math.floor((p.x - b.r) / F.cellM); i <= Math.floor((p.x + b.r) / F.cellM); i++) for (let j = Math.floor((p.z - b.r) / F.cellM); j <= Math.floor((p.z + b.r) / F.cellM); j++) {
      const list = this.cells.get(key(i, j));
      if (list) for (const o of list) {
        const ay = (t[o + 1]! - cy) / b.h, by = (t[o + 4]! - cy) / b.h, dy = (t[o + 7]! - cy) / b.h;
        if ((ay > 1 && by > 1 && dy > 1) || (ay < -1 && by < -1 && dy < -1)) continue;
        const d2 = closest((t[o]! - p.x) / b.r, ay, (t[o + 2]! - p.z) / b.r, (t[o + 3]! - p.x) / b.r, by, (t[o + 5]! - p.z) / b.r, (t[o + 6]! - p.x) / b.r, dy, (t[o + 8]! - p.z) / b.r);
        if (d2 >= best) continue;
        best = d2;
        if (away) { const d = Math.sqrt(d2), k = d > 1e-6 ? -(1 - d) / d : 0; away.x = near.x * k * b.r; away.y = near.y * k * b.h; away.z = near.z * k * b.r; }
      }
    }
    return 1 - Math.sqrt(best);
  }

  /**
   * Moves p out of whatever the body has sunk into, to a small gap from it: Babylon blocks every direction, the way out included, while
   * there is any overlap. True when it ends up clear.
   */
  pushOut(p: Vec, b: Body): boolean {
    const away = { x: 0, y: 0, z: 0 };
    for (let n = 0; n < F.pushes; n++) {
      const d = this.depth(p, b, away);
      if (d <= F.slop) return true;
      const k = (d + F.gap) / d;
      p.x += away.x * k; p.y += away.y * k; p.z += away.z * k;
    }
    return this.depth(p, b) <= F.slop;
  }

  /** Heights of everything solid above and below (x, z), low to high. up is 1 for a level floor and -1 for the underside of something level, nearer 0 the steeper it is. */
  column(x: number, z: number): { y: number; up: number }[] {
    const t = this.t, out: { y: number; up: number }[] = [];
    for (const o of this.cells.get(key(Math.floor(x / F.cellM), Math.floor(z / F.cellM))) ?? []) {
      const ax = t[o]!, az = t[o + 2]!, ux = t[o + 3]! - ax, uz = t[o + 5]! - az, vx = t[o + 6]! - ax, vz = t[o + 8]! - az, area = ux * vz - vx * uz;
      if (Math.abs(area) < 1e-9) continue;
      const s = ((x - ax) * vz - vx * (z - az)) / area, q = (ux * (z - az) - (x - ax) * uz) / area;
      if (s < 0 || q < 0 || s + q > 1) continue;
      const uy = t[o + 4]! - t[o + 1]!, vy = t[o + 7]! - t[o + 1]!;
      out.push({ y: t[o + 1]! + s * uy + q * vy, up: area / Math.hypot(uy * vz - uz * vy, area, ux * vy - uy * vx) });
    }
    return out.sort((a, b) => a.y - b.y);
  }
}

/** What the search asks about the world. */
export interface Ground {
  /** Triangles for at least roamM + the body around (x, z). */
  solids(x: number, z: number): SolidTris;
  /** Room between the trees, lamps and other round props. */
  clear(x: number, z: number, r: number, feetY: number): boolean;
  /** Outside every building and on the map. */
  allowed(x: number, z: number): boolean;
}

/** Feet height just over a floor at which the body touches nothing, or null. A slope or a stair edge needs a little more lift than a flat floor. */
function fit(s: SolidTris, g: Ground, x: number, y: number, z: number, b: Body): number | null {
  for (const lift of F.lifts) if (s.depth({ x, y: y + lift, z }, b) <= F.slop) return g.clear(x, z, b.r, y) ? y + lift : null;
  return null;
}

/** Inside a building's shell or under a terrace the first thing overhead shows its top side; under a roof or an arch it is an underside. */
function buried(column: readonly { y: number; up: number }[], y: number): boolean {
  const first = column.find((c) => c.y > y + F.overheadM);
  return !!first && !column.some((c) => c.up < 0 && Math.abs(c.y - first.y) < F.sheetM);
}

/** Can the body get roamM away from (x, y, z), over floors no more than a step up or a hop down from each other? */
function canRoam(s: SolidTris, g: Ground, x: number, y: number, z: number, b: Body): boolean {
  const seen = new Set<number>([key(0, 0)]), queue: [number, number, number][] = [[0, 0, y]];
  for (let n = 0; n < queue.length; n++) {
    const [i, j, at] = queue[n]!;
    if (Math.hypot(i, j) * F.gridM >= F.roamM) return true;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const k = key(i + di, j + dj);
      if (seen.has(k)) continue;
      const px = x + (i + di) * F.gridM, pz = z + (j + dj) * F.gridM;
      const floor = s.column(px, pz).filter((c) => c.up > F.floorUp && c.y <= at + CONFIG.student.stepHeight && c.y >= at - F.dropM).pop();
      if (!floor) continue;
      const feet = fit(s, g, px, floor.y, pz, b);
      if (feet === null) continue;
      seen.add(k);
      queue.push([i + di, j + dj, floor.y]);
    }
  }
  return false;
}

/** Where the feet can stand at (x, z), on the floor closest in height to nearY, with room to walk away. Null if nowhere. */
export function standAt(g: Ground, x: number, nearY: number, z: number, b: Body): Vec | null {
  if (!g.allowed(x, z)) return null;
  const s = g.solids(x, z), column = s.column(x, z);
  for (const c of column.filter((f) => f.up > F.floorUp).sort((p, q) => Math.abs(p.y - nearY) - Math.abs(q.y - nearY))) {
    if (buried(column, c.y)) continue;
    const y = fit(s, g, x, c.y, z, b);
    if (y !== null && canRoam(s, g, x, c.y, z, b)) return { x, y, z };
  }
  return null;
}

/** Points around p to try, closest first: rings from minM out to maxM. */
function* around(p: Vec, minM: number): Generator<{ x: number; z: number }> {
  for (let r = minM; r <= F.maxM; r += r < F.nearM ? F.ringM : F.farRingM) {
    const n = r ? Math.min(F.maxAngles, Math.ceil(Math.PI * 2 * r / F.ringM)) : 1;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; yield { x: p.x + Math.sin(a) * r, z: p.z + Math.cos(a) * r }; }
  }
}

/** The closest place to p, at least minM away across the ground, where the body fits and can walk off. Null if there is none within maxM. */
export function findSpot(g: Ground, p: Vec, b: Body, minM = 0): Vec | null {
  for (const at of around(p, minM)) { const spot = standAt(g, at.x, p.y, at.z, b); if (spot) return spot; }
  return null;
}

/** The closest place that is at least outdoors, for when nothing solid is loaded to check against. */
export function findOpen(g: Ground, p: Vec): { x: number; z: number } {
  for (const at of around(p, 0)) if (g.allowed(at.x, at.z)) return at;
  return p;
}
