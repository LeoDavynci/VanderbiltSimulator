// Field goal math: the swing meter, the kick it makes, the ball's flight and what counts as good. Pure.
// Local axes, seen by the kicker: +x right, +y up from the turf, +z toward the goal, whose posts stand on z = 0. The ball is teed at z < 0.
import { PRAC_GOAL } from "../../shared/fitRecFields";
import { gridPoint, toGrid } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { stepBall, type V3 } from "./snow";

const K = CONFIG.fieldGoal, F = CONFIG.stadium.field;
const YARD = 0.9144;
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export interface Spot { x: number; z: number }
/** Which posts: 1 the stadium's north ones, -1 its south ones, 2 the John Rich practice field's. */
export type End = 1 | -1 | 2;
export const ENDS: readonly End[] = [1, -1, 2];

const midW = (F.wWest + F.wEast) / 2;
const STADIUM = { grid: K.grid, w: midW, halfW: (F.wEast - F.wWest) / 2, length: F.uEnd - F.uStart, turfY: K.turfY };
/** Each goal: the middle of its goal line (grid u, w), which way along u it is kicked at (dir), and the field behind the kicker. */
const GOALS = {
  [1]: { ...STADIUM, u: F.uEnd, dir: 1 },
  [-1]: { ...STADIUM, u: F.uStart, dir: -1 },
  [2]: { ...PRAC_GOAL, turfY: K.practiceTurfY, dir: 1 },
} as const;
export const turfY = (end: End): number => GOALS[end].turfY;
/** Yaw that looks straight at a goal's posts. */
export const goalYaw = (end: End): number => (GOALS[end].grid * Math.PI) / 180 + (GOALS[end].dir === 1 ? 0 : Math.PI);

export function toWorld(end: End, s: Spot): Spot {
  const g = GOALS[end], [x, z] = gridPoint(g.grid, g.u + g.dir * s.z, g.w + g.dir * s.x);
  return { x, z };
}
export function toLocal(end: End, p: Spot): Spot {
  const g = GOALS[end], [u, w] = toGrid(g.grid, p.x, p.z);
  return { x: (w - g.w) * g.dir, z: (u - g.u) * g.dir };
}

/** On that goal's turf, or within margin meters of it. */
export const onField = (end: End, s: Spot, margin = 0): boolean =>
  Math.abs(s.x) <= GOALS[end].halfW + margin && s.z <= margin && s.z >= -GOALS[end].length - margin;

/** Why the ball cannot be teed here, or "" when it can. */
export const teeProblem = (end: End, s: Spot): string =>
  !onField(end, s) ? "Step onto the field" : s.z > -K.minM ? "Too close, back up" : Math.abs(s.x / s.z) > K.maxSlope ? "Too sharp an angle, move to the middle" : "";

export const kickDistance = (s: Spot): number => Math.hypot(s.x, s.z);
export const yards = (m: number): number => Math.round(m / YARD);

/** 0 up close, 1 from as far as the meter keeps getting harder. */
const difficulty = (dist: number): number => clamp01((dist - K.minM) / (K.hardestM - K.minM));
/** Half the good zone, as a share of half the sector. upright: on a phone held upright. */
export const zoneHalf = (dist: number, upright = false): number => lerp(K.zone.near, K.zone.far, Math.sqrt(difficulty(dist))) * (upright ? K.zone.upright : 1);
/** Left to right sweeps per second. */
export const sweepRate = (dist: number): number => lerp(K.sweep.near, K.sweep.far, difficulty(dist));
/** The needle after so many sweeps: -1 is the left edge, 1 the right, at a steady speed both ways. */
export const needleAt = (sweeps: number): number => { const s = sweeps % 2; return s < 1 ? 2 * s - 1 : 3 - 2 * s; };
export const inZone = (needle: number, zone: number): boolean => Math.abs(needle) <= zone;

