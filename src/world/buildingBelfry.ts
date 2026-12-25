import { CONFIG } from "../core/config";
import { addAshlarPlinth, addQuoins } from "./buildingCollegiate";
import { addFlatRoof, addWallFace, addWalls, signedArea, tri, vert, type Earcut, type MeshData, type Pt, type V, type WallFinish } from "./buildingGeometry";
import { face, gothicArch } from "./buildingMasonry";
import { addBand, addBox, addPyramid } from "./buildingParts";

const M = CONFIG.massing;
const { tower, belfry: lantern } = M.collegiate;
const S = M.tones;

function insetRing(ring: readonly Pt[], inset: number): Pt[] {
  const x = ring.reduce((sum, p) => sum + p[0], 0) / ring.length;
  const z = ring.reduce((sum, p) => sum + p[1], 0) / ring.length;
  return ring.map(([px, pz]) => [px + (x - px) * inset, pz + (z - pz) * inset]);
}

interface Tier {
  bottom: number;
  spring: number;
  apex: number;
  top: number;
  opening: number;
  trim: number;
  tone: readonly number[];
}

/** Two through openings on every face, with stone reveals from the outer face to the chamber. */
function addPiercedTier(mesh: MeshData, outer: readonly Pt[], inner: readonly Pt[], tier: Tier, finish?: WallFinish): void {
  const { bottom, spring, apex, top, opening, trim, tone } = tier;
  const sign = Math.sign(signedArea(outer));
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length;
    const [x, z] = outer[i]!, [ex, ez] = outer[j]!;
    const dx = ex - x, dz = ez - z, length = Math.hypot(dx, dz);
    const n: V = [sign * dz / length, 0, -sign * dx / length];
    const back: V = [-n[0], 0, -n[2]];
    const point = (ring: readonly Pt[], t: number, y: number, out = 0): V => {
      const a = ring[i]!, b = ring[j]!;
      return [a[0] + (b[0] - a[0]) * t + n[0] * out, y, a[1] + (b[1] - a[1]) * t + n[2] * out];
    };
    const panel = (a: Pt, b: Pt): void => {
      for (const [ring, normal] of [[outer, n], [inner, back]] as const) {
        const pts = [point(ring, ...a), point(ring, ...b), point(ring, b[0], top), point(ring, a[0], top)];
        if (finish) addWallFace(finish, pts, normal);
        else face(mesh, pts, normal, tone);
      }
    };
    const half = opening / 4;
    let cursor = 0;
    for (const center of [0.25, 0.75]) {
      const lo = center - half, hi = center + half;
      panel([cursor, bottom], [lo, bottom]);
      const arch = Array.from({ length: M.masonry.archSegments + 1 }, (_, step): Pt => {
        const t = 2 * step / M.masonry.archSegments - 1;
        return [center + t * half, spring + (apex - spring) * gothicArch(t)];
      });
      const outline: Pt[] = [[lo, bottom], ...arch, [hi, bottom]];
      for (let k = 1; k < outline.length; k++) {
        const a = outline[k - 1]!, b = outline[k]!;
        const along = (b[0] - a[0]) * length, up = b[1] - a[1], span = Math.hypot(along, up);
        if (along > 0) panel(a, b);
        face(mesh, [point(outer, ...a), point(inner, ...a), point(inner, ...b), point(outer, ...b)],
          [dx * up / (span * length), -along / span, dz * up / (span * length)], S.stone);
        const border = ([t, y]: Pt): V => point(outer,
          center + (t - center) * (1 + trim / (length * half)), y === bottom ? y : y + trim, M.masonry.trimOut);
        face(mesh, [point(outer, a[0], a[1], M.masonry.trimOut), point(outer, b[0], b[1], M.masonry.trimOut),
          border(b), border(a)], n, S.patio);
      }
      cursor = hi;
    }
    panel([cursor, bottom], [1, bottom]);
  }
}

/** The stone courses and ribs follow the transition from the shaft to the narrower crown. */
function addBelfryCollar(mesh: MeshData, shaft: Pt[], neck: Pt[], base: number, top: number, finish?: WallFinish): void {
  const bottom = base + tower.belt, rise = top - bottom;
  const sign = Math.sign(signedArea(shaft));
  const span = (y: number): Pt[] => shaft.map(([x, z], i) => {
    const [nx, nz] = neck[i]!, t = (y - bottom) / rise;
    return [x + (nx - x) * t, z + (nz - z) * t];
  });
  for (let i = 0; i < shaft.length; i++) {
    const j = (i + 1) % shaft.length;
    const [x, z] = shaft[i]!, [ex, ez] = shaft[j]!;
    const [tx, tz] = neck[i]!, [etx, etz] = neck[j]!;
    const dx = ex - x, dz = ez - z, length = Math.hypot(dx, dz);
    const nx = sign * dz / length, nz = -sign * dx / length;
    const run = (x - tx) * nx + (z - tz) * nz, slope = Math.hypot(rise, run);
    const normal: V = [nx * rise / slope, run / slope, nz * rise / slope];
    const quad: V[] = [[x, bottom, z], [ex, bottom, ez], [etx, top, etz], [tx, top, tz]];
    if (finish) {
      const originY = finish.originY ?? 0;
      const ids = quad.map((p) => vert(finish.data, p, normal, [(p[0] * nz - p[2] * nx) / finish.width, (p[1] - originY) / finish.height]));
      for (let k = 2; k < ids.length; k++) tri(finish.data, ids[0]!, ids[k - 1]!, ids[k]!, normal);
    } else face(mesh, quad, normal, S.brick);
    const half = lantern.pierWidth / (2 * length);
    const point = (t: number, upper: boolean, offset: number): V => upper
      ? [tx + (etx - tx) * t + nx * offset, top, tz + (etz - tz) * t + nz * offset]
      : [x + dx * t + nx * offset, bottom, z + dz * t + nz * offset];
    for (const t of [0.08, 0.5, 0.92]) {
      const lo = t - half, hi = t + half, depth = lantern.pierDepth / 2;
      face(mesh, [point(lo, false, depth), point(hi, false, depth), point(hi, true, depth), point(lo, true, depth)], normal, S.stone);
      for (const [edge, side] of [[lo, -1], [hi, 1]] as const) {
        face(mesh, [point(edge, false, 0), point(edge, false, depth), point(edge, true, depth), point(edge, true, 0)],
          [side * dx / length, 0, side * dz / length], S.stone);
      }
    }
  }
  for (const y of tower.beltRails) {
    const low = base + y, high = low + lantern.band;
    addBand(mesh, span(high), low, high, lantern.band, S.stone);
  }
}

