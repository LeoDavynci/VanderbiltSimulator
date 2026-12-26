import { dirOf, rightOf, toPlanPx, toUw, type PlanElevator, type PlanFrame, type PlanPoint, type Uw } from "../../shared/interiorPlan";
import type { ReadyElevator } from "./planFloor";

export interface ElevatorFloor { id: string; frame: PlanFrame; elevators: readonly ReadyElevator[] }
/** How far apart the same doorway may be on two floors, meters, and how much its direction may differ, degrees. */
const SAME_PLACE = 1, SAME_WAY = 15;

/** One plan entry for each car, listing every floor that has its doorway in the same place, facing the same way. `left` names the
 * doorways that got no entry: found on one floor only, or the other side of a car that opens on two. */
export function matchElevators(floors: readonly ElevatorFloor[]): { elevators: PlanElevator[]; left: string[] } {
  interface Stop extends ReadyElevator { floor: string; frame: PlanFrame; uw: Uw; out: Uw }
  const cars: Stop[][] = [];
  for (const { id, frame, elevators } of floors) for (const e of elevators) {
    const ahead = dirOf(frame, e.faces), right = rightOf(ahead);
    const turn = (e.turn ?? 0) * Math.PI / 180, out: Uw = [ahead[0] * Math.cos(turn) + right[0] * Math.sin(turn), ahead[1] * Math.cos(turn) + right[1] * Math.sin(turn)];
    const stop: Stop = { ...e, floor: id, frame, uw: toUw(frame, e.at), out };
    const apart = ([first]: Stop[]): number => Math.hypot(first!.uw[0] - stop.uw[0], first!.uw[1] - stop.uw[1]);
    const same = cars.filter((car) => car.every((s) => s.floor !== id) && apart(car) < SAME_PLACE
      && car[0]!.out[0] * out[0] + car[0]!.out[1] * out[1] > Math.cos(SAME_WAY * Math.PI / 180)).sort((p, q) => apart(p) - apart(q))[0];
    if (same) same.push(stop);
    else cars.push([stop]);
  }
  const taken = new Set<string>(), elevators: PlanElevator[] = [], left: string[] = [];
  for (const car of cars.sort((p, q) => q.length - p.length)) {
    const [first] = car, name = (s: Stop): string => `${s.room} on floor ${s.floor}`;
    // Between the floors' own positions, as their drawings never line up exactly.
    const middle: Uw = [0, 1].map((i) => car.reduce((sum, s) => sum + s.uw[i]!, 0) / car.length) as Uw;
    if (car.some((s) => taken.has(name(s)))) left.push(`${car.map(name).join(", ")}: also opens to the ${first!.faces}`);
    else if (car.length < 2) left.push(`${name(first!)}: no other floor has a doorway there`);
    else elevators.push({
      car: first!.room, at: toPlanPx(first!.frame, middle).map((v) => Math.round(v * 10) / 10) as unknown as PlanPoint, faces: first!.faces, ...(first!.turn === undefined ? {} : { turn: first!.turn }),
      width: car.map((s) => s.width).sort((p, q) => p - q)[(car.length - 1) >> 1]!, floors: car.map((s) => s.floor),
    });
    for (const s of car) taken.add(name(s));
  }
  return { elevators, left };
}
