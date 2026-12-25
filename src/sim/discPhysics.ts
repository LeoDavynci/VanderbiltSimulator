import { CONFIG } from "../core/config";
import type { V3 } from "../modes/snow";
import type { Hit } from "./ballPhysics";

// Flying disc physics: lift and drag from the angle the disc meets the air at, and a spin that turns the push on its nose into a sideways lean. That one
// rule gives the slight turn to the right at speed and the fade to the left as it slows. Pure, no engine imports. Meters and seconds, +y up, x right of z.
const D = CONFIG.discGolf.disc, A = D.aero, G = D.ground, L = CONFIG.discGolf.launch;

export interface Disc {
  p: V3;
  v: V3;
  n: V3; // unit, out of the top of the disc
  spin: number; // radians per second, clockwise seen from above
  turn: number; // how far it has spun, for drawing
  state: "air" | "slide" | "roll" | "rest";
  touched: boolean; // has met the ground or anything solid
}
export interface DiscWorld {
  floor(x: number, z: number): number;
  /** Anything else in the way of a sphere at p: trunks, walls. */
  solid?(p: V3, r: number): Hit | null;
}
export interface DiscEvents { touch?(what: "ground" | "wall", speed: number): void }

const dot = (a: V3, b: V3): number => a.x * b.x + a.y * b.y + a.z * b.z;
const add = (a: V3, b: V3, k = 1): V3 => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k });
const len = (a: V3): number => Math.hypot(a.x, a.y, a.z);
const unit = (a: V3): V3 => { const n = len(a) || 1; return { x: a.x / n, y: a.y / n, z: a.z / n }; };
/** With +x right, +y up and +z ahead: up cross ahead is right. */
const cross = (a: V3, b: V3): V3 => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
const UP: V3 = { x: 0, y: 1, z: 0 };

/** A disc leaving the hand along dir. power is 0 to 1. tilt in radians: positive lowers the right edge and curves right, negative curves left. */
export function throwDisc(from: V3, dir: V3, power: number, tilt: number): Disc {
  const speed = L.minSpeed + (L.maxSpeed - L.minSpeed) * Math.min(1, Math.max(0, power)), ahead = unit(dir), right = unit(cross(UP, ahead)), over = cross(ahead, right);
  const flat = add({ x: over.x * Math.cos(tilt), y: over.y * Math.cos(tilt), z: over.z * Math.cos(tilt) }, right, Math.sin(tilt));
  return { p: { ...from }, v: { x: ahead.x * speed, y: ahead.y * speed, z: ahead.z * speed }, n: unit(add(flat, ahead, -Math.tan(L.nose))), spin: speed * L.spinPerSpeed, turn: 0, state: "air", touched: false };
}

/** The way straight up from the ground at (x, z). */
function groundNormal(world: DiscWorld, x: number, z: number): V3 {
  const e = G.probe, gx = (world.floor(x + e, z) - world.floor(x - e, z)) / (2 * e), gz = (world.floor(x, z + e) - world.floor(x, z - e)) / (2 * e);
  return Math.hypot(gx, gz) < G.slopeMax ? unit({ x: -gx, y: 1, z: -gz }) : UP; // steeper is the edge of a step
}

function fly(d: Disc, h: number): void {
  const speed = len(d.v);
  if (speed > 0.01) {
    const ahead = unit(d.v), along = dot(ahead, d.n), attack = Math.max(-A.stall, Math.min(A.stall, -Math.asin(Math.max(-1, Math.min(1, along)))));
    const q = A.push * speed * speed, lift = unit(add(d.n, ahead, -along)), right = unit(cross(d.n, ahead));
    d.v = add(add(d.v, lift, q * (A.lift + A.liftSlope * attack) * h), ahead, -q * (A.drag + A.dragSlope * (attack - A.dragLeast) ** 2) * h);
    d.n = unit(add(d.n, right, -q * (A.nose + A.noseSlope * attack) * A.precess / Math.max(d.spin, A.minSpin) * h)); // nose pushed up leans a clockwise disc left
  }
  d.v.y -= D.gravity * h;
  d.spin *= Math.exp(-A.spinDrag * h);
}

/** Bounce off something: hit is the way out of it. keep is how much of the speed into it comes back. */
export function deflect(d: Disc, hit: Hit, keep: number): number {
  d.p = add(d.p, hit, hit.depth);
  const into = -dot(d.v, hit);
  if (into <= 0) return 0;
  d.v = add(d.v, hit, into * (1 + keep));
  d.v = { x: d.v.x * G.graze, y: d.v.y * G.graze, z: d.v.z * G.graze };
  d.n = unit(add(d.n, hit, Math.min(G.tipMax, into * G.tip)));
  d.spin *= G.spinKeep;
  d.touched = true;
  return into;
}

