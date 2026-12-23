import { CONFIG } from "../core/config";
import type { V3 } from "../modes/snow";

// Basketball physics: a spinning hollow ball against floors, walls and hoops. Pure, no engine imports and no idea who is playing, so any
// number of balls, players and hoops can use it. Units are meters and seconds, +y up. Air drag and spin lift are left out: they nearly cancel on a shot.
const B = CONFIG.basketball.ball, H = CONFIG.basketball.hoop, N = CONFIG.basketball.net;

export interface Ball {
  p: V3;
  v: V3;
  w: V3; // spin, radians per second about each axis
  under: boolean; // went up through a ring from below, so falling back down is no basket
}
/** A hoop: the middle of its ring and the way it faces into play (yaw 0 north, clockwise). */
export interface Hoop { x: number; y: number; z: number; yaw: number }
/** The way out of something solid: unit normal and how deep the ball is in it. */
export interface Hit { x: number; y: number; z: number; depth: number }
export type Surface = keyof typeof B.bounce;
export interface BallWorld {
  /** Floor height. The ball is only held up by a floor it was above. */
  floor(x: number, z: number): number;
  hoops: readonly Hoop[];
  /** Anything else in the way of a sphere at p, such as walls and fences. */
  solid?(p: V3, r: number): Hit | null;
}
export interface BallEvents {
  touch?(what: Surface, speed: number, hoop: number): void; // speed into the surface; hoop is -1 when it is not part of one
  made?(hoop: number): void; // fell through the ring from above
}

export const newBall = (p: V3, v: V3 = { x: 0, y: 0, z: 0 }, w: V3 = { x: 0, y: 0, z: 0 }): Ball => ({ p: { ...p }, v: { ...v }, w: { ...w }, under: false });

const RIG_BACK = H.ringR + H.boardGap; // from the middle of the ring back to the glass
type Seg = readonly [V3, V3, number];
/** The round parts of a hoop in its own frame (origin mid ring, +z into play): pole, two arms and the bracket that holds the ring. */
export const HOOP_BARS: readonly Seg[] = [
  [{ x: 0, y: -H.height - H.sunk, z: -H.overhang }, { x: 0, y: H.armHigh, z: -H.overhang }, H.poleR],
  [{ x: 0, y: H.armLow, z: -H.overhang }, { x: 0, y: H.armLow, z: -RIG_BACK - H.boardT }, H.armR],
  [{ x: 0, y: H.armHigh, z: -H.overhang }, { x: 0, y: H.armHigh, z: -RIG_BACK - H.boardT }, H.armR],
  [{ x: 0, y: 0, z: -RIG_BACK }, { x: 0, y: 0, z: -H.ringR }, H.bracketR],
];

/** Bounce off a surface with outward normal n: restitution along it, friction across it that trades sliding for spin. Returns the speed into it. */
function bounce(b: Ball, nx: number, ny: number, nz: number, depth: number, what: Surface): number {
  const { p, v, w } = b;
  p.x += nx * depth; p.y += ny * depth; p.z += nz * depth;
  const vn = v.x * nx + v.y * ny + v.z * nz;
  if (vn >= 0) return 0;
  const jn = -vn * (1 + (vn > -B.restSpeed ? 0 : B.bounce[what]));
  // Speed of the ball's skin where it touches, across the surface.
  const cx = v.x - nx * vn - (w.y * nz - w.z * ny) * B.r, cy = v.y - ny * vn - (w.z * nx - w.x * nz) * B.r, cz = v.z - nz * vn - (w.x * ny - w.y * nx) * B.r;
  const slip = Math.hypot(cx, cy, cz);
  const k = slip > 1e-9 ? Math.min(0.4, B.grip[what] * jn / slip) : 0; // 0.4 of the slip stops a hollow ball sliding
  const fx = -cx * k, fy = -cy * k, fz = -cz * k, s = 1.5 / B.r; // 1.5: a hollow sphere's inertia is 2/3 m r^2
  v.x += nx * jn + fx; v.y += ny * jn + fy; v.z += nz * jn + fz;
  w.x -= (ny * fz - nz * fy) * s; w.y -= (nz * fx - nx * fz) * s; w.z -= (nx * fy - ny * fx) * s;
  return -vn;
}

