import { addBeam, addPolygon, type GridPoint3 } from "./interiorParts";
import { ramp } from "./alumniFloors";
import { R, P, iron, ivory, lamp, steel, type Wing } from "./residenceParts";
import { furnishKitchen, furnishLounge } from "./warrenLounge";

const edge = 5.3,
  balcony = 1.65;
function overlook(s: Wing) {
  const {
    u,
    w,
    grid,
    y,
    box,
    layer: { solid, detail },
    build: { walk },
  } = s;
  const point = (a: number, b: number, h: number): GridPoint3 => [u + a, w + b, h + y];
  function rail(a: number, c: number, h0: number, b: number, d: number, h1: number) {
    const at = (t: number, h: number) => point(a + t * (b - a), c + t * (d - c), h + h0 + t * (h1 - h0));
    const beam = (h: number, t: number) => addBeam(detail, grid, at(0, h), at(1, h), t, t, iron);
    beam(0.09, 0.035);
    beam(P.rail, 0.054);
    addBeam(detail, grid, at(0, -0.11), at(1, -0.11), 0.096, 0.22, R.trim);
    const count = Math.ceil(Math.hypot(b - a, d - c) / P.balusterPitch);
    for (let i = 0; i <= count; i++) {
      const t = i % 6 ? 0.023 : 0.048;
      addBeam(detail, grid, at(i / count, 0), at(i / count, P.rail), t, t, iron);
    }
    addPolygon(walk, grid, [at(0, 0), at(1, 0), at(1, P.rail), at(0, P.rail)], iron);
  }
  const mid = R.rise / 2,
    turn = 5.84;
  for (const [a, b, c, d, lo, hi] of [
    [-3.74, -2.22, balcony, turn, 0, mid],
    [-5.26, -3.74, turn, balcony, mid, R.rise],
  ] as const) {
    ramp(walk, { axis: "w" }, w + c, y + lo, w + d, y + hi, [u + a, u + b], [1, 1, 1, 1], grid);
    const count = Math.ceil(mid / P.riser);
    for (let i = 0; i < count; i++) {
      const z = c + ((d - c) * i) / count,
        next = z + (d - c) / count;
      const h = lo + ((i + 0.5) * mid) / count;
      box(detail, a, b, z, next, h - 0.21, 0.21, R.carpet);
      box(detail, a, b, z, z + Math.sign(d - c) * 0.036, h, 0.018, steel);
    }
    for (const x of [a + 0.038, b - 0.038]) rail(x, c, lo, x, d, hi);
  }
  box(solid, -5.28, -2.19, turn, 8.41, mid - 0.18, 0.18, R.carpet);
  rail(-2.2, turn, mid, -2.2, 8.45, mid);
  rail(-5.28, 8.42, mid, -2.2, 8.42, mid);
  rail(-3.74, balcony, R.rise, edge, balcony, R.rise);
  box(detail, -3.74, edge, balcony - 0.15, balcony - 0.03, R.commonCeiling - 0.06, R.rise - R.commonCeiling, R.trim);
  // Framed maple slats and a plaster pier carry the overlook, as seen
  // from the door. The pier is clear of the first flight and through route.
  for (let i = 0; i < 12; i++)
    box(detail, -3.74, edge, balcony - 0.03, balcony + 0.016, R.commonCeiling - 0.032 + 0.046 * i, 0.016, [0.42, 0.24, 0.13, 1]);
  for (let i = 0; i <= 8; i++) {
    const x = -3.74 + ((edge + 3.74) * i) / 8;
    box(detail, x - 0.028, x + 0.028, balcony - 0.02, balcony + 0.026, R.commonCeiling - 0.06, 0.55, R.trim);
  }
  box(detail, -3.74, edge, balcony - 0.19, balcony + 0.04, R.commonCeiling - 0.14, 0.095, ivory);
  box(detail, -3.74, edge, balcony - 0.04, balcony + 0.042, R.rise - 0.15, 0.13, [0.86, 0.54, 0.29, 1]);
  box(solid, -2.19, -1.86, balcony - 0.42, balcony + 0.02, 0, R.rise + R.commonCeiling, ivory);
  box(detail, -2.206, -1.846, balcony - 0.436, balcony + 0.036, 0, 0.13, R.trim);
  box(detail, -2.136, -1.92, balcony + 0.02, balcony + 0.043, 1.47, 0.14, iron);
  // No walkable pocket behind the first stringer.
  box(walk, -5.26, -3.79, balcony, turn, 0, mid, iron);
  box(walk, -5.26, -2.25, turn, 8.4, 0, mid, iron);
}

