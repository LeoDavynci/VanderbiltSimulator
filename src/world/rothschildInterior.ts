import { addGreatRoom } from "./rothschildGreatRoom";
import { toGrid } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { gridSeat, tableSeat, type FurnitureSeat } from "../props/furnitureSeats";
import type { BuildingEntrance } from "./buildingEntrances";
import { emptyMesh, tri, vert } from "./buildingGeometry";
import { addBox, addCylinder } from "./buildingParts";
import { addBeam, addPolygon, clipHalfPlane, type GridPoint3, type InteriorBuild, type InteriorLight } from "./interiorParts";

const R = CONFIG.rothschildInterior;
const H = R.hallHeight;
type Zone = "dining" | "great" | "lobby";
// Door stations on the Facilities plot, using the registration in rothschildFit.
// Each wing loads independently. Local x runs down the long axis, w to its right.
const portals = [
  ["great", 786, 382, 6.6, 0, -1, 0],
  ["dining", 649, 594, -8.55, -5.25, 0, 1],
  ["dining", 800, 594, 8.55, -5.25, 0, 1],
  ["lobby", 523, 528, -6, 0, 1, 0],
  ["dining", 570, 588, -18, -5.25, 0, 1],
  ["lobby", 864, 528, 0, 4, 0, -1],
  ["dining", 913, 588, 15.1, -6, 0, 1],
] as const;
function station(d: BuildingEntrance) {
  const [u, w] = toGrid(58.9, d.x, d.z);
  const distance = (p: (typeof portals)[number]) => Math.hypot(u + 382.65 - (p[1] - 170) * 0.101, w + 115.6 - (p[2] - 25) * 0.103);
  return portals.reduce((a, b) => (distance(a) < distance(b) ? a : b));
}
const wood = 0x713523,
  trim = 0x984d31,
  dark = 0x401e19,
  brass = 0xbb9151,
  iron = 0x332b28,
  cream = 0xf4e4cc,
  milk = 0xffedc7,
  stone = 0xd4c4ae,
  steel = 0x999995;
const rgb = (n: number) => [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, 1];

