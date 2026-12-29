import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import type { BuildingSpec, FeatureWindow } from "../../shared/buildingSpecs";
import { REVIEWED_FITS } from "../../shared/reviewedFits";
import { paintedType, WINDOW_TYPES, type WindowType } from "../../shared/windowTypes";
import { CONFIG } from "../../src/core/config";
import { entranceObstacles, generateBuildingChunk, type BuildingJson } from "../../src/world/buildingChunkGeometry";
import { openingsOverlap, type FacadeOpening } from "../../src/world/buildingFacadeOpenings";
import type { FeatureWindowRejection } from "../../src/world/buildingMassing";
import { emptyMesh } from "../../src/world/buildingGeometry";
import { facadeKey, masonryTexture } from "../../src/world/facadeKeys";
import { addModeledWindow, canModel } from "../../src/world/windowModels";
import { gameTerrain } from "../gameTerrain";
import { geometryFingerprints, geometryLayers, snapshotArea, type Area } from "./windowSnapshotGeometry";

export function readBuildingData() {
  return {
    buildings: JSON.parse(readFileSync("public/world/buildings.json", "utf8")) as BuildingJson[],
    specs: JSON.parse(readFileSync("public/world/building-specs.json", "utf8")) as BuildingSpec[],
  };
}

export const slugify = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function fitKind(id: string, spec?: BuildingSpec) {
  if (!spec?.massing) return "footprint shell";
  if (!spec.lidarMassing) return "authored fit";
  return REVIEWED_FITS[id] ? "reviewed LiDAR fit" : "automatic LiDAR fit";
}

export function resolveBuilding<T extends { id: string; names: string[] }>(entries: T[], query: string): T {
  const wanted = query.trim().toLowerCase();
  const byId = entries.find(({ id }) => id.toLowerCase() === wanted);
  if (byId) return byId;
  const slug = slugify(wanted);
  if (!slug) throw new Error(`No building found for "${query}"`);
  const exact = entries.filter(({ names }) => names.some((name) => slugify(name) === slug));
  const matches = exact.length ? exact : entries.filter(({ names }) => names.some((name) => slugify(name).includes(slug)));
  if (matches.length === 1) return matches[0]!;
  throw new Error(matches.length
    ? `Ambiguous building "${query}": ${matches.map(({ id, names }) => `${names[0]} (${id})`).join(", ")}`
    : `No building found for "${query}"`);
}

function windowDetail(window: FeatureWindow) {
  const { u: _u, w: _w, y: _y, turn: _turn, axis: _axis, flip: _flip, width: _width, height: _height, ...detail } = window;
  return detail;
}

const signature = (detail: object): string => JSON.stringify(Object.entries(detail).filter(([, value]) => value !== undefined).sort(([a], [b]) => a.localeCompare(b)));

export function matchingWindowTypes(window: FeatureWindow): string[] {
  const look = signature(windowDetail(window));
  return Object.entries<WindowType>(WINDOW_TYPES).flatMap(([name, type]) => {
    const { width: _width, height: _height, ...detail } = type;
    return signature(detail) === look ? [name] : [];
  });
}

export function windowInventory(spec: BuildingSpec) {
  const mass = spec.massing;
  const styles = new Map<ReturnType<typeof facadeKey>["style"], Set<string>>();
  for (const volume of mass?.volumes ?? []) {
    const upper = volume.facade ?? spec.wall;
    if (volume.solidWall || volume.crown || volume.openCrown || volume.towerLights ||
      masonryTexture(facadeKey(upper, spec.trim, spec.family).wall)) continue;
    for (const wall of [upper, volume.groundFacade]) {
      if (!wall) continue;
      const key = facadeKey(wall, spec.trim, spec.family);
      if (!CONFIG.facadeStyles.window[key.style].w || masonryTexture(key.wall)) continue;
      if (!styles.has(key.style)) styles.set(key.style, new Set());
      styles.get(key.style)!.add(wall);
    }
  }
  const painted = [...styles].map(([style, walls]) => {
    const size = CONFIG.facadeStyles.window[style];
    return { style, walls: [...walls], size, type: paintedType(style) };
  });
  const placed = (mass?.featureWindows ?? []).map((window) => ({
    window, matches: matchingWindowTypes(window),
    supported: canModel({ ...window, x: 0, z: 0, nx: 0, nz: 1, stone: undefined, glass: undefined }),
  }));
  const slabGlazing = (mass?.slabs ?? []).filter((slab) => /glass|pane|window/i.test(slab.tone ?? "") || slab.mirror);
  const warnings = [
    ...(!mass ? ["No fitted massing"] : []),
    ...painted.filter(({ type }) => !type).map(({ style }) => `Missing painted window type: ${style}`),
    ...placed.flatMap(({ supported }, i) => supported ? [] : [`Unsupported modeled feature window #${i + 1}`]),
    ...(slabGlazing.length ? [`${slabGlazing.length} glazing slabs require manual conversion`] : []),
  ];
  return { painted, placed, slabGlazing: slabGlazing.length, canted: mass?.canted?.length ?? 0,
    towerLightVolumes: mass?.volumes.filter((volume) => volume.towerLights).length ?? 0, warnings };
}

