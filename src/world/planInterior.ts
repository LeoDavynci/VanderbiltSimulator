// Draws any interior written as a plan (shared/interiorPlan.ts). A building needs data only, no code here.
import { planSigns } from "./planSigns";
import { addBox } from "./buildingParts";
import { gridPoint, toGrid } from "../../shared/grid";
import { columnPrisms } from "../../shared/interiorFinishes";
import { toUw, dirOf, inRect, nearPolygon, lampLight, layoutInterior, rectUw, type GuardFinish, type InteriorDims, type InteriorPlan, type LayoutFloor, type Piece, type PlanPoint3, type SlantPiece, type Uw, type UwRect } from "../../shared/interiorPlan";
import { CONFIG } from "../core/config";
import { rectMinus, ramp } from "./alumniFloors";
import { buildArena } from "./arenaPart";
import { drawDome } from "./domePart";
import { appendMesh, emptyMesh, type MeshData } from "./buildingGeometry";
import type { BuildingEntrance } from "./buildingEntrances";
import { drawFinishes, planFinishSheet } from "./finishPart";
import { gridSeat, tableSeat, type FurnitureSeat } from "../props/furnitureSeats";
import { addElevator } from "./elevatorPart";
import { addBar } from "./buildingSculpture";
import { roomSigns } from "./roomSigns";
import { drawStair } from "./stairPart";
import { addBeam, addPrism, addPolygon, addSurface, uwBox, type GridPoint3, type InteriorBuild, type InteriorElevator, type InteriorStorey, type SwingDoor } from "./interiorParts";

const P = CONFIG.planInterior;
const E = CONFIG.elevator;

export const PLAN_DIMS: InteriorDims = { ...P, roomLight: P.check.roomLight, elevatorHeight: E.doorHeight, elevatorDepth: E.depth, elevatorMargin: E.carMargin };

type Box = (m: MeshData, r: UwRect, y: number, h: number, c: readonly number[]) => void;

export interface PlanInteriorBuild extends InteriorBuild {
  /** Unlit scenery seen through clear glass. */
  backdrop?: MeshData;
  /** Collision above the handrails for the player only. */
  guardExtensions?: MeshData;
  /** Optional collision mesh kept solid only while driving a kart, so spectators can walk onto the track on foot. */
  trackGuard?: MeshData;
}

/** A door leaf from its hinge at x 0, `side` 1 running toward +x: panel, kick plate, handle and edge strip on both faces. `unit` shrinks the same leaf to one meter square, to be scaled to each doorway. */
function doorLeaf(side: number, width: number, height: number, colors: Record<"door" | "stair" | "rail", readonly number[]>, unit = false, divided = false): MeshData {
  const m = emptyMesh(), x = unit ? 1 / width : 1, y = unit ? 1 / height : 1;
  const box = (cx: number, y0: number, z: number, sx: number, sy: number, sz: number, c: readonly number[]): void => addBox(m, cx * x, y0 * y, z, sx * x, sy * y, sz, 0, c);
  const cx = side * width / 2;
  if (divided) {
    // Clear lights in a moving leaf share its collision and need no separate glass mesh.
    const stile = P.casing * 2;
    for (const edge of [stile / 2, width - stile / 2])
      box(side * edge, 0, 0, stile, height, P.leafDepth, colors.door);
    for (const bottom of [0, P.handle - stile / 2, height - stile])
      box(cx, bottom, 0, width - 2 * stile, stile, P.leafDepth, colors.door);
  } else box(cx, 0, 0, width, height, P.leafDepth, colors.door);
  for (const face of [-1, 1]) {
    const z = face * P.leafDepth / 2;
    // Inset the kick plate from the edge strip and give it enough relief
    // to stay distinct from the leaf at the indoor camera's depth precision.
    box(cx, 0, z, width - P.casing, P.casing, P.leafDepth / 2, colors.stair);
    box(side * (width - 0.13), P.handle, 2 * z, 0.16, 0.04, P.leafDepth, colors.stair);
    box(side * (width - 0.02), 0, z, 0.025, height, 0.01, colors.rail);
  }
  return m;
}

