import { CONFIG } from "../core/config";
import { gridSeat, tableSeat } from "../props/furnitureSeats";
import { addBox, addCylinder } from "./buildingParts";
import { addBeam, addPolygon, type GridPoint3, type InteriorLayer } from "./interiorParts";

const R = CONFIG.rothschildInterior;
const length = 6.6,
  width = 5.25,
  height = 6.96,
  deck = R.galleryHeight;
const cherry = 0x703025,
  rail = 0x873b29,
  edge = 0xb25f40,
  mahogany = 0x451e19,
  bronze = 0x392d29;
const plaster = 0xf5e9d2,
  brass = 0xc49a5d,
  alabaster = 0xf7dcab,
  lamp = 0xfff4de;
const color = (c: number, f = 1) => [((c >> 16) * f) / 255, (((c >> 8) & 255) * f) / 255, ((c & 255) * f) / 255, 1];

// The limestone passage is outdoors. The interior starts at its side door.
// +x points to the door, +w to the dining court. Dimensions are in metres.
export function addGreatRoom({ solid, detail, glow, lights, seats }: InteriorLayer) {
  const box = (x: number, w: number, y: number, sx: number, sw: number, h: number, c: number, m = detail) =>
    addBox(m, x, y, -w, sx, h, sw, 0, color(c));
  const rod = (a: GridPoint3, b: GridPoint3, r: number, c: number, d = r) => addBeam(detail, 90, a, b, r, d, color(c));
  const cyl = (x: number, w: number, y: number, r: number, h: number, c: number, m = detail) =>
    addCylinder(m, x, y, -w, r, h, 12, color(c));
  const light = (x: number, w: number, y: number, intensity: number, range: number) =>
    lights.push({ x, z: -w, y: R.elevation + y, intensity, range });

  // Staggered maple boards with a shaded perimeter; the dark insets are floor outlets.
  box(0, 0, -0.16, 2 * length, 2 * width, 0.16, 0xb67b42, solid);
  for (let j = 0; j < 84; j++) {
    const w = -width + 0.0625 + 0.125 * j;
    for (let start = -length - ((j * 7) % 17) * 0.13; start < length; start += 2.22) {
      const a = Math.max(-length, start),
        b = Math.min(length, start + 2.22);
      const f = (1 - 0.14 * (Math.abs(w) / width) ** 4) * (1 - 0.13 * (Math.abs(a + b) / (2 * length)) ** 5);
      addBox(
        detail,
        (a + b) * 0.5,
        0.001,
        -w,
        b - a - 0.001,
        0.003,
        0.124,
        0,
        color([0xe8aa65, 0xe2a362, 0xedb271, 0xe8ad6a][(Math.floor(start * 9) + j + 100) % 4]!, f),
      );
    }
  }
  for (const x of [-2.8, 2.8]) for (const s of [-1, 1]) box(x, s * 1.92, 0.006, 0.18, 0.3, 0.006, bronze);
  box(5.79, 0, 0.006, 1.16, 1.86, 0.011, 0x242924);

  // Both end walls have a deep open arch ABOVE the wood panelling. The
  // smaller traceried opening is a door only on the passage side.
  function endWall(s: number) {
    const x = length * s;
    const band = (w: number, y: number, a: number, h: number, c: number, d = 0.05, b = 0.07, m = detail) =>
      box(x - s * d, w, y, b, a, h, c, m);
    function arch(r: number, spring: number, rise: number, base: number, depth: number, rim: number, fill?: number) {
      const point = (j: number, d: number): GridPoint3 => {
        const q = j / 16,
          a = (Math.abs(q) * Math.PI) / 2;
        return [x - s * d, Math.sign(q) * r * Math.sin(a), spring + rise * (0.7 * Math.cos(a) + 0.3 * (1 - Math.sin(a)))];
      };
      for (let i = -16; i < 16; i++) {
        const a = point(i, 0.02),
          b = point(i + 1, 0.02);
        if (fill !== undefined) {
          addPolygon(detail, 90, [a, b, [b[0], b[1], height], [a[0], a[1], height]], color(fill));
          addPolygon(detail, 90, [a, b, point(i + 1, -depth), point(i, -depth)], color(0x986044));
        } else addPolygon(detail, 90, [[x - s * 0.11, 0, spring], point(i, 0.11), point(i + 1, 0.11)], color(0xe5d3ba));
        rod(point(i, 0.13), point(i + 1, 0.13), rim, rail, rim * 1.4);
        rod(point(i, 0.14 + rim * 0.5), point(i + 1, 0.14 + rim * 0.5), rim * 0.46, edge, rim * 0.59);
      }
      for (const k of [-1, 1]) {
        band(k * r, base, rim, spring - base, rail, 0.13, rim * 1.4);
        band(k * r, base, rim * 0.46, spring - base, edge, 0.14 + rim * 0.5, rim * 0.59);
        if (fill !== undefined) {
          band(k * r, base, 0.06, spring - base, 0x986044, -depth * 0.5, depth);
          band((k * (width + r)) / 2, base, width - r, height - base, fill, -0.08, 0.2);
        }
      }
    }
    band(0, 0, width * 2, deck, cherry, -0.1, 0.2, solid);
    for (let i = -9; i <= 9; i++) band(i * 0.57, 0, 0.065, deck, rail, 0.02);
    for (const y of [0, 0.14, 0.87, 1.62, 2.27, 2.94, deck - 0.17]) {
      band(0, y, 2 * width, 0.09, rail);
      band(0, y + 0.062, 2 * width, 0.017, edge, 0.09, 0.022);
    }
    for (const k of [-1, 1]) {
      for (const w of [1.23, 2.03, 3.57, 4.71]) {
        band(k * w, 0, 0.15, deck, rail, 0.1, 0.18);
        band(k * w, 0.13, 0.065, deck - 0.21, edge, 0.18, 0.045);
      }
      for (const w of [2.49, 2.98]) band(k * w, 3.09, 0.24, 0.35, bronze, 0.063);
    }
    arch(2.03, 4.45, 1.97, deck, 1.84, 0.18, plaster);
    band(0, deck, 4.12, height - deck, s > 0 ? 0xc6ad8f : 0x907759, -1.85, 0.1);
    band(0, deck - 0.09, 4.1, 0.09, 0xa16943, -0.9, 1.9);
    band(0, height - 0.09, 4.1, 0.09, plaster, -0.9, 1.9);
    band(0, deck, 1.16, 2.08, mahogany, -1.77, 0.12);
    for (let j = -15; j <= 15; j++) band(j * 0.13, deck, 0.02, 1.03, bronze, -0.25, 0.028);
    for (const y of [deck + 0.09, deck + 0.94, deck + 1.03]) band(0, y, 4.04, 0.039, brass, -0.25, 0.04);
    band(0, deck + 2.18, 0.34, 0.16, 0x56da93, -1.72, 0.06, glow);
    if (s > 0) {
      band(0, 0, 1.58, deck + 0.23, rail, 0.095, 0.058);
      band(0, 0, 1.04, 2.25, 0x34312e, 0.154, 0.047);
      band(0, 0.19, 0.8, 1.87, 0xafa089, 0.185, 0.029);
      // Through the nine-lite glazing, the lantern and paired windows
      // in the opposite wall of the vaulted passage are just visible.
      for (const k of [-1, 1]) {
        band(k * 0.24, 0.67, 0.29, 0.91, 0x59534c, 0.209, 0.02);
        band(k * 0.24, 1.1, 0.29, 0.027, 0x9d907e, 0.227, 0.016);
        band(k * 0.24, 0.67, 0.022, 0.91, 0x9d907e, 0.227, 0.016);
      }
      band(0, 1.88, 0.15, 0.15, lamp, 0.208, 0.016, glow);
      for (let i = -2; i <= 2; i++) band(i * 0.144, 0.19, 0.015, 1.87, bronze, 0.251, 0.021);
      for (const y of [0.49, 0.93, 1.33, 1.72]) band(0, y, 0.88, 0.023, bronze, 0.251, 0.026);
      band(0, 0.89, 0.94, 0.071, bronze, 0.3, 0.098);
      arch(0.549, 2.23, 0.67, 0, 0.1, 0.096);
      for (const k of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const a = k * (0.47 - i * 0.145),
            b = a - k * 0.37;
          const y = 2.81 - 0.6 * Math.abs(b);
          rod([x - 0.223, a, 2.23], [x - 0.223, a - k * 0.071, y - 0.16], 0.02, bronze);
          rod([x - 0.223, a - k * 0.071, y - 0.16], [x - 0.223, b, y], 0.02, bronze);
        }
      band(0, 3.09, 0.37, 0.19, 0x47e9a6, 0.152, 0.066, glow);
      band(-1.03, 0.5, 0.1, 0.67, bronze, 0.14, 0.11);
      band(-1.03, 1.185, 0.11, 0.023, brass, 0.14, 0.11);
      band(1.63, 0, 0.31, 0.033, 0xd1d1ca, 0.46, 0.31);
      band(1.63, 0, 0.09, 1.26, 0xd1d1ca, 0.46, 0.09);
      band(1.63, 1.07, 0.15, 0.25, plaster, 0.48, 0.15);
    } else {
      // Gilded mirror over the console, with the opposing door reflected.
      band(0, 0.81, 1.86, 1.69, brass, 0.155, 0.09);
      band(0, 0.89, 1.72, 1.53, 0x483731, 0.21);
      band(0, 1, 0.5, 1.05, 0x8a7d66, 0.26, 0.035);
      for (const k of [-1, 0, 1]) band(k * 0.13, 1, 0.022, 1.05, mahogany, 0.295, 0.022);
      band(0, 2.15, 0.16, 0.069, 0x5dd2a0, 0.26, 0.04, glow);
      for (const k of [-1, 1]) band(k * 1.1, 0, 0.09, 0.74, mahogany, 0.55, 0.12);
      band(0, 0.69, 2.48, 0.125, rail, 0.37, 0.55, solid);
      band(0, 0.82, 2.53, 0.035, edge, 0.37, 0.58);
      band(3.96, 0, 1.07, 2.28, mahogany, 0.16, 0.05);
      band(3.96, 0.05, 0.94, 2.15, 0x825036, 0.2, 0.045);
      band(3.96, 0.96, 0.88, 0.053, bronze, 0.26, 0.092);
    }
  }
  // Deep wood piers flank each bank of three transom lights.
  for (const s of [-1, 1]) {
    endWall(s);
    const band = (x: number, y: number, a: number, h: number, c: number, d = 0.05, b = 0.07, m = detail) =>
      box(x, s * (width - d), y, a, b, h, c, m);
    band(0, 0, length * 2, deck, cherry, -0.1, 0.2, solid);
    band(0, deck, length * 2, height - deck, plaster, -0.1, 0.2, solid);
    for (const x of [-3.92, 0, 3.92]) {
      for (const k of [-1, 0, 1]) {
        const u = x + k * 0.9;
        band(u, 0.51, 0.85, 2.71, mahogany);
        band(u, 0.65, 0.719, 2.48, 0x293437, 0.092);
        for (let i = 0; i < 8; i++) {
          band(u, 0.68 + i * 0.302, 0.69, 0.27, [0x35403e, 0x3c443d, 0x4c4d45, 0x323939][(k + 2 + i) % 4]!, 0.131, 0.014);
          band(u, 0.65 + i * 0.302, 0.732, 0.022, bronze, 0.15, 0.035);
        }
        for (const t of [-1, 1]) band(u + 0.12 * t, 0.63, 0.016, 2.56, bronze, 0.15, 0.03);
        band(u, 2.39, 0.89, 0.157, cherry, 0.16, 0.16);
        for (const t of [-1, 1]) band(u + t * 0.414, 0.49, 0.09, 2.78, rail, 0.15, 0.16);
      }
      band(x, 0.52, 2.72, 0.09, rail, 0.14, 0.29);
      band(x, 0.59, 2.72, 0.027, edge, 0.21, 0.19);
      cyl(x, s * 4.75, deck - 0.38, 0.096, 0.042, lamp, glow);
      // Upper gallery doorways glimpsed beyond the railing.
      band(x, deck, 1.23, 2.36, mahogany);
      band(x, deck, 0.99, 2.23, cherry, 0.095);
      for (const k of [-1, 1]) band(x + k * 0.22, deck + 1.07, 0.36, 0.99, 0x473f39, 0.17);
    }
    for (const x of [-5.996, -1.96, 1.96, 5.996]) {
      band(x, 0, 1.1, deck - 0.28, cherry, 0.277, 0.55);
      for (const k of [-1, 0, 1]) {
        band(x + 0.52 * k, 0.09, 0.079, deck - 0.42, rail, 0.555);
        band(x + 0.52 * k, 0.13, 0.026, deck - 0.46, edge, 0.591, 0.012);
      }
      for (const y of [0, 0.13, 0.85, 1.45, 2.05, 2.7, 3.1]) {
        band(x, y, 1.15, 0.077, rail, 0.286, 0.63);
        band(x, y + 0.06, 1.14, 0.022, edge, 0.61, 0.036);
      }
      band(x, 2.05, 0.3, 0.21, bronze, 0.629, 0.093);
      for (const t of [-1, 1]) {
        cyl(x + t * 0.103, s * (width - 0.73), 2.1, 0.081, 0.23, lamp, glow);
        cyl(x + t * 0.103, s * (width - 0.73), 2.06, 0.087, 0.047, brass);
      }
    }
    // Cantilevered gallery, paneled soffits, fine pale balusters, iron supports.
    band(0, deck - 0.29, 2 * length, 0.29, mahogany, 0.9, 1.8);
    band(0, deck - 0.3, 2 * length, 0.042, 0x8c533c, 0.93, 1.56);
    for (let j = -5; j <= 5; j++) {
      band(j * 1.25, deck - 0.32, 0.048, 0.054, bronze, 0.91, 1.74);
      cyl(j * 1.25, s * 3.68, deck - 0.39, 0.08, 0.07, bronze);
    }
    for (const y of [deck - 0.24, deck - 0.09, deck + 0.07, deck + 1.05]) band(0, y, 2 * length, 0.057, bronze, 1.82, 0.11);
    band(0, deck - 0.17, 2 * length, 0.06, 0xbaad8c, 1.83, 0.049);
    for (let j = -48; j <= 48; j++) {
      const x = j * 0.137;
      band(x, deck, 0.017, 1.06, 0xc7b88c, 1.8, 0.026);
      if (j < 48)
        for (const k of [0, 1]) rod([x + 0.137 * k, s * 3.45, deck + 0.89], [x + 0.0685, s * 3.45, deck + 1.033], 0.012, 0xc7b88c);
    }
    for (const x of [-5.9, -2.05, 2.05, 5.9]) {
      cyl(x, s * 3.44, deck, 0.045, height - deck, bronze);
      for (const y of [deck, deck + 1, height - 0.37]) cyl(x, s * 3.44, y, 0.069, 0.092, brass);
    }
  }
  // Coffered ceiling with a double row of recessed lights.
  box(0, 0, height, 2 * length, 2 * width, 0.16, plaster);
  for (let j = -6; j <= 6; j++) {
    box(j * 1.1, 0, height - 0.135, j % 2 ? 0.09 : 0.17, 2 * width, 0.135, rail);
    for (const s of [-1, 1]) cyl(j * 1.1 - 0.55, s * 1.18, height - 0.037, 0.078, 0.045, lamp, glow);
  }
  for (const w of [-4.2, -3.44, -2.1, -0.7, 0.7, 2.1, 3.44, 4.2]) {
    const primary = Math.abs(w) === 2.1 || Math.abs(w) === 3.44;
    box(0, w, height - (primary ? 0.25 : 0.112), 2 * length, primary ? 0.219 : 0.08, primary ? 0.25 : 0.112, cherry);
    if (primary) box(0, w, height - 0.252, 2 * length, 0.13, 0.025, rail);
  }
  for (const x of [-4.15, 0, 4.15]) {
    const y = 4.53;
    cyl(x, 0, y + 0.97, 0.022, height - y - 0.97, bronze);
    for (const tier of [0, 1]) {
      const r = tier ? 0.463 : 1.01,
        h = y + tier * 0.67;
      const point = (i: number, dy: number): GridPoint3 => [
        x + r * Math.cos((i * Math.PI) / 16),
        r * Math.sin((i * Math.PI) / 16),
        h + dy,
      ];
      for (let i = 0; i < 32; i++) {
        for (const dy of [0, 0.095]) rod(point(i, dy), point(i + 1, dy), 0.039, bronze);
        const [a, b] = point(i, 0);
        cyl(a, b, h, 0.022, 0.096, brass);
        if (i % (tier ? 4 : 2) === 0) {
          cyl(a, b, h + 0.098, 0.077, 0.035, bronze);
          cyl(a, b, h + 0.13, 0.061, 0.176, lamp, glow);
        }
        if (i % 8 === 0) rod(point(i, 0.085), [x, 0, y + 1.13], 0.016, bronze);
      }
    }
    light(x, 0, y + 0.05, R.lights.high, 9.1);
  }
  // Offset reading tables. The middle window in each wall holds a pair of high
  // wing chairs. Low sofas and smaller club chairs occupy the outer bays.
  function seat(x: number, w: number, dx: number, dw: number, fabric = 0) {
    const r = fabric ? 0.392 : 0.219;
    const part = (u: number, v: number, y: number, a: number, b: number, h: number, c: number, m = detail) =>
      box(x + u * dw + dx * v, w - u * dx + dw * v, y, dx ? b : a, dx ? a : b, h, c, m);
    const spot = gridSeat(90, x, w, 0, dx, dw, 0.463);
    seats?.push(fabric ? spot : tableSeat(spot, 0.4, 0.782)); // the plain chairs are the ones at the reading tables
    for (const k of [-1, 1]) {
      for (const t of [-1, 1]) part(k * (r - 0.045), t * (r - 0.045), 0, 0.05, 0.05, 0.39, mahogany);
      if (fabric) part(k * (r - 0.053), 0, 0.332, 0.096, r * 2, 0.28, fabric);
    }
    if (fabric) {
      part(0, 0, 0.083, r * 2, 0.75, 0.25, fabric);
      part(0, -0.312, 0.31, 0.77, 0.155, 0.665, fabric);
    } else {
      for (let k = -2; k <= 2; k++) part(0.085 * k, -0.192, 0.45, 0.033, 0.037, 0.339, cherry);
      part(0, -0.19, 0.78, 0.42, 0.046, 0.093, rail);
    }
    part(0, 0, fabric ? 0.32 : 0.394, 2 * r, 2 * r, fabric ? 0.143 : 0.069, fabric || rail, solid);
  }
  function desk(x: number, w: number) {
    box(x, w, 0.714, 0.98, 0.912, 0.068, 0x994731, solid);
    box(x, w, 0, 0.124, 0.124, 0.715, cherry, solid);
    for (const t of [0, 1]) box(x, w, 0.018, t ? 0.091 : 0.754, t ? 0.754 : 0.091, 0.068, mahogany);
  }
  for (const s of [-1, 1]) {
    desk(0, s * 4.335);
    for (const k of [-1, 1]) {
      const x = k * 3.92;
      seat(k * 0.87, s * 4.32, -k, 0, 0xd8c9af);
      const leather = 0xb67557;
      box(x, s * 4.284, 0.15, 1.69, 0.819, 0.242, 0x874c38);
      box(x, s * 4.25, 0.355, 1.68, 0.78, 0.108, leather, solid);
      box(x, s * 4.615, 0.4, 1.64, 0.181, 0.511, leather);
      for (const t of [-1, 1]) {
        box(x + t * 0.788, s * 4.285, 0.14, 0.109, 0.842, 0.435, leather);
        box(x + t * 0.645, s * 4.358, 0, 0.088, 0.08, 0.2, mahogany);
        seats?.push(gridSeat(90, x + t * 0.37, s * 4.24, 0, 0, -s, 0.463));
        if (k > 0) seat(x + t * 1.214, s * 3.451, -t, 0, s < 0 ? 0x704d41 : 0xd7cbb5);
      }
      box(x, s * 3.229, 0.347, 1.25, 0.55, 0.055, alabaster, solid);
      box(x, s * 3.229, 0.095, 1.13, 0.45, 0.041, cherry);
      for (const p of [-1, 1]) for (const q of [-1, 1]) box(x + p * 0.535, s * 3.229 + q * 0.19, 0, 0.048, 0.048, 0.346, mahogany);
      light(x, s * 3.056, 2.86, 0.555, 5.85);
    }
  }
  for (const [x, w] of [
    [3.78, 1.568],
    [0.92, 1.568],
    [-1.956, 1.568],
    [-4.753, 1.568],
    [-4.753, -1.628],
    [-1.956, -1.628],
  ] as const) {
    desk(x, w);
    for (const k of [-1, 1]) {
      seat(x + 0.71 * k, w, -k, 0);
      seat(x, w + 0.692 * k, 0, -k);
    }
  }
  // Recycling cabinet just left of the entry mat.
  box(6.17, 2.85, 0, 0.52, 1.22, 0.773, 0x847d75, solid);
  box(6.17, 2.85, 0.773, 0.55, 1.247, 0.036, 0xb9b2a6);
  for (const k of [-1, 0, 1]) cyl(6.17, 2.85 + k * 0.366, 0.81, 0.143, 0.01, bronze);
}
