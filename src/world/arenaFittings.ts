// Everything in an arena but its stands: the raised court and its goals, tables and benches, the corner towers, the scoreboard,
// roof steel, lights, banners and the press gallery over the top tier. Sizes come from the building's data and the photos behind it.
import { chords, RIM_X, type ArenaSpec, type P3 } from "../../shared/arena";
import { CONFIG } from "../core/config";
import { gridSeat } from "../props/furnitureSeats";
import type { ArenaPen, Rgba } from "./arenaPen";
import { COURT_PRINT } from "./arenaPrint";
import type { MeshData } from "./buildingGeometry";
import type { InteriorStorey } from "./interiorParts";

const A = CONFIG.arena, C = A.colors;
type Hall = NonNullable<ArenaSpec["hall"]>;
const DOWN: P3 = [0, 0, -1], UP: P3 = [0, 0, 1];

/** A folding chair in the open, facing (fx, 0). */
function chair(pen: ArenaPen, spec: ArenaSpec, layer: InteriorStorey, x: number, y: number, z: number, fx: number, fy: number): void {
  const m = layer.detail, w = 0.23;
  const box = (a0: number, a1: number, b0: number, b1: number, z0: number, z1: number): void => { // a across, b toward the way it faces
    const xs = [a0 * fy + b0 * fx, a1 * fy + b1 * fx], ys = [b0 * fy + a0 * fx, b1 * fy + a1 * fx];
    pen.box(m, x + Math.min(...xs), x + Math.max(...xs), y + Math.min(...ys), y + Math.max(...ys), z + z0, z + z1, C.chair);
  };
  box(-w, w, -0.2, 0.22, 0.41, 0.47);
  box(-w, w, -0.25, -0.2, 0.5, 0.88);
  for (const a of [-w, w - 0.03]) { box(a, a + 0.03, -0.24, -0.21, 0, 0.5); box(a, a + 0.03, 0.18, 0.21, 0, 0.42); }
  layer.seats!.push(gridSeat(pen.grid, spec.centre[0] + x, spec.centre[1] + y, z + spec.floor, fx, fy, 0.47));
}

/** Goal at the east (e 1) or west (e -1) end: padded base, arms, glass board, ring and shot clock. The net is the one the basketball game swings (src/world/basketballHoops.ts). */
function goal(pen: ArenaPen, layer: InteriorStorey, e: number): void {
  const { solid, detail } = layer, rim = RIM_X, R = 0.2366, board = rim + R + 0.151; // the ring and glass a ball meets: CONFIG.basketball.hoop
  const box = (m: MeshData, a: number, b: number, y0: number, y1: number, z0: number, z1: number, c: Rgba): void => pen.box(m, Math.min(e * a, e * b), Math.max(e * a, e * b), y0, y1, z0, z1, c);
  box(solid, 16.2, 18.1, -0.55, 0.55, 0, 0.95, C.black);
  box(solid, 16.25, 16.85, -0.4, 0.4, 0.95, 2.25, C.black);
  for (const y of [-0.22, 0.22]) {
    pen.beam(detail, [e * 16.9, y, 2.1], [e * (board + 0.35), y * 1.4, 3.35], 0.14, 0.18, C.black);
    pen.beam(detail, [e * 17.4, y, 0.95], [e * (board + 1.3), y, 2.95], 0.1, 0.12, C.black);
  }
  // Clear glass with a white edge: strips only, so the crowd shows through.
  const bar = (y0: number, y1: number, z0: number, z1: number, c: Rgba, x = board): void => box(detail, x, x + 0.03, y0, y1, z0, z1, c);
  const W = 0.915, lo = 2.9, hi = 3.97;
  for (const [y0, y1, z0, z1] of [[-W, W, lo, lo + 0.05], [-W, W, hi - 0.05, hi], [-W, -W + 0.05, lo, hi], [W - 0.05, W, lo, hi], [-0.3, 0.3, 3.05, 3.1], [-0.3, 0.3, 3.45, 3.5], [-0.3, -0.25, 3.05, 3.5], [0.25, 0.3, 3.05, 3.5]] as const) bar(y0, y1, z0, z1, C.spot);
  box(detail, board + 0.04, board + 0.12, -W - 0.03, W + 0.03, lo - 0.08, lo, C.black);
  box(detail, board + 0.03, board + 0.4, -0.18, 0.18, 2.98, 3.2, C.black);
  const ring = (i: number, r: number, z: number): P3 => [e * rim + Math.cos((i * Math.PI) / 8) * r, Math.sin((i * Math.PI) / 8) * r, z];
  for (let i = 0; i < 16; i++) {
    pen.beam(detail, ring(i, R, 3.05), ring(i + 1, R, 3.05), 0.025, 0.025, C.orange);
  }
  box(detail, rim + R, board, -0.06, 0.06, 3.0, 3.06, C.orange);
  for (const s of [1, -1]) { // the V on the padding, read from either side
    const y = s * 0.57, half = s * 0.42;
    pen.hang("flagBlack", [e * 17.15 + half, y, 0.8], [e * 17.15 - half, y, 0.8], 0.6);
  }
  // Shot clock: read from the floor, and from the seats behind.
  box(detail, board + 0.05, board + 0.3, -0.3, 0.3, 4.05, 4.62, C.black);
  const x = e * (board + 0.03), back = e * (board + 0.32);
  pen.hang("clock", [x, -0.27 * e, 4.6], [x, 0.27 * e, 4.6], 0.53);
  pen.hang("clock", [back, 0.27 * e, 4.6], [back, -0.27 * e, 4.6], 0.53);
}

