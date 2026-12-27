// Third person camera feel: the point the camera orbits trails the player with a little lag, more vertically than across, and sits
// off to one shoulder. So in a swing the player drops low on the screen on the way down and rises high on the way up, which sells the
// weight, and the crosshair sees past them. Pure math plus one small stateful helper, no engine imports.
import { CONFIG } from "../core/config";

const C = CONFIG.camera, R = C.rig;

/** The camera's near plane: pushed out only for a view in the air and high over the ground. */
export const nearPlane = (inAir: boolean, heightM: number): number => (inAir && heightM > C.airAboveM ? C.airNearM : C.nearM);

/**
 * Eye height wanted in first person. steady: the pose keeps still (a seat, a ride), so the view sits at its eyes. Otherwise the standing
 * height, so a gait's bob stays out of the view, until the pose takes the head well down (a slide, a crawl, knocked over).
 */
export const eyeTarget = (standing: number, posed: number, steady: boolean): number =>
  (steady || standing - posed > C.firstEye.lowM ? Math.max(C.firstEye.minM, posed) : standing);

export interface V3 { x: number; y: number; z: number }

/** A plain copy. Not a spread: an engine vector keeps x, y and z behind getters, which a spread drops. */
const copy = (v: V3): V3 => ({ x: v.x, y: v.y, z: v.z });

/**
 * One axis of the follow point. A first order lag (rate 1/s) chasing a target that moved from `prevTarget` to `target` over dt,
 * solved exactly for a target moving at constant speed. So the lag behind a steady mover settles at speed / rate meters, the same at
 * any frame rate, and a stop eases back to zero lag.
 */
export function followAxis(cur: number, prevTarget: number, target: number, rate: number, dt: number): number {
  if (dt <= 0) return cur;
  const lead = (target - prevTarget) / (rate * dt); // speed / rate: how far a steady chase trails behind
  return target - lead + (cur - prevTarget + lead) * Math.exp(-rate * dt);
}

/** Exponential ease of a value toward a target at `rate` per second. */
export const ease = (cur: number, target: number, rate: number, dt: number): number => target + (cur - target) * Math.exp(-rate * dt);

/** The shoulder offset in meters for a camera at `dist` (no offset when the camera is in the head, full by fullAtDist). */
export function shoulderAt(dist: number, aiming: boolean, aspect: number = R.shoulderAspect): number {
  return (aiming ? R.shoulderAim : R.shoulder) * Math.min(1, Math.max(0, dist / R.shoulderFullDist)) * Math.min(1, aspect / R.shoulderAspect);
}

/** Auto-recenter camera yaw behind a moving ride once the player stops moving the mouse. */
export function recenterYaw(yaw: number, heading: number, speed: number, mouseIdleSec: number, dt: number): number {
  if (dt <= 0 || mouseIdleSec < R.recenterDelay || speed < R.recenterMinSpeed) return yaw;
  const diff = Math.atan2(Math.sin(heading - yaw), Math.cos(heading - yaw));
  return yaw + diff * (1 - Math.exp(-R.recenterRate * dt));
}

/**
 * The trailing point the camera orbits, and the camera distance eased against walls. `weight` 0..1 scales the lag (0 in first
 * person and while zoomed in, so aiming stays exact). A jump further than a frame's motion could explain is a cut: snap.
 */
export class CameraFollow {
  private pos: V3 | null = null;
  private prev: V3 = { x: 0, y: 0, z: 0 };
  private side = 0;
  private dist = -1;

  /** Next follow point for the head at `t`. */
  follow(t: V3, dt: number, weight: number): V3 {
    const p = this.pos, jump = p ? Math.hypot(t.x - this.prev.x, t.y - this.prev.y, t.z - this.prev.z) : Infinity;
    if (!p || jump > R.cutMin + R.cutSpeed * dt) {
      this.pos = copy(t);
    } else {
      p.x = followAxis(p.x, this.prev.x, t.x, R.rateAcross, dt);
      p.z = followAxis(p.z, this.prev.z, t.z, R.rateAcross, dt);
      p.y = followAxis(p.y, this.prev.y, t.y, R.rateUp, dt);
      const lag = Math.hypot(t.x - p.x, t.y - p.y, t.z - p.z);
      if (lag > R.maxLag) { const k = R.maxLag / lag; p.x = t.x + (p.x - t.x) * k; p.y = t.y + (p.y - t.y) * k; p.z = t.z + (p.z - t.z) * k; }
    }
    this.prev = copy(t);
    const w = Math.min(1, Math.max(0, weight)), q = this.pos!;
    return { x: t.x + (q.x - t.x) * w, y: t.y + (q.y - t.y) * w, z: t.z + (q.z - t.z) * w };
  }

  /** Eased shoulder offset toward `target` meters. */
  shoulder(target: number, dt: number): number {
    this.side = ease(this.side, target, R.shoulderRate, dt);
    return this.side;
  }

  /** Camera distance: straight in when a wall cuts it short (never a frame inside it), easing back out once it clears. */
  distance(wanted: number, dt: number): number {
    this.dist = this.dist < 0 || wanted < this.dist ? wanted : ease(this.dist, wanted, R.wallOutRate, dt);
    return this.dist;
  }

  /** Forget the trail (a teleport or a cut to a new view). */
  reset(): void { this.pos = null; this.dist = -1; }
}
