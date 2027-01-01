import { KIRKLAND_UPPER } from "../../shared/kirklandFloorsPlan";
import { KIRKLAND_LEVEL1, kirklandU, kirklandW, type KirklandLine } from "../../shared/kirklandPlan";
import { gridPoint, toGrid } from "../../shared/grid";
import { furnitureOnPlan, type FurnitureKind } from "../../shared/interiorFurniture";
import { snapWalls } from "../../shared/snapWalls";
import { CONFIG } from "../core/config";
import { rectMinus, ramp } from "./alumniFloors";
import { emptyMesh, type MeshData } from "./buildingGeometry";
import type { BuildingEntrance } from "./buildingEntrances";
import { addElevator } from "./elevatorPart";
import { addBeam, addPolygon, addPrism, uwBox, type GridPoint3, type InteriorBuild, type InteriorElevator, type InteriorStorey } from "./interiorParts";

const K = CONFIG.kirklandInterior, L = K.lobby, C = L.colors, R = K.stair, M = K.pxPerM;
type Span = [number, number];
type Rect = { u: Span; w: Span };

const span = (a: number, b: number): Span => [Math.min(a, b), Math.max(a, b)];
/** Level 1 plan pixels to a grid rect. */
const px = ([x0, x1, y0, y1]: readonly [number, number, number, number]): Rect =>
  ({ u: span(kirklandU(y0), kirklandU(y1)), w: span(kirklandW(x0), kirklandW(x1)) });

type Tint = readonly number[];
const box = (m: MeshData, r: Rect, y: number, h: number, c: Tint): void => uwBox(m, K.grid, r.u[0], r.u[1], r.w[0], r.w[1], y, h, c);
const point = (x: number, y: number, h: number): GridPoint3 => [kirklandU(y), kirklandW(x), h];

/** Inner faces of the lobby's end walls. */
const ENDS: Span = [L.ends[0]! + L.arch.depth * M, L.ends[1]! - L.arch.depth * M];

/** Oak handrail over black ironwork, from a to b along the slope people walk on, on a white stringer. */
function ironRail(m: MeshData, a: GridPoint3, b: GridPoint3): void {
  const at = (t: number, h: number): GridPoint3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + h];
  const beam = (t0: number, h0: number, t1: number, h1: number, w: number, d: number, c: Tint): void => addBeam(m, K.grid, at(t0, h0), at(t1, h1), w, d, c);
  const [low, high] = R.bars as Span, middle = (low + high) / 2;
  beam(0, 0, 1, 0, R.stringer[0]!, R.stringer[1]!, R.paint);
  beam(0, R.hand[0]!, 1, R.hand[0]!, R.hand[1]!, R.hand[2]!, R.oak);
  for (const h of [low, high]) beam(0, h, 1, h, R.bar, R.bar, R.iron);
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / R.panel));
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, t = (t0 + t1) / 2;
    if (i) beam(t0, 0, t0, R.hand[0]!, R.post, R.post, R.iron);
    beam(t0, low, t1, high, R.bar, R.bar, R.iron);
    beam(t0, high, t1, low, R.bar, R.bar, R.iron);
    beam(t, middle - R.rosette / 2, t, middle + R.rosette / 2, R.rosette, R.bar * 2, R.iron);
  }
}

/** White newel post standing on y. */
function newel(m: MeshData, u: number, w: number, y: number): void {
  const post = (size: number, base: number, h: number): void => box(m, { u: [u - size / 2, u + size / 2], w: [w - size / 2, w + size / 2] }, y + base, h, R.paint);
  post(R.newel, -R.stringer[1]! / 2, R.newelHeight + R.stringer[1]! / 2);
  post(R.newelBase[0]!, -R.stringer[1]! / 2, R.newelBase[1]! + R.stringer[1]! / 2);
  post(R.newelCap[0]!, R.newelHeight, R.newelCap[1]!);
}

/** Black metal round an opening in a side wall of the lobby, x0 to x1. */
function portalLining(m: MeshData, x0: number, x1: number, at: number, thick: number, y: number, head: number): void {
  const deep = (thick / 2 + L.proud) * M, t = L.lining * M;
  for (const x of [x0, x1 - t]) box(m, px([x, x + t, at - deep, at + deep]), y, head, C.metal);
  box(m, px([x0, x1, at - deep, at + deep]), y + head - L.lining, L.lining, C.metal);
  box(m, px([x0, x1, at - deep, at + deep]), y, L.tile.y, C.metal);
}