function court(pen: ArenaPen, spec: ArenaSpec, hall: Hall, layer: InteriorStorey, walk: MeshData): void {
  const { solid, detail, glow } = layer, [W, H] = hall.wood, pit = hall.pit, far = H + hall.pitWidth;
  pen.box(solid, -W, W, -H, H, pit - 0.2, -0.015, C.wood);
  pen.art("court", [COURT_PRINT.x, COURT_PRINT.y, 0], [-COURT_PRINT.x, COURT_PRINT.y, 0], [-COURT_PRINT.x, -COURT_PRINT.y, 0], [COURT_PRINT.x, -COURT_PRINT.y, 0], UP, [0, 1], 0.95);
  const wall = hall.towers[0] ? Math.abs(hall.towers[0].corner[0]) : W, side = hall.towers[0] ? Math.abs(hall.towers[0].corner[1]) : H;
  for (const y of [-1, 1]) {
    const span = (a: number, b: number): [number, number] => [Math.min(y * a, y * b), Math.max(y * a, y * b)];
    pen.box(solid, -wall, wall, ...span(H, side + 4), pit - 0.2, pit, C.tread);
    for (const x of [-1, 1]) pen.box(solid, Math.min(x * wall, x * W), Math.max(x * wall, x * W), ...span(H, side), pit, -0.015, C.wood);
    // Steps up from the aisle at the foot of the stands.
    for (const x of hall.steps) {
      const x0 = x - 0.65, x1 = x + 0.65, n = 5;
      pen.face(walk, [[x0, y * far, pit], [x1, y * far, pit], [x1, y * H, 0], [x0, y * H, 0]], UP, C.tread);
      for (const s of [x0, x1]) pen.barrier(walk, [s, y * far, pit], [s, y * H, pit], pit, 0);
      for (let i = 0; i < n; i++) {
        const a = H + (hall.pitWidth * i) / n, b = H + (hall.pitWidth * (i + 1)) / n, z = pit * ((i + 0.5) / n);
        pen.box(detail, x0, x1, ...span(a, b), pit, z, C.riser);
        pen.box(detail, x0, x1, ...span(b - 0.06, b), z, z + 0.012, C.nosing);
      }
    }
  }
  for (const e of [1, -1]) {
    goal(pen, layer, e);
    // Team benches along the baselines, either side of the goal.
    for (const y0 of [-11.6, 2.4]) for (let i = 0; i < 13; i++) chair(pen, spec, layer, e * 18.7, y0 + i * 0.72, 0, -e, 0);
    // Lit tables at the student corners.
    const a = e * 9.9, b = e * 13.1;
    pen.box(solid, Math.min(a, b), Math.max(a, b), 12.0, 12.6, 0, 0.95, C.black);
    pen.hang("table", [Math.max(a, b), 11.97, 0.9], [Math.min(a, b), 11.97, 0.9], 0.75);
  }
  // Scorers and press, sunk behind the north edge of the floor.
  const table = (x0: number, x1: number, y: number): void => {
    const s = Math.sign(y), y0 = Math.min(y, y + s * 0.55), y1 = Math.max(y, y + s * 0.55);
    pen.box(solid, x0, x1, y0, y1, pit + 0.68, pit + 0.76, C.panel);
    pen.box(solid, x0, x1, Math.min(y, y + s * 0.05), Math.max(y, y + s * 0.05), pit, 0.1, C.black);
    for (let x = x0 + 0.5, i = 0; x < x1 - 0.3; x += 1.05, i++) {
      chair(pen, spec, layer, x, y + s * 0.85, pit, 0, -s);
      if (i % 3 === 1) continue;
      pen.box(detail, x - 0.2, x + 0.2, y0 + 0.24, y0 + 0.27, pit + 0.78, pit + 1.04, C.black);
      const back = y + s * 0.29;
      pen.face(glow, [[x - 0.18, back, pit + 0.8], [x + 0.18, back, pit + 0.8], [x + 0.18, back, pit + 1.02], [x - 0.18, back, pit + 1.02]], [0, s, 0], [0.35, 0.5, 0.72, 1]);
    }
  };
  table(-6.6, 6.6, -(H + 0.08));
  table(-10.4, -4.2, H + 0.08);
}

