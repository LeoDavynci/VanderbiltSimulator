import { riverSteps } from "../../shared/broadway/playArea";
// End of Broadway. Real footprint of Music City Star station (OSM 130910786), over
// the stock collision shell. Heights, lamp and clock positions estimated from photos.
import { BROADWAY, street } from "../../shared/broadway/frame";
import { emptyMesh, type MeshData, type V } from "./buildingGeometry";
import { Sculpt, shade, type Rgb } from "./sculptKit";

const iron: Rgb = [0.105, 0.13, 0.135], brass: Rgb = [0.76, 0.55, 0.26], ivory: Rgb = [1, 0.94, 0.78];
const roof: Rgb = [0.135, 0.345, 0.275], brick: Rgb = [0.68, 0.24, 0.13], oak: Rgb = [0.42, 0.235, 0.125];
const stone: Rgb = [0.73, 0.68, 0.59], grass: Rgb = [0.36, 0.49, 0.21], glass: Rgb = [0.28, 0.43, 0.405];

function canopy(s: Sculpt, r: number, h: number, depth: number): void {
  const e = 7.42;
  for (const side of [-1, 1]) {
    const panel = (y: number): V[] => [[0, h + y, 0], [r * side, e + y, 0], [r * side, e + y, depth], [0, h + y, depth]];
    s.prism(panel(-0.22), panel(0), roof);
    for (let i = 1; i < r * 2; i++) {
      const x = side * i / 2;
      s.box(x, h - (h - e) * Math.abs(x) / r - 0.04, depth / 2, 0.054, 0.092, depth, shade(roof, 1.35));
    }
    s.box(side * r, e - 0.24, depth / 2, 0.15, 0.26, depth, iron);
    s.limb([[side * r, e - 0.13, 0, 0.17], [0, h - 0.13, 0, 0.17]], 6, oak);
  }
  s.box(0, h - 0.1, depth / 2, 0.22, 0.18, depth, roof);
  const gable = (z: number): V[] => [[-r + 0.4, e - 0.3, z], [r - 0.4, e - 0.3, z], [0, h - 0.24, z]];
  s.prism(gable(0.18), gable(depth - 0.2), shade(oak, 0.66));
}

function terminal(s: Sculpt): void {
  canopy(s.part([0, 0, -2.4]), 7.4, 11.8, 24.35);
  s.box(0, -0.55, 0.04, 12.56, 7.88, 0.55, brick);
  s.box(0, 0.03, -0.27, 9.6, 6.98, 0.16, glass);
  for (let i = -4; i <= 4; i++) s.box(i * 1.05, 0, -0.4, 0.105, 6.65, 0.11, iron);
  for (const y of [0.22, 2.52, 3, 5.3, 6.56]) s.box(0, y, -0.41, 9.7, 0.13, 0.16, iron);
  // The curved upper transom meets the timber lintel at its centre.
  for (let i = 0; i < 18; i++) {
    const arc = (j: number): [number, number, number, number] => {
      const x = (j - 9) * 0.535;
      return [x, 6.51 - 1.4 * (x / 4.815) ** 2, -0.54, 0.105];
    };
    s.limb([arc(i), arc(i + 1)], 6, oak);
  }
  for (const k of [-1, 1]) {
    s.box(k * 3.82, -0.44, -0.65, 4.94, 0.8, 1.62, stone);
    const lantern = s.part([k * 3.24, 5.42, -2.2]);
    lantern.box(0, 0.68, 0, 0.065, 0.55, 0.065, iron);
    lantern.lathe(0, 0, 0, [[0, 0], [0.26, 0.13], [0.33, 0.63], [0, 0.86]], 6, iron);
    lantern.lathe(0, 0.14, 0, [[0.28, 0], [0.34, 0.43]], 6, ivory);
    const seat = s.part([k * 4.02, 0, -2.43]);
    for (const post of [-0.94, 0.94]) {
      seat.box(post, -0.27, 0, 0.09, 0.72, 0.43, iron);
      seat.box(post, 0.38, 0.21, 0.08, 0.63, 0.08, iron);
      seat.box(post, 0.44, -0.15, 0.06, 0.23, 0.08, iron);
      seat.box(post, 0.66, 0, 0.07, 0.06, 0.46, iron);
    }
    for (let n = 0; n < 4; n++) {
      seat.box(0, 0.43, 0.13 * n - 0.21, 2.18, 0.06, 0.11, iron);
      seat.box(0, 0.53 + 0.12 * n, 0.18, 2.18, 0.09, 0.06, iron);
    }
    s.box(0.14 * k, 0.88, -0.52, 0.045, 0.78, 0.085, brass);
    s.box(k * 5.54, -0.45, -0.56, 1.46, 5.8, 1.42, brick);
    for (const y of [0.04, 4.95]) s.box(k * 5.54, y, -0.56, 1.56, 0.22, 1.57, stone);
    s.box(k * 5.54, 5.17, -1.06, 0.54, 2.92, 0.54, oak);
    s.limb([[k * 5.54, 4.32, -1.36, 0.2], [k * 4.48, 6.73, -1.36, 0.2], [k * 1.8, 8.3, -1.36, 0.2]], 6, oak);
    for (const x of [1.5, 3.5, 5.5]) s.box(k * x, 6.8, -2.25, 0.2, 4.6 - x * 0.6, 0.23, oak);
  }
  s.box(0, 6.6, -1.56, 13.34, 0.5, 1.78, oak);
  s.box(0, 7.17, -2.3, 13.6, 0.23, 0.3, oak);
  for (const [r, z, color] of [[1.67, -2.5, oak], [1.48, -2.62, brass], [1.38, -2.72, glass]] as const) {
    s.limb([[0, 8.55, z, r], [0, 8.55, z + 0.23, r]], 24, color);
  }
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    s.limb([[0, 8.55, -2.76, 0.036], [1.38 * Math.cos(a), 8.55 + 1.38 * Math.sin(a), -2.76, 0.036]], 5, brass);
  }
}

