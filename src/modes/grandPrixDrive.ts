import { CONFIG } from "../core/config";
import { lerpAngle } from "../player/fixedStep";
import { grandPrixCourse, grandPrixLandmarks } from "./grandPrixCourse";

const G = CONFIG.grandPrix;
type Point = { x: number; z: number };
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const bearing = (a: Point, b: Point) => Math.atan2(b.x - a.x, b.z - a.z);
const clamp = (x: number) => Math.max(-1, Math.min(1, x));

/** Sample at equal distances so braking, progress and recovery all use meters along the same closed loop. */
function circuit(points: readonly Point[]) {
  const line = [...points, points[0]!], at = [0];
  for (let i = 1; i < line.length; i++) at.push(at[i - 1]! + dist(line[i - 1]!, line[i]!));
  const length = at[points.length]!, n = Math.ceil(length), spacing = length / n;
  let j = 0;
  const path = Array.from({ length: n }, (_, i) => {
    const m = i * spacing;
    while (at[j + 1]! <= m) j++;
    const a = line[j]!, b = line[j + 1]!, t = (m - at[j]!) / (at[j + 1]! - at[j]!);
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
  });
  const point = (i: number) => path[(i + n) % n]!;
  const samples = path.map((p, i) => {
    const a = point(i - G.bendM), b = point(i + G.bendM);
    const bend = lerpAngle(0, bearing(p, b) - bearing(a, p), 1);
    const limit = Math.min(G.maxSpeed, Math.max(G.minCorner, Math.sqrt(G.lateralG * 9.81 * G.bendM / Math.abs(bend))));
    const cue = lerpAngle(0, bearing(p, point(i + G.cueM)) - bearing(point(i - G.bendM), p), 1);
    const turn: -1 | 0 | 1 = cue > G.cueRad ? 1 : cue < -G.cueRad ? -1 : 0;
    return { ...p, yaw: bearing(point(i - 1), point(i + 1)), bend, limit, turn };
  });
  // Ignore brief opposite flicks in a chicane that would flash a key for less than a reaction time.
  for (let i = 0; i < n;) {
    const start = i, turn = samples[i]!.turn;
    while (i < n && samples[i]!.turn === turn) i++;
    if (turn && (i - start) * spacing < G.minCueM) for (let j = start; j < i; j++) samples[j]!.turn = 0;
  }
  // Backward braking pass through the seam too. Anticipate a tightening radius before reaching it.
  for (let k = 2 * n - 1; k >= 0; k--) {
    const p = samples[k % n]!, next = samples[(k + 1) % n]!;
    p.limit = Math.min(p.limit, Math.sqrt(next.limit ** 2 + 2 * G.autoBrake * spacing));
  }
  const landmarks = grandPrixLandmarks.map((p) => {
    let best = 0;
    for (let i = 1; i < n; i++) if (dist(path[i]!, p) < dist(path[best]!, p)) best = i;
    return { name: p.name, m: best * spacing };
  }).sort((a, b) => a.m - b.m);
  return { samples, length, spacing, landmarks };
}

export const circuitLap = circuit(grandPrixCourse);

export function courseAt(m: number, side = 0) {
  const { length, samples, spacing } = circuitLap;
  const f = ((m % length + length) % length) / spacing;
  const i = Math.floor(f), a = samples[i]!, b = samples[(i + 1) % samples.length]!, t = f - i;
  const yaw = lerpAngle(a.yaw, b.yaw, t);
  return {
    x: a.x + (b.x - a.x) * t + Math.cos(yaw) * side, z: a.z + (b.z - a.z) * t - Math.sin(yaw) * side,
    yaw, bend: a.bend + (b.bend - a.bend) * t, limit: a.limit + (b.limit - a.limit) * t, turn: a.turn,
  };
}

export const prixLevels = ["Easy", "Medium", "Hard"] as const;
export type PrixLevel = typeof prixLevels[number];

export interface PrixDrive { m: number; speed: number; side: number; steering: number }
export type PrixKeys = { throttle: boolean; brake: boolean; steer: number };

/** Recover at exactly the same distance with the clock still running. A reset can never buy speed or skip a bend. */
export function gridPosition(from?: PrixDrive): PrixDrive {
  return { m: from?.m ?? 0, speed: Math.min(from?.speed ?? 0, G.recoverySpeed), side: 0, steering: 0 };
}

/** Assisted street racing. The driver picks a line inside the kerbs. Missing a turn costs speed without spinning out. */
export function drivePrix(s: PrixDrive, keys: PrixKeys, dt: number, level: PrixLevel = "Easy"): PrixDrive {
  if (s.m >= circuitLap.length) return s;
  const road = courseAt(s.m);
  const manual = level === "Easy" ? null : G.manual[level];
  const steering = s.steering + (keys.steer - s.steering) * (1 - Math.exp(-(manual?.steerRate ?? G.steerRate) * dt));
  const bend = clamp(road.bend / G.cueRad);
  const grip = Math.min(1, s.speed / G.sweepSpeed);
  let side: number;
  if (!manual) {
    const rate = keys.steer ? G.steerRate : G.centreRate;
    const target = clamp(steering - bend * G.understeer) * G.sideM;
    side = s.side + (target - s.side) * (1 - Math.exp(-rate * dt * grip));
  } else {
    // Pressing a key changes lateral velocity, so short taps set a line. Braking reduces outward drift.
    const drift = manual.drift * bend * Math.min(1, s.speed / road.limit);
    const lateral = (steering - drift) * manual.lateralMps - s.side * manual.centreRate;
    side = clamp((s.side + lateral * dt * grip) / G.sideM) * G.sideM;
  }
  const miss = Math.abs(bend) * (1 - Math.max(0, Math.sign(bend) * steering));
  const wide = Math.abs(side / G.sideM) * (1 - Math.max(0, bend * steering));
  const curb = Math.max(0, Math.abs(side / G.sideM) - G.curbStart) / (1 - G.curbStart);
  const limit = road.limit * (1 - G.cornerLoss * miss - G.edgeLoss * wide - curb * (manual?.curbLoss ?? 0));
  const speed = Math.max(0, keys.brake ? s.speed - G.brake * dt :
    Math.min(s.speed + (keys.throttle ? G.accel : -G.coast) * dt, Math.max(limit, s.speed - G.autoBrake * dt)));
  const m = Math.min(circuitLap.length, s.m + dt * (s.speed + speed) / 2);
  return { m, speed, side, steering };
}