function towers(pen: ArenaPen, hall: Hall, layer: InteriorStorey, walk: MeshData): void {
  const { detail, glow } = layer;
  for (const t of hall.towers) {
    const [cx, cy] = t.corner, sx = Math.sign(cx), sy = Math.sign(cy);
    // Each face: its reader looks away from the court, and `outer` is the way it runs from the corner.
    const faces = [
      { length: t.faces[0], outer: [sx, 0] as const, look: [0, sy] as const, door: undefined },
      { length: t.faces[1], outer: [0, sy] as const, look: [sx, 0] as const, door: t.door },
    ];
    faces.forEach(({ length, outer, look, door }, n) => {
      const toward: P3 = [-look[0], -look[1], 0];
      const outerRight = -look[1] * outer[0] + look[0] * outer[1] > 0;
      const p = (a: number, z: number, out = 0): P3 => [cx + outer[0] * a + toward[0] * out, cy + outer[1] * a + toward[1] * out, z];
      const panel = (a: number, b: number, z0: number, z1: number, c: Rgba, out = 0): void => pen.face(detail, [p(a, z0, out), p(b, z0, out), p(b, z1, out), p(a, z1, out)], toward, c);
      const solidPanel = (a: number, b: number, z0: number, z1: number): void => { panel(a, b, z0, z1, C.black); pen.barrier(walk, p(a, z0), p(b, z0), z1); };
      const base = hall.pit;
      if (door) {
        solidPanel(0, door.from, base, hall.roof);
        solidPanel(door.to, length, base, hall.roof);
        solidPanel(door.from, door.to, base, door.z);
        solidPanel(door.from, door.to, door.z + door.height, hall.roof);
      } else solidPanel(0, length, base, hall.roof);
      const block = (a: number, b: number, z0: number, z1: number, out: number, c: Rgba): void => {
        const q = p(a, z0), r = p(b, z0, out);
        pen.box(detail, Math.min(q[0], r[0]), Math.max(q[0], r[0]), Math.min(q[1], r[1]), Math.max(q[1], r[1]), z0, z1, c);
      };
      /** Art laid from a to b along the face, the right way round for the reader. */
      const art = (name: string, a: number, b: number, zTop: number, height: number, out: number, part?: readonly [number, number], tint = 1): void => {
        const [l, r] = outerRight ? [a, b] : [b, a];
        pen.hang(name, p(l, zTop, out), p(r, zTop, out), height, false, tint, part);
      };
      block(0, length, 3.0, 3.18, 0.22, C.panel);
      // Video board on the baseline face, score on the sideline one, meeting at the corner.
      const wide = n === 0 ? 6.1 : 2.7;
      block(-0.35, wide + 0.1, 3.45, 6.85, 0.35, C.black);
      art(n === 0 ? "screen" : "score", -0.25, wide, 6.75, 3.2, 0.38);
      // The big gold V folds over the corner, half on each face.
      const high = 9.2, half = (high * 1.4) / 2;
      art("vee", 0, half, 16.8, high, 0.05, outerRight ? [0.5, 1] : [0, 0.5], 0.6);
      art("star", 1.2, 2.7, 2.5, 1.5, 0.05, undefined, 0.8);
      if (t.crown) { // The top flares out over the V. The two faces meet in a miter at the corner.
        const { from, wide, to, out } = hall.crown, end = t.crown[n]!;
        pen.face(detail, [p(0, from), p(end, from), p(end, wide, out), p(-out, wide, out)], [toward[0], toward[1], -1], C.panel);
        panel(-out, end, wide, to, C.panel, out);
        pen.face(detail, [p(0, to), p(end, to), p(end, to, out), p(-out, to, out)], UP, C.panel);
        pen.face(detail, [p(end, from), p(end, wide, out), p(end, to, out), p(end, to)], [outer[0], outer[1], 0], C.panel);
      }
      if (!t.windows) return;
      const at = n === 0 ? 6.9 : 7.2;
      for (const z of [8.6, 13.2]) {
        block(at - 0.25, at + 1.75, z - 0.25, z + 2.35, 0.14, C.plaster);
        pen.face(glow, [p(at, z, 0.16), p(at + 1.5, z, 0.16), p(at + 1.5, z + 2.1, 0.16), p(at, z + 2.1, 0.16)], toward, [0.6, 0.5, 0.34, 1]);
        for (const a of [0, 0.7, 1.4]) block(at + a, at + a + 0.1, z, z + 2.1, 0.2, C.armrest);
        for (const h of [0, 0.9, 2.0]) block(at, at + 1.5, z + h, z + h + 0.1, 0.19, C.armrest);
        block(at - 0.25, at + 1.75, z + 0.85, z + 0.92, 0.5, C.rail);
        block(at - 0.25, at + 1.75, z - 0.3, z - 0.2, 0.55, C.panel);
        for (let a = at - 0.25; a <= at + 1.76; a += 0.25) block(a, a + 0.03, z - 0.2, z + 0.85, 0.5, C.rail);
      }
    });
  }
}

