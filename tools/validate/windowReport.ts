// What windows a building has and which premade types can replace them (the new-windows skill). Changes nothing.
//   npm run windows                    the types, and the buildings whose painted windows all have one
//   npm run windows -- "Buttrick Hall" one building, by name or OSM id
import { readFileSync } from "node:fs";
import { paintedType, WINDOW_TYPES } from "../../shared/windowTypes";
import type { FeatureWindow } from "../../shared/buildingSpecs";
import { CONFIG } from "../../src/core/config";
import { entranceObstacles, generateBuildingChunk } from "../../src/world/buildingChunkGeometry";
import type { BuildingJson, SpecJson as Spec } from "../../src/world/buildings";
import { facadeKey, masonryTexture } from "../../src/world/facadeKeys";
import { canModel } from "../../src/world/windowModels";

type SpecJson = Spec & { name?: string };
const buildings = JSON.parse(readFileSync("public/world/buildings.json", "utf8")) as BuildingJson[];
const specs = JSON.parse(readFileSync("public/world/building-specs.json", "utf8")) as SpecJson[];
const sizes = CONFIG.facadeStyles.window as Record<string, { w: number; h: number; sill: number }>;

/** Painted window styles the building's walls use, each with the wall kinds that paint it. */
function painted(spec: SpecJson): Map<string, Set<string>> {
  const styles = new Map<string, Set<string>>();
  for (const v of spec.massing?.volumes ?? []) {
    if (v.solidWall || v.crown || v.openCrown) continue;
    for (const wall of [v.facade ?? spec.wall, v.groundFacade]) {
      if (!wall) continue;
      const key = facadeKey(wall, spec.trim, spec.family);
      if (sizes[key.style]!.w && !masonryTexture(key.wall)) styles.set(key.style, (styles.get(key.style) ?? new Set()).add(wall));
    }
  }
  return styles;
}
const missing = (spec: SpecJson): string[] => [...painted(spec).keys()].filter((style) => !paintedType(style));

/** Triangles near, and past CONFIG.buildingLod.detailM where the small trim is dropped. */
function triangles(spec: SpecJson, modeled: boolean): { near: number; far: number } {
  const map = new Map(specs.map((s) => [s.id, s]));
  map.set(spec.id, { ...spec, massing: { ...spec.massing!, modeledWindows: modeled || undefined } });
  const ground = (): number => 0, gen = generateBuildingChunk(buildings.filter((b) => b.id === spec.id), map, ground, entranceObstacles(buildings, map, ground));
  let step = gen.next();
  while (!step.done) step = gen.next();
  const c = step.value, count = (m: { indices: { length: number } } | null | undefined): number => (m?.indices.length ?? 0) / 3;
  const far = [c.roofs, c.glass, c.windows, c.roofAccent, ...c.walls.map((w) => w.mesh)].reduce((sum, m) => sum + count(m), 0);
  return { far, near: far + count(c.roofDetail) + count(c.lamps) };
}

const wanted = process.argv.slice(2).join(" ").toLowerCase();
if (!wanted) {
  console.log("Premade types (shared/windowTypes.ts):");
  for (const [name, type] of Object.entries(WINDOW_TYPES)) console.log(`  ${name}${sizes[name] ? " (painted style)" : ""} ${JSON.stringify(type)}`);
  const open = specs.filter((s) => s.name && s.massing && !s.massing.modeledWindows && (painted(s).size || s.massing.featureWindows?.length));
  const ready = open.filter((s) => !missing(s).length), counts = new Map<string, number>();
  for (const s of open) for (const style of missing(s)) counts.set(style, (counts.get(style) ?? 0) + 1);
  console.log(`\nReady, every painted window has a type (${ready.length}): ${ready.map((s) => s.name).sort().join(", ")}`);
  console.log(`\nPainted styles without a type, by buildings waiting: ${[...counts].sort((a, b) => b[1] - a[1]).map(([s, n]) => `${s} ${n}`).join(", ")}`);
} else {
  const found = specs.filter((s) => s.id.toLowerCase() === wanted || s.name?.toLowerCase().includes(wanted));
  const spec = found.find((s) => s.id.toLowerCase() === wanted || s.name?.toLowerCase() === wanted) ?? (found.length === 1 ? found[0] : undefined);
  if (!spec) {
    console.error(found.length ? `Which one? ${found.map((s) => `${s.name} (${s.id})`).join(", ")}` : `No building called "${wanted}"`);
    process.exit(1);
  }
  console.log(`${spec.name ?? "Unnamed"} (${spec.id})${spec.massing?.modeledWindows ? `, has the new windows, ${spec.massing.windowShades ? "with" : "without"} shades` : ""}`);
  if (!spec.massing) {
    console.log("No hand made model yet: use building-fit first.");
    process.exit(1);
  }
  console.log("Painted windows:");
  for (const [style, walls] of painted(spec)) {
    const { w, h, sill } = sizes[style]!, type = paintedType(style);
    console.log(`  ${style} on ${[...walls].join(", ")}: ${w} x ${h} m, sill ${sill} m in a ${CONFIG.facade.bayWidth} x ${CONFIG.facade.floorHeight} m cell -> ${type ? `reuse ${JSON.stringify(type)}` : "NO TYPE YET, make one"}`);
  }
  const groups = new Map<string, { count: number; window: FeatureWindow }>();
  for (const window of spec.massing.featureWindows ?? []) {
    const { u: _u, w: _w, y: _y, turn: _t, axis: _a, flip: _f, ...look } = window, key = JSON.stringify(look);
    groups.set(key, { count: (groups.get(key)?.count ?? 0) + 1, window });
  }
  console.log(`Placed by hand (${spec.massing.featureWindows?.length ?? 0}):`);
  for (const [look, { count, window }] of [...groups].sort((a, b) => b[1].count - a[1].count)) {
    console.log(`  ${count} x ${look}${canModel({ ...window, x: 0, z: 0, nx: 0, nz: 1, stone: undefined, glass: undefined }) ? "" : " -> STAYS OLD STYLE, this shape has no model"}`);
  }
  const boxes = (spec.massing.slabs ?? []).filter((s) => /glass|pane|window/i.test(s.tone ?? "") || s.mirror).length;
  if (boxes) console.log(`Built from plain boxes: ${boxes} glass slabs -> STAY OLD STYLE until replaced by featureWindows (frame and bar slabs go with them)`);
  const before = triangles(spec, false), after = triangles(spec, true), change = (a: number, b: number): string => `${a.toLocaleString()} -> ${b.toLocaleString()} (${Math.round((b / a - 1) * 100)}%)`;
  console.log(`Triangles, old windows -> new: near ${change(before.near, after.near)}, past ${CONFIG.buildingLod.detailM} m ${change(before.far, after.far)}`);
}
