// Seventh Avenue. The lot and front-door survey anchor the trim. Details estimated
// from Nashville First's 2024 steeple photo, York OpenAIR and the Grand Lodge's SW view.
import { BROADWAY, street } from "../../shared/broadway/frame";
import { LEVELS } from "../../shared/broadway/levels";
import { emptyMesh, type MeshData, type V } from "./buildingGeometry";
import { Sculpt, shade, type Rgb } from "./sculptKit";

const brick: Rgb = [0.6, 0.27, 0.2], cap: Rgb = [0.86, 0.8, 0.68], glass: Rgb = [0.17, 0.21, 0.24];
const foliage: Rgb = [0.19, 0.39, 0.16];

function lancet(s: Sculpt, x: number, y: number, h: number, half: number): void {
  const top = y + h - half * 1.65;
  s.box(x, y, 0, 2 * half, top - y, 0.1, glass);
  s.face([[x - half, top, 0.05], [x, y + h, 0.05], [x + half, top, 0.05]], [x, y, 0], glass);
  for (const sign of [-1, 1]) {
    const a = x + sign * half;
    s.box(a, y, 0.08, 0.14, top - y, 0.14, cap);
    s.limb([[a, top, 0.08, 0.09], [x, y + h, 0.08, 0.09]], 5, cap);
  }
  s.box(x, y, 0.09, 0.08, h, 0.08, cap);
  s.box(x, y - 0.18, 0.08, 2 * half + 0.32, 0.18, 0.28, cap);
}

function tracery(s: Sculpt, x: number, y: number, radius: number, depth: number): void {
  const ring = (r: number, z: number): V[] => Array.from({ length: 24 }, (_, i) =>
    [x + r * Math.sin(i * Math.PI / 12), y + r * Math.cos(i * Math.PI / 12), depth + z]);
  s.prism(ring(radius, 0), ring(radius, 0.14), cap);
  s.prism(ring(radius * 0.88, 0.13), ring(radius * 0.88, 0.18), glass);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const cx = x + Math.sin(a) * radius * 0.61, cy = y + Math.cos(a) * radius * 0.61;
    s.ball(cx, cy, depth + 0.19, radius * 0.295, radius * 0.295, 0.08, cap, 10);
    s.ball(cx, cy, depth + 0.24, radius * 0.196, radius * 0.196, 0.07, glass, 10);
  }
  s.prism(ring(radius * 0.37, 0.16), ring(radius * 0.37, 0.27), cap);
  s.prism(ring(radius * 0.25, 0.26), ring(radius * 0.25, 0.29), glass);
}

function tower(s: Sculpt): void {
  const slate: Rgb = [0.18, 0.2, 0.23];
  s.lathe(0, 27.6, 0, [[4.14, 0], [3.74, 1], [0.16, 21.6]], 8, slate);
  s.ball(0, 49.38, 0, 0.49, 0.49, 0.49, cap, 9);
  s.box(0, 49.6, 0, 0.13, 1.94, 0.13, cap);
  s.box(0, 50.77, 0, 1.27, 0.13, 0.13, cap);
  for (let i = 0; i < 4; i++) {
    const f = s.part([0, 0, 0], i * Math.PI / 2).part([0, 0, 4.21]);
    const peak = (half: number, y: number, rise: number, z: number, r: number) =>
      f.limb([[-half, y, z, r], [0, y + rise, z, r], [half, y, z, r]], 6, cap);
    if (i === 0 || i === 3) {
      // Two street portals, with the fitted double doors inside the stone reveals.
      f.face([[-1.41, 3.68, 0.16], [0, 5.97, 0.16], [1.41, 3.68, 0.16]], [0, 4, -1], glass);
      for (const sign of [-1, 1]) {
        f.box(sign * 1.56, 0.12, 0.2, 0.39, 3.78, 0.52, cap);
        f.box(sign * 1.56, 3.71, 0.25, 0.65, 0.32, 0.73, cap);
      }
      peak(1.56, 3.96, 2.31, 0.26, 0.24);
      peak(2.16, 4.03, 3.36, 0.14, 0.14);
    }
    for (const x of [-1.38, 0, 1.38]) lancet(f, x, 9.14, 4.47, 0.59);
    f.box(0, 8.78, 0.12, 4.68, 0.36, 0.6, cap);
    for (let j = -3; j <= 3; j++) f.box(j * 0.63, 8.4, 0.12, 0.32, 0.39, 0.39, cap);
    for (const x of [-1.02, 1.02]) lancet(f, x, 16.72, 6.35, 0.86);
    tracery(f, 0, 23.62, 1.02, 0.09);
    peak(2.45, 22.89, 3.48, 0.17, 0.21);
    for (const sign of [-1, 1]) {
      f.box(sign * 2.45, 16.26, 0.16, 0.4, 6.72, 0.48, cap);
      f.box(sign * 3.56, -0.24, 0.08, 1.12, 27.94, 0.74, brick);
      for (const h of [1.14, 7.59, 14.82, 25.62]) {
        f.taper(sign * 3.56, h, 0.13, [1.34, 0.95], [1.12, 0.69], 0.94, cap);
      }
    }
    f.box(0, 16.1, 0.11, 5.24, 0.55, 0.5, cap);
    f.box(0, 27.31, -0.06, 8.62, 0.37, 0.63, cap);
    f.lathe(3.69, 27.68, -0.48, [[0.75, 0], [0.51, 1.04], [0.72, 1.22], [0.12, 5.25], [0, 5.83]], 8, cap);
  }
}