/** White wall between two openings, standing out round recessed panels. Over an opening (base above the floor) it is plain. */
function panelledWall(m: MeshData, from: number, to: number, face: number, y: number, base = 0): void {
  const x0 = Math.max(from, ENDS[0]), x1 = Math.min(to, ENDS[1]), { cladding, every, margin, low, high } = L.panel;
  if (x1 <= x0) return;
  const clad = (a: number, b: number, bottom: number, top: number): void =>
    box(m, px([a, b, face, face + (face < (L.sides[0]! + L.sides[1]!) / 2 ? 1 : -1) * cladding * M]), y + bottom, top - bottom, C.wall);
  const n = Math.round((x1 - x0) / M / every), wide = (x1 - x0) / Math.max(1, n);
  if (!n || base) return clad(x0, x1, base, K.storey - K.slab);
  clad(x0, x1, 0, low);
  clad(x0, x1, high, K.storey - K.slab);
  for (let i = 0; i <= n; i++) clad(Math.max(x0, x0 + i * wide - margin * M), Math.min(x1, x0 + i * wide + margin * M), low, high);
}

/** End wall of the lobby between x0 and x1 with a segmental arch through it. */
function endArch(m: MeshData, x0: number, x1: number, y: number): void {
  const { width, crown, rise, strips } = L.arch, half = width / 2, radius = (half * half + rise * rise) / (2 * rise), top = y + K.storey - K.slab;
  const middle = (L.sides[0]! + L.sides[1]!) / 2, edges: Span = [middle - half * M, middle + half * M], t = L.lining;
  // The piers run on into the thick side walls.
  box(m, px([x0, x1, L.sides[0]! - 4, edges[0]]), y, K.storey, C.wall);
  box(m, px([x0, x1, edges[1], L.sides[1]! + 4]), y, K.storey, C.wall);
  for (const at of [edges[0], edges[1] - t * M]) box(m, px([x0, x1, at, at + t * M]), y, crown - rise, C.metal);
  box(m, px([x0, x1, edges[0], edges[1]]), y, L.tile.y, C.metal);
  const under = (s: number): number => y + crown - radius + Math.sqrt(radius * radius - s * s);
  for (let i = 0; i < strips; i++) {
    const s0 = -half + (i * width) / strips, s1 = s0 + width / strips, a = middle + s0 * M, b = middle + s1 * M, h0 = under(s0), h1 = under(s1);
    for (const x of [x0, x1]) {
      addPolygon(m, K.grid, [point(x, a, h0), point(x, b, h1), point(x, b, top), point(x, a, top)], C.wall);
      addPolygon(m, K.grid, [point(x, a, h0 - t), point(x, b, h1 - t), point(x, b, h1), point(x, a, h0)], C.metal);
    }
    addPolygon(m, K.grid, [point(x0, a, h0 - t), point(x0, b, h1 - t), point(x1, b, h1 - t), point(x1, a, h0 - t)], C.metal);
  }
}

