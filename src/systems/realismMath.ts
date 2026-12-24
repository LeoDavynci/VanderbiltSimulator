import { CONFIG } from "../core/config";
import { renderScale, type Tier } from "./qualityMath";

export function resolveRealistic(url: string | null, saved?: boolean, lite = false): boolean {
  return !lite && (url === "1" || (url !== "0" && saved === true));
}

export const effectiveRenderScale = (tier: Tier, realistic: boolean): number => {
  const scale = CONFIG.quality.tiers[tier].scaling;
  return realistic ? scale : renderScale(scale, CONFIG.pixel);
};

export const shadowCascadeConfig = (tier: Tier, realistic: boolean) =>
  realistic && CONFIG.quality.tiers[tier].shadows ? CONFIG.realism.shadows : null;

export function wetSurfaceResponse(wet: number, realistic: boolean) {
  const t = CONFIG.realism.textures, w = Math.max(0, Math.min(1, wet));
  return {
    diffuse: 1 - w * CONFIG.weather.wetDarken,
    specular: realistic ? t.drySpecular + w * t.wetSpecularBoost : 0,
    power: t.dryPower + w * (t.wetPower - t.dryPower),
  };
}
