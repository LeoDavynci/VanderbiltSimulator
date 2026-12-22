import type { Massing } from "../../shared/buildingSpecs";
import { clinicLinks, eastArc, hospitalLinks, hospitalPiers, pierceArc } from "../../shared/fitMedicalDrive";
import { gridPoint } from "../../shared/grid";
import { detailOf, emptyMesh, type MeshData, type Pt, type V } from "./buildingGeometry";
import type { HeightAt } from "./buildingBase";
import { clearGlassUV, face } from "./buildingMasonry";
import { addBox, addCylinder } from "./buildingParts";
import { addBeam, type GridPoint3 } from "./interiorParts";
import { addGroundPavement } from "./buildingPaving";

type Color = readonly number[];
const dark = [0.095, 0.098, 0.114, 1],
  iron = [0.18, 0.19, 0.21, 1],
  concrete = [0.62, 0.6, 0.55, 1];
const cream = [0.84, 0.81, 0.75, 1],
  silver = [0.73, 0.75, 0.76, 1],
  lamp = [1, 0.93, 0.76, 1];
const bronze = [0.57, 0.42, 0.36, 0.75],
  blue = [0.34, 0.54, 0.68, 0.64],
  clear = [0.47, 0.65, 0.7, 0.36];
const blackGlass = [0.11, 0.14, 0.18, 1],
  brick = [0.57, 0.294, 0.215, 1],
  trim = [0.41, 0.224, 0.172, 1];
const yellow = [0.96, 0.68, 0.13, 1],
  red = [0.61, 0.073, 0.1, 1];

type Link = (typeof hospitalLinks)[number] | (typeof clinicLinks)[number];

