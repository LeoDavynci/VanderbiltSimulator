import { gridPoint } from "../../shared/grid";
import { gridSeat } from "../props/furnitureSeats";
import { addBox, addCylinder, addDome } from "./buildingParts";
import { addBeam, addPolygon, type GridPoint3, type InteriorLayer } from "./interiorParts";

const ink = 0x191b23,
  jet = 0x0e111a,
  slate = 0x3b424f,
  steel = 0xaab0af,
  ivory = 0xf2eee4,
  walnut = 0x6a372c,
  cherry = 0x844634,
  teal = 0x83c9cb,
  mint = 0xbce8d3,
  rose = 0xf6cab9,
  cream = 0xe9e1d3,
  navy = 0x233455,
  plum = 0x633c72,
  ochre = 0xd39545,
  red = 0xba4349;
const rgba = (color: number) => [(color >> 16) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255, 1];
type Point = readonly [number, number, number];

/**
 * Local coordinates from the left jamb wall corner, looking into the room:
 * x across, z toward the far window, h above the finished floor.
 * Only the large furniture participates in collisions. Small objects share
 * the floor's detail batch, down to the blind cords and the shoelaces.
 */
export function furnishBedroom(
  layer: InteriorLayer,
  grid: number,
  u: number,
  w: number,
  y: number,
  width: number,
  depth: number,
  special: boolean,
  double: boolean,
): void {
  const { solid, detail, glow } = layer;
  const seats = (layer.seats ??= []);
  const left = w - width / 2;
  const local = ([x, z, h]: Point): GridPoint3 => [u + z, left + x, y + h];
  function box(x: number, z: number, h: number, sx: number, sz: number, sy: number, color: number, mesh = detail, turn = 0) {
    const [a, b] = gridPoint(grid, u + z, left + x);
    addBox(mesh, a, y + h, b, sx, sy, sz, (grid * Math.PI) / 180 + turn, rgba(color));
  }
  function rod(a: Point, b: Point, thickness: number, color: number, breadth = thickness) {
    addBeam(detail, grid, local(a), local(b), thickness, breadth, rgba(color));
  }
  function disk(x: number, z: number, h: number, r: number, height: number, color: number, n = 12) {
    const [a, b] = gridPoint(grid, u + z, left + x);
    addCylinder(detail, a, y + h, b, r, height, n, rgba(color));
  }
  function cap(x: number, z: number, h: number, r: number, height: number, color: number) {
    const [a, b] = gridPoint(grid, u + z, left + x);
    addDome(detail, a, y + h, b, r, height, rgba(color), 12, 4);
  }
  function face(color: number, ...corners: Point[]) {
    addPolygon(detail, grid, corners.map(local), rgba(color));
  }

  function windowBay(side: boolean) {
    const mid = side ? 0.64 : special ? 0.94 : width / 2;
    function panel(t: number, inset: number, h: number, span: number, d: number, height: number, color: number) {
      if (side) box(width - inset, mid + 0.86 * t, h, d, span * 0.86, height, color);
      else box(mid + t, depth - inset, h, span, d, height, color);
    }
    panel(0, 0.101, 0.8, 1.09, 0.02, side ? 1.63 : 1.68, 0x6f7e91);
    panel(0, 0.18, 0.755, 1.25, 0.2, 0.065, ivory);
    for (const sign of [-1, 1]) panel(sign * 0.57, 0.155, 0.82, 0.065, 0.12, side ? 1.61 : 1.68, ivory);
    panel(0, 0.16, side ? 2.35 : 2.42, 1.16, 0.13, 0.08, ivory);
    if (special) {
      for (let i = 0; i < (side ? 45 : 47); i++) {
        panel(0, 0.135, 0.833 + i * 0.034, 1.075, 0.036, 0.031, i % 2 ? 0xddd7cc : 0xe1ddcf);
      }
      for (const t of [-0.42, 0, 0.42]) panel(t, 0.155, 0.835, 0.005, 0.006, side ? 1.512 : 1.59, 0xc5bca8);
    } else {
      panel(0, 0.123, 0.82, 0.036, 0.025, 1.6, ivory);
      panel(0, 0.123, 1.51, 1.07, 0.025, 0.04, ivory);
      panel(0, 0.15, 1.85, 1.06, 0.04, 0.56, cream);
    }
  }
  function chair(x: number, z: number) {
    box(x, z, 0.405, 0.46, 0.43, 0.055, 0x918e82);
    box(x, z - 0.216, 0.57, 0.43, 0.044, 0.28, 0xaba99e);
    for (const a of [-0.2, 0.2])
      for (const b of [-0.185, 0.185]) {
        box(x + a, z + b, 0, 0.032, 0.031, b < 0 ? 0.77 : 0.41, ink);
      }
    seats.push({ ...gridSeat(grid, u + z, left + x, y, 1, 0, 0.46), playerOnly: true });
  }

  windowBay(false);
  if (!special) {
    const count = double ? 2 : 1;
    // Narrow doubles share a built-in wardrobe. Keep the turn from the
    // off-centre doorway to the middle of the room clear of the second bed.
    const sharedCloset = double && width < 3.58;
    const deskWidth = double ? 1.07 : 1.32;
    const quilt = [navy, 0x6c888e, 0x825d59, 0x617563][Math.abs(Math.round(u + w * 3 + y)) % 4]!;
    box(width / 2, depth / 2, 0.005, 1.05, 1.81, 0.009, 0xa9a399);
    for (const end of [-0.8, 0.8]) box(width / 2, depth / 2 + end, 0.014, 1.05, 0.06, 0.002, quilt);
    for (let i = 0; i < count; i++) {
      const x = i ? width - 0.59 : 0.59;
      const z = depth - 2.27;
      const desk = width / 2 + (double ? (i - 0.5) * 1.1 : 0.2);
      box(x, z, 0.4, 0.96, 2.08, 0.1, ink, solid);
      for (const a of [-0.46, 0.46]) for (const b of [-1, 1]) box(x + a, z + b, 0, 0.055, 0.055, 1, ink);
      box(x, z, 0.5, 0.94, 1.94, 0.17, ivory);
      box(x, z - 0.23, 0.63, 0.97, 1.54, 0.09, i ? ochre : quilt);
      box(x, z + 0.46, 0.72, 0.97, 0.14, 0.025, i ? rose : teal);
      box(x, z + 0.75, 0.67, 0.66, 0.36, 0.12, cream);
      box(x, z, 0, 0.74, 1.16, 0.39, walnut, solid);
      if (!i || !sharedCloset) {
        const closet = sharedCloset ? 0.59 : 0.46 + i * 0.68;
        box(closet, 0.405, 0, sharedCloset ? 0.93 : 0.665, 0.575, 2.07, cherry, solid);
        if (!double || sharedCloset) {
          const edge = closet + (sharedCloset ? 0.465 : 0.333);
          for (const sign of [-1, 1]) box(edge + 0.019, 0.405 + sign * 0.055, 0.94, 0.044, 0.025, 0.19, steel);
          box(edge, 0.405, 0.01, 0.011, 0.011, 2.05, walnut);
        } else {
          for (const sign of [-1, 1]) box(closet + sign * 0.055, 0.711, 0.94, 0.025, 0.044, 0.19, steel);
          box(closet, 0.694, 0.01, 0.011, 0.011, 2.05, walnut);
        }
      }
      box(desk, depth - 0.6, 0.73, deskWidth, 0.61, 0.05, walnut, solid);
      box(desk + deskWidth / 2 - 0.175, depth - 0.6, 0, 0.35, 0.57, 0.73, cherry, solid);
      box(desk - deskWidth / 2 + 0.03, depth - 0.6, 0, 0.05, 0.53, 0.73, walnut);
      box(desk + 0.3, depth - 0.5, 0.78, 0.24, 0.18, 0.07, i ? navy : red);
      chair(desk - 0.13, depth - 0.974);
      box(desk - 0.13, depth - 0.563, 0.78, 0.339, 0.23, 0.017, steel);
      box(desk - 0.13, depth - 0.454, 0.797, 0.339, 0.014, 0.217, ink);
    }
    return;
  }

  // B208, 135.42 ft² on the level 2 sheet. The open wardrobe extends
  // 70 cm behind the door wall, inside the shallow mechanical soffit.
  windowBay(true);
  box(width / 2, 0.628, 2.44, width, 1.256, 0.41, cream);
  box(1.1, 1.267, 2.56, 1.2, 0.024, 0.19, ivory);
  for (let i = 0; i < 6; i++) box(1.1, 1.282, 2.58 + 0.025 * i, 1.15, 0.01, 0.012, steel);
  box(0.207, -0.241, 0, 0.29, 0.674, 2.85, cream, solid);
  box(1.517, -0.241, 0, 0.32, 0.674, 2.85, cream, solid);
  box(0.86, -0.241, 2.1, 1.1, 0.674, 0.75, cream);
  box(0.86, -0.1, 2.064, 0.76, 0.09, 0.036, ivory, glow);
  box(0.86, -0.35, 0.59, 1.03, 0.47, 0.04, ivory);
  box(0.86, -0.35, 1.89, 1.03, 0.48, 0.04, ivory);
  rod([0.33, -0.245, 1.81], [1.39, -0.245, 1.81], 0.03, steel);
  const jackets = [navy, ink, 0x5b574f, 0x884e51, ivory, slate, ink, jet, red, 0xd1c5ad, 0x565552, 0x918877];
  for (const [i, c] of jackets.entries()) {
    const x = 0.415 + i * 0.079,
      bottom = 0.79 + 0.11 * Math.sin(i * 5);
    rod([x, -0.25, 1.82], [x, -0.25, 1.65], 0.012, steel);
    box(x, -0.244, bottom, 0.069, 0.38, 1.67 - bottom, c, detail, 0.08 * Math.sin(i));
    rod([x, -0.25, 1.67], [x, -0.04, 1.52], 0.075, c, 0.092);
    box(x, -0.041, bottom + 0.1, 0.052, 0.064, 1.45 - bottom, c);
  }
  for (let i = 0; i < 3; i++) {
    const x = 0.54 + 0.32 * i;
    box(x, -0.29, 0, 0.3, 0.43, 0.36 + 0.08 * i, [walnut, navy, 0x758499][i]!, solid);
    box(x, -0.06, 0.22, 0.1, 0.035, 0.03, ivory);
    box(x, -0.3, 1.93, 0.23, 0.33, 0.12, [red, cream, slate][i]!);
  }
  box(0.34, 0.94, 0.04, 0.44, 0.44, 0.59, 0xc4b6a2, solid);
  for (const dx of [-0.23, 0.23])
    for (const dz of [-0.22, 0.22]) {
      rod([0.34 + dx, 0.94 + dz, 0.009], [0.34 + dx, 0.94 - dz, 0.68], 0.022, ink);
    }
  box(0.34, 0.94, 0.63, 0.45, 0.45, 0.06, ink);
  box(0.132, 0.468, 1.145, 0.062, 0.19, 0.48, teal);
  box(0.185, 0.473, 0.74, 0.107, 0.251, 0.242, ink);
  for (const s of [-1, 1]) rod([0.221, 0.47 + s * 0.105, 0.975], [0.147, 0.47, 1.266], 0.014, jet);

  // The eight-ball mat and the striped woven runner.
  disk(0.93, 0.53, 0.005, 0.385, 0.01, 0x1e3139, 40);
  disk(0.93, 0.53, 0.015, 0.169, 0.003, ivory, 28);
  for (const dz of [-0.049, 0.049]) {
    disk(0.93, 0.53 + dz, 0.018, 0.064, 0.002, ink, 20);
    disk(0.93, 0.53 + dz, 0.02, 0.035, 0.002, ivory, 20);
  }
  const weave = 0x41536b;
  box(1.904, 1.929, 0.005, 1.407, 1.69, 0.011, 0xf0ede4);
  for (let i = 0; i < 29; i++) {
    const z = 1.117 + i * 0.058;
    box(1.904, z, 0.016, 1.407, 0.023, 0.002, 0x9ba4aa);
    for (const side of [-1, 1]) box(1.904 + side * 0.718, z, 0.006, 0.044, 0.034, 0.007, cream);
  }
  for (let i = 0; i < 7; i++) box(2.178 + i * 0.063, 1.929, 0.018, 0.054, 1.69, 0.002, weave);

  // Steel bed, storage below and a folded, diagonally pieced duvet.
  box(0.62, 2.455, 0.574, 1, 2.16, 0.085, ink, solid);
  box(0.62, 2.455, 0.659, 0.96, 2.065, 0.168, ivory);
  for (const z of [1.39, 3.52]) {
    for (const x of [0.142, 1.098]) box(x, z, 0, 0.058, 0.062, 1.31, ink, solid);
    for (const h of [0.881, 1.12, 1.29]) box(0.62, z, h, 0.965, 0.042, 0.038, ink);
    rod([0.14, z, 1.28], [0.24, z, 1.39], 0.05, ink);
    rod([0.24, z, 1.39], [1.0, z, 1.39], 0.05, ink);
    rod([1.0, z, 1.39], [1.1, z, 1.28], 0.05, ink);
  }
  for (const [z, c] of [
    [1.82, plum],
    [2.49, jet],
    [3.12, 0xa58058],
  ] as const) {
    box(0.7, z, 0, 0.76, 0.54, 0.424, c, solid);
    box(0.7, z, 0.424, 0.81, 0.56, 0.044, c);
    box(1.092, z, 0.29, 0.025, 0.152, 0.046, ink);
  }
  const quilt = [teal, rose, ivory, 0x66868e, teal, ivory, rose, 0x8dafb8, mint];
  function seam(row: number, col: number): Point {
    const x = 0.15 + 0.14 * Math.min(col, 7);
    const z = 1.43 + row * 0.224 + (row === 0 || row === 9 ? 0 : 0.156 * (x - 0.6) + 0.023 * Math.sin(row + col));
    const h = 0.89 + 0.035 * Math.sin(row * 2.7 + col) + 0.023 * Math.cos(row - col * 2.2);
    return [x, z, col === 8 ? 0.701 + 0.041 * Math.cos(row) : h];
  }
  for (const [r, color] of quilt.entries())
    for (let c = 0; c < 8; c++) {
      const a = seam(r, c),
        b = seam(r + 1, c),
        d = seam(r, c + 1),
        e = seam(r + 1, c + 1);
      face(color, a, b, e);
      face(color, a, e, d);
    }
  for (let row = 0; row < 8; row++) {
    const fold = (i: number, side: number): Point => [
      0.365 + 0.143 * side + 0.064 * Math.sin(i * 1.5 + side),
      1.804 + 0.188 * i,
      0.957 + 0.052 * Math.cos(i + side * 2.3),
    ];
    for (const s of [-1, 0]) {
      face(teal, fold(row, s), fold(row + 1, s), fold(row, s + 1));
      face(teal, fold(row, s + 1), fold(row + 1, s), fold(row + 1, s + 1));
    }
  }
  box(0.55, 1.65, 0.888, 0.66, 0.36, 0.12, mint, detail, -0.14);
  box(0.42, 3.52, 0.966, 0.29, 0.089, 0.45, 0x81919b);
  box(0.798, 1.39, 0.854, 0.35, 0.107, 0.563, mint);
  box(0.396, 1.39, 1.048, 0.416, 0.109, 0.37, 0x981e32);
  for (let i = 0; i < 4; i++) {
    box(0.225 + i * 0.106, 1.39, 1.05, 0.036, 0.112, 0.37, jet);
    box(0.396, 1.39, 1.061 + i * 0.1, 0.416, 0.116, 0.028, ink);
  }

  // Walnut pedestals with satin pulls. One supports the study desk, the
  // other sits perpendicular to it below the second acoustic panel.
  for (const side of [false, true]) {
    function drawer(x: number, z: number, h: number, sx: number, sz: number, sy: number, color: number) {
      if (side) box(3.052 + z, 3.261 + x, h, sz, sx, sy, color);
      else box(2.403 + x, 3.457 + z, h, sx, sz, sy, color);
    }
    box(side ? 3.052 : 2.403, side ? 3.261 : 3.457, 0, 0.54, 0.54, 0.744, 0x45251e, solid);
    drawer(0, 0, 0.744, 0.595, 0.59, 0.036, walnut);
    for (let i = 0; i < 3; i++) {
      const h = 0.043 + i * 0.232;
      drawer(0, -0.277, h, 0.519, 0.027, 0.219, cherry);
      drawer(0, -0.297, h + 0.112, 0.15, 0.021, 0.059, steel);
      drawer(0, -0.309, h + 0.125, 0.12, 0.01, 0.021, 0x666468);
    }
  }
  box(1.92, 3.44, 0.745, 1.56, 0.61, 0.036, walnut, solid);
  box(1.177, 3.447, 0, 0.044, 0.553, 0.75, walnut, solid);
  chair(1.63, 2.922);
  box(1.624, 3.348, 0.782, 0.926, 0.393, 0.006, ink);
  // Fine branching contour lines printed on the mouse pad.
  for (let i = 0; i < 5; i++) {
    const point = (j: number): Point => [1.187 + j * 0.048, 3.21 + 0.04 * i + 0.033 * Math.sin(j + i * 0.4), 0.789];
    for (let j = 0; j < 18; j++) rod(point(j), point(j + 1), 0.003, 0x6b7783);
  }
  box(1.807, 3.585, 0.79, 0.255, 0.178, 0.014, ink);
  box(1.807, 3.604, 0.8, 0.063, 0.04, 0.21, ink);
  box(1.807, 3.559, 0.919, 0.643, 0.047, 0.375, jet);
  box(1.807, 3.533, 0.933, 0.623, 0.007, 0.349, 0x212832);
  box(1.583, 3.509, 1.293, 0.471, 0.033, 0.023, ink);
  box(1.583, 3.508, 1.287, 0.454, 0.012, 0.006, ivory, glow);
  box(1.641, 3.273, 0.79, 0.365, 0.138, 0.013, slate, detail, -0.035);
  for (let i = 0; i < 4; i++) box(1.641, 3.228 + 0.03 * i, 0.803, 0.335, 0.022, 0.008, 0x657182, detail, -0.035);
  box(1.932, 3.282, 0.79, 0.076, 0.128, 0.033, ivory, detail, 0.19);
  for (let i = 0; i < 3; i++) box(2.23, 3.325, 0.782 + i * 0.005, 0.205, 0.189, 0.005, i === 1 ? rose : ivory, detail, 0.17 * i);
  box(2.081, 3.283, 0.798, 0.151, 0.229, 0.011, ink, detail, 0.145);
  rod([2.42, 3.326, 0.791], [2.35, 3.25, 0.791], 0.011, ochre);
  cap(2.048, 3.469, 0.79, 0.046, 0.046, teal);
  disk(2.496, 3.56, 0.781, 0.046, 0.117, 0xb89174);
  for (let i = -1; i < 3; i++) rod([2.496, 3.56, 0.807], [2.496 + i * 0.028, 3.56 - 0.012 * i, 0.986 - 0.013 * i], 0.008, i % 2 ? ink : red);
  box(2.615, 3.646, 0.781, 0.039, 0.153, 0.198, slate, detail, 0.24);
  // Two pocket puzzles.
  for (let i = 0; i < 2; i++) {
    const x = 1.287 + 0.106 * i;
    box(x, 3.443, 0.789, 0.083, 0.083, 0.083, ink);
    for (let a = 0; a < 3; a++)
      for (let b = 0; b < 3; b++) {
        box(x - 0.028 + a * 0.028, 3.4, 0.791 + b * 0.028, 0.024, 0.004, 0.024, i ? ochre : ivory);
        box(x - 0.028 + a * 0.028, 3.415 + b * 0.028, 0.872, 0.024, 0.024, 0.004, i ? ivory : red);
      }
  }
  for (const [x, z, r, h, c] of [
    [2.514, 3.35, 0.037, 0.11, ochre],
    [2.61, 3.27, 0.04, 0.09, teal],
    [2.926, 3.09, 0.048, 0.147, navy],
    [2.942, 3.22, 0.052, 0.18, cream],
    [3.015, 3.33, 0.034, 0.12, ochre],
    [3.14, 3.433, 0.045, 0.18, red],
  ] as const) {
    disk(x, z, 0.781, r, h, c);
    disk(x, z, 0.781 + h, r * 0.73, 0.025, steel);
    disk(x, z, 0.812, r + 0.002, h * 0.34, ivory);
  }
  box(3.182, 3.131, 0.78, 0.18, 0.18, 0.285, jet);
  for (let i = 0; i < 8; i++) box(3.088, 3.131, 0.805 + i * 0.03, 0.012, 0.14, 0.008, slate);
  box(2.96, 3.489, 0.78, 0.22, 0.069, 0.253, ink, detail, 0.2);
  cap(3.207, 3.321, 0.782, 0.099, 0.097, 0x5ec758);
  cap(3.207, 3.321, 0.871, 0.088, 0.088, 0x65d462);
  disk(2.861, 3.051, 0.781, 0.04, 0.193, walnut);
  for (let i = 0; i < 7; i++) disk(2.861, 3.051, 0.796 + 0.025 * i, 0.041, 0.008, 0xd7966a);
  box(3.116, 2.736, 0, 0.287, 0.248, 0.319, 0xbcaf9a);
  box(3.116, 2.736, 0.319, 0.249, 0.216, 0.01, slate);
  for (let i = 0; i < 3; i++)
    box(3.05 + 0.068 * i, 2.751, 0.329, 0.052, 0.112, 0.073 + 0.029 * Math.sin(i * 3.71), i ? ivory : mint, detail, i * 0.909);

  // Pink blossoms fan out from the tall black vase behind the monitor.
  disk(2.389, 3.653, 0.782, 0.063, 0.272, ink);
  disk(2.389, 3.653, 1.054, 0.039, 0.106, ink);
  function branch(a: Point, b: Point, distance: number) {
    rod(a, b, 0.012, 0x493733);
    for (const t of [0.54, 1]) {
      const x = a[0] + (b[0] - a[0]) * t,
        h = a[2] + (b[2] - a[2]) * t;
      const z = a[1] + (b[1] - a[1]) * t;
      for (let j = 0; j < 5; j++) {
        const angle = (k: number) => ((k + distance) * Math.PI * 2) / 5;
        const tip = (k: number): Point => [x + Math.cos(angle(k)) * 0.038, z - 0.018, h + Math.sin(angle(k)) * 0.038];
        face(j % 2 ? 0xf982ab : 0xffb6cb, [x, z, h], tip(j - 0.41), tip(j + 0.41));
      }
      box(x, z - 0.005, h - 0.007, 0.014, 0.015, 0.014, ochre);
    }
  }
  let stem: Point = [2.39, 3.65, 1.15];
  for (const [i, x] of [2.46, 2.32, 2.22, 2.16, 2.19, 2.27].entries()) {
    const next: Point = [x, 3.64, 1.31 + 0.195 * i];
    rod(stem, next, 0.016, 0x412f2d);
    for (const sign of [-1, 1]) {
      const tip: Point = [x + sign * (0.146 + 0.054 * Math.sin(i)), 3.61, next[2] + 0.072];
      branch(next, tip, i);
      branch(tip, [tip[0] + sign * 0.057, 3.57, tip[2] + (i % 2 ? 0.103 : -0.102)], i * 2);
    }
    stem = next;
  }
  // The narrow pier with the stack of small prints and the map to its right.
  box(2.842, 3.706, 0, 0.258, 0.224, 2.85, cream);
  for (let i = 0; i < 3; i++) {
    const h = 0.997 + 0.354 * i;
    box(2.842, 3.59, h, 0.233, 0.011, 0.306, [0x224659, 0xf5d79d, 0xe97678][i]!);
    const c = [ochre, walnut, ivory][i]!;
    for (let k = 0; k < 4; k++) {
      const p = h + 0.047 + k * 0.039;
      rod([2.751, 3.58, p], [2.923, 3.58, p + 0.083 + 0.018 * Math.sin(k * 3)], 0.007, c, 0.012);
    }
  }
  box(3.115, 3.762, 1.319, 0.38, 0.02, 0.283, 0x8eb1bc);
  for (let i = 0; i < 10; i++) {
    const x = 2.979 + i * 0.028,
      h = 1.39 + 0.051 * Math.sin(i * 1.4);
    box(x, 3.747, h, 0.029, 0.012, 0.123 + 0.049 * Math.cos(i), i % 3 ? 0x959972 : 0xb6b483);
  }

  // Ribbed acoustic tiles alternate orientation on both side walls.
  for (const side of [false, true]) {
    const x = side ? width - 0.119 : 0.119;
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        const z = (side ? 1.927 : 2.091) + 0.326 * i,
          h = (side ? 1.347 : 1.121) + 0.326 * j;
        box(x, z, h, 0.045, 0.324, 0.324, jet);
        for (let k = 0; k < 12; k++) {
          const d = 0.013 + 0.027 * k;
          if ((i + j) % 2) box(x, z, h + d, 0.071, 0.321, 0.012, ink);
          else box(x, z + d - 0.162, h, 0.071, 0.012, 0.321, ink);
        }
      }
  }

  // Camping sling chair and the freestanding coat tree by the side window.
  for (const z of [1.793, 2.311]) {
    rod([3.238, z, 0.02], [2.666, z, 0.471], 0.024, ink);
    rod([2.697, z, 0.02], [3.27, z, 1.082], 0.024, ink);
    rod([2.694, z, 0.608], [3.12, z, 0.608], 0.041, slate);
  }
  face(0x34434a, [2.64, 1.774, 0.479], [2.64, 2.333, 0.479], [2.948, 2.333, 0.385], [2.948, 1.774, 0.385]);
  face(0x314047, [2.948, 1.774, 0.385], [2.948, 2.333, 0.385], [3.27, 2.333, 1.101], [3.27, 1.774, 1.101]);
  box(3.202, 2.056, 0.977, 0.117, 0.469, 0.107, ink);
  seats.push({ ...gridSeat(grid, u + 2.054, left + 2.86, y, 0, -1, 0.42), playerOnly: true });
  disk(3.161, 1.602, 0, 0.166, 0.039, walnut);
  disk(3.161, 1.602, 0, 0.021, 1.822, 0xc6905a);
  for (let i = 0; i < 4; i++) {
    const z = 1.602 + (i % 2 ? 0.116 : -0.115),
      h = 1.081 + 0.229 * i;
    rod([3.16, 1.602, h - 0.076], [3.103, z, h], 0.021, ochre);
    cap(3.082, z, h, 0.102, 0.097, i % 2 ? jet : slate);
    disk(3.082, z, h, 0.102, 0.017, ink);
    disk(2.993, z, h, 0.081, 0.014, ink);
  }
  box(2.982, 1.584, 0.31, 0.102, 0.293, 0.408, ivory);
  for (const dz of [-0.109, 0.109]) rod([2.98, 1.584 + dz, 0.718], [3.098, 1.596, 1.028], 0.025, cream);
  for (let i = 0; i < 5; i++) box(2.926, 1.584, 0.364 + i * 0.056, 0.012, 0.069 + 0.039 * Math.sin(i), 0.021, red);

  // Racked pairs, loose shoes and slippers. The toe of a shoe points in
  // the direction of its local z axis, the heel is left open.
  function shoe(x: number, z: number, h: number, c: number, yaw: number, slipper = false) {
    function part(offset: number, base: number, w: number, d: number, height: number, color: number) {
      box(x + Math.sin(yaw) * offset, z + Math.cos(yaw) * offset, h + base, w, d, height, color, detail, yaw);
    }
    part(0, 0, 0.102, 0.265, 0.024, slipper ? c : cream);
    part(0.056, 0.024, 0.098, 0.135, 0.041, c);
    if (slipper) return;
    part(-0.059, 0.024, 0.098, 0.162, 0.092, c);
    part(-0.073, 0.115, 0.069, 0.097, 0.009, ink);
    for (let i = 0; i < 3; i++) part(0.029 + i * 0.021, 0.065, 0.073, 0.009, 0.009, steel);
  }
  for (const h of [0.068, 0.299]) box(3.152, 0.99, h, 0.365, 0.881, 0.036, ink, solid);
  for (const x of [2.994, 3.31]) for (const z of [0.561, 1.416]) box(x, z, 0, 0.023, 0.022, 0.381, ink);
  for (let i = 0; i < 6; i++) {
    shoe(3.151, 0.642 + 0.136 * i, 0.335, i < 2 ? ink : i < 4 ? 0xd6c29f : 0xbdcfcb, -Math.PI / 2);
  }
  for (const i of [-1, 1]) {
    shoe(2.709, 0.895 + i * 0.074, 0.005, cream, -1.33 + i * 0.16);
    shoe(2.53, 0.485 + i * 0.077, 0.005, ink, -1.57 + i * 0.1);
    shoe(1.627 + i * 0.124, 0.672, 0.005, red, i * 0.62, true);
    shoe(1.941 + i * 0.071, 0.889, 0.005, walnut, 0.53 + i * 0.06, true);
  }
  box(3.116, 0.298, 0, 0.338, 0.33, 0.403, 0x335687, solid);
  box(3.116, 0.298, 0.39, 0.36, 0.35, 0.034, 0x6183ad);
  box(3.116, 0.298, 0.423, 0.298, 0.301, 0.004, navy);
  box(3.062, 0.297, 0.427, 0.127, 0.163, 0.012, ivory, detail, -0.34);
  // Sill objects, light string and little photo clips.
  disk(3.238, 0.939, 0.82, 0.041, 0.063, walnut);
  disk(3.238, 0.939, 0.883, 0.006, 0.096, 0x276344);
  disk(3.238, 0.939, 0.969, 0.024, 0.036, red);
  for (let i = 0; i < 5; i++) disk(3.232, 0.207 + i * 0.035, 0.82, 0.016, 0.076, ochre);
  function string(a: Point, b: Point, sag: number) {
    function knot(i: number): Point {
      const f = i / 10;
      return [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1]), a[2] + f * (b[2] - a[2]) - 4 * f * (1 - f) * sag];
    }
    for (let i = 0; i < 10; i++) {
      const p = knot(i);
      rod(p, knot(i + 1), 0.006, ink);
      if (i % 3 === 1) {
        box(p[0], p[1], p[2] - 0.023, 0.022, 0.022, 0.024, ink);
        box(p[0], p[1], p[2] - 0.042, 0.019, 0.019, 0.02, 0xfce1ad, glow);
      }
    }
  }
  string([0.12, 1.18, 2.42], [1.63, 0.184, 2.4], 0.19);
  string([1.63, 0.184, 2.4], [3.19, 1.24, 2.397], 0.167);
  string([3.19, 1.24, 2.397], [3.18, 0.13, 2.284], 0.285);
  rod([3.18, 0.13, 2.284], [3.18, 0.053, 2.284], 0.012, ink);
  rod([1.63, 0.184, 2.4], [1.63, 0.052, 2.4], 0.012, ink);
  box(1.518, 0.111, 1.31, 0.346, 0.02, 0.434, 0x2a3643);
  for (let i = 0; i < 7; i++) {
    const x = 1.518 + 0.096 * Math.sin(i * 2.14);
    const h = 1.398 + 0.044 * i;
    face(
      i % 2 ? ochre : red,
      [x - 0.06, 0.13 + i * 0.002, h],
      [x + 0.053, 0.13 + i * 0.002, h - 0.059],
      [x + 0.029, 0.13 + i * 0.002, h + 0.062],
    );
  }
  box(1.518, 0.114, 1.012, 0.096, 0.024, 0.137, ivory);
  box(1.518, 0.133, 1.049, 0.047, 0.016, 0.071, steel);
}
