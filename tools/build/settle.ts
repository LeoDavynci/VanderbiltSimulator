// npx tsx tools/build/settle.ts
// Survey and lidar trunks, and mapped benches, that stand in a building, a walk, a road or water move to the nearest open ground beside it. The
// full tree build (trees.ts) runs this last. On its own it patches public/world/trees.json, for checkouts without the survey files.
import { readFileSync, writeFileSync } from "node:fs";
import { CONFIG } from "../../src/core/config";
import { groundUse } from "../../src/props/placement";
import { plantedTrees } from "../../src/props/treeClearings";
import { fittedTerracePaths, type PathJson } from "../../src/world/paths";
import { outlines, type Walks } from "../../src/world/walkShapes";
import { drawnBenches, treeTest, type TreesJson } from "../../src/world/trees";
import type { SiteProps } from "../../src/world/sitePropsData";
import { moveOntoLawn } from "./lawn";

const read = <T>(file: string): T => JSON.parse(readFileSync(`public/world/${file}`, "utf8")) as T;
export const worldSite = () => {
  const buildings = read<{ id: string; footprint: [number, number][] }[]>("buildings.json"), paths = read<PathJson[]>("paths.json"), walks = read<Walks>("walks.json");
  return { buildings, paths, use: groundUse({ buildings, fits: read("building-specs.json"), ways: [...paths.flatMap(fittedTerracePaths), ...outlines(walks)] }) };
};
export type Site = ReturnType<typeof worldSite>;

/** Moves what is misplaced. Things surveyed on wide paving stay (tree wells, plaza benches); lidar peaks there go, as in trees.ts. */
export function settle({ trees, benches }: TreesJson, { buildings, paths, use }: Site): TreesJson & { moved: number; dropped: number } {
  const { edge, gap, maxMove, wellMove, step, apart } = CONFIG.trees.settle, drawn = treeTest(buildings, paths);
  const cell = (x: number, z: number): string => `${Math.floor(x / apart)},${Math.floor(z / apart)}`, taken = new Map<string, { x: number; z: number }[]>();
  const add = (t: { x: number; z: number }): void => { const k = cell(t.x, t.z); (taken.get(k) ?? taken.set(k, []).get(k)!).push(t); };
  /** No other trunk or bench within `apart`: a pushed one must not land in its neighbor. */
  const roomy = (self: object, x: number, z: number): boolean => [-1, 0, 1].every((i) => [-1, 0, 1].every((j) =>
    !taken.get(cell(x + i * apart, z + j * apart))?.some((o) => o !== self && Math.hypot(o.x - x, o.z - z) < apart)));
  [...trees.filter(drawn), ...plantedTrees(), ...drawnBenches(benches, paths)].forEach(add);
  let moved = 0, dropped = 0;
  const place = <T extends { x: number; z: number }>(t: T, stays: (x: number, z: number) => boolean, surveyed: boolean): T[] => {
    const now = use(t.x, t.z, edge), well = now === "paving" && surveyed;
    if (now === null) return [t];
    const to = moveOntoLawn([t], (px, pz) => { // tested as rounded for the file
      const x = +px.toFixed(2), z = +pz.toFixed(2);
      return use(x, z, gap) === null && roomy(t, x, z) && stays(x, z);
    }, 0, well ? wellMove : maxMove, step)[0]!;
    if (to !== t) { moved++; add(to); }
    else if (!well) { dropped++; return []; }
    return [to];
  };
  const out = {
    trees: trees.flatMap((t) => drawn(t) ? place(t, (x, z) => drawn({ ...t, x, z }), !!t.genus) : [t]), // the rest are never drawn
    benches: benches.flatMap((b) => drawnBenches([b], paths).includes(b) && use(b.x, b.z) !== "paving" ? place(b, () => true, true) : [b]),
  };
  return { ...out, moved, dropped };
}

/** Street furniture and fences placed before a block was rebuilt: what now stands in a building or road moves beside it or goes, and fences open there. */
export function settleProps({ props, fences }: SiteProps, { use }: Pick<Site, "use">): SiteProps & { moved: number; dropped: number } {
  const { maxMove, step } = CONFIG.trees.settle, blocked = (x: number, z: number): boolean => ["building", "road", "water", "wall"].includes(use(x, z) ?? "");
  let moved = 0, dropped = 0;
  const placed = props.flatMap((p) => {
    if (!blocked(p.x, p.z)) return [p];
    const to = moveOntoLawn([p], (x, z) => use(+x.toFixed(2), +z.toFixed(2), 0.4) === null, 0, maxMove, step)[0]!;
    if (to === p) { dropped++; return []; }
    moved++; return [{ ...p, x: +to.x.toFixed(2), z: +to.z.toFixed(2) }];
  });
  const open = fences.flatMap((f) => {
    const parts: (typeof f.points[number])[][] = [[]];
    for (const q of f.points) if (["building", "wall"].includes(use(q[0], q[1]) ?? "")) parts.push([]); else parts.at(-1)!.push(q);
    return parts.length === 1 ? [f] : parts.filter((q) => q.length > 1).map((points) => ({ ...f, points }));
  });
  return { props: placed, fences: open, moved, dropped };
}

if (process.argv[1]?.endsWith("settle.ts")) {
  const walks = read<Walks>("walks.json"), ids = new Set(read<PathJson[]>("paths.json").map((p) => p.id)), lines = Object.fromEntries(Object.entries(walks.lines).filter(([id]) => ids.has(id)));
  if (Object.keys(lines).length < Object.keys(walks.lines).length) writeFileSync("public/world/walks.json", JSON.stringify({ ...walks, lines })); // walks a rebuilt block has replaced
  const site = settleProps(read<SiteProps>("props.json"), worldSite());
  console.log(`street furniture: ${site.moved} moved, ${site.dropped} dropped`);
  writeFileSync("public/world/props.json", JSON.stringify({ props: site.props, fences: site.fences }));
  const { moved, dropped, ...data } = settle(read<TreesJson>("trees.json"), worldSite());
  console.log(`${moved} moved to open ground, ${dropped} dropped with none near`);
  writeFileSync("public/world/trees.json", JSON.stringify(data));
}
