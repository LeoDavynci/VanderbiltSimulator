import { chunkKey } from "./chunkStreamer";
import type { PathJson } from "./paths";
import type { Pt } from "./pathsGeometry";
import { inArea } from "./groundCover";
import { chunkOf } from "../../shared/coords";

/** walks.json (tools/build/walks.ts): the true outlines of the campus walks, each inside one chunk, outer ring first. lines holds, for every mapped
 *  walk they replace, the stretches that are still drawn as a plain strip. */
export interface Walks { lines: Record<string, Pt[][]>; shapes: Pt[][][] }
export const NO_WALKS: Walks = { lines: {}, shapes: [] };

/** The mapped walks without the parts the outlines replace. */
export const strips = (paths: readonly PathJson[], { lines }: Walks): PathJson[] => paths.flatMap((p) => lines[p.id]?.map((points) => ({ ...p, points })) ?? [p]);
/** The outlines as paths, for everything that draws or tests paving. */
export const outlines = ({ shapes }: Walks): PathJson[] => shapes.map(([points, ...holes], i) => ({ id: `walk/${i}`, kind: "walk", width: 0, area: true, points: points!, holes }));

export type OnWalk = (x: number, z: number, r?: number) => boolean;
/** Whether a point, or a thing of radius r standing there, is on the outlined paving. */
export function walkTest({ shapes }: Walks): OnWalk {
  const cells = new Map<string, { kind: string; rings: Pt[][] }[]>();
  for (const rings of shapes) {
    const xs = rings[0]!.map((p) => p[0]), zs = rings[0]!.map((p) => p[1]);
    const { cx, cz } = chunkOf({ x: (Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2 }), k = chunkKey(cx, cz);
    cells.set(k, [...cells.get(k) ?? [], { kind: "walk", rings }]);
  }
  const at = (x: number, z: number): boolean => { const { cx, cz } = chunkOf({ x, z }); return cells.get(chunkKey(cx, cz))?.some((a) => inArea(x, z, a)) ?? false; };
  return (x, z, r = 0) => at(x, z) || (r > 0 && around(8).some(([dx, dz]) => at(x + dx * r, z + dz * r)));
}
const around = (n: number): Pt[] => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 2 * Math.PI), Math.sin((i / n) * 2 * Math.PI)]);

/** Moves things placed beside a mapped line to the nearest open ground off the real, wider paving. Those with none within `reach` go. */
export function besideWalks<T extends { x: number; z: number }>(list: readonly T[], onWalk: OnWalk, open: (x: number, z: number) => boolean, r: number, reach: number): T[] {
  return list.flatMap((p) => {
    if (!onWalk(p.x, p.z, r)) return [p];
    for (let d = 0.25; d <= reach; d += 0.25) for (const [dx, dz] of around(16)) {
      const x = p.x + dx * d, z = p.z + dz * d;
      if (!onWalk(x, z, r) && open(x, z)) return [{ ...p, x, z }];
    }
    return [];
  });
}