/** Corners of a square with its corners cut off, going round. */
const octagon = (half: number, cut: number): [number, number][] => [
  [-half + cut, -half], [half - cut, -half], [half, -half + cut], [half, half - cut], [half - cut, half], [-half + cut, half], [-half, half - cut], [-half, -half + cut],
];

function scoreboard(pen: ArenaPen, hall: Hall, layer: InteriorStorey): void {
  const { detail } = layer;
  const ring = (h0: number, h1: number, c0: number, c1: number, z0: number, z1: number, color: Rgba): void => {
    const lo = octagon(h0, c0), hi = octagon(h1, c1);
    lo.forEach((a, i) => {
      const b = lo[(i + 1) % 8]!, c = hi[(i + 1) % 8]!, d = hi[i]!;
      pen.face(detail, [[...a, z0], [...b, z0], [...c, z1], [...d, z1]], [a[0] + b[0], a[1] + b[1], 0], color);
    });
  };
  const lid = (half: number, cut: number, z: number, toward: P3, color: Rgba): void => pen.face(detail, octagon(half, cut).map(([x, y]): P3 => [x, y, z]), toward, color);
  ring(2.75, 2.85, 0.6, 0.6, 8.15, 9.15, C.black);
  lid(2.75, 0.6, 8.15, DOWN, C.black);
  ring(2.95, 3.35, 0.65, 0.95, 9.3, 12.15, C.black);
  lid(2.95, 0.65, 9.3, DOWN, C.panel);
  ring(3.55, 3.75, 1.1, 1.1, 12.15, 13.2, C.black);
  lid(3.55, 1.1, 12.15, DOWN, C.panel);
  lid(3.75, 1.1, 13.2, UP, C.panel);
  for (const [nx, ny] of [[0, -1], [0, 1], [1, 0], [-1, 0]] as const) {
    const r = [ny, -nx] as const; // the reader's right
    const quad = (name: string, w: number, z1: number, d1: number, z0: number, d0: number): void => {
      const p = (s: number, d: number, z: number): P3 => [nx * d + r[0] * s, ny * d + r[1] * s, z];
      pen.art(name, p(-w / 2, d1, z1), p(w / 2, d1, z1), p(w / 2, d0, z0), p(-w / 2, d0, z0), [nx, ny, 0]);
    };
    quad(ny ? "headV" : "headC", 4.9, 13.12, 3.765, 12.25, 3.6);
    quad("screen", 4.55, 12.05, 3.37, 9.4, 2.99);
    quad("countdown", 4.1, 9.08, 2.87, 8.24, 2.78);
    const cx = (nx + r[0]) * 2.88, cy = (ny + r[1]) * 2.88; // the cut corner on the reader's right
    const along = [r[0] - nx, r[1] - ny] as const, k = 0.42;
    pen.hang("star", [cx - along[0] * k, cy - along[1] * k, 11.5], [cx + along[0] * k, cy + along[1] * k, 11.5], 1.25);
  }
  for (const x of [-2.4, 2.4]) for (const y of [-2.4, 2.4]) pen.beam(detail, [x, y, 13.2], [x * 0.8, y * 0.8, hall.truss.bottom], 0.05, 0.05, C.steel);
}

