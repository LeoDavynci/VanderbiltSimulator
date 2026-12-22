// Walks an area the way a player can: fills every spot the avatar fits, stepping no higher than it can step, over the same building
// geometry the game collides with, then reports what a visitor or an architect would complain about.
//   npx tsx tools/validate/walkability.ts <x0> <x1> <z0> <z1> <startX> <startZ> [--decks]
// World meters, x east, z north. Reports doors nobody can walk up to, doors reached only through a gap narrower than --wide,
// sidewalks that are blocked, and fence lines that cross each other or a road. --decks also lists raised floors that cannot be reached.
import { readdirSync, readFileSync } from "node:fs";
import { chunkOf } from "../../shared/coords";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../../src/core/config";
import { entranceObstacles, generateBuildingChunk, type BuildingJson, type SpecJson } from "../../src/world/buildingChunkGeometry";
import type { BuildingEntrance } from "../../src/world/buildingEntrances";
import { applyTerrainCuts } from "../../src/world/terrainCuts";
import { decodeChunk, TerrainHeights } from "../../src/world/terrainMath";
import { fittedTerracePaths, type PathJson } from "../../src/world/paths";

const [x0, x1, z0, z1, sx, sz] = process.argv.slice(2, 8).map(Number) as [number, number, number, number, number, number];
const decks = process.argv.includes("--decks");
const CELL = 0.25, STEP = CONFIG.student.stepHeight + 0.01, TALL = CONFIG.student.height, WIDE = 0.6, DROP = 0.7;

const terrain = new TerrainHeights();
for (const file of readdirSync("public/world")) {
  const m = file.match(/^chunk_(-?\d+)_(-?\d+)\.terrain/);
  if (!m) continue;
  const b = readFileSync(`public/world/${file}`);
  terrain.set(Number(m[1]), Number(m[2]), decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)));
}
applyTerrainCuts(terrain);
const heightAt = (x: number, z: number): number => terrain.meshHeightAt(x, z);

const all = JSON.parse(readFileSync("public/world/buildings.json", "utf8")) as BuildingJson[];
const specs = new Map((JSON.parse(readFileSync("public/world/building-specs.json", "utf8")) as SpecJson[]).map((s) => [s.id, s]));
const near = all.filter((b) => b.footprint.some(([x, z]) => x > x0 - 60 && x < x1 + 60 && z > z0 - 60 && z < z1 + 60));
const nameOf = new Map(all.map((b) => [b.id, b.name ?? b.id]));

const nx = Math.ceil((x1 - x0) / CELL), nz = Math.ceil((z1 - z0) / CELL);
const head = new Int32Array(nx * nz).fill(-1), next: number[] = [], lo: number[] = [], hi: number[] = [];
const span = (c: number, a: number, b: number): void => { next.push(head[c]!); lo.push(a); hi.push(b); head[c] = lo.length - 1; };

type P3 = [number, number, number];
/** Part of a polygon on one side of an axis plane. */
function clip(poly: P3[], axis: 0 | 2, at: number, keepAbove: boolean): P3[] {
  const out: P3[] = [], inside = (p: P3): boolean => (keepAbove ? p[axis] >= at : p[axis] <= at);
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length]!;
    if (inside(p)) out.push(p);
    if (inside(p) !== inside(q)) { const t = (at - p[axis]) / (q[axis] - p[axis]); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]); }
  });
  return out;
}
function addMesh(mesh: { positions: ArrayLike<number>; indices: ArrayLike<number> } | null | undefined): void {
  if (!mesh) return;
  const p = mesh.positions, ix = mesh.indices;
  const v = (i: number): P3 => [p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!];
  for (let i = 0; i < ix.length; i += 3) {
    const t = [v(ix[i]!), v(ix[i + 1]!), v(ix[i + 2]!)];
    const a = Math.max(0, Math.floor((Math.min(t[0]![0], t[1]![0], t[2]![0]) - x0) / CELL)), b = Math.min(nx - 1, Math.floor((Math.max(t[0]![0], t[1]![0], t[2]![0]) - x0) / CELL));
    const c = Math.max(0, Math.floor((Math.min(t[0]![2], t[1]![2], t[2]![2]) - z0) / CELL)), d = Math.min(nz - 1, Math.floor((Math.max(t[0]![2], t[1]![2], t[2]![2]) - z0) / CELL));
    for (let cx = a; cx <= b; cx++) {
      const column = clip(clip(t, 0, x0 + cx * CELL, true), 0, x0 + (cx + 1) * CELL, false);
      if (column.length < 2) continue;
      for (let cz = c; cz <= d; cz++) {
        const cell = clip(clip(column, 2, z0 + cz * CELL, true), 2, z0 + (cz + 1) * CELL, false);
        if (cell.length < 2) continue;
        const ys = cell.map((q) => q[1]);
        span(cz * nx + cx, Math.min(...ys), Math.max(...ys));
      }
    }
  }
}

