// Opt-in park buildings the massing boxes cannot do (Massing.centennial): the Parthenon's colonnade and pediments, the bandshell, the
// new Event Pavilion, the oval picnic pavilion, the Croquet Cafe and the lake gazebo. Modelled by eye from the photos in
// docs/centennial-park.md. Pure, no Babylon imports. Frame: +z along the grid's u axis, +x along w, y from the building base.
import type { CentennialPart } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import type { HeightAt } from "./buildingBase";
import { detailOf, type MeshData, type V } from "./buildingGeometry";
import { mixRgb, Sculpt, shade, weathered, type Rgb, type Tone } from "./sculptKit";

const C = CONFIG.centennialPark.colors, B = CONFIG.centennialPark.buildings;
interface Ctx { s: Sculpt; f: Sculpt; ground: (x: number, z: number) => number }

const DORIC: Tone = (p, n) => {
  const grime = 0.5 + 0.5 * Math.sin(p[0] * 1.7 + p[2] * 2.3 + 2 * Math.sin(p[1] * 0.9));
  return mixRgb(B.parthenon, B.parthenonDeep, Math.min(1, 0.12 + 0.3 * grime + (p[1] > 12 ? 0.12 : 0) + (n[1] < -0.5 ? 0.3 : 0)));
};

/** Doric peristyle, frieze, pediments and tiled roof. The walkable steps, the cella walls and the doors stay in shared/fitParthenon.ts. */
function parthenon({ s, f }: Ctx): void {
  const P = B.doric, { floor, endU, endW, height } = P, top = floor + height, eave = top + P.architrave + P.frieze + P.cornice;
  const column = (x: number, z: number, k = 1): void => {
    const r = P.radius * k, neck = r * 0.78, shaft = height - 0.85;
    s.lathe(x, floor, z, [[r, 0], [r * 0.985, shaft * 0.33], [r * 0.9, shaft * 0.7], [neck, shaft]], 32, DORIC, 0.945);
    f.lathe(x, floor + shaft - 0.16, z, [[neck * 1.03, 0], [neck * 1.03, 0.05]], 20, B.parthenonDeep);
    s.lathe(x, floor + shaft, z, [[neck, 0], [neck * 1.12, 0.1], [r * 1.12, 0.34], [r * 1.16, 0.42]], 20, DORIC);
    s.box(x, floor + shaft + 0.42, z, r * 2.45, 0.43, r * 2.45, DORIC);
  };
  for (let i = 0; i < 8; i++) for (const e of [-1, 1]) column(-endW + (2 * endW * i) / 7, e * endU);
  for (let i = 1; i < 16; i++) for (const e of [-1, 1]) column(e * endW, -endU + (2 * endU * i) / 16);
  for (let i = 0; i < 6; i++) for (const e of [-1, 1]) column(-9.4 + (18.8 * i) / 5, e * 27.6, 0.86);

  // Architrave ring with its fillet, a ceiling behind it, then the frieze and the projecting cornice.
  const ring = (halfX: number, halfZ: number, depth: number, y: number, h: number, tone: Tone): void => {
    for (const e of [-1, 1]) {
      s.box(e * (halfX - depth / 2), y, 0, depth, h, 2 * halfZ, tone);
      s.box(0, y, e * (halfZ - depth / 2), 2 * (halfX - depth), h, depth, tone);
    }
  };
  const ox = endW + 0.98, oz = endU + 0.98;
  ring(ox, oz, 1.96, top, P.architrave, DORIC);
  ring(ox + 0.09, oz + 0.09, 0.3, top + P.architrave - 0.13, 0.13, DORIC);
  s.box(0, top + 0.12, 0, 2 * (ox - 1.9), 0.2, 2 * (oz - 1.9), B.parthenonDeep);
  const fy = top + P.architrave;
  ring(ox - 0.12, oz - 0.12, 0.6, fy, P.frieze, B.parthenonDeep);
  // Triglyph over every column and every bay; carved metopes on the long and short sides.
  const carve = (part: Sculpt, seed: number): void => {
    for (let k = 0; k < 2; k++) {
      const x = (k - 0.5) * 0.62 + 0.1 * Math.sin(seed * 2.1 + k), lean = 0.12 * Math.sin(seed * 1.3 + k * 2);
      part.limb([[x - lean, 0.12, 0, 0.09], [x, 0.55, 0.02, 0.15], [x + lean, 0.88, 0.02, 0.13]], 6, DORIC);
      part.ball(x + lean * 1.3, 1.08, 0.03, 0.1, 0.12, 0.1, DORIC, 6);
    }
  };
  const run = (count: number, spacing: number, yaw: number, out: number): void => {
    for (let i = 0; i < count; i++) {
      const along = (i - (count - 1) / 2) * spacing, base = f.part([0, fy, 0], yaw).part([along, 0, out]);
      for (const g of [-0.31, 0, 0.31]) base.taper(g, 0, 0.02, [0.25, 0.16], [0.25, 0.16], P.frieze - 0.13, DORIC);
      base.box(0, P.frieze - 0.13, 0.03, 0.98, 0.13, 0.2, DORIC);
      base.box(0, -0.26, 0.06, 0.98, 0.09, 0.14, DORIC); // guttae strip
      if (i < count - 1) carve(base.part([spacing / 2, 0, 0.03]), i + yaw * 7);
    }
  };
  const endStep = (2 * endW) / 14, sideStep = (2 * endU) / 32;
  for (const yaw of [0, Math.PI]) run(15, endStep, yaw, oz - 0.1);
  for (const yaw of [Math.PI / 2, -Math.PI / 2]) run(33, sideStep, yaw, ox - 0.1);
  const cy = fy + P.frieze, reach = 0.85, rise = P.rise;
  ring(ox + reach, oz + reach, reach + 1, cy, P.cornice * 0.55, DORIC);
  ring(ox + reach + 0.12, oz + reach + 0.12, reach + 1, cy + P.cornice * 0.55, P.cornice * 0.45, DORIC);

  // Pediments: recessed triangle, raking cornices, a crowd of figures that shrinks toward the corners.
  const half = ox + reach + 0.1, slope = Math.atan2(rise, half);
  for (const e of [-1, 1]) {
    const face = s.part([0, eave, 0], e < 0 ? Math.PI : 0), fine = f.part([0, eave, 0], e < 0 ? Math.PI : 0), z = oz - 0.15;
    face.prism([[-half + 0.6, 0, z], [half - 0.6, 0, z], [0, rise - 0.12, z]], [[-half + 0.6, 0, z - 0.5], [half - 0.6, 0, z - 0.5], [0, rise - 0.12, z - 0.5]], B.parthenonDeep);
    for (const side of [-1, 1]) {
      const a: V = [side * half, 0, 0], b: V = [0, rise, 0], up = 0.42;
      const beam = (z0: number, z1: number, lift: number, h: number): void => face.prism(
        [[a[0], lift, z0], [b[0], rise + lift, z0], [b[0], rise + lift + h, z0], [a[0], lift + h, z0]],
        [[a[0], lift, z1], [b[0], rise + lift, z1], [b[0], rise + lift + h, z1], [a[0], lift + h, z1]], DORIC);
      beam(z - 0.4, z + 1.02, -0.12, up * 0.6); beam(z - 0.4, z + 1.16, up * 0.48, up * 0.6);
    }
    for (let i = -7; i <= 7; i++) {
      const x = i * 1.72, room = rise * (1 - Math.abs(x) / half) - 0.35;
      if (room < 0.35) continue;
      const h = Math.min(2.9, room), seat = Math.abs(i) > 4, lean = Math.sign(i) * (seat ? 0.55 : 0.1);
      const figure = fine.part([x, 0.02, z + 0.42], 0.35 * Math.sin(i * 2.7), h / 1.8);
      if (seat) figure.limb([[lean * 1.6, 0.2, 0, 0.2], [lean * 0.6, 0.34, 0, 0.28], [-lean * 0.3, 0.8, 0, 0.27], [-lean * 0.4, 1.25, 0, 0.2]], 7, DORIC);
      else figure.stack([[0, 0.34, 0.24], [0.5, 0.26, 0.2, lean * 0.3], [0.95, 0.2, 0.17, lean * 0.6], [1.35, 0.25, 0.17, lean * 0.7], [1.5, 0.09, 0.09, lean * 0.7]], 8, DORIC);
      figure.ball(seat ? -lean * 0.45 : lean * 0.75, seat ? 1.58 : 1.66, 0.03, 0.12, 0.15, 0.13, DORIC, 7);
      if (!seat) for (const q of [-1, 1]) figure.limb([[q * 0.24, 1.36, 0, 0.08], [q * 0.46, 1.1 + 0.2 * Math.sin(i + q), 0.16, 0.07], [q * 0.4, 0.86 + 0.5 * Math.max(0, Math.sin(i * 1.9 + q)), 0.26, 0.05]], 5, DORIC);
    }
    // Palmette on the peak, griffin blocks on the corners.
    fine.box(0, rise + 0.45, z + 0.35, 0.9, 0.3, 0.8, DORIC);
    for (let k = -3; k <= 3; k++) fine.limb([[k * 0.06, rise + 0.7, z + 0.35, 0.09], [k * 0.22, rise + 1.25 - Math.abs(k) * 0.1, z + 0.35, 0.13], [k * 0.33, rise + 1.75 - Math.abs(k) * 0.2, z + 0.35, 0.05]], 6, DORIC);
    for (const side of [-1, 1]) {
      fine.box(side * (half - 0.45), 0.5, z + 0.35, 0.9, 0.35, 0.9, DORIC);
      fine.limb([[side * (half - 0.2), 0.8, z + 0.1, 0.2], [side * (half - 0.35), 1.15, z + 0.4, 0.24], [side * (half - 0.45), 1.55, z + 0.62, 0.13]], 7, DORIC);
    }
  }
  // Roof: two planes to the raking cornice with raised tile joints from ridge to eave.
  const rz = oz + 0.98, tile = weathered(B.roofTile, shade(B.roofTile, 0.78), 1.1);
  for (const side of [-1, 1]) {
    s.prism([[side * (half + 0.1), eave + 0.06, -rz], [side * (half + 0.1), eave + 0.06, rz], [0, eave + rise + 0.1, rz], [0, eave + rise + 0.1, -rz]],
      [[side * (half + 0.1), eave + 0.26, -rz], [side * (half + 0.1), eave + 0.26, rz], [0, eave + rise + 0.3, rz], [0, eave + rise + 0.3, -rz]], tile);
    const n = Math.round((2 * rz) / 0.92);
    for (let i = 1; i < n; i++) {
      const z = -rz + (i * 2 * rz) / n;
      f.prism([[side * half, eave + 0.24, z - 0.07], [side * half, eave + 0.24, z + 0.07], [0, eave + rise + 0.28, z + 0.07], [0, eave + rise + 0.28, z - 0.07]],
        [[side * half, eave + 0.36, z - 0.04], [side * half, eave + 0.36, z + 0.04], [0, eave + rise + 0.4, z + 0.04], [0, eave + rise + 0.4, z - 0.04]], shade(B.roofTile, 0.9), "top");
      if (i % 2) f.part([side * (half + 0.12), eave + 0.2, z]).taper(0, 0, 0, [0.12, 0.4], [0.1, 0.16], 0.42, DORIC); // antefix
    }
  }
  s.box(0, eave + rise + 0.22, 0, 0.5 + 0.2 * Math.cos(slope), 0.24, 2 * rz, tile);
}

