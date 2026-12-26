// Pure spatial region grouping and slim summary builder for lazy-loading building-specs.json.
// Shared between Vite build plugins, runtime streaming, workers, and unit tests.
import { chunkOf } from "./coords";
import { gridPoint } from "./grid";
import { CHUNK_SIZE } from "./world";

/** Each spec region covers a square of SPEC_REGION_CHUNKS x SPEC_REGION_CHUNKS chunks (3 x 128 m = 384 m). */
export const SPEC_REGION_CHUNKS = 3;
/** Region size in meters. */
export const SPEC_REGION_SIZE_M = SPEC_REGION_CHUNKS * CHUNK_SIZE;
/** Extra margin (meters) so neighboring buildings near a region border are included for entrance-obstacle checks. */
export const SPEC_NEIGHBOR_MARGIN_M = 12;
/** Height threshold (meters) under which groundUse treats volumes and slabs as ground-level obstacles. */
export const GROUND_USE_HEAD_M = 6;

export interface BuildingBoundsInput {
  readonly id: string;
  readonly footprint: readonly (readonly [number, number])[];
}

export interface SpecSummaryInput {
  readonly id: string;
  readonly recipe?: string;
  readonly massing?: {
    readonly grid?: unknown;
    readonly volumes?: readonly {
      readonly u?: readonly [number, number];
      readonly w?: readonly [number, number];
      readonly y0?: number;
      readonly turn?: number;
      readonly outline?: readonly (readonly [number, number])[];
      [k: string]: unknown;
    }[];
    readonly slabs?: readonly { readonly u: readonly [number, number]; readonly w: readonly [number, number]; readonly y0?: number; readonly h?: number; readonly tone?: string; readonly turn?: number }[];
    readonly pavements?: unknown;
    readonly walks?: unknown;
    readonly loggias?: unknown;
    readonly pathRamps?: unknown;
    readonly plaza?: unknown;
    readonly groundPaint?: unknown;
    readonly ramps?: readonly { readonly u: readonly [number, number]; readonly w: readonly [number, number]; readonly canopyThickness?: number }[];
  };
}

export interface SpecRegionEntry {
  readonly file: string;
  readonly bytes: number;
  readonly count: number;
  /** World-space center of this region (meters) for closest-first prefetch ordering. */
  readonly cx: number;
  readonly cz: number;
  readonly rx: number;
  readonly rz: number;
}

export interface SpecRegionManifest {
  readonly regionChunks: number;
  readonly globalHash: string;
  readonly regions: Readonly<Record<string, SpecRegionEntry>>;
}

export const specRegionKey = (rx: number, rz: number): string => `${rx},${rz}`;
export const specRegionFile = (rx: number, rz: number): string => `${rx}_${rz}.json`;

/** Map a chunk coordinate to its owning spec region coordinate. */
export function specRegionOfChunk(cx: number, cz: number): { rx: number; rz: number } {
  return {
    rx: Math.floor(cx / SPEC_REGION_CHUNKS),
    rz: Math.floor(cz / SPEC_REGION_CHUNKS),
  };
}

/** Map a world coordinate (meters) to its owning spec region coordinate. */
export function specRegionOfPoint(x: number, z: number): { rx: number; rz: number } {
  const c = chunkOf({ x, z });
  return specRegionOfChunk(c.cx, c.cz);
}

/** Region keys covering a world-space square radius (meters) around (x, z), sorted closest-first. */
export function specRegionsInRadius(
  x: number,
  z: number,
  radiusM: number,
  available: Readonly<Record<string, SpecRegionEntry>>,
): string[] {
  const minR = specRegionOfPoint(x - radiusM, z - radiusM);
  const maxR = specRegionOfPoint(x + radiusM, z + radiusM);
  const hits: { key: string; d2: number }[] = [];
  for (let rx = minR.rx; rx <= maxR.rx; rx++) {
    for (let rz = minR.rz; rz <= maxR.rz; rz++) {
      const key = specRegionKey(rx, rz);
      const entry = available[key];
      if (!entry) continue;
      const dx = entry.cx - x;
      const dz = entry.cz - z;
      hits.push({ key, d2: dx * dx + dz * dz });
    }
  }
  hits.sort((a, b) => a.d2 - b.d2);
  return hits.map((h) => h.key);
}

/** Find the single closest unloaded region to (x, z), optionally bounded by Chebyshev region distance `maxRegionDist`. */
export function nextRegionToPrefetch(
  x: number,
  z: number,
  available: Readonly<Record<string, SpecRegionEntry>>,
  loaded: ReadonlySet<string>,
  skip: ReadonlySet<string>,
  maxRegionDist = Infinity,
): string | null {
  const here = specRegionOfPoint(x, z);
  let bestKey: string | null = null;
  let bestD2 = Infinity;
  for (const [key, entry] of Object.entries(available)) {
    if (loaded.has(key) || skip.has(key)) continue;
    const rd = Math.max(Math.abs(entry.rx - here.rx), Math.abs(entry.rz - here.rz));
    if (rd > maxRegionDist) continue;
    const dx = entry.cx - x;
    const dz = entry.cz - z;
    const d2 = dx * dx + dz * dz;
    if (d2 < bestD2) {
      bestD2 = d2;
      bestKey = key;
    }
  }
  return bestKey;
}

