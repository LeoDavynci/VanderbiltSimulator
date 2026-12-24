import { CONFIG } from "../core/config";
import type { ModeId } from "../ui/hotbarMath";

// Pure rules for the mode switch animations: which steps a switch plays, how long each waits, how the runner moves through them, and the curves
// the animations follow. Nothing here touches the scene, so all of it is unit tested.
const X = CONFIG.transition;

export type Vehicle = "bike" | "scooter" | "onewheel" | "car";

/** One beat of a switch. Every step is a single clean state change plus an animation, so a step that fails leaves the player in a valid mode. */
export type Step =
  | { kind: "morph"; to: "squirrel" | "human" } // squash and stretch between the student and the squirrel, swapped at the midpoint
  | { kind: "dismount"; vehicle: Vehicle } // step off the ride
  | { kind: "vanish"; vehicle: Vehicle } // the ride left behind goes away (poof, or the car drives off); runs beside the next step
  | { kind: "spawn"; vehicle: Vehicle } // the ride appears (drops in, or pops in)
  | { kind: "mount"; vehicle: Vehicle } // the rider gets on
  | { kind: "launch" } // the drone lifts off and the camera goes to it
  | { kind: "land" } // the camera comes back and the drone sets down
  | { kind: "web"; on: boolean }; // the jump and spin as swing turns on or off

export const isVehicle = (m: ModeId): m is Vehicle => m === "bike" || m === "scooter" || m === "onewheel" || m === "car";

/** The ordered steps that take the player from one mode to another. Always goes through "on foot": whatever you are in ends first, then the new mode begins. */
export function transitionPlan(from: ModeId, to: ModeId): Step[] {
  if (from === to) return [];
  const steps: Step[] = [];
  if (isVehicle(from)) steps.push({ kind: "dismount", vehicle: from }, { kind: "vanish", vehicle: from });
  else if (from === "squirrel") steps.push({ kind: "morph", to: "human" });
  else if (from === "drone") steps.push({ kind: "land" });
  else if (from === "swing") steps.push({ kind: "web", on: false });
  if (isVehicle(to)) steps.push({ kind: "spawn", vehicle: to }, { kind: "mount", vehicle: to });
  else if (to === "squirrel") steps.push({ kind: "morph", to: "squirrel" });
  else if (to === "drone") steps.push({ kind: "launch" });
  else if (to === "swing") steps.push({ kind: "web", on: true });
  return steps;
}

/** Seconds the runner stays on a step before the next one starts. A vanish waits for nothing: it plays while the next step does. */
export function stepSec(step: Step): number {
  switch (step.kind) {
    case "morph": return X.morphSec;
    case "dismount": return X.dismountSec;
    case "vanish": return 0;
    case "spawn": return X.spawnSec;
    case "mount": return step.vehicle === "car" ? X.mountSec + X.carBeamSec : X.mountSec;
    case "launch": return X.droneLaunchSec;
    case "land": return X.droneLandSec;
    case "web": return X.webSec;
  }
}

export const planSec = (steps: readonly Step[]): number => steps.reduce((s, st) => s + stepSec(st), 0);

/** Where the runner is: step index, seconds into it, and whether that step has been started yet. */
export interface Run { index: number; t: number; begun: boolean }
export interface RunEvent { kind: "begin" | "end"; index: number }
export const startRun = (): Run => ({ index: 0, t: 0, begun: false });

/** Advance a run by dt seconds. Returns the new position and every begin and end that happened, in order (a long frame or a zero length step can pass
 * several). The run is finished when index reaches the number of steps. Pure. */
export function advanceRun(run: Run, durations: readonly number[], dt: number): { run: Run; events: RunEvent[] } {
  let { index, t, begun } = run, left = Math.max(0, dt);
  const events: RunEvent[] = [];
  while (index < durations.length) {
    if (!begun) { events.push({ kind: "begin", index }); begun = true; }
    const room = durations[index]! - t;
    if (left < room) { t += left; break; }
    left -= Math.max(0, room);
    events.push({ kind: "end", index });
    index++; t = 0; begun = false;
  }
  return { run: { index, t, begun }, events };
}