function plazaPost(s: Sculpt, clock: boolean): void {
  s.lathe(0, -0.32, 0, [[0.26, 0], [0.26, 0.47], [0.2, 0.54], [0.16, 1.12], [0.1, 1.27], [0.085, 3.57], [0.2, 3.69], [0.2, 3.79]], 10, iron);
  if (!clock) {
    s.lathe(0, 3.46, 0, [[0.18, 0], [0.33, 0.62], [0.3, 0.66]], 6, ivory);
    s.lathe(0, 4.08, 0, [[0.39, 0], [0.39, 0.07], [0.08, 0.29], [0, 0.45]], 6, iron);
    return;
  }
  s.limb([[0, 4.13, -0.16, 0.78], [0, 4.13, 0.16, 0.78]], 24, iron);
  for (const angle of [0, Math.PI]) {
    const f = s.part([0, 4.13, 0], angle);
    f.limb([[0, 0, -0.2, 0.69], [0, 0, -0.15, 0.69]], 24, brass);
    f.limb([[0, 0, -0.22, 0.64], [0, 0, -0.19, 0.64]], 24, ivory);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      f.limb([[0.48 * Math.cos(a), 0.48 * Math.sin(a), -0.24, 0.026], [0.58 * Math.cos(a), 0.58 * Math.sin(a), -0.24, 0.026]], 4, iron);
    }
    f.limb([[-0.28, 0.21, -0.25, 0.045], [0, 0, -0.25, 0.044], [0.4, 0.23, -0.25, 0.03]], 6, iron);
  }
  s.ball(0, 4.99, 0, 0.12, 0.16, 0.12, brass);
}

export function riverFit(groundAt: (x: number, z: number) => number): MeshData {
  const m = emptyMesh(), [x, z] = street(0, 0);
  const s = new Sculpt(m, [x, 0, z], BROADWAY.grid * Math.PI / 180);
  const ground = (u: number, w: number) => groundAt(...street(u, w));
  const y = ground(318, 26.53);
  terminal(s.part([26.53, y, 318], Math.atan2(8.95, 8.57)));
  canopy(s.part([40, y, 322], Math.PI / 2), 3.95, 9.22, 31.2);
  plazaPost(s.part([20, ground(311, 20), 311], 0.8), true);
  for (const [u, w] of [[302, -45], [303, -18], [319, -14], [321, 10], [302, 12], [310, 35], [309, 54], [310, 71]] as const) {
    plazaPost(s.part([w, ground(u, w), u]), false);
  }
  for (let w = 24; w <= 36; w += 2) {
    s.lathe(w, ground(307, w) - 0.15, 307, [[0.15, 0], [0.15, 0.28], [0.11, 0.3], [0.11, 1.04], [0.14, 1.08], [0, 1.15]], 8, iron);
  }
  // One level across the bank for each row. Terrain near the corner of the
  // tile is incomplete, so derive the whole flight from measured landing and
  // water levels (-39.5 and -47.25), rather than sampling individual treads.
  const { top, fall, center, width, end, start } = riverSteps;
  for (let i = 0; i < 10; i++) {
    const u = start + 3 * i, h = top - fall * i;
    for (const w of [-79, -56]) {
      s.box(w, h - 2.5, u + 1.5, 20, 2.5, 3, stone);
      s.box(w, h - 0.25, u + 1.16, 19.9, 0.29, 2.22, shade(grass, i % 2 ? 1 : 0.91));
    }
    for (let j = 0; j < 4; j++) {
      const z0 = u + 0.75 * j;
      s.box(center, h - j * fall / 4 - 2.5, z0 + 0.375, width, 2.5, 0.75, stone);
    }
  }
  // Waterside promenade tying both halves together, backed by the last riser.
  s.box(-67.5, -48, 338.5, 43, 2, 3, stone);
  // Finish the stairs below the waterline so the last riser is walkable both ways.
  for (let j = 1; j <= 8; j++) s.box(center, -47 - j * fall / 4, end + (j - .5) * .75, width, 1, .75, stone);
  // Continue the grass and stone around the turn of the river wall with
  // smaller planted ledges. The incline steepens toward the landing.
  for (let i = 0; i < 8; i++) {
    const w = -44.25 + 3.5 * i;
    const back = i < 2 ? 307.5 : i < 6 ? 308.5 + (i - 2) * 1.28 : 315 + (i - 6) * 6;
    const run = (337 + 1.45 * i - back) / 7;
    for (let row = 0; row < 7; row++) {
      const u = back + row * run;
      const h = Math.max(...[-1.7, 0, 1.7].map(offset => ground(u, w + offset))) + 0.14;
      if (!Number.isFinite(h) || h > -38 || h < -47) continue;
      s.box(w, h - 3.6, u + run / 2, 3.5, 3.6, run, shade(stone, 0.86));
      s.box(w, h - 0.28, u + run / 2 - 0.1, 3.49, 0.33, run - 0.22, shade(grass, 0.9 + Math.sin(row + i) * 0.08));
      if ((row + i) % 3 === 0 || row === 1) {
        s.ball(w, h, u + run / 2, 1.3, 0.9, 1.32, [0.22, 0.38, 0.14], 6);
        s.ball(w + 0.94, h, u + run / 2 + 0.37, 0.78, 0.6, 0.73, [0.29, 0.44, 0.19], 6);
      }
    }
  }
  return m;
}
