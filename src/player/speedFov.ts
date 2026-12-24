// Speed field of view: the faster the player moves, the wider the view, with the camera easing in a little at the same time so it
// reads as a gentle dolly zoom. The world fans out and streams past while the player shrinks a bit in frame. Pure math plus a tiny filter.

import { CONFIG } from "../core/config";

export interface SpeedFovTune {
  startSpeed: number; // m/s below which the view never widens (walking pace)
  scale: number; // m/s over which the widening approaches its cap: extra = maxDeg * (1 - exp(-(v - startSpeed) / scale))
  maxDeg: number; // most extra vertical degrees at any speed
  maxTotalDeg: number; // hard ceiling on the final vertical field of view, so the edges never stretch
  dolly: number; // 0 to 1: share of the widening the camera distance makes up for (1 is a full dolly zoom that holds the player's size)
  sampleTau: number; // seconds: low pass on the measured speed, which can flicker a frame at a time against walls and kerbs
  riseSec: number; // spring settle time while speeding up
  fallSec: number; // spring settle time while slowing down, longer so a stop eases out
  teleportSpeed: number; // m/s: a one frame jump above this is a teleport or respawn, not motion
  verticalShare: number; // how much of vertical speed counts (falls and dives feel fast, but less than running)
}

/** Extra vertical degrees the view wants at a filtered speed (m/s). Smooth, monotonic, zero at walking pace and saturating at maxDeg. */
export function speedFovExtra(speed: number, t: SpeedFovTune): number {
  const over = Math.max(0, speed - t.startSpeed);
  if (over <= 0 || t.scale <= 0) return 0;
  // Ease the first metre per second in quadratically, so leaving walking pace has no kink in the curve.
  const soft = over < 1 ? over * over * 0.5 : over - 0.5;
  return t.maxDeg * (1 - Math.exp(-soft / t.scale));
}

/** Final vertical field of view in degrees: base plus extra, held under the ceiling (never below the base). */
export function widenedFov(baseDeg: number, extraDeg: number, t: SpeedFovTune): number {
  return Math.max(baseDeg, Math.min(baseDeg + extraDeg, Math.max(baseDeg, t.maxTotalDeg)));
}

/**
 * Camera distance multiplier for a view widened from baseDeg to fovDeg. A full dolly zoom keeps distance * tan(fov / 2) constant, so the
 * subject holds its size; `dolly` blends between that and no compensation. Always in (0, 1], so the camera only ever eases in.
 */
export function dollyScale(baseDeg: number, fovDeg: number, dolly: number): number {
  const DEG = Math.PI / 180;
  if (fovDeg <= baseDeg) return 1;
  const full = Math.tan((baseDeg * DEG) / 2) / Math.tan((fovDeg * DEG) / 2);
  const k = Math.min(Math.max(dolly, 0), 1);
  return 1 - k * (1 - full);
}

/** Critically damped spring toward target (Game Programming Gems 4, 1.10). Continuous position and velocity, no overshoot. */
export function smoothDamp(cur: number, target: number, vel: number, smoothSec: number, dt: number): { value: number; vel: number } {
  if (dt <= 0) return { value: cur, vel };
  const st = Math.max(1e-4, smoothSec);
  const omega = 2 / st;
  const x = omega * dt;
  const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = cur - target;
  const temp = (vel + omega * change) * dt;
  let nv = (vel - omega * temp) * exp;
  let value = target + (change + temp) * exp;
  if ((target - cur > 0) === (value > target)) { value = target; nv = 0; } // never overshoot
  return { value, vel: nv };
}

/** Measures speed from where the body actually went each frame (so rides, seats, swings and flight all count) and eases the extra degrees. */
export class SpeedFov {
  private last: { x: number; y: number; z: number } | null = null;
  private speed = 0;
  private vel = 0;
  extra = 0; // eased extra degrees, read by the camera

  constructor(private t: SpeedFovTune) {}

  /** Forget the last position, so the next frame after a teleport, a door or the drone measures nothing. */
  reset(snapToZero = false): void {
    this.last = null;
    if (snapToZero) { this.speed = 0; this.extra = 0; this.vel = 0; }
  }

  /** One frame: where the body is now, a scale on the result (0 turns it off smoothly, for zoom or a setting), a scale on the speed
   *  (a squirrel at 7 m/s should feel as quick as a person going much faster), and any extra state degrees (swing, dive, release kick). Returns eased extra degrees. */
  step(x: number, y: number, z: number, dt: number, gain = 1, speedMul = 1, stateDeg = 0): number {
    const t = this.t;
    if (dt > 0 && this.last) {
      const dx = x - this.last.x, dy = y - this.last.y, dz = z - this.last.z;
      const raw = Math.hypot(dx, dz, dy * t.verticalShare) / dt;
      if (raw <= t.teleportSpeed) this.speed += (raw - this.speed) * (1 - Math.exp(-dt / Math.max(1e-4, t.sampleTau)));
    }
    this.last = { x, y, z };
    if (dt <= 0) return this.extra;
    const target = Math.max(speedFovExtra(this.speed * speedMul, t), stateDeg) * Math.min(Math.max(gain, 0), 1);
    const r = smoothDamp(this.extra, target, this.vel, target > this.extra ? t.riseSec : t.fallSec, Math.min(dt, 0.1));
    this.extra = Math.max(0, r.value);
    this.vel = r.vel;
    return this.extra;
  }

  /** Filtered speed in m/s, for debugging and tests. */
  get measured(): number { return this.speed; }
}

const smooth01 = (x: number): number => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

/** Extra FOV degrees driven by movement state: sprinting, swinging speed, dive fall speed, and a fading release kick. */
export function stateFovExtra(o: { swinging: boolean; diving: boolean; speed: number; fallSpeed: number; releaseAge: number; reduceMotion: boolean; sprinting?: boolean }): number {
  const S = CONFIG.camera.swingCam, P = CONFIG.student;
  let deg = 0;
  if (o.sprinting) deg = S.sprintMaxDeg * smooth01((o.speed - P.run) / (P.sprint - P.run));
  if (o.swinging) deg = Math.max(deg, S.swingMaxDeg * smooth01((o.speed - S.swingStartSpeed) / (S.swingFullSpeed - S.swingStartSpeed)));
  if (o.diving) deg = Math.max(deg, S.diveMaxDeg * smooth01((o.fallSpeed - S.diveStartSpeed) / (S.diveFullSpeed - S.diveStartSpeed)));
  if (!o.reduceMotion && o.releaseAge >= 0 && o.releaseAge < S.releaseSec) {
    deg += S.releaseKickDeg * (1 - o.releaseAge / S.releaseSec);
  }
  return deg;
}

/** Target camera roll (radians) while swinging: leans gently toward the anchor side with speed. */
export function swingCamRollRad(swinging: boolean, tilt: 1 | -1, speed: number, reduceMotion: boolean): number {
  if (!swinging || reduceMotion) return 0;
  const S = CONFIG.camera.swingCam;
  return -tilt * (S.rollMaxDeg * Math.PI / 180) * smooth01((speed - S.swingStartSpeed) / (S.swingFullSpeed - S.swingStartSpeed));
}

/** Extra camera distance (m) during a fast swing so the arc feels expansive. */
export function swingPullBack(swinging: boolean, speed: number): number {
  if (!swinging) return 0;
  const S = CONFIG.camera.swingCam;
  return S.pullBackM * smooth01((speed - S.swingStartSpeed) / (S.swingFullSpeed - S.swingStartSpeed));
}