// Twin gabled transepts on Broadway and Seventh. Local +Z faces the street.
function sanctuary(s: Sculpt, depth: number): void {
  const profile = (z: number): V[] => [[-8, 18.51, z], [0, 21.72, z], [8, 18.51, z]];
  s.prism(profile(-depth), profile(0.04), (_point, normal) => normal[1] > 0 ? [0.26, 0.3, 0.34] : brick);
  for (const sign of [-1, 1]) s.limb([[sign * 8, 18.51, 0.08, 0.09], [0, 21.72, 0.08, 0.09]], 6, cap);
  tracery(s, 0, 13.34, 2.26, 0.01);
  // Narrow inset glazing in the tall brick recess below the rose.
  s.box(0, 0.58, 0.04, 3.72, 7.43, 0.14, shade(brick, 0.61));
  for (let j = -4; j <= 4; j++) s.box(j * 0.33, 1, 0.13, 0.27, 6.77, 0.1, [0.48, 0.54, 0.57]);
  for (const sign of [-1, 1]) {
    s.box(sign * 1.96, 0.35, 0.18, 0.36, 7.82, 0.58, brick);
    s.limb([[sign * 2.08, 8.04, 0.27, 0.16], [0, 9.31, 0.27, 0.16]], 6, brick);
  }
  s.box(0, 0.29, 0.18, 4.38, 0.36, 0.64, cap);
}

