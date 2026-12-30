import { CHUNK_SIZE } from "../../shared/world";

// Pure map helpers: world meters <-> map pixels, playable-area checks, view math, building snap, and the title-screen orbit. No DOM.
export interface Bounds { minX: number; maxX: number; minZ: number; maxZ: number }
export interface Named { name: string; x: number; z: number }

/** Bounding box in meters of a set of "cx,cz" chunk keys. Empty input gives a zero box. */
export function boundsOfChunks(keys: Iterable<string>, size = CHUNK_SIZE): Bounds {
  const b = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  for (const k of keys) {
    const [cx, cz] = k.split(",").map(Number) as [number, number];
    b.minX = Math.min(b.minX, cx * size); b.maxX = Math.max(b.maxX, (cx + 1) * size);
    b.minZ = Math.min(b.minZ, cz * size); b.maxZ = Math.max(b.maxZ, (cz + 1) * size);
  }
  return Number.isFinite(b.minX) ? b : { minX: 0, maxX: 0, minZ: 0, maxZ: 0 };
}

/** +x east is right, +z north is up, so the pixel row grows as z falls. */
export const worldToMap = (b: Bounds, pxPerM: number, x: number, z: number): [number, number] => [(x - b.minX) * pxPerM, (b.maxZ - z) * pxPerM];
export const mapToWorld = (b: Bounds, pxPerM: number, px: number, py: number): [number, number] => [b.minX + px / pxPerM, b.maxZ - py / pxPerM];

/** A spot is playable only on a chunk that has terrain, otherwise SafeGround would snap the player straight back. */
export function chunkAvailable(available: ReadonlySet<string>, x: number, z: number, size = CHUNK_SIZE): boolean {
  return available.has(`${Math.floor(x / size)},${Math.floor(z / size)}`);
}

/** Closest named point within maxM of (x, z), or null. */
export function nearestNamed(list: readonly Named[], x: number, z: number, maxM: number): Named | null {
  let best: Named | null = null, bd = maxM;
  for (const n of list) { const d = Math.hypot(n.x - x, n.z - z); if (d <= bd) { bd = d; best = n; } }
  return best;
}

/** Camera for the title screen: a slow circle of radius r around c at height h, always looking at the center with a gentle bob. */
export function orbitPose(t: number, c: { x: number; z: number }, r: number, h: number, periodSec: number): { pos: [number, number, number]; target: [number, number, number] } {
  const a = (t / periodSec) * Math.PI * 2;
  return { pos: [c.x + Math.cos(a) * r, h + Math.sin(a * 2) * h * 0.12, c.z + Math.sin(a) * r], target: [c.x, h * 0.25, c.z] };
}

/** Centroid of a polygon's vertices; good enough to pin a building on the map. */
export function centroid(poly: readonly (readonly [number, number])[]): { x: number; z: number } {
  let x = 0, z = 0;
  for (const p of poly) { x += p[0]; z += p[1]; }
  return { x: x / poly.length, z: z / poly.length };
}

export interface OtherPlayer { id: number; name: string; x: number; z: number; mobile?: boolean; tag?: boolean; bot?: boolean } // tag: in our tag game, drawn red. mobile: they play on a phone; unset for the Chancellor and Mr. C, as is bot (a fake player the relay runs)

/** A name with whether a real person plays them, for the plates and lists of a development build. */
export const markedName = (name: string, bot: boolean): string => `${bot ? "BOT" : "REAL"} · ${name}`;

/** Names of the real people and of the fake players. The Chancellor and Mr. C are neither. */
export function realAndBots(others: readonly OtherPlayer[]): { real: string[]; bots: string[] } {
  const named = (bot: boolean): string[] => others.filter((o) => o.bot === bot).map((o) => o.name);
  return { real: named(false), bots: named(true) };
}

