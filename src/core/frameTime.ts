// Pure frame timing: a smoothed time step and frame pacing for a frame rate cap. The render loop in game.ts uses these.
import { CONFIG } from "./config";

const F = CONFIG.frame;

/**
 * The time step for this frame, in seconds. Small wobbles in the browser's frame timing are averaged out (each frame moves
 * smoothRate of the way toward the measured time), so motion and the camera do not stutter. A real change in frame rate, more
 * than jumpFrac away from the current step, is taken at once. Capped at maxDt so a tab switch does not teleport anything.
 */
export function smoothDt(prev: number, raw: number): number {
  const d = Math.min(Math.max(raw, 0), F.maxDt);
  if (prev <= 0 || Math.abs(d - prev) >= F.jumpFrac * prev) return d;
  return prev + (d - prev) * F.smoothRate;
}

/** The frame cap to use: idleFps while the window is not the one in use (hidden or unfocused), else the player's cap. Never faster than the player's own cap. */
export const effectiveCap = (userCap: number, idle: boolean): number => (idle ? (userCap > 0 ? Math.min(userCap, F.idleFps) : F.idleFps) : userCap);

/** When the screen refresh this animation frame belongs to began, ms. The callback itself starts late by a varying amount after a busy frame, which would read as stutter. */
export const refreshTime = (): number => Number(document.timeline?.currentTime ?? performance.now());

/**
 * Whether to draw now, sinceMs after the last drawn frame, for a cap of capFps (0 means uncapped). It counts from the refresh the last
 * frame was really drawn on and never makes up for a late one, so frames stay a whole number of refreshes apart: a quick frame shown
 * early and the next one late is what stutters. The rate is the screen's own divided evenly, so a 75 Hz screen capped at 60 runs at 75.
 */
export const frameDue = (sinceMs: number, capFps: number): boolean => !capFps || sinceMs >= (1000 / capFps) * F.paceEarliest;