function windows(s: Wing, front: boolean, h: number, entry: boolean) {
  const {
    box,
    layer: { solid, detail },
  } = s;
  const wall = front ? 8.6 : -6,
    dir = front ? -1 : 1,
    pitch = front ? 2.01 : 1.46;
  const entryX = front ? 0.2 : -3.14;
  if (entry) {
    box(solid, -edge, entryX - 0.95, wall - 0.075, wall + 0.075, 0, h, ivory);
    box(solid, entryX + 0.95, edge, wall - 0.075, wall + 0.075, 0, h, ivory);
    box(solid, entryX - 0.95, entryX + 0.95, wall - 0.075, wall + 0.075, P.doorHeight, h - P.doorHeight, ivory);
    s.door(entryX, wall, true, dir, "lounge doors", 1.9, false, false, true);
  } else box(solid, -edge, edge, wall - 0.075, wall + 0.075, 0, h, ivory);
  const tall = h > 5;
  for (let i = 0; i < (front ? 4 : 6); i++) {
    const x = (i - (front ? 1.5 : 2.5)) * pitch;
    const radius = pitch / 2 - (front ? 0.19 : 0.095),
      sill = entry && Math.abs(x - entryX) < radius + 1 ? 2.52 : tall ? 0.43 : 0.74;
    const panel = (a: number, b: number, base: number, top: number, off: number, t: number, color: readonly number[]) =>
      box(detail, x + a, x + b, wall + dir * off, wall + dir * (off + t), base, top - base, color);
    panel(-radius, radius, sill, h - 0.31, 0.09, 0.025, [0.22, 0.38, 0.54, 1]);
    panel(-radius, radius, sill + (h - sill) * 0.55, h - 0.31, 0.122, 0.023, [0.35, 0.58, 0.75, 1]);
    s.build.print.view(s.grid, s.u + x, s.w + wall + dir * 0.148, s.y + sill, dir, 2 * radius, h - 0.31 - sill, i, front ? 4 : 6);
    for (const sign of [-1, 1]) panel(sign * radius, sign * (radius + 0.064), sill, h - 0.28, 0.08, 0.18, ivory);
    for (const z of [sill, h - 0.34, ...(tall ? [1.45, 3.92, 5.87] : [])])
      if (z >= sill) panel(-radius, radius, z, z + 0.096, 0.086, 0.18, ivory);
    if (tall) {
      for (const side of [-1, 1]) {
        panel(side * radius, side * (radius + 0.167), 0, h, 0.06, 0.325, ivory);
        panel(side * (radius - 0.038), side * radius, sill, h - 0.32, 0.138, 0.049, steel);
      }
      for (const z of [1.43, 5.84]) {
        panel(-radius, radius, z, z + 0.264, 0.086, 0.266, ivory);
        panel(-radius, radius, z - 0.034, z, 0.161, 0.182, [0.66, 0.62, 0.54, 1]);
      }
      panel(-radius, radius, 0, sill, 0.075, 0.273, ivory);
    }
    panel(-0.014, 0.014, sill, h - 0.32, 0.152, 0.022, iron);
    for (let z = sill + 0.72; z < h - 0.35; z += 1.06) panel(-radius, radius, z, z + 0.025, 0.152, 0.025, iron);
    panel(-radius - 0.08, radius + 0.08, sill - 0.04, sill + 0.03, 0.08, 0.31, ivory);
  }
}