const rail: Rgb = [0.12, 0.15, 0.14];
function lodge(s: Sculpt): void {
  const stone: Rgb = [0.77, 0.73, 0.65], relief = shade(stone, 0.86), seam = shade(stone, 0.69);
  const west = s.part([0, 0, 0], -Math.PI / 2);
  // Both streets share the same level cornice, even as Broadway falls toward the river.
  for (const facade of [s, west]) {
    const portico = facade === west, length = portico ? 34 : 49, out = portico ? 1 : -1;
    const count = portico ? 7 : 9, pitch = portico ? 3.6 : 4.4, start = portico ? 4.4 : 4.7;
    const band = (y: number, h: number, d: number, color: Rgb) =>
      facade.box(length / 2, y, out * (d / 2 - 0.02), length + 2 * d, h, d, color);
    band(7.53, 0.33, 0.55, seam);
    band(7.86, 0.46, 0.92, stone);
    band(8.32, 0.15, 1, cap);
    band(22.84, 0.36, 0.83, cap);
    band(23.2, 1.14, 0.55, stone);
    band(24.34, 0.21, 0.86, seam);
    band(24.83, 0.33, 1.12, cap);
    band(25.16, 0.16, 0.74, relief);
    band(27.43, 0.24, 0.32, cap);
    for (let x = 0.55; x < length; x += 1.4) facade.box(x, 24.55, out * 0.66, 0.48, 0.28, 0.55, stone);
    for (let i = 0; i <= count; i++) {
      const x = start + pitch * i;
      if (portico) {
        facade.lathe(x, 8.47, 0.43, [[0.64, 0], [0.64, 0.18], [0.54, 0.31], [0.49, 13.74], [0.62, 13.93]], 20, stone, 0.93);
      } else {
        facade.box(x, 8.47, -0.11, 1.05, 13.93, 0.31, stone);
        facade.box(x, 8.47, -0.18, 1.32, 0.29, 0.5, cap);
      }
      facade.box(x, 22.4, out * 0.35, 1.5, 0.44, 1.07, cap);
      for (const sign of [-1, 1]) facade.ball(x + sign * 0.56, 22.59, out * 0.89, 0.24, 0.24, 0.11, stone, 8);
      if (i === count) break;
      const mid = x + pitch / 2;
      facade.ball(mid, 23.77, out * 0.54, 0.32, 0.32, 0.1, seam, 8);
      facade.ball(mid, 23.77, out * 0.61, 0.23, 0.23, 0.08, stone, 8);
      for (const y of [9.4, 18]) {
        facade.box(mid, y - 0.17, out * 0.13, 2.15, 0.17, 0.43, cap);
        facade.box(mid, y + (y === 9.4 ? 4.1 : 3.8), out * 0.1, 2.12, 0.19, 0.34, stone);
      }
      if (!portico && i > 0 && i < count - 1) facade.box(mid, 18, -0.04, 1.7, 3.8, 0.12, relief);
      facade.box(mid, 14.17, out * 0.06, 1.98, 3.1, 0.19, relief);
      facade.box(mid, 14.37, out * 0.14, 1.75, 2.7, 0.13, stone);
      facade.ball(mid, 15.7, out * 0.2, 0.46, 0.49, 0.09, cap, 8);
    }
  }
  s.box(24.5, 2.88, -0.14, 49, 0.36, 0.36, stone);
  for (const x of [9, 17, 25]) {
    const top = x === 17 ? 7.42 : 6.86;
    for (const sign of [-1, 1]) {
      west.box(x + sign * 1.22, 3.53, 0.15, 0.32, top - 3.53, 0.44, stone);
      if (x === 17) west.limb([[x, 8.12, 1.04, 0.13], [x + sign * 1.8, 7.55, 1.04, 0.13]], 6, cap);
    }
    west.box(x, top, 0.3, 3.16, 0.27, 0.79, cap);
  }
  for (const x of [5, 29]) {
    west.box(x, 2.1, 1.62, 1, 1.66, 3.26, stone);
    for (const z of [1, 2.65]) {
      west.lathe(x, 3.76, z, [[0.24, 0], [0.1, 0.31], [0.064, 1.34], [0.2, 1.44]], 8, rail);
      west.ball(x, 5.44, z, 0.24, 0.31, 0.24, [1, 0.93, 0.73], 8);
    }
  }
  for (const x of [7, 27]) {
    for (const z of [0.3, 1.5, 3.1]) west.box(x, 3.67 - z * 0.375, z, 0.06, 1.05, 0.06, rail);
    west.limb([[x, 4.61, 0.3, 0.045], [x, 3.56, 3.1, 0.045]], 7, rail);
  }
  const pole: Rgb = [0.69, 0.68, 0.64];
  west.lathe(2.3, 1.6, 3.3, [[0.25, 0], [0.17, 1.4], [0.085, 1.6], [0.055, 17]], 8, pole);
  west.ball(2.3, 18.65, 3.3, 0.12, 0.12, 0.12, cap, 7);
  for (let i = 0; i < 13; i++) {
    const y = 18.42 - i * 0.11;
    const stripe: Rgb = i % 2 ? cap : [0.64, 0.1, 0.13];
    west.limb([[2.3, y, 3.3, 0.06], [1.8, y - 0.52, 3.56, 0.06], [1.45, y - 1.61, 3.45, 0.06]], 5, stripe);
  }
  west.box(2.04, 17.1, 3.43, 0.52, 1.28, 0.31, [0.12, 0.18, 0.32]);
  for (const x of [1, 3.6, 30, 31, 32, 33]) {
    west.ball(x, x < 5 ? 2.16 : 2.5, 0.85, 0.73, 0.57, 0.59, foliage, 8);
  }
  // Raised headhouse at the rear of the downhill end.
  s.box(44, 27.6, 27, 9, 3.52, 11, stone);
  s.box(44, 31.12, 27, 9.4, 0.26, 11.4, cap);
  for (const x of [42.9, 44, 45.1]) s.box(x, 28.7, 21.46, 0.38, 1.35, 0.12, seam);
}

