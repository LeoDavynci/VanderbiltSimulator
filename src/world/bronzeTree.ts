// Pure: a gnarled bare tree in dark bronze. Twisted strands make the trunk, and each strand runs on into a limb that forks and curls.
import type { BronzeTree } from "../../shared/bronzeTree";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import type { HeightAt } from "./buildingBase";
import { detailOf, tri, vert, type MeshData, type V } from "./buildingGeometry";
import { seeded } from "./buildingParts";

const K = CONFIG.massing.bronzeTree;
export interface Limb { points: V[]; radii: number[]; trunk: boolean }

/** Every limb of a tree standing at the origin. The same seed always grows the same tree. */
export function bronzeLimbs(t: { height: number; spread: number; seed: number }): Limb[] {
  const random = seeded(`bronze${t.seed}`), out: Limb[] = [], reach = t.spread / 2, fork = t.height * K.fork, crown = t.height - fork;
  const branch = (from: V, turn: number, rise: number, length: number, radius: number, level: number): void => {
    const points: V[] = [from], radii = [radius], steps = K.steps[level]!, wave = random() * Math.PI * 2, sway = K.sway * (0.7 + random() * 0.6);
    let a = turn;
    for (let i = 1; i <= steps; i++) {
      a += (random() - 0.5) * K.wander;
      const k = i / steps, up = rise + sway * Math.sin(wave + k * K.waves * Math.PI * 2), heading = a + sway * Math.cos(wave + k * K.waves * Math.PI * 2); // winds from side to side
      const [x, y, z] = points[i - 1]!, s = length / steps, flat = Math.cos(up) * s;
      points.push([x + Math.sin(heading) * flat, Math.max(fork * 0.8, y + Math.sin(up) * s), z + Math.cos(heading) * flat]);
      radii.push(radius * (1 - k * (level === K.steps.length - 1 ? 0.7 : 0.62)));
    }
    out.push({ points, radii, trunk: false });
    if (level + 1 === K.steps.length) return;
    for (let i = 0; i < K.forks[level]!; i++) { // side shoots along the outer part, the last one at the tip
      const at = i === K.forks[level]! - 1 ? steps : Math.min(steps, Math.ceil((0.3 + 0.7 * random()) * steps));
      branch(points[at]!, a + (random() - 0.5) * K.splay, 0.3 + random() * 1.1, length * (K.shoot[0] + random() * (K.shoot[1] - K.shoot[0])), Math.max(K.twig, radii[at]! * 0.72), level + 1);
    }
  };
  for (let s = 0; s < K.strands; s++) {
    const start = (s / K.strands) * Math.PI * 2, points: V[] = [], radii: number[] = [], lean = 1 + (random() - 0.5) * 0.3, top = fork * (0.86 + random() * 0.28);
    for (let i = 0; i <= K.trunkSteps; i++) {
      const k = i / K.trunkSteps, a = start + k * K.twist + (random() - 0.5) * 0.25;
      const flare = Math.max(0, 1 - k * 4), r = K.waist * lean * (1 - 0.25 * Math.sin(k * Math.PI)) + flare * K.foot;
      points.push([Math.sin(a) * r, k * top - (i ? 0 : K.sink), Math.cos(a) * r]);
      radii.push(K.strand * (1 - 0.35 * k) * (0.9 + random() * 0.25) + flare * 0.05);
    }
    out.push({ points, radii, trunk: true });
    if (s % 2) continue; // every other strand ends in the crotch
    branch(points.at(-1)!, start + K.twist + (random() - 0.5) * 0.8, K.rise[0] + random() * (K.rise[1] - K.rise[0]), crown * (K.limb[0] + random() * (K.limb[1] - K.limb[0])), radii.at(-1)! * 0.85, 0);
  }
  // Scale the grown crown to the sculpture's height and spread, easing in from the trunk so nothing comes apart.
  const all = out.filter((l) => !l.trunk).flatMap((l) => l.points), base = fork * 0.8;
  const tall = (t.height - base) / (Math.max(...all.map((p) => p[1])) - base), wide = reach / Math.max(...all.map((p) => Math.hypot(p[0], p[2])));
  for (const limb of out) limb.points = limb.points.map(([x, y, z]): V => {
    if (y <= base) return [x, y, z];
    const ease = Math.min(1, (y - base) / (t.height * 0.15)), k = 1 + (wide - 1) * ease, r = Math.hypot(x, z) * k, keep = r > reach ? reach / r : 1;
    return [x * k * keep, base + (y - base) * tall, z * k * keep];
  });
  return out;
}

const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Round tapering tube with smooth normals, closed at the tip by its own thinness. */
function addLimb(m: MeshData, limb: Limb, origin: V, sides: number, color: readonly number[]): void {
  const { points, radii } = limb, last = points.length - 1, rings: number[][] = [], normals: V[][] = [];
  let side: V = [1, 0, 0];
  points.forEach((p, i) => {
    const dir = unit(sub(points[Math.min(last, i + 1)]!, points[Math.max(0, i - 1)]!));
    const d = side[0] * dir[0] + side[1] * dir[1] + side[2] * dir[2]; // carry the frame along so the tube never twists shut
    side = unit([side[0] - dir[0] * d, side[1] - dir[1] * d, side[2] - dir[2] * d]);
    const up = cross(dir, side), r = radii[i]!;
    normals.push(Array.from({ length: sides }, (_, k): V => {
      const a = (k / sides) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      return [side[0] * c + up[0] * s, side[1] * c + up[1] * s, side[2] * c + up[2] * s];
    }));
    rings.push(normals[i]!.map((n) => vert(m, [origin[0] + p[0] + n[0] * r, origin[1] + p[1] + n[1] * r, origin[2] + p[2] + n[2] * r], n, [0, 0], color)));
  });
  for (let i = 1; i <= last; i++) for (let k = 0; k < sides; k++) {
    const l = (k + 1) % sides, a = rings[i - 1]!, b = rings[i]!, n0 = normals[i]![k]!, n1 = normals[i]![l]!;
    const n: V = [n0[0] + n1[0], n0[1] + n1[1], n0[2] + n1[2]];
    tri(m, a[k]!, a[l]!, b[l]!, n);
    tri(m, a[k]!, b[l]!, b[k]!, n);
  }
}

/** The trunk is solid, the crown is only drawn. fine lets the shadow hull take both. */
export function addBronzeTree(m: MeshData, grid: number, t: BronzeTree, groundAt: HeightAt, fine: MeshData = detailOf(m)): void {
  const [x, z] = gridPoint(grid, t.u, t.w), origin: V = [x, groundAt(x, z), z];
  for (const limb of bronzeLimbs(t)) addLimb(limb.trunk ? m : fine, limb, origin, limb.trunk ? K.sides[0] : K.sides[1], limb.trunk ? K.trunkColor : K.color);
}
