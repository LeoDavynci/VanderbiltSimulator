import { frameGrid, frameOffset } from "../../shared/broadway/frame";
import { lotPoint } from "../../shared/broadway/lots";
import { levelOf } from "../../shared/broadway/slope";
import type { Massing } from "../../shared/buildingSpecs";
import { STRIPS } from "../../shared/strips";
import type { PoolDeck } from "./lake";

// Keep decorative blue roofs and sports courts dry. Only tagged pool shapes use the trim coordinates.
const poolLots = new Map(STRIPS.flatMap(s => s.lots).filter(l =>
  l.ops.some(o => (o.k === "unit" || o.k === "tank") && (o.pool || o.tone === "water"))).map(l => [l.id, l]));

export function buildingPools(mass: Massing | undefined, base: () => number): PoolDeck[] {
  if (!mass) return [];
  const pools = mass.slabs?.some(s => s.tone === "villagePool" || s.tone === "aertsonPool") ? poolDecks(mass, base()) : [];
  const lot = mass.broadway && poolLots.get(mass.broadway);
  if (!lot) return pools;
  const [u0, w0] = frameOffset(lot.frame), grid = frameGrid(lot.frame);
  const floor = base() + (levelOf(lot.id)?.floor ?? 0);
  for (const op of lot.ops) {
    if ((op.k !== "unit" && op.k !== "tank") || (!op.pool && op.tone !== "water")) continue;
    const [a, b] = lotPoint(lot, op.x, op.back), u = u0 + a, w = w0 + b, level = floor + op.y + op.h;
    if (op.k === "tank") pools.push({ grid, level, u: [u], w: [w], radius: op.r });
    else pools.push({ grid, level, u: [u - op.w / 2, u + op.w / 2], w: [w - op.d / 2, w + op.d / 2] });
  }
  return pools;
}

/** Use the same surveyed rectangles and building datum as the roof meshes. Exclude vertical glass panels. */
function poolDecks(mass: Massing, base: number): PoolDeck[] {
  return (mass.slabs ?? []).flatMap(s => (s.tone === "villagePool" || s.tone === "aertsonPool") && !s.only && s.y0 !== undefined
    ? [{ grid: mass.grid, u: s.u, w: s.w, level: base + s.y0 + s.h }] : []);
}
