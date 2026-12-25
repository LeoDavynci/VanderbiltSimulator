// Pure exterior parts for landmark-style buildings (see docs/building-reconstruction-guide.md section 3).
// Exterior parts share the roof mesh except for sides batched into a fitted masonry material.
import { CONFIG } from "../core/config";
import { openingStation, overlapsHeight, type FacadeOpening } from "./buildingFacadeOpenings";
import { offsetRing, addUnderside, addWallFace, type WallFinish, planGable, signedArea, tri, vert, type GablePlan, type MeshData, type Pt, type V } from "./buildingGeometry";

const P = CONFIG.landmarkParts;
type Rgba = readonly number[];

/** Deterministic 0..1 sequence from a string seed, so parts land in the same place every load. */
export function seeded(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => ((h = (Math.imul(h, 1664525) + 1013904223) >>> 0) / 4294967296);
}

export function pointInRing(x: number, z: number, ring: readonly Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[j]!, b = ring[i]!, ax = a[0], az = a[1], bx = b[0], bz = b[1]; // indexed reads: array destructuring allocated an iterator per call
    if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
  }
  return inside;
}

/** Box rotated by yaw. An optional side emits only the requested local X face. */
export function addBox(m: MeshData, cx: number, y0: number, cz: number, sx: number, sy: number, sz: number, yaw: number, c: Rgba, sideX?: -1 | 1, finish?: WallFinish, topFinish?: boolean): void {
  const s = Math.sin(yaw), co = Math.cos(yaw);
  const rx = (lx: number, lz: number) => cx + lx * co + lz * s;
  const rz = (lx: number, lz: number) => cz - lx * s + lz * co;
  const hx = sx / 2, hz = sz / 2, y1 = y0 + sy;
  const sideFaces: { n: V; q: V[] }[] = [
    { n: [1, 0, 0], q: [[hx, y0, -hz], [hx, y0, hz], [hx, y1, hz], [hx, y1, -hz]] },
    { n: [-1, 0, 0], q: [[-hx, y0, -hz], [-hx, y1, -hz], [-hx, y1, hz], [-hx, y0, hz]] },
  ];
  const faces: { n: V; q: V[] }[] = sideX === undefined ? [
    { n: [0, 1, 0], q: [[-hx, y1, -hz], [hx, y1, -hz], [hx, y1, hz], [-hx, y1, hz]] },
    { n: [0, -1, 0], q: [[-hx, y0, -hz], [-hx, y0, hz], [hx, y0, hz], [hx, y0, -hz]] },
    { n: [0, 0, 1], q: [[-hx, y0, hz], [-hx, y1, hz], [hx, y1, hz], [hx, y0, hz]] },
    { n: [0, 0, -1], q: [[-hx, y0, -hz], [hx, y0, -hz], [hx, y1, -hz], [-hx, y1, -hz]] },
    ...sideFaces,
  ] : [sideFaces[sideX === 1 ? 0 : 1]!];
  for (const f of faces) {
    const n: V = [f.n[0] * co + f.n[2] * s, f.n[1], -f.n[0] * s + f.n[2] * co];
    if (finish && (!n[1] || (topFinish && n[1] > 0.5))) {
      if (n[1] > 0.5) {
        const ids = f.q.map(([lx, y, lz]) => {
          const px = rx(lx, lz), pz = rz(lx, lz);
          return vert(finish.data, [px, y, pz], n, [px / finish.width, pz / finish.height]);
        });
        tri(finish.data, ids[0]!, ids[1]!, ids[2]!, n);
        tri(finish.data, ids[0]!, ids[2]!, ids[3]!, n);
        continue;
      }
      addWallFace(finish, f.q.map(([lx, y, lz]) => [rx(lx, lz), y, rz(lx, lz)]), n);
      continue;
    }
    const ids = f.q.map(([lx, y, lz]) => vert(m, [rx(lx, lz), y, rz(lx, lz)], n, [0, 0], c));
    tri(m, ids[0]!, ids[1]!, ids[2]!, n);
    tri(m, ids[0]!, ids[2]!, ids[3]!, n);
  }
}

