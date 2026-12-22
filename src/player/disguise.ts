// Pure: admin disguise definitions for posing as the Chancellor or Mr. C. No Babylon imports so Vitest can test it.
import { CONFIG } from "../core/config";
import { cleanDisguise, type Disguise } from "../net/protocol";
import { chancellorParts, type PaintedPart } from "./chancellorShape";
import { mrCParts } from "./mrCShape";

export { cleanDisguise, type Disguise };
export const DISGUISE_IDS = ["chancellor", "mrC"] as const;
export type ActiveDisguise = (typeof DISGUISE_IDS)[number];

export function disguiseName(d: ActiveDisguise): string {
  return d === "chancellor" ? "Chancellor" : "Mr. C";
}

export function disguiseLabel(d: Disguise): string {
  return d === null ? "Me" : disguiseName(d);
}

export function disguiseScale(d: ActiveDisguise): number {
  return d === "chancellor" ? CONFIG.chancellor.heightScale : CONFIG.mrC.heightScale;
}

export function disguiseTagLift(d: ActiveDisguise): number {
  return d === "chancellor" ? CONFIG.chancellor.tagLift : CONFIG.mrC.tagLift;
}

export function disguiseParts(d: ActiveDisguise): PaintedPart[] {
  return d === "chancellor" ? chancellorParts() : mrCParts();
}