/** The level 2 lobby as renovated in 2024: end arches, dark tile, cove ceiling and a few pale seats. Its side walls are drawn with the other walls. */
function buildLobby(m: Record<"solid" | "detail" | "glow", MeshData>, y: number): void {
  const inset = L.panel.cladding * M, [y0, y1] = [L.sides[0]! + inset, L.sides[1]! - inset], [x0, x1] = ENDS;
  endArch(m.solid, L.ends[0]!, x0, y);
  endArch(m.solid, x1, L.ends[1]!, y);

  const T = L.tile, [long, wide] = [T.size[0]! * M, T.size[1]! * M], joint = (T.joint * M) / 2, middle: Span = [(x0 + x1) / 2, (y0 + y1) / 2];
  box(m.detail, px([x0, x1, L.sides[0]!, L.sides[1]!]), y, T.y / 2, C.joint);
  const columns = Math.ceil((x1 - x0) / long / 2), rows = Math.ceil((y1 - y0) / wide / 2);
  for (let i = -columns; i < columns; i++) for (let j = -rows; j < rows; j++) {
    const a = Math.max(x0, middle[0] + i * long + joint), b = Math.min(x1, middle[0] + (i + 1) * long - joint), c = Math.max(y0, middle[1] + j * wide + joint), d = Math.min(y1, middle[1] + (j + 1) * wide - joint);
    if (b <= a || d <= c) continue;
    const shade = T.shades[(((i * 5 + j * 7) % T.shades.length) + T.shades.length) % T.shades.length]!;
    addPolygon(m.detail, K.grid, [point(a, c, y + T.y), point(b, c, y + T.y), point(b, d, y + T.y), point(a, d, y + T.y)], [C.tile[0]! * shade, C.tile[1]! * shade, C.tile[2]! * shade, 1]);
  }

  // The ceiling hangs clear of the walls, with the light strip in the gap.
  const { cove, thickness, glowY } = L.ceiling, gap = cove * M;
  box(m.detail, px([x0 + gap, x1 - gap, y0 + gap, y1 - gap]), y + L.ceiling.y, thickness, C.ceiling);
  for (const strip of [[x0, x1, y0, y0 + gap], [x0, x1, y1 - gap, y1], [x0, x0 + gap, y0 + gap, y1 - gap], [x1 - gap, x1, y0 + gap, y1 - gap]] as const) box(m.glow, px(strip), y + glowY, thickness, C.cove);

  for (const [x, at] of L.rugs) {
    const [w, d] = [L.rug.size[0]! * M / 2, L.rug.size[1]! * M / 2], b = L.rug.border * M;
    box(m.detail, px([x! - w, x! + w, at! - d, at! + d]), y, L.rug.y, C.rugEdge);
    box(m.detail, px([x! - w + b, x! + w - b, at! - d + b, at! + d - b]), y, L.rug.y + 0.006, C.rug);
  }
  for (const f of L.furniture) {
    const piece = { kind: f.kind as FurnitureKind, at: [f.at[0]!, f.at[1]!] as const, turn: f.turn, color: C.fabric as [number, number, number, number], trim: C.shell as [number, number, number, number] };
    for (const p of furnitureOnPlan(piece, M)) addPrism(p.solid ? m.solid : m.detail, K.grid, p.points.map(([a, b]) => [kirklandU(b), kirklandW(a)] as const), y + p.y, y + p.y + p.h, p.color, p.unseen);
  }
  // Gilt frames with nothing in them.
  for (const [x, side] of L.frames) {
    const { size, bar, depth, y: low } = L.frame, half = size[0]! * M / 2, b = bar * M, face = L.sides[side! > 0 ? 1 : 0]!;
    const part = (a: number, c: number, base: number, h: number, d: number, color: Tint): void => box(m.detail, px([x! + a, x! + c, face, face - side! * d * M]), y + low + base, h, color);
    part(b / 2 - half, half - b / 2, bar / 2, size[1]! - bar, depth / 2, C.canvas);
    for (const base of [0, size[1]! - bar]) part(-half, half, base, bar, depth, C.gilt);
    for (const a of [-half, half - b]) part(a, a + b, bar, size[1]! - 2 * bar, depth, C.gilt);
  }
}