function roof(pen: ArenaPen, hall: Hall, layer: InteriorStorey): void {
  const { detail, glow } = layer, { bottom, top, bay, halfX, halfY, endHalfY, endX, reachX, reachY } = hall.truss;
  pen.face(detail, [[-halfX, -halfY, hall.roof], [halfX, -halfY, hall.roof], [halfX, halfY, hall.roof], [-halfX, halfY, hall.roof]], DOWN, C.deck);
  for (const e of [1, -1]) for (const [a, b, c] of [[halfX, reachX, C.deck], [reachX, endX, C.plaster]] as const)
    pen.face(detail, [[e * a, -endHalfY, hall.roof], [e * b, -endHalfY, hall.roof], [e * b, endHalfY, hall.roof], [e * a, endHalfY, hall.roof]], DOWN, c);
  const { z: low, from, to } = hall.ceiling;
  pen.face(detail, [[-halfX, from, low], [halfX, from, low], [halfX, to, low], [-halfX, to, low]], DOWN, C.plaster);
  pen.face(detail, [[-halfX, from, low], [halfX, from, low], [halfX, from, hall.roof], [-halfX, from, hall.roof]], [0, -1, 0], C.plaster);
  // A space frame: square bays below, and struts from every joint up to the middle of the bays over it.
  const frame = (x0: number, x1: number, y0: number, y1: number): void => {
    const nx = Math.round((x1 - x0) / bay), ny = Math.round((y1 - y0) / bay), dx = (x1 - x0) / nx, dy = (y1 - y0) / ny;
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
      const x = x0 + i * dx, y = y0 + j * dy;
      if (i < nx) pen.beam(detail, [x, y, bottom], [x + dx, y, bottom], 0.13, 0.13, C.truss);
      if (j < ny) pen.beam(detail, [x, y, bottom], [x, y + dy, bottom], 0.13, 0.13, C.truss);
      if (i === nx || j === ny) continue;
      const mid: P3 = [x + dx / 2, y + dy / 2, top];
      for (const [a, b] of [[0, 0], [dx, 0], [0, dy], [dx, dy]] as const) pen.beam(detail, [x + a, y + b, bottom], mid, 0.08, 0.08, C.truss);
      if (i < nx - 1) pen.beam(detail, mid, [mid[0] + dx, mid[1], top], 0.1, 0.1, C.truss);
      if (j < ny - 1) pen.beam(detail, mid, [mid[0], mid[1] + dy, top], 0.1, 0.1, C.truss);
    }
  };
  frame(-halfX, halfX, -reachY, reachY);
  for (const e of [1, -1]) frame(Math.min(e * halfX, e * reachX), Math.max(e * halfX, e * reachX), -endHalfY, endHalfY);

  const { y, z, count, half } = hall.spots;
  for (const s of [1, -1]) {
    pen.beam(detail, [-half, s * y, z + 0.4], [half, s * y, z + 0.4], 0.08, 0.08, C.rail);
    for (let i = 0; i < count; i++) {
      const x = -half + (2 * half * (i + 0.5)) / count;
      pen.box(detail, x - 0.3, x + 0.3, s * y - 0.3, s * y + 0.3, z, z + 0.52, C.rail);
      // The lens tips toward the court.
      const near = s * (y - 0.32);
      pen.face(glow, [[x - 0.28, near, z - 0.02], [x + 0.28, near, z - 0.02], [x + 0.28, near, z + 0.48], [x - 0.28, near, z + 0.48]], [0, -s, 0], C.spot);
      pen.face(glow, [[x - 0.28, s * y - 0.28, z - 0.02], [x + 0.28, s * y - 0.28, z - 0.02], [x + 0.28, s * y + 0.28, z - 0.02], [x - 0.28, s * y + 0.28, z - 0.02]], DOWN, C.spot);
    }
  }
  // Line arrays hang in a curve, the bottom boxes tucked back toward the court.
  for (const [x, sy, sz] of hall.speakers) {
    const s = Math.sign(sy) || 1;
    for (let i = 0; i < 10; i++) {
      const drop = i * 0.4, tuck = 0.012 * i * i;
      pen.box(detail, x - 0.6, x + 0.6, sy - s * tuck - 0.35, sy - s * tuck + 0.35, sz - drop - 0.37, sz - drop, C.panel);
    }
    pen.beam(detail, [x, sy, sz], [x, sy, bottom], 0.05, 0.05, C.rail);
  }
}