export type Ring = "perfect" | keyof typeof K.rings;
/** The color the needle stopped on, null outside the zone. */
export function ringOf(needle: number, zone: number): Ring | null {
  const off = Math.abs(needle);
  if (off <= K.perfect.half) return "perfect";
  return (["green", "yellow", "orange", "red"] as const).find((r) => off <= zone * K.rings[r].share) ?? null;
}
/** What the next kick is multiplied by after so many greens in a row. */
export const stackOf = (greens: number): number => Math.min(K.stack.max, 1 + K.stack.step * greens);
/** Greens in a row after a kick: a perfect counts as two, any other color starts over. */
export const greensAfter = (greens: number, ring: Ring | null): number => (ring === "perfect" ? greens + 2 : ring === "green" ? greens + 1 : 0);
/** Points for a kick: distance counts squared, so short safe kicks add up slowly. */
export function kickPoints(dist: number, ring: Ring | null, greens: number): number {
  if (!ring) return 0;
  const yd = Math.min(yards(dist), yards(K.hardestM)), worth = ring === "perfect" ? K.perfect.points : K.rings[ring].points;
  return Math.round((yd * yd * worth * stackOf(greens)) / K.perYard2);
}

/** The middle of each upright is this far from the middle of the goal, and both are this thick (addGoalpost in stadiumBowl.ts). */
const POST_X = F.crossbarW / 2, POST_R = F.postR * 0.85, BAR_Y = F.crossbarH + F.postR, BAR_R = F.postR;

/**
 * The launch velocity for a kick off the tee at s. In the zone it passes between the posts, nearer the edge of the zone nearer the post.
 * Just outside it hits the upright, further out it sails wide, and a badly mistimed one is also hit too softly to get there from far away.
 */
export function kickVelocity(s: Spot, needle: number, zone: number): V3 {
  const dist = kickDistance(s), side = Math.sign(needle) || 1, off = Math.abs(needle);
  const clean = POST_X - ((POST_R + K.ball.radius) * dist) / -s.z - K.cleanM; // a slanted path passes the post closer than it crosses the line
  const miss = clamp01((off - zone) / (1 - zone));
  const x = inZone(needle, zone) ? (needle / zone) * clean : side * (POST_X + K.doinkM + dist * Math.tan(K.missRad * miss));
  const dx = x - s.x, d = Math.hypot(dx, s.z), t = difficulty(dist);
  const tan = Math.tan(lerp(K.loft.near, K.loft.far, t)), rise = BAR_Y + lerp(K.over.near, K.over.far, t) - K.ball.teeY;
  const across = Math.sqrt((K.gravity * d * d) / (2 * (d * tan - rise))) * (1 - K.softShare * miss);
  return { x: (across * dx) / d, y: across * tan, z: (across * -s.z) / d };
}

export type KickResult = "good" | "left" | "right" | "short";
export interface Flight {
  p: V3; v: V3;
  spin: number; // radians turned end over end, 0 upright; positive tips the top forward
  spinRate: number;
  result: KickResult | null; // null until it is decided
  doink: "left" | "right" | "bar" | null; // the last part of the goal it hit
  hits: number; hitSpeed: number; // times it hit the goal, and the speed into it the last time, m/s
  rest: boolean; // lying still
}

export const launch = (s: Spot, v: V3): Flight =>
  ({ p: { x: s.x, y: K.ball.teeY, z: s.z }, v, spin: K.ball.lean, spinRate: -K.ball.backspin, result: null, doink: null, hits: 0, hitSpeed: 0, rest: false });

/** v bounced off a surface with unit normal n, keeping keep of the speed into it. Unchanged when already moving away. */
export function bounceOff(v: V3, n: V3, keep: number): V3 {
  const into = v.x * n.x + v.y * n.y + v.z * n.z;
  if (into >= 0) return v;
  const k = (1 + keep) * into;
  return { x: v.x - k * n.x, y: v.y - k * n.y, z: v.z - k * n.z };
}

/** Bounce off a round bar, pushed clear of it, when the ball touches it: n is the offset from its middle, with no part along the bar. */
function hitBar(o: Flight, n: V3, r: number, side: Flight["doink"]): void {
  const d = Math.hypot(n.x, n.y, n.z), reach = r + K.ball.radius;
  if (d < 1e-6 || d >= reach) return;
  const out = { x: n.x / d, y: n.y / d, z: n.z / d }, push = reach - d;
  o.p = { x: o.p.x + out.x * push, y: o.p.y + out.y * push, z: o.p.z + out.z * push };
  const v = bounceOff(o.v, out, K.bounce.post);
  if (v === o.v) return;
  o.hits++;
  o.hitSpeed = -(o.v.x * out.x + o.v.y * out.y + o.v.z * out.z);
  o.v = v; o.doink = side; o.spinRate *= -1;
}

