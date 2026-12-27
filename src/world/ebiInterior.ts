import type { FurnitureSeat } from "../props/furnitureSeats";
import {
  EBI_INTERIOR_PLAN,
  type EbiInteriorPlan,
  type InteriorRoomSpec,
} from "../../shared/ebiInteriorPlan";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import type { BuildingEntrance } from "./buildingEntrances";
import { emptyMesh, type MeshData } from "./buildingGeometry";
import { addCylinder } from "./buildingParts";
import { buildEbiHalls, ebiLeaf, EBI_FINISHES, overHalls, rgba } from "./ebiHalls";
import { uwAngledSpan, uwBox, type InteriorBuild, type SwingDoor } from "./interiorParts";

export type { InteriorBuild } from "./interiorParts";

const I = CONFIG.ebiInterior;
const RAD = Math.PI / 180;
const WALL_BASE_Y = 0;
/** Rooms with their own ceiling in ebiHalls.ts. The beams of the lower halls are there too, under this file's slab. */
const DRAWN: ReadonlySet<string> = new Set(["dining", "octagon", "greatRoom"]);

function addCofferedBeams(detail: MeshData, grid: number, room: InteriorRoomSpec): void {
  const ceil = room.ceilingHeight;
  const beamColor = rgba("mahogany", 0.9);
  const u0 = room.u[0] + 0.25;
  const u1 = room.u[1] - 0.25;
  const w0 = room.w[0] + 0.25;
  const w1 = room.w[1] - 0.25;
  const du = Math.max(0.5, u1 - u0);
  const dw = Math.max(0.5, w1 - w0);
  const cols = Math.max(2, Math.round(du / 4.2));
  const rows = Math.max(1, Math.round(dw / 4.2));
  for (let i = 1; i < cols; i++) {
    const u = u0 + (du * i) / cols;
    uwBox(detail, grid, u - 0.12, u + 0.12, w0, w1, ceil - 0.24, 0.24, beamColor);
  }
  for (let j = 1; j < rows; j++) {
    const w = w0 + (dw * j) / rows;
    uwBox(detail, grid, u0, u1, w - 0.12, w + 0.12, ceil - 0.24, 0.24, beamColor);
  }
}

function addChandelier(detail: MeshData, glow: MeshData, grid: number, u: number, w: number, ceilY: number, hangY: number, radius = 0.72): void {
  const [cx, cz] = gridPoint(grid, u, w);
  const brass = rgba("brass");
  const bulb = [1, 0.92, 0.72, 1];
  addCylinder(detail, cx, hangY, cz, 0.03, ceilY - hangY, 6, brass);
  addCylinder(detail, cx, hangY, cz, radius, 0.08, 10, brass);
  const arms = 6;
  for (let i = 0; i < arms; i++) {
    const a = (i / arms) * Math.PI * 2;
    const gx = cx + Math.sin(a) * radius;
    const gz = cz + Math.cos(a) * radius;
    addCylinder(detail, gx, hangY + 0.06, gz, 0.05, 0.08, 6, brass);
    addCylinder(glow, gx, hangY + 0.13, gz, 0.07, 0.14, 6, bulb);
  }
}

function buildEbiFurniture(plan: EbiInteriorPlan, solid: MeshData, detail: MeshData, glow: MeshData): void {
  const g = plan.grid;
  // Servery central food island with black granite counter, terrazzo border band, & overhead stainless exhaust hood
  const servery = plan.rooms.find((r) => r.id === "servery");
  if (servery) {
    const su = (servery.u[0] + servery.u[1]) * 0.5 - 0.5;
    const sw = (servery.w[0] + servery.w[1]) * 0.5 + 0.8;
    uwBox(solid, g, su - 2.6, su + 2.6, sw - 4.2, sw + 4.2, 0, 0.92, rgba("steel", 0.9));
    uwBox(solid, g, su - 2.7, su + 2.7, sw - 4.3, sw + 4.3, 0.92, 0.07, rgba("granite"));
    uwBox(detail, g, su - 2.5, su + 2.5, sw - 4.0, sw + 4.0, 2.55, 0.45, rgba("steel", 0.92));
    // Terrazzo perimeter border accent around the island
    for (const s of [-1, 1] as const) {
      uwBox(detail, g, su - 3.6, su + 3.6, sw + s * 5.2 - 0.12, sw + s * 5.2 + 0.12, 0, 0.008, rgba("terrazzoStripe"));
      uwBox(detail, g, su + s * 3.6 - 0.12, su + s * 3.6 + 0.12, sw - 5.2, sw + 5.2, 0, 0.008, rgba("terrazzoStripe"));
    }
  }

  // Multi-Purpose Room (1003) brass chandeliers
  const mpr = plan.rooms.find((r) => r.id === "multipurpose");
  if (mpr) {
    const muMid = (mpr.u[0] + mpr.u[1]) * 0.5;
    const mwMid = (mpr.w[0] + mpr.w[1]) * 0.5;
    addChandelier(detail, glow, g, muMid - 3.6, mwMid, mpr.ceilingHeight, 3.15, 0.7);
    addChandelier(detail, glow, g, muMid + 3.6, mwMid, mpr.ceilingHeight, 3.15, 0.7);
  }

}