/** The door of a toilet stall as a leaf of one by one meter: a panel off the floor with a latch on both faces. */
function stallLeaf({ width, height, gap, color }: LayoutFloor["stallDoors"][number]): MeshData {
  const m = emptyMesh(), low = gap / height;
  addBox(m, 0.5, low, 0, 1, 1 - low, P.stallLeaf, 0, color);
  addBox(m, 1 - 0.07 / width, 1 / height, 0, 0.04 / width, 0.08 / height, P.stallLeaf + 0.04, 0, P.colors.stair);
  return m;
}

/** Boxes and prisms outside the glass, with the daylight painted into their colors. */
function buildBackdrop(plan: InteriorPlan): MeshData | undefined {
  if (!plan.backdrop) return undefined;
  const { boxes, prisms = [], beams = [], sun, shade } = plan.backdrop;
  const { grid, frame } = plan, m = emptyMesh();
  for (const b of boxes) {
    const { u, w } = rectUw(frame, b.rect);
    uwBox(m, grid, u[0], u[1], w[0], w[1], b.y, b.h, b.color);
  }
  for (const p of prisms) addPrism(m, grid, p.points.map((point) => toUw(frame, point)), p.y, p.y + p.h, p.color);
  for (const { from, to, size, color } of beams) {
    addBeam(m, grid, [...toUw(frame, [from[0], from[1]]), from[2]], [...toUw(frame, [to[0], to[1]]), to[2]], size[0], size[1], color);
  }
  const right = dirOf(frame, "right"), down = dirOf(frame, "bottom");
  const [x, z] = gridPoint(grid, right[0] * sun[0] + down[0] * sun[1], right[1] * sun[0] + down[1] * sun[1]);
  const length = Math.hypot(x, sun[2], z);
  for (let i = 0; i * 3 < m.normals.length; i++) {
    const facing = (m.normals[i * 3]! * x + m.normals[i * 3 + 1]! * sun[2] + m.normals[i * 3 + 2]! * z) / length;
    const light = shade + (1 - shade) * Math.max(0, facing);
    for (let c = 0; c < 3; c++) m.colors[i * 4 + c]! *= light;
  }
  return m;
}

/** Leaves out the undersides of what stands on a floor, or a hand above it. Nobody sees them, and they are a tenth of all triangles.
 * Over a stair opening they stay. */
function dropUndersides(m: MeshData, grid: number, floorY: number, over: (u: number, w: number) => boolean): void {
  const kept: number[] = [];
  for (let i = 0; i < m.indices.length; i += 3) {
    const three = m.indices.slice(i, i + 3), [a, b, c] = three.map((v) => v * 3) as [number, number, number], y = m.positions[a + 1]! - floorY;
    const hidden = m.normals[a + 1]! < -0.99 && y > -1e-3 && y < P.unseenBelow
      && [a, b, c].every((v) => over(...toGrid(grid, m.positions[v]!, m.positions[v + 2]!)));
    if (!hidden) kept.push(...three);
  }
  m.indices = kept;
}

