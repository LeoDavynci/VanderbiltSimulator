// The parking lots of the storefront streets round campus (shared/strips) and the cars parked along Lower Broadway, filled the first time a player comes
// near any of them. All lots share one set of cars per kind and paint: a set each for two dozen streets was most of what a phone kept in memory.
import type { Scene } from "@babylonjs/core";
import { STRIPS, stripCars } from "../../shared/strips";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import type { Colliders } from "../props/colliders";
import type { InstanceSet } from "../props/instanceSet";
import { broadwayCars } from "./broadwayStreet";
import { parkCars } from "./lotCars";

export function loadStripYards(scene: Scene, groundAt: (x: number, z: number) => number, player: () => { x: number; z: number }, colliders?: Colliders): System {
  const cars = [...STRIPS.flatMap(stripCars), ...broadwayCars()], R = CONFIG.broadway.signs.stripReach;
  let sets: InstanceSet[] | undefined;
  return {
    update: (dt) => {
      const at = player();
      if (!sets && cars.some((c) => Math.hypot(c.x - at.x, c.z - at.z) < R)) sets = parkCars(scene, groundAt, cars, "strip", colliders);
      sets?.forEach((s) => s.update(dt));
    },
  };
}