/** Upright cylinder with flat top. */
export function addCylinder(m: MeshData, cx: number, y0: number, cz: number, r: number, h: number, seg: number, c: Rgba): void {
  const top = vert(m, [cx, y0 + h, cz], [0, 1, 0], [0, 0], c);
  const ring = Array.from({ length: seg }, (_, i) => (i / seg) * Math.PI * 2);
  const tops = ring.map((a) => vert(m, [cx + Math.sin(a) * r, y0 + h, cz + Math.cos(a) * r], [0, 1, 0], [0, 0], c));
  for (let i = 0; i < seg; i++) tri(m, top, tops[i]!, tops[(i + 1) % seg]!, [0, 1, 0]);
  for (let i = 0; i < seg; i++) {
    const a0 = ring[i]!, a1 = ring[(i + 1) % seg]!;
    const mid = a0 + Math.PI / seg; // The last face crosses the 2π seam.
    const nm: V = [Math.sin(mid), 0, Math.cos(mid)];
    const q = [[a0, y0], [a1, y0], [a1, y0 + h], [a0, y0 + h]].map(([a, y]) => vert(m, [cx + Math.sin(a!) * r, y!, cz + Math.cos(a!) * r], nm, [0, 0], c));
    tri(m, q[0]!, q[1]!, q[2]!, nm);
    tri(m, q[0]!, q[2]!, q[3]!, nm);
  }
}

/** Four-sided pyramid cap, half is half the base width. */
export function addPyramid(m: MeshData, cx: number, y0: number, cz: number, half: number, h: number, yaw: number, c: Rgba): void {
  const s = Math.sin(yaw), co = Math.cos(yaw);
  const pt = (lx: number, lz: number): V => [cx + lx * co + lz * s, y0, cz - lx * s + lz * co];
  const apex: V = [cx, y0 + h, cz];
  const corners = [pt(-half, -half), pt(half, -half), pt(half, half), pt(-half, half)];
  for (let i = 0; i < 4; i++) {
    const a = corners[i]!, b = corners[(i + 1) % 4]!;
    const e: V = [b[0] - a[0], 0, b[2] - a[2]];
    const l = Math.hypot(e[0], e[2]);
    const nx = e[2] / l, nz = -e[0] / l; // horizontal part of the outward normal (corners run counter-clockwise from above)
    const sl = Math.hypot(h, half);
    const n: V = [(nx * h) / sl, half / sl, (nz * h) / sl];
    const ids = [a, b, apex].map((p) => vert(m, p, n, [0, 0], c));
    tri(m, ids[0]!, ids[1]!, ids[2]!, n);
  }
  addUnderside(m, corners, c);
}

/** Spherical cap dome of base radius r and rise h. */
export function addDome(m: MeshData, cx: number, y0: number, cz: number, r: number, h: number, c: Rgba, seg = 16, rings = 5, cap?: { fraction: number; tone: Rgba }): void {
  const R = (r * r + h * h) / (2 * h); // sphere radius for this cap
  const cy = y0 + h - R;
  const maxPhi = Math.asin(Math.min(1, r / R));
  const at = (ri: number, si: number): { p: V; n: V } => {
    const phi = (ri / rings) * maxPhi, th = (si / seg) * Math.PI * 2;
    const nn: V = [Math.sin(phi) * Math.sin(th), Math.cos(phi), Math.sin(phi) * Math.cos(th)];
    return { p: [cx + nn[0] * R, cy + nn[1] * R, cz + nn[2] * R], n: nn };
  };
  for (let ri = 0; ri < rings; ri++) {
    const tone = cap && ri < Math.round(rings * cap.fraction) ? cap.tone : c;
    for (let si = 0; si < seg; si++) {
      const q = [at(ri, si), at(ri + 1, si), at(ri + 1, si + 1), at(ri, si + 1)].map((v) => ({ id: vert(m, v.p, v.n, [0, 0], tone), n: v.n }));
      tri(m, q[0]!.id, q[1]!.id, q[2]!.id, q[0]!.n);
      if (ri > 0) tri(m, q[0]!.id, q[2]!.id, q[3]!.id, q[0]!.n);
    }
  }
}