export function buildPlanInterior(plan: InteriorPlan): PlanInteriorBuild {
  const layout = layoutInterior(plan, PLAN_DIMS);
  if (layout.problems.length) console.warn(`${plan.slug} interior: ${layout.problems.join("; ")}`);
  const colors = { ...P.colors, ...plan.finish };
  const { grid, elevation } = plan, finishes = planFinishSheet(plan);
  const walk = emptyMesh(), ceilings = emptyMesh(), guardExtensions = emptyMesh(), tintedWindows = emptyMesh(), exteriorWindows = emptyMesh();
  const box: Box = (m, r, y, h, c) => uwBox(m, grid, r.u[0], r.u[1], r.w[0], r.w[1], y, h, c);
  const world = (at: Uw): { x: number; z: number } => {
    const [x, z] = gridPoint(grid, at[0], at[1]);
    return { x, z };
  };

  function guard(detail: MeshData, a: GridPoint3, b: GridPoint3, style: GuardFinish, drop = 0) {
    const point = (t: number, rise: number): GridPoint3 => [
      a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2]) + rise,
    ];
    const length = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const count = Math.ceil(length / P.balusterPitch);
    const beam = (h: number, w: number, d: number, color: readonly number[]) =>
      addBeam(detail, grid, point(0, h), point(1, h), w, d, color);
    // Continue the face above the rail to stop sprint step-up, but let the
    // camera pass over the handrail while still colliding with the rail itself.
    for (const side of [1, -1] as const) {
      const du = -side * (b[1] - a[1]) / length * P.railThickness / 2, dw = side * (b[0] - a[0]) / length * P.railThickness / 2;
      const shift = ([u, w, y]: GridPoint3): GridPoint3 => [u + du, w + dw, y];
      const [x, z] = gridPoint(grid, du, dw);
      const left = point(0, P.rail), right = point(1, P.rail);
      addSurface(walk, grid, [a, b, right, left].map(shift), [x, 0, z]);
      const height = CONFIG.student.height;
      if (height > P.rail) addSurface(guardExtensions, grid, [left, right, point(1, height), point(0, height)].map(shift), [x, 0, z]);
    }
    beam(-0.12 - drop, 0.21, 0.24, style.band);
    if (a[2] === b[2] && style.apron) beam(-0.51, 0.18, 0.54, style.apron);
    beam(0.09, 0.055, 0.065, style.post);
    beam(P.rail - 0.08, 0.055, 0.07, style.post);
    beam(P.rail, style.grip ?? 0.105, Math.min(P.handrailDepth, style.grip ?? Infinity), style.cap);
    for (let i = 0; i <= count; i++) {
      const w = i % 8 && i !== count ? P.balusterWidth : P.railThickness;
      addBeam(detail, grid, point(i / count, 0), point(i / count, P.rail), w, w, style.post);
    }
  }
  const floors = layout.floors.map((floor, n) => {
    const m = { solid: emptyMesh(), detail: emptyMesh(), glow: emptyMesh(), glass: emptyMesh() };
    const spec = plan.floors.find((f) => f.id === floor.id)!;
    for (const p of [...(spec.prisms ?? []), ...columnPrisms(spec.columns, floor.frame.pxPerM, floor.height)]) {
      const poly = p.points.map((point) => toUw(floor.frame, point));
      const target = p.glass ? tintedWindows : p.solid ? m.solid : m.detail;
      if (p.h === 0) addPolygon(target, grid, poly.map(([u,w]) => [u,w,floor.y+p.y]), p.color);
      else addPrism(target, grid, poly, floor.y+p.y, floor.y+p.y+p.h, p.color);
    }
    for (const style of spec.guards ?? []) {
      const path = style.points.map((pt): GridPoint3 => [...toUw(floor.frame, pt), floor.y + style.y]);
      for (let i = 1; i < path.length; i++) guard(m.detail, path[i-1]!, path[i]!, style, style.drop);
    }
    for (const b of spec.beams ?? []) {
      const end = ([x, y, h]: PlanPoint3): GridPoint3 => [...toUw(floor.frame, [x, y]), floor.y + h];
      addBeam(b.glow ? m.glow : b.glass ? tintedWindows : m.detail, grid, end(b.from), end(b.to), b.size[0], b.size[1], b.color);
    }
    for (const t of spec.tubes ?? []) {
      const end = ([x, y, h]: PlanPoint3): [number, number, number] => { const at = world(toUw(floor.frame, [x, y])); return [at.x, floor.y + h, at.z]; };
      addBar(t.glow ? m.glow : m.detail, end(t.from), end(t.to), t.radius, t.color, t.endRadius);
    }
    for (const { points, color } of spec.panels ?? []) {
      const corners = points.map(([x, y, h]): GridPoint3 => [...toUw(floor.frame, [x, y]), floor.y + h]);
      for (const to of [m.detail, ceilings]) addPolygon(to, grid, corners, color);
    }
    const holes = layout.stairs.filter((s) => s.to === n).map((s) => s.well);
    for (const slab of floor.slabs) {
      // Two layers: the underside is the ceiling of the floor below.
      for (const p of rectMinus(slab, holes)) {
        const r: UwRect = { u: [...p.u], w: [...p.w] };
        box(m.solid, r, floor.y - P.slab, P.slab / 2, n ? colors.ceiling : colors.floor);
        box(m.solid, r, floor.y - P.slab / 2, P.slab / 2, colors.floor);
      }
    }
    // The floor above is this floor's ceiling; only what it does not cover needs its own.
    const above = [...(layout.floors[n + 1]?.slabs ?? []), ...floor.openAbove];
    for (const slab of floor.slabs) {
      for (const p of rectMinus(slab, above)) box(m.solid, { u: [...p.u], w: [...p.w] }, floor.y + floor.height - P.slab, P.slab, colors.ceiling);
    }
    for (const span of floor.canopy) box(m.solid, span, floor.y + floor.height - P.slab, P.slab, colors.ceiling);
    const seats: FurnitureSeat[] = [];
    // Lift openings are cut at layout time, after the plan has supplied its mouldings.
    const liftDoors = layout.elevators.filter(e => e.floors.includes(n)).map(({ at, out, width }): UwRect => {
      const du = out[0] ? E.jamb * 2 : width / 2, dw = out[1] ? E.jamb * 2 : width / 2;
      return { u: [at[0] - du, at[0] + du], w: [at[1] - dw, at[1] + dw] };
    });
    for (const p of floor.trim) {
      if (p.trimAlong) {
        const alongU = dirOf(floor.frame, p.trimAlong === "x" ? "right" : "bottom")[0] !== 0;
        const yaw = (grid + (alongU ? 0 : 90)) * Math.PI / 180;
        for (const { u, w } of p.y < E.doorHeight ? rectMinus(p, liftDoors) : [p]) {
          const [x, z] = gridPoint(grid, (u[0] + u[1]) / 2, (w[0] + w[1]) / 2);
          const du = u[1] - u[0], dw = w[1] - w[0];
          for (const side of [-1, 1] as const)
            addBox(m.detail, x, floor.y + p.y, z, alongU ? dw : du, p.h, alongU ? du : dw, yaw, p.color, side);
        }
        continue;
      }
      if (p.surface === "exteriorWindow" || p.surface === "glass") {
        box(p.surface === "glass" ? tintedWindows : exteriorWindows, p, floor.y + p.y, p.h, p.color);
        continue;
      }
      if (p.uphill) {
        const [du, dw] = dirOf(floor.frame, p.uphill);
        const axis = du ? "u" : "w";
        const [a, b] = p[axis];
        const positive = du + dw > 0;
        const base = floor.y + p.y;
        ramp(m.solid, { axis }, positive ? a : b, base, positive ? b : a, base + p.h,
          du ? p.w : p.u, [...p.color], grid);
        continue;
      }
      if (p.seat) {
        const [du, dw] = dirOf(floor.frame, p.seat.faces);
        const seat = gridSeat(grid, (p.u[0]+p.u[1])/2, (p.w[0]+p.w[1])/2,
          floor.y + p.seat.rise, du, dw, p.y + p.h - p.seat.rise), desk = p.seat.table;
        seats.push(desk ? tableSeat(seat, desk.ahead, desk.top) : seat);
      }
      box(p.surface === "platform" ? m.solid : p.surface === "glow" ? m.glow : m.detail, p, floor.y + p.y, p.h, p.color);
    }
    /** Draws boxes measured along and across a wall piece from its near corner, whatever way the wall runs. */
    const along = (p: Piece | SlantPiece) => {
      if ("points" in p) {
        const [[u, w], [v, z]] = p.run, length = Math.hypot(v - u, z - w), du = (v - u) / length, dw = (z - w) / length;
        const at = (a: number, c: number): Uw => [u + du * a - dw * (c - p.depth / 2), w + dw * a + du * (c - p.depth / 2)];
        return { length, depth: p.depth, part: (m: MeshData, [a, b]: Uw, [c, d]: Uw, y: number, h: number, color: readonly number[]): void =>
          addPrism(m, grid, [at(a, c), at(b, c), at(b, d), at(a, d)], y, y + h, color) };
      }
      const axis = p.u[1] - p.u[0] > p.w[1] - p.w[0] ? "u" : "w", cross = axis === "u" ? "w" : "u";
      const [start, end] = p[axis], [near, far] = p[cross];
      return { length: end - start, depth: far - near, part: (m: MeshData, [a, b]: Uw, [c, d]: Uw, y: number, h: number, color: readonly number[]): void =>
        box(m, { u: [0, 0], w: [0, 0], [axis]: [start + a, start + b], [cross]: [near + c, near + d] }, y, h, color) };
    };
    for (const p of floor.furniture) addPrism(p.solid ? m.solid : m.detail, grid, p.points, floor.y + p.y, floor.y + p.y + p.h, p.color, p.unseen);
    for (const { at, facing, height, table, toilet, rise } of floor.seats) {
      const seat = gridSeat(grid, at[0], at[1], floor.y + rise, facing[0], facing[1], height, toilet ? "toilet" : "chair");
      seats.push(table ? tableSeat(seat, table.ahead, table.top) : seat);
    }
    for (const d of [...floor.hinged, ...floor.swings]) {
      const [u, w] = d.centre, [du, dw] = d.along, half = d.width / 2, depth = P.casing;
      // A frame shows on both faces of the wall it is in, however thick, and past any baseboard on it.
      const deep = Math.max(2 * P.casing * 1.4, "thick" in d ? d.thick + P.casing : 0);
      const { part } = along({ points: [], run: [[u - du * half, w - dw * half], [u + du * half, w + dw * half]], depth: deep, y: 0, h: d.height, kind: "door" });
      const across: Uw = [0, deep];
      for (const a of [-depth, d.width]) part(m.detail, [a, a + depth], across, floor.y, d.height, colors.rail);
      part(m.detail, [-depth, d.width + depth], across, floor.y + d.height, depth, colors.rail);
    }
    for (const p of [...floor.pieces, ...floor.slanted]) {
      const slant = "points" in p;
      const whole = (target: MeshData, y: number, h: number, color: readonly number[]): void =>
        slant ? addPrism(target, grid, p.points, y, y + h, color) : box(target, p, y, h, color);
      if (p.kind === "rail") {
        if ("finish" in p && p.finish) {
          const middle = (r: Uw): number => (r[0] + r[1]) / 2, y = floor.y;
          if (p.u[1] - p.u[0] > p.w[1] - p.w[0]) guard(m.detail, [p.u[0], middle(p.w), y], [p.u[1], middle(p.w), y], p.finish);
          else guard(m.detail, [middle(p.u), p.w[0], y], [middle(p.u), p.w[1], y], p.finish);
          continue;
        }
        const { length, depth, part } = along(p);
        // The whole guard collides, even between the narrow visible uprights.
        whole(walk, floor.y, p.h, colors.rail);
        whole(m.detail, floor.y + p.h - P.handrailDepth, P.handrailDepth, colors.rail);
        whole(m.detail, floor.y, P.handrailDepth, colors.stair);
        const count = Math.ceil(length / P.balusterPitch);
        for (let i = 0; i < count; i++) {
          const a = (i + 0.5) * length / count;
          part(m.detail, [a - P.balusterWidth / 2, a + P.balusterWidth / 2], [0, depth], floor.y, p.h, colors.stair);
        }
        continue;
      }
      const pane = p.kind === "glass" || p.kind === "exteriorWindow";
      if (p.kind === "door" || pane) {
        const { length, depth, part } = along(p);
        const d = pane && plan.windowRows ? P.casing / 3 : P.casing, all: Uw = [0, length], across: Uw = [-d, depth + d];
        const storefront = p.fullHeightGlass;
        // Individual sash openings take one light and wider groups take several.
        const byWidth = storefront || (pane && (plan.windowPanelsByWidth || (slant && !plan.windowRows)));
        const panels = byWidth ? Math.max(1, Math.round(length / P.glazedPanelWidth))
          : pane || length > P.doubleDoor ? 2 : 1;
        for (let i = 0; i <= panels; i++) {
          const a = length * i / panels;
          part(m.detail, [a - d / 2, a + d / 2], across, floor.y + p.y, p.h, colors.rail);
        }
        part(m.detail, all, across, floor.y + p.y + p.h - d, d, colors.rail);
        if (p.kind === "door") {
          if (plan.dividedDoorGlass) {
            // Fixed office doors have no modeled room behind their dark glazing.
            for (let i = 0; i < panels; i++) {
              const span: Uw = [length * i / panels + 2 * d, length * (i + 1) / panels - 2 * d];
              for (const [bottom, top] of [[2 * d, P.handle - d], [P.handle + d, p.h - 2 * d]] as const)
                part(m.detail, span, [-d / 4, depth + d / 4], floor.y + bottom, top - bottom, colors.rail);
            }
          }
          if (plan.leverColor) {
            const lock = length - 2 * d;
            part(m.detail, [lock - d / 2, lock + d / 2], across, floor.y + P.handle, d, plan.leverColor);
            part(m.detail, [lock - 1.6 * d, lock + d / 3], across, floor.y + P.handle - d / 4, d / 3, plan.leverColor);
            part(m.detail, [lock - d / 3, lock + d / 3], across, floor.y + P.handle + 1.7 * d, d * 0.7, plan.leverColor);
          } else part(m.detail, [length - 3 * d, length - 2 * d], across, floor.y + P.handle, d, colors.stair);
        } else if (storefront) {
          part(m.detail, all, across, floor.y, d, colors.rail);
        } else if (plan.windowRows) {
          for (let row = 1; row < plan.windowRows; row++)
            part(m.detail, all, across, floor.y + p.y + p.h * row / plan.windowRows, d, colors.rail);
        } else {
          part(m.detail, all, across, floor.y + p.y + p.h * P.transom, d, colors.rail);
        }
      }
      const target = p.kind === "glass" ? tintedWindows : p.kind === "exteriorWindow" ? exteriorWindows : m.solid;
      const color = p.kind === "door" ? colors.door : pane ? colors.glass : colors.wall;
      whole(target, floor.y + p.y, p.h, "color" in p && p.color ? p.color : color);
    }
    drawFinishes({ ...m, ceilings }, spec, floor, grid, finishes, holes, layout.stairs.filter((s) => s.from === n).map((s) => s.well));
    // Lamps shine through walls, so where many small rooms lie together each lamp gives less. A plan with its own range was lit by eye.
    const crowded = floor.lights.length > P.surfaceLamps && plan.lightRange === undefined;
    const lights = floor.lights.map(({ at, height = floor.height - P.slab, unseen }) => {
      const half = P.lampSize / 2;
      if (!spec.hideLamps && !unseen) box(m.glow, { u: [at[0] - half, at[0] + half], w: [at[1] - half, at[1] + half] }, floor.y + height - 0.04, 0.03, colors.lamp);
      return { ...world(at), y: elevation + floor.y + height + P.slab - P.lightDrop, range: layout.lightRange, intensity: P.lightIntensity * (crowded ? Math.min(1, P.evenLight / lampLight(at, floor.lights, layout.lightRange)) : 1) };
    });
    const standing = (u: number, w: number): boolean => (floor.slabs.some((r) => inRect(r, [u, w], 0.01)) || floor.slabPolygons.some((s) => nearPolygon(s, [u, w]))) && !holes.some((r) => inRect(r, [u, w], 0.01));
    for (const mesh of [m.solid, m.detail]) dropUndersides(mesh, grid, floor.y, standing);
    const swingDoors: SwingDoor[] = floor.swings.map(({ centre, along: way, into, hang, width, height }) => {
      const [tx, tz] = gridPoint(grid, ...way), [nx, nz] = gridPoint(grid, ...into);
      return { ...world(centre), tx, tz, nx, nz, hang, width, height };
    });
    for (const { centre, along: way, into, width, height } of floor.stallDoors) {
      const [tx, tz] = gridPoint(grid, ...way), [nx, nz] = gridPoint(grid, ...into);
      swingDoors.push({ ...world(centre), tx, tz, nx, nz, hang: -1, width, height, stall: true });
    }
    return { ...m, seats, lights, swingDoors, id: floor.id, y: floor.y, ...(plan.closedStairs ? { ownDetail: true as const } : {}) };
  });
  /** Steps and handrails show from both floors of a stair, so they stay out of what is drawn for one floor alone. */
  const stairwell = plan.closedStairs && emptyMesh();

  for (const s of layout.stairs) {
    const { solid } = floors[s.from]!, detail = stairwell || floors[s.from]!.detail;
    drawStair({ solid, detail, walk, grid, colors, guard: (...args) => guard(detail, ...args) }, s, layout.floors[s.from]!.y);
  }

  const elevators: InteriorElevator[] = [];
  for (const e of layout.elevators) {
    // The elevator part faces -u on its own grid, so turn that grid until -u points out of the doors.
    const [ox, oz] = gridPoint(grid, e.out[0], e.out[1]);
    const liftGrid = (Math.atan2(-ox, -oz) * 180) / Math.PI;
    const middle = world(e.at);
    for (const [i, n] of e.floors.entries()) {
      // Walls that do not line up between floors would hide the frame, so each stop stands on its own floor's wall.
      const off = Math.max(...e.faces) - Math.min(...e.faces) > E.uneven ? e.faces[i]! + E.framed[0] + E.proud : 0;
      const x = middle.x + ox * off, z = middle.z + oz * off;
      const [u, w] = toGrid(liftGrid, x, z);
      const floor = floors[n]!;
      const cabin = addElevator(floor, liftGrid, u, w, floor.y, e.width);
      const y = elevation + floor.y;
      const door = { x: x + ox * 0.1, y, z: z + oz * 0.1 };
      elevators.push({
        building: plan.buildingId, name: `Elevator (floor ${floor.id})`, car: e.car, floor: floor.id, cabin, yaw: (liftGrid * Math.PI) / 180,
        ...door, nx: ox, nz: oz, width: e.width, height: E.doorHeight,
        arrive: { x: door.x + ox, y, z: door.z + oz, yaw: Math.atan2(ox, oz) },
      });
    }
  }

  const exits: BuildingEntrance[] = layout.exits.map((e) => {
    const { x, z } = world(e.at);
    const [nx, nz] = gridPoint(grid, e.inward[0], e.inward[1]);
    return { building: plan.buildingId, name: `Exit: ${e.name}`, x: x + nx * e.face, y: elevation + layout.floors[e.floor]!.y + e.rise, z: z + nz * e.face, nx, nz, width: e.width, height: P.doorHeight };
  });

  const slabs = layout.floors.flatMap((f) => f.slabs);
  const us = slabs.flatMap((r) => r.u), ws = slabs.flatMap((r) => r.w);
  const lowest = plan.arena ? plan.arena.floor + (plan.arena.hall?.pit ?? 0) : 0;
  const bottom = Math.min(layout.floors[0]!.y, lowest) - P.groundDrop;
  ramp(walk, { axis: "u" }, Math.min(...us) - P.groundMargin, bottom, Math.max(...us) + P.groundMargin, bottom,
    [Math.min(...ws) - P.groundMargin, Math.max(...ws) + P.groundMargin], [1, 1, 1, 1], grid);

  const nearest = (to: Pick<BuildingEntrance, "x" | "z">, from: readonly BuildingEntrance[]): BuildingEntrance | undefined => {
    const far = (d: BuildingEntrance): number => Math.hypot(d.x - to.x, d.z - to.z);
    return [...from].sort((a, b) => far(a) - far(b))[0];
  };
  // The floor at height 0 is the base part; the others are storeys.
  const ground = floors.find((f) => f.y === 0) ?? floors[0]!;
  const storeys: InteriorStorey[] = floors.filter((f) => f !== ground);
  if (stairwell) storeys.push({ id: "stairs", y: ground.y, solid: emptyMesh(), detail: stairwell, glass: emptyMesh(), glow: emptyMesh(), lights: [] });
  if (plan.dome) drawDome(ground.detail, ground.glow, grid, plan.dome);
  const arena = plan.arena && buildArena(plan.arena, grid, elevation);
  if (arena) {
    storeys.push(...arena.storeys);
    appendMesh(walk, arena.walk);
    // A flat black box round the whole building, so no gap ever shows the sky.
    const shell = emptyMesh(), m = P.shellMargin, roof = plan.arena!.floor + (plan.arena!.hall?.roof ?? 0) + m;
    uwBox(shell, grid, Math.min(...us) - m, Math.max(...us) + m, Math.min(...ws) - m, Math.max(...ws) + m, bottom, roof - bottom, [0, 0, 0, 1]);
    shell.indices.reverse(); // seen from inside
    appendMesh(arena.storeys[0]!.detail, shell);
  }
  return {
    ...ground,
    swingLeaf: layout.floors.some((f) => f.swings.length) ? doorLeaf(1, P.glazedPanelWidth, P.doorHeight, colors, true) : undefined,
    // shortcut: all stalls of an interior share the look of the first. Give them a leaf each once a building has two colors.
    stallLeaf: layout.floors.flatMap((f) => f.stallDoors).slice(0, 1).map(stallLeaf)[0],
    roomDoors: layout.floors.flatMap((floor) => floor.hinged.map(({ name, centre, along, width, height }) => {
      const [tx, tz] = gridPoint(grid, along[0], along[1]);
      const sides = width >= P.doubleDoor ? [1, -1] : [1];
      const span = width / sides.length;
      const leaves = sides.map((side) => ({ data: doorLeaf(side, span, height, colors, false, plan.dividedDoorGlass), side }));
      return { ...world(centre), y: floor.y + elevation, tx, tz, width, height, name, leaves };
    })),
    isolateLights: arena !== undefined || layout.floors.some((f) => f.openAbove.length > 0),
    clusterLights: true,
    decals: arena?.decals ?? planSigns(plan),
    finishes,
    signs: roomSigns(layout.floors, grid, plan.plaque),
    screens: arena?.screens,
    walk,
    ceilings: ceilings.positions.length ? ceilings : undefined,
    guardExtensions: guardExtensions.positions.length ? guardExtensions : undefined,
    tintedWindows: tintedWindows.positions.length ? tintedWindows : undefined,
    exteriorWindows: exteriorWindows.positions.length ? exteriorWindows : undefined,
    backdrop: buildBackdrop(plan),
    exits,
    elevators,
    storeys,
    outsideFor: (exit, doors) => nearest(exit, doors),
    spawn: (outside) => {
      const exit = nearest(outside, exits)!, step = plan.spawnStep ?? P.spawnStep;
      return { x: exit.x + exit.nx * step, y: exit.y, z: exit.z + exit.nz * step, yaw: Math.atan2(exit.nx, exit.nz) };
    },
  };
}