/** One short step: gravity, the uprights and crossbar, the ground at height floor, and the call. rnd (0..1) scatters the odd bounces of a pointed ball. */
export function stepFlight(f: Flight, dt: number, floor: number, rnd: () => number): Flight {
  if (f.rest) return f;
  const o: Flight = { ...f, ...stepBall(f.p, f.v, dt, K.gravity), spin: f.spin + f.spinRate * dt };
  if (o.p.y > F.crossbarH && o.p.y < F.crossbarH + F.uprightH) {
    for (const side of [-1, 1] as const) hitBar(o, { x: o.p.x - side * POST_X, y: 0, z: o.p.z }, POST_R, side < 0 ? "left" : "right");
  }
  if (Math.abs(o.p.x) < POST_X) hitBar(o, { x: 0, y: o.p.y - BAR_Y, z: o.p.z }, BAR_R, "bar");
  if (!o.result && f.p.z < 0 && o.p.z >= 0) { // over the line: where?
    const k = -f.p.z / (o.p.z - f.p.z), x = lerp(f.p.x, o.p.x, k), y = lerp(f.p.y, o.p.y, k);
    o.result = Math.abs(x) >= POST_X ? (x < 0 ? "left" : "right") : y > BAR_Y ? "good" : "short";
  }
  const low = floor + K.ball.radius;
  if (o.p.y >= low || o.v.y >= 0) return o;
  o.result ??= o.doink === "left" || o.doink === "right" ? o.doink : "short";
  o.p = { ...o.p, y: low };
  const speed = Math.hypot(o.v.x, o.v.z), up = -o.v.y * K.bounce.turf * (0.7 + 0.6 * rnd());
  if (up > K.bounce.minUp) { // the point or the belly lands first, so it kicks off to one side
    const turn = (rnd() - 0.5) * K.bounce.scatter, c = Math.cos(turn) * K.bounce.keep, s = Math.sin(turn) * K.bounce.keep;
    o.v = { x: o.v.x * c + o.v.z * s, y: up, z: o.v.z * c - o.v.x * s };
    o.spinRate = (speed / K.ball.halfLength) * (0.4 + 0.6 * rnd());
    return o;
  }
  // Rolling, then lying on its side.
  const left = Math.max(0, speed - K.bounce.drag * dt), k = speed > 0 ? left / speed : 0;
  const flat = (Math.round(o.spin / Math.PI - 0.5) + 0.5) * Math.PI;
  o.v = { x: o.v.x * k, y: 0, z: o.v.z * k };
  o.spinRate = left > K.bounce.lieSpeed ? left / K.ball.halfLength : 0;
  if (o.spinRate === 0) o.spin += (flat - o.spin) * Math.min(1, K.bounce.lieRate * dt);
  o.rest = left === 0 && Math.abs(flat - o.spin) < 0.02;
  return o;
}

/** What the scoreboard says. */
export function callOf(f: Pick<Flight, "result" | "doink">, yd: number): string {
  if (f.result === "good") return `GOOD! ${yd} yards`;
  const what = f.doink === "bar" ? "Off the crossbar" : f.doink ? "Doink! Off the upright" : f.result === "short" ? "Short" : `Wide ${f.result}`;
  return `NO GOOD. ${what}`;
}

/** What the meter on screen shows. */
export interface KickView {
  needle: number; zone: number;
  meter: boolean; // the ball is teed: show the meter
  live: boolean; // the needle is sweeping: E kicks
  pick: boolean; // walking, and E tees up here
  title: string; hint: string; // the distance or the call, and a line under it
  score: number; best: number; text: string; // this visit, your best visit, and the greens in a row
  tone: "" | "bad" | Ring;
  stopLabel?: string; // overrides "Stop" on the L button (e.g. "Leave" during a football game)
}
