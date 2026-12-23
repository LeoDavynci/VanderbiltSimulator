// The rules of disc golf on the lawn: what counts as a hit, where targets go and what a hit is worth. Pure.
import { CONFIG } from "../core/config";
import { signedDistToFootprint } from "../props/treeClearance";
import type { Hit } from "../sim/ballPhysics";
import { seeded } from "../net/race";
import type { V3 } from "./snow";

const K = CONFIG.discGolf, T = K.targets;

export const KINDS = ["basket", "donut", "bin", "chair", "catcher"] as const;
export type TargetKind = typeof KINDS[number];
/** What the panel calls each target, what a hit is called, and what a hit on the first throw is called. */
export const SAYS: Readonly<Record<TargetKind, { name: string; hit: string; ace: string }>> = {
  basket: { name: "Chain basket", hit: "Chains!", ace: "Hole in one!" },
  donut: { name: "Giant donut", hit: "Through the donut", ace: "Donut hole in one" },
  bin: { name: "Trash can", hit: "Squirrel disturbed", ace: "Straight in the trash" },
  chair: { name: "Runaway office chair", hit: "Meeting adjourned", ace: "Have a seat!" },
  catcher: { name: "Open teammate", hit: "Caught it!", ace: "First try, no drops" },
};
/** The panel: power 0 to 1 while winding up, else null; tilt -1 (curves left) to 1 (right). */
export interface DiscView { title: string; tone: "" | "good" | "bad"; power: number | null; tilt: number; score: number; best: number; text: string }

/** A point in a target's own frame: origin on the ground under it, +z the way it faces, +x to the right of that. */
export function intoFrame(at: { x: number; y: number; z: number; yaw: number }, p: V3): V3 {
  const s = Math.sin(at.yaw), c = Math.cos(at.yaw), x = p.x - at.x, z = p.z - at.z;
  return { x: x * c - z * s, y: p.y - at.y, z: x * s + z * c };
}
/** Back to the world, for a direction. */
const turned = (yaw: number, h: Hit): Hit => { const s = Math.sin(yaw), c = Math.cos(yaw); return { ...h, x: h.x * c + h.z * s, z: h.z * c - h.x * s }; };

/** Out of an upright post with a flat top. */
function post(p: V3, r: number, y0: number, y1: number): Hit | null {
  const d = Math.hypot(p.x, p.z), R = K.disc.r;
  if (d >= r + R || p.y <= y0 || p.y >= y1 + K.disc.thick) return null;
  const up = y1 + K.disc.thick - p.y, side = r + R - d;
  return up < side && d < r ? { x: 0, y: 1, z: 0, depth: up } : { x: d > 1e-6 ? p.x / d : 1, y: 0, z: d > 1e-6 ? p.z / d : 0, depth: side };
}
/** Out of a level hoop of flat band, from inside or outside. */
function band(p: V3, r: number, y0: number, y1: number): Hit | null {
  const d = Math.hypot(p.x, p.z), off = d - r, R = K.disc.thick;
  if (p.y <= y0 || p.y >= y1 || Math.abs(off) >= R || d < 1e-6) return null;
  const way = off < 0 ? -1 : 1;
  return { x: way * p.x / d, y: 0, z: way * p.z / d, depth: R - Math.abs(off) };
}

/** Whether a disc that moved from was to p (world) has done it, and the way out of whatever solid part it is in. */
export function meet(kind: TargetKind, at: { x: number; y: number; z: number; yaw: number }, was: V3, p: V3): { hit: boolean; solid: Hit | null } {
  const q = intoFrame(at, p), flat = Math.hypot(q.x, q.z);
  if (flat > T.farM || q.y > T.farM) return { hit: false, solid: null };
  let hit = false, solid: Hit | null = null;
  if (kind === "basket") {
    const B = T.basket;
    hit = flat < B.catchR && q.y > B.trayY && q.y < B.bandY;
    solid = hit ? null : band(q, B.r, B.bandY, B.topY) ?? band(q, B.trayR, B.trayY - B.trayH, B.trayY) ?? post(q, B.poleR, 0, B.trayY - B.trayH);
  } else if (kind === "donut") {
    const D = T.donut, b = intoFrame(at, was), up = q.y - D.y, ring = Math.hypot(q.x, up);
    hit = b.z * q.z <= 0 && b.z !== q.z && ring < D.r - D.tube;
    const out = ring - D.r, d = Math.hypot(out, q.z), R = D.tube + K.disc.thick;
    if (d < R && d > 1e-6 && ring > 1e-6) solid = { x: out / d * q.x / ring, y: out / d * up / ring, z: q.z / d, depth: R - d };
  } else if (kind === "catcher") hit = flat < T.catcher.reach && q.y > T.catcher.low && q.y < T.catcher.high;
  else {
    const c = T[kind];
    solid = post(q, c.r, 0, c.h);
    hit = solid !== null;
  }
  return { hit, solid: solid && turned(at.yaw, solid) };
}

