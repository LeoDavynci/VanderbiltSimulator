import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { gridSeat, tableSeat } from "../props/furnitureSeats";
import { addCylinder } from "./buildingParts";
import { addBeam, addPolygon, addPrism, uwBox, type GridPoint3, type InteriorLayer } from "./interiorParts";

type Color = readonly number[];
type Axis = -1 | 0 | 1;
const maple = [0.89, 0.62, 0.37, 1],
  edge = [0.67, 0.4, 0.19, 1],
  walnut = [0.32, 0.19, 0.13, 1];
const metal = [0.115, 0.12, 0.125, 1],
  black = [0.055, 0.06, 0.07, 1],
  nickel = [0.64, 0.65, 0.65, 1];
const shell = [0.78, 0.78, 0.73, 1],
  paper = [0.97, 0.95, 0.89, 1],
  leather = [0.28, 0.25, 0.24, 1];
const sage = [0.57, 0.58, 0.48, 1],
  slate = [0.34, 0.39, 0.43, 1],
  ochre = [0.86, 0.5, 0.24, 1];
const shades = (c: Color, k: number): Color => [c[0]! * k, c[1]! * k, c[2]! * k, 1];

/** Furniture coordinates are offsets from the hall centreline with +w toward the court.
 * Only the larger contact surfaces go in the collision mesh. */
class Lounge {
  constructor(
    readonly layer: InteriorLayer,
    readonly grid: number,
    readonly u: number,
    readonly w: number,
    readonly y: number,
  ) {}

  box(x: number, z: number, width: number, depth: number, base: number, h: number, color: Color, solid = false): void {
    uwBox(
      solid ? this.layer.solid : this.layer.detail,
      this.grid,
      this.u + x - width / 2,
      this.u + x + width / 2,
      this.w + z - depth / 2,
      this.w + z + depth / 2,
      this.y + base,
      h,
      color,
    );
  }

  round(x: number, z: number, radius: number, base: number, height: number, color: Color, solid = false): void {
    const [cx, cz] = gridPoint(this.grid, this.u + x, this.w + z);
    addCylinder(solid ? this.layer.solid : this.layer.detail, cx, this.y + base, cz, radius, height, radius > 0.2 ? 14 : 8, color);
  }

  seat(x: number, z: number, dx: number, dz: number, h: number, bench = false): void {
    (this.layer.seats ??= []).push(gridSeat(this.grid, this.u + x, this.w + z, this.y, dx, dz, h, bench ? "bench" : "chair"));
  }

  /** Rounded corners on seat pads and light maple tops. */
  pad(x: number, z: number, width: number, depth: number, base: number, thickness: number, color: Color): void {
    const l = this.u + x - width / 2,
      r = l + width,
      a = this.w + z - depth / 2,
      b = a + depth,
      k = 0.036;
    addPrism(
      this.layer.solid,
      this.grid,
      [
        [l + k, a],
        [r - k, a],
        [r, a + k],
        [r, b - k],
        [r - k, b],
        [l + k, b],
        [l, b - k],
        [l, a + k],
      ],
      this.y + base,
      this.y + base + thickness,
      color,
    );
  }

  /** Sled frame, inclined molded back with wider shoulders, upholstered seat. */
  chair(x: number, z: number, dx: Axis, dz: Axis, table?: { ahead: number; top: number }): void {
    const h = CONFIG.furniture.chairHeight;
    const seat = gridSeat(this.grid, this.u + x, this.w + z, this.y, dx, dz, h);
    (this.layer.seats ??= []).push(table ? tableSeat(seat, table.ahead, table.top) : seat);
    const pt = (f: number, s: number, y: number): GridPoint3 => [this.u + x + dx * f - dz * s, this.w + z + dz * f + dx * s, this.y + y];
    this.pad(x, z, 0.46, 0.46, h - 0.064, 0.064, [0.48, 0.49, 0.47, 1]);
    for (const s of [-0.205, 0.205]) {
      const a = pt(-0.235, s, 0.018),
        b = pt(0.235, s, 0.018);
      for (const [p, q] of [
        [a, b],
        [a, pt(-0.175, s, h - 0.05)],
        [b, pt(0.14, s, h - 0.05)],
      ] as const) {
        addBeam(this.layer.detail, this.grid, p, q, 0.024, 0.024, metal);
      }
    }
    const back = [
      pt(-0.19, -0.145, h - 0.045),
      pt(-0.19, 0.145, h - 0.045),
      pt(-0.26, 0.22, 0.8),
      pt(-0.268, 0.19, 0.84),
      pt(-0.268, -0.19, 0.84),
      pt(-0.26, -0.22, 0.8),
    ];
    addPolygon(this.layer.detail, this.grid, back, shell);
    addBeam(this.layer.detail, this.grid, back[3]!, back[4]!, 0.025, 0.025, shell);
  }