/**
 * Strip a building spec down to the fields needed by groundUse, massingKeepOuts, and fittedPaving.
 * Removes heavy visual-only arrays (featureWindows, beams, tubes, doors, fences, boulders, etc.).
 */
export function stripSpecSummary(spec: SpecSummaryInput): SpecSummaryInput {
  const m = spec.massing;
  if (!m) return { id: spec.id, ...(spec.recipe ? { recipe: spec.recipe } : {}) };
  // Keep volumes as an array (never omitted) because groundUse reads m.volumes.length unconditionally.
  // Match GROUND_USE_HEAD_M so overhangs/bridges below 6 m stay in summary.json; if every volume sits at or above it,
  // keep a tiny marker so groundUse still marks the building as modelled.
  const low = m.volumes?.length
    ? m.volumes
        .filter((v) => (v.y0 ?? 0) < GROUND_USE_HEAD_M)
        .map(({ u, w, y0, turn, outline }) => ({
          ...(u ? { u } : {}),
          ...(w ? { w } : {}),
          ...(y0 ? { y0 } : {}),
          ...(turn ? { turn } : {}),
          ...(outline ? { outline } : {}),
        }))
    : [];
  const volumes = low.length ? low : m.volumes?.length ? [{ y0: GROUND_USE_HEAD_M }] : [];
  const slim: Record<string, unknown> = { grid: m.grid, volumes };
  if (m.slabs?.length) {
    // High slabs (y0 >= GROUND_USE_HEAD_M) are ignored by groundUse; massingKeepOuts only reads u/w.
    slim.slabs = m.slabs.map((s) =>
      (s.y0 ?? 0) < GROUND_USE_HEAD_M
        ? {
            u: s.u,
            w: s.w,
            ...(s.y0 !== undefined ? { y0: s.y0 } : {}),
            ...(s.h !== undefined ? { h: s.h } : {}),
            ...(s.tone !== undefined ? { tone: s.tone } : {}),
            ...(s.turn !== undefined && s.turn !== 0 ? { turn: s.turn } : {}),
          }
        : { u: s.u, w: s.w, y0: GROUND_USE_HEAD_M },
    );
  }
  if (m.pavements) slim.pavements = m.pavements;
  if (m.walks) slim.walks = m.walks;
  if (m.loggias) slim.loggias = m.loggias;
  if (m.pathRamps) slim.pathRamps = m.pathRamps;
  if (m.plaza) slim.plaza = m.plaza;
  if (m.groundPaint) slim.groundPaint = m.groundPaint;
  if (m.ramps?.length) {
    const groundRamps = m.ramps.filter((r) => r.canopyThickness === undefined).map(({ u, w }) => ({ u, w }));
    if (groundRamps.length) slim.ramps = groundRamps;
  }
  return { id: spec.id, ...(spec.recipe ? { recipe: spec.recipe } : {}), massing: slim as SpecSummaryInput["massing"] };
}

/**
 * Group building specs into 3x3-chunk regions. Bounds include both the OSM footprint and any massing
 * volumes (for large overhangs), expanded by `marginM` so border obstacle checks stay exact without
 * unnecessarily duplicating every building across distant regions.
 */
export function buildSpecRegions<S extends SpecSummaryInput>(
  buildings: readonly BuildingBoundsInput[],
  specs: readonly S[],
  marginM = SPEC_NEIGHBOR_MARGIN_M,
): Map<string, { rx: number; rz: number; specs: S[] }> {
  const byId = new Map<string, S>();
  for (const s of specs) byId.set(s.id, s);
  const regions = new Map<string, { rx: number; rz: number; seen: Set<string>; specs: S[] }>();

  const add = (rx: number, rz: number, spec: S): void => {
    const key = specRegionKey(rx, rz);
    let r = regions.get(key);
    if (!r) {
      r = { rx, rz, seen: new Set(), specs: [] };
      regions.set(key, r);
    }
    if (r.seen.has(spec.id)) return;
    r.seen.add(spec.id);
    r.specs.push(spec);
  };

  for (const b of buildings) {
    const spec = byId.get(b.id);
    if (!spec || !b.footprint.length) continue;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    const expand = (x: number, z: number): void => {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    };
    for (const [x, z] of b.footprint) expand(x, z);
    const m = spec.massing;
    if (m?.volumes && typeof m.grid === "number") {
      for (const v of m.volumes) {
        if (v.outline) {
          for (const [u, w] of v.outline) { const [x, z] = gridPoint(m.grid, u, w); expand(x, z); }
        } else if (v.u && v.w) {
          const [u0, u1] = v.u, [w0, w1] = v.w;
          for (const [u, w] of [[u0, w0], [u1, w0], [u1, w1], [u0, w1]] as const) {
            const [x, z] = gridPoint(m.grid, u, w);
            expand(x, z);
          }
        }
      }
    }
    const r0 = specRegionOfPoint(minX - marginM, minZ - marginM);
    const r1 = specRegionOfPoint(maxX + marginM, maxZ + marginM);
    for (let rx = r0.rx; rx <= r1.rx; rx++) {
      for (let rz = r0.rz; rz <= r1.rz; rz++) add(rx, rz, spec);
    }
  }

  const out = new Map<string, { rx: number; rz: number; specs: S[] }>();
  for (const [k, v] of regions) out.set(k, { rx: v.rx, rz: v.rz, specs: v.specs });
  return out;
}
