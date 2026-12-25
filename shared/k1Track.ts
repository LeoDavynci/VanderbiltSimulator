// K1 Speed Nashville's adult track and the hall round it, in meters. Pure data and math, used by the game and the relay.
// The centerline is the official track map (k1speed.com/nashville-location/track.html) with its perspective solved out: the camera was
// fitted until the track was the same width all the way round. The scale comes from real laps there of about 26.5 s.
// Local axes: +x east, +z north, the origin in the middle of the hall. The lap runs counterclockwise from the start line at s = 0.

/** Where the hall stands in the world: high above EBI Circle, like every other interior, so the campus under it stays loaded. */
export const K1_HALL = { x: -130, y: 900, z: 8, halfX: 43, halfZ: 37, height: 6.2 } as const;
/** The spots people use, local. The lobby is the empty corner by the start straight. yaw: degrees, 0 north, clockwise. */
export const K1_LOBBY = {
  x: [15, 42], z: [-36, -14.5], // the floor behind the rail
  door: { x: 36, z: -36.6 }, // in the south wall: the ride home waits outside
  spawn: { x: 36, z: -33.5, yaw: -45 },
  desk: { x: 37, z: -26, reach: 2.6 }, // where you stand to check in; the counter is just east of it
} as const;
export const K1_TRACK_WIDTH = 6; // between the faces of the barriers
export const K1_LAPS = 12;
export const K1_GRID_SLOTS = 12; // painted on the real track

type P2 = readonly [number, number];
/** The middle of the track every 3 m, from the start line. */
const CENTER: readonly P2[] = [
  [-9.76, -28.77], [-7.29, -27.13], [-4.88, -25.41], [-2.46, -23.69], [-0.04, -21.98], [2.29, -20.15], [4.24, -17.93], [5.35, -15.20], [5.33, -12.25], [4.19, -9.53],
  [2.26, -7.29], [-0.03, -5.41], [-2.34, -3.56], [-4.30, -1.34], [-5.30, 1.42], [-4.93, 4.34], [-3.46, 6.90], [-1.42, 9.04], [0.85, 10.95], [3.27, 12.66],
  [5.93, 13.95], [8.84, 14.46], [11.72, 13.85], [13.98, 11.98], [15.18, 9.30], [15.36, 6.35], [14.83, 3.44], [14.08, 0.57], [13.76, -2.37], [14.67, -5.14],
  [17.12, -6.71], [20.06, -6.68], [22.81, -5.60], [25.30, -4.00], [27.71, -2.26], [30.06, -0.47], [32.16, 1.62], [33.58, 4.21], [34.10, 7.11], [34.01, 10.08],
  [33.90, 13.04], [34.35, 15.96], [35.35, 18.75], [36.33, 21.54], [36.60, 24.48], [35.55, 27.21], [33.09, 28.78], [30.15, 29.10], [27.19, 28.96], [24.23, 28.91],
  [21.28, 29.22], [18.39, 29.84], [15.48, 30.40], [12.52, 30.48], [9.61, 29.92], [6.89, 28.75], [4.41, 27.14], [2.07, 25.31], [-0.23, 23.44], [-2.55, 21.59],
  [-4.86, 19.74], [-7.16, 17.86], [-9.42, 15.95], [-11.67, 14.02], [-13.93, 12.10], [-16.14, 10.13], [-18.12, 7.92], [-19.55, 5.33], [-20.19, 2.45], [-19.96, -0.49],
  [-18.84, -3.23], [-16.90, -5.46], [-14.46, -7.13], [-11.94, -8.69], [-9.88, -10.79], [-9.09, -13.60], [-10.04, -16.36], [-12.38, -18.13], [-15.29, -18.50], [-18.08, -17.57],
  [-20.41, -15.74], [-22.39, -13.54], [-24.25, -11.23], [-26.18, -8.98], [-28.40, -7.03], [-31.12, -5.90], [-34.03, -6.19], [-36.13, -8.19], [-36.50, -11.09], [-35.41, -13.82],
  [-33.56, -16.13], [-31.50, -18.26], [-29.41, -20.37], [-27.33, -22.48], [-25.24, -24.58], [-23.13, -26.66], [-20.87, -28.58], [-18.26, -29.97], [-15.35, -30.48], [-12.44, -30.02],];

