// Round concrete spiral stair: wedge treads wound around a central drum, with a curved parapet that climbs with them.
import { gridPoint } from "../../shared/grid";
import type { SpiralStair } from "../../shared/buildingSpecs";
import { CONFIG } from "../core/config";
import type { MeshData, V } from "./buildingGeometry";
import { addStevensonBronze } from "./buildingSculpture";
import { addBeam } from "./interiorParts";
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
  const foot = groundAt(...at(st.from + st.sweep, (st.inner + st.outer) / 2)) - baseY;
  const steps = spiralSteps(st.top, foot, st.from, st.sweep);
  const depth = st.outer - st.inner, mid = (st.inner + st.outer) / 2;
  const arc = Math.abs(st.sweep / steps.length) * RAD * st.outer * S.overlap; // wide enough to close at the outer edge
  for (const [i, { theta, y }] of steps.entries()) {
    const [x, z] = at(theta, mid), yaw = (grid + theta) * RAD;
    const y0 = Math.max(foot, y - S.tread * 2); // thin flight so the turn below keeps its headroom
    if (st.ascension) {
      // Wedge treads meet on radii. The thin outer wall follows only this
      // turn, leaving the flight below open underneath the bridge.
      const end = theta + st.sweep / steps.length;
      const next = steps[i + 1]?.y ?? foot;
      const point = (t: number, r: number, h: number): V => {
        const [px, pz] = at(t, r);
        return [px, baseY + h, pz];
      };
      const inner = st.inner, outer = st.outer;
      const [nx, nz] = gridPoint(grid + (theta + end) / 2, 1, 0);
      const out: V = [nx, 0, nz], inside: V = [-nx, 0, -nz];
      const top = (h: number) => [point(theta, inner, h), point(theta, outer, h), point(end, outer, h), point(end, inner, h)];
      if (i === 0) {
        // Fill the triangle between the rectangular deck and the radial
        // tread. Its third corner is buried inside the central drum.
        const landing = (h: number) => [point(theta, outer, h),
          point(270, -outer * Math.sin(theta * RAD), h), point(theta, 0, h)];
        face(m, landing(y), [0, 1, 0], color);
        face(m, landing(y - 2*S.tread), [0, -1, 0], color);
      }
      face(m, top(y), [0, 1, 0], i === 0 ? color : treadColor);
      // Share the soffit edge with the next wedge, including at the last riser.
      const low = y - 2 * S.tread, endLow = next - 2 * S.tread;
      face(m, [point(theta, inner, low), point(theta, outer, low),
        point(end, outer, endLow), point(end, inner, endLow)], [0, -1, 0], color);
      const [dx, dz] = gridPoint(grid + end - 90, 1, 0);
      face(m, [point(end, inner, y), point(end, outer, y), point(end, outer, next), point(end, inner, next)], [dx, 0, dz], color);
      face(m, [point(theta, outer, low), point(end, outer, endLow), point(end, outer, y), point(theta, outer, y)], out, color);
      const { radiusOffset, height, width, bracket, interval } = CONFIG.stevenson.rail;
      const rail = (t: number, r: number, h: number): [number, number, number] =>
        [st.u + Math.cos(t*RAD)*r, st.w + Math.sin(t*RAD)*r, baseY + h];
      addBeam(m, grid, rail(theta, inner + radiusOffset, y + height), rail(end, inner + radiusOffset, next + height), width, width, CONFIG.massing.tones.iron);
      if (i % interval === 0) addBeam(m, grid, rail(theta, inner, y + height), rail(theta, inner + radiusOffset, y + height), bracket, bracket, CONFIG.massing.tones.iron);
      const p = (r: number) => point(theta, r, y + S.parapet);
      const q = (r: number) => point(end, r, next + S.parapet);
      const edge = outer + S.wall;
      for (const r of [outer, edge])
        face(m, [point(theta, r, low), point(end, r, endLow), q(r), p(r)], r === outer ? inside : out, color);
      face(m, [point(theta, outer, low), point(end, outer, endLow),
        point(end, edge, endLow), point(theta, edge, low)], [0, -1, 0], color);
      face(m, [p(outer), q(outer), q(edge), p(edge)], [0, 1, 0], treadColor);
      if (i === 0 || i === steps.length - 1) {
        const first = i === 0, t = first ? theta : end, h = first ? y : next;
        const [a, b] = gridPoint(grid + t + (first ? 90 : -90), 1, 0);
        face(m, [point(t, outer, h - 2*S.tread), point(t, edge, h - 2*S.tread),
          point(t, edge, h + S.parapet), point(t, outer, h + S.parapet)], [a, 0, b], color);
      }
      continue;
    }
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
  if (st.drum === false) return;
  const [cx, cz] = gridPoint(grid, st.u, st.w);
  addCylinder(m, cx, baseY + foot - 0.3, cz, st.inner + 0.02, st.top - foot + S.drumCap + 0.3, 16, color);
  if (st.ascension) {
    const top = baseY + st.top + S.drumCap + 0.25;
    addCylinder(m, cx, top, cz, st.inner + 0.24, 0.055, 32, CONFIG.stevenson.rim);
    addStevensonBronze(m, [cx, top + 0.055, cz], grid - 90, "ascension");
  }
  addCylinder(m, cx, baseY + st.top + S.drumCap, cz, st.inner + 0.3, 0.25, 16, treadColor);
}
