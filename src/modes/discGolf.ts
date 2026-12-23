// The rules of disc golf on the lawn: what counts as a hit, where targets go and what a hit is worth. Pure.
import { CONFIG } from "../core/config";
import { signedDistToFootprint } from "../props/treeClearance";
import type { Hit } from "../sim/ballPhysics";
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
export interface DiscView { title: string; tone: "" | "good" | "bad"; power: number | null; tilt: number; text: string }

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

/** Points for a hit: the meters it flew, split over the throws it took. */
export const points = (meters: number, throws: number): number => Math.max(1, Math.round(meters / Math.max(1, throws)));

/** The order of the targets: every kind once before any comes back, and never the same one twice running. */
export function dealKinds(rng: () => number, last: TargetKind | null): TargetKind[] {
  const deck: TargetKind[] = [...KINDS];
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [deck[i], deck[j]] = [deck[j]!, deck[i]!]; }
  if (deck[0] === last) deck.push(deck.shift()!);
  return deck;
}

export interface Lawn {
  poly: readonly (readonly [number, number])[];
  /** Open grass all around this spot: no trunk, path, bench, wall or person within r. */
  clear(x: number, z: number, r: number): boolean;
  /** Nothing in the way of a throw from one place to the other. */
  sight(from: { x: number; z: number }, to: { x: number; z: number }): boolean;
}

/** Where the next target goes: open lawn a fair throw from the player, with a clear way to it when there is one. Null when the lawn is full. */
export function findSpot(lawn: Lawn, from: { x: number; z: number }, kind: TargetKind, rng: () => number): { x: number; z: number; yaw: number } | null {
  const S = K.spawn, r = kind === "chair" ? S.clearM + T.chair.track : S.clearM, xs = lawn.poly.map((p) => p[0]), zs = lawn.poly.map((p) => p[1]);
  const x0 = Math.min(...xs), z0 = Math.min(...zs), w = Math.max(...xs) - x0, h = Math.max(...zs) - z0;
  let hidden: { x: number; z: number; yaw: number } | null = null;
  for (let i = 0; i < S.tries; i++) {
    const x = x0 + rng() * w, z = z0 + rng() * h, d = Math.hypot(x - from.x, z - from.z);
    if (d < S.nearM || d > S.farM || signedDistToFootprint(x, z, lawn.poly) > -r || !lawn.clear(x, z, r)) continue;
    const spot = { x, z, yaw: Math.atan2(from.x - x, from.z - z) };
    if (lawn.sight(from, spot)) return spot;
    hidden ??= spot;
  }
  return hidden;
}

/** Which way to look for something, from a yaw. */
export function bearing(yaw: number, from: { x: number; z: number }, to: { x: number; z: number }): "" | "behind you" | "to your left" | "to your right" {
  const a = Math.atan2(to.x - from.x, to.z - from.z) - yaw, off = Math.atan2(Math.sin(a), Math.cos(a));
  return Math.abs(off) < 0.6 ? "" : Math.abs(off) > 2.4 ? "behind you" : off < 0 ? "to your left" : "to your right";
}