const sizes: Record<string, { w: number; h: number; sill: number }> = CONFIG.facadeStyles.window;

export function windowTypeCosts() {
  return Object.fromEntries(Object.entries<WindowType>(WINDOW_TYPES).map(([name, type]) => {
    const width = type.width ?? sizes[name]?.w;
    const height = type.height ?? sizes[name]?.h;
    if (!width || !height) throw new Error(`Missing nominal dimensions for window type "${name}"`);
    const mesh = emptyMesh();
    addModeledWindow(mesh, { ...type, width, height, x: 0, y: 0, z: 0, nx: 0, nz: 1, shades: false, allLit: true,
      stone: type.trimTone && CONFIG.massing.tones[type.trimTone] });
    const trim = triangles(mesh), panes = triangles(mesh.windows), reflection = triangles(mesh.glass);
    return [name, { width, height, trim, panes, reflection, total: trim + panes + reflection }];
  }));
}

export function windowCatalog(specs: BuildingSpec[]) {
  const ready: { id: string; name: string; fit: string }[] = [];
  const waiting = new Map<string, { id: string; name: string }[]>();
  for (const spec of specs) {
    if (!spec.name || !spec.massing || spec.massing.modeledWindows) continue;
    const fit = fitKind(spec.id, spec);
    if (fit === "automatic LiDAR fit") continue;
    const { painted, placed, warnings, towerLightVolumes } = windowInventory(spec);
    if (!warnings.length && (painted.length || placed.length || towerLightVolumes ||
      spec.massing.volumes.some(({ dormers, roof }) => roof === "gable" && dormers))) {
      ready.push({ id: spec.id, name: spec.name, fit });
    }
    for (const { style, type } of painted) {
      if (type) continue;
      if (!waiting.has(style)) waiting.set(style, []);
      waiting.get(style)!.push({ id: spec.id, name: spec.name });
    }
  }
  const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);
  return { types: WINDOW_TYPES, typeCosts: windowTypeCosts(), ready: ready.sort(byName),
    missingPaintedTypes: [...waiting].sort(([a, aList], [b, bList]) => bList.length - aList.length || a.localeCompare(b))
      .map(([style, buildings]) => ({ style, count: buildings.length, buildings: buildings.sort(byName) })) };
}

export interface WindowMetrics {
  nearTriangles: number;
  farTriangles: number;
  nearMeshes: number;
  farMeshes: number;
  windowTriangles: number;
}

interface WindowCapture {
  id: string;
  modeledWindows: boolean;
  metrics: WindowMetrics;
  rejections: Partial<Record<FeatureWindowRejection, number>>;
  windows: FacadeOpening[];
  doors: (FacadeOpening & { name?: string })[];
}

export interface WindowSnapshot extends WindowCapture {
  version: 1;
  area?: Area;
  geometry: Record<string, string>;
  outsideArea?: Record<string, string>;
}

const triangles = (mesh: { indices: ArrayLike<number> } | null | undefined): number => (mesh?.indices.length ?? 0) / 3;
const opening = ({ x, y, z, nx, nz, width, height }: FacadeOpening): FacadeOpening => ({ x, y, z, nx, nz, width, height });