/** Raised band hugging the outside of a ring between y0 and y1, pushed out by `out` meters. Closed above, below and at its ends, and mitred at the corners. */
export function addBand(m: MeshData, ring: readonly Pt[], y0: number, y1: number, out: number, c: Rgba, openings?: readonly FacadeOpening[]): void {
  const sgn = signedArea(ring) > 0 ? 1 : -1, corners = offsetRing(ring, out);
  const quad = (points: V[], n: V): void => {
    const q = points.map((p) => vert(m, p, n, [0, 0], c));
    tri(m, q[0]!, q[1]!, q[2]!, n);
    tri(m, q[0]!, q[2]!, q[3]!, n);
  };
  for (let i = 0; i < ring.length; i++) {
    const [x0, z0] = ring[i]!, [x1, z1] = ring[(i + 1) % ring.length]!;
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
    if (len < 1e-6) continue;
    const [ax, az] = corners[i]!, [bx, bz] = corners[(i + 1) % ring.length]!;
    const n: V = [(sgn * dz) / len, 0, (-sgn * dx) / len];
    const wall = (distance: number, y: number): V => [x0 + dx / len * distance, y, z0 + dz / len * distance];
    const at = (distance: number, y: number): V => {
      if (distance === 0) return [ax, y, az];
      if (distance === len) return [bx, y, bz];
      const [x, , z] = wall(distance, y);
      return [x + n[0] * out, y, z + n[2] * out];
    };
    const draw = (left: number, right: number): void => {
      if (right - left < 1e-6) return;
      quad([at(left, y0), at(right, y0), at(right, y1), at(left, y1)], n);
      if (!out) return;
      for (const [y, up] of [[y0, -1], [y1, 1]] as const) quad([wall(left, y), wall(right, y), at(right, y), at(left, y)], [0, up, 0]);
      for (const [d, end, side] of [[left, 0, -1], [right, len, 1]] as const) if (d !== end)
        quad([wall(d, y0), at(d, y0), at(d, y1), wall(d, y1)], [side * dx / len, 0, side * dz / len]);
    };
    if (!openings?.length) { draw(0, len); continue; }
    const cuts = openings.flatMap((opening): [number, number][] => {
      if (!overlapsHeight(opening, y0, y1)) return [];
      const center = openingStation(opening, [x0, z0], dx / len, dz / len, n[0], n[2]);
      if (center === undefined) return [];
      const half = opening.width / 2 + CONFIG.massing.collegiate.window.reveal;
      return [[Math.max(0, center - half), Math.min(len, center + half)]];
    }).sort(([a], [b]) => a - b);
    let end = 0;
    for (const [left, right] of cuts) {
      if (right <= left) continue;
      draw(end, left);
      end = Math.max(end, right);
    }
    draw(end, len);
  }
}

/** Crenellated parapet (P04): a cornice band plus square merlons along every roof edge. */
export function addParapet(m: MeshData, ring: readonly Pt[], y: number, c: Rgba): void {
  const k = P.merlon;
  addBand(m, ring, y - k.band, y, 0.12, c);
  const sgn = signedArea(ring) > 0 ? 1 : -1;
  for (let i = 0; i < ring.length; i++) {
    const [x0, z0] = ring[i]!, [x1, z1] = ring[(i + 1) % ring.length]!;
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
    if (len < k.pitch) continue;
    const yaw = Math.atan2(dx, dz);
    const inx = -(sgn * dz) / len * 0.15, inz = (sgn * dx) / len * 0.15; // tuck merlons just inside the edge
    for (let d = k.pitch / 2; d < len; d += k.pitch) {
      addBox(m, x0 + (dx / len) * d + inx, y, z0 + (dz / len) * d + inz, k.w * 0.8, k.h, 0.4, yaw, c);
    }
  }
}

