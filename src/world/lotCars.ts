// Cars left standing in parking lots: one body per kind and paint, stamped where they stand, with something to bump into.
import type { Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { Colliders } from "../props/colliders";
import { writeMatrix } from "../props/instanceLod";
import { InstanceSet } from "../props/instanceSet";
import { buildCarMesh, buildFarCarMesh, type CarKind } from "./vehicleMeshes";

/** paint: any whole number, taken round the traffic's colors. yaw as for everything else, 0 facing north. */
export interface ParkedCar { x: number; z: number; yaw: number; kind: CarKind; paint: number }

export function parkCars(scene: Scene, groundAt: (x: number, z: number) => number, cars: readonly ParkedCar[], name: string, colliders?: Colliders): InstanceSet[] {
  const paints = CONFIG.traffic.colors, groups = new Map<string, { kind: CarKind; color: number; at: ParkedCar[] }>(), { nearRadius, cosHalf, refillSec } = CONFIG.props;
  for (const c of cars) { const color = c.paint % paints.length, key = `${c.kind}${color}`, g = groups.get(key) ?? { kind: c.kind, color, at: [] }; g.at.push(c); groups.set(key, g); }
  return [...groups.values()].map(({ kind, color, at }) => {
    const levels = [buildCarMesh(scene, paints[color]!, kind), buildFarCarMesh(scene, paints[color]!)], m = new Float32Array(at.length * 16);
    at.forEach((q, i) => { writeMatrix(m, i, q.x, groundAt(q.x, q.z) + 0.06, q.z, q.yaw, 1, 1, 1); for (const e of [-1.4, 0, 1.4]) colliders?.add({ x: q.x + Math.sin(q.yaw) * e, z: q.z + Math.cos(q.yaw) * e, r: 0.95, y0: groundAt(q.x, q.z), h: 1.5 }); });
    levels.forEach((l, k) => { l.name = `${name}Parked_${kind}${color}_${k}`; });
    return new InstanceSet(scene, levels, m, new Float32Array(at.length * 4).fill(1), { farDist: CONFIG.lotCars.far, nearRadius, cosHalf, refillSec });
  });
}
