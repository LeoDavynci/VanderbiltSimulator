// Draws the raked stands of an arena from data (shared/arena.ts): rows, seats, aisles, balcony fronts, tunnels and back walls.
// What you see has no collision. You walk on smooth invisible slopes under it, so nobody snags on a step or gets wedged in a row.
import { chords, rowDepth, rowFloor, rowSpans, seatsAlong, sidePoint, type ArenaSpec, type ArenaTier, type P3 } from "../../shared/arena";
import { CONFIG } from "../core/config";
import { gridSeat, type FurnitureSeat } from "../props/furnitureSeats";
import { addHall } from "./arenaFittings";
import { ArenaPen, type Rgba } from "./arenaPen";
import { liveScreens } from "./arenaLive";
import { paintArena, PRINT_SIZE } from "./arenaPrint";
import { emptyMesh, type MeshData } from "./buildingGeometry";
import type { InteriorBuild, InteriorLight, InteriorStorey } from "./interiorParts";

const A = CONFIG.arena, C = A.colors;

export interface ArenaBuild { storeys: InteriorStorey[]; walk: MeshData; decals: InteriorBuild["decals"]; screens: InteriorBuild["screens"] }

const emptyLayer = (id: string): InteriorStorey => ({ id, y: 0, solid: emptyMesh(), detail: emptyMesh(), glass: emptyMesh(), glow: emptyMesh(), lights: [], seats: [] });