/** Points for a hit: the meters, split over the throws it took. */
export const points = (meters: number, throws: number): number => Math.max(1, Math.round(meters / Math.max(1, throws)));

/** The order of the targets: every kind once before any comes back, and never the same one twice running. */
export function dealKinds(rng: () => number, last: TargetKind | null): TargetKind[] {
  const deck: TargetKind[] = [...KINDS];
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [deck[i], deck[j]] = [deck[j]!, deck[i]!]; }
  if (deck[0] === last) deck.push(deck.shift()!);
  return deck;
}

export interface CourseSpot { kind: TargetKind; x: number; z: number; yaw: number }

/** The course nearest somewhere, as an index into venues. */
export function venueAt(p: { x: number; z: number }): number {
  const far = K.venues.map((v) => Math.hypot(v.x - p.x, v.z - p.z));
  return far.indexOf(Math.min(...far));
}

/** The day's nine targets on a course, in order: the same for everyone. Every course has the first one's kinds at its distances, so it is worth the same. */
export function dailyCourse(day: string, venue = 0): CourseSpot[] {
  const first = firstCourse(day), v = K.venues[venue]!, tee = K.venues[0]!;
  if (!v.spots) return first;
  const rng = seeded(`disc ${day} ${venue}`), out: CourseSpot[] = [];
  for (const { kind, x: fx, z: fz } of first) {
    const d = Math.hypot(fx - tee.x, fz - tee.z), off = (s: readonly number[]): number => Math.abs(Math.hypot(s[0]! - v.x, s[1]! - v.z) - d), last = out.at(-1);
    const near = v.spots.filter((s) => !last || Math.hypot(s[0]! - last.x, s[1]! - last.z) >= K.spawn.apartM).sort((a, b) => off(a) - off(b)).slice(0, 3);
    const [x, z] = near[Math.floor(rng() * near.length)] as [number, number];
    out.push({ kind, x, z, yaw: Math.atan2(v.x - x, v.z - z) });
  }
  return out;
}

function firstCourse(day: string): CourseSpot[] {
  const tee = K.venues[0]!, rng = seeded(`disc ${day}`), S = K.spawn, xs = S.field.map((p) => p[0]), zs = S.field.map((p) => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), kinds: TargetKind[] = [], out: CourseSpot[] = [];
  while (kinds.length < K.round) kinds.push(...dealKinds(rng, kinds.at(-1) ?? null));
  while (out.length < K.round) {
    const x = Math.round((x0 + rng() * (Math.max(...xs) - x0)) * 10) / 10, z = Math.round((z0 + rng() * (Math.max(...zs) - z0)) * 10) / 10, d = Math.hypot(x - tee.x, z - tee.z), last = out.at(-1);
    if (d < S.nearM || d > S.farM || signedDistToFootprint(x, z, S.field) > 0 || (last && Math.hypot(x - last.x, z - last.z) < S.apartM)) continue;
    out.push({ kind: kinds[out.length]!, x, z, yaw: Math.atan2(tee.x - x, tee.z - z) });
  }
  return out;
}

/** What a target is worth: its meters from the tee, split over the throws. Takes the first course's spot, whichever course it was thrown on. */
export const holePoints = (spot: { x: number; z: number }, throws: number): number => points(Math.hypot(spot.x - K.venues[0]!.x, spot.z - K.venues[0]!.z), throws);

/** Which way to turn for something, from a yaw: down is behind. */
export function bearing(yaw: number, from: { x: number; z: number }, to: { x: number; z: number }): "" | "↓" | "←" | "→" {
  const a = Math.atan2(to.x - from.x, to.z - from.z) - yaw, off = Math.atan2(Math.sin(a), Math.cos(a));
  return Math.abs(off) < 0.6 ? "" : Math.abs(off) > 2.4 ? "↓" : off < 0 ? "←" : "→";
}
