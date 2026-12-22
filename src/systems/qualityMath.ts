// Pure quality tier picking. The browser reads happen in systems/quality.ts.
import { CONFIG } from "../core/config";

export type Tier = "mobile" | "low" | "medium" | "high";
export const TIERS: readonly Tier[] = ["mobile", "low", "medium", "high"];
const Q = CONFIG.quality;

/** Hardware scaling level: the tier's own, or the pixel look's coarser one when on. */
/** Hardware scaling level for a resolution fraction (1 = native, 0.5 = half width and height), clamped so the picture never gets absurdly coarse. */
export const resolutionLevel = (fraction: number): number => Math.min(4, Math.max(1, 1 / Math.max(0.01, fraction)));

export const renderScale = (tierScaling: number, pixel: { enabled: boolean; level: number }): number => (pixel.enabled ? Math.max(tierScaling, pixel.level) : tierScaling);

export const parseTier = (v: unknown): Tier | null => (typeof v === "string" && (TIERS as readonly string[]).includes(v) ? (v as Tier) : null);

export const defaultRenderDistance = (t: Tier): number => CONFIG.quality.tiers[t].renderDistance;

/** URL override beats the saved choice, which beats the hardware guess. Unknown memory is not held against the machine. */
export function pickTier(o: { urlParam?: string | null; saved?: string | null; cores?: number; memGb?: number; touch?: boolean }): Tier {
  const forced = parseTier(o.urlParam) ?? parseTier(o.saved);
  if (forced) return forced;
  if (o.touch) return "mobile";
  const cores = o.cores ?? Q.highCores, mem = o.memGb ?? Q.highMemGb;
  if (cores <= Q.lowCores || mem <= Q.lowMemGb) return "low";
  if (cores >= Q.highCores && mem >= Q.highMemGb) return "high";
  return "medium";
}
