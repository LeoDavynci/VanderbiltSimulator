// The loose chairs of a plan interior: one mesh per style, drawn as thin instances (see PlanChair in shared/interiorPlan.ts).
import { gridPoint } from "../../shared/grid";
import type { ChairStyle, LayoutChair } from "../../shared/interiorPlan";
import { CONFIG } from "../core/config";
import { gridSeat, type FurnitureSeat } from "../props/furnitureSeats";
import { emptyMesh, type MeshData } from "./buildingGeometry";
import { addBox } from "./buildingParts";

const STYLES = CONFIG.planInterior.chairs;

export interface ChairBatch { style: ChairStyle; mesh: MeshData; matrices: Float32Array; colors: Float32Array }

/** One white chair at the origin facing +z. The instance color paints it. */
function chairMesh(style: ChairStyle): MeshData {
  const { width, depth, seat, top, leg, slats, board } = STYLES[style];
  const m = emptyMesh(), white = [1, 1, 1, 1] as const;
  const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): void => addBox(m, x, y, z, sx, sy, sz, 0, white);
  const side = (width - leg) / 2, back = (leg - depth) / 2;
  for (const s of [-1, 1]) {
    box(s * side, 0, back, leg, top, leg);
    box(s * side, 0, -back, leg, seat - board, leg);
  }
  box(0, seat - board, 0, width, board, depth);
  box(0, top - 2 * leg, back, width, 2 * leg, leg);
  const pitch = (width - leg) / slats;
  for (let i = 0; i < slats; i++) box((i + 0.5) * pitch - (width - leg) / 2, seat, back, slats > 1 ? leg : pitch, top - seat - 2 * leg, board);
  return m;
}

export function buildChairs(grid: number, y: number, chairs: readonly LayoutChair[]): { batches: ChairBatch[]; seats: FurnitureSeat[] } {
  const styles = [...new Set(chairs.map((c) => c.style))];
  return {
    seats: chairs.map((c) => gridSeat(grid, ...c.at, y, ...c.faces, STYLES[c.style].seat)),
    batches: styles.map((style) => {
      const own = chairs.filter((c) => c.style === style);
      return {
        style, mesh: chairMesh(style),
        colors: new Float32Array(own.flatMap((c) => [...c.color])),
        matrices: new Float32Array(own.flatMap(({ at, faces }) => {
          const [x, z] = gridPoint(grid, ...at), [s, c] = gridPoint(grid, ...faces);
          return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, x, y, z, 1]; // turned so +z points the way it faces
        })),
      };
    }),
  };
}
