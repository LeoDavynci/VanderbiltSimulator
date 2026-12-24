import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { ATLAS_TILES, leafTile } from "../../src/world/foliageAtlas";
import { drawnTrees, leafColor, treeGroups, treeInstances, treeKind, treeShape } from "../../src/world/trees";

const T = CONFIG.trees, kinds = Object.entries(T.kinds);
const load = <V>(file: string): V => JSON.parse(readFileSync(`public/world/${file}`, "utf8")) as V;
const { trees } = load<{ trees: Parameters<typeof drawnTrees>[0] }>("trees.json");
const buildings = load<Parameters<typeof drawnTrees>[1]>("buildings.json"), roads = load<Parameters<typeof drawnTrees>[2]>("paths.json");
const conifer = (t: { genus?: string }): boolean => T.coniferGenera.includes(t.genus ?? "");

it("gives every surveyed genus exactly one kind, with a crown and leaves that exist", () => {
  const genera = kinds.flatMap(([, k]) => k.genera);
  expect(new Set(genera).size).toBe(genera.length);
  expect([...new Set(trees.flatMap((t) => (t.genus && !treeKind(t) ? [t.genus] : [])))]).toEqual([]);
  for (const [name, k] of kinds) {
    expect(T.shapes[k.shape], name).toBeDefined();
    if (k.leaf) expect(Object.keys(T.clumps.atlas.styles), name).toContain(k.leaf);
    for (const pick of [0, 0.999]) expect(leafTile(k.leaf, pick), name).toBeLessThan(ATLAS_TILES);
  }
});

it("draws the surveyed conifers, once each, and leaves the Hyper trees as they were", () => {
  const drawn = drawnTrees(trees, buildings, roads), hyper = drawnTrees(trees, buildings, roads, true);
  expect(drawn.filter(conifer).length).toBeGreaterThan(150);
  expect(hyper.filter((t) => conifer(t) && trees.includes(t))).toEqual([]);
  const planted = drawn.filter((t) => !trees.includes(t));
  for (const t of drawn.filter((t) => conifer(t) && trees.includes(t))) for (const p of planted) expect(Math.hypot(p.x - t.x, p.z - t.z)).toBeGreaterThanOrEqual(T.replantGap);
  for (const list of [drawn, hyper]) expect(treeGroups(list, list === hyper).reduce((n, g) => n + g.list.length, 0)).toBe(list.filter((t) => list === drawn || !conifer(t)).length);
  expect(treeShape({ x: 0, z: 0, genus: "Ulmus" }, true)).toBe(3);
});

it("tints a kind's green to the color of that tree, ginkgos always gold and pines always green", () => {
  const pine = { x: 3, z: 9, height: 12, crownRadius: 3, genus: "Pinus" }, ginkgo = { ...pine, genus: "Ginkgo" };
  expect(leafColor(pine)).toEqual([...T.kinds["pine"]!.green]);
  expect(leafColor(ginkgo)).toEqual([...T.kinds["ginkgo"]!.autumn[0]!]);
  const kind = T.kinds["ginkgo"]!, { colors } = treeInstances([ginkgo], undefined, "broad", "green", kind);
  expect(colors[2]! * kind.green[2] / (colors[1]! * kind.green[1])).toBeCloseTo(kind.autumn[0]![2] / kind.autumn[0]![1], 5);
});
