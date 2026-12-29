// Pure geometry for FirstBank Stadium's curved concrete seating grandstands, South End Zone bowl, steel framing,
// Natchez Trace brick-and-iron fence, and Dudley Field markings. Writes into roofs (and roofs.detail).
import { gridPoint, toGrid } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { emptyMesh, tri, vert, type MeshData, type V } from "./buildingGeometry";
import { face } from "./buildingMasonry";
import { addBox } from "./buildingParts";

const S = CONFIG.stadium;
const F = S.field;
const B = S.bowl;

function sub(a: V, b: V): V { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function cross(a: V, b: V): V { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function norm(v: V): V { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }

function quad(m: MeshData, a: V, b: V, c: V, d: V, outward: V, color: readonly number[]): void {
  const n = norm(outward);
  const ids = [a, b, c, d].map((p) => vert(m, p, n, [0, 0], color));
  tri(m, ids[0]!, ids[1]!, ids[2]!, n);
  tri(m, ids[0]!, ids[2]!, ids[3]!, n);
}

/** Slender rectangular beam connecting two 3D points (used for exposed steel cross-bracing and rakers). */
function strut(m: MeshData, a: V, b: V, halfW: number, color: readonly number[]): void {
  const dir = sub(b, a);
  if (Math.hypot(dir[0], dir[1], dir[2]) < 0.05) return;
  const d = norm(dir);
  const up: V = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const s1 = norm(cross(d, up));
  const s2 = norm(cross(d, s1));
  const off = (u: number, v: number, p: V): V => [p[0] + (s1[0] * u + s2[0] * v) * halfW, p[1] + (s1[1] * u + s2[1] * v) * halfW, p[2] + (s1[2] * u + s2[2] * v) * halfW];
  const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
  for (let i = 0; i < 4; i++) {
    const [u0, v0] = ring[i]!, [u1, v1] = ring[(i + 1) % 4]!;
    const nx = s1[0] * (u0 + u1) / 2 + s2[0] * (v0 + v1) / 2;
    const ny = s1[1] * (u0 + u1) / 2 + s2[1] * (v0 + v1) / 2;
    const nz = s1[2] * (u0 + u1) / 2 + s2[2] * (v0 + v1) / 2;
    quad(m, off(u0, v0, a), off(u1, v1, a), off(u1, v1, b), off(u0, v0, b), [nx, ny, nz], color);
  }
}

/** Round capped pipe along a line that stays in one plane; side is that plane's unit normal. */
function tube(m: MeshData, line: readonly V[], side: V, r: number, color: readonly number[]): void {
  const last = line.length - 1, step = (Math.PI * 2) / F.postSides;
  const dirs = line.map((_, i) => norm(sub(line[Math.min(last, i + 1)]!, line[Math.max(0, i - 1)]!)));
  const normal = (i: number, k: number): V => {
    const up = cross(dirs[i]!, side), c = Math.cos(k * step), s = Math.sin(k * step);
    return [side[0] * c + up[0] * s, side[1] * c + up[1] * s, side[2] * c + up[2] * s];
  };
  const point = (i: number, n: V): V => [line[i]![0] + n[0] * r, line[i]![1] + n[1] * r, line[i]![2] + n[2] * r];
  const ring = (i: number, facing?: V): number[] => Array.from({ length: F.postSides }, (_, k) => { const n = normal(i, k); return vert(m, point(i, n), facing ?? n, [0, 0], color); });
  const rings = line.map((_, i) => ring(i));
  for (let i = 0; i < last; i++) for (let k = 0; k < F.postSides; k++) {
    const a = rings[i]!, b = rings[i + 1]!, l = (k + 1) % F.postSides, n = normal(i, k + 0.5);
    tri(m, a[k]!, a[l]!, b[l]!, n);
    tri(m, a[k]!, b[l]!, b[k]!, n);
  }
  for (const [i, sign] of [[0, -1], [last, 1]] as const) {
    const d = dirs[i]!, n: V = [d[0] * sign, d[1] * sign, d[2] * sign], cap = ring(i, n);
    for (let k = 2; k < cap.length; k++) tri(m, cap[0]!, cap[k - 1]!, cap[k]!, n);
  }
}

type Poly2 = readonly (readonly [number, number])[];

function rectPoly(x0: number, y0: number, x1: number, y1: number): Poly2 {
  return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
}

/** Expand a convex 2D polygon outward by `pad` meters along corner normal bisectors. */
function expandPoly(pts: Poly2, pad: number): Poly2 {
  const n = pts.length;
  let area = 0;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = pts[i]!, [bx, by] = pts[(i + 1) % n]!;
    area += ax * by - bx * ay;
  }
  const s = area >= 0 ? 1 : -1;
  const edgeNormal = (i: number): [number, number] => {
    const [ax, ay] = pts[i]!, [bx, by] = pts[(i + 1) % n]!;
    const l = Math.hypot(bx - ax, by - ay) || 1;
    return [(s * (by - ay)) / l, (-s * (bx - ax)) / l];
  };
  return pts.map(([px, py], i) => {
    const [nx0, ny0] = edgeNormal((i - 1 + n) % n);
    const [nx1, ny1] = edgeNormal(i);
    const bx = nx0 + nx1, by = ny0 + ny1;
    const bl = Math.hypot(bx, by) || 1;
    const ux = bx / bl, uy = by / bl;
    const step = pad / Math.max(0.45, ux * nx1 + uy * ny1);
    return [px + ux * step, py + uy * step] as const;
  });
}

function addConvexPolys(
  detail: MeshData,
  polys: readonly Poly2[],
  toWorld: (x: number, y: number, elev: number) => V,
  yFill: number,
  fillColor: readonly number[],
  outlinePad: number,
  yBorder: number,
  borderColor: readonly number[],
): void {
  const up: V = [0, 1, 0];
  const drawPoly = (poly: Poly2, elev: number, color: readonly number[]) => {
    const ids = poly.map(([x, y]) => vert(detail, toWorld(x, y, elev), up, [0, 0], color));
    for (let k = 1; k + 1 < ids.length; k++) tri(detail, ids[0]!, ids[k]!, ids[k + 1]!, up);
  };
  for (const poly of polys) {
    drawPoly(expandPoly(poly, outlinePad), yBorder, borderColor);
    drawPoly(poly, yFill, fillColor);
  }
}

const LETTER_POLYS: Readonly<Record<string, readonly Poly2[]>> = {
  V: [[[0, 1], [0.27, 1], [0.54, 0], [0.35, 0]], [[0.46, 0], [0.65, 0], [1, 1], [0.73, 1]]],
  A: [[[0, 0], [0.25, 0], [0.54, 1], [0.35, 1]], [[0.46, 1], [0.65, 1], [1, 0], [0.75, 0]], rectPoly(0.22, 0.28, 0.78, 0.48)],
  N: [rectPoly(0, 0, 0.25, 1), [[0.06, 1], [0.28, 1], [0.94, 0], [0.72, 0]], rectPoly(0.75, 0, 1, 1)],
  D: [rectPoly(0, 0, 0.26, 1), rectPoly(0.26, 0.78, 0.80, 1), rectPoly(0.26, 0, 0.80, 0.22), [[0.72, 1], [1, 0.74], [0.74, 0.68], [0.66, 0.86]], rectPoly(0.76, 0.22, 1, 0.78), [[0.74, 0.32], [1, 0.26], [0.72, 0], [0.66, 0.14]]],
  E: [rectPoly(0, 0, 0.26, 1), rectPoly(0.26, 0.78, 1, 1), rectPoly(0.26, 0.40, 0.84, 0.60), rectPoly(0.26, 0, 1, 0.22)],
  R: [rectPoly(0, 0, 0.26, 1), rectPoly(0.26, 0.78, 1, 1), rectPoly(0.26, 0.44, 1, 0.64), rectPoly(0.74, 0.44, 1, 1), [[0.48, 0.48], [0.74, 0.48], [1, 0], [0.74, 0]]],
  B: [rectPoly(0, 0, 0.26, 1), rectPoly(0.26, 0.78, 0.94, 1), rectPoly(0.26, 0.41, 0.96, 0.59), rectPoly(0.26, 0, 1, 0.22), rectPoly(0.74, 0.50, 0.96, 1), rectPoly(0.74, 0, 1, 0.50)],
  I: [rectPoly(0.12, 0.78, 0.88, 1), rectPoly(0.12, 0, 0.88, 0.22), rectPoly(0.37, 0.20, 0.63, 0.80)],
  L: [rectPoly(0, 0, 0.26, 1), rectPoly(0.26, 0, 1, 0.22)],
  T: [rectPoly(0, 0.78, 1, 1), rectPoly(0.37, 0, 0.63, 0.80)],
};

const DIGIT_STROKES: Readonly<Record<string, readonly (readonly [number, number, number, number])[]>> = {
  "0": [[0, 0, 0.26, 1], [0.74, 0, 1, 1], [0.26, 0, 0.74, 0.22], [0.26, 0.78, 0.74, 1]],
  "1": [[0.38, 0, 0.66, 1], [0.18, 0.76, 0.38, 1], [0.18, 0, 0.86, 0.18]],
  "2": [[0, 0.78, 1, 1], [0.72, 0.44, 1, 0.78], [0, 0.40, 1, 0.60], [0, 0.22, 0.28, 0.40], [0, 0, 1, 0.22]],
  "3": [[0, 0.78, 1, 1], [0.18, 0.40, 0.74, 0.60], [0, 0, 1, 0.22], [0.74, 0, 1, 1]],
  "4": [[0, 0.40, 0.28, 1], [0, 0.38, 1, 0.60], [0.72, 0, 1, 1]],
  "5": [[0, 0.78, 1, 1], [0, 0.44, 0.28, 0.78], [0, 0.40, 1, 0.60], [0.72, 0.22, 1, 0.40], [0, 0, 1, 0.22]],
};

function addYardNumbers(
  detail: MeshData,
  rectOn: (m: MeshData, u0: number, u1: number, w0: number, w1: number, y: number, color: readonly number[]) => void,
  pt: (u: number, w: number, y: number) => V,
  y: number,
): void {
  const up: V = [0, 1, 0];
  const triOn = (a: V, b: V, c: V) => {
    const ids = [a, b, c].map((p) => vert(detail, p, up, [0, 0], F.line));
    tri(detail, ids[0]!, ids[1]!, ids[2]!, up);
  };
  const midU = (F.goalStart + F.goalEnd) / 2;
  for (let i = 1; i <= 9; i++) {
    const uLine = F.goalStart + i * F.yard5 * 2;
    const tens = String(i <= 5 ? i : 10 - i);
    const goalDir = i === 5 ? 0 : uLine > midU ? 1 : -1;
    // West sideline reads facing East (+w, left = +u); East sideline reads facing West (-w, left = -u).
    for (const [wCenter, sU, sW] of [[F.wWest + F.numInset, -1, 1], [F.wEast - F.numInset, 1, -1]] as const) {
      for (const [digit, xStart] of [[tens, -F.numHalfGap - F.numDigitW], ["0", F.numHalfGap]] as const) {
        for (const [x0, y0, x1, y1] of DIGIT_STROKES[digit] ?? []) {
          const ua = uLine + sU * (xStart + x0 * F.numDigitW);
          const ub = uLine + sU * (xStart + x1 * F.numDigitW);
          const wa = wCenter + sW * ((y0 - 0.5) * F.numHeight);
          const wb = wCenter + sW * ((y1 - 0.5) * F.numHeight);
          rectOn(detail, Math.min(ua, ub), Math.max(ua, ub), Math.min(wa, wb), Math.max(wa, wb), y, F.line);
        }
      }
      if (goalDir !== 0) {
        const uBase = uLine + goalDir * (F.numHalfGap + F.numDigitW + F.arrowOffset);
        const uTip = uBase + goalDir * F.arrowLen;
        triOn(pt(uTip, wCenter, y), pt(uBase, wCenter - F.arrowHalfW, y), pt(uBase, wCenter + F.arrowHalfW, y));
      }
    }
  }
}

function addFieldDetails(roofs: MeshData, grid: number, baseY: number): void {
  const detail = roofs.detail ?? (roofs.detail = { positions: [], normals: [], uvs: [], colors: [], indices: [] });
  const pt = (u: number, w: number, y: number): V => {
    const [x, z] = gridPoint(grid, u, w);
    return [x, y, z];
  };
  const yField = baseY + F.y0 + F.h;
  const yMark = yField + F.stripeLift;
  const up: V = [0, 1, 0];
  const rectOn = (m: MeshData, u0: number, u1: number, w0: number, w1: number, y: number, color: readonly number[]) => {
    quad(m, pt(u0, w0, y), pt(u1, w0, y), pt(u1, w1, y), pt(u0, w1, y), up, color);
  };

  // Collidable abutting field deck bands (endzones in turf green behind bold VANDERBILT gold letters, and 5-yard mowing stripes).
  rectOn(roofs, F.uStart, F.goalStart, F.wWest, F.wEast, yField, F.turf);
  rectOn(roofs, F.goalEnd, F.uEnd, F.wWest, F.wEast, yField, F.turf);
  for (let i = 0; i < 20; i++) {
    const u0 = F.goalStart + i * F.yard5;
    rectOn(roofs, u0, Math.min(F.goalEnd, u0 + F.yard5), F.wWest, F.wEast, yField, i % 2 === 0 ? F.turfAlt : F.turf);
  }
  // Vertical turf perimeter curb down to the dark field apron.
  const yBot = yField - 0.14;
  for (const [a, b, c, d] of [
    [pt(F.uStart, F.wWest, yBot), pt(F.uEnd, F.wWest, yBot), pt(F.uEnd, F.wWest, yField), pt(F.uStart, F.wWest, yField)],
    [pt(F.uStart, F.wEast, yBot), pt(F.uEnd, F.wEast, yBot), pt(F.uEnd, F.wEast, yField), pt(F.uStart, F.wEast, yField)],
    [pt(F.uStart, F.wWest, yBot), pt(F.uStart, F.wEast, yBot), pt(F.uStart, F.wEast, yField), pt(F.uStart, F.wWest, yField)],
    [pt(F.uEnd, F.wWest, yBot), pt(F.uEnd, F.wEast, yBot), pt(F.uEnd, F.wEast, yField), pt(F.uEnd, F.wWest, yField)],
  ] as const) {
    const out = cross(sub(b, a), sub(d, a));
    quad(roofs, a, b, c, d, out, F.turf);
  }

  // White sidelines, endlines, 10-yard stripes, and hash marks cleanly above the field plane.
  const b = F.borderW, l = F.lineW;
  rectOn(detail, F.uStart, F.uEnd, F.wWest, F.wWest + b, yMark, F.line);
  rectOn(detail, F.uStart, F.uEnd, F.wEast - b, F.wEast, yMark, F.line);
  rectOn(detail, F.uStart, F.uStart + b, F.wWest, F.wEast, yMark, F.line);
  rectOn(detail, F.uEnd - b, F.uEnd, F.wWest, F.wEast, yMark, F.line);
  for (let i = 0; i <= 10; i++) {
    const u = F.goalStart + i * F.yard5 * 2;
    const hw = (i === 5 ? l * 1.4 : l) / 2;
    rectOn(detail, u - hw, u + hw, F.wWest + b, F.wEast - b, yMark + 0.004, F.line);
  }
  const midW = (F.wWest + F.wEast) / 2;
  for (let i = 1; i < 20; i++) {
    const u = F.goalStart + i * F.yard5;
    for (const sign of [-1, 1]) {
      const w = midW + sign * F.hashOffset;
      rectOn(detail, u - F.hashW / 2, u + F.hashW / 2, w - F.hashLen / 2, w + F.hashLen / 2, yMark + 0.004, F.line);
    }
  }
  addYardNumbers(detail, rectOn, pt, yMark + 0.004);

  // Midfield Block "V" crest (wide top facing East/+w, apex pointing West/-w) outlined in black.
  const midU = (F.goalStart + F.goalEnd) / 2;
  const hu = F.centerLogoHalfU, hw = F.centerLogoHalfW;
  const blockVPolys: readonly Poly2[] = [
    [[-1.25, -hw], [1.25, -hw], [0, -hw * 0.36]],
    [[-1.25, -hw], [0, -hw * 0.36], [-hu * 0.44, hw], [-hu * 0.86, hw]],
    [[1.25, -hw], [hu * 0.86, hw], [hu * 0.44, hw], [0, -hw * 0.36]],
    rectPoly(-hu, hw * 0.76, -hu * 0.34, hw),
    rectPoly(hu * 0.34, hw * 0.76, hu, hw),
  ];
  addConvexPolys(detail, blockVPolys, (x, y, elev) => pt(midU - x, midW + y, elev), yMark + 0.035, F.endzone, F.centerLogoOutline, yMark + 0.020, F.markBorder);

  // Bold gold "VANDERBILT" lettering with black borders in both endzones, facing inward toward midfield.
  const word = "VANDERBILT";
  const wordSpan = word.length * F.wordCharW + (word.length - 1) * F.wordCharGap;
  const uNorth = (F.goalEnd + F.uEnd) / 2, uSouth = (F.uStart + F.goalStart) / 2;
  for (const [uCenter, s] of [[uNorth, 1], [uSouth, -1]] as const) {
    for (let i = 0; i < word.length; i++) {
      const ch = word[i]!;
      const x0 = -wordSpan / 2 + i * (F.wordCharW + F.wordCharGap);
      const polys = (LETTER_POLYS[ch] ?? []).map((poly) =>
        poly.map(([lx, ly]): readonly [number, number] => [x0 + lx * F.wordCharW, (ly - 0.5) * F.wordCharH]),
      );
      addConvexPolys(detail, polys, (x, y, elev) => pt(uCenter + s * y, midW + s * x, elev), yMark + 0.035, F.endzone, F.wordOutline, yMark + 0.020, F.markBorder);
    }
  }

  for (const [uLine, out] of [[F.uStart, -1], [F.uEnd, 1]] as const) addGoalpost(roofs, grid, uLine, out, midW, baseY);
}

/** Gold goalpost: a padded ground post behind the end line that bends forward into the middle of the crossbar, with an upright on each end. out is the side of the line it stands on. */
function addGoalpost(roofs: MeshData, grid: number, uLine: number, out: 1 | -1, midW: number, baseY: number): void {
  const at = (back: number, w: number, y: number): V => {
    const [x, z] = gridPoint(grid, uLine + out * back, midW + w);
    return [x, baseY + F.postY0 + y, z];
  };
  const [ax, az] = gridPoint(grid, 0, 1);
  const across: V = [ax, 0, az], half = F.crossbarW / 2, barY = F.crossbarH + F.postR, r = F.postR * 0.85; // src/modes/kick.ts bounces the ball off these
  const bend = Array.from({ length: F.neckSteps + 1 }, (_, i): V => {
    const a = (i / F.neckSteps) * (Math.PI / 2);
    return at(F.postBaseOut - F.neckBend * (1 - Math.cos(a)), 0, barY - F.neckBend * (1 - Math.sin(a)));
  });
  // Drawn in the layer that glows a little at night, so it stays gold after dark. That layer is never collided with, hence the second copy.
  for (const m of [roofs.accent ??= emptyMesh(), roofs.solid ??= emptyMesh()]) {
    tube(m, [at(F.postBaseOut, 0, F.postPadTop - 0.1), ...bend, at(0, 0, barY)], across, F.postR, F.goalPost);
    tube(m, [at(0, -half - r, barY), at(0, half + r, barY)], [0, 1, 0], F.postR, F.goalPost);
    for (const w of [-half, half]) tube(m, [at(0, w, barY), at(0, w, F.crossbarH + F.uprightH)], across, r, F.goalPost);
  }
  // The pad runs down past the south apron and the taller north patio step, so it stands on either.
  tube(roofs, [at(F.postBaseOut, 0, -F.postY0), at(F.postBaseOut, 0, F.postPadTop)], across, F.postPadR, F.postPad);
}

function grandstand(grid: number, baseY: number, side: "east" | "west") {
  const isEast = side === "east";
  const sign = isEast ? 1 : -1;
  const uInner0 = -600, uInner1 = isEast ? -490 : -488;
  const uOuter0 = isEast ? -610 : -606, uOuter1 = -482;
  const wInner = isEast ? -434.5 : -501.0;
  const topH = isEast ? B.eastTop : B.westTop;
  const wOuter = (s: number) => isEast
    ? -396.5 + 12.1 * Math.cos(s * Math.PI / 2)
    : -537.0 - 11.6 * Math.cos(s * Math.PI / 2);
  const tierY = (f: number) => B.innerWallH + (topH - B.innerWallH) * (0.85 * f + 0.15 * f * f);
  const soffitY = (f: number) => B.concourseTop + (topH - 0.55 - B.concourseTop) * ((f - B.concourseFrac) / (1 - B.concourseFrac));
  const seatAt = (s: number, f: number, y: number): V => {
    const t = (s + 1) / 2;
    const uI = uInner0 + (uInner1 - uInner0) * t;
    const uO = uOuter0 + (uOuter1 - uOuter0) * t;
    const u = uI + (uO - uI) * f;
    const w = wInner + (wOuter(s) - wInner) * f;
    const [x, z] = gridPoint(grid, u, w);
    return [x, baseY + y, z];
  };
  const aisles = Array.from({ length: B.aisleCount }, (_, i) => -0.68 + (1.36 * i) / (B.aisleCount - 1));
  return { isEast, sign, uOuter0, uOuter1, topH, tierY, soffitY, seatAt, aisles };
}

function addGrandstand(roofs: MeshData, grid: number, baseY: number, groundAt: (x: number, z: number) => number, side: "east" | "west"): void {
  const detail = roofs.detail ?? (roofs.detail = { positions: [], normals: [], uvs: [], colors: [], indices: [] });
  const { isEast, sign, uOuter0, uOuter1, topH, tierY, soffitY, seatAt, aisles } = grandstand(grid, baseY, side);
  const [fnx, fnz] = gridPoint(grid, 0, -sign);
  const fieldNormal: V = [fnx, 0, fnz];
  const up: V = [0, 1, 0];
  const inSkip = (u: number) =>
    (u >= B.gateGap[0] && u <= B.gateGap[1]) || B.towerZones.some(([uA, uB]) => u >= uA && u <= uB);
  const inTower = (u: number) => B.towerZones.some(([uA, uB]) => u >= uA && u <= uB);

  for (let i = 0; i < B.segments; i++) {
    const s0 = -1 + (2 * i) / B.segments;
    const s1 = -1 + (2 * (i + 1)) / B.segments;
    // cross(+u, +y) points -w (west). Field-facing normal is -w for East and +w for West.
    const iw0 = seatAt(s0, 0, -0.5), iw1 = seatAt(s1, 0, -0.5);
    const it0 = seatAt(s0, 0, B.innerWallH), it1 = seatAt(s1, 0, B.innerWallH);
    const nWest = cross(sub(iw1, iw0), up);
    const fieldSide: V = isEast ? nWest : [-nWest[0], 0, -nWest[2]];
    const outSide: V = [-fieldSide[0], 0, -fieldSide[2]];
    quad(roofs, iw0, iw1, it1, it0, fieldSide, B.concrete);

    for (let k = 0; k < B.tiers; k++) {
      const f0 = k / B.tiers, f1 = (k + 1) / B.tiers;
      const y0 = k === 0 ? B.innerWallH : tierY(f0);
      const y1 = tierY(f1);
      const r0 = seatAt(s0, f0, y0), r1 = seatAt(s1, f0, y0);
      const r2 = seatAt(s1, f0, y1), r3 = seatAt(s0, f0, y1);
      quad(roofs, r0, r1, r2, r3, fieldSide, B.soffit);
      const fn = f0 - 0.001; // pale nosing, so the rows read from field level
      quad(detail, seatAt(s0, fn, y1 - 0.26), seatAt(s1, fn, y1 - 0.26), seatAt(s1, fn, y1), seatAt(s0, fn, y1), fieldSide, B.stair);
      const t2 = seatAt(s1, f1, y1), t3 = seatAt(s0, f1, y1);
      quad(roofs, r3, r2, t2, t3, up, B.concrete);
      const fa = f0 + 0.22 * (f1 - f0), fb = f0 + 0.72 * (f1 - f0);
      quad(detail, seatAt(s0, fa, y1 + 0.025), seatAt(s1, fa, y1 + 0.025), seatAt(s1, fb, y1 + 0.025), seatAt(s0, fb, y1 + 0.025), up, isEast ? B.eastSeatStripe : B.treadStripe);
    }

    const ob0 = seatAt(s0, 1, topH - 0.55), ob1 = seatAt(s1, 1, topH - 0.55);
    const ot0 = seatAt(s0, 1, topH + B.topParapetH), ot1 = seatAt(s1, 1, topH + B.topParapetH);
    quad(roofs, ob0, ob1, ot1, ot0, outSide, B.concrete);
    const fPar = 1 - B.topParapetThick / 45;
    const itop0 = seatAt(s0, fPar, topH + B.topParapetH), itop1 = seatAt(s1, fPar, topH + B.topParapetH);
    const ibase0 = seatAt(s0, fPar, topH), ibase1 = seatAt(s1, fPar, topH);
    quad(roofs, ot0, ot1, itop1, itop0, up, B.treadStripe);
    quad(roofs, ibase0, ibase1, itop1, itop0, fieldSide, B.concrete);

    const sf0 = seatAt(s0, B.concourseFrac, B.concourseTop), sf1 = seatAt(s1, B.concourseFrac, B.concourseTop);
    const soffN = cross(sub(ob1, ob0), sub(sf0, ob0));
    quad(roofs, ob0, ob1, sf1, sf0, soffN[1] > 0 ? [-soffN[0], -soffN[1], -soffN[2]] : soffN, B.soffit);

    const cw0 = seatAt(s0, B.concourseFrac, -4.5), cw1 = seatAt(s1, B.concourseFrac, -4.5);
    quad(roofs, cw0, cw1, sf1, sf0, outSide, isEast ? B.concrete : B.stair);

    // West side exposed steel X-bracing & horizontal chords placed directly between vertex columns.
    const u0 = uOuter0 + (uOuter1 - uOuter0) * ((s0 + 1) / 2);
    const u1 = uOuter0 + (uOuter1 - uOuter0) * ((s1 + 1) / 2);
    if (!isEast && !inSkip(u0) && !inSkip(u1)) {
      const a0 = seatAt(s0, 0.96, 0), a1 = seatAt(s1, 0.96, 0);
      const y0 = groundAt(a0[0], a0[2]) + 1.0, y1 = groundAt(a1[0], a1[2]) + 1.0;
      const h0 = baseY + soffitY(0.96) - 0.55, h1 = baseY + soffitY(0.96) - 0.55;
      const m0 = (y0 + h0) / 2, m1 = (y1 + h1) / 2;
      strut(roofs, [a0[0], m0, a0[2]], [a1[0], m1, a1[2]], B.braceRadius * 0.9, B.steel);
      strut(roofs, [a0[0], h0, a0[2]], [a1[0], h1, a1[2]], B.braceRadius * 0.9, B.steel);
      strut(roofs, [a0[0], y0, a0[2]], [a1[0], m1, a1[2]], B.braceRadius, B.steel);
      strut(roofs, [a1[0], y1, a1[2]], [a0[0], m0, a0[2]], B.braceRadius, B.steel);
      strut(roofs, [a0[0], m0, a0[2]], [a1[0], h1, a1[2]], B.braceRadius, B.steel);
      strut(roofs, [a1[0], m1, a1[2]], [a0[0], h0, a0[2]], B.braceRadius, B.steel);
    }
  }

  // Outer perimeter structural columns and raker struts placed at segment vertices so bracing meets joints.
  for (let i = 0; i <= B.segments; i++) {
    const s = -1 + (2 * i) / B.segments;
    const uCol = uOuter0 + (uOuter1 - uOuter0) * ((s + 1) / 2);
    if (!isEast && (inTower(uCol) || (uCol > -557.5 && uCol < -552.5))) continue;
    const pBot = seatAt(s, 0.96, 0);
    const gCol = groundAt(pBot[0], pBot[2]);
    const yFoot = Math.min(gCol - 0.8, baseY - 0.6);
    const pTop = seatAt(s, 0.96, soffitY(0.96) - 0.15);
    const colTone = isEast ? B.concrete : B.steel;
    strut(roofs, [pBot[0], yFoot, pBot[2]], pTop, B.strutRadius, colTone);
    const rBot = seatAt(s, B.concourseFrac, 0);
    strut(roofs, [rBot[0], Math.min(groundAt(rBot[0], rBot[2]) - 0.5, baseY), rBot[2]], pTop, B.strutRadius * 0.85, colTone);
  }

  // Close the north and south ends of the curved bowl so no hollow underside shows.
  for (const sEnd of [-1, 1]) {
    const [nx, nz] = gridPoint(grid, sEnd, 0);
    const endNormal: V = [nx, 0, nz];
    for (let k = 0; k < B.tiers; k++) {
      const f0 = k / B.tiers, f1 = (k + 1) / B.tiers;
      const yTop = tierY(f1);
      const yLow = f0 < B.concourseFrac ? -1.5 : soffitY(f0);
      const yLow1 = f1 < B.concourseFrac ? -1.5 : soffitY(f1);
      quad(roofs, seatAt(sEnd, f0, yLow), seatAt(sEnd, f1, yLow1), seatAt(sEnd, f1, yTop), seatAt(sEnd, f0, yTop), endNormal, B.soffit);
    }
  }

  // Radial stair aisles and mid-bowl vomitory portals.
  addAisleSteps(roofs, seatAt, aisles, B.aisleWidth / 110,
    Array.from({ length: B.tiers }, (_, k) => tierY((k + 1) / B.tiers)), F.y0 + F.h, isEast ? 48 : 46);
  for (const sCenter of aisles) {
    const ds = B.aisleWidth / 120;
    for (let k = 0; k < B.tiers; k++) {
      const f0 = k / B.tiers, f1 = (k + 1) / B.tiers;
      const y1 = tierY(f1) + 0.045;
      quad(detail, seatAt(sCenter - ds, f0, y1), seatAt(sCenter + ds, f0, y1), seatAt(sCenter + ds, f1, y1), seatAt(sCenter - ds, f1, y1), up, B.stair);
    }
    const dsP = B.portalWidth / 120;
    const fP = B.portalTier, yP0 = tierY(fP) - 0.05, yP1 = yP0 + B.portalHeight;
    const pA = seatAt(sCenter - dsP, fP + 0.01, yP0), pB = seatAt(sCenter + dsP, fP + 0.01, yP0);
    const pC = seatAt(sCenter + dsP, fP + 0.01, yP1), pD = seatAt(sCenter - dsP, fP + 0.01, yP1);
    face(detail, [pA, pB, pC, pD], fieldNormal, B.portalDark);
    const pTopB = seatAt(sCenter + dsP, fP + 0.06, yP1), pTopA = seatAt(sCenter - dsP, fP + 0.06, yP1);
    face(roofs, [pD, pC, pTopB, pTopA], up, B.concrete);
  }

  // West Natchez Trace perimeter brick piers, low brick kneewall, and black wrought-iron fence (clipped cleanly to towers & Gate G).
  if (!isEast) {
    const uToS = (u: number) => Math.max(-1, Math.min(1, (2 * (u - uOuter0)) / (uOuter1 - uOuter0) - 1));
    const fenceSpans: readonly [number, number][] = [
      [-604.0, B.towerZones[0]![0]],
      [B.towerZones[0]![1], B.gateGap[0]],
      [B.gateGap[1], B.towerZones[1]![0]],
      [B.towerZones[1]![1], -485.0],
    ];
    for (const [uA, uB] of fenceSpans) {
      const segCount = Math.max(1, Math.round((uB - uA) / B.pierSpacing));
      for (let i = 0; i < segCount; i++) {
        const s0 = uToS(uA + ((uB - uA) * i) / segCount);
        const s1 = uToS(uA + ((uB - uA) * (i + 1)) / segCount);
        const p0 = seatAt(s0, 1.005, 0), p1 = seatAt(s1, 1.005, 0);
        const dx = p1[0] - p0[0], dz = p1[2] - p0[2], segLen = Math.hypot(dx, dz);
        const mx = (p0[0] + p1[0]) / 2, mz = (p0[2] + p1[2]) / 2;
        const segYaw = Math.atan2(dx, dz);
        const g = groundAt(mx, mz);
        addBox(roofs, mx, g - 1.1, mz, 0.45, B.wallH + 1.1, segLen, segYaw, B.brick);
        addBox(roofs, mx, g + B.wallH, mz, 0.55, 0.14, segLen, segYaw, B.cap);
        addBox(roofs, mx, g + B.wallH + B.fenceH - 0.08, mz, 0.08, 0.08, segLen, segYaw, B.iron);
        const pickets = Math.max(2, Math.floor(segLen / B.picketSpacing));
        for (let j = 1; j < pickets; j++) {
          const f = j / pickets;
          addBox(detail, p0[0] + dx * f, g + B.wallH + 0.14, p0[2] + dz * f, 0.04, B.fenceH - 0.22, 0.04, segYaw, B.iron);
        }
        for (const p of i === 0 ? [p0, p1] : [p1]) {
          const gp = groundAt(p[0], p[2]);
          addBox(roofs, p[0], gp - 1.1, p[2], B.pierSize, B.pierH + 1.1, B.pierSize, segYaw, B.brick);
          addBox(roofs, p[0], gp + B.pierH, p[2], B.pierSize + 0.14, 0.16, B.pierSize + 0.14, segYaw, B.cap);
        }
      }
    }
  }
}

/**
 * Steps in the aisles of a bank of seats, from the field apron to the top row. Each tier is a riser of over a meter, far above a player's
 * step, so without these the stands could be seen but not climbed. seatAt places a point s along the bank, f of the way up it (below 0
 * is in front of the wall) at a height; tops[k] is the height of tier k's floor.
 */
function addAisleSteps(roofs: MeshData, seatAt: (s: number, f: number, y: number) => V, aisles: readonly number[], half: number, tops: readonly number[], apron: number, depth: number): void {
  const { rise, run } = B.aisleStep, tiers = tops.length, up: V = [0, 1, 0];
  for (const s of aisles) for (let k = 0; k < tiers; k++) {
    const low = k === 0 ? apron : tops[k - 1]!, n = Math.ceil((tops[k]! - low) / rise), head = k / tiers; // the riser of tier k
    const going = Math.min(run, k === 0 ? run : (depth / tiers) * 0.8 / (n - 1)) / depth;
    const toField = sub(seatAt(s, head - 0.1, 0), seatAt(s, head, 0)), toSide = sub(seatAt(s + half, head, 0), seatAt(s, head, 0));
    for (let j = 1; j < n; j++) {
      const y = low + (tops[k]! - low) * j / n, f0 = head - going * (n - j), f1 = head;
      const a = (side: number, f: number, h: number): V => seatAt(s + side * half, f, h);
      quad(roofs, a(-1, f0, low - 0.05), a(1, f0, low - 0.05), a(1, f0, y), a(-1, f0, y), toField, B.stair);
      quad(roofs, a(-1, f0, y), a(1, f0, y), a(1, f0 + going, y), a(-1, f0 + going, y), up, B.stair);
      for (const side of [-1, 1]) quad(roofs, a(side, f0, low - 0.05), a(side, f1, low - 0.05), a(side, f1, y), a(side, f0, y), [toSide[0] * side, 0, toSide[2] * side], B.soffit);
    }
  }
}

function southBowl(grid: number, baseY: number) {
  const seatAt = (t: number, f: number, y: number): V => {
    const curve = Math.pow(Math.max(0, t - 0.62) / 0.38, 1.45);
    const w = (-496.0 + 60.5 * t) + ((-502.0 + 78.0 * t) - (-496.0 + 60.5 * t)) * f;
    const uI = -608.0 + 7.5 * curve;
    const uO = -626.8 + 13.5 * curve;
    const u = uI + (uO - uI) * f;
    const [x, z] = gridPoint(grid, u, w);
    return [x, baseY + y, z];
  };
  const tierY = (f: number) => 2.2 + (B.southTop - 2.2) * (0.88 * f + 0.12 * f * f);

  return { seatAt, tierY, aisles: [0.22, 0.45, 0.68, 0.88] };
}

/** Build the 2025 South End Zone curved concrete and dark-bleacher horseshoe seating bowl (sweeping into SE corner). */
function addSouthBowl(roofs: MeshData, grid: number, baseY: number): void {
  const detail = roofs.detail ?? (roofs.detail = { positions: [], normals: [], uvs: [], colors: [], indices: [] });
  const segs = 12;
  const up: V = [0, 1, 0];
  const southDark = [0.33, 0.34, 0.37, 1] as const;
  const [ux, uz] = gridPoint(grid, 1, 0);
  const { seatAt, tierY, aisles } = southBowl(grid, baseY);
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs, t1 = (i + 1) / segs;
    const iw0 = seatAt(t0, 0, -0.4), iw1 = seatAt(t1, 0, -0.4);
    const it0 = seatAt(t0, 0, 2.2), it1 = seatAt(t1, 0, 2.2);
    const inward = cross(sub(it0, iw0), sub(iw1, iw0));
    const nIn: V = inward[0] * ux + inward[2] * uz > 0
      ? inward
      : [-inward[0], -inward[1], -inward[2]];
    quad(roofs, iw0, iw1, it1, it0, nIn, southDark);

    for (let k = 0; k < B.southTiers; k++) {
      const f0 = k / B.southTiers, f1 = (k + 1) / B.southTiers;
      const y0 = k === 0 ? 2.2 : tierY(f0), y1 = tierY(f1);
      const r0 = seatAt(t0, f0, y0), r1 = seatAt(t1, f0, y0);
      const r2 = seatAt(t1, f0, y1), r3 = seatAt(t0, f0, y1);
      quad(roofs, r0, r1, r2, r3, nIn, southDark);
      // Pale concrete nosing on each riser, so the rows read from field level, where only the risers show.
      const fn = f0 - 0.0025;
      quad(detail, seatAt(t0, fn, y1 - 0.24), seatAt(t1, fn, y1 - 0.24), seatAt(t1, fn, y1), seatAt(t0, fn, y1), nIn, B.concrete);
      const p2 = seatAt(t1, f1, y1), p3 = seatAt(t0, f1, y1);
      quad(roofs, r3, r2, p2, p3, up, B.concrete);
      const fa = f0 + 0.2 * (f1 - f0), fb = f0 + 0.72 * (f1 - f0);
      quad(detail, seatAt(t0, fa, y1 + 0.025), seatAt(t1, fa, y1 + 0.025), seatAt(t1, fb, y1 + 0.025), seatAt(t0, fb, y1 + 0.025), up, B.treadStripe);
    }
    // Close back top edge against South End Zone club wall.
    const bw0 = seatAt(t0, 1, 0), bw1 = seatAt(t1, 1, 0);
    const bt0 = seatAt(t0, 1, B.southTop), bt1 = seatAt(t1, 1, B.southTop);
    quad(roofs, bw0, bw1, bt1, bt0, [-nIn[0], 0, -nIn[2]], southDark);
  }

  for (const tAisle of aisles) {
    const dt = 0.014;
    for (let k = 0; k < B.southTiers; k++) {
      const f0 = k / B.southTiers, f1 = (k + 1) / B.southTiers;
      const y1 = tierY(f1) + 0.045;
      quad(detail, seatAt(tAisle - dt, f0, y1), seatAt(tAisle + dt, f0, y1), seatAt(tAisle + dt, f1, y1), seatAt(tAisle - dt, f1, y1), up, B.stair);
      const fr = f0 - 0.005, yr = k === 0 ? 2.2 : tierY(f0); // the aisle carries on down the riser
      quad(detail, seatAt(tAisle - dt, fr, yr), seatAt(tAisle + dt, fr, yr), seatAt(tAisle + dt, fr, y1), seatAt(tAisle - dt, fr, y1), [ux, 0, uz], B.stair);
    }
  }
  addAisleSteps(roofs, seatAt, aisles, 0.012, Array.from({ length: B.southTiers }, (_, k) => tierY((k + 1) / B.southTiers)), F.y0 + F.h, 18.8);
  for (const tEnd of [0, 1]) {
    const [wx, wz] = gridPoint(grid, 0, tEnd === 0 ? -1 : 1);
    for (let k = 0; k < B.southTiers; k++) {
      const f0 = k / B.southTiers, f1 = (k + 1) / B.southTiers;
      quad(roofs, seatAt(tEnd, f0, -0.4), seatAt(tEnd, f1, -0.4), seatAt(tEnd, f1, tierY(f1)), seatAt(tEnd, f0, tierY(f1)), [wx, 0, wz], B.soffit);
    }
  }
}

