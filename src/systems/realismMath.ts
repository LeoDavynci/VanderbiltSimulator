import { CONFIG } from "../core/config";
import { renderScale, type Tier } from "./qualityMath";

/** "hyper" is shown to players as Realistic. */
export type Style = "storybook" | "hyper";
export const STYLES: readonly Style[] = ["storybook", "hyper"];
// "realistic" is the old middle style: saves and links that name it get today's Realistic
const parseStyle = (v: unknown): Style | undefined => (v === "realistic" ? "hyper" : STYLES.find((s) => s === v));

/** ?style= beats the saved choice. Phones stay on Storybook, and Realistic needs a tier that runs post-processing. */
export function resolveStyle(url: string | null, saved: unknown, tier: Tier): Style {
  const t = CONFIG.quality.tiers[tier], style = parseStyle(url) ?? parseStyle(saved) ?? "storybook";
  return t.lite || !t.post ? "storybook" : style;
}

/** Only admins choose a style. One saved by anyone else, or before that rule, is forgotten. True when there was one. */
export function forgetStyle(settings: { style?: Style; adminStyle?: boolean }, admin = settings.adminStyle === true): boolean {
  if (admin || (settings.style === undefined && settings.adminStyle === undefined)) return false;
  delete settings.style;
  delete settings.adminStyle;
  return true;
}

export const effectiveRenderScale = (tier: Tier, realistic: boolean): number => {
  const scale = CONFIG.quality.tiers[tier].scaling;
  return realistic ? scale : renderScale(scale, CONFIG.pixel);
};

export type CascadeConfig = typeof CONFIG.hyper.shadows;
export const shadowCascadeConfig = (tier: Tier, style: Style): CascadeConfig | null =>
  style === "storybook" || !CONFIG.quality.tiers[tier].shadows ? null : CONFIG.hyper.shadows;

export function wetSurfaceResponse(wet: number, realistic: boolean) {
  const t = CONFIG.realism.textures, w = Math.max(0, Math.min(1, wet));
  return {
    diffuse: 1 - w * CONFIG.weather.wetDarken,
    specular: realistic ? t.drySpecular + w * t.wetSpecularBoost : 0,
    power: t.dryPower + w * (t.wetPower - t.dryPower),
  };
}
