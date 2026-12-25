// What the windows and balconies of Honky Tonk Central look out on: a painted Broadway with generic brick fronts across it, 4th Avenue down the side with
// a brown corner building beyond. Flat color by day, dark at night, when only the signs stay lit.
import { mixRgb, shade, type Rgb } from "../sculptKit";
import type { V } from "../buildingGeometry";
import { range, T, type Kit } from "./kit";

const SKY: readonly [Rgb, Rgb] = [[0.98, 0.87, 0.78], [0.4, 0.63, 0.92]], BRICK: readonly Rgb[] = [[0.62, 0.3, 0.23], [0.74, 0.56, 0.42], [0.46, 0.24, 0.2], [0.82, 0.74, 0.62], [0.36, 0.38, 0.43], [0.72, 0.4, 0.28]], WALK: Rgb = [0.66, 0.6, 0.56], ROAD: Rgb = [0.27, 0.27, 0.29], SIGNS: readonly Rgb[] = [T.hot, T.ice, T.amber, [1, 0.35, 0.7], [0.5, 1, 0.5]];

export function buildStreetView(kit: Kit): void {
  // Plan coordinates all the way: x along Broadway, b away from it, so b is negative out in the street.
  const at = (x: number, b: number): ReturnType<Kit["at"]> => kit.at(1, x, b, "front", 0, kit.street), box = (x0: number, x1: number, b0: number, b1: number, y0: number, y1: number, c: Rgb): void => at((x0 + x1) / 2, (b0 + b1) / 2).box(0, y0, 0, x1 - x0, y1 - y0, b1 - b0, c);
  const o = at(10, -10), R = 78, sky = (y0: number, y1: number, c: Rgb): void => { for (const [a, b] of [[[-R, -R], [R, -R]], [[R, -R], [R, R]], [[R, R], [-R, R]], [[-R, R], [-R, -R]]] as const) o.face([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [(a[0] + b[0]) * 3, 5, (a[1] + b[1]) * 3], c); };
  for (const i of range(16)) sky(-1 + i * 4.2, -1 + (i + 1) * 4.2, mixRgb(SKY[0], SKY[1], Math.min(1, (i / 10) ** 0.8))); o.face([[-R, 66, -R], [R, 66, -R], [R, 66, R], [-R, 66, R]] as V[], [0, 200, 0], SKY[1]);
  box(-67, 87, -87, 67, -0.6, -0.32, [0.42, 0.4, 0.37]); // the ground past everything else
  box(-60, 88, -26, 0, -0.3, -0.16, ROAD); box(-60, 27.4, -5.6, -0.02, -0.16, -0.06, WALK); box(21.35, 25.4, -5.6, 60, -0.16, -0.05, WALK); box(38.6, 88, -5.6, 60, -0.16, -0.06, WALK); box(-60, 28, -32, -26, -0.16, -0.06, WALK); box(43, 88, -32, -26, -0.16, -0.06, WALK); box(25.4, 38.6, -70, 60, -0.31, -0.161, ROAD);
  for (const b of [-10.6, -15.8, -21]) for (const i of range(26)) box(-58 + i * 5.6, -55.4 + i * 5.6, b - 0.07, b + 0.07, -0.158, -0.15, [0.9, 0.88, 0.8]); for (const i of range(9)) for (const x of [26.2 + i * 1.4]) box(x, x + 0.7, -9.2, -6.2, -0.158, -0.15, [0.92, 0.9, 0.86]); // the crossing
  let x = -58; for (const i of range(20)) { // across Broadway, with a gap where 4th runs through
    const w = 7 + ((i * 37) % 6); if (x < 43 && x + w > 28) { x = 43; } const h = 9 + ((i * 53) % 9), tone = BRICK[(i * 5) % BRICK.length]!, mid = x + w / 2, neon = SIGNS[i % 5]!, f = at(mid, -32), lit = kit.neon(kit.at(1, mid, -31.4, "back"));
    f.box(0, -0.1, 7, w - 0.1, h, 14, tone); const g = kit.at(1, mid, -32, "back", 0, kit.street); g.box(0, h - 0.5, 0.1, w, 0.6, 0.4, shade(tone, 0.72)); g.box(0, 0, 0.1, w - 0.7, 3.2, 0.2, [0.16, 0.14, 0.17]); g.box(0, 3.3, 0.2, w - 0.4, 0.75, 0.3, shade(tone, 0.55)); lit.box(0, 3.45, 0, w * 0.55, 0.42, 0.06, neon); lit.box((i % 2 ? 1 : -1) * w * 0.32, 4.6, 0.5, 0.12, 2.6 + (i % 3), 0.7, neon);
    for (const y of range(Math.floor((h - 4.6) / 3))) for (const k of range(3)) g.box((k - 1) * w * 0.29, 4.7 + y * 3, 0.06, 1.05, 1.9, 0.12, (i + k + y) % 4 ? [0.3, 0.36, 0.44] : [0.94, 0.84, 0.62]); x += w; if (x > 84) break;
  }
  // Across 4th Avenue: a brown corner building with white hoods, then more of the block behind it.
  const brown: Rgb = [0.42, 0.25, 0.2]; box(42.6, 57.8, 0, 30, -0.1, 13.4, brown); box(42.3, 58, -0.3, 30.3, 12.5, 13.4, T.ink); box(42.5, 58, -0.2, 30, 3.7, 4.4, T.ink); box(42.6, 70, 33, 58, -0.1, 17, [0.55, 0.5, 0.45]); box(58, 72, 0, 30, -0.1, 21, [0.3, 0.24, 0.24]); const side = kit.at(1, 42.6, 15, "left", 0, kit.street), front = kit.at(1, 50.2, 0, "front", 0, kit.street);
  for (const [s, n, len] of [[side, 9, 28], [front, 5, 14]] as const) for (const i of range(n)) for (const y of [4.9, 8.9]) { const px = -len / 2 + ((i + 0.5) * len) / n; s.box(px, y, 0.05, 1.05, 2.4, 0.12, (i + y) % 3 > 1 ? [0.94, 0.82, 0.58] : [0.28, 0.33, 0.4]); s.box(px, y + 2.4, 0.1, 1.3, 0.24, 0.24, T.cream); s.box(px, y - 0.14, 0.1, 1.2, 0.14, 0.2, T.cream); } for (const i of range(6)) side.box(-11.5 + i * 4.6, 0.6, 0.06, 3.2, 2.8, 0.1, [0.16, 0.14, 0.15]);
  kit.neon(kit.at(1, 42.6, 3, "left")).box(0, 4.8, 0.7, 0.14, 6, 0.9, T.hot);
  for (const [i, [px, b, turn]] of ([[2, -9.5, 0], [15, -18.5, 0], [-9, -12.8, 0], [50, -18, 0], [35.4, 14, 1], [28.8, 27, 1]] as const).entries()) { const c = kit.at(1, px, b, turn ? "right" : "front", -0.16, kit.street), tone = [T.teal, T.cream, T.red, T.hay, T.denim, T.ink][i]!; c.taper(0, 0.35, 0, [4.4, 1.8], [4.2, 1.7], 0.6, tone); c.taper(0, 0.95, 0, [2.7, 1.6], [2, 1.4], 0.55, [0.2, 0.24, 0.3]); for (const e of [-1.4, 1.4]) c.box(e, 0, 0, 0.66, 0.6, 1.84, [0.08, 0.08, 0.09]); }
  for (const [px, b] of [[-6, -4.8], [9, -4.8], [23.8, -4.4], [23.6, 12], [23.6, 26]] as const) { const p = at(px, b), lit = kit.neon(kit.at(1, px, b, "front")); p.lathe(0, -0.06, 0, [[0.16, 0], [0.12, 0.3], [0.06, 0.6], [0.05, 3.5]], 8, T.ink); for (const e of [-0.4, 0.4]) { p.limb([[0, 3.3, 0, 0.03], [e, 3.45, 0, 0.03]], 4, T.ink); lit.lathe(e, 3.5, 0, [[0.09, 0], [0.16, 0.36], [0.05, 0.46]], 8, T.bulb); } }
}
