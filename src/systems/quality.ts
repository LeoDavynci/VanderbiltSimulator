import { effectiveRenderScale, resolveStyle, type Style } from "./realismMath";
import type { Engine } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { PostProcess } from "./postProcess";
import { isTouchDevice } from "../ui/touch";
import { pickTier, resolutionLevel, type Tier } from "./qualityMath";

export const graphicsStyle = (tier: Tier, saved?: Style): Style =>
  resolveStyle(new URLSearchParams(location.search).get("style"), saved, tier);

type Nav = Navigator & { deviceMemory?: number };

/** URL ?q= beats the saved choice, which beats the hardware guess. */
export function resolveTier(saved?: Tier): Tier {
  const n = navigator as Nav;
  return pickTier({ urlParam: new URLSearchParams(location.search).get("q"), saved, cores: n.hardwareConcurrency, memGb: n.deviceMemory, touch: isTouchDevice() });
}

export const tierSettings = (t: Tier): (typeof CONFIG.quality.tiers)[Tier] => CONFIG.quality.tiers[t];

// Live: render resolution and post-process. Needs a reload: shadow map size (Lighting constructor), and LOD and crowd multipliers, which loaders read via tierSettings.
export class Quality {
  constructor(private engine: Engine, private post: PostProcess) {}

  /** resolution: the player's fraction from settings; unset keeps the tier and pixel-look default. */
  apply(t: Tier, resolution: number | undefined, style: Style = "storybook"): void {
    const realistic = style !== "storybook";
    const s = tierSettings(t);
    const level = resolution ? resolutionLevel(resolution) : effectiveRenderScale(t, realistic);
    this.engine.setHardwareScalingLevel(level);
    const canvas = this.engine.getRenderingCanvas();
    if (canvas) canvas.style.imageRendering = !realistic && CONFIG.pixel.enabled && level > 1 ? "pixelated" : "auto"; // hard pixel edges, no blur
    this.post.setEnabled(s.post, style);
  }
}
