// Cars standing in the lots round 21st and Grand (shared/midtownCorner.ts), on the slope of the lot. A lot near the player draws the full
// models, one thin instanced mesh per paint; a lot farther off draws one simple mesh for all its cars. They block the player like trees do.
import { Matrix, Quaternion, Vector3, type Mesh, type Scene } from "@babylonjs/core";
import { parkedCars, type ParkedCar } from "../../shared/midtownCorner";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import type { Colliders } from "../props/colliders";
import { buildCarMesh, buildFarCarMesh } from "./vehicleMeshes";

type HeightAt = (x: number, z: number) => number;
const P = CONFIG.midtown.parked;
interface LotCars { near: Mesh[]; far: Mesh; x0: number; x1: number; z0: number; z1: number }

/** Pure: a car's transform, wheels on the paving. */
function place(c: ParkedCar, groundAt: HeightAt): Matrix {
  const d = 1.4, across = 0.8, sin = Math.sin(c.yaw), cos = Math.cos(c.yaw);
  const front = groundAt(c.x + sin * d, c.z + cos * d), back = groundAt(c.x - sin * d, c.z - cos * d), left = groundAt(c.x - cos * across, c.z + sin * across), right = groundAt(c.x + cos * across, c.z - sin * across);
  return Matrix.Compose(Vector3.One(), Quaternion.RotationYawPitchRoll(c.yaw, -Math.atan2(front - back, 2 * d), Math.atan2(right - left, 2 * across)), new Vector3(c.x, (front + back) / 2 + CONFIG.massing.groundPaint.lift, c.z));
}

export function loadParkedCars(scene: Scene, groundAt: HeightAt, colliders?: Colliders): System {
  const cars = parkedCars(P.share, P.variants.length), lots: LotCars[] = [];
  const instance = (mesh: Mesh, name: string, list: readonly ParkedCar[]): Mesh => {
    const data = new Float32Array(list.length * 16);
    list.forEach((c, i) => place(c, groundAt).copyToArray(data, i * 16));
    mesh.name = name;
    mesh.thinInstanceSetBuffer("matrix", data, 16, true);
    mesh.thinInstanceRefreshBoundingInfo();
    mesh.isVisible = true;
    mesh.receiveShadows = true;
    mesh.freezeWorldMatrix();
    mesh.setEnabled(false);
    return mesh;
  };
  for (const lot of new Set(cars.map((c) => c.lot))) {
    const mine = cars.filter((c) => c.lot === lot), xs = mine.map((c) => c.x), zs = mine.map((c) => c.z);
    const near = P.variants.flatMap(([kind, color], v) => {
      const list = mine.filter((c) => c.variant === v);
      return list.length ? [instance(buildCarMesh(scene, [...color], kind), `parked_${lot}_${v}`, list)] : [];
    });
    const far = instance(buildFarCarMesh(scene), `parkedFar_${lot}`, mine);
    far.thinInstanceSetBuffer("color", new Float32Array(mine.flatMap((c) => [...P.variants[c.variant]![1], 1])), 4, true);
    lots.push({ near, far, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) });
    for (const c of mine) for (const e of [-1, 1])
      colliders?.add({ x: c.x + Math.sin(c.yaw) * P.colliderAt * e, z: c.z + Math.cos(c.yaw) * P.colliderAt * e, r: P.colliderR, y0: groundAt(c.x, c.z), h: P.height });
  }
  return {
    update() {
      const eye = scene.activeCamera?.globalPosition;
      if (!eye) return;
      for (const lot of lots) {
        const away = Math.hypot(Math.max(lot.x0 - eye.x, 0, eye.x - lot.x1), Math.max(lot.z0 - eye.z, 0, eye.z - lot.z1), eye.y - groundAt(lot.x0, lot.z0));
        const close = away < P.detail, seen = away < P.drawDistance;
        if (lot.far.isEnabled(false) !== (seen && !close)) lot.far.setEnabled(seen && !close);
        for (const m of lot.near) if (m.isEnabled(false) !== close) m.setEnabled(close);
      }
    },
  };
}
