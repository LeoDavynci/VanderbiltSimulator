// Settles a storefront before it is built: openings are cut through the boards that would cover them, and windows make room for doors, posts
// and each other. So a description can say "a cream front with a wood panel and a door" without leaving the door behind the panel.
import type { Door, Lot, Op, Sign, Win } from "./kit";

type Box = Extract<Op, { k: "box" }>;
interface Hole { x0: number; x1: number; y0: number; y1: number }
const DOOR_GAP = 0.14, FRAME = 0.1, SLIM = 0.45, HIDDEN = 0.5;
const ofWin = (w: Win, gap = 0): Hole => ({ x0: w.x - w.w / 2 - gap, x1: w.x + w.w / 2 + gap, y0: w.y - gap, y1: w.y + w.h + gap });
const ofDoor = (d: Door, gap = DOOR_GAP): Hole => ({ x0: d.x - d.w / 2 - gap, x1: d.x + d.w / 2 + gap, y0: (d.y ?? 0) - 0.3, y1: (d.y ?? 0) + d.h + gap });
const ofBox = (b: Box): Hole => ({ x0: b.x - b.w / 2, x1: b.x + b.w / 2, y0: b.y, y1: b.y + b.h });
const lap = (a0: number, a1: number, b0: number, b1: number): number => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
/** Share of `a` that `b` covers. */
export const covered = (a: Hole, b: Hole): number => (lap(a.x0, a.x1, b.x0, b.x1) * lap(a.y0, a.y1, b.y0, b.y1)) / ((a.x1 - a.x0) * (a.y1 - a.y0));

/** The parts of a board left around an opening. */
export function cut(b: Box, h: Hole): Box[] {
  const r = ofBox(b), x0 = Math.max(r.x0, h.x0), x1 = Math.min(r.x1, h.x1), y0 = Math.max(r.y0, h.y0), y1 = Math.min(r.y1, h.y1);
  if (x1 - x0 < 0.01 || y1 - y0 < 0.01) return [b];
  const part = (a: number, c: number, d: number, e: number): Box[] => (c - a < 0.03 || e - d < 0.03 ? [] : [{ ...b, x: (a + c) / 2, w: c - a, y: d, h: e - d }]);
  return [...part(r.x0, x0, r.y0, r.y1), ...part(x1, r.x1, r.y0, r.y1), ...part(x0, x1, r.y0, y0), ...part(x0, x1, y1, r.y1)];
}

/** A window narrowed so it ends where `h` begins, or null when too little is left. */
function beside(w: Win, h: Hole): Win | null {
  const r = ofWin(w), left = h.x0 - r.x0, right = r.x1 - h.x1, take = Math.max(left, right);
  if (take < SLIM) return null;
  return left >= right ? { ...w, x: r.x0 + left / 2, w: left } : { ...w, x: r.x1 - right / 2, w: right };
}
const meet = (a: Hole, b: Hole): boolean => lap(a.x0, a.x1, b.x0, b.x1) > 0.02 && lap(a.y0, a.y1, b.y0, b.y1) > 0.02;

export function tidyFace(windows: readonly Win[], doors: readonly Door[], ops: readonly Op[], signs: readonly Sign[]): { windows: Win[]; ops: Op[] } {
  const boards = ops.filter((o): o is Box => o.k === "box" && o.out > 0.05), flat = signs.filter((s) => s.blade === undefined && s.shape !== "letters" && s.bg !== "transparent");
  let wins: Win[] = [];
  for (const start of windows) {
    let w: Win | null = start;
    for (const d of doors) {
      if (!w || !meet(ofWin(w), ofDoor(d, 0.2))) continue;
      const head = (d.y ?? 0) + d.h + 0.2; // a transom or a tall window over the door starts above its frame
      w = w.y > head - 1 ? (w.y + w.h - head > 0.3 ? { ...w, y: head, h: w.y + w.h - head } : null) : meet(ofWin(w), ofDoor(d, 0.13)) ? beside(w, ofDoor(d, 0.13)) : w;
    }
    for (const o of wins) if (w && meet(ofWin(w), ofWin(o))) w = beside(w, ofWin(o, 0.08));
    for (const b of boards) { // a post at the edge of the glass: the glass ends at it
      if (!w) break;
      const r = ofWin(w), q = ofBox(b), over = covered(r, q);
      if (over < 0.06 || over >= HIDDEN || q.y0 > r.y0 + 0.4 || q.y1 < r.y1 - 0.4 || (q.x0 > r.x0 + 0.25 && q.x1 < r.x1 - 0.25)) continue;
      w = beside(w, q);
    }
    if (w && flat.some((s) => covered(ofWin(w!), { x0: s.x - s.w / 2, x1: s.x + s.w / 2, y0: s.y, y1: s.y + s.h }) > 0.6)) w = null;
    if (w) wins.push(w);
  }
  wins = wins.filter((w) => w.w >= SLIM);
  const holes = [...doors.map((d) => ofDoor(d))];
  const cutOut = ops.flatMap((o): Op[] => {
    if (o.k !== "box" || o.out <= 0.05) return [o];
    let parts: Box[] = [o];
    for (const h of holes) parts = parts.flatMap((p) => (meet(ofBox(p), h) ? cut(p, h) : [p]));
    for (const w of wins) if (w.w > 0.5 && boards.some((b) => b.x === o.x && b.y === o.y && b.w === o.w && (covered(ofWin(w), ofBox(b)) >= 0.12 && (b.w > w.w * 0.3 || b.h < w.h * 0.6)))) parts = parts.flatMap((p) => (meet(ofBox(p), ofWin(w, FRAME)) ? cut(p, ofWin(w, FRAME)) : [p]));
    return parts;
  });
  return { windows: wins, ops: cutOut };
}

export const tidy = (l: Lot): Lot => ({
  ...l, ...tidyFace(l.windows, l.doors, l.ops, l.signs),
  ...(l.flank ? { flank: { ...l.flank, ...tidyFace(l.flank.windows, l.flank.doors ?? [], l.flank.ops ?? [], l.flank.signs ?? []) } } : {}),
});