/** Plinth (P05) and floor-line bands (P06). */
export function addPlinthAndBands(m: MeshData, ring: readonly Pt[], baseY: number, eaveY: number, floorH: number, c: Rgba, plinth: boolean, bands: boolean, openings?: readonly FacadeOpening[]): void {
  if (plinth) addBand(m, ring, baseY - 0.3, baseY + P.plinthH, P.bandOut * 1.6, c, openings);
  if (!bands) return;
  for (let y = baseY + (plinth ? P.plinthH : floorH) + (plinth ? floorH - P.plinthH : 0); y < eaveY - 0.5; y += floorH) {
    addBand(m, ring, y - P.bandH / 2, y + P.bandH / 2, P.bandOut, c, openings);
  }
}

/** Front of a box-like building: the long side whose outward normal points most to the south (-z). Returns the unit direction out of the front wall and its point. */
export function frontOf(plan: GablePlan): { nx: number; nz: number; cx: number; cz: number; width: number; yaw: number } {
  const px = -plan.az, pz = plan.ax; // across the ridge
  const t = pz <= 0 ? 1 : -1; // pick the side facing -z
  const nx = plan.front ? plan.front[0] : px * t, nz = plan.front ? plan.front[1] : pz * t;
  return { nx, nz, cx: plan.cx + nx * plan.halfAcross, cz: plan.cz + nz * plan.halfAcross, width: plan.half * 2, yaw: Math.atan2(plan.ax, plan.az) };
}

/** Clock tower (P20): square brick shaft, limestone bands, four clock faces, pyramidal cap. */
export function addClockTower(m: MeshData, plan: GablePlan, roofY: number, buildingH: number, brick: Rgba, stone: Rgba, white: Rgba, cap: Rgba, flatTop = false, finish?: WallFinish): void {
  const k = P.tower;
  const f = frontOf(plan);
  const cx = plan.cx + f.nx * plan.halfAcross * 0.35, cz = plan.cz + f.nz * plan.halfAcross * 0.35; // toward the front, behind the facade
  const yaw = f.yaw;
  const shaft = Math.max(k.minShaft, buildingH);
  addBox(m, cx, roofY, cz, k.size, shaft, k.size, yaw, brick, undefined, finish);
  for (let y = k.bandEvery; y < shaft; y += k.bandEvery) addBox(m, cx, roofY + y, cz, k.size + 0.3, 0.35, k.size + 0.3, yaw, stone);
  addBox(m, cx, roofY + shaft, cz, k.size + 0.7, 0.6, k.size + 0.7, yaw, stone); // cornice
  const s = Math.sin(yaw), co = Math.cos(yaw), faceY = roofY + shaft - k.faceSize * 1.2;
  for (const [lx, lz] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) {
    const off = k.size / 2 + 0.05;
    addBox(m, cx + (lx * co + lz * s) * off, faceY, cz + (-lx * s + lz * co) * off, lx === 0 ? k.faceSize : 0.1, k.faceSize, lx === 0 ? 0.1 : k.faceSize, yaw, white);
  }
  if (flatTop) { // crenellated stone top instead of a pyramid
    const h = (k.size + 0.7) / 2;
    const ring: Pt[] = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([lx, lz]) => [cx + lx! * co + lz! * s, cz - lx! * s + lz! * co]);
    addParapet(m, ring, roofY + shaft + 1.0, stone);
    return;
  }
  addPyramid(m, cx, roofY + shaft + 0.6, cz, (k.size + 0.7) / 2, k.cap, yaw, cap);
}