function capture(id: string, data: ReturnType<typeof readBuildingData>, modeledWindows: boolean | undefined,
  terrain: Pick<ReturnType<typeof gameTerrain>, "heightAt">) {
  const building = data.buildings.find((b) => b.id === id);
  if (!building) throw new Error(`No generated footprint for ${id}`);
  const specs = new Map(data.specs.map((spec) => [spec.id, spec]));
  const spec = specs.get(id);
  if (spec?.massing && modeledWindows !== undefined) {
    specs.set(id, { ...spec, massing: { ...spec.massing, modeledWindows: modeledWindows || undefined } });
  }
  const ground = (x: number, z: number): number => terrain.heightAt(x, z) || 0;
  const rejections: WindowSnapshot["rejections"] = {};
  const windows: FacadeOpening[] = [];
  const gen = generateBuildingChunk([building], specs, ground, entranceObstacles(data.buildings, specs, ground), false,
    (reason) => { rejections[reason] = (rejections[reason] ?? 0) + 1; },
    (window) => windows.push(opening(window)));
  let step = gen.next();
  while (!step.done) step = gen.next();
  const chunk = step.value;
  const layers = geometryLayers(chunk);
  const near = layers.near.map(([, mesh]) => mesh), far = layers.far.map(([, mesh]) => mesh);
  const doors = chunk.entrances.filter((door) => !door.openAir).map((door) => ({ ...opening(door), name: door.name }));
  const result: WindowCapture = { id, modeledWindows: specs.get(id)?.massing?.modeledWindows === true, rejections, windows, doors, metrics: {
    nearTriangles: near.reduce((total, mesh) => total + triangles(mesh), 0),
    farTriangles: far.reduce((total, mesh) => total + triangles(mesh), 0),
    nearMeshes: near.filter(triangles).length, farMeshes: far.filter(triangles).length,
    windowTriangles: triangles(chunk.windows),
  } };
  return { result, layers: [...layers.near, ...layers.far.filter(([name]) => name === "site far"), ...layers.extra] };
}

/** Capture generated exterior geometry with the current configuration. */
export function captureWindowSnapshot(id: string, data = readBuildingData(), modeledWindows?: boolean,
  terrain: Pick<ReturnType<typeof gameTerrain>, "heightAt"> = gameTerrain(), area?: Area): WindowSnapshot {
  const { result, layers } = capture(id, data, modeledWindows, terrain);
  return { version: 1, ...result, area, geometry: geometryFingerprints(layers),
    outsideArea: area && geometryFingerprints(layers, area) };
}

export function compareWindowSnapshots(before: WindowCapture, after: WindowCapture): WindowMetrics {
  if (before.id !== after.id) throw new Error("Snapshots must describe the same building");
  return {
    nearTriangles: after.metrics.nearTriangles - before.metrics.nearTriangles,
    farTriangles: after.metrics.farTriangles - before.metrics.farTriangles,
    nearMeshes: after.metrics.nearMeshes - before.metrics.nearMeshes,
    farMeshes: after.metrics.farMeshes - before.metrics.farMeshes,
    windowTriangles: after.metrics.windowTriangles - before.metrics.windowTriangles,
  };
}

function missingOpenings<T extends FacadeOpening>(before: T[], after: FacadeOpening[]): T[] {
  const pairs = before.flatMap((a, i) => after.flatMap((b, j) => openingsOverlap(a, b)
    ? [{ i, j, distance: Math.hypot(a.x - b.x, a.z - b.z, a.y + a.height / 2 - b.y - b.height / 2) }] : []));
  const matchedBefore = new Set<number>(), matchedAfter = new Set<number>();
  for (const { i, j } of pairs.sort((a, b) => a.distance - b.distance)) {
    if (matchedBefore.has(i) || matchedAfter.has(j)) continue;
    matchedBefore.add(i);
    matchedAfter.add(j);
  }
  return before.filter((_, index) => !matchedBefore.has(index));
}