  /** One to three upholstered seats. A dark wood rail caps each arm. */
  sofa(x: number, z: number, dx: Axis, dz: Axis, count: number, color: Color): void {
    const h = CONFIG.furniture.loungeHeight,
      pitch = 0.64,
      length = count * pitch + 0.22;
    const piece = (s: number, f: number, width: number, depth: number, base: number, height: number, c: Color, solid = false): void =>
      this.box(x + s * dz + f * dx, z + s * dx + f * dz, dx ? depth : width, dx ? width : depth, base, height, c, solid);
    piece(0, 0, length - 0.12, 0.68, 0, 0.09, black);
    piece(0, 0, length, 0.82, 0.09, h - 0.23, shades(color, 0.74), true);
    piece(0, -0.376, length - 0.04, 0.08, h - 0.14, 0.45, shades(color, 0.8), true);
    for (let n = 0; n < count; n++) {
      const s = pitch * (n - (count - 1) / 2),
        a = x + s * dz,
        b = z + s * dx;
      this.seat(a + dx * 0.06, b + dz * 0.06, dx, dz, h);
      this.pad(a + dx * 0.08, b + dz * 0.08, dx ? 0.66 : 0.63, dx ? 0.63 : 0.66, h - 0.14, 0.14, color);
      addBeam(
        this.layer.detail,
        this.grid,
        [this.u + a - 0.198 * dx, this.w + b - 0.198 * dz, this.y + h],
        [this.u + a - 0.356 * dx, this.w + b - 0.356 * dz, this.y + 0.89],
        0.625,
        0.155,
        shades(color, 0.92),
      );
    }
    for (const s of [-1, 1]) {
      piece(s * (length / 2 - 0.055), 0, 0.11, 0.81, h - 0.14, 0.31, shades(color, 0.88));
      piece(s * (length / 2 - 0.055), 0, 0.115, 0.815, h + 0.17, 0.034, metal);
    }
  }

  drum(x: number, z: number): void {
    this.round(x, z, 0.26, 0, 0.065, walnut);
    this.round(x, z, 0.31, 0.065, 0.35, edge, true);
    this.round(x, z, 0.312, 0.415, 0.02, ochre);
  }

  /** Freestanding study table with two feet and a slim recessed apron. */
  table(x: number, z: number, pairs: number, alongW: boolean, accent: Color): void {
    const length = 0.79 * pairs + 0.15,
      width = alongW ? 1 : length,
      depth = alongW ? length : 1;
    this.pad(x, z, width, depth, 0.718, 0.042, maple);
    this.box(x, z, width - 0.05, depth - 0.05, 0.69, 0.028, edge);
    for (const s of [-1, 1] as const) {
      const a = x + (alongW ? 0 : s * length * 0.32),
        b = z + (alongW ? s * length * 0.32 : 0);
      this.box(a, b, 0.1, 0.1, 0.03, 0.66, metal);
      this.box(a, b, alongW ? 0.8 : 0.1, alongW ? 0.1 : 0.8, 0.006, 0.034, metal);
      for (let i = 0; i < pairs; i++) {
        const t = (i - (pairs - 1) / 2) * 0.79;
        this.chair(x + (alongW ? -s * 0.78 : t), z + (alongW ? t : -s * 0.78), alongW ? s : 0, alongW ? 0 : s, { ahead: 0.45, top: 0.76 });
      }
    }
    // Folded handout and pencil.
    this.box(x, z, 0.29, 0.2, 0.76, 0.006, paper);
    this.box(x, z - 0.062, 0.26, 0.034, 0.766, 0.003, accent);
    this.box(x + 0.084, z + 0.05, 0.15, 0.012, 0.766, 0.012, edge);
    for (const line of [-0.018, 0.002, 0.022]) this.box(x - 0.034, z + line, 0.17, 0.005, 0.766, 0.003, nickel);
  }

