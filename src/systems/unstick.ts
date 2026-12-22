import { Vector3 } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { findOpen, findSpot, type Ground, SolidTris, standAt } from "../player/freeSpot";
import { trianglesIn } from "../player/solidTris";
import type { Walker } from "../player/walker";

const F = CONFIG.unstick, HIGH = 1e4;

/**
 * Puts the player where they can move. The K key asks for it (reset). A teleport lands first and is checked once the ground there has
 * streamed in, because until then there are no walls to check against.
 */
export class Unstick implements System {
  private landed = false;

  constructor(
    private walker: Walker,
    private allowed: (x: number, z: number) => boolean, // outside every building and on the map
    private ready: (x: number, z: number) => boolean, // the chunks around here are built and solid
    private heightAt: (x: number, z: number) => number,
  ) {}

  /** Teleport to (x, z), on the ground. */
  land(x: number, z: number, yaw: number): void {
    this.walker.placeAt(x, this.heightAt(x, z) + F.lifts[2], z, yaw);
    this.landed = true;
  }

  update(): void {
    const p = this.walker.pose;
    if (!this.landed || !this.ready(p.x, p.z)) return;
    this.landed = false;
    if (this.walker.indoors) return; // walked in before the check came round
    const g = this.ground();
    if (!standAt(g, p.x, p.y, p.z, this.walker.bodyShape)) this.go(g, 0);
  }

  /** The closest spot at least a stride away where the player can move, so pressing it again tries another. */
  reset(): void { this.go(this.ground(), F.moveM); }

  private go(g: Ground, minM: number): void {
    const p = this.walker.pose, spot = findSpot(g, p, this.walker.bodyShape, minM);
    if (spot) return this.walker.placeAt(spot.x, spot.y, spot.z, p.yaw);
    const { x, z } = findOpen(g, p);
    this.walker.placeAt(x, this.heightAt(x, z) + F.lifts[2], z, p.yaw);
  }

  private ground(): Ground {
    const spare = F.solidsM - F.roamM - this.walker.bodyShape.r;
    let solids: SolidTris | null = null, cx = 0, cz = 0;
    return {
      allowed: this.allowed,
      clear: (x, z, r, feetY) => this.walker.colliders?.clear(x, z, r, feetY) ?? true,
      solids: (x, z) => { // candidates come ring by ring, so neighbors share a gathering
        if (!solids || Math.max(Math.abs(x - cx), Math.abs(z - cz)) > spare) {
          cx = x; cz = z;
          solids = new SolidTris(trianglesIn(this.walker.solidMeshes, new Vector3(x - F.solidsM, -HIGH, z - F.solidsM), new Vector3(x + F.solidsM, HIGH, z + F.solidsM)));
        }
        return solids;
      },
    };
  }
}
