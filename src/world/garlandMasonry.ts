import { CONFIG } from "../core/config";

type C3 = readonly [number, number, number];
interface Palette { base: C3; line: C3 }
const css = (c: C3, k: number): string => `rgb(${c.map((v) => Math.round(Math.min(1, v * k) * 255)).join(",")})`;

/** Garland Hall masonry tiles, seamless both ways: Flemish bond brick (a stretcher and a header in turn, each course shifted by
 *  half a period) in several fired shades between pale joints, and cream ashlar in courses of uneven height. */
export function drawGarlandMasonry(ctx: CanvasRenderingContext2D, wall: "brick_garland_pavilion" | "brick_garland_hall" | "stone_garland",
  pal: Palette, random: () => number): void {
  const m = CONFIG.facade.garlandMasonry, size = m.size, px = size / m.width, py = size / m.height;
  ctx.fillStyle = css(pal.line, 1);
  ctx.fillRect(0, 0, size, size);
  const block = (x: number, y: number, w: number, h: number): void => { // wraps round the right edge
    ctx.fillRect(x, y, w, h);
    if (x + w > size) ctx.fillRect(x - size, y, w, h);
  };
  if (wall === "stone_garland") {
    const total = m.ashlarCourses.reduce((a, b) => a + b, 0);
    for (let y = 0; y < size - 1;) for (const course of m.ashlarCourses) {
      const h = course / total * size / m.ashlarRepeats, start = random() * size;
      for (let x = 0; x < size - 1;) {
        let w = (m.ashlarLength[0] + random() * (m.ashlarLength[1] - m.ashlarLength[0])) * px;
        if (size - x - w < m.ashlarLength[0] * px) w = size - x;
        ctx.fillStyle = css(pal.base, 1 + (random() - 0.5) * m.ashlarVariation);
        block((start + x) % size, y, w - m.ashlarJoint * px, h - m.ashlarJoint * py);
        x += w;
      }
      y += h;
    }
    return;
  }
  const shades = m.shades[wall], weight = shades.reduce((a, s) => a + s.share, 0);
  const course = size / m.courses, period = size / m.periods, joint = m.joint * px, stretcher = period * m.stretcher;
  for (let row = 0; row < m.courses; row++) for (let i = 0; i < m.periods; i++) {
    const x = (i + (row % 2) / 2) * period;
    for (const [dx, w] of [[0, stretcher], [stretcher, period - stretcher]] as const) {
      let pick = random() * weight;
      const shade = shades.find((s) => (pick -= s.share) <= 0) ?? shades[0]!;
      ctx.fillStyle = css(shade.tone, 1 + (random() - 0.5) * m.variation);
      block((x + dx) % size, row * course, w - joint, course - m.joint * py);
    }
  }
}
