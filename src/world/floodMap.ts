import type { FloodField, Pt } from "../../shared/floodlights";
import { CONFIG } from "../core/config";
import type { LampPoolMap } from "./lampPoolMap";

// Pure math for the sports floodlights: where each head aims, and the baked map of the light on the fields.

/** One bank of lamps: its middle in world meters, how high it hangs over the field, and the spot it aims at. */
export interface FloodHead { x: number; z: number; height: number; field: string; aim: Pt }

const nearestOnEdge = ([ax, az]: Pt, [bx, bz]: Pt, x: number, z: number): Pt => {
  const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return [ax + dx * t, az + dz * t];
};
const nearestOnOutline = (outline: readonly Pt[], x: number, z: number): Pt => {
  let best: Pt = outline[0]!, bestD = Infinity;
  outline.forEach((a, i) => {
    const p = nearestOnEdge(a, outline[(i + 1) % outline.length]!, x, z), d = Math.hypot(p[0] - x, p[1] - z);
    if (d < bestD) { bestD = d; best = p; }
  });
  return best;
};

/** Meters outside an outline, 0 anywhere inside. */
export function outsideBy(outline: readonly Pt[], x: number, z: number): number {
  let inside = false;
  outline.forEach(([ax, az], i) => {
    const [bx, bz] = outline[(i + 1) % outline.length]!;
    if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
  });
  if (inside) return 0;
  const [px, pz] = nearestOnOutline(outline, x, z);
  return Math.hypot(px - x, pz - z);
}

/** The spot a tower aims at: the nearest point of the field's core, so a long field is lit straight across. */
export function aimPoint(outline: readonly Pt[], x: number, z: number, core: number = CONFIG.floodlights.aimCore): Pt {
  const cx = outline.reduce((s, p) => s + p[0], 0) / outline.length, cz = outline.reduce((s, p) => s + p[1], 0) / outline.length;
  return nearestOnOutline(outline.map(([px, pz]): Pt => [cx + (px - cx) * core, cz + (pz - cz) * core]), x, z);
}

/**
 * Bake every field into one RGBA map: direction to the lamps (x, z), strength over CONFIG.floodlights.peak, and how steeply the light falls.
 * The direction is a weighted mean, so it is shorter than 1 where towers face each other, and the shader spreads that part over every side.
 */
export function bakeFloodMap(fields: readonly FloodField[], heads: readonly FloodHead[]): LampPoolMap {
  const F = CONFIG.floodlights;
  const reach = fields.map((f) => {
    const xs = f.outline.map((p) => p[0]), zs = f.outline.map((p) => p[1]);
    return { minX: Math.min(...xs) - f.spill, maxX: Math.max(...xs) + f.spill, minZ: Math.min(...zs) - f.spill, maxZ: Math.max(...zs) + f.spill };
  });
  const minX = Math.min(...reach.map((r) => r.minX)), maxX = Math.max(...reach.map((r) => r.maxX));
  const minZ = Math.min(...reach.map((r) => r.minZ)), maxZ = Math.max(...reach.map((r) => r.maxZ));
  const width = Math.ceil((maxX - minX) / F.texel), height = Math.ceil((maxZ - minZ) / F.texel);
  const cellX = (maxX - minX) / width, cellZ = (maxZ - minZ) / height;
  const sum = new Float32Array(width * height * 4); // direction x, z, strength, direction up; all weighted by strength
  fields.forEach((field, k) => {
    const mine = heads.filter((h) => h.field === field.name), r = reach[k]!;
    const x0 = Math.floor((r.minX - minX) / cellX), x1 = Math.min(width, Math.ceil((r.maxX - minX) / cellX));
    const z0 = Math.floor((r.minZ - minZ) / cellZ), z1 = Math.min(height, Math.ceil((r.maxZ - minZ) / cellZ));
    const cells: { i: number; edge: number; w: number; dx: number; dz: number; up: number }[] = [];
    let total = 0, inside = 0;
    for (let iz = z0; iz < z1; iz++) for (let ix = x0; ix < x1; ix++) {
      const x = minX + (ix + 0.5) * cellX, z = minZ + (iz + 0.5) * cellZ, out = outsideBy(field.outline, x, z);
      if (out >= field.spill) continue;
      let w = 0, dx = 0, dz = 0, up = 0;
      for (const h of mine) {
        const tx = h.x - x, tz = h.z - z, d = Math.hypot(tx, tz, h.height);
        const ax = h.aim[0] - h.x, az = h.aim[1] - h.z, al = Math.hypot(ax, az, h.height);
        const beam = (h.height * h.height - tx * ax - tz * az) / (d * al); // cosine off the aim
        if (beam <= F.beam[0]) continue;
        const lit = Math.min(1, (beam - F.beam[0]) / (F.beam[1] - F.beam[0])) * h.height / (d * d * d);
        w += lit; dx += (tx / d) * lit; dz += (tz / d) * lit; up += (h.height / d) * lit;
      }
      if (w <= 0) continue;
      if (out === 0) { total += w; inside++; }
      cells.push({ i: (iz * width + ix) * 4, edge: field.level * (1 - out / field.spill) ** F.falloff, w, dx: dx / w, dz: dz / w, up: up / w });
    }
    // Real heads are aimed for an even field, so the towers only shade it a little.
    const mean = total / Math.max(1, inside);
    for (const c of cells) {
      const e = c.edge * Math.min(F.peak, (c.w / mean) ** F.evenness);
      sum[c.i]! += c.dx * e; sum[c.i + 1]! += c.dz * e; sum[c.i + 2]! += e; sum[c.i + 3]! += c.up * e;
    }
  });
  const data = new Uint8Array(sum.length), byte = (v: number): number => Math.round(Math.min(1, Math.max(0, v)) * 255);
  for (let i = 0; i < sum.length; i += 4) {
    const e = sum[i + 2]! || 1;
    data[i] = byte(sum[i]! / e * 0.5 + 0.5);
    data[i + 1] = byte(sum[i + 1]! / e * 0.5 + 0.5);
    data[i + 2] = byte(sum[i + 2]! / F.peak);
    data[i + 3] = byte(sum[i + 3]! / e);
  }
  return { data, width, height, minX, minZ, invSpanX: 1 / (maxX - minX), invSpanZ: 1 / (maxZ - minZ) };
}
