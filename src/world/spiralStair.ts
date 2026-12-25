// Round concrete spiral stair: wedge treads wound around a central drum, with a curved parapet that climbs with them.
import { gridPoint } from "../../shared/grid";
import type { SpiralStair } from "../../shared/buildingSpecs";
import { CONFIG } from "../core/config";
import { detailOf, type MeshData, type V } from "./buildingGeometry";
import { face } from "./buildingMasonry";
import { addBox, addCylinder } from "./buildingParts";

const S = CONFIG.spiralStair;
const RAD = Math.PI / 180;

/** Treads from the top down: grid angle (degrees, 0 is +u, 90 is +w) and top height relative to the building base. */
export function spiralSteps(top: number, foot: number, from: number, sweep: number): { theta: number; y: number }[] {
  const n = Math.max(1, Math.round((top - foot) / S.riser));
  return Array.from({ length: n }, (_, i) => ({ theta: from + (sweep * i) / n, y: top - ((top - foot) * i) / n }));
}

export function addSpiralStair(m: MeshData, grid: number, st: SpiralStair, baseY: number, groundAt: (x: number, z: number) => number, color: readonly number[], treadColor: readonly number[]): void {
  const at = (theta: number, r: number): [number, number] =>
    gridPoint(grid, st.u + r * Math.cos(theta * RAD), st.w + r * Math.sin(theta * RAD));
  const foot = st.foot ?? groundAt(...at(st.from + st.sweep, (st.inner + st.outer) / 2)) - baseY;
  const steps = spiralSteps(st.top, foot, st.from, st.sweep);
  if (st.smoothCheek && Math.abs(st.sweep) > 360) {
    addHelicalFlight(m, grid, st, baseY, foot, steps, at, color, treadColor);
  } else {
    addShortFlight(m, grid, st, baseY, foot, steps, at, color, treadColor);
  }
  if (st.drum === false) return;
  const [cx, cz] = gridPoint(grid, st.u, st.w);
  addCylinder(m, cx, baseY + foot - 0.3, cz, st.inner + 0.02, st.top - foot + S.drumCap + 0.3, 16, color);
  addCylinder(m, cx, baseY + st.top + S.drumCap, cz, st.inner + 0.3, 0.25, 16, treadColor);
}

type PointAt = (theta: number, r: number) => [number, number];

/** A multi-turn stair needs a clear exit under its upper turn. Join each tread to the next
 * along a radius, with a continuous sloping soffit and parapet following the flight. */
function addHelicalFlight(m: MeshData, grid: number, st: SpiralStair, baseY: number, foot: number,
  steps: ReturnType<typeof spiralSteps>, at: PointAt, color: readonly number[], treadColor: readonly number[]): void {
  const { inner, outer } = st, rim = outer + S.wall;
  const da = st.sweep / steps.length, rise = (st.top - foot) / steps.length;
  const shade = treadColor.map((v, i) => i === 3 ? v : v * S.jointShade);
  const p = (t: number, r: number, h: number): V => {
    const [x, z] = at(t, r);
    return [x, baseY + h, z];
  };
  const normal = (angle: number, sign: number): V => {
    const [x, z] = gridPoint(grid + angle, sign, 0);
    return [x, 0, z];
  };
  const start = st.from, bottom = st.top - S.tread * 2, high = st.top + S.parapet;
  const back = normal(start + 90, -Math.sign(da));
  face(m, [p(start, inner, bottom), p(start, outer, bottom), p(start, outer, st.top), p(start, inner, st.top)], back, color);
  face(m, [p(start, outer, bottom), p(start, rim, bottom), p(start, rim, high), p(start, outer, high)], back, color);
  for (const [i, { theta, y }] of steps.entries()) {
    const end = theta + da, next = y - rise;
    const forward = normal(end + 90, Math.sign(da));
    face(m, [p(end, inner, y), p(end, outer, y), p(end, outer, next), p(end, inner, next)], forward, color);
    // Split the arcs at mid-tread so the rims follow the drum and meet the steps without overhang.
    for (const half of [0, 0.5]) {
      const a = theta + da * half, b = a + da / 2;
      const lowA = y - rise * half - S.tread * 2, lowB = lowA - rise / 2;
      const capA = y - rise * half + S.parapet, capB = capA - rise / 2;
      const inward = normal((a + b) / 2, -1);
      // Darken the leading edge. The riser itself is hidden from a descending player's viewpoint.
      const edge = half === 0 ? b : b - da * S.jointFraction;
      face(m, [p(a, inner, y), p(edge, inner, y), p(edge, outer, y), p(a, outer, y)], [0, 1, 0], treadColor);
      if (edge !== b) face(m, [p(edge, inner, y), p(b, inner, y), p(b, outer, y), p(edge, outer, y)], [0, 1, 0], shade);
      face(m, [p(a, inner, lowA), p(b, inner, lowB), p(b, rim, lowB), p(a, rim, lowA)], [0, -1, 0], color);
      face(m, [p(a, inner, lowA), p(b, inner, lowB), p(b, inner, y), p(a, inner, y)], inward, color);
      face(m, [p(a, outer, y), p(b, outer, y), p(b, outer, capB), p(a, outer, capA)], inward, color);
      face(m, [p(a, rim, lowA), p(b, rim, lowB), p(b, rim, capB), p(a, rim, capA)], normal((a + b) / 2, 1), color);
      face(m, [p(a, outer, capA), p(b, outer, capB), p(b, rim, capB), p(a, rim, capA)], [0, 1, 0], color);
    }
    if (i === steps.length - 1) {
      const low = foot - S.tread * 2, cap = foot + S.parapet;
      face(m, [p(end, outer, low), p(end, rim, low), p(end, rim, cap), p(end, outer, cap)], forward, color);
      face(m, [p(end, inner, low), p(end, outer, low), p(end, outer, foot), p(end, inner, foot)], forward, color);
    }
    if (i % S.lampEvery === 1) {
      const angle = theta + da / 4, yaw = (grid + angle) * RAD, lamp = detailOf(m);
      const [x, z] = at(angle, outer - 0.02), [lx, lz] = at(angle, outer - 0.045);
      addBox(lamp, x, baseY + y + 0.28, z, 0.16, 0.29, 0.04, yaw, CONFIG.massing.tones.iron);
      for (let j = 0; j < 5; j++) addBox(lamp, lx, baseY + y + 0.32 + j * 0.045, lz, 0.12, 0.016, 0.012, yaw, CONFIG.massing.tones.slate);
    }
  }
}

