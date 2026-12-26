import { CONFIG } from "../core/config";
import { grandPrixCourse as course } from "../modes/grandPrixCourse";
import { RACE_MAX_SEC } from "./race";

const rules = CONFIG.grandPrix.relay;
type Point = { x: number; z: number };
const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.z - b.z);
const length = course.reduce((sum, p, i) => sum + distance(p, course[(i + 1) % course.length]!), 0);

// Sample by distance so a long straight has as many checks per meter as a bend.
function gatesAlongCircuit(): Point[] {
  const gates: Point[] = [];
  let meters = 0;
  for (let i = 0; i < course.length && gates.length < rules.gates; i++) {
    const point = course[i]!;
    if (meters >= length * gates.length / rules.gates) gates.push(point);
    meters += distance(point, course[(i + 1) % course.length]!);
  }
  return gates;
}
const gates = gatesAlongCircuit();

export interface GrandPrixLap { startMs: number; next: number; atLine: boolean }

/** Follow only the shared Formula SAE car. The first pose after lights out should still be at the grid.
 * The reach allows for a few frames between poses, including just before the finish message. */
export function seenGrandPrix(lap: GrandPrixLap, car: Point | null, now: number): GrandPrixLap | null {
  if (!car || now - lap.startMs > RACE_MAX_SEC * 1000) return null;
  const atLine = distance(car, gates[0]!) <= rules.reachM;
  if (!lap.next && !atLine) return null;
  const gate = gates[lap.next];
  if (!gate || distance(car, gate) > rules.reachM) return { ...lap, atLine };
  const earliestSec = (length * lap.next / rules.gates - rules.reachM) / rules.maxAvgMps;
  if ((now - lap.startMs) / 1000 + rules.slackSec < earliestSec) return null;
  return { ...lap, next: lap.next + 1, atLine };
}

export function grandPrixCounts(lap: GrandPrixLap, sec: number, now: number): boolean {
  return lap.next === gates.length && lap.atLine && sec >= length / rules.maxAvgMps && sec <= RACE_MAX_SEC
    && Math.abs((now - lap.startMs) / 1000 - sec) <= rules.slackSec;
}
