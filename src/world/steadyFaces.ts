// Two surfaces a few millimeters apart flicker through each other as you walk, the more so this far from the map origin. This moves the front one of
// every such pair a little further out, so that what is in front stays in front. Pure, no Babylon imports.
import { CONFIG } from "../core/config";
import type { MeshData } from "./buildingGeometry";
import type { BuildingEntrance } from "./buildingEntrances";
import type { PlanInteriorBuild } from "./planInterior";

interface Face { mesh: MeshData; verts: Set<number>; n: readonly [number, number, number]; d: number; area: number; tris: number[]; tone: number; lift: number }
const S = CONFIG.interiorFaces;

/** Moves faces apart in place. Returns how many moved. */
export function steadyFaces(meshes: readonly MeshData[]): number {
  const faces: Face[] = [], grid = new Map<string, [Face, number][]>();
  for (const m of meshes) {
    const P = m.positions, last = new Map<number, Face>();
    for (let i = 0; i < m.indices.length; i += 3) {
      const [a, b, c] = [m.indices[i]!, m.indices[i + 1]!, m.indices[i + 2]!], u = [0, 1, 2].map((k) => P[b * 3 + k]! - P[a * 3 + k]!), w = [0, 1, 2].map((k) => P[c * 3 + k]! - P[a * 3 + k]!);
      const x = u[1]! * w[2]! - u[2]! * w[1]!, y = u[2]! * w[0]! - u[0]! * w[2]!, z = u[0]! * w[1]! - u[1]! * w[0]!, l = Math.hypot(x, y, z);
      if (l < 1e-7) continue;
      // the stored normal says which way the face looks, whatever the winding
      const N = [m.normals[a * 3]!, m.normals[a * 3 + 1]!, m.normals[a * 3 + 2]!], s = (x * N[0]! + y * N[1]! + z * N[2]!) / l; if (Math.abs(s) < 0.98) continue; // rounded things keep their shape
      const n = [(x / l) * Math.sign(s), (y / l) * Math.sign(s), (z / l) * Math.sign(s)] as const, d = n[0] * P[a * 3]! + n[1] * P[a * 3 + 1]! + n[2] * P[a * 3 + 2]!;
      let face = [a, b, c].map((v) => last.get(v)).find((f) => f && f.n[0] * n[0] + f.n[1] * n[1] + f.n[2] * n[2] > 0.9999);
      if (!face) { face = { mesh: m, verts: new Set(), n, d, area: 0, tris: [], tone: m.colors.length ? m.colors[a * 4]! * 3 + m.colors[a * 4 + 1]! * 5 + m.colors[a * 4 + 2]! * 7 : 0, lift: 0 }; faces.push(face); }
      for (const v of [a, b, c]) { face.verts.add(v); last.set(v, face); }
      face.area += l / 2; face.tris.push(i);
    }
  }
  const cell = S.cellM, key = (x: number, y: number, z: number): string => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
  const big = faces.filter((f) => f.area >= S.minArea && f.n[1] > -0.9); // undersides are not seen
  for (const f of big) for (const i of f.tris) {
    const P = f.mesh.positions, t = [0, 1, 2].map((k) => f.mesh.indices[i + k]!), lo = [0, 1, 2].map((k) => Math.floor(Math.min(...t.map((v) => P[v * 3 + k]!)) / cell)), hi = [0, 1, 2].map((k) => Math.floor(Math.max(...t.map((v) => P[v * 3 + k]!)) / cell));
    for (let x = lo[0]!; x <= hi[0]!; x++) for (let y = lo[1]!; y <= hi[1]!; y++) for (let z = lo[2]!; z <= hi[2]!; z++) { const k = `${x},${y},${z}`, had = grid.get(k); if (had) had.push([f, i]); else grid.set(k, [[f, i]]); }
  }
  const inside = (p: readonly number[], f: Face, i: number): boolean => {
    const P = f.mesh.positions; let side = 0;
    for (let k = 0; k < 3; k++) {
      const a = f.mesh.indices[i + k]! * 3, b = f.mesh.indices[i + ((k + 1) % 3)]! * 3, ex = P[b]! - P[a]!, ey = P[b + 1]! - P[a + 1]!, ez = P[b + 2]! - P[a + 2]!, qx = p[0]! - P[a]!, qy = p[1]! - P[a + 1]!, qz = p[2]! - P[a + 2]!;
      const c = (ey * qz - ez * qy) * f.n[0] + (ez * qx - ex * qz) * f.n[1] + (ex * qy - ey * qx) * f.n[2]; if (Math.abs(c) < 1e-6) return false; if (side && Math.sign(c) !== side) return false; side = Math.sign(c);
    }
    return true;
  };
  // small faces first: they are what lies on something bigger
  let moved = 0;
  for (const f of [...big].sort((a, b) => a.area - b.area)) {
    let want = 0;
    for (const i of f.tris) for (const [wa, wb, wc] of SAMPLES) {
      const P = f.mesh.positions, [a, b, c] = [f.mesh.indices[i]! * 3, f.mesh.indices[i + 1]! * 3, f.mesh.indices[i + 2]! * 3], p = [0, 1, 2].map((k) => P[a + k]! * wa + P[b + k]! * wb + P[c + k]! * wc);
      for (const [q, j] of grid.get(key(p[0]!, p[1]!, p[2]!)) ?? []) {
        if (q === f || q.n[0] * f.n[0] + q.n[1] * f.n[1] + q.n[2] * f.n[2] < 0.999) continue;
        const ahead = q.n[0] * p[0]! + q.n[1] * p[1]! + q.n[2] * p[2]! - q.d - q.lift; // how far this one stands in front of the other
        if (ahead < -1e-4 || ahead >= S.gap || (ahead < 1e-4 && (q.area < f.area || (q.mesh === f.mesh && Math.abs(q.tone - f.tone) < 0.02)))) continue;
        if (inside(p, q, j)) want = Math.max(want, S.gap - ahead);
      }
    }
    if (want > 1e-4) { f.lift = want; moved++; for (const v of f.verts) for (let k = 0; k < 3; k++) f.mesh.positions[v * 3 + k]! += f.n[k]! * want; }
  }
  return moved;
}
const SAMPLES = [[0.34, 0.33, 0.33], [0.7, 0.15, 0.15], [0.15, 0.7, 0.15], [0.15, 0.15, 0.7]] as const;

/** An interior builder whose surfaces are moved apart once it has built. */
export const steady = (build: (door: BuildingEntrance) => PlanInteriorBuild) => (door: BuildingEntrance): PlanInteriorBuild => {
  const made = build(door), layers = [made, ...(made.storeys ?? [])];
  steadyFaces([...layers.flatMap((l) => [l.solid, l.detail]), ...(made.decals ? [made.decals.mesh] : [])]);
  return made;
};
