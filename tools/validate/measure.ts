import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chunkOf, toLocal } from "../../shared/coords";
import { inPolygon, NODATA, type Chm } from "../../shared/lidarMassing";
import { gameTerrain } from "../gameTerrain";

type Point = [number, number];
type Roof = Chm & { base: number };
type RecordValue = Record<string, unknown>;

function object(value: unknown): RecordValue {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Expected an object");
  return value as RecordValue;
}

function number(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error("Expected a finite number");
  return value;
}

function name(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) throw new Error("Expected a nonempty string");
  return value;
}

function point(value: unknown): Point {
  if (Array.isArray(value) && value.length === 2) return [number(value[0]), number(value[1])];
  const fields = object(value);
  const lat = number(fields.lat), lon = number(fields.lon);
  if (Math.abs(lat) >= 90 || Math.abs(lon) > 180) throw new Error("Invalid latitude or longitude");
  const { x, z } = toLocal({ lat, lon });
  return [number(x), number(z)];
}

function ring(value: unknown): Point[] {
  if (!Array.isArray(value) || value.length < 3) throw new Error("Expected at least three outline vertices");
  return value.map(point);
}

const distance = ([x, z]: Point, [u, w]: Point) => Math.hypot(u - x, w - z);

function roofStats(roof: Roof, region: Point[]) {
  const heights: number[] = [];
  let cells = 0;
  roof.dm.forEach((dm, i) => {
    const x = roof.x0 + (i % roof.w + 0.5) * roof.cell;
    const z = roof.z0 - (Math.floor(i / roof.w) + 0.5) * roof.cell;
    if (!inPolygon(region, x, z)) return;
    cells++;
    if (Number.isFinite(dm) && dm !== NODATA) heights.push(dm / 10);
  });
  if (!heights.length) throw new Error("Region contains no valid roof samples");
  heights.sort((a, b) => a - b);
  const percentile = (fraction: number) => {
    const index = (heights.length - 1) * fraction;
    const lower = Math.floor(index);
    return heights[lower]! + (heights[Math.ceil(index)]! - heights[lower]!) * (index - lower);
  };
  return {
    samples: heights.length, cells, coverage: heights.length / cells, baseElevation: roof.base,
    min: heights[0], max: heights.at(-1), mean: heights.reduce((sum, h) => sum + h, 0) / heights.length,
    p05: percentile(0.05), median: percentile(0.5), p95: percentile(0.95),
  };
}

function compareOutlines(reference: Point[], model: Point[]) {
  // shortcut: cell-center estimates, use polygon clipping if sub-cell accuracy is needed
  const step = 0.25;
  const bounds = (axis: 0 | 1) => {
    const values = [...reference, ...model].map(p => p[axis] / step);
    return [Math.floor(Math.min(...values)), Math.ceil(Math.max(...values))] as const;
  };
  const [left, right] = bounds(0), [bottom, top] = bounds(1);
  if (![left, right, bottom, top].every(Number.isSafeInteger) || (right - left) * (top - bottom) > 4_000_000) {
    throw new Error("Outline comparison exceeds the sampling bounds");
  }
  const a = { count: 0, x: 0, z: 0 }, b = { count: 0, x: 0, z: 0 };
  let intersection = 0;
  for (let col = left; col < right; col++) {
    for (let row = bottom; row < top; row++) {
      const x = (col + 0.5) * step, z = (row + 0.5) * step;
      const inA = inPolygon(reference, x, z), inB = inPolygon(model, x, z);
      if (inA) { a.count++; a.x += x; a.z += z; }
      if (inB) { b.count++; b.x += x; b.z += z; }
      if (inA && inB) intersection++;
    }
  }
  if (!a.count || !b.count) throw new Error("Both outlines must cover sample cells");
  const dx = b.x / b.count - a.x / a.count, dz = b.z / b.count - a.z / a.count;
  return {
    step, referenceArea: a.count * step ** 2, modelArea: b.count * step ** 2,
    intersectionArea: intersection * step ** 2, iou: intersection / (a.count + b.count - intersection),
    dx, dz, displacement: Math.hypot(dx, dz),
  };
}

