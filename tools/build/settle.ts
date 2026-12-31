// npx tsx tools/build/settle.ts
// Survey and lidar trunks, and mapped benches, that stand in a building, a walk, a road or water move to the nearest open ground beside it. The
// full tree build (trees.ts) runs this last. On its own it patches public/world/trees.json, for checkouts without the survey files.
import { readFileSync, writeFileSync } from "node:fs";
import type { BuildingSpec } from "../../shared/buildingSpecs";
import { CONFIG } from "../../src/core/config";
import { onGameLawn } from "../../src/props/lawnVenues";
import { benchPoints, groundUse } from "../../src/props/placement";
import { plantedBenches, plantedTrees } from "../../src/props/treeClearings";
import { fittedTerracePaths, type PathJson } from "../../src/world/paths";
import { along, rackHoops } from "../../src/world/siteProps";
import { outlines, type Walks } from "../../src/world/walkShapes";
import { drawnBenches, treeSpecies, treeTest, type TreesJson } from "../../src/world/trees";
import type { SiteProp, SiteProps } from "../../src/world/sitePropsData";
import { moveOntoLawn } from "./lawn";
import { crownFits, crownWalls, fitTreeAtWalls } from "./treeCrowns";

const read = <T>(file: string): T => JSON.parse(readFileSync(`public/world/${file}`, "utf8")) as T;
export const worldSite = () => {
  const buildings = read<{ id: string; footprint: [number, number][] }[]>("buildings.json"), paths = read<PathJson[]>("paths.json"), walks = read<Walks>("walks.json");
  const fits = read<BuildingSpec[]>("building-specs.json");
  return { buildings, paths, walls: crownWalls(buildings, fits), use: groundUse({ buildings, fits, ways: [...paths.flatMap(fittedTerracePaths), ...outlines(walks)] }) };
};
export type Site = ReturnType<typeof worldSite>;

const RACK_EDGE = 0.35; // m: clearance around every bike rack hoop
const PROP_EDGE = 0.35; // m: clearance around street furniture
const BENCH_EDGE = 0.35; // m: clearance around bench center and seat ends
const BENCH_GAP = 0.45; // m: clearance when relocating a bench
const FENCE_STEP = 0.5; // m: sample step when cutting fences out of roads/buildings

const trunkRadius = (crownRadius: number): number => {
  const CC = CONFIG.colliders;
  return Math.min(CC.trunkMax, Math.max(CC.trunkMin, crownRadius * CONFIG.trees.sizeMul * CC.trunkFrac));
};

/** Moves what is misplaced off roads, sidewalks, paving, buildings, walls and water onto nearby grass (or drops it). Hand-planted trees keep their spot when pruning alone suffices. */
export function settle({ trees, benches, planted: previous }: TreesJson, { buildings, paths, use, walls }: Site): TreesJson & { moved: number; dropped: number } {
  const { edge, gap, maxMove, step, apart } = CONFIG.trees.settle, drawn = treeTest(buildings, paths);
  const originals = previous ?? plantedTrees();
  const hand = new Set([...originals, ...plantedBenches()].map((p) => `${p.x},${p.z}`));
  const cell = (x: number, z: number): string => `${Math.floor(x / apart)},${Math.floor(z / apart)}`, taken = new Map<string, { x: number; z: number }[]>();
  const add = (t: { x: number; z: number }): void => { const k = cell(t.x, t.z); (taken.get(k) ?? taken.set(k, []).get(k)!).push(t); };
  const relocate = (from: { x: number; z: number }, to: { x: number; z: number }): void => {
    const bucket = taken.get(cell(from.x, from.z))!;
    bucket.splice(bucket.indexOf(from), 1);
    add(to);
  };
  /** No other trunk or bench within `apart`: a pushed one must not land in its neighbor. */
  const roomy = (self: object, x: number, z: number): boolean => [-1, 0, 1].every((i) => [-1, 0, 1].every((j) =>
    !taken.get(cell(x + i * apart, z + j * apart))?.some((o) => o !== self && Math.hypot(o.x - x, o.z - z) < apart)));
  const surveyed = trees.filter(drawn);
  const conifers = surveyed.filter(t => treeSpecies(t) === "conifer");
  const apartFrom = (x: number, z: number, others: { x: number; z: number }[]) =>
    others.every(p => Math.hypot(x - p.x, z - p.z) >= CONFIG.trees.replantGap);
  [...surveyed, ...originals, ...drawnBenches(benches, paths)].forEach(add);
  let moved = 0, dropped = 0;
  const place = <T extends { x: number; z: number }>(t: T, r: number, openAt: (x: number, z: number, pad: number) => boolean, stays: (x: number, z: number) => boolean): T[] => {
    if (openAt(t.x, t.z, r)) return [t];
    const to = moveOntoLawn([t], (px, pz) => { // tested as rounded for the file
      const x = +px.toFixed(2), z = +pz.toFixed(2);
      return openAt(x, z, r) && openAt(x, z, gap) && roomy(t, x, z) && stays(x, z);
    }, 0, maxMove, step)[0]!;
    if (to !== t) { moved++; add(to); return [to]; }
    dropped++;
    return [];
  };
  const treeOpen = (x: number, z: number, pad: number): boolean => use(x, z) === null && use(x, z, pad) === null;
  const benchOpen = (yaw: number) => (x: number, z: number, pad: number): boolean =>
    benchPoints({ x, z, yaw }).every(([px, pz]) => use(px, pz) === null && use(px, pz, pad) === null);
  // A planted tree may already occupy a built-in planter. Only new locations
  // need bare ground, but every location has to clear the walls.
  const planted = originals.flatMap(t => {
    const fitted = fitTreeAtWalls(t, walls, p => (p.x === t.x && p.z === t.z)
      || (!onGameLawn(p.x, p.z) && treeOpen(p.x, p.z, gap) && treeOpen(p.x, p.z, Math.max(edge, trunkRadius(p.crownRadius)))
        && roomy(t, p.x, p.z) && apartFrom(p.x, p.z, conifers)), true);
    if (!fitted) { dropped++; return []; }
    if (fitted !== t) { moved++; relocate(t, fitted); }
    return [fitted];
  });
  const out = {
    planted,
    trees: trees.flatMap((t) => {
      if (!drawn(t) || hand.has(`${t.x},${t.z}`)) return [t];
      const pad = Math.max(edge, trunkRadius(t.crownRadius));
      const fitted = fitTreeAtWalls(t, walls, p => {
        const stays = p.x === t.x && p.z === t.z;
        return treeOpen(p.x, p.z, Math.max(edge, trunkRadius(p.crownRadius))) && drawn(p) &&
          (stays || (treeOpen(p.x, p.z, gap) && !onGameLawn(p.x, p.z) && roomy(t, p.x, p.z)
            && (treeSpecies(p) !== "conifer" || apartFrom(p.x, p.z, planted))));
      });
      if (!fitted) { dropped++; return []; }
      if (fitted !== t) { moved++; relocate(t, fitted); return [fitted]; }
      return place(t, pad, treeOpen, (x, z) => {
        const candidate = { ...t, x, z };
        return !onGameLawn(x, z) && drawn(candidate) && crownFits(candidate, walls)
          && (treeSpecies(candidate) !== "conifer" || apartFrom(x, z, planted));
      });
    }),
    benches: benches.flatMap((b) => drawnBenches([b], paths).includes(b) && !hand.has(`${b.x},${b.z}`) ? place(b, BENCH_EDGE, benchOpen(b.yaw), (x, z) => benchOpen(b.yaw)(x, z, BENCH_GAP)) : [b]),
  };
  return { ...out, moved, dropped };
}