/** Build FirstBank Stadium's curved grandstands, South End Zone seating bowl, Natchez Trace fence, and Dudley Field markings. */
export function addStadiumBowl(roofs: MeshData, grid: number, baseY: number, groundAt: (x: number, z: number) => number): void {
  addFieldDetails(roofs, grid, baseY);
  addGrandstand(roofs, grid, baseY, groundAt, "east");
  addGrandstand(roofs, grid, baseY, groundAt, "west");
  addSouthBowl(roofs, grid, baseY);
}

export interface StadiumSeat {
  x: number; y: number; z: number; yaw: number;
  stand: "east" | "west" | "south"; tier: number; along: number; visitor: boolean;
}

/** Feet on the seat stripes. Along runs south to north on the sides and west to east behind the goal. */
export function* stadiumSeatRows(): Generator<StadiumSeat[]> {
  const C = CONFIG.football.crowd, limits = C.limits, grid = CONFIG.fieldGoal.grid, baseY = CONFIG.fieldGoal.turfY - F.y0 - F.h;
  for (const stand of ["east", "west", "south"] as const) {
    const south = stand === "south", tiers = south ? B.southTiers : B.tiers;
    const { seatAt, tierY, aisles } = south ? southBowl(grid, baseY) : grandstand(grid, baseY, stand);
    for (let tier = 0; tier < tiers; tier++) {
      const seats: StadiumSeat[] = [];
      const f = (tier + C.rowInset) / tiers, height = tierY((tier + 1) / tiers) + 0.025;
      const first = seatAt(south ? 0 : -1, f, height), last = seatAt(1, f, height);
      const length = toGrid(grid, last[0] - first[0], last[2] - first[2])[south ? 1 : 0];
      const n = Math.floor(length / C.spacing);
      const portal = tier / tiers <= B.portalTier + 0.06 && (tier + 1) / tiers >= B.portalTier;
      const half = south ? 0.014 : portal ? B.portalWidth / 120 : B.aisleWidth / 110;
      for (let i = 0; i < n; i++) {
        const along = (i + 0.5) / n, s = south ? along : 2 * along - 1;
        if (aisles.some((a) => Math.abs(s - a) < half + C.aisleClear * (south ? 1 : 2) / length)) continue;
        const [x, y, z] = seatAt(s, f, height), [u, w] = toGrid(grid, x, z);
        if (Math.min(along, 1 - along) * length < C.aisleClear || w < limits.westW || u < limits.southU ||
          (stand === "west" && u < limits.westU) || (stand === "east" && u < limits.eastU) ||
          (south && (w < limits.southW[0] || w > limits.southW[1]))) continue;
        const du = (F.goalStart + F.goalEnd) / 2 - u, dw = (F.wWest + F.wEast) / 2 - w;
        const yaw = grid * Math.PI / 180 + Math.atan2(dw, du);
        seats.push({ x, y, z, yaw, stand, tier, along, visitor: stand === "east" && s < aisles[0]! });
      }
      yield seats;
    }
  }
}

export function stadiumSeats(): StadiumSeat[] { return Array.from(stadiumSeatRows()).flat(); }
