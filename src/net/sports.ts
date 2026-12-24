// What a player tells the room about their basketball, field goal or disc golf, so everyone else can play it back with the same physics and poses.
// Only changes of state and the numbers of a throw are sent, never positions frame by frame. Pure, used by the relay and the game.
import { HOOP_SITES } from "../../shared/basketballHoops";
import { CONFIG } from "../core/config";
import { ENDS, teeProblem, type End } from "../modes/kick";
import type { V3 } from "../modes/snow";

export type BallEvent = { g: "ball"; fire?: true } & (
  | { a: "take"; how: "new" | "catch" | "scoop" } // the ball comes into both hands: from nowhere, out of the air, or off the floor
  | { a: "hold" } // a shot that was called off
  | { a: "shoot"; hoop: number } // up to the set point, where the ball waits for the throw. hoop: -1 for none
  | { a: "fly"; hoop: number; p: V3; v: V3; drop?: true }); // it leaves the hands. drop: put down, not shot
export type KickEvent = { g: "kick" } & (
  | { a: "tee"; end: End; x: number; z: number }
  | { a: "walk" } // picked the ball up again
  | { a: "fly"; end: End; x: number; z: number; needle: number; seed: number; upright?: true }); // seed: of its odd bounces
export type DiscEvent = { g: "disc"; hole: number } & ( // hole: which of the day's targets, from 1
  | { a: "take"; pop?: true } // back into the hand. pop: from nowhere
  | { a: "hold" } // a wind up that was called off
  | { a: "wind" }
  | { a: "fly"; p: V3; dir: V3; power: number; tilt: number; age: number } // age: seconds the target has been up, which says where a rolling one is
  | { a: "hit"; p: V3; v: V3 }); // it did it: the disc at that moment
export type SportEvent = { g: "off" } | BallEvent | KickEvent | DiscEvent;

const FAR = 5000, HIGH = 2500, AGO_MAX = 120_000, AGE_MAX = 3600; // meters past any part of the map and its interiors, ms, seconds
const TOP = CONFIG.basketball.shot.maxSpeed + 4; // m/s, over any throw

const within = (v: unknown, lo: number, hi: number): v is number => typeof v === "number" && v >= lo && v <= hi; // NaN fails both
const whole = (v: unknown, lo: number, hi: number): v is number => Number.isInteger(v) && within(v, lo, hi);
const point = (raw: unknown): V3 | null => {
  const p = raw as Partial<V3> | null | undefined;
  return p && within(p.x, -FAR, FAR) && within(p.y, -HIGH, HIGH) && within(p.z, -FAR, FAR) ? { x: p.x, y: p.y, z: p.z } : null;
};
const speed = (raw: unknown, lo: number, hi: number): V3 | null => { const v = point(raw); return v && within(Math.hypot(v.x, v.y, v.z), lo, hi) ? v : null; };

function cleanBall(m: Record<string, unknown>): BallEvent | null {
  const g = { g: "ball" as const, ...(m.fire === true ? { fire: true as const } : {}) };
  if (m.a === "take") return m.how === "new" || m.how === "catch" || m.how === "scoop" ? { ...g, a: "take", how: m.how } : null;
  if (m.a === "hold") return { ...g, a: "hold" };
  if (!whole(m.hoop, -1, HOOP_SITES.length - 1)) return null;
  if (m.a === "shoot") return { ...g, a: "shoot", hoop: m.hoop };
  const p = point(m.p), v = speed(m.v, 0, TOP);
  return m.a === "fly" && p && v ? { ...g, a: "fly", hoop: m.hoop, p, v, ...(m.drop === true ? { drop: true as const } : {}) } : null;
}

function cleanKick(m: Record<string, unknown>): KickEvent | null {
  if (m.a === "walk") return { g: "kick", a: "walk" };
  if (!ENDS.includes(m.end as End) || !within(m.x, -FAR, FAR) || !within(m.z, -FAR, FAR) || teeProblem(m.end as End, { x: m.x, z: m.z })) return null;
  const tee = { g: "kick" as const, end: m.end as End, x: m.x, z: m.z };
  if (m.a === "tee") return { ...tee, a: "tee" };
  return m.a === "fly" && within(m.needle, -1, 1) && whole(m.seed, 0, 0xffffffff) ? { ...tee, a: "fly", needle: m.needle, seed: m.seed, ...(m.upright === true ? { upright: true as const } : {}) } : null;
}

function cleanDisc(m: Record<string, unknown>): DiscEvent | null {
  if (!whole(m.hole, 1, CONFIG.discGolf.round)) return null;
  const g = { g: "disc" as const, hole: m.hole };
  if (m.a === "take") return { ...g, a: "take", ...(m.pop === true ? { pop: true as const } : {}) };
  if (m.a === "hold" || m.a === "wind") return { ...g, a: m.a };
  const p = point(m.p);
  if (!p) return null;
  if (m.a === "hit") { const v = speed(m.v, 0, TOP); return v && { ...g, a: "hit", p, v }; }
  const dir = speed(m.dir, 0.99, 1.01);
  return m.a === "fly" && dir && within(m.power, 0, 1) && within(m.tilt, -1, 1) && within(m.age, 0, AGE_MAX) ? { ...g, a: "fly", p, dir, power: m.power, tilt: m.tilt, age: m.age } : null;
}

/** An event with nothing in it but what it should have, or null. */
export function cleanSport(raw: unknown): SportEvent | null {
  const m = raw as Record<string, unknown> | null;
  if (!m || typeof m !== "object") return null;
  return m.g === "off" ? { g: "off" } : m.g === "ball" ? cleanBall(m) : m.g === "kick" ? cleanKick(m) : m.g === "disc" ? cleanDisc(m) : null;
}

/** How long ago it happened, ms: for someone who comes in halfway. */
export const cleanAgo = (raw: unknown): number => (typeof raw === "number" && raw > 0 ? Math.min(AGO_MAX, Math.round(raw)) : 0);

/** Where something was let go of, if the event says: the relay checks the player is there. */
export const thrownFrom = (e: SportEvent): V3 | null => (e.g !== "off" && e.g !== "kick" && e.a === "fly" ? e.p : null);
