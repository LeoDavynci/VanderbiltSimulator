// Where the football game's camera goes, and the way from the frame of a play to the field in the world. Pure: no engine imports.
// Three frames: the play's (x to the offense's right, z the way it attacks), the ground's (e east of the middle of the field, n north of the south goal line,
// yaw 0 north and positive toward the east) and the world's. The camera moves on the ground, so it stays where it is when a play in the other direction begins.
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { FIELD_YARDS, YARD } from "./footballTypes";

const V = CONFIG.football.view, F = CONFIG.stadium.field, K = CONFIG.fieldGoal;
const TAU = Math.PI * 2;
export const FIELD_M = FIELD_YARDS * YARD;
/** Yaw of ground north in the world. */
export const FIELD_YAW = K.grid * Math.PI / 180;
/** From the goal line to the posts. */
export const POSTS_M = F.uEnd - F.goalEnd;

export type Heading = 1 | -1;
export interface Flat { readonly x: number; readonly z: number }
export interface Ground { readonly e: number; readonly n: number }
export interface Point { readonly x: number; readonly y: number; readonly z: number }

const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const wrap = (a: number): number => a - TAU * Math.round(a / TAU);

export const toGround = (h: Heading, p: Flat): Ground => (h > 0 ? { e: p.x, n: p.z } : { e: -p.x, n: FIELD_M - p.z });
export const toPlay = (h: Heading, g: Ground): Flat => (h > 0 ? { x: g.e, z: g.n } : { x: -g.e, z: FIELD_M - g.n });
/** A yaw of the play on the ground, and the other way: half a turn both times. */
export const turned = (h: Heading, yaw: number): number => (h > 0 ? yaw : wrap(yaw + Math.PI));
export function groundWorld(g: Ground): Flat {
  const [x, z] = gridPoint(K.grid, F.goalStart + g.n, (F.wWest + F.wEast) / 2 + g.e);
  return { x, z };
}

/** What the camera needs to know of a moment. All places in the frame of the play. */
export interface ViewNow {
  readonly scene: "set" | "play" | "rest" | "kick"; // set: from the call until the ball is thrown or run, on defense only until the snap. rest: after the whistle
  readonly attack: boolean; // your side snaps the ball
  readonly spot: Flat; // where the ball is snapped or kicked from
  readonly me: Flat; // whom you play
  readonly ball: Point;
  readonly land: Flat | null; // where a pass in the air comes down
  readonly men: readonly Flat[]; // the three wide receivers
  readonly deep: number; // z of the man furthest back on offense
}
/** The camera stands dist behind the focus and height over the turf, and looks at the focus, which is y over the turf. yaw 0 looks the way the offense goes. */
export interface Shot { readonly x: number; readonly z: number; readonly y: number; readonly yaw: number; readonly dist: number; readonly height: number }

/** How far from the line the camera has to be to see so many meters to each side of its middle. */
export const fitDistance = (half: number, aspect: number): number => half / (Math.tan(V.fovDeg * Math.PI / 360) * aspect);

export function shotOf(v: ViewNow, aspect: number): Shot {
  const s = v.attack ? 1 : -1, yaw = v.attack ? 0 : Math.PI; // the same way through the whole play, so W always means the same
  if (v.scene === "kick") {
    const K = V.kick, dz = FIELD_M + POSTS_M - v.spot.z, look = Math.atan2(-v.spot.x, dz) - K.aside; // from a step to the right, since he runs up on the left
    return { x: v.spot.x + Math.sin(look) * K.ahead, z: v.spot.z + Math.cos(look) * K.ahead, y: clamp(v.ball.y * K.rise, K.lookY, K.lookMaxY), yaw: look, dist: K.back + K.ahead, height: K.height };
  }
  if (v.scene === "rest") return { x: v.ball.x * V.rest.center, z: v.ball.z, y: V.lookY + Math.min(V.rest.lookMaxY, v.ball.y * V.rest.rise), yaw, dist: V.rest.dist, height: V.rest.height };
  const xs = v.men.map((p) => p.x), left = Math.min(...xs), right = Math.max(...xs);
  if (v.scene === "set" && v.attack) { // everyone who can catch it is in the picture, and whoever stands behind the line is nearer
    const S = V.set, x = lerp((left + right) / 2, v.me.x, S.follow), back = Math.max(...v.men.map((p) => fitDistance(Math.abs(p.x - x) + S.margin, aspect) + Math.max(0, v.spot.z - p.z)), v.spot.z - v.deep + S.behind);
    const ahead = S.ahead - (v.me.z - v.deep) * S.follow; // tilt down a little for a back lined up behind the quarterback
    return { x, z: v.spot.z + ahead, y: S.lookY, yaw, dist: back + ahead, height: S.height };
  }
  if (v.scene === "set") { // all of them and your own man, from behind the defense
    const S = V.set, deep = v.me.z - v.spot.z, extra = deep / fitDistance(1, aspect); // the view is narrower at your defender than at the line
    const lo = Math.min(left, v.me.x - extra), hi = Math.max(right, v.me.x + extra), mid = (lo + hi) / 2;
    const back = Math.max(fitDistance((hi - lo) / 2 + S.marginD, aspect), deep + S.behindD);
    return { x: mid, z: v.spot.z - S.ahead, y: V.lookY, yaw, dist: back + S.ahead, height: S.height };
  }
  // Behind whoever is further back, you or the ball, with both in view.
  const C = V.chase, to = v.land && s * v.land.z < s * v.me.z ? v.land : v.ball, far = v.land ?? v.ball;
  const a = s * v.me.z, b = s * to.z, c = s * far.z, front = Math.max(a, b, Math.min(c, a + C.farMax)), back = Math.min(a, b) - C.behind - C.back * (front - Math.min(a, b)), focus = lerp(Math.min(a, b), front, C.lead) + C.ahead;
  const spread = Math.abs(v.me.x - to.x), need = fitDistance(spread / 2 + C.margin, aspect) - (Math.min(a, b) - back), pull = clamp(need, 0, C.pullMax), deep = front - Math.min(a, b);
  return { x: lerp(v.me.x, to.x, 0.5), z: s * focus, y: V.lookY, yaw, dist: focus - back + pull, height: Math.min(C.heightMax, C.height + C.rise * (deep + pull)) };
}

