// Pure: throwing a frisbee round a circle of people. Where they stand, how to throw so it arrives, who can get to a throw and where. The flight itself is discPhysics.
import { CONFIG } from "../core/config";
import type { V3 } from "../modes/snow";
import { stepDisc, throwDisc, type Disc, type DiscWorld } from "./discPhysics";

const C = CONFIG.frisbeeCatch, K = CONFIG.discGolf;
export interface Spot { x: number; z: number }
export interface Passing extends V3 { t: number }

const round = (mid: Spot, a: number): Spot => ({ x: mid.x + Math.sin(a) * C.radius, z: mid.z + Math.cos(a) * C.radius });
/** The player's place in the circle round mid, where the ring is. */
export const ringOf = (mid: Spot): Spot => round(mid, C.ringYaw);
/** Where n friends stand: evenly round the circle, with the ring as the player's own place in it. */
export const places = (mid: Spot, n: number): Spot[] => Array.from({ length: n }, (_, i) => round(mid, C.ringYaw + (i + 1) / (n + 1) * Math.PI * 2));

/** The throw from one point that comes down through another: its direction and power, for a disc thrown level. */
export function tossTo(from: V3, to: V3): { dir: V3; power: number } {
  const far = Math.hypot(to.x - from.x, to.z - from.z), way = Math.atan2(to.x - from.x, to.z - from.z), up = C.toss.loft;
  let lo = 0, hi: number = C.toss.most, yaw = way, power = 0, dir: V3 = { x: 0, y: 0, z: 1 };
  for (let n = 0; n < C.toss.tries; n++) {
    power = (lo + hi) / 2;
    dir = { x: Math.sin(yaw) * Math.cos(up), y: Math.sin(up), z: Math.cos(yaw) * Math.cos(up) };
    const d = throwDisc(from, dir, power, 0);
    let along = 0, side = 0;
    for (let t = 0; t < C.toss.sec && (d.v.y > 0 || d.p.y > to.y) && along < far * 1.5; t += 1 / K.preview.hz) {
      stepDisc(d, { floor: () => -1e6 }, 1 / K.preview.hz);
      const x = d.p.x - from.x, z = d.p.z - from.z;
      along = x * Math.sin(way) + z * Math.cos(way);
      side = x * Math.cos(way) - z * Math.sin(way);
    }
    if (along > far) hi = power; else lo = power;
    yaw -= side / Math.max(far, along); // it fades off to one side as it slows
  }
  return { dir, power };
}

/** Where a disc will be from now until it touches anything. */
export function courseOf(disc: Disc, world: DiscWorld): Passing[] {
  const d: Disc = { ...disc, p: { ...disc.p }, v: { ...disc.v }, n: { ...disc.n } }, h = 1 / K.preview.hz, out: Passing[] = [{ ...d.p, t: 0 }];
  for (let t = h; t < K.liveSec && d.state === "air" && !d.touched; t += h) { stepDisc(d, world, h); out.push({ ...d.p, t }); }
  return out;
}

export interface Meeting { at: Passing; cost: number; dive: boolean }
/** Where someone does best to meet a disc: the point they get to in time that takes the least running, at a good height. Failing that one they can dive to, or would only just miss. Null when it is hopeless. */
export function meeting(course: readonly Passing[], who: Spot, floorAt: (x: number, z: number) => number): Meeting | null {
  let best: Meeting | null = null;
  const D = C.dive;
  for (const p of course) {
    const run = Math.hypot(p.x - who.x, p.z - who.z), up = p.y - floorAt(p.x, p.z);
    const short = (extra: number): number => Math.max(0, run - extra) - Math.max(0, p.t - C.reactSec) * C.run; // meters they are still off when it comes by
    const dive = up < C.reach.low || up > C.reach.jump || short(C.reach.m * 0.5) > 0, miss = Math.max(0, short(D.m));
    if (dive && (up < D.low || up > D.high || miss > D.hopeM)) continue;
    const cost = run + (dive ? D.fuss + miss * 100 : Math.abs(up - C.reach.best) * C.reach.fuss); // any catch before any miss
    if (!best || cost < best.cost) best = { at: p, cost, dive };
  }
  return best;
}

/** The last place a disc is still up at the chest: where to wait for it. */
export function comesDown(course: readonly Passing[], floorAt: (x: number, z: number) => number): Passing {
  for (let i = course.length - 1; i > 0; i--) { const p = course[i]!; if (p.y - floorAt(p.x, p.z) > C.reach.best) return p; }
  return course[course.length - 1]!;
}

/** How soon a disc going on as it is comes within r of someone, or else nearest to them, how far off that is, and where. */
export function passing(p: V3, v: V3, who: Spot, r: number): { sec: number; off: number; at: V3 } {
  const x = who.x - p.x, z = who.z - p.z, pace = Math.max(1e-3, Math.hypot(v.x, v.z)), along = (x * v.x + z * v.z) / pace, by2 = Math.max(0, x * x + z * z - along * along);
  const sec = Math.max(0, (along - Math.sqrt(Math.max(0, r * r - by2))) / pace), at = { x: p.x + v.x * sec, y: p.y + v.y * sec, z: p.z + v.z * sec };
  return { sec, off: Math.hypot(at.x - who.x, at.z - who.z), at };
}

/** Who gets the next throw: anyone but the thrower. me: the player's number, null when only watching. They get it straight away on joining, and never wait for more than a few throws. */
export function nextOne(from: number, n: number, me: number | null, since: number, rnd: () => number): number {
  const others = Array.from({ length: n }, (_, i) => i).filter((i) => i !== from);
  if (me !== null && from !== me && (since >= C.waitThrows || rnd() < C.toMe)) return me;
  return others[Math.min(others.length - 1, Math.floor(rnd() * others.length))]!;
}