/** Where a point shows on the minimap of radius radiusM turned by rot: offset in the unit rounded square with corner radius `corner` (x right, y down, 1 is the rim; corner 1 is a circle), pinned to the rim with `far` set when it is out of range. */
export function minimapOffset(dx: number, dz: number, rot: number, radiusM: number, corner = 1): { x: number; y: number; far: boolean } {
  const px = dx / radiusM, py = -dz / radiusM, c = Math.cos(rot), s = Math.sin(rot);
  const x = px * c - py * s, y = px * s + py * c;
  return inRRect(x, y, corner) ? { x, y, far: false } : { ...rrectEdge(x, y, corner), far: true };
}

/** A steady colour per player id, so a dot on the map is the same one every time. */
export const playerHue = (id: number): number => (id * 137.5) % 360;
export const playerColor = (id: number): string => `hsl(${playerHue(id)} 80% 55%)`;

// ---- Squircle (superellipse) shape of the HUD minimap: |x|^n + |y|^n = 1. n 2 is the old circle, larger n squares the corners. ----

/** Where a ray from the center along (dx, dy) leaves the unit squircle. */
export function squircleEdge(dx: number, dy: number, n: number): { x: number; y: number } {
  const d = (Math.abs(dx) ** n + Math.abs(dy) ** n) ** (1 / n);
  return d === 0 ? { x: 0, y: -1 } : { x: dx / d, y: dy / d };
}

// ---- Rounded square shape of the HUD minimap: the unit square with corners rounded to radius `corner` (1 is a circle, 0 a plain square). ----

/** True when (x, y) is inside the unit rounded square. */
export function inRRect(x: number, y: number, corner: number): boolean {
  const ax = Math.abs(x), ay = Math.abs(y), a = 1 - corner;
  if (ax > 1 || ay > 1) return false;
  return ax <= a || ay <= a || Math.hypot(ax - a, ay - a) <= corner;
}

/** Where a ray from the center along (dx, dy) leaves the unit rounded square. */
export function rrectEdge(dx: number, dy: number, corner: number): { x: number; y: number } {
  const m = Math.max(Math.abs(dx), Math.abs(dy));
  if (m === 0) return { x: 0, y: -1 };
  const a = 1 - corner;
  let t = 1 / m;
  if (Math.abs(dx) * t > a && Math.abs(dy) * t > a) { // the ray meets the square in a corner zone: it leaves through the corner arc instead
    const cx = Math.sign(dx) * a, cy = Math.sign(dy) * a, d2 = dx * dx + dy * dy, b = dx * cx + dy * cy;
    t = (b + Math.sqrt(Math.max(0, b * b - d2 * (cx * cx + cy * cy - corner * corner)))) / d2;
  }
  return { x: dx * t, y: dy * t };
}

/** One step of the minimap zoom: dir +1 zooms in, -1 out, clamped to [min, max]. Zoom 1 shows the base radius. */
export function stepZoom(zoom: number, dir: 1 | -1, step: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, dir > 0 ? zoom * step : zoom / step));
}

// ---- Full map view: the map pans under a fixed reticle at the screen center ----

/** What the full map shows: world point (cx, cz) at the center of a w by h css pixel view, `scale` css pixels per meter. */
export interface MapView { cx: number; cz: number; scale: number; w: number; h: number }

export const viewToWorld = (v: MapView, sx: number, sy: number): [number, number] => [v.cx + (sx - v.w / 2) / v.scale, v.cz - (sy - v.h / 2) / v.scale];
export const worldToView = (v: MapView, x: number, z: number): [number, number] => [v.w / 2 + (x - v.cx) * v.scale, v.h / 2 - (z - v.cz) * v.scale];

/** Scale that fits the whole bounds in a w by h view with a margin (fraction of the view the map may fill). */
export function fitScale(b: Bounds, w: number, h: number, fill: number): number {
  const mw = Math.max(1, b.maxX - b.minX), mh = Math.max(1, b.maxZ - b.minZ);
  return Math.min((w * fill) / mw, (h * fill) / mh);
}