const chunks = new Map<string, BuildingJson[]>();
for (const b of near) {
  const [x, z] = b.footprint[0]!, { cx, cz } = chunkOf({ x, z }), k = `${cx},${cz}`;
  chunks.set(k, [...(chunks.get(k) ?? []), b]);
}
const neighborAt = entranceObstacles(near, specs, heightAt);
const doors: BuildingEntrance[] = [];
for (const list of chunks.values()) {
  const steps = generateBuildingChunk(list, specs, heightAt, neighborAt);
  let r = steps.next();
  while (!r.done) r = steps.next();
  for (const w of r.value.walls) addMesh(w.mesh);
  addMesh(r.value.roofs); addMesh(r.value.solid); addMesh(r.value.glass);
  doors.push(...r.value.entrances);
}
for (let cz = 0; cz < nz; cz++) for (let cx = 0; cx < nx; cx++) {
  const y = heightAt(x0 + (cx + 0.5) * CELL, z0 + (cz + 0.5) * CELL);
  if (Number.isFinite(y)) span(cz * nx + cx, y - 0.4, y);
}

const disc = (radius: number): [number, number][] => {
  const n = Math.ceil(radius / CELL), out: [number, number][] = [];
  for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) if (Math.hypot(a, b) * CELL <= radius - 0.04) out.push([a, b]);
  return out;
};
/** Highest surface in a cell a body with its feet at y can stand on. */
function floorIn(c: number, y: number): number {
  let best = -Infinity;
  for (let i = head[c]!; i >= 0; i = next[i]!) if (hi[i]! <= y + STEP && hi[i]! > best) best = hi[i]!;
  return best;
}
function fits(cx: number, cz: number, y: number, body: readonly [number, number][]): boolean {
  for (const [a, b] of body) {
    const px = cx + a, pz = cz + b;
    if (px < 0 || pz < 0 || px >= nx || pz >= nz) return false;
    for (let i = head[pz * nx + px]!; i >= 0; i = next[i]!) if (lo[i]! < y + TALL - 0.1 && hi[i]! > y + STEP) return false;
  }
  return true;
}
/** Every (cell, floor) reachable on foot, as floors per cell. */
function flood(radius: number): Map<number, number[]> {
  const body = disc(radius), seen = new Map<number, number[]>(), queue: [number, number, number][] = [];
  const visit = (cx: number, cz: number, y: number): void => {
    const c = cz * nx + cx, floors = seen.get(c);
    if (floors?.some((f) => Math.abs(f - y) < 0.12)) return;
    if (!fits(cx, cz, y, body)) return;
    if (floors) floors.push(y); else seen.set(c, [y]);
    queue.push([cx, cz, y]);
  };
  const cx = Math.floor((sx - x0) / CELL), cz = Math.floor((sz - z0) / CELL);
  visit(cx, cz, floorIn(cz * nx + cx, heightAt(sx, sz) + 0.3));
  for (let i = 0; i < queue.length; i++) {
    const [qx, qz, y] = queue[i]!;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const px = qx + a, pz = qz + b;
      if (px < 0 || pz < 0 || px >= nx || pz >= nz) continue;
      const f = floorIn(pz * nx + px, y);
      if (f > y - DROP) visit(px, pz, f);
    }
  }
  return seen;
}
const reached = flood(CONFIG.student.radius), wide = flood(WIDE);
const near2 = (map: Map<number, number[]>, x: number, z: number, y: number | null, within: number): boolean => {
  const cx = Math.floor((x - x0) / CELL), cz = Math.floor((z - z0) / CELL), n = Math.ceil(within / CELL);
  for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) {
    if (Math.hypot(a, b) * CELL > within) continue;
    const floors = map.get((cz + b) * nx + cx + a);
    if (floors?.some((f) => y === null || Math.abs(f - y) < 0.55)) return true;
  }
  return false;
};
// --at=x,z;x,z: is this spot reached, and on which floors?
for (const q of process.argv.find((a) => a.startsWith("--at="))?.slice(5).split(";") ?? []) {
  const [x, z] = q.split(",").map(Number) as [number, number], c = Math.floor((z - z0) / CELL) * nx + Math.floor((x - x0) / CELL);
  console.log(`at ${q}: ground ${heightAt(x, z).toFixed(1)}, reached ${reached.get(c)?.map((f) => f.toFixed(1)).join(" and ") ?? "never"}`);
}
const inside = (x: number, z: number): boolean => x > x0 + 2 && x < x1 - 2 && z > z0 + 2 && z < z1 - 2;
console.log(`${(reached.size * CELL * CELL).toFixed(0)} m2 reachable from ${sx}, ${sz}`);