/** Street furniture and fences: keeps props on grass (off roads, sidewalks, paving, buildings, walls and water) and cuts fences out of roads/buildings. */
export function settleProps({ props, fences }: SiteProps, { use }: Pick<Site, "use">): SiteProps & { moved: number; dropped: number } {
  const { maxMove, step } = CONFIG.trees.settle;
  const pointOpen = (x: number, z: number, r: number): boolean => use(x, z) === null && use(x, z, r) === null;
  const rackOpen = (p: SiteProp, r: number): boolean => rackHoops(p).every((h) => pointOpen(h.x, h.z, r));
  let moved = 0, dropped = 0;
  const placed = props.flatMap((p) => {
    if (p.kind === "rack") {
      if (rackOpen(p, RACK_EDGE)) return [p];
      for (let d = step; d <= maxMove; d += step) {
        for (let i = 0; i < 16; i++) {
          const x = +(p.x + Math.cos((i * Math.PI) / 8) * d).toFixed(2), z = +(p.z + Math.sin((i * Math.PI) / 8) * d).toFixed(2);
          for (const yaw of [p.yaw, +(p.yaw + Math.PI / 2).toFixed(3)]) {
            const cand = { ...p, x, z, yaw };
            if (rackOpen(cand, RACK_EDGE)) { moved++; return [cand]; }
          }
        }
      }
      dropped++;
      return [];
    }
    if (pointOpen(p.x, p.z, PROP_EDGE)) return [p];
    const to = moveOntoLawn([p], (x, z) => pointOpen(+x.toFixed(2), +z.toFixed(2), 0.4), 0, maxMove, step)[0]!;
    if (to === p) { dropped++; return []; }
    moved++;
    return [{ ...p, x: +to.x.toFixed(2), z: +to.z.toFixed(2) }];
  });
  const open = fences.flatMap((f) => {
    const blockedKind = (x: number, z: number): boolean => ["building", "wall", "water", "road"].includes(use(x, z) ?? "");
    const sampled = along(f.points, FENCE_STEP);
    if (!sampled.some((q) => blockedKind(q.x, q.z))) return [f];
    const parts: (typeof f.points[number])[][] = [[]];
    for (const q of sampled) {
      if (blockedKind(q.x, q.z)) parts.push([]);
      else parts.at(-1)!.push([+q.x.toFixed(2), +q.z.toFixed(2)]);
    }
    return parts.filter((q) => q.length * FENCE_STEP > 1).map((points) => ({ ...f, points }));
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
  console.log(`${moved} moved or resized, ${dropped} dropped with no space nearby`);
  writeFileSync("public/world/trees.json", JSON.stringify(data));
}
