// The running track beside the Recreation Center, a pill shape in the center's grid (u north, w east): two straights along u joined
// by half circles. Pure. Shared by the painted lines (fitRecFields.ts), the dashes (src/systems/trackDash.ts), the relay and the maps.
// Measured on the Tennessee and Esri orthophotos: eight 42 inch lanes, lane 1 at 34.05 m, bends 91.8 m apart. That is a 400 m lap
// when it is measured the standard way (World Athletics: 30 cm out from the inside edge in lane 1, 20 cm in the others).
import { gridPoint, toGrid } from "./grid";

export const LAP_M = 400;
const INSIDE_R = 34.05, NORTH = -875.2;
/** The radius of the bends on the measurement line of lane 1, which the lap is measured on. */
export const RUN_R = INSIDE_R + 0.3;
const BEND = Math.PI * RUN_R, STRAIGHT = LAP_M / 2 - BEND;
/** n and s: the ends of the straights. The finish is at n on the east straight. chuteS, chuteN: how far the lanes run on past the bends. */
export const TRACK = { grid: 6.1, w: -547.05, s: NORTH - STRAIGHT, n: NORTH, r: INSIDE_R, lanes: 8, lane: 1.067, chuteS: -999.5, chuteN: -852.5 } as const;
export const TRACK_WIDTH = TRACK.lanes * TRACK.lane;

const wrapLap = (s: number): number => ((s % LAP_M) + LAP_M) % LAP_M;

/**
 * The grid point s meters round the lap, off meters out from the inside edge. s is 0 at the finish line, the north end of the east
 * straight, and grows counterclockwise from above: north bend, west straight southbound, south bend, east straight northbound.
 */
export function trackPoint(s: number, off: number): [number, number] {
  const m = wrapLap(s), r = TRACK.r + off;
  if (m < BEND) { const a = m / RUN_R; return [TRACK.n + r * Math.sin(a), TRACK.w + r * Math.cos(a)]; }
  if (m < BEND + STRAIGHT) return [TRACK.n - (m - BEND), TRACK.w - r];
  if (m < 2 * BEND + STRAIGHT) { const a = (m - BEND - STRAIGHT) / RUN_R; return [TRACK.s - r * Math.sin(a), TRACK.w - r * Math.cos(a)]; }
  return [TRACK.s + (m - 2 * BEND - STRAIGHT), TRACK.w + r];
}

/** Where a grid point is: s round the lap (0 to 400) and off out from the inside edge (negative on the infield). */
export function trackAt(u: number, w: number): { s: number; off: number } {
  const dw = w - TRACK.w;
  if (u > TRACK.n) { const a = Math.atan2(u - TRACK.n, dw); return { s: wrapLap(a * RUN_R), off: Math.hypot(u - TRACK.n, dw) - TRACK.r }; }
  if (u < TRACK.s) { const a = Math.atan2(TRACK.s - u, -dw); return { s: BEND + STRAIGHT + a * RUN_R, off: Math.hypot(TRACK.s - u, dw) - TRACK.r }; }
  return dw >= 0 ? { s: wrapLap(2 * BEND + STRAIGHT + (u - TRACK.s)), off: dw - TRACK.r } : { s: BEND + (TRACK.n - u), off: -dw - TRACK.r };
}

/** The lane (1 to 8) at off meters out from the inside edge. */
export const laneOf = (off: number): number => Math.min(TRACK.lanes, Math.max(1, Math.floor(off / TRACK.lane) + 1));
export const laneMid = (lane: number): number => (lane - 0.5) * TRACK.lane;
/** How far out from the inside edge of the track a lane is measured. */
export const laneLine = (lane: number): number => (lane === 1 ? 0.3 : (lane - 1) * TRACK.lane + 0.2);
const bendOf = (lane: number): number => Math.PI * (TRACK.r + laneLine(lane));
export const laneLap = (lane: number): number => 2 * (bendOf(lane) + STRAIGHT);
/** Meters from the finish line to the place s round the lap, along a lane's own measurement line. */
export function laneRun(lane: number, s: number): number {
  const half = Math.floor(s / (LAP_M / 2)), m = s - (half * LAP_M) / 2, bend = bendOf(lane);
  return (half * laneLap(lane)) / 2 + (m < BEND ? (m / BEND) * bend : bend + m - BEND);
}
/** The other way: the place round the lap that is d meters past the finish along a lane. */
export function laneS(lane: number, d: number): number {
  const lap = laneLap(lane), half = Math.floor(d / (lap / 2)), m = d - (half * lap) / 2, bend = bendOf(lane);
  return (half * LAP_M) / 2 + (m < bend ? (m / bend) * BEND : BEND + m - bend);
}
/** The end of the first bend, where the 800 m may leave its lanes, and the extra meters of cutting across from a lane to lane 1. */
export const BREAK_S = BEND;
export const breakGain = (lane: number): number => Math.hypot(STRAIGHT, laneLine(lane) - laneLine(1)) - STRAIGHT;
/** A curved start line for races not run in lanes, before meters short of the bend: everyone on it is as far from the inside of
 *  lane `inner` round the bend. As places round the lap [s, off], for the bend after the finish (add half a lap for the other). */
export function curvedStart(before: number, inner = 1, n = 12): [number, number][] {
  const R = TRACK.r + laneLine(inner), from = (inner - 1) * TRACK.lane;
  const a0 = (bendOf(inner) - BEND) / R; // outside lanes run one bend on their own, so they start that much further on
  return Array.from({ length: n + 1 }, (_, i) => {
    const off = from + ((TRACK_WIDTH - from) * i) / n, y = Math.max(R, TRACK.r + off);
    if (!before) return [(a0 + Math.sqrt(y * y - R * R) / R - Math.acos(R / y)) * RUN_R, off];
    let x = before; // meters short of the bend. The way there: straight to touch the inside line, then along it
    for (let k = 0; k < 40; k++) { const d = Math.hypot(x, y); x += before - (Math.sqrt(d * d - R * R) - R * (Math.acos(R / d) - Math.atan2(x, y))); }
    return [-x, off];
  });
}

export const trackWorld = (s: number, off: number): { x: number; z: number } => { const [x, z] = gridPoint(TRACK.grid, ...trackPoint(s, off)); return { x, z }; };
export const trackFromWorld = (x: number, z: number): { s: number; off: number } => trackAt(...toGrid(TRACK.grid, x, z));
/** On the running surface, with a little room for a foot on either edge. */
export const onTrack = (off: number): boolean => off >= -0.3 && off <= TRACK_WIDTH + 0.5;
/** Meters run from a to b the right way round, negative going back. */
export const lapStep = (a: number, b: number): number => wrapLap(b - a + LAP_M / 2) - LAP_M / 2;
/** The pill at off meters out from the inside edge, as world points. */
export const trackOutline = (off: number): [number, number][] =>
  Array.from({ length: 160 }, (_, i) => { const p = trackWorld((i / 160) * LAP_M, off); return [p.x, p.z]; });
