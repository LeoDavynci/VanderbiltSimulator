// Pure geometry of EBI's public rooms: the dining hall with its bay, the lobby, the great room with its library, and the halls between them.
// Piers, columns, openings and furniture follow the architects' published first floor plan, laid on the extracted walls
// (shared/ebiInteriorPlan.ts) by the dining piers and the great room's corners. Heights and finishes are read off published photos.
import { gridSeat, tableSeat, type FurnitureSeat } from "../props/furnitureSeats";
import { placed, sofa, type FurniturePart } from "../../shared/interiorFurniture";
import type { EbiInteriorPlan, InteriorTone } from "../../shared/ebiInteriorPlan";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { emptyMesh, tri, vert, type MeshData, type V } from "./buildingGeometry";
import { addBox, addCylinder } from "./buildingParts";
import { surface } from "./finishPart";
import { finishSheet, type PatternName } from "./finishSheet";
import { addBeam, addPolygon, addPrism, uwBox, type GridPoint3, type InteriorLight, type SwingDoor } from "./interiorParts";

const I = CONFIG.ebiInterior, H = I.halls, F = CONFIG.planInterior.finish;
type Uw = readonly [number, number];
type Span = readonly [number, number];
type Rgba = [number, number, number, number];
type Tone = InteriorTone | keyof typeof H.tones;
/** Colors of a wall from the floor up: each reaches the height beside it. */
type Bands = readonly (readonly [top: number, color: Rgba])[];
interface Hole { t: Span; y: Span }

export const EBI_FINISHES = finishSheet(["wood", "herringbone", "terrazzo", "foliage"]);

export function rgba(tone: Tone, shade = 1): Rgba {
  const c = tone in H.tones ? H.tones[tone as keyof typeof H.tones] : I.tones[tone as InteriorTone];
  return [c[0] * shade, c[1] * shade, c[2] * shade, 1];
}
const WOOD = rgba("sapele"), RAISED = rgba("sapele", 0.84), DEEP = rgba("sapele", 0.68), PALE = rgba("sapele", 1.14);
const SAGE = rgba("hallSage"), RED = rgba("hallRed"), PLASTER = rgba("plaster"), PANEL = rgba("hallCeiling"), IRON = rgba("iron"), LEAF = rgba("exitLeaf"), LAMP: Rgba = [1, 1.06, 1.35, 1];
const RAIL = 1.05; // cap of the paneling in the lobby and halls
const times = <T>(n: number, make: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => make(i));

/** Whether these rooms draw their own walls, windows and lamps here. Only the servery stays as extracted. */
export function overHalls(u: number, w: number): boolean {
  return u > -78 || w > -57.6;
}

export interface HallMeshes { solid: MeshData; detail: MeshData; glass: MeshData; glow: MeshData }

/** The leaf of the doors between these rooms, one meter wide and high from its hinge: red wood with gridded glass and a black lever, as in the photo of the gallery. */
export function ebiLeaf(): MeshData {
  const m = emptyMesh(), [width, height] = H.leaf, deep = CONFIG.planInterior.leafDepth;
  const box = (x: Span, y: Span, thick: number, c: Rgba): void => addBox(m, (x[0] + x[1]) / 2 / width, y[0] / height, 0, (x[1] - x[0]) / width, (y[1] - y[0]) / height, thick, 0, c);
  box([0, width], [0, height], deep, WOOD);
  box([0, width], [0, 0.2], deep + 0.008, RAISED);
  const [a, b] = [0.15, width - 0.15];
  for (const [low, high] of [[0.4, 0.95], [1.18, height - 0.2]] as const) {
    box([a, b], [low, high], deep + 0.008, [...I.glassDiffuse, 1]);
    for (let k = 0; k <= 4; k++) { const x = a + (b - a) * k / 4; box([x - 0.012, x + 0.012], [low, high], deep + 0.02, DEEP); }
    const rows = Math.round((high - low) / 0.27);
    for (let k = 0; k <= rows; k++) { const y = low + (high - low) * k / rows; box([a, b], [y - 0.012, y + 0.012], deep + 0.018, DEEP); }
  }
  box([width - 0.1, width - 0.05], [0.92, 1.22], deep + 0.03, IRON);
  box([width - 0.19, width - 0.06], [1.02, 1.05], deep + 0.11, IRON);
  return m;
}