/** Raised stage under one white slab that climbs to a pointed prow over the lawn, brick wings either side. Plan from the OSM outline. */
function bandshell({ s, f }: Ctx): void {
  const floor = 1.05, white = B.white, brick = B.brick, { back, shoulder, prow, low, high } = B.bandshell;
  const outline = (grow = 0): [number, number][] => [[-back[0] - grow, back[1] - grow], [-shoulder[0] - grow, shoulder[1]], [0, prow + grow], [shoulder[0] + grow, shoulder[1]], [back[0] + grow, back[1] - grow]];
  const roofAt = (z: number): number => low + ((high - low) * (z - back[1])) / (prow - back[1]);
  const deck = (y: number, grow = 0): V[] => outline(grow).map(([x, z]): V => [x, y, z]), roof = (lift: number, grow: number): V[] => outline(grow).map(([x, z]): V => [x, roofAt(z) + lift, z]);
  s.prism(deck(-0.8), deck(floor), C.concrete);
  f.prism(deck(floor, 0.04), deck(floor + 0.05, 0.04), C.limestone, "none");
  s.prism(roof(0, 0.7), roof(0.46, 0.7), white);
  f.prism(roof(0.46, 0.72), roof(0.52, 0.72), B.membrane);
  for (const e of [-1, 1]) {
    const a: V = [e * back[0], -0.8, back[1]], b: V = [e * shoulder[0], -0.8, shoulder[1]], up = (v: V, dx = 0): V => [v[0] + dx, roofAt(v[2]) + 0.02, v[2]];
    s.prism([a, b, [b[0] + e * 0.34, -0.8, b[2]], [a[0] + e * 0.34, -0.8, a[2]]], [up(a), up(b), up(b, e * 0.34), up(a, e * 0.34)], brick);
    const inner = -e * 0.05;
    f.prism([[a[0] + inner, floor, a[2]], [b[0] + inner, floor, b[2]], [b[0] + 2 * inner, floor, b[2]], [a[0] + 2 * inner, floor, a[2]]], [up(a, inner), up(b, inner), up(b, 2 * inner), up(a, 2 * inner)], white);
    // Free-standing brick wing past the shoulder, then steps up each front edge.
    s.prism([[b[0], -0.8, b[2]], [b[0] + e * 3.4, -0.8, b[2] - 0.4], [b[0] + e * 3.4, -0.8, b[2] - 0.75], [b[0], -0.8, b[2] - 0.38]], [[b[0], 3, b[2]], [b[0] + e * 3.4, 1.8, b[2] - 0.4], [b[0] + e * 3.4, 1.8, b[2] - 0.75], [b[0], 3, b[2] - 0.38]], brick);
    const flight = s.part([(e * shoulder[0]) / 1.55, 0, shoulder[1] + (prow - shoulder[1]) * 0.355], e * Math.atan2(prow - shoulder[1], shoulder[0]));
    for (let i = 0; i < 6; i++) flight.box(0, -0.8, 0.12 + (5 - i) * 0.3, 1.8, 0.8 + (floor * (i + 1)) / 6 - 0.02, 0.36, C.concrete);
  }
  s.box(0, floor, back[1] + 0.14, 2 * back[0], low - floor, 0.28, white);
  // Dressing rooms behind.
  s.box(0, -0.8, back[1] - 2.6, 2 * back[0] - 0.8, 3.9, 5.1, brick);
  s.box(0, 3.1, back[1] - 2.6, 2 * back[0] - 0.4, 0.26, 5.5, B.membrane);
}