/** Walls, floors, stairs, elevators and exits come from the same traces. Only the level 2 lobby is finished and furnished. */
export function buildKirklandInterior(): InteriorBuild {
  const walk = emptyMesh();
  const exits: BuildingEntrance[] = [];
  const elevators: InteriorElevator[] = [];

  const floors = [KIRKLAND_LEVEL1, KIRKLAND_UPPER[2], KIRKLAND_UPPER[3], KIRKLAND_UPPER[4]].map((lines, i) => {
    const m = { solid: emptyMesh(), detail: emptyMesh(), glow: emptyMesh(), glass: emptyMesh() };
    const y = i * K.storey, top = i === 3;

    const slabs = (i === 3 ? K.footprintTop : K.footprint).map(px);
    const holes: Rect[] = i ? K.stairs.map((s) => ({ u: span(s.entry, s.end), w: span(s.outer, s.inner) })) : [];
    for (const r of slabs) {
      for (const p of rectMinus(r, holes)) box(m.solid, { u: [...p.u], w: [...p.w] }, y - K.slab, K.slab, K.floorColor);
      if (top) box(m.solid, r, y + K.storey - K.slab, K.slab, K.ceilingColor);
    }

    for (const line of snapWalls<KirklandLine>(lines, K.snapPx)) {
      const across = line.dir === "x";
      const thick = line.t / K.pxPerM;
      // Only the front and rear walls of the lobby have tall portals.
      const lobby = line.openings?.some((o) => o.head) === true, color = lobby ? C.panel : K.wallColor;
      const face = L.sides[line.at < (L.sides[0]! + L.sides[1]!) / 2 ? 0 : 1]!;
      const piece = (a: number, b: number, base: number, h: number, c: readonly number[]): void => {
        const r = across ? px([a, b, line.at, line.at]) : px([line.at, line.at, a, b]);
        const side: Span = across ? [r.u[0] - thick / 2, r.u[0] + thick / 2] : [r.w[0] - thick / 2, r.w[0] + thick / 2];
        box(m.solid, across ? { u: side, w: r.w } : { u: r.u, w: side }, y + base, h, c);
      };
      // Elevator doors sit in the corridor wall, whatever the plan trace put there.
      const lifts = !across && Math.abs(line.at - K.elevator.wallPx) < K.snapPx
        ? K.elevator.yPx.filter((c) => c > line.from && c < line.to).map((c) => ({ a: c - K.elevator.halfPx, b: c + K.elevator.halfPx, kind: "lift" as const, label: "", head: undefined }))
        : [];
      const openings = [...(line.openings ?? []).filter((o) => !o.label?.startsWith("Elevator")), ...lifts].sort((p, q) => p.a - q.a);
      let from = line.from;
      for (const o of openings) {
        const head = o.head ?? K.doorHeight;
        if (o.a > from) piece(from, o.a, 0, K.storey, color);
        if (lobby) panelledWall(m.solid, from, o.a, face, y);
        from = Math.max(from, o.b);
        piece(o.a, o.b, head, K.storey - head, color);
        if (lobby) panelledWall(m.solid, o.a, o.b, face, y, head);
        if (o.head) portalLining(m.solid, o.a, o.b, line.at, thick, y, head);
        if (o.kind !== "exit") continue;
        piece(o.a, o.b, 0, K.doorHeight, K.doorColor);
        // Upper terrace doors open onto the stair well, so only the ground floor exits and the front doors work.
        if (i !== 0 && o.label !== "Front doors") continue;
        const mid = (o.a + o.b) / 2;
        const u = kirklandU(across ? line.at : mid), w = kirklandW(across ? mid : line.at);
        const [x, z] = gridPoint(K.grid, u, w);
        const [nx, nz] = across ? gridPoint(K.grid, u > 0 ? -1 : 1, 0) : gridPoint(K.grid, 0, w > 0 ? -1 : 1);
        exits.push({ building: K.buildingId, name: `Exit: ${o.label}`, x: x + nx * thick / 2, y: K.elevation + y, z: z + nz * thick / 2, nx, nz, width: (o.b - o.a) / K.pxPerM, height: K.doorHeight });
      }
      if (line.to > from) piece(from, line.to, 0, K.storey, color);
      if (lobby) panelledWall(m.solid, from, line.to, face, y);
    }
    if (i === 1) buildLobby(m, y);

    // The elevator part faces -u on its own grid; turned a quarter, it faces the corridor.
    const liftGrid = K.grid - 90;
    const doorW = kirklandW(K.elevator.wallPx);
    K.elevator.yPx.forEach((yPx, car) => {
      const u = kirklandU(yPx);
      const width = (K.elevator.halfPx * 2) / K.pxPerM;
      const cabin = addElevator(m, liftGrid, -doorW, u, y, width);
      const [x, z] = gridPoint(K.grid, u, doorW + 0.1);
      const [nx, nz] = gridPoint(K.grid, 0, 1);
      elevators.push({
        building: K.buildingId, name: `Elevator (floor ${i + 1})`, car: `K${car + 1}`, floor: String(i + 1), cabin, yaw: (liftGrid * Math.PI) / 180,
        x, y: K.elevation + y, z, nx, nz, width, height: K.doorHeight,
        arrive: { x: x + nx, y: K.elevation + y, z: z + nz, yaw: Math.atan2(nx, nz) },
      });
    });

    // Switchback stair in each front stair hall: up the outer half, turn on the landing, back up the inner half, round an open well.
    // People walk on unseen ramps, and an unseen guard fills the well.
    for (const s of K.stairs) {
      const mid = (s.outer + s.inner) / 2, half = y + K.storey / 2, edge = (Math.sign(s.outer - s.inner) * R.well) / 2;
      const well: Span = [mid - R.well / 2, mid + R.well / 2];
      newel(m.detail, s.entry, mid, y);
      if (!top) {
        ramp(walk, { axis: "u" }, s.entry, y, s.turn, half, span(s.outer, mid));
        ramp(walk, { axis: "u" }, s.turn, half, s.end, half, span(s.outer, s.inner));
        ramp(walk, { axis: "u" }, s.turn, half, s.entry, y + K.storey, span(mid, s.inner));
        box(walk, { u: span(s.entry, s.turn), w: well }, y, K.storey, R.paint);
        const n = K.treads, rise = K.storey / 2 / n;
        for (const [w0, w1, from, to] of [[s.outer, mid + edge, y, half], [s.inner, mid - edge, y + K.storey, half]] as const) {
          for (let t = 0; t < n; t++) {
            const a = s.entry + ((s.turn - s.entry) * t) / n, b = s.entry + ((s.turn - s.entry) * (t + 1)) / n;
            box(m.detail, { u: span(a, b), w: span(w0, w1) }, to > from ? from + rise * t : from - rise * (t + 1), rise, R.tread);
          }
          const lip = w1 + (Math.sign(mid - w1) * R.stringer[0]!) / 2; // the underside runs on below the stringer
          addPolygon(m.detail, K.grid, [[s.entry, w0, from - R.soffit], [s.entry, lip, from - R.soffit], [s.turn, lip, to - R.soffit], [s.turn, w0, to - R.soffit]], R.paint);
          ironRail(m.detail, [s.entry, w1, from], [s.turn, w1, to]);
        }
        newel(m.detail, s.turn, mid, half);
        box(m.detail, { u: span(s.turn, s.end), w: span(s.outer, s.inner) }, half - R.landing, R.landing, R.tread);
        box(m.detail, { u: span(s.turn, s.end), w: span(s.outer, s.inner) }, half - 2 * R.landing, R.landing, R.paint);
      } else {
        // Nothing climbs from here, so a rail closes the drop.
        ironRail(m.detail, [s.entry, s.outer, y], [s.entry, mid, y]);
        box(walk, { u: [s.entry - 0.05, s.entry + 0.05], w: span(s.outer, mid) }, y, K.rail, R.paint);
        box(walk, { u: span(s.entry, s.turn), w: well }, y, K.rail, R.paint);
      }
    }

    const lights = K.lights.map(([lx, ly]) => {
      const [x, z] = gridPoint(K.grid, kirklandU(ly), kirklandW(lx));
      box(m.glow, px([lx - 5, lx + 5, ly - 5, ly + 5]), y + K.storey - K.slab - 0.05, 0.04, K.lampColor);
      return { x, y: K.elevation + y + K.storey - 0.8, z, range: K.lightRange, intensity: K.lightIntensity };
    });
    return { ...m, id: String(i + 1), y, lights };
  });

  // Solid grass under everything, so a fall outside lands on it.
  ramp(walk, { axis: "u" }, -80, -0.5, 80, -0.5, [-80, 80]);

  const nearest = (to: Pick<BuildingEntrance, "x" | "z">, from: readonly BuildingEntrance[]): BuildingEntrance | undefined => {
    const [u, w] = toGrid(K.grid, to.x, to.z);
    const far = (d: BuildingEntrance): number => { const [a, b] = toGrid(K.grid, d.x, d.z); return Math.hypot(a - u, b - w); };
    return [...from].sort((p, q) => far(p) - far(q))[0];
  };
  const [ground, ...storeys] = floors;
  return {
    ...ground!,
    walk,
    exits,
    elevators,
    storeys: storeys satisfies InteriorStorey[],
    outsideFor: (exit, doors) => nearest(exit, doors),
    spawn: (outside) => {
      const exit = nearest(outside, exits)!;
      return { x: exit.x + exit.nx * 1.2, y: exit.y, z: exit.z + exit.nz * 1.2, yaw: Math.atan2(exit.nx, exit.nz) };
    },
  };
}
