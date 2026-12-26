// Ready-made floors, ceilings, wall finishes and columns for plan interiors, asked for by name on a floor (PlanFloor.finish)
// and changed for a room or part of one (PlanFloor.areas). Drawn by src/world/finishPart.ts and src/world/finishSheet.ts.
// How to choose one from a photo: .claude/skills/interior-fit/finishes.md
import type { PlanFloor, PlanPoint, PlanPrism, PlanRect } from "./interiorPlan";

type Color = readonly [number, number, number, number];

export interface FloorFinish {
  kind: "carpet" | "carpetTile" | "tile" | "wood" | "concrete" | "terrazzo";
  color?: Color;
  /** Tile only: side of one tile, meters. Default 0.3. */
  size?: number;
}
export interface CeilingFinish {
  kind: "tile" | "plain";
  /** Meters above the floor. Default: right under the structure. */
  height?: number;
  color?: Color;
  /** Tiles of 0.61 by 1.22 m, the long side down the plan. Default 0.61 square. */
  long?: boolean;
  /** Recessed round cans or flat panels that glow, `every` so many meters [across, down] the plan. The floor's `lights` are what lights the room. */
  lights?: { kind: "can" | "panel"; every: readonly [number, number] };
}
export interface WallFinish {
  kind: "paint" | "brick" | "block" | "tile";
  color?: Color;
  /** Tile only: side of one tile, meters. Default 0.3. */
  size?: number;
}
/** A stripe along the walls, meters above the floor. Taller than 0.3 m it is flat paint or a wainscot, slimmer it stands out as a rail. */
export interface WallBand { color: Color; from?: number; to: number }

export interface RoomFinish {
  floor?: FloorFinish | false;
  ceiling?: CeilingFinish | false;
  wall?: WallFinish | false;
  /** Baseboard, 0.1 m high unless given. */
  base?: { color: Color; height?: number } | false;
  bands?: readonly WallBand[];
}
/** Part of a floor that differs from it. What it leaves out stays as on the floor, and `false` takes it away. The last area over a spot counts. */
export interface FinishArea extends RoomFinish { rect: PlanRect }

export interface PlanColumn {
  /** Its middle, in plan pixels. */
  at: PlanPoint;
  /** Meters: the width, or [across, down] the plan. */
  size: number | readonly [number, number];
  round?: boolean;
  /** Degrees clockwise, for a square one that stands at an angle. */
  turn?: number;
  color: Color;
  /** Color of a baseboard round its foot. */
  base?: Color;
}

type Finished = Pick<PlanFloor, "finish" | "areas">;

/** Which area of a floor a plan point is in, or -1 for the rest of it. */
export function areaAt({ areas = [] }: Finished, [x, y]: PlanPoint): number {
  for (let i = areas.length - 1; i >= 0; i--) {
    const [x0, x1, y0, y1] = areas[i]!.rect;
    if (x >= x0 && x <= x1 && y >= y0 && y <= y1) return i;
  }
  return -1;
}
/** What an area looks like, with the floor's own finish where it says nothing. */
export const finishOf = (floor: Finished, area: number): RoomFinish => ({ ...floor.finish, ...floor.areas?.[area] });

/** The ceiling over a plan point, if a finish puts one there. */
export const ceilingAt = (floor: Finished, at: PlanPoint): CeilingFinish | undefined => finishOf(floor, areaAt(floor, at)).ceiling || undefined;

const COLUMN = { sides: 20, base: 0.12, baseOut: 0.02 } as const;

/** Columns as solid outlines `height` meters tall, so the checks, the walls people bump into and the drawing all agree. */
export function columnPrisms(columns: readonly PlanColumn[] | undefined, pxPerM: number, height: number): PlanPrism[] {
  return (columns ?? []).flatMap(({ at, size, round, turn = 0, color, base }) => {
    const [w, d] = typeof size === "number" ? [size, size] : size;
    const outline = (out: number): PlanPoint[] => {
      const a = (w / 2 + out) * pxPerM, b = (d / 2 + out) * pxPerM, sin = Math.sin(turn * Math.PI / 180), cos = Math.cos(turn * Math.PI / 180);
      const corners = round
        ? Array.from({ length: COLUMN.sides }, (_, i): PlanPoint => [a * Math.cos(i / COLUMN.sides * 2 * Math.PI), b * Math.sin(i / COLUMN.sides * 2 * Math.PI)])
        : [[-a, -b], [a, -b], [a, b], [-a, b]] as const;
      return corners.map(([x, y]): PlanPoint => [at[0] + x * cos - y * sin, at[1] + x * sin + y * cos]);
    };
    return [
      { points: outline(0), y: 0, h: height, color, solid: true },
      ...(base ? [{ points: outline(COLUMN.baseOut), y: 0, h: COLUMN.base, color: base }] : []),
    ];
  });
}