export function measure(job: RecordValue, sources: { roof: (id: string) => Roof; terrain: (point: Point) => number }) {
  switch (job.kind) {
    case "roof": return roofStats(sources.roof(name(job.building)), ring(job.region));
    case "distance": return { meters: distance(point(job.from), point(job.to)) };
    case "terrain": return { elevation: sources.terrain(point(job.point)) };
    case "terrainDelta": return { meters: sources.terrain(point(job.to)) - sources.terrain(point(job.from)) };
    case "floorSpacing": {
      const intervals = number(job.intervals), rise = number(job.upper) - number(job.lower);
      if (!Number.isSafeInteger(intervals) || intervals < 1 || rise <= 0) throw new Error("Expected positive rise and interval count");
      return { meters: rise / intervals };
    }
    case "outline": return compareOutlines(ring(job.reference), ring(job.model));
    case "entrance": {
      const [x, z] = point(job.reference), [u, w] = point(job.model);
      return { dx: u - x, dz: w - z, error: distance([x, z], [u, w]) };
    }
    case "height": {
      const delta = number(job.model) - number(job.reference);
      return { delta, error: Math.abs(delta) };
    }
    default: throw new Error(`Unknown measurement kind: ${String(job.kind)}`);
  }
}

const read = (file: string): unknown => JSON.parse(readFileSync(file, "utf8"));

function main(args: string[]): void {
  const [folder, ...extra] = args;
  if (!folder || extra.length) throw new Error("Usage: tsx tools/validate/measure.ts <reference-directory>");
  const input = object(read(join(folder, "measurements.json")));
  let inventory: RecordValue = {};
  try {
    inventory = object(read(join(folder, "references.json")));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  for (const entry of Object.values(inventory)) name(object(entry).source);
  if (!Array.isArray(input.measurements) || !input.measurements.length) throw new Error("Expected a nonempty measurements array");
  let chms: { cell: number; grids: Record<string, Omit<Roof, "cell">> } | undefined;
  let terrain: { height: ReturnType<typeof gameTerrain>; origin: number; chunks: Set<string> } | undefined;
  const ids = new Set<string>();
  const results = input.measurements.map(raw => {
    const job = object(raw), id = name(job.id);
    if (ids.has(id)) throw new Error(`Duplicate measurement: ${id}`);
    ids.add(id);
    const referenceId = job.referenceId === undefined ? undefined : name(job.referenceId);
    if (referenceId && !Object.hasOwn(inventory, referenceId)) throw new Error(`${id}: unknown reference ${referenceId}`);
    try {
      const result = measure(job, {
        roof(building) {
          chms ??= read("data/lidar/out/building-chm.json") as NonNullable<typeof chms>;
          if (!Object.hasOwn(chms.grids, building)) throw new Error(`No roof grid for ${building}`);
          return { ...chms.grids[building]!, cell: chms.cell };
        },
        terrain([x, z]) {
          if (!terrain) {
            const manifest = read("public/world/terrain.json") as { originElevation: number; chunks: { cx: number; cz: number }[] };
            terrain = {
              height: gameTerrain(), origin: manifest.originElevation,
              chunks: new Set(manifest.chunks.map(({ cx, cz }) => `${cx},${cz}`)),
            };
          }
          const { cx, cz } = chunkOf({ x, z });
          if (!terrain.chunks.has(`${cx},${cz}`)) throw new Error("Point lies outside terrain coverage");
          return terrain.origin + terrain.height.heightAt(x, z);
        },
      });
      return { id, kind: job.kind, referenceId, ...result };
    } catch (error) {
      throw new Error(`${id}: ${error instanceof Error ? error.message : String(error)}`);
    }
  });
  console.log(JSON.stringify(results, null, 2));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
