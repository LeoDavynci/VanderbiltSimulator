import { Mesh, type Scene } from "@babylonjs/core";
import { STALLS } from "../../shared/fitBookstore";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import type { Colliders } from "../props/colliders";
import { rand01 } from "../props/streetProps";
import { buildCarMesh, type CarKind } from "./vehicleMeshes";

const P = CONFIG.parkedCars;
export interface ParkedCar { x: number; z: number; yaw: number; kind: CarKind; paint: number }

/** Cars standing in the bookstore lot: the same bays are taken every time. Bays by the marked accessible aisle and the drive stay empty. */
export function parkedCars(stalls: readonly { u: number; w: number; shops: boolean }[] = STALLS): ParkedCar[] {
  return stalls.flatMap(({ u, w, shops }, i): ParkedCar[] => {
    if (rand01(i, 7) > P.share) return [];
    const [x, z] = gridPoint(P.grid, u + (rand01(i, 8) - 0.5) * P.jitter, w + (rand01(i, 9) - 0.5) * P.jitter);
    // Nose in: toward the shops (+w) or toward the street (-w).
    const yaw = ((P.grid + (shops ? 90 : -90) + (rand01(i, 10) - 0.5) * P.skewDeg) * Math.PI) / 180;
    return [{ x, z, yaw, kind: P.kinds[Math.floor(rand01(i, 11) * P.kinds.length)]!, paint: Math.floor(rand01(i, 12) * P.colors.length) }];
  });
}

/** One merged mesh for the whole lot (one draw call), gone beyond the view distance. */
export function loadShopLotCars(scene: Scene, heightAt: (x: number, z: number) => number, colliders: Colliders): Mesh | null {
  const meshes = parkedCars().map((car) => {
    const mesh = buildCarMesh(scene, P.colors[car.paint]!, car.kind), fx = Math.sin(car.yaw), fz = Math.cos(car.yaw), half = P.axle;
    const front = heightAt(car.x + fx * half, car.z + fz * half), back = heightAt(car.x - fx * half, car.z - fz * half);
    mesh.position.set(car.x, (front + back) / 2 + P.lift, car.z);
    mesh.rotation.set(-Math.atan2(front - back, half * 2), car.yaw, 0);
    for (const s of [-1, 1]) colliders.add({ x: car.x + fx * half * s, z: car.z + fz * half * s, r: P.colliderR, y0: Math.min(front, back), h: P.colliderH });
    return mesh;
  });
  const merged = meshes.length ? Mesh.MergeMeshes(meshes, true, true) : null;
  if (!merged) return null;
  merged.name = "parkedCars";
  merged.addLODLevel(P.viewDistance, null);
  merged.freezeWorldMatrix();
  return merged;
}
