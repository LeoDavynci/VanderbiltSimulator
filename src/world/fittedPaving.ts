// Pure: the ground level paving of the building fits, handed to the public ground layer so walks and plazas are one surface: one height, no overlap,
// and still there once a building's own detail is dropped in the distance. Raised decks and planted garden ground stay with their building.
import type { GroundPaint, Pavement } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import type { SpecJson } from "./buildings";
import type { PathJson } from "./paths";

/** Kinds of the ground layer that come from a fit: "fitted:<color>" is drawn there, "laid" is only kept clear for the building's own stones. */
export const FITTED = "fitted:", LAID = "laid";

/** Paving the building draws stone by stone. */
const LAID_TONES = ["promenade", "promenadeBorder", "terraceBrick", "yardBrick", "redBrick", "whiteBrick", "flagstone"] as const;
type LaidPavement = Pavement & { tone: (typeof LAID_TONES)[number] };
export const isLaid = (p: Pavement): p is LaidPavement => (LAID_TONES as readonly string[]).includes(p.tone);
export const laidStyle = ({ tone }: LaidPavement) => CONFIG.massing.collegiate[tone === "flagstone" ? "pavers" : tone];

/** Paving that lies on the terrain, so it belongs to the ground layer. Planted garden ground lies there too, but the building draws it. */
export const onGround = (p: Pavement): boolean => p.y === undefined && !p.foundation && !(p.tone in CONFIG.massing.garden.lift);

/** Painted lots, courts and beds that cover the ground, not the lines on them. The building draws both. */
export const isBase = ({ layer, paved }: GroundPaint): boolean => layer === 0 || !!paved;

export function fittedPaving(specs: Iterable<SpecJson>): PathJson[] {
  const out: PathJson[] = [];
  for (const { id, recipe, massing } of specs) {
    if (!massing) continue;
    const concrete = recipe?.startsWith("greek-") ? "concrete" : "sidewalk";
    for (const walk of massing.walks ?? [])
      out.push({ id: `${id}#walk${out.length}`, kind: concrete, width: walk.width, points: walk.points.map(([u, w]) => gridPoint(massing.grid, u, w)) });
    for (const paint of massing.groundPaint ?? [])
      if (isBase(paint)) out.push({ id: `${id}#paint${out.length}`, kind: LAID, width: 0, area: true, points: paint.points.map(([u, w]) => gridPoint(massing.grid, u, w)) });
    for (const p of massing.pavements ?? []) {
      if (p.y !== undefined || p.foundation) continue;
      const plain = p.tone === "patio" || p.tone === "paving"; // poured concrete matches the walk it meets
      out.push({ id: `${id}#paving${out.length}`, kind: isLaid(p) || !onGround(p) ? LAID : FITTED + (plain ? concrete : p.tone), width: 0, area: true, points: p.points.map(([u, w]) => gridPoint(massing.grid, u, w)) });
    }
  }
  return out;
}

/** Roads whose asphalt runs on through fitted paving. The other drives cross a plaza on the plaza's own stone or concrete. */
export const STREET = "street";
export const isStreet = (p: { id?: string; kind: string; width: number; area?: boolean }): boolean =>
  p.kind === "road" && !p.area && (p.width >= CONFIG.paths.streetWidth || CONFIG.paths.asphaltDrives.includes(p.id ?? ""));

/** Color of a "fitted:" surface: a ground color, or the tone the fit asked for. */
export function fittedColor(kind: string): readonly [number, number, number] {
  const name = kind.slice(FITTED.length);
  if (name === "sidewalk" || name === "concrete") return CONFIG.paths.colors[name]!; // "plaza" is also a ground color, but a fit means its brick
  const [r, g, b] = CONFIG.massing.tones[name as keyof typeof CONFIG.massing.tones];
  return [r, g, b];
}
