// The parking lots of the storefront streets round campus (shared/strips), filled the first time a player comes near.
import type { Scene } from "@babylonjs/core";
import { STRIPS, stripCars } from "../../shared/strips";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import type { Colliders } from "../props/colliders";
import { parkCars } from "./parkedCars";

export function loadStripYards(scene: Scene, groundAt: (x: number, z: number) => number, player: () => { x: number; z: number }, colliders?: Colliders): System {
  const waiting = new Set(STRIPS.filter((s) => s.cars?.length)), R = CONFIG.broadway.signs.stripReach;
  return {
    update: () => {
      for (const s of waiting) {
        const cars = stripCars(s), at = player();
        if (!cars.some((c) => Math.hypot(c.x - at.x, c.z - at.z) < R)) continue;
        waiting.delete(s); parkCars(scene, groundAt, cars, `strip${s.id}`, colliders);
        break; // one lot a frame
      }
    },
  };
}
