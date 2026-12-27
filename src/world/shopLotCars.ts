import { Matrix, Quaternion, Vector3, type Scene } from "@babylonjs/core";
import { STALLS } from "../../shared/fitBookstore";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import type { Colliders } from "../props/colliders";
import { InstanceSet } from "../props/instanceSet";
import { rand01 } from "../props/streetProps";
import { buildCarMesh, buildFarCarMesh, type CarKind } from "./vehicleMeshes";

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

/** One set of standing cars per kind and paint, nose up or down with the slope, gone beyond the view distance. */
export function loadShopLotCars(scene: Scene, heightAt: (x: number, z: number) => number, colliders: Colliders): System {
  const groups = new Map<string, ParkedCar[]>(), { nearRadius, cosHalf, refillSec } = CONFIG.props;
  for (const car of parkedCars()) { const key = `${car.kind}${car.paint}`; (groups.get(key) ?? groups.set(key, []).get(key)!).push(car); }
  const sets = [...groups].map(([key, cars]) => {
    const matrices = new Float32Array(cars.length * 16), { kind, paint } = cars[0]!;
    cars.forEach((car, i) => {
      const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw), half = P.axle;
      const front = heightAt(car.x + fx * half, car.z + fz * half), back = heightAt(car.x - fx * half, car.z - fz * half);
      Matrix.Compose(Vector3.One(), Quaternion.RotationYawPitchRoll(car.yaw, -Math.atan2(front - back, half * 2), 0), new Vector3(car.x, (front + back) / 2 + P.lift, car.z)).copyToArray(matrices, i * 16);
      for (const s of [-1, 1]) colliders.add({ x: car.x + fx * half * s, z: car.z + fz * half * s, r: P.colliderR, y0: Math.min(front, back), h: P.colliderH });
    });
    const levels = [buildCarMesh(scene, P.colors[paint]!, kind), buildFarCarMesh(scene, P.colors[paint]!)];
    levels.forEach((l, k) => { l.name = `shopParked_${key}_${k}`; });
    return new InstanceSet(scene, levels, matrices, new Float32Array(cars.length * 4).fill(1), { farDist: [CONFIG.lotCars.far[0], P.viewDistance], nearRadius, cosHalf, refillSec });
  });
  return { update: (dt) => sets.forEach((s) => s.update(dt)), dispose: () => sets.forEach((s) => s.dispose()) };
}