/** Open hall: a low hipped metal roof lined in cedar on paired steel posts, over a sandstone-edged floor. */
function eventPavilion({ s, f, ground }: Ctx): void {
  const [hz, hx] = B.pavilion.half, floor = B.pavilion.floor, eave = floor + 3.7, ridge = floor + 5.75, over = 2.3, cedar: Tone = (p) => shade(B.cedar, 0.9 + 0.14 * Math.sin(p[0] * 9 + p[2] * 3));
  s.box(0, -1, 0, 2 * hx, floor + 1, 2 * hz, C.slab);
  // Coursed sandstone round the edge, broken by the entries at both ends and by the arrival side.
  const course = (x0: number, z0: number, x1: number, z1: number, h: number): void => {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.5)), rows = 3;
    for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
      const at = (t: number): [number, number] => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t], shift = r % 2 ? 0.5 / n : 0;
      const [ax, az] = at(Math.min(1, i / n + shift)), [bx, bz] = at(Math.min(1, (i + 1) / n + shift)), low = Math.min(ground(ax, az), ground(bx, bz)) - 0.4, tall = floor + h - low, y = low + (tall * r) / rows;
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 0.05) continue;
      s.part([(ax + bx) / 2, y, (az + bz) / 2], Math.atan2(-(bz - az), bx - ax)).box(0, 0, 0, len - 0.02, tall / rows - 0.02, 0.55 + 0.05 * ((i * 3 + r) % 2), mixRgb(B.sandstone, B.sandstoneRose, ((i * 7 + r * 5) % 6) / 6));
    }
  };
  course(hx, -hz, hx, -4, 0.44); course(hx, -4, hx, 3.5, 0.02); course(hx, 3.5, hx, hz, 0.44);
  for (const e of [-1, 1]) { course(-hx, e * hz, -2.6, e * hz, 0.44); course(2.6, e * hz, hx, e * hz, 0.44); }
  for (const e of [-1, 1]) { // steps at both ends
    const drop = floor - Math.min(ground(-2.5, e * (hz + 1.4)), ground(2.5, e * (hz + 1.4))), n = Math.max(1, Math.ceil(drop / 0.16));
    for (let i = 0; i < n; i++) s.box(0, floor - drop - 0.4, e * (hz + 0.18 + i * 0.34), 5.2, 0.4 + drop - ((i + 1) * drop) / (n + 1), 0.36, C.limestone);
  }
  // Paired posts, two flats with a gap, all the way round.
  const post = (x: number, z: number, along: boolean): void => {
    const d = 0.09;
    for (const e of [-1, 1]) s.box(x + (along ? 0 : e * d), floor, z + (along ? e * d : 0), along ? 0.2 : 0.07, eave - floor + 0.12, along ? 0.07 : 0.2, B.steel);
    f.box(x, floor, z, 0.4, 0.03, 0.4, B.steel);
  };
  const nz = 14, nx = 7, px = hx - 0.95, pz = hz - 0.95;
  for (let i = 0; i <= nz; i++) for (const e of [-1, 1]) post(e * px, -pz + (2 * pz * i) / nz, true);
  for (let i = 1; i < nx; i++) for (const e of [-1, 1]) post(-px + (2 * px * i) / nx, e * pz, false);
  // Stone service walls on the arrival side.
  for (const [z0, z1] of [[-15.5, -6.5], [-2.2, 4.6], [8, 15.5]] as const) {
    for (let r = 0; r < 5; r++) for (let i = 0, n = Math.round((z1 - z0) / 1.4); i < n; i++) {
      const w = (z1 - z0) / n, z = z0 + (i + 0.5 + (r % 2 ? 0.18 : -0.18)) * w;
      s.box(-hx + 2.6, floor + r * 0.52, Math.min(z1 - w / 2, Math.max(z0 + w / 2, z)), 0.5, 0.51, w - 0.02, mixRgb(B.sandstone, B.sandstoneRose, ((i * 5 + r * 3) % 7) / 7));
    }
    s.box(-hx + 2.6, floor + 2.6, (z0 + z1) / 2, 0.66, 0.12, z1 - z0 + 0.1, C.limestone);
  }
  const ex = hx + over, ez = hz + over, rz = hz - hx + 1.5;
  const skin = (y0: number, y1: number, grow: number): { e: V[]; r: [V, V] } => ({ e: [[-ex - grow, y0, -ez - grow], [ex + grow, y0, -ez - grow], [ex + grow, y0, ez + grow], [-ex - grow, y0, ez + grow]], r: [[0, y1, -rz], [0, y1, rz]] });
  const hip = (target: Sculpt, y0: number, y1: number, grow: number, tone: Tone, from: number): void => {
    const { e, r: [a, b] } = skin(y0, y1, grow), inside: V = [0, from, 0];
    target.face([e[0]!, e[1]!, a], inside, tone); target.face([e[2]!, e[3]!, b], inside, tone);
    target.face([e[1]!, e[2]!, b, a], inside, tone); target.face([e[3]!, e[0]!, a, b], inside, tone);
  };
  hip(s, eave + 0.3, ridge + 0.3, 0, B.metalRoof, 0);
  hip(s, eave, ridge, 0, cedar, ridge + 40);
  for (const e of [-1, 1]) { s.box(e * ex, eave - 0.02, 0, 0.12, 0.34, 2 * ez, B.metalRoof); s.box(0, eave - 0.02, e * ez, 2 * ex, 0.34, 0.12, B.metalRoof); }
  for (let i = 1; i < 72; i++) for (const e of [-1, 1]) { // standing seams on the long slopes
    const z = -ez + (i * 2 * ez) / 72, reach = Math.min(1, (ez - Math.abs(z)) / (ez - rz)), y = eave + 0.3 + (ridge - eave) * reach;
    f.prism([[e * ex, eave + 0.3, z - 0.02], [e * ex, eave + 0.3, z + 0.02], [e * ex * (1 - reach), y, z + 0.02], [e * ex * (1 - reach), y, z - 0.02]], [[e * ex, eave + 0.37, z - 0.02], [e * ex, eave + 0.37, z + 0.02], [e * ex * (1 - reach), y + 0.07, z + 0.02], [e * ex * (1 - reach), y + 0.07, z - 0.02]], shade(B.metalRoof, 1.25), "top");
  }
  for (const z of [-11, -3.7, 3.7, 11]) { // big slow ceiling fans
    const hub = Math.min(ridge - 0.9, eave + 1);
    f.lathe(0, hub, z, [[0.05, 0], [0.05, ridge - hub]], 6, B.steel); f.lathe(0, hub - 0.1, z, [[0, 0], [0.2, 0.02], [0.2, 0.2], [0, 0.22]], 10, B.steel);
    for (let k = 0; k < 6; k++) f.part([0, hub, z], k * 1.047).box(0, 0, 1.15, 0.2, 0.03, 2, B.steel);
  }
}

