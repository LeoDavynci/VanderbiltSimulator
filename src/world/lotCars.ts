// Cars left standing in parking lots: one body per kind and paint, stamped where they stand, with something to bump into.
import type { Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { Colliders } from "../props/colliders";
import { writeMatrix } from "../props/instanceLod";
import { buildCarMesh, type CarKind } from "./vehicleMeshes";

/** paint: any whole number, taken round the traffic's colors. yaw as for everything else, 0 facing north. */
export interface ParkedCar { x: number; z: number; yaw: number; kind: CarKind; paint: number }

export function parkCars(scene: Scene, groundAt: (x: number, z: number) => number, cars: readonly ParkedCar[], name: string, colliders?: Colliders): void {
  const paints = CONFIG.traffic.colors, groups = new Map<string, { kind: CarKind; color: number; at: ParkedCar[] }>();
  for (const c of cars) { const color = c.paint % paints.length, key = `${c.kind}${color}`, g = groups.get(key) ?? { kind: c.kind, color, at: [] }; g.at.push(c); groups.set(key, g); }
  for (const { kind, color, at } of groups.values()) {
    const body = buildCarMesh(scene, paints[color]!, kind), m = new Float32Array(at.length * 16);
    at.forEach((q, i) => { writeMatrix(m, i, q.x, groundAt(q.x, q.z) + 0.06, q.z, q.yaw, 1, 1, 1); for (const e of [-1.4, 0, 1.4]) colliders?.add({ x: q.x + Math.sin(q.yaw) * e, z: q.z + Math.cos(q.yaw) * e, r: 0.95, y0: groundAt(q.x, q.z), h: 1.5 }); });
    body.name = `${name}Parked_${kind}${color}`; body.isVisible = true; body.isPickable = false; body.thinInstanceSetBuffer("matrix", m, 16, true); body.freezeWorldMatrix();
  }
}