let problems = 0;
const say = (text: string): void => { problems++; console.log(text); };
const withDoor = new Set<string>();
for (const d of doors) {
  if (!inside(d.x, d.z)) continue;
  const px = d.x + d.nx * 0.9, pz = d.z + d.nz * 0.9;
  if (near2(reached, px, pz, d.y, 0.6)) {
    withDoor.add(d.building);
    if (!near2(wide, d.x + d.nx * 1.1, d.z + d.nz * 1.1, d.y, 0.8)) say(`TIGHT   ${d.name ?? nameOf.get(d.building)} door at ${d.x.toFixed(1)}, ${d.z.toFixed(1)}: only reached through a gap under ${WIDE * 2} m`);
  } else say(`DOOR    ${d.name ?? nameOf.get(d.building)} (${d.building}) at ${d.x.toFixed(1)}, ${d.z.toFixed(1)}: cannot be walked up to (threshold ${d.y.toFixed(1)}, ground ${heightAt(px, pz).toFixed(1)})`);
}
for (const b of near) if (b.footprint.every(([x, z]) => inside(x, z)) && !withDoor.has(b.id)) say(`NO WAY IN ${nameOf.get(b.id)} (${b.id})`);

const paths = (JSON.parse(readFileSync("public/world/paths.json", "utf8")) as PathJson[]).flatMap(fittedTerracePaths);
for (const p of paths) {
  if (p.area || (p.kind !== "sidewalk" && p.kind !== "steps")) continue;
  let run: [number, number][] = [];
  const flush = (): void => { if (run.length >= 3) say(`BLOCKED ${p.id} ${p.kind} from ${run[0]!.map((v) => v.toFixed(0)).join(", ")} to ${run.at(-1)!.map((v) => v.toFixed(0)).join(", ")} (${run.length} m)`); run = []; };
  for (let i = 1; i < p.points.length; i++) {
    const [ax, az] = p.points[i - 1]!, [bx, bz] = p.points[i]!, n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az)));
    for (let k = 0; k < n; k++) {
      const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n;
      if (!inside(x, z) || near2(reached, x, z, null, 0.8)) flush(); else run.push([x, z]);
    }
  }
  flush();
}

// Fence lines: crossing each other like an X, or standing across a road.
type Line = { id: string; a: readonly [number, number]; b: readonly [number, number] };
const lines: Line[] = near.flatMap((b) => {
  const mass = specs.get(b.id)?.massing;
  return mass ? (mass.fences ?? []).flatMap((f) => f.points.slice(1).map((q, i): Line => ({ id: b.id, a: gridPoint(mass.grid, ...f.points[i]!), b: gridPoint(mass.grid, ...q) }))) : [];
});
// Solid screens, boards and walls count as fences too: thin upright slabs that start near the ground.
const barriers: (Line & { foot: number; top: number })[] = near.flatMap((b) => {
  const mass = specs.get(b.id)?.massing;
  if (!mass) return [];
  const base = Math.min(...b.footprint.map(([x, z]) => heightAt(x, z)));
  return (mass.slabs ?? []).flatMap((s) => {
    const du = s.u[1] - s.u[0], dw = s.w[1] - s.w[0], long = Math.max(du, dw), c = gridPoint(mass.grid, (s.u[0] + s.u[1]) / 2, (s.w[0] + s.w[1]) / 2);
    const foot = s.onGround ? heightAt(...c) + (s.rise ?? 0) : base + (s.y0 ?? 0);
    if (Math.min(du, dw) > 0.4 || long < 1.5 || s.h < 0.7 || foot > heightAt(...c) + 1.2 || foot + s.h < heightAt(...c) + 0.6) return [];
    const [x, z] = gridPoint(mass.grid + (s.turn ?? 0), du >= dw ? long / 2 : 0, du >= dw ? 0 : long / 2);
    return [{ id: b.id, a: [c[0] - x, c[1] - z] as const, b: [c[0] + x, c[1] + z] as const, foot, top: foot + s.h }];
  });
});
const cross = (p: Line["a"], q: Line["a"], r: Line["a"]): number => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
/** Do two segments cross well inside both, rather than meet at an end? */
function meets(s: Pick<Line, "a" | "b">, t: Pick<Line, "a" | "b">): [number, number] | null {
  const d1 = cross(t.a, t.b, s.a), d2 = cross(t.a, t.b, s.b), d3 = cross(s.a, s.b, t.a), d4 = cross(s.a, s.b, t.b);
  if (d1 * d2 >= 0 || d3 * d4 >= 0) return null;
  const turn = Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]) - Math.atan2(t.b[1] - t.a[1], t.b[0] - t.a[0]);
  if (Math.abs(Math.sin(turn)) < 0.1) return null; // the same line drawn twice, such as a screen on its fence
  const k = d1 / (d1 - d2), at: [number, number] = [s.a[0] + (s.b[0] - s.a[0]) * k, s.a[1] + (s.b[1] - s.a[1]) * k];
  const end = Math.min(...[s.a, s.b, t.a, t.b].map((e) => Math.hypot(e[0] - at[0], e[1] - at[1])));
  return end > 0.4 && inside(...at) ? at : null;
}
const at = (p: [number, number]): string => `${p[0].toFixed(1)}, ${p[1].toFixed(1)}`;
lines.forEach((s, i) => {
  for (const t of lines.slice(i + 1)) { const p = meets(s, t); if (p) say(`FENCES CROSS ${nameOf.get(s.id)} and ${nameOf.get(t.id)} at ${at(p)}`); }
  for (const r of paths) if (r.kind === "road" && !r.area) for (let k = 1; k < r.points.length; k++) { const p = meets(s, { a: r.points[k - 1]!, b: r.points[k]! }); if (p) say(`FENCE ON ROAD ${nameOf.get(s.id)} across ${r.id} at ${at(p)}`); }
});