  bin(x: number, z: number): void {
    this.round(x, z, 0.235, 0, 0.77, black, true);
    this.round(x, z, 0.245, 0.77, 0.05, metal);
    this.round(x, z, 0.17, 0.82, 0.005, [0.02, 0.02, 0.02, 1]);
  }

  /** Fan of folded fronds, with a different angle at each planter. */
  plant(x: number, z: number): void {
    this.round(x, z, 0.25, 0, 0.51, metal, true);
    this.round(x, z, 0.255, 0.51, 0.04, black);
    for (let i = 0; i < 16; i++) {
      const a = 2.4 * i + x + z,
        c = Math.cos(a),
        s = Math.sin(a),
        r = 0.23 + 0.085 * (i % 4),
        h = 1.34 - r;
      const leaf = (f: number, t: number, y: number): GridPoint3 => [this.u + x + c * f - s * t, this.w + z + s * f + c * t, this.y + y];
      const root = leaf(0, 0, 0.53),
        centre = leaf(r * 0.6, 0, h + 0.06),
        tip = leaf(r, 0, h - 0.09);
      for (const side of [-1, 1]) {
        const edgePt = leaf(r * 0.6, side * 0.074, h);
        const color = [0.13 + 0.026 * (i % 4), 0.36 + side * 0.055 + 0.037 * (i % 4), 0.19, 1];
        addPolygon(this.layer.detail, this.grid, [root, edgePt, centre], color);
        addPolygon(this.layer.detail, this.grid, [centre, edgePt, tip], color);
      }
    }
  }
}

function carrels(b: Lounge): void {
  // The three carrels form one continuous desktop and overhead shelf.
  b.box(-5.125, -3.62, 0.05, 3.42, 0.06, 1.36, edge);
  b.box(-4.845, -3.62, 0.64, 3.42, 0.706, 0.047, maple, true);
  b.box(-4.973, -3.62, 0.34, 3.42, 1.27, 0.047, maple);
  b.box(-4.81, -3.62, 0.025, 3.42, 1.27, 0.15, edge);
  for (const z of [-5.33, -4.19, -3.05, -1.91]) {
    b.box(-4.845, z, 0.645, 0.037, 0, 1.42, maple, true);
    b.box(-4.516, z, 0.022, 0.04, 0, 1.42, nickel);
  }
  for (const z of [-4.76, -3.62, -2.48]) {
    b.chair(-4.18, z, -1, 0, z === -3.62 ? undefined : { ahead: 0.52, top: 0.753 }); // the middle desk has a notebook on it
    b.box(-5.09, z, 0.022, 0.145, 0.824, 0.086, metal);
  }
  b.box(-4.85, -3.62, 0.25, 0.36, 0.753, 0.016, paper);
  b.box(-4.85, -3.62, 0.26, 0.365, 0.769, 0.008, slate);
}

function lendingLibrary(b: Lounge): void {
  const spines = [paper, slate, [0.57, 0.16, 0.13, 1], metal, ochre, sage, [0.13, 0.27, 0.4, 1]];
  for (const [z, rows] of [
    [1.88, 2],
    [2.78, 5],
  ] as const) {
    const height = 0.08 + rows * 0.315;
    b.box(-2.108, z, 0.04, 0.85, 0, height, shades(walnut, 0.7), true);
    for (const s of [-1, 1]) b.box(-1.961, z + s * 0.414, 0.33, 0.035, 0, height, walnut, true);
    for (let n = 0; n <= rows; n++) {
      b.box(-1.961, z, 0.33, 0.8, 0.045 + n * 0.315, 0.035, walnut, true);
      if (n === rows) break;
      const count = 8 + ((n * 3 + rows) % 6);
      for (let i = 0; i < count; i++) {
        const h = 0.185 + ((n * 7 + i * 11) % 10) * 0.009;
        const base = 0.08 + n * 0.315,
          at = z - 0.35 + i * 0.058,
          depth = 0.21 + (i % 3) * 0.03;
        const cover = spines[(i + 3 * n) % spines.length]!;
        b.box(-1.955, at, depth, 0.053, base, h, cover);
        if (i % 3 === 1) b.box(-1.955 + depth / 2, at, 0.01, 0.047, base + 0.03, 0.022, paper);
      }
      if (count < 10) {
        // A leaning volume against the end of a shorter row.
        const y = b.y + 0.08 + n * 0.315,
          w = b.w + z - 0.35 + count * 0.058;
        addBeam(b.layer.detail, b.grid, [b.u - 1.955, w + 0.102, y + 0.013], [b.u - 1.955, w, y + 0.218], 0.24, 0.044, slate);
      }
    }
    if (rows === 2) for (let j = 0; j < 4; j++) b.box(-1.966, z + 0.12, 0.22, 0.32, height + j * 0.041, 0.041, spines[j]!);
  }
}