/** Keeps the view center inside the bounds, so the map can never be dragged away from the playable area. */
export function clampCenter(b: Bounds, x: number, z: number): [number, number] {
  return [Math.min(b.maxX, Math.max(b.minX, x)), Math.min(b.maxZ, Math.max(b.minZ, z))];
}

/** New view after scaling by `factor` with the world point under screen (sx, sy) held in place. Scale is clamped to [min, max]. */
export function zoomAbout(v: MapView, factor: number, sx: number, sy: number, min: number, max: number): MapView {
  const scale = Math.min(max, Math.max(min, v.scale * factor)), [wx, wz] = viewToWorld(v, sx, sy);
  return { ...v, scale, cx: wx - (sx - v.w / 2) / scale, cz: wz + (sy - v.h / 2) / scale };
}

/** Frame independent exponential ease of `from` toward `to`: rate is the approach speed per second. */
export const easeToward = (from: number, to: number, rate: number, dt: number): number => to + (from - to) * Math.exp(-rate * dt);

// ---- Selecting a building under the reticle ----

export interface SnapPlace { id: string; name: string | null; x: number; z: number; landmark: boolean; footprint: readonly (readonly [number, number])[] }

/** Meters from (x, z) to a polygon, 0 inside it. */
export function footprintDistance(x: number, z: number, poly: readonly (readonly [number, number])[]): number {
  let inside = false, best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[j]!, [bx, bz] = poly[i]!;
    if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
    const dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz;
    const t = len2 === 0 ? 0 : Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / len2));
    best = Math.min(best, Math.hypot(x - (ax + t * dx), z - (az + t * dz)));
  }
  return inside ? 0 : best;
}

/** The building the reticle at (x, z) locks onto: the closest footprint within maxM (0 when inside one). Pinned landmarks reach landmarkMul times farther, and win a tie with a plain building, then named beats unnamed. Null in the open. */
export function snapPlace(places: readonly SnapPlace[], x: number, z: number, maxM: number, landmarkMul: number): { place: SnapPlace; dist: number } | null {
  let best: { place: SnapPlace; dist: number } | null = null;
  const rank = (p: SnapPlace): number => (p.landmark ? 2 : p.name ? 1 : 0);
  for (const place of places) {
    const dist = footprintDistance(x, z, place.footprint);
    if (dist > (place.landmark ? maxM * landmarkMul : maxM)) continue;
    if (!best || dist < best.dist - 1e-6 || (Math.abs(dist - best.dist) <= 1e-6 && rank(place) > rank(best.place))) best = { place, dist };
  }
  return best;
}

// ---- Playable area (the chunks that have terrain) ----

export interface Rect { x0: number; x1: number; z0: number; z1: number }

/** The available chunks as the fewest horizontal runs: one rect per run of neighbours in a row. Used to clip the map to the playable area. */
export function chunkRuns(keys: Iterable<string>, size = CHUNK_SIZE): Rect[] {
  const rows = new Map<number, number[]>();
  for (const k of keys) { const [cx, cz] = k.split(",").map(Number) as [number, number]; (rows.get(cz) ?? rows.set(cz, []).get(cz)!).push(cx); }
  const out: Rect[] = [];
  for (const [cz, xs] of rows) {
    xs.sort((a, b) => a - b);
    let start = xs[0]!, prev = start;
    for (let i = 1; i <= xs.length; i++) {
      const x = xs[i];
      if (x === prev + 1) { prev = x; continue; }
      out.push({ x0: start * size, x1: (prev + 1) * size, z0: cz * size, z1: (cz + 1) * size });
      if (x !== undefined) { start = x; prev = x; }
    }
  }
  return out;
}