/** The press gallery: a curved balcony over the top tier. Photos show its front, rail, white back wall and lights from below. */
function gallery(pen: ArenaPen, spec: ArenaSpec, hall: Hall, layer: InteriorStorey, walk: MeshData): void {
  const { detail, glow } = layer, { front, bow, half, depth, z, ceiling, drop } = hall.gallery;
  const d = (s: number): number => front - bow * (s / half) ** 2;
  const at = (s: number, out: number, h: number): P3 => [s, -(d(s) + out), h];
  const south: P3 = [0, 1, 0], north: P3 = [0, -1, 0];
  const face = (m: MeshData, a: number, b: number, o0: number, z0: number, o1: number, z1: number, toward: P3, c: Rgba): void => pen.face(m, [at(a, o0, z0), at(b, o0, z0), at(b, o1, z1), at(a, o1, z1)], toward, c);
  const curve = chords({ bow: [bow, bow] }, [-half, half], A.chord);
  curve.forEach(([a, b], i) => {
    for (const m of [detail, walk]) face(m, a, b, 0, z, depth, z, UP, C.tread);
    face(detail, a, b, 0, z - 0.34, depth, z - 0.34, DOWN, C.plaster);
    // The front hangs below the floor, so the seats under it see its back and its edge.
    face(detail, a, b, 0, z - drop, 0, z + 0.55, south, C.black);
    face(detail, a, b, 0.12, z - drop, 0.12, z - 0.34, north, C.black);
    face(detail, a, b, 0, z - drop, 0.12, z - drop, DOWN, C.black);
    face(detail, a, b, 0, z + 0.55, 0.12, z + 0.55, UP, C.black);
    face(detail, a, b, 0.12, z, 0.12, z + 0.55, north, C.black);
    pen.barrier(walk, at(a, 0.06, z - 0.34), at(b, 0.06, z - 0.34), z + 1.15);
    pen.barrier(walk, at(a, depth, z - 0.34), at(b, depth, z - 0.34), ceiling);
    for (const h of [0.82, 1.08]) pen.beam(detail, at(a, 0.06, z + h), at(b, 0.06, z + h), 0.04, 0.04, C.steel);
    for (const s of [a, (a + b) / 2]) pen.beam(detail, at(s, 0.06, z + 0.55), at(s, 0.06, z + 1.08), 0.04, 0.04, C.steel);
    // Lit white wall with a gold and black line, as seen from the floor.
    face(glow, a, b, depth, z, depth, ceiling, south, C.galleryWall);
    face(detail, a, b, depth - 0.02, z + 1.55, depth - 0.02, z + 1.67, south, C.gold);
    face(detail, a, b, depth - 0.02, z + 1.47, depth - 0.02, z + 1.55, south, C.black);
    face(detail, a, b, depth + 0.1, z - 0.34, depth + 0.1, hall.roof, north, C.black);
    face(detail, a, b, 0, ceiling, depth + 0.1, ceiling, DOWN, C.plaster);
    face(detail, a, b, 0, ceiling, 0, hall.roof, south, C.plaster); // bulkhead up to the roof
    const mid = (a + b) / 2;
    face(glow, mid - 0.25, mid + 0.25, 1.4, ceiling - 0.02, 1.8, ceiling - 0.02, DOWN, C.spot);
    // Work counter along the rail.
    face(detail, a, b, 0.3, z + 0.76, 0.95, z + 0.76, UP, C.panel);
    face(detail, a, b, 0.95, z + 0.68, 0.95, z + 0.76, north, C.black);
    if (i && i < curve.length - 1) for (const q of [0.2, 0.5, 0.8]) {
      const [x, y] = at(a + (b - a) * q, 1.45, z);
      chair(pen, spec, layer, x, y, z, 0, 1);
    }
  });
}