/** The back bay doubles as the reading room on the upper levels. The wall
 * shared with the kitchen is clear on the ground floor for its door. */
function study(b: Lounge, level: number, accent: Color): void {
  const ground = level === 1;
  if (!ground) carrels(b);
  b.bin(-4.85, -1.54);
  b.bin(4.75, -1.64);
  b.plant(ground ? -4.65 : -3.58, -5.36);
  const cloth = level === 2 ? slate : sage;
  for (const x of [-1.53, 0.1, 1.73]) b.drum(x, -5.36);
  for (const x of [-0.715, 0.915]) b.sofa(x, -5.34, 0, 1, 1, cloth);
  b.drum(3.97, -5.38);
  b.sofa(4.65, -3.55, -1, 0, 3, leather);
  if (level === 2) {
    for (const x of [-1.72, 1.55]) b.table(x, -3.02, 2, false, accent);
  } else {
    b.table(-0.05, -3.02, 3, false, accent);
    b.chair(-1.63, -3.02, 1, 0);
  }
}

/** Double-height court side of the common room. The axis from the
 * vestibule (w=3.2) to the stair stays open. */
function commons(b: Lounge, accent: Color): void {
  lendingLibrary(b);
  b.box(-1.858, 6.5, 0.53, 1.55, 0.055, 0.37, edge, true);
  b.box(-1.858, 6.5, 0.55, 1.57, 0.425, 0.035, maple);
  for (const z of [6.1, 6.9]) b.seat(-1.858, z, 1, 0, 0.46, true);
  b.sofa(-0.75, 1.84, 1, 0, 1, sage);
  b.sofa(-0.84, 5.17, 1, 0, 2, slate);
  b.plant(1.51, 8.06);
  b.drum(-1.16, 8.05);
  b.drum(3.59, 8.05);
  for (const x of [2.79, 4.39]) b.sofa(x, 7.94, 0, -1, 1, sage);
  b.table(2.61, 5.45, 3, true, accent);
  b.bin(4.76, 4.54);
  // Sorting station with three different openings beside the entrance.
  b.box(4.885, 5.96, 0.57, 1.57, 0, 0.815, edge, true);
  b.box(4.885, 5.96, 0.59, 1.59, 0.815, 0.04, nickel);
  for (const [n, color] of [metal, accent, slate].entries()) {
    const z = 5.46 + n * 0.5;
    b.box(4.587, z, 0.022, 0.47, 0.048, 0.72, color);
    b.round(4.885, z, 0.141, 0.855, 0.005, black);
  }
}

/** Smaller, quieter conversation groups above the atrium roof. */
function readingRoom(b: Lounge): void {
  for (const s of [-1, 1] as const) {
    b.sofa(-2.83 * s, 5.54, s, 0, 3, slate);
    b.sofa(-1.7 * s, 7.87, 0, -1, 1, sage);
    b.sofa(-1.7 * s, 3.22, 0, 1, 1, sage);
    b.drum(s * 1.32, 5.54);
    b.drum(s * 2.57, 7.89);
    b.box(s * 1.32, 5.55, 0.27, 0.21, 0.436, 0.017, leather);
    b.box(s * 1.32, 5.55, 0.26, 0.2, 0.453, 0.03, paper);
    b.box(s * 1.32, 5.55, 0.27, 0.21, 0.483, 0.01, slate);

    b.plant(s * 4.66, 2.05);
  }
}

