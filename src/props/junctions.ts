// Pure: what a junction shows a driver or walker at a moment. The junctions come from public/world/roads.json; the timing follows Metro Nashville's
// signal timing policy (2010), since the real plan of each light is not public. Every light runs off the shared clock, so a room sees the same one.
import type { Arm, Junction } from "../../shared/roads";
import { CONFIG } from "../core/config";

const J = CONFIG.junctions;
const FT = 3.28084, MPH = 1.46667; // feet in a meter, feet per second in a mile per hour
export type Light = "green" | "yellow" | "red";
export type Walk = "walk" | "hurry" | "stop";

/** A stretch of the cycle that serves one street: its left turns alone, or its through traffic with the walkers beside it. Seconds. */
export interface Phase { side: 0 | 1; left: boolean; start: number; green: number; yellow: number; red: number; walk: number }
export interface Plan { cycle: number; offset: number; phases: Phase[] }
/** A junction with its timing worked out. plan is null where there is no light. */
export interface Crossing extends Junction { plan: Plan | null }

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
export const turnBetween = (from: number, to: number): number => wrap(to - from);
/** Smallest angle between two lines (not directions). */
const lineAngle = (a: number, b: number): number => Math.abs(wrap(2 * (a - b))) / 2;
/** 0 for the main street, 1 for the one across it. */
export const sideOf = (j: Junction, yaw: number): 0 | 1 => (lineAngle(yaw, j.axis) < Math.PI / 4 ? 0 : 1);
const clamp = (v: number, [lo, hi]: readonly [number, number]): number => Math.min(hi, Math.max(lo, v));
const total = (p: Phase): number => p.green + p.yellow + p.red;

/** Yellow and all red for an approach: time to react and brake, then time to clear the junction, rounded up together to half a second. */
export function clearance(mph: number, widthM: number): { yellow: number; red: number } {
  const v = mph * MPH, yellow = clamp(J.reactSec + v / (2 * J.decelFt), J.yellowRange), red = clamp((widthM * FT + J.carFt) / v, J.redRange);
  return { yellow, red: Math.ceil((yellow + red) * 2) / 2 - yellow };
}

/** Seconds a walker needs to cross a road this wide after the walk sign goes. */
export const walkSec = (widthM: number): number => (widthM * FT) / J.walkFt;

function planOf(j: Junction): Plan {
  const phases: Phase[] = [];
  let at = 0;
  const push = (p: Omit<Phase, "start">): void => { phases.push({ ...p, start: at }); at += total({ ...p, start: 0 }); };
  for (const side of [0, 1] as const) {
    const arms = j.arms.filter((a) => sideOf(j, a.yaw) === side), across = j.arms.filter((a) => sideOf(j, a.yaw) !== side);
    if (!arms.length) continue;
    const { yellow, red } = clearance(Math.max(...arms.map((a) => a.mph)), Math.max(...arms.map((a) => a.line)) * 2);
    // Turning left on its own green only helps against traffic coming the other way.
    if (arms.length > 1 && arms.some((a) => a.left > 0)) push({ side, left: true, green: J.leftSec, yellow, red, walk: 0 });
    // Walkers going this way cross the other street; when nobody drives in from it, its lanes are still there to cross.
    const cross = walkSec(2 * Math.max(J.minCross, ...across.map((a) => a.half)));
    const green = Math.max(side ? J.sideGreen : J.mainGreen, J.walkMin + cross);
    push({ side, left: false, green, yellow, red, walk: green - cross });
  }
  return { cycle: at, offset: 0, phases };
}

/** Works out every light. Lights along one street share a cycle and turn green one after another at the speed limit, so a driver keeps rolling.
 * The city publishes no plan, so that wave is an estimate. */
export function planJunctions(list: readonly Junction[]): Crossing[] {
  const out = list.map((j): Crossing => ({ ...j, plan: j.control === "signal" ? planOf(j) : null }));
  const streets = new Map<string, Crossing[]>();
  for (const j of out) if (j.plan) { const main = j.arms.find((a) => sideOf(j, a.yaw) === 0)?.name ?? j.name; streets.set(main, [...streets.get(main) ?? [], j]); }
  for (const group of streets.values()) {
    const cycle = Math.max(...group.map((j) => j.plan!.cycle)), sx = Math.sin(group[0]!.axis), sz = Math.cos(group[0]!.axis);
    for (const j of group) {
      const p = j.plan!, spare = cycle - p.cycle, main = p.phases.find((q) => q.side === 0 && !q.left) ?? p.phases[0]!;
      main.green += spare; // the main street keeps the time nobody else needs
      main.walk += spare;
      for (const q of p.phases) if (q.start > main.start) q.start += spare;
      p.cycle = cycle;
      const v = Math.max(...j.arms.map((a) => a.mph)) * MPH / FT;
      p.offset = (j.x * sx + j.z * sz) / v - main.start;
    }
  }
  return out;
}

const phaseAt = (plan: Plan, t: number): { p: Phase; into: number } => {
  const s = (((t - plan.offset) % plan.cycle) + plan.cycle) % plan.cycle, p = plan.phases.find((q) => s < q.start + total(q)) ?? plan.phases[plan.phases.length - 1]!;
  return { p, into: s - p.start };
};
const shows = (p: Phase, into: number): Light => (into < p.green ? "green" : into < p.green + p.yellow ? "yellow" : "red");

/** The light a driver on this arm sees at time t. left: the arrow over the left turn lane. */
export function lightFor(j: Crossing, arm: Arm, t: number, left = false): Light {
  if (!j.plan) return "green";
  const { p, into } = phaseAt(j.plan, t);
  if (p.side !== sideOf(j, arm.yaw)) return "red";
  const alone = j.plan.phases.some((q) => q.side === p.side && q.left);
  if (!left || !alone) return p.left ? "red" : shows(p, into);
  if (p.left) return shows(p, into);
  return arm.left > 1 ? "red" : shows(p, into); // two left lanes turn on the arrow only; one may also go when the way is clear
}

/** What the walk signal shows someone crossing with heading yaw. */
export function walkFor(j: Crossing, yaw: number, t: number): Walk {
  if (!j.plan) return "walk";
  const { p, into } = phaseAt(j.plan, t);
  if (p.left || p.side !== sideOf(j, yaw) || into >= p.green) return "stop";
  return into < p.walk ? "walk" : "hurry";
}

/** The stop line just ahead of a car, if any: which junction and arm, and how far to it. A car up to a meter past still counts as at it. */
export function stopLine<T extends Junction>(list: readonly T[], car: { x: number; z: number; yaw: number }, reach: number): { j: T; arm: Arm; gap: number } | null {
  for (const j of list) {
    const dx = j.x - car.x, dz = j.z - car.z;
    if (Math.abs(dx) > j.radius + reach + J.wander || Math.abs(dz) > j.radius + reach + J.wander) continue;
    for (const arm of j.arms) {
      if (Math.abs(turnBetween(arm.yaw, car.yaw)) > J.armAngle) continue;
      const s = Math.sin(arm.yaw), c = Math.cos(arm.yaw), gap = dx * s + dz * c - arm.line - J.nose;
      if (gap > -1 && gap < reach && Math.abs(dx * c - dz * s) < arm.half + J.wander) return { j, arm, gap };
    }
  }
  return null;
}
