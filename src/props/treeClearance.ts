import { pointInPolygon } from "./streetProps";

type Pt = readonly [number, number];

function distToSegment(px: number, pz: number, a: Pt, b: Pt): number {
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
  const t = l2 < 1e-9 ? 0 : Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / l2));
  return Math.hypot(px - (a[0] + dx * t), pz - (a[1] + dz * t));
}

/** Pure: meters from a point to a footprint outline, negative when inside it. */
export function signedDistToFootprint(x: number, z: number, f: readonly Pt[]): number {
  let d = Infinity;
  for (let i = 0, j = f.length - 1; i < f.length; j = i++) d = Math.min(d, distToSegment(x, z, f[j]!, f[i]!));
  return pointInPolygon(x, z, f) ? -d : d;
}

const boundsOf = new WeakMap<readonly (readonly Pt[])[], Float64Array>(); // minX, maxX, minZ, maxZ per footprint: every tree asks about every building
function footprintBounds(footprints: readonly (readonly Pt[])[]): Float64Array {
  let b = boundsOf.get(footprints);
  if (!b) {
    b = new Float64Array(footprints.length * 4);
    for (let i = 0; i < footprints.length; i++) {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const [px, pz] of footprints[i]!) { x0 = Math.min(x0, px); x1 = Math.max(x1, px); z0 = Math.min(z0, pz); z1 = Math.max(z1, pz); }
      b.set([x0, x1, z0, z1], i * 4);
    }
    boundsOf.set(footprints, b);
  }
  return b;
}

/** Collect the local rings once for a search that tries many nearby trunk positions. */
export function nearbyFootprints(x: number, z: number, r: number, footprints: readonly (readonly Pt[])[]): (readonly Pt[])[] {
  const b = footprintBounds(footprints), local: (readonly Pt[])[] = [];
  for (let i = 0; i < footprints.length; i++) {
    if (x < b[i * 4]! - r || x > b[i * 4 + 1]! + r || z < b[i * 4 + 2]! - r || z > b[i * 4 + 3]! + r) continue;
    local.push(footprints[i]!);
  }
  return local;
}

/** Distance to the nearest wall, capped at limit. Zero inside a volume. */
export function nearestFootprint(x: number, z: number, footprints: readonly (readonly Pt[])[], limit: number): number {
  const b = footprintBounds(footprints);
  let d = limit;
  for (let i = 0; i < footprints.length; i++) {
    if (x < b[i * 4]! - d || x > b[i * 4 + 1]! + d || z < b[i * 4 + 2]! - d || z > b[i * 4 + 3]! + d) continue;
    d = Math.min(d, signedDistToFootprint(x, z, footprints[i]!));
    if (d <= 0) return 0;
  }
  return d;
}

/** Pure: true when a tree's crown (radius scaled by crownFrac) would overlap any footprint. Boxes speed up the common miss. */
export function treeHitsBuilding(x: number, z: number, crownRadius: number, footprints: readonly (readonly Pt[])[], crownFrac: number): boolean {
  const r = crownRadius * crownFrac, b = footprintBounds(footprints);
  for (let i = 0; i < footprints.length; i++) {
    if (x < b[i * 4]! - r || x > b[i * 4 + 1]! + r || z < b[i * 4 + 2]! - r || z > b[i * 4 + 3]! + r) continue;
    if (signedDistToFootprint(x, z, footprints[i]!) < r) return true;
  }
  return false;
}

/**
 * Pure: a tree sized so its crown stays `gap` clear of every wall. It comes back unchanged when it already fits, scaled down
 * (same shape) when there is room for a smaller one, and null when that would take less than minScale.
 * reach is the crown's drawn radius in meters at full size.
 */
export function fitCrown<T extends { x: number; z: number; height: number; crownRadius: number }>(
  tree: T, reach: number, walls: readonly (readonly Pt[])[], gap: number, minScale: number,
): T | null {
  let d = Infinity;
  for (const f of walls) d = Math.min(d, signedDistToFootprint(tree.x, tree.z, f));
  const scale = (d - gap) / reach;
  if (scale >= 1) return tree;
  return scale < minScale ? null : { ...tree, height: tree.height * scale, crownRadius: tree.crownRadius * scale };
}

