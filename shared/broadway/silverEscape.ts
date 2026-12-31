import { box, type Op } from "./kit";

// Iron balconies, steep upper stair and suspended lower flight on Broadway.
export const silverEscape: Op[] = [];

// The trim renderer extends boxes 6 cm into the wall. Keep the open sections
// clear of the glass by supplying the inner edge of each member explicitly.
function bar(x: number, y: number, w: number, h: number, inner: number, outer: number) {
  silverEscape.push(box(x, y, w, h, outer, "ink", -inner - 0.06));
}

function landing(left: number, right: number, y: number) {
  const x = (left + right) / 2, w = right - left;
  bar(x, y - 0.14, w, 0.14, 0, 1.32);
  bar(x, y + 0.97, w, 0.05, 1.25, 1.31);
  const count = Math.ceil(w / 0.21);
  for (let i = 0; i <= count; i++) bar(left + i * w / count, y, 0.032, 0.98, 1.26, 1.3);
  for (const end of [left, right]) {
    bar(end, y + 0.97, 0.05, 0.05, 0, 1.3);
    for (let i = 1; i <= 5; i++) bar(end, y, 0.035, 0.98, i * 0.21, i * 0.21 + 0.04);
    bar(end, y - 0.25, 0.1, 0.12, 0, 1.26);
  }
}

function flight(x: number, y: number, end: number, top: number, steps: number) {
  const dx = (end - x) / steps, dy = (top - y) / steps;
  for (const out of [0.37, 1.22]) {
    for (const [offset, h] of [[-0.15, 0.18], [0.91, 0.055]] as const) {
      const a = y + offset, b = top + offset;
      silverEscape.push({ k: "poly", pts: [[x, a], [end, b], [end, b + h], [x, a + h]], out, thick: 0.05, tone: "ink" });
    }
    for (let i = 0; i <= steps; i++) bar(x + dx * i, y + dy * i, 0.03, 0.93, out - 0.045, out - 0.005);
  }
  for (let i = 0; i < steps; i++) bar(x + dx * (i + 0.5), y + dy * (i + 0.5) - 0.035, dx, 0.045, 0.36, 1.18);
}

landing(1.75, 5.75, 4.05);
landing(6.45, 8.55, 8.25);
flight(3.1, 4.05, 6.45, 8.25, 18);
flight(5.75, 4.05, 12.65, 2.78, 26);