function addShortFlight(m: MeshData, grid: number, st: SpiralStair, baseY: number, foot: number,
  steps: ReturnType<typeof spiralSteps>, at: PointAt, color: readonly number[], treadColor: readonly number[]): void {
  const depth = st.outer - st.inner, mid = (st.inner + st.outer) / 2;
  const arc = Math.abs(st.sweep / steps.length) * RAD * st.outer * S.overlap; // wide enough to close at the outer edge
  for (const [i, { theta, y }] of steps.entries()) {
    const [x, z] = at(theta, mid), yaw = (grid + theta) * RAD;
    const y0 = Math.max(foot, y - S.tread * 2); // thin flight so the turn below keeps its headroom
    addBox(m, x, baseY + y0, z, arc, y - y0, depth, yaw, color);
    addBox(m, x, baseY + y, z, arc * 0.6, 0.03, depth, yaw, treadColor); // light tread face so the steps read in flat shading
    if (i < S.openTop || st.smoothCheek) continue; // no parapet at the top treads, they open onto the landing
    const [wx, wz] = at(theta, st.outer + S.wall / 2), wallLow = Math.max(foot - 0.3, y - S.tread * 2 - 0.3);
    addBox(m, wx, baseY + wallLow, wz, arc * (st.outer + S.wall) / st.outer, y + S.parapet - wallLow, S.wall, yaw, color);
  }
  if (st.smoothCheek) { // one continuous wall on the outer edge whose top slopes with the flight, from the top tread down to the foot
    const k = Math.max(2, steps.length * 2);
    const yAt = (f: number): number => st.top + S.parapet - (st.top - foot) * f;
    for (let i = 0; i < k; i++) {
      const f0 = i / k, f1 = (i + 1) / k, t0 = st.from + st.sweep * f0, t1 = st.from + st.sweep * f1;
      const p = (t: number, r: number, y: number): V => { const [x, z] = at(t, r); return [x, baseY + y, z]; };
      const lo = foot - 0.3, tm = (t0 + t1) / 2, [ox, oz] = gridPoint(grid + tm, 1, 0), out: V = [ox, 0, oz], inn: V = [-ox, 0, -oz];
      for (const a of st.innerCheek ? [st.outer, st.inner - S.wall] : [st.outer]) {
      for (const [r, n] of [[a + S.wall, out], [a, inn]] as const) {
        const q = [p(t0, r, lo), p(t1, r, lo), p(t1, r, yAt(f1)), p(t0, r, yAt(f0))];
        face(m, n === out ? q : [q[1]!, q[0]!, q[3]!, q[2]!], n, color);
      }
      face(m, [p(t0, a, yAt(f0)), p(t1, a, yAt(f1)), p(t1, a + S.wall, yAt(f1)), p(t0, a + S.wall, yAt(f0))], [0, 1, 0], color);
      }
    }
  }
}
