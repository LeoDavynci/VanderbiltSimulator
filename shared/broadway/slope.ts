// Sets a storefront on its sloping sidewalk: doors stand on the ground in front of them, and on the long fronts and the side streets everything
// near the sidewalk steps down with it while the upper floors stay level.
import { type Lot, type Op, type Sign, type Win } from "./kit";
import { LEVELS, type Level } from "./levels";
import { STRIP_LEVELS } from "../strips/levels";

export type Side = "front" | "left" | "right";
export const levelOf = (id: string): Level | undefined => LEVELS[id] ?? STRIP_LEVELS[id];
/** Ground along a wall minus the ground at the middle of the front, at x. */
export function drop(id: string, x: number, side: Side = "front"): number {
  const l = levelOf(id);
  if (!l) return 0;
  const line = l[side] ?? [], i = Math.min(line.length - 1, Math.max(0, x / l.step)), a = Math.floor(i), b = Math.min(line.length - 1, a + 1);
  return line.length ? line[a]! + (line[b]! - line[a]!) * (i - a) : 0;
}
const LEVEL = 4; // from this height up nothing follows the ground
const moved = (y: number, d: number): number => (y < LEVEL ? y + d * (1 - y / LEVEL) : y);

function face(l: Lot, side: Side, windows: readonly Win[], ops: readonly Op[], signs: readonly Sign[]): { windows: Win[]; ops: Op[]; signs: Sign[] } {
  const at = (x: number): number => drop(l.id, x, side);
  return {
    windows: windows.map((w) => ({ ...w, y: moved(w.y, at(w.x)) })),
    signs: signs.map((s) => (s.blade === undefined ? { ...s, y: moved(s.y, at(s.x)) } : s)),
    ops: ops.map((o): Op => {
      if (!("x" in o)) return o;
      if (o.k !== "box") return { ...o, y: moved(o.y, at(o.x)) };
      if (o.y + o.h <= LEVEL && o.y >= 0.05) return { ...o, y: moved(o.y, at(o.x)) };
      const low = moved(o.y, o.y < 0.05 ? Math.min(at(o.x - o.w / 2), at(o.x + o.w / 2)) : at(o.x)); // the board keeps its top and reaches the ground
      return { ...o, y: low, h: (o.h < 1.6 && o.y < 0.05 ? o.y + o.h + at(o.x) : moved(o.y + o.h, at(o.x))) - low, ground: o.y < 0.05 };
    }),
  };
}

export function onSlope(l: Lot): Lot {
  const front = l.follow ? face(l, "front", l.windows, l.ops, l.signs) : {};
  const doors = l.doors.map((d) => ({ ...d, y: (d.y ?? 0) + drop(l.id, d.x) }));
  if (!l.flank) return { ...l, ...front, doors };
  const f = l.flank, side = f.at;
  return { ...l, ...front, doors, flank: { ...f, ...face(l, side, f.windows, f.ops ?? [], f.signs ?? []), doors: (f.doors ?? []).map((d) => ({ ...d, y: (d.y ?? 0) + drop(l.id, d.x, side) })) } };
}