/** On a floor: a bounce worth hearing, or a roll that slows. */
function landed(b: Ball, hit: number, h: number, ev: BallEvents): void {
  if (hit > B.restSpeed) ev.touch?.("floor", hit, -1);
  else { const k = Math.exp(-B.roll * h); b.v.x *= k; b.v.z *= k; b.w.x *= k; b.w.y *= k; b.w.z *= k; }
  b.under = false;
}

function hitFloor(b: Ball, world: BallWorld, h: number, ev: BallEvents): void {
  const { p } = b, y = world.floor(p.x, p.z), depth = y + B.r - p.y;
  if (depth <= 0 || p.y < y - 0.02) return; // under a deck or beside a step: that is for solid()
  const e = B.slopeProbe;
  let gx = (world.floor(p.x + e, p.z) - world.floor(p.x - e, p.z)) / (2 * e), gz = (world.floor(p.x, p.z + e) - world.floor(p.x, p.z - e)) / (2 * e);
  if (!(Math.hypot(gx, gz) < B.slopeMax)) gx = gz = 0; // the edge of a step, not a slope
  const n = 1 / Math.hypot(gx, 1, gz), hit = bounce(b, -gx * n, n, -gz * n, depth * n, "floor");
  landed(b, hit, h, ev);
}

function hitHoop(b: Ball, hoop: Hoop, index: number, h: number, lastY: number, ev: BallEvents): void {
  const { p, v } = b, dx = p.x - hoop.x, dy = p.y - hoop.y, dz = p.z - hoop.z;
  if (Math.abs(dx) > 3 || Math.abs(dz) > 3) return;
  const s = Math.sin(hoop.yaw), c = Math.cos(hoop.yaw), x = dx * c - dz * s, z = dx * s + dz * c; // the hoop's own frame
  const off = (nx: number, ny: number, nz: number, depth: number, what: Surface): void => {
    const hit = bounce(b, nx * c + nz * s, ny, nz * c - nx * s, depth, what);
    if (hit > 0) ev.touch?.(what, hit, index);
  };
  const flat = Math.hypot(x, z), was = lastY - hoop.y;
  if (flat < H.ringR) {
    if (was > 0 && dy <= 0) { if (!b.under) ev.made?.(index); b.under = false; }
    else if (was <= 0 && dy > 0) b.under = true;
    if (dy < 0 && dy > -N.drop) { // in the net
      const side = Math.exp(-B.netSide * h);
      v.x *= side; v.z *= side; v.y *= Math.exp(-B.netFall * h);
    }
  }
  // The ring: the closest point on its circle.
  const rx = flat > 1e-9 ? x / flat : 1, rz = flat > 1e-9 ? z / flat : 0, out = flat - H.ringR, d = Math.hypot(out, dy);
  if (d < B.r + H.tube && d > 1e-9) off(rx * out / d, dy / d, rz * out / d, B.r + H.tube - d, "ring");
  // The backboard: the closest point on a box.
  const mid = H.boardH / 2 - H.boardDrop, bz = z + RIG_BACK + H.boardT / 2;
  const qx = x - Math.max(-H.boardW / 2, Math.min(H.boardW / 2, x)), qy = dy - Math.max(mid - H.boardH / 2, Math.min(mid + H.boardH / 2, dy)), qz = bz - Math.max(-H.boardT / 2, Math.min(H.boardT / 2, bz));
  const q = Math.hypot(qx, qy, qz);
  if (q < 1e-9) off(0, 0, bz >= 0 ? 1 : -1, H.boardT / 2 - Math.abs(bz) + B.r, "board"); // its middle is inside: out through the nearer face
  else if (q < B.r) off(qx / q, qy / q, qz / q, B.r - q, "board");
  for (const [a, e, r] of HOOP_BARS) {
    const ux = e.x - a.x, uy = e.y - a.y, uz = e.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * ux + (dy - a.y) * uy + (z - a.z) * uz) / (ux * ux + uy * uy + uz * uz)));
    const px = x - a.x - ux * t, py = dy - a.y - uy * t, pz = z - a.z - uz * t, g = Math.hypot(px, py, pz);
    if (g < B.r + r && g > 1e-9) off(px / g, py / g, pz / g, B.r + r - g, "pole");
  }
}

