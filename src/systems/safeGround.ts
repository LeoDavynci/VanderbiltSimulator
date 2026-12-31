import { overRiver, FAR_BANK } from "../../shared/broadway/playArea";
import { chunkOf } from "../../shared/coords";
import type { System } from "../core/game";
import type { Walker } from "../player/walker";
import { chunkKey } from "../world/chunkStreamer";

const FALL_MARGIN = 3; // meters below the terrain before we call it a fall through the world

// Keeps the player on the map. Outside the terrain data there is no ground, and a chunk that has not streamed in yet
// has no collider, so without this the player drops through and the screen is just sky.
export class SafeGround implements System {
  private last: { x: number; y: number; z: number } | null = null;

  constructor(private walker: Walker, private available: ReadonlySet<string>, private heightAt: (x: number, z: number) => number) {}

  update(): void {
    if (this.walker.indoors) return;
    const p = this.walker.pose;
    const c = chunkOf({ x: p.x, z: p.z });
    if (!this.available.has(chunkKey(c.cx, c.cz))) {
      if (overRiver(p.x, p.z)) {
        if (p.y < FAR_BANK.water - FALL_MARGIN) this.walker.rescue(p.x, FAR_BANK.water + 1, p.z);
        return;
      }
      // Walked off the data: put them back where they last stood.
      if (this.last) this.walker.rescue(this.last.x, this.last.y, this.last.z);
      return;
    }
    const h = this.heightAt(p.x, p.z);
    if (p.y < h - FALL_MARGIN) {
      this.walker.rescue(p.x, h + 1, p.z);
      return;
    }
    this.last = { x: p.x, y: p.y, z: p.z };
  }
}