/** Brick stage below the crown. The larger paired lights look into a second hollow chamber. */
export function addBelfryShaft(mesh: MeshData, ring: Pt[], neck: Pt[], foot: number, base: number, top: number, earcut: Earcut, finish?: WallFinish): void {
  const floor = base + tower.chamberFloor;
  const ceiling = base + tower.belt;
  if (finish) addWalls(finish.data, ring, foot, floor, CONFIG.facade.bayWidth, CONFIG.facade.floorHeight, false, { textureMeters: finish });
  else addWalls(mesh, ring, foot, floor, CONFIG.facade.bayWidth, CONFIG.facade.floorHeight, false, { color: S.brick });
  addAshlarPlinth(mesh, ring, foot, base + tower.plinth);
  addQuoins(mesh, ring, base + tower.plinth, base + tower.lights[0][1]);
  addFlatRoof(mesh, ring, [], floor, S.deck, earcut);
  addPiercedTier(mesh, ring, insetRing(ring, tower.inset), {
    bottom: floor, spring: base + tower.spring, apex: base + tower.apex, top: ceiling,
    opening: tower.opening, trim: lantern.archTrim * 2, tone: S.brick,
  }, finish);
  addFlatRoof(mesh, ring, [], ceiling, S.patio, earcut, undefined, true);
  addBelfryCollar(mesh, ring, neck, base, top, finish);
  addFlatRoof(mesh, neck, [], top, S.stone, earcut);
  addBand(mesh, ring, floor - 2 * lantern.band, floor, lantern.band, S.stone);
  addBand(mesh, ring, base + tower.plinth - lantern.band, base + tower.plinth, lantern.band, S.stone);
}

/** Roofed upper lantern and a second pierced stone ring above the roof. */
export function addBelfryCrown(mesh: MeshData, ring: Pt[], base: number, top: number, earcut: Earcut, finish?: WallFinish): void {
  const height = top - base, level = (fraction: number): number => base + height * fraction;
  const sill = level(lantern.sill), roof = level(lantern.roof), parapet = level(lantern.parapetSill);
  const inner = insetRing(ring, lantern.inset);
  addBand(mesh, ring, base, sill, 0, S.stone);
  addFlatRoof(mesh, ring, [], sill, S.deck, earcut);
  addPiercedTier(mesh, ring, inner, {
    bottom: sill, spring: level(lantern.spring), apex: level(lantern.apex), top: roof,
    opening: lantern.opening, trim: lantern.archTrim, tone: S.stone,
  });
  addFlatRoof(mesh, ring, [], roof, S.slate, earcut);
  addFlatRoof(mesh, ring, [], roof - lantern.roofThickness, S.patio, earcut, undefined, true);
  addBand(mesh, ring, roof - lantern.roofThickness, parapet, lantern.band, S.stone);
  addPiercedTier(mesh, ring, inner, {
    bottom: parapet, spring: level(lantern.parapetSpring), apex: level(lantern.parapetApex), top,
    opening: lantern.opening, trim: lantern.archTrim / 2, tone: S.stone,
  });
  addFlatRoof(mesh, ring, [inner], top, S.stone, earcut);
  addBand(mesh, ring, top - lantern.band, top, lantern.band, S.stone);
  const hatch = insetRing(ring, 1 - lantern.hatch.offset).at(2)!;
  addBox(mesh, hatch[0], roof, hatch[1], lantern.hatch.size, lantern.hatch.height, lantern.hatch.size, 0, S.brick, undefined, finish);
  for (let i = 0; i < ring.length; i++) {
    const [x, z] = ring[i]!, [ex, ez] = ring[(i + 1) % ring.length]!;
    const yaw = Math.atan2(ez - z, x - ex);
    addBox(mesh, x, base, z, lantern.pierDepth, top - base + lantern.band, lantern.pierDepth, yaw, S.stone);
    addPyramid(mesh, x, top + lantern.band, z, lantern.pierDepth * 0.7, lantern.pinnacle - lantern.band, yaw, S.white);
    addBox(mesh, (x + ex) / 2, sill, (z + ez) / 2, lantern.pierWidth, top - sill, lantern.pierDepth, yaw, S.stone);
  }
}