function addTier(pen: ArenaPen, t: ArenaTier, spec: ArenaSpec, layer: InteriorStorey, walk: MeshData): void {
  const { detail, glow } = layer, seats = layer.seats as FurnitureSeat[];
  const point = (s: number, d: number, z: number): P3 => [...sidePoint(t.side, s, d), z];
  const [ox, oy] = sidePoint(t.side, 0, 1); // outward
  const inward: P3 = [-ox, -oy, 0], outward: P3 = [ox, oy, 0], up: P3 = [0, 0, 1], down: P3 = [0, 0, -1];
  const [sx, sy] = sidePoint(t.side, 1, 0); // along the side
  const face = (pts: readonly P3[], toward: P3, color: Rgba): void => pen.face(detail, pts, toward, color);
  const top = rowFloor(t, t.rows);
  const full: [number, number] = [-t.half, t.half];

  /** A box set along the row at s, between two distances out from the row's front edge there. */
  const placed = (k: number, s: number): { along: number; frame: (a: number, b: number, z: number) => P3; facing: [number, number] } => {
    const d = rowDepth(t, k, s), slope = (rowDepth(t, k, s + 0.05) - rowDepth(t, k, s - 0.05)) / 0.1, len = Math.hypot(1, slope);
    const [x, y] = sidePoint(t.side, s, d), z = rowFloor(t, k);
    const tx = (sx + ox * slope) / len, ty = (sy + oy * slope) / len; // tangent
    const nx = (ox - sx * slope) / len, ny = (oy - sy * slope) / len; // out from the court
    return { along: len, frame: (a, b, h) => [x + tx * a + nx * b, y + ty * a + ny * b, z + h], facing: [-nx, -ny] };
  };
  type Frame = (a: number, b: number, z: number) => P3;
  /** Front, top and, if asked, back and ends: the undersides are never seen. */
  const slab = (f: Frame, a0: number, a1: number, b0: number, b1: number, z0: number, z1: number, color: Rgba, sides: "ft" | "fbt" | "all"): void => {
    const o = f(0, 0, 0), n = f(0, 1, 0), e = f(1, 0, 0);
    const back: P3 = [n[0] - o[0], n[1] - o[1], 0], front: P3 = [-back[0], -back[1], 0], end: P3 = [e[0] - o[0], e[1] - o[1], 0];
    face([f(a0, b0, z0), f(a1, b0, z0), f(a1, b0, z1), f(a0, b0, z1)], front, color);
    face([f(a0, b0, z1), f(a1, b0, z1), f(a1, b1, z1), f(a0, b1, z1)], up, color);
    if (sides !== "ft") face([f(a0, b1, z0), f(a1, b1, z0), f(a1, b1, z1), f(a0, b1, z1)], back, color);
    if (sides !== "all") return;
    face([f(a0, b0, z0), f(a0, b1, z0), f(a0, b1, z1), f(a0, b0, z1)], [-end[0], -end[1], 0], color);
    face([f(a1, b0, z0), f(a1, b1, z0), f(a1, b1, z1), f(a1, b0, z1)], end, color);
  };

  const sit = (k: number, s: number, b: number): void => {
    const { frame, facing } = placed(k, s), p = frame(0, b, 0);
    seats.push(gridSeat(pen.grid, spec.centre[0] + p[0], spec.centre[1] + p[1], p[2] + spec.floor, facing[0], facing[1], A.seatHeight, t.seat === "bench" ? "bench" : "chair"));
  };

  for (let k = 0; k < t.rows; k++) {
    const z = rowFloor(t, k), below = k ? z - t.rise : z - (t.hang ? 0 : Math.min(t.rise, 0.1));
    for (const span of rowSpans(t, k)) {
      for (const [a, b] of chords(t, span, A.chord)) {
        const front = [rowDepth(t, k, a), rowDepth(t, k, b)] as const, back = [rowDepth(t, k + 1, a), rowDepth(t, k + 1, b)] as const;
        face([point(a, front[0], z), point(b, front[1], z), point(b, back[1], z), point(a, back[0], z)], up, C.tread);
        face([point(a, front[0], below), point(b, front[1], below), point(b, front[1], z), point(a, front[0], z)], inward, C.riser);
        if (t.seat !== "bench") continue;
        // One long board per chord, on a dark kick board, with the plank under your feet behind it.
        const mid = (a + b) / 2, { frame, along } = placed(k, mid), half = ((b - a) / 2) * along + 0.02;
        const shade = 0.88 + 0.24 * Math.abs(Math.sin(k * 7.3 + a * 2.1)), wood = C.bench.map((v, i) => (i < 3 ? v * shade : v));
        const d = t.tread - 0.34;
        slab(frame, -half, half, d, d + 0.3, A.seatHeight - 0.06, A.seatHeight, wood, "fbt");
        slab(frame, -half, half, d + 0.12, d + 0.17, 0, A.seatHeight - 0.06, C.black, "ft");
      }
      for (const s of seatsAlong(span, t.seat === "bench" ? A.benchSeat : A.seatWidth)) {
        sit(k, s, t.tread - (t.seat === "bench" ? 0.19 : 0.3));
        if (t.seat === "bench") continue;
        const { frame } = placed(k, s), color = t.seat === "theatre" ? C.theatre : C.chair, trim = t.seat === "theatre" ? C.armrest : C.chairTrim;
        const w = A.seatWidth / 2 - 0.035, d = t.tread;
        slab(frame, -w, w, d - 0.13, d - 0.05, 0.34, A.seatBack, color, "fbt");
        slab(frame, -w, w, d - 0.33, d - 0.13, 0.3, A.seatHeight + 0.04, color, "ft"); // the pan, tipped up
        slab(frame, w + 0.005, w + 0.055, d - 0.42, d - 0.1, 0.2, 0.62, trim, "ft");
      }
    }
    // Aisles: two half steps to a row, each with a yellow edge.
    for (const aisle of t.aisles) {
      if (k < (aisle.from ?? 0) || k >= (aisle.to ?? t.rows)) continue;
      const a = aisle.at - aisle.width / 2, b = aisle.at + aisle.width / 2;
      for (const half of [0, 0.5]) {
        const step = z + t.rise * (half - 0.25), low = step - t.rise / 2;
        const d = (s: number, q: number): number => rowDepth(t, k, s) * (1 - q) + rowDepth(t, k + 1, s) * q;
        const nose = A.nosing / t.tread;
        const strip = (q0: number, q1: number, h: number, color: Rgba): void => face([point(a, d(a, q0), h), point(b, d(b, q0), h), point(b, d(b, q1), h), point(a, d(a, q1), h)], up, color);
        strip(half + nose, half + 0.5, step, C.tread);
        strip(half, half + nose, step, C.nosing);
        face([point(a, d(a, half), low), point(b, d(b, half), low), point(b, d(b, half), step), point(a, d(a, half), step)], inward, t.yellowRisers ? C.nosing : C.riser);
        for (const s of [a, b]) face([point(s, d(s, half), low - t.rise), point(s, d(s, half + 0.5), low - t.rise), point(s, d(s, half + 0.5), step), point(s, d(s, half), step)], [sx * (s === a ? -1 : 1), sy * (s === a ? -1 : 1), 0], C.riser);
        // The first half step lies below the row beside it: close the row's end.
        if (!half) for (const s of [a, b]) if (Math.abs(s) < t.half - 0.01) face([point(s, d(s, 0), step), point(s, d(s, 0.5), step), point(s, d(s, 0.5), z), point(s, d(s, 0), z)], [sx * (s === a ? 1 : -1), sy * (s === a ? 1 : -1), 0], C.riser);
      }
    }
  }

  // The step up from the last row to the floor behind it.
  for (const span of rowSpans({ ...t, aisles: [] }, t.rows - 1)) for (const [a, b] of chords(t, span, A.chord))
    face([point(a, rowDepth(t, t.rows, a), top - t.rise * 1.5), point(b, rowDepth(t, t.rows, b), top - t.rise * 1.5), point(b, rowDepth(t, t.rows, b), top), point(a, rowDepth(t, t.rows, a), top)], inward, C.riser);

  // Walking surface, in strips that skip the tunnel. The slope runs from the first row's floor to the floor behind the last.
  const edges = t.cut ? [t.cut.at - t.cut.width / 2, t.cut.at + t.cut.width / 2] : [];
  const strips = [-t.half, ...edges, t.half].flatMap((s, i, all) => (i ? [[all[i - 1]!, s] as [number, number]] : []));
  for (const strip of strips) {
    const tunnel = t.cut && strip[0] === edges[0] ? t.cut : undefined;
    for (const [a, b] of chords(t, strip, A.chord)) {
      for (const [k0, k1] of tunnel ? [[0, tunnel.from], [tunnel.to, t.rows]] as const : [[0, t.rows]] as const) {
        if (k1 > k0) pen.face(walk, [point(a, rowDepth(t, k0, a), rowFloor(t, k0)), point(b, rowDepth(t, k0, b), rowFloor(t, k0)), point(b, rowDepth(t, k1, b), rowFloor(t, k1)), point(a, rowDepth(t, k1, a), rowFloor(t, k1))], up, C.tread);
      }
      if (tunnel && tunnel.to === t.rows) continue;
      for (const m of [detail, walk]) pen.face(m, [point(a, rowDepth(t, t.rows, a), top), point(b, rowDepth(t, t.rows, b), top), point(b, t.back, top), point(a, t.back, top)], up, C.tread);
    }
  }

  // Rails down both ends of the block.
  for (const s of full) {
    const a = rowDepth(t, 0, s), b = rowDepth(t, t.rows, s), za = t.z0, lift = A.rail;
    pen.barrier(walk, point(s, a, za - 0.3), point(s, b, top - 0.3), za + lift + 0.3, top + lift + 0.3);
    pen.barrier(walk, point(s, b, top - 0.3), point(s, t.back, top - 0.3), top + lift + 0.3);
    pen.beam(detail, point(s, a, za + lift), point(s, b, top + lift), 0.05, 0.05, C.rail);
    pen.beam(detail, point(s, b, top + lift), point(s, t.back, top + lift), 0.05, 0.05, C.rail);
    const posts = Math.ceil((b - a) / A.railPost);
    for (let i = 0; i <= posts; i++) {
      const q = i / posts, z = za + (top - za) * q;
      pen.beam(detail, point(s, a + (b - a) * q, z - 0.3), point(s, a + (b - a) * q, z + lift), 0.04, 0.04, C.rail);
    }
    const e = s + Math.sign(s) * A.layer; // clear of the aisle steps that end on the same line
    for (const out of [Math.sign(s), -Math.sign(s)]) face([point(e, a, za - 0.6), point(e, b, top - 0.6), point(e, b, top + 0.1), point(e, a, za + 0.1)], [out * sx, out * sy, 0], C.black);
    if (!t.past) continue;
    const w = s + Math.sign(s) * t.past;
    face([point(s, a, za + 0.1), point(w, a, za + 0.1), point(w, b, top + 0.1), point(s, b, top + 0.1)], up, C.black);
    face([point(s, b, top + 0.1), point(w, b, top + 0.1), point(w, t.back, top + 0.1), point(s, t.back, top + 0.1)], up, C.black);
    face([point(e, a, za - 0.6), point(w, a, za - 0.6), point(w, a, za + 0.1), point(e, a, za + 0.1)], inward, C.black);
  }

  if (t.hang !== undefined) {
    const low = t.z0 - t.hang, high = t.z0 + A.parapet, rail = t.z0 + A.rail;
    const pieces = chords(t, full, A.chord);
    pieces.forEach(([a, b], i) => {
      const da = rowDepth(t, 0, a) - 0.06, db = rowDepth(t, 0, b) - 0.06;
      face([point(a, da, low), point(b, db, low), point(b, db, high), point(a, da, high)], inward, C.black);
      face([point(a, da, high), point(b, db, high), point(b, db + 0.12, high), point(a, da + 0.12, high)], up, C.black);
      face([point(a, da + 0.12, t.z0), point(b, db + 0.12, t.z0), point(b, db + 0.12, high), point(a, da + 0.12, high)], outward, C.black);
      pen.barrier(walk, point(a, da + 0.06, low), point(b, db + 0.06, low), rail + 0.1);
      pen.beam(detail, point(a, da + 0.06, rail), point(b, db + 0.06, rail), 0.05, 0.05, C.rail);
      pen.beam(detail, point(a, da + 0.06, high), point(a, da + 0.06, rail), 0.04, 0.04, C.rail);
      // The soffit rises with the rows above it.
      const under = (k: number): number => rowFloor(t, k) - Math.max(t.hang!, A.deck);
      face([point(a, da, under(0)), point(b, db, under(0)), point(b, t.back, under(t.rows)), point(a, t.back, under(t.rows))], down, C.soffit);
      if (i % 2) for (const q of [0.25, 0.65]) {
        const s = (a + b) / 2, d = da + (t.back - da) * q, z = under(0) + (under(t.rows) - under(0)) * q - 0.03;
        pen.face(glow, [point(s - 0.2, d - 0.2, z), point(s + 0.2, d - 0.2, z), point(s + 0.2, d + 0.2, z), point(s - 0.2, d + 0.2, z)], down, C.warm);
      }
      if (t.ribbon) {
        // Read from the court: the reader's left is the far end of s on the north and west sides' mirror.
        const flip = t.side === "south" || t.side === "west", d = 0.03, h = high - low - 0.24;
        const p0 = (a + t.half) / (2 * t.half), p1 = (b + t.half) / (2 * t.half);
        const A0 = point(a, da - d, high - 0.12), B0 = point(b, db - d, high - 0.12);
        const [tl, tr] = flip ? [B0, A0] : [A0, B0];
        const lower = (p: P3): P3 => [p[0], p[1], p[2] - h];
        pen.art(t.ribbon, tl, tr, lower(tr), lower(tl), inward, flip ? [1 - p1, 1 - p0] : [p0, p1]);
      }
    });
  }

  for (const k of t.dividers ?? []) {
    for (const span of rowSpans(t, k)) for (const [a, b] of chords(t, span, A.chord)) {
      const da = rowDepth(t, k, a) + 0.03, db = rowDepth(t, k, b) + 0.03, z = rowFloor(t, k), h = z + A.divider;
      face([point(a, da, z - t.rise), point(b, db, z - t.rise), point(b, db, h), point(a, da, h)], inward, C.black);
      face([point(a, da + 0.1, z), point(b, db + 0.1, z), point(b, db + 0.1, h), point(a, da + 0.1, h)], outward, C.black);
      face([point(a, da, h), point(b, db, h), point(b, db + 0.1, h), point(a, da + 0.1, h)], up, C.panel);
      pen.barrier(walk, point(a, da + 0.05, z - t.rise), point(b, db + 0.05, z - t.rise), h + 0.3);
    }
  }

  if (t.cut) {
    const { from, to, z, mouth } = t.cut;
    const d0 = rowDepth(t, from, t.cut.at), d1 = to === t.rows ? t.back : rowDepth(t, to, t.cut.at);
    const h0 = rowFloor(t, from) + A.rail, h1 = rowFloor(t, to) + A.rail;
    for (const [i, s] of edges.entries()) {
      const into: P3 = [sx * (i ? -1 : 1), sy * (i ? -1 : 1), 0], out = s + (i ? 0.18 : -0.18);
      face([point(s, d0, z), point(s, d1, z), point(s, d1, h1), point(s, d0, h0)], into, C.panel);
      face([point(out, d0, rowFloor(t, from) - 0.2), point(out, d1, rowFloor(t, to) - 0.2), point(out, d1, h1), point(out, d0, h0)], [-into[0], -into[1], 0], C.panel);
      face([point(s, d0, h0), point(s, d1, h1), point(out, d1, h1), point(out, d0, h0)], up, C.riser);
      face([point(s, d0, z), point(out, d0, z), point(out, d0, h0), point(s, d0, h0)], inward, C.panel);
      pen.barrier(walk, point(s, d0, Math.min(z, rowFloor(t, from)) - 0.3), point(s, d1, Math.min(z, rowFloor(t, from)) - 0.3), h0 + 0.2, h1 + 0.2);
    }
    if (mouth !== undefined) {
      const [a, b] = [edges[0]!, edges[1]!], y0 = z + mouth, y1 = rowFloor(t, to) + A.rail;
      face([point(a, d1, y0), point(b, d1, y0), point(b, d1, y1), point(a, d1, y1)], inward, C.panel);
      face([point(a, d1 + 0.12, rowFloor(t, to)), point(b, d1 + 0.12, rowFloor(t, to)), point(b, d1 + 0.12, y1), point(a, d1 + 0.12, y1)], outward, C.panel);
      pen.barrier(walk, point(a, d1, y0), point(b, d1, y0), y1 + 0.2);
    }
  }

  if (t.backWall) {
    const near = t.back - A.layer, far = t.back + A.layer, { height, doors, shut } = t.backWall, W = A.door.width / 2, H = A.door.height;
    const through = t.cut && t.cut.to === t.rows ? t.cut : undefined; // a tunnel that comes in through this wall
    const wall = (a: number, b: number, z0: number, z1: number): void => {
      if (b - a < 0.01 || z1 - z0 < 0.01) return;
      // Black to the stands and painted like the hall behind it. The two faces stand apart, with the hall's floor and ceiling edges hidden between them.
      face([point(a, near, z0), point(b, near, z0), point(b, near, z1), point(a, near, z1)], inward, C.black);
      face([point(a, far, z0), point(b, far, z0), point(b, far, z1), point(a, far, z1)], outward, C.hallWall);
      if (z0 <= top) face([point(a, far + 0.02, z0), point(b, far + 0.02, z0), point(b, far + 0.02, top + 0.15), point(a, far + 0.02, top + 0.15)], outward, C.black);
      if (z0 <= top && z1 > top + 2.27) face([point(a, far + 0.02, top + 2.05), point(b, far + 0.02, top + 2.05), point(b, far + 0.02, top + 2.27), point(a, far + 0.02, top + 2.27)], outward, C.hallBand);
      for (const [s, k] of [[a, -1], [b, 1]] as const) face([point(s, near, z0), point(s, far, z0), point(s, far, z1), point(s, near, z1)], [sx * k, sy * k, 0], C.black);
      face([point(a, near, z0), point(b, near, z0), point(b, far, z0), point(a, far, z0)], down, C.black);
      pen.barrier(walk, point(a, t.back, z0), point(b, t.back, z0), z1);
    };
    const holes = [...(shut ? [] : doors.map((s) => [s - W, s + W, top, top + H] as const)), ...(through ? [[edges[0]!, edges[1]!, through.z, through.z + H + 0.3] as const] : [])].sort((p, q) => p[0] - q[0]);
    const reach = t.half + (t.past ?? 0);
    let from = -reach;
    for (const [a, b, z0, z1] of holes) {
      wall(from, a, top, top + height);
      wall(a, b, z1, top + height);
      wall(a, b, top, z0);
      from = b;
    }
    wall(from, reach, top, top + height);
    for (const s of doors) {
      const a = s - W, b = s + W, d = near - 0.03;
      if (shut) { // light behind a pair of glazed wood doors
        pen.face(glow, [point(a, d, top), point(b, d, top), point(b, d, top + H), point(a, d, top + H)], inward, [0.55, 0.42, 0.24, 1]);
        for (const x of [a, s, b]) face([point(x - 0.07, d - 0.03, top), point(x + 0.07, d - 0.03, top), point(x + 0.07, d - 0.03, top + H), point(x - 0.07, d - 0.03, top + H)], inward, C.armrest);
        for (const h of [0, 0.95, H - 0.14]) face([point(a, d - 0.03, top + h), point(b, d - 0.03, top + h), point(b, d - 0.03, top + h + 0.14), point(a, d - 0.03, top + h + 0.14)], inward, C.armrest);
      }
      pen.face(glow, [point(s - 0.22, d - 0.04, top + H + 0.12), point(s + 0.22, d - 0.04, top + H + 0.12), point(s + 0.22, d - 0.04, top + H + 0.3), point(s - 0.22, d - 0.04, top + H + 0.3)], inward, [0.15, 0.8, 0.35, 1]);
    }
    if (t.backWall.suite) {
      const [lo, hi] = t.backWall.suite, d = near - A.layer, { inset, bay, mullion } = A.suite;
      const ends = [-reach, ...doors.flatMap((s) => [s - W, s + W]), reach];
      for (let i = 0; i < ends.length; i += 2) {
        const a = ends[i]! + inset, b = ends[i + 1]! - inset, n = Math.ceil((b - a) / bay);
        pen.face(glow, [point(a, d, top + lo), point(b, d, top + lo), point(b, d, top + hi), point(a, d, top + hi)], inward, C.suite);
        for (let k = 0; k <= n; k++) {
          const s = a + ((b - a) * k) / n, m = mullion / 2, e = d - A.layer;
          face([point(s - m, e, top + lo), point(s + m, e, top + lo), point(s + m, e, top + hi), point(s - m, e, top + hi)], inward, C.panel);
        }
      }
    }
    // Section pennants between the doors.
    const names = t.sections ?? [], inner = t.aisles.filter((a) => a.from === undefined && a.to === undefined).map((a) => a.at).sort((p, q) => p - q);
    names.forEach((name, i) => {
      const s = (inner[i]! + inner[i + 1]!) / 2, flip = t.side === "south" || t.side === "west", r = 0.5, z = top + (t.backWall!.suite ? t.backWall!.suite[0] - 0.1 : 2.3);
      const [l, q] = flip ? [s + r, s - r] : [s - r, s + r];
      pen.hang(`section${name}`, point(l, near - 0.05, z), point(q, near - 0.05, z), 0.95, false, 0.75);
    });
  }
}

export function buildArena(spec: ArenaSpec, grid: number, elevation: number): ArenaBuild {
  const pen = new ArenaPen(grid, spec), walk = emptyMesh();
  const stands = emptyLayer("Stands"), court = emptyLayer("Court");
  const lights = (list: readonly P3[], range: number, intensity: number): InteriorLight[] => list.map((p) => {
    const [x, y, z] = pen.at(p);
    return { x, y: y + elevation, z, range, intensity };
  });
  stands.lights = lights(A.standLights, A.standRange, A.standIntensity);
  court.lights = lights(A.courtLights, A.courtRange, A.courtIntensity);
  for (const t of spec.tiers) addTier(pen, t, spec, stands, walk);
  if (spec.hall) addHall(pen, spec, spec.hall, court, stands, walk);
  for (const layer of [stands, court]) for (const s of layer.seats as FurnitureSeat[]) s.crowd = true;
  return { storeys: [stands, court], walk, screens: liveScreens(pen.ribbons, pen.boards), decals: pen.print.positions.length ? { mesh: pen.print, size: PRINT_SIZE, paint: paintArena } : undefined };
}
