// Staying on Sir Loin: a balance that wants to fall over, pushed about by the bucking, and held up by leaning the other way. Pure.
import { CONFIG } from "../../core/config";

const B = CONFIG.luckyClub.show.ride;
export interface BullRide { /** -1 to 1, off the side at either end. */ lean: number; speed: number; seconds: number; off: boolean }
export const mount = (): BullRide => ({ lean: 0, speed: 0, seconds: 0, off: false });
/** How hard he tries, 0..1: polite at first. */
export const temper = (seconds: number): number => Math.min(1, B.start + (seconds / B.win) * (1 - B.start));
/** The shove at a moment, -1..1: three swings that never line up the same way twice. seed keeps rides different. */
export const shove = (seconds: number, seed: number): number => 0.5 * Math.sin(seconds * 2.3 + seed) + 0.3 * Math.sin(seconds * 3.7 + seed * 2.1) + 0.2 * Math.sin(seconds * 5.9 + seed * 0.7);
/** steer: -1 for A, 1 for D. */
export function rideOn(r: BullRide, dt: number, steer: number, seed: number, calm = false): BullRide {
  if (r.off || r.seconds >= B.win) return r;
  const t = Math.min(dt, 0.05, B.win - r.seconds), k = temper(r.seconds) * (calm ? 0.6 : 1), speed = (r.speed + (B.tip * r.lean + B.shove * k * shove(r.seconds, seed) + B.steer * steer) * t) * Math.exp(-B.drag * t), lean = r.lean + speed * t;
  return { lean: Math.max(-1, Math.min(1, lean)), speed, seconds: r.seconds + t, off: r.seconds + t < B.win && Math.abs(lean) >= 1 };
}
/** The balance as a line of text for the prompt: a hat sliding along a rail. */
export function rail(lean: number, cells = 13): string { const at = Math.round(((lean + 1) / 2) * (cells - 1)); return Array.from({ length: cells }, (_, i) => (i === at ? "●" : i === (cells - 1) / 2 ? "|" : "·")).join(""); }
/** What they say about it. */
export function verdict(seconds: number, best: number, name = "Sir Loin"): { title: string; body: string } {
  const s = seconds.toFixed(2);
  if (seconds >= B.win) return { title: `${s} seconds!`, body: "You get your deposit back. It was a button." };
  if (seconds > best && best > 0) return { title: `${s} seconds`, body: `A personal best. ${name} has not noticed.` };
  return { title: `Off after ${s} seconds`, body: seconds < 2 ? "He had not started yet." : seconds < 5 ? "The mat has seen worse. Not often." : "So close. The deposit is staying here." };
}