// ---- curves. p is 0..1 through a step ----
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
export const smooth = (p: number): number => { const t = clamp01(p); return t * t * (3 - 2 * t); };
export const smoothBetween = (a: number, b: number, p: number): number => smooth((p - a) / (b - a));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const easeOutBack = (p: number): number => { const t = clamp01(p) - 1, c = 1.70158; return 1 + (c + 1) * t * t * t + c * t * t; };
const TINY = 0.02; // a body never shrinks to exactly nothing, which would leave a singular matrix

/** Squash and stretch of a body winking out (out) or popping in (not out): the x and z scale, and the y scale. Out goes flat and wide, then thin and tall,
 * then to nothing; in is the same played backwards, so it overshoots tall before it settles at 1. */
export function morphScale(p: number, out: boolean): { xz: number; y: number } {
  const q = clamp01(out ? p : 1 - p), [sx, sy] = X.squash, [tx, ty] = X.stretch;
  const keys: ReadonlyArray<readonly [number, number, number]> = [[0, 1, 1], [0.35, sx, sy], [0.75, tx, ty], [1, TINY, TINY]];
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1]!, b = keys[i]!;
    if (q <= b[0]) { const k = smooth((q - a[0]) / (b[0] - a[0])); return { xz: lerp(a[1], b[1], k), y: lerp(a[2], b[2], k) }; }
  }
  return { xz: TINY, y: TINY };
}

/** Height above its resting place of something dropped in from `h` meters: falls with gravity for most of the step, then one low bounce. */
export function dropOffset(p: number, h: number, bounce: number = X.bounce): number {
  const q = clamp01(p), fall = 0.72;
  if (q < fall) { const u = q / fall; return h * (1 - u * u); }
  const k = (q - fall) / (1 - fall);
  return 4 * bounce * k * (1 - k);
}

/** Scale of something popping in: from small to full size with a little overshoot. */
export const popScale = (p: number): number => lerp(0.3, 1, easeOutBack(p));

/** A hop: height at p for an arc that peaks at `h`. */
export const hopArc = (p: number, h: number): number => 4 * h * clamp01(p) * (1 - clamp01(p));

/** Drone launch, p 0..1: how fast the props turn (share of full speed) and how high the drone has lifted (meters). The props spin up first, then it rises. */
export function launchState(p: number, lift: number = X.liftHeight): { spin: number; height: number } {
  return { spin: smoothBetween(0, X.spinUp, p), height: lift * smoothBetween(X.spinUp * 0.6, 1, p) };
}

/** Drone landing is the launch played backwards. */
export function landState(p: number, lift: number = X.liftHeight): { spin: number; height: number } { return launchState(1 - clamp01(p), lift); }

/** Yaw offset in radians of the swing flourish spin: turns once (or X.webSpins times), easing in and out. Switching off spins the other way. */
export const webSpinYaw = (p: number, on: boolean): number => (on ? 1 : -1) * Math.PI * 2 * X.webSpins * smooth(p);


/** Drone throw (p 0..1 through the launch): where the drone is in its life. "pocket" it is not out yet, "hand" it is held, "air" it is thrown, then it rests, lifts and the camera zooms. */
const T = X.droneThrow;
export type ThrowPhase = "pocket" | "hand" | "air" | "lift" | "zoom";
export function throwPhase(p: number): ThrowPhase {
  if (p < T.throwEnd * 0.3) return "pocket";
  if (p < T.release) return "hand";
  if (p < T.landAt) return "air";
  return p < T.zoomFrom ? "lift" : "zoom";
}

/** How far through the throw arm animation the player is, 0..1 (done at 1 and after). */
export const throwArm = (p: number): number => clamp01(p / T.throwEnd);

/** The thrown drone, p through the air phase (0 at release, 1 at landing): 0..1 along the path, the loft above the straight line (m), the tumble angle (rad) and its scale (share of full size). */
export function throwFlight(u: number): { along: number; loft: number; tumble: number; scale: number } {
  const k = clamp01(u);
  return { along: k, loft: 4 * T.arc * k * (1 - k), tumble: (1 - k) * Math.PI * 2 * T.tumbles, scale: lerp(T.startScale, 1, easeOutBack(k)) };
}

/** Progress of the camera flying to the drone, 0 before the zoom and 1 when it has arrived. */
export const zoomK = (p: number): number => smoothBetween(T.zoomFrom, 1, p);

/** The share of full launch progress that the lift (props spinning up, rising) sees, so launchState keeps its own 0..1 shape. */
export const liftP = (p: number): number => clamp01((p - T.landAt) / (T.zoomFrom - T.landAt));
