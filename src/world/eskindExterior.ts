import { eskindDoor, readingRoom } from "../../shared/fitEskindBiomedicalLibrary";
import { gridPoint } from "../../shared/grid";
import type { HeightAt } from "./buildingBase";
import { detailOf, emptyMesh, type Earcut, type MeshData, type Pt, type V } from "./buildingGeometry";
import { clearGlassUV, face } from "./buildingMasonry";
import { addBox, addCylinder, addDome } from "./buildingParts";
import { addBeam } from "./interiorParts";
import { addEskindSculpture } from "./eskindSculpture";

type Color = readonly number[];
const limestone = [1.02, 0.92, 0.8, 1];
const joint = [0.46, 0.38, 0.31, 1];
const granite = [0.3, 0.26, 0.27, 1];
const aluminum = [0.55, 0.59, 0.61, 1];
const gasket = [0.15, 0.18, 0.2, 1];
const bronze = [0.26, 0.17, 0.14, 1];
// Warm strip lights read through the glass even under the deep overhang.
const lamp = [2.3, 1.74, 0.83, 1];
const interior = [0.46, 0.34, 0.23, 1];
const spandrel = [0.73, 0.81, 0.79, 1];
const azure = [0.49, 0.68, 0.74, 0.38];

// Exterior glazing is a separate drawn surface, with the floors, furniture,
// columns and recesses behind it. All distances are measured on the fit grid.
export function addEskind(roofs: MeshData, grid: number, y: number, groundAt: HeightAt, earcut: Earcut): void {
  const detail = detailOf(roofs), glass = roofs.glass ??= emptyMesh();
  const lit = roofs.accent ??= emptyMesh();
  const yaw = grid * Math.PI / 180;
  function point(u: number, w: number, h: number): V {
    const [x, z] = gridPoint(grid, u, w);
    return [x, y + h, z];
  }
  function box(u: number, w: number, bottom: number, du: number, dw: number, h: number, c: Color, mesh = c === lamp ? lit : detail): void {
    const [x, z] = gridPoint(grid, u, w);
    addBox(mesh, x, y + bottom, z, dw, h, du, yaw, c);
  }
  function post(u: number, w: number, bottom: number, r: number, h: number, c: Color): void {
    const [x, z] = gridPoint(grid, u, w);
    addCylinder(c === lamp ? lit : detail, x, y + bottom, z, r, h, 12, c);
  }
  // Increasing w on the north wall puts the normals toward Garland.
  function curtain(a: Pt, b: Pt, bottom: number, top: number, bays: number, rows: number, tint = azure,
    frame = aluminum, thickness = 0.055): void {
    const du = b[0] - a[0], dw = b[1] - a[1], width = Math.hypot(du, dw);
    const [nx, nz] = gridPoint(grid, dw / width, -du / width);
    const normal: V = [nx, 0, nz];
    const direction = yaw - Math.atan2(du, dw);
    for (let i = 0; i <= bays; i++) {
      const u = a[0] + du * i / bays, w = a[1] + dw * i / bays;
      const [x, z] = gridPoint(grid, u, w);
      addBox(detail, x, y + bottom, z, thickness, top - bottom, 0.09, direction, frame);
      if (i === bays) break;
      const right = u + du / bays, far = w + dw / bays;
      face(glass, [point(u, w, bottom), point(right, far, bottom), point(right, far, top), point(u, w, top)], normal, tint, clearGlassUV);
    }
    const [x, z] = gridPoint(grid, a[0] + du / 2, a[1] + dw / 2);
    for (let j = 0; j <= rows; j++) {
      addBox(detail, x, y + bottom + j * (top - bottom) / rows - thickness / 2, z, width, thickness, 0.075, direction, frame);
    }
  }

  // Garland Avenue. The glass wall has a shallow bow and wraps around both ends.
  for (let i = 1; i < readingRoom.length; i++) {
    const a = readingRoom[i - 1]!, b = readingRoom[i]!;
    const terrace = a[1] >= 69.2 && a[1] < 105.2;
    curtain(a, b, terrace ? 9.55 : 0.18, 15.8, 1, terrace ? 6 : 15, azure, gasket, 0.041);
  }
  curtain([-547.7, 59.2], readingRoom[0]!, 0.18, 15.8, 3, 15);
  curtain(readingRoom[25]!, [-543.6, 109.2], 0.18, 15.8, 3, 15);
  // Double-height projections. Four panes across each, seven rows including
  // the opaque green-white spandrel visible at the edge of the floor slab.
  box(-541.95, 87.5, 9.35, 9.15, 37.8, 0.19, limestone, roofs);
  for (const w of [74.56, 87.5, 100.44]) {
    const low = w - 5.25, high = w + 5.25;
    curtain([-536.56, low], [-536.56, high], 0.62, 8.4, 4, 7, [0.32, 0.48, 0.53, 0.235]);
    box(-536.8, w, -0.5, 0.44, 10.5, 1.12, granite, roofs);
    box(-536.75, w, 3.97, 0.24, 10.5, 1.07, [0.98, 1.08, 1.02, 1]);
    box(-537.93, w, 8.4, 3.06, 11.78, 1.15, limestone, roofs);
    for (const side of [-1, 1]) {
      const jamb = w + side * 5.57;
      box(-539.5, jamb, -0.6, 6.2, 0.64, 9, limestone, roofs);
      for (const h of [1.8, 3.98, 5.14, 6.76, 8.4]) box(-537.36, jamb, h, 1.96, 0.655, 0.029, joint);
      box(-536.393, w + side * 2.93, 8.4, 0.016, 0.025, 1.12, joint);
    }
    if (w < 100) {
      box(-538.93, w + 6.47, -0.55, 3.42, 1.17, 10.05, limestone, roofs);
      for (const h of [1.8, 3.98, 5.14, 6.76, 8.4]) box(-537.21, w + 6.47, h, 0.02, 1.17, 0.029, joint);
    }
    if (w < 90) curtain([-536.9, w - 5.84], [-536.9, w + 5.84], 9.55, 10.55, 6, 1, [0.64, 0.73, 0.78, 0.23], aluminum, 0.036);
  }
  // The visible depth is an estimate. Slabs, railings, columns, desks and linear
  // lights sit behind the glass so that they shift with the viewer's position.
  for (const h of [0.59, 4.38, 9.29, 12.6]) {
    box(-545.23, 86.9, h - 0.27, 5.2, 46.4, 0.27, interior);
    if (h < 9) box(-540.01, 87.5, h - 0.27, 5.3, 37.5, 0.27, interior);
    for (let w = 65; w < 106; w += 2.55) {
      const u = h < 9 && w > 69 && w < 105 ? -541.6 : -545.3;
      const ceiling = h < 1 ? 3.9 : h < 9 ? 8.42 : h < 12 ? 12.2 : 15.27;
      box(u, w, ceiling, u > -545 ? 6.5 : 3.8, 0.105, 0.08, lamp);
      if (w < 69 || w > 105 || h > 10) continue;
      box(u + 0.4, w, h + 0.73, 1.01, 2, 0.085, joint);
      box(u + 0.4, w, h, 0.35, 0.4, 0.73, interior);
      box(u + 1.44, w, h + 0.37, 0.54, 0.64, 0.1, limestone);
      box(u + 1.69, w, h + 0.42, 0.07, 0.64, 0.54, limestone);
      box(u + 1.41, w, h, 0.11, 0.13, 0.38, gasket);
    }
  }
  for (let w = 64; w < 106; w += 6.45) post(-544.3, w, 0, 0.32, 15.78, spandrel);
  for (let w = 71; w < 104; w += 3.25) {
    box(-538.12, w, 4.38, 0.065, 0.055, 1.1, aluminum);
    box(-546.95, w, 4.4, 0.5, 2.8, 2.14, interior);
    for (let i = 1; i <= 5; i++) box(-546.67, w, 4.41 + i * 0.41, 0.11, 2.83, 0.054, joint);
  }
  box(-538.12, 87.5, 5.46, 0.07, 36, 0.065, aluminum);
  // Fire stairs in the western end bay.
  for (let i = 0; i < 4; i++) {
    const direction = i % 2 ? -1 : 1;
    for (let step = 0; step < 20; step++) {
      box(-545.1, 64.05 + direction * (step - 9.5) * 0.33, 0.5 + i * 3.8 + step * 0.19, 1.12, 0.36, 0.11, gasket);
    }
    addBeam(detail, grid, [-544.5, 64.05 - direction * 3.3, y + 1.49 + i * 3.8],
      [-544.5, 64.05 + direction * 3.3, y + 5.29 + i * 3.8], 0.05, 0.05, aluminum);
  }

  // East entrance: a glazed lobby recessed behind the granite fascia.
  const left = eskindDoor.u - eskindDoor.width / 2, right = eskindDoor.u + eskindDoor.width / 2;
  curtain([left, 126.8], [-562.45, 126.8], 0.66, 4.27, 7, 3, [0.46, 0.58, 0.6, 0.25], gasket);
  box((-562.45 + left) / 2, 126.74, -0.4, left + 562.45, 0.21, 1.06, granite, roofs);
  curtain([-543.6, 126.8], [right, 126.8], 0.15, 4.27, 3, 3);
  curtain([right, 126.8], [left, 126.8], 0.17, 2.88, 2, 1, [0.47, 0.56, 0.57, 0.23], aluminum, 0.098);
  curtain([right, 126.8], [left, 126.8], 2.9, 4.27, 1, 1);
  for (const offset of [-0.11, 0.11]) {
    post(eskindDoor.u + offset, 126.94, 0.84, 0.023, 1.43, aluminum);
    for (const bottom of [0.93, 2.14]) box(eskindDoor.u + offset, 126.87, bottom, 0.038, 0.16, 0.035, aluminum);
  }
  // Granite date stone at the right jamb. Both leaves have yellow round
  // automatic door decals. The left one also carries the accessibility mark.
  box(-547.25, 126.76, -0.2, 1.43, 0.19, 0.84, granite, roofs);
  const white = [1, 1, 1, 1], blue = [0.04, 0.22, 0.68, 1];
  const [nx, nz] = gridPoint(grid, 0, 1);
  function disc(u: number, h: number, radius: number, color: Color): void {
    face(detail, Array.from({ length: 20 }, (_, i) => {
      const a = i * Math.PI / 10;
      return point(u + radius * Math.cos(a), 126.855, h + radius * Math.sin(a));
    }), [nx, 0, nz], color);
  }
  for (const du of [-0.56, 0.56]) {
    disc(eskindDoor.u + du, 1.612, 0.082, [1.3, 1.02, 0.02, 1]);
    box(eskindDoor.u + du, 126.838, 1.48, 0.162, 0.013, 0.075, blue);
  }
  const emblem = eskindDoor.u - 0.56;
  box(emblem, 126.84, 1.268, 0.187, 0.012, 0.203, blue);
  disc(emblem - 0.025, 1.43, 0.019, white);
  const icon = (a: Pt, b: Pt) => addBeam(detail, grid, [emblem + a[0], 126.858, y + a[1]],
    [emblem + b[0], 126.858, y + b[1]], 0.012, 0.012, white);
  const arc = Array.from({ length: 14 }, (_, i): Pt => {
    const a = 1.93 + i * 0.318;
    return [-0.023 + 0.046 * Math.cos(a), 1.335 + 0.046 * Math.sin(a)];
  });
  for (let i = 1; i < arc.length; i++) icon(arc[i - 1]!, arc[i]!);
  icon([-0.025, 1.42], [-0.008, 1.352]);
  icon([-0.012, 1.352], [0.034, 1.352]);
  icon([0.032, 1.352], [0.061, 1.298]);
  post(-550.8, 127.49, 0.1, 0.07, 1, aluminum);
  curtain([-547.18, 130.1], [-562.45, 130.1], 5.89, 7.06, 8, 2);
  // A detached two-opening stone screen stands well in front of the glass,
  // divided a third of the way from the north end. The lower slot is railed.
  curtain([-547.18, 127.36], [-562.45, 127.36], 8.64, 16.46, 9, 7, azure, gasket);
  curtain([-547.18, 127.36], [-547.18, 129.19], 8.64, 15.76, 1, 7, azure, gasket);
  box(-554.8, 129.18, 16.41, 15.3, 2.04, 0.05, joint);
  for (const u of [-558.66, -556.61, -548.89]) post(u, 129.67, 8.64, 0.063, 0.94, aluminum);
  for (const h of [8.91, 9.18]) box(-554.8, 129.38, h, 15.3, 0.036, 0.035, gasket);
  curtain([-543.6, 129.19], [-547.18, 129.19], 4.27, 15.77, 2, 10);
  box(-551.73, 129.64, 8.64, 0.33, 1.12, 7.82, limestone);
  box(-554.8, 129.66, 9.54, 15.3, 1.04, 0.22, limestone);
  for (let h = 1.77; h < 18; h += 1.8) {
    box(-565.07, 130.208, h, 5.24, 0.019, 0.031, joint);
    box(-546.438, 129.75, h, 0.028, 0.9, 0.029, joint);
  }
  box(-565.075, 130.21, 0, 0.027, 0.024, 18, joint);
  for (let w = 126.75; w < 130.2; w += 0.18) box(-554.84, w, 4.246, 15.25, 0.027, 0.028, gasket);
  for (let u = -561.5; u < -547.2; u += 1.68) {
    for (const w of [127.25, 129.5]) post(u, w, 4.22, 0.079, 0.04, lamp);
    for (const h of [3.56, 6.81, 11.48, 15.22]) box(u, 123.82, h, 0.14, 5.43, 0.112, lamp);
  }
  for (const u of [-561.5, -555.7, -550.3, -545.55]) box(u, 123.7, 0.12, 0.68, 0.68, 15.67, limestone);
  for (const h of [0.16, 4.26, 8.62, 12.15]) box(-553.3, 123.71, h - 0.25, 18.4, 5.57, 0.25, interior);
  box(-553.1, 121.59, 0.15, 18.75, 0.29, 15.62, interior);
  for (const u of [-560.35, -557.5, -554.65]) {
    box(u, 125.25, 0.91, 2.13, 0.91, 0.09, joint);
    for (const leg of [-0.87, 0.87]) box(u + leg, 125.25, 0.15, 0.08, 0.81, 0.76, gasket);
    box(u, 125, 1.01, 0.11, 0.11, 0.24, gasket);
    box(u, 125, 1.16, 0.75, 0.098, 0.46, gasket);
  }

  // North return. The shader draws both faces of the cantilevered glass canopy.
  curtain([-543.6, 110], [-543.6, 126.8], 0.2, 15.77, 9, 13);
  curtain([-543.6, 126.8], [-543.6, 129.19], 4.27, 15.77, 2, 10);
  for (let w = 110.2; w < 126.8; w += 2.04) {
    addBeam(detail, grid, [-543.6, w, y + 4.11], [-540.49, w, y + 4.29], 0.09, 0.22, aluminum);
    box(-542.03, w, 4.37, 3.19, 0.065, 0.07, gasket);
  }
  for (const u of [-543.5, -542, -540.46]) box(u, 118.4, 4.4, 0.065, 16.8, 0.057, aluminum);
  const canopy = [point(-543.6, 110, 4.46), point(-543.6, 126.8, 4.46),
    point(-540.4, 126.8, 4.46), point(-540.4, 110, 4.46)];
  face(glass, canopy, [0, 1, 0], [0.6, 0.77, 0.79, 0.35], clearGlassUV);
  for (const w of [112.55, 116.3, 120.05]) {
    post(-542.73, w, 0.94, 0.036, 1.5, aluminum);
    const [x, z] = gridPoint(grid, -542.73, w);
    addDome(detail, x, y + 2.35, z, 1.18, 0.32, spandrel, 8, 2);
  }

  // Framed stone wayfinding monument with a bronze lantern and horizontal rails.
  box(-538.71, 118.84, 0.85, 2.86, 0.94, 0.14, joint);
  box(-538.71, 118.84, 1, 2.65, 0.8, 1.28, limestone, roofs);
  box(-538.7, 119.25, 1.93, 0.43, 0.045, 0.29, bronze);
  for (const h of [1.05, 2.25]) box(-538.71, 118.84, h, 2.83, 0.92, 0.1, bronze);
  for (const u of [-539.7, -537.71]) box(u, 119.25, 1.05, 0.074, 0.09, 1.31, bronze);
  for (const u of [-539.99, -539.76]) {
    for (const w of [118.52, 119.18]) post(u, w, 1.07, 0.049, 1.38, bronze);
  }
  post(-539.87, 118.84, 2.42, 0.34, 0.1, bronze);
  // IMG_5716 at 22.9 s. The bronze book chute faces the approach from
  // Langford, next to a smaller black litter bin with open sides.
  const returnMetal = [0.42, 0.35, 0.29, 1], black = [0.09, 0.1, 0.11, 1];
  box(-547.78, 129.4, 0.048, 1.06, 0.61, 0.97, returnMetal, roofs);
  box(-547.61, 129.4, 1.018, 0.72, 0.61, 0.37, returnMetal);
  addBeam(detail, grid, [-548.32, 129.4, y + 1.0], [-547.97, 129.4, y + 1.37], 0.61, 0.073, returnMetal);
  addBeam(detail, grid, [-548.24, 129.4, y + 1.149], [-548.19, 129.4, y + 1.203], 0.49, 0.044, black);
  for (const side of [-1, 1]) {
    const w = 129.4 + side * 0.305;
    face(detail, [point(-548.31, w, 1.018), point(-547.97, w, 1.018), point(-547.97, w, 1.38)],
      [nx * side, 0, nz * side], returnMetal);
  }
  box(-547.64, 130.04, 0.048, 0.67, 0.65, 0.087, black, roofs);
  box(-547.64, 130.04, 0.135, 0.57, 0.56, 0.76, black, roofs);
  for (const level of [0.895, 1.18]) box(-547.64, 130.04, level, 0.64, 0.62, 0.064, black);
  for (const u of [-547.91, -547.37]) for (const w of [129.78, 130.3]) box(u, w, 0.955, 0.069, 0.065, 0.23, black);

  // Southern sunshades, roof plant and window runs on the narrow service lane.
  for (const h of [1.09, 5.37, 9.59, 13.7]) {
    for (const [a, b] of [[63.5, 77.4], [80.1, 98.7], [102.5, 121.4]] as const) {
      const w = (a + b) / 2;
      box(-567.73, w, h, 0.075, b - a, 2.92, gasket);
      curtain([-567.82, b], [-567.82, a], h, h + 2.92, Math.round((b - a) / 2), 3);
      for (let j = 0; j < 5; j++) box(-567.89 - j * 0.16, w, h + 2.94, 0.11, b - a, 0.06, aluminum);
      for (let p = a; p <= b; p += 2.19) box(-568.2, p, h + 2.84, 0.99, 0.055, 0.13, gasket);
    }
  }
  for (const u of [-567.72, -554.48]) {
    box(u, 88.4, 18.5, 0.046, 42.86, 4.07, interior);
    for (let i = 0; i < 19; i++) box(u, 88.4, 18.5 + i * 0.22, 0.12, 42.86, 0.075, aluminum);
    for (let i = 0; i < 13; i++) box(u, 66.97 + i * 3.57, 18.36, 0.24, 0.22, 4.44, limestone);
  }
  curtain([-564.3, 61.3], [-553.1, 61.3], 0.45, 15.83, 6, 14);
  box(-558.7, 62.16, 15.72, 11.21, 1.7, 2.29, limestone, roofs);
  for (const h of [0.45, 4.38, 8.45, 12.42]) box(-558.7, 62.19, h - 0.32, 11.2, 1.72, 0.32, granite);
  addEskindSculpture(roofs, grid, groundAt, earcut);
}