barriers.forEach((s, i) => {
  for (const t of barriers.slice(i + 1)) { const p = s.top > t.foot + 0.3 && t.top > s.foot + 0.3 ? meets(s, t) : null; if (p) say(`WALLS CROSS ${nameOf.get(s.id)} and ${nameOf.get(t.id)} at ${at(p)}`); }
  for (const f of lines) { const p = meets(s, f); if (p) say(`FENCE THROUGH WALL ${nameOf.get(f.id)} through ${nameOf.get(s.id)} at ${at(p)}`); }
  for (const r of paths) if ((r.kind === "road" || r.kind === "sidewalk") && !r.area) for (let k = 1; k < r.points.length; k++) { const p = meets(s, { a: r.points[k - 1]!, b: r.points[k]! }); if (p) say(`WALL ON ${r.kind.toUpperCase()} ${nameOf.get(s.id)} across ${r.id} at ${at(p)}`); }
});

if (decks) { // raised floors with headroom that the walk never reached
  const done = new Set<string>(), body = disc(CONFIG.student.radius), found: { area: number; y: number; x: number; z: number }[] = [];
  const free = (cx: number, cz: number, y: number): boolean => cx >= 0 && cz >= 0 && cx < nx && cz < nz && fits(cx, cz, y, body) && !reached.get(cz * nx + cx)?.some((f) => Math.abs(f - y) < 0.3);
  for (let cz = 0; cz < nz; cz += 3) for (let cx = 0; cx < nx; cx += 3) for (let i = head[cz * nx + cx]!; i >= 0; i = next[i]!) {
    const y = hi[i]!, g = heightAt(x0 + cx * CELL, z0 + cz * CELL);
    if (y < g + 0.5 || done.has(`${cx},${cz},${Math.round(y * 4)}`) || !free(cx, cz, y)) continue;
    const queue: [number, number, number][] = [[cx, cz, y]];
    let X = 0, Z = 0, Y = 0, n = 0;
    for (let q = 0; q < queue.length; q++) {
      const [a, b, h] = queue[q]!, key = `${a},${b},${Math.round(h * 4)}`;
      if (done.has(key)) continue;
      done.add(key); X += a; Z += b; Y += h; n++;
      for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        if (a + da < 0 || b + db < 0 || a + da >= nx || b + db >= nz) continue;
        const f = floorIn((b + db) * nx + a + da, h);
        if (f > h - 0.4 && f > heightAt(x0 + (a + da) * CELL, z0 + (b + db) * CELL) + 0.4 && free(a + da, b + db, f)) queue.push([a + da, b + db, f]);
      }
    }
    if (n * CELL * CELL > 8) found.push({ area: n * CELL * CELL, y: Y / n, x: x0 + X / n * CELL, z: z0 + Z / n * CELL });
  }
  for (const f of found.sort((p, q) => q.area - p.area).slice(0, 60)) console.log(`deck    ${f.area.toFixed(0)} m2 at ${f.x.toFixed(0)}, ${f.z.toFixed(0)}, height ${f.y.toFixed(1)} (ground ${heightAt(f.x, f.z).toFixed(1)})`);
}
console.log(problems ? `${problems} problems` : "no problems");
