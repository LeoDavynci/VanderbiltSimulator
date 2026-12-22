// npx tsx tools/build/commonsTrees.ts
// Lidar and survey trunks around The Ingram Commons that stand in a walk, a stair or a patio move to the nearest lawn beside it. The full
// tree build (trees.ts) runs this last. On its own it patches public/world/trees.json, for checkouts without the survey files.
import { readFileSync, writeFileSync } from "node:fs";
import { COMMONS_WALK_KINDS, commonsWayGap, inCommons, onCommonsPaving } from "../../src/props/commonsClear";
import { pointInRing } from "../../src/world/buildingParts";
import { moveOntoLawn } from "./lawn";

type P = [number, number];
const WORLD = "public/world/";
const MOVE = { walk: 0.45, road: 0.6, margin: 0.15, max: 4, step: 0.25 };

/** True on open ground in the Commons area: off every walk, road, building and fitted paving. */
export function commonsLawn(): (x: number, z: number) => boolean {
  const paths = JSON.parse(readFileSync(WORLD + "paths.json", "utf8")) as { kind: string; width: number; area?: true; points: P[] }[];
  const walk = commonsWayGap(paths, COMMONS_WALK_KINDS), road = commonsWayGap(paths, ["road"]);
  const houses = (JSON.parse(readFileSync(WORLD + "buildings.json", "utf8")) as { footprint: P[] }[]).map((b) => b.footprint).filter((ring) => ring.some(([x, z]) => inCommons(x, z)));
  return (x, z) => !onCommonsPaving(x, z) && !houses.some((ring) => pointInRing(x, z, ring)) && walk(x, z) >= MOVE.walk && road(x, z) >= MOVE.road;
}

export function offCommonsWalks<T extends { x: number; z: number }>(trees: readonly T[]): T[] {
  const soft = commonsLawn(), inside = trees.filter((t) => inCommons(t.x, t.z));
  const moved = new Map(moveOntoLawn(inside, soft, MOVE.margin, MOVE.max, MOVE.step).map((t, i) => [inside[i]!, t]));
  return trees.map((t) => moved.get(t) ?? t);
}

if (process.argv[1]?.endsWith("commonsTrees.ts")) {
  const data = JSON.parse(readFileSync(WORLD + "trees.json", "utf8")) as { trees: { x: number; z: number }[] };
  const trees = offCommonsWalks(data.trees);
  console.log(`${trees.filter((t, i) => t !== data.trees[i]).length} trees moved off the Commons walks`);
  writeFileSync(WORLD + "trees.json", JSON.stringify({ ...data, trees }));
}