export function addHall(pen: ArenaPen, spec: ArenaSpec, hall: Hall, floor: InteriorStorey, stands: InteriorStorey, walk: MeshData): void {
  court(pen, spec, hall, floor, walk);
  towers(pen, hall, stands, walk);
  scoreboard(pen, hall, stands);
  roof(pen, hall, stands);
  gallery(pen, spec, hall, stands, walk);
  for (const { from, to, z, dark, panels } of hall.walls) {
    const mid = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2] as const;
    const n: P3 = Math.abs(to[0] - from[0]) < 0.01 ? [-Math.sign(mid[0]), 0, 0] : [0, -Math.sign(mid[1]), 0];
    const rect = (q0: number, q1: number, z0: number, z1: number, out: number, c: Rgba): void => {
      const p = (q: number, h: number): P3 => [from[0] + (to[0] - from[0]) * q + n[0] * out, from[1] + (to[1] - from[1]) * q + n[1] * out, h];
      pen.face(stands.detail, [p(q0, z0), p(q1, z0), p(q1, z1), p(q0, z1)], n, c);
    };
    rect(0, 1, z[0], z[1], 0, dark ? C.black : C.plaster);
    pen.barrier(walk, [...from, z[0]], [...to, z[0]], z[1]);
    if (!panels) continue;
    // Black acoustic panels, two across and three up.
    const len = Math.hypot(to[0] - from[0], to[1] - from[1]), w = 1.5 / len, base = Math.max(z[0], 5) + 1.6;
    for (const i of [0, 1]) for (const j of [0, 1, 2]) rect(0.1 + i * (w + 0.2 / len), 0.1 + i * (w + 0.2 / len) + w, base + j * 2.1, base + j * 2.1 + 1.9, 0.04, C.black);
  }
  for (const s of hall.signs) pen.hang(s.art, s.tl, s.tr, s.height, s.both, s.tint);
}
