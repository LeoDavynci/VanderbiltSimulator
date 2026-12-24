// Pure: where you can sit on what building massing draws outside (patio chairs, café tables, benches, loungers, bleachers).
import type { Massing, Slab } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { gridSeat, tableSeat, type FurnitureSeat } from "../props/furnitureSeats";
import { slabSpan } from "./buildingMassing";
import { gardenSeats } from "./gardenFurniture";

const M = CONFIG.massing, F = CONFIG.furniture;

/** Patio tables: a café table carries four seats on its pedestal, a plain one has a chair either side. All face the table. */
function tableSeats(mass: Massing, baseY: number): FurnitureSeat[] {
  return (mass.patioTables ?? []).flatMap((table) => {
    const y = baseY + table.y, height = M.patioTable.seatHeight + M.patioTable.top;
    const around = table.cafe || table.shade ? [[1, 0], [0, 1], [-1, 0], [0, -1]] : [[-1, 0], [1, 0]];
    const r = table.cafe || table.square || table.shade ? M.cafe.seatOffset : M.patioTable.chairOffset;
    // The laptop sits just inside the rim of the round top.
    const ahead = r - (table.cafe || table.shade || table.square ? M.cafe.radius : M.patioTable.radius) + CONFIG.laptop.inset;
    return around.map(([du, dw]) => tableSeat(gridSeat(mass.grid, table.u + du! * r, table.w + dw! * r, y, -du!, -dw!, height), ahead, M.patioTable.height + M.patioTable.top));
  });
}

function slabSeats(mass: Massing, slab: Slab, baseY: number, groundAt: (x: number, z: number) => number): FurnitureSeat[] {
  const sit = slab.sit!;
  const [cx, cz] = gridPoint(mass.grid, (slab.u[0] + slab.u[1]) / 2, (slab.w[0] + slab.w[1]) / 2);
  const bearing = mass.grid + (slab.turn ?? 0);
  const cap = slab.cap ? M.capH : 0;
  // The same top the mesh builder gives the slab.
  const ground = groundAt(cx, cz);
  const top = cap + (slab.y0 !== undefined ? baseY + slab.y0 + slab.h
    : slab.onGround ? ground + (slab.rise ?? 0) + slab.h
    : slabSpan(baseY, ground, slab.h).top);
  const height = sit.height ?? (slab.y0 === undefined ? slab.h + cap : F.outdoorSeatHeight);
  const alongU = sit.face[1] === "w"; // facing across w, so the seats run along u
  const length = alongU ? slab.u[1] - slab.u[0] : slab.w[1] - slab.w[0];
  const count = Math.max(1, Math.floor(length / F.outdoorSeatSpacing));
  const sign = sit.face[0] === "+" ? 1 : -1;
  const [fx, fz] = gridPoint(bearing, alongU ? 0 : sign, alongU ? sign : 0);
  return Array.from({ length: count }, (_, i) => {
    const at = ((i + 0.5) / count - 0.5) * length;
    const [dx, dz] = gridPoint(bearing, alongU ? at : 0, alongU ? 0 : at);
    return { x: cx + dx, y: top - height, z: cz + dz, yaw: Math.atan2(fx, fz), height, kind: "bench" as const };
  });
}

/** Every outdoor seat one building's massing draws. baseY and groundAt are the ones its mesh is built with. */
export function massingSeats(mass: Massing, baseY: number, groundAt: (x: number, z: number) => number): FurnitureSeat[] {
  return [...tableSeats(mass, baseY), ...gardenSeats(mass, baseY, groundAt), ...(mass.slabs ?? []).flatMap((slab) => (slab.sit ? slabSeats(mass, slab, baseY, groundAt) : []))];
}
