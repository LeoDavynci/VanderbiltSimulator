// Parts shared by the ten Ingram Commons houses (shared/campusFitsCommons.ts), after the university's 2025 housing photos: pale stone
// cornice and frieze under the brick parapet, pedimented door surrounds, and the brick patios behind curved seat walls.
import type { GardenItem } from "./gardenKit";
import type { FittedBeam, FittedDoor, GardenWall, Massing, Pavement, Slab, Volume } from "./buildingSpecs";

type Point = [number, number];

/** A point given by its distance out from the door's wall and its offset along it. */
export function fromDoor(door: FittedDoor, out: number, side: number): Point {
  const d = door.flip ? -out : out;
  return door.axis === "w" ? [door.u + side, door.w + d] : [door.u + d, door.w + side];
}
function box(door: FittedDoor, out: Point, side: Point): Pick<Slab, "u" | "w"> {
  const a = fromDoor(door, out[0], side[0]), b = fromDoor(door, out[1], side[1]);
  return { u: [Math.min(a[0], b[0]), Math.max(a[0], b[0])], w: [Math.min(a[1], b[1]), Math.max(a[1], b[1])] };
}

/** Frieze and projecting cornice round a flat volume, a little under its parapet. The inner half of each box is inside the wall. */
export function cornice(v: Volume): Slab[] {
  const ring: Point[] = v.outline ?? [[v.u[0], v.w[0]], [v.u[1], v.w[0]], [v.u[1], v.w[1]], [v.u[0], v.w[1]]];
  return ring.flatMap(([u0, w0], i): Slab[] => {
    const [u1, w1] = ring[(i + 1) % ring.length]!;
    const course = (out: number, y0: number, h: number): Slab => ({
      u: [Math.min(u0, u1) - out, Math.max(u0, u1) + out], w: [Math.min(w0, w1) - out, Math.max(w0, w1) + out], y0, h, tone: "commonsTrim" });
    return [course(0.1, v.eave - 0.98, 0.4), course(0.38, v.eave - 0.58, 0.2), course(0.05, v.eave - 0.02, 0.1)];
  });
}

/** Stone jambs, entablature and a triangular pediment round a door. */
export function pedimentedDoor(door: FittedDoor): { slabs: Slab[]; beams: FittedBeam[] } {
  const half = door.width / 2, head = door.y + door.height, span = half + 0.62, rise = 0.62;
  const slab = (out: Point, side: Point, y0: number, h: number): Slab => ({ ...box(door, out, side), y0, h, tone: "commonsTrim" });
  const at = (side: number, y: number): [number, number, number] => [...fromDoor(door, 0.17, side), y];
  return {
    slabs: [
      ...[-1, 1].map((s) => slab([-0.04, 0.24], s < 0 ? [-half - 0.52, -half - 0.12] : [half + 0.12, half + 0.52], door.y, door.height + 0.18)),
      slab([-0.04, 0.26], [-span, span], head + 0.18, 0.42),
      slab([-0.04, 0.42], [-span - 0.12, span + 0.12], head + 0.6, 0.13),
      slab([-0.04, 0.16], [-span * 0.62, span * 0.62], head + 0.73, rise * 0.36),
      slab([-0.04, 0.16], [-span * 0.3, span * 0.3], head + 0.73, rise * 0.68),
    ],
    beams: [-1, 1].map((s): FittedBeam => ({ from: at(s * (span + 0.12), head + 0.78), to: at(0, head + 0.78 + rise), width: 0.4, depth: 0.14, tone: "commonsTrim" })),
  };
}

export interface PatioFit { door: FittedDoor; start: number; width: number; straight: number; depth: number; gap: number; y?: number }

/** Brick patio in front of a door: straight sides, left open for the walk that passes along the house, then a half ellipse edged by a
 *  low brick wall with a gap for the walk from the lawn. straight must reach past the far edge of the walk along the house. */
export function brickPatio({ door, start, width, straight, depth, gap, y }: PatioFit): { pavements: Pavement[]; gardenWalls: GardenWall[]; gardenKit: GardenItem[] } {
  const half = width / 2, n = 16;
  const arc = Array.from({ length: n + 1 }, (_, i): Point => {
    const t = Math.PI * i / n;
    return [start + straight + (depth - straight) * Math.sin(t), -half * Math.cos(t)];
  });
  const ring: Point[] = [[start, -half], ...arc, [start, half]];
  const points = ring.map(([out, side]) => fromDoor(door, out, side));
  const wall = (side: -1 | 1): GardenWall => {
    const line = [...arc.filter(([, s]) => s * side > gap / 2)];
    // The arc ends square to the walk, exactly at the gap.
    const last: Point = [start + straight + (depth - straight) * Math.sqrt(1 - (gap / 2 / half) ** 2), side * gap / 2];
    if (side < 0) line.push(last); else line.unshift(last);
    return { points: line.map(([out, s]) => [...fromDoor(door, out, s), (y ?? 0) + 0.46] as [number, number, number]), side: 1, width: 0.36, kind: "commons", ...(y === undefined ? {} : { level: true as const }) };
  };
  const place = (out: number, side: number): Point => fromDoor(door, out, side);
  const kit = [-1, 1].flatMap((s): GardenItem[] => {
    const out = start + straight + (depth - straight) * 0.35, side = s * half * 0.62;
    const [u, w] = place(out, side), [cu, cw] = place(out, side - 0.85), [du, dw] = place(out, side + 0.85);
    const along = door.axis === "w" ? 0 : 90;
    return [{ kind: "table", tone: "dark", u, w }, { kind: "chair", tone: "silver", u: cu, w: cw, facing: along }, { kind: "chair", tone: "silver", u: du, w: dw, facing: along + 180 }];
  });
  return { pavements: [{ points, tone: "redBrick", ...(y === undefined ? {} : { y }) }], gardenWalls: [wall(-1), wall(1)], gardenKit: kit };
}

/** Joins part lists of several fits into one massing. */
export function join(...parts: Partial<Massing>[]): Partial<Massing> {
  const out: Record<string, unknown> = {};
  for (const part of parts) for (const [key, value] of Object.entries(part)) {
    const have = out[key];
    out[key] = Array.isArray(have) && Array.isArray(value) ? [...have, ...value] : value;
  }
  return out as Partial<Massing>;
}