/** 1960s oval shelter: battered stone piers, a thin oval deck and a long clerestory. */
function picnicPavilion({ s, f, ground }: Ctx): void {
  const a = 12.2, b = 10.2, floor = 0.24, eave = 3.05, n = 36, P: Tone = weathered(C.fieldstone, shade(C.fieldstone, 0.75), 6);
  const oval = (ka: number, kb = ka): [number, number][] => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [Math.sin(t) * b * kb, Math.cos(t) * a * ka]; });
  s.plinth(oval(1), -0.8, 0.8 + floor, C.slab);
  s.plinth(oval(1.06), eave, 0.34, B.fascia, B.membrane);
  f.plinth(oval(1.075), eave + 0.26, 0.1, B.white);
  s.face(oval(1.05).map(([x, z]): V => [x, eave - 0.005, z]), [0, 9, 0], B.white);
  for (let i = 0; i < 14; i++) {
    const t = ((i + 0.5) / 14) * Math.PI * 2;
    s.taper(Math.sin(t) * b * 0.87, floor - 0.3, Math.cos(t) * a * 0.87, [1.25, 1], [0.8, 0.66], eave - floor + 0.3, P, t);
  }
  for (const z of [-5, 0, 5]) for (const e of [-1, 1]) s.box(e * 2.5, floor, z, 0.3, eave - floor, 0.3, C.iron);
  s.box(0, eave + 0.34, 0, 5.4, 0.62, 13.6, B.white);
  for (let i = 0; i < 9; i++) for (const e of [-1, 1]) f.box(e * 2.71, eave + 0.44, -5.8 + i * 1.45, 0.04, 0.4, 1.2, B.louver);
  s.prism([[-3.2, eave + 0.96, -7.3], [3.2, eave + 0.96, -7.3], [3.2, eave + 0.96, 7.3], [-3.2, eave + 0.96, 7.3]], [[-0.1, eave + 1.7, -5.2], [0.1, eave + 1.7, -5.2], [0.1, eave + 1.7, 5.2], [-0.1, eave + 1.7, 5.2]], B.membrane);
  for (const [x, z] of [[-5, -4.6], [-5.4, 0], [-5, 4.6], [5, -4.6], [5.4, 0], [5, 4.6], [0, -7.4], [0, 7.4]] as const) { // picnic tables
    const t = s.part([x, floor, z]);
    t.box(0, 0.7, 0, 0.76, 0.06, 1.9, B.picnic);
    for (const e of [-1, 1]) { t.box(e * 0.72, 0.42, 0, 0.27, 0.05, 1.9, B.picnic); f.part([x, floor, z]).box(0, 0.1, e * 0.65, 1.6, 0.06, 0.08, C.iron); f.part([x, floor, z]).box(0, 0, e * 0.65, 0.08, 0.7, 0.08, C.iron); }
  }
  // Barbecue on the lawn side, as in the 2024 photo.
  const gy = ground(b + 7, 2);
  s.box(b + 7, gy - 0.3, 2, 0.12, 1.2, 0.12, C.iron); s.box(b + 7, gy + 0.85, 2, 0.7, 0.26, 0.5, C.iron);
}