// One generator per owning chunk. All detail is merged. Only glazing and
// substantial objects (bridge decks, piers, bollards) need collision twins.
export function addMedicalDrive(roofs: MeshData, mass: Massing, base: number, grade: HeightAt): void {
  const { grid } = mass,
    detail = detailOf(roofs),
    glass = roofs.glass ?? emptyMesh();
  const at = (u: number, w: number, y: number): V => {
    const [x, z] = gridPoint(grid, u, w);
    return [x, base + y, z];
  };
  const ground = (u: number, w: number) => grade(...gridPoint(grid, u, w)) - base;
  function box(u: number, w: number, y: number, du: number, dw: number, h: number, c: Color, m = detail) {
    const [x, b, z] = at(u, w, y);
    addBox(m, x, b, z, dw, h, du, (grid * Math.PI) / 180, c);
  }
  function beam(a: GridPoint3, b: GridPoint3, width: number, depth: number, color: Color, mesh = detail) {
    addBeam(mesh, grid, [a[0], a[1], base + a[2]], [b[0], b[1], base + b[2]], width, depth, color);
  }
  function post(u: number, w: number, r: number, h: number, color: Color) {
    const [x, y, z] = at(u, w, ground(u, w));
    addCylinder(roofs, x, y - 0.12, z, r, h + 0.12, 10, color);
  }
  // From a to b, the facade faces left in the u,w plan. Offset vertically
  // continuous ribbons off the backing by 8 cm to protect them at grazing angles.
  function ribbon(a: Pt, b: Pt, y: number, h: number, tint: Color, pitch: number, frame: Color = iron, depth = 0.08, back = true) {
    const du = b[0] - a[0],
      dw = b[1] - a[1],
      len = Math.hypot(du, dw),
      n = Math.max(1, Math.round(len / pitch));
    const nu = dw / len,
      nw = -du / len,
      [nx, nz] = gridPoint(grid, nu, nw);
    const pt = (t: number, d: number): Pt => [a[0] + du * t + nu * d, a[1] + dw * t + nw * d];
    const pane = (m: MeshData, d: number, c: Color) => {
      const left = pt(0, d),
        right = pt(1, d);
      face(m, [at(...left, y), at(...right, y), at(...right, y + h), at(...left, y + h)], [nx, 0, nz], c, m === glass ? clearGlassUV : undefined);
    };
    if (back) pane(detail, depth - 0.034, blackGlass);
    pane(glass, depth, tint);
    for (let i = 0; i < n; i++) {
      const [u, w] = pt(i / n, depth + 0.02);
      box(u, w, y, 0.066, 0.066, h, frame);
    }
    for (const top of [y, y + h]) beam([...pt(0, depth), top], [...pt(1, depth), top], 0.105, 0.075, frame);
  }
  function crossing([u, bottom, width, w0, w1, kind]: Link) {
    const span = w1 - w0,
      w = (w0 + w1) / 2,
      truss = kind === "truss",
      garage = kind === "garage";
    const layers = truss || garage ? 2 : 1,
      pitch = truss ? 4.1 : garage ? 3.55 : 5.1;
    const top = bottom + pitch * layers,
      cover = truss ? 0.54 : garage ? 1.04 : 1.64;
    const cladding = garage ? iron : kind === "ribbon" ? concrete : silver;
    for (const y of [bottom, top - cover]) box(u, w, y, width, span, cover, cladding, roofs);
    for (let j = 0; j < layers; j++) {
      const y = bottom + pitch * j;
      if (j > 0) box(u, w, y - 0.25, width, span, 0.5, garage ? cream : iron, roofs);
      for (const side of [-1, 1]) {
        const s = u + (side * width) / 2;
        const start = j === 0 ? cover : 0.25,
          end = j === layers - 1 ? cover : 0.25;
        ribbon(
          [s, side > 0 ? w0 : w1],
          [s, side > 0 ? w1 : w0],
          y + start,
          pitch - start - end,
          truss ? clear : garage ? bronze : blue,
          1.48,
          iron,
          0.012,
          false,
        );
        if (truss)
          for (let i = 0; i < 6; i++) {
            const v = s - 0.38 * side,
              a = w0 + (i * span) / 6,
              b = a + span / 6;
            beam([v, a, y + 0.36], [v, b, y + pitch - 0.36], 0.2, 0.21, concrete);
            beam([v, b, y + 0.36], [v, a, y + pitch - 0.36], 0.2, 0.21, concrete);
          }
      }
    }
    for (let d = w0 + 1; d < w1; d += garage ? 3.4 : 3.15) {
      if (garage) for (const side of [-1, 1]) box(u + (side * width) / 2, d, bottom, 0.3, 0.39, top - bottom, iron);
      for (const side of [-1, 1]) {
        box(u + side * (width / 2 - 0.84), d, bottom - 0.026, 0.3, 0.34, 0.028, lamp);
        if (!truss && !garage)
          for (const y of [bottom, top - cover]) box(u + side * (width / 2 + 0.012), d, y, 0.026, 0.026, cover, iron);
      }
      box(u, d, top - cover - 0.1, 0.28, 1.58, 0.1, lamp);
    }
  }
  function canopy(a: number, b: number, w: number, d: number, y: number) {
    const center = (a + b) / 2;
    for (const atW of [w, w + d]) box(center, atW, y - 0.14, b - a, 0.17, 0.3, silver);
    face(glass, [at(a, w, y), at(b, w, y), at(b, w + d, y), at(a, w + d, y)], [0, 1, 0], [0.59, 0.81, 0.84, 0.55], clearGlassUV);
    const count = Math.ceil((b - a) / 1.52);
    for (let i = 0; i <= count; i++) {
      const u = a + ((b - a) * i) / count;
      beam([u, w, y - 0.27], [u, w + d, y - 0.07], 0.12, 0.21, cream);
      if (i % 3 === 1) box(u, w + d * 0.68, y - 0.36, 0.16, 0.4, 0.065, lamp);
    }
  }
  function crossingPaint(u: number, w: number) {
    for (let i = -5; i <= 5; i++) {
      const line = w + i * 0.92;
      const corners: Pt[] = [
        [u - 1.7, line - 0.235],
        [u + 1.7, line - 0.235],
        [u + 1.7, line + 0.235],
        [u - 1.7, line + 0.235],
      ];
      addGroundPavement(
        detail,
        corners.map((p) => gridPoint(grid, ...p)),
        0.065,
        cream,
        grade,
      );
    }
  }
  function hospital() {
    for (const link of hospitalLinks) crossing(link);

    crossingPaint(-593, 213.2);
    box(-607.1, 199.3, -0.5, 1.1, 1.2, 8.6, brick, roofs);
    // Wrap the retaining wall over the drop at the edge of the planter.
    box(-603.93, 197.52, -0.6, 0.45, 1.62, 4.32, brick, roofs);
    box(-603.93, 197.52, 3.72, 0.52, 1.73, 0.15, cream);
    for (const y of [0.7, 1.7, 2.7, 3.7]) box(-598.9, 196.76, y, 10.5, 0.07, 0.06, trim);
    box(-598.9, 195.5, -0.63, 10.5, 2.5, 5.12, brick, roofs);
    box(-598.9, 195.5, 4.49, 10.65, 2.68, 0.18, cream);
    box(-598.9, 196.68, 5.49, 10.55, 0.09, 0.09, iron);
    for (let i = 0; i < 49; i++) box(-604.12 + 0.217 * i, 196.68, 4.64, 0.048, 0.05, 0.88, iron);
    ribbon([-598, 192.5], [-604.9, 199.4], 5.44, 1.97, bronze, 1.38);
    // The main block changes from bronze ribbon windows above the valet
    // court to pale panels above the emergency wing.
    for (const y of [9.1, 13.35, 17.6, 22.25, 26.48, 30.71, 34.94, 39.17, 43.4]) {
      const high = y > 20;
      ribbon([-609.6, 204.1], [-700.7, 204.1], y, 1.79, bronze, 1.38);
      ribbon([-598, 192.5], [-609.6, 204.1], y, 1.79, bronze, 1.38);
      ribbon([-598, 172.9], [-598, 192.5], y, 1.79, bronze, 1.38);
      ribbon([-700.7, 204.1], [-764.4, 204.1], y, 1.82, high ? blue : clear, 1.48, silver);
      if (!high) for (let j = 0; j < 10; j++) box(-648, 204.235, y + j * 0.17, 65, 0.093, 0.068, iron);
      if (high) {
        // Return the ribbon onto the exposed west shoulder of the 1211 block.
        ribbon([-612, 172.9], [-598, 172.9], y, 1.79, bronze, 1.38);
        box(-598.02, 183.05, y - 0.3, 0.12, 21.4, 0.12, trim);
      }
      if (high) for (let u = -760; u < -701; u += 5.1) box(u, 204.22, y - 0.18, 0.43, 0.24, 2.2, cream);
    }
    for (let i = 1; i < hospitalPiers.length; i++) {
      const u = hospitalPiers[i]! - 4;
      box(u, 198, 7.91, 6.36, 12, 0.14, dark);
      for (const w of [194, 198, 202]) box(u, w, 7.81, 0.53, 0.36, 0.11, lamp);
      if (u < -709) {
        box(u, 204, 4.55, 6.55, 0.29, 0.94, red);
        for (const delta of [-2.85, 2.85]) post(u + delta, 204.55, 0.13, 1.18, yellow);
      }
    }
    // Recessed reception and ambulance wall, open drive under the soffit.
    for (const u of [-648, -720]) {
      box(u, 191.38, 4.58, 13, 0.39, 1.25, concrete);
      for (const offset of [-6, -3, 3, 6]) box(u + offset, 191.75, 1.1, 0.32, 0.36, 3.48, cream);
    }
    canopy(-715, -676, 204.12, 3.7, 5.48);
    canopy(-756, -717, 204.12, 3.71, 5.53);
    box(-733, 207.85, 5.59, 14.05, 0.2, 1.01, cream);
    box(-748, 204.06, 4.55, 14.1, 0.31, 1.02, red);
    for (const u of [-616, -680]) box(u, 204, 5.04, 7.1, 0.32, 1.23, cream);
    for (const u of [-621, -629, -637, -661]) {
      box(u, 201.25, -0.32, 5.5, 2.4, 1.48, concrete, roofs);
      box(u, 202.41, 2.12, 5.6, 0.085, 0.08, iron);
      for (let i = 0; i < 25; i++) box(u - 2.64 + 0.22 * i, 202.41, 1.16, 0.046, 0.046, 0.96, iron);
    }
  }
  function eastNorth() {
    const strip = (r: number, y: number, h: number, tint: Color) => {
      const curve: Pt[] = [[-665.6, 247 - r], ...eastArc(r), [-600.6 + r, 251]];
      for (let i = 1; i < curve.length; i++) ribbon(curve[i - 1]!, curve[i]!, y, h, tint, 1.38, iron, 0.09);
    };
    for (const y of [5.98, 10.33, 14.58]) strip(19.5, y, 1.93, bronze);
    for (let j = 0; j < 4; j++) {
      strip(18.35, 18.93 + j * 3.98, 3.89, blue);
      box(-633.1, 228.47, 19.1 + j * 3.98, 65, 0.38, 0.21, silver);
    }
    const edge = eastArc(19.5);
    for (const y of [4.1, 8.26, 12.65, 16.92, 18.69]) {
      box(-633.1, 227.42, y, 65, 0.32, 0.14, trim);
      for (let i = 1; i < edge.length; i++) beam([...edge[i - 1]!, y], [...edge[i]!, y], 0.43, 0.14, trim);
    }
    for (let j = 0; j < 11; j++) {
      const y = 6.03 + j * 0.168;
      box(-633.1, 227.36, y, 65, 0.1, 0.048, iron);
      for (let i = 1; i < edge.length; i++) beam([...edge[i - 1]!, y], [...edge[i]!, y], 0.33, 0.049, iron);
    }
    for (let u = -663; u <= -603; u += 6) {
      box(u, 228.24, -1, 0.83, 1.48, 4.8, u > -642 && u < -620 ? concrete : brick, roofs);
      box(u, 230.5, 3.67, 0.18, 3, 0.12, lamp);
      if (u > -642 && u < -620) post(u + 0.63, 227.28, 0.09, 1.1, yellow);
      else box(u + 3, 227.82, -0.55, 5.17, 0.59, 1.72, brick, roofs);
    }
    for (let i = 0; i < edge.length; i += 2) {
      const [u, w] = edge[i]!;
      box(u, w, -1, 1, 1, 4.81, brick, roofs);
    }
    // Solid brick knee wall and dark top edging wrap around the garage slots.
    for (let i = 1; i < edge.length; i++) {
      const a = edge[i - 1]!,
        b = edge[i]!;
      beam([...a, 0.16], [...b, 0.16], 0.58, 1.8, brick, roofs);
      beam([...a, 1.1], [...b, 1.1], 0.68, 0.1, iron);
      beam([...a, 3.12], [...b, 3.12], 0.6, 1.4, brick, roofs);
    }
    box(-581.1, 247.7, -1, 0.6, 8, 4.8, brick, roofs);
    // Wall behind the curved garage slots.
    box(-594, 247.5, -1, 17, 7, 4.8, blackGlass, roofs);
  }
  function eastSouth() {
    for (const y of [4.6, 8.8, 13, 17.2, 21.4, 25.6, 29.8, 34, 38.2, 42.4]) {
      const w = y < 42 ? 224.9 : 228.8;
      ribbon([-718.9, w], [-682.5, w], y, 2.05, bronze, 1.5);
      ribbon([-731.9, 224.9], [-718.9, 224.9], y, 2.05, bronze, 1.5);
    }
    for (let j = 0; j < 7; j++) box(-723.6, 224.68, 4.4 + j * 0.16, 8.6, 0.19, 0.07, iron);
  }
  function ayers() {
    for (let j = 0; j < 10; j++) {
      const y = 19.93 + j * 4.07;
      ribbon([-804, 219.65], [-744, 219.65], y, 3.92, blue, 1.53, silver);
      ribbon([-744, 219.65], [-744, 249.8], y, 3.92, blue, 1.53, silver);
      ribbon([-804, 249.8], [-804, 219.65], y, 3.92, blue, 1.53, silver);
      box(-774, 219.43, y, 60, 0.44, 0.26, silver);
    }
    for (let j = 0; j < 4; j++) {
      const y = 2 + j * 4.65;
      box(-774, 220.66, y - 0.48, 60, 0.12, 0.055, concrete);
      for (let i = 0; i < 11; i++) {
        const u = -801 + i * 5.42;
        ribbon([u, 220.7], [u + 1.45, 220.7], y, 2.61, blue, 2, iron);
      }
    }
  }
  function clinic() {
    for (const link of clinicLinks) crossing(link);
    for (const y of [5.86, 10.14, 14.42]) {
      ribbon([-767, 201.5], [-825.5, 201.5], y, 1.97, bronze, 1.49);
      ribbon([-825.5, 202.4], [-852, 175.5], y, 1.97, clear, 1.55, silver);
      ribbon([-870, 195.6], [-898.3, 195.6], y, 1.97, bronze, 1.41);
    }
    for (let u = -820; u < -767; u += 7.4) box(u, 202, -0.3, 0.89, 1.3, 18.9, brick, roofs);
    for (let i = 0; i <= 5; i++) {
      const u = -825.5 - i * 5.3,
        w = 202.4 - i * 5.38;
      box(u, w, -0.5, 0.85, 0.85, 17.9, brick, roofs);
    }
    ribbon([-825.5, 202.4], [-852, 175.5], 0.8, 3.34, clear, 1.53, iron);
    // Recessed, paved drop-off. The existing mapped service road sits below
    // the original high sidewalk mesh, so trace its lane over the forecourt.
    const curb: Pt[] = [
      [-836, 210],
      [-840, 202],
      [-846, 195],
      [-852, 191],
      [-857, 192],
      [-860, 198],
      [-861, 210],
    ];
    for (let i = 1; i < curb.length; i++) {
      const a = curb[i - 1]!,
        b = curb[i]!,
        v = b[0] - a[0],
        d = b[1] - a[1],
        len = Math.hypot(v, d);
      const edge = (p: Pt, f: number) => gridPoint(grid, p[0] + (f * d) / len, p[1] - (f * v) / len);
      addGroundPavement(detail, [edge(a, 2.62), edge(b, 2.62), edge(b, -2.62), edge(a, -2.62)], 0.19, [0.3, 0.3, 0.29, 1], grade);
    }
    // Return the glazing over the covered unloading lane.
    for (const y of [6.1, 10.36, 14.62]) ribbon([-857.5, 175.6], [-857.5, 195.6], y, 1.86, bronze, 1.53);
    for (let u = -868; u < -856; u += 4.6) box(u, 195, -0.4, 0.9, 0.94, 5.68, brick, roofs);
    for (let u = -897; u < -870; u += 6) box(u, 195.85, -0.4, 0.88, 0.88, 18.25, brick, roofs);
    crossingPaint(-855, 214.6);
    canopy(-822, -788, 201.6, 3.29, 4.73);
  }
  function pierce() {
    const accents = [blue, red, yellow, [0.43, 0.66, 0.48, 1]];
    // Glazed connection north to the clinic. Leave the Pierce carriageway open.
    for (const y of [9.13, 15.7]) box(-920, 171, y, 30, 5.2, 0.35, silver, roofs);
    for (const side of [-1, 1]) {
      const w = 171 + side * 2.6;
      ribbon([-920 + side * 15, w], [-920 - side * 15, w], 9.48, 6.22, blue, 1.43, silver, 0.016, false);
      for (const y of [11.7, 13.55]) box(-920, w, y, 30, 0.11, 0.1, silver);
    }
    // Recessed banks of windows around the street-level limestone plinth.
    for (const y of [3.1, 7.62, 12.14, 16.66]) {
      for (let u = -933; u > -993; u -= 7.45) ribbon([u, 193.76], [u - 5.9, 193.76], y, 2.08, blue, 1.53, silver);
      for (let w = 132; w < 190; w += 7.45) ribbon([-932.1, w], [-932.1, w + 5.9], y, 2.08, blue, 1.53, silver);
    }
    // Pairs of narrow white sashes above a recessed dark mechanical course.
    for (let j = 0; j < 9; j++) {
      const y = 21.85 + j * 4.48;
      for (const u of [-944, -948, -950.3, -954.3, -973.8, -977, -979.3, -982.9, -986.6, -990, -992.3, -996.1]) {
        const w = u > -956 ? 192.45 : 191.1;
        ribbon([u + 0.79, w], [u - 0.79, w], y, 1.99, blue, 0.84, cream);
        box(u, w + 0.13, y + 1.53, 1.66, 0.12, 0.09, cream);
        if (j >= 6) box(u, w + 0.14, y - 0.38, 1.7, 0.14, 0.31, accents[j % 4]!);
      }
      for (const w of [134, 138, 140.2, 144, 178.4, 182.6, 185, 189.2]) {
        const u = w > 176 ? -934.3 : -934.7;
        ribbon([u, w - 0.84], [u, w + 0.84], y, 2.02, blue, 0.86, cream);
        box(u + 0.12, w, y + 1.54, 0.12, 1.71, 0.09, cream);
        if (j >= 6) box(u + 0.13, w, y - 0.38, 0.14, 1.72, 0.31, accents[j % 4]!);
      }
    }
    for (const [u, w] of [
      [-949, 192.51],
      [-983, 191.17],
    ] as const)
      box(u, w, 45.91, u === -949 ? 13 : 21, 0.21, 1.49, iron);
    for (let i = 1; i < pierceArc.length; i++) {
      const a = pierceArc[i - 1]!,
        b = pierceArc[i]!;
      for (let j = 0; j < 6; j++) {
        const y = 36.82 + j * 4.11;
        ribbon(a, b, y, 4.04, blue, 1.38, silver, 0.12);
        const tone = j > 1 && i > 3 && i < 10 ? accents[j % 4]! : iron;
        beam([a[0] + 0.17, a[1], y + 0.22], [b[0] + 0.17, b[1], y + 0.22], 0.36, 0.35, tone);
      }
    }
    ribbon([-960.4, 191.15], [-964, 191.15], 19.9, 40.8, blue, 1.28, silver);
    box(-962.2, 187.78, 19.9, 3.6, 6.72, 40.8, concrete, roofs);
    for (let j = 0; j < 9; j++) box(-962.2, 191.32, 20.1 + j * 4.49, 3.72, 0.21, 0.28, silver);
  }

  function plaza() {
    // Medical Center North marker, frame and lantern at the curb, IMG_5715.
    const mahogany = [0.23, 0.15, 0.13, 1],
      stone = [0.69, 0.62, 0.52, 1];
    box(-559.52, 198.5, 6.81, 2.86, 0.75, 1.82, stone, roofs);
    for (const y of [7.72, 8.44, 8.59]) box(-559.52, 198.5, y, 2.98, 0.87, 0.095, concrete);
    box(-559.95, 198.5, 8.71, 1.96, 0.32, 1.42, cream, roofs);
    box(-559.95, 198.67, 9.79, 0.44, 0.025, 0.32, mahogany);
    for (const y of [8.67, 10.1]) box(-559.57, 198.5, y, 2.83, 0.49, 0.13, mahogany);
    for (const side of [-1, 1])
      for (const lane of [-1, 1]) box(-558.54 + side * 0.158, 198.5 + lane * 0.158, 8.65, 0.102, 0.102, 3.13, mahogany);
    for (const y of [8.75, 10.04, 11.69, 12.21]) box(-558.54, 198.5, y, 0.57, 0.57, 0.12, mahogany);
    box(-558.54, 198.5, 11.79, 0.32, 0.32, 0.43, lamp);
    box(-558.54, 198.5, 12.31, 0.31, 0.31, 0.12, mahogany);

    // Low planters follow the falling grade toward the hospital drive.
    for (const [u, a, b] of [
      [-570.6, 153, 191],
      [-561.55, 149.2, 176],
      [-561.55, 184, 195],
    ] as const) {
      for (let w = a; w < b; w += 2) {
        const end = Math.min(w + 2, b),
          left = ground(u, w),
          right = ground(u, end);
        beam([u, w, left + 0.16], [u, end, right + 0.16], 0.41, 0.72, brick, roofs);
        beam([u, w, left + 0.55], [u, end, right + 0.55], 0.48, 0.09, trim);
      }
    }
    // Clipped bed and iron fence set back from the library path.
    box(-552.6, 142, 10.91, 12.8, 2.48, 0.72, brick, roofs);
    for (const u of [-559, -546.2]) box(u, 142, 11.61, 0.24, 2.64, 0.1, trim);
    for (const w of [140.81, 143.19]) box(-552.6, w, 11.61, 12.86, 0.25, 0.1, trim);
    for (let j = 0; j <= 64; j++) box(-559 + 0.2 * j, 142.25, 11.62, 0.042, 0.042, 1.08, dark);
    for (const y of [11.76, 12.59, 12.74]) box(-552.6, 142.25, y, 12.91, 0.064, 0.067, dark);

    // Weathered open loop beside the entrance canopy. Profile and twist are
    // estimates from the partial view between the planters and bicycle rack.
    const foot = ground(-540.1, 137.6) + 0.18;
    box(-540.1, 137.6, foot - 0.22, 1.18, 1.33, 0.34, concrete, roofs);
    const loop = (angle: number): GridPoint3 => {
      const r = 0.82 * Math.sin(angle),
        t = 1 - Math.cos(angle);
      return [-540.1 + 0.85 * r - 0.26 * t, 137.6 - 0.55 * r + 0.21 * Math.sin(2 * angle), foot + 0.13 + 1.31 * t];
    };
    for (let i = 0; i < 36; i++) beam(loop((i * Math.PI) / 18), loop(((i + 1) * Math.PI) / 18), 0.18, 0.23, mahogany);
  }
  switch (mass.medicalDrive) {
    case "pierce":
      pierce();
      break;
    case "plaza":
      plaza();
      break;
    case "hospital":
      hospital();
      break;
    case "eastNorth":
      eastNorth();
      break;
    case "eastSouth":
      eastSouth();
      break;
    case "ayers":
      ayers();
      break;
    case "clinic":
      clinic();
      break;
  }
  if (glass.indices.length) roofs.glass = glass;
}