/** A closed curve through the points (Catmull-Rom), cut into short straight pieces. */
const FINE = 10;
const fine: P2[] = CENTER.flatMap((b, i) => {
  const n = CENTER.length, a = CENTER[(i + n - 1) % n]!, c = CENTER[(i + 1) % n]!, d = CENTER[(i + 2) % n]!;
  return Array.from({ length: FINE }, (_, k): P2 => {
    const t = k / FINE, f = (p: number, q: number, r: number, s: number): number => q + 0.5 * t * (r - p + t * (2 * p - 5 * q + 4 * r - s + t * (3 * (q - r) + s - p)));
    return [f(a[0], b[0], c[0], d[0]), f(a[1], b[1], c[1], d[1])];
  });
});
const along: number[] = [0]; // distance to the start of each piece, and the whole lap at the end
for (let i = 0; i < fine.length; i++) { const a = fine[i]!, b = fine[(i + 1) % fine.length]!; along.push(along[i]! + Math.hypot(b[0] - a[0], b[1] - a[1])); }
export const K1_LAP_M = along[fine.length]!;

const wrap = (s: number): number => ((s % K1_LAP_M) + K1_LAP_M) % K1_LAP_M;
export interface TrackPoint { x: number; z: number; yaw: number } // yaw: radians, the way the lap runs

/** The point `s` meters past the start line (any lap, negative is before it) and `side` meters right of the middle. Local. */
export function k1At(s: number, side = 0): TrackPoint {
  const d = wrap(s);
  let i = Math.min(fine.length - 1, Math.floor((d / K1_LAP_M) * fine.length));
  while (i > 0 && along[i]! > d) i--;
  while (i < fine.length - 1 && along[i + 1]! <= d) i++;
  const a = fine[i]!, b = fine[(i + 1) % fine.length]!, z0 = fine[(i + fine.length - 1) % fine.length]!, z1 = fine[(i + 2) % fine.length]!;
  const k = (d - along[i]!) / (along[i + 1]! - along[i]!);
  // The direction is blended between the ends of the piece, so lines beside the middle have no steps in them.
  const tx = (b[0] - z0[0]) * (1 - k) + (z1[0] - a[0]) * k, tz = (b[1] - z0[1]) * (1 - k) + (z1[1] - a[1]) * k, l = Math.hypot(tx, tz);
  return { x: a[0] + (b[0] - a[0]) * k + (tz / l) * side, z: a[1] + (b[1] - a[1]) * k - (tx / l) * side, yaw: Math.atan2(tx, tz) };
}

/** Where a local point is on the track: meters past the start line, and meters right of the middle. Neighboring parts of the track lie close
 * together, so with `near` (the last answer) only the stretch within `reach` of it is searched. */
export function k1Project(x: number, z: number, near?: number, reach = 15): { s: number; side: number } {
  let best = Infinity, s = 0, side = 0;
  for (let i = 0; i < fine.length; i++) {
    if (near !== undefined) { const gap = Math.abs(along[i]! - wrap(near)); if (Math.min(gap, K1_LAP_M - gap) > reach) continue; }
    const a = fine[i]!, b = fine[(i + 1) % fine.length]!, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (l * l))), ex = x - a[0] - dx * t, ez = z - a[1] - dz * t, d = Math.hypot(ex, ez);
    if (d < best) { best = d; s = along[i]! + l * t; side = (ex * dz - ez * dx) / l; }
  }
  return { s: wrap(s), side };
}

/** The painted grid box of a slot (0 is pole): the middle of a kart parked in it. Two staggered rows, as on the real floor. Local. */
export const k1Grid = (slot: number): TrackPoint => k1At(-(2.2 + slot * 1.7), slot % 2 ? -1.4 : 1.4);

export const k1World = (p: { x: number; z: number }): { x: number; z: number } => ({ x: p.x + K1_HALL.x, z: p.z + K1_HALL.z });
export const k1Local = (p: { x: number; z: number }): { x: number; z: number } => ({ x: p.x - K1_HALL.x, z: p.z - K1_HALL.z });
