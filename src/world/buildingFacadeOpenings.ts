import { CONFIG } from "../core/config";
import type { BuildingEntrance, EntranceWall } from "./buildingEntrances";
import { signedArea, type Pt } from "./buildingGeometry";

const windowTrim = CONFIG.massing.collegiate.window;
const margin = CONFIG.entrances.siting.jambMargin;

export interface FacadeOpening {
  x: number;
  z: number;
  nx: number;
  nz: number;
  y: number;
  width: number;
  height: number;
  style?: string; // the painted window it stands for, a key of CONFIG.facadeStyles.window
}

export function doorOpening(door: BuildingEntrance): FacadeOpening {
  const trim = CONFIG.entrances.door, shop = CONFIG.entrances.storefront.frame;
  if (door.storefront === "slim") return { ...door, width: door.width + 2 * shop, height: door.height + shop };
  const surround = door.arch ? CONFIG.massing.archDoor.frame : trim.surround;
  const hood = door.hood ? CONFIG.massing.collegiate.door.hoodOver : 0;
  const head = door.hood ? CONFIG.massing.collegiate.door.hoodRise : door.arch ? surround : trim.lintel;
  return { ...door, width: door.width + 2 * (surround + hood), height: door.height + head };
}

export const overlapsHeight = (opening: FacadeOpening, low: number, high: number): boolean =>
  opening.y < high && opening.y + opening.height > low;

/** Project a window or door onto an outward-facing wall, in metres from its first vertex. */
export function openingStation(o: FacadeOpening, start: Pt, tx: number, tz: number, nx: number, nz: number, clearance: number = windowTrim.wallClearance): number | undefined {
  const x = o.x - start[0], z = o.z - start[1];
  if (o.nx * nx + o.nz * nz < 0.99 || Math.abs(x * nx + z * nz) > clearance) return;
  return x * tx + z * tz;
}

export function openingsOverlap(a: FacadeOpening, b: FacadeOpening): boolean {
  if (!overlapsHeight(a, b.y, b.y + b.height)) return false;
  const station = openingStation(a, [b.x, b.z], b.nz, -b.nx, b.nx, b.nz);
  return station !== undefined && Math.abs(station) < (a.width + b.width) / 2;
}

/** Give a fitted window a clear face. These blockers are convex massing volumes. */
export function windowAgainstCorner(o: FacadeOpening, volumes: readonly EntranceWall[], depth: number): boolean {
  const half = o.width / 2 + margin;
  const inside = windowTrim.reveal;
  const reach = Math.max(depth, inside * 2);
  const tx = o.nz, tz = -o.nx;
  for (const v of volumes) {
    if (v.foot >= o.y + o.height || (!v.slope && v.top <= o.y)) continue;
    let low = Infinity, high = -Infinity, near = Infinity, far = -Infinity;
    let top = v.top;
    for (const [x, z] of v.ring) {
      const dx = x - o.x, dz = z - o.z;
      const a = dx * tx + dz * tz, d = dx * o.nx + dz * o.nz;
      low = Math.min(low, a); high = Math.max(high, a);
      near = Math.min(near, d); far = Math.max(far, d);
      top = Math.max(top, v.top + (v.slope?.offset(x, z) ?? 0));
    }
    if (top <= o.y || low >= half || high <= -half || near >= reach || far <= inside) continue;

    // The window's axes passed; test the volume edges to handle diagonal corners.
    const sign = Math.sign(signedArea(v.ring));
    const separated = v.ring.some(([x, z], i) => {
      const [x1, z1] = v.ring[(i + 1) % v.ring.length]!;
      const nx = sign * (z1 - z), nz = -sign * (x1 - x);
      if (!nx && !nz) return false;
      const normal = nx * o.nx + nz * o.nz;
      const tangent = nx * tx + nz * tz;
      const closest = (o.x - x) * nx + (o.z - z) * nz - Math.abs(tangent) * half
        + normal * (normal > 0 ? inside : reach);
      return closest >= 0;
    });
    if (!separated) return true;
  }
  return false;
}

/** Keep a fitted opening off the end of its supporting wall. Adjacent coplanar pieces form one wall. */
export function windowBeyondWall(o: FacadeOpening, volumes: readonly EntranceWall[]): boolean {
  const ranges: [number, number][] = [];
  for (const v of volumes) {
    if (v.foot >= o.y + o.height || v.top <= o.y) continue;
    const winding = Math.sign(signedArea(v.ring));
    for (let i = 0; i < v.ring.length; i++) {
      const a = v.ring[i]!, b = v.ring[(i + 1) % v.ring.length]!;
      const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
      if (!length) continue;
      const station = openingStation(o, a, dx / length, dz / length, winding * dz / length, -winding * dx / length);
      if (station === undefined) continue;
      const start = -station * winding, end = (length - station) * winding;
      ranges.push([Math.min(start, end), Math.max(start, end)]);
    }
  }
  const half = o.width / 2;
  // Slab-backed oriels may sit proud of the massing. Check ends when a wall is present.
  if (!ranges.some(([start, end]) => start <= 0 && end >= 0)) return false;
  let end = -half;
  for (const [left, right] of ranges.sort(([a], [b]) => a - b)) {
    if (left > end + windowTrim.reveal) break;
    end = Math.max(end, right);
    if (end >= half - windowTrim.reveal) return false;
  }
  return true;
}
