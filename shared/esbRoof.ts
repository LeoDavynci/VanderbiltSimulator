import type { Slab, Tube, Volume } from "./buildingSpecs";
import { box } from "./wallBands";

// Roof plant of the Science and Engineering Building. Positions from the 2026 aerial, moved 1.4 m east because the roof leans west in
// it by that much, and heights from the lidar.
const ROOF = 44, WELL = 40.2;
const steel = "garlandMetal";

/** Round duct with a flanged ring every few metres. */
const duct = (from: Tube["from"], to: Tube["to"], radius = 0.5): Tube => ({ from, to, radius, tone: steel });
/** Upright exhaust fan with a dark mouth. */
const fan = (u: number, w: number, y0: number, y1: number, radius: number): Tube => ({ from: [u, w, y0], to: [u, w, y1], radius, tone: "bakerMetal", mouth: "garlandInside" });

export function esbRoof(): { volumes: Volume[]; slabs: Slab[]; tubes: Tube[] } {
  const slabs: Slab[] = [], tubes: Tube[] = [];
  // Two pairs of cooling towers in the well behind the curved screen, each with four blades in a round cowl.
  for (const w of [-212.9, -203.4]) {
    slabs.push({ u: [-609.5, -605.7], w: [w - 0.1, w + 7.6], y0: WELL + 0.9, h: 4.4, tone: "bakerMetal" }, { u: [-609.2, -606], w: [w + 0.3, w + 7.2], y0: WELL, h: 0.9, tone: "cobble2" });
    for (const c of [w + 1.85, w + 5.6]) {
      tubes.push({ from: [-607.6, c, 45.4], to: [-607.6, c, 46.3], radius: 1.55, tone: steel, mouth: "garlandInside" });
      for (const turn of [10, 70, 130]) slabs.push({ u: [-607.75, -607.45], w: [c - 1.4, c + 1.4], turn, y0: 46.28, h: 0.05, tone: "bakerWhite" });
    }
  }
  // Two air handlers on stands, joined by a pair of pipes that come over from the screen.
  for (const [w0, w1] of [[-191.7, -183.8], [-181.6, -174]] as const) slabs.push(
    { u: [-607, -604.2], w: [w0, w1], y0: 41.1, h: 3, tone: "zerfossUnit" }, { u: [-606.7, -604.5], w: [w0 + 0.3, w1 - 0.3], y0: WELL, h: 0.9, tone: "cobble2" },
    ...[0.25, 0.5, 0.75].map((t): Slab => ({ u: [-607.03, -604.17], w: [w0 + (w1 - w0) * t - 0.03, w0 + (w1 - w0) * t + 0.03], y0: 41.1, h: 3, tone: "cobble2" })));
  for (const [w, end] of [[-183, -188.2], [-182.4, -177.6]] as const) tubes.push(duct([-600.4, w, 44.6], [-605.2, w, 44.6], 0.24), duct([-605.2, w, 44.6], [-605.2, end, 44.6], 0.24), duct([-605.2, end, 44.6], [-605.2, end, 43.9], 0.24));
  // Exhaust ducts across the main roof, each ending in a tall fan.
  tubes.push(
    duct([-615.7, -196, 45.1], [-615.7, -187.2, 45.1]), duct([-615.7, -187.2, 45.1], [-617.2, -185.7, 45.1]), duct([-617.2, -185.7, 45.1], [-623.4, -185.6, 45.1]),
    duct([-615, -182.2, 45.1], [-628, -182, 45.1]), duct([-615, -179.5, 45.1], [-624, -179.3, 45.1]), duct([-615.7, -196, 45.1], [-615.7, -196, ROOF]),
    fan(-623.7, -185.6, ROOF, 47.5, 0.72), fan(-628.2, -182, ROOF, 47.5, 0.72), fan(-624.3, -179.3, ROOF, 47.5, 0.72),
    // The two smaller sets at the 25th Avenue end.
    duct([-612.2, -219.2, 45.2], [-617, -219.2, 45.2]), fan(-617.6, -217.8, ROOF + 0.8, 46.8, 0.6), fan(-619.8, -217.8, ROOF + 0.8, 46.8, 0.6),
    duct([-626, -219.2, 45.3], [-626, -212.4, 45.3]), duct([-626, -212.4, 45.3], [-628.2, -211.4, 45.3]), fan(-629.1, -212.8, ROOF + 0.8, 47, 0.55), fan(-631.1, -212.8, ROOF + 0.8, 47, 0.55),
  );
  for (const u of [-616, -619, -622]) for (const w of [-185.65, -182.1, -179.4]) slabs.push({ u: [u - 0.06, u + 0.06], w: [w - 0.62, w + 0.62], y0: ROOF, h: 1.72, tone: "cobble2" });
  slabs.push({ u: [-632, -628], w: [-212.2, -210.6], y0: ROOF, h: 1.7, tone: "bakerMetal" }, { u: [-620.4, -617], w: [-219.4, -217], y0: ROOF, h: 0.8, tone: "cobble2" },
    { u: [-619.9, -617.2], w: [-197.2, -195.2], y0: ROOF, h: 0.8, tone: "bakerWhite" }, { u: [-612.8, -611.6], w: [-169.9, -168.7], y0: ROOF, h: 0.9, tone: "bakerWhite" });
  // Screened pen round the south-west set.
  for (const [u0, u1, w0, w1] of [[-632.8, -627, -218.1, -217.95], [-632.8, -627, -209.3, -209.15], [-632.8, -632.65, -218.1, -209.15], [-627.15, -627, -218.1, -209.15]] as const) slabs.push({ u: [u0, u1], w: [w0, w1], y0: ROOF, h: 1.9, tone: "zerfossUnit" });
  // East wing: one packaged unit inside a low screen.
  slabs.push({ u: [-618, -610.6], w: [-161, -158.8], y0: 13.4, h: 1.8, tone: "bakerWhite" }, { u: [-615.4, -612.6], w: [-158.8, -157.6], y0: 13.4, h: 1.3, tone: "bakerWhite" });
  for (const [u0, u1, w0, w1] of [[-620.3, -609.5, -156.3, -156.1], [-620.3, -620.1, -162.3, -156.1], [-609.7, -609.5, -162.3, -156.1]] as const) slabs.push({ u: [u0, u1], w: [w0, w1], y0: 13.4, h: 1.2, tone: "stone" });
  return { slabs, tubes, volumes: [box([-633.1, -626.9], [-208, -186.4], 46.6, { y0: ROOF, solidWall: "medCream" })] };
}