// 701 Broadway. Andrew Jameson's northeast view in the Colliers brochure
// establishes the profiles above the mapped T plan. Tower stages are estimates.
function customsHouse(s: Sculpt): void {
  const wall: Rgb = [0.72, 0.68, 0.61], joint = shade(wall, 0.63), slate: Rgb = [0.22, 0.25, 0.29];
  function peak(f: Sculpt, x: number, y: number, z: number, half: number, rise: number, r: number): void {
    f.limb([[x - half, y, z, r], [x, y + rise, z, r], [x + half, y, z, r]], 6, cap);
  }
  function gable(f: Sculpt, x: number, y: number, half: number, rise: number): void {
    f.face([[x - half, y, 0], [x, y + rise, 0], [x + half, y, 0]], [x, y, -1], wall);
    peak(f, x, y, 0.12, half, rise, 0.19);
    f.lathe(x, y + rise, 0, [[0.16, 0], [0.2, 0.36], [0, 1.14]], 6, joint);
  }
  s.taper(24, 19.8, -7, [48, 14], [41, 5], 3.15, slate);
  s.taper(25.5, 21.3, -28, [93, 28], [87, 22], 1.65, slate);
  for (const [x, w, back] of [[24, 48, 0], [-10.5, 21, 14], [60, 24, 14]] as const) {
    for (const h of [6.6, 12, 19.3]) {
      s.box(x, h, -back, w + 0.3, 0.38, 0.8, cap);
      s.box(x, h - 0.15, -back, w, 0.15, 0.46, joint);
    }
    if (back) s.box(x, 21.05, -back, w + 0.45, 0.33, 0.96, wall);
    for (let j = 0; j < w; j++) s.box(x - w / 2 + j + 0.5, 18.96, 0.16 - back, 0.32, 0.34, 0.34, wall);
  }
  for (const x of [7, 41]) {
    gable(s.part([0, 0, 0.46]), x, 17.65, 5.94, 5.3);
    peak(s, x, 17.6, 0.74, 5.45, 2.9, 0.22);
    for (let j = -2; j <= 2; j++) {
      peak(s, x + j * 2.08, 10.04, 0.27, 1.04, 1.4, 0.15);
      s.box(x + j * 2.08, 16.12, 0.17, 1.84, 0.17, 0.32, cap);
    }
    for (const side of [-1, 1]) {
      const a = x + side * 5.94;
      s.box(a, -1.9, 0.12, 0.84, 21.75, 0.77, wall);
      s.box(a, 19.85, 0.12, 1.12, 0.31, 1, cap);
      for (const y of [6.55, 11.96, 17.5]) s.box(a, y, 0.28, 1.07, 0.48, 0.86, cap);
    }
  }
  for (const x of [16.9, 31.1]) {
    gable(s.part([0, 0, 0.34]), x, 19.22, 2.1, 3.04);
    lancet(s.part([0, 0, 0.4]), x, 18, 2.81, 0.74);
    for (const j of [-1, 0, 1]) peak(s, x + j * 1.8, 10, 0.28, 0.91, 1.36, 0.13);
    for (const a of [x - 1.75, x + 1.75]) s.box(a, 0, 0.28, 0.57, 5.6, 0.88, wall);
    peak(s, x, 5.6, 0.54, 1.93, 1.18, 0.23);
    lancet(s.part([0, 0, 0.07]), x, 0, 5.92, 1.47);
    s.box(x, 19.8, -7.1, 1.28, 5.25, 1.66, wall);
    s.box(x, 25.05, -7.1, 1.53, 0.37, 1.95, cap);
  }
  const t = s.part([24, 0, -3.52]);
  t.box(0, 6.55, 0, 8.36, 23.85, 8.36, wall);
  t.box(0, 30.4, 0, 7.38, 8.13, 7.38, wall);
  t.taper(0, 38.53, 0, [7.64, 7.64], [0.12, 0.12], 8.32, slate);
  t.lathe(0, 46.85, 0, [[0.11, 0], [0.11, 1.4], [0, 2.28]], 6, rail);
  for (const y of [20.2, 29.8, 30.35, 31.2, 37.6, 38.25]) {
    const width = y < 31 ? 8.96 : 7.92;
    t.box(0, y, 0, width, 0.33, width, cap);
  }
  for (let i = 0; i < 4; i++) {
    const f = t.part([0, 0, 0], i * Math.PI / 2);
    const b = f.part([0, 0, 4.2]);
    for (const x of [-1.18, 1.18]) lancet(b, x, 21.2, 7.53, 0.94);
    peak(b, 0, 27.26, 0.25, 2.62, 2.2, 0.19);
    f.lathe(3.8, 20.42, 3.8, [[0.83, 0], [0.66, 7.8], [0.99, 9.44], [0.99, 11.1]], 8, wall);
    f.lathe(3.8, 31.5, 3.8, [[1.02, 0], [0, 2.48]], 8, slate);
    const dial = f.part([0, 34.26, 3.74]);
    dial.ball(0, 0, 0, 1.93, 1.93, 0.21, joint, 24);
    dial.ball(0, 0, 0.09, 1.74, 1.74, 0.18, [0.97, 0.94, 0.83], 24);
    for (let j = 0; j < 12; j++) {
      const a = j * Math.PI / 6;
      dial.limb([[1.32 * Math.sin(a), 1.32 * Math.cos(a), 0.26, 0.055], [1.56 * Math.sin(a), 1.56 * Math.cos(a), 0.26, 0.055]], 5, rail);
    }
    dial.limb([[-0.82, 0.48, 0.33, 0.09], [0, 0, 0.33, 0.09], [1.11, 0.64, 0.33, 0.06]], 6, rail);
    const dormer = f.part([0, 0, 3.49]);
    dormer.box(0, 38.53, -1, 2.9, 1.88, 2, wall);
    gable(dormer, 0, 40.41, 1.53, 1.65);
    lancet(dormer, 0, 38.58, 2.54, 0.83);
  }
  const portal = s.part([24, 0, 0.71]);
  portal.box(0, 4.12, 0, 3.46, 0.65, 0.28, cap);
  for (const x of [-1.05, 1.05]) lancet(portal, x, 13.3, 4.55, 0.87);
  peak(portal, 0, 16.7, 0.21, 2.22, 2.04, 0.2);
  gable(portal, 0, 6.52, 3.92, 4.63);
  for (const x of [-0.92, 0.92]) lancet(portal, x, 7.1, 2.42, 0.57);
  for (const sign of [-1, 1]) for (let i = 0; i < 3; i++) {
    const x = sign * (1.87 + 0.48 * i);
    portal.lathe(x, -0.25, -0.15, [[0.29, 0], [0.21, 0.6], [0.21, 4.26], [0.32, 4.49]], 8, cap);
    peak(portal, 0, 4.24, -0.14 + i * 0.13, Math.abs(x), 1.34 + i * 0.62, 0.2);
  }
}