function land(d: Disc, up: V3, y: number, ev: DiscEvents): void {
  const lean = Math.abs(dot(d.n, up)), into = -dot(d.v, up);
  d.p.y += y;
  if (into <= 0) return;
  d.touched = true;
  const level = add(d.v, up, into), pace = len(level);
  ev.touch?.("ground", into);
  if (lean < Math.cos(G.rollLean) && pace > G.rollSpeed) { d.state = "roll"; d.v = level; return; }
  if (into < G.restSpeed || pace < G.slideBelow) { d.state = "slide"; d.v = level; return; }
  // A skip: the low edge digs in and throws the disc toward it, flatter than it came.
  const low = add(d.n, up, -dot(d.n, up));
  d.v = add(add({ x: level.x * G.skipKeep, y: level.y * G.skipKeep, z: level.z * G.skipKeep }, up, into * G.bounce), low, pace * G.skipKick);
  d.n = unit(add(d.n, dot(d.n, up) < 0 ? { x: -up.x, y: -up.y, z: -up.z } : up, G.flatten));
  d.spin *= G.spinKeep;
}

function slide(d: Disc, up: V3, h: number): void {
  const pace = len(d.v), slow = G.friction * h, k = 1 - Math.exp(-G.settle * h), side = dot(d.n, up) < 0 ? -1 : 1;
  d.n = unit({ x: d.n.x + (up.x * side - d.n.x) * k, y: d.n.y + (up.y * side - d.n.y) * k, z: d.n.z + (up.z * side - d.n.z) * k });
  d.spin *= Math.exp(-G.spinDrag * h);
  const s = pace > slow ? (pace - slow) / pace : 0;
  d.v = { x: d.v.x * s, y: 0, z: d.v.z * s };
  if (s === 0 && dot(d.n, up) * side > 0.9995) d.state = "rest";
}

/** Up on its edge: rolls, leans over more as it slows, turns toward the lean, and falls flat. */
function roll(d: Disc, up: V3, h: number): void {
  const pace = len(d.v), ahead = unit(d.v), right = unit(cross(up, ahead)), side = dot(d.n, right) < 0 ? -1 : 1;
  const stand = Math.acos(Math.min(1, Math.abs(dot(d.n, up)))), fall = (Math.PI / 2 - stand) * G.rollFall / Math.max(0.5, pace) + G.rollTip / Math.max(0.5, pace);
  const lean = Math.min(Math.PI / 2, Math.PI / 2 - stand + fall * h); // from upright, toward the side the top faces away from
  const bend = Math.sin(lean) * G.rollTurn / Math.max(1, pace) * h, go = add(ahead, right, side * bend), slower = Math.max(0, pace - G.rollDrag * h);
  const on = unit(add(go, up, -dot(go, up))), out = unit(cross(up, on));
  d.v = { x: on.x * slower, y: on.y * slower, z: on.z * slower };
  d.n = unit(add({ x: up.x * Math.sin(lean), y: up.y * Math.sin(lean), z: up.z * Math.sin(lean) }, out, side * Math.cos(lean)));
  d.spin = side * slower / D.r;
  if (lean > G.rollOver || slower < G.rollStop) d.state = "slide";
}

/** Moves the disc on by h seconds, in place. Call it with a fixed h so a flight is the same at any frame rate. */
export function stepDisc(d: Disc, world: DiscWorld, h: number, ev: DiscEvents = {}): void {
  if (d.state === "rest") return;
  if (d.state === "air") fly(d, h);
  d.p = add(d.p, d.v, h);
  d.turn += d.spin * h;
  const wall = world.solid?.(d.p, D.r);
  if (wall) { const hit = deflect(d, wall, G.wall); if (hit > G.restSpeed) ev.touch?.("wall", hit); if (d.state === "roll") d.state = "air"; }
  const up = groundNormal(world, d.p.x, d.p.z), edge = D.r * Math.sqrt(Math.max(0, 1 - dot(d.n, up) ** 2)) + D.thick / 2, under = world.floor(d.p.x, d.p.z) + edge - d.p.y;
  if (d.state === "air") { if (under > 0) land(d, up, under, ev); return; }
  if (under < -G.liftOff) { d.state = "air"; return; } // off a step or a lip
  d.p.y += under;
  if (d.state === "slide") slide(d, up, h); else roll(d, up, h);
}