/** 1963 croquet clubhouse, now the cafe: brick box with a glazed prow under a white butterfly-light gable. */
function croquetCafe({ s, f }: Ctx): void {
  const x1 = 5.25, back = -7, shoulder = 2.95, prow = 8.1, base = 0.95, head = 2.75, brick = B.brick, glass = B.glass, white = B.white;
  s.box(0, -0.6, (back + shoulder) / 2, 2 * x1, 0.68, shoulder - back, C.slab);
  s.prism([[-x1, -0.6, shoulder], [x1, -0.6, shoulder], [0, -0.6, prow]], [[-x1, 0.08, shoulder], [x1, 0.08, shoulder], [0, 0.08, prow]], C.slab);
  s.box(0, 0.08, back + 0.12, 2 * x1, 2.9, 0.24, brick);
  for (const e of [-1, 1]) {
    s.box(e * (x1 - 0.12), 0.08, (back + shoulder) / 2, 0.24, 2.7, shoulder - back, brick);
    // Prow: brick apron, five bays of glass, white frames, a striped band at counter height.
    const a: V = [e * x1, 0, shoulder], b: V = [0, 0, prow], len = Math.hypot(x1, prow - shoulder), yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
    const wall = s.part([a[0] / 2, 0.08, (shoulder + prow) / 2], yaw), trim = f.part([a[0] / 2, 0.08, (shoulder + prow) / 2], yaw), out = e > 0 ? -1 : 1;
    wall.box(0, 0, 0, len, base - 0.08, 0.26, brick);
    wall.box(0, base - 0.08, 0, len - 0.1, head - base, 0.05, glass);
    trim.box(0, base - 0.1, 0, len, 0.08, 0.32, white);
    B.stripes.forEach((tone, i) => trim.box(0, base + 0.42 + i * 0.07, out * 0.035, len - 0.2, 0.06, 0.012, tone));
    for (let i = 0; i <= 5; i++) trim.box(-len / 2 + (i * len) / 5, base - 0.08, 0, 0.09, head - base + 0.05, 0.12, white);
    for (const y of [base + 0.35, base + 1.05]) trim.box(0, y, 0, len, 0.05, 0.09, white);
    const wz = e > 0 ? -5.2 : -3.4, wide = e > 0 ? 1.6 : 2.4; // side windows, clear of the doors in shared/fitCentennialBuildings.ts
    f.box(e * (x1 + 0.02), 1.15, wz, 0.05, 1.1, wide, glass); f.box(e * (x1 + 0.03), 1.1, wz, 0.06, 0.06, wide + 0.1, white);
    s.box(e * 6.35, -0.3, 3.2, 0.12, 3.12, 0.12, white); // porch posts at the wide eaves
    s.box(e * 6.35, -0.3, -5.6, 0.12, 3.12, 0.12, white);
  }
  // Gable: ridge over the prow, eaves wider than the walls, a deep white fascia.
  const eaveX = 6.75, eaveY = 2.78, ridgeY = 4.75, bz = back - 0.9, side = shoulder + 0.9, tip = prow + 1.5;
  for (const e of [-1, 1]) {
    const low: V[] = [[e * eaveX, eaveY, bz], [0, ridgeY, bz], [0, ridgeY, tip], [e * eaveX, eaveY, side]];
    s.prism(low, low.map(([x, y, z]): V => [x, y + 0.24, z]), (_p, n) => (n[1] > 0.5 ? B.membrane : white));
    s.prism([[e * x1, 2.78, back + 0.06], [0, 2.78, back + 0.06], [0, 4.7, back + 0.06], [e * x1, 3.18, back + 0.06]], [[e * x1, 2.78, back + 0.2], [0, 2.78, back + 0.2], [0, 4.7, back + 0.2], [e * x1, 3.18, back + 0.2]], white);
    s.prism([[e * x1, head, shoulder], [0, head, prow], [0, head, prow - 0.2], [e * x1, head, shoulder - 0.2]], [[e * x1, 3.18, shoulder], [0, 4.7, prow], [0, 4.7, prow - 0.2], [e * x1, 3.18, shoulder - 0.2]], white);
  }
  f.box(0, 3.25, prow + 0.06, 0.26, 0.85, 0.12, white); // emblem on the point of the gable
}