export function furnishLounge(layer: InteriorLayer, grid: number, u: number, w: number, y: number, level: number, accent: Color): void {
  const b = new Lounge(layer, grid, u, w, y);
  study(b, level, accent);
  if (level === 1) commons(b, accent);
  if (level >= 3) readingRoom(b);
}

/** Shared galley inferred behind the lounge kitchen door. */
export function furnishKitchen(layer: InteriorLayer, grid: number, u: number, w: number, y: number, compact: boolean): void {
  const b = new Lounge(layer, grid, u, w, y);
  // Low cabinets and countertop with an inset sink, tap, range and hood.
  b.box(-7.26, -5.49, 3.51, 0.635, 0, 0.875, walnut, true);
  b.box(-7.26, -5.465, 3.55, 0.71, 0.875, 0.044, shell);
  b.box(-7.26, -5.792, 3.55, 0.035, 0.919, 0.535, [0.64, 0.76, 0.73, 1]);
  for (let i = 0; i < 6; i++) {
    const x = -8.71 + i * 0.58;
    if (i !== 1) {
      b.box(x, -5.147, 0.563, 0.05, 0.09, 0.772, edge);
      b.box(x, -5.106, 0.173, 0.033, 0.744, 0.022, nickel);
    }
    b.box(x, -5.602, 0.571, 0.4, 1.45, 0.843, maple, true);
    b.box(x, -5.38, 0.178, 0.042, 1.527, 0.021, metal);
  }
  b.box(-6.39, -5.43, 0.766, 0.49, 0.919, 0.012, nickel);
  b.box(-6.39, -5.43, 0.686, 0.415, 0.931, 0.006, slate);
  b.round(-6.39, -5.713, 0.026, 0.919, 0.35, nickel);
  b.box(-6.39, -5.594, 0.047, 0.272, 1.251, 0.036, nickel);
  b.round(-6.39, -5.47, 0.023, 1.188, 0.074, nickel);
  b.box(-8.13, -5.453, 0.608, 0.625, 0.919, 0.016, metal);
  for (const x of [-8.28, -7.98])
    for (const z of [-5.59, -5.31]) {
      b.round(x, z, 0.117, 0.935, 0.008, slate);
      b.round(x, z, 0.106, 0.943, 0.006, black);
    }
  b.box(-8.13, -5.133, 0.568, 0.073, 0.1, 0.769, nickel);
  b.box(-8.13, -5.09, 0.466, 0.016, 0.223, 0.398, black);
  b.box(-8.13, -5.049, 0.51, 0.054, 0.676, 0.042, metal);
  b.box(-8.13, -5.46, 0.728, 0.62, 1.35, 0.103, nickel);
  // Fridge, magnets, recycling bins and a two-person breakfast bar.
  b.box(-9.44, -5.375, 0.794, 0.83, 0, 1.894, metal, true);
  for (const [base, h] of [
    [0.06, 1.239],
    [1.318, 0.557],
  ] as const) {
    b.box(-9.44, -4.92, 0.794, 0.083, base, h, nickel);
    b.box(-9.13, -4.835, 0.039, 0.06, base + 0.13, 0.405, metal);
  }
  b.box(-9.601, -4.87, 0.19, 0.022, 1.376, 0.216, paper);
  b.box(-9.601, -4.854, 0.035, 0.024, 1.557, 0.035, ochre);
  if (compact) return;
  for (const x of [-6.49, -5.88]) {
    b.box(x, -1.59, 0.54, 0.54, 0, 0.772, [0.14, 0.27, 0.43, 1], true);
    b.box(x, -1.59, 0.576, 0.576, 0.772, 0.06, slate);
    b.round(x, -1.59, 0.187, 0.832, 0.012, black);
  }
  b.box(-8.37, -1.646, 2.17, 0.675, 0.7, 0.058, maple, true);
  for (const s of [-1, 1]) {
    b.box(-8.37 + s, -1.646, 0.049, 0.634, 0, 0.7, edge, true);
    b.chair(-8.37 + s * 0.512, -2.274, 0, 1);
  }
  b.bin(-9.5, -3.52);
}
