// Karts touching each other and the barriers. Against another, each is two circles, one over each end. We only work out what happens to us: the other player's game moves their kart.
// Pure, no engine. World meters, yaw 0 faces north (+z).
import { CONFIG } from "../core/config";
import type { CarState } from "./carPhysics";

export interface KartAt { x: number; z: number; yaw: number; speed: number }
/** How far to move us, and the change to our velocity (m/s). */
export interface KartBump { dx: number; dz: number; dvx: number; dvz: number }

/** Where we are and how we move, against the others. Null when nobody touches. Only the deepest touch counts, so two circles overlapping at once do not double the hit. */
export function kartContact(me: { x: number; z: number; yaw: number; vx: number; vz: number }, others: readonly KartAt[]): KartBump | null {
  const C = CONFIG.kart.contact, ends = [C.offset, -C.offset];
  let deep = 0, nx = 0, nz = 0, ovx = 0, ovz = 0;
  for (const o of others) for (const a of ends) for (const b of ends) {
    const x = me.x + Math.sin(me.yaw) * a - o.x - Math.sin(o.yaw) * b, z = me.z + Math.cos(me.yaw) * a - o.z - Math.cos(o.yaw) * b;
    const d = Math.hypot(x, z), over = 2 * C.radius - d;
    if (over <= deep) continue;
    deep = over;
    // Dead on top of each other there is no way apart but our own left.
    nx = d > 1e-6 ? x / d : -Math.cos(me.yaw); nz = d > 1e-6 ? z / d : Math.sin(me.yaw);
    ovx = Math.sin(o.yaw) * o.speed; ovz = Math.cos(o.yaw) * o.speed;
  }
  if (deep <= 0) return null;
  const closing = (me.vx - ovx) * nx + (me.vz - ovz) * nz;
  const kick = closing < 0 ? Math.min(C.maxKick, -closing * (1 + C.bounce) / 2) : 0;
  return { dx: nx * deep * C.share, dz: nz * deep * C.share, dvx: nx * kick, dvz: nz * kick };
}

/** How far a kart gets in sec, keeping its speed and turn: brings one we hear of late up to now. */
export function kartLead(yaw: number, yawRate: number, speed: number, sec: number): { dx: number; dz: number } {
  const mid = yaw + (yawRate * sec) / 2;
  return { dx: Math.sin(mid) * speed * sec, dz: Math.cos(mid) * speed * sec };
}

/**
 * A barrier: the kart wanted to move at (vx, vz) and only got (gx, gz). It glances off, losing speed by how squarely it hit, and the end that
 * ran in swings along the wall, so it slides off instead of driving back into it. hit: the speed that went into the wall (m/s).
 */
export function kartGlance(s: CarState, vx: number, vz: number, gx: number, gz: number): { s: CarState; hit: number } {
  const K = CONFIG.kart, lx = gx - vx, lz = gz - vz, into = Math.hypot(lx, lz), speed = Math.hypot(vx, vz);
  if (speed < K.wallMinSpeed || into < K.wallMinSpeed * 0.1) return { s, hit: 0 };
  const nx = lx / into, nz = lz / into, share = Math.min(1, into / speed), keep = 1 - K.wallScrape * share;
  const x = gx * keep + nx * into * K.wallBounce, z = gz * keep + nz * into * K.wallBounce;
  let heading = s.heading;
  const along = gx * Math.sin(heading) + gz * Math.cos(heading), end = Math.sign(along); // which end leads: nose 1, tail -1
  if (Math.abs(along) > K.wallMinSpeed && (Math.sin(heading) * nx + Math.cos(heading) * nz) * end < 0) {
    const off = Math.atan2(gx * end, gz * end) - heading;
    heading += Math.atan2(Math.sin(off), Math.cos(off)) * K.wallAlign;
  }
  const fx = Math.sin(heading), fz = Math.cos(heading);
  const yawRate = s.yawRate * (1 - (1 - CONFIG.kartPhysics.hitYawKeep) * share);
  return { s: { ...s, heading, yawRate, vLong: x * fx + z * fz, vLat: x * fz - z * fx }, hit: into };
}
