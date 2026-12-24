import { CONFIG } from "../core/config";
import { renderScale, type Tier } from "./qualityMath";

export type Style = "storybook" | "realistic" | "hyper";
export const STYLES: readonly Style[] = ["storybook", "realistic", "hyper"];
const parseStyle = (v: unknown): Style | undefined => STYLES.find((s) => s === v);

/** ?style= beats the saved choice. Phones stay on Storybook, and Hyper needs a tier that runs post-processing. */
export function resolveStyle(url: string | null, saved: unknown, tier: Tier): Style {
  const t = CONFIG.quality.tiers[tier], style = parseStyle(url) ?? parseStyle(saved) ?? "storybook";
  if (t.lite) return "storybook";
  return style === "hyper" && !t.post ? "realistic" : style;
}

export const effectiveRenderScale = (tier: Tier, realistic: boolean): number => {
  const scale = CONFIG.quality.tiers[tier].scaling;
  return realistic ? scale : renderScale(scale, CONFIG.pixel);
};

export type CascadeConfig = typeof CONFIG.realism.shadows | typeof CONFIG.hyper.shadows;
export const shadowCascadeConfig = (tier: Tier, style: Style): CascadeConfig | null =>
  style === "storybook" || !CONFIG.quality.tiers[tier].shadows ? null : style === "hyper" ? CONFIG.hyper.shadows : CONFIG.realism.shadows;

export function wetSurfaceResponse(wet: number, realistic: boolean) {
  const t = CONFIG.realism.textures, w = Math.max(0, Math.min(1, wet));
  return {
    diffuse: 1 - w * CONFIG.weather.wetDarken,
    specular: realistic ? t.drySpecular + w * t.wetSpecularBoost : 0,
    power: t.dryPower + w * (t.wetPower - t.dryPower),
  };
}