export function buildEbiHalls(m: HallMeshes, seats: FurnitureSeat[], swings: SwingDoor[], plan: EbiInteriorPlan): InteriorLight[] {
  const g = plan.grid;
  const { solid, detail, glass, glow } = m;
  const world = (u: number, w: number, y: number): V => { const [x, z] = gridPoint(g, u, w); return [x, y, z]; };
  const slab = (mesh: MeshData, u: Span, w: Span, y: Span, c: Rgba): void => uwBox(mesh, g, u[0], u[1], w[0], w[1], y[0], y[1] - y[0], c);
  const beam = (a: GridPoint3, b: GridPoint3, width: number, depth: number, c: Rgba): void => addBeam(detail, g, a, b, width, depth, c);

  /** A wall line with the room on its left going from a to b. t runs along it, o into the room, y up. */
  function line(a: Uw, b: Uw) {
    const du = b[0] - a[0], dw = b[1] - a[1], length = Math.hypot(du, dw), d: Uw = [du / length, dw / length], n: Uw = [-d[1], d[0]];
    const at = (t: number, o: number): Uw => [a[0] + d[0] * t + n[0] * o, a[1] + d[1] * t + n[1] * o];
    const [dx, dz] = gridPoint(g, d[0], d[1]), [nx, nz] = gridPoint(g, n[0], n[1]), yaw = Math.atan2(dx, dz);
    const box = (mesh: MeshData, t: Span, o: Span, y: Span, c: Rgba): void => {
      if (t[1] - t[0] < 1e-3 || y[1] - y[0] < 1e-3) return;
      const [x, z] = gridPoint(g, ...at((t[0] + t[1]) / 2, (o[0] + o[1]) / 2));
      addBox(mesh, x, y[0], z, o[1] - o[0], y[1] - y[0], t[1] - t[0], yaw, c);
    };
    const flat = (t: Span, y: Span, o: number, c: Rgba): void => {
      const ids = ([[t[0], y[0]], [t[1], y[0]], [t[1], y[1]], [t[0], y[1]]] as const).map(([s, h]) => vert(detail, world(...at(s, o), h), [nx, 0, nz], [0, 0], c));
      tri(detail, ids[0]!, ids[1]!, ids[2]!, [nx, 0, nz]);
      tri(detail, ids[0]!, ids[2]!, ids[3]!, [nx, 0, nz]);
    };
    const print = (t: Span, y: Span, o: number, c: Rgba, pattern: PatternName, repeat: Span): void =>
      surface(detail, EBI_FINISHES, [[t[0], y[0]], [t[1], y[0]], [t[1], y[1]], [t[0], y[1]]], (s, h) => world(...at(s, o), h), [nx, 0, nz], c, { pattern, repeat, from: [0, y[0]] });
    /** Framed panels up to `top` with a baseboard and a cap. */
    const panels = (t: Span, top: number, rails: readonly number[] = [], wide = 0.8): void => {
      const count = Math.max(1, Math.round((t[1] - t[0]) / wide)), step = (t[1] - t[0] - 0.09) / count;
      box(detail, t, [0, 0.05], [0, 0.24], RAISED);
      box(detail, t, [0, 0.1], [top - 0.1, top], RAISED);
      // Flat strips: without shadows only the color of a frame this thin shows.
      for (const y of [0.24, ...rails, top - 0.2]) flat(t, [y, y + 0.1], 0.012, RAISED);
      for (let i = 0; i <= count; i++) flat([t[0] + i * step, t[0] + i * step + 0.09], [0.24, top - 0.1], 0.011, RAISED);
    };
    /** The wall itself, `depth` thick behind the line, with holes. */
    const wall = (top: number, depth: number, bands: Bands, holes: readonly Hole[] = [], from = 0): void => {
      const fill = (t: Span, y: Span): void => {
        let low: number = from;
        for (const [high, c] of bands) { box(solid, t, [-depth, 0], [Math.max(low, y[0]), Math.min(high, y[1])], c); low = high; }
      };
      let t = 0;
      for (const h of [...holes].sort((p, q) => p.t[0] - q.t[0])) {
        fill([t, h.t[0]], [from, top]);
        fill(h.t, [from, h.y[0]]);
        fill(h.t, [h.y[1], top]);
        t = h.t[1];
      }
      fill([t, length], [from, top]);
    };
    /** Leaded lights in a timber frame. `door` turns the light of that number into a glazed door that stays shut. */
    const glazing = (lights: readonly Span[], y: Span, top: number, transoms: readonly number[], frame: Rgba, door = -1): void => {
      wall(top, 0.26, [[top, frame]], lights.map((t, i) => ({ t, y: [i === door ? 0 : y[0], y[1]] })));
      lights.forEach((t, i) => {
        const low = i === door ? 0.3 : y[0], open = i === door ? [2.35, ...transoms] : transoms;
        if (i === door) {
          box(solid, t, [-0.2, -0.08], [0, low], frame);
          box(detail, [t[0] + 0.12, t[1] - 0.12], [-0.08, -0.03], [1, 1.05], IRON);
          for (const s of [t[0], t[1] - 0.09]) box(detail, [s, s + 0.09], [-0.2, -0.06], [0, 2.35], DEEP);
        }
        box(glass, t, [-0.17, -0.12], [low, y[1]], [...I.glassDiffuse, 1]);
        for (const h of open) box(detail, t, [-0.2, -0.03], [h - 0.05, h + 0.05], frame);
        const columns = Math.max(2, Math.round((t[1] - t[0]) / 0.27)), rows = Math.round((y[1] - low) / 0.4);
        for (let k = 1; k < columns; k++) { const s = t[0] + (t[1] - t[0]) * k / columns; flat([s - 0.014, s + 0.014], [low, y[1]], -0.115, IRON); }
        for (let k = 1; k < rows; k++) { const h = low + (y[1] - low) * k / rows; flat(t, [h - 0.014, h + 0.014], -0.114, IRON); }
      });
    };
    /** Moldings round a doorway, on the room side. */
    const casing = (t: Span, head: number, wide = 0.16): void => {
      for (const s of [[t[0] - wide, t[0]], [t[1], t[1] + wide]] as const) box(detail, s, [0, 0.07], [0, head + wide], RAISED);
      box(detail, [t[0] - wide - 0.04, t[1] + wide + 0.04], [0, 0.1], [head, head + wide], RAISED);
    };
    /** A door leaf that never opens. */
    const shut = (t: Span, head: number, o = -0.1): void => {
      box(solid, t, [o - 0.05, o], [0, head], WOOD);
      for (const y of [[0.2, 0.95], [1.1, head - 0.2]] as const) box(detail, [t[0] + 0.14, t[1] - 0.14], [o, o + 0.015], y, RAISED);
      box(detail, [t[1] - 0.13, t[1] - 0.05], [o, o + 0.06], [1, 1.04], IRON);
      casing(t, head);
    };
    /** A frame in a doorway with leaves that open. They hang from the end `end` along t, 0 for a pair, and swing into this room or `away` from it. */
    const swing = (t: Span, head: number, end: -1 | 0 | 1, away = false): void => {
      const o = -0.1, frame = 0.05, way = away ? -1 : 1, [x, z] = gridPoint(g, ...at((t[0] + t[1]) / 2, o));
      for (const s of [[t[0], t[0] + frame], [t[1] - frame, t[1]]] as const) box(detail, s, [o - 0.06, o + 0.06], [0, head], RAISED);
      box(detail, t, [o - 0.06, o + 0.06], [head - frame, head], RAISED);
      swings.push({ x, z, tx: dx, tz: dz, nx: nx * way, nz: nz * way, hang: end, width: t[1] - t[0] - 2 * frame, height: head - frame });
    };
    /** Dark metal leaves with gridded glass, as at the ends of the gallery. A pair when wide. */
    const leaves = (t: Span, head: number, o = -0.02): void => {
      box(solid, t, [o - 0.06, o], [0, head], LEAF);
      const pair = t[1] - t[0] > 1.2 ? 2 : 1, wide = (t[1] - t[0]) / pair;
      for (let i = 0; i < pair; i++) {
        const a = t[0] + i * wide + 0.14, b = a + wide - 0.28;
        for (const [low, high] of [[0.4, 0.95], [1.18, head - 0.3]] as const) {
          flat([a, b], [low, high], o + 0.004, [...I.glassDiffuse, 1]);
          for (let k = 0; k <= 4; k++) flat([a + (b - a) * k / 4 - 0.011, a + (b - a) * k / 4 + 0.011], [low, high], o + 0.008, IRON);
          for (let h = low; h <= high + 0.01; h += 0.27) flat([a, b], [h - 0.011, h + 0.011], o + 0.007, IRON);
        }
        box(detail, [a - 0.06, b + 0.06], [o, o + 0.05], [1.02, 1.08], IRON);
        if (i) flat([t[0] + wide - 0.01, t[0] + wide + 0.01], [0, head], o + 0.005, IRON);
      }
      casing(t, head, 0.13);
    };
    /** Plaster over a paneled rail, as in the lobby, with gaps, fixed doors and ways outside cut into it. */
    const plain = (top: number, { open = [], fixed = [], exits = [], head = 2.5, depth = 0.2 }: { open?: readonly Span[]; fixed?: readonly Span[]; exits?: readonly Span[]; head?: number; depth?: number } = {}): void => {
      const cuts = [...open, ...fixed, ...exits].sort((p, q) => p[0] - q[0]);
      wall(top, depth, [[RAIL, WOOD], [top, PLASTER]], cuts.map((t) => ({ t, y: [0, fixed.includes(t) ? 2.3 : head] })));
      for (const t of open) casing(t, head, 0.13);
      for (const t of fixed) shut(t, 2.3, -0.01);
      for (const t of exits) leaves(t, head);
      let from = 0;
      for (const [a, b] of [...cuts, [length, length] as Span]) {
        const to = a === length ? a : a - 0.17;
        if (to - from > 0.12) panels([from, to], RAIL, [], 0.3);
        from = b + 0.17;
      }
      box(detail, [0, length], [0, 0.13], [top - 0.26, top - 0.1], WOOD);
    };
    return { length, at, box, flat, print, panels, wall, glazing, casing, shut, leaves, swing, plain };
  }

  /** The four sides of a slim upright. */
  function post(points: readonly Uw[], y0: number, y1: number, c: readonly number[]): void {
    points.forEach((p, i) => {
      const q = points[(i + 1) % points.length]!, long = Math.hypot(q[0] - p[0], q[1] - p[1]), centre = points[(i + 2) % points.length]!;
      const side = Math.sign((q[1] - p[1]) * (centre[0] - p[0]) - (q[0] - p[0]) * (centre[1] - p[1])) || 1, [nx, nz] = gridPoint(g, -side * (q[1] - p[1]) / long, side * (q[0] - p[0]) / long);
      const ids = ([[p, y0], [q, y0], [q, y1], [p, y1]] as const).map(([at, y]) => vert(detail, world(at[0], at[1], y), [nx, 0, nz], [0, 0], c));
      tri(detail, ids[0]!, ids[1]!, ids[2]!, [nx, 0, nz]);
      tri(detail, ids[0]!, ids[2]!, ids[3]!, [nx, 0, nz]);
    });
  }
  /** Places furniture made round its own middle: its front looks along f. */
  function stand(parts: readonly FurniturePart[], u: number, w: number, f: Uw): void {
    const at = ([x, y]: readonly [number, number]): Uw => [x * f[1] + y * f[0], y * f[1] - x * f[0]];
    for (const p of parts) {
      const points = p.points.map((q): Uw => { const [a, b] = at(q); return [u + a, w + b]; });
      const across = p.points.map((q) => q[0]);
      // Legs and slats meet the floor and the seat, so their ends never show.
      if (!p.solid && Math.max(...across) - Math.min(...across) < 0.055) post(points, p.y, p.y + p.h, p.color);
      else addPrism(p.solid ? solid : detail, g, points, p.y, p.y + p.h, p.color);
      if (!p.seat) continue;
      const mid = points.reduce((s, q): Uw => [s[0] + q[0] / points.length, s[1] + q[1] / points.length], [0, 0] as Uw), facing = at(p.seat.facing);
      const seat = gridSeat(g, mid[0], mid[1], 0, facing[0], facing[1], p.y + p.h);
      seats.push(p.seat.table ? tableSeat(seat, p.seat.table.ahead, p.seat.table.top) : seat);
    }
  }
  const part = (x: Span, y: Span, h: Span, color: Rgba, isSolid = false): FurniturePart =>
    ({ points: [[x[0], y[0]], [x[1], y[0]], [x[1], y[1]], [x[0], y[1]]], y: h[0], h: h[1] - h[0], color, solid: isSolid });
  /** Slatted chair with a curved crest rail. Lighter than the shared one, as there are over a hundred. */
  const chair: FurniturePart[] = [
    { ...part([-0.21, 0.21], [-0.2, 0.21], [0.42, 0.47], rgba("sapele", 0.8)), seat: { facing: [0, 1] } },
    ...[-0.21, 0.175].flatMap((x) => [part([x, x + 0.035], [-0.21, -0.175], [0, 0.9], RAISED), part([x, x + 0.035], [0.17, 0.205], [0, 0.42], RAISED)]),
    part([-0.22, 0.22], [-0.215, -0.175], [0.8, 0.92], WOOD),
    ...[-0.1, 0, 0.1].map((x) => part([x - 0.025, x + 0.025], [-0.2, -0.19], [0.47, 0.8], RAISED)),
  ];
  /** A chair pushed up to a table whose edge is `edge` from the middle, looking at it. */
  const atTable = (x: number, y: number, turn: number, edge: number): FurniturePart[] =>
    placed(chair.map((p) => (p.seat ? { ...p, seat: { ...p.seat, table: { ahead: 0.12 + edge / 2, top: H.table } } } : p)), x, y, turn);
  /** Long oak table on trestles, its length across f. `ends` adds a chair at each end. */
  function trestle(u: number, w: number, f: Uw, long: number, deep: number, perSide: number, options: { ends?: boolean; shakers?: boolean } = {}): void {
    const x = long / 2, y = deep / 2, at = (i: number): number => long * ((i + 0.5) / perSide - 0.5);
    stand([
      part([-x, x], [-y, y], [H.table - 0.05, H.table], rgba("hallOak"), true),
      ...[-x * 0.72, x * 0.72].flatMap((s) => [part([s - 0.06, s + 0.06], [-0.13, 0.13], [0.08, H.table - 0.05], WOOD, true), part([s - 0.05, s + 0.05], [-y * 0.75, y * 0.75], [0, 0.08], DEEP)]),
      part([-x * 0.72, x * 0.72], [-0.03, 0.03], [0.2, 0.32], DEEP),
      ...times(perSide, (i) => [...atTable(at(i), y + 0.12, 180, y), ...atTable(at(i), -y - 0.12, 0, y)]).flat(),
      ...(options.ends ? [...atTable(x + 0.12, 0, -90, y), ...atTable(-x - 0.12, 0, 90, y)] : []),
      ...(options.shakers ? [-0.035, 0.035].map((s) => part([s - 0.02, s + 0.02], [-0.02, 0.02], [H.table, H.table + 0.09], rgba("steel"))) : []),
    ], u, w, f);
  }
  const leg = (u: number, w: number, r: number, top: number, c: Rgba): void => { for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) uwBox(detail, g, u + a * r - 0.02, u + a * r + 0.02, w + b * r - 0.02, w + b * r + 0.02, 0, top, c); };
  const disc = (u: number, w: number, r: number, y: number, h: number, c: Rgba, mesh = solid, sides = 20): void => { const [x, z] = gridPoint(g, u, w); addCylinder(mesh, x, y, z, r, h, sides, c); };
  const roundTable = (u: number, w: number, r: number, top: number, c: Rgba): void => { disc(u, w, r, top - 0.04, 0.04, c); leg(u, w, r * 0.6, top - 0.04, DEEP); };
  const club = (color: Rgba): FurniturePart[] => sofa(0.92, 0.9, 1, color, rgba("clubLeather", 0.82));
  const WINGS = rgba("chairRed"), WING_SHELL = rgba("chairRed", 0.8);
  /** High backed wing chair. */
  const wing: FurniturePart[] = [...sofa(0.74, 0.8, 1, WINGS, WING_SHELL), part([-0.37, 0.37], [-0.4, -0.22], [0.82, 1.12], WING_SHELL, true), ...([[-0.37, -0.3], [0.3, 0.37]] as const).map((x) => part(x, [-0.22, 0.02], [0.58, 1.06], WING_SHELL))];
  const DIAGONAL = Math.SQRT1_2;

  /** Iron wheel with milk glass candles, on a chain. */
  function wheel(u: number, w: number, y: number, hung: number, r: number, candles: number): void {
    const [x, z] = gridPoint(g, u, w), rim = (i: number, n: number, k = 1): GridPoint3 => [u + Math.cos(i / n * 2 * Math.PI) * r * k, w + Math.sin(i / n * 2 * Math.PI) * r * k, y];
    addCylinder(detail, x, y, z, 0.018, hung - y, 4, IRON);
    addCylinder(detail, x, y + 0.05, z, r * 0.13, r * 0.85, 6, IRON);
    addCylinder(detail, x, y - 0.09, z, r * 0.12, 0.12, 6, IRON);
    for (let i = 0; i < candles; i++) {
      beam(rim(i, candles), rim(i + 1, candles), 0.035, 0.08, IRON);
      if (candles > 6) beam(rim(i, candles, 0.55), rim(i + 1, candles, 0.55), 0.02, 0.03, IRON);
      beam([u, w, y], rim(i, candles), 0.016, 0.03, IRON);
      const [cx, , cz] = world(rim(i, candles)[0], rim(i, candles)[1], 0);
      addCylinder(detail, cx, y, cz, r * 0.09, 0.1, 4, IRON);
      addCylinder(glow, cx, y + 0.1, cz, r * 0.075, r * 0.4, 6, LAMP);
    }
  }
  /** Eight sided lantern coming to a point, against the ceiling or on rods. */
  function lantern(u: number, w: number, y: number, r: number, hung = y): void {
    const n = 8, ring = (i: number, k = 1): GridPoint3 => [u + Math.cos((i + 0.5) / n * 2 * Math.PI) * r * k, w + Math.sin((i + 0.5) / n * 2 * Math.PI) * r * k, y - 0.05], tip: GridPoint3 = [u, w, y - 0.05 - r * 0.55];
    for (let i = 0; i < n; i++) {
      addPolygon(glow, g, [ring(i), ring(i + 1), tip], LAMP);
      beam(ring(i), ring(i + 1), 0.05, 0.12, IRON);
      beam(ring(i), tip, 0.03, 0.03, IRON);
    }
    addPolygon(detail, g, times(n, (i) => ring(i)), IRON);
    if (hung > y) for (let i = 0; i < n; i += 2) beam(ring(i), [u, w, hung], 0.02, 0.02, IRON);
  }
  /** White panels between timber beams: `u` and `w` say into how many parts each way, `minor` how often thin strips cut those. */
  function beams(u: Span, w: Span, y: number, parts: Uw, minor: Uw, deep: number): void {
    surface(detail, EBI_FINISHES, [[u[0], w[0]], [u[1], w[0]], [u[1], w[1]], [u[0], w[1]]], (a, b) => world(a, b, y - 0.006), [0, -1, 0], PANEL);
    const cut = (span: Span, n: number, k: number, draw: (at: number, half: number, drop: number) => void): void => {
      for (let i = 1; i < n * k; i++) draw(span[0] + (span[1] - span[0]) * i / (n * k), i % k ? 0.035 : 0.11, i % k ? 0.07 : deep);
    };
    cut(u, parts[0], minor[0], (a, half, drop) => slab(detail, [a - half, a + half], w, [y - drop, y], half < 0.1 ? RAISED : WOOD));
    cut(w, parts[1], minor[1], (b, half, drop) => slab(detail, u, [b - half, b + half], [y - drop + 0.004, y], half < 0.1 ? RAISED : WOOD));
  }
  const floor = (shape: readonly Uw[], pattern: PatternName, repeat: Span, c: Rgba): void =>
    surface(detail, EBI_FINISHES, shape, (u, w) => world(u, w, F.layer), [0, 1, 0], c, { pattern, repeat, from: shape[0]! });
  const rect = (u: Span, w: Span): Uw[] => [[u[0], w[0]], [u[1], w[0]], [u[1], w[1]], [u[0], w[1]]];
  /** The grey and red lines round a terrazzo floor. */
  function border(u: Span, w: Span, inset = 0.35): void {
    for (const [off, wide, tone] of [[inset, 0.16, rgba("hallTerrazzo", 0.62)], [inset + 0.16, 0.12, rgba("terrazzoStripe")]] as const) {
      const [u0, u1, w0, w1] = [u[0] + off, u[1] - off, w[0] + off, w[1] - off];
      for (const [a, b] of [[[u0, u1], [w0, w0 + wide]], [[u0, u1], [w1 - wide, w1]], [[u0, u0 + wide], [w0 + wide, w1 - wide]], [[u1 - wide, u1], [w0 + wide, w1 - wide]]] as [Span, Span][])
        surface(detail, EBI_FINISHES, rect(a, b), (x, y) => world(x, y, F.layer * 1.6), [0, 1, 0], tone, { pattern: "terrazzo", repeat: [1.2, 1.2], from: [u0, w0] });
    }
  }
  const terrazzo = (u: Span, w: Span): void => floor(rect(u, w), "terrazzo", [1.2, 1.2], rgba("hallTerrazzo"));
  /** Paired drinking fountains on a wall. */
  const fountains = (f: ReturnType<typeof line>, t: number): void => {
    for (const [k, high] of [[-0.24, 0.8], [0.24, 0.94]] as const) {
      f.box(solid, [t + k - 0.21, t + k + 0.21], [0, 0.36], [high - 0.22, high], rgba("steel"));
      f.box(detail, [t + k - 0.15, t + k + 0.15], [0.07, 0.3], [high, high + 0.008], IRON);
    }
  };
  /** Four-centered arch: height at s, from -1 to 1 across the opening. */
  const tudor = (s: number, spring: number, apex: number): number => spring + (apex - spring) * (0.6 * Math.sqrt(1 - Math.min(1, Math.abs(s)) ** 3) + 0.4 * (1 - Math.abs(s)));
  /** Molding along an arch in a wall across u, down to the floor or to `foot`. */
  function archTrim(u: number, mid: number, half: number, spring: number, apex: number, foot = 0): void {
    const n = 14, point = (i: number): GridPoint3 => { const s = -1 + 2 * i / n; return [u, mid + s * half, tudor(s, spring, apex)]; };
    for (let i = 0; i < n; i++) beam(point(i), point(i + 1), 0.16, 0.26, RAISED);
    for (const s of [-1, 1]) slab(detail, [u - 0.08, u + 0.08], [mid + s * half - 0.13, mid + s * half + 0.13], [foot, spring + 0.1], RAISED);
  }

  function dining(): void {
    const D = H.dining, { west, east, north, mid, glassNorth, eave, ridge, head, wainscot } = D, south = 2 * mid - north;
    const back = glassNorth - 0.3, deepU: Span = [west - 0.56, east + 1.12];
    const flip = (w: number): number => 2 * mid - w;
    /** A wall line along u on the north side, or its mirror image on the south. */
    const along = (s: 1 | -1, u: Span, w: number, w1 = w) => (s < 0 ? line([u[0], w], [u[1], w1]) : line([u[1], flip(w1)], [u[0], flip(w)]));
    const both = (s: 1 | -1, w: Span): Span => (s < 0 ? w : [flip(w[1]), flip(w[0])]);

    slab(solid, [west - 1, deepU[1]], [back, flip(back)], [-I.slabPad, -0.004], WOOD);
    floor(rect([west - 0.6, deepU[1]], [back, flip(back)]), "herringbone", H.herringbone, rgba("hallFloor"));

    for (const s of [-1, 1] as const) {
      // Piers with canted corners, half ones at the ends.
      for (const c of [...D.piers, west, east]) {
        const from = c === west ? west : c - 1, to = c === east ? east : c + 1, a = c === west ? west : c - 0.42, b = c === east ? east : c + 0.42, step = north - 0.56;
        const shape = ([[from, back], [from, c === west ? north : step], [a, north], [b, north], [to, c === east ? north : step], [to, back]] as const).map(([u, w]): Uw => [u, s < 0 ? w : flip(w)]);
        addPrism(solid, g, shape, 0, wainscot, WOOD);
        addPrism(solid, g, shape, wainscot, head, SAGE);
        const faces = [...(c === west ? [] : [along(s, [from, a], step, north)]), along(s, [a, b], north), ...(c === east ? [] : [along(s, [b, to], north, step)])];
        for (const f of faces) f.panels([0, f.length], wainscot, [0.9, wainscot - 0.85]);
      }
      // The wall over the window recesses: timber beam, printed paper, cornice.
      slab(solid, deepU, both(s, [back, north]), [head, eave], SAGE);
      const over = along(s, [west, east], north);
      over.box(detail, [0, over.length], [0, 0.07], [head, head + 0.24], WOOD);
      over.print([0, over.length], [head + 0.24, eave - 0.24], 0.012, rgba("diningPaper"), "foliage", H.paper);
      over.box(detail, [0, over.length], [0, 0.09], [eave - 0.24, eave - 0.12], RAISED);
      over.box(detail, [0, over.length], [0, 0.17], [eave - 0.12, eave], WOOD);

      D.bays.forEach((bay, i) => {
        if (s < 0 && i < 2) return; // the servery and the tray return
        const f = along(s, bay, glassNorth), L = f.length, lights: Span[] = [[0.06, 0.2 * L], [0.29 * L, 0.71 * L], [0.8 * L, L - 0.06]];
        const door = i === 3 || (s > 0 && i === 0);
        f.glazing(lights, [H.sill, head - 0.2], head, [3, 4.05], WOOD, door ? 1 : -1);
        for (const t of [0.245 * L, 0.755 * L]) f.box(detail, [t - 0.09, t + 0.09], [0, 0.12], [H.sill, head], RAISED);
        if (door) return;
        f.box(solid, [0, L], [0, 0.72], [0, 0.4], WOOD);
        f.box(detail, [0, L], [0.62, 0.74], [0, 0.1], DEEP);
        f.box(detail, [0.02, L - 0.02], [0.05, 0.74], [0.4, 0.47], WINGS);
        f.box(detail, [0.02, L - 0.02], [0, 0.08], [0.47, H.sill - 0.04], WINGS);
        const facing: Uw = [0, -s];
        for (const t of [0.13, 0.37, 0.63, 0.87]) { const [u, w] = f.at(t * L, 0.45); seats.push(s > 0 ? tableSeat(gridSeat(g, u, w, 0, facing[0], facing[1], 0.47), 0.62, H.table) : gridSeat(g, u, w, 0, facing[0], facing[1], 0.47)); }
        if (s > 0) for (const t of [0.25, 0.75]) {
          const [u, w] = f.at(t * L, 1.12);
          stand([part([-0.66, 0.66], [-0.36, 0.36], [H.table - 0.05, H.table], rgba("hallOak"), true), part([-0.06, 0.06], [-0.06, 0.06], [0.06, H.table - 0.05], WOOD, true), part([-0.35, 0.35], [-0.25, 0.25], [0, 0.06], DEEP)], u, w, facing);
        }
      });
    }

    // North bays 1 and 2: the way to the servery, and the tray return.
    const [toServery, trays] = [D.servery, D.trays], step = north - 0.56;
    D.bays.slice(0, 2).forEach((bay, i) => {
      const f = line([bay[0] - 0.05, step], [bay[1] + 0.05, step]), hole = i ? trays : toServery, t: Span = [hole[0] - bay[0] + 0.05, hole[1] - bay[0] + 0.05], tall = i ? 2.2 : 2.75;
      f.wall(head, step - back, [[wainscot, WOOD], [head, SAGE]], [{ t, y: [i ? 0.9 : 0, tall] }]);
      f.panels([0, t[0] - 0.16], wainscot, [0.9, wainscot - 0.85]);
      f.panels([t[1] + 0.16, f.length], wainscot, [0.9, wainscot - 0.85]);
      f.box(detail, [0, f.length], [0, 0.1], [wainscot - 0.1, wainscot], RAISED);
      f.casing(t, tall);
      if (!i) return;
      const deep = step - back;
      f.box(solid, t, [-deep - 0.75, -deep - 0.65], [0, tall + 0.1], rgba("steel", 0.75));
      for (const k of [[t[0] - 0.1, t[0]], [t[1], t[1] + 0.1]] as const) f.box(solid, k, [-deep - 0.7, -deep], [0, tall + 0.1], rgba("steel", 0.85));
      f.box(solid, t, [-deep - 0.7, -deep], [tall, tall + 0.1], rgba("steel"));
      f.box(solid, t, [-deep - 0.65, 0.06], [0.86, 0.92], rgba("steel"));
      f.box(detail, t, [-deep - 0.55, -deep - 0.05], [0.92, 0.935], IRON);
      f.box(glow, [t[0] + 0.3, t[1] - 0.3], [-deep - 0.3, -deep - 0.2], [tall - 0.04, tall - 0.01], LAMP);
    });
    // The servery's side of that wall, as plain as the rest of the servery.
    const lining = line([toServery[0] - 0.3, back - 0.02], [-92.1, back - 0.02]);
    lining.wall(I.serveryHeight, 0.16, [[1.2, WOOD], [I.serveryHeight, PLASTER]]);
    line([-81.6, back - 0.02], [toServery[1] + 0.3, back - 0.02]).wall(I.serveryHeight, 0.02, [[1.2, WOOD], [I.serveryHeight, PLASTER]]);

    slab(solid, [toServery[0] - 0.3, toServery[1] + 0.3], [back - 0.04, back - 0.02], [2.75, I.serveryHeight], PLASTER);

    // East wall: a panelled blind arch round the doors to the cross hall.
    const pass = D.door, [doorHead, wall]: [number, Bands] = [2.5, [[wainscot, WOOD], [eave, SAGE]]];
    const e = line([east, back], [east, flip(back)]);
    e.wall(eave, 1.12, wall, [{ t: [pass[0] - back, pass[1] - back], y: [0, doorHead] }]);
    line([east + 1.13, pass[1] + 0.6], [east + 1.13, pass[0] - 0.6]).wall(I.corridorHeight, 0.01, [[I.corridorHeight, PLASTER]], [], doorHead);
    e.panels([north - back, pass[0] - back - 0.16], wainscot, [0.9, wainscot - 0.85]);
    e.panels([pass[1] - back + 0.16, south - back], wainscot, [0.9, wainscot - 0.85]);
    e.casing([pass[0] - back, pass[1] - back], doorHead);
    e.swing([pass[0] - back, pass[1] - back], doorHead, 0, true);
    e.box(detail, [pass[0] - back - 0.2, pass[1] - back + 0.2], [0, 0.1], [wainscot - 0.1, wainscot], RAISED);
    const blind = 2.75, spring = 4, apex = 5.6;
    addPolygon(detail, g, [[east - 0.03, mid - blind, wainscot], ...times(15, (i): GridPoint3 => { const s = -1 + i / 7; return [east - 0.03, mid + s * blind, tudor(s, spring, apex)]; }), [east - 0.03, mid + blind, wainscot]], WOOD);
    for (let i = 1; i < 7; i++) { const s = -1 + i * 2 / 7; slab(detail, [east - 0.06, east - 0.03], [mid + s * blind - 0.045, mid + s * blind + 0.045], [wainscot, tudor(s, spring, apex)], RAISED); }
    slab(detail, [east - 0.065, east - 0.03], [mid - blind, mid + blind], [4.05, 4.15], RAISED);
    archTrim(east - 0.06, mid, blind, spring, apex);

    // West wall: the same arch, open to the bay.
    const wEdge = D.bayArch, thick = 0.56;
    for (const [a, b] of [[flip(back), mid + wEdge], [mid - wEdge, back]] as const) {
      const f = line([west, a], [west, b]);
      f.wall(eave, thick, wall);
      const inside: Span = a > mid ? [a - south, f.length - 0.13] : [0.13, north - b < 0 ? f.length : f.length - (north - back)];
      f.panels(inside, wainscot, [0.9, wainscot - 0.85]);
    }
    slab(solid, [west - thick, west], [mid - wEdge, mid + wEdge], [apex, eave], SAGE);
    for (let i = 0; i < 14; i++) {
      const s0 = -1 + i / 7, s1 = -1 + (i + 1) / 7, w0 = mid + s0 * wEdge, w1 = mid + s1 * wEdge, y0 = tudor(s0, spring, apex), y1 = tudor(s1, spring, apex);
      for (const u of [west, west - thick]) addPolygon(solid, g, [[u, w0, y0], [u, w1, y1], [u, w1, apex], [u, w0, apex]], SAGE);
      addPolygon(solid, g, [[west, w0, y0], [west, w1, y1], [west - thick, w1, y1], [west - thick, w0, y0]], WOOD);
    }
    for (const k of [-1, 1]) slab(detail, [west - thick, west], [mid + k * wEdge - 0.02, mid + k * wEdge + 0.02], [0, spring + 0.05], WOOD);
    archTrim(west + 0.05, mid, wEdge, spring, apex);
    archTrim(west - thick - 0.05, mid, wEdge, spring, apex);
    for (const u of [west, east]) addPolygon(solid, g, [[u, north - 0.1, eave], [u, south + 0.1, eave], [u, mid, ridge]], SAGE);

    // Boarded roof on trusses with arched braces.
    const half = mid - north, rise = ridge - eave, slope = Math.hypot(half, rise), c = half / slope, k = rise / slope;
    for (const s of [-1, 1] as const) {
      const at = (d: number, off = 0): readonly [number, number] => [mid + s * (half - d * c - off * k), eave + d * k - off * c];
      const [nx, nz] = gridPoint(g, 0, -s * k);
      addPolygon(solid, g, [[west, ...at(0, -0.05)], [east, ...at(0, -0.05)], [east, ...at(slope, -0.05)], [west, ...at(slope, -0.05)]], WOOD);
      surface(detail, EBI_FINISHES, [[west, 0], [east, 0], [east, slope], [west, slope]], (u, d) => world(u, ...at(d)), [nx, -c, nz], PALE, { pattern: "wood", repeat: [2.4, 0.96], from: [west, 0] });
      for (const d of [slope / 3, slope * 2 / 3]) beam([west, ...at(d, 0.1)], [east, ...at(d, 0.1)], 0.16, 0.22, WOOD);
      for (let u = west + 1.35; u < east - 0.5; u += 1.35) beam([u, ...at(0, 0.02)], [u, ...at(slope, 0.02)], 0.08, 0.05, RAISED);
    }
    slab(detail, [west, east], [mid - 0.13, mid + 0.13], [ridge - 0.42, ridge], WOOD);
    for (const u of [west + 0.2, ...D.piers, east - 0.2]) {
      const foot = eave - 0.2, rafter = (s: number): number => foot + (ridge - 0.2 - foot) * (1 - Math.abs(s)), at = (s: number, y: number): GridPoint3 => [u, mid + s * (half - 0.1), y];
      const arch = (s: number): number => eave - 0.5 + 1.95 * (1 - Math.abs(s) ** 2.3), crown = arch(0);
      for (const s of [-1, 1] as const) {
        const w = mid + s * half, inner = (d: number): Span => (s < 0 ? [w, w + d] : [w - d, w]);
        slab(detail, [u - 0.15, u + 0.15], inner(0.3), [4.95, eave], WOOD);
        slab(detail, [u - 0.2, u + 0.2], inner(0.36), [4.8, 4.95], RAISED);
        slab(detail, [u - 0.12, u + 0.12], inner(0.2), [4.5, 4.8], WOOD);
        beam(at(s, foot), at(0, ridge - 0.2), 0.26, 0.32, WOOD);
        beam(at(0, crown + 0.15), at(s * 0.36, rafter(0.36)), 0.16, 0.18, RAISED);
      }
      for (let i = 0; i < 12; i++) { const a = -0.96 + i * 0.16, b = a + 0.16; beam(at(a, arch(a)), at(b, arch(b)), 0.24, 0.3, WOOD); }
      const tie = 1 - (crown + 0.2 - foot) / (ridge - 0.2 - foot);
      beam(at(-tie, crown + 0.2), at(tie, crown + 0.2), 0.2, 0.16, RAISED);
      slab(detail, [u - 0.11, u + 0.11], [mid - 0.11, mid + 0.11], [crown, ridge - 0.2], WOOD);
    }

    bay(D);
    for (const [a, b] of D.bays) wheel((a + b) / 2, mid, 5, ridge - 0.4, 0.74, 10);
    const bracket = (u: number, w: number, reach: Uw): void => {
      const tip: Uw = [u + reach[0], w + reach[1]];
      beam([u, w, 4.42], [tip[0], tip[1], 4.42], 0.04, 0.13, IRON);
      wheel(tip[0], tip[1], 3.55, 4.42, 0.32, 6);
    };
    for (const u of D.piers) for (const s of [-1, 1]) bracket(u, mid + s * half, [0, -s * 0.7]);
    for (const s of [-1, 1]) bracket(west, mid + s * (half - 0.85), [0.6, 0]);

    // Two files of long tables with an aisle between the doors and the bay.
    D.rows.forEach((u, i) => {
      if (i && i < D.rows.length - 1) trestle(u, D.files[0], [1, 0], 2.4, 0.9, 4, { shakers: true });
      trestle(u, D.files[1], [1, 0], 1.85, 0.9, 3);
    });
  }

  /** The eight sided bay at the west end, glazed on four sides, with a bench round it and two round tables. */
  function bay(D: typeof H.dining): void {
    const { west, mid, wainscot } = D, u0 = west - 0.56, ceiling = 5.9, head = 5.35, sides = D.octagon, north = D.bayNorth;
    addPrism(solid, g, [[u0 + 0.1, sides[0]![1] + 0.3], ...sides, [u0 + 0.1, sides[3]![1] - 0.3]], -I.slabPad, -0.004, WOOD);
    floor([[u0 - 0.04, sides[0]![1]], ...sides, [u0 - 0.04, sides[3]![1]]], "herringbone", H.herringbone, rgba("hallFloor"));
    slab(solid, [-94.6, u0], [-57.7, -47.2], [ceiling, ceiling + 0.2], PANEL);
    line([-92.3, north], [u0, north]).wall(ceiling, north + 57.4, [[wainscot, WOOD], [ceiling, SAGE]]);
    const n = line([-91.2, north], [u0, north]);
    n.panels([0, n.length], wainscot, [0.9, wainscot - 0.85]);
    const glazed = [line([u0, sides[0]![1]], sides[0]!), line(sides[0]!, sides[1]!), line(sides[1]!, sides[2]!), line(sides[2]!, sides[3]!)];
    glazed.forEach((f, i) => {
      const c = i ? f.length / 2 : f.length - 1.96, lights: Span[] = [[c - 1, c - 0.09], [c + 0.09, c + 1]];
      f.glazing(lights, [H.sill, head], ceiling, [3, 4.2], WOOD);
      f.box(detail, [0, f.length], [0, 0.16], [ceiling - 0.2, ceiling], RAISED);
      f.box(detail, [c - 0.06, c + 0.06], [0, 0.1], [H.sill, head], RAISED);
      f.box(solid, [0.1, f.length - 0.1], [0, 0.46], [0, 0.4], WOOD);
      f.box(detail, [0.2, f.length - 0.2], [0.02, 0.48], [0.4, 0.46], WINGS);
    });
    for (const p of sides) { const [x, z] = gridPoint(g, p[0], p[1]); addCylinder(solid, x, 0, z, 0.24, ceiling, 8, RAISED); }
    for (const s of [-1, 1]) {
      const u = -89.6, w = mid + s * 1.6, r = 0.68;
      disc(u, w, r, H.table - 0.05, 0.05, rgba("hallOak"));
      disc(u, w, 0.09, 0.06, H.table - 0.11, WOOD, solid, 8);
      disc(u, w, 0.34, 0, 0.06, DEEP, detail, 10);
      stand(times(5, (i) => { const turn = i * 72 + 36, a = turn * Math.PI / 180; return atTable(Math.sin(a) * (r + 0.12), Math.cos(a) * (r + 0.12), turn + 180, r); }).flat(), u, w, [1, 0]);
      wheel(-90.3, w, 3.7, ceiling, 0.32, 6);
    }
  }

  function lobby(): void {
    const L = H.lobby, { west, east, north } = L, south = H.lobbySouth, top = I.lobbyHeight, rail = RAIL, wall: Bands = [[rail, WOOD], [top, PLASTER]];
    floor(rect([west - 0.3, east + 0.3], [north - 0.1, south + 0.3]), "terrazzo", [1.2, 1.2], rgba("hallTerrazzo"));
    border([west, east], [L.desk[1], south]);

    // North wall: two pairs of windows behind the desk and the door to the courtyard.
    const exit = L.courtyard, n0 = line([west, north], [exit[0] - 0.4, north]), n1 = line([exit[0] - 0.4, north], [east, north]);
    n0.glazing(L.windows.map(([a, b]): Span => [a - west, b - west]), [H.sill, 3.5], top, [2.7], PLASTER);
    n0.box(detail, [0, n0.length], [0, 0.12], [H.sill - 0.06, H.sill], RAISED);
    n0.box(detail, [0, n0.length], [0, 0.02], [0, H.sill - 0.06], WOOD);
    const way: Span = [0.4, 0.4 + exit[1] - exit[0]];
    n1.wall(top, 0.12, wall, [{ t: way, y: [0, 2.7] }]);
    n1.casing(way, 2.7, 0.13);
    n1.panels([way[1] + 0.13, n1.length], rail, [], 0.3);

    // West wall with the wide way to the cross hall, and the round posts at its sides.
    const link = L.link, w0 = line([west, south], [west, link[1]]), w1 = line([west, link[0]], [west, north]);
    for (const f of [w0, w1]) { f.wall(top, 0.26, wall); f.panels([0, f.length], rail, [], 0.3); }
    line([west, link[1]], [west, link[0]]).wall(top, 0.26, [[3.3, WOOD], [top, PLASTER]], [], 3);
    for (const w of link) disc(west - 0.05, w, 0.11, 0, 3, WOOD, solid, 12);

    const e = line([east, north - 0.2], [east, south]), room = L.meeting, hole: Span = [room[0] - north + 0.2, room[1] - north + 0.2];
    e.wall(top, 0.34, wall, [{ t: hole, y: [0, 2.5] }]);
    e.casing(hole, 2.5, 0.13);
    e.swing(hole, 2.5, 1, true);
    e.panels([0.2, hole[0] - 0.13], rail, [], 0.3);
    e.panels([hole[1] + 0.13, e.length], rail, [], 0.3);

    const s = line([east + 0.34, south], [west - 0.26, south]), from = (u: Span): Span => [east + 0.34 - u[1], east + 0.34 - u[0]], front = from(L.vestibule), closets = L.closets.map(from);
    s.wall(top, 0.16, wall, [{ t: front, y: [0, 2.75] }, ...closets.map((t) => ({ t, y: [0, 2.3] as Span }))]);
    for (const t of closets) s.shut(t, 2.3, -0.01);
    s.casing(front, 2.75);
    s.swing(front, 2.75, 0, true);
    const solidRuns: Span[] = [[0.34, closets[1]![0]], [closets[1]![1], closets[0]![0]], [closets[0]![1], front[0]]];
    for (const [a, b] of solidRuns) s.panels([a + 0.17, b - 0.17], rail, [], 0.3);

    // The desk stands between panelled piers under a beam.
    const [d0, d1] = L.desk, pierWood = (u: Span, w: Span): void => {
      slab(solid, u, w, [0, 3.75], WOOD);
      slab(detail, [u[0] - 0.05, u[1] + 0.05], [w[0] - 0.05, w[1] + 0.05], [0, 0.24], RAISED);
      for (const y of [rail - 0.1, 3.05, 3.6]) slab(detail, [u[0] - 0.05, u[1] + 0.05], [w[0] - 0.05, w[1] + 0.05], [y, y + 0.12], RAISED);
      for (const x of [u[0], u[1] - 0.08]) slab(detail, [x, x + 0.08], [w[0] - 0.02, w[1] + 0.02], [0.24, 3.6], RAISED);
    };
    for (const u of L.piers) pierWood(u, [d0, d1]);
    pierWood([west - 0.05, L.counters[0]![0]], [d0, d1]);
    pierWood([east - 0.12, east + 0.05], [d0, d1]);
    pierWood(L.piers[1]!, [north, north + 0.65]);
    slab(solid, [west, east], [d0 + 0.1, d1 - 0.1], [3.75, top], PLASTER);
    slab(detail, [west, east], [d0 + 0.05, d1 - 0.05], [3.75, 3.87], RAISED);
    for (const [a, b] of L.counters) {
      const back: Span = [d0 - 0.32, d0 + 0.2];
      slab(solid, [a, b], [d1 - 0.5, d1 - 0.12], [0, 1.05], WOOD);
      const face = line([a, d1 - 0.12], [b, d1 - 0.12]);
      face.panels([0, face.length], 1.05, [], 0.55);
      slab(solid, [a, b], [d1 - 0.62, d1 + 0.05], [1.05, 1.1], rgba("granite"));
      slab(solid, [a, b], back, [0.7, 0.74], rgba("hallOak"));
      for (const u of [a + 0.03, b - 0.08]) slab(solid, [u, u + 0.05], back, [0, 0.7], WOOD);
      slab(detail, [(a + b) / 2 - 0.27, (a + b) / 2 + 0.27], [d0 + 0.04, d0 + 0.07], [0.86, 1.2], IRON);
      slab(detail, [(a + b) / 2 - 0.1, (a + b) / 2 + 0.1], [d0 - 0.04, d0 + 0.12], [0.74, 0.86], IRON);
    }
    const [c0, c1] = L.counters[1]!;
    slab(solid, [c0, c1], [north, north + 0.5], [0, 0.82], WOOD);
    slab(solid, [c0 - 0.02, c1 + 0.02], [north, north + 0.54], [0.82, 0.86], rgba("granite"));

    // Ceiling, cornice and brackets as in the south gallery next door.
    beams([west, east], [d1 - 0.1, south], top, [4, 3], [2, 2], 0.2);
    beams([west, east], [north, d0 + 0.1], top, [4, 1], [2, 2], 0.2);
    for (const f of [w0, w1, e, s]) f.box(detail, [f === s ? 0.34 : 0, f === s ? f.length - 0.26 : f.length], [0, 0.13], [top - 0.26, top - 0.1], WOOD);
    for (const u of [0.25, 0.5, 0.75].map((x) => west + (east - west) * x)) for (const [a, b] of [[0, 0.24], [0.1, 0.16]] as const) slab(detail, [u - 0.09, u + 0.09], [south - b, south], [top - 0.62 + a, top - 0.26], a ? WOOD : RAISED);
    for (const u of [0.125, 0.625, 0.875].map((x) => west + (east - west) * x)) lantern(u, (d1 - 0.1 + south) / 2, top, 0.34);
    for (const u of [0.25, 0.75].map((x) => west + (east - west) * x)) lantern(u, (north + d0) / 2, top, 0.26);

    L.tables.forEach(([u, w], i) => {
      slab(solid, [u - 0.28, u + 0.28], [w - 0.28, w + 0.28], [0.44, 0.48], rgba("marble"));
      leg(u, w, 0.23, 0.44, DEEP);
      for (const a of [-1, 1]) for (const b of [-1, 1]) stand(i ? sofa(0.74, 0.76, 1, rgba("clubLeather"), rgba("clubLeather", 0.82)) : wing, u + a * 0.8, w + b * 0.92, [-a * DIAGONAL, -b * DIAGONAL]);
    });
  }

  function greatRoom(): void {
    const G = H.great, { west, east, north, south, screen, top } = G, library = G.library, wainscot = 3.3, picture = 4.35;
    const bands: Bands = [[wainscot, WOOD], [picture, RED], [top, WOOD]], shelfTop = library - 0.3;
    slab(solid, [west - 1, east + 0.8], [north - 0.35, south + 0.7], [-I.slabPad, -0.004], WOOD);
    floor(rect([west - 1, east + 0.8], [north - 0.3, south + 0.6]), "wood", [2.4, 0.96], rgba("hallFloor"));

    type Line = ReturnType<typeof line>;
    /** Paper and cornice above the picture rail. */
    const frieze = (f: Line, t: Span): void => {
      f.box(detail, t, [0, 0.09], [picture, picture + 0.22], WOOD);
      f.box(detail, t, [0, 0.13], [picture + 0.16, picture + 0.22], RAISED);
      f.print(t, [picture + 0.22, top - 0.42], 0.012, rgba("greatPaper"), "foliage", H.paper);
      for (const [y, o] of [[0.42, 0.12], [0.28, 0.28], [0.14, 0.46]] as const) f.box(detail, t, [0, o], [top - y, top - y + 0.14], y === 0.28 ? RAISED : WOOD);
    };
    const dado = (f: Line, t: Span): void => f.panels(t, wainscot, [0.85, 2.45], 0.62);
    const upTo = (u: Span, y: number, low = 0): Hole => ({ t: u, y: [low, y] });
    /** Paired lights at the back of a recess. */
    const paired = (f: Line, t: Span, o: number, door = false): void => {
      const back = line(f.at(t[0], o), f.at(t[1], o)), L = back.length;
      back.glazing(door ? [[0.1, 0.3 * L], [0.36 * L, 0.64 * L], [0.7 * L, L - 0.1]] : L < 1.2 ? [[0.02, L - 0.02]] : [[0.05, L / 2 - 0.08], [L / 2 + 0.08, L - 0.05]], [H.sill, 4.1], picture - 0.05, [3.05], WOOD, door ? 1 : -1);
      if (!door) back.box(solid, [0, L], [0, -o], [0, 0.44], WOOD);
      f.box(detail, [t[0] - 0.1, t[0]], [0, 0.05], [0, picture], RAISED);
      f.box(detail, [t[1], t[1] + 0.1], [0, 0.05], [0, picture], RAISED);
    };

    // West side, from the south: the gallery, the hearth, a window, the shut cloister door.
    const wt = (w: Span): Span => [south - w[1], south - w[0]], w = line([west, south], [west, north]), gallery = wt(G.gallery), window = wt(G.windows[0]!), cloister = wt(G.cloister), cut = south - screen;
    w.wall(top, 1.03, bands, [upTo(gallery, 3), upTo(window, picture - 0.05), upTo(cloister, 2.4)]);
    w.casing(gallery, 3);
    paired(w, window, -0.72);
    w.leaves(cloister, 2.4, -0.16);
    for (const t of [[0, gallery[0] - 0.16], [gallery[1] + 0.16, window[0] - 0.1], [window[1] + 0.1, cut - 0.22]] as Span[]) dado(w, t);
    frieze(w, [0, cut]);

    const et = (v: Span): Span => [v[0] - north, v[1] - north], e = line([east, north], [east, south]), study = et(G.study), east0 = et(G.windows[0]!), terrace = et(G.terrace), east1 = et(G.windows[1]!), cutE = screen - north;
    e.wall(top, 0.8, bands, [upTo(study, 2.55), upTo(east0, picture - 0.05), upTo(terrace, picture - 0.05), upTo(east1, picture - 0.05)]);
    e.shut(study, 2.55, -0.3);
    paired(e, east0, -0.5);
    paired(e, east1, -0.5);
    paired(e, terrace, -0.5, true);
    for (const t of [[cutE + 0.22, east0[0] - 0.1], [east0[1] + 0.1, terrace[0] - 0.1], [terrace[1] + 0.1, east1[0] - 0.1], [east1[1] + 0.1, e.length]] as Span[]) dado(e, t);
    frieze(e, [cutE, e.length]);

    // South wall and its bay.
    const st = (u: Span): Span => [east - u[1], east - u[0]], s = line([east, south], [west, south]), oriel = st(G.oriel), s0 = st(G.southWindows[0]!), s1 = st(G.southWindows[1]!);
    s.wall(top, 0.6, bands, [upTo(oriel, picture - 0.05), upTo(s0, picture - 0.05), upTo(s1, picture - 0.05)]);
    paired(s, s0, -0.34);
    paired(s, s1, -0.34);
    for (const t of [[0, s0[0] - 0.1], [s0[1] + 0.1, oriel[0] - 0.1], [oriel[1] + 0.1, s1[0] - 0.1], [s1[1] + 0.1, s.length]] as Span[]) dado(s, t);
    frieze(s, [0, s.length]);
    const [o0, o1] = G.oriel, out = south + 1.57, corner: Uw[] = [[o1, south + 0.55], [o1 - 0.55, out], [o0 + 0.55, out], [o0, south + 0.55]];
    addPrism(solid, g, corner, -I.slabPad, -0.004, WOOD);
    floor(corner, "wood", [2.4, 0.96], rgba("hallFloor"));
    slab(solid, [o0 - 0.2, o1 + 0.2], [south + 0.5, out + 0.3], [picture - 0.05, picture + 0.1], PANEL);
    for (const [i, p] of corner.slice(0, 3).entries()) {
      const f = line(p, corner[i + 1]!), L = f.length;
      f.glazing(i === 1 ? [0.2, 0.5, 0.8].map((t): Span => [t * L - 0.29, t * L + 0.29]) : [[0.22, L - 0.22]], [H.sill, 4.1], picture - 0.05, [3.05], WOOD);
      f.box(solid, [0, L], [0, 0.48], [0, 0.44], WOOD);
      f.box(detail, [0.05, L - 0.05], [0, 0.05], [0.44, H.sill], RAISED);
    }
    for (const t of [0.25, 0.5, 0.75]) seats.push(gridSeat(g, o0 + (o1 - o0) * t, out - 0.27, 0, 0, -1, 0.44));

    // The library under its lower ceiling, behind two square piers.
    const n = line([west, north], [east, north]), door: Span = [G.corridor[0] - west, G.corridor[1] - west];
    n.wall(library, 0.4, [[library, WOOD]], [upTo(door, 2.45)]);
    n.swing(door, 2.45, -1);
    slab(solid, [west - 0.2, east + 0.2], [north, screen], [library, library + 0.15], PANEL);
    // Plaster over the doorways on the side of the north hall and the gallery.
    slab(solid, [G.corridor[0] - 0.6, G.corridor[1] + 0.6], [north - 0.42, north - 0.4], [2.45, I.corridorHeight], PLASTER);
    beams([west, east], [north, screen], library, [3, 2], [2, 3], 0.16);
    const high = line([west, screen], [east, screen]);
    high.wall(top, 0.2, [[library, WOOD], [picture, RED], [top, WOOD]], [], shelfTop);
    high.box(detail, [0, high.length], [0, 0.08], [library - 0.02, library + 0.12], RAISED);
    frieze(high, [0, high.length]);
    for (const u of G.piers) for (const [pad, y] of [[0, [0, shelfTop]], [0.05, [0, 0.35]], [0.05, [shelfTop - 0.25, shelfTop]]] as [number, Span][]) slab(pad ? detail : solid, [u - 0.21 - pad, u + 0.21 + pad], [screen - 0.31 - pad, screen + 0.11 + pad], y, pad ? RAISED : WOOD);
    for (const [u0, u1] of [[west, west + 0.16], [east - 0.16, east]] as const) slab(solid, [u0, u1], [screen - 0.31, screen + 0.05], [0, shelfTop], WOOD);
    const spines = [rgba("bookTintA"), rgba("bookTintB"), rgba("bookTintC"), rgba("clubLeather"), rgba("limestone", 0.9), rgba("burgundyLeather")];
    const shelves = (f: Line, t: Span): void => {
      const deep = 0.36, count = Math.max(1, Math.round((t[1] - t[0]) / 0.95)), wide = (t[1] - t[0]) / count, rows = 7, base = 0.12, rise = (shelfTop - base - 0.14) / rows;
      f.box(solid, t, [0, 0.05], [0, shelfTop], DEEP);
      f.box(solid, t, [0, deep], [0, base], WOOD);
      f.box(detail, [t[0] - 0.02, t[1] + 0.02], [0, deep + 0.05], [shelfTop - 0.14, shelfTop], RAISED);
      for (let i = 0; i <= count; i++) { const at = Math.min(t[1] - 0.05, Math.max(t[0], t[0] + i * wide - 0.025)); f.box(solid, [at, at + 0.05], [0, deep], [base, shelfTop - 0.14], WOOD); }
      for (let r = 1; r < rows; r++) f.box(detail, t, [0, deep - 0.02], [base + r * rise - 0.03, base + r * rise], WOOD);
      for (let i = 0; i < count; i++) for (let r = 0; r < rows; r++) {
        let at = t[0] + i * wide + 0.05;
        const end = at + (wide - 0.1) * (0.45 + 0.5 * (((i * 7 + r * 5) % 9) / 8)), y = base + r * rise;
        for (let k = i * 3 + r * 5; at < end; k++) { const thick = 0.07 + 0.05 * (k % 3); f.flat([at, Math.min(end, at + thick)], [y, y + rise * (0.6 + 0.07 * (k % 4))], 0.26 + 0.02 * (k % 2), spines[k % spines.length]!); at += thick + 0.006; }
      }
    };
    shelves(n, [0.4, door[0] - 0.18]);
    shelves(n, [door[1] + 0.18, n.length - 0.02]);
    shelves(w, [cloister[1] + 0.2, w.length - 0.02]);
    n.casing(door, 2.45, 0.14);
    for (const u of [0.2, 0.5, 0.8]) lantern(west + (east - west) * u, (north + screen) / 2, library, 0.28);
    for (const u of G.readers) trestle(u, G.reading, [1, 0], 1.84, 0.96, 2, { ends: true });

    // Hearth between the two halves of the west wall.
    const hearth = south - G.hearth, stone = rgba("limestone");
    w.box(solid, [hearth - 0.95, hearth + 0.95], [0, 0.42], [0, 0.07], rgba("granite", 1.6));
    for (const k of [-1, 1]) w.box(solid, [hearth + (k < 0 ? -0.95 : 0.6), hearth + (k < 0 ? -0.6 : 0.95)], [0, 0.18], [0, 1.2], stone);
    w.box(solid, [hearth - 0.95, hearth + 0.95], [0, 0.18], [1.05, 1.45], stone);
    w.box(solid, [hearth - 1.08, hearth + 1.08], [0, 0.3], [1.45, 1.57], rgba("limestone", 1.05));
    w.box(solid, [hearth - 0.6, hearth + 0.6], [0, 0.04], [0, 1.05], [0.1, 0.09, 0.085, 1]);
    w.box(detail, [hearth - 0.9, hearth + 0.9], [0, 0.09], [1.57, wainscot], WOOD);
    for (const k of [-0.9, -0.3, 0.3, 0.8]) w.box(detail, [hearth + k, hearth + k + 0.1], [0.09, 0.12], [1.57, wainscot], RAISED);

    slab(solid, [west - 1, east + 0.8], [screen - 0.2, south + 0.6], [top, top + 0.2], PANEL);
    beams([west, east], [screen, south], top, [3, 4], [3, 2], 0.34);
    for (const u of [0.24, 0.76]) for (const v of [0.2, 0.52, 0.84]) lantern(west + (east - west) * u, screen + (south - screen) * v, 4.55, 0.55, top - 0.05);

    // Seating from the furniture on the plan, in the colors of the photo.
    const pair = ([u, v]: Uw, back: 1 | -1): void => {
      for (const a of [-1, 1]) stand(wing, u + a * 0.68, v, [-a * DIAGONAL, back * DIAGONAL]);
      roundTable(u, v - back * 0.34, 0.21, 0.52, rgba("marble"));
    };
    for (const [u, v, back] of G.pairs) pair([u, v], back);
    const [cu, cv] = G.group, leather = rgba("clubLeather");
    for (const [grow, y, tone] of [[0, 0.012, rgba("rugBlue")], [-0.12, 0.015, rgba("rugRed")], [-0.42, 0.018, rgba("limestone", 0.8)], [-0.5, 0.021, rgba("rugRed")]] as const) slab(detail, [cu - 2.1 - grow, cu + 2.1 + grow], [cv - 3 - grow, cv + 3 + grow], [0, y], tone);
    addPrism(detail, g, [[cu - 1, cv], [cu, cv - 1.7], [cu + 1, cv], [cu, cv + 1.7]], 0, 0.024, rgba("rugBlue"));
    addPrism(detail, g, [[cu - 0.6, cv], [cu, cv - 1.05], [cu + 0.6, cv], [cu, cv + 1.05]], 0, 0.027, rgba("limestone", 0.8));
    for (const k of [-1, 1] as const) {
      stand(sofa(2.15, 0.92, 3, leather, rgba("clubLeather", 0.82)), cu, cv + k * 2.17, [0, -k]);
      for (const a of [-1, 1]) roundTable(cu + a * 1.38, cv + k * 2.1, 0.22, 0.52, rgba("marble"));
      stand(club(leather), cu + 1.38, cv + k * 1.32, [-1, 0]);
      stand(wing, cu - 1.38, cv + k * 1.32, [1, 0]);
      roundTable(cu, cv + k * 0.92, 0.47, 0.43, rgba("marble"));
    }
    for (const [u, v] of G.rounds) {
      roundTable(u, v, 0.6, 0.5, rgba("marble"));
      for (const a of [90, 210, 330]) { const r = a * Math.PI / 180; stand(sofa(0.72, 0.72, 1, rgba("tubGrey"), rgba("tubGrey", 0.8)), u + Math.sin(r) * 1.12, v + Math.cos(r) * 1.12, [-Math.sin(r), -Math.cos(r)]); }
    }
  }

  /** The way from the lounge to the dining hall, past the restrooms. */
  function crossHall(): void {
    const { u, w, north, south } = H.cross, top = I.corridorHeight;
    terrazzo([u[0], u[1] + 0.3], w);
    border(u, w, 0.25);
    const n = line([u[0], w[0]], [u[1], w[0]]), s = line([u[1], w[1]], [u[0], w[1]]);
    n.plain(top, { fixed: north.map(([a, b]): Span => [a - u[0], b - u[0]]) });
    s.plain(top, { fixed: [[u[1] - south[1], u[1] - south[0]]] });
    fountains(n, 0.75);
    beams(u, w, top, [2, 1], [2, 3], 0.16);
    for (const k of [0.25, 0.75]) lantern(u[0] + (u[1] - u[0]) * k, (w[0] + w[1]) / 2, top, 0.28);
  }

  function vestibule(): void {
    const { neck, room, w, gallery } = H.vestibule, top = I.lobbyHeight, [n0, w0, w1, s1] = w, [a, b] = neck, [c, d] = room;
    terrazzo(room, [n0, s1]);
    border(room, [w0, w1], 0.2);
    // Clockwise from the lobby's doorway, so each corner starts where the last wall ended.
    const corners: Uw[] = [[b, n0], [b, w0], [d, w0], [d, w1], [b, w1], [b, s1], [a, s1], [a, w1], [c, w1], [c, w0], [a, w0], [a, n0]];
    for (let i = 1; i < corners.length; i++) {
      const f = line(corners[i - 1]!, corners[i]!);
      f.plain(top, i === 3 ? { open: [[gallery[0] - w0, gallery[1] - w0]] } : i === 6 ? { exits: [[0.14, f.length - 0.14]], head: 2.75 } : {});
      if (i === 3) f.swing([gallery[0] - w0, gallery[1] - w0], 2.5, 0);
    }
    beams(room, [w0, w1], top, [1, 1], [2, 2], 0.2);
    lantern((c + d) / 2, (w0 + w1) / 2, top, 0.34);
  }

  /** The exhibition gallery, from its published photo: triple lancets, brackets and a timbered ceiling in seven bays. */
  function gallery(): void {
    const { u, w, bay, first, meeting, exit, lancet } = H.gallery, top = I.corridorHeight, [spring, apex] = lancet.arch, half = lancet.width / 2;
    terrazzo(u, w);
    for (let i = 0; i < 7; i++) border([Math.max(u[0], first + (i - 0.5) * bay), Math.min(u[1], first + (i + 0.5) * bay)], w, 0.2);
    const n = line([u[0], w[0]], [u[1], w[0]]), doors = meeting.map(([a, b]): Span => [a - u[0], b - u[0]]);
    n.plain(top, { open: doors });
    doors.forEach((t, i) => n.swing(t, 2.5, i ? 1 : -1));
    line([u[1], w[0]], [u[1], w[1]]).plain(top, { exits: [[exit[0] - w[0], exit[1] - w[0]]] });
    const s = line([u[1], w[1]], [u[0], w[1]]), centres = times(21, (i) => u[1] - (first + Math.floor(i / 3) * bay + (i % 3 - 1) * lancet.pitch)).reverse();
    s.wall(top, 0.42, [[RAIL, WOOD], [top, PLASTER]], centres.map((t) => ({ t: [t - half, t + half], y: [RAIL, apex] })));
    s.panels([0, s.length], RAIL, [], 0.24);
    s.box(detail, [0, s.length], [0, 0.13], [top - 0.26, top - 0.1], WOOD);
    for (const t of centres) {
      s.box(glass, [t - half, t + half], [-0.36, -0.32], [RAIL, apex], [...I.glassDiffuse, 1]);
      s.box(detail, [t - half, t + half], [-0.3, 0.06], [RAIL, RAIL + 0.04], RAISED);
      s.flat([t - 0.012, t + 0.012], [RAIL, apex], -0.31, IRON);
      for (let y = RAIL + 0.4; y < apex - 0.3; y += 0.4) s.flat([t - half, t + half], [y - 0.012, y + 0.012], -0.309, IRON);
      // The two corners that turn each square head into a point.
      for (const k of [-1, 1]) addPolygon(solid, g, [[1, 1], [1, 0], [8 / 9, 1 / 3], [5 / 9, 2 / 3], [0, 1]].map(([x, y]): GridPoint3 => [...s.at(t + k * half * x!, 0.001), spring + (apex - spring) * y!]), PLASTER);
    }
    for (let i = 0; i < 7; i++) {
      const mid = first + i * bay, span: Span = [Math.max(u[0], mid - bay / 2), Math.min(u[1], mid + bay / 2)];
      beams(span, w, top, [1, 1], [4, 3], 0.12);
      lantern(mid, (w[0] + w[1]) / 2, top, 0.3);
      if (!i) continue;
      const at = span[0];
      slab(solid, [at - 0.15, at + 0.15], w, [top - 0.24, top], PLASTER);
      for (const [edge, k] of [[w[0], 1], [w[1], -1]] as const) for (const [deep, low, high] of [[0.24, 0.42, 0.24], [0.16, 0.62, 0.42]] as const)
        slab(detail, [at - 0.09, at + 0.09], k > 0 ? [edge, edge + deep] : [edge - deep, edge], [top - low, top - high], deep > 0.2 ? RAISED : WOOD);
    }
  }

  /** Multi-purpose room, with the stubs its folding partition closes against. */
  function meetingRoom(): void {
    const { u, w, exits, windows, closets, tables, stubs } = H.meeting, top = I.lobbyHeight, doors = H.gallery.meeting, L = H.lobby;
    line([u[0], w[1]], [u[0], w[0]]).plain(top, { open: [[w[1] - L.meeting[1], w[1] - L.meeting[0]]], depth: u[0] - L.east - 0.36 });
    line([u[1], w[0]], [u[1], w[1]]).plain(top, { fixed: closets.map(([a, b]): Span => [a - w[0], b - w[0]]) });
    line([u[1], w[1]], [u[0], w[1]]).plain(top, { open: doors.map(([a, b]): Span => [u[1] - b, u[1] - a]) });
    const [a, b] = [exits[0]![1] + 1, exits[1]![0] - 1];
    line([u[0], w[0]], [a, w[0]]).plain(top, { exits: [[exits[0]![0] - u[0], exits[0]![1] - u[0]]] });
    line([b, w[0]], [u[1], w[0]]).plain(top, { exits: [[exits[1]![0] - b, exits[1]![1] - b]] });
    const n = line([a, w[0]], [b, w[0]]);
    n.glazing(windows.map(([p, q]): Span => [p - a, q - a]), [H.sill, 3.5], top, [2.7], PLASTER);
    n.box(detail, [0, n.length], [0, 0.03], [0, H.sill], WOOD);
    n.box(detail, [0, n.length], [0, 0.13], [top - 0.26, top - 0.1], WOOD);
    for (const span of [[w[0], w[0] + 1], [w[1] - 1, w[1]]] as const) {
      slab(solid, stubs, span, [0, top], WOOD);
      slab(detail, [stubs[0] - 0.05, stubs[1] + 0.05], [span[0] - 0.05, span[1] + 0.05], [0, 0.24], RAISED);
    }
    beams(u, w, top, [4, 3], [2, 2], 0.24);
    for (const [x, y] of tables) trestle(x, y, [0, 1], 2.4, 0.9, 3);
  }

  /** The library hall with its music rooms, and the lobby of stair 6 off its east side. */
  function libraryHall(): void {
    const { u, w, alcove, west, exit, stair, guest } = H.hall, top = I.corridorHeight, [far, low, high] = [alcove.u, ...alcove.w];
    slab(solid, [u[1] - 0.1, far], alcove.w, [-I.slabPad, -0.004], WOOD);
    slab(solid, [u[1], far + 0.2], [low - 0.2, high + 0.2], [top, top + 0.2], PANEL);
    terrazzo(u, w);
    terrazzo([u[1], far], alcove.w);
    border(u, w, 0.2);
    line([u[0], w[1]], [u[0], w[0]]).plain(top, { fixed: west.map(([a, b]): Span => [w[1] - b, w[1] - a]) });
    line([u[0], w[0]], [u[1], w[0]]).plain(top, { exits: [[exit[0] - u[0], exit[1] - u[0]]] });
    line([u[1], w[0]], [u[1], low]).plain(top);
    line([u[1], high], [u[1], w[1]]).plain(top);
    line([u[1], low], [far, low]).plain(top, { fixed: [[stair[0] - u[1], stair[1] - u[1]]] });
    line([far, low], [far, high]).plain(top, { fixed: [[guest[0] - low, guest[1] - low]] });
    const s = line([far, high], [u[1], high]);
    s.plain(top);
    fountains(s, 1.2);
    beams(u, w, top, [1, 5], [2, 2], 0.16);
    beams([u[1], far], alcove.w, top, [2, 1], [2, 2], 0.16);
    for (const k of [0.1, 0.5, 0.9]) lantern((u[0] + u[1]) / 2, w[0] + (w[1] - w[0]) * k, top, 0.28);
    lantern((u[1] + far) / 2, (low + high) / 2, top, 0.28);
  }

  dining();
  lobby();
  greatRoom();
  crossHall();
  vestibule();
  gallery();
  meetingRoom();
  libraryHall();
  // The great room's half of the vault doors.
  const [g0, g1] = H.great.gallery;
  line([H.great.west - 1.035, g1 + 0.5], [H.great.west - 1.035, g0 - 0.5]).plain(3, { exits: [[0.5, 0.5 + g1 - g0]] });
  return H.lamps.map(([u, w, y, range, intensity]) => { const [x, z] = gridPoint(g, u, w); return { x, y: I.elevation + y, z, range, intensity }; });
}
