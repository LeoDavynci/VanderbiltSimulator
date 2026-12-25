import { KIRKLAND_UPPER } from "../../shared/kirklandFloorsPlan";
import { KIRKLAND_LEVEL1, kirklandU, kirklandW, type KirklandLine } from "../../shared/kirklandPlan";
import { gridPoint, toGrid } from "../../shared/grid";
import { snapWalls } from "../../shared/snapWalls";
import { CONFIG } from "../core/config";
import { rectMinus, ramp } from "./alumniFloors";
import { emptyMesh } from "./buildingGeometry";
import type { BuildingEntrance } from "./buildingEntrances";
import { addElevator } from "./elevatorPart";
import { uwBox, type InteriorBuild, type InteriorElevator, type InteriorStorey } from "./interiorParts";

const K = CONFIG.kirklandInterior;
type Span = [number, number];
type Rect = { u: Span; w: Span };

const span = (a: number, b: number): Span => [Math.min(a, b), Math.max(a, b)];
/** Level 1 plan pixels to a grid rect. */
const px = ([x0, x1, y0, y1]: readonly [number, number, number, number]): Rect =>
  ({ u: span(kirklandU(y0), kirklandU(y1)), w: span(kirklandW(x0), kirklandW(x1)) });

/** Walls and floors only: stairs, elevators and exits are placed from the same traces. Rooms are unfurnished. */
export function buildKirklandInterior(): InteriorBuild {
  const walk = emptyMesh();
  const exits: BuildingEntrance[] = [];
  const elevators: InteriorElevator[] = [];
  const box = (m: Parameters<typeof uwBox>[0], r: Rect, y: number, h: number, c: readonly number[]): void =>
    uwBox(m, K.grid, r.u[0], r.u[1], r.w[0], r.w[1], y, h, c);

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
      const piece = (a: number, b: number, base: number, h: number, c: readonly number[]): void => {
        const r = across ? px([a, b, line.at, line.at]) : px([line.at, line.at, a, b]);
        const side: Span = across ? [r.u[0] - thick / 2, r.u[0] + thick / 2] : [r.w[0] - thick / 2, r.w[0] + thick / 2];
        box(m.solid, across ? { u: side, w: r.w } : { u: r.u, w: side }, y + base, h, c);
      };
      // Elevator doors sit in the corridor wall, whatever the plan trace put there.
      const lifts = !across && Math.abs(line.at - K.elevator.wallPx) < K.snapPx
        ? K.elevator.yPx.filter((c) => c > line.from && c < line.to).map((c) => ({ a: c - K.elevator.halfPx, b: c + K.elevator.halfPx, kind: "lift" as const, label: "" }))
        : [];
      const openings = [...(line.openings ?? []).filter((o) => !o.label?.startsWith("Elevator")), ...lifts].sort((p, q) => p.a - q.a);
      let from = line.from;
      for (const o of openings) {
        if (o.a > from) piece(from, o.a, 0, K.storey, K.wallColor);
        from = Math.max(from, o.b);
        piece(o.a, o.b, K.doorHeight, K.storey - K.doorHeight, K.wallColor);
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
      if (line.to > from) piece(from, line.to, 0, K.storey, K.wallColor);
    }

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

    // Switchback stair in each front stair hall: up the outer half, turn on the landing, back up the inner half.
    for (const s of K.stairs) {
      const mid = (s.outer + s.inner) / 2;
      const half = y + K.storey / 2;
      if (!top) {
        ramp(walk, { axis: "u" }, s.entry, y, s.turn, half, span(s.outer, mid), [...K.stairColor]);
        ramp(walk, { axis: "u" }, s.turn, half, s.end, half, span(s.outer, s.inner), [...K.stairColor]);
        ramp(walk, { axis: "u" }, s.turn, half, s.entry, y + K.storey, span(mid, s.inner), [...K.stairColor]);
        // shortcut: treads are boxes under the invisible ramp, no open underside, add real flights when fitting finishes.
        const n = K.treads;
        for (let t = 0; t < n; t++) {
          const a = s.entry + ((s.turn - s.entry) * t) / n, b = s.entry + ((s.turn - s.entry) * (t + 1)) / n;
          const rise = K.storey / 2 / n;
          box(m.detail, { u: span(a, b), w: span(s.outer, mid) }, y + rise * t, rise, K.stairColor);
          box(m.detail, { u: span(a, b), w: span(mid, s.inner) }, y + K.storey - rise * (t + 1), rise, K.stairColor);
        }
        box(m.detail, { u: span(s.turn, s.end), w: span(s.outer, s.inner) }, half - 0.1, 0.1, K.stairColor);
        box(m.solid, { u: span(s.entry + 0.2, s.turn), w: [mid - 0.05, mid + 0.05] }, y, K.storey, K.wallColor);
      } else {
        box(m.solid, { u: [s.entry - 0.05, s.entry + 0.05], w: span(s.outer, mid) }, y, K.rail, K.doorColor);
        box(m.solid, { u: span(s.entry, s.turn), w: [mid - 0.05, mid + 0.05] }, y, K.rail, K.doorColor);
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
