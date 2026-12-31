// How strong each part of the tipsy screen effect is at a level from 0 to 1. Each starts at its own level and is full at 1, so a few cups give a colour fringe, a dark ring closing in and stronger colours, and the last ones add the warp, the colour drift and the double image.
import { CONFIG } from "../core/config";

const T = CONFIG.beerPong.tipsy.trip;

const ramp = (level: number, from: number): number => {
  const k = Math.min(1, Math.max(0, (level - from) / (1 - from)));
  return k * (2 - k); // eases out, so each part shows as soon as it starts
};

export interface Trip { fringe: number; warp: number; hue: number; ghost: number; vignette: number; pop: number }

export function tripAt(level: number): Trip {
  return {
    fringe: ramp(level, T.fringe.from) * T.fringe.max,
    warp: ramp(level, T.warp.from) * T.warp.max,
    hue: ramp(level, T.hue.from) * T.hue.max,
    ghost: ramp(level, T.ghost.from) * T.ghost.max,
    vignette: ramp(level, T.vignette.from) * T.vignette.max,
    pop: ramp(level, T.pop.from) * T.pop.max,
  };
}

const B = CONFIG.beerPong.tipsy.blink;
const along = (level: number): number => Math.min(1, (level - B.from) / (1 - B.from));

/** Seconds until the next blink, Infinity while not tipsy enough. r, r2: random numbers from 0 to 1, so the gaps are uneven and now and then two blinks come together. */
export function blinkGap(level: number, r: number, r2: number): number {
  if (level < B.from) return Infinity;
  if (r2 < B.twice) return 0.15 + 0.25 * r;
  const k = along(level);
  return (B.everySec[0] + (B.everySec[1] - B.everySec[0]) * k) * (0.3 + 1.4 * r);
}

/** How far a blink closes the eyelids, 0 to 1, varying with r from 0 to 1. */
export function blinkDepth(level: number, r: number): number {
  const k = Math.max(0, along(level));
  return (B.shut[0] + (B.shut[1] - B.shut[0]) * k) * (0.75 + 0.25 * r);
}

/** How shut the eyelids are t seconds into a blink that closes them depth of the way. */
export function blinkShut(t: number, depth: number): number {
  return t >= 0 && t < B.sec ? Math.sin((Math.PI * t) / B.sec) * depth : 0;
}
