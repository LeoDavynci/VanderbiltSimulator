import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { emptyMesh, type MeshData } from "./buildingGeometry";
import { uwBox } from "./interiorParts";

// One elevator stop, reused on every floor: frame, sliding leaves, call button, and the car behind them.
// It faces -u: the wall it sits in runs along w at u, and the car extends toward +u.

const E = CONFIG.elevator;

export interface ElevatorLeaf {
  /** Built around its jamb, w along local x, so shrinking scale.x slides it open. */
  mesh: MeshData;
  x: number;
  z: number;
}

export interface ElevatorStopMeshes { solid: MeshData; detail: MeshData; glow: MeshData }

export interface ElevatorCabin {
  x: number;
  z: number;
  leaves: ElevatorLeaf[];
  barrier: MeshData;
}

export function addElevator(m: ElevatorStopMeshes, grid: number, u: number, w: number, y: number, width: number): ElevatorCabin {
  const box = (mesh: MeshData, du: readonly [number, number], dw: readonly [number, number], base: number, h: number, c: readonly number[]): void =>
    uwBox(mesh, grid, u + du[0], u + du[1], w + dw[0], w + dw[1], y + base, h, c);
  const half = width / 2, car = half + E.carMargin, j = E.jamb, face: [number, number] = [-0.09, 0.07];

  // Frame, header lamp and call button.
  for (const s of [-1, 1]) box(m.solid, face, [s * half, s * (half + j)], 0, E.doorHeight, E.frame);
  box(m.solid, face, [-half - j, half + j], E.doorHeight, j, E.frame);
  box(m.glow, [-0.1, -0.09], [-0.18, 0.18], E.doorHeight + 0.02, j - 0.04, E.lamp);
  box(m.detail, [-0.08, -0.05], [half + j + 0.08, half + j + 0.2], 1.05, 0.22, E.frame);
  box(m.glow, [-0.09, -0.08], [half + j + 0.12, half + j + 0.16], 1.14, 0.04, E.lamp);

  // Car: a floor across the threshold, three walls, ceiling light and a handrail.
  box(m.solid, [face[0], E.depth], [-car, car], 0, E.floorHeight, E.carFloor);
  box(m.solid, [E.depth - 0.04, E.depth], [-car, car], 0, E.doorHeight, E.carWall);
  for (const s of [-1, 1]) box(m.solid, [0.06, E.depth], [s * car, s * (car - 0.04)], 0, E.doorHeight, E.carWall);
  box(m.solid, [0.06, E.depth], [-car, car], E.doorHeight, 0.04, E.carWall);
  box(m.glow, [E.depth * 0.3, E.depth * 0.7], [-0.4, 0.4], E.doorHeight - 0.02, 0.02, E.lamp);
  box(m.detail, [E.depth - 0.12, E.depth - 0.08], [-car + 0.2, car - 0.2], 0.95, 0.05, E.frame);

  const barrier = emptyMesh();
  box(barrier, [-E.doorHalfDepth, E.doorHalfDepth], [-half, half], 0, E.doorHeight, E.frame);
  const leaves = [-1, 1].map((s) => {
    const mesh = emptyMesh();
    uwBox(mesh, 0, -0.015, 0.015, Math.min(0, -s * half), Math.max(0, -s * half), 0, E.doorHeight, E.leaf);
    uwBox(mesh, 0, -0.02, 0.02, -s * half - 0.006, -s * half + 0.006, 0, E.doorHeight, E.seam);
    const [x, z] = gridPoint(grid, u, w + s * half);
    return { mesh, x, z };
  });
  const [x, z] = gridPoint(grid, u, w);
  return { x, z, leaves, barrier };
}