/** The camera as it moves: a shot on the ground, eased. */
export interface Rig { e: number; n: number; y: number; yaw: number; dist: number; height: number; lookYaw: number; lookPitch: number; shake: number; t: number }
export const newRig = (): Rig => ({ e: 0, n: 0, y: 0, yaw: 0, dist: 1, height: 1, lookYaw: 0, lookPitch: 0, shake: 0, t: 0 });

/** One frame toward a shot. cut: be there at once, which only happens between plays. calm: "Reduce camera motion", which holds the zoom, the height and the direction still. */
export function moveRig(r: Rig, shot: Shot, h: Heading, dt: number, cut: boolean, calm: boolean): void {
  const g = toGround(h, shot), yaw = turned(h, shot.yaw), k = (rate: number): number => (cut ? 1 : 1 - Math.exp(-rate * dt));
  let de = (g.e - r.e) * k(calm ? V.calmRate : V.rate), dn = (g.n - r.n) * k(calm ? V.calmRate : V.rate);
  const far = Math.hypot(de, dn), most = V.maxSpeed * dt;
  if (!cut && far > most) { de *= most / far; dn *= most / far; }
  r.e += de; r.n += dn;
  if (cut || !calm) {
    r.yaw = wrap(r.yaw + wrap(yaw - r.yaw) * k(V.turnRate));
    r.dist += (shot.dist - r.dist) * k(V.zoomRate);
    r.height += (shot.height - r.height) * k(V.zoomRate);
  }
  r.y += (shot.y - r.y) * k(calm ? V.calmRate : V.zoomRate);
  const back = Math.exp(-V.look.homeRate * dt);
  r.lookYaw *= back; r.lookPitch *= back;
  r.shake = calm ? 0 : r.shake * Math.exp(-V.shake.fade * dt);
  r.t += dt;
}
/** A small look around with the mouse. It drifts back by itself. */
export function lookRig(r: Rig, yaw: number, pitch: number): void {
  const L = V.look;
  r.lookYaw = clamp(r.lookYaw + yaw, -L.yaw, L.yaw); r.lookPitch = clamp(r.lookPitch + pitch, -L.pitch, L.pitch);
}

export interface Eye { readonly pos: Point; readonly at: Point; readonly fov: number } // x is e, z is n, y over the turf. fov: degrees
/** Where the camera is and what it looks at, kept out of the stands and the turf and in front of the goalposts. Where there is no room to stand back it opens up instead, so as much is in the picture. */
export function eyeOf(r: Rig): Eye {
  const B = V.bounds, yaw = r.yaw + r.lookYaw, up = r.height + r.dist * Math.tan(-r.lookPitch);
  const e = r.e - Math.sin(yaw) * r.dist, n = r.n - Math.cos(yaw) * r.dist, ce = clamp(e, -B.side, B.side), cn = clamp(n, B.south, B.north);
  const lost = Math.hypot(e - ce, n - cn), S = V.shake; // pushed in: a little higher, to see the same over the men in front
  const jolt = r.shake * Math.sin(r.t * S.rate), jog = r.shake * Math.cos(r.t * S.rate * 1.3) * 0.6;
  const flat = Math.hypot(r.e - ce, r.n - cn), wide = lost > 0 ? Math.max(1, (r.dist - B.near) / Math.max(1, flat - B.near)) : 1;
  const fov = Math.min(V.fovMax, 2 * Math.atan(Math.tan(V.fovDeg * Math.PI / 360) * wide) * 180 / Math.PI);
  return { fov, pos: { x: ce + jog, y: Math.max(B.low, Math.min(B.high, up + Math.min(B.liftMax, lost * B.lift)) + jolt), z: cn }, at: { x: r.e, y: r.y, z: r.n } };
}

/** Where a point shows in a window of w by h pixels. behind: it is behind the camera, and x and y point away from it. */
export function onScreen(eye: Eye, p: Point, w: number, h: number): { x: number; y: number; behind: boolean } {
  const fx = eye.at.x - eye.pos.x, fy = eye.at.y - eye.pos.y, fz = eye.at.z - eye.pos.z, flat = Math.hypot(fx, fz) || 1e-6, len = Math.hypot(flat, fy);
  const dx = p.x - eye.pos.x, dy = p.y - eye.pos.y, dz = p.z - eye.pos.z;
  const depth = (dx * fx + dy * fy + dz * fz) / len, right = (dx * fz - dz * fx) / flat, up = (dy * flat - (dx * fx + dz * fz) * fy / flat) / len;
  const d = Math.max(0.05, Math.abs(depth)), k = h / 2 / Math.tan(eye.fov * Math.PI / 360) / d;
  return { x: w / 2 + right * k, y: h / 2 - up * k, behind: depth <= 0.05 };
}

/** Keys to a direction on the field: right and forward as the camera sees them. Length 0 to 1, in the frame of the play. */
export function steer(right: number, forward: number, camYaw: number, h: Heading): { mx: number; mz: number } {
  const len = Math.max(1, Math.hypot(right, forward)), a = turned(h, camYaw), s = Math.sin(a), c = Math.cos(a);
  return { mx: (right * c + forward * s) / len, mz: (forward * c - right * s) / len };
}
