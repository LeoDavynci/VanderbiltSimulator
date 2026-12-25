// A live class as a timetable: what the professor is doing at any second, and how much of the board is written. Pure, no engine imports, so everybody who
// looks at the same clock sees the same moment of it.
import type { Chalk, LiveLecture } from "../../shared/lectures";
import { CONFIG } from "../core/config";
import { speechBeats } from "../systems/voiceMath";

const C = CONFIG.liveClass;
export type Facing = "board" | "class" | "left" | "right";
/** One stretch of a class. x: place along the board, 0 to 1 of its width. off: meters from the wall. */
interface Stretch { from: number; sec: number; kind: "walk" | "write" | "talk" | "wipe" | "rest"; x: readonly [number, number]; off: readonly [number, number]; done: number; chalk?: Chalk; line?: string }
export interface Timetable { sec: number; stretches: readonly Stretch[]; chalk: readonly Chalk[]; wide: number }
export interface Moment {
  x: number; off: number; face: Facing; speed: number;
  done: number; part: number; // chalk finished, and the share of the next one
  wiped: number; // share of the board wiped clean from the left
  reach: number | null; // height of the chalk on the board while writing, 0 bottom to 1 top
  line: { text: string; since: number; sec: number; index: number } | null;
}

const lengthOf = (c: Chalk, wide: number, tall: number): number => c.k === "text" ? c.text.length : c.pts.slice(1).reduce((n, p, i) => n + Math.hypot((p[0] - c.pts[i]![0]) * wide, (p[1] - c.pts[i]![1]) * tall), 0);
/** How wide a line of chalk is, as a share of the board: the hand has to end up there. */
const textShare = (c: Extract<Chalk, { k: "text" }>, wide: number, tall: number): number => (c.text.length * c.size * tall * C.letter) / wide;
/** Where the hand is, part of the way through. */
export function chalkAt(c: Chalk, part: number, wide: number, tall: number): readonly [number, number] {
  if (c.k === "text") return [c.x + textShare(c, wide, tall) * part, c.y];
  let left = lengthOf(c, wide, tall) * part;
  for (let i = 1; i < c.pts.length; i++) { const [a, b] = [c.pts[i - 1]!, c.pts[i]!], n = Math.hypot((b[0] - a[0]) * wide, (b[1] - a[1]) * tall); if (left <= n && n > 0) return [a[0] + ((b[0] - a[0]) * left) / n, a[1] + ((b[1] - a[1]) * left) / n]; left -= n; }
  return c.pts[c.pts.length - 1]!;
}

export function timetable(lecture: LiveLecture): Timetable {
  const wide = (lecture.board.a[1] - lecture.board.a[0]) / lecture.plan.frame.pxPerM, tall = lecture.board.h, all: Stretch[] = [], chalk: Chalk[] = [];
  let at = 0, x: number = C.start, off: number = C.talkOff;
  const add = (s: Omit<Stretch, "from" | "done">): void => { all.push({ ...s, from: at, done: chalk.length }); at += s.sec; x = s.x[1]; off = s.off[1]; };
  const inside = (v: number): number => Math.min(C.span[1], Math.max(C.span[0], v));
  const walk = (to: number, toOff: number): void => { const n = Math.hypot((to - x) * wide, toOff - off); if (n > 0.02) add({ kind: "walk", sec: n / C.walkSpeed, x: [x, to], off: [off, toOff] }); };
  /** The body stands left of the hand that writes. */
  const beside = (hand: number): number => inside(hand - C.arm / wide);
  for (const step of lecture.steps) {
    for (const c of step.chalk ?? []) {
      walk(beside(chalkAt(c, 0, wide, tall)[0]), C.writeOff);
      const n = lengthOf(c, wide, tall);
      add({ kind: "write", sec: Math.max(C.leastWrite, n * (c.k === "text" ? C.letterSec : C.meterSec)), x: [x, beside(chalkAt(c, 1, wide, tall)[0])], off: [C.writeOff, C.writeOff], chalk: c });
      chalk.push(c);
    }
    step.say.forEach((line, i) => {
      if (i === 0) walk(inside(x > 0.5 ? x - C.aside / wide : x + C.aside / wide), C.talkOff); // out of the way of what was just written
      add({ kind: "talk", sec: speechBeats(line, C.voice).sec + C.breath, x: [x, x], off: [off, off], line });
    });
  }
  walk(C.span[0], C.writeOff);
  add({ kind: "wipe", sec: C.wipeSec, x: [C.span[0], C.span[1]], off: [C.writeOff, C.writeOff] });
  walk(C.start, C.talkOff);
  add({ kind: "rest", sec: C.restSec, x: [C.start, C.start], off: [C.talkOff, C.talkOff] });
  return { sec: at, stretches: all, chalk, wide };
}

export function momentAt(plan: Timetable, clock: number, tall: number): Moment {
  const t = ((clock % plan.sec) + plan.sec) % plan.sec, after = plan.stretches.findIndex((q) => q.from > t), index = after < 0 ? plan.stretches.length - 1 : Math.max(0, after - 1), s = plan.stretches[index]!, part = Math.min(1, (t - s.from) / s.sec);
  const wipeAt = plan.stretches.findIndex((q) => q.kind === "wipe"), x = s.x[0] + (s.x[1] - s.x[0]) * part, off = s.off[0] + (s.off[1] - s.off[0]) * part;
  const across = Math.abs(s.x[1] - s.x[0]) * plan.wide, face: Facing = s.kind === "write" ? "board" : s.kind === "talk" || s.kind === "rest" ? "class" : s.kind === "wipe" || across > Math.abs(s.off[1] - s.off[0]) ? (s.x[1] > s.x[0] ? "right" : "left") : s.off[1] < s.off[0] ? "board" : "class";
  return {
    x, off, face: s.kind === "wipe" ? "board" : face, speed: s.kind === "walk" ? C.walkSpeed : s.kind === "wipe" ? across / s.sec : 0,
    done: s.done, part: s.kind === "write" ? part : 0, wiped: index > wipeAt ? 1 : index === wipeAt ? part : 0,
    reach: s.kind === "write" ? 1 - chalkAt(s.chalk!, part, plan.wide, tall)[1] : s.kind === "wipe" ? 0.5 + 0.3 * Math.sin(part * C.wipeStrokes * Math.PI * 2) : null,
    line: s.kind === "talk" ? { text: s.line!, since: t - s.from, sec: s.sec, index } : null,
  };
}