/** Pure builder for EBI's isolated 1st-floor interior map. */
export function buildEbiInterior(plan: EbiInteriorPlan = EBI_INTERIOR_PLAN): InteriorBuild {
  const solid = emptyMesh();
  const detail = emptyMesh();
  const glass = emptyMesh();
  const glow = emptyMesh();
  const g = plan.grid;
  const glassColor = [...I.glassDiffuse, 1];

  // 1. Blueprint-fitted floor and ceiling slabs + Dining vaulted roof & coffer ribs
  for (const rect of plan.floorRects) {
    uwBox(solid, g, rect.u[0], rect.u[1], rect.w[0], rect.w[1], -I.slabPad, I.slabPad, rgba(rect.floorTone));
    if (!DRAWN.has(rect.zone)) {
      uwBox(solid, g, rect.u[0], rect.u[1], rect.w[0], rect.w[1], rect.ceilingHeight, 0.22, rgba("ceilingTile"));
    }
  }
  const servery = plan.rooms.find((r) => r.id === "servery")!;
  if (servery.ceilingKind === "coffered") addCofferedBeams(detail, g, servery);

  // 2. Extracted PDF walls with unified wainscoting matched cleanly by wing
  for (const w of plan.walls) {
    if (w.zone !== "servery") continue;
    uwBox(solid, g, w.u[0], w.u[1], w.w[0], w.w[1], WALL_BASE_Y, 1.2, rgba("sapele"));
    uwBox(solid, g, w.u[0], w.u[1], w.w[0], w.w[1], 1.2, w.h - 1.2, rgba("plaster"));
  }

  // 3. Perimeter windows (knee wall + recessed lit glass + spandrel + mullions)
  for (const win of plan.windows) {
    if (overHalls((win.u[0] + win.u[1]) / 2, (win.w[0] + win.w[1]) / 2)) continue;
    uwBox(solid, g, win.u[0], win.u[1], win.w[0], win.w[1], 0, win.sill, rgba(win.tone, 0.94));
    uwBox(solid, g, win.u[0], win.u[1], win.w[0], win.w[1], win.head, win.ceil - win.head, rgba(win.tone, 0.94));
    const alongU = Math.abs(win.u[1] - win.u[0]) >= Math.abs(win.w[1] - win.w[0]);
    const gU: readonly [number, number] = alongU ? win.u : [(win.u[0] + win.u[1]) * 0.5 - 0.04, (win.u[0] + win.u[1]) * 0.5 + 0.04];
    const gW: readonly [number, number] = alongU ? [(win.w[0] + win.w[1]) * 0.5 - 0.04, (win.w[0] + win.w[1]) * 0.5 + 0.04] : win.w;
    uwBox(glass, g, gU[0], gU[1], gW[0], gW[1], win.sill, win.head - win.sill, glassColor);
    for (let i = 1; i < win.mullions; i++) {
      const t = i / win.mullions;
      if (alongU) {
        const u = win.u[0] + (win.u[1] - win.u[0]) * t;
        uwBox(solid, g, u - 0.025, u + 0.025, win.w[0], win.w[1], win.sill, win.head - win.sill, rgba("limestone"));
      } else {
        const w = win.w[0] + (win.w[1] - win.w[0]) * t;
        uwBox(solid, g, win.u[0], win.u[1], w - 0.025, w + 0.025, win.sill, win.head - win.sill, rgba("limestone"));
      }
    }
  }

  for (const aw of plan.angledWindows) {
    if (overHalls(...aw.a)) continue;
    uwAngledSpan(solid, g, aw.a, aw.b, 0.24, 0, aw.sill, rgba(aw.tone, 0.94));
    uwAngledSpan(solid, g, aw.a, aw.b, 0.24, aw.head, aw.ceil - aw.head, rgba(aw.tone, 0.94));
    uwAngledSpan(glass, g, aw.a, aw.b, 0.1, aw.sill, aw.head - aw.sill, glassColor);
  }

  // 4. Sealed private/exterior doors
  for (const d of plan.closedDoors) {
    if (overHalls((d.u[0] + d.u[1]) / 2, (d.w[0] + d.w[1]) / 2)) continue;
    uwBox(solid, g, d.u[0], d.u[1], d.w[0], d.w[1], d.h, d.ceil - d.h, rgba("plaster"));
    if (d.kind === "glass") {
      uwBox(glass, g, d.u[0], d.u[1], d.w[0], d.w[1], 0, d.h, glassColor);
      uwBox(solid, g, (d.u[0] + d.u[1]) * 0.5 - 0.05, (d.u[0] + d.u[1]) * 0.5 + 0.05, d.w[0], d.w[1], 0, d.h, rgba("mahogany"));
    } else {
      uwBox(solid, g, d.u[0], d.u[1], d.w[0], d.w[1], 0, d.h, rgba("mahogany", 0.96));
    }
  }

  // 5. Furniture and architectural fixtures
  const seats: FurnitureSeat[] = [], swingDoors: SwingDoor[] = [];
  buildEbiFurniture(plan, solid, detail, glow);
  const hallLamps = buildEbiHalls({ solid, detail, glass, glow }, seats, swingDoors, plan);

  // 6. Interactive exit portals and spawn points
  // The gallery and the great room face each other across an open vault, so each has its own way out to it.
  const door = (label: string, u: number, w: number, axis: "u" | "w", flip: boolean, width: number, step = 1.6) => ({
    label, u, w, axis, flip, width, height: 2.5, spawnTurn: axis === "u" ? (flip ? 180 : 0) : flip ? -90 : 90,
    spawnU: axis === "u" ? u + (flip ? -step : step) : u, spawnW: axis === "w" ? w + (flip ? -step : step) : w,
  });
  const portals = [...plan.portals,
    door("Exit to Main Courtyard", -49.639, -59.1, "w", false, 1.008),
    door("Exit to Main Courtyard", -46.2, -59.2, "w", false, 1),
    door("Exit to Main Courtyard", -36.85, -59.2, "w", false, 1),
    door("Outside to Great Room", -32.05, -47.13, "u", true, 1.74),
    door("Outside to Gallery and Lounge", -28.95, -47.13, "u", false, 1.74, 2),
    door("Exit to Main Courtyard", -28, -60.875, "u", false, 0.95),
    door("Exit to Great Room Terrace", -17.9, -52.25, "u", true, 1.2, 1.9),
    door("Exit to North Dining Terrace", -67.67, -57.4, "w", false, 1.2),
    door("Exit to Dining Terrace", -83.8, -46.44, "w", true, 1.2),
    door("Exit to Dining Terrace", -67.67, -46.44, "w", true, 1.2),
    door("Exit to West Courtyard", -78.66, -69.17, "u", true, 1.8),
  ];
  const exits: BuildingEntrance[] = portals.map((p) => {
    const [x, z] = gridPoint(g, p.u, p.w);
    const sign = p.flip ? -1 : 1;
    const [nx, nz] = p.axis === "w" ? gridPoint(g, 0, sign) : gridPoint(g, sign, 0);
    return {
      building: I.buildingId,
      name: p.label,
      x,
      z,
      y: I.elevation,
      nx,
      nz,
      width: p.width,
      height: p.height,
    };
  });

  const lights = plan.lights.filter((l) => !overHalls(l.u, l.w)).map((l) => {
    const [x, z] = gridPoint(g, l.u, l.w);
    return { x, y: I.elevation + l.y, z, range: l.range, intensity: l.intensity };
  });

  lights.push(...hallLamps);

  /** The nearest door that faces the other way. The terrace doors stand up to 4.6 m from their inside ones. */
  const across = (a: BuildingEntrance, doors: readonly BuildingEntrance[]): BuildingEntrance | undefined => {
    const far = (b: BuildingEntrance): number => Math.hypot(a.x - b.x, a.z - b.z);
    return doors.filter((b) => a.nx * b.nx + a.nz * b.nz < -0.9 && far(b) < 5).sort((b, c) => far(b) - far(c))[0];
  };
  const spawn = (outside: BuildingEntrance) => {
    const exit = across(outside, exits), portal = portals[exit ? exits.indexOf(exit) : 0]!;
    const [x, z] = gridPoint(g, portal.spawnU, portal.spawnW);
    return { x, y: I.elevation, z, yaw: (g + portal.spawnTurn) * RAD };
  };

  const outsideFor: InteriorBuild["outsideFor"] = across;
  return { solid, detail, glass, glow, exits, lights, spawn, outsideFor, seats, swingDoors, swingLeaf: ebiLeaf(), finishes: EBI_FINISHES, clusterLights: true };
}
