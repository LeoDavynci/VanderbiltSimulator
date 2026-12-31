// Pure: what the ground under a tree trunk or a bench is used for. The tree build moves things off it (tools/build/settle.ts) and a unit test keeps it that way.
import { GROUND_USE_HEAD_M } from "../../shared/specRegions";
import type { Massing } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { cellKey, cellLists } from "./cellLists";
import { massingKeepOuts } from "./massingKeepOut";
import { buildSegIndex, clearance, pointInPolygon, type PathLike, type Pt } from "./streetProps";

/** wall: a deck, porch, planter or low wall of a fit. */
export type GroundUse = "building" | "water" | "road" | "path" | "wall" | "paving";
export interface Way extends PathLike { id?: string; holes?: readonly (readonly Pt[])[] }
interface Site { buildings: readonly { id: string; footprint: readonly Pt[] }[]; fits: readonly { id: string; massing?: Massing }[]; ways: readonly Way[] }

const HEAD = GROUND_USE_HEAD_M; // m: a trunk or crown stands in anything that starts lower than this over the ground
const STEP = 0.6; // m: a fitted slab taller than this is a wall or deck, a lower one is paving
const SOFT = new Set(["lawn", "mulch", "groundcover", "leafLitter", "planterSoil", "sedgeLawn", "pineStraw", "ivy"]); // fitted ground that is planted
const CELL = 16;
const RING8 = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)] as const);

/** Center and left/right seat ends of a bench (~1.8 m wide), for clearance tests. */
export function benchPoints(b: { x: number; z: number; yaw: number }, halfSpan = 0.75): [number, number][] {
  const c = Math.cos(b.yaw) * halfSpan, s = Math.sin(b.yaw) * halfSpan;
  return [[b.x, b.z], [b.x + c, b.z - s], [b.x - c, b.z + s]];
}

type Ring = readonly Pt[];
/** True inside any of the rings, by a grid of their boxes. */
function areaTest(areas: readonly { ring: Ring; holes?: readonly Ring[] }[]): (x: number, z: number) => boolean {
  const boxes = new Float64Array(areas.length * 4);
  areas.forEach(({ ring }, i) => { const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]); boxes.set([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], i * 4); });
  const { at, items } = cellLists(areas.length, (a, put) => {
    const [x0, x1, z0, z1] = [0, 1, 2, 3].map((k) => Math.floor(boxes[a * 4 + k]! / CELL)) as [number, number, number, number];
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) put(i, j);
  });
  return (x, z) => {
    const start = at.get(cellKey(Math.floor(x / CELL), Math.floor(z / CELL)));
    if (start !== undefined) for (let i = start + 1, end = start + items[start]!; i <= end; i++) {
      const a = areas[items[i]!]!;
      if (pointInPolygon(x, z, a.ring) && !a.holes?.some((h) => pointInPolygon(x, z, h))) return true;
    }
    return false;
  };
}

/** A box of a fit in world x, z, turned about its own middle. */
export function boxRing(grid: number, { u, w, turn = 0 }: { u: readonly [number, number]; w: readonly [number, number]; turn?: number }): Ring {
  const [cx, cz] = gridPoint(grid, (u[0] + u[1]) / 2, (w[0] + w[1]) / 2), du = (u[1] - u[0]) / 2, dw = (w[1] - w[0]) / 2;
  return ([[-du, -dw], [du, -dw], [du, dw], [-du, dw]] as const).map(([a, b]) => { const [x, z] = gridPoint(grid + turn, a, b); return [cx + x, cz + z]; });
}

/** use(x, z, r): what a thing of radius r standing there is in, worst first, or null on open ground. The radius counts against walks and roads only. */
export function groundUse({ buildings, fits, ways }: Site): (x: number, z: number, r?: number) => GroundUse | null {
  const solid: { ring: Ring }[] = [], walls: { ring: Ring }[] = [], paved: { ring: Ring }[] = [], soft: { ring: Ring }[] = [], fitWalks: PathLike[] = [];
  const modelled = new Set<string>();
  for (const { id, massing: m } of fits) {
    if (!m) continue;
    if (m.volumes.length) modelled.add(id);
    for (const v of m.volumes) if ((v.y0 ?? 0) < HEAD) solid.push({ ring: v.outline ? v.outline.map(([u, w]) => gridPoint(m.grid, u, w)) : boxRing(m.grid, v) });
    for (const s of m.slabs ?? []) if ((s.y0 ?? 0) < HEAD) (SOFT.has(s.tone ?? "") ? soft : (s.y0 ?? 0) + s.h > STEP ? walls : paved).push({ ring: boxRing(m.grid, s) });
    for (const p of m.pavements ?? []) if (SOFT.has(p.tone)) soft.push({ ring: p.points.map(([u, w]) => gridPoint(m.grid, u, w)) });
    const rest = massingKeepOuts({ ...m, slabs: [], pavements: (m.pavements ?? []).filter((p) => !SOFT.has(p.tone)) });
    for (const k of rest) if (k.area) paved.push({ ring: k.points }); else fitWalks.push(k);
  }
  // A mapped outline counts where no fit models the building: a fitted one may have a courtyard inside it.
  for (const b of buildings) if (!modelled.has(b.id)) solid.push({ ring: b.footprint });
  const areas = (kind: string) => areaTest(ways.filter((p) => p.area && p.kind === kind).map((p) => ({ ring: p.points, holes: p.holes })));
  const lines = (list: readonly PathLike[], kinds: readonly string[]) => buildSegIndex(list.filter((p) => !p.area && kinds.includes(p.kind)).map((p) => ({ points: p.points, half: p.width / 2 })));
  const inSolid = areaTest(solid), inWater = areas("water"), inLot = areas("road"), onPlaza = areas("plaza"), onWalk = areas("walk"), onPaved = areaTest(paved), inWall = areaTest(walls), onSoft = areaTest(soft);
  const roads = lines(ways, ["road"]), walks = lines([...ways, ...fitWalks], ["sidewalk", "steps"]);
  const ringHits = (fn: (px: number, pz: number) => boolean, x: number, z: number, r: number): boolean => {
    if (fn(x, z)) return true;
    if (r <= 0) return false;
    for (let i = 0; i < RING8.length; i++) {
      const off = RING8[i]!;
      if (fn(x + off[0] * r, z + off[1] * r)) return true;
    }
    return false;
  };
  const onHardPaving = (px: number, pz: number): boolean => !onSoft(px, pz) && (onPlaza(px, pz) || onPaved(px, pz));
  return (x, z, r = 0) => {
    if (inSolid(x, z)) return "building";
    if (inWater(x, z)) return "water";
    if (clearance(roads, x, z) < r || ringHits(inLot, x, z, r)) return "road";
    if (clearance(walks, x, z) < r || ringHits(onWalk, x, z, r)) return "path";
    if (ringHits(onHardPaving, x, z, r)) return "paving";
    if (onSoft(x, z)) return null; // before the slabs: a planter is a bed of soil in a box
    return inWall(x, z) ? "wall" : null;
  };
}
