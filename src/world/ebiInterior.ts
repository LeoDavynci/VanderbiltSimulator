import type { FurnitureSeat } from "../props/furnitureSeats";
import {
  EBI_INTERIOR_PLAN,
  type EbiInteriorPlan,
  type InteriorRoomSpec,
} from "../../shared/ebiInteriorPlan";
import { gridPoint, toGrid } from "../../shared/grid";
import { CONFIG } from "../core/config";
import type { BuildingEntrance } from "./buildingEntrances";
import { emptyMesh, type MeshData } from "./buildingGeometry";
import { addCylinder } from "./buildingParts";
import { buildEbiHalls, EBI_FINISHES, inHalls, overHalls, rgba } from "./ebiHalls";
import { uwAngledSpan, uwBox, type InteriorBuild } from "./interiorParts";

export type { InteriorBuild } from "./interiorParts";

const I = CONFIG.ebiInterior;
const RAD = Math.PI / 180;
const WALL_BASE_Y = 0;
/** Rooms with their own ceiling in ebiHalls.ts. The lobby's beams are there too, under this file's slab. */
const DRAWN: ReadonlySet<string> = new Set(["dining", "octagon", "greatRoom"]);
const COURTYARD_DOOR = -59.398; // north edge of the glazed lobby door, which stays as extracted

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

  // South Gallery (1000C6) transverse ceiling ribs, terrazzo edge stripe, & wall sconces
  const gallery = plan.rooms.find((r) => r.id === "gallery");
  if (gallery) {
    const du = Math.abs(gallery.u[1] - gallery.u[0]);
    uwBox(detail, g, gallery.u[0] + 0.3, gallery.u[1] - 0.3, gallery.w[0] + 0.18, gallery.w[0] + 0.34, 0, 0.008, rgba("terrazzoStripe"));
    uwBox(detail, g, gallery.u[0] + 0.3, gallery.u[1] - 0.3, gallery.w[1] - 0.34, gallery.w[1] - 0.18, 0, 0.008, rgba("terrazzoStripe"));
    for (let i = 1; i < 8; i++) {
      const u = gallery.u[0] + (du * i) / 8;
      uwBox(detail, g, u - 0.11, u + 0.11, gallery.w[0], gallery.w[1], gallery.ceilingHeight - 0.22, 0.22, rgba("limestone", 0.95));
      if (i % 2 === 1) {
        uwBox(detail, g, u - 0.06, u + 0.06, gallery.w[0], gallery.w[0] + 0.14, 2.05, 0.18, rgba("brass"));
        uwBox(glow, g, u - 0.07, u + 0.07, gallery.w[0] + 0.05, gallery.w[0] + 0.16, 2.23, 0.16, [1, 0.92, 0.72, 1]);
      }
    }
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
  for (const room of plan.rooms) {
    if (room.ceilingKind === "coffered" && !DRAWN.has(room.id) && room.id !== "lobby") addCofferedBeams(detail, g, room);
  }

  // 2. Extracted PDF walls with unified wainscoting matched cleanly by wing
  for (const w of plan.walls) {
    if (inHalls(w.zone, w.w)) continue;
    uwBox(solid, g, w.u[0], w.u[1], w.w[0], w.w[1], WALL_BASE_Y, 1.2, rgba("mahogany"));
    uwBox(solid, g, w.u[0], w.u[1], w.w[0], w.w[1], 1.2, w.h - 1.2, rgba("plaster"));
  }

  // Interior doorway transoms bridging ceiling height transitions (keeps tall halls sealed above lower corridors)
  const mprRoom = plan.rooms.find((r) => r.id === "multipurpose");
  const galleryRoom = plan.rooms.find((r) => r.id === "gallery");
  if (mprRoom && galleryRoom) {
    uwBox(solid, g, mprRoom.u[0], mprRoom.u[1], mprRoom.w[1] - 0.16, mprRoom.w[1] + 0.16, 2.75, mprRoom.ceilingHeight - 2.75, rgba("plaster"));
  }
  const entranceRoom = plan.rooms.find((r) => r.id === "entrance");
  if (entranceRoom && galleryRoom) {
    uwBox(solid, g, entranceRoom.u[1] - 0.18, entranceRoom.u[1] + 0.18, galleryRoom.w[0], galleryRoom.w[1], 2.75, entranceRoom.ceilingHeight - 2.75, rgba("plaster"));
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
    if (overHalls((d.u[0] + d.u[1]) / 2, (d.w[0] + d.w[1]) / 2) && d.w[0] !== COURTYARD_DOOR) continue;
    uwBox(solid, g, d.u[0], d.u[1], d.w[0], d.w[1], d.h, d.ceil - d.h, rgba("plaster"));
    if (d.kind === "glass") {
      uwBox(glass, g, d.u[0], d.u[1], d.w[0], d.w[1], 0, d.h, glassColor);
      uwBox(solid, g, (d.u[0] + d.u[1]) * 0.5 - 0.05, (d.u[0] + d.u[1]) * 0.5 + 0.05, d.w[0], d.w[1], 0, d.h, rgba("mahogany"));
    } else {
      uwBox(solid, g, d.u[0], d.u[1], d.w[0], d.w[1], 0, d.h, rgba("mahogany", 0.96));
    }
  }

  // 5. Furniture and architectural fixtures
  const seats: FurnitureSeat[] = [];
  buildEbiFurniture(plan, solid, detail, glow);
  const hallLamps = buildEbiHalls({ solid, detail, glass, glow }, seats, plan);

  // 6. Interactive exit portals and spawn points
  // The glazed lobby door opens under the south arcade.
  const portals = [...plan.portals, {
    u: -49.639, w: -59.297, axis: "w", flip: false, width: 1.008, height: 2.7,
    label: "Exit to Main Courtyard", spawnU: -49.639, spawnW: -57.5, spawnTurn: 90,
  }];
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

  const matches = (a: BuildingEntrance, b: BuildingEntrance) =>
    Math.hypot(a.x - b.x, a.z - b.z) < a.width / 2;
  const spawn = (outside: BuildingEntrance) => {
    const index = exits.findIndex((exit) => matches(exit, outside));
    // Unpaired Kirkland entrances still use the library hall, other entrances the vestibule.
    const [u] = toGrid(g, outside.x, outside.z);
    const portal = portals[index >= 0 ? index : u > 0 ? 1 : 0]!;
    const [x, z] = gridPoint(g, portal.spawnU, portal.spawnW);
    return { x, y: I.elevation, z, yaw: (g + portal.spawnTurn) * RAD };
  };

  const outsideFor: InteriorBuild["outsideFor"] = (exit, doors) => doors.find((door) => matches(exit, door));
  return { solid, detail, glass, glow, exits, lights, spawn, outsideFor, seats, finishes: EBI_FINISHES, clusterLights: true };
}