/** Moves the ball on by h seconds. A fast ball is moved in steps shorter than its radius, so nothing passes through a ring or a board. */
export function stepBall(b: Ball, world: BallWorld, h: number, ev: BallEvents = {}): void {
  const n = Math.max(1, Math.ceil(Math.hypot(b.v.x, b.v.y, b.v.z) * h / (B.r * B.stepShare))), dt = h / n;
  for (let i = 0; i < n; i++) {
    const { p, v } = b, y = p.y;
    p.x += v.x * dt; p.y += v.y * dt - B.gravity * dt * dt / 2; p.z += v.z * dt;
    v.y -= B.gravity * dt;
    world.hoops.forEach((hoop, k) => hitHoop(b, hoop, k, dt, y, ev));
    const wall = world.solid?.(p, B.r);
    if (wall) {
      const flat = wall.y > 0.7, hit = bounce(b, wall.x, wall.y, wall.z, wall.depth, flat ? "floor" : "wall");
      if (flat) landed(b, hit, dt, ev); else if (hit > B.restSpeed) ev.touch?.("wall", hit, -1);
    }
    hitFloor(b, world, dt, ev);
  }
}

/** The velocity that carries a ball from one point to another, a little higher than the flattest arc that gets there, capped at maxSpeed. */
export function shotVelocity(from: V3, to: V3, loft: number, maxSpeed: number): V3 {
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z, d = Math.max(0.05, Math.hypot(dx, dz));
  const angle = Math.min(Math.PI / 4 + Math.atan2(dy, d) / 2 + loft, 1.53);
  const speed = Math.min(maxSpeed, Math.sqrt(B.gravity * d * d / (2 * Math.cos(angle) ** 2 * (d * Math.tan(angle) - dy))));
  const flat = speed * Math.cos(angle) / d;
  return { x: dx * flat, y: speed * Math.sin(angle), z: dz * flat };
}

/** How fast to push a ball down from h over the floor so it bounces back to the same height still rising at back m/s. */
export const dribblePush = (h: number, back: number): number =>
  Math.sqrt(Math.max(0, (back * back + 2 * B.gravity * h) / B.bounce.floor ** 2 - 2 * B.gravity * h));

/** One dribble: touch is the top of the ball's ride on the hand, or null while it is away from it. */
export interface Dribble { top: number | null }

/**
 * A dribbling hand for h seconds, applied to the ball's speed before stepBall. The hand waits at handY; the ball rides up on it, slows, and is pushed
 * back down. at is where the hand wants the ball across the floor, and moving is the body's own velocity.
 */
export function dribbleHand(b: Ball, d: Dribble, handY: number, floorY: number, at: { x: number; z: number }, moving: { x: number; z: number }, h: number): void {
  const D = CONFIG.basketball.dribble, { p, v } = b;
  v.x = moving.x + (at.x - p.x) * D.pull; v.z = moving.z + (at.z - p.z) * D.pull;
  if (d.top === null && p.y >= handY && v.y > 0) d.top = p.y;
  // A bounce that will not make it up to the hand (a step down, a dead spot) is met where it stops rising.
  if (d.top === null && v.y <= 0 && v.y > -B.gravity * h * 3 && p.y > floorY + B.r * 2) d.top = p.y;
  if (d.top === null) return;
  d.top = Math.max(d.top, p.y);
  const push = dribblePush(Math.max(0.1, handY - floorY - B.r), D.returnSpeed), ride = D.returnSpeed ** 2 / (2 * D.cushionAccel);
  if (v.y > 0) v.y -= Math.max(0, D.cushionAccel - B.gravity) * h;
  else v.y -= Math.max(0, push * push / (2 * ride) - B.gravity) * h;
  if (v.y < 0 && (v.y <= -push || p.y < Math.min(handY, d.top) - ride)) { v.y = -push; d.top = null; }
}