// The stair is open to the lounge, with a continuous second floor gallery.
export function commons(s: Wing, vestibule: boolean, compact: boolean, portal: boolean) {
  const { grid, u, w, y, level, layer, box, wall, door, finishFloor, accent, light, disk } = s;
  const { solid, detail, glow } = layer;
  const high = R.rise + R.commonCeiling;
  const front = level === 2 ? balcony : 8.6;
  box(solid, -edge, edge, -6, front, -P.slab, P.slab, R.carpet);
  finishFloor(-edge, edge, -6, front);
  box(detail, -edge, edge, -6, level === 1 ? balcony : 8.6, R.commonCeiling, 0.14, ivory);
  windows(s, false, R.commonCeiling, portal && compact);
  if (level !== 2) windows(s, true, level === 1 ? high : R.commonCeiling, portal && !compact);
  for (const side of [-1, 1]) {
    const a = side * edge;
    const cross = (c: number, d: number, height: number, color: readonly number[]) => wall(a - 0.072, a + 0.072, c, d, color, height);
    if (side === -1 && level === 1) {
      const at = compact ? -4.03 : -3.2;
      cross(-6, at - 0.53, R.commonCeiling, accent);
      const end = compact ? -3.18 : -1.36;
      if (end > at + 0.6) {
        s.screen(at + 0.53, end, a, false, P.doorHeight);
        box(solid, a - 0.072, a + 0.072, at + 0.53, end, P.doorHeight, R.commonCeiling - P.doorHeight, accent);
        cross(end, -R.halfHall, R.commonCeiling, accent);
      } else cross(at + 0.53, -R.halfHall, R.commonCeiling, accent);
      box(solid, a - 0.072, a + 0.072, at - 0.53, at + 0.53, P.doorHeight, R.commonCeiling - P.doorHeight, accent);
      door(a, at, false, 1, "Kitchen");
      furnishKitchen(layer, grid, u, w, y, compact);
    } else cross(-6, -R.halfHall, R.commonCeiling, side < 0 ? accent : R.paper);
    const height = level === 1 ? high : R.commonCeiling;
    if (side === 1 && vestibule) {
      s.screen(R.halfHall, 2.25, a, false, P.doorHeight);
      s.screen(4.15, 5.92, a, false, P.doorHeight);
      cross(5.92, 8.6, height, R.paper);
      box(solid, a - 0.072, a + 0.072, R.halfHall, 5.92, P.doorHeight, height - P.doorHeight, R.paper);
      box(detail, a - 0.108, a + 0.108, 2.22, 4.18, P.doorHeight, 0.122, steel);
      door(a, 3.2, false, 1, "lounge doors", 1.9, false, false, true);
    } else if (level !== 2) cross(R.halfHall, 8.6, height, side < 0 ? accent : R.paper);
    box(detail, a - 0.09, a + 0.09, -R.halfHall, R.halfHall, R.ceiling, R.commonCeiling - R.ceiling, R.paper);
  }
  if (level === 1) {
    overlook(s);
    for (const x of [-1, 1.45, 3.9])
      for (const z of [3.46, 6.63]) {
        const length = z < 5 ? 1.02 : 1.57;
        disk(detail, x, z, high - length, 0.013, length, steel);
        disk(glow, x, z, high - length - 1.35, 0.086, 1.35, lamp);
        disk(detail, x, z, high - length - 1.38, 0.09, 0.03, steel);
      }
    for (let i = 0; i < 12; i++) box(detail, -edge, edge, 1.65 + 0.58 * i, 1.67 + 0.58 * i, high - 0.015, 0.025, steel);
    light(0.5, 4.6, 4.85, 14, 0.95);
  }
  for (const a of [-3.65, 0, 3.65])
    for (const b of level > 2 ? [-4.35, -1.35, 2.2, 5.3] : [-4.35, -1.35]) {
      box(detail, a - 1.05, a + 1.05, b - 0.096, b + 0.096, R.commonCeiling - 0.048, 0.048, steel);
      box(glow, a - 1.01, a + 1.01, b - 0.063, b + 0.063, R.commonCeiling - 0.058, 0.028, lamp);
    }
  light(0, -2.7, 2.94);
  if (level > 2) light(0, 4.3, 2.95);
  furnishLounge(layer, grid, u, w, y, level, accent);
}