export function buildRothschildInterior(door: BuildingEntrance): InteriorBuild {
  const entry = station(door),
    zone: Zone = entry[0];
  const solid = emptyMesh(),
    detail = emptyMesh(),
    glow = emptyMesh(),
    glass = emptyMesh();
  const seats: FurnitureSeat[] = [],
    lights: InteriorLight[] = [];
  const box = (x: number, w: number, y: number, a: number, b: number, h: number, c: number, m = detail) =>
    addBox(m, x, y, -w, a, h, b, 0, rgb(c));
  const beam = (a: GridPoint3, b: GridPoint3, r: number, c: number, d = r) => addBeam(detail, 90, a, b, r, d, rgb(c));
  const cyl = (x: number, w: number, y: number, r: number, h: number, c: number, m = detail) =>
    addCylinder(m, x, y, -w, r, h, 16, rgb(c));
  const light = (x: number, w: number, h: number, intensity: number, range = 11) =>
    lights.push({ x, z: -w, y: R.elevation + h, intensity, range });
  function chandelier(x: number, w: number, ceiling: number, y: number, r: number) {
    const pt = (i: number, h: number, s = 1): GridPoint3 => [
      x + r * s * Math.cos((i * Math.PI) / 12),
      w + r * s * Math.sin((i * Math.PI) / 12),
      h,
    ];
    cyl(x, w, y + 0.68, 0.016, ceiling - y - 0.68, iron);
    cyl(x, w, ceiling - 0.075, r * 0.18, 0.075, iron);
    cyl(x, w, y + 0.67, 0.075, 0.11, brass);
    for (let i = 0; i < 24; i++) {
      for (const dy of [0, 0.16]) beam(pt(i, y + dy), pt(i + 1, y + dy), 0.048, iron);
      if (i % 2 === 0) {
        const [a, b] = pt(i, y);
        cyl(a, b, y, 0.037, 0.23, brass);
        cyl(a, b, y + 0.197, 0.092, 0.028, iron);
        cyl(a, b, y + 0.22, 0.072, 0.19, milk, glow);
      }
      if (i % 6 === 0) beam(pt(i, y + 0.16), pt(i, y + 0.76, 0), 0.018, iron);
      if (i % 2) {
        const rim = (j: number, h: number) => pt(i + j, y + h);
        for (const s of [-1, 1]) {
          beam(rim(0, 0.015), rim(s * 0.38, 0.08), 0.017, brass);
          beam(rim(0, 0.145), rim(s * 0.38, 0.08), 0.017, brass);
        }
      }
    }
  }
  // Wall painters work along either axis. Positive offset projects into the room.
  function wall(cross: boolean, pos: number, side: number) {
    const at = (t: number, d: number, y: number): GridPoint3 => (cross ? [pos + d * side, t, y] : [t, pos + d * side, y]);
    function band(t: number, y: number, len: number, h: number, c: number, d = 0.03, b = 0.05, m = detail) {
      const [x, w] = at(t, d, y);
      box(x, w, y, cross ? b : len, cross ? len : b, h, c, m);
    }
    function panels(a: number, b: number, h: number, top = Math.min(4.8, h)) {
      const len = b - a,
        t = (a + b) / 2;
      band(t, 0, len, top, wood, -0.1, 0.2, solid);
      if (h > top) band(t, top, len, h - top, cream, -0.1, 0.2, solid);
      const n = Math.ceil(len / 1.15);
      for (let i = 0; i <= n; i++) {
        const u = a + (i * len) / n;
        band(u, 0, 0.093, top, dark, 0.016, 0.027);
        band(u, 0, 0.073, top, trim);
        band(u - 0.024, 0.12, 0.013, top - 0.26, 0xb9754d, 0.058, 0.012);
      }
      // Narrow rails cast a darker line under the projecting cap.
      band(t, 0.04, len, 0.13, 0x55281b, 0.052, 0.069);
      band(t, top - 0.235, len, 0.058, 0x4e2219, 0.022, 0.044);
      for (const y of [0, 0.88, top - 0.18, ...(top > 3 ? [2.9] : [])]) {
        band(t, y, len, 0.12, dark, 0.045, 0.09);
        band(t, y + 0.085, len, 0.045, trim, 0.065, 0.1);
      }
    }
    function sconce(t: number) {
      band(t, 2.05, 0.3, 0.48, iron, 0.09, 0.115);
      for (const s of [-1, 1]) band(t + s * 0.09, 2.12, 0.115, 0.34, milk, 0.17, 0.14, glow);
      band(t, 2.04, 0.37, 0.065, brass, 0.16, 0.2);
    }
    function window(t: number, len: number, sill: number, top: number, rise: number, cols: number, lattice = false) {
      const spring = top - rise;
      band(t, sill, len, spring - sill, 0x152128, 0.112, 0.045);
      for (let i = 0; i < cols; i++) {
        const u = t - len / 2 + ((i + 0.5) * len) / cols;
        band(u, sill + 0.05, len / cols - 0.08, spring - sill - 0.08, i % 2 ? 0x354044 : 0x263339, 0.14, 0.02);
      }
      const arch = (q: number, d: number) => at(t + (q * len) / 2, d, top - rise * (0.58 * Math.abs(q) + 0.42 * q * q));
      for (let i = -10; i < 10; i++) {
        const a = i / 10,
          b = (i + 1) / 10;
        if (rise) addPolygon(detail, 90, [at(t, 0.14, spring), arch(a, 0.14), arch(b, 0.14)], rgb(0x263339));
        for (const d of [0.16, 0.22]) beam(arch(a, d), arch(b, d), 0.108, d === 0.16 ? dark : trim, 0.135);
      }
      for (let i = 0; i <= cols * 2; i++) {
        const q = i / cols - 1;
        band(t + (len * q) / 2, sill, i % 2 ? 0.025 : 0.105, arch(q, 0)[2] - sill, i % 2 ? iron : dark, 0.176, 0.075);
      }
      for (let y = sill; y < spring; y += 0.52) band(t, y, len, 0.032, iron, 0.176, 0.033);
      for (const y of [sill, spring]) band(t, y, len + 0.18, 0.105, dark, 0.18, 0.13);
      for (const s of [-1, 1]) {
        band(t + s * (len / 2 + 0.033), sill, 0.122, spring - sill, trim, 0.206, 0.095);
        band(t + s * (len / 2 + 0.11), sill, 0.041, spring - sill, dark, 0.155, 0.061);
      }
      if (lattice)
        for (const s of [-1, 1])
          for (let k = 0; k < 6; k++)
            for (let i = 0; i < cols; i++) {
              const x = t - len / 2 + ((i + 0.5) * len) / cols;
              beam(
                at(x - (s * len) / cols / 2, 0.223, sill + (k * (spring - sill)) / 6),
                at(x + (s * len) / cols / 2, 0.223, sill + ((k + 1) * (spring - sill)) / 6),
                0.026,
                iron,
              );
            }
    }
    function handles(t: number) {
      for (const s of [-1, 1]) {
        band(t + s * 0.128, 0.87, 0.037, 0.46, brass, 0.325, 0.055);
        for (const y of [0.87, 1.29]) band(t + s * 0.128, y, 0.04, 0.04, brass, 0.272, 0.112);
      }
    }
    return { band, panels, sconce, window, at, handles };
  }
  function ceiling(a: number, b: number, r: number, h: number, n: number, m: number) {
    const x = (a + b) / 2;
    box(x, 0, h, b - a, 2 * r, 0.15, cream);
    for (let i = 0; i <= n; i++) box(a + (i * (b - a)) / n, 0, h - 0.19, 0.16, 2 * r, 0.19, wood);
    for (let i = 0; i <= m; i++) box(x, -r + (i * 2 * r) / m, h - 0.145, b - a, 0.15, 0.145, wood);
    for (const s of [-1, 1]) box(x, s * (r - 0.13), h - 0.35, b - a, 0.26, 0.24, dark);
    if (h > 5) {
      for (let i = 0; i <= n; i++) {
        const cx = a + ((b - a) * i) / n;
        box(cx, 0, h - 0.223, 0.205, 2 * r, 0.05, trim);
        box(cx, 0, h - 0.22, 0.265, 2 * r, 0.026, dark);
      }
      for (let j = 0; j <= m; j++) box(x, -r + (2 * r * j) / m, h - 0.164, b - a, 0.19, 0.033, trim);
      for (let i = 0; i < n; i++)
        for (let j = 1; j < m - 1; j++) {
          if ((i + j) % 2 === 0) cyl(a + ((i + 0.5) * (b - a)) / n, -r + (2 * r * (j + 0.5)) / m, h - 0.027, 0.067, 0.031, milk, glow);
        }
    }
  }
  function chair(x: number, w: number, s: number, fabric = 0) {
    const a = fabric ? 0.86 : 0.48,
      b = fabric ? 0.8 : 0.46;
    box(x, w, 0.37, a, b, 0.105, fabric || wood, solid);
    const seat = gridSeat(90, x, w, 0, 0, -s, 0.475);
    seats.push(fabric ? seat : tableSeat(seat, 0.46, 0.772));
    for (const p of [-1, 1]) {
      for (const q of [-1, 1]) box(x + p * (a / 2 - 0.045), w + q * (b / 2 - 0.04), 0, 0.055, 0.055, 0.38, dark);
      if (fabric) box(x + p * 0.39, w, 0.32, 0.115, b, 0.36, fabric);
    }
    if (fabric) {
      box(x, w, 0.115, a, b, 0.25, fabric);
      box(x, w + s * 0.34, 0.45, a, 0.18, 0.57, fabric);
    } else {
      for (let i = -2; i <= 2; i++) box(x + i * 0.1, w + s * 0.2, 0.47, 0.038, 0.048, 0.36, wood);
      box(x, w + s * 0.2, 0.82, 0.49, 0.06, 0.11, trim);
    }
  }
  function table(x: number, w: number, n: number) {
    const len = n * 0.74;
    box(x, w, 0.697, len, 1, 0.075, trim, solid);
    box(x, w, 0.62, len - 0.1, 0.85, 0.075, wood);
    box(x, w, 0.677, len - 0.034, 0.966, 0.02, dark);
    box(x, w, 0.17, len * 0.69, 0.09, 0.095, wood);
    for (const s of [-1, 1]) {
      box(x + s * len * 0.34, w, 0.56, 0.24, 0.58, 0.065, trim);
      box(x + s * len * 0.34, w, 0.08, 0.21, 0.53, 0.043, trim);
    }
    for (const s of [-1, 1]) {
      box(x + s * len * 0.34, w, 0, 0.18, 0.66, 0.08, dark);
      box(x + s * len * 0.34, w, 0.075, 0.15, 0.37, 0.56, wood, solid);
      for (let i = 0; i < n; i++) chair(x + (i - (n - 1) / 2) * 0.74, w + s * 0.79, s);
    }
    box(x, w, 0.772, 0.18, 0.14, 0.135, iron);
    box(x, w, 0.907, 0.12, 0.04, 0.035, cream);
    for (const s of [-1, 1]) cyl(x + 0.16 * s, w, 0.772, 0.033, 0.115, s > 0 ? cream : dark);
  }
  function tiles(a: number, b: number, r: number, p: number, kitchen = false) {
    // Alternating terracotta, green-grey bands and ivory keystones in 5693.
    // Only the slab collides. Clipping individual face quads keeps both door sills flush.
    box((a + b) / 2, 0, -0.16, b - a, 2 * r, 0.16, kitchen ? 0x978d7b : 0x864c38, solid);
    const repeat = kitchen ? 4 : 9,
      step = p / (repeat * 2),
      // Adjacent centers differ by one step on both axes. A diamond reaches one step along either axis.
      radius = step - R.groutGap,
      mid = (a + b) / 2;
    const max = Math.ceil(((b - a) / 2 + r) / (2 * step));
    const stoneware = kitchen ? [0xd8cebc, 0xd7c9b7, 0xe1d5bb, 0xe1d1b7] : [0xc47956, 0xbf714f, 0xc47a58, 0xc68160, 0xb96850];
    const up: [number, number, number] = [0, 1, 0];
    for (let i = -max; i <= max; i++)
      for (let j = -max; j <= max; j++) {
        const x = mid + (i + j) * step,
          w = (i - j) * step;
        if (x + radius <= a || x - radius >= b || Math.abs(w) - radius >= r) continue;
        const u = Math.abs(i % repeat),
          v = Math.abs(j % repeat);
        const d = Math.min(u, repeat - u) + Math.min(v, repeat - v);
        const shade = Math.abs((i * 113 + j * 71 + i * j * 3) % stoneware.length);
        const tone = kitchen
          ? d === 0
            ? 0x534538
            : stoneware[shade]!
          : d === 0
            ? 0xffdf9a
            : d === 1
              ? 0x655c50
              : u === 0 || v === 0
                ? 0xa6987f
                : stoneware[shade]!;
        let diamond: [number, number][] = [
          [x - radius, w],
          [x, w + radius],
          [x + radius, w],
          [x, w - radius],
        ];
        if (x - radius < a) diamond = clipHalfPlane(diamond, -1, 0, -a);
        if (x + radius > b) diamond = clipHalfPlane(diamond, 1, 0, b);
        if (Math.abs(w) + radius > r) diamond = clipHalfPlane(diamond, 0, Math.sign(w), r);
        const ids = diamond.map(([cx, cw]) => {
          const c = rgb(tone);
          const edge = Math.min(cx - a, b - cx, r - Math.abs(cw));
          const tableDistance = Math.min(Math.abs(Math.abs(cx) - 8.55), Math.abs(Math.abs(cx) - 2.85));
          const tableCenter = cw < 0 && Math.abs(cx) > 5.7 ? 2.06 : 2.42;
          const shade = kitchen
            ? 0
            : Math.max(0, Math.min(1, (2.45 - tableDistance) * 2)) * Math.max(0, 1 - Math.abs(Math.abs(cw) - tableCenter) / 1.5);
          const light = (1 - 0.24 * shade) * (1 - 0.28 * Math.max(0, 1 - edge / 0.4));
          return vert(detail, [cx, 0.004, -cw], up, [0, 0], [c[0]! * light, c[1]! * light, c[2]! * light, 1]);
        });
        for (let k = 2; k < ids.length; k++) tri(detail, ids[0]!, ids[k - 1]!, ids[k]!, up);
      }
  }
  if (zone === "dining") {
    tiles(-12, 12, 5.25, 1.95);
    ceiling(-12, 12, 5.25, H, 12, 6);
    for (const s of [-1, 1]) {
      const face = wall(false, s * 5.25, -s);
      face.panels(-12, 12, H);
      for (const x of [-8.55, -2.85, 2.85, 8.55]) {
        const exit = s < 0 && Math.abs(x) > 8;
        face.window(x, 3.95, exit ? 0.025 : 0.58, 6.39, 1.18, 3);
        if (exit) {
          face.handles(x);
          face.band(x, 2.49, 1.95, 0.14, wood, 0.235, 0.13);
          face.band(x, 2.66, 0.4, 0.15, 0x46ffa3, 0.25, 0.06, glow);
          box(x, -4.48, 0.012, 1.95, 1.18, 0.012, 0x372f29);
        }
        table(x, s * (exit ? 2.06 : 2.42), 5);
        chandelier(x, s * 2.5, H, 4.94, 0.82);
      }
      for (const x of [-11.35, -5.7, 0, 5.7, 11.35]) {
        face.band(x, 0, 0.62, 4.91, wood, 0.115, 0.18);
        face.band(x, 4.68, 0.77, 0.25, trim, 0.145, 0.23);
        face.sconce(x);
        if (Math.abs(x) < 10) light(x, s * 2.38, 4.34, R.lights.high, 10);
      }
      // Curved timber lintels between the hall and its two lower wings.
      const end = wall(true, s * 12, -s),
        r = s < 0 ? 2.94 : 1.29;
      end.panels(-5.25, -r, H);
      end.panels(r, 5.25, H);
      end.band(0, 3.65, 2 * r, H - 3.65, cream, -0.1, 0.2, solid);
      end.band(0, 3.64, 2 * r, 1.16, wood, 0.02, 0.08);
      end.band(0, 4.68, 2 * r, 0.12, trim, 0.08, 0.08);
      if (s > 0) continue; // The deep foyer arch is built from both sides below.
      for (let i = -12; i < 12; i++) {
        const arch = (j: number, d: number) => end.at((r * j) / 12, d, 3.56 - 0.69 * (j / 12) ** 2);
        for (const d of [-0.21, 0.11]) {
          addPolygon(
            detail,
            90,
            [arch(i, d), arch(i + 1, d), end.at((r * (i + 1)) / 12, d, 3.68), end.at((r * i) / 12, d, 3.68)],
            rgb(wood),
          );
          beam(arch(i, d), arch(i + 1, d), 0.16, trim, 0.15);
        }
        addPolygon(detail, 90, [arch(i, -0.21), arch(i + 1, -0.21), arch(i + 1, 0.11), arch(i, 0.11)], rgb(dark));
      }
      for (const k of [-1, 1]) end.band(r * k, 0, 0.19, 2.94, trim, 0, 0.52);
    }
    // IMG_5693, 00:08 to 00:16. The outer door and hall aisle are at right angles.
    // Seven panel bays span the narrow end. The three-medallion runner ends just
    // inside the skirting, with a second mat where the route turns under the arch.
    const centre = 15.1,
      west = 13.45,
      east = 16.75,
      front = -6,
      rear = 3.1;
    const crown = 2.24,
      height = 4.2;
    box(centre, -1.45, -0.16, east - west, rear - front, 0.16, 0xb57250, solid);
    box(centre, -1.45, height, east - west, rear - front, 0.15, cream);
    box(centre, -1.45, 0.001, 2.51, 8.35, 0.003, 0x776554);
    box(centre, -1.45, 0.004, 2.33, 8.17, 0.002, 0xc4a580);
    box(centre, -1.45, 0.006, 2.15, 7.99, 0.002, 0x996446);
    const unit = 0.076;
    // Each cream tile has four charcoal neighbours. Offset rows join the
    // medallions with diagonals of lighter stone, as at the foyer turn.
    for (let i = -13; i <= 13; ++i) {
      for (let j = -51; j <= 51; ++j) {
        if ((i + j) % 2) continue;
        const x = centre + i * unit,
          w = -1.45 + j * unit;
        const a = Math.abs(((i + 80) % 8) - 4),
          b = Math.abs(((j + 80) % 8) - 4);
        const color =
          (a === 4 && b === 4) || (!a && !b)
            ? 0xf8db9e
            : (a === 3 && b === 3) || (a === 1 && b === 1)
              ? 0x746959
              : a === b
                ? 0xb29c82
                : [0xbc7453, 0xc77c56, 0xb66e4c, 0xca805c][Math.abs(31 * i + 13 * j) % 4]!;
        const d = unit - 0.0016;
        addPolygon(
          detail,
          90,
          [
            [x - d, w, 0.009],
            [x, w + d, 0.009],
            [x + d, w, 0.009],
            [x, w - d, 0.009],
          ],
          rgb(color),
        );
      }
    }
    const mat = 0x302d29;
    box(centre, -5.12, 0.011, 1.85, 0.97, 0.009, mat);
    box(14.07, 0, 0.011, 1, 1.85, 0.009, mat);
    box(11.31, 0, 0.013, 1.05, 1.87, 0.009, mat);
    // Three ranks of narrow raised panels below a tall plaster frieze.
    function lining(cross: boolean, pos: number, side: number, a: number, b: number) {
      const f = wall(cross, pos, side),
        t = (a + b) / 2,
        len = b - a;
      f.band(t, 0, len, crown, wood, -0.1, 0.2, solid);
      f.band(t, crown, len, height - crown, 0xf1d8b5, -0.1, 0.2, solid);
      const count = Math.max(1, Math.round(len / 0.475));
      for (let i = 0; i <= count; i++) {
        const at = a + (i * len) / count;
        f.band(at, 0, 0.062, crown, 0x813d28, 0.024, 0.048);
        for (const s of [-1, 1]) f.band(at + s * 0.036, 0.15, 0.012, crown - 0.23, 0x54271d, 0.013, 0.025);
      }
      for (const h of [0.08, 0.76, 1.45, 2.16]) {
        f.band(t, h - 0.045, len, 0.09, 0x77321e, 0.028, 0.075);
        f.band(t, h + 0.036, len, 0.022, trim, 0.057, 0.034);
        f.band(t, h - 0.045, len, 0.018, dark, 0.044, 0.055);
      }
      f.band(t, 0, len, 0.11, dark, 0.041, 0.108);
      f.band(t, crown, len, 0.045, dark, 0.041, 0.124);
      f.band(t, height - 0.13, len, 0.14, wood, 0.029, 0.091);
      f.band(t, height - 0.13, len, 0.026, trim, 0.044, 0.104);
      f.band(t, height - 0.068, len, 0.021, milk, 0.095, 0.044, glow);
      return f;
    }
    const outer = lining(false, front, 1, west, east);
    outer.window(centre, 1.98, 0.015, 3.09, 0.69, 2);
    outer.band(centre, 0, 2, 0.22, iron, 0.241, 0.077);
    outer.band(centre, 1.03, 2, 0.16, iron, 0.241, 0.077);
    outer.handles(centre);
    lining(false, rear, -1, west, east);
    lining(true, west, 1, front, -1.29);
    lining(true, west, 1, 1.29, rear);
    lining(true, east, -1, front, -4.39);
    lining(true, east, -1, -2.81, 1.92);
    lining(true, east, -1, 2.95, rear);
    // Recessed drinking fountains and the small passage beyond the whiteboard.
    for (const [a, b, depth] of [
      [-4.39, -2.81, 0.52],
      [1.92, 2.95, 0.82],
    ] as const) {
      const width = b - a,
        t = (a + b) / 2;
      box(east + depth / 2, t, -0.16, depth, width, 0.16, 0xb57250, solid);
      box(east + depth / 2, t, 2.16, depth, width, height - 2.16, 0xf1d8b5, solid);
      box(east, t, 2.16, 0.17, width, 0.12, wood);
      box(east + depth, t, 0, 0.09, width, 2.16, a < 0 ? wood : 0xd9be87, solid);
      for (const end of [a, b]) box(east + depth / 2, end, 0, depth, 0.078, 2.22, wood, solid);
    }
    box(17.2, -3.6, 0.045, 0.048, 1.51, 1.13, 0x937650);
    for (let i = 0; i < 14; i++) box(17.17, -4.19 + i * 0.088, 0.127, 0.025, 0.04, 0.43, 0x5f4b35);
    for (const s of [-1, 1]) {
      const w = -3.6 + s * 0.352,
        y = 0.86 + s * 0.108;
      cyl(16.99, w, y - 0.36, 0.094, 0.31, brass, solid);
      cyl(16.99, w, y - 0.055, 0.225, 0.055, brass, solid);
      cyl(16.99, w, y, 0.173, 0.006, 0x795b36);
      cyl(17.08, w + 0.14, y, 0.027, 0.062, steel);
      box(17.04, w + 0.14, y + 0.052, 0.094, 0.041, 0.034, steel);
    }
    for (const w of [-1.72, 1.71]) chandelier(centre, w, height, 2.82, 0.355);
    light(centre, -1.16, 3.02, R.lights.low, 8);
    // A layered arch returns into a deep timber reveal. Both glazed doors
    // stand open to the foyer, with a fixed centre post and a push bar per leaf.
    const span = 1.29,
      spring = 2.25;
    box((12 + west) / 2, 0, -0.16, west - 12, 2 * span, 0.16, 0x9e6448, solid);
    for (let i = -12; i <= 12; i++) box((12 + west) / 2, i * 0.102, 0, west - 12, 0.098, 0.005, 0xc47e59);
    for (const s of [-1, 1]) {
      box((12 + west) / 2, s * (span + 0.1), 0, west - 12, 0.2, spring, wood, solid);
      for (const x of [11.96, 12.19, 12.49, 13.2, 13.42, 13.56]) {
        box(x, s * span, 0, 0.126, 0.17, spring, wood);
        box(x, s * span, 0.01, 0.18, 0.21, 0.16, dark);
        box(x, s * span, spring - 0.1, 0.17, 0.207, 0.1, trim);
      }
      const w = s * 1.145;
      box(13.097, w, 0.026, 0.997, 0.065, 2.17, dark, solid);
      for (const j of [-2, -1, 0, 1, 2]) box(13.097 + 0.224 * j, w, 0.026, 0.07, 0.095, 2.17, trim);
      for (let j = 0; j <= 6; j++) box(13.097, w, 0.088 + j * 0.345, 0.978, 0.096, 0.079, trim);
      box(13.097, w, 0.026, 0.993, 0.097, 0.14, iron);
      box(13.097, s * 1.026, 1.03, 0.915, 0.083, 0.085, iron);
      for (const j of [-1, 1]) box(13.097 + j * 0.415, s * 1.092, 1.03, 0.08, 0.121, 0.085, iron);
      box(12.557, s * 1.124, 0.008, 0.077, 0.063, 2.25, dark);
    }
    box(12.557, 0, 0.01, 0.074, 0.061, 2.26, iron, solid);
    box(12.557, 0, 2.21, 0.107, 2.57, 0.105, dark);
    const arc = (i: number, x: number): GridPoint3 => {
      const t = (Math.PI * i) / 32;
      return [x, span * Math.sin(t), spring + 1.08 * Math.cos(t) * (1 - 0.16 * Math.abs(Math.sin(t)))];
    };
    for (let i = -16; i < 16; i++) {
      for (const x of [11.95, west]) {
        const a = arc(i, x),
          b = arc(i + 1, x);
        addPolygon(detail, 90, [a, b, [x, b[1], 3.69], [x, a[1], 3.69]], rgb(wood));
      }
      addPolygon(detail, 90, [arc(i, 11.95), arc(i + 1, 11.95), arc(i + 1, west), arc(i, west)], rgb(dark));
      for (const x of [11.96, 12.19, 12.49, 13.2, 13.42, 13.56]) beam(arc(i, x), arc(i + 1, x), 0.123, wood, 0.16);
    }
    box(west - 0.068, 0, 3.69, 0.136, 2 * span, height - 3.69, 0xf1d8b5, solid);
    box(west, 0, height - 0.13, 0.136, 2 * span, 0.13, wood);
    // Wayfinding display on its rolling stand beside the arch.
    const sx = 14.06,
      sw = 2.33;
    for (const s of [-1, 1]) {
      box(sx + s * 0.323, sw, 0.084, 0.056, 0.611, 0.058, steel);
      for (const k of [-1, 1]) cyl(sx + s * 0.323, sw + k * 0.25, 0.005, 0.044, 0.08, iron);
      box(sx + s * 0.066, sw, 0.136, 0.058, 0.094, 0.72, steel);
    }
    box(sx, sw, 0.735, 0.748, 0.105, 1.31, iron, solid);
    box(sx, sw - 0.059, 0.751, 0.72, 0.023, 1.272, 0x0e56ce, glow);
    for (let i = 0; i < 3; i++) {
      const y = 1.88 - i * 0.379;
      box(sx - 0.071, sw - 0.075, y, 0.472, 0.015, 0.035, 0x85e6f9, glow);
      for (let j = 1; j < 5; j++) box(sx, sw - 0.075, y - j * 0.044, 0.59, 0.015, 0.01, 0x9dc6ff, glow);
    }
    // Freestanding whiteboard, return sign and sanitizer stands along the left wall.
    box(16.37, 0.714, 0.59, 0.068, 1.205, 1.28, cream, solid);
    for (const s of [-1, 1]) {
      box(16.37, 0.714 + s * 0.626, 0.054, 0.045, 0.045, 1.838, stone);
      box(16.37, 0.714 + s * 0.626, 0.079, 0.46, 0.053, 0.05, stone);
      for (const k of [-1, 1]) cyl(16.37 + 0.19 * k, 0.714 + s * 0.626, 0.011, 0.033, 0.076, iron);
      box(16.37, 0.714, 1.228 + s * 0.643, 0.078, 1.276, 0.046, stone);
    }
    box(16.37, -0.871, 0.017, 0.39, 0.626, 0.034, iron, solid);
    box(16.37, -0.871, 0.05, 0.04, 0.041, 0.58, iron);
    box(16.37, -0.871, 0.56, 0.051, 0.572, 0.878, 0x1f1e2e);
    box(16.338, -0.871, 1.082, 0.02, 0.551, 0.333, cream);
    for (const i of [-1, 0, 1]) box(16.338, -0.871 + i * 0.147, 0.927, 0.02, 0.067, 0.054, brass);
    for (const [x, w] of [
      [16.43, -2.457],
      [12.019, 1.207],
    ] as const) {
      box(x, w, 0.009, 0.37, 0.32, 0.037, steel, solid);
      box(x, w, 0.046, 0.09, 0.173, 1.28, steel);
      box(x - 0.09, w, 1.025, 0.116, 0.129, 0.209, cream);
      box(x - 0.085, w, 0.928, 0.105, 0.135, 0.093, iron);
      box(x - 0.08, w, 0.85, 0.157, 0.15, 0.021, steel);
    }
    // Dining desk and payment terminal immediately inside, on the left.
    box(11.33, 1.88, 0, 0.809, 1.45, 1.052, wood, solid);
    box(11.33, 1.88, 1.052, 0.92, 1.547, 0.064, dark);
    box(11.36, 1.88, 1.116, 0.128, 0.116, 0.102, iron);
    box(11.36, 1.88, 1.204, 0.119, 0.44, 0.229, iron);
    box(11.423, 1.88, 1.23, 0.012, 0.372, 0.158, 0x263339);
    // Servery, with the window wall behind the hot line and beverage station.
    tiles(-23, -12, 5.25, 0.85, true);
    ceiling(-23, -12, 5.25, 4.9, 4, 4);
    for (const x of [-20.5, -15.5]) {
      light(x, 0, 3.6, R.lights.kitchen, 10);
      chandelier(x, 0, 4.9, 3.59, 0.68);
    }
    const back = wall(true, -23, 1);
    back.band(0, 0, 10.5, 4.9, stone, -0.1, 0.2, solid);
    back.window(0, 3.66, 0.67, 4.59, 0, 3);
    for (const s of [-1, 1]) {
      const side = wall(false, s * 5.25, -s);
      if (s < 0) side.handles(-18);
      side.band(-17.5, 0, 11, 4.9, stone, -0.1, 0.2, solid);
      if (s < 0) side.window(-18, 2.85, 0.03, 4.35, 0.38, 3);
      for (const x of [-20.8, -14.93]) {
        box(x, s * 3.61, 0, 3.92, 1.16, 0.95, steel, solid);
        box(x, s * 3.61, 0.95, 4, 1.27, 0.08, iron);
        for (let i = -2; i <= 2; i++) {
          const u = x + i * 0.736;
          box(u, s * 3.013, 0.11, 0.69, 0.025, 0.74, 0xbcb7ac);
          box(u, s * 3.55, 1.03, 0.65, 0.61, 0.04, steel);
          box(u, s * 3.55, 1.07, 0.56, 0.53, 0.022, [0xcd873e, 0x667e37, 0xd4bb80][(i + 3) % 3]!);
        }
        for (const k of [-1, 1]) box(x + k * 1.72, s * 3.21, 1.03, 0.045, 0.045, 0.58, steel);
        box(x, s * 3.24, 1.58, 3.62, 0.56, 0.035, 0xdce7e6, glass);
        box(x, s * 3.02, 1.59, 3.68, 0.05, 0.05, steel);
        box(x, s * 4.58, 0, 3.64, 0.85, 1.04, steel, solid);
        box(x, s * 4.58, 1.03, 3.64, 0.85, 1.03, steel);
        box(x, s * 4.12, 1.2, 3.37, 0.09, 0.59, iron);
        box(x, s * 4.63, 2.91, 3.86, 1.07, 1.99, 0xbeb8ac);
        for (let i = -8; i <= 8; i++) box(x + i * 0.209, s * 4.08, 3.02, 0.056, 0.034, 1.69, steel);
        box(x, s * 4.28, 2.27, 4.16, 1.88, 0.64, steel);
        box(x, s * 4.28, 2.23, 4.15, 1.82, 0.045, milk, glow);
      }
    }
    box(-21.67, 0, 0, 1.34, 6.05, 0.97, steel, solid);
    box(-21.67, 0, 0.97, 1.46, 6.1, 0.08, iron);
    for (const w of [-2, -1, 1, 2]) {
      box(-21.75, w, 1.05, 0.67, 0.76, 1, iron);
      box(-21.4, w, 1.54, 0.06, 0.66, 0.44, w > 0 ? 0xa32825 : 0x328ec3, glow);
      for (const k of [-1, 1]) cyl(-21.29, w + k * 0.16, 1.42, 0.035, 0.12, steel);
    }
  } else if (zone === "great") {
    addGreatRoom({ solid, detail, glow, glass, seats, lights });
  } else {
    box(0, 0, -0.16, 12, 8, 0.16, stone, solid);
    for (let i = -9; i <= 9; i++)
      for (let j = -6; j <= 6; j++) box(i * 0.63, j * 0.61, 0, 0.621, 0.602, 0.004, (i + j) % 3 ? 0xe3d6c4 : 0xdaccbb);
    ceiling(-6, 6, 4, 3.5, 6, 4);
    for (const s of [-1, 1]) {
      const face = wall(false, s * 4, -s);
      face.panels(-6, 6, 3.5);
      const end = wall(true, s * 6, -s);
      if (s < 0) {
        end.panels(-4, 4, 3.5);
        end.handles(0);
      } else {
        end.panels(-4, -1.34, 3.5);
        end.panels(1.34, 4, 3.5);
        end.band(0, 2.75, 2.68, 0.75, wood, 0, 0.28, solid);
        face.handles(0);
      }
      if (s < 0) end.window(0, 2.14, 0.025, 2.96, 0.28, 2, true);
      for (const x of [-4.6, -1.63, 1.63, 4.6]) face.sconce(x);
      for (const x of [-3, 0, 3]) {
        if (s < 0 || x === 0) face.window(x, x === 0 && s > 0 ? 2.28 : 1.48, s > 0 ? 0.025 : 0.6, 2.82, 0, 2, true);
        cyl(x, s * 1.82, 3.17, 0.41, 0.17, iron);
        cyl(x, s * 1.82, 3.12, 0.36, 0.09, milk, glow);
        light(x, s * 1.82, 2.86, 0.48, 7);
      }
      for (let i = -1; i <= 1; i++) chair(2.98 * s + i * 0.76, -3, -1, 0x995a3d);
      for (const k of [-1, 1]) chair(2.98 * s + k * 0.81, -0.54, 1, 0x6a4135);
      cyl(s * 2.98, -1.76, 0, 0.15, 0.45, dark, solid);
      cyl(s * 2.98, -1.76, 0.45, 0.61, 0.065, stone, solid);
      const x = s * 5.31;
      cyl(x, -3.23, 0, 0.33, 0.55, iron, solid);
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4;
        beam(
          [x, -3.23, 0.45],
          [x + Math.sin(a) * 0.46, -3.23 + Math.cos(a) * 0.46, 1 + i * 0.059],
          0.15,
          i % 2 ? 0x386031 : 0x517c40,
          0.055,
        );
      }
    }
    // White plaster return hall in the final pan of 5698.
    box(9.5, 0, -0.16, 7, 2.68, 0.16, stone, solid);
    box(9.5, 0, 3, 7, 2.68, 0.15, cream);
    for (const s of [-1, 1]) {
      const side = wall(false, s * 1.34, -s);
      side.panels(6, 13, 3, 0.91);
      for (const x of [7.65, 10.95]) {
        side.band(x, 0, 1.24, 2.41, dark, 0.11, 0.09);
        side.band(x, 0, 1.08, 2.33, wood, 0.17, 0.05);
        for (const t of [-0.25, 0, 0.25]) for (const y of [1.49, 1.84]) side.band(x + t, y, 0.21, 0.29, stone, 0.207, 0.023);
        side.band(x + 0.37, 0.97, 0.14, 0.05, brass, 0.24, 0.08);
      }
    }
    wall(true, 13, -1).panels(-1.34, 1.34, 3, 0.91);
    for (const x of [7, 9.5, 12]) cyl(x, 0, 2.95, 0.12, 0.05, milk, glow);
    light(9.5, 0, 2.5, R.lights.low, 7);
    box(0, 3.1, 0.01, 2.32, 1.26, 0.013, iron);
    box(3.68, 2.04, 0, 3.7, 0.76, 1.06, wood, solid);
    for (let i = 0; i < 7; i++) box(2.12 + i * 0.52, 1.64, 0.11, 0.45, 0.06, 0.81, trim);
    box(3.68, 2.04, 1.06, 3.85, 0.87, 0.09, 0x403a35);
    box(3.68, 2.04, 1.15, 3.86, 0.88, 0.03, stone);
    for (let i = 0; i < 4; i++) box(3.74, 3.67, 0.99 + i * 0.48, 3.83, 0.47, 0.063, trim);
    for (let i = 0; i < 8; i++) cyl(2.12 + i * 0.45, 3.4, 2.9, 0.065, 0.039, milk, glow);
    box(4.34, 2.14, 1.18, 0.14, 0.13, 0.19, iron);
    box(4.34, 2.14, 1.35, 0.62, 0.08, 0.37, iron);
    box(2.5, 2.02, 1.18, 0.42, 0.29, 0.06, cream);
  }
  const active = portals.filter((p) => p[0] === zone);
  const exits = active.map(([, , , x, w, nx, nw]) => ({
    building: R.buildingId,
    x,
    z: -w,
    y: R.elevation,
    nx,
    nz: -nw,
    width: 1.95,
    ...(x === 15.1 ? { height: 3.09, arch: 0.69, pointed: true } : { height: 2.7 }), // the foyer's outer door is arched
  }));
  return {
    solid,
    detail,
    glass,
    glow,
    seats,
    lights,
    exits,
    spawn(outside) {
      const [, , , x, w, nx, nw] = station(outside);
      return { x: x + R.arrival * nx, z: -w - R.arrival * nw, y: R.elevation, yaw: Math.atan2(nx, -nw) };
    },
    outsideFor(exit, doors) {
      const index = exits.findIndex((e) => e.x === exit.x && e.z === exit.z);
      return doors.find((d) => station(d) === active[index]);
    },
  };
}