/** Border segments of the available chunk set (an edge with no available neighbour), as [x0, z0, x1, z1] in meters: the coastline of the playable island. */
export function chunkEdges(keys: ReadonlySet<string>, size = CHUNK_SIZE): [number, number, number, number][] {
  const out: [number, number, number, number][] = [];
  for (const k of keys) {
    const [cx, cz] = k.split(",").map(Number) as [number, number], x0 = cx * size, x1 = x0 + size, z0 = cz * size, z1 = z0 + size;
    if (!keys.has(`${cx - 1},${cz}`)) out.push([x0, z0, x0, z1]);
    if (!keys.has(`${cx + 1},${cz}`)) out.push([x1, z0, x1, z1]);
    if (!keys.has(`${cx},${cz - 1}`)) out.push([x0, z0, x1, z0]);
    if (!keys.has(`${cx},${cz + 1}`)) out.push([x0, z1, x1, z1]);
  }
  return out;
}

// ---- Scale bar ----

/** The round length (1, 2 or 5 times a power of ten meters) whose bar is closest to targetPx wide at pxPerM. */
export function scaleBar(pxPerM: number, targetPx: number): { meters: number; px: number } {
  const raw = targetPx / pxPerM, pow = 10 ** Math.floor(Math.log10(raw));
  let meters = pow;
  for (const m of [1, 2, 5, 10]) if (Math.abs(m * pow - raw) < Math.abs(meters - raw)) meters = m * pow;
  return { meters, px: meters * pxPerM };
}

/** "500 m" below a kilometer, "1.5 km" above. */
export const formatMeters = (m: number): string => (m >= 1000 ? `${+(m / 1000).toFixed(m % 1000 === 0 ? 0 : 1)} km` : `${Math.round(m)} m`);

// ---- Which way the player faces ----

/** Heading (radians, 0 north, clockwise) of a camera that looks along (fx, fz) on the ground. The heading-up minimap turns with this, so it follows where you look. */
export const cameraYaw = (fx: number, fz: number): number => Math.atan2(fx, fz);

/** The heading the map arrow shows: the helicopter's heading when aboard one, else the ride's heading (bike, scooter, car), else the avatar's facing. Never the camera, which turns on its own. */
export const facingYaw = (s: { heli: number | null; ride: number | null; avatar: number }): number => s.heli ?? s.ride ?? s.avatar;

// ---- The uneven soft-edged outline of the land on the full map (a squircle with slow waves in its radius, so it never reads as a rectangle). ----

/** Shape of the outline: squircle exponent, overall size (fraction of the box half size), and waves as [lobes, amplitude, phase]. */
export const BLOB = { n: 3, size: 0.84, waves: [[3, 0.05, 1.3], [5, 0.035, 4.1], [8, 0.02, 0.6]] as readonly (readonly [number, number, number])[], bump: { at: 0.85, amp: 0.07, width: 0.4 } };

/** Where the outline lies in the direction `a` (radians, clockwise from north): offsets from the center as fractions of the box half width (x) and half height (y). */
export function blobRadius(a: number): { x: number; y: number } {
  const e = squircleEdge(Math.sin(a), Math.cos(a), BLOB.n);
  let k = BLOB.size;
  for (const [lobes, amp, phase] of BLOB.waves) k += BLOB.size * amp * Math.sin(lobes * a + phase);
  k += BLOB.size * BLOB.bump.amp * Math.exp(-((a - BLOB.bump.at) ** 2) / (2 * BLOB.bump.width ** 2)); // a swell toward the north east, where downtown is
  return { x: e.x * k, y: e.y * k };
}

/** How far inside the outline a point is: 1 at the center, 0 on the outline, negative outside. (nx, ny) is the point as a fraction of the box half size from its center (x east, y north). */
export function blobDepth(nx: number, ny: number): number {
  const d = Math.hypot(nx, ny);
  if (d === 0) return 1;
  const r = blobRadius(Math.atan2(nx, ny));
  return 1 - d / Math.hypot(r.x, r.y);
}
