// What the windows of Casa Rosa look out on: a painted Broadway with generic brick fronts across the street, and the roof deck behind the museum. It
// is flat color by day and goes dark at night, when only the signs stay lit.
import { CASA_UMBRELLAS, DECK_BACK, LEVEL } from "../../../shared/casaRosaPlan";
import { mixRgb, shade, type Rgb, type Sculpt } from "../sculptKit";
import { range, T, type Kit } from "./kit";

const SKY: readonly [Rgb, Rgb] = [[0.98, 0.86, 0.8], [0.42, 0.64, 0.92]], BRICK: readonly Rgb[] = [[0.62, 0.3, 0.23], [0.74, 0.56, 0.42], [0.46, 0.24, 0.2], [0.82, 0.74, 0.62], [0.55, 0.36, 0.42], [0.3, 0.32, 0.38]];

/** The street itself, from the middle of a front: +z of the piece runs out over it. */
export function buildStreet(kit: Kit, s: Sculpt): void {
  const lit = kit.neon(s), far = 31.8;
  for (const [i, [y0, y1]] of ([[-1, 8], [8, 18], [18, 32], [32, 60]] as const).entries()) { const c = mixRgb(SKY[0], SKY[1], i / 3); s.face([[-70, y0, 60], [70, y0, 60], [70, y1, 60], [-70, y1, 60]], [0, 5, 100], c); for (const e of [-1, 1]) s.face([[e * 70, y0, -1], [e * 70, y0, 60], [e * 70, y1, 60], [e * 70, y1, -1]], [e * 100, 5, 30], c); }
  s.face([[-70, 60, -1], [70, 60, -1], [70, 60, 60], [-70, 60, 60]], [0, 100, 0], SKY[1]);
  const flat = (z0: number, z1: number, y: number, tone: Rgb): void => s.face([[-70, y, z0], [70, y, z0], [70, y, z1], [-70, y, z1]], [0, -10, 0], tone); flat(0.05, 6.5, -0.06, [0.66, 0.6, 0.56]); flat(6.5, 28, -0.16, [0.27, 0.27, 0.29]); flat(28, 60, -0.06, [0.66, 0.6, 0.56]); for (const z of [13.6, 17.2, 20.8]) for (const i of range(24)) s.box(-66 + i * 5.7, -0.158, z, 2.6, 0.01, 0.14, [0.9, 0.88, 0.8]);
  let x = -62; for (const i of range(13)) {
    const w = 7.5 + ((i * 37) % 5), h = 9 + ((i * 53) % 9), tone = BRICK[(i * 5) % BRICK.length]!, mid = x + w / 2, neon = ([T.hot, [0.3, 0.9, 1], T.gold, [1, 0.4, 0.2], [0.5, 1, 0.5]] as const)[i % 5]!;
    s.box(mid, -0.1, far + 6, w - 0.1, h, 12, tone); s.box(mid, h - 0.5, far - 0.15, w, 0.6, 0.4, shade(tone, 0.72)); s.box(mid, 0, far - 0.1, w - 0.7, 3.2, 0.2, [0.16, 0.14, 0.17]); s.box(mid, 3.3, far - 0.2, w - 0.4, 0.75, 0.3, shade(tone, 0.55));
    lit.box(mid, 3.45, far - 0.4, w * 0.55, 0.42, 0.06, neon); lit.box(mid + (i % 2 ? 1 : -1) * w * 0.32, 4.6, far - 1.1, 0.12, 2.6 + (i % 3), 0.7, neon);
    for (const y of range(Math.floor((h - 4.6) / 3))) for (const k of range(3)) s.box(mid + (k - 1) * w * 0.29, 4.7 + y * 3, far - 0.08, 1.05, 1.9, 0.12, (i + k + y) % 4 ? [0.3, 0.36, 0.44] : [0.94, 0.84, 0.62]); x += w;
  }
  for (const [i, px] of [-21, -8, 7, 19].entries()) { const c = [T.teal, T.cream, [0.75, 0.15, 0.15], T.ink][i]! as Rgb; s.taper(px, 0.35, 9 + (i % 2) * 12, [4.4, 1.8], [4.2, 1.7], 0.6, c); s.taper(px, 0.95, 9 + (i % 2) * 12, [2.7, 1.6], [2, 1.4], 0.55, [0.2, 0.24, 0.3]); for (const e of [-1.4, 1.4]) s.box(px + e, 0, 9 + (i % 2) * 12, 0.66, 0.6, 1.84, [0.08, 0.08, 0.09]); }
}

export function buildStreetView(kit: Kit): void {
  buildStreet(kit, kit.at(1, 8.55, 0, "front", 0, kit.street));
  // The roof deck, past the museum's front wall.
  const d = kit.at(3, 4.3, DECK_BACK, "front", 0, kit.street); d.box(0, -0.12, DECK_BACK / 2, 8.6, 0.12, DECK_BACK, [0.73, 0.69, 0.63]); d.box(4.32, 0, DECK_BACK / 2, 0.1, 13.6 - LEVEL[3], DECK_BACK, BRICK[0]!); // 308's side wall
  for (const y of [0.4, 0.72, 1.05]) d.box(0, y, DECK_BACK - 0.7, 8.2, 0.05, 0.05, T.ink); for (const i of range(9)) d.box(-4.1 + i * 1.025, 0, DECK_BACK - 0.7, 0.05, 1.05, 0.05, T.ink);
  for (const [x, back] of CASA_UMBRELLAS) {
    const ux = x - 4.3, z = DECK_BACK - back;
    d.box(ux, 0, z, 0.05, 2.4, 0.05, T.ink);
    d.lathe(ux, 2.1, z, [[1.39, 0], [0.7, 0.21], [0, 0.42]], 8, T.hot);
    d.box(ux, 1, z, 1.46, 0.07, 0.77, T.wood);
  }
  for (const back of [4.25, 6.98]) {
    d.box(-3.47, 0, DECK_BACK - back, 0.9, 0.46, 2.62, T.navy);
    d.box(-3.79, 0.46, DECK_BACK - back, 0.24, 0.61, 2.62, T.navy);
  }
}
