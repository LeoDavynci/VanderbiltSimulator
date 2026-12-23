import { Vector3 } from "@babylonjs/core";
import type { V3 } from "../modes/snow";
import type { Avatar } from "./avatar";
import type { HandTarget } from "./ballPose";

// The frame ball and disc spots are given in: from the feet, x to the right, y up, z ahead. Used for our own body and for everyone else's.
export interface Feet extends V3 { sin: number; cos: number }

export const feetAt = (p: V3, yaw: number): Feet => ({ x: p.x, y: p.y, z: p.z, sin: Math.sin(yaw), cos: Math.cos(yaw) });
/** A direction out of the frame, in the world. */
export const turnOut = (f: Feet, d: V3): V3 => ({ x: d.x * f.cos + d.z * f.sin, y: d.y, z: d.z * f.cos - d.x * f.sin });
export const toWorld = (f: Feet, l: V3): V3 => { const d = turnOut(f, l); return { x: f.x + d.x, y: f.y + d.y, z: f.z + d.z }; };
export const toLocal = (f: Feet, p: V3): V3 => { const x = p.x - f.x, z = p.z - f.z; return { x: x * f.cos - z * f.sin, y: p.y - f.y, z: x * f.sin + z * f.cos }; };
export const scaleV = (l: V3, k: number): V3 => ({ x: l.x * k, y: l.y * k, z: l.z * k });

/** Puts a hand where it should be, after the body has been posed, every frame. Returns where the wrist was sent. */
export function layHand(a: Avatar, side: 0 | 1, h: HandTarget, f: Feet): Vector3 {
  const v = (p: V3): Vector3 => new Vector3(p.x, p.y, p.z), wrist = v(toWorld(f, h.wrist));
  a.reach(side, wrist, v(turnOut(f, h.palm)), v(turnOut(f, h.fingers)), v(turnOut(f, h.pole)), h.weight);
  return wrist;
}