export function westFit(groundAt: (x: number, z: number) => number): MeshData {
  const m = emptyMesh(), heading = (BROADWAY.grid - 90) * Math.PI / 180;
  const y = (u: number, w: number) => groundAt(...street(u, w));
  const at = (u: number, w: number, base: number): Sculpt => {
    const [x, z] = street(u, w);
    return new Sculpt(m, [x, base, z], heading);
  };
  const customsY = Math.min(...([[-470, 22], [-422, 22], [-491, 36], [-398, 36], [-491, 64], [-398, 64],
    [-470, 36], [-422, 36]] as const).map(([u, w]) => y(u, w))) + LEVELS["way/130905910"]!.floor;
  customsHouse(at(-470, 22, customsY));
  // Keep the centre approach clear. Each bed follows the sidewalk grade.
  for (const [u, w] of [[-481, 27], [-473, 23], [-464, 19], [-456, 19], [-436, 19], [-428, 19], [-417, 24], [-406, 27]] as const) {
    const bed = at(u, w, y(u, w));
    bed.box(0, -0.28, 0, 5.3, 0.53, 2.25, cap);
    bed.box(0, 0.25, 0, 4.91, 0.07, 1.91, [0.25, 0.18, 0.14]);
    for (let j = -2; j <= 2; j++) bed.ball(j, 0.61, 0, 0.68, 0.55, 0.82, foliage, 7);
    bed.lathe(0, 0.31, 0, [[0.21, 0], [0.12, 3.94]], 7, [0.27, 0.19, 0.15]);
    for (let j = 0; j < 5; j++) bed.ball(Math.sin(j * 2.5), 3.62 + j * 0.55, Math.cos(j * 2.5),
      1.72, 1.81, 1.57, shade(foliage, 0.78 + j * 0.09), 8);
  }
  const churchY = Math.min(y(-377, 21), y(-332, 21), y(-377, 69), y(-332, 69)) + LEVELS["way/464659519"]!.floor;
  tower(at(-372.2, 27.4, churchY));
  sanctuary(at(-352, 21, churchY), 48);
  sanctuary(at(-377, 41, churchY).part([0, 0, 0], -Math.PI / 2), 17);
  // Covered walk south of the Seventh Avenue rose window.
  const walk = at(-377, 55, churchY).part([0, 0, 0], -Math.PI / 2);
  walk.box(0, 3.36, 1.28, 11.8, 0.29, 2.68, cap);
  walk.box(0, 3.26, 2.54, 11.82, 0.11, 0.16, rail);
  for (const x of [-5.66, 0, 5.66]) walk.box(x, -1, 2.47, 0.14, 4.36, 0.14, rail);
  for (const x of [-3, 3]) {
    walk.box(x, -0.46, 0.06, 3.85, 3.58, 0.16, glass);
    for (const dx of [-1.9, -0.63, 0.63, 1.9]) walk.box(x + dx, -0.45, 0.17, 0.08, 3.56, 0.1, rail);
  }
  const lodgeY = Math.min(y(-365, -16.4), y(-316, -16.4), y(-365, -50.4), y(-316, -50.4)) + LEVELS["way/402072582"]!.floor;
  lodge(at(-365, -16.4, lodgeY));
  const hydrant = at(-366.5, -12.2, y(-366.5, -12.2)), yellow: Rgb = [0.95, 0.68, 0.07];
  hydrant.lathe(0, -0.06, 0, [[0.2, 0], [0.16, 0.14], [0.16, 0.72], [0.21, 0.76], [0.1, 0.92], [0, 0.93]], 9, yellow);
  hydrant.limb([[-0.29, 0.52, 0, 0.11], [0.29, 0.52, 0, 0.11]], 8, yellow);
  // Keep the door apron and the sidewalk through-route clear on the sloping lawn.
  for (let i = 0; i < 34; i++) {
    const u = -367 + i;
    const lawn = at(u, 0, 0);
    for (let j = 0; j < 5; j++) {
      const back = 16.45 + j * 0.87;
      const p = (x: number, w: number): V => [x, y(u + x, w) + 0.105, -w];
      lawn.face([p(-0.5, back), p(0.5, back), p(0.5, back + 0.87), p(-0.5, back + 0.87)], [0, y(u, back) - 1, -back], [0.33, 0.49, 0.19]);
    }
    lawn.box(0, y(u, 16.44) - 0.26, -16.44, 1, 0.66, 0.25, cap);
    if (i % 12 < 10) {
      const bed = at(u, 19.7, y(u, 19.7));
      bed.box(0, -0.32, 0, 1.02, 0.54, 1.3, cap);
      bed.ball(0, 0.49, 0, 0.74, 0.48, 0.65, shade(foliage, 0.74 + i % 3 * 0.09), 7);
    }
    if (i % 11 === 2) {
      const tree = at(u, 17.4, y(u, 17.4));
      tree.lathe(0, -0.25, 0, [[0.22, 0], [0.12, 4.6]], 7, [0.25, 0.18, 0.14]);
      for (let j = 0; j < 5; j++) tree.ball(Math.sin(j * 2.5), 3.85 + j * 0.47, Math.cos(j * 2.5),
        1.68, 1.8, 1.69, shade(foliage, 0.83 + j * 0.09), 8);
    }
  }
  return m;
}