/** Pedimented colonnade (P10, P11) on the front of the building. */
export function addColonnade(m: MeshData, plan: GablePlan, baseY: number, buildingH: number, white: Rgba, stone: Rgba, pediment: boolean): void {
  const k = P.colonnade;
  const f = frontOf(plan);
  const span = Math.min(f.width * 0.7, 26);
  const n = Math.max(2, Math.round(span / k.spacing) + 1);
  const h = Math.min(k.maxHeight, buildingH * 0.85);
  const tx = -f.nz, tz = f.nx; // along the front wall
  const mx = f.cx + f.nx * (k.depth / 2), mz = f.cz + f.nz * (k.depth / 2);
  addBox(m, mx, baseY, mz, k.depth + 0.6, k.stylobate, span + 1.6, f.yaw, stone); // local z runs along the front wall
  for (let i = 0; i < n; i++) {
    const o = (i - (n - 1) / 2) * (span / (n - 1));
    addCylinder(m, f.cx + f.nx * (k.depth - 0.5) + tx * o, baseY + k.stylobate, f.cz + f.nz * (k.depth - 0.5) + tz * o, k.radius, h, 10, white);
  }
  addBox(m, mx, baseY + k.stylobate + h, mz, k.depth, k.entablature, span + 1.2, f.yaw, stone);
  if (pediment) {
    const w = span + 1.2, rise = w * k.pediment, y0 = baseY + k.stylobate + h + k.entablature;
    const cn = (o: number, y: number, d: number): V => [f.cx + f.nx * d + tx * o, y, f.cz + f.nz * d + tz * o];
    for (const d of [0.1, k.depth - 0.1]) {
      const nn: V = [f.nx * (d < 1 ? -1 : 1), 0, f.nz * (d < 1 ? -1 : 1)];
      const ids = [cn(-w / 2, y0, d), cn(w / 2, y0, d), cn(0, y0 + rise, d)].map((p) => vert(m, p, nn, [0, 0], stone));
      tri(m, ids[0]!, ids[1]!, ids[2]!, nn);
    }
  }
}

/** Saucer dome on a short drum (P13) at the center of the roof. */
export function addDomeOnDrum(m: MeshData, plan: GablePlan, roofY: number, stone: Rgba, copper: Rgba): void {
  const r = Math.min(P.dome.maxRadius, plan.halfAcross * 0.6);
  addCylinder(m, plan.cx, roofY, plan.cz, r, P.dome.drum, 16, stone);
  addDome(m, plan.cx, roofY + P.dome.drum, plan.cz, r, r * 0.4, copper);
}

/** Rooftop mechanical boxes (P30), about one per areaPer m2 of roof, always inside the footprint. */
export function addMechanical(m: MeshData, ring: readonly Pt[], plan: GablePlan, area: number, roofY: number, seed: string, c: Rgba): void {
  const k = P.mech;
  const rnd = seeded(seed);
  const count = Math.max(1, Math.round(area / k.areaPer));
  for (let placed = 0, tries = 0; placed < count && tries < count * 8; tries++) {
    const u = (rnd() * 2 - 1) * plan.half * 0.6, w = (rnd() * 2 - 1) * plan.halfAcross * 0.6;
    const x = plan.cx + plan.ax * u - plan.az * w, z = plan.cz + plan.az * u + plan.ax * w;
    const sx = k.min + rnd() * (k.max - k.min), sz = k.min + rnd() * (k.max - k.min);
    const corners: Pt[] = [[x - sx / 2, z - sz / 2], [x + sx / 2, z - sz / 2], [x + sx / 2, z + sz / 2], [x - sx / 2, z + sz / 2]];
    if (!corners.every(([cx, cz]) => pointInRing(cx, cz, ring))) continue;
    addBox(m, x, roofY, z, sx, 1.5 + rnd(), sz, 0, c);
    placed++;
  }
}

/** Brick chimney (P34) on the ridge end of a gabled house. */
export function addChimney(m: MeshData, plan: GablePlan, roofTopY: number, c: Rgba, finish?: WallFinish): void {
  const k = P.chimney;
  addBox(m, plan.cx + plan.ax * plan.half * 0.45, roofTopY - 1, plan.cz + plan.az * plan.half * 0.45, k.size, k.rise + 1, k.size, 0, c, undefined, finish);
}

export { planGable };
