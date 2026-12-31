import { downtown } from "../../shared/broadway/frame";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { barLines } from "../props/barLines";
import { barRush } from "../props/campusSchedule";
import type { Crowd } from "./crowd";

const L = CONFIG.broadway.night.line, TICK = CONFIG.crowd.social.tickSec;

/** From nine at night there is a line outside every bar on Broadway and somebody deciding who gets in. The people come from the crowd's own pool. */
export class BarLines implements System {
  private lines = barLines().map((line) => ({ ...line, wait: Math.random() * L.admit[1] }));
  private t = 0;

  constructor(private crowd: Crowd, private player: () => { x: number; z: number }, private hour: () => number) {}

  update(dt: number): void {
    if ((this.t -= dt) > 0) return;
    this.t = TICK;
    const p = this.player(), rush = downtown(p.x) ? barRush(this.hour()) : 0;
    if (!rush) return;
    for (const l of this.lines) {
      if (Math.hypot(l.door.x - p.x, l.door.z - p.z) > L.range) continue;
      this.crowd.stage(`bouncer:${l.name}`, [l.bouncer], L.joinM);
      this.crowd.stage(`line:${l.name}`, l.spots.slice(0, Math.ceil(l.spots.length * rush * this.crowd.nightScale)), L.joinM);
      if ((l.wait -= TICK) > 0) continue;
      l.wait = L.admit[0] + Math.random() * (L.admit[1] - L.admit[0]);
      this.crowd.admit(`line:${l.name}`, l.spots, l.door);
    }
  }
}
