// Pure: the lines outside the bars of Lower Broadway at night, along the wall from each door. Lengths and spacing are CONFIG.broadway.night.
import { BROADWAY, CROSS } from "../../shared/broadway/frame";
import { frontOf, lotPoint, LOTS, sideSign } from "../../shared/broadway/lots";
import { clearOfDoor, place } from "../../shared/broadway/street";
import { CONFIG } from "../core/config";
import type { StageSpot } from "./campusEvents";
import { rand01 } from "./streetProps";

const N = CONFIG.broadway.night, L = N.line;
/** door: where the first in line goes in. spots: the front of the line first, facing the door. bouncer: across the door from them. */
export interface BarLine { name: string; door: { x: number; z: number }; bouncer: StageSpot; spots: StageSpot[] }

export function barLines(): BarLine[] {
  const fronts = LOTS.filter((l) => !l.frame && frontOf(l) < 18), taken: { side: "N" | "S"; u: number }[] = [];
  return Object.entries(N.lines).flatMap(([name, n]) => {
    const lot = fronts.find((l) => l.name === name && !l.closed);
    if (!lot) return [];
    const { side } = lot, door = lot.doors.reduce((a, b) => (b.w > a.w ? b : a)), at = lotPoint(lot, door.x)[0], edge = door.w / 2 + L.door;
    const spot = (u: number, dir: number, role: StageSpot["role"], off: number): StageSpot => {
      const wall = frontOf(fronts.find((l) => l.side === side && u >= l.u[0] && u <= l.u[1]) ?? lot);
      return { ...place({ u, w: sideSign(lot) * (wall - off), turn: dir > 0 ? 180 : 0 }), role };
    };
    // Along the wall one way: past the doors of the neighbors, up to a corner or somebody else's line.
    const reach = (dir: number): number[] => {
      const us: number[] = [];
      for (let u = at + dir * edge; us.length < n; u += dir * L.spacing) {
        if (CROSS.some((c) => Math.abs(u - c.u) < c.half + L.corner) || taken.some((t) => t.side === side && Math.abs(t.u - u) < L.apart)) break;
        if (clearOfDoor(u, side, L.door / 2)) us.push(u);
      }
      return us;
    };
    const down = reach(1), up = reach(-1), dir = down.length >= up.length ? 1 : -1, us = dir > 0 ? down : up;
    if (!us.length) return [];
    taken.push(...[at, ...us].map((u) => ({ side, u })));
    const { x, z } = place({ u: at, w: sideSign(lot) * (frontOf(lot) - L.off), turn: 0 });
    return [{ name, door: { x, z }, bouncer: spot(at - dir * edge, -dir, "watch", L.off), spots: us.map((u, k) => spot(u, dir, "queue", L.off + (rand01(BROADWAY.grid, Math.round(at * 10) + k) - 0.5) * 2 * L.jitter)) }];
  });
}