/** Six-post gazebo by the east shore. */
function gazebo({ s, f }: Ctx): void {
  const ring = (r: number, y: number): V[] => Array.from({ length: 6 }, (_, i): V => { const a = (i / 6) * Math.PI * 2; return [Math.sin(a) * r, y, Math.cos(a) * r]; });
  s.prism(ring(2.7, -0.5), ring(2.7, 0.16), C.slab);
  for (const [x, , z] of ring(2.25, 0)) s.box(x, 0.16, z, 0.16, 2.3, 0.16, B.steel);
  s.prism(ring(3.1, 2.46), ring(3.1, 2.62), B.steel); s.prism(ring(3.1, 2.62), ring(0.35, 3.75), B.shingle); s.prism(ring(0.4, 3.72), ring(0.05, 4.15), B.steel);
  const seat = ring(1.75, 0.46);
  for (let i = 0; i < 5; i++) { const [x0, , z0] = seat[i]!, [x1, , z1] = seat[i + 1]!; s.part([(x0 + x1) / 2, 0.16, (z0 + z1) / 2], Math.atan2(-(z1 - z0), x1 - x0)).box(0, 0.38, 0, 1.6, 0.06, 0.4, B.picnic); f.part([(x0 + x1) / 2, 0.16, (z0 + z1) / 2]).box(0, 0, 0, 0.1, 0.38, 0.1, C.iron); }
}

const DRAW: Record<CentennialPart["kind"], (c: Ctx) => void> = { parthenon, bandshell, eventPavilion, picnicPavilion, croquetCafe, gazebo };

export function addCentennialBuilding(roofs: MeshData, grid: number, { kind, u, w }: CentennialPart, baseY: number, groundAt: HeightAt): void {
  const [x, z] = gridPoint(grid, u, w), yaw = (grid * Math.PI) / 180, at: V = [x, baseY, z], s = new Sculpt(roofs, at, yaw);
  DRAW[kind]({ s, f: new Sculpt(detailOf(roofs), at, yaw), ground: (lx, lz) => { const p = s.point([lx, 0, lz]); return groundAt(p[0], p[2]) - baseY; } });
}
export type { Rgb };
