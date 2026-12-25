// GIS planting areas (data/gis/, gitignored) -> public/world/ground.json. Run: npm run build:ground
// Lawns are not exported: the terrain is already green there. The file calls every bed along a wall or walk "Ivy / Groundcover". The 2026 aerial
// (npm run data:aerial, needs ffmpeg) tells the evergreen ones from mulch with shrubs.
import { readFileSync, writeFileSync } from "node:fs";
import { toLocal } from "../../shared/coords";
import { inPlayZone } from "../../shared/playZone";
import { CONFIG } from "../../src/core/config";
import { aerialColor } from "./aerial";
import { thin } from "./thin";
import { inArea, roundRing, isRemovedGroundArea, type GroundArea } from "../../src/world/groundCover";

type Ring = [number, number][];
interface Feature {
  geometry: { type: "Polygon"; coordinates: Ring[] } | { type: "MultiPolygon"; coordinates: Ring[][] } | null;
  properties: { SURFTYPE: string | null; FEATURETYPE: string | null };
}

const KINDS: Record<string, string> = { Mulch: "mulch", Planter: "mulch", Rock: "rock", Gravel: "gravel", Dirt: "dirt", Sand: "sand", "Sports Turf": "turf" };
const BED = { type: "Ivy / Groundcover", within: 0.08, least: 2, step: 0.5, lit: 45, evergreen: 0.25 }; // least: m2, lit: darker pixels are shadow, evergreen: share of green pixels
/** Whether the leaves-off aerial shows green in a bed. */
function evergreen(area: GroundArea): boolean {
  const xs = area.rings[0]!.map((p) => p[0]), zs = area.rings[0]!.map((p) => p[1]);
  let lit = 0, green = 0;
  for (let x = Math.min(...xs); x < Math.max(...xs); x += BED.step) for (let z = Math.min(...zs); z < Math.max(...zs); z += BED.step) {
    const c = inArea(x, z, area) && aerialColor(x, z);
    if (!c || (c[0] + c[1] + c[2]) / 3 < BED.lit) continue;
    lit++;
    if (c[1] > c[0] * 1.01 && c[1] > c[2] * 1.08) green++;
  }
  return lit > 0 && green / lit > BED.evergreen;
}
const areaOf = (r: Ring): number => Math.abs(r.reduce((sum, [x, z], i) => { const [nx, nz] = r[(i + 1) % r.length]!; return sum + x * nz - nx * z; }, 0)) / 2;

const data = JSON.parse(readFileSync("data/gis/vanderbilt_campus_geodata.json", "utf8")) as Record<string, { features: Feature[] }>;
const out: GroundArea[] = [];
// Beds that no longer fit a hand built feature: any area wholly inside one of these grid boxes is left out.
const removed = (ring: Ring) => isRemovedGroundArea(ring, CONFIG.ground.cover.removed);
for (const layer of ["ground_cover", "other_landscape"]) for (const { geometry: g, properties } of data[layer]!.features) {
  const kind = KINDS[properties.SURFTYPE ?? ""], bed = properties.SURFTYPE === BED.type;
  if (!(kind || bed) || !g) continue;
  for (const polygon of g.type === "Polygon" ? [g.coordinates] : g.coordinates) {
    const rings = polygon.map((ring) => ring.slice(0, -1).map(([lon, lat]): [number, number] => {
      const p = toLocal({ lat, lon });
      return [+p.x.toFixed(2), +p.z.toFixed(2)];
    }));
    if (bed) { // keeps its exact outline, which is also the edge of the walks (walks.ts)
      const exact = rings.filter((r) => r.length > 2).map((r) => thin([...r, r[0]!], BED.within).slice(0, -1)).filter((r) => r.length > 2 && areaOf(r) > BED.least);
      if (!exact[0]?.some(([x, z]) => inPlayZone(x, z)) || removed(exact[0])) continue;
      out.push({ kind: evergreen({ kind: "", rings: exact }) ? "ivy" : "mulch", rings: exact, planted: true, open: true });
      continue;
    }
    // The source traces curves every few millimeters, so thin the points.
    const spaced = rings.map((r) => r.filter((p, i) => i === 0 || Math.hypot(p[0] - r[i - 1]![0], p[1] - r[i - 1]![1]) > 0.01)
      .reduce<Ring>((a, p) => { const q = a.at(-1); if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.9) a.push(p); return a; }, [])).filter((r) => r.length >= 3);
    if (!spaced[0]?.some(([x, z]) => inPlayZone(x, z)) || removed(spaced[0])) continue;
    const { step, reach } = CONFIG.ground.cover.round;
    const shaped = CONFIG.ground.cover.soft.includes(kind!) ? spaced.map((r) => roundRing(r, step, reach)) : spaced;
    // Tree rings stay bare mulch around the trunk, every other mulch bed gets shrubs.
    out.push({ kind: kind!, rings: shaped, ...(kind === "mulch" && properties.FEATURETYPE !== "Circular Tree Bed" ? { planted: true as const } : {}) });
  }
}
writeFileSync("public/world/ground.json", JSON.stringify(out));
console.log(`${out.length} ground areas written, ${out.filter((a) => a.open).length} open beds, ${out.filter((a) => a.kind === "ivy").length} evergreen`);