const changedLayers = (before: Record<string, string>, after: Record<string, string>) =>
  [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((name) => before[name] !== after[name]).sort();

function openingWarnings(windows: FacadeOpening[], doors: FacadeOpening[]) {
  return [...(windows.length ? [`${windows.length} baseline windows missing`] : []),
    ...(doors.length ? [`${doors.length} baseline doors missing`] : [])];
}

export function compareWindowGeometry(before: WindowSnapshot, after: WindowSnapshot) {
  const delta = compareWindowSnapshots(before, after);
  if (JSON.stringify(before.area) !== JSON.stringify(after.area)) throw new Error("Snapshots must use the same area");
  const missingWindows = missingOpenings(before.windows, after.windows);
  const missingDoors = missingOpenings(before.doors, after.doors);
  const outsideArea = before.outsideArea && after.outsideArea && changedLayers(before.outsideArea, after.outsideArea);
  const newRejections = Object.entries(after.rejections).flatMap(([reason, count]) => {
    const added = count - (before.rejections[reason as FeatureWindowRejection] ?? 0);
    return added > 0 ? [`${added} additional window candidates rejected: ${reason}`] : [];
  });
  return { id: before.id, area: before.area, delta, changedLayers: changedLayers(before.geometry, after.geometry),
    changedOutsideArea: outsideArea, missingWindows, missingDoors, rejections: { before: before.rejections, after: after.rejections },
    warnings: [...openingWarnings(missingWindows, missingDoors), ...newRejections,
      ...(outsideArea?.length ? [`Geometry changed outside the intended area in ${outsideArea.join(", ")}`] : [])] };
}

export function windowCosts(id: string, data: ReturnType<typeof readBuildingData>) {
  const terrain = gameTerrain();
  const before = capture(id, data, false, terrain).result;
  const after = capture(id, data, true, terrain).result;
  const warnings = [...Object.entries(after.rejections).map(([reason, count]) => `${count} window candidates rejected: ${reason}`),
    ...openingWarnings(missingOpenings(before.windows, after.windows), missingOpenings(before.doors, after.doors))];
  return { before, after, delta: compareWindowSnapshots(before, after), detailDistanceM: CONFIG.buildingLod.detailM, warnings };
}

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const count = (n: unknown): boolean => typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
const fingerprints = (value: unknown): boolean =>
  record(value) && Object.values(value).every((hash) => typeof hash === "string" && /^[0-9a-f]{64}$/.test(hash));
const openings = (value: unknown): boolean => Array.isArray(value) && value.every((entry: unknown) =>
  record(entry) && ["x", "y", "z", "nx", "nz", "width", "height"].every((axis) => Number.isFinite(entry[axis])));
const metricKeys: (keyof WindowMetrics)[] = ["nearTriangles", "farTriangles", "nearMeshes", "farMeshes", "windowTriangles"];

function readSnapshot(path: string): WindowSnapshot {
  const value: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (!record(value)) throw new Error(`Invalid window snapshot "${path}"`);
  const { metrics } = value;
  if (value.version !== 1 || typeof value.id !== "string" || !value.id ||
    typeof value.modeledWindows !== "boolean" || !fingerprints(value.geometry) ||
    !record(metrics) || !metricKeys.every((key) => count(metrics[key])) ||
    !record(value.rejections) || !Object.values(value.rejections).every(count) ||
    !openings(value.windows) || !openings(value.doors) ||
    (value.area === undefined ? value.outsideArea !== undefined : !fingerprints(value.outsideArea))) {
    throw new Error(`Invalid window snapshot "${path}"`);
  }
  if (value.area !== undefined) snapshotArea(value.area);
  return value as unknown as WindowSnapshot;
}

const usage = `npm run windows -- [<building>] [--json]
npm run windows -- --snapshot <building> [--area=minX,minY,minZ,maxX,maxY,maxZ]
npm run windows -- --compare <before.json> [<after.json>]`;

function printCatalog({ types, ready, typeCosts, missingPaintedTypes }: ReturnType<typeof windowCatalog>) {
  console.log("Premade types (shared/windowTypes.ts):");
  for (const [name, type] of Object.entries(types)) {
    console.log(`  ${name}${sizes[name] ? " (painted style)" : ""} ${JSON.stringify(type)} | ${typeCosts[name]!.total} triangles`);
  }
  console.log(`\nReady, every painted window has a type (${ready.length}): ${ready.map(({ name }) => name).join(", ")}`);
  console.log("\nPainted styles without a type, by buildings waiting:");
  for (const { style, count, buildings } of missingPaintedTypes) {
    console.log(`  ${style} ${count}: ${buildings.map(({ name }) => name).join(", ")}`);
  }
}

function printWindowReport(spec: BuildingSpec, inventory: ReturnType<typeof windowInventory>, cost: ReturnType<typeof windowCosts>) {
  const mass = spec.massing!;
  console.log(`${spec.name ?? "Unnamed"} (${spec.id})${mass.modeledWindows ? `, has the new windows, ${mass.windowShades ? "with" : "without"} shades` : ""}`);
  console.log("Painted windows:");
  for (const { style, walls, size: { w, h, sill }, type } of inventory.painted) {
    console.log(`  ${style} on ${walls.join(", ")}: ${w} x ${h} m, sill ${sill} m in a ${CONFIG.facade.bayWidth} x ${CONFIG.facade.floorHeight} m cell -> ${type ? `reuse ${JSON.stringify(type)}` : "NO TYPE YET, make one"}`);
  }
  const groups = new Map<string, { count: number; supported: boolean }>();
  for (const { window, supported } of inventory.placed) {
    const look = JSON.stringify({ width: window.width, height: window.height, ...windowDetail(window) });
    groups.set(look, { count: (groups.get(look)?.count ?? 0) + 1, supported });
  }
  console.log(`Placed by hand (${inventory.placed.length}):`);
  for (const [look, { count, supported }] of [...groups].sort((a, b) => b[1].count - a[1].count)) {
    console.log(`  ${count} x ${look}${supported ? "" : " -> STAYS OLD STYLE, this shape has no model"}`);
  }
  if (inventory.slabGlazing) console.log(`Built from plain boxes: ${inventory.slabGlazing} glass slabs -> STAY OLD STYLE until replaced by featureWindows (frame and bar slabs go with them)`);
  const change = (a: number, b: number): string =>
    `${a.toLocaleString()} -> ${b.toLocaleString()}${a ? ` (${Math.round((b / a - 1) * 100)}%)` : ""}`;
  const before = cost.before.metrics, after = cost.after.metrics;
  console.log(`Triangles, old windows -> new: near ${change(before.nearTriangles, after.nearTriangles)}, past ${cost.detailDistanceM} m ${change(before.farTriangles, after.farTriangles)}`);
  for (const warning of [...inventory.warnings, ...cost.warnings]) console.log(`Warning: ${warning}`);
}

export function run(args: string[]) {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: {
    snapshot: { type: "boolean" }, compare: { type: "boolean" }, area: { type: "string" },
    json: { type: "boolean" }, help: { type: "boolean", short: "h" },
  } });
  if (values.help) { console.log(usage); return; }
  if ((values.snapshot && values.compare) || (values.area !== undefined && !values.snapshot)) throw new Error(usage);
  const printJson = (value: object) => console.log(JSON.stringify(value, null, 2));
  if (values.compare) {
    const [baseline, updated] = positionals;
    if (!baseline || positionals.length > 2) throw new Error(usage);
    const before = readSnapshot(baseline);
    const after = updated ? readSnapshot(updated) : captureWindowSnapshot(before.id, undefined, undefined, undefined, before.area);
    printJson(compareWindowGeometry(before, after));
    return;
  }
  const query = positionals.join(" ").trim();
  if (values.snapshot && !query) throw new Error(usage);
  const area = values.area === undefined ? undefined :
    snapshotArea(values.area.split(",").map((part) => part.trim() ? Number(part) : NaN));
  const data = readBuildingData();
  if (!query) {
    const footprints = new Set(data.buildings.map(({ id }) => id));
    const catalog = windowCatalog(data.specs.filter(({ id }) => footprints.has(id)));
    if (values.json) printJson(catalog);
    else printCatalog(catalog);
    return;
  }
  const entries = new Map(data.specs.map(({ id, name }) => [id, { id, names: name ? [name] : [] }]));
  if (values.snapshot) for (const { id, name } of data.buildings) {
    if (!entries.has(id)) entries.set(id, { id, names: [] });
    if (name) entries.get(id)!.names.push(name);
  }
  const { id } = resolveBuilding([...entries.values()], query);
  if (values.snapshot) { printJson(captureWindowSnapshot(id, data, undefined, undefined, area)); return; }
  const spec = data.specs.find((entry) => entry.id === id)!;
  if (!spec.massing && !values.json) {
    console.log(`${spec.name ?? "Unnamed"} (${id})\nNo hand made model yet: use building-fit first.`);
    process.exitCode = 1;
    return;
  }
  const inventory = windowInventory(spec), cost = data.buildings.some((building) => building.id === id) ? windowCosts(id, data) : undefined;
  if (values.json) printJson({ id, name: spec.name, fit: fitKind(id, spec), ...inventory, cost });
  else if (cost) printWindowReport(spec, inventory, cost);
  else throw new Error(`No generated footprint for ${id}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    run(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
